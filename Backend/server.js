import express from "express";
import mpesaRoutes from "./routes/mpesaRoutes.js";

const app = express();

app.disable("x-powered-by");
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

app.use(mpesaRoutes);

app.use((error, _req, res, _next) => {
  console.error("Unhandled backend error:", error);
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
