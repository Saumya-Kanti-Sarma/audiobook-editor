use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};

lazy_static::lazy_static! {
    static ref RENDER_PID: Arc<Mutex<Option<u32>>> = Arc::new(Mutex::new(None));
    static ref PROGRESS_LOG: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
    static ref EXPORT_STATUS: Arc<Mutex<String>> = Arc::new(Mutex::new(String::new()));
}

fn find_node_bin(bin: &str) -> Option<String> {
    let project_root = get_project_root();
    let local = project_root.join("node_modules").join(".bin").join(format!("{}.cmd", bin));
    if local.exists() { return Some(local.to_string_lossy().to_string()); }
    for c in &[
        format!(r"C:\Program Files\nodejs\{}.cmd", bin),
        format!(r"C:\Program Files (x86)\nodejs\{}.cmd", bin),
    ] {
        if std::path::Path::new(c).exists() { return Some(c.clone()); }
    }
    if let Ok(appdata) = std::env::var("APPDATA") {
        let p = format!(r"{}\npm\{}.cmd", appdata, bin);
        if std::path::Path::new(&p).exists() { return Some(p); }
    }
    None
}

fn get_project_root() -> std::path::PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent()?.parent()?.parent()?.parent().map(|p| p.to_path_buf()))
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_default())
}

fn get_path_env() -> String {
    let mut paths = vec![];
    for c in &[r"C:\Program Files\nodejs", r"C:\Program Files (x86)\nodejs"] {
        if std::path::Path::new(c).exists() { paths.push(c.to_string()); }
    }
    if let Ok(appdata) = std::env::var("APPDATA") {
        paths.push(format!(r"{}\npm", appdata));
    }
    if let Ok(existing) = std::env::var("PATH") { paths.push(existing); }
    paths.join(";")
}

/// Extract a simple string/number field from JSON without full deserialization
fn extract_str<'a>(json: &'a str, key: &str) -> Option<&'a str> {
    let needle = format!("\"{}\":", key);
    let start = json.find(&needle)? + needle.len();
    let rest = json[start..].trim_start();
    if rest.starts_with('"') {
        let inner = &rest[1..];
        let end = inner.find('"')?;
        Some(&inner[..end])
    } else {
        // number — find end
        let end = rest.find(|c: char| c == ',' || c == '}').unwrap_or(rest.len());
        Some(rest[..end].trim())
    }
}

#[tauri::command]
fn get_export_progress() -> serde_json::Value {
    let log = PROGRESS_LOG.lock().unwrap();
    let status = EXPORT_STATUS.lock().unwrap();
    let all_lines = if log.is_empty() {
        let path = std::env::temp_dir().join("audiobook_progress.txt");
        std::fs::read_to_string(&path).unwrap_or_default()
    } else {
        log.join("\n")
    };
    let last_line = all_lines.lines().last().unwrap_or("").to_string();
    serde_json::json!({ "lastLine": last_line, "allLines": all_lines, "status": *status })
}

#[tauri::command]
fn cancel_export() -> Result<(), String> {
    let mut guard = RENDER_PID.lock().map_err(|e| e.to_string())?;
    if let Some(pid) = guard.take() {
        let _ = Command::new("taskkill").args(["/PID", &pid.to_string(), "/F", "/T"]).output();
    }
    *EXPORT_STATUS.lock().unwrap() = "cancelled".to_string();
    Ok(())
}

#[tauri::command]
async fn export_video(app: AppHandle, payload: String) -> Result<(), String> {
    // Extract small scalar fields without deserializing the whole 1MB payload
    let output_path = extract_str(&payload, "outputPath")
        .ok_or("Missing outputPath")?.to_string();
    let fps: u32 = extract_str(&payload, "fps")
        .and_then(|s| s.parse().ok()).unwrap_or(30);
    let audio_duration: f64 = extract_str(&payload, "audioDuration")
        .and_then(|s| s.parse().ok()).unwrap_or(60.0);

    // Write the full payload directly to props file — no re-serialization
    let props_path = std::env::temp_dir().join("audiobook_props.json");
    std::fs::write(&props_path, payload.as_bytes())
        .map_err(|e| format!("Failed to write props: {e}"))?;

    // Reset shared state
    { let mut log = PROGRESS_LOG.lock().unwrap(); log.clear(); log.push("Starting...".to_string()); }
    *EXPORT_STATUS.lock().unwrap() = "running".to_string();

    let remotion_bin = find_node_bin("remotion")
        .ok_or_else(|| "Remotion not found. Run 'npm install'.".to_string())?;
    let project_root = get_project_root();
    let path_env = get_path_env();

    let _ = audio_duration; // used via props file

    let mut child = Command::new(&remotion_bin)
        .args([
            "render",
            "src/remotion/index.ts",
            "Audiobook",
            &output_path,
            "--fps", &fps.to_string(),
            "--width", "1920",
            "--height", "1080",
            "--props", props_path.to_str().unwrap_or(""),
        ])
        .current_dir(&project_root)
        .env("PATH", &path_env)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start Remotion: {e}"))?;

    { *RENDER_PID.lock().unwrap() = Some(child.id()); }

    // Remotion writes progress to stdout on Windows
    if let Some(stdout) = child.stdout.take() {
        let log_ref = PROGRESS_LOG.clone();
        let progress_path = std::env::temp_dir().join("audiobook_progress.txt");
        let _ = std::fs::write(&progress_path, "");
        std::thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines().flatten() {
                let line = line.trim().to_string();
                if line.is_empty() { continue; }
                log_ref.lock().unwrap().push(line.clone());
                if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&progress_path) {
                    let _ = writeln!(f, "{}", line);
                }
            }
        });
    }
    if let Some(stderr) = child.stderr.take() {
        std::thread::spawn(move || { BufReader::new(stderr).lines().for_each(|_| {}); });
    }

    let pid_store = RENDER_PID.clone();
    let status_ref = EXPORT_STATUS.clone();
    let window = app.get_webview_window("main").ok_or("No main window")?;

    std::thread::spawn(move || {
        let result = child.wait();
        { *pid_store.lock().unwrap() = None; }

        if status_ref.lock().unwrap().as_str() == "cancelled" {
            let _ = window.emit("export-done", "cancelled");
            return;
        }
        match result {
            Ok(s) if s.success() => {
                *status_ref.lock().unwrap() = "success".to_string();
                let _ = window.emit("export-done", "success");
            }
            Ok(s) => {
                let last = PROGRESS_LOG.lock().unwrap().last().cloned().unwrap_or_default();
                eprintln!("Remotion failed (code {:?}): {}", s.code(), last);
                *status_ref.lock().unwrap() = "error".to_string();
                let _ = window.emit("export-done", "error");
            }
            Err(e) => {
                eprintln!("Wait error: {e}");
                *status_ref.lock().unwrap() = "error".to_string();
                let _ = window.emit("export-done", "error");
            }
        }
    });

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![export_video, cancel_export, get_export_progress])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
