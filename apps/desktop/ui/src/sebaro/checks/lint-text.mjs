#!/usr/bin/env node
// lint-text.mjs: the word rules of sebaro that a machine can check without guessing, on the texts of a product.
// Node 20+, built-ins only (node:fs, node:path, node:url). Shipped as checks/lint-text.mjs in every profile copy.
//
//   node checks/lint-text.mjs [--strict] [PATH ...]     # default PATH: the current folder
//
// It reads, below each PATH (a folder is searched with its subfolders; a file is read by its extension):
//   - Android string resources: every .xml file in a res/values*/ folder (<string>, <plurals> items, <string-array>
//     items; the text after entities, escapes and tags are resolved)
//   - the words of a web product: <lang>.json and <lang>.ts in a folder named i18n, strings or locales
//     (string values; in .ts the string literals)
//   - the long texts of a website: every .md and .mdx file below a folder src/content/ (without front matter keys,
//     code, link targets and HTML comments)
//   - for T8 also the product's code: .kt, .tsx, .jsx, .astro (action labels only, see T8)
// Not read: node_modules, build output (build, dist, out, .astro, .gradle, …), test folders, the sebaro copy (a folder
// with sebaro-export.json) and the product's files (sebaro-product). The store listings
// (src/main/play/listings/<locale>/) are read by checks/lint-store.mjs, with these rules and the store's own.
//
// Rules (the id in front of every finding; the rule of the sebaro Blueprint in brackets):
//   T1  U+202F (narrow no-break space) or U+2009 (thin space) in a text: use U+00A0 (TXT-04)
//   T2  an exclamation mark in a text (HAL-05)
//   T3  three dots "..." instead of the one character "…" (TXT-05)
//   T4  a word for people with a sign inside (Nutzer*innen, Nutzer:in, jede:r, NutzerInnen) (TXT-05)
//   T5  an emoji in a text (HAL-05)
//   T6  "wir" (lower case, inside a sentence) in a text of the product (TXT-01)
//   T7  the language files of a web product's JSON words do not have the same keys (DE and EN from v1)
//   T8  an action labelled only "OK", "Ja", "Weiter", "Los", "Bestätigen" ("OK", "Yes", "Next", "Continue", "Go",
//       "Confirm"): the label of SbPrimaryAction, SbPrimaryActionBar, SbPrimaryActionModel, SbSecondaryAction,
//       SbTextAction, SbDangerAction, SbCancelAction, SbNotificationAction or confirmText = in Kotlin (a literal or
//       R.string.<name>, looked up in every values* folder read), and the content of a <button> in .tsx, .jsx and
//       .astro (a literal or t("<key>"), looked up in the JSON words read); "Weiter: <Ziel>" passes (AKT-04)
// T4, T5 and T8 take the patterns of the workshop's page check (check_demo.py TXT8, TXT9, TXT11), T1 those of the
// Blueprint's site check (check_site.py TEXT). Deliberately not checked: "Sie" (a grep finds the third person as
// often as the address) and the keys of Android strings (Android Lint's MissingTranslation does that).
//
// An exception is a line `sebaro-allow <ID>: <reason>` in a comment on the line of the finding or on the line above
// it (`<!-- sebaro-allow T2: … -->`, `// sebaro-allow T8: …`, `<!-- … -->` in Markdown). A marker without a reason
// does not count. JSON has no comments: a JSON word that breaks a rule on purpose is listed in a file
// sebaro-allow.txt beside the JSON file, one line `sebaro-allow <ID> <key>: <reason>` (key as "nav.title").
// The summary line counts the findings per rule and the exceptions that were used.
//
// Exit codes: 0 no finding, or findings without --strict (they are warnings until the products are clean) ·
// 1 --strict and at least one finding · 2 usage error or a PATH that does not exist.

import fs from "node:fs";
import path from "node:path";
import url from "node:url";

