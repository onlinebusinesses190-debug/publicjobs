import { randomUUID } from "node:crypto";

const NAIROBI_TIME_ZONE = "Africa/Nairobi";
const REDACTED = "[REDACTED]";
const SENSITIVE_KEY =
  /password|passkey|secret|token|authorization|cookie|pin|api.?key|consumer.?key|credential|phone|msisdn|party.?a|account.?reference|email/i;

function isSensitiveKey(key) {
  if (/^(phone|msisdn)(suffix|last4|lastfour)$/i.test(key)) return false;
  return SENSITIVE_KEY.test(key);
}

function getNairobiParts(date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: NAIROBI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

export function formatNairobiDate(date) {
  const { year, month, day } = getNairobiParts(date);
  return `${year}${month}${day}`;
}

function formatLogTime(date = new Date()) {
  const { year, month, day, hour, minute, second } = getNairobiParts(date);
  const milliseconds = String(date.getUTCMilliseconds()).padStart(3, "0");
  return `${year}-${month}-${day}T${hour}:${minute}:${second}.${milliseconds}+03:00`;
}

export function createRequestContext(req, operation) {
  return {
    requestId: req.requestId || randomUUID(),
    operation,
    method: req.method,
    path: req.path,
  };
}

export function sanitizeForLog(value, depth = 0) {
  if (depth > 6) return "[TRUNCATED]";
  if (Array.isArray(value))
    return value.slice(0, 30).map((item) => sanitizeForLog(item, depth + 1));
  if (value && typeof value === "object") {
    const namedField = value.name ?? value.Name;
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 50)
        .map(([key, item]) => [
          key,
          isSensitiveKey(key) ||
          ((key === "value" || key === "Value") && namedField && isSensitiveKey(String(namedField)))
            ? REDACTED
            : sanitizeForLog(item, depth + 1),
        ]),
    );
  }
  if (typeof value === "string")
    return value.length > 1000 ? `${value.slice(0, 1000)}…[TRUNCATED]` : value;
  return value;
}

export function logRequest(event, context = {}, details = {}) {
  console.log(
    JSON.stringify({
      timestamp: formatLogTime(),
      level: "info",
      event,
      ...context,
      ...sanitizeForLog(details),
    }),
  );
}

export function logRequestError(event, context = {}, error, details = {}) {
  const errorDetails = error?.response
    ? {
        name: error.name,
        message: error.message,
        code: error.code,
        httpStatus: error.response.status,
        details: error.details,
        hint: error.hint,
        providerResponse: sanitizeForLog(error.response.data),
      }
    : {
        name: error?.name,
        message: error?.message || String(error),
        code: error?.code,
        httpStatus: error?.status,
        details: error?.details,
        hint: error?.hint,
      };

  console.error(
    JSON.stringify({
      timestamp: formatLogTime(),
      level: "error",
      event,
      ...context,
      ...sanitizeForLog(details),
      error: sanitizeForLog(errorDetails),
    }),
  );
}
