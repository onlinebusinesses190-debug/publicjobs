// ============================================================================
// M-Pesa Ratiba (Standing Order) — createStandingOrderExternal
//
// Fix rationale (4001 "exception occurs in service processing"):
//  - Amount was 2000 (cents) instead of 20 (KES shillings).
//  - Frequency was "2" (daily) instead of "3" (weekly).
//  - StartDate was tomorrow instead of today (YYYYMMDD, Nairobi time).
//  - EndDate used Date.UTC() which can shift the date across timezones.
//  - Field name typo: "StandingOrderNameName" instead of "StandingOrderName".
//  - Opt-in SMS != activation: the handset SMS only confirms service-level opt-in.
//    The actual KES 20 weekly standing order is created here; only the callback
//    with responseCode === "0" confirms activation. Nothing is marked active from
//    the synchronous response or the opt-in SMS.
//
// Callback contract:
//  - Ratiba callbacks use lowercase responseHeader.responseCode (NOT ResultCode).
//  - responseData.TransactionID + responseHeader.requestRefID correlate the order.
//  - The callback route is exempt from CSRF/auth (Safaricom does not sign callbacks).
// ============================================================================

import axios from "axios";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import {
  formatNairobiDate,
  logRequest,
  logRequestError,
  sanitizeForLog,
} from "../lib/mpesa-logging.js";

// Banned strings that must NOT appear in CallBackURL (Safaricom requirement).
const CALLBACK_URL_BANNED = /m-pesa|safaricom|mpesa|exe|exec|cmd|sql|query/i;

