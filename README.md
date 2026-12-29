# SIVA

SIVA is a desktop voice assistant (Tauri 2 + React + Python Pipecat) with Gnani multi-language speech and any OpenAI-compatible AI endpoint. See `SIVA_SPEC.md` for the full design.

## Setup (Windows)

Prerequisites: Python 3.12+, Node.js 24+, Rust (MSVC toolchain), Microsoft C++ Build Tools. Run these from the project folder.

```powershell
python -m venv .venv
.\.venv\Scripts\pip install -r engine\requirements.txt
copy .env.example .env
```

Edit `.env` and set SIVA's `GNANI_API_KEY` plus the AI endpoint (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, default `http://localhost:4000` / `claude-local`), or enter them in the Settings window after launch. `.env` is ignored by git, so never commit it.

Install desktop dependencies:

```powershell
cd desktop
npm install
```

## Run the app

```powershell
cd desktop
npm run tauri dev
```

The first Rust build takes a few minutes. The engine log is at `engine.log` in the project root.

The floating glass card shows the status and controls (Live, Screen, Mute, Transcript, Settings, Quit). Drag anywhere outside the buttons to move it; Ctrl/Cmd+Shift+Space starts/stops Live, and in Hold-to-talk mode hold it to talk. Hold-to-talk is the default talk mode: while live, hold **Hold to talk** (or the shortcut) to send audio and release to finish. Switch to Hands-free in Settings if you want the microphone always listening. The Transcript button opens the live transcript drawer for you and SIVA, with a Clear button that resets the transcript and live AI context without stopping. The Settings gear opens a separate Settings window with a sidebar for General (theme, shortcut), Audio (microphone, speaker, talk mode), AI & LLM (base URL, API key, model, connection test, screen, system prompt) and Speech (Gnani API key, STT/TTS models, voices and languages). On first run, if required settings are missing, the main bar shows **Setup needed** and Settings opens automatically; after saving, later launches go straight to the existing setup. STT auto-detects the language you speak without forcing English; TTS answers in that language with the same voice (`timbre-v3.0`, default `Avinash`). Use **Mute** to pause the microphone without ending the session. On-demand screenshots are off by default; click **Screen off** to allow them.

## Run only the engine

```powershell
.\.venv\Scripts\python engine\server.py
```

Check it in another terminal:

```powershell
Invoke-WebRequest http://127.0.0.1:7860/health
```

## Checks

Frontend build and typecheck:

```powershell
cd desktop
npm run build
```

Rust check:

```powershell
cd desktop\src-tauri
cargo check
```

## Standalone installers

Build the bundled Python engine and installers from `desktop`:

```powershell
npm run build:engine
npm run tauri build
```

`build:engine` uses PyInstaller to create `desktop/src-tauri/engine-dist/siva-engine/`, which Tauri bundles as a resource. Installers are written to `desktop/src-tauri/target/release/bundle/` (`nsis`/`msi` on Windows, `dmg`/`macos` on macOS). In an installed build, settings are stored in the OS app config folder (`%APPDATA%\com.siva.voice\.env` on Windows, `~/Library/Application Support/com.siva.voice/.env` on macOS) instead of the project `.env`.

macOS installers must be built on macOS; `.github/workflows/release.yml` builds Windows x64, macOS x64 and macOS arm64 artifacts on GitHub Actions (manual dispatch or `v*` tags). macOS builds are unsigned unless signing/notarization credentials are configured.

## macOS notes

Use `python3`, `.venv/bin/pip`, `.venv/bin/python` and `cp .env.example .env` instead of the Windows paths. `npm` and `cargo` commands are the same.