export const RULES = {
  T1: ["TXT-04", "U+202F or U+2009 in a text; use U+00A0"],
  T2: ["HAL-05", "an exclamation mark in a text"],
  T3: ["TXT-05", 'three dots "..." instead of "…"'],
  T4: ["TXT-05", "a word for people with a sign inside; write a neutral word or both forms"],
  T5: ["HAL-05", "an emoji in a text; say it in words"],
  T6: ["TXT-01", '"wir" in a text of the product; say what happens or address with "du"'],
  T7: ["DE+EN", "the language files do not have the same keys"],
  T8: ["AKT-04", "an action labelled only with a bare word; name what it does (verb + object, \"Weiter: <Ziel>\")"],
};

const SKIP_DIRS = new Set(["node_modules", ".git", "build", "dist", "out", ".astro", ".gradle", ".idea", ".kotlin",
  "coverage", "test-results", "playwright-report", "target", "sebaro-product", ".svelte-kit", ".next", ".turbo"]);
const TEST_DIR = /^(test|tests|androidTest|test[A-Z][A-Za-z]*|__tests__|e2e)$/;

// check_demo.py TXT8 (D98): a sign inside a German word for people. JavaScript's \b and \w know ASCII only, so the
// word edges are written with \p{L} and \p{N}.
const W = "\\p{L}\\p{N}_";
const GENDER_END = `(?=-[A-ZÄÖÜ]|[^${W}-]|$)`;
const START = `(?<![${W}])`;
const PRONOUN_STEM = "(?:[Jj]ede|[Ee]ine?|[Kk]eine?|[Mm]eine?|[Dd]eine?|[Ss]eine?|[Ii]hre?|[Uu]nsere?|[Ee]ure|[Ee]uer" +
  "|[Dd]iese|[Jj]ene|[Ww]elche|[Ss]olche|[Mm]anche|[Aa]lle)";
const PAIR_WORD = "(?:der|die|dem|den|des|er|sie|ihm|ihn|ihr)";
export const GENDER_SIGN_RE = new RegExp(
  "[a-zäöüß][*∗:_·][iI]nnen" +
  `|${START}[A-ZÄÖÜ][a-zäöüß]*[a-zäöüß][*∗:_·][iI]n${GENDER_END}` +
  "|[a-zäöüß]Innen(?![A-ZÄÖÜ])" +
  `|${START}[A-ZÄÖÜ][a-zäöüß]+(?:er|or|nt|ist|eur|nd|eg|og|zt|kt|rt|at)In${GENDER_END}` +
  `|${START}${PRONOUN_STEM}[*∗:_·](?:r|n|m|s|e|en|er|em|es)${GENDER_END}` +
  `|${START}(?:[Dd]er|[Dd]ie|[Dd]em|[Dd]en|[Dd]es|[Ee]r|[Ss]ie|[Ii]hm|[Ii]hn|[Ii]hr)[*∗:_·]${PAIR_WORD}${GENDER_END}` +
  `|${START}[A-ZÄÖÜ][a-zäöüß]+e[*∗:_·](?:r|n|m|s)${GENDER_END}`, "gu");
// check_demo.py TXT9 (D102 (25)): the emoji blocks, the regional indicators, the other characters with
// Emoji_Presentation, or any character followed by U+FE0F
export const EMOJI_RE = new RegExp("[\\u{1F004}\\u{1F0CF}\\u{1F18E}\\u{1F191}-\\u{1F19A}\\u{1F1E6}-\\u{1F1FF}\\u{1F201}" +
  "\\u{1F21A}\\u{1F22F}\\u{1F232}-\\u{1F236}\\u{1F238}-\\u{1F23A}\\u{1F250}\\u{1F251}" +
  "\\u{1F300}-\\u{1F64F}\\u{1F680}-\\u{1F6FF}\\u{1F7E0}-\\u{1F7EB}\\u{1F7F0}" +
  "\\u{1F90C}-\\u{1F9FF}\\u{1FA70}-\\u{1FAFF}\\u231A\\u231B\\u23E9-\\u23EC\\u23F0\\u23F3\\u25FD\\u25FE\\u2614\\u2615" +
  "\\u2648-\\u2653\\u267F\\u2693\\u26A1\\u26AA\\u26AB\\u26BD\\u26BE\\u26C4\\u26C5\\u26CE\\u26D4\\u26EA" +
  "\\u26F2\\u26F3\\u26F5\\u26FA\\u26FD\\u2705\\u270A\\u270B\\u2728\\u274C\\u274E\\u2753-\\u2755\\u2757" +
  "\\u2795-\\u2797\\u27B0\\u27BF\\u2B1B\\u2B1C\\u2B50\\u2B55]|.\\uFE0F", "gu");
