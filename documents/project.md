Build a tauri application that generates audiobook-style videos from word-level transcription data.

### Core Inputs:

accept the following input from user

1. A `.json` file containing word-level timestamps (time-stampes.json):

```json
{
    "word": "Hey",
    "start": 0.031,
    "end": 0.131,
    "score": 0.368
  },
  {
    "word": "guys,",
    "start": 0.151,
    "end": 0.432,
    "score": 0.626
  },
  {
    "word": "welcome",
    "start": 0.653,
    "end": 0.974,
    "score": 0.903
  }...
```

2. A `.ts` file that has an array of scripts (script.ts) :

```ts
export const scriptChunks: string[][] = [
["Hey", "guys,", "welcome", "back", "to",...],
["for", "the", "next", "hour,", "because", ...],
...]
// Each inner array represents one “page” of text to display.
```
3. A single audio file (.wav, .mp3)

---

### Core Features:

#### 1. Timeline Engine

* Parse transcription into a time-synced playback timeline
* Maintain a global `currentTime` synced with audio playback
* Efficient lookup: map words → timestamps using a dictionary/hashmap

---

#### 2. Page Rendering System

* Render ONE chunk (page) at a time
* Each chunk fills the screen (centered, cinematic layout)
* Words should be laid out in a responsive text container (multi-line)

---

#### 3. Word Highlighting Logic

* Highlight words based on current playback time:

  * **Past words** → dim/secondary color
  * **Current word** → bright highlight + optional scale animation
  * **Future words** → default color

* Matching logic:

  * Match words from `scriptChunks` with `transcription.json`
  * Handle punctuation differences gracefully

---

#### 4. Page Transition System

* When last word of chunk finishes:

  * Trigger transition to next chunk
* Transitions:

  * Fade
  * Slide
  * Zoom blur (optional)
* Add slight delay (200–500ms) before switching

---

#### 5. Audio Sync

* Upload an audio file
* Sync playback with text highlighting
* Allow play/pause/seek

---

#### 6. Rendering Engine (IMPORTANT)

* Use **Remotion** (React-based video rendering)
* Each frame should be derived from:

  * currentTime
  * active chunk index
* Ensure deterministic rendering (no runtime drift)

---

#### 7. Export Feature

* Export video in:

  * 1920x1080 (Full HD)
  * 30fps or 60fps
* Use:

  * Remotion Renderer OR
  * FFmpeg pipeline

---

#### 8. Performance Considerations

* Preprocess transcription into:

```ts
{
  word: string;
  start: number;
  end: number;
  chunkIndex: number;
  wordIndex: number;
}
```

* Avoid O(n²) matching during playback
* Use binary search or indexed lookup for current word

---

#### 9. UI Controls

* Upload JSON + scriptChunks
* Upload audio
* Preview player
* Select theme (dark/light, font, colors)
* Export button

---

### Tech Stack:

* Frontend: React + tauri
* Animation: Framer Motion
* Video: Remotion

---

### Bonus Features:

* Karaoke-style underline animation
* Word-by-word fade-in
* Background images or gradients
* Auto line wrapping for cinematic feel
* Subtitle safe margins

---

### Expected Output:

A professional, exportable audiobook video where:

* Text appears page-by-page
* Words highlight in sync with narration
* Smooth transitions between pages
* Final video renders in 1080p

---

Focus on clean architecture and brake .tsx files with saperate .css file for each page/component/UI element, time-based rendering, and smooth UX.

Exporting video should be fast and sould use less resource. 
