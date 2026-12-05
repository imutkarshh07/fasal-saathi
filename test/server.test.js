const test = require("node:test");
const assert = require("node:assert/strict");
const server = require("../server");

let base;
test.before(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

const post = (origin, body = "{}") => fetch(base + "/api/gemini", {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) },
  body,
});

test("GET /health returns ok", async () => {
  const r = await fetch(base + "/health");
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
});

test("/health sends CORS header only for allowed origins", async () => {
  const ok = await fetch(base + "/health", { headers: { Origin: "https://fasal-saathi-eight.vercel.app" } });
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://fasal-saathi-eight.vercel.app");
  const bad = await fetch(base + "/health", { headers: { Origin: "https://evil.example" } });
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
});

test("POST /api/gemini rejects missing origin", async () => {
  const r = await post(null);
  assert.equal(r.status, 403);
});

test("POST /api/gemini rejects foreign and look-alike origins", async () => {
  for (const o of ["https://evil.example", "https://fasal-saathi.vercel.app.evil.com", "http://fasal-saathi-eight.vercel.app", "https://imutkarshh07.github.io.evil.com"]) {
    const r = await post(o);
    assert.equal(r.status, 403, o);
  }
});

test("allowed origins pass the origin check (then stop at missing API key)", async () => {
  const saved = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    for (const o of ["https://imutkarshh07.github.io", "https://fasal-saathi-eight.vercel.app"]) {
      const r = await post(o);
      assert.equal(r.status, 500, o);
      assert.equal(r.headers.get("access-control-allow-origin"), o);
    }
  } finally { if (saved) process.env.GEMINI_API_KEY = saved; }
});

test("non-POST methods are rejected and OPTIONS preflight is 204", async () => {
  const get = await fetch(base + "/api/gemini", { headers: { Origin: "https://imutkarshh07.github.io" } });
  assert.equal(get.status, 405);
  const opt = await fetch(base + "/api/gemini", { method: "OPTIONS", headers: { Origin: "https://imutkarshh07.github.io" } });
  assert.equal(opt.status, 204);
});

test("invalid JSON and empty parts give 400 when configured", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  try {
    const o = "https://imutkarshh07.github.io";
    assert.equal((await post(o, "not json")).status, 400);
    assert.equal((await post(o, JSON.stringify({ parts: [] }))).status, 400);
  } finally { delete process.env.GEMINI_API_KEY; }
});

test("static server serves site files and hides server code", async () => {
  assert.equal((await fetch(base + "/")).status, 200);
  assert.equal((await fetch(base + "/server.js")).status, 404);
  assert.equal((await fetch(base + "/package.json")).status, 404);
  assert.equal((await fetch(base + "/js/env.js")).status, 200);
});
