import { useRef, useEffect, useImperativeHandle, forwardRef, useState, useCallback } from "react";
import "./AudioPlayer.css";

export interface AudioPlayerHandle {
  getCurrentTime: () => number;
  getDuration: () => number;
  play: () => void;
  pause: () => void;
}

interface Props {
  audioUrl: string;
  onTimeUpdate: (time: number) => void;
  onEnded?: () => void;
}

function formatTime(s: number): string {
  if (!isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export const AudioPlayer = forwardRef<AudioPlayerHandle, Props>(
  ({ audioUrl, onTimeUpdate, onEnded }, ref) => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [speed, setSpeed] = useState(1);

    useImperativeHandle(ref, () => ({
      getCurrentTime: () => audioRef.current?.currentTime ?? 0,
      getDuration: () => audioRef.current?.duration ?? 0,
      play: () => audioRef.current?.play(),
      pause: () => audioRef.current?.pause(),
    }));

    useEffect(() => {
      const audio = audioRef.current;
      if (!audio) return;

      const onTime = () => {
        setCurrentTime(audio.currentTime);
        onTimeUpdate(audio.currentTime);
      };
      const onLoaded = () => setDuration(audio.duration);
      const onPlay = () => setPlaying(true);
      const onPause = () => setPlaying(false);
      const onEnd = () => { setPlaying(false); onEnded?.(); };

      audio.addEventListener("timeupdate", onTime);
      audio.addEventListener("loadedmetadata", onLoaded);
      audio.addEventListener("play", onPlay);
      audio.addEventListener("pause", onPause);
      audio.addEventListener("ended", onEnd);
      return () => {
        audio.removeEventListener("timeupdate", onTime);
        audio.removeEventListener("loadedmetadata", onLoaded);
        audio.removeEventListener("play", onPlay);
        audio.removeEventListener("pause", onPause);
        audio.removeEventListener("ended", onEnd);
      };
    }, [onTimeUpdate, onEnded]);

    const togglePlay = useCallback(() => {
      const audio = audioRef.current;
      if (!audio) return;
      playing ? audio.pause() : audio.play();
    }, [playing]);

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      const t = Number(e.target.value);
      if (audioRef.current) audioRef.current.currentTime = t;
      setCurrentTime(t);
    };

    const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = Number(e.target.value);
      if (audioRef.current) audioRef.current.volume = v;
      setVolume(v);
    };

    const skip = (delta: number) => {
      if (!audioRef.current) return;
      audioRef.current.currentTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + delta));
    };

    const cycleSpeed = () => {
      const idx = SPEEDS.indexOf(speed);
      const next = SPEEDS[(idx + 1) % SPEEDS.length];
      setSpeed(next);
      if (audioRef.current) audioRef.current.playbackRate = next;
    };

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

    return (
      <div className="audio-player">
        <audio ref={audioRef} src={audioUrl} preload="metadata" />

        <div className="ap-seek-row">
          <span className="ap-time">{formatTime(currentTime)}</span>
          <div className="ap-seek-track">
            <div className="ap-seek-fill" style={{ width: `${progress}%` }} />
            <input
              className="ap-seek-input"
              type="range"
              min={0}
              max={duration || 0}
              step={0.01}
              value={currentTime}
              onChange={handleSeek}
            />
          </div>
          <span className="ap-time">{formatTime(duration)}</span>
        </div>

        <div className="ap-controls-row">
          <div className="ap-volume">
            <span className="ap-icon">{volume === 0 ? "🔇" : volume < 0.5 ? "🔉" : "🔊"}</span>
            <input
              className="ap-volume-input"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={handleVolume}
            />
          </div>

          <div className="ap-main-controls">
            <button className="ap-skip-btn" onClick={() => skip(-10)} title="Rewind 10s">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                <path d="M11.99 5V1l-5 5 5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6h-2c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
                <text x="12" y="16" fontSize="8" textAnchor="middle" fill="currentColor" fontWeight="700">10</text>
              </svg>
            </button>

            <button className="ap-play-btn" onClick={togglePlay}>
              {playing ? (
                <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            <button className="ap-skip-btn" onClick={() => skip(10)} title="Forward 10s">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                <path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z" />
                <text x="12" y="16" fontSize="8" textAnchor="middle" fill="currentColor" fontWeight="700">10</text>
              </svg>
            </button>
          </div>

          <button className="ap-speed-btn" onClick={cycleSpeed} title="Playback speed">
            {speed}×
          </button>
        </div>
      </div>
    );
  }
);

AudioPlayer.displayName = "AudioPlayer";
