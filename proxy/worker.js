// Cloudflare Worker: tiny Gemini proxy so the API key never reaches the browser or this repo.
// Secret (set in the Cloudflare dashboard, never in code): GEMINI_API_KEY
// Request:  POST { parts: [...], responseSchema?: {...} }
// Response: the model's JSON answer (application/json), or { error } with a status code.

const ALLOWED_ORIGIN = "https://imutkarshh07.github.io";
const MODELS = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"];
const MAX_BODY_BYTES = 4 * 1024 * 1024; // soil card photos are resized by phones, 4 MB is plenty
const RATE_LIMIT = { max: 15, windowMs: 10 * 60 * 1000 }; // per IP, per isolate (best effort)
const hits = new Map();

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function reply(status, body, origin) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(origin) } });
}

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(ts => now - ts < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT.max;
}

export default {
  async fetch(request, env) {
    const origin = ALLOWED_ORIGIN;
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== "POST") return reply(405, { error: "POST only" }, origin);
    if (request.headers.get("Origin") !== ALLOWED_ORIGIN) return reply(403, { error: "origin not allowed" }, origin);
    if (!env.GEMINI_API_KEY) return reply(500, { error: "server not configured" }, origin);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (rateLimited(ip)) return reply(429, { error: "too many requests, try again later" }, origin);

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return reply(413, { error: "request too large" }, origin);

    let input;
    try { input = JSON.parse(raw); } catch { return reply(400, { error: "invalid JSON" }, origin); }
    if (!Array.isArray(input.parts) || input.parts.length === 0) return reply(400, { error: "parts required" }, origin);

    const generationConfig = { temperature: 0.3, responseMimeType: "application/json" };
    if (input.responseSchema) generationConfig.responseSchema = input.responseSchema;
    const body = JSON.stringify({ contents: [{ role: "user", parts: input.parts }], generationConfig });

    let lastStatus = 502;
    for (const model of MODELS) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, body });
      if (r.ok) {
        const data = await r.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return new Response(text, { headers: { "Content-Type": "application/json", ...cors(origin) } });
        continue;
      }
      lastStatus = r.status;
      if (![404, 429, 500, 503].includes(r.status)) break; // auth or bad request: other models will fail the same way
    }
    return reply(502, { error: `model unavailable (${lastStatus})` }, origin);
  },
};
