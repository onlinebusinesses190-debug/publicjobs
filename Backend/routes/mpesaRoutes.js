import express from "express";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { initiateStandingOrder } from "../services/mpesa.js";
import { classifyRatibaCallback, extractRatibaCallback } from "../lib/ratiba-callback.js";
import {
  createRequestContext,
  logRequest,
  logRequestError,
  sanitizeForLog,
} from "../lib/mpesa-logging.js";

const router = express.Router();
const subscriptionFields =
  "id, user_id, phone_number, status, created_at, checkout_request_id, merchant_request_id, safaricom_response";

function getSupabaseClient() {
  const configuredUrl = process.env.SUPABASE_URL;
  const projectId = process.env.SUPABASE_PROJECT_ID || "qazyygsxlgaqfanhjema";
  const supabaseUrl =
    configuredUrl?.includes("lovable.cloud") && projectId
      ? `https://${projectId}.supabase.co`
      : configuredUrl;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing Supabase environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function normalizePhoneNumber(phoneNumber) {
  const digits = String(phoneNumber ?? "").replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
  return null;
}

function normalizeAccountReference(reference) {
  return String(reference ?? "")
    .replace(/-/g, "")
    .trim()
    .toLowerCase();
}

function accountReferenceMatches(reference, userId) {
  const normalizedReference = normalizeAccountReference(reference);
  const normalizedUserId = normalizeAccountReference(userId);
  return Boolean(
    normalizedReference &&
    normalizedUserId &&
    (normalizedReference === normalizedUserId ||
      (normalizedReference.length === 12 && normalizedUserId.startsWith(normalizedReference))),
  );
}

function findPayloadValue(payload, names) {
  const normalizedNames = new Set(
    names.map((name) => name.toLowerCase().replace(/[^a-z0-9]/g, "")),
  );
  const visit = (value) => {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = visit(item);
        if (found !== undefined) return found;
      }
      return undefined;
    }
    if (!value || typeof value !== "object") return undefined;

    const name = value.Name ?? value.name;
    if (
      name &&
      normalizedNames.has(
        String(name)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ""),
      )
    ) {
      const namedValue = value.Value ?? value.value;
      if (namedValue !== undefined && namedValue !== null) return namedValue;
    }

    for (const [key, nestedValue] of Object.entries(value)) {
      if (normalizedNames.has(key.toLowerCase().replace(/[^a-z0-9]/g, ""))) {
        return nestedValue;
      }
      const found = visit(nestedValue);
      if (found !== undefined) return found;
    }
    return undefined;
  };

  return visit(payload);
}

function getPublicPaymentFailureMessage(rawResponse, status) {
  if (status === "cancelled") {
    return "The M-PESA request was cancelled. Tap Try again to send a new prompt.";
  }

  let response = rawResponse;
  if (typeof response === "string") {
    try {
      response = JSON.parse(response);
    } catch {
      response = null;
    }
  }

  const resultCode = Number(findPayloadValue(response, ["ResponseCode"]));
  const description = String(
    findPayloadValue(response, ["ResponseDescription", "ResponseDesc"]) || "",
  ).toLowerCase();

  if (/insufficient|low balance|not enough funds/.test(description)) {
    return "Your M-PESA balance may be too low. Top up your M-PESA account, then try again.";
  }
  if (/invalid.{0,20}(phone|msisdn|number)|(phone|msisdn|number).{0,20}invalid/.test(description)) {
    return "Check that the Safaricom phone number is correct, then try again.";
  }
  if (resultCode === 1037 || /timed? ?out|expired/.test(description)) {
    return "The M-PESA prompt expired before it was approved. Keep your phone nearby and approve the next prompt promptly.";
  }

  return "Safaricom could not complete this standing order. Check the request details and try again.";
}

async function getAuthenticatedUser(req, supabase, requestContext, res) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "Missing or invalid authorization header" });
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(authHeader.slice(7));
  if (error || !user) {
    logRequest("subscription.authentication.failed", requestContext, {
      authError: error?.message,
    });
    res.status(401).json({ success: false, message: "Invalid or expired session" });
    return null;
  }
  return user;
}

async function getLatestSubscription(supabase, userId) {
  return supabase
    .from("subscriptions")
    .select(subscriptionFields)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
}

