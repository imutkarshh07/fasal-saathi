// Vercel serverless function: Gemini proxy so the API key never reaches the browser or this repo.
// Env var (set in the Vercel dashboard, never in code): GEMINI_API_KEY
// Request:  POST { parts: [...], responseSchema?: {...} }
// Response: the model's JSON answer, or { error } with a status code.

const MODELS = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"];
const MAX_BODY_CHARS = 4 * 1024 * 1024; // Vercel itself caps request bodies at 4.5 MB
const RATE_LIMIT = { max: 15, windowMs: 10 * 60 * 1000 }; // per IP, per warm instance (best effort)
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(ts => now - ts < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT.max;
}

// Only pages served from this same deployment may call the function.
function sameOrigin(req) {
  const origin = req.headers.origin;
  return Boolean(origin) && new URL(origin).host === req.headers.host;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!sameOrigin(req)) return res.status(403).json({ error: "origin not allowed" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "server not configured" });

  const ip = (req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  if (rateLimited(ip)) return res.status(429).json({ error: "too many requests, try again later" });

  const input = req.body;
  if (!input || !Array.isArray(input.parts) || input.parts.length === 0) {
    return res.status(400).json({ error: "parts required" });
  }
  if (JSON.stringify(input.parts).length > MAX_BODY_CHARS) return res.status(413).json({ error: "request too large" });

  const generationConfig = { temperature: 0.3, responseMimeType: "application/json" };
  if (input.responseSchema) generationConfig.responseSchema = input.responseSchema;
  const body = JSON.stringify({ contents: [{ role: "user", parts: input.parts }], generationConfig });

  let lastStatus = 502;
  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body });
    if (r.ok) {
      const data = await r.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        res.setHeader("Content-Type", "application/json");
        return res.status(200).send(text);
      }
      continue;
    }
    lastStatus = r.status;
    if (![404, 429, 500, 503].includes(r.status)) break; // auth or bad request: other models fail the same way
  }
  return res.status(502).json({ error: `model unavailable (${lastStatus})` });
};
