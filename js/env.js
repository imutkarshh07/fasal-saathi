// Environment intelligence: elevation, weather, river proximity, flood/drought score.
// All live data from Open-Meteo (free, no key).

async function fetchElevation(lat, lon) {
  const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`);
  const j = await r.json();
  return j.elevation && j.elevation[0];
}

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata&forecast_days=10` +
    `&past_days=30`;
  const r = await fetch(url);
  const j = await r.json();
  const d = j.daily;
  const pastRain = d.precipitation_sum.slice(0, 30).reduce((a, b) => a + (b || 0), 0);
  const nextRain7 = d.precipitation_sum.slice(30, 37).reduce((a, b) => a + (b || 0), 0);
  const heavyDays7 = d.precipitation_sum.slice(30, 37).filter(x => (x || 0) >= 35).length;
  return {
    past30RainMm: Math.round(pastRain),
    next7RainMm: Math.round(nextRain7),
    heavyRainDaysNext7: heavyDays7,
    rainSeries: d.precipitation_sum.slice(0, 30).map(x => x || 0),
    tMax: Math.round(Math.max(...d.temperature_2m_max.slice(30, 37))),
    tMin: Math.round(Math.min(...d.temperature_2m_min.slice(30, 37))),
    daily: d,
  };
}

// km from point to segment (equirectangular approx, fine at these scales)
function distToSegKm(p, a, b) {
  const kx = 111.32 * Math.cos(p.lat * Math.PI / 180), ky = 110.57;
  const px = p.lon * kx, py = p.lat * ky;
  const ax = a[1] * kx, ay = a[0] * ky, bx = b[1] * kx, by = b[0] * ky;
  const dx = bx - ax, dy = by - ay;
  const L2 = dx * dx + dy * dy;
  let t = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function nearestRiver(lat, lon) {
  let best = { name: null, km: Infinity };
  for (const [name, pts] of Object.entries(RIVERS)) {
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegKm({ lat, lon }, pts[i], pts[i + 1]);
      if (d < best.km) best = { name, km: d };
    }
  }
  best.km = Math.round(best.km * 10) / 10;
  return best;
}

function normElev(e) { // lower land = higher flood risk (Bihar plains ~40-90 m)
  if (e == null) return 0.5;
  if (e < 40) return 1.0; if (e < 55) return 0.75; if (e < 70) return 0.45; if (e < 90) return 0.25; return 0.1;
}
function normRiver(km) {
  if (km < 3) return 1.0; if (km < 8) return 0.7; if (km < 15) return 0.4; return 0.15;
}
function normHistory(floodClass) { return floodClass === 2 ? 1.0 : floodClass === 1 ? 0.65 : 0.2; }
function normRain(wx, month) {
  const monsoon = month >= 5 && month <= 9; // Jun-Oct (0-indexed month+1 handled by caller)
  let s = 0;
  if (wx.next7RainMm > 150) s = 1.0;
  else if (wx.next7RainMm > 75) s = 0.65;
  else if (wx.next7RainMm > 30) s = 0.35;
  else s = 0.1;
  if (wx.heavyRainDaysNext7 >= 2) s = Math.min(1, s + 0.25);
  if (!monsoon) s *= 0.4;
  return s;
}

function droughtSignal(wx, month) {
  const monsoon = month >= 5 && month <= 9;
  if (!monsoon) return { level: 0, note: null };
  if (wx.past30RainMm < 40 && wx.next7RainMm < 15)
    return { level: 2, note: "Pichhle 30 din mein bahut kam baarish aur agle 7 din ka forecast bhi sookha: drought-like stress." };
  if (wx.past30RainMm < 80)
    return { level: 1, note: "Pichhle 30 din mein kam baarish: nami bachane ke upay (mulching, kam sinchai wali fasal) socho." };
  return { level: 0, note: null };
}

async function analyzeEnvironment(districtName) {
  const d = DISTRICTS.find(x => x.name === districtName);
  if (!d) throw new Error("unknown district");
  const month = new Date().getMonth(); // 0-indexed
  const [elevation, wx] = await Promise.all([
    fetchElevation(d.lat, d.lon).catch(() => null),
    fetchWeather(d.lat, d.lon),
  ]);
  const river = nearestRiver(d.lat, d.lon);
  const parts = {
    elevation: normElev(elevation),
    river: normRiver(river.km),
    history: normHistory(d.flood),
    rain: normRain(wx, month),
  };
  const score = 0.30 * parts.elevation + 0.30 * parts.river + 0.25 * parts.history + 0.15 * parts.rain;
  const band = score >= 0.6 ? "High" : score >= 0.35 ? "Medium" : "Low";
  return {
    district: d.name, lat: d.lat, lon: d.lon,
    elevationM: elevation, river,
    weather: { past30RainMm: wx.past30RainMm, next7RainMm: wx.next7RainMm, heavyRainDaysNext7: wx.heavyRainDaysNext7, rainSeries: wx.rainSeries, tMax: wx.tMax, tMin: wx.tMin },
    floodScore: Math.round(score * 100) / 100, floodBand: band,
    floodClassLabel: d.flood === 2 ? "Extremely flood-prone (BSDMA)" : d.flood === 1 ? "Flood-prone (BSDMA)" : "Not classified flood-prone (BSDMA)",
    drought: droughtSignal(wx, month),
    parts,
  };
}
