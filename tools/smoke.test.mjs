import { readFileSync } from "fs";
import { JSDOM } from "jsdom";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const load = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");

const dom = new JSDOM(html, { url: "https://example.com/", runScripts: "outside-only", pretendToBeVisual: true });
const { window } = dom;

// localStorage shim exists in jsdom; fetch needs wiring to node's
window.fetch = fetch;

const combined = ["js/config.js", "js/icons.js", "js/i18n.js", "js/data.js", "js/precomputed.js", "js/env.js", "js/gemini.js", "js/app.js"].map(load).join("\n;\n")
  + "\n;globalThis.__getState = () => state; globalThis.__getPre = () => PRECOMPUTED;";
window.eval(combined);

const $ = id => window.document.getElementById(id);
const assert = (c, msg) => { if (!c) { console.error("FAIL:", msg); process.exitCode = 1; } else console.log("ok:", msg); };

assert($("district").options.length === 38, "38 districts in dropdown");
$("district").value = "Darbhanga";
$("season").value = "kharif";

// run environment analysis (live Open-Meteo)
await window.eval("onAnalyze()");
await new Promise(r => setTimeout(r, 4000));
const envHtml = $("envResult").innerHTML;
assert(/बाढ़ का खतरा|Flood risk/.test(envHtml), "env panel rendered");
assert(/m\b/.test(envHtml), "elevation shown");
const env = window.__getState().env;
console.log("  env:", JSON.stringify({ band: env.floodBand, score: env.floodScore, elev: env.elevationM, river: env.river, rain30: env.weather.past30RainMm, rain7: env.weather.next7RainMm }));
assert(env.floodBand === "High" || env.floodBand === "Medium", "Darbhanga flood risk is High/Medium, got " + env.floodBand);

// plan generation in demo mode (no key) -> should fail gracefully until precomputed exists
$("planBtn").disabled = false;
await window.eval("onPlan()");
await new Promise(r => setTimeout(r, 500));
console.log("  planStatus (expected failure w/o precomputed):", $("planStatus").textContent.trim());

// now inject fake precomputed and re-run
window.__getPre()["darbhanga-kharif"] = { label: "demo", plan: { ranked_crops: [{name:"Dhaan (Swarna-Sub1)", score: 88, flood_tolerance: "high", why:"test kyun", risk:"test risk", source_id:"flood-rice-1"}], avoid: [{name:"Gehun", reason:"test"}], calendar: [{window:"July", task:"Ropai", details:"test"}], alerts: ["test alert"] } };
await window.eval("onPlan()");
await new Promise(r => setTimeout(r, 300));
const planHtml = $("planResult").innerHTML;
assert(planHtml.includes("Swarna-Sub1"), "plan rendered with demo data");
assert(planHtml.includes("Demo data") || planHtml.includes("डेमो डेटा"), "demo badge shown");
assert(!/NaN|undefined/.test(planHtml), "no NaN/undefined in plan HTML");
console.log("ALL DONE");
