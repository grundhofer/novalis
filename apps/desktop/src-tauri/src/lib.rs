//! The novalis desktop shell.
//!
//! A thin Tauri 2 wrapper around [`novalis_core`]: it owns the window, the
//! native menu, one watcher per vault and nothing else. Every behaviour that
//! could be tested without a UI lives in the core crate; what is left here is
//! wiring, and the command surface below is the whole of it (PLAN.md §5.3).
//!
//! The command and event surface is declared once in [`specta_builder`] and is
//! the single source of truth for `ui/src/ipc/bindings.ts`, regenerated with
//! `cargo run -p novalis-desktop --example gen_bindings`; the same run writes
//! the file-type table of [`file_types`] to `ui/src/lib/fileTypes.generated.ts`.

mod cache;
mod commands;
mod dto;
mod error;
mod file_types;
mod i18n;
mod menu;
mod opening;
mod spelling;
mod state;
mod watcher;
mod window;

use tauri::Manager;
use tauri_specta::{collect_commands, collect_events, Builder};

use crate::cache::CacheUpdated;
use crate::i18n::{resolve_locale, Catalog};
use crate::menu::{MenuAction, MenuFlags};
use crate::opening::OpenRequested;
use crate::state::{load_settings, AppState};
use crate::watcher::FsBatch;

/// The IPC surface. 29 commands — PLAN.md §2.3 rule 8 caps it at 30.
fn specta_builder() -> Builder<tauri::Wry> {
    Builder::<tauri::Wry>::new()
        .commands(collect_commands![
            commands::bootstrap,
            commands::open_vault_dialog,
            commands::open_vault,
            commands::list_dir,
            commands::list_files,
            commands::read_file,
            commands::read_blob,
            commands::read_packed,
            commands::write_blob,
            commands::render_markdown,
            commands::write_file,
            commands::write_conflict_copy,
            commands::create_note,
            commands::create_folder,
            commands::rename,
            commands::trash,
            commands::trash_undo,
            commands::system_open,
            commands::context_menu,
            commands::search,
            commands::tags,
            commands::backlinks,
            commands::board_list,
            commands::board_read,
            commands::board_create,
            commands::board_write,
            commands::card_write,
            commands::settings_set,
            commands::state_save,
        ])
        .events(collect_events![
            FsBatch,
            MenuAction,
            CacheUpdated,
            OpenRequested
        ])
}

/// Regenerate `ui/src/ipc/bindings.ts` from the command and event surface,
/// and `ui/src/lib/fileTypes.generated.ts` from the file-type table.
/// Called by `examples/gen_bindings.rs` and, in a debug build, at startup so a
/// changed command signature can never be stale during `just dev`.
pub fn export_bindings() {
    let ui = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../ui/src");
    let out = ui.join("ipc/bindings.ts");
    if let Some(parent) = out.parent() {
        std::fs::create_dir_all(parent).expect("create the ui ipc directory");
    }
    // `specta-typescript` refuses to emit i64/u64/usize at all, which is why
    // `PreconditionDto` and `EntryDto` carry `mtimeNs` and `size` as decimal
    // strings rather than numbers (see `dto.rs`).
    specta_builder()
        .export(specta_typescript::Typescript::default(), &out)
        .expect("export TypeScript bindings");
    std::fs::write(
        ui.join("lib/fileTypes.generated.ts"),
        file_types::export_ts(),
    )
    .expect("export the file-type table");
}

pub fn run() {
    // Debug builds keep the bindings honest during `just dev`. A bundled app
    // has no `CARGO_MANIFEST_DIR` on disk, so this is debug-only.
    #[cfg(debug_assertions)]
    export_bindings();

    let builder = specta_builder();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(builder.invoke_handler())
        .setup(move |app| {
            builder.mount_events(app);

            let handle = app.handle().clone();
            let config_dir = handle.path().app_config_dir()?;
            std::fs::create_dir_all(&config_dir)?;

            // A settings file we cannot parse must not stop the app: defaults
            // are used and nothing is written back until a setting changes.
            let (settings, _load_error) = load_settings(&config_dir.join("settings.json"));
            let catalog = Catalog::load(resolve_locale(settings.language));
            menu::install(&handle, &catalog, &settings, MenuFlags::default())?;
            // WebKit reads the spelling key once, when the first web view is
            // made; the window is therefore built here (`"create": false` in
            // tauri.conf.json), after the key is written (§7.5).
            spelling::seed(settings.spellcheck);
            // The look before the page paints (DSK-14, ADR-0051 #22): the
            // stored choice for theme-init.js and the window's own mode. The
            // ground is that mode's, which sebaro's start stands on too
            // (ADR-0052, ADR-0060); for `system` the window is asked for the
            // mode once it is there.
            let init_script = window::init_script(&settings);
            let first_look = settings.appearance;
            let first_theme = window::native_theme(first_look);

            app.manage(AppState::new(config_dir, settings));
            let config = app
                .config()
                .app
                .windows
                .iter()
                .find(|w| w.label == "main")
                .cloned()
                .ok_or("tauri.conf.json has no main window")?;
            let main = tauri::WebviewWindowBuilder::from_config(app.handle(), &config)?
                .background_color(window::ground(window::is_dark(first_look, None)))
                .theme(first_theme)
                .initialization_script(init_script);
            // Review pictures at 200 % text (docs/sebaro-umbau.md §4): a debug
            // build started with NOVALIS_DEV_ROOT_FONT=200% sets the page's
            // root font size before the first paint. Not a setting; not in a
            // release build.
            #[cfg(debug_assertions)]
            let main = match std::env::var("NOVALIS_DEV_ROOT_FONT") {
                Ok(size)
                    if (2..=4).contains(&size.len())
                        && size.ends_with('%')
                        && size[..size.len() - 1].bytes().all(|b| b.is_ascii_digit()) =>
                {
                    main.initialization_script(format!(
                        "document.documentElement.style.fontSize = '{size}';"
                    ))
                }
                _ => main,
            };
            let main = main.build()?;
            let state = app.state::<AppState>();
            state.forget_trashed();
            window::paint_ground(&main, &state.settings());
            window::restore(&main, &state);
            Ok(())
        })
        // Every menu click becomes one `menu-action` event carrying a
        // docs/KEYMAP.md command id; the UI dispatches it exactly as it
        // dispatches the matching chord.
        .on_menu_event(|app, event| menu::dispatch(app, event.id().as_ref()))
        // Closing the one window quits the app: the same save-first path as
        // ⌘Q, so it cannot drop the last second of typing either (D19).
        .on_window_event(|window, event| match event {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                api.prevent_close();
                menu::request_quit(window.app_handle());
            }
            tauri::WindowEvent::Moved(_) | tauri::WindowEvent::Resized(_) => {
                window::track(window, &window.state::<AppState>());
            }
            // macOS switched light and dark: the ground follows while the
            // appearance is `system` (DSK-14).
            tauri::WindowEvent::ThemeChanged(_) => {
                if let Some(main) = window.app_handle().get_webview_window(window.label()) {
                    window::paint_ground(&main, &window.state::<AppState>().settings());
                }
            }
            _ => {}
        })
        .build(tauri::generate_context!())
        .expect("build the novalis desktop app")
        .run(|app, event| match event {
            tauri::RunEvent::Exit => {
                let state = app.state::<AppState>();
                window::persist(&state);
                state.forget_trashed();
            }
            // Open With, a drop on the Dock icon, `open -a`, a `novalis://`
            // link (ADR-0045).
            #[cfg(target_os = "macos")]
            tauri::RunEvent::Opened { urls } => opening::opened(app, &urls),
            _ => {}
        });
}
