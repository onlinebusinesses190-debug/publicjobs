// ============================================================================
// M-Pesa Ratiba callback + subscription routes
//
// Fix rationale (4001 / no activation / no callback):
//  - The callback previously parsed ResultCode / ResponseCode (uppercase, STK push
//    schema). Ratiba callbacks use lowercase responseHeader.responseCode and carry
//    the order in responseData.TransactionID, correlated via
//    responseHeader.requestRefID. The old parser never matched, so the callback
//    silently ignored every activation.
//  - The opt-in SMS is NOT order activation. Only responseCode === "0" in the
//    callback marks a subscription active. The synchronous createStandingOrder
//    response is only a request acceptance, not payment confirmation.
//  - The callback route is exempt from CSRF and auth middleware: Safaricom does
//    not sign callbacks. No auth middleware is applied to this route in
//    server.js (there is no CSRF middleware either), so it is already open to
//    server-to-server POSTs from Safaricom.
// ============================================================================

import express from "express";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getMpesaToken, initiateStandingOrder } from "../services/mpesa.js";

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
    console.log("[Subscribe] Supabase auth completed", { authenticated: Boolean(user), authError: authError?.message });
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
    console.log("[Subscribe] Phone normalized", { valid: Boolean(normalizedPhone) });
    if (!normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Invalid Kenyan phone number",
      });
    }

    const subscriptionAmount = amount === undefined ? 50 : Number(amount);
    if (!Number.isInteger(subscriptionAmount) || subscriptionAmount < 1) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a positive integer",
      });
    }

    const { data: existingSubs } = await supabase
      .from("subscriptions")
      .select("status, phone_number, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingSubs?.status === "active") {
      return res.status(200).json({
        success: true,
        message: "Phone already verified.",
        phone_number: existingSubs.phone_number,
        alreadyVerified: true,
      });
    }

    if (existingSubs?.status === "pending") {
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({ phone_number: normalizedPhone, status: "pending" })
        .eq("user_id", user.id)
        .eq("status", "pending");

      if (updateError) {
        console.error("Could not update pending subscription:", updateError);
      }
    } else {
      const { error: insertError } = await supabase.from("subscriptions").insert({
        user_id: user.id,
        phone_number: normalizedPhone,
        status: "pending",
      });

      if (insertError) {
        console.error("Could not create subscription:", insertError);
        return res.status(500).json({
          success: false,
          message: "Could not create subscription record",
        });
      }
    }

    const customStoId = randomUUID();
    const mpesaResponse = await initiateStandingOrder(
      normalizedPhone,
      subscriptionAmount,
      user.id,
      { requestId: req.requestId, userId: user.id },
      customStoId,
    );

    const responseHeader = mpesaResponse?.ResponseHeader ?? mpesaResponse?.responseHeader;
    const responseData = mpesaResponse?.ResponseData ?? mpesaResponse?.responseData;
    const providerRequestRefId =
      responseHeader?.requestRefID ??
      responseHeader?.responseRefID ??
      responseData?.requestRefId ??
      responseData?.responseRefId ??
      mpesaResponse?.orderRefId ?? null;
    const checkoutRequestId =
      mpesaResponse?.CheckoutRequestID ??
      mpesaResponse?.checkoutRequestID ??
      mpesaResponse?.CheckoutRequestId ??
      null;
    const merchantRequestId =
      mpesaResponse?.MerchantRequestID ??
      mpesaResponse?.merchantRequestID ??
      mpesaResponse?.MerchantRequestId ??
      null;

    const safaricomResponsePayload = {
      request: { customStoId },
      providerReferences: {
        requestRefId: providerRequestRefId ?? null,
        merchantRequestId: merchantRequestId ? String(merchantRequestId) : null,
        checkoutRequestId: checkoutRequestId ? String(checkoutRequestId) : null,
      },
      providerResponse: mpesaResponse,
    };

    if (existingSubs?.id) {
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({
          phone_number: normalizedPhone,
          status: "pending",
          checkout_request_id: checkoutRequestId ?? null,
          merchant_request_id: merchantRequestId ?? null,
          safaricom_response: JSON.stringify(safaricomResponsePayload),
        })
        .eq("id", existingSubs.id)
        .in("status", ["pending", "failed", "cancelled"]);
      if (updateError) {
        console.error("Could not reset subscription for retry:", updateError);
      }
    } else {
      const { error: insertError } = await supabase.from("subscriptions").insert({
        user_id: user.id,
        phone_number: normalizedPhone,
        status: "pending",
        checkout_request_id: checkoutRequestId ?? null,
        merchant_request_id: merchantRequestId ?? null,
        safaricom_response: JSON.stringify(safaricomResponsePayload),
      });
      if (insertError) {
        console.error("Could not create subscription:", insertError);
        return res.status(500).json({
          success: false,
          message: "Could not create subscription record",
        });
      }
    }

    console.log(`Ratiba standing order initiated for user ${user.id}`, { orderRefId: providerRequestRefId, customStoId });

    return res.status(200).json({
      success: true,
      message: "Ratiba request accepted; waiting for Safaricom confirmation.",
      orderId: customStoId,
      attemptId: customStoId,
      merchantRequestId: merchantRequestId ? String(merchantRequestId) : null,
      checkoutRequestId: checkoutRequestId ? String(checkoutRequestId) : null,
      data: mpesaResponse,
    });
  } catch (error) {
    console.error("Subscription endpoint failed:", error);

    if (supabase && req.headers.authorization) {
      try {
        const accessToken = req.headers.authorization.slice(7);
        const { data: { user } } = await supabase.auth.getUser(accessToken);
        if (user) {
          await supabase
            .from("subscriptions")
            .update({ status: "failed" })
            .eq("user_id", user.id)
            .eq("status", "pending");
        }
      } catch (innerError) {
        console.error("Could not mark the subscription as failed:", innerError);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Could not initiate M-Pesa subscription",
    });
  }
});

