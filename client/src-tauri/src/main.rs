#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::process::Command as StdCommand;
use std::sync::Mutex;
use tauri::{ Manager, RunEvent };
use tauri_plugin_shell::{ process::CommandChild, ShellExt };

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

struct ApiPort(Mutex<Option<u16>>);
struct ApiChild(Mutex<Option<CommandChild>>);
struct ApiToken(Mutex<String>);

#[tauri::command]
fn get_api_port(state: tauri::State<ApiPort>) -> Result<u16, String> {
    state.0
        .lock()
        .map_err(|_| "estado da porta indisponível".to_string())?
        .ok_or_else(|| "API ainda não iniciada".to_string())
}

#[tauri::command]
fn get_api_token(state: tauri::State<ApiToken>) -> Result<String, String> {
    state.0
        .lock()
        .map(|t| t.clone())
        .map_err(|_| "estado do token indisponível".to_string())
}

fn kill_sidecar(app_handle: &tauri::AppHandle) {
    let taken = app_handle
        .state::<ApiChild>()
        .0.lock()
        .ok()
        .and_then(|mut g| g.take());

    if let Some(child) = taken {
        let pid = child.pid();

        #[cfg(target_os = "windows")]
        {
            let _ = StdCommand::new("taskkill")
                .args(["/PID", &pid.to_string(), "/T", "/F"])
                .creation_flags(0x0800_0000)
                .output();
        }

        #[cfg(not(target_os = "windows"))]
        {
            let pid_s = pid.to_string();
            let _ = StdCommand::new("pkill").args(["-TERM", "-P", &pid_s]).output();
            let _ = StdCommand::new("kill").args(["-TERM", &pid_s]).output();
            std::thread::sleep(std::time::Duration::from_millis(500));
            let _ = StdCommand::new("pkill").args(["-KILL", "-P", &pid_s]).output();
            let _ = StdCommand::new("kill").args(["-KILL", &pid_s]).output();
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
            let db_path = app_dir.join("disco.db");

            let port = std::net::TcpListener::bind("127.0.0.1:0")?.local_addr()?.port();
            let token = uuid::Uuid::new_v4().simple().to_string();

            let (mut rx, child) = app
                .shell()
                .sidecar("disco-robot-api")?
                .env("DISCO_DB", db_path.to_string_lossy().to_string())
                .env("DISCO_PORT", port.to_string())
                .env("DISCO_API_TOKEN", &token)
                .spawn()?;

            *app.state::<ApiPort>().0.lock().unwrap() = Some(port);
            *app.state::<ApiChild>().0.lock().unwrap() = Some(child);
            *app.state::<ApiToken>().0.lock().unwrap() = token;

            tauri::async_runtime::spawn(async move {
                use tauri_plugin_shell::process::CommandEvent;
                while let Some(ev) = rx.recv().await {
                    match ev {
                        CommandEvent::Stdout(line) | CommandEvent::Stderr(line) => {
                            println!("[sidecar] {}", String::from_utf8_lossy(&line));
                        }
                        CommandEvent::Error(e) => eprintln!("[sidecar:error] {e}"),
                        CommandEvent::Terminated(p) => {
                            eprintln!("[sidecar] TERMINATED code={:?}", p.code);
                        }
                        _ => {}
                    }
                }
            });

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
