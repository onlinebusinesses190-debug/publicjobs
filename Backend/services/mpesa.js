// ============================================================================
// M-Pesa Ratiba (Standing Order) — PGWiz Daraja Gateway Integration
//
// Uses PGWiz's unified M-PESA Daraja Gateway API instead of direct Safaricom
// OAuth. Authenticates with a single API key (X-Api-Key) — no OAuth dance.
//
// PGWiz Standing Order endpoint:
//   POST https://apidj.pgwiz.cloud/gateway/v1/standing_order
//   Header: X-Api-Key: <api_key>
//
// Request fields (snake_case per PGWiz docs):
//   standingOrderName, startDate, endDate, businessShortCode,
//   transactionType ("Standing Order Customer Pay Bill" or
//                    "Standing Order Customer Pay Merchant"),
//   amount (integer, KES), partyA (254XXXXXXXXX),
//   callBackUrl, frequency ("3" = weekly),
//   accountReference, transactionDesc, receiverPartyIdentifierType ("4" = shortcode)
//
// Success: ResponseHeader.responseCode === "0" — request accepted for processing.
// Only the callback with responseCode === "0" confirms activation.
// Nothing is marked active from the synchronous response.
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

const PGWIZ_BASE_URL = "https://apidj.pgwiz.cloud/gateway/v1";
const PGWIZ_STANDING_ORDER_URL = `${PGWIZ_BASE_URL}/standing_order`;