// check_demo.py TXT11 (D102 (24)): an action whose whole text is one of these words
export const BARE_ACTION_WORDS = new Set(["OK", "Okay", "Ja", "Weiter", "Los", "Bestätigen", "Yes", "Next", "Continue",
  "Go", "Confirm"]);
const WIR_RE = new RegExp(`(?<![${W}-])wir(?![${W}])`, "gu");
const DROP_RE = /[­​-‍⁠﻿]/g;   // soft hyphen and zero-width characters
const ALLOW_RE = /sebaro-allow[ \t]+([A-Z]+[0-9]+)[ \t]*:[ \t]*(\S[^\n]*?)[ \t]*(?:-->|\*\/)?[ \t]*$/;

function clean(text) {
  return text.normalize("NFC").replace(DROP_RE, "");
}

function words(text, re) {
  const out = [];
  for (const m of text.matchAll(re)) {
    const start = text.lastIndexOf(" ", m.index) + 1;
    const end = text.indexOf(" ", m.index + m[0].length);
    const w = text.slice(start, end === -1 ? text.length : end).replace(/^[„“‚‘"'()[\]{}.,;!?…]+|[„“‚‘"'()[\]{}.,;!?…]+$/g, "");
    if (!out.includes(w)) out.push(w);
  }
  return out;
}

/** The findings T1-T6 of one text: [{id, message}]. */
export function textFindings(raw) {
  const out = [];
  for (const [ch, label] of [[" ", "U+202F"], [" ", "U+2009"]])
    if (raw.includes(ch)) out.push({ id: "T1", message: `${label} in the text; use U+00A0` });
  const text = clean(raw);
  if (text.includes("!")) out.push({ id: "T2", message: `"!" in "${short(text)}"` });
  if (text.includes("...")) out.push({ id: "T3", message: `"..." in "${short(text)}"; write "…"` });
  for (const w of words(text, GENDER_SIGN_RE))
    out.push({ id: "T4", message: `"${w}" has a sign inside a word for people; write a neutral word or both forms` });
  for (const m of new Set(text.match(EMOJI_RE) || []))
    out.push({ id: "T5", message: `emoji "${m}" (U+${m.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")})` });
  if (WIR_RE.test(text)) out.push({ id: "T6", message: `"wir" in "${short(text)}"` });
  WIR_RE.lastIndex = 0;
  return out;
}

function short(text) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 70 ? t.slice(0, 67) + "…" : t;
}

/** Is TEXT, trimmed, one of the bare action words? */
export function isBareAction(text) {
  return BARE_ACTION_WORDS.has(clean(text).replace(/\s+/g, " ").trim());
}

// ---------------------------------------------------------------------------------------------------------------
// readers: each returns {texts: [{line, text, key}], allows: Map(line -> [{id, reason}])}

function lineAt(src, index) {
  let n = 1;
  for (let i = src.indexOf("\n"); i !== -1 && i < index; i = src.indexOf("\n", i + 1)) n++;
  return n;
}

/** The markers of a file's comments: line -> [{id, reason}]. */
export function allowsOf(src) {
  const allows = new Map();
  src.split("\n").forEach((line, i) => {
    const m = ALLOW_RE.exec(line);
    if (m) allows.set(i + 1, [...(allows.get(i + 1) || []), { id: m[1], reason: m[2] }]);
  });
  return allows;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decodeXml(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-z]+);/g, (all, e) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
      : ENTITIES[e] ?? all);
}

