#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;
use tauri::{ Manager, RunEvent };
use tauri_plugin_shell::{ process::CommandChild, ShellExt };

struct ApiPort(Mutex<Option<u16>>);
struct ApiChild(Mutex<Option<CommandChild>>);
struct ApiToken(Mutex<String>);

#[tauri::command]
fn get_api_port(state: tauri::State<ApiPort>) -> u16 {
    state.0.lock().unwrap().unwrap_or(8000)
}

#[tauri::command]
fn get_api_token(state: tauri::State<ApiToken>) -> String {
    state.0.lock().unwrap().clone()
}

fn kill_sidecar(app_handle: &tauri::AppHandle) {
    if let Some(child) = app_handle.state::<ApiChild>().0.lock().unwrap().take() {
        let pid = child.pid();

        #[cfg(target_os = "windows")]
        {
            let _ = std::process::Command
                ::new("taskkill")
                .args(["/F", "/T", "/PID", &pid.to_string()])
                .output();
        }

        #[cfg(not(target_os = "windows"))]
        {
            let _ = std::process::Command
                ::new("pkill")
                .args(["-TERM", "-P", &pid.to_string()])
                .output();
        }

        let _ = child.kill();
    }
}

fn main() {
    let app = tauri::Builder
        ::default()
        .plugin(tauri_plugin_shell::init())
        .manage(ApiPort(Mutex::new(None)))
        .manage(ApiChild(Mutex::new(None)))
        .manage(ApiToken(Mutex::new(String::new())))
        .setup(|app| {
            let app_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&app_dir)?;
            let db_path = app_dir.join("nekolabs.db");

            let port = std::net::TcpListener
                ::bind("127.0.0.1:0")
                .and_then(|listener| listener.local_addr())
                .map(|addr| addr.port())
                .unwrap_or(8000);

            let token = format!(
                "{:x}-{:x}",
                std::time::SystemTime
                    ::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_nanos(),
                std::process::id()
            );

            let sidecar = app
                .shell()
                .sidecar("disco-robot-api")?
                .env("DISCO_DB", db_path.to_string_lossy().to_string())
                .env("DISCO_PORT", port.to_string())
                .env("DISCO_API_TOKEN", &token);

            let (mut rx, child) = sidecar.spawn()?;

            tauri::async_runtime::spawn(async move {
                while let Some(_event) = rx.recv().await {}
            });

            *app.state::<ApiPort>().0.lock().unwrap() = Some(port);
            *app.state::<ApiChild>().0.lock().unwrap() = Some(child);
            *app.state::<ApiToken>().0.lock().unwrap() = token;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_api_port, get_api_token])
        .build(tauri::generate_context!())
        .expect("error building tauri app");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            kill_sidecar(app_handle);
        }
    });
}
