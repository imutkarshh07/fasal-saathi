// UI wiring and state. All user-facing strings come from js/i18n.js (t()).
const state = { env: null };

const $ = id => document.getElementById(id);

// Apply current language to every [data-i18n] / [data-i18n-ph] element.
function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $("langBtn").textContent = LANG === "hi" ? "EN" : "हिं";
  renderAiState();
  if (state.env) renderEnv(state.env);
  const cached = localStorage.getItem("fs_last_plan");
  if (cached) { try { renderPlan(JSON.parse(cached), true); } catch (e) {} }
}

// Entry point: fill the district dropdown, wire the buttons, paint strings and icons, wake the AI server.
function init() {
  const sel = $("district");
  DISTRICTS.forEach(d => {
    const o = document.createElement("option");
    o.value = d.name; o.textContent = d.name; sel.appendChild(o);
  });
  sel.value = "Darbhanga";

  $("langBtn").onclick = () => { setLang(LANG === "hi" ? "en" : "hi"); applyLang(); };
  $("analyzeBtn").onclick = onAnalyze;
  $("planBtn").onclick = onPlan;
  $("soilFile").onchange = onSoilFile;

  applyLang();
  hydrateIcons();
  wakeAi();
}

// Pings the server on page load so a sleeping free-tier instance is awake by the time it is needed.
async function wakeAi() {
  if (!PROXY_URL) return;
  state.ai = "waking";
  renderAiState();
  state.ai = (await pingAi()) ? "ready" : "demo";
  renderAiState();
}

function renderAiState() {
  const key = { waking: "aiWaking", ready: "aiReady", demo: "aiDemo" }[state.ai];
  $("aiState").textContent = key ? t(key) : "";
}

// Step 1 inputs: district, block, land type, irrigation, season, area.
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

// Step 2 inputs: Soil Health Card values; returns null when the farmer gave nothing.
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

