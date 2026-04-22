import React from "react";
import { Composition, getInputProps } from "remotion";
import { AudiobookComposition } from "./AudiobookComposition";
import { DEFAULT_THEME } from "../types";

export const RemotionRoot: React.FC = () => {
  const inputProps = getInputProps() as { audioDuration?: number; fps?: number };
  const fps = inputProps?.fps ?? 30;
  const audioDuration = inputProps?.audioDuration ?? 60;
  const durationInFrames = Math.ceil(audioDuration * fps) + fps; // +1s buffer

  return (
    <Composition
      id="Audiobook"
      component={AudiobookComposition as any}
      durationInFrames={durationInFrames}
      fps={fps}
      width={1920}
      height={1080}
      defaultProps={{
        processedWords: [],
        scriptChunks: [],
        theme: DEFAULT_THEME,
        transition: "fade" as const,
        audioDuration,
      }}
    />
  );
};
