import { ProcessedWord, Theme, TransitionType } from "../types";

export interface ExportOptions {
  processedWords: ProcessedWord[];
  scriptChunks: string[][];
  audioUrl: string;
  audioDuration: number;
  theme: Theme;
  transition: TransitionType;
  fps: 30 | 60;
  outputPath: string;
}

/**
 * Triggers video export via Tauri backend command.
 * The Rust side will invoke Remotion CLI / FFmpeg.
 */
export async function exportVideo(options: ExportOptions): Promise<void> {
  const { invoke } = await import("@tauri-apps/api/core");

  await invoke("export_video", {
    payload: JSON.stringify(options),
  });
}
