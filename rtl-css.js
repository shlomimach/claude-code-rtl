// Single source of truth for the injected RTL CSS and the patch helpers.
// No 'vscode' dependency, so this file is reused by both the extension and
// the standalone applier, and is unit-testable on its own.
//
// Selectors are based on Claude Code's real chat DOM:
//   <div data-testid="assistant-message" class="message_*"><span class="root_*">
//     <p>..text..</p> <h2>..</h2> <ul><li>..</li></ul>
//     <div class="codeBlockWrapper_*"><pre><code>..</code></pre></div>
// There is no ".rendered-markdown" class on chat messages.

const MARK_START = "/* === CRM-RTL-INJECT START (do not edit; managed by Claude Code RTL Internal) === */";
const MARK_END = "/* === CRM-RTL-INJECT END === */";

const RTL_CSS = `
${MARK_START}
/* The conversation flows RTL: bubbles, bullets and avatars sit on the right. */
[class*="message_"]:not(pre):not(code),
[data-testid$="-message"] {
  direction: rtl !important;
}

/* Text blocks align to "start", so alignment always follows the block's
   direction. The injected script sets each block's direction by its dominant
   language, and alignment follows automatically (rtl -> right, ltr -> left). */
[class*="message_"] p,
[class*="message_"] li,
[class*="message_"] ul,
[class*="message_"] ol,
[class*="message_"] blockquote,
[class*="message_"] h1,
[class*="message_"] h2,
[class*="message_"] h3,
[class*="message_"] h4,
[class*="message_"] h5,
[class*="message_"] h6,
[class*="message_"] td,
[class*="message_"] th,
[class*="messageInput"] {
  text-align: start !important;
}

/* Breathing room so the conversation is not glued to the screen edge. */
[class*="messagesContainer"],
[class*="messageContainer"] {
  padding-inline: 16px !important;
}

/* --- Hard LTR guards: code, terminal, diffs, tool calls, editors --- */
pre,
pre *,
code,
kbd,
.monaco-editor,
.monaco-editor *,
[class*="codeBlock"],
[class*="terminal"],
[class*="diff"],
[class*="bashCommand"],
[class*="toolBody"],
[class*="toolResult"],
[class*="toolUse"],
[class*="toolName"],
[class*="toolSummary"],
[class*="slashCommand"] {
  direction: ltr !important;
  text-align: left !important;
  unicode-bidi: isolate;
}
${MARK_END}
`;

function strip(css) {
  const start = css.indexOf(MARK_START);
  if (start === -1) return css;
  const end = css.indexOf(MARK_END, start);
  if (end === -1) return css;
  return (css.slice(0, start) + css.slice(end + MARK_END.length)).replace(/\s+$/, "");
}

function applyText(css) {
  return strip(css).replace(/\s+$/, "") + "\n" + RTL_CSS.trim() + "\n";
}

function removeText(css) {
  return strip(css) + "\n";
}

module.exports = { MARK_START, MARK_END, RTL_CSS, strip, applyText, removeText };