/** Android: the text of a resource value as the app shows it (CDATA, tags, entities and backslash escapes). */
export function androidText(inner) {
  let s = inner.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, c) => c.replace(/</g, "\u0000"));
  s = s.replace(/<[^>]*>/g, "").replace(/\u0000/g, "<");
  s = decodeXml(s);
  s = s.replace(/^\s*"|"\s*$/g, "");
  return s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\(.)/g, "$1");
}

export function readAndroid(src) {
  const body = src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
  const texts = [];
  const re = /<(string|plurals|string-array)\b([^>]*)>([\s\S]*?)<\/\1>/g;
  for (const m of body.matchAll(re)) {
    const name = (/\bname\s*=\s*"([^"]*)"/.exec(m[2]) || [])[1] || "";
    const at = m.index + m[0].indexOf(">") + 1;
    if (m[1] === "string") {
      texts.push({ line: lineAt(src, m.index), text: androidText(m[3]), key: name });
      continue;
    }
    for (const item of m[3].matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g))
      texts.push({ line: lineAt(src, at + item.index), text: androidText(item[1]), key: name });
  }
  return { texts, allows: allowsOf(src) };
}

/** JSON words: every string value with its key path ("nav.title") and the line of its key. */
export function readJson(src) {
  const data = JSON.parse(src);
  const texts = [];
  const lines = src.split("\n");
  let from = 0;
  const walk = (node, at) => {
    if (typeof node === "string") {
      const last = at.split(".").pop();
      const probe = `"${last}"`;
      let line = lines.findIndex((l, i) => i >= from && l.includes(probe));
      if (line === -1) line = lines.findIndex((l) => l.includes(probe));
      if (line !== -1) from = line;
      texts.push({ line: line + 1 || 1, text: node, key: at });
    } else if (node && typeof node === "object")
      for (const [k, v] of Object.entries(node)) walk(v, Array.isArray(node) ? `${at}.${k}` : at ? `${at}.${k}` : k);
  };
  walk(data, "");
  return { texts, allows: new Map(), data };
}

/** The string literals of a TypeScript words file, line by line, outside comments. */
export function readTs(src) {
  const texts = [];
  let inBlock = false;
  src.split("\n").forEach((raw, i) => {
    let line = raw;
    if (inBlock) {
      const end = line.indexOf("*/");
      if (end === -1) return;
      line = line.slice(end + 2);
      inBlock = false;
    }
    line = line.replace(/\/\*[\s\S]*?\*\//g, "");
    const open = line.indexOf("/*");
    if (open !== -1) { line = line.slice(0, open); inBlock = true; }
    if (/^\s*(import|export\s+\*|\/\/)/.test(line)) return;
    for (const m of line.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`|(\/\/.*$)/g)) {
      if (m[4] !== undefined) break;
      const value = (m[1] ?? m[2] ?? m[3]).replace(/\\u\{?([0-9a-fA-F]+)\}?/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
        .replace(/\\(.)/g, "$1");
      texts.push({ line: i + 1, text: value, key: "" });
    }
  });
  return { texts, allows: allowsOf(src) };
}

/** Markdown: the prose lines, without front matter keys, code, link targets, images' "!" and HTML comments. */
export function readMarkdown(src) {
  const texts = [];
  const lines = src.split("\n");
  let i = 0;
  if (/^---\s*$/.test(lines[0] || "")) {
    for (i = 1; i < lines.length && !/^---\s*$/.test(lines[i]); i++) {
      const m = /^\s*[\w-]+\s*:\s*(.*)$/.exec(lines[i]);
      const value = (m ? m[1] : lines[i]).trim().replace(/^["']|["']$/g, "").replace(/`[^`]*`/g, "");
      if (value && !/^(\[.*\]|true|false|[0-9-:.TZ ]+|https?:\S+|\/\S*)$/.test(value)) texts.push({ line: i + 1, text: value, key: "" });
    }
    i++;
  }
  let fence = null;
  let comment = false;
  let indented = false;   // an indented code block: 4 spaces or a tab after a blank line
  for (; i < lines.length; i++) {
    let line = lines[i];
    const f = /^\s*(```+|~~~+)/.exec(line);
    if (fence) { if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = null; continue; }
    if (f) { fence = f[1]; continue; }
    if (/^( {4}|\t)/.test(line) && (indented || !(lines[i - 1] || "").trim())) { indented = true; continue; }
    if (line.trim()) indented = false;
    if (comment) {
      const end = line.indexOf("-->");
      if (end === -1) continue;
      line = line.slice(end + 3);
      comment = false;
    }
    line = line.replace(/<!--[\s\S]*?-->/g, "");
    const open = line.indexOf("<!--");
    if (open !== -1) { line = line.slice(0, open); comment = true; }
    line = line.replace(/`[^`]*`/g, "").replace(/!\[([^\]]*)\]/g, "[$1]").replace(/\]\([^)]*\)/g, "]")
      .replace(/<https?:[^>]*>/g, "").replace(/<[^>]+>/g, "");
    if (line.trim()) texts.push({ line: i + 1, text: line, key: "" });
  }
  return { texts, allows: allowsOf(src) };
}

