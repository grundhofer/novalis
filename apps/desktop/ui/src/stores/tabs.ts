import { create } from "zustand";

import { viewKind } from "../lib/fileTypes";
import { isExternal } from "../lib/paths";
import { useEditorSave } from "./editorSave";
import { report, useUi } from "./ui";
import { useVault } from "./vault";

/**
 * Open tabs, the back/forward history and the reopen-closed stack.
 *
 * A tab is just a path: the buffer and its save state live in `editorSave`.
 * Closing flushes the buffer first and never blocks (D19). A viewer tab (PDF,
 * image — ADR-0015) has no buffer: the viewer reads the file itself, and
 * `editorSave` ignores a path it never opened.
 */

const MAX_CLOSED = 20;
/** How many recently current files an empty quick-open lists first (ADR-0037). */
export const MAX_RECENT = 10;
const MAX_HISTORY = 100;

interface TabsState {
  tabs: string[];
  active: string | null;
  closed: string[];
  history: string[];
  historyIndex: number;
  /** Files made current, newest first, unique; kept in `state.json` (ADR-0037). */
  recent: string[];

  restore: (tabs: string[], active: string | null) => void;
  reopen: (paths: string[], active: string | null) => Promise<void>;
  open: (path: string, options?: { background?: boolean }) => Promise<void>;
  activate: (path: string) => Promise<void>;
  close: (path: string) => Promise<void>;
  closeActive: () => Promise<void>;
  closeOthers: () => Promise<void>;
  closeAll: () => Promise<void>;
  move: (path: string, to: number) => void;
  reopenClosed: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  goto: (index: number) => Promise<void>;
  back: () => Promise<void>;
  forward: () => Promise<void>;
  rename: (from: string, to: string) => void;
}

/** `path` first in `recent`, once, at most [`MAX_RECENT`]. */
function remember(recent: string[], path: string): string[] {
  return [path, ...recent.filter((p) => p !== path)].slice(0, MAX_RECENT);
}

/**
 * The tab made current is the tree's chosen row, its one place (NAV-11);
 * the keys' row goes along unless the arrows had moved it elsewhere or
 * the tree holds the keyboard, where it stays the row with the ring. A
 * file from outside the vault has no row (ADR-0047).
 */
function chooseRow(path: string | null): void {
  if (!path || isExternal(path)) return;
  const inTree = !!document.activeElement?.closest("[role=tree]");
  useVault.setState((s) => ({
    selected: path,
    focused: !inTree && s.focused === s.selected ? path : s.focused,
  }));
}