router.post("/api/subscribe", async (req, res) => {
  console.log("[Subscribe] Request received", {
    hasAuthorization: Boolean(req.headers.authorization),
    hasPhone: Boolean(req.body?.phone),
  });

  let supabase;
  let subscriptionRowId = null;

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
    console.log("[Subscribe] Supabase auth completed", { authenticated: Boolean(user), authError: authError?.message });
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
    console.log("[Subscribe] Phone normalized", { valid: Boolean(normalizedPhone) });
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

    console.log("[Subscribe] Existing subscription lookup", {
      status: existingSubs?.status ?? "none",
      error: existingSubsError?.message,
    });

    if (existingSubs?.status === "active") {
      return res.status(200).json({
        success: true,
        message: "Phone already verified.",
        phone_number: existingSubs.phone_number,
        alreadyVerified: true,
      });
    }

    if (existingSubs?.status === "pending") {
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({ phone_number: normalizedPhone, status: "pending" })
        .eq("user_id", user.id)
        .eq("status", "pending");

      if (updateError) {
        console.error("Could not update pending subscription:", updateError);
      }
    } else {
      const { error: insertError } = await supabase.from("subscriptions").insert({
        user_id: user.id,
        phone_number: normalizedPhone,
        status: "pending",
      });

      if (insertError) {
        console.error("Could not create subscription:", insertError);
        return res.status(500).json({
          success: false,
          message: "Could not create subscription record",
        });
      }
    }

    const customStoId = randomUUID();
    const safaricomResponsePayload = {
      request: { customStoId },
      providerReferences: {
        requestRefId: null,
        responseRefId: null,
        merchantRequestId: null,
        checkoutRequestId: null,
      },
      providerResponse: null,
    };

    // Create the subscription row FIRST so it exists even if M-Pesa rejects.
    // Status stays 'pending' until the callback or reconciliation resolves it.
    if (existingSubs?.id) {
      subscriptionRowId = existingSubs.id;
      const { data: resetRow, error: resetError } = await supabase
        .from("subscriptions")
        .update({
          phone_number: normalizedPhone,
          status: "pending",
          checkout_request_id: null,
          merchant_request_id: null,
          safaricom_response: JSON.stringify(safaricomResponsePayload),
        })
        .eq("id", subscriptionRowId)
        .in("status", ["pending", "failed", "cancelled"])
        .select("id")
        .maybeSingle();
      if (resetError || !resetRow) {
        console.error("Could not reset subscription for retry:", resetError);
        return res.status(409).json({ success: false, message: "Subscription state changed; please retry." });
      }
    } else {
      const { data: insertedRow, error: insertError } = await supabase
        .from("subscriptions")
        .insert({
          user_id: user.id,
          phone_number: normalizedPhone,
          status: "pending",
          checkout_request_id: null,
          merchant_request_id: null,
          safaricom_response: JSON.stringify(safaricomResponsePayload),
        })
        .select("id")
        .single();
      if (insertError || !insertedRow) {
        console.error("Could not create subscription record:", insertError);
        return res.status(500).json({
          success: false,
          message: "Could not create subscription record",
        });
      }
      subscriptionRowId = insertedRow.id;
    }

    const mpesaResponse = await initiateStandingOrder(
      normalizedPhone,
      50,
      user.id,
      { requestId: req.requestId, userId: user.id },
      customStoId,
    );

    // Ratiba sync response references (lowercase responseHeader / responseData schema).
    const responseHeader = mpesaResponse?.ResponseHeader ?? mpesaResponse?.responseHeader;
    const responseData = mpesaResponse?.ResponseData ?? mpesaResponse?.responseData;
    const providerRequestRefId =
      responseHeader?.requestRefID ??
      responseHeader?.responseRefID ??
      responseData?.requestRefId ??
      responseData?.responseRefId ??
      mpesaResponse?.orderRefId ?? null;
    const providerResponseRefId =
      responseHeader?.responseRefID ?? responseData?.responseRefId ?? null;
    const checkoutRequestId =
      mpesaResponse?.CheckoutRequestID ??
      mpesaResponse?.checkoutRequestID ??
      mpesaResponse?.CheckoutRequestId ??
      null;
    const merchantRequestId =
      mpesaResponse?.MerchantRequestID ??
      mpesaResponse?.merchantRequestID ??
      mpesaResponse?.MerchantRequestId ??
      providerResponseRefId ??
      null;

    // Persist provider references + raw response in safaricom_response (JSON).
    const updatePayload = {
      ...(checkoutRequestId ? { checkout_request_id: String(checkoutRequestId) } : {}),
      ...(merchantRequestId ? { merchant_request_id: String(merchantRequestId) } : {}),
      safaricom_response: JSON.stringify({
        request: { customStoId },
        providerReferences: {
          requestRefId: providerRequestRefId ?? null,
          responseRefId: providerResponseRefId ?? null,
          merchantRequestId: merchantRequestId ? String(merchantRequestId) : null,
          checkoutRequestId: checkoutRequestId ? String(checkoutRequestId) : null,
        },
        providerResponse: mpesaResponse,
      }),
    };

    const { data: updatedRow, error: updateError } = await supabase
      .from("subscriptions")
      .update(updatePayload)
      .eq("id", subscriptionRowId)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (updateError || !updatedRow) {
      console.error("Could not store Safaricom response references:", updateError);
      return res.status(409).json({ success: false, message: "Subscription state changed; please retry." });
    }

    console.log(`Ratiba standing order initiated for user ${user.id}`, { orderRefId: providerRequestRefId, customStoId });

    return res.status(200).json({
      success: true,
      message: "Ratiba request accepted; waiting for Safaricom confirmation.",
      orderId: customStoId,
      attemptId: customStoId,
      merchantRequestId: merchantRequestId ? String(merchantRequestId) : null,
      checkoutRequestId: checkoutRequestId ? String(checkoutRequestId) : null,
      data: mpesaResponse,
    });
  } catch (error) {
    console.error("Subscribe endpoint failed:", error);

    if (supabase && subscriptionRowId) {
      try {
        await supabase
          .from("subscriptions")
          .update({ status: "failed", safaricom_response: JSON.stringify({ initiationError: error.message }) })
          .eq("id", subscriptionRowId)
          .eq("status", "pending");
      } catch (innerError) {
        console.error("Could not mark subscription as failed:", innerError);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Could not initiate subscription",
    });
  }
});

