# novalis

A minimal, fast desktop app for **organizing, writing and editing Markdown**, with
a Sublime-like text editor for the everyday file types and Kanban boards whose
data lives **outside** the notes. Your vault is a plain folder; put it in your
OneDrive or Google Drive folder and it syncs between devices. For macOS on
Apple silicon, in German and English.

> **Status: stable, v1.5.1** (2026-11-21). Every release, with its notes in German
> and English, is on the [releases page](https://github.com/grundhofer/novalis/releases).
> The plan is [PLAN.md](PLAN.md) and every decision behind it is in
> [docs/decisions/](docs/decisions/).

## Install

- **App:** download `novalis_<version>_aarch64.dmg` from the
  [latest release](https://github.com/grundhofer/novalis/releases/latest) and
  drag novalis into Applications. Or with Homebrew:
  `brew tap grundhofer/novalis`, `brew trust grundhofer/novalis`,
  `brew install --cask novalis`.
- **CLI:** `novalis-cli-<version>-arm64.tar.gz` from the same release, or
  `brew install novalis-cli`. It carries the agent skill too
  (`novalis skill --path`).

**First launch.** The app is ad-hoc signed but not notarized by Apple, so on
first open macOS says it could not verify "novalis". Then, once: System
Settings ▸ Privacy & Security ▸ **Open Anyway** at the bottom, and confirm. Or in
Terminal: `xattr -dr com.apple.quarantine /Applications/novalis.app` (after a
Homebrew install as well). On macOS 14, right-clicking `novalis.app` ▸ **Open**
also works; since macOS 15 it does not.

Requires macOS 14 or newer.

## What it is

- **Notes.** A folder tree with a reversible sort by name or date, tabs,
  "Today's note", fuzzy quick-open, a command palette (`⌘K`), vault-wide
  search, rename with link rewriting, and the macOS Trash. `[[wikilinks]]`
  resolve by filename.
- **An editor, not a word processor.** Decorated source mode: every Markdown
  character stays visible and the file on disk is exactly what you typed. A
  toolbar for the common marks; `⌘E` switches a note to a live preview. The
  same editor opens `.md`, `.json`, `.yaml`, `.toml`, `.rs`, `.py` and the rest.
- **Viewers.** PDF, images, EPUB, CBZ and DOCX open read-only in their own tab.
  "Open With" works for every file type novalis opens, also for files outside
  the vault; novalis never makes itself the default app.
- **Kanban boards.** Every board in one view, each with its own filter and
  sort; boards can live in folders. Cards carry labels, a due date and a
  priority and can link to notes. One JSON file per card under `boards/`, so two
  devices editing different cards offline never collide.
- **Sync without a server.** The vault is a folder. novalis knows about
  cloud-only files, conflict copies and File Provider folders, and never holds a
  lock on your files.
- **A CLI for AI agents.** `novalis ls|cat|new|edit|mv|search|links|card|…`
  with `--json`, stable exit codes and `--dry-run`, sharing the same Rust core.
  An agent skill ships with it ([packages/agent-skill/](packages/agent-skill/)).
- **German and English,** light and dark, in the
  [sebaro](https://github.com/grundhofer/sebaro-blueprint) design.

## What it deliberately is not

No AI, no telemetry, no analytics, no crash reporting, no update check, no
accounts, no plugins, and no settings beyond the six in [docs/SETTINGS.md](docs/SETTINGS.md). See
[docs/PRIVACY.md](docs/PRIVACY.md); the outbound-connection table is empty.

## Coming from the old Novalis

novalis 1.x is a rewrite. The previous Novalis was a notes + tasks + calendar app
with AI, voice, PDF, canvas and plugins; its code lives on the `legacy` branch
and in releases up to `v0.2.1-rc2`, and it is unsupported. novalis shows a
notice when it opens a vault the old app wrote; `novalis migrate` converts it
(a dry run unless `--apply`). Quit the old app on all devices and wait until
sync is idle first.

## Build it

```sh
just setup     # checks tool versions and installs dependencies
just dev       # run the app
just check     # everything CI runs
just app       # build novalis.app
```

Requires Rust 1.96, Node 22, pnpm 11 and macOS 14 or newer.
[CLAUDE.md](CLAUDE.md) is the short version for contributors and coding agents;
[CONTRIBUTING.md](CONTRIBUTING.md) is the long one.

## License

AGPL-3.0-only, with the section 7 permissions recorded in
[docs/decisions/0001-licensing.md](docs/decisions/0001-licensing.md). Commercial
terms are available separately — see [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md).
