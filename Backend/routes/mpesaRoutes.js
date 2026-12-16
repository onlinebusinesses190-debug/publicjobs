import express from "express";
import { createClient } from "@supabase/supabase-js";
import { getMpesaToken, initiateStandingOrder } from "../services/mpesa.js";
import {
  createRequestContext,
  logRequest,
  logRequestError,
  sanitizeForLog,
} from "../lib/mpesa-logging.js";

const router = express.Router();

function getSupabaseClient() {
  const configuredUrl = process.env.SUPABASE_URL;
  const projectId = process.env.SUPABASE_PROJECT_ID || "qazyygsxlgaqfanhjema";
  const supabaseUrl = configuredUrl?.includes("lovable.cloud") && projectId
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

function findPayloadValue(payload, keyNames) {
  if (!payload || typeof payload !== "object") return undefined;

  for (const [key, value] of Object.entries(payload)) {
    if (keyNames.includes(key) && value !== undefined && value !== null) {
      return value;
    }
  }

  for (const value of Object.values(payload)) {
    if (value && typeof value === "object") {
      const result = findPayloadValue(value, keyNames);
      if (result !== undefined) return result;
    }
  }

  return undefined;
}

function getPublicPaymentFailureMessage(rawResponse, status) {
  if (status === "cancelled") {
    return "You cancelled the M-PESA request. Tap Try again when you’re ready to approve a new prompt.";
  }

  let response = rawResponse;
  if (typeof response === "string") {
    try {
      response = JSON.parse(response);
    } catch {
      response = null;
    }
  }

  const resultCode = findPayloadValue(response, ["ResultCode", "ResponseCode", "responseCode"]);
  const description = String(
    findPayloadValue(response, ["ResultDesc", "ResponseDescription", "responseDescription", "ResponseDesc"]) || "",
  ).toLowerCase();

  if (Number(resultCode) === 1032 || /cancel(?:led|ed)?|user rejected/i.test(description)) {
    return "The M-PESA request was cancelled. Tap Try again to send a new prompt.";
  }
  if (/insufficient|low balance|not enough funds/.test(description)) {
    return "Your M-PESA balance may be too low. Top up your M-PESA account, then try again.";
  }
  if (/invalid.{0,20}(phone|msisdn|number)|(phone|msisdn|number).{0,20}invalid/.test(description)) {
    return "Check that the Safaricom phone number is correct, then try again.";
  }
  if (/incorrect pin|wrong pin|invalid pin/.test(description)) {
    return "The M-PESA PIN was not accepted. Try again and enter the correct PIN on your phone.";
  }
  // 1037 = transaction expired: the customer didn't approve the prompt in time.
  if (Number(resultCode) === 1037 || /timed? ?out|expired/.test(description)) {
    return "The M-PESA prompt expired before it was approved. Keep your phone nearby and approve the next prompt promptly.";
  }
  // 4001 = undocumented provider-side validation rejection. The request may
  // still be processing on Safaricom's side, so don't tell the user to retry.
  if (Number(resultCode) === 4001) {
    return "We're verifying your M-PESA subscription — it may take a few minutes. Please check back shortly.";
  }

  return "Safaricom could not complete this payment. You can try again; if it keeps happening, contact support.";
}

function normalizePhoneNumber(phoneNumber) {
  const digits = String(phoneNumber).replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
  return null;
}

function findReferenceValue(payload, referenceNames) {
  if (!payload || typeof payload !== "object") return undefined;

  const items = [];
  const collect = (value) => {
    if (Array.isArray(value)) {
      value.forEach(collect);
      return;
    }
    if (!value || typeof value !== "object") return;

    const name = value.Name ?? value.name;
    if (name && referenceNames.some((candidate) => String(name).toLowerCase().includes(candidate.toLowerCase()))) {
      const referenceValue = value.Value ?? value.value;
      if (referenceValue !== undefined && referenceValue !== null) items.push(String(referenceValue));
    }

    Object.values(value).forEach(collect);
  };

  collect(payload);
  return items[0];
}

router.post("/api/mpesa/subscribe", async (req, res) => {
  const requestContext = createRequestContext(req, "mpesa.subscribe");
  logRequest("request.started", requestContext, {
    hasAuthorization: Boolean(req.headers.authorization),
    hasPhone: Boolean(req.body?.phoneNumber),
  });
  let supabase;

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Missing or invalid authorization header",
      });
    }

    supabase = getSupabaseClient();
    const accessToken = authHeader.slice(7);
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    logRequest("auth.completed", requestContext, {
      authenticated: Boolean(user),
      authError: authError?.message,
      userId: user?.id,
    });
    if (authError || !user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session",
      });
    }

    const { phoneNumber } = req.body || {};
    const amount = req.body?.amount;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "phoneNumber is required",
      });
    }

    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    logRequest("phone.validated", requestContext, { valid: Boolean(normalizedPhone) });
    if (!normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Invalid Kenyan phone number",
      });
    }

    const subscriptionAmount = amount === undefined ? 20 : Number(amount);
    if (!Number.isInteger(subscriptionAmount) || subscriptionAmount < 1) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a positive integer",
      });
    }

    const { data: existingSubs, error: existingSubsError } = await supabase
      .from("subscriptions")
      .select("status, phone_number, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    logRequest("subscription.lookup.completed", requestContext, {
      found: Boolean(existingSubs),
      status: existingSubs?.status ?? "none",
      dbError: existingSubsError ? sanitizeForLog(existingSubsError) : null,
    });
    if (existingSubsError) {
      return res.status(500).json({ success: false, message: "Could not check subscription status" });
    }

    if (existingSubs?.status === "active") {
      return res.status(200).json({
        success: true,
        message: "Phone already verified.",
        phone_number: existingSubs.phone_number,
        alreadyVerified: true,
      });
    }

    if (existingSubs?.status === "pending" || existingSubs?.status === "failed" || existingSubs?.status === "cancelled") {
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({
          phone_number: normalizedPhone,
          status: "pending",
          checkout_request_id: null,
          merchant_request_id: null,
          safaricom_response: null,
        })
        .eq("user_id", user.id)
        .in("status", ["pending", "failed", "cancelled"]);

      if (updateError) {
        logRequestError("subscription.retry_reset.failed", requestContext, updateError, {
          userId: user.id,
          previousStatus: existingSubs.status,
          dbError: sanitizeForLog(updateError),
        });
        return res.status(500).json({
          success: false,
          message: "Could not reset subscription for retry",
        });
      }
      logRequest("subscription.retry_reset.completed", requestContext, {
        userId: user.id,
        previousStatus: existingSubs.status,
      });
    } else {
      const { error: insertError } = await supabase.from("subscriptions").insert({
        user_id: user.id,
        phone_number: normalizedPhone,
        status: "pending",
      });

      if (insertError) {
        logRequestError("subscription.insert.failed", requestContext, insertError, {
          userId: user.id,
          dbError: sanitizeForLog(insertError),
        });
        return res.status(500).json({
          success: false,
          message: "Could not create subscription record",
        });
      }
    }

    const mpesaResponse = await initiateStandingOrder(
      normalizedPhone,
      subscriptionAmount,
      user.id,
      requestContext,
    );

    const checkoutRequestId =
      findPayloadValue(mpesaResponse, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findReferenceValue(mpesaResponse, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findPayloadValue(mpesaResponse, ["RequestID", "RequestId", "requestID", "requestId"]) ??
      mpesaResponse?.RequestID ?? mpesaResponse?.RequestId;
    const merchantRequestId =
      mpesaResponse?.MerchantRequestID ??
      mpesaResponse?.MerchantRequestId ??
      mpesaResponse?.requestRefID ??
      mpesaResponse?.responseRefID ??
      mpesaResponse?.ResponseHeader?.responseRefID ??
      mpesaResponse?.ResponseHeader?.ResponseRefID ??
      findPayloadValue(mpesaResponse, ["MerchantRequestID", "MerchantRequestId", "requestRefID", "responseRefID", "ResponseRefID"]);

    // Persist the provider response for audit; never write request credentials here.
    const safaricomResponseJson = JSON.stringify(mpesaResponse);

    if (checkoutRequestId || merchantRequestId) {
      const { error: requestIdUpdateError } = await supabase
        .from("subscriptions")
        .update({
          ...(checkoutRequestId ? { checkout_request_id: String(checkoutRequestId) } : {}),
          ...(merchantRequestId ? { merchant_request_id: String(merchantRequestId) } : {}),
          safaricom_response: safaricomResponseJson,
        })
        .eq("user_id", user.id)
        .eq("status", "pending");

      if (requestIdUpdateError) {
        logRequestError("subscription.provider_ids_persist.failed", requestContext, requestIdUpdateError, {
          userId: user.id,
          dbError: sanitizeForLog(requestIdUpdateError),
        });
        throw new Error("Could not store Safaricom verification request IDs");
      }
      logRequest("subscription.provider_ids_persisted", requestContext, {
        userId: user.id,
        checkoutRequestId,
        merchantRequestId,
      });
    } else {
      // Store the response even if we couldn't extract request IDs
      const { error: responseStoreError } = await supabase
        .from("subscriptions")
        .update({ safaricom_response: safaricomResponseJson })
        .eq("user_id", user.id)
        .eq("status", "pending");
      if (responseStoreError) {
        logRequestError("subscription.provider_response_persist.failed", requestContext, responseStoreError, {
          userId: user.id,
          dbError: sanitizeForLog(responseStoreError),
        });
      }
      logRequest("subscription.provider_ids_missing", requestContext, {
        userId: user.id,
        responseKeys: mpesaResponse ? Object.keys(mpesaResponse) : [],
        responseHeader: sanitizeForLog(mpesaResponse?.ResponseHeader),
      });
    }

    logRequest("subscription.request.accepted", requestContext, {
      userId: user.id,
      checkoutRequestId,
      merchantRequestId,
    });

    return res.status(200).json({
      success: true,
      message: "STK push sent to your phone",
      merchantRequestId: merchantRequestId ? String(merchantRequestId) : null,
      checkoutRequestId: checkoutRequestId ? String(checkoutRequestId) : null,
      data: mpesaResponse,
    });
  } catch (error) {
    logRequestError("subscription.request.failed", requestContext, error);

    if (supabase && req.headers.authorization) {
      try {
        const accessToken = req.headers.authorization.slice(7);
        const { data: { user } } = await supabase.auth.getUser(accessToken);
        if (user) {
          await supabase
            .from("subscriptions")
            .update({
              status: "failed",
              safaricom_response: JSON.stringify({ responseDescription: error.message }),
            })
            .eq("user_id", user.id)
            .eq("status", "pending");
        }
      } catch (innerError) {
        logRequestError("subscription.failure_status_update.failed", requestContext, innerError);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Could not initiate M-Pesa subscription",
    });
  }
});

