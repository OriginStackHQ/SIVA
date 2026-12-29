//! Desktop shell only: window, tray, shortcut and the Python engine process.

use std::{
    collections::HashMap,
    fs::{self, File},
    net::TcpListener,
    path::PathBuf,
    process::{Child, Command, Stdio},
    sync::Mutex,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, RunEvent, State, WebviewUrl, WebviewWindowBuilder,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

const DEFAULT_PORT: u16 = 7860;

const SETTING_KEYS: &[&str] = &[
    "LLM_BASE_URL",
    "LLM_API_KEY",
    "LLM_MODEL",
    "SCREEN",
    "SYSTEM_PROMPT",
    "GNANI_API_KEY",
    "STT_MODEL",
    "STT_LANGUAGE",
    "TTS_MODEL",
    "TTS_VOICE",
    "TTS_LANGUAGE",
];

#[derive(serde::Serialize, Clone)]
struct SettingsView {
    llm_base_url: String,
    llm_model: String,
    llm_key_set: bool,
    gnani_key_set: bool,
    screen: String,
    system_prompt: String,
    stt_model: String,
    stt_language: String,
    tts_model: String,
    tts_voice: String,
    tts_language: String,
    configured: bool,
    env_path: String,
}

fn env_path() -> PathBuf {
    if let Ok(path) = std::env::var("SIVA_ENV_PATH") {
        if !path.trim().is_empty() {
            return PathBuf::from(path);
        }
    }
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../.env")
}

fn parse_env(text: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for line in text.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if let Some((key, value)) = trimmed.split_once('=') {
            map.insert(key.trim().to_string(), value.trim().to_string());
        }
    }
    map
}

fn read_env() -> HashMap<String, String> {
    fs::read_to_string(env_path())
        .map(|text| parse_env(&text))
        .unwrap_or_default()
}

fn write_env_value(key: &str, value: &str) -> Result<(), String> {
    let path = env_path();
    let original = fs::read_to_string(&path).unwrap_or_default();
    let mut found = false;
    let mut updated: Vec<String> = Vec::new();
    for line in original.lines() {
        let trimmed = line.trim();
        let is_key = !trimmed.starts_with('#')
            && trimmed
                .split_once('=')
                .map(|(k, _)| k.trim() == key)
                .unwrap_or(false);
        if is_key {
            found = true;
            if value.is_empty() {
                continue;
            }
            updated.push(format!("{key}={value}"));
        } else {
            updated.push(line.to_string());
        }
    }
    if !found && !value.is_empty() {
        updated.push(format!("{key}={value}"));
    }
    let mut content = updated.join("\n");
    if !content.is_empty() {
        content.push('\n');
    }
    let tmp = path.with_file_name(".env.tmp");
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&tmp, content).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(())
}

fn setting_or(map: &HashMap<String, String>, key: &str, default: &str) -> String {
    map.get(key)
        .map(|value| value.trim())
        .filter(|value| !value.is_empty())
        .unwrap_or(default)
        .to_string()
}

fn build_settings(map: &HashMap<String, String>) -> SettingsView {
    let llm_base_url = map
        .get("LLM_BASE_URL")
        .map(|value| value.trim().to_string())
        .unwrap_or_default();
    let llm_model = map
        .get("LLM_MODEL")
        .map(|value| value.trim().to_string())
        .unwrap_or_default();
    let llm_key_set = map
        .get("LLM_API_KEY")
        .map(|value| !value.trim().is_empty())
        .unwrap_or(false);
    let gnani_key_set = map
        .get("GNANI_API_KEY")
        .map(|value| !value.trim().is_empty())
        .unwrap_or(false);
    let tts_model = setting_or(map, "TTS_MODEL", "timbre-v3.0");
    let default_voice = if tts_model == "timbre-v2.5" {
        "Pranav"
    } else {
        "Avinash"
    };
    let tts_voice = setting_or(map, "TTS_VOICE", default_voice);
    let system_prompt = map
        .get("SYSTEM_PROMPT")
        .cloned()
        .unwrap_or_default()
        .replace("\\n", "\n");
    SettingsView {
        configured: gnani_key_set && !llm_base_url.is_empty() && !llm_model.is_empty(),
        llm_base_url,
        llm_model,
        llm_key_set,
        gnani_key_set,
        screen: if setting_or(map, "SCREEN", "off") == "on" {
            "on".to_string()
        } else {
            "off".to_string()
        },
        system_prompt,
        stt_model: setting_or(map, "STT_MODEL", "prisma-v3.0"),
        stt_language: setting_or(map, "STT_LANGUAGE", "multi"),
        tts_model,
        tts_voice,
        tts_language: setting_or(map, "TTS_LANGUAGE", "auto"),
        env_path: env_path().to_string_lossy().to_string(),
    }
}