async function updateAttemptStatus(supabase, attemptId, allowedStatuses, values) {
  const { data, error } = await supabase
    .from("subscriptions")
    .update(values)
    .eq("id", attemptId)
    .in("status", allowedStatuses)
    .select(subscriptionFields)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function handleSubscribe(req, res) {
  const requestContext = createRequestContext(req, "subscription.request");
  logRequest("subscription.request.started", requestContext, {
    hasAuthorization: Boolean(req.headers.authorization),
    hasPhone: Boolean(req.body?.phone ?? req.body?.phoneNumber),
  });

  let supabase;
  let subscription;
  let requestAccepted = false;

  try {
    supabase = getSupabaseClient();
    const user = await getAuthenticatedUser(req, supabase, requestContext, res);
    if (!user) return;

    const rawPhone = req.body?.phone ?? req.body?.phoneNumber;
    const phoneNumber = normalizePhoneNumber(rawPhone);
    if (!phoneNumber) {
      return res.status(400).json({ success: false, message: "Invalid Kenyan phone number" });
    }

    const { data: existing, error: lookupError } = await getLatestSubscription(supabase, user.id);
    if (lookupError) {
      logRequestError("subscription.lookup.failed", requestContext, lookupError, {
        userId: user.id,
      });
      return res
        .status(500)
        .json({ success: false, message: "Could not check subscription status" });
    }

    logRequest("subscription.lookup.completed", requestContext, {
      userId: user.id,
      found: Boolean(existing),
      status: existing?.status ?? "none",
      attemptId: existing?.merchant_request_id ?? null,
    });

    if (existing?.status === "active") {
      return res.status(200).json({
        success: true,
        status: "active",
        message: "Phone already verified.",
        attemptId: existing.merchant_request_id,
      });
    }

    if (existing?.status === "pending") {
      return res.status(409).json({
        success: false,
        status: "pending",
        message: "A Ratiba request is already awaiting Safaricom confirmation.",
        attemptId: existing.merchant_request_id,
      });
    }

    const customStoId = randomUUID();
    if (existing) {
      const { data, error } = await supabase
        .from("subscriptions")
        .update({
          phone_number: phoneNumber,
          status: "pending",
          created_at: new Date().toISOString(),
          checkout_request_id: null,
          merchant_request_id: customStoId,
          safaricom_response: null,
        })
        .eq("id", existing.id)
        .eq("status", existing.status)
        .select(subscriptionFields)
        .maybeSingle();

      if (error) {
        logRequestError("subscription.attempt_reset.failed", requestContext, error, {
          userId: user.id,
          previousStatus: existing.status,
        });
        return res.status(500).json({ success: false, message: "Could not prepare a new attempt" });
      }
      if (!data) {
        return res.status(409).json({
          success: false,
          status: "pending",
          message:
            "A subscription attempt changed while this request was starting. Refresh and check its status.",
        });
      }
      subscription = data;
    } else {
      const { data, error } = await supabase
        .from("subscriptions")
        .insert({
          user_id: user.id,
          phone_number: phoneNumber,
          status: "pending",
          merchant_request_id: customStoId,
        })
        .select(subscriptionFields)
        .single();

      if (error) {
        logRequestError("subscription.insert.failed", requestContext, error, {
          userId: user.id,
        });
        return res
          .status(500)
          .json({ success: false, message: "Could not create subscription attempt" });
      }
      subscription = data;
    }

    logRequest("subscription.provider_ids_persisted", requestContext, {
      userId: user.id,
      subscriptionId: subscription.id,
      customStoId,
    });

    const providerResponse = await initiateStandingOrder(
      phoneNumber,
      20,
      user.id,
      requestContext,
      customStoId,
    );
    requestAccepted = true;
    const providerRequestId = findPayloadValue(providerResponse, [
      "RequestID",
      "RequestId",
      "CheckoutRequestID",
      "CheckoutRequestId",
    ]);

    const { data: persisted, error: responseError } = await supabase
      .from("subscriptions")
      .update({
        ...(providerRequestId ? { checkout_request_id: String(providerRequestId) } : {}),
        safaricom_response: JSON.stringify(sanitizeForLog(providerResponse)),
      })
      .eq("id", subscription.id)
      .select("id, status, merchant_request_id, checkout_request_id")
      .maybeSingle();

    if (responseError) {
      logRequestError(
        "subscription.provider_response_persist.failed",
        requestContext,
        responseError,
        {
          userId: user.id,
          subscriptionId: subscription.id,
          customStoId,
        },
      );
      throw new Error("Safaricom accepted the request, but its response could not be saved.");
    }
    if (!persisted || persisted.merchant_request_id !== customStoId) {
      logRequest("subscription.provider_ids_missing", requestContext, {
        userId: user.id,
        subscriptionId: subscription.id,
        customStoId,
        reason: "attempt_correlation_id_not_confirmed_after_update",
      });
      throw new Error("Could not confirm that the callback correlation ID was saved.");
    }

    const providerReferences = extractRatibaCallback(providerResponse).correlationIds.filter(
      (id) => id !== customStoId,
    );
    logRequest("subscription.provider_ids_persisted", requestContext, {
      userId: user.id,
      subscriptionId: subscription.id,
      customStoId,
      providerRequestId: providerRequestId ? String(providerRequestId) : null,
      providerReferences,
    });
    if (!providerRequestId && providerReferences.length === 0) {
      logRequest("subscription.provider_ids_missing", requestContext, {
        userId: user.id,
        subscriptionId: subscription.id,
        customStoId,
        responseKeys: Object.keys(providerResponse || {}),
      });
    }

    return res.status(202).json({
      success: true,
      status: "pending",
      message: "Ratiba request submitted; awaiting Safaricom confirmation.",
      attemptId: customStoId,
      providerRequestId: providerRequestId ? String(providerRequestId) : null,
    });
  } catch (error) {
    const outcomeUnknown = requestAccepted || error.code === "RATIBA_OUTCOME_UNKNOWN";
    logRequestError("subscription.request.failed", requestContext, error, {
      userId: subscription?.user_id,
      subscriptionId: subscription?.id,
      attemptId: subscription?.merchant_request_id,
    });

    if (supabase && subscription?.id && !outcomeUnknown) {
      try {
        const failed = await updateAttemptStatus(supabase, subscription.id, ["pending"], {
          status: "failed",
          safaricom_response: JSON.stringify({
            responseDescription: error.message || "Could not initiate Ratiba request",
          }),
        });
        if (failed) {
          logRequest("subscription.failed", requestContext, {
            userId: subscription.user_id,
            subscriptionId: failed.id,
            attemptId: failed.merchant_request_id,
            source: "request",
          });
        } else {
          logRequest("subscription.failure_status_update.no_change", requestContext, {
            subscriptionId: subscription.id,
            reason: "attempt_no_longer_pending",
          });
        }
      } catch (updateError) {
        logRequestError("subscription.failure_status_update.failed", requestContext, updateError, {
          subscriptionId: subscription.id,
        });
      }
    }

    return res.status(outcomeUnknown ? 202 : 502).json({
      success: outcomeUnknown,
      status: outcomeUnknown ? "pending" : "failed",
      message: error.message || "Could not initiate M-PESA subscription",
      attemptId: subscription?.merchant_request_id ?? null,
    });
  }
}

router.post("/api/subscribe", handleSubscribe);
router.post("/api/mpesa/subscribe", handleSubscribe);

async function findCallbackSubscription(supabase, callback, requestContext) {
  if (callback.correlationIds.length) {
    const { data, error } = await supabase
      .from("subscriptions")
      .select(subscriptionFields)
      .in("merchant_request_id", callback.correlationIds)
      .limit(2);
    if (error) throw error;
    if (data?.length === 1) {
      const candidate = data[0];
      const phoneMatches =
        !callback.phoneNumber ||
        normalizePhoneNumber(callback.phoneNumber) === candidate.phone_number;
      const accountMatches =
        !callback.accountReference ||
        accountReferenceMatches(callback.accountReference, candidate.user_id);
      if (phoneMatches && accountMatches) {
        return { subscription: candidate, matchMethod: "custom_sto_id" };
      }
      logRequest("subscription.callback.no_match", requestContext, {
        reason: "correlation_id_identity_mismatch",
        customStoId: candidate.merchant_request_id,
        subscriptionId: candidate.id,
      });
      return { subscription: null, matchMethod: "identity_mismatch" };
    }
    if (data?.length > 1) {
      logRequest("subscription.callback.no_match", requestContext, {
        reason: "correlation_id_not_unique",
        correlationIdCount: callback.correlationIds.length,
        matchedRows: data.length,
      });
      return { subscription: null, matchMethod: "ambiguous_custom_sto_id" };
    }
  }

  const normalizedPhone = normalizePhoneNumber(callback.phoneNumber);
  const accountReference = normalizeAccountReference(callback.accountReference);
  if (!normalizedPhone && accountReference.length !== 32) {
    return { subscription: null, matchMethod: "no_safe_fallback_identifiers" };
  }

  let query = supabase
    .from("subscriptions")
    .select(subscriptionFields)
    .in("status", ["pending", "failed"]);
  if (normalizedPhone) query = query.eq("phone_number", normalizedPhone);
  if (accountReference.length === 32) query = query.eq("user_id", accountReference);

  const { data, error } = await query.limit(20);
  if (error) throw error;

  const candidates = (data || []).filter(
    (candidate) =>
      (!callback.accountReference ||
        accountReferenceMatches(callback.accountReference, candidate.user_id)) &&
      (!normalizedPhone || candidate.phone_number === normalizedPhone),
  );
  if (candidates.length !== 1) {
    return {
      subscription: null,
      matchMethod: candidates.length > 1 ? "ambiguous_phone_account" : "no_match",
    };
  }

  return { subscription: candidates[0], matchMethod: "phone_account_fallback" };
}

export async function processRatibaCallback(
  supabase,
  callback,
  outcome,
  payload,
  requestContext = {},
) {
  const match = await findCallbackSubscription(supabase, callback, requestContext);
  const subscription = match.subscription;
  if (!subscription) {
    logRequest("subscription.callback.no_match", requestContext, {
      correlationIds: callback.correlationIds,
      accountReference: callback.accountReference,
      phoneSuffix: callback.phoneNumber
        ? normalizePhoneNumber(callback.phoneNumber)?.slice(-4)
        : null,
      matchMethod: match.matchMethod,
    });
    return { kind: "no_match" };
  }

  logRequest("subscription.callback.match_found", requestContext, {
    subscriptionId: subscription.id,
    userId: subscription.user_id,
    attemptId: subscription.merchant_request_id,
    matchMethod: match.matchMethod,
  });

  if (
    (outcome.kind === "success" && subscription.status === "active") ||
    (outcome.kind === "failure" &&
      ["failed", "cancelled", "active"].includes(subscription.status)) ||
    (subscription.status === "cancelled" && outcome.kind === "success")
  ) {
    logRequest("subscription.callback.database_update", requestContext, {
      subscriptionId: subscription.id,
      previousStatus: subscription.status,
      requestedStatus: outcome.status,
      affectedRows: 0,
      duplicateOrTerminal: true,
    });
    return { kind: "duplicate", subscription };
  }

  const rawCallback = JSON.stringify(sanitizeForLog(payload));
  const allowedStatuses = outcome.kind === "success" ? ["pending", "failed"] : ["pending"];
  const { data: updated, error } = await supabase
    .from("subscriptions")
    .update({
      status: outcome.status,
      safaricom_response: rawCallback,
    })
    .eq("id", subscription.id)
    .in("status", allowedStatuses)
    .select("id, user_id, phone_number, status, merchant_request_id")
    .maybeSingle();

  if (error) {
    logRequestError("subscription.callback.database_update", requestContext, error, {
      subscriptionId: subscription.id,
      attemptId: subscription.merchant_request_id,
      requestedStatus: outcome.status,
    });
    throw error;
  }

  if (!updated) {
    logRequest("subscription.callback.database_update", requestContext, {
      subscriptionId: subscription.id,
      previousStatus: subscription.status,
      requestedStatus: outcome.status,
      affectedRows: 0,
      reason: "status_changed_before_update",
    });
    return { kind: "duplicate", subscription };
  }

  logRequest("subscription.callback.database_update", requestContext, {
    subscriptionId: updated.id,
    userId: updated.user_id,
    previousStatus: subscription.status,
    status: updated.status,
    affectedRows: 1,
  });
  if (updated.status === "active") {
    logRequest("subscription.activated", requestContext, {
      subscriptionId: updated.id,
      userId: updated.user_id,
      attemptId: updated.merchant_request_id,
    });
  } else {
    logRequest("subscription.failed", requestContext, {
      subscriptionId: updated.id,
      userId: updated.user_id,
      attemptId: updated.merchant_request_id,
      responseCode: outcome.responseCode,
      status: updated.status,
    });
  }

  return { kind: "updated", subscription: updated };
}

router.post("/api/mpesa/callback", async (req, res) => {
  const requestContext = createRequestContext(req, "mpesa.callback");
  logRequest("subscription.callback.received", requestContext, {
    payload: sanitizeForLog(req.body),
  });

  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ ResultCode: 1, ResultDesc: "Invalid callback payload" });
    }

    const callback = extractRatibaCallback(req.body);
    const outcome = classifyRatibaCallback(callback);
    logRequest("subscription.callback.fields_extracted", requestContext, {
      correlationIds: callback.correlationIds,
      hasAccountReference: Boolean(callback.accountReference),
      hasPhone: Boolean(callback.phoneNumber),
      responseCode: callback.responseCode,
      status: callback.status,
      standingOrderStatus: callback.standingOrderStatus,
      outcome: outcome.kind,
      reason: outcome.reason,
    });

    if (outcome.kind === "unverified") {
      logRequest("subscription.callback.unverified", requestContext, {
        correlationIds: callback.correlationIds,
        reason: outcome.reason,
      });
      return res
        .status(200)
        .json({ ResultCode: 0, ResultDesc: "Received; awaiting verified status" });
    }

    const result = await processRatibaCallback(
      getSupabaseClient(),
      callback,
      outcome,
      req.body,
      requestContext,
    );
    if (result.kind === "no_match") {
      return res.status(200).json({ ResultCode: 0, ResultDesc: "Received; no matching attempt" });
    }
    if (result.kind === "duplicate") {
      return res.status(200).json({ ResultCode: 0, ResultDesc: "Already processed" });
    }

    return res.status(200).json({ ResultCode: 0, ResultDesc: "Success" });
  } catch (error) {
    logRequestError("subscription.callback.processing_failed", requestContext, error);
    return res.status(500).json({ ResultCode: 1, ResultDesc: "Could not process callback" });
  }
});

