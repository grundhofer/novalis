//! Kanban boards (PLAN.md §8): a folder with `board.json` plus one
//! `cards/<ULID>.json` per card, in `<vault>/boards/<slug>/` or, moved there
//! (ADR-0058), in any folder of the vault below its top folder. Pretty-printed with sorted keys and a
//! trailing newline; unknown keys round-trip through `extra`; atomic writes
//! under the read-time precondition with field-level replay; whole-card
//! last-writer-wins on `updated` with verbatim winner bytes and losers kept
//! under `conflicts/`; `deleted` tombstones purged after 30 days on the next
//! write of that board's card set.

pub mod order;

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::error::{CoreError, CoreResult};
use crate::util::{is_iso_day, now_rfc3339_ms, parse_rfc3339_ms};
use crate::vault::cloud::{conflict_copy_candidate, MaterializeOff};
use crate::vault::fs::{
    create_atomic, list_dir, read_bytes, rename_excl, stat, trash, write_atomic, EntryKind,
    Precondition,
};
use crate::vault::path::{fold, is_hidden, join_rel, nfc, normalize_rel, vault_rel};

/// The folder under the vault root that holds the boards of the tree's top
/// level; a board moved into another folder lives there (ADR-0058).
pub const BOARDS_DIR: &str = "boards";
/// `board.json` format stamp.
pub const BOARD_FORMAT: u32 = 1;
/// Tombstones older than this are dropped on the next card-set write.
pub const TOMBSTONE_MAX_AGE_MS: i64 = 30 * 24 * 3600 * 1000;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Column {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Board {
    pub format: u32,
    pub name: String,
    pub columns: Vec<Column>,
    pub updated: String,
    /// Where the board sits among the vault's boards (ADR-0019): a
    /// fractional-index key like a card's, absent until the user drags one.
    /// Boards without one come after those with, by name.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub order: Option<String>,
    /// How the board shows in the boards view (ADR-0054). Absent while
    /// everything in it has its default, so an untouched board is
    /// byte-identical to what every earlier version wrote.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub view: Option<BoardView>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

/// The board's own view settings in `board.json` (ADR-0054): synced with the
/// vault, so they hold on every device. Keys a later version adds round-trip
/// untouched.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct BoardView {
    /// Only the head shows, with each column's card count.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub collapsed: bool,
    /// Columns left out of the view, by id; their cards stay on the board.
    #[serde(
        default,
        rename = "hiddenColumns",
        skip_serializing_if = "Vec::is_empty"
    )]
    pub hidden_columns: Vec<String>,
    /// Only cards changed in this span: `today`, `7d`, `30d` or `90d`. Kept
    /// as text, so a span a later version adds still reads.
    #[serde(
        default,
        rename = "changedWithin",
        skip_serializing_if = "Option::is_none"
    )]
    pub changed_within: Option<String>,
    /// Only cards with this label (ADR-0054), compared regardless of case.
    #[serde(default, rename = "withLabel", skip_serializing_if = "Option::is_none")]
    pub with_label: Option<String>,
    /// Only cards with this priority: `high`, `medium` or `low`.
    #[serde(
        default,
        rename = "withPriority",
        skip_serializing_if = "Option::is_none"
    )]
    pub with_priority: Option<String>,
    /// Only cards with this assignee.
    #[serde(
        default,
        rename = "withAssignee",
        skip_serializing_if = "Option::is_none"
    )]
    pub with_assignee: Option<String>,
    /// Only cards due so: `overdue`, `today`, `7d` (today and the six days
    /// after) or `none` (no due day).
    #[serde(default, rename = "dueWithin", skip_serializing_if = "Option::is_none")]
    pub due_within: Option<String>,
    /// The cards' order in every column: `title`, `updated`, `created`, `due`
    /// or `priority`; absent is the manual order (`order`, §8.3). Text for
    /// the same reason.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sort: Option<String>,
    /// `sort` turned round.
    #[serde(
        default,
        rename = "sortReversed",
        skip_serializing_if = "std::ops::Not::not"
    )]
    pub sort_reversed: bool,
    /// The tone each label has on this board, 1 to 6 for sebaro's
    /// `--sb-category-1…6`; a label without one shows its word only.
    #[serde(
        default,
        rename = "labelTones",
        skip_serializing_if = "BTreeMap::is_empty"
    )]
    pub label_tones: BTreeMap<String, u8>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

impl BoardView {
    fn is_default(&self) -> bool {
        *self == BoardView::default()
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Card {
    pub id: String,
    pub title: String,
    pub column: String,
    pub order: String,
    #[serde(default)]
    pub notes: Vec<String>,
    pub created: String,
    pub updated: String,
    /// Free text under the title, Markdown by convention (ADR-0013). Absent
    /// from the file when empty, so a card without one is byte-identical to
    /// what every earlier version wrote.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    /// Free tags (ADR-0054), each once regardless of case; absent when none.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub labels: Vec<String>,
    /// The due date, a calendar day `YYYY-MM-DD` (ADR-0054).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub due: Option<String>,
    /// `high`, `medium` or `low` (ADR-0054). Text, so a step a later version
    /// adds still reads.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub priority: Option<String>,
    /// Who the card is with, a free name (ADR-0054).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub assignee: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deleted: Option<String>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

/// The steps of a card's priority (ADR-0054), highest first.
pub const PRIORITIES: [&str; 3] = ["high", "medium", "low"];

impl Card {
    pub fn is_deleted(&self) -> bool {
        self.deleted.is_some()
    }

    /// Milliseconds of `updated` (0 when unparsable).
    pub fn updated_ms(&self) -> i64 {
        parse_rfc3339_ms(&self.updated).unwrap_or(0)
    }
}

/// A board found in the vault.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BoardRef {
    /// The board's key, see [`validate_slug`].
    pub slug: String,
    pub name: String,
    pub order: Option<String>,
    /// The board folder, vault-relative ([`board_path`]).
    pub path: String,
}

/// The list's order: keyed boards first by key, then the rest by name; the
/// slug breaks a tie, so two devices that chose the same key agree.
fn compare_refs(a: &BoardRef, b: &BoardRef) -> std::cmp::Ordering {
    match (&a.order, &b.order) {
        (Some(x), Some(y)) => x.cmp(y).then_with(|| a.slug.cmp(&b.slug)),
        (Some(_), None) => std::cmp::Ordering::Less,
        (None, Some(_)) => std::cmp::Ordering::Greater,
        (None, None) => a.name.cmp(&b.name).then_with(|| a.slug.cmp(&b.slug)),
    }
}

/// `board.json` with its read-time precondition and raw bytes.
#[derive(Debug, Clone)]
pub struct BoardDoc {
    pub board: Board,
    pub precondition: Precondition,
    pub bytes: Vec<u8>,
}

/// A card file with its read-time precondition.
#[derive(Debug, Clone)]
pub struct CardDoc {
    pub card: Card,
    pub precondition: Precondition,
    pub path: PathBuf,
}

/// Where to place a card within its column.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Position {
    First,
    Last,
    After(String),
}

/// A single replayable field change (§5.3 step 5).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CardChange {
    Title(String),
    /// The empty string clears the field (the key leaves the file).
    Description(String),
    Notes(Vec<String>),
    AddNote(String),
    RemoveNote(String),
    /// Move within or across columns; `None` keeps the current column.
    Move {
        column: Option<String>,
        position: Position,
    },
    /// The labels, trimmed, empty ones left out, each once regardless of case.
    Labels(Vec<String>),
    /// `YYYY-MM-DD`; the empty string clears it.
    Due(String),
    /// `high`, `medium` or `low`; the empty string clears it.
    Priority(String),
    /// The empty string clears it.
    Assignee(String),
    Delete,
    Restore,
}

/// A new card.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NewCard {
    pub title: String,
    /// Column id; the first column when `None`.
    pub column: Option<String>,
    pub notes: Vec<String>,
    pub position: Position,
    /// `None` and `Some("")` both mean no description.
    pub description: Option<String>,
    /// The fields of ADR-0054, checked and tidied as [`CardChange`] does;
    /// empty values mean none.
    pub labels: Vec<String>,
    pub due: Option<String>,
    pub priority: Option<String>,
    pub assignee: Option<String>,
}

/// Outcome of resolving same-card conflict copies (§8.4).
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct ConflictReport {
    /// Card ids that had conflicting siblings and were resolved.
    pub resolved: Vec<String>,
    /// Sibling files with identical bytes, moved to the Trash.
    pub trashed_identical: Vec<String>,
    /// Loser files moved under `conflicts/`.
    pub losers: Vec<String>,
}

/// Serialize with sorted keys, pretty-printed, trailing newline.
pub fn to_json_bytes<T: Serialize>(value: &T) -> CoreResult<Vec<u8>> {
    // serde_json's Map is a BTreeMap without `preserve_order`, so going
    // through `Value` sorts every level.
    let v = serde_json::to_value(value)?;
    let mut s = serde_json::to_string_pretty(&v)?;
    s.push('\n');
    Ok(s.into_bytes())
}

/// A fresh ULID (48-bit timestamp + 80 random bits from `/dev/urandom`).
pub fn new_ulid() -> CoreResult<String> {
    use std::io::Read;
    let ms = crate::util::epoch_ms(std::time::SystemTime::now()) as u64;
    let mut buf = [0u8; 16];
    let mut f =
        std::fs::File::open("/dev/urandom").map_err(|e| CoreError::from_io("/dev/urandom", e))?;
    f.read_exact(&mut buf[6..])
        .map_err(|e| CoreError::from_io("/dev/urandom", e))?;
    let random = u128::from_be_bytes(buf) & ((1u128 << 80) - 1);
    Ok(ulid::Ulid::from_parts(ms, random).to_string())
}

/// Whether `s` is a well-formed ULID (26 Crockford base32 characters).
pub fn is_ulid(s: &str) -> bool {
    ulid::Ulid::from_string(s).is_ok()
}

/// A board's key (ADR-0058): the folder's name for a board directly in
/// `boards/`, as it always was, and the vault-relative folder path for a
/// board anywhere else. `boards/<name>` is the same board as `<name>`. The
/// normalized key, or `InvalidPath`.
pub fn validate_slug(slug: &str) -> CoreResult<String> {
    let s = normalize_rel(slug)?;
    // `Empty` for a hidden one too, as every earlier version said.
    if s.is_empty() || s.split('/').any(is_hidden) {
        return Err(CoreError::InvalidPath {
            path: slug.to_string(),
            reason: crate::error::PathReason::Empty,
        });
    }
    Ok(slug_of(&s))
}

