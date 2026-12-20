#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
// Paper-only native shell. This app deliberately has NO invoke handlers,
// broker networking, filesystem plugins, or live-order APIs.
fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("Unable to launch thinkandwin-Alpaca Paper shell");
}
