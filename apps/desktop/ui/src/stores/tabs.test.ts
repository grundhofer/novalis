import { beforeEach, describe, expect, it, vi } from "vitest";

import { useEditorSave } from "./editorSave";
import { useTabs } from "./tabs";
import { useUi } from "./ui";
import { useVault } from "./vault";

// The store reaches the shell through `../ipc/client`; a store test has no
// Tauri to talk to, so the boundary is mocked and only the store's own logic
// runs (ADR-0011).
vi.mock("../ipc/client", () => ({
  commands: {},
  unwrap: vi.fn(),
  NovalisError: class extends Error {},
  errorKey: () => "errors.internal",
  errorValues: (error: unknown) => ({ detail: String(error) }),
}));

describe("useTabs and the board pane", () => {
  beforeEach(() => {
    useTabs.setState({ tabs: [], active: null, closed: [], history: [], historyIndex: -1 });
    // The buffer and the tree are not under test; a tab is just a path here.
    useEditorSave.setState({
      open: vi.fn().mockResolvedValue(undefined),
      save: vi.fn().mockResolvedValue(undefined),
    });
    useVault.setState({ reveal: vi.fn().mockResolvedValue(undefined) });
    useUi.setState({ boardVisible: true, activeBoard: "plan", message: null });
  });

  // The defect: while the board was visible the main pane rendered the board
  // and not the editor, so a note opened from the tree, quick-open or a new
  // note landed in a tab nobody could see — "I cannot create Markdown
  // files". Only the card click hid the board. Making a tab current now does
  // (D21); the board keeps its slug, so the toggle returns to it.
  it("hides a visible board when a note is opened in the foreground", async () => {
    await useTabs.getState().open("a.md");

    expect(useTabs.getState().active).toBe("a.md");
    expect(useUi.getState().boardVisible).toBe(false);
    expect(useUi.getState().activeBoard).toBe("plan");
  });

  // Boot restores the last session's tabs this way, and a board that was
  // showing when the app quit must not be hidden by its own restore.
  it("leaves the board alone when a tab is opened in the background", async () => {
    await useTabs.getState().open("a.md", { background: true });

    expect(useTabs.getState().tabs).toEqual(["a.md"]);
    expect(useTabs.getState().active).toBeNull();
    expect(useUi.getState().boardVisible).toBe(true);
  });

  // Boot used to await every restore inside the one promise whose catch
  // replaces the window with "Something went wrong": a note deleted on the
  // phone since the last quit made the app unusable until state.json was
  // edited by hand (block 1 A6, docs/DECISIONS.md 2026-09-20).
  it("restores the last session around a tab whose file is gone, and says so once", async () => {
    const open = vi
      .fn()
      .mockImplementation((path: string) =>
        path === "gone.md" || path === "also-gone.md"
          ? Promise.reject(new Error(path))
          : Promise.resolve(undefined),
      );
    useEditorSave.setState({ open });

    await useTabs.getState().reopen(["a.md", "gone.md", "b.md", "also-gone.md"], "b.md");

    expect(useTabs.getState().tabs).toEqual(["a.md", "b.md"]);
    expect(useTabs.getState().active).toBe("b.md");
    expect(useUi.getState().message).toEqual({ key: "errors.internal", values: { detail: "Error: gone.md" } });
  });

  it("makes nothing current when the active tab is the one that is gone", async () => {
    useEditorSave.setState({
      open: vi.fn().mockImplementation((path: string) => (path === "gone.md" ? Promise.reject(new Error(path)) : Promise.resolve(undefined))),
    });

    await useTabs.getState().reopen(["a.md", "gone.md"], "gone.md");

    expect(useTabs.getState().tabs).toEqual(["a.md"]);
    expect(useTabs.getState().active).toBeNull();
    // The board that was showing when the app quit is still there to come back over.
    expect(useUi.getState().boardVisible).toBe(true);
  });

  // The tree is usable while the session restores; a note opened and typed
  // into meanwhile is saved when the last session's tab is made current.
  it("reports a save that fails on the way to the last active tab, instead of throwing", async () => {
    useTabs.setState({ tabs: ["meanwhile.md"], active: "meanwhile.md", history: ["meanwhile.md"], historyIndex: 0 });
    useEditorSave.setState({ save: vi.fn().mockRejectedValue(new Error("disk full")) });

    await expect(useTabs.getState().reopen(["a.md"], "a.md")).resolves.toBeUndefined();

    expect(useTabs.getState().tabs).toEqual(["meanwhile.md", "a.md"]);
    expect(useTabs.getState().active).toBe("meanwhile.md");
    expect(useUi.getState().message?.values).toEqual({ detail: "Error: disk full" });
  });

  it("hides it when a tab is activated", async () => {
    useTabs.setState({ tabs: ["a.md", "b.md"], active: "a.md", history: ["a.md"], historyIndex: 0 });

    await useTabs.getState().activate("b.md");

    expect(useTabs.getState().active).toBe("b.md");
    expect(useUi.getState().boardVisible).toBe(false);
  });

  it("hides it when the tab that is already current is activated again", async () => {
    useTabs.setState({ tabs: ["a.md"], active: "a.md", history: ["a.md"], historyIndex: 0 });

    await useTabs.getState().activate("a.md");

    expect(useUi.getState().boardVisible).toBe(false);
  });

  // ADR-0051 #1: the settings view gives way to a tab made current the same
  // way, the tree's click and quick-open's included, back and forward too.
  it("leaves the settings view when a tab is activated, also the current one, and on back and forward", async () => {
    useTabs.setState({ tabs: ["a.md", "b.md"], active: "a.md", history: ["a.md", "b.md"], historyIndex: 0 });
    useUi.setState({ settingsView: true });
    await useTabs.getState().activate("a.md");
    expect(useUi.getState().settingsView).toBe(false);

    useUi.setState({ settingsView: true });
    await useTabs.getState().forward();
    expect(useUi.getState().settingsView).toBe(false);

    useUi.setState({ settingsView: true });
    await useTabs.getState().back();
    expect(useUi.getState().settingsView).toBe(false);
  });

  it("hides it on back and on forward", async () => {
    useTabs.setState({
      tabs: ["a.md", "b.md"],
      active: "b.md",
      history: ["a.md", "b.md"],
      historyIndex: 1,
    });

    await useTabs.getState().back();
    expect(useTabs.getState().active).toBe("a.md");
    expect(useUi.getState().boardVisible).toBe(false);

    useUi.getState().setActiveBoard("plan");
    await useTabs.getState().forward();
    expect(useTabs.getState().active).toBe("b.md");
    expect(useUi.getState().boardVisible).toBe(false);
  });

  // ⌃⇥ / ⌃⇧⇥ (ADR-0051) step through the note tabs; the board tab is not one
  // of them (ADR-0050), so from the board they land on a note and wrap there.
  it("steps through the note tabs only, never onto the board tab", async () => {
    useTabs.setState({ tabs: ["a.md", "b.md"], active: "b.md", history: ["b.md"], historyIndex: 0 });

    await useTabs.getState().next();
    expect(useTabs.getState().active).toBe("a.md");
    expect(useUi.getState().boardVisible).toBe(false);

    useUi.getState().setActiveBoard("plan");
    await useTabs.getState().previous();
    expect(useTabs.getState().active).toBe("b.md");
    expect(useUi.getState().boardVisible).toBe(false);
  });
});