/// The key of the board in the vault-relative folder `rel` (normalized).
pub fn slug_of(rel: &str) -> String {
    match rel.strip_prefix(&format!("{BOARDS_DIR}/")) {
        Some(name) if !name.contains('/') => name.to_string(),
        _ => rel.to_string(),
    }
}

/// The vault-relative folder of the board keyed `slug` (normalized).
pub fn board_path(slug: &str) -> String {
    if slug.contains('/') {
        slug.to_string()
    } else {
        format!("{BOARDS_DIR}/{slug}")
    }
}

fn board_dir(vault: &Path, slug: &str) -> CoreResult<PathBuf> {
    vault_rel(vault, &board_path(&validate_slug(slug)?))
}

fn board_rel(slug: &str, name: &str) -> String {
    format!("{}/{name}", board_path(slug))
}

fn parse_board(bytes: &[u8], path: &Path) -> CoreResult<Board> {
    let board: Board = serde_json::from_slice(bytes)
        .map_err(|e| CoreError::parse(Some(&path.to_string_lossy()), e.to_string()))?;
    if board.format != BOARD_FORMAT {
        return Err(CoreError::parse(
            Some(&path.to_string_lossy()),
            format!("unsupported board format {}", board.format),
        ));
    }
    Ok(board)
}

fn parse_card(bytes: &[u8], path: &Path) -> CoreResult<Card> {
    serde_json::from_slice(bytes)
        .map_err(|e| CoreError::parse(Some(&path.to_string_lossy()), e.to_string()))
}

/// Whether `dir` holds a valid `board.json`.
pub fn is_board_dir(dir: &Path) -> bool {
    let p = dir.join("board.json");
    read_bytes(&p)
        .ok()
        .and_then(|(b, _)| parse_board(&b, &p).ok())
        .is_some()
}

/// Every board of the vault, in the order of the boards view (see
/// [`compare_refs`]): each folder below the top folder that holds a valid
/// `board.json` (ADR-0058). A board's own folder is not searched further; a
/// folder directly in the vault's top folder is never a board, so a key
/// without `/` always means `boards/<key>`. Hidden folders and symlinks are
/// skipped; a folder that cannot be listed (gone mid-sync) is left out.
pub fn list_boards(vault: &Path) -> CoreResult<Vec<BoardRef>> {
    let mut out = Vec::new();
    let mut stack = vec![String::new()];
    while let Some(folder) = stack.pop() {
        let entries = if folder.is_empty() {
            list_dir(vault)?
        } else {
            match list_dir(&vault.join(&folder)) {
                Ok(e) => e,
                Err(_) => continue,
            }
        };
        if folder.contains('/')
            && entries
                .iter()
                .any(|e| e.kind == EntryKind::File && e.name == "board.json")
        {
            let p = vault.join(&folder).join("board.json");
            if let Some(board) = read_bytes(&p)
                .ok()
                .and_then(|(bytes, _)| parse_board(&bytes, &p).ok())
            {
                out.push(BoardRef {
                    slug: slug_of(&folder),
                    name: board.name,
                    order: board.order,
                    path: folder,
                });
                continue;
            }
        }
        for e in entries {
            if e.kind == EntryKind::Dir && !is_hidden(&e.name) {
                stack.push(join_rel(&folder, &e.name));
            }
        }
    }
    out.sort_by(compare_refs);
    Ok(out)
}

/// Where [`move_board_to_folder`] would put the board keyed `slug`: its
/// folder and the folder it would become, both vault-relative, after every
/// check that move makes. The same two when it is already there.
pub fn plan_board_move(vault: &Path, slug: &str, folder: &str) -> CoreResult<(String, String)> {
    let slug = validate_slug(slug)?;
    read_board(vault, &slug)?;
    let from_rel = board_path(&slug);
    let name = from_rel.rsplit('/').next().unwrap_or(&from_rel).to_string();
    let parent = normalize_rel(folder)?;
    let parent = if parent.is_empty() {
        BOARDS_DIR.to_string()
    } else {
        parent
    };
    let refused = |reason| CoreError::InvalidPath {
        path: parent.clone(),
        reason,
    };
    if parent.split('/').any(is_hidden) {
        return Err(refused(crate::error::PathReason::Hidden));
    }
    vault_rel(vault, &parent)?;
    // The board itself, a folder in it, or a folder in another board.
    let mut up = parent.as_str();
    loop {
        if up == from_rel || (up.contains('/') && is_board_dir(&vault.join(up))) {
            return Err(refused(crate::error::PathReason::InBoard));
        }
        match up.rfind('/') {
            Some(i) => up = &up[..i],
            None => break,
        }
    }
    // `boards/` itself may still be missing: the move makes it.
    match stat(&vault.join(&parent)) {
        Ok(st) if st.kind == EntryKind::Dir => {}
        Err(e) if parent == BOARDS_DIR && e.is_not_found() => {}
        _ => return Err(CoreError::NotFound { path: parent }),
    }
    let to_rel = join_rel(&parent, &name);
    if to_rel != from_rel && std::fs::symlink_metadata(vault.join(&to_rel)).is_ok() {
        return Err(CoreError::AlreadyExists { path: to_rel });
    }
    Ok((from_rel, to_rel))
}

/// Move a board's folder, `board.json` and cards with it, into `folder`
/// (ADR-0058), keeping the folder's name; `""` is the tree's top level,
/// `boards/`. Refused into the board itself or into another board, into a
/// folder that is not there (`NotFound`), or where the name is taken
/// (`AlreadyExists`). One `rename`, so a sync client sees a folder move.
/// Returns the board's new key; moving it where it is changes nothing.
pub fn move_board_to_folder(vault: &Path, slug: &str, folder: &str) -> CoreResult<String> {
    let (from_rel, to_rel) = plan_board_move(vault, slug, folder)?;
    if to_rel != from_rel {
        let parent = vault.join(&to_rel);
        if let Some(parent) = parent.parent() {
            std::fs::create_dir_all(parent).map_err(|e| CoreError::from_io(parent, e))?;
        }
        rename_excl(&vault.join(&from_rel), &vault.join(&to_rel)).map_err(|e| match e {
            CoreError::AlreadyExists { .. } => CoreError::AlreadyExists {
                path: to_rel.clone(),
            },
            other => other,
        })?;
    }
    Ok(slug_of(&to_rel))
}

/// Put a board `position` among the vault's boards (ADR-0019): its key is
/// computed between its new neighbours' keys and written to `board.json`
/// under the read-time precondition, replayed once on a conflict. A board
/// without a key that becomes a neighbour is given none — the key is chosen
/// against the keyed boards only, and the unkeyed ones stay after them.
pub fn move_board(vault: &Path, slug: &str, position: &Position) -> CoreResult<Board> {
    let slug = validate_slug(slug)?;
    let keyed: Vec<BoardRef> = list_boards(vault)?
        .into_iter()
        .filter(|b| b.order.is_some() && b.slug != slug)
        .collect();
    let bad = |e: order::OrderError| CoreError::parse(None, e.0);
    fn key(b: &BoardRef) -> Option<&str> {
        b.order.as_deref()
    }
    let order = match position {
        Position::First => order::key_between(None, keyed.first().and_then(key)).map_err(bad)?,
        Position::Last => order::key_between(keyed.last().and_then(key), None).map_err(bad)?,
        Position::After(after) => {
            let after = validate_slug(after)?;
            let Some(i) = keyed.iter().position(|b| b.slug == after) else {
                return Err(CoreError::NotFound {
                    path: board_rel(&after, "board.json#order"),
                });
            };
            let a = key(&keyed[i]);
            let next = keyed[i + 1..]
                .iter()
                .filter_map(key)
                .find(|k| a.is_none_or(|a| *k > a));
            order::key_between(a, next).map_err(bad)?
        }
    };
    for attempt in 0..2 {
        let doc = read_board(vault, &slug)?;
        let mut board = doc.board.clone();
        board.order = Some(order.clone());
        match write_board(vault, &slug, &board, &doc.precondition) {
            Ok(_) => return Ok(board),
            Err(CoreError::Conflict { .. }) if attempt == 0 => continue,
            Err(e) => return Err(e),
        }
    }
    Err(CoreError::internal("move_board: replay exhausted"))
}

/// Read `board.json`.
pub fn read_board(vault: &Path, slug: &str) -> CoreResult<BoardDoc> {
    let p = board_dir(vault, slug)?.join("board.json");
    let (bytes, precondition) = read_bytes(&p)?;
    let board = parse_board(&bytes, &p)?;
    Ok(BoardDoc {
        board,
        precondition,
        bytes,
    })
}

/// Create a board folder with `board.json` (`AlreadyExists` when present).
pub fn create_board(
    vault: &Path,
    slug: &str,
    name: &str,
    columns: Vec<Column>,
) -> CoreResult<Board> {
    // A new board is made in `boards/`; a folder elsewhere is reached by
    // moving it there (ADR-0058).
    if validate_slug(slug)?.contains('/') {
        return Err(CoreError::InvalidPath {
            path: slug.to_string(),
            reason: crate::error::PathReason::Empty,
        });
    }
    let dir = board_dir(vault, slug)?;
    let board = Board {
        format: BOARD_FORMAT,
        name: name.to_string(),
        columns,
        updated: now_rfc3339_ms(),
        order: None,
        view: None,
        extra: BTreeMap::new(),
    };
    std::fs::create_dir_all(dir.join("cards")).map_err(|e| CoreError::from_io(&dir, e))?;
    create_atomic(&dir.join("board.json"), &to_json_bytes(&board)?)?;
    Ok(board)
}

/// Write `board.json` under `expected`, bumping `updated`.
pub fn write_board(
    vault: &Path,
    slug: &str,
    board: &Board,
    expected: &Precondition,
) -> CoreResult<Precondition> {
    let p = board_dir(vault, slug)?.join("board.json");
    let mut b = board.clone();
    b.updated = now_rfc3339_ms();
    write_atomic(&p, &to_json_bytes(&b)?, Some(expected))
}

/// Replace the column list (re-read and replayed on a precondition conflict).
pub fn set_columns(vault: &Path, slug: &str, columns: Vec<Column>) -> CoreResult<Board> {
    for attempt in 0..3 {
        let doc = read_board(vault, slug)?;
        let mut board = doc.board;
        board.columns = columns.clone();
        board.updated = now_rfc3339_ms();
        let p = board_dir(vault, slug)?.join("board.json");
        match write_atomic(&p, &to_json_bytes(&board)?, Some(&doc.precondition)) {
            Ok(_) => return Ok(board),
            Err(CoreError::Conflict { .. }) if attempt < 2 => continue,
            Err(e) => return Err(e),
        }
    }
    Err(CoreError::internal("set_columns: replay exhausted"))
}

