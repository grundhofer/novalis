import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runEditorCommand } from "../lib/editorBridge";
import { selectionTools } from "./selectionTools";

vi.mock("../i18n", () => ({ default: { t: (key: string) => key } }));
vi.mock("../lib/editorBridge", () => ({ runEditorCommand: vi.fn() }));

// ADR-0060: the formats at the marked words, besides the row above the text.
describe("the tools at a selection", () => {
  let view: EditorView | null = null;
  afterEach(() => {
    view?.destroy();
    view?.dom.remove();
    view = null;
  });

  async function open(doc: string, readOnly = false): Promise<EditorView> {
    view = new EditorView({
      state: EditorState.create({
        doc,
        extensions: [selectionTools, EditorState.readOnly.of(readOnly), EditorState.allowMultipleSelections.of(true)],
      }),
      parent: document.body,
    });
    view.focus();
    // CodeMirror tells the focus a moment later.
    await new Promise((resolve) => setTimeout(resolve, 20));
    return view;
  }
  const bar = () => document.querySelector<HTMLElement>(".nv-selection-tools");

  it("shows for marked words and goes with them", async () => {
    const v = await open("Kartons bestellen");
    expect(bar()).toBeNull();
    v.dispatch({ selection: { anchor: 0, head: 7 } });
    expect(bar()?.getAttribute("role")).toBe("toolbar");
    expect(bar()?.getAttribute("aria-label")).toBe("editor.tools.selection");
    v.dispatch({ selection: { anchor: 3 } });
    expect(bar()).toBeNull();
  });

  it("names each tool, is no tab stop, and runs the row's own commands", async () => {
    const v = await open("Kartons bestellen");
    v.dispatch({ selection: { anchor: 0, head: 7 } });
    const buttons = [...bar()!.querySelectorAll("button")];
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
      "menu.edit.bold",
      "menu.edit.italic",
      "menu.edit.insertLink",
      "palette.cmd.code",
      "palette.cmd.quote",
    ]);
    expect(buttons.every((b) => b.tabIndex === -1)).toBe(true);
    for (const button of buttons) button.click();
    expect(vi.mocked(runEditorCommand).mock.calls.map(([id]) => id)).toEqual([
      "markdown.bold",
      "markdown.italic",
      "markdown.link",
      "markdown.code",
      "markdown.quote",
    ]);
    // The press leaves the focus in the text.
    const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    buttons[0]!.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
  });

  it("stays away where there is nothing to format", async () => {
    const v = await open("a  b");
    v.dispatch({ selection: { anchor: 1, head: 3 } });
    expect(bar()).toBeNull();
    v.dispatch({ selection: EditorSelection.create([EditorSelection.range(0, 1), EditorSelection.range(3, 4)]) });
    expect(bar()).toBeNull();
  });

  it("stays away in a read-only file", async () => {
    const v = await open("Kartons", true);
    v.dispatch({ selection: { anchor: 0, head: 7 } });
    expect(bar()).toBeNull();
  });

  it("waits until the pointer has drawn the selection", async () => {
    const v = await open("Kartons bestellen");
    v.contentDOM.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    v.dispatch({ selection: { anchor: 0, head: 7 } });
    expect(bar()).toBeNull();
    document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    expect(bar()).not.toBeNull();
  });
});