router.post("/api/subscribe", async (req, res) => {
  const requestContext = createRequestContext(req, "subscribe");
  logRequest("request.started", requestContext, {
    hasAuthorization: Boolean(req.headers.authorization),
    hasPhone: Boolean(req.body?.phone),
  });

  let supabase;

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Missing or invalid authorization header",
      });
    }

    const accessToken = authHeader.slice(7);
    supabase = getSupabaseClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    logRequest("auth.completed", requestContext, {
      authenticated: Boolean(user),
      authError: authError?.message,
      userId: user?.id,
    });
    if (authError || !user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session",
      });
    }

    const { phone } = req.body || {};
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "phone is required",
      });
    }

    const normalizedPhone = normalizePhoneNumber(phone);
    logRequest("phone.validated", requestContext, { valid: Boolean(normalizedPhone) });
    if (!normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Invalid Kenyan phone number",
      });
    }

    // Check existing subscription, but never block a pending row from starting a new Ratiba request.
    const { data: existingSubs, error: existingSubsError } = await supabase
      .from("subscriptions")
      .select("status, phone_number, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    logRequest("subscription.lookup.completed", requestContext, {
      found: Boolean(existingSubs),
      status: existingSubs?.status ?? "none",
      dbError: existingSubsError ? sanitizeForLog(existingSubsError) : null,
    });
    if (existingSubsError) {
      return res.status(500).json({ success: false, message: "Could not check subscription status" });
    }

    if (existingSubs?.status === "active") {
      return res.status(200).json({
        success: true,
        message: "Phone already verified.",
        phone_number: existingSubs.phone_number,
        alreadyVerified: true,
      });
    }

    if (existingSubs?.status === "pending" || existingSubs?.status === "failed" || existingSubs?.status === "cancelled") {
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({
          phone_number: normalizedPhone,
          status: "pending",
          checkout_request_id: null,
          merchant_request_id: null,
          safaricom_response: null,
        })
        .eq("user_id", user.id)
        .in("status", ["pending", "failed", "cancelled"]);

      if (updateError) {
        logRequestError("subscription.retry_reset.failed", requestContext, updateError, {
          userId: user.id,
          previousStatus: existingSubs.status,
          dbError: sanitizeForLog(updateError),
        });
        return res.status(500).json({
          success: false,
          message: "Could not reset subscription for retry",
        });
      }
      logRequest("subscription.retry_reset.completed", requestContext, {
        userId: user.id,
        previousStatus: existingSubs.status,
      });
    } else {
      const { error: insertError } = await supabase.from("subscriptions").insert({
        user_id: user.id,
        phone_number: normalizedPhone,
        status: "pending",
      });

      if (insertError) {
        logRequestError("subscription.insert.failed", requestContext, insertError, {
          userId: user.id,
          dbError: sanitizeForLog(insertError),
        });
        return res.status(500).json({
          success: false,
          message: "Could not create subscription record",
        });
      }
    }

    const mpesaResponse = await initiateStandingOrder(
      normalizedPhone,
      20,
      user.id,
      requestContext,
    );

    const checkoutRequestId =
      findPayloadValue(mpesaResponse, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findReferenceValue(mpesaResponse, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findPayloadValue(mpesaResponse, ["RequestID", "RequestId", "requestID", "requestId"]) ??
      mpesaResponse?.RequestID ?? mpesaResponse?.RequestId;
    const merchantRequestId =
      mpesaResponse?.MerchantRequestID ??
      mpesaResponse?.MerchantRequestId ??
      mpesaResponse?.requestRefID ??
      mpesaResponse?.responseRefID ??
      mpesaResponse?.ResponseHeader?.responseRefID ??
      mpesaResponse?.ResponseHeader?.ResponseRefID ??
      findPayloadValue(mpesaResponse, ["MerchantRequestID", "MerchantRequestId", "requestRefID", "responseRefID", "ResponseRefID"]);

    const safaricomResponseJson = JSON.stringify(mpesaResponse);

    if (checkoutRequestId || merchantRequestId) {
      const { error: requestIdUpdateError } = await supabase
        .from("subscriptions")
        .update({
          ...(checkoutRequestId ? { checkout_request_id: String(checkoutRequestId) } : {}),
          ...(merchantRequestId ? { merchant_request_id: String(merchantRequestId) } : {}),
          safaricom_response: safaricomResponseJson,
        })
        .eq("user_id", user.id)
        .eq("status", "pending");

      if (requestIdUpdateError) {
        logRequestError("subscription.provider_ids_persist.failed", requestContext, requestIdUpdateError, {
          userId: user.id,
          dbError: sanitizeForLog(requestIdUpdateError),
        });
        throw new Error("Could not store Safaricom verification request IDs");
      }
      logRequest("subscription.provider_ids_persisted", requestContext, {
        userId: user.id,
        checkoutRequestId,
        merchantRequestId,
      });
    } else {
      const { error: responseStoreError } = await supabase
        .from("subscriptions")
        .update({ safaricom_response: safaricomResponseJson })
        .eq("user_id", user.id)
        .eq("status", "pending");
      if (responseStoreError) {
        logRequestError("subscription.provider_response_persist.failed", requestContext, responseStoreError, {
          userId: user.id,
          dbError: sanitizeForLog(responseStoreError),
        });
      }
      logRequest("subscription.provider_ids_missing", requestContext, {
        userId: user.id,
        responseKeys: mpesaResponse ? Object.keys(mpesaResponse) : [],
        responseHeader: sanitizeForLog(mpesaResponse?.ResponseHeader),
      });
    }

    logRequest("subscription.request.accepted", requestContext, {
      userId: user.id,
      checkoutRequestId,
      merchantRequestId,
    });

    return res.status(200).json({
      success: true,
      message: "STK push sent to your phone",
      merchantRequestId: merchantRequestId ? String(merchantRequestId) : null,
      checkoutRequestId: checkoutRequestId ? String(checkoutRequestId) : null,
      data: mpesaResponse,
    });
  } catch (error) {
    logRequestError("subscription.request.failed", requestContext, error);

    if (supabase && req.headers.authorization) {
      try {
        const accessToken = req.headers.authorization.slice(7);
        const { data: { user } } = await supabase.auth.getUser(accessToken);
        if (user) {
          await supabase
            .from("subscriptions")
            .update({
              status: "failed",
              safaricom_response: JSON.stringify({ responseDescription: error.message }),
            })
            .eq("user_id", user.id)
            .eq("status", "pending");
        }
      } catch (innerError) {
        logRequestError("subscription.failure_status_update.failed", requestContext, innerError);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Could not initiate M-Pesa subscription",
    });
  }
});

