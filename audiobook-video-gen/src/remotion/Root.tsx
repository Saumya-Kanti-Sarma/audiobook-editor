import React from "react";
import { Composition } from "remotion";
import { AudiobookComposition } from "./AudiobookComposition";
import { DEFAULT_THEME } from "../types";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Audiobook"
      component={AudiobookComposition as any}
      durationInFrames={1800}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        processedWords: [],
        scriptChunks: [],
        theme: DEFAULT_THEME,
        transition: "fade" as const,
        audioDuration: 60,
      }}
    />
  );
};
