import { type EditorState, type Extension, StateEffect, StateField } from "@codemirror/state";
import { EditorView, showTooltip, type Tooltip, ViewPlugin } from "@codemirror/view";

import { iconNode, type IconName } from "../components/Icon";
import i18next from "../i18n";
import { runEditorCommand } from "../lib/editorBridge";

/**
 * The formats for a selection at the selection (ADR-0060): Bold, Italic,
 * Link, Code and Quote in a small bar above the marked words, besides the
 * tool row above the text (components/DocTools.tsx), which stays the full
 * set. A press runs the row's own command and keeps the focus and the
 * selection, so a second format follows without marking again.
 *
 * It is CodeMirror's tooltip, so it stays with the text while that scrolls
 * and goes below the words where there is no room above. It shows for one
 * selection that is not empty, in a file that can be written, while the
 * text has the focus — a match the find bar marks is no selection to format
 * — and not while the pointer still draws the selection, where it would
 * jump along. It is no tab stop: from the keyboard the chords and the tool
 * row do the same.
 */

const setFocused = StateEffect.define<boolean>();
const setDrawing = StateEffect.define<boolean>();

interface Shown {
  focused: boolean;
  drawing: boolean;
  tooltip: Tooltip | null;
}

const TOOLS: readonly {
  command: string;
  label: string;
  icon?: IconName;
  word?: string;
  look?: "bold" | "italic";
}[] = [
  { command: "markdown.bold", label: "menu.edit.bold", word: "editor.tools.bold", look: "bold" },
  { command: "markdown.italic", label: "menu.edit.italic", word: "editor.tools.italic", look: "italic" },
  { command: "markdown.link", label: "menu.edit.insertLink", icon: "link" },
  { command: "markdown.code", label: "palette.cmd.code", icon: "code" },
  { command: "markdown.quote", label: "palette.cmd.quote", icon: "quote" },
];

function bar(view: EditorView): HTMLElement {
  const doc = view.dom.ownerDocument;
  const dom = doc.createElement("div");
  dom.className = "nv-selection-tools";
  dom.setAttribute("role", "toolbar");
  dom.setAttribute("aria-label", i18next.t("editor.tools.selection"));
  // The press must not take the focus out of the text: the bar would go.
  dom.addEventListener("mousedown", (event) => event.preventDefault());
  for (const tool of TOOLS) {
    const button = doc.createElement("button");
    button.type = "button";
    button.tabIndex = -1;
    button.setAttribute("aria-label", i18next.t(tool.label));
    button.title = i18next.t(tool.label);
    if (tool.icon) {
      button.className = "sb-icon-button sb-icon-button--compact";
      button.append(iconNode(doc, tool.icon, 20));
    } else {
      button.className = "sb-text-action sb-text-action--compact nv-word-tool";
      button.dataset.nvLook = tool.look;
      button.textContent = i18next.t(tool.word!);
    }
    button.addEventListener("click", () => runEditorCommand(tool.command));
    dom.append(button);
  }
  return dom;
}

function tooltipFor(state: EditorState, focused: boolean, drawing: boolean): Tooltip | null {
  const { main, ranges } = state.selection;
  if (!focused || drawing || state.readOnly || ranges.length > 1 || main.empty) return null;
  // Only blank space marked: there is no word to format.
  if (state.sliceDoc(main.from, main.to).trim() === "") return null;
  return { pos: main.from, end: main.to, above: true, create: (view) => ({ dom: bar(view), offset: { x: 0, y: 6 } }) };
}

const shown = StateField.define<Shown>({
  create: () => ({ focused: false, drawing: false, tooltip: null }),
  update(value, tr) {
    let { focused, drawing } = value;
    for (const effect of tr.effects) {
      if (effect.is(setFocused)) focused = effect.value;
      if (effect.is(setDrawing)) drawing = effect.value;
    }
    const same = focused === value.focused && drawing === value.drawing;
    if (same && !tr.docChanged && !tr.selection) return value;
    const tooltip = tooltipFor(tr.state, focused, drawing);
    // The bar that stands keeps its element while it stays where it is.
    const keep = tooltip && value.tooltip && tooltip.pos === value.tooltip.pos && tooltip.end === value.tooltip.end;
    return { focused, drawing, tooltip: keep ? value.tooltip : tooltip };
  },
  provide: (field) => showTooltip.from(field, (value) => value.tooltip),
});

/** The pointer draws a selection from its press in the text to its release anywhere. */
const drawing = ViewPlugin.fromClass(
  class {
    private readonly release = () => {
      if (this.view.state.field(shown).drawing) this.view.dispatch({ effects: setDrawing.of(false) });
    };

    constructor(private readonly view: EditorView) {
      view.dom.ownerDocument.addEventListener("mouseup", this.release);
      view.dom.ownerDocument.addEventListener("dragend", this.release);
    }

    destroy(): void {
      this.view.dom.ownerDocument.removeEventListener("mouseup", this.release);
      this.view.dom.ownerDocument.removeEventListener("dragend", this.release);
    }
  },
  {
    eventHandlers: {
      mousedown(event, view) {
        if (event.button === 0 && view.contentDOM.contains(event.target as Node)) {
          view.dispatch({ effects: setDrawing.of(true) });
        }
      },
    },
  },
);

export const selectionTools: Extension = [
  shown,
  drawing,
  EditorView.focusChangeEffect.of((_state, focusing) => setFocused.of(focusing)),
];