router.post("/api/subscribe", async (req, res) => {
  const requestContext = createRequestContext(req, "subscribe");
  logRequest("request.started", requestContext, {
    hasAuthorization: Boolean(req.headers.authorization),
    hasPhone: Boolean(req.body?.phone),
  });

  let supabase;

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Missing or invalid authorization header",
      });
    }

    const accessToken = authHeader.slice(7);
    supabase = getSupabaseClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    logRequest("auth.completed", requestContext, {
      authenticated: Boolean(user),
      authError: authError?.message,
      userId: user?.id,
    });
    if (authError || !user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session",
      });
    }

    const { phone } = req.body || {};
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "phone is required",
      });
    }

    const normalizedPhone = normalizePhoneNumber(phone);
    logRequest("phone.validated", requestContext, { valid: Boolean(normalizedPhone) });
    if (!normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Invalid Kenyan phone number",
      });
    }

    // Check existing subscription, but never block a pending row from starting a new Ratiba request.
    const { data: existingSubs, error: existingSubsError } = await supabase
      .from("subscriptions")
      .select("status, phone_number, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    logRequest("subscription.lookup.completed", requestContext, {
      found: Boolean(existingSubs),
      status: existingSubs?.status ?? "none",
      dbError: existingSubsError ? sanitizeForLog(existingSubsError) : null,
    });
    if (existingSubsError) {
      return res.status(500).json({ success: false, message: "Could not check subscription status" });
    }

    if (existingSubs?.status === "active") {
      return res.status(200).json({
        success: true,
        message: "Phone already verified.",
        phone_number: existingSubs.phone_number,
        alreadyVerified: true,
      });
    }

    if (existingSubs?.status === "pending" || existingSubs?.status === "failed" || existingSubs?.status === "cancelled") {
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({
          phone_number: normalizedPhone,
          status: "pending",
          checkout_request_id: null,
          merchant_request_id: null,
          safaricom_response: null,
        })
        .eq("user_id", user.id)
        .in("status", ["pending", "failed", "cancelled"]);

      if (updateError) {
        logRequestError("subscription.retry_reset.failed", requestContext, updateError, {
          userId: user.id,
          previousStatus: existingSubs.status,
          dbError: sanitizeForLog(updateError),
        });
        return res.status(500).json({
          success: false,
          message: "Could not reset subscription for retry",
        });
      }
      logRequest("subscription.retry_reset.completed", requestContext, {
        userId: user.id,
        previousStatus: existingSubs.status,
      });
    } else {
      const { error: insertError } = await supabase.from("subscriptions").insert({
        user_id: user.id,
        phone_number: normalizedPhone,
        status: "pending",
      });

      if (insertError) {
        logRequestError("subscription.insert.failed", requestContext, insertError, {
          userId: user.id,
          dbError: sanitizeForLog(insertError),
        });
        return res.status(500).json({
          success: false,
          message: "Could not create subscription record",
        });
      }
    }

    const mpesaResponse = await initiateStandingOrder(
      normalizedPhone,
      20,
      user.id,
      requestContext,
    );

    const checkoutRequestId =
      findPayloadValue(mpesaResponse, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findReferenceValue(mpesaResponse, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findPayloadValue(mpesaResponse, ["RequestID", "RequestId", "requestID", "requestId"]) ??
      mpesaResponse?.RequestID ?? mpesaResponse?.RequestId;
    const merchantRequestId =
      mpesaResponse?.MerchantRequestID ??
      mpesaResponse?.MerchantRequestId ??
      mpesaResponse?.requestRefID ??
      mpesaResponse?.responseRefID ??
      mpesaResponse?.ResponseHeader?.responseRefID ??
      mpesaResponse?.ResponseHeader?.ResponseRefID ??
      findPayloadValue(mpesaResponse, ["MerchantRequestID", "MerchantRequestId", "requestRefID", "responseRefID", "ResponseRefID"]);

    const safaricomResponseJson = JSON.stringify(mpesaResponse);

    if (checkoutRequestId || merchantRequestId) {
      const { error: requestIdUpdateError } = await supabase
        .from("subscriptions")
        .update({
          ...(checkoutRequestId ? { checkout_request_id: String(checkoutRequestId) } : {}),
          ...(merchantRequestId ? { merchant_request_id: String(merchantRequestId) } : {}),
          safaricom_response: safaricomResponseJson,
        })
        .eq("user_id", user.id)
        .eq("status", "pending");

      if (requestIdUpdateError) {
        logRequestError("subscription.provider_ids_persist.failed", requestContext, requestIdUpdateError, {
          userId: user.id,
          dbError: sanitizeForLog(requestIdUpdateError),
        });
        throw new Error("Could not store Safaricom verification request IDs");
      }
      logRequest("subscription.provider_ids_persisted", requestContext, {
        userId: user.id,
        checkoutRequestId,
        merchantRequestId,
      });
    } else {
      const { error: responseStoreError } = await supabase
        .from("subscriptions")
        .update({ safaricom_response: safaricomResponseJson })
        .eq("user_id", user.id)
        .eq("status", "pending");
      if (responseStoreError) {
        logRequestError("subscription.provider_response_persist.failed", requestContext, responseStoreError, {
          userId: user.id,
          dbError: sanitizeForLog(responseStoreError),
        });
      }
      logRequest("subscription.provider_ids_missing", requestContext, {
        userId: user.id,
        responseKeys: mpesaResponse ? Object.keys(mpesaResponse) : [],
        responseHeader: sanitizeForLog(mpesaResponse?.ResponseHeader),
      });
    }

    logRequest("subscription.request.accepted", requestContext, {
      userId: user.id,
      checkoutRequestId,
      merchantRequestId,
    });

    return res.status(200).json({
      success: true,
      message: "STK push sent to your phone",
      merchantRequestId: merchantRequestId ? String(merchantRequestId) : null,
      checkoutRequestId: checkoutRequestId ? String(checkoutRequestId) : null,
      data: mpesaResponse,
    });
  } catch (error) {
    logRequestError("subscription.request.failed", requestContext, error);

    if (supabase && req.body?.phone) {
      try {
        const { data: { user } } = await supabase.auth.getUser(req.headers.authorization?.slice(7) || "");
        if (user) {
          await supabase
            .from("subscriptions")
            .update({
              status: "failed",
              safaricom_response: JSON.stringify({ responseDescription: error.message }),
            })
            .eq("user_id", user.id)
            .eq("phone_number", normalizePhoneNumber(req.body.phone) || "")
            .eq("status", "pending");
        }
      } catch (innerError) {
        logRequestError("subscription.failure_status_update.failed", requestContext, innerError);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Could not initiate subscription",
    });
  }
});

