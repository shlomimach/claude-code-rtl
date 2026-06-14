const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const { MARK_START, applyText, removeText } = require("./rtl-css");
const { JS_MARK_START, applyJsText, removeJsText } = require("./rtl-js");

// Each target is a pair of files in a Claude Code webview folder.
function getClaudeTargets() {
  const targets = [];
  for (const ext of vscode.extensions.all) {
    // Match only the official Claude Code extension (not our own, not lookalikes).
    if (!ext.id.toLowerCase().startsWith("anthropic.claude-code")) continue;
    const css = path.join(ext.extensionPath, "webview", "index.css");
    const js = path.join(ext.extensionPath, "webview", "index.js");
    if (fs.existsSync(css)) targets.push({ css, js });
  }
  return targets;
}

// transform: produces the patched content. pristineTransform: produces the
// file with our block removed, used once to capture a pristine .bak backup
// before we ever modify another extension's file.
function patchFile(filePath, transform, pristineTransform) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  const original = fs.readFileSync(filePath, "utf8");
  const next = transform(original);
  if (next === original) return false;
  const backup = filePath + ".crm-rtl.bak";
  if (!fs.existsSync(backup)) {
    fs.writeFileSync(backup, pristineTransform(original), "utf8");
  }
  fs.writeFileSync(filePath, next, "utf8");
  return true;
}

// Returns true if anything actually changed.
function applyToTarget(target) {
  let changed = false;
  if (patchFile(target.css, applyText, removeText)) changed = true;
  if (patchFile(target.js, applyJsText, removeJsText)) changed = true;
  return changed;
}

function removeFromTarget(target) {
  let changed = false;
  if (patchFile(target.css, removeText, removeText)) changed = true;
  if (patchFile(target.js, removeJsText, removeJsText)) changed = true;
  return changed;
}

function offerReload(message) {
  vscode.window
    .showInformationMessage(message, "Reload Window")
    .then((choice) => {
      if (choice === "Reload Window") {
        vscode.commands.executeCommand("workbench.action.reloadWindow");
      }
    });
}

function enable(interactive) {
  const targets = getClaudeTargets();
  if (targets.length === 0) {
    if (interactive) {
      vscode.window.showWarningMessage("Claude Code RTL: could not find the Claude Code webview files.");
    }
    return;
  }
  let changed = false;
  for (const t of targets) {
    try {
      if (applyToTarget(t)) changed = true;
    } catch (e) {
      vscode.window.showErrorMessage("Claude Code RTL: failed to patch " + t.css + " — " + e.message);
    }
  }
  if (changed) {
    offerReload("Claude Code RTL applied. Reload the window to see Hebrew right-to-left.");
  } else if (interactive) {
    vscode.window.showInformationMessage("Claude Code RTL is already applied.");
  }
}

function disable() {
  const targets = getClaudeTargets();
  let changed = false;
  for (const t of targets) {
    try {
      if (removeFromTarget(t)) changed = true;
    } catch (e) {
      vscode.window.showErrorMessage("Claude Code RTL: failed to clean " + t.css + " — " + e.message);
    }
  }
  if (changed) {
    offerReload("Claude Code RTL removed. Reload the window to restore the default layout.");
  } else {
    vscode.window.showInformationMessage("Claude Code RTL was not applied.");
  }
}

function activate(context) {
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 50);
  status.text = "$(symbol-text) RTL";
  status.tooltip = "Claude Code RTL (Internal) — click for status";
  status.command = "crmRtl.status";
  status.show();
  context.subscriptions.push(status);

  context.subscriptions.push(
    vscode.commands.registerCommand("crmRtl.enable", () => enable(true)),
    vscode.commands.registerCommand("crmRtl.disable", () => disable()),
    vscode.commands.registerCommand("crmRtl.status", () => {
      const targets = getClaudeTargets();
      if (targets.length === 0) {
        vscode.window.showInformationMessage("Claude Code RTL: Claude Code webview not found.");
        return;
      }
      const applied = targets.every((t) => {
        const cssOk = fs.readFileSync(t.css, "utf8").includes(MARK_START);
        const jsOk = !fs.existsSync(t.js) || fs.readFileSync(t.js, "utf8").includes(JS_MARK_START);
        return cssOk && jsOk;
      });
      vscode.window.showInformationMessage(
        "Claude Code RTL: " + (applied ? "ACTIVE" : "not fully applied") + " (" + targets.length + " target(s))."
      );
    })
  );

  // Self-heal on every startup: re-apply (or re-apply after a Claude Code update
  // replaced the webview folder). Non-interactive so it only prompts when it
  // actually had to make a change. Can be turned off org-wide / per-user via the
  // crmRtl.autoApply setting without uninstalling the extension.
  if (vscode.workspace.getConfiguration("crmRtl").get("autoApply", true)) {
    enable(false);
  }
}

function deactivate() {}

module.exports = { activate, deactivate };
