import { HighlightStyle, type TagStyle } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { type Tag, tags as t } from "@lezer/highlight";

import {
  sebaroEditorTheme,
  sebaroHighlight,
  sebaroMarkdownHeadingWeights,
  sebaroMarkdownHighlight,
} from "../sebaro/editor/sebaro-codemirror";
import { codeTag, noteTag } from "./markdownExt";

/**
 * The editor's looks, entirely in tokens.
 *
 * Decorated source mode (PLAN.md §5.3): the markers stay visible and are only
 * dimmed, headings are sized, emphasis is styled, links and tags are
 * underlined. Nothing here hides syntax; the live preview behind `Cmd+E`
 * does (ADR-0059, livePreview.ts), and its few looks stand at the end.
 *
 * Around the text it is sebaro's editor, imported from the export's
 * `editor/sebaro-codemirror.ts` and never copied (DSK-03, spec/01 §1.8,
 * spec/09 §17; ADR-0051 #59): `sebaroEditorTheme` gives the selection in
 * `selection`, a 2 px accent caret, the current line on `hover-fill`, line
 * numbers `text-muted` (the current one `text`), search matches and the
 * bracket pair a 1 px `border-strong` frame without fill, the invisibles,
 * inline code's look and the completion list; `sebaroSelectionMark`
 * (setup.ts) takes the current line's and inline code's grounds away under
 * a selection. Nothing else puts a colour behind text (FAR-02). What stands
 * here is novalis' own: the writing area's measure and room, the code
 * dress's width, the panels, the decorated lines, the task box.
 */

