#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_opener::init());

    // Mobile-only plugins
    #[cfg(mobile)]
    let builder = builder
        .plugin(tauri_plugin_barcode_scanner::init())
        .plugin(tauri_plugin_biometric::init())
        .plugin(tauri_plugin_qshare_nfc::init())
        .plugin(tauri_plugin_qshare_ble::init())
        .plugin(tauri_plugin_qshare_update::init());

    builder
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
