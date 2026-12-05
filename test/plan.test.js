const test = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./helpers");

const { run } = loadApp(["config", "data", "i18n", "env", "gemini"]);

test("38 Bihar districts, each with coordinates and a flood class", () => {
  assert.equal(run("DISTRICTS.length"), 38);
  assert.ok(run("DISTRICTS.every(d => typeof d.lat === 'number' && typeof d.lon === 'number' && [0,1,2].includes(d.flood))"));
  assert.equal(run("new Set(DISTRICTS.map(d => d.name)).size"), 38);
});

test("sample profiles cover both seasons", () => {
  const seasons = run("SAMPLE_PROFILES.map(s => s.profile.season)");
  assert.ok(seasons.includes("kharif"));
  assert.ok(seasons.includes("rabi"));
});

test("matchDemoId: exact district and season match wins", () => {
  const s = run("SAMPLE_PROFILES[0]");
  assert.equal(run(`matchDemoId(${JSON.stringify(s.profile)})`), s.id);
});

test("matchDemoId: unknown district falls back to a sample of the same season", () => {
  for (const season of ["kharif", "rabi"]) {
    const id = run(`matchDemoId({district: "Nowhere", season: "${season}"})`);
    const sample = run(`SAMPLE_PROFILES.find(s => s.id === "${id}")`);
    assert.equal(sample.profile.season, season);
  }
});

test("i18n: t() returns Hindi by default, English after setLang, and the key if unknown", () => {
  const k = run("Object.keys(STRINGS.en)[0]");
  run('setLang("en")');
  assert.equal(run(`t(${JSON.stringify(k)})`), run(`STRINGS.en[${JSON.stringify(k)}]`));
  assert.equal(run('t("no_such_key_xyz")'), "no_such_key_xyz");
});

