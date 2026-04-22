import { useState, useRef } from "react";
import { FileUploader } from "./components/FileUploader/FileUploader";
import { ThemeSelector } from "./components/ThemeSelector/ThemeSelector";
import { ExportPanel } from "./components/ExportPanel/ExportPanel";
import { PageRenderer } from "./components/PageRenderer/PageRenderer";
import { AudioPlayer, AudioPlayerHandle } from "./components/AudioPlayer/AudioPlayer";
import { loadJsonFile, loadScriptFile, createAudioUrl } from "./utils/fileLoaders";
import { buildProcessedWords, getActiveChunkIndex } from "./utils/transcriptionProcessor";
import { DEFAULT_THEME, Theme, TransitionType, ProcessedWord, WordTimestamp } from "./types";
import "./App.css";

function App() {
  const [timestamps, setTimestamps] = useState<WordTimestamp[]>([]);
  const [scriptChunks, setScriptChunks] = useState<string[][]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [processedWords, setProcessedWords] = useState<ProcessedWord[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [transition, setTransition] = useState<TransitionType>("fade");

  const audioRef = useRef<AudioPlayerHandle>(null);

  const handleTimestampsFile = async (file: File) => {
    try {
      const data = await loadJsonFile(file);
      setTimestamps(data);
      if (scriptChunks.length > 0) {
        setProcessedWords(buildProcessedWords(scriptChunks, data));
      }
    } catch (err) {
      alert(`Failed to load timestamps: ${err}`);
    }
  };

  const handleScriptFile = async (file: File) => {
    try {
      const chunks = await loadScriptFile(file);
      setScriptChunks(chunks);
      if (timestamps.length > 0) {
        setProcessedWords(buildProcessedWords(chunks, timestamps));
      }
    } catch (err) {
      alert(`Failed to load script: ${err}`);
    }
  };

  const handleAudioFile = (file: File) => {
    setAudioFile(file);
    setAudioUrl(createAudioUrl(file));
  };

  const activeChunkIndex = processedWords.length > 0 ? getActiveChunkIndex(processedWords, currentTime) : 0;
  const activeChunk = scriptChunks[activeChunkIndex] ?? [];

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="app-title">Audiobook Video Generator</h1>

        <section className="section">
          <h2>Files</h2>
          <FileUploader
            label="Timestamps JSON"
            accept=".json"
            onFile={handleTimestampsFile}
            fileName={timestamps.length > 0 ? `${timestamps.length} words` : undefined}
          />
          <FileUploader
            label="Script Chunks (.ts / .json)"
            accept=".ts,.json"
            onFile={handleScriptFile}
            fileName={scriptChunks.length > 0 ? `${scriptChunks.length} pages` : undefined}
          />
          <FileUploader
            label="Audio File"
            accept=".mp3,.wav"
            onFile={handleAudioFile}
            fileName={audioFile?.name}
          />
        </section>

        <section className="section">
          <ThemeSelector theme={theme} onChange={setTheme} />
        </section>

        <section className="section">
          <ExportPanel
            processedWords={processedWords}
            scriptChunks={scriptChunks}
            audioUrl={audioUrl}
            audioDuration={audioRef.current?.getDuration() ?? 0}
            theme={theme}
            transition={transition}
            onTransitionChange={setTransition}
          />
        </section>
      </aside>

      <main className="preview">
        <div className="preview-stage">
          {processedWords.length > 0 && scriptChunks.length > 0 ? (
            <PageRenderer
              chunk={activeChunk}
              chunkIndex={activeChunkIndex}
              processedWords={processedWords}
              currentTime={currentTime}
              theme={theme}
              transition={transition}
            />
          ) : (
            <div className="preview-placeholder">
              <div className="preview-placeholder-icon">📖</div>
              <div className="preview-placeholder-text">Upload files to preview</div>
            </div>
          )}
        </div>

        {audioUrl && (
          <AudioPlayer
            ref={audioRef}
            audioUrl={audioUrl}
            onTimeUpdate={setCurrentTime}
          />
        )}
      </main>
    </div>
  );
}

export default App;
