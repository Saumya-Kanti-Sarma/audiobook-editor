import { useRef, useEffect, useImperativeHandle, forwardRef } from "react";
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

export const AudioPlayer = forwardRef<AudioPlayerHandle, Props>(
  ({ audioUrl, onTimeUpdate, onEnded }, ref) => {
    const audioRef = useRef<HTMLAudioElement>(null);

    useImperativeHandle(ref, () => ({
      getCurrentTime: () => audioRef.current?.currentTime ?? 0,
      getDuration: () => audioRef.current?.duration ?? 0,
      play: () => audioRef.current?.play(),
      pause: () => audioRef.current?.pause(),
    }));

    useEffect(() => {
      const audio = audioRef.current;
      if (!audio) return;
      const handler = () => onTimeUpdate(audio.currentTime);
      audio.addEventListener("timeupdate", handler);
      return () => audio.removeEventListener("timeupdate", handler);
    }, [onTimeUpdate]);

    return (
      <div className="audio-player">
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={onEnded}
          controls
          className="audio-element"
        />
      </div>
    );
  }
);

AudioPlayer.displayName = "AudioPlayer";
