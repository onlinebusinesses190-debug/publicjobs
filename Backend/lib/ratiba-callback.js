function normalizeKey(key) {
  return String(key)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function collectValues(payload, names) {
  const normalizedNames = new Set(names.map(normalizeKey));
  const values = [];

  const visit = (value) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== "object") return;

    const namedField = value.Name ?? value.name;
    if (namedField !== undefined && normalizedNames.has(normalizeKey(namedField))) {
      values.push(value.Value ?? value.value);
    }

    for (const [key, nestedValue] of Object.entries(value)) {
      if (normalizedNames.has(normalizeKey(key))) values.push(nestedValue);
      if (nestedValue && typeof nestedValue === "object") visit(nestedValue);
    }
  };

  visit(payload);
  return values.filter((value) => value !== undefined && value !== null);
}

function asText(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  return text || null;
}

function firstText(payload, names) {
  for (const value of collectValues(payload, names)) {
    const text = asText(value);
    if (text) return text;
  }
  return null;
}

export function extractRatibaCallback(payload) {
  const correlationIds = [
    ...collectValues(payload, ["CustomStoId", "ResponseRefId", "RequestRefId"]),
  ]
    .map(asText)
    .filter(Boolean);

  return {
    correlationIds: [...new Set(correlationIds)],
    responseCode: firstText(payload, ["ResponseCode"]),
    responseDescription: firstText(payload, ["ResponseDescription", "ResponseDesc"]),
    status: firstText(payload, ["Status"]),
    standingOrderStatus: firstText(payload, ["StandingOrderStatus", "StoStatus"]),
    standingOrderIds: collectValues(payload, ["StandingOrderId", "StoId"]),
    reminderIds: collectValues(payload, ["ReminderId"]),
    accountReference: firstText(payload, ["AccountReference"]),
    phoneNumber: firstText(payload, ["PhoneNumber", "MSISDN", "PartyA", "PartyAPhoneNumber"]),
  };
}

export function classifyRatibaCallback(callback) {
  const responseCode = Number(callback.responseCode);
  if (!callback.responseCode || !Number.isFinite(responseCode)) {
    return { kind: "unverified", reason: "missing_response_code" };
  }

  if (responseCode !== 0) {
    const cancelled = responseCode === 1032 || /cancel/i.test(callback.responseDescription || "");
    return {
      kind: "failure",
      status: cancelled ? "cancelled" : "failed",
      responseCode,
    };
  }

  if (
    ["FAILED", "ERROR", "REJECTED", "CANCELLED"].includes(callback.status?.toUpperCase()) ||
    ["FAILED", "ERROR", "REJECTED", "CANCELLED"].includes(
      callback.standingOrderStatus?.toUpperCase(),
    )
  ) {
    const cancelled =
      callback.status?.toUpperCase() === "CANCELLED" ||
      callback.standingOrderStatus?.toUpperCase() === "CANCELLED";
    return {
      kind: "failure",
      status: cancelled ? "cancelled" : "failed",
      responseCode,
    };
  }

  const identifiers = [...callback.standingOrderIds, ...callback.reminderIds];
  if (identifiers.some((value) => !asText(value) || String(value).trim().length > 200)) {
    return { kind: "unverified", reason: "invalid_standing_order_identifier" };
  }

  if (
    callback.status?.toUpperCase() !== "OKAY" ||
    callback.standingOrderStatus?.toUpperCase() !== "ACTIVE"
  ) {
    return { kind: "unverified", reason: "standing_order_not_confirmed_active" };
  }

  return { kind: "success", status: "active", responseCode };
}
