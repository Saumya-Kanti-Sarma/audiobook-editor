import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProcessedWord, Theme, WordStatus, TransitionType } from "../../types";
import "./PageRenderer.css";

interface Props {
  chunk: string[];
  chunkIndex: number;
  processedWords: ProcessedWord[];
  currentTime: number;
  theme: Theme;
  transition: TransitionType;
}

function getWordStatus(word: ProcessedWord, currentTime: number): WordStatus {
  if (currentTime < word.start) return "future";
  if (currentTime >= word.start && currentTime <= word.end + 0.05) return "current";
  return "past";
}

const TRANSITION_VARIANTS: Record<TransitionType, object> = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  slide: {
    initial: { opacity: 0, y: 40 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -40 },
  },
  zoom: {
    initial: { opacity: 0, scale: 0.92, filter: "blur(8px)" },
    animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
    exit: { opacity: 0, scale: 1.05, filter: "blur(8px)" },
  },
};

export const PageRenderer: React.FC<Props> = ({
  chunk,
  chunkIndex,
  processedWords,
  currentTime,
  theme,
  transition,
}) => {
  const variants = TRANSITION_VARIANTS[transition];

  // Build a lookup for this chunk's words
  const chunkWords = processedWords.filter((w) => w.chunkIndex === chunkIndex);

  return (
    <div className="page-renderer" style={{ background: theme.background }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={chunkIndex}
          className="page-content"
          initial={(variants as any).initial}
          animate={(variants as any).animate}
          exit={(variants as any).exit}
          transition={{ duration: 0.35, ease: "easeInOut" }}
        >
          <div
            className="words-container"
            style={{ fontFamily: theme.fontFamily, fontSize: theme.fontSize }}
          >
            {chunk.map((word, wi) => {
              const pw = chunkWords[wi];
              const status: WordStatus = pw ? getWordStatus(pw, currentTime) : "future";

              return (
                <motion.span
                  key={wi}
                  className={`word word--${status}`}
                  style={{
                    color:
                      status === "current"
                        ? "#ffff"
                        : status === "past"
                          ? theme.pastColor
                          : theme.futureColor,
                  }}
                  animate={
                    status === "current"
                      ? { scale: 1.02, textShadow: `0 0 20px ${theme.currentColor}88` }
                      : { scale: 1, textShadow: "none" }
                  }
                  transition={{ duration: 0.1 }}
                >
                  {word}{" "}
                </motion.span>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