describe("useTabs and the tree's chosen row", () => {
  beforeEach(() => {
    useTabs.setState({ tabs: ["a.md", "b.md"], active: "a.md", closed: [], history: [], historyIndex: -1 });
    useEditorSave.setState({ save: vi.fn().mockResolvedValue(undefined) });
  });

  // NAV-11: a tab made current with a click or Ctrl+Tab is the tree's one
  // chosen row, not a second one beside the row chosen before.
  it("chooses the tab made current, and the keys' row goes along", async () => {
    useVault.setState({ selected: "a.md", focused: "a.md" });
    await useTabs.getState().next();
    expect(useVault.getState()).toMatchObject({ selected: "b.md", focused: "b.md" });
  });

  it("leaves the keys' row where the arrows moved it", async () => {
    useVault.setState({ selected: "a.md", focused: "Notes" });
    await useTabs.getState().activate("b.md");
    expect(useVault.getState()).toMatchObject({ selected: "b.md", focused: "Notes" });
  });

  // A chord given while a row has the keyboard: the keys stay on that row.
  it("leaves the keys' row on the row that has focus", async () => {
    const tree = document.createElement("div");
    tree.setAttribute("role", "tree");
    const row = document.createElement("div");
    row.setAttribute("role", "treeitem");
    row.tabIndex = 0;
    tree.append(row);
    document.body.append(tree);
    row.focus();
    useVault.setState({ selected: "a.md", focused: "a.md" });
    await useTabs.getState().next();
    expect(useVault.getState()).toMatchObject({ selected: "b.md", focused: "a.md" });
    tree.remove();
  });

  // ⇧⌘T or Today's note given from a row: the opened file is chosen, and
  // the keys stay on the row that has the ring, as for a chord above.
  it("leaves the keys' row on the focused row when a file opens", async () => {
    useEditorSave.setState({ open: vi.fn().mockResolvedValue(undefined) });
    useVault.setState({ reveal: vi.fn().mockResolvedValue(undefined) });
    const tree = document.createElement("div");
    tree.setAttribute("role", "tree");
    const row = document.createElement("div");
    row.setAttribute("role", "treeitem");
    row.tabIndex = 0;
    tree.append(row);
    document.body.append(tree);
    row.focus();
    useVault.setState({ selected: "a.md", focused: "a.md" });
    await useTabs.getState().open("c.md");
    expect(useVault.getState()).toMatchObject({ selected: "c.md", focused: "a.md" });
    tree.remove();
  });

  // ⌘[ / ⌘] and closing the current tab make another tab current: its row
  // is the chosen one, not the row of the tab before.
  it("chooses the tab that back, forward or a close makes current", async () => {
    useEditorSave.setState({
      open: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    });
    useTabs.setState({ tabs: ["a.md", "b.md"], active: "b.md", history: ["a.md", "b.md"], historyIndex: 1 });
    useVault.setState({ selected: "b.md", focused: "b.md" });
    await useTabs.getState().back();
    expect(useVault.getState()).toMatchObject({ selected: "a.md", focused: "a.md" });
    await useTabs.getState().forward();
    expect(useVault.getState()).toMatchObject({ selected: "b.md", focused: "b.md" });
    await useTabs.getState().close("b.md");
    expect(useVault.getState()).toMatchObject({ selected: "a.md", focused: "a.md" });
  });

  it("keeps historyIndex valid when closing a tab appearing multiple times or ahead of index", async () => {
    useEditorSave.setState({
      open: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    });
    useTabs.setState({
      tabs: ["a.md", "b.md", "c.md"],
      active: "a.md",
      history: ["a.md", "b.md", "a.md", "c.md", "a.md"],
      historyIndex: 4,
    });
    await useTabs.getState().close("a.md");
    expect(useTabs.getState().history).toEqual(["b.md", "c.md"]);
    expect(useTabs.getState().historyIndex).toBe(1);
    await useTabs.getState().back();
    expect(useTabs.getState().active).toBe("b.md");
    expect(useTabs.getState().historyIndex).toBe(0);

    // Closing a tab that only appears after historyIndex leaves historyIndex at 0.
    await useTabs.getState().close("c.md");
    expect(useTabs.getState().history).toEqual(["b.md"]);
    expect(useTabs.getState().historyIndex).toBe(0);
  });
});

