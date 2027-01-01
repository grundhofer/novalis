# 0061 — sebaro's version 6: deep blue, and the stage from sebaro

**Status:** accepted · **Date:** 2027-01-01 · **Decider:** Sebastian Grundhöfer

## Context

sebaro's version 6 deepens the look of version 5: layered navy grounds in the dark, stronger quiet keys, a main action 60 px high. The 29 other apps have it. novalis drew the tile of its content and the light behind it itself (ADR-0060), because sebaro's window had neither. sebaro v6.2.0 has both now.

## Decision

- **Look.** novalis takes sebaro v6.2.0 as it is. No coloured head: that belongs to the phone.
- **Stage.** `sb-window__stage` from sebaro takes the place of `.nv-stage`. Title bar, sidebar, tile, light and fade stay where they were.
- **Light.** „Licht am Hauptknopf“ switched off now puts out the wide light too; in v1.6.0 only the glow at the button's edge went. A window that is not in front has no light (sebaro DSK-12).
- **Icon.** The sign and the app icon stay those of ADR-0060: the kit of v6 draws the same picture, byte for byte, and macOS 27 shows it without a frame of its own.

No new setting, command, dependency or outbound connection, no change to the file formats, the vault or the CLI.

## Consequences

- The gaps „Aktionszone“, „Licht“ and „Editor-Theme, Grund“ of Z19 in `docs/sebaro-luecken.md` are closed (Z20).
- `app.css` loses the stage and its light; what stays there is the tree, the tabs' ends and the tool row's words.

**Owner approval:** 2027-01-01 — asked „Soll ich Novalis auf den neuen Look umstellen, erst einmal nur hier auf dem Rechner und ohne etwas zu veröffentlichen?“: „ja, bitte machen und entsprechend foundry und blueprint mit updaten. denk auch an das icon“.

## Sources

ADR-0051 · ADR-0060
