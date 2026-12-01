import express from "express";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 10000;
const indexPath = fileURLToPath(new URL("./index.html", import.meta.url));

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

const callAppsScript = async (method, body) => {
  const scriptUrl = process.env.APPS_SCRIPT_URL;
  if (!scriptUrl) {
    const error = new Error("Render environment variable APPS_SCRIPT_URL is not set");
    error.status = 503;
    throw error;
  }

  const response = await fetch(scriptUrl, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await response.text();

  let result;
  try {
    result = JSON.parse(text);
  } catch {
    throw new Error(`Apps Script returned an invalid response (HTTP ${response.status})`);
  }

  if (result.conflict) return { status: 409, result };
  if (!response.ok || !result.ok) {
    throw new Error(result.error || `Apps Script request failed (HTTP ${response.status})`);
  }

  return { status: response.status, result };
};

app.get("/api/data", async (_req, res) => {
  try {
    const { status, result } = await callAppsScript("GET");
    res.status(status).json(result);
  } catch (error) {
    console.error("GET /api/data failed:", error.message);
    res.status(error.status || 502).json({ ok: false, error: error.message });
  }
});

app.put("/api/data", async (req, res) => {
  if (!req.body || typeof req.body !== "object" || !req.body.data) {
    res.status(400).json({ ok: false, error: "Request must include dashboard data" });
    return;
  }

  try {
    const { status, result } = await callAppsScript("POST", req.body);
    res.status(status).json(result);
  } catch (error) {
    console.error("PUT /api/data failed:", error.message);
    res.status(error.status || 502).json({ ok: false, error: error.message });
  }
});

app.get("/", (_req, res) => {
  res.sendFile(indexPath);
});

app.get("/healthz", (_req, res) => {
  res.json({ ok: true });
});

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ ok: false, error: "Request body must be valid JSON" });
    return;
  }
  console.error("Unhandled server error:", error.message);
  res.status(500).json({ ok: false, error: "Internal server error" });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Dashboard server listening on port ${port}`);
});