#[tauri::command]
fn get_settings() -> SettingsView {
    build_settings(&read_env())
}

#[tauri::command]
fn update_setting(key: String, value: String) -> Result<SettingsView, String> {
    if !SETTING_KEYS.contains(&key.as_str()) {
        return Err(format!("Unknown setting: {key}"));
    }
    let trimmed = value.trim().to_string();
    let stored = if key == "SYSTEM_PROMPT" {
        trimmed
            .replace("\r\n", "\n")
            .replace('\r', "\n")
            .replace('\n', "\\n")
    } else {
        trimmed
    };
    write_env_value(&key, &stored)?;
    Ok(get_settings())
}

fn show_settings_window(app: &AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("settings") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        return Ok(());
    }
    WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("settings.html".into()))
    .title("Settings")
    .inner_size(860.0, 620.0)
    .min_inner_size(720.0, 520.0)
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .resizable(true)
    .center()
    .build()
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
async fn open_settings(app: AppHandle) -> Result<(), String> {
    show_settings_window(&app)
}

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

fn start_engine(app: &AppHandle, token: &str, port: u16) -> std::io::Result<Child> {
    let (program, args, log_path, cwd) = if cfg!(debug_assertions) {
        // Development layout: project/apps/desktop/src-tauri.
        let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../..");
        let python = root.join(if cfg!(windows) {
            ".venv/Scripts/python.exe"
        } else {
            ".venv/bin/python"
        });
        (
            python,
            vec![root.join("engine/server.py")],
            root.join("engine.log"),
            Some(root),
        )
    } else {
        let resource_dir = app.path().resource_dir().map_err(|e| {
            std::io::Error::new(std::io::ErrorKind::Other, e.to_string())
        })?;
        let engine_dir = resource_dir.join("engine");
        let exe = engine_dir.join(if cfg!(windows) {
            "siva-engine.exe"
        } else {
            "siva-engine"
        });
        let log_dir = app
            .path()
            .app_log_dir()
            .unwrap_or_else(|_| resource_dir.clone());
        let _ = fs::create_dir_all(&log_dir);
        (exe, Vec::new(), log_dir.join("engine.log"), Some(engine_dir))
    };
    let log = File::create(&log_path)?;
    let mut command = Command::new(&program);
    command
        .args(&args)
        .env("ENGINE_TOKEN", token)
        .env("PORT", port.to_string())
        .env("PARENT_PIPE", "1")
        .stdin(Stdio::piped()) // the engine exits when this pipe closes
        .stdout(log.try_clone()?)
        .stderr(log);
    if let Some(dir) = cwd {
        command.current_dir(dir);
    }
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
            set_window_height,
            open_settings,
            get_settings,
            update_setting
        ])
        .setup(move |app| {
            let config_path = if let Ok(path) = std::env::var("SIVA_ENV_PATH") {
                PathBuf::from(path)
            } else if cfg!(debug_assertions) {
                PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../.env")
            } else {
                let dir = app.path().app_config_dir()?;
                fs::create_dir_all(&dir)?;
                dir.join(".env")
            };
            if let Some(parent) = config_path.parent() {
                let _ = fs::create_dir_all(parent);
            }
            std::env::set_var("SIVA_ENV_PATH", &config_path);

            let port = TcpListener::bind("127.0.0.1:0")
                .and_then(|listener| listener.local_addr())
                .map(|addr| addr.port())
                .unwrap_or(DEFAULT_PORT);
            let child = start_engine(app.handle(), &token, port)?;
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
            let settings = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
            let exit = MenuItem::with_id(app, "exit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &toggle, &settings, &exit])?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().expect("icon").clone())
                .menu(&menu)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => show_main_window(app),
                    "toggle" => {
                        let _ = app.emit("toggle-live", ());
                    }
                    "settings" => {
                        let handle = app.clone();
                        std::thread::spawn(move || {
                            let _ = show_settings_window(&handle);
                        });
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
