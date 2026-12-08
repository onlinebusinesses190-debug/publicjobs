import axios from "axios";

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

function formatDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function normalizePhoneNumber(phoneNumber) {
  const digits = String(phoneNumber).replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
  throw new Error("Invalid Kenyan phone number");
}

export async function getMpesaToken() {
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

    return response.data.access_token;
  } catch (error) {
    const safaricomMessage = error.response?.data;
    console.error("M-Pesa OAuth failed:", safaricomMessage || error.message);
    throw new Error("Could not authenticate with M-Pesa");
  }
}

export async function initiateStandingOrder(phoneNumber, amount = 20, userId) {
  if (!userId) throw new Error("userId is required");

  const numericAmount = Number(amount);
  if (!Number.isInteger(numericAmount) || numericAmount < 1) {
    throw new Error("Amount must be a positive integer");
  }

  const formattedPhone = normalizePhoneNumber(phoneNumber);

  try {
    const accessToken = await getMpesaToken();
    const tillNumber = "4574053";
    const shortcode = process.env.MPESA_SHORTCODE || tillNumber;
    const passkey = requireEnvironment("MPESA_PASSKEY");
    const callbackUrl = requireEnvironment("MPESA_CALLBACK_URL");
    const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, "").slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");

    const today = new Date();
    const endDate = new Date(today);
    endDate.setUTCFullYear(endDate.getUTCFullYear() + 1);

    const uniqueId = `${String(userId).replace(/-/g, "").slice(-8)}${Date.now().toString().slice(-6)}`;
    const standingOrderName = `PSJobs-${uniqueId}`;
    const accountReference = String(userId).replace(/-/g, "").slice(0, 12);
    const transactionDesc = "PSJobs".slice(0, 13);
    const partyNumber = Number(formattedPhone);

    const payload = {
      StandingOrderName: standingOrderName,
      StartDate: formatDate(today),
      StartTime: "0240",
      EndDate: formatDate(endDate),
      BusinessShortCode: String(shortcode),
      TransactionType: "Standing Order Pay Merchant External Third Party",
      ReceiverPartyName: tillNumber,
      ReceiverPartyIdentifierType: 2,
      PartyA: partyNumber,
      Amount: numericAmount,
      Frequency: "2",
      AccountReference: accountReference,
      TransactionDesc: transactionDesc,
      CallBackURL: callbackUrl,
      Password: password,
      Timestamp: timestamp,
    };

    const baseUrl = isProduction()
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

    console.log("[Ratiba] Calling Safaricom standing-order API", {
      environment: process.env.MPESA_ENV || "sandbox",
      phoneSuffix: formattedPhone.slice(-4),
      amount: numericAmount,
      frequency: 2,
      callbackHost: new URL(callbackUrl).host,
    });
    console.log("Sending request to Safaricom...", payload);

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

    console.log("Safaricom Response:", response.data);
    console.log(`M-Pesa standing order initiated for user ${userId}`);
    return response.data;
  } catch (error) {
    const safaricomMessage = error.response?.data;
    console.error("M-Pesa standing order initiation failed:", safaricomMessage || error.message);
    console.error("Safaricom Error:", error.response?.data || error.message);
    throw new Error(
      safaricomMessage?.errorMessage ||
      safaricomMessage?.ResponseDescription ||
      safaricomMessage?.message ||
      "Could not initiate M-Pesa standing order",
    );
  }
}
