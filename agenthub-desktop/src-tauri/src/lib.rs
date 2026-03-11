// AgentHub Desktop Application
// Library crate
// 路径: src-tauri/src/lib.rs

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            tracing::info!("AgentHub Desktop setup complete");

            // Get the main window
            let window = app.get_webview_window("main").unwrap();

            // Set window to show
            window.show().unwrap();

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