describe("useTabs and a file from outside the vault", () => {
  beforeEach(() => {
    useTabs.setState({ tabs: [], active: null, closed: [], history: [], historyIndex: -1 });
    useEditorSave.setState({
      open: vi.fn().mockResolvedValue(undefined),
      save: vi.fn().mockResolvedValue(undefined),
    });
    useVault.setState({ selected: "notes/a.md", reveal: vi.fn().mockResolvedValue(undefined) });
  });

  // ADR-0047: it has no tree row, so opening it leaves the tree as it was.
  it("opens it without touching the tree", async () => {
    await useTabs.getState().open("/Users/me/Downloads/x.md");

    expect(useTabs.getState().active).toBe("/Users/me/Downloads/x.md");
    expect(useVault.getState().selected).toBe("notes/a.md");
    expect(useVault.getState().reveal).not.toHaveBeenCalled();
  });
});

describe("useTabs and the viewer", () => {
  beforeEach(() => {
    useTabs.setState({ tabs: [], active: null, closed: [], history: [], historyIndex: -1 });
    useEditorSave.setState({
      open: vi.fn().mockResolvedValue(undefined),
      save: vi.fn().mockResolvedValue(undefined),
    });
    useVault.setState({ reveal: vi.fn().mockResolvedValue(undefined) });
  });

  // A PDF has no text buffer (ADR-0015): reading it as a note was a wasted
  // read and a "not UTF-8" banner. The viewer reads the file itself.
  it("opens a PDF as a tab without a text buffer", async () => {
    await useTabs.getState().open("papers/a.pdf");

    expect(useTabs.getState().tabs).toEqual(["papers/a.pdf"]);
    expect(useTabs.getState().active).toBe("papers/a.pdf");
    expect(useEditorSave.getState().open).not.toHaveBeenCalled();
  });

  it("ends a note's preview when its tab closes", async () => {
    useEditorSave.setState({ close: vi.fn().mockResolvedValue(undefined) });
    useTabs.setState({ tabs: ["a.md"], active: "a.md" });
    useUi.getState().togglePreview("a.md");
    await useTabs.getState().close("a.md");
    expect(useUi.getState().previewing["a.md"]).toBeUndefined();
  });

  it("still reads a note into the buffer", async () => {
    await useTabs.getState().open("a.md");
    expect(useEditorSave.getState().open).toHaveBeenCalledWith("a.md");
  });
});