// ---------------------------------------------------------------------------------------------------------------
// T8: action labels in code

const KOTLIN_ACTIONS = /\b(SbPrimaryAction|SbPrimaryActionBar|SbPrimaryActionModel|SbSecondaryAction|SbTextAction|SbDangerAction|SbCancelAction|SbNotificationAction)\s*\(|\bconfirmText\s*=/g;

/** The first argument of the call whose "(" is at OPEN, or its named argument text= / label=. */
function labelArg(src, open) {
  let depth = 0;
  let start = open + 1;
  const args = [];
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '"') { i = skipString(src, i); continue; }
    if (c === "(" || c === "[" || c === "{") depth++;
    else if (c === ")" || c === "]" || c === "}") {
      depth--;
      if (depth === 0) { args.push(src.slice(start, i)); break; }
    } else if (c === "," && depth === 1) { args.push(src.slice(start, i)); start = i + 1; }
  }
  const named = args.find((a) => /^\s*(text|label)\s*=/.test(a));
  if (named) return named.replace(/^\s*(text|label)\s*=/, "");
  return args.find((a) => !/^\s*[A-Za-z_]\w*\s*=(?!=)/.test(a)) ?? "";
}

function skipString(src, i) {
  if (src.startsWith('"""', i)) { const e = src.indexOf('"""', i + 3); return e === -1 ? src.length : e + 2; }
  for (let j = i + 1; j < src.length; j++) {
    if (src[j] === "\\") j++;
    else if (src[j] === '"' || src[j] === "\n") return j;
  }
  return src.length;
}

/** The label expression of a Kotlin argument: {literal} or {res: name}, or null for anything else. */
function kotlinLabel(expr) {
  const e = expr.trim();
  let m = /^"((?:[^"\\$]|\\.)*)"$/.exec(e);
  if (m) return { literal: m[1].replace(/\\(.)/g, "$1") };
  m = /^(?:sb)?[sS]tringResource\(\s*(?:id\s*=\s*)?R\.string\.(\w+)\s*\)$|^(?:\w+\.)*getString\(\s*R\.string\.(\w+)\s*\)$/.exec(e);
  if (m) return { res: m[1] ?? m[2] };
  return null;
}

export function kotlinActions(src) {
  const out = [];
  for (const m of src.matchAll(KOTLIN_ACTIONS)) {
    let expr;
    if (m[1]) expr = labelArg(src, m.index + m[0].length - 1);
    else {
      const rest = src.slice(m.index + m[0].length);
      const fake = "(" + rest;
      expr = labelArg(fake, 0);
    }
    const label = kotlinLabel(expr);
    if (label) out.push({ line: lineAt(src, m.index), ...label });
  }
  return out;
}

