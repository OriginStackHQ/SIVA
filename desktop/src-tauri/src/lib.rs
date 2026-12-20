//! Desktop shell only: window, tray, shortcut and the Python engine process.

use std::{
    fs::File,
    path::PathBuf,
    process::{Child, Command, Stdio},
    sync::Mutex,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, PhysicalPosition, RunEvent, State,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

const PORT: u16 = 7860;

struct Engine {
    token: String,
    child: Mutex<Option<Child>>,
}

#[derive(serde::Serialize)]
struct EngineInfo {
    url: String,
    token: String,
}

#[tauri::command]
fn engine_info(engine: State<Engine>) -> EngineInfo {
    EngineInfo {
        url: format!("http://127.0.0.1:{PORT}"),
        token: engine.token.clone(),
    }
}

#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0);
}

fn start_engine(token: &str) -> std::io::Result<Child> {
    // Development layout: project/desktop/src-tauri. Change this when packaging.
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
    let python = root.join(if cfg!(windows) {
        ".venv/Scripts/python.exe"
    } else {
        ".venv/bin/python"
    });
    let log = File::create(root.join("engine.log"))?;
    let mut command = Command::new(python);
    command
        .arg("-u")
        .arg(root.join("engine/server.py"))
        .env("ENGINE_TOKEN", token)
        .env("PORT", PORT.to_string())
        .env("PARENT_PIPE", "1")
        .stdin(Stdio::piped()) // the engine exits when this pipe closes
        .stdout(log.try_clone()?)
        .stderr(log);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x0800_0000); // no console window
    }
    command.spawn()
}

pub fn run() {
    let token = uuid::Uuid::new_v4().simple().to_string();
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .invoke_handler(tauri::generate_handler![engine_info, quit])
        .setup(move |app| {
            let child = start_engine(&token)?;
            app.manage(Engine {
                token,
                child: Mutex::new(Some(child)),
            });

            // Ctrl+Shift+Space switches between Live and Stop from any app.
            app.global_shortcut()
                .on_shortcut("CmdOrCtrl+Shift+Space", |app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        let _ = app.emit("toggle-live", ());
                    }
                })?;

            let toggle = MenuItem::with_id(app, "toggle", "Live / Stop", true, None::<&str>)?;
            let exit = MenuItem::with_id(app, "exit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&toggle, &exit])?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().expect("icon").clone())
                .menu(&menu)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "toggle" => {
                        let _ = app.emit("toggle-live", ());
                    }
                    "exit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;

            // Bottom-right corner, above the taskbar or Dock.
            let window = app.get_webview_window("main").expect("main window");
            if let Some(monitor) = window.primary_monitor()? {
                let area = monitor.work_area();
                let size = window.outer_size()?;
                window.set_position(PhysicalPosition::new(
                    area.position.x + area.size.width as i32 - size.width as i32 - 20,
                    area.position.y + area.size.height as i32 - size.height as i32 - 20,
                ))?;
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("could not start the app");

    app.run(|app, event| {
        if let RunEvent::Exit = event {
            if let Some(engine) = app.try_state::<Engine>() {
                if let Some(mut child) = engine.child.lock().unwrap().take() {
                    drop(child.stdin.take()); // also ends the real Python behind a venv launcher
                    let _ = child.kill();
                    let _ = child.wait();
                }
            }
        }
    });
}
