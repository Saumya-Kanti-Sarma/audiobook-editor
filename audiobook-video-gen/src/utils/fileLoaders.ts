import { WordTimestamp } from "../types";

export async function loadJsonFile(file: File): Promise<WordTimestamp[]> {
  const text = await file.text();
  const data = JSON.parse(text);
  // Accept both array root or { words: [...] }
  if (Array.isArray(data)) return data as WordTimestamp[];
  if (Array.isArray(data.words)) return data.words as WordTimestamp[];
  throw new Error("Invalid timestamps JSON format");
}

export async function loadScriptFile(file: File): Promise<string[][]> {
  const text = await file.text();

  // If it's already a JSON file, parse directly
  if (file.name.endsWith(".json")) {
    return JSON.parse(text) as string[][];
  }

  // For .ts files: find '= [' and slice from the '[' onward
  const eqBracket = text.indexOf("= [");
  if (eqBracket === -1) throw new Error("Could not find array assignment in script file");

  let raw = text.slice(eqBracket + 2).trimEnd();
  if (raw.endsWith(";")) raw = raw.slice(0, -1);

  try {
    return JSON.parse(raw) as string[][];
  } catch (e) {
    throw new Error(`Could not parse scriptChunks: ${e}`);
  }
}

export function createAudioUrl(file: File): string {
  return URL.createObjectURL(file);
}
