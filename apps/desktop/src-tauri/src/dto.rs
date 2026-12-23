//! The IPC data shapes.
//!
//! Deliberately *not* the core types: `novalis_core` stays free of `specta`,
//! and the wire shape is allowed to differ from the core shape (usize becomes
//! u32, `Position` becomes a tagged enum, board and card are flattened into one
//! document). Every struct here is `camelCase` on the wire, which is what
//! `bindings.ts` and the UI stores expect.

use std::collections::BTreeMap;

use novalis_core::boards::{Board, BoardRef, BoardView, Card, Column};
use novalis_core::search::{SearchHit, SearchQuery, SearchReport};
use novalis_core::settings::{Appearance, EditorSettings, Language, Settings};
use novalis_core::vault::cloud::VaultKind;
use novalis_core::vault::fs::{DirEntry, EntryKind, FileContent, FileStat, Precondition, TextRead};
use serde::{Deserialize, Serialize};
use specta::Type;

/// Files at or above this size open without Markdown decorations or
/// highlighting (PLAN.md §4.2).
pub const PLAIN_MODE_BYTES: u64 = 5 * 1024 * 1024;
/// Files at or above this size additionally raise a warning banner.
pub const HUGE_FILE_BYTES: u64 = 50 * 1024 * 1024;

// ---------------------------------------------------------------- settings

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum LanguageDto {
    System,
    De,
    En,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum AppearanceDto {
    System,
    Light,
    Dark,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct EditorSettingsDto {
    pub font_size: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct SettingsDto {
    pub version: u32,
    pub language: LanguageDto,
    pub appearance: AppearanceDto,
    pub light: bool,
    pub editor: EditorSettingsDto,
    pub spellcheck: bool,
    pub reduce_motion: bool,
    pub last_vault: Option<String>,
}

/// A partial settings update. Absent fields stay as they are; there are only
/// the four settings of PLAN.md §4.1, `reduceMotion` (ADR-0049) and `light`
/// (ADR-0060) plus the `lastVault` state key, which the shell writes itself
/// when a vault opens.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct SettingsPatchDto {
    pub language: Option<LanguageDto>,
    pub appearance: Option<AppearanceDto>,
    pub light: Option<bool>,
    pub font_size: Option<u32>,
    pub spellcheck: Option<bool>,
    pub reduce_motion: Option<bool>,
}

impl From<&Settings> for SettingsDto {
    fn from(s: &Settings) -> Self {
        SettingsDto {
            version: s.version,
            language: match s.language {
                Language::System => LanguageDto::System,
                Language::De => LanguageDto::De,
                Language::En => LanguageDto::En,
            },
            appearance: match s.appearance {
                Appearance::System => AppearanceDto::System,
                Appearance::Light => AppearanceDto::Light,
                Appearance::Dark => AppearanceDto::Dark,
            },
            light: s.light,
            editor: EditorSettingsDto {
                font_size: s.editor.font_size,
            },
            spellcheck: s.spellcheck,
            reduce_motion: s.reduce_motion,
            last_vault: s.last_vault.clone(),
        }
    }
}

impl SettingsPatchDto {
    /// Apply the patch in place. Font size is clamped to a sane range: the
    /// only way to change it is `Cmd+Plus` / `Cmd+Minus` / `Cmd+0`, and a stored 0 or
    /// 400 would be unreadable with no preferences window to fix it in.
    pub fn apply(&self, settings: &mut Settings) {
        if let Some(language) = self.language {
            settings.language = match language {
                LanguageDto::System => Language::System,
                LanguageDto::De => Language::De,
                LanguageDto::En => Language::En,
            };
        }
        if let Some(appearance) = self.appearance {
            settings.appearance = match appearance {
                AppearanceDto::System => Appearance::System,
                AppearanceDto::Light => Appearance::Light,
                AppearanceDto::Dark => Appearance::Dark,
            };
        }
        if let Some(light) = self.light {
            settings.light = light;
        }
        if let Some(size) = self.font_size {
            settings.editor = EditorSettings {
                font_size: size.clamp(9, 32),
            };
        }
        if let Some(spellcheck) = self.spellcheck {
            settings.spellcheck = spellcheck;
        }
        if let Some(reduce_motion) = self.reduce_motion {
            settings.reduce_motion = reduce_motion;
        }
    }
}

// ---------------------------------------------------------------- blobs

/// A file the viewer shows as it is (PDF, image — ADR-0015). Base64 because
/// the typed IPC has no raw-bytes return; the viewer turns it into a `blob:`
/// URL and never keeps it. Capped at [`HUGE_FILE_BYTES`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BlobDto {
    pub path: String,
    /// Bytes, base64 (standard alphabet, padded).
    pub base64: String,
    /// Byte count as a decimal string (see `EntryDto`).
    pub size: String,
}

/// What a container (EPUB, CBZ — ADR-0023) gave back for one `read_packed`
/// call: the table of contents when the call asked for no entry, otherwise
/// the entries it asked for. One of the two is always empty.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PackedDto {
    pub path: String,
    pub entries: Vec<PackedEntryDto>,
    pub parts: Vec<PackedPartDto>,
}