// feature-gaps A7 (PLAN.md §2.3 rule 7): a cloud-only note downloads for up
// to 30 s on open — the tab shows "loading" meanwhile, and a download that
// fails or times out takes the tab away again.
describe("useTabs.open while the file is read", () => {
  beforeEach(() => {
    useTabs.setState({ tabs: ["a.md"], active: "a.md", closed: [], history: ["a.md"], historyIndex: 0 });
    useEditorSave.setState({ save: vi.fn().mockResolvedValue(undefined) });
    useVault.setState({ reveal: vi.fn().mockResolvedValue(undefined) });
  });

  it("shows the tab, current, before the read has finished", async () => {
    let finish: () => void = () => undefined;
    useEditorSave.setState({ open: vi.fn(() => new Promise<never>((resolve) => (finish = () => resolve(undefined as never)))) });

    const opening = useTabs.getState().open("cloud.md");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(useTabs.getState()).toMatchObject({ tabs: ["a.md", "cloud.md"], active: "cloud.md" });
    finish();
    await opening;
  });

  it("takes the tab away and returns to the previous one when the read fails", async () => {
    useEditorSave.setState({ open: vi.fn().mockRejectedValue(new Error("materialize_timeout")) });

    await expect(useTabs.getState().open("cloud.md")).rejects.toThrow("materialize_timeout");
    expect(useTabs.getState()).toMatchObject({ tabs: ["a.md"], active: "a.md", history: ["a.md"] });
  });

  it("drops the result when the tab is closed while it loads", async () => {
    let finish: () => void = () => undefined;
    const close = vi.fn().mockResolvedValue(undefined);
    useEditorSave.setState({
      open: vi.fn(() => new Promise<never>((resolve) => (finish = () => resolve(undefined as never)))),
      close,
    });

    const opening = useTabs.getState().open("cloud.md");
    await new Promise((resolve) => setTimeout(resolve, 0));
    useTabs.setState({ tabs: ["a.md"], active: "a.md" });
    finish();
    await opening;
    expect(close).toHaveBeenCalledWith("cloud.md");
    expect(useTabs.getState()).toMatchObject({ tabs: ["a.md"], active: "a.md" });
  });

  it("raises no error when a load fails after its tab was closed", async () => {
    let fail: () => void = () => undefined;
    useEditorSave.setState({
      open: vi.fn(() => new Promise<never>((_, reject) => (fail = () => reject(new Error("materialize_timeout"))))),
    });

    const opening = useTabs.getState().open("cloud.md");
    await new Promise((resolve) => setTimeout(resolve, 0));
    useTabs.setState({ tabs: ["a.md"], active: "a.md" });
    fail();
    await expect(opening).resolves.toBeUndefined();
    expect(useTabs.getState().tabs).toEqual(["a.md"]);
  });

  it("keeps a tab that was already open when reading it again fails", async () => {
    useTabs.setState({ tabs: ["a.md", "cloud.md"] });
    useEditorSave.setState({ open: vi.fn().mockRejectedValue(new Error("io")) });

    await expect(useTabs.getState().open("cloud.md")).rejects.toThrow("io");
    expect(useTabs.getState().tabs).toEqual(["a.md", "cloud.md"]);
  });
});


