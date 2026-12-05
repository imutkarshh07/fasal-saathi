// Loads the browser scripts (plain globals, no modules) into a Node vm context.
const vm = require("vm");
const fs = require("fs");
const path = require("path");

function loadApp(files = ["config", "data", "i18n", "env", "gemini"], fetchStub) {
  const store = {};
  const ctx = vm.createContext({
    console, URL, Math, Date, JSON, Promise,
    fetch: fetchStub || (async () => { throw new Error("network disabled in tests"); }),
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
  });
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f + ".js"), "utf8"), ctx, { filename: f + ".js" });
  }
  return { ctx, run: code => vm.runInContext(code, ctx) };
}
module.exports = { loadApp };
