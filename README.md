# Voice Journal

A simple voice journaling app built with Expo. Record your thoughts on walks, and get them transcribed, cleaned up, and organized automatically.

## What it does

1. **Record** audio from your phone
2. **Transcribe** using OpenAI Whisper
3. **Process** with Claude to produce:
   - A lightly edited journal entry (preserving your voice)
   - Extracted action items, follow-ups, people, projects, events
   - A concise summary with topic tags
4. **Save** entries locally on your device
5. **Browse** past entries in a simple history view

## Setup

### Prerequisites

- Node.js 18+
- Expo Go app on your phone, or an iOS simulator / Android emulator
- An [OpenAI API key](https://platform.openai.com/api-keys) (for Whisper transcription)
- An [Anthropic API key](https://console.anthropic.com/) (for Claude processing)

### 1. Install the mobile app

```bash
npm install
```

### 2. Set up the backend

The backend is a tiny Express server that proxies API calls so your keys stay off the device.

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and add your API keys:

```
OPENAI_API_KEY=sk-your-key
ANTHROPIC_API_KEY=sk-ant-your-key
PORT=3001
```

### 3. Configure the API URL

The app connects to `http://localhost:3001` by default. If you need a different URL (e.g., your local IP for testing on a physical device), update `app.json`:

```json
"extra": {
  "apiUrl": "http://YOUR_LOCAL_IP:3001"
}
```

To find your local IP: `ifconfig | grep "inet " | grep -v 127.0.0.1`

### 4. Run

Start the backend:

```bash
cd backend
npm run dev
```

In another terminal, start the Expo app:

```bash
npm start
```

Scan the QR code with Expo Go, or press `i` for iOS simulator / `a` for Android emulator.

## How processing works

```
Audio recording (.m4a)
  → OpenAI Whisper API → raw transcript
  → Claude API (single call) → structured JSON containing:
      - title
      - journal entry (lightly edited)
      - summary
      - topics
      - action items / follow-ups
      - people / projects / events mentioned
  → Saved to local SQLite database
```

Each step saves its output before attempting the next, so if processing fails partway through, you never lose data that was already obtained. You can retry failed processing from the entry detail screen.

## Architecture

| Layer | Choice | Why |
|---|---|---|
| Framework | Expo SDK 55 + TypeScript | Modern, stable, managed workflow |
| Navigation | expo-router (file-based) | Zero-config, Expo default |
| Audio | expo-av | Standard Expo audio recording |
| Persistence | expo-sqlite | Structured data, local-first |
| Transcription | OpenAI Whisper API | Best quality for speech-to-text |
| LLM | Claude (Sonnet) | Strong at structured extraction |
| Backend | Express (~100 lines) | Keeps API keys off device |
| Styling | React Native StyleSheet | No extra deps needed |

### Key files

- `src/prompts/journalExtraction.ts` — The LLM prompt. Edit this to change how entries are processed.
- `src/services/pipeline.ts` — The processing pipeline with error recovery.
- `src/db/database.ts` — SQLite schema and CRUD operations.
- `backend/src/server.ts` — The entire backend in one file.

## Data storage

All data is stored locally on the device:
- Audio files in the app's document directory
- Entry metadata in SQLite

Nothing is sent to any server except the audio (to Whisper for transcription) and the transcript text (to Claude for processing).

## TODO (post-MVP)

- [ ] Search entries
- [ ] Favorite/star entries
- [ ] Export entries as text/markdown
- [ ] Dark mode
- [ ] Audio waveform visualization
- [ ] Configurable LLM provider (swap Claude for OpenAI, etc.)
- [ ] Offline transcription option (whisper.cpp)
- [ ] Entry tags / categories
- [ ] Cloud backup (opt-in)
- [ ] Share entries
- [ ] Recording length indicator / warning for very long recordings
