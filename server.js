// Dependency-free Node server for Render: serves the static site and a small Gemini proxy,
// so the API key stays on the server and never reaches the browser or this repo.
//   GET  /health      -> { ok: true } (wake-up ping and Render health check)
//   POST /api/gemini  -> { parts: [...], responseSchema?: {...} } -> the model's JSON answer
// Env: GEMINI_API_KEY (secret, set in the Render dashboard), PORT (set by Render).

const http = require("http");
const fs = require("fs");
const path = require("path");

const PAGES_ORIGIN = "https://imutkarshh07.github.io";
const MODELS = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"];
const MAX_BODY_BYTES = 4 * 1024 * 1024;
const RATE_LIMIT = { max: 15, windowMs: 10 * 60 * 1000 }; // per IP, in memory (best effort)
const hits = new Map();

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".txt": "text/plain", ".xml": "application/xml" };
const ROOT_FILES = new Set(["index.html", "style.css", "og.png", "robots.txt", "sitemap.xml"]);

// Origins allowed to call the API: GitHub Pages, this service's own URL and the Vercel frontend.
const VERCEL_ORIGIN = /^https:\/\/fasal-saathi[a-z0-9-]*\.vercel\.app$/;
function isAllowedOrigin(origin) {
  return Boolean(origin) && (origin === PAGES_ORIGIN || origin === process.env.RENDER_EXTERNAL_URL || VERCEL_ORIGIN.test(origin));
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function send(res, status, body, headers = {}) {
  const isText = typeof body === "string";
  res.writeHead(status, { "Content-Type": isText ? "text/plain" : "application/json", ...headers });
  res.end(isText ? body : JSON.stringify(body));
}

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(ts => now - ts < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT.max;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", c => {
      if (size > MAX_BODY_BYTES) return; // already rejected: drop the rest
      size += c.length;
      if (size > MAX_BODY_BYTES) { reject(Object.assign(new Error("too large"), { status: 413 })); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function callGemini(input) {
  const generationConfig = { temperature: 0.3, responseMimeType: "application/json" };
  if (input.responseSchema) generationConfig.responseSchema = input.responseSchema;
  const body = JSON.stringify({ contents: [{ role: "user", parts: input.parts }], generationConfig });
  let lastStatus = 502;
  let lastMessage = "";
  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY }, body });
    if (r.ok) {
      const data = await r.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { text };
      continue;
    }
    lastStatus = r.status;
    lastMessage = ((await r.json().catch(() => ({}))).error?.message || "").slice(0, 120);
    console.error(`gemini ${model} -> ${lastStatus} ${lastMessage}`);
    if (![404, 429, 500, 503].includes(r.status)) break; // auth or bad request: other models fail the same way
  }
  return { error: `model unavailable (${lastStatus})` };
}

async function handleApi(req, res) {
  const origin = req.headers.origin;
  const cors = isAllowedOrigin(origin) ? corsHeaders(origin) : {};
  if (req.method === "OPTIONS") return send(res, 204, "", cors);
  if (req.method !== "POST") return send(res, 405, { error: "POST only" }, cors);
  if (!cors["Access-Control-Allow-Origin"]) return send(res, 403, { error: "origin not allowed" });
  if (!process.env.GEMINI_API_KEY) return send(res, 500, { error: "server not configured" }, cors);
  if (rateLimited(req.socket.remoteAddress + (req.headers["x-forwarded-for"] || ""))) {
    return send(res, 429, { error: "too many requests, try again later" }, cors);
  }
  let input;
  try { input = JSON.parse(await readBody(req)); }
  catch (e) {
    if (e.status === 413) res.on("finish", () => req.destroy());
    return send(res, e.status || 400, { error: e.status === 413 ? "request too large" : "invalid JSON" }, { ...cors, Connection: "close" });
  }
  if (!Array.isArray(input.parts) || input.parts.length === 0) return send(res, 400, { error: "parts required" }, cors);
  const out = await callGemini(input);
  if (out.error) return send(res, 502, out, cors);
  res.writeHead(200, { "Content-Type": "application/json", ...cors });
  res.end(out.text);
}

// Serves only the site's own files; everything else (server.js, tools/, .git ...) is a 404.
function serveStatic(req, res) {
  let rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const allowed = ROOT_FILES.has(rel) || (rel.startsWith("js/") && rel.endsWith(".js"));
  const file = path.join(__dirname, rel);
  if (!allowed || !file.startsWith(__dirname + path.sep)) return send(res, 404, "Not found");
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, "Not found");
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "public, max-age=300" });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, "http://x").pathname;
  if (pathname === "/health") {
    const origin = req.headers.origin;
    const cors = isAllowedOrigin(origin) ? corsHeaders(origin) : {};
    return send(res, 200, { ok: true }, cors);
  }
  if (pathname === "/api/gemini") return handleApi(req, res).catch(() => send(res, 500, { error: "internal error" }));
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
  serveStatic(req, res);
});

if (require.main === module) {
  server.listen(process.env.PORT || 8000, () => console.log("Fasal Saathi listening"));
}
module.exports = server;
