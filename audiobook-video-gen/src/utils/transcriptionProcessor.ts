import { WordTimestamp, ProcessedWord } from "../types";

/** Strip punctuation for fuzzy matching */
export function normalize(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9']/g, "");
}

/**
 * Build a flat ProcessedWord[] from scriptChunks + timestamps.
 * Uses a greedy sequential match so order is preserved.
 */
export function buildProcessedWords(
  scriptChunks: string[][],
  timestamps: WordTimestamp[]
): ProcessedWord[] {
  const processed: ProcessedWord[] = [];
  let tsIndex = 0;

  for (let ci = 0; ci < scriptChunks.length; ci++) {
    const chunk = scriptChunks[ci];
    for (let wi = 0; wi < chunk.length; wi++) {
      const scriptWord = chunk[wi];
      const normScript = normalize(scriptWord);

      // Advance timestamp pointer to find a match
      let matched = false;
      for (let lookahead = 0; lookahead < 5 && tsIndex + lookahead < timestamps.length; lookahead++) {
        const ts = timestamps[tsIndex + lookahead];
        if (normalize(ts.word) === normScript) {
          processed.push({
            word: scriptWord,
            start: ts.start,
            end: ts.end,
            chunkIndex: ci,
            wordIndex: wi,
            normalized: normScript,
          });
          tsIndex += lookahead + 1;
          matched = true;
          break;
        }
      }

      if (!matched) {
        // Fallback: interpolate timing from neighbors
        const prev = processed[processed.length - 1];
        const start = prev ? prev.end + 0.05 : 0;
        processed.push({
          word: scriptWord,
          start,
          end: start + 0.2,
          chunkIndex: ci,
          wordIndex: wi,
          normalized: normScript,
        });
      }
    }
  }

  return processed;
}

/**
 * Binary search: find the index of the currently active word at `time`.
 * Returns -1 if before first word.
 */
export function findCurrentWordIndex(words: ProcessedWord[], time: number): number {
  let lo = 0;
  let hi = words.length - 1;
  let result = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid].start <= time) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  // Confirm the word is still "active" (time < end + small buffer)
  if (result >= 0 && time > words[result].end + 0.05) {
    return result; // still "past" — caller decides
  }

  return result;
}

/** Get the chunk index that should be visible at a given time */
export function getActiveChunkIndex(words: ProcessedWord[], time: number): number {
  const idx = findCurrentWordIndex(words, time);
  if (idx < 0) return 0;
  return words[idx].chunkIndex;
}