/// Change the board's view in the boards view (ADR-0054), re-read and
/// replayed on a precondition conflict like `set_columns`; `change` sees the
/// view as it is on disk, keys it does not know included. A view back at
/// its defaults leaves the file without `view`.
pub fn set_view(vault: &Path, slug: &str, change: impl Fn(&mut BoardView)) -> CoreResult<Board> {
    for attempt in 0..3 {
        let doc = read_board(vault, slug)?;
        let mut board = doc.board;
        let mut view = board.view.take().unwrap_or_default();
        change(&mut view);
        board.view = (!view.is_default()).then_some(view);
        board.updated = now_rfc3339_ms();
        let p = board_dir(vault, slug)?.join("board.json");
        match write_atomic(&p, &to_json_bytes(&board)?, Some(&doc.precondition)) {
            Ok(_) => return Ok(board),
            Err(CoreError::Conflict { .. }) if attempt < 2 => continue,
            Err(e) => return Err(e),
        }
    }
    Err(CoreError::internal("set_view: replay exhausted"))
}

fn cards_dir(vault: &Path, slug: &str) -> CoreResult<PathBuf> {
    Ok(board_dir(vault, slug)?.join("cards"))
}

fn card_path(vault: &Path, slug: &str, id: &str) -> CoreResult<PathBuf> {
    if !is_ulid(id) {
        return Err(CoreError::NotFound {
            path: board_rel(slug, &format!("cards/{id}.json")),
        });
    }
    Ok(cards_dir(vault, slug)?.join(format!("{id}.json")))
}

/// All canonical card files (`cards/<ULID>.json`, tombstones included),
/// sorted by `(column, order, id)`. A card file that is cloud-only or does
/// not parse is an error; see [`list_cards_lenient`] for vault-wide passes.
pub fn list_cards(vault: &Path, slug: &str) -> CoreResult<Vec<CardDoc>> {
    Ok(collect_cards(vault, slug, false)?.0)
}

/// Like [`list_cards`] but tolerant, for vault-wide passes (relink, migrate)
/// that must not fail on one unreadable file: cloud-only card files are
/// returned as file names in the second tuple element and never read
/// (rule 7), and files that do not parse are skipped.
pub fn list_cards_lenient(vault: &Path, slug: &str) -> CoreResult<CardScan> {
    collect_cards(vault, slug, true)
}

/// Returns the readable cards, the card files that are online only, and the
/// card files that could not be used at all — a name that is not a bare ULID
/// (which is what a vendor conflict copy looks like) or a body that does not
/// parse. The third list exists because dropping those silently left the app
/// blind twice over: the card is missing from the board and nothing says why.
type CardScan = (Vec<CardDoc>, Vec<String>, Vec<String>);

fn collect_cards(vault: &Path, slug: &str, lenient: bool) -> CoreResult<CardScan> {
    let dir = cards_dir(vault, slug)?;
    let entries = match list_dir(&dir) {
        Ok(e) => e,
        Err(e) if e.is_not_found() => return Ok((Vec::new(), Vec::new(), Vec::new())),
        Err(e) => return Err(e),
    };
    let mut out = Vec::new();
    let mut cloud_only = Vec::new();
    let mut unreadable = Vec::new();
    for e in entries {
        if e.kind != EntryKind::File || is_hidden(&e.name) {
            continue;
        }
        let Some(stem) = e.name.strip_suffix(".json") else {
            continue;
        };
        if !is_ulid(stem) {
            // A vendor conflict copy lands here as `<ULID> (1).json` or
            // `<ULID> 2.json`. Dropping it silently made the app blind twice
            // over: the card is not on the board and nothing says why.
            // `resolve_card_conflicts` groups by the *parsed* id and can deal
            // with it, so report the name instead of swallowing it.
            unreadable.push(e.name.clone());
            continue;
        }
        if lenient && e.cloud_only {
            cloud_only.push(e.name.clone());
            continue;
        }
        let p = dir.join(&e.name);
        let (bytes, precondition) = match read_bytes(&p) {
            Ok(v) => v,
            Err(CoreError::CloudOnly { .. }) if lenient => {
                cloud_only.push(e.name.clone());
                continue;
            }
            Err(CoreError::NotFound { .. }) if lenient => continue,
            Err(e) => return Err(e),
        };
        let card = match parse_card(&bytes, &p) {
            Ok(c) => c,
            Err(_) if lenient => {
                unreadable.push(e.name.clone());
                continue;
            }
            Err(e) => return Err(e),
        };
        out.push(CardDoc {
            card,
            precondition,
            path: p,
        });
    }
    out.sort_by(|a, b| {
        (&a.card.column, &a.card.order, &a.card.id).cmp(&(
            &b.card.column,
            &b.card.order,
            &b.card.id,
        ))
    });
    Ok((out, cloud_only, unreadable))
}

/// Read one card.
pub fn read_card(vault: &Path, slug: &str, id: &str) -> CoreResult<CardDoc> {
    let p = card_path(vault, slug, id)?;
    let (bytes, precondition) = read_bytes(&p)?;
    let card = parse_card(&bytes, &p)?;
    Ok(CardDoc {
        card,
        precondition,
        path: p,
    })
}

/// Compute the order key for `position` inside `column`, ignoring `skip`.
fn order_for(
    cards: &[CardDoc],
    column: &str,
    position: &Position,
    skip: Option<&str>,
) -> CoreResult<String> {
    let mut live: Vec<&Card> = cards
        .iter()
        .map(|d| &d.card)
        .filter(|c| c.column == column && !c.is_deleted() && Some(c.id.as_str()) != skip)
        .collect();
    live.sort_by(|a, b| (&a.order, &a.id).cmp(&(&b.order, &b.id)));
    let bad = |e: order::OrderError| CoreError::parse(None, e.0);
    match position {
        Position::First => {
            order::key_between(None, live.first().map(|c| c.order.as_str())).map_err(bad)
        }
        Position::Last => {
            order::key_between(live.last().map(|c| c.order.as_str()), None).map_err(bad)
        }
        Position::After(id) => {
            let Some(i) = live.iter().position(|c| &c.id == id) else {
                return Err(CoreError::NotFound {
                    path: format!("cards/{id}.json"),
                });
            };
            let a = live[i].order.as_str();
            let next = live[i + 1..]
                .iter()
                .map(|c| c.order.as_str())
                .find(|k| *k > a);
            order::key_between(Some(a), next).map_err(bad)
        }
    }
}

/// Add a card. The column must exist (`NotFound` otherwise); the id is a
/// fresh ULID; the file is created with `RENAME_EXCL`.
pub fn add_card(vault: &Path, slug: &str, new: NewCard) -> CoreResult<Card> {
    let board = read_board(vault, slug)?.board;
    let column = match new.column {
        Some(c) => c,
        None => board
            .columns
            .first()
            .map(|c| c.id.clone())
            .ok_or_else(|| CoreError::NotFound {
                path: board_rel(slug, "board.json#columns"),
            })?,
    };
    if !board.columns.iter().any(|c| c.id == column) {
        return Err(CoreError::NotFound {
            path: board_rel(slug, &format!("board.json#columns/{column}")),
        });
    }
    let cards = list_cards(vault, slug)?;
    let order = order_for(&cards, &column, &new.position, None)?;
    let now = now_rfc3339_ms();
    let mut card = Card {
        id: new_ulid()?,
        title: new.title,
        column,
        order,
        notes: new.notes.into_iter().map(|n| nfc(&n)).collect(),
        created: now.clone(),
        updated: now,
        description: new.description.filter(|d| !d.is_empty()),
        labels: Vec::new(),
        due: None,
        priority: None,
        assignee: None,
        deleted: None,
        extra: BTreeMap::new(),
    };
    // The fields go through the same checks as a later change of them.
    for change in [
        CardChange::Labels(new.labels),
        CardChange::Due(new.due.unwrap_or_default()),
        CardChange::Priority(new.priority.unwrap_or_default()),
        CardChange::Assignee(new.assignee.unwrap_or_default()),
    ] {
        apply_change(&mut card, &change, &[])?;
    }
    let p = card_path(vault, slug, &card.id)?;
    create_atomic(&p, &to_json_bytes(&card)?)?;
    purge_tombstones(vault, slug, &cards)?;
    Ok(card)
}

fn apply_change(card: &mut Card, change: &CardChange, cards: &[CardDoc]) -> CoreResult<()> {
    match change {
        CardChange::Title(t) => card.title = t.clone(),
        CardChange::Description(d) => {
            card.description = if d.is_empty() { None } else { Some(d.clone()) }
        }
        CardChange::Notes(n) => card.notes = n.iter().map(|x| nfc(x)).collect(),
        CardChange::AddNote(n) => {
            let n = nfc(n);
            if !card.notes.iter().any(|x| fold(x) == fold(&n)) {
                card.notes.push(n);
            }
        }
        CardChange::RemoveNote(n) => {
            let key = fold(n);
            card.notes.retain(|x| fold(x) != key);
        }
        CardChange::Move { column, position } => {
            let column = column.clone().unwrap_or_else(|| card.column.clone());
            card.order = order_for(cards, &column, position, Some(&card.id))?;
            card.column = column;
        }
        CardChange::Labels(labels) => {
            let mut kept: Vec<String> = Vec::new();
            for label in labels.iter().map(|l| nfc(l.trim())) {
                if !label.is_empty() && !kept.iter().any(|k| fold(k) == fold(&label)) {
                    kept.push(label);
                }
            }
            card.labels = kept;
        }
        CardChange::Due(d) => {
            let d = d.trim();
            if !d.is_empty() && !is_iso_day(d) {
                return Err(CoreError::Parse {
                    path: None,
                    detail: format!("due must be a day YYYY-MM-DD: {d}"),
                });
            }
            card.due = (!d.is_empty()).then(|| d.to_string());
        }
        CardChange::Priority(p) => {
            if !p.is_empty() && !PRIORITIES.contains(&p.as_str()) {
                return Err(CoreError::Parse {
                    path: None,
                    detail: format!("priority must be high, medium or low: {p}"),
                });
            }
            card.priority = (!p.is_empty()).then(|| p.clone());
        }
        CardChange::Assignee(a) => {
            let a = nfc(a.trim());
            card.assignee = (!a.is_empty()).then_some(a);
        }
        CardChange::Delete => card.deleted = Some(now_rfc3339_ms()),
        CardChange::Restore => card.deleted = None,
    }
    Ok(())
}

