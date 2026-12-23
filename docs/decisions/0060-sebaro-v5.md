# 0060 — sebaro's version 5: one lit action, tiles, undo instead of a question

**Status:** accepted · **Date:** 2026-12-23 · **Decider:** Sebastian Grundhöfer

## Context

sebaro's version 5 is a new look: one blue, tiles on one ground instead of lines between layers, a filled current place, one lit main action at the bottom right, new icons. It drops the tone „Kühl · Warm“ and the coloured ground of the start, and asks products to delete single things at once with „Rückgängig“ instead of a question. The owner accepted the look and drafts for novalis and ordered it for all apps. This record says what that means here, where the minimalism rule asks for one: a setting changes, and one part is new.

## Decision

- **Stage.** The sidebar runs the window's full height on the window's ground. Beside it stands the stage: the content and, under it, the action zone (`.nv-stage`, app.css). A document stands on `surface`; the boards and the settings are tiles themselves and stand on `bg`. The divider shows under the pointer and with the keyboard's focus.
- **Light.** „Neue Notiz“ stays the one primary action, bottom right. Its light is drawn on the stage, behind the content; the text fades out over sebaro's 32 px above the zone. It shines stronger for 1.2 s after a note was made.
- **Setting `light`** (boolean, default `true`) takes the place of `tone`: still six settings. It is in the settings view, in View and in the palette, and stamps sebaro's `data-sb-light="off"`. A `tone` in an older `settings.json` is dropped on reading; the rest of the file stays.
- **Deleting.** Move to Trash on a file or an empty folder, Delete Card and Delete Column on an empty column act at once; the toast offers „Rückgängig“ for 10 s. A board, a folder that holds anything (hidden files count, `.DS_Store` does not) and a column with cards still ask.
  - A file: what is typed is saved first; a text that cannot be saved keeps its file. Before the file goes to the macOS Trash as before (D8), a copy goes to `undo/` in the app's data folder. „Rückgängig“ moves the copy back to the file's place, never over a file that has the name since; the one in the Trash stays there. One copy at most: the next one replaces it, start and exit remove it. When no copy can be made, the toast says that the way back is the Trash.
  - A card: `Restore` clears its tombstone (ADR-0006). No format changes.
- **Formats at a selection.** Bold, Italic, Link, Code and Quote stand in a small bar at the marked words too (`editor/selectionTools.ts`, CodeMirror's own tooltip), running the tool row's commands. The row above the text stays the full set. Bold and Italic are their letter there: F and K, in English B and I.
- **Tree rows.** The name has the room: sorted by name, the day or „Board“ goes as soon as the name would be cut, and stands in the row's tooltip. Sorted by day, it stays.
- **Start.** The window opens on the plain ground of the stored appearance with the app icon on it. `start_ended` is gone, `trash_undo` is new: 29 commands, as before.

No new dependency, no outbound connection, no change to the file formats, the vault or the CLI.

## Rejected alternatives

- **Bring the file back out of the Trash.** The `trash` crate does not say where a file landed there, and reading `~/.Trash` needs a permission novalis does not ask for.
- **Move the file to `undo/` first and to the Trash after 10 s.** A crash in between would leave a note in neither the vault nor the Trash.
- **Let the light lie over the document's end.** sebaro's rule: behind tiles and text.

## Consequences

- Supersedes ADR-0052 (the window opens in the tile colour), #2 of ADR-0051 (`tone`), and the question before Move to Trash and before Delete Card.
- After „Rückgängig“ a second copy of the file lies in the macOS Trash.
- The stage and its light are novalis's own CSS; the gap is recorded in `docs/sebaro-luecken.md` (Z19).

**Owner approval:** 2026-12-23 — „fang mit den übrigen apps an und vergiss die icons nicht“, for the look as a whole.

2026-12-22 — asked among four decisions „Wann fragt die App vor dem Löschen?“ (recommended: a single thing at once with „Rückgängig“, a question for several entries, a folder that holds something, all data) and „Farbton ‚Warm‘ streichen?“ (recommended: yes): „ich geh hier mit all deinen empfehlungen mit zu den vier entscheidngen“.

Not asked about one by one: the switch „Licht am Hauptknopf“ (`light`) and the copy in `undo/` as the way „Rückgängig“ works.

## Sources

D8 · ADR-0006 · ADR-0021 · ADR-0032 · ADR-0051 · ADR-0052 · PLAN.md §2.3
