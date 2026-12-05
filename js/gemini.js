// Gemini integration: Soil Health Card vision extraction + grounded crop plan.
// Calls go through the server in PROXY_URL (js/config.js), which holds the API key.
// With no server configured, or if it is slow or unreachable, the plan falls back to precomputed demo output.

const AI_TIMEOUT_MS = 25000; // free Render services sleep, so the first call can be slow

async function aiFetch(path, options) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), AI_TIMEOUT_MS);
  try { return await fetch(PROXY_URL + path, { ...options, signal: ctl.signal }); }
  finally { clearTimeout(timer); }
}

// Wake-up ping for a sleeping server. Resolves true when it answers, false otherwise.
async function pingAi() {
  if (!PROXY_URL) return false;
  try { return (await aiFetch("/health")).ok; } catch (e) { return false; }
}

async function geminiCall(parts, responseSchema) {
  if (!PROXY_URL) throw new Error("AI server not configured");
  const r = await aiFetch("/api/gemini", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ parts, responseSchema }),
  });
  if (!r.ok) throw new Error(`AI service ${r.status}`);
  return r.json();
}

const SOIL_SCHEMA = {
  type: "object",
  properties: {
    ph: { type: "number" }, oc: { type: "number" },
    n: { type: "string" }, p: { type: "string" }, k: { type: "string" },
    extra: { type: "string" },
  },
};

async function extractSoilCard(base64Image, mimeType) {
  return geminiCall([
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
async function generatePlan(profile, soil, env) {
  if (PROXY_URL) {
    try {
      return { plan: await geminiCall(buildPlanPrompt(profile, soil, env), PLAN_SCHEMA), demo: false };
    } catch (e) { /* server asleep, down or rate limited: use the demo plan below */ }
  }
  const pre = (typeof PRECOMPUTED !== "undefined") ? PRECOMPUTED : {};
  const hit = pre[matchDemoId(profile)] || pre["darbhanga-kharif"];
  if (!hit) throw new Error("AI service unavailable and no demo data bundled.");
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