/// Apply one field-level change: read → apply → write under the read-time
/// precondition; on `Conflict` re-read and replay (up to three times).
/// `expected_updated` (CLI `--if-updated`) must equal the card's current
/// `updated` or the change is refused with `Conflict`. Bumps `updated`.
pub fn update_card(
    vault: &Path,
    slug: &str,
    id: &str,
    change: &CardChange,
    expected_updated: Option<&str>,
) -> CoreResult<Card> {
    for attempt in 0..3 {
        let doc = read_card(vault, slug, id)?;
        if let Some(exp) = expected_updated {
            if exp != doc.card.updated {
                return Err(CoreError::Conflict {
                    path: board_rel(slug, &format!("cards/{id}.json")),
                    expected: None,
                    actual: Some(doc.precondition),
                });
            }
        }
        let cards = if matches!(change, CardChange::Move { .. }) {
            list_cards(vault, slug)?
        } else {
            Vec::new()
        };
        if let CardChange::Move {
            column: Some(c), ..
        } = change
        {
            let board = read_board(vault, slug)?.board;
            if !board.columns.iter().any(|col| &col.id == c) {
                return Err(CoreError::NotFound {
                    path: board_rel(slug, &format!("board.json#columns/{c}")),
                });
            }
        }
        let mut card = doc.card;
        apply_change(&mut card, change, &cards)?;
        card.updated = now_rfc3339_ms();
        match write_atomic(&doc.path, &to_json_bytes(&card)?, Some(&doc.precondition)) {
            Ok(_) => {
                purge_tombstones(vault, slug, &cards)?;
                return Ok(card);
            }
            Err(CoreError::Conflict { .. }) if attempt < 2 => continue,
            Err(e) => return Err(e),
        }
    }
    Err(CoreError::internal("update_card: replay exhausted"))
}

/// Tombstone a card (`deleted` timestamp).
pub fn remove_card(vault: &Path, slug: &str, id: &str) -> CoreResult<Card> {
    update_card(vault, slug, id, &CardChange::Delete, None)
}

/// Move a card to another board (ADR-0019): the same id, title, notes and
/// description land last in the target's first column as a new file
/// (`RENAME_EXCL`, so a copy already there is an error, not a clobber), and
/// the source is tombstoned like a deletion — the sync-safe way to make a
/// file vanish (ADR-0006). `created` is kept, `updated` is now.
pub fn move_card_to_board(vault: &Path, from: &str, id: &str, to: &str) -> CoreResult<Card> {
    let from = validate_slug(from)?;
    let to = validate_slug(to)?;
    if from == to {
        return Ok(read_card(vault, &from, id)?.card);
    }
    let doc = read_card(vault, &from, id)?;
    let target = read_board(vault, &to)?.board;
    let column = target
        .columns
        .first()
        .map(|c| c.id.clone())
        .ok_or_else(|| CoreError::NotFound {
            path: board_rel(&to, "board.json#columns"),
        })?;
    let cards = list_cards(vault, &to)?;
    let mut card = doc.card;
    card.order = order_for(&cards, &column, &Position::Last, None)?;
    card.column = column;
    card.deleted = None;
    card.updated = now_rfc3339_ms();
    create_atomic(&card_path(vault, &to, id)?, &to_json_bytes(&card)?)?;
    remove_card(vault, &from, id)?;
    purge_tombstones(vault, &to, &cards)?;
    Ok(card)
}

/// Drop tombstones older than 30 days. Called on every write of a board's
/// card set (no timer, no startup sweep). `known` may be a pre-read list.
pub fn purge_tombstones(vault: &Path, slug: &str, known: &[CardDoc]) -> CoreResult<Vec<String>> {
    let now = crate::util::epoch_ms(std::time::SystemTime::now());
    let owned;
    let cards: &[CardDoc] = if known.is_empty() {
        owned = list_cards(vault, slug)?;
        &owned
    } else {
        known
    };
    let mut purged = Vec::new();
    for d in cards {
        let Some(deleted) = &d.card.deleted else {
            continue;
        };
        let Some(ms) = parse_rfc3339_ms(deleted) else {
            continue;
        };
        if now - ms > TOMBSTONE_MAX_AGE_MS {
            match std::fs::remove_file(&d.path) {
                Ok(()) => purged.push(d.card.id.clone()),
                Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
                Err(e) => return Err(CoreError::from_io(&d.path, e)),
            }
        }
    }
    Ok(purged)
}

/// Cards (across all boards) that reference `note_path` in `notes[]`.
pub fn cards_linking(vault: &Path, note_path: &str) -> CoreResult<Vec<(BoardRef, Card)>> {
    let key = fold(note_path);
    let mut out = Vec::new();
    for b in list_boards(vault)? {
        for d in list_cards(vault, &b.slug)? {
            if !d.card.is_deleted() && d.card.notes.iter().any(|n| fold(n) == key) {
                out.push((b.clone(), d.card));
            }
        }
    }
    Ok(out)
}

fn conflicts_name(id: &str, updated: &str) -> String {
    let stamp: String = updated
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect();
    format!("{id}-{stamp}.json")
}

fn move_to_conflicts(board: &Path, file: &Path, id: &str, updated: &str) -> CoreResult<String> {
    let dir = board.join("conflicts");
    std::fs::create_dir_all(&dir).map_err(|e| CoreError::from_io(&dir, e))?;
    let base = conflicts_name(id, updated);
    let mut target = dir.join(&base);
    let mut n = 2;
    loop {
        match rename_excl(file, &target) {
            Ok(()) => {
                return Ok(format!(
                    "conflicts/{}",
                    target.file_name().unwrap().to_string_lossy()
                ))
            }
            Err(CoreError::AlreadyExists { .. }) if n < 100 => {
                target = dir.join(base.replace(".json", &format!("-{n}.json")));
                n += 1;
            }
            Err(e) => return Err(e),
        }
    }
}

/// Resolve same-card conflict copies in `cards/` (§8.4): any file whose
/// parsed `id` equals another file's id. Identical siblings are trashed;
/// otherwise the newest `updated` wins (tie: bytewise larger content), the
/// winner's bytes land verbatim at `cards/<id>.json` (`updated` untouched),
/// and losers move to `conflicts/<id>-<updated>.json` with `RENAME_EXCL`.
///
/// The files are read first and moved after, and nothing keeps other writers
/// out in between — a relink, the CLI, the sync client. A file that changed
/// since it was read would be moved on stale knowledge (a just-written card
/// parked as the "older" one), so a group is moved only while every file in
/// it still matches its read-time `Precondition`, and a group that changed is
/// read again on the next pass, three passes at most, the way `update_card`
/// replays. A group still changing after that is left for the next call. The
/// gap between the stat and the move itself stays; closing it would take an
/// atomic swap, which the plan does not have.
pub fn resolve_card_conflicts(vault: &Path, slug: &str) -> CoreResult<ConflictReport> {
    let mut report = ConflictReport::default();
    for _attempt in 0..3 {
        if !resolve_cards_once(vault, slug, &mut report)? {
            break;
        }
    }
    Ok(report)
}

/// One card file as the resolver read it: path, verbatim bytes, the parsed
/// card, and what was read, so the move can tell whether it still holds.
type ReadCard = (PathBuf, Vec<u8>, Card, Precondition);

/// True while `path` is still exactly what was read: same size and mtime by
/// `lstat`, nothing read. A file that is gone counts as changed.
fn unchanged(path: &Path, pre: &Precondition) -> bool {
    matches!(stat(path), Ok(st) if st.size == pre.size && st.mtime_ns == pre.mtime_ns)
}

/// One pass of [`resolve_card_conflicts`]. Returns `true` when a group was
/// left alone because one of its files changed between the read and the move,
/// so another pass should look.
fn resolve_cards_once(vault: &Path, slug: &str, report: &mut ConflictReport) -> CoreResult<bool> {
    let board = board_dir(vault, slug)?;
    let dir = board.join("cards");
    let entries = match list_dir(&dir) {
        Ok(e) => e,
        Err(e) if e.is_not_found() => return Ok(false),
        Err(e) => return Err(e),
    };
    let mut groups: BTreeMap<String, Vec<ReadCard>> = BTreeMap::new();
    for e in &entries {
        if e.kind != EntryKind::File || is_hidden(&e.name) || !e.name.ends_with(".json") {
            continue;
        }
        // Rule 7: a cloud-only sibling is never downloaded to be compared, the
        // same as `collect_cards`. It stays where it is, unresolved, until it
        // has been materialized by something else.
        if e.cloud_only {
            continue;
        }
        let p = dir.join(&e.name);
        let Ok((bytes, pre)) = read_bytes(&p) else {
            continue;
        };
        let Ok(card) = parse_card(&bytes, &p) else {
            continue;
        };
        if !is_ulid(&card.id) {
            continue;
        }
        groups
            .entry(card.id.clone())
            .or_default()
            .push((p, bytes, card, pre));
    }
    let mut changed = false;
    for (id, mut files) in groups {
        if files.len() < 2 {
            continue;
        }
        let canonical = dir.join(format!("{id}.json"));
        // The canonical file is on disk but was not read, so it is cloud-only:
        // its `updated` is unknown and `RENAME_EXCL` onto it would fail after
        // the losers were already parked. Leave the whole group alone.
        let canonical_name = format!("{id}.json");
        if !files.iter().any(|f| f.0 == canonical)
            && entries.iter().any(|e| e.name == canonical_name)
        {
            continue;
        }
        // Somebody wrote one of these since they were read: the winner was
        // decided on stale bytes. Look again instead of moving.
        if !files.iter().all(|f| unchanged(&f.0, &f.3)) {
            changed = true;
            continue;
        }
        // Winner: max (updated_ms, bytes).
        files.sort_by(|a, b| (a.2.updated_ms(), &a.1).cmp(&(b.2.updated_ms(), &b.1)));
        let (win_path, win_bytes, _, _) = files.pop().unwrap();
        for (path, bytes, card, _) in files {
            if bytes == win_bytes {
                trash(&path)?;
                report.trashed_identical.push(rel_name(&path));
            } else {
                let moved = move_to_conflicts(&board, &path, &id, &card.updated)?;
                report.losers.push(moved);
            }
        }
        if win_path != canonical {
            rename_excl(&win_path, &canonical)?;
        }
        report.resolved.push(id);
    }
    Ok(changed)
}

