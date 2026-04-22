use std::process::Command;

/// Resolve npx.cmd path on Windows (where PATH may not be inherited)
fn find_npx() -> String {
    let candidates = vec![
        "npx.cmd",
        "npx",
        r"C:\Program Files\nodejs\npx.cmd",
        r"C:\Program Files (x86)\nodejs\npx.cmd",
    ];

    for candidate in &candidates {
        let result = Command::new(candidate).arg("--version").output();
        if result.is_ok() {
            return candidate.to_string();
        }
    }

    if let Ok(appdata) = std::env::var("APPDATA") {
        let path = format!(r"{}\npm\npx.cmd", appdata);
        if std::path::Path::new(&path).exists() {
            return path;
        }
    }

    "npx.cmd".to_string()
}

/// Get the project root (where package.json lives)
fn get_project_root() -> std::path::PathBuf {
    // In dev: exe is at src-tauri/target/debug/audiobook-video-gen.exe
    // Go up 4 levels to reach the project root (past src-tauri/)
    std::env::current_exe()
        .ok()
        .and_then(|p| {
            p.parent()?.parent()?.parent()?.parent().map(|p| p.to_path_buf())
        })
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_default())
}

#[tauri::command]
async fn export_video(payload: String) -> Result<String, String> {
    let data: serde_json::Value = serde_json::from_str(&payload)
        .map_err(|e| format!("Invalid payload: {e}"))?;

    let output_path = data["outputPath"]
        .as_str()
        .ok_or("Missing outputPath")?
        .to_string();

    let fps = data["fps"].as_u64().unwrap_or(30) as u32;

    // Write props to a temp file for Remotion CLI
    let props_path = std::env::temp_dir().join("audiobook_props.json");
    std::fs::write(&props_path, &payload)
        .map_err(|e| format!("Failed to write props: {e}"))?;

    let npx = find_npx();
    let project_root = get_project_root();

    // Use local node_modules/.bin/remotion directly if available
    let local_remotion = project_root.join("node_modules").join(".bin").join("remotion.cmd");
    let remotion_bin = if local_remotion.exists() {
        local_remotion.to_string_lossy().to_string()
    } else {
        // Fall back to npx with --yes to auto-install if missing
        return Err(format!(
            "Remotion not found at {}. Run 'npm install' in the project directory.",
            local_remotion.display()
        ));
    };

    let status = Command::new(&remotion_bin)
        .args([
            "render",
            "src/remotion/index.ts",
            "Audiobook",
            &output_path,
            "--fps",
            &fps.to_string(),
            "--width",
            "1920",
            "--height",
            "1080",
            "--props",
            props_path.to_str().unwrap_or(""),
        ])
        .current_dir(&project_root)
        .env("PATH", {
            // Inject node path so remotion can find node
            let node_dir = std::path::Path::new(&npx)
                .parent()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();
            format!("{};{}", node_dir, std::env::var("PATH").unwrap_or_default())
        })
        .status()
        .map_err(|e| format!("Failed to run Remotion ('{remotion_bin}'): {e}"))?;

    if status.success() {
        Ok(format!("Exported to {output_path}"))
    } else {
        Err("Remotion render failed. Check the terminal for details.".to_string())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![export_video])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
