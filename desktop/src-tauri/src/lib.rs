//! Desktop shell only: window, tray, shortcut and the Python engine process.

use std::{
    fs::File,
    net::TcpListener,
    path::PathBuf,
    process::{Child, Command, Stdio},
    sync::Mutex,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, RunEvent, State,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

const DEFAULT_PORT: u16 = 7860;

struct Engine {
    token: String,
    port: u16,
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
        url: format!("http://127.0.0.1:{}", engine.port),
        token: engine.token.clone(),
    }
}

#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn minimize_to_tray(app: AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    window.hide().map_err(|e| e.to_string())
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[tauri::command]
fn set_window_height(app: AppHandle, height: f64) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    let scale = window.scale_factor().map_err(|e| e.to_string())?;
    let new_height = (height.clamp(1.0, 2000.0) * scale).round() as u32;
    let size = window.outer_size().map_err(|e| e.to_string())?;
    if size.height == new_height {
        return Ok(());
    }
    window
        .set_size(tauri::Size::Physical(tauri::PhysicalSize::new(
            size.width,
            new_height,
        )))
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn start_engine(token: &str, port: u16) -> std::io::Result<Child> {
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
        .env("PORT", port.to_string())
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
        .invoke_handler(tauri::generate_handler![
            engine_info,
            quit,
            minimize_to_tray,
            set_window_height
        ])
        .setup(move |app| {
            let port = TcpListener::bind("127.0.0.1:0")
                .and_then(|listener| listener.local_addr())
                .map(|addr| addr.port())
                .unwrap_or(DEFAULT_PORT);
            let child = start_engine(&token, port)?;
            app.manage(Engine {
                token,
                port,
                child: Mutex::new(Some(child)),
            });

            // Ctrl+Shift+Space switches Live/Stop, or holds to talk in PTT mode.
            app.global_shortcut()
                .on_shortcut("CmdOrCtrl+Shift+Space", |app, _shortcut, event| {
                    match event.state() {
                        ShortcutState::Pressed => {
                            let _ = app.emit("shortcut-down", ());
                        }
                        ShortcutState::Released => {
                            let _ = app.emit("shortcut-up", ());
                        }
                    }
                })?;

            let show = MenuItem::with_id(app, "show", "Show SIVA", true, None::<&str>)?;
            let toggle = MenuItem::with_id(app, "toggle", "Live / Stop", true, None::<&str>)?;
            let exit = MenuItem::with_id(app, "exit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &toggle, &exit])?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().expect("icon").clone())
                .menu(&menu)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => show_main_window(app),
                    "toggle" => {
                        let _ = app.emit("toggle-live", ());
                    }
                    "exit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main_window(tray.app_handle());
                    }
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