router.get("/api/subscribe/status", async (req, res) => {
  const requestContext = createRequestContext(req, "subscribe.status");
  logRequest("request.started", requestContext, {
    hasAuthorization: Boolean(req.headers.authorization),
  });
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Missing or invalid authorization header",
      });
    }

    const accessToken = authHeader.slice(7);
    const supabase = getSupabaseClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session",
      });
    }

    const { data: subscriptions, error } = await supabase
      .from("subscriptions")
      .select("status, phone_number, created_at, merchant_request_id, checkout_request_id, safaricom_response")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) {
      logRequestError("subscription.status_lookup.failed", requestContext, error, {
        dbError: sanitizeForLog(error),
      });
      return res.status(500).json({
        success: false,
        message: "Could not check subscription status",
      });
    }

    const latest = subscriptions?.[0];
    const failureMessage = latest && ["failed", "cancelled"].includes(latest.status)
      ? getPublicPaymentFailureMessage(latest.safaricom_response, latest.status)
      : null;
    logRequest("subscription.status_lookup.completed", requestContext, {
      found: Boolean(latest),
      status: latest?.status ?? "none",
      hasFailureMessage: Boolean(failureMessage),
    });
    return res.status(200).json({
      success: true,
      status: latest?.status ?? "none",
      phone_number: latest?.phone_number ?? null,
      merchantRequestId: latest?.merchant_request_id ?? null,
      checkoutRequestId: latest?.checkout_request_id ?? null,
      attemptCreatedAt: latest?.created_at ?? null,
      failureMessage,
    });
  } catch (error) {
    logRequestError("subscription.status_request.failed", requestContext, error);
    return res.status(500).json({
      success: false,
      message: error.message || "Could not check subscription status",
    });
  }
});