/// One row of a container's table of contents.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PackedEntryDto {
    /// The entry's name inside the container, a relative path with forward
    /// slashes. This is the name `read_packed` takes.
    pub name: String,
    /// Uncompressed byte count as a decimal string (see `EntryDto`).
    pub size: String,
}

/// One entry's bytes, base64 for the same reason as `BlobDto`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PackedPartDto {
    pub name: String,
    pub base64: String,
}

// ---------------------------------------------------------------- window state

/// Everything that is persisted but is not a setting (PLAN.md §4.1): it lives
/// in `<app-data>/state.json`, is disposable, and never appears in
/// `docs/SETTINGS.md`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase", default)]
pub struct UiStateDto {
    pub open_tabs: Vec<String>,
    pub active_tab: Option<String>,
    pub sidebar_visible: bool,
    pub sidebar_width: u32,
    pub board_visible: bool,
    pub active_board: Option<String>,
    /// How the tree orders the files of a folder (ADR-0012). Folders are
    /// always first and by name, A to Z, or Z to A when `tree_sort_reversed`
    /// turns the name order round (ADR-0053).
    pub tree_sort: TreeSortDto,
    /// `tree_sort` turned round by a second press (ADR-0053): name Z to A,
    /// modified oldest first.
    #[serde(default)]
    pub tree_sort_reversed: bool,
    #[serde(default)]
    pub backlinks_visible: bool,
    /// The one-time cloud hint of PLAN.md §5.6 step 1 has been shown and
    /// dismissed; state, not a setting (ADR-0004).
    #[serde(default)]
    pub cloud_hint_shown: bool,
    /// The ten files most recently made current, newest first, for an empty
    /// quick-open (ADR-0037); state, not a setting.
    #[serde(default)]
    pub recent_files: Vec<String>,
    /// Set only on the UI's last save before quitting, once every open
    /// buffer is on disk (D19): the shell writes the state and exits. Never
    /// written to `state.json` (`state_save` drops the key).
    #[serde(default)]
    pub quit: bool,
    /// Where the window was and how large (PLAN.md §4.1: state, not a
    /// setting). The shell keeps it and fills it in on every save; the UI
    /// never sets it.
    #[serde(default)]
    pub window: Option<WindowRectDto>,
    /// What the native menu's commands have to act on now (sebaro D102 (9),
    /// spec/02 §4.24): an item without a target is switched off. A runtime
    /// fact, not state: never written to `state.json`.
    #[serde(default)]
    pub menu_targets: MenuTargetsDto,
}

/// Which of the native menu's commands have a target at the moment (sebaro
/// D102 (9), spec/02 §4.24): an item whose command would do nothing is
/// switched off, never hidden and never a silent no-op. The UI knows the
/// targets (its tabs, the tree's row, the history) and sends them with every
/// `state_save`; the menu says which item needs which (`menu::has_target`).
/// All false until the UI's first save.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase", default)]
pub struct MenuTargetsDto {
    /// A vault is open: New Note, New Folder, New Board, Quick Open, Today's
    /// Note, Find in Vault.
    pub vault: bool,
    /// A tab or the board to close (⌘W).
    pub close: bool,
    /// An active tab with text to save (not a viewer).
    pub save: bool,
    /// The editor shows a text: Find …, the editor's and Markdown's items.
    pub editor: bool,
    /// A row or tab the tree commands act on: Show in Finder.
    pub path: bool,
    /// The same, inside the vault: Rename …, Move to Trash ….
    pub vault_path: bool,
    /// A file that can move: Move To ….
    pub movable: bool,
    pub back: bool,
    pub forward: bool,
    /// A closed tab to reopen.
    pub reopen: bool,
    /// Another tab to go to: Next / Previous Tab.
    pub cycle: bool,
    /// The current tab can move one place to the front / to the back.
    pub earlier: bool,
    pub later: bool,
    /// The window is too narrow for the sidebar beside the content: it lies
    /// over it (spec/02 §4.17). View ▸ Sidebar then checks whether that
    /// overlay is open, not the choice `state.json` keeps for a wider window.
    pub sidebar_overlay: bool,
    pub sidebar_overlay_open: bool,
    /// The current tab has a preview (a note, a CSV or TSV, an SVG; ADR-0020,
    /// ADR-0025): View ▸ Preview (ADR-0051 #43).
    pub preview: bool,
    /// It shows: View ▸ Preview carries its check.
    pub previewing: bool,
}