// Gemini vision: read pH / N / P / K / OC off a Soil Health Card photo and prefill the form.
async function onSoilFile(ev) {
  const f = ev.target.files[0];
  if (!f) return;
  if (!PROXY_URL) { $("soilStatus").textContent = t("soilOff"); return; }
  $("soilStatus").textContent = t("reading");
  try {
    const b64 = await fileToBase64(f);
    const s = await extractSoilCard(b64, f.type || "image/jpeg");
    setSoil(s);
    $("soilStatus").textContent = t("cardRead");
  } catch (e) {
    $("soilStatus").textContent = t("cardFail") + e.message;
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

// Step 3: fetch live weather + elevation, compute the flood-risk score, render the tiles.
async function onAnalyze() {
  const p = readProfile();
  $("analyzeBtn").disabled = true;
  $("envResult").innerHTML = `<p class="muted">${t("fetching")}</p>`;
  $("envResult").classList.remove("hidden");
  try {
    state.env = await analyzeEnvironment(p.district);
    renderEnv(state.env);
    $("planBtn").disabled = false;
  } catch (e) {
    $("envResult").innerHTML = `<p class="alert">${t("netFail")}${e.message}</p>`;
  }
  $("analyzeBtn").disabled = false;
}

function bandBadge(band) {
  const cls = band === "High" ? "high" : band === "Medium" ? "med" : "low";
  const label = LANG === "hi" ? { High: "ज़्यादा", Medium: "मध्यम", Low: "कम" }[band] : band;
  return `<span class="badge ${cls}">${label}</span>`;
}

// Half-circle dial: arc length 157.08 = pi * r(50). --off is the unfilled part.
function gaugeSvg(score, cls) {
  const off = (157.08 * (1 - score / 100)).toFixed(1);
  return `<svg class="gauge" viewBox="0 0 120 70" role="img" aria-label="${score}/100">
    <path class="track" d="M10 60A50 50 0 0 1 110 60"/>
    <path class="fill ${cls}" style="--off:${off}" d="M10 60A50 50 0 0 1 110 60"/>
    <text x="60" y="56" font-size="26">${score}</text></svg>`;
}

// 30-day rainfall as a filled sparkline.
function sparkSvg(series) {
  if (!series || series.length < 2) return "";
  const max = Math.max(...series, 1);
  const pts = series.map((v, i) => `${(i / (series.length - 1) * 200).toFixed(1)},${(38 - v / max * 34).toFixed(1)}`);
  return `<svg class="spark" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
    <polygon class="spark-fill" points="0,40 ${pts.join(" ")} 200,40"/>
    <polyline class="spark-line" points="${pts.join(" ")}"/></svg>`;
}

// Render the environment tiles: flood gauge, elevation, nearest river, temperature, rain sparkline.
function renderEnv(env) {
  const w = env.weather;
  const cls = env.floodBand === "High" ? "high" : env.floodBand === "Medium" ? "med" : "low";
  const score = Math.round(env.floodScore * 100);
  const elev = env.elevationM;
  const elevPct = elev == null ? 50 : Math.max(4, Math.min(96, elev / 120 * 100));
  const drought = env.drought.note ? `<div class="alert">${icon("alert",18)} <span>${env.drought.note}</span></div>` : "";
  const heavy = w.heavyRainDaysNext7 ? ` ${icon("bolt",13)} ${w.heavyRainDaysNext7}` : "";
  $("envResult").innerHTML = `
    <div class="env-grid">
      <div class="tile gauge-tile">
        <div class="tile-h">${icon("waves",15)} ${t("floodRisk")}</div>
        ${gaugeSvg(score, cls)}
        <div class="gauge-center">${bandBadge(env.floodBand)}<div class="sub">${env.floodClassLabel}</div></div>
      </div>
      <div class="tile">
        <div class="tile-h">${icon("mountain",15)} ${t("elevation")}</div>
        <div class="big-num">${elev != null ? elev : "n/a"} <small>m</small></div>
        <div class="elev-bar"><span class="elev-dot" style="left:${elevPct}%"></span></div>
        <div class="elev-ends"><span>${t("elevScale")}</span><span>${t("elevScaleHi")}</span></div>
      </div>
      <div class="tile">
        <div class="tile-h">${icon("pin",15)} ${t("nearestRiver")}</div>
        <div class="big-num" style="font-size:1.25rem">${env.river.name}</div>
        <div class="sub">~${env.river.km} km</div>
      </div>
      <div class="tile">
        <div class="tile-h">${icon("thermo",15)} ${t("temp")}</div>
        <div class="big-num">${w.tMin}-${w.tMax}<small>°C</small></div>
      </div>
      <div class="tile wide">
        <div class="tile-h">${icon("drop",15)} ${t("rainTrend")}</div>
        ${sparkSvg(w.rainSeries)}
        <div class="rain-nums">
          <div><div class="big-num">${w.past30RainMm} <small>mm</small></div><div class="sub">${t("rain30")}</div></div>
          <div><div class="big-num">${w.next7RainMm} <small>mm</small>${heavy}</div><div class="sub">${t("rain7")}</div></div>
        </div>
      </div>
    </div>
    ${drought}
    <p class="src">Live: Open-Meteo. Flood history: BSDMA. Rivers: OSM (simplified).</p>`;
}

// Step 4: one constrained Gemini call -> ranked crops + calendar; cached in localStorage for offline use.
async function onPlan() {
  const profile = readProfile();
  const soil = readSoil();
  if (!state.env) await onAnalyze();
  if (!state.env) return;
  $("planBtn").disabled = true;
  $("planStatus").textContent = " " + t("generating");
  try {
    const out = await generatePlan(profile, soil, state.env);
    localStorage.setItem("fs_last_plan", JSON.stringify({ ...out, profile, at: Date.now() }));
    renderPlan({ ...out, profile });
    $("planStatus").textContent = "";
  } catch (e) {
    $("planStatus").textContent = t("planFail") + e.message;
  }
  $("planBtn").disabled = false;
}

// Render the plan: ranked crop cards, avoid list, month-wise calendar timeline and alert banners.
function renderPlan(out, fromCache) {
  const { plan, demo, demoLabel } = out;
  const badge = demo ? `<span class="badge demo">${t("demoData")}</span>` : "";
  const cacheNote = fromCache ? `<p class="muted">${t("cachedPlan")}</p>` : "";
  const tolWord = tol => LANG === "hi" ? { high: "ज़्यादा", medium: "मध्यम", low: "कम" }[tol] || tol : tol;
  const crops = plan.ranked_crops.map((c, n) => `
    <div class="crop-card">
      <span class="rank">${n + 1}</span>
      <h3>${c.name}</h3>
      <div class="score-row"><div class="score-bar"><i style="width:${c.score}%"></i></div><span class="score-num">${c.score}/100</span></div>
      <div><span class="badge ${c.flood_tolerance === "high" ? "low" : c.flood_tolerance === "medium" ? "med" : "high"}">${icon("waves",14)} ${t("floodTol")}: ${tolWord(c.flood_tolerance)}</span></div>
      <p>${c.why}</p>
      <p class="muted">${t("riskWord")}: ${c.risk}</p>
      ${c.source_id ? `<p class="src">${t("basis")} ${c.source_id}</p>` : ""}
    </div>`).join("");
  const avoid = plan.avoid.map(a => `
    <div class="crop-card avoid-card"><h3>${icon("ban",16)} ${a.name}</h3><p>${a.reason}</p></div>`).join("");
  const cal = plan.calendar.map(c => `
    <li><span class="tl-win">${c.window}</span><p class="tl-task">${c.task}</p><p class="tl-det">${c.details}</p></li>`).join("");
  const alerts = (plan.alerts || []).map(a => `<div class="alert">${icon("alert",18)} <span>${a}</span></div>`).join("");
  $("planResult").innerHTML = `
    ${cacheNote}
    <h3 class="plan-h">${t("recoCrops")} ${badge}</h3>${crops}
    <h3 class="plan-h">${t("avoid")}</h3>${avoid}
    <h3 class="plan-h">${t("calendar")}</h3><ul class="timeline">${cal}</ul>
    ${alerts ? `<h3 class="plan-h">${t("alerts")}</h3>` + alerts : ""}`;
  $("planResult").classList.remove("hidden");
}

init();