router.get("/api/subscribe/status", async (req, res) => {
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
      .select("status, phone_number, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) {
      return res.status(500).json({
        success: false,
        message: "Could not check subscription status",
      });
    }

    const latest = subscriptions?.[0];
    return res.status(200).json({
      success: true,
      status: latest?.status ?? "none",
      phone_number: latest?.phone_number ?? null,
    });
  } catch (error) {
    console.error("Subscribe status endpoint failed:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Could not check subscription status",
    });
  }
});

// GET /api/subscription-status/:orderId
// Returns pending | active | failed for a given Ratiba order.
// Frontend polls this every ~3 seconds after initiating the order.
// Redirect to /dashboard only when status === "active".
router.get("/api/subscription-status/:orderId", async (req, res) => {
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

    const { orderId } = req.params;
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "orderId is required",
      });
    }

    // Look up the user's most recent subscription and check if it matches this order.
    // The customStoId (orderId) is stored inside safaricom_response JSON.
    const { data: subscriptions, error } = await supabase
      .from("subscriptions")
      .select("id, status, phone_number, safaricom_response, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) {
      return res.status(500).json({
        success: false,
        message: "Could not check subscription status",
      });
    }

    let matched = null;
    for (const sub of subscriptions || []) {
      let safaricom = null;
      try {
        safaricom = sub.safaricom_response ? JSON.parse(sub.safaricom_response) : null;
      } catch {
        safaricom = null;
      }
      const requestCustomStoId = safaricom?.request?.customStoId;
      if (requestCustomStoId === orderId) {
        matched = sub;
        break;
      }
      // Fallback: match by merchant_request_id or checkout_request_id
      if (sub.merchant_request_id === orderId || sub.checkout_request_id === orderId) {
        matched = sub;
        break;
      }
    }

    // If no exact order match, fall back to the latest subscription for the user.
    const target = matched ?? (subscriptions?.[0] ?? null);

    return res.status(200).json({
      success: true,
      orderId,
      status: target?.status ?? "none",
      phone_number: target?.phone_number ?? null,
      orderMatched: Boolean(matched),
    });
  } catch (error) {
    console.error("Subscription status endpoint failed:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Could not check subscription status",
    });
  }
});