function requireEnvironment(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function normalizePhoneNumber(phoneNumber) {
  const digits = String(phoneNumber).replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
  throw new Error("Invalid Kenyan phone number");
}

function getPgwizApiKey() {
  return requireEnvironment("PGWIZ_API_KEY");
}

function getPgwizApiSecret() {
  return requireEnvironment("PGWIZ_API_SECRET");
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
    const apiKey = getPgwizApiKey();
    const apiSecret = getPgwizApiSecret();
    const shortcode = requireEnvironment("MPESA_SHORTCODE");
    const callbackUrl = requireEnvironment("MPESA_CALLBACK_URL");

    // CallBackURL must not contain banned strings.
    if (CALLBACK_URL_BANNED.test(callbackUrl)) {
      throw new Error("CallBackURL contains a banned string and will be rejected by Safaricom");
    }

    const now = new Date();

    // StartDate = tomorrow in Nairobi, YYYYMMDD (future date per Safaricom requirement).
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDateStr = formatNairobiDate(tomorrow);

    // EndDate = fixed 2028-12-25 (weekly plan end date).
    const endDateStr = "20281225";

    // Unique standing order name and account reference.
    const cleanUserId = String(userId).replace(/-/g, "");
    const uniqueSuffix = String(customStoId).replace(/-/g, "").slice(0, 8);
    const standingOrderName = `PSJobs-${cleanUserId.slice(-8)}-${uniqueSuffix}`;
    // AccountReference: Safaricom limits to 12 characters max.
    const accountReference = cleanUserId.slice(0, 12);
    // TransactionDesc: Safaricom limits to 13 characters max. Include till number.
    const tillNumber = "3240141";
    const transactionDesc = `Till:${tillNumber}`.slice(0, 13);
    // PartyA must be a string per Safaricom API spec.
    const partyNumber = formattedPhone;

    // Frequency 3 = weekly (do NOT use any other value).
    const frequency = "3";

    // Shortcode 4574053 is the Till used for BusinessShortCode; Till 3240141
    // is where funds ultimately go — included in TransactionDesc.
    const receiverPartyIdentifierType = "4";
    const transactionType = "Standing Order Customer Pay Merchant";

    const payload = {
      standingOrderName,
      receiverPartyIdentifierType,
      transactionType,
      businessShortCode: String(shortcode),
      partyA: partyNumber,
      amount: numericAmount,
      startDate: startDateStr,
      endDate: endDateStr,
      frequency,
      customStoId,
      accountReference,
      transactionDesc,
      callBackUrl: callbackUrl,
    };

    logRequest("ratiba.standing_order.request", context, {
      gateway: "pgwiz",
      requestUrl: PGWIZ_STANDING_ORDER_URL,
      businessShortCode: String(shortcode),
      phoneSuffix: formattedPhone.slice(-4),
      amount: numericAmount,
      startDate: startDateStr,
      endDate: endDateStr,
      timezone: "Africa/Nairobi",
      callbackHost: new URL(callbackUrl).host,
      standingOrderName,
      transactionType: payload.transactionType,
      frequency,
      customStoId,
      accountReferenceSuffix: accountReference.slice(-4),
      callbackUrl,
      payload: sanitizeForLog(payload),
    });

    const response = await axios.post(PGWIZ_STANDING_ORDER_URL, payload, {
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": apiKey,
        "X-Api-Secret": apiSecret,
      },
      timeout: 20000,
    });

    // Full raw synchronous response logging.
    logRequest("ratiba.standing_order.response_raw", context, {
      gateway: "pgwiz",
      status: response.status,
      statusText: response.statusText,
      headers: sanitizeForLog(response.headers),
      body: sanitizeForLog(response.data),
    });

    // PGWiz response envelope: { success: true, data: {...}, meta: {...} }
    const responseData = response.data?.data ?? response.data;
    const responseHeader =
      responseData?.ResponseHeader ?? responseData?.responseHeader ??
      response.data?.ResponseHeader ?? response.data?.responseHeader;

    const providerResponseCode =
      responseHeader?.responseCode ??
      responseData?.responseCode ??
      response.data?.responseCode;

    const providerResponseDescription =
      responseHeader?.responseDescription ??
      responseData?.responseDescription ??
      response.data?.responseDescription;

    const providerAccepted = String(providerResponseCode) === "0";

    logRequest("ratiba.standing_order.response_received", context, {
      gateway: "pgwiz",
      status: response.status,
      statusText: response.statusText,
      providerAccepted,
      providerResponseCode,
      providerResponseDescription,
      responseHeader: sanitizeForLog(responseHeader),
      responseBody: sanitizeForLog(responseData),
      responseKeys: response.data ? Object.keys(response.data) : null,
    });

    if (!providerAccepted) {
      logRequestError("ratiba.standing_order.provider_rejected", context, new Error(providerResponseDescription || "Ratiba rejected the request"), {
        providerResponseCode,
        providerResponseDescription,
        responseHeader: sanitizeForLog(responseHeader),
        responseBody: sanitizeForLog(responseData),
      });
      throw new Error(providerResponseDescription || `Ratiba rejected the request (code ${providerResponseCode ?? "missing"})`);
    }

    // Extract order reference from PGWiz response for status polling.
    const orderRefId =
      responseHeader?.requestRefID ??
      responseHeader?.responseRefID ??
      responseData?.requestRefID ??
      responseData?.responseRefId ??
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
      gateway: "pgwiz",
      requestUrl: PGWIZ_STANDING_ORDER_URL,
      providerStatusText: error.response?.statusText,
      providerHeaders: sanitizeForLog(error.response?.headers),
      providerBody: sanitizeForLog(safaricomMessage),
      phoneSuffix: normalizePhoneNumber(phoneNumber).slice(-4),
      amount: Number(amount),
    });
    throw new Error(
      safaricomMessage?.errorMessage ||
      safaricomMessage?.error?.message ||
      safaricomMessage?.ResponseDescription ||
      safaricomMessage?.ResponseHeader?.responseDescription ||
      safaricomMessage?.responseDescription ||
      safaricomMessage?.message ||
      error.message ||
      "Could not initiate M-Pesa standing order",
    );
  }
}

// ============================================================================
// Reconciliation: query standing orders stuck in 'pending' for > 2 minutes.
// PGWiz does not expose a standalone Standing Order Query API endpoint in the
// public docs, so reconciliation relies on the callback. If a callback never
// arrives, the order remains pending and can be manually reviewed.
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
    .select("id, user_id, phone_number, status, safaricom_response, created_at")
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

  // PGWiz does not publish a Standing Order Query API endpoint, so we cannot
  // proactively query status. Mark stuck orders as failed for manual review.
  let processed = 0;
  for (const row of stuckRows) {
    await supabase
      .from("subscriptions")
      .update({
        status: "failed",
        safaricom_response: JSON.stringify({
          ...(row.safaricom_response ? JSON.parse(row.safaricom_response) : {}),
          reconciliation: {
            status: "failed",
            reason: "callback_timeout",
            reconciledAt: new Date().toISOString(),
          },
        }),
      })
      .eq("id", row.id)
      .eq("status", "pending");
    processed++;
  }

  logRequest("ratiba.reconciliation.completed", context, { processed, total: stuckRows.length });
  return { processed, total: stuckRows.length };
}
