# Concordance
### A Premium Editorial Text Analytics Suite

> *"Where every word counts."*

Concordance is a browser-based text analytics tool that provides real-time word frequency analysis, character density mapping, and reading metrics — all powered by a lightweight, dependency-free Python backend.

Live site link: https://singhsundershyam20-hub.github.io/Concordance-Word-Frequency-Analyser/

---

## Features

### Text Analysis
- **Word Frequency Analysis** — Tokenizes input text and ranks all unique words by occurrence, with visual frequency bars and percentage breakdowns.
- **Character Density Mapping** — Maps alphanumeric character distribution to reveal underlying linguistic patterns.
- **Reading Metrics** — Calculates estimated reading time at an average adult speed of 200 WPM.
- **Detailed Statistics** — Reports total words, unique words, total sentences, character counts (with and without spaces), and the longest and shortest words.

### Input Options
- **Paste text** directly into the editor.
- **Upload a `.txt` file** (up to 1.5 MB) via the file browser or drag-and-drop zone.
- **Stop Word Filtering** — Toggle intelligent filtering of common English stop words for more meaningful thematic insights.
- **Case Sensitivity** — Toggle whether `Word` and `word` are counted as the same token.
- **Word Search** — Filter the frequency table in real-time to find specific words.
- **Keyboard Shortcut** — Press `Ctrl + Enter` to trigger analysis without leaving the keyboard.

### UI & Design
- **Dual Theme** — Toggle between **Obsidian Caviar** (dark) and **Crisp Editorial** (light) modes. Theme preference is persisted via `localStorage`.
- **Glassmorphism Aesthetic** — A sophisticated glass-card dashboard architecture with a luxury editorial identity, built using CSS Variables, Flexbox, and Grid.
- **Typography** — Uses Cormorant Garamond (serif display), Inter (UI), and JetBrains Mono (code/data).
- **Retro Audio Engine** — Synthesized click, jump, and score sound effects powered by the Web Audio API.

### Gamified Word Limit System
Concordance enforces a default **250-word analysis limit** to protect server performance. To raise this limit, users play **The Dino Game** — a custom-built, retro pixel-art runner inspired by the classic Chrome offline game. The score achieved directly translates to an expanded word limit for the session.

**Dino Game Controls:**
| Action | Key / Input |
|---|---|
| Jump | `Space`, `↑`, or tap/click the canvas |
| Duck | `↓` |
| Restart after Game Over | `Space` or `↑` |

Game features include: a pixel-art gentleman dino with a top hat and monocle, pterodactyl enemies, day/night cycle, speed scaling, and a persistent high score saved to `localStorage`.

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | **JavaScript (ES6+)** | Async/Await API calls, DOM manipulation, Web Audio API, Canvas 2D rendering |
| Backend | **Python 3** | `http.server`, `socketserver`, `json`, `re`, `collections.Counter` |
| Styling | **CSS3** | CSS Variables, Flexbox/Grid, Glassmorphism |
| Fonts | **Google Fonts** | Cormorant Garamond, Inter, JetBrains Mono |

No external Python packages are required. The backend runs entirely on the Python standard library.

---

## Project Structure

```
concordance/
├── index.html       # Main application UI
├── style.css        # All styles (theming, layout, components, animations)
├── app.js           # Frontend logic (API calls, rendering, Dino game, audio)
└── server.py        # Python HTTP server and text analysis engine
```

---

## Getting Started

### Prerequisites
- Python 3.x (no additional packages needed)

### Running the App

1. Clone or download the repository so all four files are in the same directory.
2. Open a terminal in that directory and start the server:

```bash
python server.py
```

3. Open your browser and navigate to:

```
http://localhost:8000
```

The server also binds to `0.0.0.0`, so it is accessible from other devices on your local network via your machine's LAN IP address (printed in the terminal on startup).

### Stopping the Server
Press `Ctrl + C` in the terminal.

---

## API Reference

The frontend communicates with the backend via a single endpoint.

**`POST /api/analyze`**

**Request Body (JSON):**
```json
{
  "text": "Your text here...",
  "caseSensitive": false,
  "ignoreStopWords": true
}
```

**Response Body (JSON):**
```json
{
  "totalWords": 120,
  "uniqueWords": 75,
  "totalCharsWithSpaces": 680,
  "totalCharsNoSpaces": 565,
  "totalSentences": 8,
  "avgWordLength": 5.2,
  "readingTimeMin": 0.6,
  "longestWord": "sophisticated",
  "shortestWord": "a",
  "wordFrequencies": [
    { "word": "example", "count": 5, "percentage": 4.17 }
  ],
  "charFrequencies": [
    { "char": "e", "count": 42, "percentage": 7.43 }
  ]
}
```

---

## Backend: How Text Analysis Works

1. **Tokenization** — Words are extracted using the regex `\b[a-zA-Z0-9']+\b`, which captures standard words and contractions (e.g., `don't`, `user's`). Leading/trailing apostrophes are stripped.
2. **Stop Word Filtering** — If enabled, tokens are checked against a curated set of ~130 common English stop words before counting.
3. **Case Normalization** — If case-insensitive mode is active, all tokens are lowercased before counting.
4. **Frequency Counting** — Python's `collections.Counter` provides O(n) frequency mapping.
5. **Sentence Detection** — Sentences are approximated by splitting on `.`, `!`, and `?`.
6. **Character Frequency** — Only alphanumeric characters are counted (spaces and punctuation are excluded).

---

## Performance

- Optimized for files up to **1.5 MB** with near real-time processing.
- The threading TCP server (`socketserver.ThreadingTCPServer`) handles concurrent requests without blocking.
- Address reuse is enabled to prevent restart errors.

---

## License

This project was created as part of an **Innovation Showcase**. All rights reserved by the authors.
