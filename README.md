# Spotify Song Logo & Live Lyrics

A lightweight Windows desktop & web app that syncs in real time with your Spotify playback — displaying the song's cover art, real-time synced lyrics, interactive playback controls, and a Spotify-style fullscreen Canvas mode.

## Features

- **Automatic Real-Time Spotify Sync:** Reads your currently playing Spotify track directly from Windows Media Session (`Spotify.exe` or browser Spotify) — no Spotify API key or OAuth setup required.
- **Multi-Region Synced Lyrics:** Automatically searches timestamped LRC lyrics across **LRCLIB**, **QQ Music (QQ音乐)**, **NetEase Cloud Music (网易云音乐)**, **KuGou (酷狗音乐)**, **Deezer**, and **lyrics.ovh** with full UTF-8 support.
- **Click-to-Seek Lyrics & Playback Controls:** Click any synced lyric line, drag the playback slider, or use **Previous / Play-Pause / Next** to control Spotify directly in real time.
- **Import `.lrc` Lyrics:** Click **Edit → Import .lrc** (or drag and drop a `.lrc` file) to load custom timestamped lyrics saved per song.
- **Fullscreen Canvas Mode:**
  - Full-bleed vertical fullscreen Canvas with Spotify-style bottom track HUD, frosted-glass synced lyrics, and playback controls.
  - Preserves 9:16 aspect ratio over a blurred ambient cover-art backdrop on horizontal/landscape screens.
  - Drag and drop any `.mp4` / `.webm` Canvas clip (or attach via **Canvas Video**) to loop it per song.
- **Customizable Layouts & Size Editor:** Switch between **Horizontal**, **Vertical**, and **Fullscreen (Canvas)** modes, customize logo shape (`Rounded`, `Square`, `Circle`), and fine-tune window dimensions and font size.
- **Portable Single `.exe`:** Self-contained `SpotifySongLogo.exe` launches the local server silently and opens the app in Chrome (with a Windows system tray menu).

## Quick Start

### Option 1: GitHub Pages (No Local Server Required)
1. Upload this folder to your GitHub repository.
2. In GitHub, open **Settings → Pages → Source: Deploy from a branch**, select **`main`** and **`/ (root)`**, then click **Save**.
3. Open your live `https://<your-username>.github.io/<repo>/` page.
4. Click **Connect Spotify**, copy the shown **Redirect URI**, add it to a free app at [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), paste your **Client ID**, and click **Login with Spotify**.

### Option 2: Run the Standalone Windows x64 Desktop App (Zero Setup, No External Browser)
Download and double-click `SpotifySongLogo-x64.exe` — a native Windows x64 WebView2 app (no external browser needed, dark title bar, `F11` native fullscreen, automatic Spotify sync).

### Option 3: Install on iPhone / iPad (iOS) & macOS
- **iOS (Safari):** Open `https://angyinpeng149-cloud.github.io/myLyrics/` → tap **Share** → **Add to Home Screen** to install as a fullscreen standalone iOS app with its own icon.
- **macOS (Safari 17+):** Open the URL in Safari → **File → Add to Dock** to install as a standalone Mac app.
- **macOS Native `.app` (Swift WKWebView):** On any Mac, run `cd mac-app && bash build-mac.sh` to compile a native `SpotifySongLogo.app` bundle.

### Option 4: Run the PowerShell Server Directly
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```
Then open `http://localhost:3456/` in your browser.

### Rebuild `SpotifySongLogo.exe` from Source
Uses Windows' built-in `.NET` C# compiler (`csc.exe`) with zero external dependencies:
```powershell
powershell -ExecutionPolicy Bypass -File .\build-exe.ps1
```

## Project Structure

- `serve.ps1` — Zero-dependency PowerShell HTTP server (Windows Media Session sync, playback controls, multi-region lyrics)
- `public/index.html`, `public/style.css`, `public/app.js` — Frontend UI
- `launcher/SpotifySongLogo.cs` — Native C# Windows tray launcher
- `build-exe.ps1` — Icon generator & single-file `.exe` compiler
- `SpotifySongLogo.exe` — Prebuilt portable Windows executable