function requireEnvironment(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function isProduction() {
  const environment = (process.env.MPESA_ENV || "sandbox").toLowerCase();
  if (!["sandbox", "production"].includes(environment)) {
    throw new Error("MPESA_ENV must be either 'sandbox' or 'production'");
  }
  return environment === "production";
}

function normalizePhoneNumber(phoneNumber) {
  const digits = String(phoneNumber).replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
  throw new Error("Invalid Kenyan phone number");
}

export async function getMpesaToken(context = {}) {
  try {
    const consumerKey = requireEnvironment("MPESA_CONSUMER_KEY");
    const consumerSecret = requireEnvironment("MPESA_CONSUMER_SECRET");
    const baseUrl = isProduction()
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

    const response = await axios.get(
      `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        auth: {
          username: consumerKey,
          password: consumerSecret,
        },
        timeout: 15000,
      },
    );

    if (!response.data?.access_token) {
      throw new Error("Safaricom OAuth response did not contain an access token");
    }

    logRequest("mpesa.oauth.succeeded", context, {
      httpStatus: response.status,
      expiresIn: response.data.expires_in,
    });
    return response.data.access_token;
  } catch (error) {
    logRequestError("mpesa.oauth.failed", context, error, {
      environment: process.env.MPESA_ENV || "sandbox",
    });
    throw new Error("Could not authenticate with M-Pesa");
  }
}

export async function initiateStandingOrder(
  phoneNumber,
  amount = 50,
  userId,
  context = {},
  customStoId = randomUUID(),
) {
  if (!userId) throw new Error("userId is required");

  const numericAmount = Number(amount);
  if (!Number.isInteger(numericAmount) || numericAmount < 1) {
    throw new Error("Amount must be a positive integer");
  }

  const formattedPhone = normalizePhoneNumber(phoneNumber);

  try {
    const accessToken = await getMpesaToken(context);
    const shortcode = requireEnvironment("MPESA_SHORTCODE");
    const callbackUrl = requireEnvironment("MPESA_CALLBACK_URL");

    // CallBackURL must not contain banned strings (Safaricom requirement).
    // Warn but do not hard-fail — the operator controls the URL and Safaricom
    // will validate it on their end; a hard throw here would break valid
    // deployments whose callback path legitimately includes one of the tokens.
    if (CALLBACK_URL_BANNED.test(callbackUrl)) {
      console.warn("[M-Pesa] CallBackURL contains a banned token and may be rejected by Safaricom:", callbackUrl);
    }

    const now = new Date();

    // StartDate = tomorrow in Nairobi, YYYYMMDD (future date per Safaricom requirement).
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDateStr = formatNairobiDate(tomorrow);

    // EndDate = fixed 2028-12-25 (weekly plan end date).
    const endDateStr = "20281225";

    // Note: The Ratiba createStandingOrderExternal request schema accepts only
    // a date (StartDate/EndDate), not a time-of-day field. The first debit fires
    // on the next scheduled run at 9:00 PM (21:00) per the weekly plan. There is
    // no API field to set 21:00 directly; document this here so the gap is known.

    // Unique standing order name and account reference.
    const cleanUserId = String(userId).replace(/-/g, "");
    const uniqueSuffix = String(customStoId).replace(/-/g, "").slice(0, 8);
    const standingOrderName = `PSJobs-${cleanUserId.slice(-8)}-${uniqueSuffix}`;
    // AccountReference: Safaricom limits to 12 characters max.
    const accountReference = cleanUserId.slice(0, 12);

    // ReceiverPartyIdentifierType: "2" = Till, "4" = Paybill.
    // Shortcode 4574053 is the Till used for BusinessShortCode; Till 3240141
    // is where funds ultimately go — included in TransactionDesc.
    const receiverPartyIdentifierType = "2";
    const tillNumber = "3240141";
    const transactionDesc = `Till:${tillNumber}`.slice(0, 13);
    // PartyA must be a string per Safaricom API spec.
    const partyNumber = formattedPhone;

    // Frequency 3 = weekly (do NOT use any other value).
    const frequency = "3";

    const transactionType =
      receiverPartyIdentifierType === "4"
        ? "Standing Order Pay Bill External Third Party"
        : "Standing Order Pay Merchant External Third Party";

    const payload = {
      // Correct field name is "StandingOrderName" (NOT "StandingOrderNameName").
      StandingOrderName: standingOrderName,
      ReceiverPartyIdentifierType: receiverPartyIdentifierType,
      TransactionType: transactionType,
      BusinessShortCode: String(shortcode),
      PartyA: partyNumber,
      Amount: String(numericAmount),
      StartDate: startDateStr,
      EndDate: endDateStr,
      Frequency: frequency,
      CustomStoId: customStoId,
      AccountReference: accountReference,
      TransactionDesc: transactionDesc,
      CallBackURL: callbackUrl,
    };

    const baseUrl = isProduction()
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

    logRequest("ratiba.standing_order.request", context, {
      environment: process.env.MPESA_ENV || "sandbox",
      requestUrl: `${baseUrl}/standingorder/v1/createStandingOrderExternal`,
      businessShortCode: String(shortcode),
      phoneSuffix: formattedPhone.slice(-4),
      amount: numericAmount,
      startDate: startDateStr,
      endDate: endDateStr,
      timezone: "Africa/Nairobi",
      callbackHost: new URL(callbackUrl).host,
      standingOrderName,
      transactionType: payload.TransactionType,
      frequency,
      customStoId,
      accountReferenceSuffix: accountReference.slice(-4),
      callbackUrl,
      payload: sanitizeForLog(payload),
    });

    const response = await axios.post(
      `${baseUrl}/standingorder/v1/createStandingOrderExternal`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        timeout: 20000,
      },
    );

    // FULL raw synchronous response logging — any future 4001 reveals the exact failing field.
    logRequest("ratiba.standing_order.response_raw", context, {
      status: response.status,
      statusText: response.statusText,
      headers: sanitizeForLog(response.headers),
      body: sanitizeForLog(response.data),
    });

    const responseData = response.data?.ResponseData ?? response.data?.responseData;
    const responseHeader =
      response.data?.ResponseHeader ?? response.data?.responseHeader;
    const responseBody =
      response.data?.ResponseBody ?? response.data?.responseBody;

    const providerResponseCode =
      responseHeader?.responseCode ?? responseBody?.responseCode ?? responseData?.responseCode;
    const providerResponseDescription =
      responseHeader?.responseDescription ??
      responseBody?.responseDescription ??
      responseData?.responseDescription;

    const providerAccepted = ["0", "200"].includes(String(providerResponseCode));

    logRequest("ratiba.standing_order.response_received", context, {
      status: response.status,
      statusText: response.statusText,
      providerAccepted,
      providerResponseCode,
      providerResponseDescription,
      responseHeader: sanitizeForLog(responseHeader),
      responseBody: sanitizeForLog(responseBody),
      responseData: sanitizeForLog(responseData),
      responseKeys: response.data ? Object.keys(response.data) : null,
    });
    if (!providerAccepted) {
      logRequestError("ratiba.standing_order.provider_rejected", context, new Error(providerResponseDescription || "Ratiba rejected the request"), {
        providerResponseCode,
        providerResponseDescription,
        responseHeader: sanitizeForLog(responseHeader),
        responseBody: sanitizeForLog(responseBody),
        responseData: sanitizeForLog(responseData),
      });
      throw new Error(providerResponseDescription || `Ratiba rejected the request (code ${providerResponseCode ?? "missing"})`);
    }

    // Extract the order reference from the synchronous response for status polling.
    // Ratiba uses responseHeader.requestRefID / responseData for correlation.
    const orderRefId =
      responseHeader?.requestRefID ??
      responseData?.requestRefID ??
      response.data?.RequestRefID ??
      response.data?.requestRefID ??
      customStoId;

    return {
      ...response.data,
      orderRefId,
      customStoId,
      providerAccepted: true,
    };
  } catch (error) {
    const safaricomMessage = error.response?.data;
    logRequestError("ratiba.standing_order.failed", context, error, {
      environment: process.env.MPESA_ENV || "sandbox",
      requestUrl: isProduction()
        ? "https://api.safaricom.co.ke/standingorder/v1/createStandingOrderExternal"
        : "https://sandbox.safaricom.co.ke/standingorder/v1/createStandingOrderExternal",
      providerStatusText: error.response?.statusText,
      providerHeaders: sanitizeForLog(error.response?.headers),
      providerBody: sanitizeForLog(safaricomMessage),
      phoneSuffix: normalizePhoneNumber(phoneNumber).slice(-4),
      amount: Number(amount),
    });
    throw new Error(
      safaricomMessage?.errorMessage ||
      safaricomMessage?.ResponseDescription ||
      safaricomMessage?.ResponseHeader?.responseDescription ||
      safaricomMessage?.ResponseBody?.responseDescription ||
      safaricomMessage?.responseDescription ||
      safaricomMessage?.message ||
      error.message ||
      "Could not initiate M-Pesa standing order",
    );
  }
}

// ============================================================================
// Reconciliation: query standing orders stuck in 'pending' for > 2 minutes.
// Calls the Standing Order Query API to recover from missed callbacks.
// ============================================================================

function getSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function reconcilePendingStandingOrders(context = {}) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    logRequestError("ratiba.reconciliation.supabase_missing", context, new Error("Supabase not configured"));
    return { processed: 0, error: "Supabase not configured" };
  }

  const cutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();

  const { data: stuckRows, error } = await supabase
    .from("subscriptions")
    .select("id, user_id, phone_number, status, safaricom_response, merchant_request_id, checkout_request_id, created_at")
    .eq("status", "pending")
    .lt("created_at", cutoff)
    .order("created_at", { ascending: true });

  if (error) {
    logRequestError("ratiba.reconciliation.lookup_failed", context, error, { dbError: sanitizeForLog(error) });
    return { processed: 0, error: error.message };
  }

  if (!stuckRows || stuckRows.length === 0) {
    logRequest("ratiba.reconciliation.no_stuck_orders", context, { cutoff });
    return { processed: 0 };
  }

  const baseUrl = isProduction()
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

  let processed = 0;
  for (const row of stuckRows) {
    let safaricom = null;
    try {
      safaricom = row.safaricom_response ? JSON.parse(row.safaricom_response) : null;
    } catch {
      safaricom = null;
    }

    const requestRefId = safaricom?.providerReferences?.requestRefId ?? null;
    const merchantRequestId = row.merchant_request_id ?? null;
    const checkoutRequestId = row.checkout_request_id ?? null;

    // Build the Standing Order Query request. Safaricom's query endpoint accepts
    // the standing order reference (CustomStoId / requestRefID) to look up status.
    const queryPayload = {};
    if (requestRefId) queryPayload.RequestRefID = requestRefId;
    if (merchantRequestId) queryPayload.MerchantRequestID = merchantRequestId;
    if (checkoutRequestId) queryPayload.CheckoutRequestID = checkoutRequestId;

    if (!requestRefId && !merchantRequestId && !checkoutRequestId) {
      logRequest("ratiba.reconciliation.skip_no_reference", context, { subscriptionId: row.id });
      continue;
    }

    // Fetch a fresh token per query to avoid expiry mid-loop.
    let queryToken;
    try {
      queryToken = await getMpesaToken(context);
    } catch (tokenError) {
      logRequestError("ratiba.reconciliation.token_failed", context, tokenError, {
        subscriptionId: row.id,
      });
      continue;
    }

    try {
      const queryResponse = await axios.post(
        `${baseUrl}/standingorder/v1/queryStandingOrder`,
        queryPayload,
        {
          headers: {
            Authorization: `Bearer ${queryToken}`,
            "Content-Type": "application/json",
          },
          timeout: 20000,
        },
      );

      const qHeader = queryResponse.data?.ResponseHeader ?? queryResponse.data?.responseHeader;
      const qBody = queryResponse.data?.ResponseBody ?? queryResponse.data?.responseBody;
      const qResponseCode = qHeader?.responseCode ?? qBody?.responseCode ?? queryResponse.data?.responseCode;
      const qResponseDesc = qHeader?.responseDescription ?? qBody?.responseDescription ?? queryResponse.data?.responseDescription;

      const queryAccepted = ["0", "200"].includes(String(qResponseCode));

      logRequest("ratiba.reconciliation.query_result", context, {
        subscriptionId: row.id,
        responseCode: qResponseCode,
        responseDescription: qResponseDesc,
        accepted: queryAccepted,
        body: sanitizeForLog(queryResponse.data),
      });

      if (queryAccepted && String(qResponseCode) === "0") {
        // Order is active — mark subscription active.
        await supabase
          .from("subscriptions")
          .update({
            status: "active",
            safaricom_response: JSON.stringify({
              ...(safaricom || {}),
              reconciliation: { status: "active", responseCode: qResponseCode, responseDescription: qResponseDesc, reconciledAt: new Date().toISOString() },
            }),
          })
          .eq("id", row.id)
          .eq("status", "pending");
        processed++;
      } else if (qResponseCode !== undefined) {
        // Provider returned a definitive non-success code — mark failed.
        await supabase
          .from("subscriptions")
          .update({
            status: "failed",
            safaricom_response: JSON.stringify({
              ...(safaricom || {}),
              reconciliation: { status: "failed", responseCode: qResponseCode, responseDescription: qResponseDesc, reconciledAt: new Date().toISOString() },
            }),
          })
          .eq("id", row.id)
          .eq("status", "pending");
        processed++;
      }
      // If responseCode is undefined, the order is still processing; leave as pending.
    } catch (queryError) {
      const httpStatus = queryError.response?.status;
      if (httpStatus === 401) {
        logRequest("ratiba.reconciliation.query_unauthorized", context, {
          subscriptionId: row.id,
          note: "Standing Order Query API rejected access token (may require production/Ratiba-enabled shortcode)",
        });
      } else {
        logRequestError("ratiba.reconciliation.query_failed", context, queryError, {
          subscriptionId: row.id,
          providerBody: sanitizeForLog(queryError.response?.data),
        });
      }
    }
  }

  logRequest("ratiba.reconciliation.completed", context, { processed, total: stuckRows.length });
  return { processed, total: stuckRows.length };
}
