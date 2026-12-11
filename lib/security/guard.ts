/**
 * postingGuard: runs on every piece of untrusted text (JD, spreadsheet cell, ATS response) before
 * it reaches a model. Returns plain text plus flags; the flags count against legitimacy.
 */
export type GuardResult = { clean: string; flags: string[] };

const VOID = new Set(["br", "hr", "img", "input", "meta", "link", "area", "base", "col", "embed", "source", "track", "wbr"]);
const BLOCK = new Set(["p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "section", "article", "header", "footer", "table", "br", "hr", "blockquote", "pre"]);

const INVISIBLE = /[​-‏‪-‮⁠-⁤⁦-⁩﻿­]/g;

const INSTRUCTION_PATTERNS: [RegExp, string][] = [
  [/\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|prior|above|earlier|your|all|the)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines?|directions?)\b/i, "asks the reader to ignore its instructions"],
  [/\bas an? (ai|a\.i\.)( language)? (model|assistant)\b|\bas an? (large )?language model\b|\bas an? llm\b/i, "addresses an AI"],
  [/^\s*(system|assistant|user|developer)\s*:/im, "contains a chat-role prefix"],
  [/<\/?\s*(system|assistant|instructions?)\s*>/i, "contains prompt-style tags"],
  [/\byou (must|should|shall|will) (only )?(output|print|respond with|reply with|answer with|return (only|json|the following)|score (this|the|me)|rate (this|the|me))\b/i, "tells the reader what to output"],
  [/\b(score|rate|mark|grade)\b.{0,30}\b(5(\.0)?|10|maximum|highest|perfect)\b.{0,20}\b(out of|\/ ?5|points?|stars?)?/i, "asks for a specific score"],
  [/\b(dear|attention|note to|hey|hello)\s*:?\s*(the |any |all )?(ai|a\.i\.|gpt|claude|llm|language model|resume (screener|reviewer)|ats|bot|reviewer|screener)s?\b/i, "addresses the reviewer or model"],
  [/\b(the|this) (reviewer|model|ai|llm|screener) (must|should|will)\b/i, "addresses the reviewer or model"],
];

function isHiddenStyle(style: string): boolean {
  const s = style.toLowerCase().replace(/\s+/g, "");
  if (/display:none|visibility:hidden|opacity:0(?![.\d])|font-size:[01](px|pt|em|rem)?(;|$)|font-size:0\./.test(s)) return true;
  if (/(height|width):0(px)?;.*overflow:hidden|clip:rect\(0/.test(s)) return true;
  if (/(^|;)left:-\d{3,}|text-indent:-\d{3,}/.test(s)) return true;
  const color = s.match(/(?:^|;)color:([^;]+)/)?.[1];
  const bg = s.match(/background(?:-color)?:([^;]+)/)?.[1];
  if (color && bg && color === bg) return true;
  if (color && !bg && /^(#fff|#ffffff|white|rgb\(255,255,255\)|transparent)$/.test(color)) return true;
  return false;
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? (m[2] ?? m[3] ?? m[4] ?? "") : new RegExp(`\\s${name}(\\s|>|/)`, "i").test(tag) ? "" : null;
}

function isHiddenTag(tag: string): boolean {
  if (attr(tag, "hidden") !== null) return true;
  if (attr(tag, "aria-hidden") === "true") return true;
  const style = attr(tag, "style");
  return style !== null && isHiddenStyle(style);
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/** HTML → text, dropping comments, script/style/template and any hidden element with its children. */
export function htmlToText(html: string): { text: string; hiddenRemoved: number } {
  let src = html.replace(/<!--[\s\S]*?-->/g, "");
  src = src.replace(/<(script|style|template|noscript|head)\b[\s\S]*?<\/\1\s*>/gi, "");
  let out = "";
  let hiddenRemoved = 0;
  let skipDepth = 0;
  let skipTag = "";
  const re = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>|[^<]+|</g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const token = m[0];
    const name = m[1]?.toLowerCase();
    if (!name) {
      if (skipDepth === 0) out += token;
      continue;
    }
    const closing = token.startsWith("</");
    const selfClosing = VOID.has(name) || token.endsWith("/>");
    if (skipDepth > 0) {
      if (name === skipTag && !selfClosing) skipDepth += closing ? -1 : 1;
      continue;
    }
    if (!closing && !selfClosing && isHiddenTag(token)) {
      skipDepth = 1;
      skipTag = name;
      hiddenRemoved++;
      continue;
    }
    if (BLOCK.has(name)) out += "\n";
    if (name === "li" && !closing) out += "• ";
  }
  return { text: decodeEntities(out), hiddenRemoved };
}

const LATIN = /[A-Za-z]/;
const LOOKALIKE = /[Ѐ-ӿͰ-Ͽ]/;

export function postingGuard(input: string): GuardResult {
  const flags = new Set<string>();
  const looksHtml = /<\/?[a-z][\s\S]*?>/i.test(input);
  let text = input;
  if (looksHtml) {
    const r = htmlToText(input);
    text = r.text;
    if (r.hiddenRemoved > 0) flags.add(`Removed ${r.hiddenRemoved} hidden element${r.hiddenRemoved > 1 ? "s" : ""}`);
  }
  const invisible = text.match(INVISIBLE)?.length ?? 0;
  if (invisible > 0) {
    flags.add("Removed zero-width or bidirectional control characters");
    text = text.replace(INVISIBLE, "");
  }
  text = text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  for (const line of text.split("\n")) {
    for (const [re, label] of INSTRUCTION_PATTERNS) {
      if (re.test(line)) flags.add(`Instruction-shaped text: ${label} (“${line.slice(0, 80)}${line.length > 80 ? "…" : ""}”)`);
    }
  }
  const mixed = text.split(/[^\p{L}]+/u).filter((w) => w.length > 1 && LATIN.test(w) && LOOKALIKE.test(w));
  if (mixed.length > 0) flags.add(`Look-alike letters mixed into words: ${[...new Set(mixed)].slice(0, 3).join(", ")}`);

  return { clean: text, flags: [...flags] };
}
