import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { ProcessedWord, Theme, TransitionType } from "../types";
import { getActiveChunkIndex } from "../utils/transcriptionProcessor";

interface Props {
  processedWords: ProcessedWord[];
  scriptChunks: string[][];
  theme: Theme;
  transition: TransitionType;
  audioDuration: number;
}

function getWordStatus(word: ProcessedWord, currentTime: number) {
  if (currentTime < word.start) return "future";
  if (currentTime >= word.start && currentTime <= word.end + 0.05) return "current";
  return "past";
}

export const AudiobookComposition: React.FC<Props> = ({
  processedWords,
  scriptChunks,
  theme,
  transition: _transition,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  const chunkIndex = getActiveChunkIndex(processedWords, currentTime);
  const chunk = scriptChunks[chunkIndex] ?? [];
  const chunkWords = processedWords.filter((w) => w.chunkIndex === chunkIndex);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: theme.background,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: theme.fontFamily,
        fontSize: theme.fontSize,
        lineHeight: 1.6,
        padding: "80px 120px",
        boxSizing: "border-box",
        textAlign: "center",
      }}
    >
      <div>
        {chunk.map((word, wi) => {
          const pw = chunkWords[wi];
          const status = pw ? getWordStatus(pw, currentTime) : "future";
          const color =
            status === "current"
              ? theme.currentColor
              : status === "past"
                ? theme.pastColor
                : theme.futureColor;

          return (
            <span
              key={wi}
              style={{
                color,
                fontWeight: status === "current" ? 700 : 400,
                display: "inline-block",
                marginRight: "0.25em",
                transform: status === "current" ? "scale(1.08)" : "scale(1)",
                transition: "all 0.1s",
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
