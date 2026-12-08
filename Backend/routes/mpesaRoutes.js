import express from "express";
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

    const subscriptionAmount = amount === undefined ? 20 : Number(amount);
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

    const mpesaResponse = await initiateStandingOrder(
      normalizedPhone,
      subscriptionAmount,
      user.id,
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

    // Store the full Safaricom response for debugging and audit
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
        console.error("Could not store Safaricom request IDs:", requestIdUpdateError);
        throw new Error("Could not store Safaricom verification request IDs");
      }
      console.log("Safaricom request IDs stored for user", {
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
        console.error("Could not store Safaricom response:", responseStoreError);
      }
      console.warn("No Safaricom request IDs found in response for user", {
        userId: user.id,
        response: safaricomResponseJson.slice(0, 500),
      });
    }

    console.log(`STK push initiated for user ${user.id}`);

    return res.status(200).json({
      success: true,
      message: "STK push sent to your phone",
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

    const mpesaResponse = await initiateStandingOrder(
      normalizedPhone,
      20,
      user.id,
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

    // Store the full Safaricom response for debugging and audit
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
        console.error("Could not store Safaricom request IDs:", requestIdUpdateError);
        throw new Error("Could not store Safaricom verification request IDs");
      }
      console.log("Safaricom request IDs stored for user", {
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
        console.error("Could not store Safaricom response:", responseStoreError);
      }
      console.warn("No Safaricom request IDs found in response for user", {
        userId: user.id,
        response: safaricomResponseJson.slice(0, 500),
      });
    }

    console.log(`STK push initiated for user ${user.id}`);

    return res.status(200).json({
      success: true,
      message: "STK push sent to your phone",
      data: mpesaResponse,
    });
  } catch (error) {
    console.error("Subscribe endpoint failed:", error);

    if (supabase && req.body?.phone) {
      try {
        const { data: { user } } = await supabase.auth.getUser(req.headers.authorization?.slice(7) || "");
        if (user) {
          await supabase
            .from("subscriptions")
            .update({ status: "failed" })
            .eq("user_id", user.id)
            .eq("phone_number", normalizePhoneNumber(req.body.phone) || "")
            .eq("status", "pending");
        }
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

router.post("/api/mpesa/callback", async (req, res) => {
  console.log("Raw Ratiba Callback:", JSON.stringify(req.body, null, 2));

  try {
    const payload = req.body;

    if (!payload || typeof payload !== "object") {
      console.error("M-Pesa callback rejected: invalid payload");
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

    console.log(
      `Callback received: CheckoutRequestID=${checkoutRequestId}, ResultCode=${resultCodeValue}, AccountReference=${accountReference}, Phone=${callbackPhone}, MerchantRequestID=${merchantRequestId}`,
    );

    if (resultCodeValue === undefined) {
      console.error("M-Pesa callback missing ResultCode:", payload);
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

    console.log(
      `Callback processed: ${isSuccess ? "Success" : "Failed"} (ResultCode=${resultCode}) - ${resultDescriptionText}`,
    );

    const supabase = getSupabaseClient();
    const status = isSuccess
      ? "active"
      : (resultCode === 1032 || /cancel/i.test(resultDescriptionText) ? "cancelled" : "failed");

    // Store callback raw data and attempt to update subscription
    // Idempotency: only update subscriptions that are still pending
    let query = supabase
      .from("subscriptions")
      .update({ status, safaricom_response: callbackRaw })
      .eq("status", "pending");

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
            .eq("status", "pending");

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
                .eq("status", "pending");

              if (maskedUpdateError) {
                console.error("Could not update subscription from masked callback:", maskedUpdateError);
              } else {
                console.log(`Subscription status updated to ${status} using masked-phone suffix for ${matches.length} pending subscription(s)`);
              }
            } else {
              console.log("Masked callback did not match any pending subscription");
            }
          }

          return res.status(200).json({
            ResultCode: 0,
            ResultDesc: "Success",
          });
        }
      } else {
        console.error("M-Pesa callback contains an invalid phone number");
        return res.status(200).json({
          ResultCode: 0,
          ResultDesc: "Success",
        });
      }
    } else {
      console.error("M-Pesa callback did not contain any matching identifier");
      return res.status(200).json({
        ResultCode: 0,
        ResultDesc: "Success",
      });
    }

    const { data: updatedRows, error } = await query.select("user_id, phone_number, status, checkout_request_id, merchant_request_id");

    if (error) {
      console.error("Could not update subscription status:", error);
    } else if (updatedRows && updatedRows.length > 0) {
      for (const row of updatedRows) {
        console.log(
          `Subscription status updated to ${status} for user ${row.user_id} (phone ${row.phone_number}, checkout_request_id=${row.checkout_request_id}, merchant_request_id=${row.merchant_request_id})`,
        );
      }
    } else {
      console.log("No pending subscription matched this callback (already processed or duplicate)");
      console.debug("Callback identifiers:", { checkoutRequestId, merchantRequestId, accountReference, callbackPhone });
    }

    return res.status(200).json({
      ResultCode: 0,
      ResultDesc: "Success",
    });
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
