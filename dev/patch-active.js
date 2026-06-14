// Standalone applier: patches every installed Claude Code version's webview
// CSS and JS with the current RTL block. Same logic the extension runs on
// startup; used here for an immediate visual test without an editor reload.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { MARK_START, applyText } = require("../rtl-css");
const { applyJsText } = require("../rtl-js");

const extDir = path.join(os.homedir(), ".vscode", "extensions");
const dirs = fs
  .readdirSync(extDir)
  .filter((d) => /^anthropic\.claude-code-/i.test(d))
  .map((d) => path.join(extDir, d, "webview"))
  .filter((p) => fs.existsSync(path.join(p, "index.css")));

for (const dir of dirs) {
  const ver = dir.split(path.sep).slice(-2)[0];
  const cssPath = path.join(dir, "index.css");
  const css = fs.readFileSync(cssPath, "utf8");
  fs.writeFileSync(cssPath, applyText(css), "utf8");

  const jsPath = path.join(dir, "index.js");
  let jsNote = "no index.js";
  if (fs.existsSync(jsPath)) {
    const js = fs.readFileSync(jsPath, "utf8");
    const wasApplied = js.includes("__crmRtlAuto");
    fs.writeFileSync(jsPath, applyJsText(js), "utf8");
    jsNote = wasApplied ? "js re-applied" : "js applied";
  }
  console.log(ver.padEnd(40), css.includes(MARK_START) ? "css re-applied" : "css applied", "|", jsNote);
}
console.log("\ntotal targets:", dirs.length);
