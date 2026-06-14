// The script injected into Claude Code's webview bundle (index.js).
// CSS is blind to text content, so it cannot tell a Hebrew paragraph from an
// English one (both are <p>). This script reads each block's text and sets its
// direction. Everything is wrapped in try/catch so it can never break the UI.

const JS_MARK_START = "/* === CRM-RTL-JS START (do not edit; managed by Claude Code RTL Internal) === */";
const JS_MARK_END = "/* === CRM-RTL-JS END === */";

const RTL_JS = `
${JS_MARK_START}
;(function () {
  try {
    if (window.__crmRtlAuto) return;
    window.__crmRtlAuto = true;
    document.documentElement.setAttribute("data-crm-rtl-auto", "1");
    var SEL = [
      '[class*="message_"] p',
      '[class*="message_"] li',
      '[class*="message_"] h1',
      '[class*="message_"] h2',
      '[class*="message_"] h3',
      '[class*="message_"] h4',
      '[class*="message_"] h5',
      '[class*="message_"] h6',
      '[class*="message_"] blockquote',
      '[class*="message_"] td',
      '[class*="message_"] th'
    ].join(",");
    var SKIP = 'pre, code, .monaco-editor, [class*="codeBlock"], [class*="terminal"], [class*="bashCommand"], [class*="tool"]';
    // Any Hebrew letter -> RTL (even if the line is mostly English code terms,
    // e.g. "npm run dev מה עושה?" is a Hebrew question). Otherwise, any Latin
    // letter -> LTR. Neutral text (numbers/punctuation only) is left as-is.
    function dirFor(t) {
      if (/[\\u0590-\\u05FF]/.test(t)) return "rtl";
      if (/[A-Za-z]/.test(t)) return "ltr";
      return null;
    }
    function fix(el) {
      try {
        if (el.closest(SKIP)) return;
        var d = dirFor(el.textContent || "");
        if (!d) return;
        // Set only direction; the CSS uses text-align:start, so alignment
        // always follows direction (rtl -> right, ltr -> left). One source of
        // truth means the block and its text can never point opposite ways.
        el.style.setProperty("direction", d, "important");
      } catch (e) {}
    }
    function scan() {
      try {
        document.querySelectorAll(SEL).forEach(fix);
      } catch (e) {}
    }
    var raf = null;
    function schedule() {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        scan();
      });
    }
    var obs = new MutationObserver(schedule);
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    schedule();
  } catch (e) {}
})();
${JS_MARK_END}
`;

function stripJs(js) {
  const start = js.indexOf(JS_MARK_START);
  if (start === -1) return js;
  const end = js.indexOf(JS_MARK_END, start);
  if (end === -1) return js;
  return (js.slice(0, start) + js.slice(end + JS_MARK_END.length)).replace(/\s+$/, "");
}

function applyJsText(js) {
  return stripJs(js).replace(/\s+$/, "") + "\n" + RTL_JS.trim() + "\n";
}

function removeJsText(js) {
  return stripJs(js) + "\n";
}

module.exports = { JS_MARK_START, JS_MARK_END, RTL_JS, stripJs, applyJsText, removeJsText };