router.post("/api/mpesa/callback", async (req, res) => {
  const requestContext = createRequestContext(req, "mpesa.callback");
  logRequest("callback.received", requestContext, {
    payload: sanitizeForLog(req.body),
  });

  try {
    const payload = req.body;

    if (!payload || typeof payload !== "object") {
      logRequestError("callback.invalid_payload", requestContext, new Error("Callback payload must be a JSON object"));
      return res.status(200).json({
        ResultCode: 0,
        ResultDesc: "Success",
      });
    }

    // Store the raw callback for debugging
    const callbackRaw = JSON.stringify(payload);

    // Extract fields from various possible locations in Safaricom's callback JSON
    const checkoutRequestId =
      findPayloadValue(payload, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findReferenceValue(payload, ["CheckoutRequestID", "CheckoutRequestId"]) ??
      findPayloadValue(payload, ["RequestID", "RequestId"]) ??
      payload?.Body?.stkCallback?.CheckoutRequestID ??
      payload?.Body?.stkCallback?.CheckoutRequestId;

    const resultCodeValue =
      findPayloadValue(payload, ["ResultCode", "ResponseCode", "responseCode"]) ??
      payload?.Body?.stkCallback?.ResultCode;

    const resultDescription =
      findPayloadValue(payload, ["ResultDesc", "ResponseDescription", "responseDescription", "ResponseDesc"]) ??
      payload?.Body?.stkCallback?.ResultDesc;

    const accountReference =
      findPayloadValue(payload, ["AccountReference", "accountReference", "UserId", "user_id"]) ||
      findReferenceValue(payload, ["AccountReference", "UserId", "User ID"]) ||
      payload?.Body?.stkCallback?.AccountReference;

    const callbackPhone =
      findPayloadValue(payload, ["PhoneNumber", "MSISDN", "PartyA", "PartyAPhoneNumber"]) ||
      findReferenceValue(payload, ["PhoneNumber", "MSISDN", "PartyA"]) ||
      payload?.Body?.stkCallback?.PhoneNumber;

    const merchantRequestId =
      findPayloadValue(payload, ["MerchantRequestID", "MerchantRequestId", "requestRefID", "responseRefID", "ResponseRefID"]) ??
      findReferenceValue(payload, ["MerchantRequestID", "MerchantRequestId", "requestRefID", "responseRefID", "ResponseRefID"]) ??
      payload?.Body?.stkCallback?.MerchantRequestID;

    logRequest("callback.fields_extracted", requestContext, {
      hasCheckoutRequestId: Boolean(checkoutRequestId),
      hasMerchantRequestId: Boolean(merchantRequestId),
      hasAccountReference: Boolean(accountReference),
      hasPhone: Boolean(callbackPhone),
      resultCode: resultCodeValue,
      resultDescription,
    });

    if (resultCodeValue === undefined) {
      logRequestError("callback.result_code_missing", requestContext, new Error("Callback did not include a recognized result code"), {
        payload: sanitizeForLog(payload),
      });
      return res.status(200).json({
        ResultCode: 0,
        ResultDesc: "Success",
      });
    }

    const resultCode = Number(resultCodeValue);
    const isSuccess = resultCodeValue !== undefined && resultCode === 0;
    const resultDescriptionText = String(
      resultDescription || (isSuccess ? "Success" : "Failed"),
    );

    logRequest("callback.result_processed", requestContext, {
      status: isSuccess ? "active" : (resultCode === 1032 || /cancel/i.test(resultDescriptionText) ? "cancelled" : "failed"),
      resultCode,
      resultDescription: resultDescriptionText,
    });

    const supabase = getSupabaseClient();
    const status = isSuccess
      ? "active"
      : (resultCode === 1032 || /cancel/i.test(resultDescriptionText) ? "cancelled" : "failed");

    if (!isSuccess) {
      const publicFailureMessage = getPublicPaymentFailureMessage(payload, status);
      const needsUserAction =
        status === "cancelled" ||
        resultCode === 1037 ||
        /balance|phone number|PIN|prompt expired/i.test(publicFailureMessage);
      logRequestError("callback.provider_result.failed", requestContext, new Error(resultDescriptionText), {
        resultCode,
        status,
        failureCategory: needsUserAction ? "user_action_required" : "provider_or_system_error",
        publicFailureMessage,
        checkoutRequestId,
        merchantRequestId,
        hasAccountReference: Boolean(accountReference),
        hasPhone: Boolean(callbackPhone),
      });

      // 4001 is not a documented Ratiba result code — treat it as a
      // provider-side anomaly and tag it distinctly so it's greppable.
      if (resultCode === 4001) {
        logRequest("callback.provider_anomaly.4001", requestContext, {
          resultCode,
          status,
          merchantRequestId,
          checkoutRequestId,
          note: "Undocumented Ratiba response code; verify shortcode type matches ReceiverPartyIdentifierType/TransactionType",
        });
      }
    }

    // Store callback raw data and attempt to update subscription.
    // Idempotency: failure callbacks only update rows still pending.
    // Success callbacks may also recover rows already marked failed —
    // a premature failure callback can arrive before the true success.
    let query = supabase
      .from("subscriptions")
      .update({ status, safaricom_response: callbackRaw })
      .in("status", isSuccess ? ["pending", "failed"] : ["pending"]);

    // Match by merchant_request_id first (most reliable for Ratiba)
    if (merchantRequestId) {
      query = query.eq("merchant_request_id", String(merchantRequestId));
    }
    // Then by checkout_request_id
    else if (checkoutRequestId) {
      query = query.eq("checkout_request_id", String(checkoutRequestId));
    }
    // Then by accountReference (userId without dashes)
    else if (accountReference) {
      query = query.eq("user_id", String(accountReference));
    }
    // Fallback: match by phone number
    else if (callbackPhone) {
      const normalizedPhone = normalizePhoneNumber(callbackPhone);
      if (normalizedPhone) {
        query = query.eq("phone_number", normalizedPhone);
      } else if (String(callbackPhone).startsWith("********")) {
        // Masked phone - try suffix matching
        const suffix = String(callbackPhone).replace(/\D/g, "").slice(-4);
        if (suffix.length === 4) {
          const { data: pendingRows, error: pendingError } = await supabase
            .from("subscriptions")
            .select("user_id, phone_number")
            .in("status", isSuccess ? ["pending", "failed"] : ["pending"]);

          if (!pendingError && pendingRows) {
            const matches = (pendingRows).filter((row) =>
              String(row.phone_number).endsWith(suffix),
            );

            if (matches.length > 0) {
              const userIds = matches.map((row) => row.user_id);
              const { error: maskedUpdateError } = await supabase
                .from("subscriptions")
                .update({ status, safaricom_response: callbackRaw })
                .in("user_id", userIds)
                .in("status", isSuccess ? ["pending", "failed"] : ["pending"]);

              if (maskedUpdateError) {
                logRequestError("callback.masked_phone_update.failed", requestContext, maskedUpdateError, {
                  dbError: sanitizeForLog(maskedUpdateError),
                });
              } else {
                logRequest("callback.masked_phone_update.completed", requestContext, {
                  status,
                  matchCount: matches.length,
                  phoneSuffix: suffix,
                });
              }
            } else {
              logRequest("callback.masked_phone_no_match", requestContext, { phoneSuffix: suffix });
            }
          }

          return res.status(200).json({
            ResultCode: 0,
            ResultDesc: "Success",
          });
        }
      } else {
        logRequest("callback.invalid_phone", requestContext);
        return res.status(200).json({
          ResultCode: 0,
          ResultDesc: "Success",
        });
      }
    } else {
      logRequest("callback.identifier_missing", requestContext);
      return res.status(200).json({
        ResultCode: 0,
        ResultDesc: "Success",
      });
    }

    const { data: updatedRows, error } = await query.select("user_id, phone_number, status, checkout_request_id, merchant_request_id");

    if (error) {
      logRequestError("callback.subscription_update.failed", requestContext, error, {
        dbError: sanitizeForLog(error),
      });
    } else if (updatedRows && updatedRows.length > 0) {
      for (const row of updatedRows) {
        logRequest("callback.subscription_update.completed", requestContext, {
          status: row.status,
          userId: row.user_id,
          hasCheckoutRequestId: Boolean(row.checkout_request_id),
          hasMerchantRequestId: Boolean(row.merchant_request_id),
          phoneSuffix: String(row.phone_number || "").slice(-4),
        });
      }
    } else {
      logRequest("callback.subscription_update.no_match", requestContext, {
        hasCheckoutRequestId: Boolean(checkoutRequestId),
        hasMerchantRequestId: Boolean(merchantRequestId),
        hasAccountReference: Boolean(accountReference),
        hasPhone: Boolean(callbackPhone),
      });
    }

    return res.status(200).json({
      ResultCode: 0,
      ResultDesc: "Success",
    });
  } catch (error) {
    logRequestError("callback.processing.failed", requestContext, error);
    return res.status(200).json({
      ResultCode: 0,
      ResultDesc: "Success",
    });
  }
});

router.get("/api/mpesa/test-auth", async (_req, res) => {
  const requestContext = createRequestContext(_req, "mpesa.test_auth");
  try {
    await getMpesaToken(requestContext);
    return res.status(200).json({
      success: true,
      message: "Safaricom OAuth authentication succeeded",
      environment: process.env.MPESA_ENV || "sandbox",
    });
  } catch (error) {
    logRequestError("mpesa.test_auth.failed", requestContext, error);
    return res.status(502).json({
      success: false,
      message: error.message || "Safaricom OAuth authentication failed",
    });
  }
});

router.get("/api/test-supabase", async (_req, res) => {
  const requestContext = createRequestContext(_req, "supabase.test");
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("subscriptions")
      .select("id", { head: true, count: "exact" });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: "Supabase REST and service role authentication succeeded",
    });
  } catch (error) {
    logRequestError("supabase.test.failed", requestContext, error);
    return res.status(502).json({
      success: false,
      message: error.message || "Supabase REST authentication failed",
    });
  }
});

router.post("/api/test-auth-token", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Bearer token required" });
  }

  const token = authHeader.slice(7);
  let issuer = null;
  let subject = null;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString("utf8"));
    issuer = payload.iss || null;
    subject = payload.sub || null;
  } catch {
    // The full token is never logged or returned.
  }

  try {
    const supabase = getSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    return res.status(error || !user ? 401 : 200).json({
      success: Boolean(user),
      issuer,
      subject,
      authError: error?.message || null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      issuer,
      subject,
      authError: error.message || "Token validation failed",
    });
  }
});

export default router;
