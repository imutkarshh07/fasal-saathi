// UI wiring and state. All user-facing strings come from js/i18n.js (t()).
const state = { env: null };

const $ = id => document.getElementById(id);

// Apply current language to every [data-i18n] / [data-i18n-ph] element.
function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $("langBtn").textContent = LANG === "hi" ? "EN" : "हिं";
  refreshKeyStatus();
  if (state.env) renderEnv(state.env);
  const cached = localStorage.getItem("fs_last_plan");
  if (cached) { try { renderPlan(JSON.parse(cached), true); } catch (e) {} }
}

function init() {
  const sel = $("district");
  DISTRICTS.forEach(d => {
    const o = document.createElement("option");
    o.value = d.name; o.textContent = d.name; sel.appendChild(o);
  });
  sel.value = "Darbhanga";

  $("langBtn").onclick = () => { setLang(LANG === "hi" ? "en" : "hi"); applyLang(); };
  $("settingsBtn").onclick = () => $("settingsPanel").classList.toggle("hidden");
  $("saveKeyBtn").onclick = () => { setApiKey($("apiKeyInput").value.trim()); refreshKeyStatus(); };
  $("clearKeyBtn").onclick = () => { setApiKey(""); $("apiKeyInput").value = ""; refreshKeyStatus(); };
  $("analyzeBtn").onclick = onAnalyze;
  $("planBtn").onclick = onPlan;
  $("soilFile").onchange = onSoilFile;

  applyLang();
  hydrateIcons();
}

function refreshKeyStatus() {
  $("keyStatus").textContent = getApiKey() ? t("keySaved") : t("keyMissing");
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
  if (!key) { $("soilStatus").textContent = t("noKeySoil"); return; }
  $("soilStatus").textContent = t("reading");
  try {
    const b64 = await fileToBase64(f);
    const s = await extractSoilCard(key, b64, f.type || "image/jpeg");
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

function renderEnv(env) {
  const drought = env.drought.note ? `<div class="alert">${icon("alert",16)} ${env.drought.note}</div>` : "";
  $("envResult").innerHTML = `
    <div class="kv">
      <b>${t("floodRisk")}</b><span>${bandBadge(env.floodBand)} <span class="src">${env.floodClassLabel}</span></span>
      <b>${t("elevation")}</b><span>${env.elevationM != null ? env.elevationM + " m" : "n/a"}</span>
      <b>${t("nearestRiver")}</b><span>${env.river.name} (~${env.river.km} km)</span>
      <b>${t("rain30")}</b><span>${env.weather.past30RainMm} mm</span>
      <b>${t("rain7")}</b><span>${env.weather.next7RainMm} mm${env.weather.heavyRainDaysNext7 ? " " + icon("bolt",12) + env.weather.heavyRainDaysNext7 : ""}</span>
      <b>${t("temp")}</b><span>${env.weather.tMin}-${env.weather.tMax}°C</span>
    </div>
    ${drought}
    <p class="src">Live: Open-Meteo. Flood history: BSDMA. Rivers: OSM (simplified).</p>`;
}

async function onPlan() {
  const profile = readProfile();
  const soil = readSoil();
  if (!state.env) await onAnalyze();
  if (!state.env) return;
  $("planBtn").disabled = true;
  $("planStatus").textContent = " " + t("generating");
  try {
    const out = await generatePlan(getApiKey(), profile, soil, state.env);
    localStorage.setItem("fs_last_plan", JSON.stringify({ ...out, profile, at: Date.now() }));
    renderPlan({ ...out, profile });
    $("planStatus").textContent = "";
  } catch (e) {
    $("planStatus").textContent = t("planFail") + e.message;
  }
  $("planBtn").disabled = false;
}

function renderPlan(out, fromCache) {
  const { plan, demo, demoLabel } = out;
  const badge = demo ? `<span class="badge demo">${t("demoData")}</span>` : "";
  const cacheNote = fromCache ? `<p class="muted">${t("cachedPlan")}</p>` : "";
  const tolWord = tol => LANG === "hi" ? { high: "ज़्यादा", medium: "मध्यम", low: "कम" }[tol] || tol : tol;
  const crops = plan.ranked_crops.map(c => `
    <div class="crop-card">
      <h3>${c.name} <span class="score">${c.score}/100</span></h3>
      <div><span class="badge ${c.flood_tolerance === "high" ? "low" : c.flood_tolerance === "medium" ? "med" : "high"}">${icon("waves",14)} ${t("floodTol")}: ${tolWord(c.flood_tolerance)}</span></div>
      <p>${c.why}</p>
      <p class="muted">${t("riskWord")}: ${c.risk}</p>
      ${c.source_id ? `<p class="src">${t("basis")} ${c.source_id}</p>` : ""}
    </div>`).join("");
  const avoid = plan.avoid.map(a => `
    <div class="crop-card avoid-card"><h3>${icon("ban",16)} ${a.name}</h3><p>${a.reason}</p></div>`).join("");
  const cal = plan.calendar.map(c => `
    <div class="calendar-row"><span class="win">${c.window}</span><span><b>${c.task}.</b> ${c.details}</span></div>`).join("");
  const alerts = (plan.alerts || []).map(a => `<div class="alert">${icon("alert",16)} ${a}</div>`).join("");
  $("planResult").innerHTML = `
    ${cacheNote}
    <h3>${t("recoCrops")} ${badge}</h3>${crops}
    <h3>${t("avoid")}</h3>${avoid}
    <h3>${t("calendar")}</h3>${cal}
    ${alerts ? `<h3>${t("alerts")}</h3>` + alerts : ""}`;
  $("planResult").classList.remove("hidden");
}

init();
