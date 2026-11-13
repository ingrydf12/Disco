use tauri::Manager;
use tauri_plugin_shell::ShellExt;
use std::sync::Mutex;

struct ApiPort(Mutex<Option<u16>>);

#[tauri::command]
fn get_api_port(state: tauri::State<ApiPort>) -> u16 {
    state.0.lock().unwrap().unwrap_or(8000)
}

fn main() {
    tauri::Builder
        ::default()
        .plugin(tauri_plugin_shell::init())
        .manage(ApiPort(Mutex::new(None)))
        .setup(|app| {
            let app_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&app_dir)?;
            let db_path = app_dir.join("nekolabs.db");

            let port = portpicker::pick_unused_port().unwrap_or(8000);

            let sidecar = app
                .shell()
                .sidecar("neko-api")?
                .env("NEKO_DB", db_path.to_string_lossy().to_string())
                .env("NEKO_PORT", port.to_string());

            let (_rx, _child) = sidecar.spawn()?;

            let state = app.state::<ApiPort>();
            *state.0.lock().unwrap() = Some(port);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_api_port])
        .run(tauri::generate_context!())
        .expect("error running tauri app");
}
