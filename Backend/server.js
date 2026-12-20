import express from "express";
import { randomUUID } from "node:crypto";
import mpesaRoutes from "./routes/mpesaRoutes.js";
import { reconcilePendingStandingOrders } from "./services/mpesa.js";
import { logRequest, logRequestError } from "./lib/mpesa-logging.js";

const app = express();

app.disable("x-powered-by");

app.use((req, res, next) => {
  req.requestId = randomUUID();
  const startedAt = Date.now();
  const requestContext = {
    requestId: req.requestId,
    operation: "http.request",
    method: req.method,
    path: req.path,
  };

  logRequest("http.request.started", requestContext);
  res.once("finish", () => {
    logRequest("http.request.completed", requestContext, {
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
});

app.use(express.json({ limit: "1mb" }));

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.FRONTEND_URL || "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api/config/status", (_req, res) => {
  const callbackUrl = process.env.MPESA_CALLBACK_URL || "";
  let callbackHost = null;
  try {
    callbackHost = callbackUrl ? new URL(callbackUrl).host : null;
  } catch {
    callbackHost = null;
  }

  let supabaseHost = null;
  try {
    const configuredUrl = process.env.SUPABASE_URL || "";
    const projectId = process.env.SUPABASE_PROJECT_ID || "qazyygsxlgaqfanhjema";
    const effectiveUrl =
      configuredUrl.includes("lovable.cloud") && projectId
        ? `https://${projectId}.supabase.co`
        : configuredUrl;
    supabaseHost = effectiveUrl ? new URL(effectiveUrl).host : null;
  } catch {
    supabaseHost = null;
  }

  res.status(200).json({
    mpesaEnvironment: process.env.MPESA_ENV || "sandbox",
    mpesaConsumerKeySet: Boolean(process.env.MPESA_CONSUMER_KEY),
    mpesaConsumerSecretSet: Boolean(process.env.MPESA_CONSUMER_SECRET),
    mpesaShortcodeSet: Boolean(process.env.MPESA_SHORTCODE),
    mpesaPasskeySet: Boolean(process.env.MPESA_PASSKEY),
    mpesaCallbackUrlSet: Boolean(callbackUrl),
    mpesaCallbackHost: callbackHost,
    supabaseUrlSet: Boolean(process.env.SUPABASE_URL),
    supabaseServiceRoleKeySet: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    supabaseHost,
    supabaseCanonicalHost: supabaseHost?.endsWith(".supabase.co") === true,
  });
});

app.use(mpesaRoutes);

// Reconciliation timer: query standing orders stuck in 'pending' for > 2 min,
// every 60 seconds, to recover from missed Safaricom callbacks.
setInterval(() => {
  reconcilePendingStandingOrders({ operation: "reconciliation.timer" }).catch((err) => {
    logRequestError("ratiba.reconciliation.timer_failed", { operation: "reconciliation.timer" }, err);
  });
}, 60 * 1000).unref();

app.use((error, req, res, _next) => {
  logRequestError("http.unhandled_error", {
    requestId: req.requestId,
    operation: "http.request",
    method: req.method,
    path: req.path,
  }, error);
  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred",
  });
});

const port = Number(process.env.PORT) || 10000;

if (process.argv[1]?.endsWith("server.js") || process.argv[1]?.endsWith("server")) {
  app.listen(port, () => {
    console.log(`M-Pesa backend listening on port ${port}`);
  });
}

export default app;
