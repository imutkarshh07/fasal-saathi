// UI wiring and state.
const state = { env: null, soil: null };

const $ = id => document.getElementById(id);

function init() {
  const sel = $("district");
  DISTRICTS.forEach(d => {
    const o = document.createElement("option");
    o.value = d.name; o.textContent = d.name; sel.appendChild(o);
  });
  sel.value = "Darbhanga";

  $("settingsBtn").onclick = () => $("settingsPanel").classList.toggle("hidden");
  $("saveKeyBtn").onclick = () => { setApiKey($("apiKeyInput").value.trim()); refreshKeyStatus(); };
  $("clearKeyBtn").onclick = () => { setApiKey(""); $("apiKeyInput").value = ""; refreshKeyStatus(); };
  refreshKeyStatus();

  $("analyzeBtn").onclick = onAnalyze;
  $("planBtn").onclick = onPlan;
  $("soilFile").onchange = onSoilFile;

  // restore last plan (offline-ish)
  const cached = localStorage.getItem("fs_last_plan");
  if (cached) {
    try { renderPlan(JSON.parse(cached), true); } catch (e) {}
  }
}

function refreshKeyStatus() {
  $("keyStatus").textContent = getApiKey()
    ? "Key saved in this browser. AI will run live."
    : "No key set. Demo mode: live weather/flood data + precomputed AI plan.";
}

function readProfile() {
  return {
    district: $("district").value,
    block: $("block").value.trim(),
    landType: $("landType").value,
    irrigation: $("irrigation").value,
    season: $("season").value,
    areaHa: parseFloat($("areaHa").value) || 1,
  };
}

function readSoil() {
  const s = {
    ph: parseFloat($("ph").value) || undefined,
    n: $("n").value || undefined,
    p: $("p").value || undefined,
    k: $("k").value || undefined,
    oc: parseFloat($("oc").value) || undefined,
  };
  return Object.values(s).some(v => v !== undefined) ? s : null;
}

function setSoil(s) {
  if (s.ph != null) $("ph").value = s.ph;
  if (s.n) $("n").value = s.n.toLowerCase();
  if (s.p) $("p").value = s.p.toLowerCase();
  if (s.k) $("k").value = s.k.toLowerCase();
  if (s.oc != null) $("oc").value = s.oc;
}

async function onSoilFile(ev) {
  const f = ev.target.files[0];
  if (!f) return;
  const key = getApiKey();
  if (!key) { $("soilStatus").textContent = "Demo mode: add a Gemini key in Settings to read soil cards, or type values by hand."; return; }
  $("soilStatus").textContent = "Reading card...";
  try {
    const b64 = await fileToBase64(f);
    const s = await extractSoilCard(key, b64, f.type || "image/jpeg");
    setSoil(s);
    $("soilStatus").textContent = "Card read. Check the values below and fix anything wrong.";
  } catch (e) {
    $("soilStatus").textContent = "Could not read card: " + e.message;
  }
}

function fileToBase64(f) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result.split(",")[1]);
    r.onerror = rej;
    r.readAsDataURL(f);
  });
}

async function onAnalyze() {
  const p = readProfile();
  $("analyzeBtn").disabled = true;
  $("envResult").innerHTML = '<p class="muted">Fetching elevation, weather, river distance...</p>';
  $("envResult").classList.remove("hidden");
  try {
    state.env = await analyzeEnvironment(p.district);
    renderEnv(state.env);
    $("planBtn").disabled = false;
  } catch (e) {
    $("envResult").innerHTML = `<p class="alert">Could not fetch live data: ${e.message}. Check internet and retry.</p>`;
  }
  $("analyzeBtn").disabled = false;
}

function bandBadge(band) {
  const cls = band === "High" ? "high" : band === "Medium" ? "med" : "low";
  return `<span class="badge ${cls}">${band}</span>`;
}

function renderEnv(env) {
  const drought = env.drought.note ? `<div class="alert">${env.drought.note}</div>` : "";
  $("envResult").innerHTML = `
    <div class="kv">
      <b>Flood risk</b><span>${bandBadge(env.floodBand)} <span class="src">score ${env.floodScore} - ${env.floodClassLabel}</span></span>
      <b>Elevation</b><span>${env.elevationM != null ? env.elevationM + " m" : "n/a"}</span>
      <b>Nearest river</b><span>${env.river.name} (~${env.river.km} km)</span>
      <b>Rain, last 30 days</b><span>${env.weather.past30RainMm} mm</span>
      <b>Rain, next 7 days</b><span>${env.weather.next7RainMm} mm${env.weather.heavyRainDaysNext7 ? ` (${env.weather.heavyRainDaysNext7} heavy-rain day${env.weather.heavyRainDaysNext7 > 1 ? "s" : ""})` : ""}</span>
      <b>Temp next 7 days</b><span>${env.weather.tMin}-${env.weather.tMax} C</span>
    </div>
    ${drought}
    <p class="src">Live: Open-Meteo forecast+elevation. Flood history: BSDMA 2016 atlas classes. Rivers: OSM courses (simplified).</p>`;
}

async function onPlan() {
  const profile = readProfile();
  const soil = readSoil();
  if (!state.env) await onAnalyze();
  if (!state.env) return;
  $("planBtn").disabled = true;
  $("planStatus").textContent = " Generating plan...";
  try {
    const out = await generatePlan(getApiKey(), profile, soil, state.env);
    localStorage.setItem("fs_last_plan", JSON.stringify({ ...out, profile, at: Date.now() }));
    renderPlan({ ...out, profile });
    $("planStatus").textContent = "";
  } catch (e) {
    $("planStatus").textContent = " Failed: " + e.message;
  }
  $("planBtn").disabled = false;
}

function renderPlan(out, fromCache) {
  const { plan, demo, demoLabel } = out;
  const badge = demo ? `<span class="badge demo">Demo data${demoLabel ? " - " + demoLabel : ""}</span>` : "";
  const cacheNote = fromCache ? '<p class="muted">Last saved plan (works offline).</p>' : "";
  const crops = plan.ranked_crops.map(c => `
    <div class="crop-card">
      <h3>${c.name} <span class="score">${c.score}/100</span></h3>
      <div><span class="badge ${c.flood_tolerance === "high" ? "low" : c.flood_tolerance === "medium" ? "med" : "high"}">flood tolerance: ${c.flood_tolerance}</span></div>
      <p>${c.why}</p>
      <p class="muted">Risk: ${c.risk}</p>
      ${c.source_id ? `<p class="src">Basis: advisory note ${c.source_id}</p>` : ""}
    </div>`).join("");
  const avoid = plan.avoid.map(a => `
    <div class="crop-card avoid-card"><h3>${a.name}</h3><p>${a.reason}</p></div>`).join("");
  const cal = plan.calendar.map(c => `
    <div class="calendar-row"><span class="win">${c.window}</span><span><b>${c.task}.</b> ${c.details}</span></div>`).join("");
  const alerts = (plan.alerts || []).map(a => `<div class="alert">${a}</div>`).join("");
  $("planResult").innerHTML = `
    ${cacheNote}
    <h3>Recommended crops ${badge}</h3>${crops}
    <h3>Avoid</h3>${avoid}
    <h3>Crop calendar</h3>${cal}
    ${alerts ? "<h3>Alerts</h3>" + alerts : ""}`;
  $("planResult").classList.remove("hidden");
}

init();
