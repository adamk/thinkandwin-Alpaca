#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
// Native read-only Alpaca quote connector. No account writes or order APIs.
mod market;
fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![market::alpaca_chain, market::alpaca_pair])
        .run(tauri::generate_context!())
        .expect("Unable to launch thinkandwin-Alpaca Paper shell");
}