/** novalis' own rules on top of `sebaroEditorTheme`, exported for the test beside this file. */
export const EDITOR_LOOKS: Readonly<Record<string, Record<string, string>>> = {
  // The writing area fills its pane; its size is sebaro's product variable
  // (spec/01 §1.8.2, D102 (27)), which the shell sets from
  // `editor.fontSize` (stores/ui.ts).
  "&": { height: "100%" },
  // Room under the last line, so it can scroll up the pane: 40 % of the
  // window, but never more than 60 % of the writing area itself, whose
  // height Editor.tsx writes as `--nv-block-size` (lib/blockSize.ts). In a
  // low window (640 × 400, the tool row on two lines) 40vh was more than the
  // area's whole height, so the scroller grew past it and its last lines
  // lay cut off under the action zone, out of reach.
  ".cm-scroller": {
    padding: "var(--sb-space-5) var(--sb-space-8) min(40vh, 0.6 * var(--nv-block-size, 100vh))",
  },
  ".cm-content": {
    maxWidth: "var(--sb-size-measure-prose)",
    margin: "0 auto",
    paddingBottom: "0",
  },
  // The code dress (ADR-0022): every preset but prose sets `nv-mono` on the
  // editor and takes sebaro's `sebaroCodeFileTheme` (setup.ts) — sebaro
  // Mono with its tracking — and the full width instead of the measure.
  // Size and line height stay the editor's; there is one of each.
  "&.nv-mono .cm-content": { maxWidth: "none", margin: "0" },
  "&.cm-editor.cm-focused": { outline: "none" },
  // Inline code's room beside its ground; the look is sebaro's `.sb-cm-code`.
  ".sb-cm-code": { padding: "0 var(--sb-space-1)" },
  // The room beside the numbers grows with the editor's text, not in px.
  ".cm-lineNumbers .cm-gutterElement": {
    padding: "0 0.75em 0 0.5em",
  },
  // A `[[link]]` to no note (ADR-0038, amended by ADR-0051 #17): grey, no
  // line — not the link style, and no dash (FOR-03).
  ".nv-link-unresolved, .nv-link-unresolved span": {
    color: "var(--sb-color-text-muted)",
    textDecoration: "none",
  },
  // The find bar and Go to Line (./findPanel) are sebaro's find bar over
  // the text (spec/02 §4.25.2): its rows carry their own ground and
  // hairline; the panels only keep the editor's text colour.
  ".cm-panels": {
    backgroundColor: "var(--sb-stage-ground)",
    color: "var(--sb-color-text)",
  },
  ".cm-panels.cm-panels-top": { borderBottom: "none" },
  // Decorated source mode: line-level classes the plugin adds. Headings on
  // sebaro's scale relative to the editor's size (ADR-0051 #27.4):
  // headline 28 / 16, title 20 / 16, and from h3 on body-strong at the
  // text's size; weight and tracking are the highlighter's, by level, from
  // sebaro's `sebaroMarkdownHeadingWeights` (#63), the colour the editor's.
  ".cm-line.nv-heading-1": {
    fontSize: "1.75em",
  },
  ".cm-line.nv-heading-2": {
    fontSize: "1.25em",
  },
  // The quote's line is sebaro's for a quote in running text: 3 px
  // `border-strong`, 16 px to the text; the text is `text-muted` from its tag.
  ".cm-line.nv-quote": {
    borderLeft: "var(--sb-border-width-strong) solid var(--sb-color-border-strong)",
    paddingLeft: "var(--sb-space-4)",
  },
  // Front matter and a code block's lines read in sebaro Mono at the code
  // role's size (14 / 16); their colours are the five looks of their
  // grammar (spec/01 §1.8), plain where there is none.
  ".cm-line.nv-frontmatter": {
    fontFamily: "var(--sb-font-family-mono)",
    fontSize: "0.875em",
    letterSpacing: "var(--sb-type-code-tracking)",
  },
  // A code block's lines, plain or with a grammar: the face inline code
  // gets from its tag, here on the line (markdownExt.ts `codeTag`).
  ".cm-line.nv-code": {
    fontFamily: "var(--sb-font-family-mono)",
    fontSize: "0.875em",
    letterSpacing: "var(--sb-type-code-tracking)",
  },
  // A done task (spec/01 §1.8, D102 (28)): grey, its spans too, which the
  // highlighter's `t.list` rule gives `text`.
  ".cm-line.nv-task-done, .cm-line.nv-task-done span": { color: "var(--sb-color-text-muted)" },
  // The task box looks like sebaro's checkbox (spec/02 §2.4, EIN-03): a
  // 2 px `border-strong` edge, radius 4; done, filled in accent with the
  // drawn check on it. Sized to the text, not 20 px. The check is out of
  // flow, so a done box sits on the line as an open one does.
  ".nv-checkbox": {
    position: "relative",
    display: "inline-block",
    boxSizing: "border-box",
    width: "0.875em",
    height: "0.875em",
    verticalAlign: "-0.08em",
    marginRight: "0.15em",
    border: "2px solid var(--sb-color-border-strong)",
    borderRadius: "var(--sb-radius-small)",
    cursor: "pointer",
  },
  ".nv-checkbox.nv-checked": {
    borderColor: "var(--sb-color-accent)",
    backgroundColor: "var(--sb-color-accent)",
  },
  ".nv-checkbox.nv-checked::after": {
    content: '""',
    position: "absolute",
    insetInlineStart: "50%",
    insetBlockStart: "45%",
    width: "0.25em",
    height: "0.5em",
    translate: "-50% -50%",
    boxSizing: "border-box",
    border: "solid var(--sb-color-on-accent)",
    borderWidth: "0 2px 2px 0",
    transform: "rotate(45deg)",
  },
  // The format tools over a selection (./selectionTools, ADR-0060): a small
  // floating bar, so the one soft shadow; over sebaro's tooltip.
  "&.cm-editor .cm-tooltip.nv-selection-tools": {
    display: "flex",
    gap: "var(--sb-space-0-5)",
    padding: "var(--sb-space-1)",
    borderRadius: "var(--sb-radius-control)",
    backgroundColor: "var(--sb-color-control-fill)",
    boxShadow: "var(--sb-elevation-overlay-shadow)",
  },
  // The live preview (ADR-0059, livePreview.ts): what stands where a
  // marker stepped aside. A bullet in the text's colour, as the rendered
  // preview drew it; a rule as sebaro's hairline across the measure.
  ".nv-live-bullet": { color: "var(--sb-color-text)" },
  ".nv-live-rule": {
    display: "inline-block",
    width: "100%",
    verticalAlign: "middle",
    borderTop: "var(--sb-border-width-hairline) solid var(--sb-color-border)",
  },
  // An image as wide as the column at most, as `.sb-prose` has it; one the
  // viewer shows opens there on a click (ADR-0025).
  ".nv-live-image": { maxWidth: "100%", verticalAlign: "bottom" },
  ".nv-live-image[data-open]": { cursor: "pointer" },
  // A drawn block: a table in sebaro's table look at the editor's size (the
  // rendered preview's rules, styles/preview.css), a diagram centred, a
  // wide one scrolling in its own frame.
  ".nv-live-block": { paddingBlock: "var(--sb-space-2)", cursor: "text" },
  ".nv-live-table .sb-table": { fontSize: "1em" },
  ".nv-live-table .sb-table th": { fontSize: "0.875em" },
  ".nv-live-diagram": { display: "flex", justifyContent: "center", overflow: "auto" },
  ".nv-live-diagram svg": { maxWidth: "100%", height: "auto" },
  ".nv-live-diagram pre.sb-code": { width: "100%", fontSize: "0.875em" },
};

/** sebaro's editor theme with novalis' own rules on top: the earlier theme outranks the later one. */
export const editorTheme: Extension = [EditorView.theme(EDITOR_LOOKS), sebaroEditorTheme];

/** One look the code grammars can ask for: the tags that get it, its name, its style. */
export interface CodeRule {
  readonly tag: Tag | readonly Tag[];
  /** The class the preview's fences wear (`sb-tok-<name>`, colored by sebaro.css §6). */
  readonly name: string;
  /** What the look is, in tokens; the editor styles it, sebaro.css says the same. */
  readonly style: Readonly<Record<string, string>>;
}

/** The name of each of sebaro's code looks in sebaro.css's `sb-tok-<name>`, by the look's value. */
const LOOK_NAMES: Readonly<Record<string, string>> = {
  "var(--sb-syntax-keyword)": "keyword",
  "var(--sb-syntax-string)": "string",
  "var(--sb-syntax-constant)": "constant",
  "var(--sb-color-text-muted)": "comment",
  "underline wavy var(--sb-color-danger) 2px": "invalid",
};