/// The window's outer top-left corner and inner size, in physical pixels of
/// the screen it was on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct WindowRectDto {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

impl Default for UiStateDto {
    fn default() -> Self {
        UiStateDto {
            open_tabs: Vec::new(),
            active_tab: None,
            sidebar_visible: true,
            sidebar_width: 240,
            board_visible: false,
            active_board: None,
            tree_sort: TreeSortDto::Name,
            tree_sort_reversed: false,
            backlinks_visible: false,
            cloud_hint_shown: false,
            recent_files: Vec::new(),
            quit: false,
            window: None,
            menu_targets: MenuTargetsDto::default(),
        }
    }
}

/// The two file orders of the tree: by name ascending (PLAN.md §4.2), or by
/// modification time, newest first.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum TreeSortDto {
    #[default]
    Name,
    Modified,
}

// ---------------------------------------------------------------- vault + tree

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub enum VaultKindDto {
    FileProvider,
    Mirrored,
    Local,
}

impl From<VaultKind> for VaultKindDto {
    fn from(kind: VaultKind) -> Self {
        match kind {
            VaultKind::FileProvider => VaultKindDto::FileProvider,
            VaultKind::Mirrored => VaultKindDto::Mirrored,
            VaultKind::Local => VaultKindDto::Local,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct VaultDto {
    /// Absolute path, for the window title and the status bar only.
    pub root: String,
    /// Last path component, the name shown in the sidebar head.
    pub name: String,
    pub kind: VaultKindDto,
    pub boards: Vec<BoardRefDto>,
    /// Written by the old app and not migrated yet: its `.novalis/config.json`
    /// is there and `vault.json` carries no `migrated` stamp (PLAN.md §10,
    /// the read-only first-open prompt).
    #[serde(default)]
    pub legacy: bool,
}

/// One tree row. `path` is vault-relative and NFC; the root itself is `""`.
///
/// `size` and `mtimeNs` are decimal strings, not numbers. A nanosecond
/// timestamp is ~1.7e18 and a JS `number` is exact only to 2^53, and
/// `specta-typescript` refuses to emit `u64`/`i64` at all. Strings round-trip
/// exactly, which is what the save precondition depends on; the UI converts
/// them once, for display.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct EntryDto {
    pub path: String,
    pub name: String,
    pub dir: bool,
    pub size: String,
    pub mtime_ns: String,
    pub cloud_only: bool,
    /// Set when this directory holds a valid `board.json` (PLAN.md §5.5).
    pub board_slug: Option<String>,
    /// The note this file looks like a vendor conflict copy *of*, when a
    /// sibling by that name exists. Decided by `novalis_core`, so the tree and
    /// `novalis doctor` agree — the UI used to re-implement a narrower regex
    /// of its own and the two counts disagreed by construction.
    pub conflict_copy_of: Option<String>,
}

impl EntryDto {
    pub fn from_dir_entry(
        folder: &str,
        entry: &DirEntry,
        board_slug: Option<String>,
        conflict_copy_of: Option<String>,
    ) -> Self {
        let path = if folder.is_empty() {
            entry.name.clone()
        } else {
            format!("{folder}/{}", entry.name)
        };
        EntryDto {
            path,
            name: entry.name.clone(),
            dir: entry.kind == EntryKind::Dir,
            size: entry.size.to_string(),
            mtime_ns: entry.mtime_ns.to_string(),
            cloud_only: entry.cloud_only,
            board_slug,
            conflict_copy_of,
        }
    }

    /// A row for a path the shell just created or re-stat'ed.
    pub fn from_stat(rel: String, stat: &FileStat, board_slug: Option<String>) -> Self {
        EntryDto {
            name: novalis_core::vault::path::file_name_of(&rel).to_string(),
            path: rel,
            dir: stat.kind == EntryKind::Dir,
            size: stat.size.to_string(),
            mtime_ns: stat.mtime_ns.to_string(),
            cloud_only: stat.cloud_only,
            board_slug,
            // A single re-stat has no sibling list, so it cannot decide this.
            // The next `list_dir` of the folder fills it in.
            conflict_copy_of: None,
        }
    }
}

// ---------------------------------------------------------------- files

/// The save precondition. Opaque to the UI: it is captured on open, handed
/// back on save, and compared here. `mtimeNs` and `size` are decimal strings
/// for the reason given on [`EntryDto`] — a lossy round-trip would turn every
/// save into a false conflict.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PreconditionDto {
    pub mtime_ns: String,
    pub size: String,
    pub hash: String,
}

impl From<Precondition> for PreconditionDto {
    fn from(p: Precondition) -> Self {
        PreconditionDto {
            mtime_ns: p.mtime_ns.to_string(),
            size: p.size.to_string(),
            hash: p.hash,
        }
    }
}

impl PreconditionDto {
    /// Parse back into the core type. A precondition the UI mangled would
    /// silently disarm the conflict check, so a bad value is an error rather
    /// than a default.
    pub fn to_core(&self) -> Result<Precondition, crate::error::IpcError> {
        let bad = |what: &str| crate::error::IpcError::bad_request(format!("precondition {what}"));
        Ok(Precondition {
            mtime_ns: self.mtime_ns.parse().map_err(|_| bad("mtimeNs"))?,
            size: self.size.parse().map_err(|_| bad("size"))?,
            hash: self.hash.clone(),
        })
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct FileDto {
    pub path: String,
    pub text: String,
    pub precondition: PreconditionDto,
    /// False for a file that is not valid UTF-8: it opened read-only and its
    /// text is lossy (PLAN.md §7.3).
    pub utf8: bool,
    /// A NUL byte in the first 8 KiB (ADR-0022): the body was never read,
    /// `text` is empty, the precondition carries no hash, and the file opens
    /// read-only.
    pub binary: bool,
    /// At or above 5 MB: no Markdown decorations, no highlighting.
    pub plain_mode: bool,
    /// At or above 50 MB: additionally warn.
    pub huge: bool,
}

impl FileDto {
    pub fn new(path: String, content: FileContent) -> Self {
        let size = content.size;
        FileDto {
            path,
            precondition: content.precondition().into(),
            text: content.text,
            utf8: content.utf8,
            binary: false,
            plain_mode: size >= PLAIN_MODE_BYTES,
            huge: size >= HUGE_FILE_BYTES,
        }
    }

    pub fn from_read(path: String, read: TextRead) -> Self {
        match read {
            TextRead::Text(content) => Self::new(path, content),
            TextRead::Binary { size, mtime_ns } => FileDto {
                path,
                precondition: Precondition {
                    mtime_ns,
                    size,
                    hash: String::new(),
                }
                .into(),
                text: String::new(),
                utf8: true,
                binary: true,
                plain_mode: size >= PLAIN_MODE_BYTES,
                huge: size >= HUGE_FILE_BYTES,
            },
        }
    }
}

/// What `rename` did, including the link rewrite it triggered (PLAN.md §5.3
/// step 2: the UI re-applies such a diff to a dirty buffer instead of raising
/// the banner).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct RenameResultDto {
    pub path: String,
    pub rewritten: Vec<String>,
    pub cards_updated: u32,
    pub conflicts: Vec<String>,
    pub cloud_only_skipped: Vec<String>,
}

// ---------------------------------------------------------------- cache

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct TagCountDto {
    pub tag: String,
    pub count: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct TagListDto {
    pub tags: Vec<TagCountDto>,
    /// False while the first scan is still running, or if it failed. An empty
    /// list then means "not known yet", not "none".
    pub indexed: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BacklinkDto {
    pub path: String,
    pub title: String,
    /// The line the link sits on, 1-based.
    pub line: u32,
    /// That line as the vault search would show it, so two links from the
    /// same note can be told apart; empty when the note could not be read.
    pub snippet: String,
    /// The snippet ends before the line does, as in a search hit (the core's
    /// `snippet_cut_end`).
    pub snippet_cut_end: bool,
}

/// A card whose `notes[]` references the open note (§4.4: the backlinks list
/// shows cards linking here, not only notes).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BacklinkCardDto {
    pub board: String,
    pub board_name: String,
    pub id: String,
    pub title: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BacklinksDto {
    pub notes: Vec<BacklinkDto>,
    /// Cards come from the board files, not the cache: a card is not a note
    /// and is never indexed, so this half works even while `indexed` is false.
    pub cards: Vec<BacklinkCardDto>,
    /// See [`TagListDto::indexed`]. Applies to `notes` only.
    pub indexed: bool,
}

// ---------------------------------------------------------------- search

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct SearchQueryDto {
    pub query: String,
    pub regex: bool,
    pub case_sensitive: bool,
    pub folder: Option<String>,
    /// Only notes carrying this tag. Needs the cache; ignored while it is
    /// still indexing.
    pub tag: Option<String>,
    pub limit: Option<u32>,
    pub all_files: bool,
}

impl From<&SearchQueryDto> for SearchQuery {
    fn from(q: &SearchQueryDto) -> Self {
        SearchQuery {
            query: q.query.clone(),
            regex: q.regex,
            case_sensitive: q.case_sensitive,
            folder: q.folder.clone(),
            tag: q.tag.clone(),
            limit: q.limit.map(|n| n as usize),
            snippets: true,
            all_files: q.all_files,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct SearchHitDto {
    pub path: String,
    pub line: u32,
    pub snippet: String,
    /// The snippet ends before the line does (the core's `snippet_cut_end`).
    pub snippet_cut_end: bool,
}

impl From<SearchHit> for SearchHitDto {
    fn from(hit: SearchHit) -> Self {
        SearchHitDto {
            path: hit.path,
            line: hit.line as u32,
            snippet: hit.snippet,
            snippet_cut_end: hit.snippet_cut_end,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct SearchReportDto {
    pub scanned: u32,
    pub cloud_only_skipped: u32,
    pub not_utf8_skipped: u32,
    pub matches: u32,
    pub truncated: bool,
    /// True when a newer search superseded this one before it finished.
    pub cancelled: bool,
}

impl SearchReportDto {
    pub fn new(report: SearchReport, cancelled: bool) -> Self {
        SearchReportDto {
            scanned: report.scanned as u32,
            cloud_only_skipped: report.cloud_only_skipped as u32,
            not_utf8_skipped: report.not_utf8_skipped as u32,
            matches: report.matches as u32,
            truncated: report.truncated,
            cancelled,
        }
    }
}

/// One message on the search [`tauri::ipc::Channel`]. Hits stream in batches so
/// a 10k-note vault does not post 10k messages at the UI thread.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum SearchEventDto {
    Hits { hits: Vec<SearchHitDto> },
    Done { report: SearchReportDto },
}

// ---------------------------------------------------------------- boards

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BoardRefDto {
    pub slug: String,
    pub name: String,
    /// The board's place among the boards (ADR-0019); `None` until dragged.
    /// The list arrives in display order either way.
    pub order: Option<String>,
    /// The board folder, vault-relative: `boards/<slug>`, or wherever it was
    /// moved (ADR-0058).
    pub path: String,
}

impl From<&BoardRef> for BoardRefDto {
    fn from(r: &BoardRef) -> Self {
        BoardRefDto {
            slug: r.slug.clone(),
            name: r.name.clone(),
            order: r.order.clone(),
            path: r.path.clone(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct ColumnDto {
    pub id: String,
    pub name: String,
}

impl From<&Column> for ColumnDto {
    fn from(c: &Column) -> Self {
        ColumnDto {
            id: c.id.clone(),
            name: c.name.clone(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct CardDto {
    pub id: String,
    pub title: String,
    pub column: String,
    pub order: String,
    pub notes: Vec<String>,
    pub created: String,
    pub updated: String,
    /// Markdown text under the title (ADR-0013); `None` when the card has none.
    pub description: Option<String>,
    /// The description rendered by the preview's renderer (ADR-0033), raw
    /// HTML in it escaped; `None` with the description.
    pub description_html: Option<String>,
    /// Free tags (ADR-0054).
    pub labels: Vec<String>,
    /// The due date, `YYYY-MM-DD` (ADR-0054).
    pub due: Option<String>,
    /// A step this build does not know reads as none.
    pub priority: Option<PriorityDto>,
    pub assignee: Option<String>,
}

/// The steps of a card's priority (ADR-0054).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum PriorityDto {
    High,
    Medium,
    Low,
}

impl PriorityDto {
    pub fn as_str(self) -> &'static str {
        match self {
            PriorityDto::High => "high",
            PriorityDto::Medium => "medium",
            PriorityDto::Low => "low",
        }
    }
}

impl From<&Card> for CardDto {
    fn from(card: &Card) -> Self {
        CardDto {
            id: card.id.clone(),
            title: card.title.clone(),
            column: card.column.clone(),
            order: card.order.clone(),
            notes: card.notes.clone(),
            created: card.created.clone(),
            updated: card.updated.clone(),
            description: card.description.clone(),
            description_html: card
                .description
                .as_deref()
                .map(novalis_core::notes::render::to_html),
            labels: card.labels.clone(),
            due: card.due.clone(),
            priority: [PriorityDto::High, PriorityDto::Medium, PriorityDto::Low]
                .into_iter()
                .find(|p| card.priority.as_deref() == Some(p.as_str())),
            assignee: card.assignee.clone(),
        }
    }
}

/// A board with its cards, in one read. Tombstoned cards are not sent.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BoardDto {
    pub slug: String,
    pub name: String,
    pub columns: Vec<ColumnDto>,
    pub cards: Vec<CardDto>,
    /// Card files that are online only and were therefore never read.
    pub cloud_only: Vec<String>,
    /// Cards whose `column` is not in `columns` any more; the UI shows them in
    /// the first column with a marker (`board.columnMissing`).
    pub orphan_cards: Vec<String>,
    /// Card files that could not be used: a name that is not a bare ULID
    /// (a vendor conflict copy looks like that) or a body that does not parse.
    /// They used to be dropped in silence, so a card vanished with no reason.
    pub unreadable: Vec<String>,
    /// Cards that had conflicting siblings and were resolved by this read
    /// (§8.4): the newer card won and the older is under `conflicts/`. Only
    /// the first read of a board after the vault was opened resolves, so this
    /// is non-zero at most once per board and the UI keeps it until dismissed
    /// (`board.conflictNotice`); every later read carries 0.
    pub resolved_conflicts: u32,
    /// True when that same first read found conflict copies of `board.json`
    /// and resolved them (§8.4, "same rule"): the newer document won, the
    /// columns of both were unioned, the older copy is under `conflicts/`.
    /// Kept by the UI until dismissed (`board.columnsMerged`).
    pub resolved_columns: bool,
    /// Set when that first read tried to resolve and could not. The board is
    /// still returned — a board that cannot be tidied is still a board — and
    /// the UI reports the error like any failed command.
    pub resolve_error: Option<crate::error::IpcError>,
    /// How the board shows in the boards view (ADR-0054), from `board.json`.
    pub view: BoardViewDto,
}

/// The board's own view (ADR-0054): collapsed, its filter and its card sort,
/// kept in `board.json`. The text search is the UI's alone and never here.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BoardViewDto {
    pub collapsed: bool,
    pub hidden_columns: Vec<String>,
    pub changed_within: Option<ChangedWithinDto>,
    pub with_label: Option<String>,
    pub with_priority: Option<PriorityDto>,
    pub with_assignee: Option<String>,
    pub due_within: Option<DueWithinDto>,
    pub sort: Option<CardSortDto>,
    pub sort_reversed: bool,
    /// Each label's tone on this board, 1 to 6 (`--sb-category-1…6`).
    pub label_tones: BTreeMap<String, u8>,
}

/// The spans of „Zuletzt geändert“ (ADR-0054).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
pub enum ChangedWithinDto {
    #[serde(rename = "today")]
    Today,
    #[serde(rename = "7d")]
    Week,
    #[serde(rename = "30d")]
    Month,
    #[serde(rename = "90d")]
    Quarter,
}

/// A card order other than the manual one (ADR-0054).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum CardSortDto {
    Title,
    Updated,
    Created,
    Due,
    Priority,
}

/// The due filter of a board (ADR-0054).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
pub enum DueWithinDto {
    #[serde(rename = "overdue")]
    Overdue,
    #[serde(rename = "today")]
    Today,
    /// Today and the six days after.
    #[serde(rename = "7d")]
    Week,
    /// No due day at all.
    #[serde(rename = "none")]
    Undated,
}

impl DueWithinDto {
    pub fn as_str(self) -> &'static str {
        match self {
            DueWithinDto::Overdue => "overdue",
            DueWithinDto::Today => "today",
            DueWithinDto::Week => "7d",
            DueWithinDto::Undated => "none",
        }
    }
}

impl ChangedWithinDto {
    pub fn as_str(self) -> &'static str {
        match self {
            ChangedWithinDto::Today => "today",
            ChangedWithinDto::Week => "7d",
            ChangedWithinDto::Month => "30d",
            ChangedWithinDto::Quarter => "90d",
        }
    }
}

impl CardSortDto {
    pub fn as_str(self) -> &'static str {
        match self {
            CardSortDto::Title => "title",
            CardSortDto::Updated => "updated",
            CardSortDto::Created => "created",
            CardSortDto::Due => "due",
            CardSortDto::Priority => "priority",
        }
    }
}

impl From<&BoardView> for BoardViewDto {
    /// A span or sort this build does not know (a later version's) reads as
    /// none.
    fn from(v: &BoardView) -> Self {
        let within = [
            ChangedWithinDto::Today,
            ChangedWithinDto::Week,
            ChangedWithinDto::Month,
            ChangedWithinDto::Quarter,
        ];
        let sorts = [
            CardSortDto::Title,
            CardSortDto::Updated,
            CardSortDto::Created,
            CardSortDto::Due,
            CardSortDto::Priority,
        ];
        let dues = [
            DueWithinDto::Overdue,
            DueWithinDto::Today,
            DueWithinDto::Week,
            DueWithinDto::Undated,
        ];
        let priorities = [PriorityDto::High, PriorityDto::Medium, PriorityDto::Low];
        BoardViewDto {
            collapsed: v.collapsed,
            hidden_columns: v.hidden_columns.clone(),
            changed_within: within
                .into_iter()
                .find(|w| v.changed_within.as_deref() == Some(w.as_str())),
            with_label: v.with_label.clone(),
            with_priority: priorities
                .into_iter()
                .find(|p| v.with_priority.as_deref() == Some(p.as_str())),
            with_assignee: v.with_assignee.clone(),
            due_within: dues
                .into_iter()
                .find(|d| v.due_within.as_deref() == Some(d.as_str())),
            sort: sorts
                .into_iter()
                .find(|s| v.sort.as_deref() == Some(s.as_str())),
            sort_reversed: v.sort_reversed,
            label_tones: v.label_tones.clone(),
        }
    }
}

impl BoardDto {
    pub fn new(slug: String, board: &Board, cards: Vec<CardDto>, cloud_only: Vec<String>) -> Self {
        let columns: Vec<ColumnDto> = board.columns.iter().map(ColumnDto::from).collect();
        let orphan_cards = cards
            .iter()
            .filter(|c| !columns.iter().any(|col| col.id == c.column))
            .map(|c| c.id.clone())
            .collect();
        BoardDto {
            slug,
            name: board.name.clone(),
            columns,
            cards,
            cloud_only,
            orphan_cards,
            unreadable: Vec::new(),
            resolved_conflicts: 0,
            resolved_columns: false,
            resolve_error: None,
            view: board
                .view
                .as_ref()
                .map(BoardViewDto::from)
                .unwrap_or_default(),
        }
    }
}

/// What `system_open` hands to macOS's opener (ADR-0021, ADR-0043).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum SystemOpenDto {
    /// Show the file selected in the Finder (`open -R`).
    Reveal { path: String },
    /// Open it in the app macOS picks for its type (`open`).
    Default { path: String },
    /// A web or mail link, in the default browser or mail app (ADR-0044).
    Url { url: String },
}

/// Which native context menu to pop at the pointer (ADR-0021, ADR-0032).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum ContextMenuDto {
    /// A tree row; a board row gets "Show in Finder" only, and a folder no
    /// "Move To…", since folders do not move (ADR-0018).
    Tree { board: bool, folder: bool },
    /// A card of the open board: its actions and the board's columns, the
    /// card's own one shown but not offered.
    #[serde(rename_all = "camelCase")]
    Card {
        columns: Vec<ColumnDto>,
        column: String,
        has_note: bool,
    },
}

/// Where a card goes inside its column.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum PositionDto {
    First,
    Last,
    After { id: String },
}

/// The one write the board pane makes. Field-level and replayable, so a
/// conflicting board never raises a banner (PLAN.md §5.3 step 5).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum CardOpDto {
    Add {
        title: String,
        column: Option<String>,
        notes: Vec<String>,
        position: PositionDto,
    },
    Retitle {
        id: String,
        title: String,
    },
    /// The empty string clears the description.
    SetDescription {
        id: String,
        description: String,
    },
    Move {
        id: String,
        column: Option<String>,
        position: PositionDto,
    },
    LinkNote {
        id: String,
        path: String,
    },
    UnlinkNote {
        id: String,
        path: String,
    },
    Remove {
        id: String,
    },
    /// Take the tombstone back: „Rückgängig“ after `Remove` (ADR-0060). The
    /// card keeps its column and its place.
    Restore {
        id: String,
    },
    /// To another board's first column, last, same id (ADR-0019); the source
    /// keeps a tombstone.
    MoveToBoard {
        id: String,
        board: String,
    },
    /// The labels as a whole (ADR-0054); an empty list clears them.
    SetLabels {
        id: String,
        labels: Vec<String>,
    },
    /// `YYYY-MM-DD`; the empty string clears it.
    SetDue {
        id: String,
        due: String,
    },
    SetPriority {
        id: String,
        priority: Option<PriorityDto>,
    },
    /// The empty string clears it.
    SetAssignee {
        id: String,
        assignee: String,
    },
}

/// What `trash` did (ADR-0060).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum TrashDto {
    /// In the Trash; `undo` when `trash_undo` can put it back.
    Trashed { undo: bool },
    /// A folder with something in it, and nobody was asked: nothing moved.
    NeedsConfirm,
}

// ---------------------------------------------------------------- bootstrap

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct BootstrapDto {
    pub settings: SettingsDto,
    pub vault: Option<VaultDto>,
    /// The vault root's children. Sub-folders are fetched lazily by `list_dir`,
    /// so the first paint never waits for a full walk (PLAN.md §2.3 rule 1).
    pub tree: Vec<EntryDto>,
    pub last_open: UiStateDto,
    /// The resolved UI language (`de` or `en`) — `language: system` is
    /// resolved here so the UI and the native menu agree.
    pub locale: String,
    /// The value of `NOVALIS_PERF`, when set: the UI runs its keystroke
    /// probe (`1`) or a self-typing burst (`type:<n>`) and prints the
    /// PLAN.md §11.3 numbers to the console (`ui/src/lib/perf.ts`).
    pub perf: Option<String>,
    /// Files and `novalis://` links macOS handed to the app before the page
    /// was up — a launch by Open With or a Dock drop (ADR-0045).
    pub pending_open: Vec<crate::opening::OpenRequestDto>,
}

/// The result of opening a different vault: the same two fields `bootstrap`
/// carries for one.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct VaultOpenDto {
    pub vault: VaultDto,
    pub tree: Vec<EntryDto>,
}

#[cfg(test)]
mod tests {
    use super::*;

    // ADR-0033: the card carries its description rendered, and raw HTML in
    // the text stays text, as in the preview.
    #[test]
    fn a_card_description_arrives_rendered_with_raw_html_escaped() {
        let json = r#"{"id":"01K4G9Z2Q7M3N8RSTV5WXY6ZAB","title":"T","column":"todo","order":"a0","notes":[],"created":"2026-09-01T07:12:03.010Z","updated":"2026-09-01T07:12:03.010Z","description":"**bold** <b>raw</b>\n\n- [ ] task"}"#;
        let card: Card = serde_json::from_str(json).expect("a card");
        let html = CardDto::from(&card).description_html.expect("rendered");
        assert!(html.contains("<strong>bold</strong>"), "{html}");
        assert!(!html.contains("<b>raw</b>"), "{html}");
        assert!(html.contains("checkbox"), "{html}");

        let plain: Card = serde_json::from_str(
            &json.replace(r#","description":"**bold** <b>raw</b>\n\n- [ ] task""#, ""),
        )
        .expect("a card");
        assert_eq!(CardDto::from(&plain).description_html, None);
    }

    // The settings view offers every size the patch keeps (ADR-0051 #1):
    // the UI's `FONT_SIZE` and this clamp must not drift apart.
    #[test]
    fn the_font_sizes_are_the_settings_views() {
        let mut settings = Settings::default();
        for (asked, kept) in [(1, 9), (9, 9), (32, 32), (99, 32)] {
            SettingsPatchDto {
                font_size: Some(asked),
                ..SettingsPatchDto::default()
            }
            .apply(&mut settings);
            assert_eq!(settings.editor.font_size, kept, "{asked}");
        }
        let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../ui/src/stores/ui.ts");
        let ui = std::fs::read_to_string(&path).expect("stores/ui.ts must be readable");
        assert!(
            ui.contains("FONT_SIZE = { min: 9, max: 32 }"),
            "stores/ui.ts has another FONT_SIZE"
        );
    }

    // ADR-0060: the light travels both ways, and a patch without it leaves it.
    #[test]
    fn the_light_is_patched_and_reported() {
        let mut settings = Settings::default();
        SettingsPatchDto {
            light: Some(false),
            ..SettingsPatchDto::default()
        }
        .apply(&mut settings);
        assert!(!settings.light);
        SettingsPatchDto::default().apply(&mut settings);
        assert!(!SettingsDto::from(&settings).light);
        let wire = serde_json::to_value(SettingsDto::from(&Settings::default())).unwrap();
        assert_eq!(wire["light"], true);
    }
}