// ADR-0028: tab order by drag, and closing all or all but the current one.
describe("useTabs.move, closeOthers and closeAll", () => {
  let close: ReturnType<typeof vi.fn<(path: string) => Promise<void>>>;

  beforeEach(() => {
    close = vi.fn<(path: string) => Promise<void>>().mockResolvedValue(undefined);
    useEditorSave.setState({ close, save: vi.fn().mockResolvedValue(undefined) });
    useTabs.setState({
      tabs: ["a.md", "b.md", "c.md", "d.md"],
      active: "b.md",
      closed: [],
      history: ["b.md"],
      historyIndex: 0,
    });
  });

  it("puts a dragged tab in the place of the tab it is dropped on", () => {
    useTabs.getState().move("a.md", 2);
    expect(useTabs.getState().tabs).toEqual(["b.md", "c.md", "a.md", "d.md"]);
    useTabs.getState().move("d.md", 0);
    expect(useTabs.getState().tabs).toEqual(["d.md", "b.md", "c.md", "a.md"]);
  });

  it("puts it last past the end, and ignores a path that is not a tab", () => {
    useTabs.getState().move("a.md", 4);
    expect(useTabs.getState().tabs).toEqual(["b.md", "c.md", "d.md", "a.md"]);
    const before = useTabs.getState().tabs;
    useTabs.getState().move("x.md", 0);
    expect(useTabs.getState().tabs).toBe(before);
    expect(useTabs.getState().active).toBe("b.md");
  });

  it("closes every tab but the current one, each through the buffer's close", async () => {
    await useTabs.getState().closeOthers();
    expect(useTabs.getState().tabs).toEqual(["b.md"]);
    expect(useTabs.getState().active).toBe("b.md");
    expect(close.mock.calls.map(([p]) => p)).toEqual(["a.md", "c.md", "d.md"]);
    expect(useTabs.getState().closed).toEqual(["d.md", "c.md", "a.md"]);
  });

  it("closes every tab, leaving nothing current", async () => {
    await useTabs.getState().closeAll();
    expect(useTabs.getState().tabs).toEqual([]);
    expect(useTabs.getState().active).toBeNull();
    expect(close).toHaveBeenCalledTimes(4);
  });
});

// ADR-0037: the files made current, newest first, unique, ten at most — what
// an empty quick-open lists first and state.json keeps.
describe("useTabs.recent", () => {
  beforeEach(() => {
    useTabs.setState({ tabs: [], active: null, closed: [], history: [], historyIndex: -1, recent: [] });
    useEditorSave.setState({
      open: vi.fn().mockResolvedValue(undefined),
      save: vi.fn().mockResolvedValue(undefined),
    });
    useVault.setState({ reveal: vi.fn().mockResolvedValue(undefined) });
  });

  it("keeps the last ten current files, newest first, once each, and follows a rename", async () => {
    for (let n = 0; n < 12; n += 1) await useTabs.getState().open(`n${n}.md`);
    await useTabs.getState().activate("n5.md");
    const { recent } = useTabs.getState();
    expect(recent).toHaveLength(10);
    expect(recent.slice(0, 3)).toEqual(["n5.md", "n11.md", "n10.md"]);
    useTabs.getState().rename("n5.md", "renamed.md");
    expect(useTabs.getState().recent[0]).toBe("renamed.md");
  });
});
