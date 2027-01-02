use std::time::Duration;
use tauri_plugin_updater::UpdaterExt;

async fn latest(app: &tauri::AppHandle, seconds: u64) -> Result<Option<tauri_plugin_updater::Update>, String> {
    let updater = app.updater_builder()
        .timeout(Duration::from_secs(seconds))
        .build().map_err(|e| e.to_string())?;
    updater.check().await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_native_update(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let version = latest(&app, 15).await?.map(|update| update.version);
    Ok(serde_json::json!({ "version": version }))
}

#[tauri::command]
async fn install_native_update(app: tauri::AppHandle, version: String) -> Result<(), String> {
    // Never accept a URL, executable path or signature from the webview.
    let update = latest(&app, 300).await?.ok_or("No update available")?;
    let prefix = format!("https://github.com/wengqidaifeng-code/final-exam-hub/releases/download/v{version}/");
    if update.version != version || !update.download_url.as_str().starts_with(&prefix) {
        return Err("Release changed, check again".into());
    }
    update.download_and_install(|_, _| {}, || {}).await.map_err(|e| e.to_string())?;
    app.restart()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![check_native_update, install_native_update])
        .run(tauri::generate_context!())
        .expect("error while running Final Exam Hub desktop application");
}
