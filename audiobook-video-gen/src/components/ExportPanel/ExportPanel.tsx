import React, { useState } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { ProcessedWord, Theme, TransitionType } from "../../types";
import { ExportModal } from "../ExportModal/ExportModal";
import "./ExportPanel.css";

interface Props {
  processedWords: ProcessedWord[];
  scriptChunks: string[][];
  audioUrl: string | null;
  audioDuration: number;
  theme: Theme;
  transition: TransitionType;
  onTransitionChange: (t: TransitionType) => void;
}

export const ExportPanel: React.FC<Props> = ({
  processedWords,
  scriptChunks,
  audioUrl,
  audioDuration,
  theme,
  transition,
  onTransitionChange,
}) => {
  const [fps, setFps] = useState<20 | 30 | 60>(30);
  const [exporting, setExporting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const canExport = processedWords.length > 0 && scriptChunks.length > 0 && !!audioUrl;

  const handleExport = async () => {
    if (!canExport) return;
    try {
      const outputPath = await save({
        filters: [{ name: "Video", extensions: ["mp4"] }],
        defaultPath: "audiobook-video.mp4",
      });
      if (!outputPath) return;

      setExporting(true);
      setModalVisible(true);

      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("export_video", {
        payload: JSON.stringify({
          processedWords,
          scriptChunks,
          audioUrl,
          audioDuration,
          theme,
          transition,
          fps,
          outputPath,
        }),
      });
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="export-panel">
        <h3>Export</h3>

        <div className="export-row">
          <label>Transition</label>
          <select value={transition} onChange={(e) => onTransitionChange(e.target.value as TransitionType)}>
            <option value="fade">Fade</option>
            <option value="slide">Slide</option>
            <option value="zoom">Zoom Blur</option>
          </select>
        </div>

        <div className="export-row">
          <label>Frame Rate</label>
          <select value={fps} onChange={(e) => setFps(Number(e.target.value) as 20 | 30 | 60)}>
            <option value={20}>20 fps</option>
            <option value={30}>30 fps</option>
            <option value={60}>60 fps</option>
          </select>
        </div>

        <div className="export-row">
          <label>Resolution</label>
          <span className="export-fixed">1920 × 1080</span>
        </div>

        <button
          className="export-btn"
          onClick={handleExport}
          disabled={!canExport || exporting}
        >
          {exporting ? "Exporting..." : "Export Video"}
        </button>

        {!canExport && (
          <div className="export-hint">Upload all files to enable export</div>
        )}
      </div>

      <ExportModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
};
