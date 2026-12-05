const test = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("./helpers");

const { run } = loadApp(["config", "data", "env"]);

test("normElev: lower land means higher flood risk", () => {
  assert.equal(run("normElev(30)"), 1.0);
  assert.equal(run("normElev(50)"), 0.75);
  assert.equal(run("normElev(60)"), 0.45);
  assert.equal(run("normElev(80)"), 0.25);
  assert.equal(run("normElev(120)"), 0.1);
  assert.equal(run("normElev(null)"), 0.5);
});

test("normRiver: closer to a river means higher risk", () => {
  assert.equal(run("normRiver(1)"), 1.0);
  assert.equal(run("normRiver(5)"), 0.7);
  assert.equal(run("normRiver(10)"), 0.4);
  assert.equal(run("normRiver(40)"), 0.15);
});

test("normHistory: BSDMA flood class maps to weight", () => {
  assert.equal(run("normHistory(2)"), 1.0);
  assert.equal(run("normHistory(1)"), 0.65);
  assert.equal(run("normHistory(0)"), 0.2);
});

test("normRain: heavy forecast raises score, off-season dampens it", () => {
  assert.equal(run("normRain({next7RainMm: 200, heavyRainDaysNext7: 0}, 7)"), 1.0);
  assert.equal(run("normRain({next7RainMm: 100, heavyRainDaysNext7: 0}, 7)"), 0.65);
  assert.equal(run("normRain({next7RainMm: 100, heavyRainDaysNext7: 2}, 7)"), 0.9);
  assert.equal(run("normRain({next7RainMm: 5, heavyRainDaysNext7: 0}, 7)"), 0.1);
  const off = run("normRain({next7RainMm: 200, heavyRainDaysNext7: 0}, 0)");
  assert.ok(Math.abs(off - 0.4) < 1e-9);
});

test("droughtSignal: only during monsoon, graded by rainfall", () => {
  assert.equal(run("droughtSignal({past30RainMm: 10, next7RainMm: 5}, 7)").level, 2);
  assert.equal(run("droughtSignal({past30RainMm: 60, next7RainMm: 40}, 7)").level, 1);
  assert.equal(run("droughtSignal({past30RainMm: 200, next7RainMm: 40}, 7)").level, 0);
  assert.equal(run("droughtSignal({past30RainMm: 0, next7RainMm: 0}, 1)").level, 0);
});

test("nearestRiver returns a river name and distance", () => {
  const r = run("nearestRiver(26.12, 85.9)");
  assert.equal(typeof r.km, "number");
  assert.ok(r.km >= 0);
});

test("analyzeEnvironment: score is weighted sum and band matches thresholds", async () => {
  const stub = async url => ({
    json: async () => String(url).includes("elevation")
      ? { elevation: [45] }
      : { daily: {
          precipitation_sum: Array(40).fill(5),
          temperature_2m_max: Array(40).fill(33),
          temperature_2m_min: Array(40).fill(24),
        } },
  });
  const app = loadApp(["config", "data", "env"], stub);
  const name = app.run("DISTRICTS[0].name");
  const out = await app.run(`analyzeEnvironment(${JSON.stringify(name)})`);
  const p = out.parts;
  const expected = Math.round((0.30 * p.elevation + 0.30 * p.river + 0.25 * p.history + 0.15 * p.rain) * 100) / 100;
  assert.equal(out.floodScore, expected);
  assert.ok(out.floodScore >= 0 && out.floodScore <= 1);
  const band = out.floodScore >= 0.6 ? "High" : out.floodScore >= 0.35 ? "Medium" : "Low";
  assert.equal(out.floodBand, band);
  assert.equal(out.elevationM, 45);
  await assert.rejects(app.run(`analyzeEnvironment("Nowhere")`), /unknown district/);
});