router.get("/api/subscribe/status", async (req, res) => {
  const requestContext = createRequestContext(req, "subscription.status");
  try {
    const supabase = getSupabaseClient();
    const user = await getAuthenticatedUser(req, supabase, requestContext, res);
    if (!user) return;

    const attemptId = typeof req.query.attemptId === "string" ? req.query.attemptId : null;
    let query = supabase.from("subscriptions").select(subscriptionFields).eq("user_id", user.id);
    if (attemptId) {
      query = query.eq("merchant_request_id", attemptId);
    } else {
      query = query.order("created_at", { ascending: false }).limit(1);
    }

    const { data: latest, error } = await query.maybeSingle();
    if (error) {
      logRequestError("subscription.status_lookup.failed", requestContext, error, {
        userId: user.id,
        attemptId,
      });
      return res
        .status(500)
        .json({ success: false, message: "Could not check subscription status" });
    }

    const failureMessage =
      latest && ["failed", "cancelled"].includes(latest.status)
        ? getPublicPaymentFailureMessage(latest.safaricom_response, latest.status)
        : null;
    logRequest("subscription.status_lookup.completed", requestContext, {
      userId: user.id,
      found: Boolean(latest),
      status: latest?.status ?? "none",
      attemptId: latest?.merchant_request_id ?? null,
    });
    return res.status(200).json({
      success: true,
      status: latest?.status ?? "none",
      phone_number: latest?.phone_number ?? null,
      attemptId: latest?.merchant_request_id ?? null,
      merchantRequestId: latest?.merchant_request_id ?? null,
      checkoutRequestId: latest?.checkout_request_id ?? null,
      attemptCreatedAt: latest?.created_at ?? null,
      failureMessage,
    });
  } catch (error) {
    logRequestError("subscription.status_request.failed", requestContext, error);
    return res.status(500).json({
      success: false,
      message: "Could not check subscription status",
    });
  }
});

export default router;