/// Resolve `board.json` conflict copies (`board-<host>.json`, `board (1).json`)
/// with the same rule; columns present in either version are unioned so no
/// card is orphaned (`updated` stays the winner's).
pub fn resolve_board_conflicts(vault: &Path, slug: &str) -> CoreResult<ConflictReport> {
    let _guard = MaterializeOff::new()?;
    let board = board_dir(vault, slug)?;
    let mut report = ConflictReport::default();
    let entries = list_dir(&board)?;
    let names: Vec<&str> = entries.iter().map(|e| e.name.as_str()).collect();
    let mut candidates: Vec<(PathBuf, Vec<u8>, Board)> = Vec::new();
    for e in &entries {
        if e.kind != EntryKind::File || is_hidden(&e.name) || e.name == "board.json" {
            continue;
        }
        // Rule 7: a cloud-only conflict sibling is never downloaded to be compared.
        if e.cloud_only {
            continue;
        }
        let Some((orig, _)) = conflict_copy_candidate(
            &e.name,
            |n| names.contains(&n),
            Some(&crate::util::hostname()),
        ) else {
            continue;
        };
        if orig != "board.json" {
            continue;
        }
        let p = board.join(&e.name);
        let Ok((bytes, _)) = read_bytes(&p) else {
            continue;
        };
        let Ok(b) = parse_board(&bytes, &p) else {
            continue;
        };
        candidates.push((p, bytes, b));
    }
    if candidates.is_empty() {
        return Ok(report);
    }
    let canonical = board.join("board.json");
    let (c_bytes, c_pre) = read_bytes(&canonical)?;
    let c_board = parse_board(&c_bytes, &canonical)?;
    candidates.push((canonical.clone(), c_bytes, c_board));
    let ms = |b: &Board| parse_rfc3339_ms(&b.updated).unwrap_or(0);
    candidates.sort_by(|a, b| (ms(&a.2), &a.1).cmp(&(ms(&b.2), &b.1)));
    let (win_path, win_bytes, mut winner) = candidates.pop().unwrap();
    let mut added = false;
    for (path, bytes, loser) in candidates {
        if bytes == win_bytes {
            if path != canonical {
                trash(&path)?;
                report.trashed_identical.push(rel_name(&path));
            }
            continue;
        }
        for col in loser.columns {
            if !winner.columns.iter().any(|c| c.id == col.id) {
                winner.columns.push(col);
                added = true;
            }
        }
        if path != canonical {
            let moved = move_to_conflicts(&board, &path, "board", &loser.updated)?;
            report.losers.push(moved);
        }
    }
    if win_path == canonical {
        if added {
            write_atomic(&canonical, &to_json_bytes(&winner)?, Some(&c_pre))?;
        }
    } else {
        // The canonical file is a loser: park it, then promote the winner.
        let c_board = parse_board(&read_bytes(&canonical)?.0, &canonical)?;
        let moved = move_to_conflicts(&board, &canonical, "board", &c_board.updated)?;
        report.losers.push(moved);
        if added {
            create_atomic(&canonical, &to_json_bytes(&winner)?)?;
            trash(&win_path)?;
        } else {
            rename_excl(&win_path, &canonical)?;
        }
    }
    report.resolved.push("board".to_string());
    Ok(report)
}