/**
 * sebaro's code looks (D67, D69; spec/01 §1.8, TEC-08): three tones, comments
 * grey, everything else plain ink, no bold or italic in code. They are the
 * export's `sebaroHighlight` (spec/09 §17), read from its specs; a tag not
 * listed is plain. The same rules colour the editor and the preview's
 * fences, which wear them as `sb-tok-<name>` (editor/fences.ts) for
 * sebaro.css to colour, so the two surfaces never disagree about what a
 * keyword looks like. A look the names do not know fails here, at load.
 */
export const CODE_RULES: readonly CodeRule[] = sebaroHighlight.specs.map(({ tag, ...style }) => {
  const look = Object.values(style).join(" ");
  const name = LOOK_NAMES[look];
  if (!name) throw new Error(`sebaroHighlight: no sb-tok name for ${look}`);
  return { tag, name, style: style as Record<string, string> };
});

/** A code file's looks: sebaro's code rules and nothing of the Markdown source. */
export const codeHighlight = sebaroHighlight;

/** The heading tags: their size is the line's (ADR-0051 #27.4), so sebaro's sized heading rules stay out. */
const HEADING_TAGS: readonly Tag[] = [t.heading, t.heading1, t.heading2, t.heading3, t.heading4, t.heading5, t.heading6];

const tagsOf = (spec: TagStyle): readonly Tag[] => (Array.isArray(spec.tag) ? spec.tag : [spec.tag as Tag]);

/**
 * The rules of the export's `sebaroMarkdownHighlight` (spec/09 §17) novalis
 * shares (ADR-0051 #63): all but the headings, whose size sebaro puts on
 * the tag and novalis on the line; both together would grow an H1 to
 * 1.75² em. The headings' weight and tracking come from
 * `sebaroMarkdownHeadingWeights` instead, sebaro's rules without the size.
 */
export const SHARED_MARKDOWN_RULES: readonly TagStyle[] = sebaroMarkdownHighlight.specs.filter(
  (spec) => !tagsOf(spec).some((tag) => HEADING_TAGS.includes(tag)),
);

/** sebaro's rule for `tag`, from the shared ones; a rule the export no longer has fails here, at load. */
const sebaros = (tag: Tag): TagStyle => {
  const spec = SHARED_MARKDOWN_RULES.find((rule) => tagsOf(rule).includes(tag));
  if (!spec) throw new Error(`sebaroMarkdownHighlight: no rule for ${tag.toString()}`);
  return spec;
};

/** sebaro's link style (LNK-01), as its link rule writes it. */
const { tag: _linkTags, ...LINK_STYLE } = sebaros(t.link);

/**
 * A note's looks: the Markdown source's rules (headings, emphasis, links,
 * tags, inline code, markers), then the code rules for its fenced blocks.
 * The headings' weight and tracking are the export's
 * `sebaroMarkdownHeadingWeights`; emphasis, strikethrough, links, inline
 * code, the quote and the markers its `sebaroMarkdownHighlight` (ADR-0051
 * #63); novalis' own are the `#tag`, a code block's text and lists.
 * Only Markdown files get it (setup.ts): in a code file a heading, strong
 * or emphasis tag of its grammar stays plain, and a processing instruction
 * (`<?php`, `<?xml`) takes the code look of `meta`, its parent tag, instead
 * of the markers' grey.
 */
export const markdownHighlight = HighlightStyle.define([
  // Headings at their role's weight and tracking: h1 headline, h2 title,
  // h3–h6 body-strong; a Setext heading too. sebaro's rules as they are;
  // the size is the line's (EDITOR_LOOKS, ADR-0051 #27.4), the colour the
  // editor's `text`. The generic `t.heading`, which the GFM table gives
  // its header cells, has no rule, as in sebaro: a header cell is plain.
  ...sebaroMarkdownHeadingWeights,
  sebaros(t.strong),
  sebaros(t.emphasis),
  sebaros(t.strikethrough),
  // Links in sebaro's link style: the text of `[text](url)`, a `[[link]]`,
  // and a URL, bare in the text or as its target.
  sebaros(t.link),
  // A `#tag` in the link style too (ADR-0037, amended by ADR-0051 #18):
  // its `#` is a marker (markdownExt.ts `TagMark`), the word is underlined.
  { tag: noteTag, ...LINK_STYLE },
  // Inline code: its look is the theme's `.sb-cm-code` (spec/09 §17, NV-I14).
  sebaros(t.monospace),
  // A code block's text is plain where its grammar says nothing.
  { tag: codeTag, color: "var(--sb-color-text)" },
  sebaros(t.quote),
  { tag: t.list, color: "var(--sb-color-text)" },
  // Markers stay visible, only dimmed — the decorated-source rule (DSK-03).
  // After the heading, link and list rules, whose marks (`#`, `[`, `-`)
  // carry both classes: the marker's colour wins, and a link's marks lose
  // its line — the word is underlined, not its markup (LNK-01).
  sebaros(t.processingInstruction),
  ...sebaroHighlight.specs,
]);