export const useTabs = create<TabsState>((set, get) => ({
  tabs: [],
  active: null,
  closed: [],
  history: [],
  historyIndex: -1,
  recent: [],

  restore: (tabs, active) => set({ tabs, active, history: active ? [active] : [], historyIndex: active ? 0 : -1 }),

  // The last session's tabs, opened in the background, then the active one
  // made current. A tab whose file is gone since — deleted on the phone, the
  // same path in another vault — is skipped, and the first failure is one
  // message; nothing here may take the window with it, which is what the
  // boot's catch did. The tree is interactive while this runs, so a note
  // the user opened meanwhile is saved by `activate`; that save can fail too.
  reopen: async (paths, active) => {
    let failure: unknown = null;
    const opened: string[] = [];
    for (const path of paths) {
      try {
        await get().open(path, { background: true });
        opened.push(path);
      } catch (error) {
        failure ??= error;
      }
    }
    if (active && opened.includes(active)) {
      try {
        await get().activate(active);
      } catch (error) {
        failure ??= error;
      }
    }
    if (failure !== null) report(failure);
  },

  open: async (path, options) => {
    // The tab is there at once and the pane says "loading" while the file is
    // read — which for a cloud-only note is a download of up to 30 s (PLAN.md
    // §2.3 rule 7: a visible state and a timeout). A read that fails takes
    // the tab away again and leaves the previous one current. Closing the tab
    // while it loads is the cancel: the download cannot be stopped, but its
    // result is dropped — no doc without a tab, no error for a tab that is
    // gone.
    const added = !get().tabs.includes(path);
    const previous = get().active;
    if (added) set((s) => ({ tabs: [...s.tabs, path] }));
    try {
      if (!options?.background) await get().activate(path);
      if (!viewKind(path)) await useEditorSave.getState().open(path);
    } catch (error) {
      if (added && !get().tabs.includes(path)) return;
      if (added) {
        set((s) => ({
          tabs: s.tabs.filter((t) => t !== path),
          active: s.active === path ? previous : s.active,
          history: s.history.filter((p) => p !== path),
          historyIndex: Math.min(s.historyIndex, s.history.filter((p) => p !== path).length - 1),
        }));
      }
      throw error;
    }
    if (added && !get().tabs.includes(path)) {
      await useEditorSave.getState().close(path);
      return;
    }
    // A file from outside the vault has no row to show (ADR-0047).
    if (options?.background || isExternal(path)) return;
    // Opening from quick-open or a link should show where the note lives.
    chooseRow(path);
    void useVault.getState().reveal(path).catch(report);
  },

  activate: async (path) => {
    const previous = get().active;
    if (previous && previous !== path) await useEditorSave.getState().save(previous);
    set((s) => {
      const recent = remember(s.recent, path);
      if (s.active === path) return { recent };
      const history = [...s.history.slice(0, s.historyIndex + 1), path].slice(-MAX_HISTORY);
      return { active: path, history, historyIndex: history.length - 1, recent };
    });
    chooseRow(path);
    // The board pane covers the editor while it is visible, so a note made
    // current from the tree, quick-open, a new note or a tab click stayed
    // invisible behind it. Making a tab current means showing it (D21); the
    // board toggle brings the board back. A background open — how boot
    // restores the last session — makes nothing current and leaves it. The
    // settings view gives way the same way (ADR-0051 #1).
    useUi.getState().hideBoard();
    useUi.getState().setSettingsView(false);
  },

  close: async (path) => {
    await useEditorSave.getState().close(path);
    // A closed note reopens in the editor, not in the preview it was closed in.
    useUi.getState().endPreview(path);
    const wasActive = get().active === path;
    set((s) => {
      const index = s.tabs.indexOf(path);
      const tabs = s.tabs.filter((t) => t !== path);
      const active =
        s.active === path ? (tabs[Math.min(index, tabs.length - 1)] ?? null) : s.active;
      let removedAtOrBefore = 0;
      const history: string[] = [];
      for (let i = 0; i < s.history.length; i += 1) {
        const entry = s.history[i] as string;
        if (entry === path) {
          if (i <= s.historyIndex) removedAtOrBefore += 1;
        } else {
          history.push(entry);
        }
      }
      const historyIndex =
        history.length === 0
          ? -1
          : Math.max(0, Math.min(history.length - 1, s.historyIndex - removedAtOrBefore));
      return {
        tabs,
        active,
        closed: [path, ...s.closed.filter((p) => p !== path)].slice(0, MAX_CLOSED),
        history,
        historyIndex,
      };
    });
    // The neighbour that becomes current is chosen like any current tab.
    if (wasActive) chooseRow(get().active);
  },

  closeActive: async () => {
    const active = get().active;
    if (active) await get().close(active);
  },

  // Close Other Tabs / Close All Tabs (ADR-0028): one `close` per tab, so
  // each buffer is flushed the way `Cmd+W` flushes it, and each lands on the
  // reopen-closed stack.
  closeOthers: async () => {
    const keep = get().active;
    for (const path of get().tabs.filter((t) => t !== keep)) await get().close(path);
  },

  closeAll: async () => {
    for (const path of [...get().tabs]) await get().close(path);
  },

  // A tab dragged onto another takes that tab's place (ADR-0028); `to` past
  // the end puts it last. The order is the array `state.json` keeps.
  move: (path, to) =>
    set((s) => {
      const from = s.tabs.indexOf(path);
      if (from < 0) return s;
      const tabs = s.tabs.filter((t) => t !== path);
      tabs.splice(Math.min(Math.max(to, 0), tabs.length), 0, path);
      return tabs.every((t, i) => t === s.tabs[i]) ? s : { tabs };
    }),

  reopenClosed: async () => {
    const [path, ...rest] = get().closed;
    if (!path) return;
    set({ closed: rest });
    await get().open(path);
  },

  next: async () => {
    const { tabs, active } = get();
    if (tabs.length === 0) return;
    const index = active ? tabs.indexOf(active) : -1;
    await get().activate(tabs[(index + 1) % tabs.length] as string);
  },

  previous: async () => {
    const { tabs, active } = get();
    if (tabs.length === 0) return;
    const index = active ? tabs.indexOf(active) : 0;
    await get().activate(tabs[(index - 1 + tabs.length) % tabs.length] as string);
  },

  goto: async (index) => {
    const target = get().tabs[index - 1];
    if (target) await get().activate(target);
  },

  back: async () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const path = history[historyIndex - 1];
    if (!path) return;
    set({ historyIndex: historyIndex - 1 });
    if (!viewKind(path)) await useEditorSave.getState().open(path);
    set((s) => ({
      active: path,
      tabs: s.tabs.includes(path) ? s.tabs : [...s.tabs, path],
      recent: remember(s.recent, path),
    }));
    chooseRow(path);
    useUi.getState().hideBoard();
    useUi.getState().setSettingsView(false);
  },

  forward: async () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const path = history[historyIndex + 1];
    if (!path) return;
    set({ historyIndex: historyIndex + 1 });
    if (!viewKind(path)) await useEditorSave.getState().open(path);
    set((s) => ({
      active: path,
      tabs: s.tabs.includes(path) ? s.tabs : [...s.tabs, path],
      recent: remember(s.recent, path),
    }));
    chooseRow(path);
    useUi.getState().hideBoard();
    useUi.getState().setSettingsView(false);
  },

  rename: (from, to) =>
    set((s) => ({
      tabs: s.tabs.map((t) => (t === from ? to : t)),
      active: s.active === from ? to : s.active,
      history: s.history.map((t) => (t === from ? to : t)),
      recent: s.recent.map((t) => (t === from ? to : t)),
    })),
}));