fn rel_name(p: &Path) -> String {
    p.file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn vault() -> tempfile::TempDir {
        let t = tempfile::tempdir().unwrap();
        create_board(
            t.path(),
            "atlas",
            "Atlas",
            vec![
                Column {
                    id: "todo".into(),
                    name: "To Do".into(),
                },
                Column {
                    id: "doing".into(),
                    name: "Doing".into(),
                },
                Column {
                    id: "done".into(),
                    name: "Done".into(),
                },
            ],
        )
        .unwrap();
        t
    }

    fn add(v: &Path, title: &str, column: Option<&str>, position: Position) -> Card {
        add_card(
            v,
            "atlas",
            NewCard {
                title: title.into(),
                column: column.map(str::to_string),
                notes: vec![],
                position,
                description: None,
                labels: vec![],
                due: None,
                priority: None,
                assignee: None,
            },
        )
        .unwrap()
    }

    #[test]
    fn board_json_is_sorted_pretty_with_trailing_newline_and_roundtrips_extra() {
        let t = vault();
        let raw = std::fs::read_to_string(t.path().join("boards/atlas/board.json")).unwrap();
        assert!(raw.ends_with("}\n"));
        // Two-space indent = a top-level key; nested column keys sit deeper.
        let keys: Vec<&str> = raw
            .lines()
            .filter_map(|l| l.strip_prefix("  \""))
            .map(|l| l.split('"').next().unwrap())
            .collect();
        assert_eq!(
            keys,
            vec!["columns", "format", "name", "updated"],
            "keys are sorted"
        );
        assert!(raw.contains("  \"name\": \"Atlas\""));
        // Unknown keys survive a read → write cycle.
        let with_extra = raw.replace(
            "\"format\": 1,",
            "\"format\": 1,\n  \"future\": {\"x\": [1, 2]},",
        );
        std::fs::write(t.path().join("boards/atlas/board.json"), &with_extra).unwrap();
        let doc = read_board(t.path(), "atlas").unwrap();
        assert_eq!(doc.board.extra.get("future").unwrap()["x"][1], 2);
        write_board(t.path(), "atlas", &doc.board, &doc.precondition).unwrap();
        let again = std::fs::read_to_string(t.path().join("boards/atlas/board.json")).unwrap();
        assert!(again.contains("\"future\""));
        assert_eq!(
            list_boards(t.path()).unwrap(),
            vec![BoardRef {
                slug: "atlas".into(),
                name: "Atlas".into(),
                order: None,
                path: "boards/atlas".into(),
            }]
        );
        assert!(matches!(
            create_board(t.path(), "atlas", "Dup", vec![]),
            Err(CoreError::AlreadyExists { .. })
        ));
    }

    #[test]
    fn a_board_is_a_folder_with_a_valid_board_json() {
        let t = vault();
        std::fs::create_dir_all(t.path().join("boards/notes-only")).unwrap();
        std::fs::write(t.path().join("boards/notes-only/x.md"), "# note").unwrap();
        std::fs::create_dir_all(t.path().join("boards/broken")).unwrap();
        std::fs::write(t.path().join("boards/broken/board.json"), "{not json").unwrap();
        std::fs::create_dir_all(t.path().join("boards/wrong-format")).unwrap();
        std::fs::write(
            t.path().join("boards/wrong-format/board.json"),
            r#"{"format":2,"name":"x","columns":[],"updated":""}"#,
        )
        .unwrap();
        let slugs: Vec<String> = list_boards(t.path())
            .unwrap()
            .into_iter()
            .map(|b| b.slug)
            .collect();
        assert_eq!(slugs, vec!["atlas"]);
        assert!(!is_board_dir(&t.path().join("boards/notes-only")));
        assert!(is_board_dir(&t.path().join("boards/atlas")));
        assert!(list_boards(tempfile::tempdir().unwrap().path())
            .unwrap()
            .is_empty());
    }

    // ADR-0058: a board is a folder with a valid `board.json` anywhere below
    // the vault's top folder; its key is its name in `boards/`, its path
    // elsewhere.
    #[test]
    fn boards_are_found_in_any_folder_below_the_top_one() {
        let t = vault();
        let v = t.path();
        create_board(v, "plan", "Plan", vec![]).unwrap();
        let moved = move_board_to_folder(v, "plan", "").unwrap();
        assert_eq!(moved, "plan");
        std::fs::create_dir_all(v.join("Projekte/Kunde")).unwrap();
        assert_eq!(
            move_board_to_folder(v, "plan", "Projekte/Kunde").unwrap(),
            "Projekte/Kunde/plan"
        );
        assert!(v.join("Projekte/Kunde/plan/board.json").is_file());
        assert!(v.join("Projekte/Kunde/plan/cards").is_dir());
        assert!(!v.join("boards/plan").exists());
        // Not a board: a folder in the top folder, a hidden one, a board's own
        // `cards/`, and a folder deep in `boards/` is a path again.
        std::fs::create_dir_all(v.join("Top")).unwrap();
        std::fs::copy(v.join("boards/atlas/board.json"), v.join("Top/board.json")).unwrap();
        std::fs::create_dir_all(v.join(".hidden/x")).unwrap();
        std::fs::copy(
            v.join("boards/atlas/board.json"),
            v.join(".hidden/x/board.json"),
        )
        .unwrap();
        std::fs::create_dir_all(v.join("boards/atlas/cards/inner")).unwrap();
        std::fs::copy(
            v.join("boards/atlas/board.json"),
            v.join("boards/atlas/cards/inner/board.json"),
        )
        .unwrap();
        std::fs::create_dir_all(v.join("boards/group/deep")).unwrap();
        std::fs::copy(
            v.join("boards/atlas/board.json"),
            v.join("boards/group/deep/board.json"),
        )
        .unwrap();
        let refs = list_boards(v).unwrap();
        let keys: Vec<(&str, &str)> = refs
            .iter()
            .map(|b| (b.slug.as_str(), b.path.as_str()))
            .collect();
        assert_eq!(
            keys,
            vec![
                ("atlas", "boards/atlas"),
                ("boards/group/deep", "boards/group/deep"),
                ("Projekte/Kunde/plan", "Projekte/Kunde/plan")
            ]
        );
        // Every key form reads the same board.
        assert_eq!(validate_slug("boards/atlas").unwrap(), "atlas");
        assert_eq!(
            validate_slug("Projekte/Kunde/plan/").unwrap(),
            "Projekte/Kunde/plan"
        );
        assert_eq!(
            read_board(v, "Projekte/Kunde/plan").unwrap().board.name,
            "Plan"
        );
        assert!(matches!(
            validate_slug("a/.x"),
            Err(CoreError::InvalidPath { .. })
        ));
        // A new board is made in `boards/` only.
        assert!(matches!(
            create_board(v, "Projekte/neu", "Neu", vec![]),
            Err(CoreError::InvalidPath { .. })
        ));
        // Back to the top level.
        assert_eq!(
            move_board_to_folder(v, "Projekte/Kunde/plan", "boards").unwrap(),
            "plan"
        );
    }

    #[test]
    fn a_board_moves_only_where_its_folder_can_go() {
        let t = vault();
        let v = t.path();
        std::fs::create_dir_all(v.join("Projekte/plan")).unwrap();
        let in_board = |r: CoreResult<String>| {
            matches!(
                r,
                Err(CoreError::InvalidPath {
                    reason: crate::error::PathReason::InBoard,
                    ..
                })
            )
        };
        // Into itself, into a folder in it, into another board.
        assert!(in_board(move_board_to_folder(v, "atlas", "boards/atlas")));
        assert!(in_board(move_board_to_folder(
            v,
            "atlas",
            "boards/atlas/cards"
        )));
        std::fs::create_dir_all(v.join("boards/zweit/sub")).unwrap();
        create_board(v, "zweit", "Zweit", vec![]).unwrap();
        assert!(in_board(move_board_to_folder(
            v,
            "atlas",
            "boards/zweit/sub"
        )));
        // A name that is taken, a folder that is not there, a hidden one.
        std::fs::create_dir_all(v.join("Projekte/atlas")).unwrap();
        assert!(matches!(
            move_board_to_folder(v, "atlas", "Projekte"),
            Err(CoreError::AlreadyExists { path }) if path == "Projekte/atlas"
        ));
        assert!(matches!(
            move_board_to_folder(v, "atlas", "Nirgends"),
            Err(CoreError::NotFound { .. })
        ));
        assert!(matches!(
            move_board_to_folder(v, "atlas", ".git"),
            Err(CoreError::InvalidPath { .. })
        ));
        assert!(matches!(
            move_board_to_folder(v, "fehlt", "Projekte"),
            Err(CoreError::NotFound { .. })
        ));
        // Nothing moved on the way.
        assert!(v.join("boards/atlas/board.json").is_file());
    }

    #[test]
    fn cards_are_ulid_files_with_fractional_order() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let b = add(t.path(), "B", None, Position::Last);
        let c = add(t.path(), "C", None, Position::First);
        let d = add(t.path(), "D", Some("todo"), Position::After(a.id.clone()));
        assert!(is_ulid(&a.id));
        assert_eq!(a.column, "todo");
        assert_eq!(a.order, "a0");
        assert_eq!(b.order, "a1");
        assert_eq!(c.order, "Zz");
        assert_eq!(d.order, "a0V");
        let raw =
            std::fs::read_to_string(t.path().join(format!("boards/atlas/cards/{}.json", a.id)))
                .unwrap();
        assert!(raw.starts_with("{\n  \"column\": \"todo\",\n  \"created\":"));
        assert!(raw.ends_with("}\n"));
        assert!(!raw.contains("deleted"));
        let titles: Vec<String> = list_cards(t.path(), "atlas")
            .unwrap()
            .into_iter()
            .map(|d| d.card.title)
            .collect();
        assert_eq!(titles, vec!["C", "A", "D", "B"]);
        assert!(matches!(
            add_card(
                t.path(),
                "atlas",
                NewCard {
                    title: "E".into(),
                    column: Some("nope".into()),
                    notes: vec![],
                    position: Position::Last,
                    description: None,
                    labels: Vec::new(),
                    due: None,
                    priority: None,
                    assignee: None,
                }
            ),
            Err(CoreError::NotFound { .. })
        ));
    }

    #[test]
    fn update_card_applies_field_changes_and_replays_on_conflict() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let b = add(t.path(), "B", None, Position::Last);
        let moved = update_card(
            t.path(),
            "atlas",
            &a.id,
            &CardChange::Move {
                column: Some("doing".into()),
                position: Position::Last,
            },
            None,
        )
        .unwrap();
        assert_eq!(moved.column, "doing");
        assert_eq!(moved.order, "a0");
        assert!(moved.updated >= a.updated);
        let titled = update_card(
            t.path(),
            "atlas",
            &b.id,
            &CardChange::Title("B2".into()),
            Some(&b.updated),
        )
        .unwrap();
        assert_eq!(titled.title, "B2");
        // Stale --if-updated is refused.
        assert!(matches!(
            update_card(
                t.path(),
                "atlas",
                &b.id,
                &CardChange::Title("B3".into()),
                Some(&b.updated)
            ),
            Err(CoreError::Conflict { .. })
        ));
        let noted = update_card(
            t.path(),
            "atlas",
            &b.id,
            &CardChange::AddNote("projects/Atlas Overview.md".into()),
            None,
        )
        .unwrap();
        assert_eq!(noted.notes, vec!["projects/Atlas Overview.md"]);
        let same = update_card(
            t.path(),
            "atlas",
            &b.id,
            &CardChange::AddNote("Projects/atlas overview.md".into()),
            None,
        )
        .unwrap();
        assert_eq!(same.notes.len(), 1);
        let linking = cards_linking(t.path(), "projects/atlas overview.md").unwrap();
        assert_eq!(linking.len(), 1);
        assert_eq!(linking[0].1.id, b.id);
        let removed = update_card(
            t.path(),
            "atlas",
            &b.id,
            &CardChange::RemoveNote("projects/Atlas Overview.md".into()),
            None,
        )
        .unwrap();
        assert!(removed.notes.is_empty());
        // Move after A in doing, then back to first in todo.
        let c = add(t.path(), "C", Some("doing"), Position::After(a.id.clone()));
        assert_eq!(c.order, "a1");
        let back = update_card(
            t.path(),
            "atlas",
            &c.id,
            &CardChange::Move {
                column: Some("todo".into()),
                position: Position::First,
            },
            None,
        )
        .unwrap();
        assert_eq!(back.column, "todo");
        assert_eq!(back.order, "a0", "first in todo, ahead of B's a1");
        assert!(matches!(
            update_card(
                t.path(),
                "atlas",
                &c.id,
                &CardChange::Move {
                    column: Some("missing".into()),
                    position: Position::First
                },
                None
            ),
            Err(CoreError::NotFound { .. })
        ));
        assert!(update_card(
            t.path(),
            "atlas",
            "not-a-ulid",
            &CardChange::Title("x".into()),
            None
        )
        .unwrap_err()
        .is_not_found());
    }

    // ADR-0013: the key is in the file only while there is text, so a card
    // without a description is byte-identical to what every earlier version
    // wrote, and an earlier version's file reads as "none".
    #[test]
    fn description_is_a_key_only_while_it_has_text() {
        let t = vault();
        let path = |id: &str| t.path().join(format!("boards/atlas/cards/{id}.json"));
        let a = add_card(
            t.path(),
            "atlas",
            NewCard {
                title: "A".into(),
                column: None,
                notes: vec![],
                position: Position::Last,
                description: Some("body".into()),
                labels: Vec::new(),
                due: None,
                priority: None,
                assignee: None,
            },
        )
        .unwrap();
        assert_eq!(a.description.as_deref(), Some("body"));
        let raw = std::fs::read_to_string(path(&a.id)).unwrap();
        assert!(raw.contains("\"description\": \"body\""), "{raw}");
        assert_eq!(
            read_card(t.path(), "atlas", &a.id)
                .unwrap()
                .card
                .description
                .as_deref(),
            Some("body")
        );
        // A title change is its own field change: the description stays.
        let titled = update_card(
            t.path(),
            "atlas",
            &a.id,
            &CardChange::Title("A2".into()),
            None,
        )
        .unwrap();
        assert_eq!(titled.description.as_deref(), Some("body"));
        // The empty string clears it, and the key leaves the file.
        let cleared = update_card(
            t.path(),
            "atlas",
            &a.id,
            &CardChange::Description(String::new()),
            None,
        )
        .unwrap();
        assert_eq!(cleared.description, None);
        let bytes = std::fs::read(path(&a.id)).unwrap();
        assert!(!String::from_utf8_lossy(&bytes).contains("description"));
        // `Some("")` on a new card means none, the same as `None`.
        let b = add_card(
            t.path(),
            "atlas",
            NewCard {
                title: "B".into(),
                column: None,
                notes: vec![],
                position: Position::Last,
                description: Some(String::new()),
                labels: Vec::new(),
                due: None,
                priority: None,
                assignee: None,
            },
        )
        .unwrap();
        assert_eq!(b.description, None);
        assert!(!std::fs::read_to_string(path(&b.id))
            .unwrap()
            .contains("description"));
        // A file from before the field, with an unknown key of its own.
        let raw = std::fs::read_to_string(path(&b.id)).unwrap().replace(
            "\"column\": \"todo\",",
            "\"color\": \"amber\",\n  \"column\": \"todo\",",
        );
        std::fs::write(path(&b.id), &raw).unwrap();
        let doc = read_card(t.path(), "atlas", &b.id).unwrap();
        assert_eq!(doc.card.description, None);
        assert_eq!(doc.card.extra.get("color").unwrap(), "amber");
        let described = update_card(
            t.path(),
            "atlas",
            &b.id,
            &CardChange::Description("later".into()),
            None,
        )
        .unwrap();
        assert_eq!(described.description.as_deref(), Some("later"));
        let raw = std::fs::read_to_string(path(&b.id)).unwrap();
        assert!(
            raw.contains("\"color\": \"amber\""),
            "unknown keys round-trip: {raw}"
        );
        assert!(raw.contains("\"description\": \"later\""), "{raw}");
    }

    #[test]
    fn tombstones_are_written_and_purged_after_30_days_on_next_write() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let gone = remove_card(t.path(), "atlas", &a.id).unwrap();
        assert!(gone.is_deleted());
        let raw =
            std::fs::read_to_string(t.path().join(format!("boards/atlas/cards/{}.json", a.id)))
                .unwrap();
        assert!(raw.contains("\"deleted\": \""));
        // Age the tombstone past 30 days.
        let old = raw.replace(&gone.deleted.clone().unwrap(), "2020-01-01T00:00:00.000Z");
        std::fs::write(
            t.path().join(format!("boards/atlas/cards/{}.json", a.id)),
            old,
        )
        .unwrap();
        assert!(t
            .path()
            .join(format!("boards/atlas/cards/{}.json", a.id))
            .exists());
        add(t.path(), "B", None, Position::Last);
        assert!(
            !t.path()
                .join(format!("boards/atlas/cards/{}.json", a.id))
                .exists(),
            "purged on the next card-set write"
        );
        // A fresh tombstone survives.
        let b = list_cards(t.path(), "atlas").unwrap().remove(0).card;
        remove_card(t.path(), "atlas", &b.id).unwrap();
        add(t.path(), "C", None, Position::Last);
        assert!(t
            .path()
            .join(format!("boards/atlas/cards/{}.json", b.id))
            .exists());
        let restored = update_card(t.path(), "atlas", &b.id, &CardChange::Restore, None).unwrap();
        assert!(!restored.is_deleted());
    }

    #[test]
    fn same_card_conflict_copies_resolve_by_lww_with_verbatim_bytes() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let cards = t.path().join("boards/atlas/cards");
        let canonical = cards.join(format!("{}.json", a.id));
        let original = std::fs::read(&canonical).unwrap();
        // A sibling from another device: newer `updated`, different title,
        // deliberately NOT pretty/sorted so verbatim bytes are observable.
        let newer = format!(
            "{{\"updated\":\"2099-01-01T00:00:00.000Z\",\"id\":\"{}\",\"title\":\"A from laptop\",\"column\":\"todo\",\"order\":\"a0\",\"notes\":[],\"created\":\"{}\"}}",
            a.id, a.created
        );
        std::fs::write(cards.join(format!("{}-MacBook-Pro.json", a.id)), &newer).unwrap();
        let report = resolve_card_conflicts(t.path(), "atlas").unwrap();
        assert_eq!(report.resolved, vec![a.id.clone()]);
        assert_eq!(report.losers.len(), 1);
        assert!(
            report.losers[0].starts_with(&format!("conflicts/{}-", a.id)),
            "{:?}",
            report.losers
        );
        assert!(report.trashed_identical.is_empty());
        assert_eq!(
            std::fs::read(&canonical).unwrap(),
            newer.as_bytes(),
            "winner bytes verbatim"
        );
        assert!(!cards.join(format!("{}-MacBook-Pro.json", a.id)).exists());
        let loser = std::fs::read(t.path().join("boards/atlas").join(&report.losers[0])).unwrap();
        assert_eq!(loser, original);
        // Idempotent: nothing left to resolve.
        assert_eq!(
            resolve_card_conflicts(t.path(), "atlas").unwrap(),
            ConflictReport::default()
        );
        let names: Vec<String> = list_dir(&cards)
            .unwrap()
            .into_iter()
            .map(|e| e.name)
            .collect();
        assert_eq!(names, vec![format!("{}.json", a.id)]);
    }

    /// A sparse file has size > 0 and no blocks: the cloud-only stand-in the
    /// cache and relink tests use. Unlike a real dataless file it reads fine
    /// (as zeros) and then fails to parse, so these tests pin the outcome —
    /// nothing around it is moved — not that it was never opened. That half
    /// of rule 7 is checked by reading `resolve_card_conflicts`, as for
    /// `collect_cards`.
    fn cloud_only_stand_in(path: &Path) {
        let f = std::fs::File::create(path).unwrap();
        f.set_len(1 << 16).unwrap();
    }

    #[test]
    fn cloud_only_sibling_is_left_alone() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let cards = t.path().join("boards/atlas/cards");
        let sibling = cards.join(format!("{} (1).json", a.id));
        cloud_only_stand_in(&sibling);
        assert_eq!(
            resolve_card_conflicts(t.path(), "atlas").unwrap(),
            ConflictReport::default()
        );
        assert!(sibling.exists());
        assert!(cards.join(format!("{}.json", a.id)).exists());
        assert!(!t.path().join("boards/atlas/conflicts").exists());
    }

    #[test]
    fn cloud_only_canonical_leaves_its_hydrated_siblings_untouched() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let cards = t.path().join("boards/atlas/cards");
        let canonical = cards.join(format!("{}.json", a.id));
        let mine = std::fs::read(&canonical).unwrap();
        // The canonical goes cloud-only; two hydrated siblings with the same id
        // arrive from elsewhere. Without the guard the older sibling was
        // parked under `conflicts/` and the rename of the winner onto the
        // canonical then failed with `AlreadyExists`: half a resolution.
        std::fs::remove_file(&canonical).unwrap();
        cloud_only_stand_in(&canonical);
        let older = String::from_utf8(mine.clone())
            .unwrap()
            .replace(&a.updated, "2000-01-01T00:00:00.000Z");
        std::fs::write(cards.join(format!("{} (1).json", a.id)), &older).unwrap();
        std::fs::write(cards.join(format!("{}-MacBook-Pro.json", a.id)), &mine).unwrap();
        assert_eq!(
            resolve_card_conflicts(t.path(), "atlas").unwrap(),
            ConflictReport::default()
        );
        let names: Vec<String> = list_dir(&cards)
            .unwrap()
            .into_iter()
            .map(|e| e.name)
            .collect();
        assert_eq!(names.len(), 3, "{names:?}");
        assert!(!t.path().join("boards/atlas/conflicts").exists());
    }

    // The race itself — a relink landing between the resolver's read and its
    // move — cannot be staged inside one call, so the gate is pinned directly
    // and its wiring in `resolve_cards_once` is checked by reading.
    #[test]
    fn a_card_written_since_it_was_read_counts_as_changed() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let canonical = t
            .path()
            .join("boards/atlas/cards")
            .join(format!("{}.json", a.id));
        let (_, pre) = read_bytes(&canonical).unwrap();
        assert!(unchanged(&canonical, &pre));
        update_card(
            t.path(),
            "atlas",
            &a.id,
            &CardChange::Title("A, written by a relink meanwhile".into()),
            None,
        )
        .unwrap();
        assert!(!unchanged(&canonical, &pre), "a rewrite is a change");
        // A relink usually rewrites a card at the same length (`updated` is
        // fixed-width), so only the mtime tells. Set rather than written, so
        // the assertion does not depend on the clock's tick on ext4 in CI.
        let (_, pre) = read_bytes(&canonical).unwrap();
        assert!(unchanged(&canonical, &pre));
        let f = std::fs::File::options()
            .write(true)
            .open(&canonical)
            .unwrap();
        f.set_modified(std::time::SystemTime::now() + std::time::Duration::from_secs(1))
            .unwrap();
        drop(f);
        assert!(
            !unchanged(&canonical, &pre),
            "a same-size rewrite is a change: the mtime tells"
        );
        std::fs::remove_file(&canonical).unwrap();
        assert!(
            !unchanged(&canonical, &pre),
            "a file that is gone is a change"
        );
    }

    #[test]
    fn lww_tie_breaks_bytewise_and_older_sibling_loses() {
        let t = vault();
        let a = add(t.path(), "A", None, Position::Last);
        let cards = t.path().join("boards/atlas/cards");
        let canonical = cards.join(format!("{}.json", a.id));
        let mine = std::fs::read(&canonical).unwrap();
        // Older sibling: canonical stays, sibling parked.
        let older = String::from_utf8(mine.clone())
            .unwrap()
            .replace(&a.updated, "2000-01-01T00:00:00.000Z")
            .replace("\"A\"", "\"Old\"");
        std::fs::write(cards.join(format!("{} (1).json", a.id)), &older).unwrap();
        let report = resolve_card_conflicts(t.path(), "atlas").unwrap();
        assert_eq!(std::fs::read(&canonical).unwrap(), mine);
        assert_eq!(report.losers.len(), 1);
        assert!(
            report.losers[0].contains("20000101T000000000Z"),
            "{:?}",
            report.losers
        );
        // Same updated, different bytes: the bytewise larger content wins.
        let tie = String::from_utf8(mine.clone())
            .unwrap()
            .replace("\"A\"", "\"Z-title\"");
        std::fs::write(cards.join(format!("{}-DESKTOP-1.json", a.id)), &tie).unwrap();
        resolve_card_conflicts(t.path(), "atlas").unwrap();
        assert_eq!(std::fs::read(&canonical).unwrap(), tie.as_bytes());
    }

    #[test]
    fn board_conflict_unions_columns() {
        let t = vault();
        let dir = t.path().join("boards/atlas");
        let canonical = std::fs::read_to_string(dir.join("board.json")).unwrap();
        let mine = read_board(t.path(), "atlas").unwrap().board;
        let mut theirs = mine.clone();
        theirs.columns = vec![
            Column {
                id: "todo".into(),
                name: "To Do".into(),
            },
            Column {
                id: "waiting".into(),
                name: "Waiting".into(),
            },
        ];
        theirs.updated = "2099-01-01T00:00:00.000Z".into();
        std::fs::write(
            dir.join("board-MacBook-Pro.json"),
            to_json_bytes(&theirs).unwrap(),
        )
        .unwrap();
        let report = resolve_board_conflicts(t.path(), "atlas").unwrap();
        assert_eq!(report.resolved, vec!["board"]);
        assert_eq!(report.losers.len(), 1);
        let merged = read_board(t.path(), "atlas").unwrap().board;
        let ids: Vec<&str> = merged.columns.iter().map(|c| c.id.as_str()).collect();
        assert_eq!(ids, vec!["todo", "waiting", "doing", "done"]);
        assert_eq!(
            merged.updated, "2099-01-01T00:00:00.000Z",
            "resolution never bumps updated"
        );
        assert!(!dir.join("board-MacBook-Pro.json").exists());
        let parked = std::fs::read_to_string(dir.join(&report.losers[0])).unwrap();
        assert_eq!(parked, canonical);
        assert_eq!(
            resolve_board_conflicts(t.path(), "atlas").unwrap(),
            ConflictReport::default()
        );
    }

    /// ADR-0054: the view key comes and goes with its values; unknown view
    /// keys of a later version survive a collapse.
    #[test]
    fn set_view_writes_view_only_when_not_default_and_keeps_unknown_keys() {
        let t = vault();
        let file = t.path().join("boards/atlas/board.json");
        let before = std::fs::read_to_string(&file).unwrap();
        assert!(!before.contains("\"view\""));

        let b = set_view(t.path(), "atlas", |v| v.collapsed = true).unwrap();
        assert!(b.view.as_ref().unwrap().collapsed);
        let raw = std::fs::read_to_string(&file).unwrap();
        assert!(raw.contains("\"view\": {\n    \"collapsed\": true\n  }"));
        assert!(
            read_board(t.path(), "atlas")
                .unwrap()
                .board
                .view
                .unwrap()
                .collapsed
        );

        set_view(t.path(), "atlas", |v| v.collapsed = false).unwrap();
        let raw = std::fs::read_to_string(&file).unwrap();
        assert!(!raw.contains("\"view\""));

        let edited = raw.replacen("{\n", "{\n  \"view\": { \"later\": 1 },\n", 1);
        std::fs::write(&file, edited).unwrap();
        let b = set_view(t.path(), "atlas", |v| v.collapsed = true).unwrap();
        let view = b.view.unwrap();
        assert!(view.collapsed);
        assert_eq!(view.extra.get("later"), Some(&serde_json::json!(1)));
        let b = set_view(t.path(), "atlas", |v| v.collapsed = false).unwrap();
        assert_eq!(
            b.view.unwrap().extra.get("later"),
            Some(&serde_json::json!(1))
        );
        assert_eq!(
            set_view(t.path(), "nope", |v| v.collapsed = true)
                .unwrap_err()
                .code(),
            "not_found"
        );
    }

    /// ADR-0054 part 2: the filter and the sort sit beside `collapsed`,
    /// camelCase like the rest of the vault's JSON.
    #[test]
    fn set_view_writes_filter_and_sort_keys() {
        let t = vault();
        let b = set_view(t.path(), "atlas", |v| {
            v.hidden_columns = vec!["done".into()];
            v.changed_within = Some("7d".into());
            v.sort = Some("title".into());
            v.sort_reversed = true;
            v.label_tones.insert("Kunde X".into(), 3);
            v.with_label = Some("Kunde X".into());
            v.due_within = Some("overdue".into());
        })
        .unwrap();
        let view = b.view.unwrap();
        assert_eq!(view.hidden_columns, vec!["done".to_string()]);
        let raw = std::fs::read_to_string(t.path().join("boards/atlas/board.json")).unwrap();
        for key in [
            "\"hiddenColumns\"",
            "\"changedWithin\": \"7d\"",
            "\"sort\": \"title\"",
            "\"sortReversed\": true",
            "\"labelTones\"",
            "\"withLabel\": \"Kunde X\"",
            "\"dueWithin\": \"overdue\"",
        ] {
            assert!(raw.contains(key), "{key} missing in {raw}");
        }
        let back = read_board(t.path(), "atlas").unwrap().board.view.unwrap();
        assert_eq!(back, view);
    }

    /// ADR-0054 part 3: the new card fields, absent until set, checked when set.
    #[test]
    fn card_fields_are_written_checked_and_cleared() {
        let t = vault();
        let c = add(t.path(), "Spec", None, Position::Last);
        let file = t.path().join(format!("boards/atlas/cards/{}.json", c.id));
        let raw = std::fs::read_to_string(&file).unwrap();
        for key in ["labels", "due", "priority", "assignee"] {
            assert!(
                !raw.contains(&format!("\"{key}\"")),
                "{key} written before it was set"
            );
        }

        let set = |change: CardChange| update_card(t.path(), "atlas", &c.id, &change, None);
        let card = set(CardChange::Labels(vec![
            " Kunde X ".into(),
            "kunde x".into(),
            "".into(),
            "blockiert".into(),
        ]))
        .unwrap();
        assert_eq!(
            card.labels,
            vec!["Kunde X".to_string(), "blockiert".to_string()]
        );
        assert_eq!(
            set(CardChange::Due("2028-02-29".into()))
                .unwrap()
                .due
                .as_deref(),
            Some("2028-02-29")
        );
        for bad in [
            "2027-02-29",
            "2026-13-01",
            "26-11-20",
            "2026-11-2x",
            "heute",
        ] {
            assert_eq!(
                set(CardChange::Due(bad.into())).unwrap_err().code(),
                "parse",
                "{bad}"
            );
        }
        assert_eq!(
            set(CardChange::Priority("high".into()))
                .unwrap()
                .priority
                .as_deref(),
            Some("high")
        );
        assert_eq!(
            set(CardChange::Priority("urgent".into()))
                .unwrap_err()
                .code(),
            "parse"
        );
        assert_eq!(
            set(CardChange::Assignee(" Anna ".into()))
                .unwrap()
                .assignee
                .as_deref(),
            Some("Anna")
        );

        let raw = std::fs::read_to_string(&file).unwrap();
        assert!(raw.contains("\"due\": \"2028-02-29\""));
        assert!(raw.contains("\"priority\": \"high\""));
        let back = read_card(t.path(), "atlas", &c.id).unwrap().card;
        assert_eq!(back.assignee.as_deref(), Some("Anna"));

        set(CardChange::Labels(vec![])).unwrap();
        set(CardChange::Due(String::new())).unwrap();
        set(CardChange::Priority(String::new())).unwrap();
        let card = set(CardChange::Assignee("  ".into())).unwrap();
        assert!(
            card.labels.is_empty()
                && card.due.is_none()
                && card.priority.is_none()
                && card.assignee.is_none()
        );
        let raw = std::fs::read_to_string(&file).unwrap();
        for key in ["labels", "due", "priority", "assignee"] {
            assert!(
                !raw.contains(&format!("\"{key}\"")),
                "{key} left after clearing"
            );
        }
    }

    #[test]
    fn set_columns_replays_after_external_change() {
        let t = vault();
        let cols = vec![Column {
            id: "one".into(),
            name: "One".into(),
        }];
        let b = set_columns(t.path(), "atlas", cols.clone()).unwrap();
        assert_eq!(b.columns, cols);
        let again = read_board(t.path(), "atlas").unwrap();
        assert_eq!(again.board.columns, cols);
        assert!(matches!(
            set_columns(t.path(), "nope", cols).unwrap_err(),
            CoreError::NotFound { .. }
        ));
        assert!(matches!(
            read_board(t.path(), "../etc"),
            Err(CoreError::InvalidPath { .. })
        ));
    }

    #[test]
    fn ulids_are_time_sortable_and_unique() {
        let a = new_ulid().unwrap();
        std::thread::sleep(std::time::Duration::from_millis(2));
        let b = new_ulid().unwrap();
        assert_eq!(a.len(), 26);
        assert!(is_ulid(&a));
        assert!(b > a);
        assert!(!is_ulid("not-a-ulid"));
    }

    /// ADR-0019: a dragged board gets a key between its neighbours; boards
    /// without a key follow, by name, and the list order is stable.
    #[test]
    fn boards_order_by_key_then_name_and_move_board_keys_the_dragged_one() {
        let t = vault();
        let v = t.path();
        for slug in ["harbor", "zeta", "beacon"] {
            create_board(v, slug, slug, vec![]).unwrap();
        }
        let names = |v: &Path| -> Vec<String> {
            list_boards(v)
                .unwrap()
                .into_iter()
                .map(|b| b.slug)
                .collect()
        };
        assert_eq!(names(v), ["atlas", "beacon", "harbor", "zeta"]);

        let moved = move_board(v, "zeta", &Position::First).unwrap();
        assert!(moved.order.is_some());
        assert_eq!(names(v), ["zeta", "atlas", "beacon", "harbor"]);
        let bytes = std::fs::read_to_string(v.join("boards/zeta/board.json")).unwrap();
        assert!(bytes.contains("\"order\""));
        assert!(!std::fs::read_to_string(v.join("boards/atlas/board.json"))
            .unwrap()
            .contains("\"order\""));

        move_board(v, "harbor", &Position::After("zeta".into())).unwrap();
        assert_eq!(names(v), ["zeta", "harbor", "atlas", "beacon"]);
        move_board(v, "atlas", &Position::Last).unwrap();
        assert_eq!(names(v), ["zeta", "harbor", "atlas", "beacon"]);
        assert!(matches!(
            move_board(v, "beacon", &Position::After("nope".into())),
            Err(CoreError::NotFound { .. })
        ));
    }

    /// ADR-0019: the card keeps its id and text, lands last in the target's
    /// first column, and leaves a tombstone behind.
    #[test]
    fn move_card_to_board_keeps_the_id_and_tombstones_the_source() {
        let t = vault();
        let v = t.path();
        create_board(
            v,
            "harbor",
            "Harbor",
            vec![Column {
                id: "inbox".into(),
                name: "Inbox".into(),
            }],
        )
        .unwrap();
        let a = add(v, "A", Some("doing"), Position::Last);
        let moved = move_card_to_board(v, "atlas", &a.id, "harbor").unwrap();
        assert_eq!(moved.id, a.id);
        assert_eq!(moved.title, "A");
        assert_eq!(moved.column, "inbox");
        assert_eq!(moved.created, a.created);
        assert!(moved.deleted.is_none());
        assert!(read_card(v, "atlas", &a.id).unwrap().card.is_deleted());
        assert_eq!(read_card(v, "harbor", &a.id).unwrap().card.column, "inbox");
        assert!(list_cards(v, "atlas")
            .unwrap()
            .iter()
            .all(|c| c.card.id != a.id || c.card.is_deleted()));
        // A second move of the same id into a board that has it is refused.
        assert!(matches!(
            move_card_to_board(v, "atlas", &a.id, "harbor"),
            Err(CoreError::AlreadyExists { .. })
        ));
        assert!(matches!(
            move_card_to_board(v, "harbor", &a.id, "nope"),
            Err(CoreError::NotFound { .. })
        ));
        // Alternate slug spelling of the same board is a no-op, not AlreadyExists.
        let same = move_card_to_board(v, "harbor", &a.id, "boards/harbor").unwrap();
        assert_eq!(same.id, a.id);
    }

    #[test]
    fn board_and_card_ordering_handles_multi_way_key_ties_and_slug_forms() {
        let t = vault();
        let v = t.path();
        for slug in ["beta", "gamma"] {
            create_board(
                v,
                slug,
                slug,
                vec![Column {
                    id: "todo".into(),
                    name: "Todo".into(),
                }],
            )
            .unwrap();
        }
        // Force tied order keys on two boards.
        for slug in ["atlas", "beta"] {
            let doc = read_board(v, slug).unwrap();
            let mut b = doc.board;
            b.order = Some("a0".into());
            write_board(v, slug, &b, &doc.precondition).unwrap();
        }
        let moved = move_board(v, "boards/gamma", &Position::After("boards/atlas".into())).unwrap();
        assert!(moved.order.as_deref().unwrap() > "a0");

        // Force three-way tie on card order keys.
        let c1 = add(v, "C1", Some("todo"), Position::Last);
        let c2 = add(v, "C2", Some("todo"), Position::Last);
        let c3 = add(v, "C3", Some("todo"), Position::Last);
        for id in [&c1.id, &c2.id, &c3.id] {
            let doc = read_card(v, "atlas", id).unwrap();
            let mut c = doc.card;
            c.order = "a0".into();
            write_atomic(
                &card_path(v, "atlas", id).unwrap(),
                &to_json_bytes(&c).unwrap(),
                Some(&doc.precondition),
            )
            .unwrap();
        }
        let c4 = add(v, "C4", Some("todo"), Position::After(c1.id.clone()));
        assert!(c4.order.as_str() > "a0");
    }

    #[cfg(unix)]
    #[test]
    fn board_operations_refuse_symlink_escape() {
        use std::os::unix::fs::symlink;
        let t = vault();
        let v = t.path();
        let outside = tempfile::tempdir().unwrap();
        let outside_sub = outside.path().join("sub");
        std::fs::create_dir_all(&outside_sub).unwrap();
        symlink(outside.path(), v.join("linked")).unwrap();

        let err = move_board_to_folder(v, "atlas", "linked/sub").unwrap_err();
        assert!(matches!(err, CoreError::InvalidPath { .. }), "{err:?}");

        let err = read_board(v, "linked/sub").unwrap_err();
        assert!(matches!(err, CoreError::InvalidPath { .. }), "{err:?}");
    }
}
