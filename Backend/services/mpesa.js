import axios from "axios";
import { randomUUID } from "node:crypto";
import {
  formatNairobiDate,
  logRequest,
  logRequestError,
  sanitizeForLog,
} from "../lib/mpesa-logging.js";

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

    const response = await axios.get(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
      auth: {
        username: consumerKey,
        password: consumerSecret,
      },
      timeout: 15000,
    });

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

export function buildStandingOrderPayload({
  phoneNumber,
  amount,
  userId,
  shortcode,
  callbackUrl,
  customStoId,
  now = new Date(),
}) {
  const formattedPhone = normalizePhoneNumber(phoneNumber);
  const numericAmount = Number(amount);
  if (!Number.isInteger(numericAmount) || numericAmount < 1) {
    throw new Error("Amount must be a positive integer");
  }
  if (!userId) throw new Error("userId is required");
  if (!shortcode || !callbackUrl) throw new Error("Shortcode and callback URL are required");
  if (!customStoId) throw new Error("CustomStoId is required");

  // Ratiba accepts dates, not a start-time field; start next Nairobi day.
  const startAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const startDateParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(startAt);
  const startDate = Object.fromEntries(startDateParts.map(({ type, value }) => [type, value]));
  const startDateStr = `${startDate.year}${startDate.month}${startDate.day}`;
  const endDate = new Date(
    Date.UTC(Number(startDate.year) + 1, Number(startDate.month) - 1, Number(startDate.day)),
  );
  const cleanUserId = String(userId).replace(/-/g, "");
  const standingOrderName = `PSJobs-${cleanUserId.slice(-4)}-${customStoId.slice(0, 8)}`;

  return {
    StandingOrderName: standingOrderName,
    ReceiverPartyIdentifierType: "2",
    TransactionType: "Standing Order Pay Merchant External Third Party",
    BusinessShortCode: String(shortcode),
    PartyA: formattedPhone,
    Amount: String(numericAmount),
    StartDate: startDateStr,
    EndDate: formatNairobiDate(endDate),
    Frequency: "3",
    CustomStoId: customStoId,
    AccountReference: cleanUserId.slice(0, 12),
    TransactionDesc: "PSJobs Subscription".slice(0, 13),
    CallBackURL: callbackUrl,
  };
}

export async function initiateStandingOrder(
  phoneNumber,
  amount = 20,
  userId,
  context = {},
  customStoId = randomUUID(),
) {
  if (!userId) throw new Error("userId is required");

  const numericAmount = Number(amount);
  if (!Number.isInteger(numericAmount) || numericAmount < 1) {
    throw new Error("Amount must be a positive integer");
  }

  let requestSent = false;
  try {
    const accessToken = await getMpesaToken(context);
    const shortcode = requireEnvironment("MPESA_SHORTCODE");
    const callbackUrl = requireEnvironment("MPESA_CALLBACK_URL");
    const payload = buildStandingOrderPayload({
      phoneNumber,
      amount: numericAmount,
      userId,
      shortcode,
      callbackUrl,
      customStoId,
    });

    const baseUrl = isProduction()
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

    logRequest("ratiba.standing_order.request", context, {
      environment: process.env.MPESA_ENV || "sandbox",
      phoneSuffix: payload.PartyA.slice(-4),
      amount: numericAmount,
      startDate: payload.StartDate,
      endDate: payload.EndDate,
      timezone: "Africa/Nairobi",
      callbackHost: new URL(callbackUrl).host,
      receiverPartyIdentifierType: payload.ReceiverPartyIdentifierType,
      transactionType: payload.TransactionType,
      frequency: payload.Frequency,
      customStoId: payload.CustomStoId,
      standingOrderName: payload.StandingOrderName,
      accountReferenceSuffix: payload.AccountReference.slice(-4),
    });

    requestSent = true;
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

    const responseHeader = response.data?.ResponseHeader;
    const responseBody = response.data?.ResponseBody;
    const providerResponseCode = responseHeader?.responseCode ?? responseBody?.responseCode;
    const providerResponseDescription =
      responseHeader?.responseDescription ?? responseBody?.responseDescription;
    const providerAccepted = ["0", "200"].includes(String(providerResponseCode));

    logRequest("ratiba.standing_order.response", context, {
      status: response.status,
      providerAccepted,
      providerResponseCode,
      providerResponseDescription,
      responseHeader: sanitizeForLog(responseHeader),
      responseBody: sanitizeForLog(responseBody),
      responseKeys: response.data ? Object.keys(response.data) : null,
    });
    if (!providerAccepted) {
      logRequestError(
        "ratiba.standing_order.provider_rejected",
        context,
        new Error(providerResponseDescription || "Ratiba rejected the request"),
        {
          providerResponseCode,
          providerResponseDescription,
          responseHeader: sanitizeForLog(responseHeader),
          responseBody: sanitizeForLog(responseBody),
        },
      );
      const rejection = new Error(
        providerResponseDescription ||
          `Ratiba rejected the request (code ${providerResponseCode ?? "missing"})`,
      );
      rejection.code = "RATIBA_PROVIDER_REJECTED";
      throw rejection;
    }
    return response.data;
  } catch (error) {
    const safaricomMessage = error.response?.data;
    const outcomeUnknown =
      requestSent &&
      error.code !== "RATIBA_PROVIDER_REJECTED" &&
      (!error.response || error.response.status >= 500);
    logRequestError("ratiba.standing_order.failed", context, error, {
      environment: process.env.MPESA_ENV || "sandbox",
      phoneSuffix: normalizePhoneNumber(phoneNumber).slice(-4),
      amount: Number(amount),
      customStoId,
    });
    const failure = new Error(
      safaricomMessage?.errorMessage ||
        safaricomMessage?.ResponseDescription ||
        safaricomMessage?.ResponseHeader?.responseDescription ||
        safaricomMessage?.ResponseBody?.responseDescription ||
        safaricomMessage?.message ||
        error.message ||
        "Could not initiate M-Pesa standing order",
    );
    if (outcomeUnknown) failure.code = "RATIBA_OUTCOME_UNKNOWN";
    else if (error.code === "RATIBA_PROVIDER_REJECTED") failure.code = error.code;
    throw failure;
  }
}