router.post("/api/ratiba/callback", async (req, res) => {
  console.log("[M-Pesa Callback] Request received");

  // Log the RAW body before any parsing — required for debugging missed callbacks.
  console.log("[M-Pesa Callback] Raw body:", JSON.stringify(req.body));

  try {
    const payload = req.body;

    if (!payload || typeof payload !== "object") {
      console.error("M-Pesa callback rejected: invalid payload");
      return res.status(200).json({
        ResultCode: 0,
        ResultDesc: "Success",
      });
    }

    // Ratiba uses lowercase responseHeader / responseData (NOT ResultCode / ResponseCode).
    // responseData is an array of {name, value} pairs (Safaricom Ratiba callback schema),
    // nested inside responseBody when present.
    const responseHeader = payload.responseHeader ?? payload.ResponseHeader;
    const responseDataArray = Array.isArray(payload.responseData)
      ? payload.responseData
      : Array.isArray(payload.ResponseData)
      ? payload.ResponseData
      : Array.isArray(payload.responseBody?.responseData)
      ? payload.responseBody.responseData
      : Array.isArray(payload.ResponseBody?.ResponseData)
      ? payload.ResponseBody.ResponseData
      : [];

    const responseDataObj = {};
    for (const item of responseDataArray) {
      if (item && item.name) {
        responseDataObj[item.name] = item.value;
      }
    }

    const responseCode =
      responseHeader?.responseCode ??
      payload.responseCode ??
      payload.ResponseCode ??
      responseDataObj.ResponseCode ??
      responseDataObj.responseCode;
    const responseDescription =
      responseHeader?.responseDescription ??
      payload.responseDescription ??
      payload.ResponseDescription ??
      responseDataObj.ResponseDescription ??
      responseDataObj.responseDescription;

    // Extract identifiers for correlation and idempotency.
    const transactionId =
      responseDataObj.TransactionID ??
      responseDataObj.transactionID ??
      payload.transactionID ??
      payload.TransactionID;
    const requestRefId =
      responseHeader?.requestRefID ??
      responseHeader?.responseRefID ??
      payload.requestRefID ??
      payload.RequestRefID;

    const isSuccess = String(responseCode) === "0";

    console.log(
      `[M-Pesa Callback] responseCode=${responseCode}, transactionID=${transactionId}, requestRefID=${requestRefId}, success=${isSuccess}`,
    );

    // Always acknowledge receipt to Safaricom (prevents retries).
    const ack = () => res.status(200).json({ ResultCode: 0, ResultDesc: "Success" });

    if (responseCode === undefined) {
      console.error("M-Pesa callback missing responseCode:", payload);
      return ack();
    }

    const supabase = getSupabaseClient();

    // Idempotency: only transition out of 'pending'. Once active/failed/cancelled,
    // subsequent callbacks for the same order are no-ops.
    // Key on TransactionID / requestRefID when we can match it, otherwise match
    // by merchant_request_id / checkout_request_id stored earlier.
    let query = supabase
      .from("subscriptions")
      .select("id, user_id, phone_number, status, safaricom_response, merchant_request_id, checkout_request_id")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5);

    const { data: candidateRows, error: selectError } = await query;

    if (selectError) {
      console.error("M-Pesa callback lookup failed:", selectError);
      return ack();
    }

    let targetRow = null;
    for (const row of candidateRows || []) {
      // Match by transaction reference stored in safaricom_response.
      let safaricom = null;
      try {
        safaricom = row.safaricom_response ? JSON.parse(row.safaricom_response) : null;
      } catch {
        safaricom = null;
      }
      const storedRefId = safaricom?.providerReferences?.requestRefId;
      const storedTxnId = safaricom?.providerReferences?.responseRefId;
      const storedCustomStoId = safaricom?.request?.customStoId;
      const storedMerchantId = row.merchant_request_id;
      const storedCheckoutId = row.checkout_request_id;

      // Primary: match on provider references (requestRefID / TransactionID).
      if (
        (transactionId && storedTxnId && String(transactionId) === String(storedTxnId)) ||
        (requestRefId && storedRefId && String(requestRefId) === String(storedRefId))
      ) {
        targetRow = row;
        break;
      }
      // Fallback: match on customStoId (present even when M-Pesa rejected before
      // storing provider references) correlated via callback's requestRefID.
      if (
        requestRefId &&
        storedCustomStoId &&
        String(requestRefId) === String(storedCustomStoId)
      ) {
        targetRow = row;
        break;
      }
      // Fallback: match on phone suffix from masked Msisdn in callback body.
      if (
        transactionId &&
        row.phone_number &&
        String(transactionId).endsWith(String(row.phone_number).slice(-4))
      ) {
        targetRow = row;
        break;
      }
    }

    if (!targetRow) {
      console.log("[M-Pesa Callback] No pending subscription matched this callback (already processed or duplicate)");
      return ack();
    }

    const status = isSuccess ? "active" : "failed";

    const { data: updatedRow, error: updateError } = await supabase
      .from("subscriptions")
      .update({
        status,
        safaricom_response: JSON.stringify({
          ...(targetRow.safaricom_response ? JSON.parse(targetRow.safaricom_response) : {}),
          callback: {
            responseCode,
            responseDescription,
            transactionID: transactionId ?? null,
            requestRefID: requestRefId ?? null,
            receivedAt: new Date().toISOString(),
            processed: true,
          },
        }),
      })
      .eq("id", targetRow.id)
      .eq("status", "pending")
      .select("id, user_id, phone_number, status")
      .maybeSingle();

    if (updateError) {
      console.error("M-Pesa callback status update failed:", updateError);
      return ack();
    }

    if (!updatedRow) {
      console.log("[M-Pesa Callback] Row status changed before update (concurrent callback); skipping");
      return ack();
    }

    console.log(
      `[M-Pesa Callback] Subscription ${updatedRow.id} set to ${status} for user ${updatedRow.user_id} (phone ${updatedRow.phone_number})`,
    );

    return ack();
  } catch (error) {
    console.error("M-Pesa callback processing failed:", error);
    return res.status(200).json({
      ResultCode: 0,
      ResultDesc: "Success",
    });
  }
});

router.get("/api/mpesa/test-auth", async (_req, res) => {
  try {
    await getMpesaToken();
    return res.status(200).json({
      success: true,
      message: "Safaricom OAuth authentication succeeded",
      environment: process.env.MPESA_ENV || "sandbox",
    });
  } catch (error) {
    console.error("[M-Pesa Test Auth] Failed:", error.message);
    return res.status(502).json({
      success: false,
      message: error.message || "Safaricom OAuth authentication failed",
    });
  }
});

router.get("/api/test-supabase", async (_req, res) => {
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
    console.error("[Supabase Test] Failed:", error.message);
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
