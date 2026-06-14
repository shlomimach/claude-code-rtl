# Claude Code RTL (Internal)

A tiny, fully auditable VS Code extension that makes the **Claude Code chat panel render Hebrew right-to-left**, while keeping code blocks, the terminal, diffs and embedded editors left-to-right.

Built in-house so the organization does not depend on a third-party extension. No runtime dependencies, no telemetry, no network access — the whole thing is a small CSS string, a small injected script, and the glue that applies them.

## What it does

- **Per-block direction:** the conversation flows RTL (bubbles, bullets and avatars on the right), and a tiny injected script sets each text block's direction by its content — **any Hebrew letter → RTL** (so a Hebrew question full of English code terms like `npm run dev מה עושה?` stays RTL), otherwise → LTR. Alignment uses `text-align: start`, so it always follows the block direction (block and text can never point opposite ways).
- **Hard LTR guards** keep code (`pre`/`code`), Monaco editors, terminals, diffs and tool-call/command blocks left-to-right.
- **Self-healing:** it re-applies on every editor startup. When Claude Code updates (which replaces its `webview` folder), the extension re-detects the new folder and re-patches it.
- **Idempotent & reversible:** the injected CSS/JS live between clear markers; re-applying never duplicates them, and `Claude RTL: Disable` removes them cleanly. A pristine `*.crm-rtl.bak` backup is written before any file is first modified.

## How it works (mechanism)

Claude Code's UI is a webview backed by two files in its install folder:

`<editor>/extensions/anthropic.claude-code-*/webview/index.css` and `…/index.js`

There is no supported API to style or script another extension's webview from the outside, so the extension appends:

- a managed **CSS block** to `index.css` (layout direction + LTR guards), between `/* === CRM-RTL-INJECT START … === */ … /* === CRM-RTL-INJECT END === */`
- a managed **JS block** to `index.js` (per-block language detection), between `/* === CRM-RTL-JS START … === */ … /* === CRM-RTL-JS END === */`

It finds the folder via the VS Code extension API (so it always tracks the active version), captures a `.bak`, strips any previous managed block, and appends the current one. The injected script is wrapped in `try/catch` and guarded by `window.__crmRtlAuto`, so it can never break or double-run; it also sets `data-crm-rtl-auto="1"` on `<html>` as a "this ran" marker.

> CSS alone cannot tell a Hebrew paragraph from an English one (both are `<p>`), which is why a small script is needed to read the text and decide direction per block.

## Security / IT note

This extension **modifies Claude Code webview assets locally**: `index.css` and `index.js` inside the installed `anthropic.claude-code-*` extension folder (under the user's `~/.vscode/extensions`). It writes a pristine `*.crm-rtl.bak` backup before the first modification of each file, and all edits are bounded by clear markers and fully reversible (`Claude RTL: Disable`).

It does **not** make any network requests, does **not** collect telemetry, and has **no runtime dependencies**. The injected script only reads message text to decide its direction and sets a CSS `direction`; it sends nothing anywhere and is wrapped in `try/catch`.

## Commands & settings

- `Claude RTL: Enable / Re-apply`
- `Claude RTL: Disable`
- `Claude RTL: Show Status` (reports ACTIVE only if **both** CSS and JS blocks are present)
- Setting `crmRtl.autoApply` (default `true`) — turn off to keep the extension installed but stop auto-patching on startup; apply manually with the Enable command.

A status-bar item (`RTL`) shows it is loaded.

## Install (single machine, dev/manual)

Copy this folder into your editor's extensions directory and reload:

- VS Code: `%USERPROFILE%\.vscode\extensions\`
- Cursor: `%USERPROFILE%\.cursor\extensions\`

Then run **Developer: Reload Window**. The first time it patches Claude Code it will offer to reload again so the webview picks up the CSS.

> Note: after each Claude Code update, reload the window once so the freshly-patched CSS is loaded into the webview. The patch itself is re-applied automatically on startup.

## Build the .vsix (packager, one time)

No tooling required — `vsce` is **not** needed. The build script packages the extension using the built-in zip:

```powershell
powershell -ExecutionPolicy Bypass -File dev\build-vsix.ps1
# produces claude-code-rtl-internal-<version>.vsix in the repo root
```

Share that single `.vsix` file with the team (shared drive / Teams / internal storage).

## Install (each developer, one time)

Either from the command line:

```powershell
code --install-extension claude-code-rtl-internal-1.0.0.vsix
```

…or from the VS Code UI: **Extensions** panel → `...` menu → **Install from VSIX…** → pick the file.

Then **fully quit and reopen** VS Code (not just Reload Window) the first time. After that it is automatic forever — including across Claude Code updates (the patch self-heals on startup; just Reload Window once after a Claude Code update so the webview reloads). For zero-touch rollout, push the same `code --install-extension` line (or the `.vsix`) via Intune/GPO.

## Updating the extension later

Bump `version` in `package.json`, re-run `dev\build-vsix.ps1`, redistribute the new `.vsix`, and developers run the install command again.

## Why not just edit the CSS by hand?

Claude Code stores its UI in a version-numbered folder (`...-2.1.175-...`). Every update creates a new folder and discards the old one, wiping a manual edit. The extension exists to re-apply the patch automatically after each update.
