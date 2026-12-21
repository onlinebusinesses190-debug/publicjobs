import test from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import { buildStandingOrderPayload, initiateStandingOrder } from "../services/mpesa.js";
import { processRatibaCallback } from "../routes/mpesaRoutes.js";
import { classifyRatibaCallback, extractRatibaCallback } from "../lib/ratiba-callback.js";
import { sanitizeForLog } from "../lib/mpesa-logging.js";

class FakeQuery {
  constructor(records, updateError) {
    this.records = records;
    this.updateError = updateError;
    this.filters = [];
    this.mode = "select";
    this.limitCount = Infinity;
  }

  select() {
    return this;
  }

  update(values) {
    this.mode = "update";
    this.values = values;
    return this;
  }

  eq(field, value) {
    this.filters.push((record) => record[field] === value);
    return this;
  }

  in(field, values) {
    this.filters.push((record) => values.includes(record[field]));
    return this;
  }

  limit(count) {
    this.limitCount = count;
    return this;
  }

  order() {
    return this;
  }

  async maybeSingle() {
    const result = await this.execute();
    if (result.error) return result;
    if (result.data.length > 1) return { data: null, error: new Error("multiple rows") };
    return { data: result.data[0] ?? null, error: null };
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  async execute() {
    const matches = this.records
      .filter((record) => this.filters.every((filter) => filter(record)))
      .slice(0, this.limitCount);
    if (this.mode === "update") {
      if (this.updateError) return { data: null, error: this.updateError };
      for (const record of matches) Object.assign(record, this.values);
    }
    return { data: matches, error: null };
  }
}

function fakeSupabase(records, updateError) {
  return {
    from: () => new FakeQuery(records, updateError),
  };
}

function subscriptionRecord(status = "pending") {
  return {
    id: "subscription-1",
    user_id: "12345678-1234-1234-1234-123456789abc",
    phone_number: "254712345678",
    status,
    merchant_request_id: "sto-123",
    checkout_request_id: null,
    safaricom_response: null,
  };
}

function successCallback(overrides = {}) {
  return extractRatibaCallback({
    ResponseCode: "0",
    ResponseRefId: "sto-123",
    RequestRefId: "sto-123",
    Status: "OKAY",
    StandingOrderStatus: "ACTIVE",
    AccountReference: "123456781234",
    PhoneNumber: "254712345678",
    ReminderId: "reminder-123",
    ...overrides,
  });
}

test("builds a weekly Merchant External Third Party TILL request", () => {
  const payload = buildStandingOrderPayload({
    phoneNumber: "0712345678",
    amount: 20,
    userId: "12345678-1234-1234-1234-123456789abc",
    shortcode: "123456",
    callbackUrl: "https://example.test/api/ratiba/callback",
    customStoId: "a1b2c3d4-1234-1234-1234-123456789abc",
    now: new Date("2026-12-19T10:00:00.000Z"),
  });

  assert.equal(payload.StandingOrderNameName, undefined);
  assert.equal(payload.StandingOrderName, "PSJobs-9abc-a1b2c3d4");
  assert.equal(payload.ReceiverPartyIdentifierType, "2");
  assert.equal(payload.TransactionType, "Standing Order Pay Merchant External Third Party");
  assert.equal(payload.Frequency, "3");
  assert.equal(payload.PartyA, "254712345678");
  assert.equal(payload.Amount, "20");
  assert.equal(payload.CustomStoId, "a1b2c3d4-1234-1234-1234-123456789abc");
  assert.equal(payload.AccountReference, "123456781234");
});

test("sends the corrected payload to the Ratiba endpoint without exposing credentials", async () => {
  const originalGet = axios.get;
  const originalPost = axios.post;
  const env = {
    MPESA_ENV: process.env.MPESA_ENV,
    MPESA_CONSUMER_KEY: process.env.MPESA_CONSUMER_KEY,
    MPESA_CONSUMER_SECRET: process.env.MPESA_CONSUMER_SECRET,
    MPESA_SHORTCODE: process.env.MPESA_SHORTCODE,
    MPESA_CALLBACK_URL: process.env.MPESA_CALLBACK_URL,
  };
  let captured;

  process.env.MPESA_ENV = "production";
  process.env.MPESA_CONSUMER_KEY = "test-consumer-key";
  process.env.MPESA_CONSUMER_SECRET = "test-consumer-secret";
  process.env.MPESA_SHORTCODE = "123456";
  process.env.MPESA_CALLBACK_URL = "https://example.test/api/ratiba/callback";
  axios.get = async () => ({ status: 200, data: { access_token: "test-access-token" } });
  axios.post = async (url, payload, config) => {
    captured = { url, payload, config };
    return {
      status: 200,
      data: { ResponseHeader: { responseCode: "0", responseDescription: "Accepted" } },
    };
  };

  try {
    await initiateStandingOrder(
      "0712345678",
      20,
      "12345678-1234-1234-1234-123456789abc",
      {},
      "a1b2c3d4-1234-1234-1234-123456789abc",
    );
    assert.equal(
      captured.url,
      "https://api.safaricom.co.ke/standingorder/v1/createStandingOrderExternal",
    );
    assert.equal(captured.payload.ReceiverPartyIdentifierType, "2");
    assert.equal(
      captured.payload.TransactionType,
      "Standing Order Pay Merchant External Third Party",
    );
    assert.equal(captured.payload.Frequency, "3");
    assert.equal(captured.payload.CustomStoId, "a1b2c3d4-1234-1234-1234-123456789abc");
    assert.equal(captured.config.headers.Authorization, "Bearer test-access-token");
    assert.deepEqual(sanitizeForLog({ PIN: "1234", access_token: "secret" }), {
      PIN: "[REDACTED]",
      access_token: "[REDACTED]",
    });
  } finally {
    axios.get = originalGet;
    axios.post = originalPost;
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("keeps a timed-out request pending because Safaricom may still send its callback", async () => {
  const originalGet = axios.get;
  const originalPost = axios.post;
  const env = {
    MPESA_ENV: process.env.MPESA_ENV,
    MPESA_CONSUMER_KEY: process.env.MPESA_CONSUMER_KEY,
    MPESA_CONSUMER_SECRET: process.env.MPESA_CONSUMER_SECRET,
    MPESA_SHORTCODE: process.env.MPESA_SHORTCODE,
    MPESA_CALLBACK_URL: process.env.MPESA_CALLBACK_URL,
  };

  process.env.MPESA_ENV = "production";
  process.env.MPESA_CONSUMER_KEY = "test-consumer-key";
  process.env.MPESA_CONSUMER_SECRET = "test-consumer-secret";
  process.env.MPESA_SHORTCODE = "123456";
  process.env.MPESA_CALLBACK_URL = "https://example.test/api/ratiba/callback";
  axios.get = async () => ({ status: 200, data: { access_token: "test-access-token" } });
  axios.post = async () => {
    const error = new Error("request timed out");
    error.code = "ECONNABORTED";
    throw error;
  };

  try {
    await assert.rejects(
      initiateStandingOrder(
        "0712345678",
        20,
        "12345678-1234-1234-1234-123456789abc",
        {},
        "a1b2c3d4-1234-1234-1234-123456789abc",
      ),
      (error) => error.code === "RATIBA_OUTCOME_UNKNOWN",
    );
  } finally {
    axios.get = originalGet;
    axios.post = originalPost;
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("extracts both callback references and classifies a verified active order", () => {
  const callback = extractRatibaCallback({
    ResponseHeader: { ResponseCode: "0", ResponseRefId: "sto-123" },
    ResponseBody: {
      RequestRefId: "sto-123",
      Status: "OKAY",
      StandingOrderStatus: "ACTIVE",
      ReminderId: "reminder-123",
    },
  });

  assert.deepEqual(callback.correlationIds, ["sto-123"]);
  assert.deepEqual(classifyRatibaCallback(callback), {
    kind: "success",
    status: "active",
    responseCode: 0,
  });
});

test("does not activate on HTTP-style success without Ratiba confirmation fields", () => {
  const callback = extractRatibaCallback({ ResponseCode: "0" });
  assert.equal(classifyRatibaCallback(callback).kind, "unverified");
});

test("classifies a provider error as failure, never success", () => {
  const callback = extractRatibaCallback({
    ResponseCode: "4001",
    ResponseDescription: "Error occurred while processing request",
  });
  assert.deepEqual(classifyRatibaCallback(callback), {
    kind: "failure",
    status: "failed",
    responseCode: 4001,
  });
});

test("rejects a confirmed response with an empty supplied reminder identifier", () => {
  const callback = extractRatibaCallback({
    ResponseCode: "0",
    Status: "OKAY",
    StandingOrderStatus: "ACTIVE",
    ReminderId: " ",
  });
  assert.equal(classifyRatibaCallback(callback).kind, "unverified");
});

test("classifies an explicit nonzero-status result as failure", () => {
  const callback = extractRatibaCallback({
    ResponseCode: "0",
    Status: "ERROR",
    StandingOrderStatus: "INACTIVE",
  });
  assert.equal(classifyRatibaCallback(callback).kind, "failure");
});

test("updates exactly the correlated pending subscription after a verified success", async () => {
  const record = subscriptionRecord();
  const callback = successCallback();
  const outcome = classifyRatibaCallback(callback);

  const result = await processRatibaCallback(fakeSupabase([record]), callback, outcome, {
    ResponseCode: "0",
  });

  assert.equal(result.kind, "updated");
  assert.equal(record.status, "active");
  assert.equal(record.id, "subscription-1");
});

test("marks a verified provider failure failed and never activates it", async () => {
  const record = subscriptionRecord();
  const callback = extractRatibaCallback({
    ResponseCode: "4001",
    ResponseRefId: "sto-123",
    RequestRefId: "sto-123",
    AccountReference: "123456781234",
    PhoneNumber: "254712345678",
  });

  const result = await processRatibaCallback(
    fakeSupabase([record]),
    callback,
    classifyRatibaCallback(callback),
    { ResponseCode: "4001" },
  );

  assert.equal(result.kind, "updated");
  assert.equal(record.status, "failed");
});

test("allows a later success to promote the same failed attempt, but not another attempt", async () => {
  const record = subscriptionRecord("failed");
  const callback = successCallback();

  const result = await processRatibaCallback(
    fakeSupabase([record]),
    callback,
    classifyRatibaCallback(callback),
    { ResponseCode: "0" },
  );

  assert.equal(result.kind, "updated");
  assert.equal(record.status, "active");
});

test("treats duplicate callbacks as idempotent and never downgrades active", async () => {
  const record = subscriptionRecord("active");
  const failure = extractRatibaCallback({
    ResponseCode: "4001",
    ResponseRefId: "sto-123",
  });

  const result = await processRatibaCallback(
    fakeSupabase([record]),
    failure,
    classifyRatibaCallback(failure),
    { ResponseCode: "4001" },
  );

  assert.equal(result.kind, "duplicate");
  assert.equal(record.status, "active");
});

test("uses phone plus account reference only when provider references do not match", async () => {
  const record = subscriptionRecord();
  const callback = successCallback({
    ResponseRefId: "unmatched-provider-ref",
    RequestRefId: "unmatched-provider-ref",
  });

  const result = await processRatibaCallback(
    fakeSupabase([record]),
    callback,
    classifyRatibaCallback(callback),
    { ResponseCode: "0" },
  );

  assert.equal(result.kind, "updated");
  assert.equal(record.status, "active");
});

test("does not update a correlated record when callback phone does not match", async () => {
  const record = subscriptionRecord();
  const callback = successCallback({ PhoneNumber: "254700000000" });

  const result = await processRatibaCallback(
    fakeSupabase([record]),
    callback,
    classifyRatibaCallback(callback),
    { ResponseCode: "0" },
  );

  assert.equal(result.kind, "no_match");
  assert.equal(record.status, "pending");
});

test("does not update when fallback identifiers match multiple subscription rows", async () => {
  const first = subscriptionRecord();
  const second = { ...subscriptionRecord(), id: "subscription-2" };
  const callback = successCallback({
    ResponseRefId: "unmatched-provider-ref",
    RequestRefId: "unmatched-provider-ref",
  });

  const result = await processRatibaCallback(
    fakeSupabase([first, second]),
    callback,
    classifyRatibaCallback(callback),
    { ResponseCode: "0" },
  );

  assert.equal(result.kind, "no_match");
  assert.equal(first.status, "pending");
  assert.equal(second.status, "pending");
});

test("surfaces Supabase update failures instead of reporting callback success", async () => {
  const record = subscriptionRecord();
  const callback = successCallback();

  await assert.rejects(
    processRatibaCallback(
      fakeSupabase([record], new Error("database unavailable")),
      callback,
      classifyRatibaCallback(callback),
      { ResponseCode: "0" },
    ),
    /database unavailable/,
  );
  assert.equal(record.status, "pending");
});
