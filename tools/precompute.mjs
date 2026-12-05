// Generates js/precomputed.js by calling Gemini for the canonical demo profiles.
// Usage: GEMINI_API_KEY=xxx node tools/precompute.mjs
import { readFileSync, writeFileSync } from "fs";

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error("set GEMINI_API_KEY"); process.exit(1); }

const dataSrc = readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
const env = {};
new Function("exportsHolder", dataSrc.replace(/^const /gm, "exportsHolder.").replace(/const (DISTRICTS|RIVERS|ADVISORY_NOTES|SAMPLE_PROFILES)/g, "exportsHolder.$1 ="))(env);
// simpler: eval in sandbox
const sandbox = {};
new Function("S", dataSrc.replace(/const /g, "S.") + "")(sandbox);
const { SAMPLE_PROFILES, ADVISORY_NOTES, DISTRICTS } = sandbox;

const MODELS = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"];
async function callGemini(body) {
  let last = null;
  for (const m of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    if (r.ok) return r.json();
    last = new Error(m + " " + r.status + " " + (await r.text()).slice(0, 200));
    if (![404, 429, 500, 503].includes(r.status)) throw last;
    console.error("retry", m, r.status);
  }
  throw last;
}
const PLAN_SYSTEM = `You are an agronomy advisor for smallholder farmers in Bihar, India.
Rules:
- Use ONLY the provided advisory notes for fertiliser doses, variety names and disease/pest remedies. If something is not covered by the notes, say so in the "why"/"details" text instead of inventing numbers.
- Write every why/risk/details/alert string in simple Hindi (Devanagari), short sentences a farmer can read on a basic phone. Keep crop names in common Hindi+English form (e.g. "Dhaan (paddy)").
- Rank 3 crops that fit the season, land, irrigation, soil and flood/drought situation; include flood-tolerant alternatives when flood risk is Medium or High.
- List 1-3 crops to AVOID with reason.
- Calendar: 5-8 entries with realistic month windows for Bihar.
- Alerts: practical warnings from the weather/flood/drought data (empty array if none).
- score is 0-100. flood_tolerance is "high", "medium" or "low". source_id must be the id of the advisory note you relied on most, or omit if none.`;

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    ranked_crops: { type: "array", items: { type: "object", properties: {
      name: { type: "string" }, score: { type: "number" }, flood_tolerance: { type: "string" },
      why: { type: "string" }, risk: { type: "string" }, source_id: { type: "string" },
    }, required: ["name", "score", "flood_tolerance", "why", "risk"] } },
    avoid: { type: "array", items: { type: "object", properties: {
      name: { type: "string" }, reason: { type: "string" },
    }, required: ["name", "reason"] } },
    calendar: { type: "array", items: { type: "object", properties: {
      window: { type: "string" }, task: { type: "string" }, details: { type: "string" },
    }, required: ["window", "task", "details"] } },
    alerts: { type: "array", items: { type: "string" } },
  },
  required: ["ranked_crops", "avoid", "calendar", "alerts"],
};

async function weatherBlock(lat, lon) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata&forecast_days=10&past_days=30`);
  const j = await r.json();
  const d = j.daily;
  const past = d.precipitation_sum.slice(0, 30).reduce((a, b) => a + (b || 0), 0);
  const next = d.precipitation_sum.slice(30, 37).reduce((a, b) => a + (b || 0), 0);
  return { past: Math.round(past), next: Math.round(next) };
}
async function elevation(lat, lon) {
  const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`);
  return (await r.json()).elevation?.[0] ?? null;
}

const out = {};
for (const sp of SAMPLE_PROFILES) {
  const d = DISTRICTS.find(x => x.name === sp.profile.district);
  const [wx, el] = await Promise.all([weatherBlock(d.lat, d.lon), elevation(d.lat, d.lon)]);
  const context = {
    farmer_profile: sp.profile,
    soil_values: sp.soil,
    environment: {
      district_flood_class: d.flood === 2 ? "Extremely flood-prone (BSDMA)" : d.flood === 1 ? "Flood-prone (BSDMA)" : "Not classified flood-prone",
      elevation_m: el,
      past_30d_rain_mm: wx.past,
      next_7d_rain_mm: wx.next,
    },
    advisory_notes: ADVISORY_NOTES,
  };
  const body = {
    contents: [{ role: "user", parts: [{ text: PLAN_SYSTEM + "\n\nINPUT (JSON):\n" + JSON.stringify(context, null, 1) }] }],
    generationConfig: { temperature: 0.3, responseMimeType: "application/json", responseSchema: PLAN_SCHEMA },
  };
  const j = await callGemini(body);
  const plan = JSON.parse(j.candidates[0].content.parts[0].text);
  out[sp.id] = { label: sp.label, plan };
  console.log("ok", sp.id, "- crops:", plan.ranked_crops.map(c => c.name).join(", "));
}
writeFileSync(new URL("../js/precomputed.js", import.meta.url),
  "// Precomputed Gemini outputs for demo mode (no API key needed). Generated " + new Date().toISOString() + "\n" +
  "const PRECOMPUTED = " + JSON.stringify(out, null, 1) + ";\n");
console.log("wrote js/precomputed.js");