const BUTTON_RE = /<button\b[^>]*>\s*(?:\{\s*t\(\s*["'`]([\w.-]+)["'`]\s*\)\s*\}|([^<{]*?))\s*<\/button>/g;
export function webActions(src) {
  const out = [];
  for (const m of src.matchAll(BUTTON_RE)) {
    const line = lineAt(src, m.index);
    if (m[1]) out.push({ line, key: m[1] });
    else if (m[2] && m[2].trim()) out.push({ line, literal: m[2].trim() });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// the walk and the run

function kindOf(rel, name) {
  const posix = rel.split(path.sep).join("/");
  if (/(^|\/)res\/values[^/]*\/[^/]+\.xml$/.test(posix)) return "android";
  if (/(^|\/)(i18n|strings|locales)\/[a-z]{2}(-[A-Za-z]{2,4})?\.json$/.test(posix)) return "json";
  if (/(^|\/)(i18n|strings|locales)\/[a-z]{2}(-[A-Za-z]{2,4})?\.ts$/.test(posix)) return "ts";
  if (/(^|\/)src\/content\/.+\.mdx?$/.test(posix)) return "markdown";
  if (/\.kt$/.test(name)) return "kotlin";
  if (/\.(tsx|jsx|astro)$/.test(name)) return "web-code";
  return null;
}

function walk(dir, found) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  if (entries.some((e) => e.isFile() && e.name === "sebaro-export.json")) return;   // a sebaro copy
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || TEST_DIR.test(e.name) || e.name.startsWith(".")) continue;
      walk(p, found);
    } else if (e.isFile()) found.push(p);
  }
}

/** Every finding of the files below PATHS: {findings, allowed, files}. */
export function lintText(paths) {
  const files = [];
  for (const p of paths) {
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, files);
    else files.push(p);
  }
  const read = [];
  for (const file of files) {
    const kind = kindOf(path.resolve(file), path.basename(file));
    if (!kind) continue;
    read.push({ file, kind, src: fs.readFileSync(file, "utf8") });
  }
  const findings = [];
  const add = (file, line, id, message) => findings.push({ file, line, id, message });
  const strings = new Map();     // Android resource name -> [texts] of every locale
  const jsonWords = new Map();   // key path -> [texts] of every language
  const jsonFiles = [];
  let textFiles = 0;
  for (const r of read) {
    if (r.kind === "kotlin" || r.kind === "web-code") continue;
    let parsed;
    try {
      parsed = r.kind === "android" ? readAndroid(r.src) : r.kind === "json" ? readJson(r.src)
        : r.kind === "ts" ? readTs(r.src) : readMarkdown(r.src);
    } catch (e) {
      console.error(`lint-text: ${r.file}: not readable (${e.message}); skipped`);
      continue;
    }
    if (r.kind === "android" && !parsed.texts.length) continue;
    textFiles++;
    r.allows = parsed.allows;
    for (const t of parsed.texts) {
      for (const f of textFindings(t.text)) add(r.file, t.line, f.id, (t.key ? `${t.key}: ` : "") + f.message);
      if (r.kind === "android" && t.key) strings.set(t.key, [...(strings.get(t.key) || []), t.text]);
      if (r.kind === "json") jsonWords.set(`${path.dirname(r.file)}|${t.key}`, [...(jsonWords.get(`${path.dirname(r.file)}|${t.key}`) || []), t.text]);
    }
    if (r.kind === "json") jsonFiles.push({ ...r, texts: parsed.texts });
  }
  // T7: the JSON language files of one folder have the same keys
  const byDir = new Map();
  for (const j of jsonFiles) byDir.set(path.dirname(j.file), [...(byDir.get(path.dirname(j.file)) || []), j]);
  for (const group of byDir.values()) {
    if (group.length < 2) continue;
    const keys = group.map((g) => new Set(g.texts.map((t) => t.key)));
    const all = new Set(keys.flatMap((k) => [...k]));
    group.forEach((g, i) => {
      const missing = [...all].filter((k) => !keys[i].has(k));
      if (missing.length)
        add(g.file, 1, "T7", `${missing.length} key${missing.length > 1 ? "s" : ""} of the other language file${group.length > 2 ? "s" : ""} missing: ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ", …" : ""}`);
    });
  }
  // T8: action labels in code
  for (const r of read) {
    if (r.kind !== "kotlin" && r.kind !== "web-code") continue;
    const acts = r.kind === "kotlin" ? kotlinActions(r.src) : webActions(r.src);
    if (!acts.length) continue;
    r.allows = allowsOf(r.src);
    for (const a of acts) {
      let values;
      if (a.literal !== undefined) values = [a.literal];
      else if (a.res) values = strings.get(a.res) || [];
      else values = [...jsonWords.entries()].filter(([k]) => k.endsWith(`|${a.key}`)).flatMap(([, v]) => v);
      const bare = [...new Set(values.filter(isBareAction).map((v) => v.trim()))];
      if (bare.length)
        add(r.file, a.line, "T8", `an action reads only ${bare.map((b) => `"${b}"`).join(" / ")}${a.res ? ` (R.string.${a.res})` : a.key ? ` (${a.key})` : ""}`);
    }
  }
  // exceptions: a marker on the line or the line above; JSON: sebaro-allow.txt beside the file
  const allowsBy = new Map(read.map((r) => [r.file, r.allows || new Map()]));
  const sidecars = new Map();
  const sidecar = (file) => {
    const p = path.join(path.dirname(file), "sebaro-allow.txt");
    if (!sidecars.has(p)) {
      const list = [];
      if (fs.existsSync(p))
        for (const line of fs.readFileSync(p, "utf8").split("\n")) {
          const m = /^\s*sebaro-allow[ \t]+([A-Z]+[0-9]+)[ \t]+(\S+)[ \t]*:[ \t]*(\S.*)$/.exec(line);
          if (m) list.push({ id: m[1], key: m[2], reason: m[3] });
        }
      sidecars.set(p, list);
    }
    return sidecars.get(p);
  };
  const kept = [];
  const allowed = [];
  for (const f of findings) {
    const marks = [...(allowsBy.get(f.file)?.get(f.line) || []), ...(allowsBy.get(f.file)?.get(f.line - 1) || [])];
    let ok = marks.some((m) => m.id === f.id);
    if (!ok && f.file.endsWith(".json"))
      ok = sidecar(f.file).some((s) => s.id === f.id && f.message.startsWith(`${s.key}: `));
    (ok ? allowed : kept).push(f);
  }
  return { findings: kept, allowed, files: textFiles };
}

export function countBy(list) {
  const n = {};
  for (const f of list) n[f.id] = (n[f.id] || 0) + 1;
  return Object.keys(n).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((k) => `${k} ${n[k]}`).join(", ");
}

export function formatFinding(f) {
  return `${f.id} ${path.relative(process.cwd(), path.resolve(f.file)) || f.file}:${f.line}: ${f.message} (${RULES[f.id]?.[0] ?? f.id})`;
}

function main(argv) {
  const strict = argv.includes("--strict");
  const paths = argv.filter((a) => a !== "--strict");
  const unknown = paths.filter((a) => a.startsWith("-"));
  if (unknown.length) {
    console.error(`lint-text: unknown option ${unknown[0]}\nusage: node lint-text.mjs [--strict] [PATH ...]`);
    return 2;
  }
  if (!paths.length) paths.push(".");
  const gone = paths.filter((p) => !fs.existsSync(p));
  if (gone.length) {
    console.error(`lint-text: ${gone[0]} does not exist\nusage: node lint-text.mjs [--strict] [PATH ...]`);
    return 2;
  }
  const { findings, allowed, files } = lintText(paths);
  for (const f of findings) console.log(formatFinding(f));
  console.log(`lint-text: ${findings.length} finding${findings.length === 1 ? "" : "s"}${findings.length ? ` (${countBy(findings)})` : ""} in ${files} text file${files === 1 ? "" : "s"}; ` +
    `${allowed.length} exception${allowed.length === 1 ? "" : "s"} (sebaro-allow)${allowed.length ? ` (${countBy(allowed)})` : ""}` +
    (findings.length && !strict ? "; warnings only, --strict fails on them" : ""));
  return strict && findings.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === url.fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
