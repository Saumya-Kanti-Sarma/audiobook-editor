import React, { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import "./ExportModal.css";

interface ProgressInfo {
  current: number;
  total: number;
  remaining: string;
  pct: number;
  phase: string;
}

interface ProgressResult {
  lastLine: string;
  allLines: string;
  status: string;
}

type Status = "running" | "success" | "error" | "cancelled";

function parseProgress(lines: string): ProgressInfo | null {
  const all = lines.split("\n").reverse();
  for (const line of all) {
    const m = line.match(/Rendered\s+(\d+)\/(\d+),\s*time remaining:\s*(.+)/i);
    if (m) {
      const current = parseInt(m[1]);
      const total = parseInt(m[2]);
      const remaining = m[3].trim();
      const pct = total > 0 ? Math.round((current / total) * 100) : 0;
      return { current, total, remaining, pct, phase: "Rendering" };
    }
    if (line.includes("Bundling")) {
      const bm = line.match(/Bundling\s+(\d+)%/);
      const pct = bm ? parseInt(bm[1]) : 0;
      return { current: pct, total: 100, remaining: "", pct, phase: "Bundling" };
    }
    if (line.includes("Encoded")) {
      return { current: 100, total: 100, remaining: "", pct: 100, phase: "Encoding" };
    }
    if (line.includes("Getting composition")) {
      return { current: 0, total: 100, remaining: "", pct: 0, phase: "Preparing" };
    }
  }
  return null;
}

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<Props> = ({ visible, onClose }) => {
  const [status, setStatus] = useState<Status>("running");
  const [progress, setProgress] = useState<ProgressInfo | null>(null);
  const [errorDetail, setErrorDetail] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!visible) return;
    setStatus("running");
    setProgress(null);
    setErrorDetail("");

    pollRef.current = setInterval(async () => {
      try {
        const result = await invoke<ProgressResult>("get_export_progress");
        console.log("[export poll]", JSON.stringify(result));
        const info = parseProgress(result.allLines);
        if (info) {
          console.log("[export progress parsed]", info);
          setProgress(info);
        }
      } catch (e) {
        console.error("[export poll error]", e);
      }
    }, 800);

    const unlistenDone = listen<string>("export-done", async (e) => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
      setStatus(e.payload as Status);

      try {
        const result = await invoke<ProgressResult>("get_export_progress");
        const info = parseProgress(result.allLines);
        if (info) setProgress(info);
        if (e.payload === "error") {
          const lines = result.allLines.split("\n").filter(Boolean).reverse();
          const errLine = lines.find(l =>
            l.toLowerCase().includes("error") || l.toLowerCase().includes("fail")
          ) || lines[0] || "Unknown error";
          setErrorDetail(errLine);
        }
      } catch { /* ignore */ }
    });

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
      unlistenDone.then((f) => f());
    };
  }, [visible]);

  const handleCancel = async () => {
    try { await invoke("cancel_export"); } catch (e) { console.error(e); }
  };

  if (!visible) return null;

  return (
    <div className="em-overlay">
      <div className="em-modal">

        <div className="em-header">
          {status === "running" && <div className="em-spinner" />}
          {status === "success" && <span className="em-icon em-icon--ok">✓</span>}
          {status === "error" && <span className="em-icon em-icon--err">✗</span>}
          {status === "cancelled" && <span className="em-icon em-icon--err">⊘</span>}
          <div className="em-header-text">
            <span className="em-title">
              {status === "running" && "Exporting Video"}
              {status === "success" && "Export Complete"}
              {status === "error" && "Export Failed"}
              {status === "cancelled" && "Cancelled"}
            </span>
            <span className="em-phase">
              {status === "running" && (progress?.phase ?? "Starting")}
              {status === "success" && "Video saved successfully"}
              {status === "cancelled" && "Export was cancelled"}
            </span>
          </div>
        </div>

        <div className="em-progress-bar">
          <div
            className="em-progress-fill"
            style={{ width: `${status === "success" ? 100 : (progress?.pct ?? 0)}%` }}
          />
        </div>

        {progress && progress.phase === "Rendering" && (
          <div className="em-meta">
            <span>{progress.current} / {progress.total} frames</span>
            {progress.remaining && <span>~{progress.remaining} left</span>}
          </div>
        )}

        {status === "error" && errorDetail && (
          <div className="em-error-detail">{errorDetail}</div>
        )}

        {status === "running" && (
          <div className="em-warning">
            ⚠ Don't close the app — it will stop the export
          </div>
        )}

        <div className="em-actions">
          {status === "running" ? (
            <button className="em-btn em-btn--cancel" onClick={handleCancel}>Cancel</button>
          ) : (
            <button className="em-btn em-btn--done" onClick={onClose}>
              {status === "success" ? "Done" : "Close"}
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
