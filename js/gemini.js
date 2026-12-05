// Gemini integration: Soil Health Card vision extraction + RAG crop plan.
// The API key is entered by the user in Settings and stored only in localStorage.
// Without a key the app runs on precomputed demo outputs (see js/precomputed.js).

const GEMINI_MODELS = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview"];
const LS_KEY = "fs_gemini_key";

function getApiKey() { return localStorage.getItem(LS_KEY) || ""; }
function setApiKey(k) { k ? localStorage.setItem(LS_KEY, k) : localStorage.removeItem(LS_KEY); }

async function geminiCall(key, parts, responseSchema) {
  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
  };
  if (responseSchema) body.generationConfig.responseSchema = responseSchema;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/MODEL:generateContent?key=${encodeURIComponent(key)}`;
  let lastErr = null;
  for (const m of GEMINI_MODELS) {
    const r = await fetch(url.replace("MODEL", m), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) {
      const j = await r.json();
      const txt = j.candidates?.[0]?.content?.parts?.[0]?.text;
      if (txt) return JSON.parse(txt);
      lastErr = new Error("Gemini returned no text");
      continue;
    }
    lastErr = new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`);
    if (![404, 429, 500, 503].includes(r.status)) throw lastErr; // auth etc: don't retry other models
  }
  throw lastErr;
}

const SOIL_SCHEMA = {
  type: "object",
  properties: {
    ph: { type: "number" }, oc: { type: "number" },
    n: { type: "string" }, p: { type: "string" }, k: { type: "string" },
    extra: { type: "string" },
  },
};

async function extractSoilCard(key, base64Image, mimeType) {
  return geminiCall(key, [
    { text: "This is a photo of an Indian Soil Health Card. Extract: pH (number), organic carbon OC (% number), and nitrogen N, phosphorus P, potassium K as the printed class (low/medium/high) or value. If a value is unreadable, omit it. Return JSON only." },
    { inlineData: { mimeType, data: base64Image } },
  ], SOIL_SCHEMA);
}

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

const PLAN_SYSTEM = `You are an agronomy advisor for smallholder farmers in Bihar, India.
Rules:
- Use ONLY the provided advisory notes for fertiliser doses, variety names and disease/pest remedies. If something is not covered by the notes, say so in the "why"/"details" text instead of inventing numbers.
- Write every why/risk/details/alert string in simple Hindi (Devanagari), short sentences a farmer can read on a basic phone. Keep crop names in common Hindi+English form (e.g. "Dhaan (paddy)").
- Rank 3 crops that fit the season, land, irrigation, soil and flood/drought situation; include flood-tolerant alternatives when flood risk is Medium or High.
- List 1-3 crops to AVOID with reason.
- Calendar: 5-8 entries with realistic month windows for Bihar.
- Alerts: practical warnings from the weather/flood/drought data (empty array if none).
- score is 0-100. flood_tolerance is "high", "medium" or "low". source_id must be the id of the advisory note you relied on most, or omit if none.`;

function buildPlanPrompt(profile, soil, env) {
  const context = {
    farmer_profile: profile,
    soil_values: soil || "not provided",
    environment: {
      district_flood_class: env.floodClassLabel,
      elevation_m: env.elevationM,
      nearest_river: env.river,
      flood_risk: `${env.floodBand} (score ${env.floodScore})`,
      past_30d_rain_mm: env.weather.past30RainMm,
      next_7d_rain_mm: env.weather.next7RainMm,
      heavy_rain_days_next_7: env.weather.heavyRainDaysNext7,
      temp_range_c: `${env.weather.tMin}-${env.weather.tMax}`,
      drought_signal: env.drought.note || "none",
    },
    advisory_notes: ADVISORY_NOTES,
  };
  return [{ text: PLAN_SYSTEM + "\n\nINPUT (JSON):\n" + JSON.stringify(context, null, 1) }];
}

// Returns { plan, demo: boolean, demoLabel?: string }
async function generatePlan(key, profile, soil, env) {
  if (key) {
    const plan = await geminiCall(key, buildPlanPrompt(profile, soil, env), PLAN_SCHEMA);
    return { plan, demo: false };
  }
  const pre = (typeof PRECOMPUTED !== "undefined") ? PRECOMPUTED : {};
  const exact = pre[matchDemoId(profile)];
  const fallback = pre["darbhanga-kharif"];
  const hit = exact || fallback;
  if (!hit) throw new Error("No API key and no demo data bundled.");
  return { plan: hit.plan, demo: true, demoLabel: hit.label };
}

function matchDemoId(profile) {
  const s = SAMPLE_PROFILES.find(sp =>
    sp.profile.district === profile.district && sp.profile.season === profile.season);
  if (s) return s.id;
  const sameSeason = SAMPLE_PROFILES.find(sp => sp.profile.season === profile.season);
  if (sameSeason) return sameSeason.id;
  const m = new Date().getMonth(); // rabi: Oct-Mar, kharif otherwise
  const rabi = m >= 9 || m <= 2;
  return SAMPLE_PROFILES.find(sp => sp.profile.season === (rabi ? "rabi" : "kharif"))?.id || "darbhanga-kharif";
}
