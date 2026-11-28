const DEFAULT_IFRAME =
  '<iframe data-testid="embed-iframe" style="border-radius:12px" src="https://open.spotify.com/embed/track/0fu9Vvp8bOBtB1IEv7JHsB?utm_source=generator&si=e96c71c49f024974" width="100%" height="352" frameBorder="0" allowfullscreen="" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>';

const STORAGE_PREFIX = 'spotify-song-logo:lyrics:';
const LAYOUT_STORAGE_KEY = 'spotify-song-logo:layout';
const SIZE_STORAGE_KEY = 'spotify-song-logo:sizes';
const LIVE_STORAGE_KEY = 'spotify-song-logo:live';
const CANVAS_API_STORAGE_KEY = 'spotify-song-logo:canvas-api';
const CANVAS_BG_MODE_KEY = 'spotify-song-logo:canvas-bg-mode';
const SP_CLIENT_ID_KEY = 'spotify-song-logo:sp-client-id';
const SP_TOKEN_KEY = 'spotify-song-logo:sp-token';
const SP_VERIFIER_KEY = 'spotify-song-logo:sp-verifier';
const CANVAS_DB_NAME = 'spotify-song-logo-canvas-db';
const CANVAS_STORE_NAME = 'videos';

const DEFAULT_SIZES = {
  logoSize: 340,
  lyricsWidth: 440,
  lyricsHeight: 340,
  lyricsFont: 16,
};

const SIZE_PRESETS = {
  compact: { logoSize: 220, lyricsWidth: 320, lyricsHeight: 220, lyricsFont: 14 },
  default: { ...DEFAULT_SIZES },
  large: { logoSize: 440, lyricsWidth: 560, lyricsHeight: 440, lyricsFont: 20 },
};

const stage = document.querySelector('.stage');
const logoFrame = document.getElementById('logoFrame');
const canvasBgBlur = document.getElementById('canvasBgBlur');
const artistBgImage = document.getElementById('artistBgImage');
const songLogo = document.getElementById('songLogo');
const canvasVideo = document.getElementById('canvasVideo');
const canvasTopBar = document.getElementById('canvasTopBar');
const bgCanvasBtn = document.getElementById('bgCanvasBtn');
const bgArtistBtn = document.getElementById('bgArtistBtn');
const topLyricsBtn = document.getElementById('topLyricsBtn');
const emptyState = document.getElementById('emptyState');
const statusMsg = document.getElementById('statusMsg');
const copyUrlBtn = document.getElementById('copyUrlBtn');
const zenBtn = document.getElementById('zenBtn');
const exitZenBtn = document.getElementById('exitZenBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const canvasVideoBtn = document.getElementById('canvasVideoBtn');
const canvasDrawer = document.getElementById('canvasDrawer');
const canvasFileInput = document.getElementById('canvasFileInput');
const canvasUrlForm = document.getElementById('canvasUrlForm');
const canvasUrlInput = document.getElementById('canvasUrlInput');
const canvasApiForm = document.getElementById('canvasApiForm');
const canvasApiInput = document.getElementById('canvasApiInput');
const copySongUrlBtn = document.getElementById('copySongUrlBtn');
const getCanvasBtn = document.getElementById('getCanvasBtn');
const clearCanvasBtn = document.getElementById('clearCanvasBtn');
const spotifyAuthBtn = document.getElementById('spotifyAuthBtn');
const spotifyAuthDrawer = document.getElementById('spotifyAuthDrawer');
const spotifyAuthForm = document.getElementById('spotifyAuthForm');
const spotifyClientIdInput = document.getElementById('spotifyClientIdInput');
const spotifyRedirectUriEl = document.getElementById('spotifyRedirectUri');
const copyRedirectBtn = document.getElementById('copyRedirectBtn');
const spotifyLogoutBtn = document.getElementById('spotifyLogoutBtn');
const canvasHud = document.getElementById('canvasHud');
const canvasMiniCover = document.getElementById('canvasMiniCover');
const canvasTrackTitle = document.getElementById('canvasTrackTitle');
const canvasTrackArtist = document.getElementById('canvasTrackArtist');
const canvasSeekSlider = document.getElementById('canvasSeekSlider');
const canvasTimeCur = document.getElementById('canvasTimeCur');
const canvasTimeDur = document.getElementById('canvasTimeDur');
const liveSeekSlider = document.getElementById('liveSeekSlider');
const mediaActionButtons = document.querySelectorAll('[data-media-action]');
const shapeButtons = document.querySelectorAll('[data-shape]');
const layoutButtons = document.querySelectorAll('[data-layout]');

// Lyrics elements
const lyricsPanel = document.getElementById('lyricsPanel');
const lyricsToggleBtn = document.getElementById('lyricsToggleBtn');
const lyricsSource = document.getElementById('lyricsSource');
const searchLyricsBtn = document.getElementById('searchLyricsBtn');
const lyricsSearchForm = document.getElementById('lyricsSearchForm');
const lyricsSearchTrack = document.getElementById('lyricsSearchTrack');
const lyricsSearchArtist = document.getElementById('lyricsSearchArtist');
const lyricsBody = document.getElementById('lyricsBody');
const lyricsPlaceholder = document.getElementById('lyricsPlaceholder');
const lyricsText = document.getElementById('lyricsText');
const copyLyricsBtn = document.getElementById('copyLyricsBtn');
const editLyricsBtn = document.getElementById('editLyricsBtn');
const lyricsEditor = document.getElementById('lyricsEditor');
const lyricsTextarea = document.getElementById('lyricsTextarea');
const lrcFileInput = document.getElementById('lrcFileInput');
const cancelLyricsBtn = document.getElementById('cancelLyricsBtn');
const saveLyricsBtn = document.getElementById('saveLyricsBtn');
const liveFooter = document.getElementById('liveFooter');
const liveStatus = document.getElementById('liveStatus');
const liveTime = document.getElementById('liveTime');
const liveProgressFill = document.getElementById('liveProgressFill');

// Size editor elements
const sizeEditorBtn = document.getElementById('sizeEditorBtn');
const sizeEditor = document.getElementById('sizeEditor');
const logoSizeRange = document.getElementById('logoSizeRange');
const lyricsWidthRange = document.getElementById('lyricsWidthRange');
const lyricsHeightRange = document.getElementById('lyricsHeightRange');
const lyricsFontRange = document.getElementById('lyricsFontRange');
const logoSizeVal = document.getElementById('logoSizeVal');
const lyricsWidthVal = document.getElementById('lyricsWidthVal');
const lyricsHeightVal = document.getElementById('lyricsHeightVal');
const lyricsFontVal = document.getElementById('lyricsFontVal');
const presetButtons = document.querySelectorAll('[data-preset]');
const resetSizeBtn = document.getElementById('resetSizeBtn');

let currentImageUrl = '';
let currentCanonicalUrl = '';
let currentLyrics = '';
let currentRawLyrics = '';
let currentSyncedLines = [];
let activeLineIndex = -1;
let lastDetectedTrack = '';
let lastDetectedArtist = '';

// Live Sync state
let liveSyncEnabled = false;
let livePollTimer = null;
let liveRafId = null;
let liveTrackKey = '';
let livePlaying = false;
let liveBasePosition = 0;
let liveDuration = 0;
let liveLastSyncMs = 0;
let isUserSeeking = false;
let currentCanvasObjectUrl = '';
let useStaticSpotifyMode = false;
let liveSpotifyTrackUrl = '';
let liveSpotifyArtistId = '';
let currentArtistImageUrl = '';
let canvasBgMode = 'canvas'; // 'canvas' | 'artist'
const artistImageCache = new Map();

// --- Spotify Web API (PKCE OAuth) for Serverless / GitHub Pages Mode ---
function getSpotifyRedirectUri() {
  return window.location.origin + window.location.pathname;
}

function getStoredSpotifyToken() {
  try {
    const raw = localStorage.getItem(SP_TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSpotifyToken(tokenObj) {
  try {
    localStorage.setItem(SP_TOKEN_KEY, JSON.stringify(tokenObj));
  } catch {}
}

function clearSpotifyToken() {
  try {
    localStorage.removeItem(SP_TOKEN_KEY);
  } catch {}
}

function randomString(len) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join('');
}

async function sha256Base64Url(plain) {
  const data = new TextEncoder().encode(plain);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function startSpotifyPkceLogin(clientId) {
  const verifier = randomString(64);
  const challenge = await sha256Base64Url(verifier);
  try {
    localStorage.setItem(SP_CLIENT_ID_KEY, clientId);
    sessionStorage.setItem(SP_VERIFIER_KEY, verifier);
  } catch {}

  const authParams = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: getSpotifyRedirectUri(),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: 'user-read-currently-playing user-read-playback-state user-modify-playback-state',
  });
  window.location.href = `https://accounts.spotify.com/authorize?${authParams.toString()}`;
}

async function handleSpotifyOAuthCallback() {
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get('code');
  if (!code) return false;

  const clientId = localStorage.getItem(SP_CLIENT_ID_KEY) || '';
  const verifier = sessionStorage.getItem(SP_VERIFIER_KEY) || '';
  if (!clientId || !verifier) return false;

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: getSpotifyRedirectUri(),
      code_verifier: verifier,
    });
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) throw new Error('Token exchange failed');
    const data = await res.json();
    saveSpotifyToken({
      access_token: data.access_token,
      refresh_token: data.refresh_token || '',
      expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000 - 30000,
    });
    sessionStorage.removeItem(SP_VERIFIER_KEY);
    // Clean ?code=... from URL
    window.history.replaceState({}, document.title, getSpotifyRedirectUri());
    return true;
  } catch {
    setStatus('Spotify login failed. Double-check your Client ID and Redirect URI.', true);
    return false;
  }
}

async function getValidSpotifyAccessToken() {
  const tok = getStoredSpotifyToken();
  if (!tok || !tok.access_token) return null;
  if (Date.now() < (tok.expires_at || 0)) return tok.access_token;
  if (!tok.refresh_token) return null;

  const clientId = localStorage.getItem(SP_CLIENT_ID_KEY) || '';
  if (!clientId) return null;

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: tok.refresh_token,
    });
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const updated = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || tok.refresh_token,
      expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000 - 30000,
    };
    saveSpotifyToken(updated);
    return updated.access_token;
  } catch {
    return null;
  }
}

function updateSpotifyAuthUi() {
  if (!useStaticSpotifyMode) {
    spotifyAuthBtn.hidden = true;
    spotifyAuthDrawer.hidden = true;
    return;
  }
  const hasToken = Boolean(getStoredSpotifyToken()?.access_token);
  spotifyAuthBtn.hidden = false;
  spotifyAuthBtn.textContent = hasToken ? 'Spotify Connected' : 'Connect Spotify';
  spotifyAuthBtn.classList.toggle('active', hasToken);
  spotifyLogoutBtn.hidden = !hasToken;
  spotifyRedirectUriEl.textContent = getSpotifyRedirectUri();
  try {
    spotifyClientIdInput.value = localStorage.getItem(SP_CLIENT_ID_KEY) || '';
  } catch {}
}

async function fetchNowPlayingFromSpotifyApi() {
  const token = await getValidSpotifyAccessToken();
  if (!token) {
    return { active: false, needsAuth: true };
  }
  const res = await fetch('https://api.spotify.com/v1/me/player', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 204) {
    return { active: false };
  }
  if (res.status === 401) {
    clearSpotifyToken();
    updateSpotifyAuthUi();
    return { active: false, needsAuth: true };
  }
  if (!res.ok) {
    return { active: false };
  }
  const data = await res.json();
  if (!data || !data.item) return { active: false };

  const item = data.item;
  const artists = Array.isArray(item.artists) ? item.artists.map((a) => a.name).join(', ') : '';
  const artistId = Array.isArray(item.artists) && item.artists[0]?.id ? item.artists[0].id : '';
  const images = item.album && Array.isArray(item.album.images) ? item.album.images : [];
  const coverUrl = images[0]?.url || '';
  const trackUrl = item.external_urls?.spotify || (item.id ? `https://open.spotify.com/track/${item.id}` : '');

  return {
    active: true,
    track: item.name || '',
    artist: artists,
    artist_id: artistId,
    album: item.album?.name || '',
    playing: Boolean(data.is_playing),
    position: (Number(data.progress_ms) || 0) / 1000,
    duration: (Number(item.duration_ms) || 0) / 1000,
    cover_url: coverUrl,
    spotify_url: trackUrl,
  };
}

async function fetchArtistImageUrl(artistName, artistId = '') {
  const cacheKey = artistId || (artistName || '').toLowerCase();
  if (!cacheKey) return '';
  if (artistImageCache.has(cacheKey)) return artistImageCache.get(cacheKey);

  let found = '';
  if (useStaticSpotifyMode && artistId) {
    try {
      const token = await getValidSpotifyAccessToken();
      if (token) {
        const res = await fetch(`https://api.spotify.com/v1/artists/${encodeURIComponent(artistId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.images) && data.images[0]?.url) {
            found = data.images[0].url;
          }
        }
      }
    } catch {}
  } else if (!useStaticSpotifyMode && artistName) {
    try {
      const res = await fetch(`/api/artist-image?artist=${encodeURIComponent(artistName)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.url) found = data.url;
      }
    } catch {}
  }

  if (found) artistImageCache.set(cacheKey, found);
  return found;
}

function setCanvasBgMode(mode, persist = true) {
  canvasBgMode = mode === 'artist' ? 'artist' : 'canvas';
  bgCanvasBtn.classList.toggle('active', canvasBgMode === 'canvas');
  bgArtistBtn.classList.toggle('active', canvasBgMode === 'artist');

  const showArtist = canvasBgMode === 'artist' && Boolean(currentArtistImageUrl);
  document.body.classList.toggle('bg-artist-mode', showArtist);
  artistBgImage.hidden = !showArtist;

  if (persist) {
    try {
      localStorage.setItem(CANVAS_BG_MODE_KEY, canvasBgMode);
    } catch {}
  }
}

async function refreshArtistImageForCurrentSong() {
  const url = await fetchArtistImageUrl(lastDetectedArtist, liveSpotifyArtistId);
  currentArtistImageUrl = url || '';
  if (currentArtistImageUrl) {
    artistBgImage.src = currentArtistImageUrl;
  } else {
    artistBgImage.removeAttribute('src');
  }
  setCanvasBgMode(canvasBgMode, false);
}

async function fetchDirectLrclibLyrics(track, artist) {
  const cleanTrack = (track || '').replace(/\s*[\(\[].*?(?:feat\.|ft\.|remaster|radio edit|version).*?[\)\]]/gi, '').trim();
  const primaryArtist = (artist || '').split(/,\s*|\s*&\s*|\s+feat\.?\s+/i)[0].trim();

  const urls = [];
  if (track && artist) {
    urls.push(`https://lrclib.net/api/get?track_name=${encodeURIComponent(track)}&artist_name=${encodeURIComponent(artist)}`);
    urls.push(`https://lrclib.net/api/search?track_name=${encodeURIComponent(track)}&artist_name=${encodeURIComponent(artist)}`);
  }
  if (cleanTrack && primaryArtist && (cleanTrack !== track || primaryArtist !== artist)) {
    urls.push(`https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTrack)}&artist_name=${encodeURIComponent(primaryArtist)}`);
  }

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const json = await res.json();
      const items = Array.isArray(json) ? json : [json];
      const ordered = [...items.filter((i) => i && i.syncedLyrics), ...items.filter((i) => i && !i.syncedLyrics)];
      for (const item of ordered) {
        if (!item) continue;
        const synced = item.syncedLyrics ? parseLrcClient(item.syncedLyrics) : [];
        const plain = (item.plainLyrics && item.plainLyrics.trim()) || synced.map((s) => s.text).join('\n');
        if (plain || synced.length > 0) {
          return { track, artist, lyrics: plain, synced, source: 'LRCLIB', instrumental: Boolean(item.instrumental), checked: ['LRCLIB'] };
        }
      }
    } catch {}
  }
  return { track, artist, lyrics: '', synced: [], source: null, instrumental: false, checked: ['LRCLIB'] };
}

// --- IndexedDB storage for per-song looping Canvas videos (MP4/WebM or URL) ---
function openCanvasDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CANVAS_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(CANVAS_STORE_NAME)) {
        req.result.createObjectStore(CANVAS_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveCanvasForKey(key, record) {
  if (!key) return;
  const db = await openCanvasDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CANVAS_STORE_NAME, 'readwrite');
    tx.objectStore(CANVAS_STORE_NAME).put(record, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function getCanvasForKey(key) {
  if (!key) return null;
  try {
    const db = await openCanvasDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(CANVAS_STORE_NAME, 'readonly');
      const req = tx.objectStore(CANVAS_STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function deleteCanvasForKey(key) {
  if (!key) return;
  const db = await openCanvasDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CANVAS_STORE_NAME, 'readwrite');
    tx.objectStore(CANVAS_STORE_NAME).delete(key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

function getActiveSongKey() {
  if (liveSyncEnabled && liveTrackKey) return `live:${liveTrackKey}`;
  if (lastDetectedTrack) return `live:${lastDetectedArtist || ''}|${lastDetectedTrack}`;
  return currentCanonicalUrl || 'default';
}

function setCanvasVideoDisplay(srcUrl, isObjectUrl = false) {
  if (currentCanvasObjectUrl) {
    URL.revokeObjectURL(currentCanvasObjectUrl);
    currentCanvasObjectUrl = '';
  }

  if (srcUrl) {
    if (isObjectUrl) currentCanvasObjectUrl = srcUrl;
    canvasVideo.src = srcUrl;
    canvasVideo.hidden = false;
    logoFrame.classList.add('has-video');
    clearCanvasBtn.disabled = false;
    canvasVideo.play().catch(() => {});
  } else {
    canvasVideo.pause();
    canvasVideo.removeAttribute('src');
    canvasVideo.load();
    canvasVideo.hidden = true;
    logoFrame.classList.remove('has-video');
    clearCanvasBtn.disabled = true;
  }
}

function extractTrackId(canonicalUrl) {
  if (!canonicalUrl) return '';
  const m = canonicalUrl.match(/\/track\/([a-zA-Z0-9]+)/i);
  return m ? m[1] : '';
}

function extractCanvasUrlFromJson(data) {
  if (!data || typeof data !== 'object') return '';
  if (typeof data.canvasUrl === 'string') return data.canvasUrl;
  if (typeof data.canvas_url === 'string') return data.canvas_url;
  if (typeof data.videoUrl === 'string') return data.videoUrl;
  if (typeof data.url === 'string' && /\.mp4(\?|$)/i.test(data.url)) return data.url;
  if (data.data) {
    if (Array.isArray(data.data.canvasesList) && data.data.canvasesList[0]?.canvasUrl) {
      return data.data.canvasesList[0].canvasUrl;
    }
    return extractCanvasUrlFromJson(data.data);
  }
  return '';
}

async function fetchFromCustomCanvasApi() {
  let template = '';
  try {
    template = (localStorage.getItem(CANVAS_API_STORAGE_KEY) || '').trim();
  } catch {}
  if (!template) return '';

  const trackId = extractTrackId(currentCanonicalUrl);
  const track = lastDetectedTrack || '';
  const artist = lastDetectedArtist || '';

  const endpoint = template
    .replace(/\{trackId\}/gi, encodeURIComponent(trackId))
    .replace(/\{track\}/gi, encodeURIComponent(track))
    .replace(/\{artist\}/gi, encodeURIComponent(artist));

  try {
    const res = await fetch(endpoint);
    if (!res.ok) return '';
    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    if (ctype.includes('video/')) {
      return res.url || endpoint;
    }
    const json = await res.json();
    return extractCanvasUrlFromJson(json);
  } catch {
    return '';
  }
}

async function loadSavedCanvasForCurrentSong() {
  const key = getActiveSongKey();
  const rec = await getCanvasForKey(key);
  if (rec) {
    if (rec.type === 'blob' && rec.blob) {
      const objUrl = URL.createObjectURL(rec.blob);
      setCanvasVideoDisplay(objUrl, true);
      return;
    }
    if (rec.type === 'url' && rec.url) {
      setCanvasVideoDisplay(rec.url, false);
      return;
    }
  }

  // If no local video is saved, try optional user-configured Canvas API
  const autoUrl = await fetchFromCustomCanvasApi();
  if (autoUrl) {
    setCanvasVideoDisplay(autoUrl, false);
  } else {
    setCanvasVideoDisplay('');
  }
}

async function attachCanvasFile(file) {
  if (!file || !file.type.startsWith('video/')) {
    setStatus('Please choose an MP4 or WebM video file for Canvas.', true);
    return;
  }
  const key = getActiveSongKey();
  await saveCanvasForKey(key, { type: 'blob', blob: file, name: file.name });
  const objUrl = URL.createObjectURL(file);
  setCanvasVideoDisplay(objUrl, true);
  setStatus(`Looping Canvas video saved for this song.`);
  setTimeout(() => setStatus(''), 2500);
}

function setStatus(message, isError = false) {
  statusMsg.textContent = message;
  statusMsg.classList.toggle('error', isError);
}

function normalizeSpotifyUrl(rawInput) {
  if (!rawInput) return null;
  let text = rawInput.trim();

  const srcMatch = text.match(/src\s*=\s*["']([^"']+)["']/i);
  if (srcMatch) {
    text = srcMatch[1];
  }

  const uriMatch = text.match(/spotify:(track|album|playlist|episode|show|artist):([a-zA-Z0-9]+)/i);
  if (uriMatch) {
    return `https://open.spotify.com/${uriMatch[1].toLowerCase()}/${uriMatch[2]}`;
  }

  const urlMatch = text.match(
    /https?:\/\/open\.spotify\.com\/(?:embed\/)?(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show|artist)\/([a-zA-Z0-9]+)/i
  );
  if (urlMatch) {
    return `https://open.spotify.com/${urlMatch[1].toLowerCase()}/${urlMatch[2]}`;
  }

  return null;
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function showLyricsView(text, placeholderMsg = '', sourceLabel = '', syncedLines = []) {
  lyricsEditor.hidden = true;
  lyricsBody.hidden = false;
  currentLyrics = text || '';
  currentSyncedLines = Array.isArray(syncedLines) ? syncedLines.filter((l) => l && typeof l.time === 'number' && l.text) : [];
  activeLineIndex = -1;

  if (sourceLabel) {
    lyricsSource.textContent = currentSyncedLines.length > 0 ? `${sourceLabel} · Synced` : sourceLabel;
    lyricsSource.hidden = false;
  } else {
    lyricsSource.textContent = '';
    lyricsSource.hidden = true;
  }

  if (currentSyncedLines.length > 0) {
    lyricsPlaceholder.hidden = true;
    lyricsText.hidden = false;
    lyricsText.classList.add('synced-mode');
    lyricsText.innerHTML = '';
    currentSyncedLines.forEach((line, idx) => {
      const p = document.createElement('p');
      p.className = 'lyric-line';
      p.dataset.index = String(idx);
      p.dataset.time = String(line.time);
      p.textContent = line.text;
      lyricsText.appendChild(p);
    });
    copyLyricsBtn.disabled = false;
  } else if (currentLyrics) {
    lyricsPlaceholder.hidden = true;
    lyricsText.hidden = false;
    lyricsText.classList.remove('synced-mode');
    lyricsText.textContent = currentLyrics;
    copyLyricsBtn.disabled = false;
  } else {
    lyricsText.hidden = true;
    lyricsText.classList.remove('synced-mode');
    lyricsText.textContent = '';
    lyricsPlaceholder.hidden = false;
    lyricsPlaceholder.textContent = placeholderMsg || 'No lyrics found. Click Edit to add lyrics.';
    copyLyricsBtn.disabled = true;
  }
}

function updateSyncedHighlight(positionSec) {
  if (currentSyncedLines.length === 0) return;

  let nextIdx = -1;
  for (let i = 0; i < currentSyncedLines.length; i++) {
    if (currentSyncedLines[i].time <= positionSec + 0.15) {
      nextIdx = i;
    } else {
      break;
    }
  }

  if (nextIdx === activeLineIndex) return;
  activeLineIndex = nextIdx;

  const nodes = lyricsText.querySelectorAll('.lyric-line');
  nodes.forEach((node, idx) => {
    node.classList.toggle('active', idx === activeLineIndex);
    node.classList.toggle('past', activeLineIndex >= 0 && idx < activeLineIndex);
  });

  if (activeLineIndex >= 0 && nodes[activeLineIndex]) {
    nodes[activeLineIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function parseLrcClient(lrcText) {
  if (!lrcText) return [];
  const entries = [];
  const tagRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  const metaRegex = /^\s*\[(ti|ar|al|by|offset|re|ve):.*\]\s*$/i;

  for (const rawLine of lrcText.split(/\r?\n/)) {
    if (metaRegex.test(rawLine)) continue;
    const matches = [...rawLine.matchAll(tagRegex)];
    if (matches.length === 0) continue;
    const text = rawLine.replace(tagRegex, '').trim();
    if (!text) continue;
    for (const m of matches) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const fracStr = m[3] || '';
      let frac = 0;
      if (fracStr.length === 1) frac = Number(fracStr) / 10;
      else if (fracStr.length === 2) frac = Number(fracStr) / 100;
      else if (fracStr.length === 3) frac = Number(fracStr) / 1000;
      entries.push({ time: Math.round((min * 60 + sec + frac) * 1000) / 1000, text });
    }
  }
  entries.sort((a, b) => a.time - b.time);
  return entries;
}

function getLyricsStorageKey(manualQuery = null) {
  if (manualQuery && manualQuery.track) {
    return `live:${manualQuery.artist || ''}|${manualQuery.track}`;
  }
  return getActiveSongKey();
}

function applySavedLyrics(rawText) {
  const trimmed = (rawText || '').trim();
  currentRawLyrics = trimmed;
  if (!trimmed) {
    showLyricsView('', 'No lyrics saved. Click Edit to add or import .lrc lyrics.', '', []);
    return;
  }
  const synced = parseLrcClient(trimmed);
  const plain = synced.length > 0 ? synced.map((s) => s.text).join('\n') : trimmed;
  showLyricsView(plain, '', 'Saved', synced);
  if (liveSyncEnabled && synced.length > 0) {
    const estPos = liveBasePosition + (livePlaying ? (performance.now() - liveLastSyncMs) / 1000 : 0);
    updateSyncedHighlight(estPos);
  }
}

async function fetchLyrics(canonicalUrl, manualQuery = null, skipSaved = false) {
  const storageKey = getLyricsStorageKey(manualQuery);

  if (!skipSaved) {
    try {
      const saved = localStorage.getItem(STORAGE_PREFIX + storageKey);
      if (saved && saved.trim()) {
        applySavedLyrics(saved);
        return;
      }
    } catch {
      // Ignore storage errors
    }
  }

  currentRawLyrics = '';
  showLyricsView('', 'Searching LRCLIB, QQ Music, NetEase, KuGou, Deezer & lyrics.ovh…', '', []);

  try {
    let data = null;
    if (useStaticSpotifyMode) {
      const qTrack = manualQuery ? manualQuery.track : lastDetectedTrack;
      const qArtist = manualQuery ? manualQuery.artist || '' : lastDetectedArtist;
      data = await fetchDirectLrclibLyrics(qTrack, qArtist);
    } else {
      const qs = manualQuery
        ? `track=${encodeURIComponent(manualQuery.track)}&artist=${encodeURIComponent(manualQuery.artist || '')}`
        : `url=${encodeURIComponent(canonicalUrl)}`;
      const res = await fetch(`/api/lyrics?${qs}`);
      if (!res.ok) {
        throw new Error('Could not load lyrics.');
      }
      data = await res.json();
    }

    if (!manualQuery && canonicalUrl !== currentCanonicalUrl) return;
    if (manualQuery && liveSyncEnabled && liveTrackKey && `${manualQuery.artist || ''}|${manualQuery.track}` !== liveTrackKey) {
      return;
    }

    if (data.track) lastDetectedTrack = data.track;
    if (data.artist) lastDetectedArtist = data.artist;

    const synced = Array.isArray(data.synced) ? data.synced : [];
    if ((data.lyrics && data.lyrics.trim()) || synced.length > 0) {
      const plain = (data.lyrics && data.lyrics.trim()) || synced.map((s) => s.text).join('\n');
      showLyricsView(plain, '', data.source || 'Auto', synced);
      if (liveSyncEnabled) {
        const estPos = liveBasePosition + (livePlaying ? (performance.now() - liveLastSyncMs) / 1000 : 0);
        updateSyncedHighlight(estPos);
      }
    } else if (data.instrumental) {
      showLyricsView('', 'This track is instrumental. Click Edit to add notes or lyrics.', data.source || '', []);
    } else {
      const checkedList = Array.isArray(data.checked) && data.checked.length
        ? ` (Checked: ${data.checked.join(', ')})`
        : '';
      showLyricsView('', `Lyrics not found for this track${checkedList}. Try Search or click Edit to paste lyrics.`, '', []);
    }
  } catch {
    if (!manualQuery && canonicalUrl !== currentCanonicalUrl) return;
    showLyricsView('', 'Lyrics unavailable right now. Click Edit to paste lyrics.', '', []);
  }
}

async function fetchSongLogo(rawInput) {
  if (liveSyncEnabled) setLiveSync(false);
  const canonicalUrl = normalizeSpotifyUrl(rawInput);
  if (!canonicalUrl) {
    setStatus('Please paste a valid Spotify <iframe> embed code or track link.', true);
    return;
  }

  currentCanonicalUrl = canonicalUrl;
  setStatus('');
  emptyState.hidden = true;
  logoFrame.classList.add('loading');
  songLogo.classList.remove('loaded');
  copyUrlBtn.disabled = true;

  // Fetch lyrics in parallel with cover art
  fetchLyrics(canonicalUrl);

  try {
    let data = null;

    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const proxyRes = await fetch(`/api/oembed?url=${encodeURIComponent(canonicalUrl)}`);
        if (proxyRes.ok) {
          data = await proxyRes.json();
        }
      } catch {
        // Fall through to direct Spotify oEmbed
      }
    }

    if (!data) {
      const directRes = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`
      );
      if (!directRes.ok) {
        throw new Error(`Spotify returned HTTP ${directRes.status}. Make sure the track link is public and valid.`);
      }
      data = await directRes.json();
    }

    if (!data || !data.thumbnail_url) {
      throw new Error('Could not find cover artwork for this Spotify link.');
    }

    currentImageUrl = data.thumbnail_url;
    canvasMiniCover.src = currentImageUrl;
    canvasBgBlur.src = currentImageUrl;
    if (data.title) canvasTrackTitle.textContent = data.title;

    await new Promise((resolve, reject) => {
      songLogo.onload = resolve;
      songLogo.onerror = () => reject(new Error('Failed to load the cover image.'));
      songLogo.src = currentImageUrl;
    });

    songLogo.classList.add('loaded');
    copyUrlBtn.disabled = false;
    loadSavedCanvasForCurrentSong();
  } catch (err) {
    currentImageUrl = '';
    songLogo.removeAttribute('src');
    emptyState.hidden = false;
    setStatus(err.message || 'Unable to load Spotify song logo.', true);
  } finally {
    logoFrame.classList.remove('loading');
  }
}

shapeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    shapeButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    logoFrame.classList.remove('shape-square', 'shape-circle');
    const shape = btn.dataset.shape;
    if (shape === 'square') logoFrame.classList.add('shape-square');
    if (shape === 'circle') logoFrame.classList.add('shape-circle');
  });
});

lyricsToggleBtn.addEventListener('click', () => {
  const isHidden = lyricsPanel.classList.toggle('hidden');
  lyricsToggleBtn.classList.toggle('active', !isHidden);
});

copyUrlBtn.addEventListener('click', async () => {
  if (!currentImageUrl) return;
  try {
    await navigator.clipboard.writeText(currentImageUrl);
    setStatus('Image URL copied to clipboard.');
    setTimeout(() => setStatus(''), 2200);
  } catch {
    setStatus('Could not copy automatically. Right-click the image to copy.', true);
  }
});

copyLyricsBtn.addEventListener('click', async () => {
  if (!currentLyrics) return;
  try {
    await navigator.clipboard.writeText(currentLyrics);
    setStatus('Lyrics copied to clipboard.');
    setTimeout(() => setStatus(''), 2200);
  } catch {
    setStatus('Could not copy lyrics automatically.', true);
  }
});

searchLyricsBtn.addEventListener('click', () => {
  const willShow = lyricsSearchForm.hidden;
  lyricsSearchForm.hidden = !willShow;
  if (willShow) {
    if (!lyricsSearchTrack.value && lastDetectedTrack) {
      lyricsSearchTrack.value = lastDetectedTrack;
    }
    if (!lyricsSearchArtist.value && lastDetectedArtist) {
      lyricsSearchArtist.value = lastDetectedArtist;
    }
    lyricsSearchTrack.focus();
  }
});

lyricsSearchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const track = lyricsSearchTrack.value.trim();
  const artist = lyricsSearchArtist.value.trim();
  if (!track) return;
  fetchLyrics(currentCanonicalUrl, { track, artist }, true);
});

async function loadLrcFileIntoEditor(file) {
  if (!file) return;
  try {
    const text = await file.text();
    lyricsTextarea.value = text.replace(/^\uFEFF/, '');
    setStatus(`Loaded ${file.name} — click Save to apply.`);
    setTimeout(() => setStatus(''), 2800);
  } catch {
    setStatus('Could not read the selected .lrc file.', true);
  }
}

lrcFileInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) loadLrcFileIntoEditor(file);
  lrcFileInput.value = '';
});

lyricsTextarea.addEventListener('dragover', (e) => {
  e.preventDefault();
});

lyricsTextarea.addEventListener('drop', (e) => {
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) {
    e.preventDefault();
    loadLrcFileIntoEditor(file);
  }
});

editLyricsBtn.addEventListener('click', () => {
  lyricsSearchForm.hidden = true;
  lyricsTextarea.value = currentRawLyrics || currentLyrics;
  lyricsBody.hidden = true;
  lyricsEditor.hidden = false;
  lyricsTextarea.focus();
});

cancelLyricsBtn.addEventListener('click', () => {
  lyricsEditor.hidden = true;
  lyricsBody.hidden = false;
});

saveLyricsBtn.addEventListener('click', () => {
  const updated = lyricsTextarea.value.trim();
  const key = getActiveSongKey();
  try {
    if (updated) {
      localStorage.setItem(STORAGE_PREFIX + key, updated);
    } else {
      localStorage.removeItem(STORAGE_PREFIX + key);
    }
  } catch {
    // Ignore storage errors
  }
  applySavedLyrics(updated);
});

let previousNonCanvasLayout = 'horizontal';

function setZenMode(enabled) {
  document.body.classList.toggle('zen-mode', enabled);
}

zenBtn.addEventListener('click', () => {
  setLayout('canvas');
  setZenMode(true);
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
});

exitZenBtn.addEventListener('click', () => {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
  if (document.body.classList.contains('canvas-mode')) {
    setLayout(previousNonCanvasLayout);
  }
  setZenMode(false);
});

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    if (document.body.classList.contains('canvas-mode')) {
      setLayout(previousNonCanvasLayout);
    }
    if (document.body.classList.contains('zen-mode')) {
      setZenMode(false);
    }
  }
});

function toggleLyricsPanel() {
  const isHidden = lyricsPanel.classList.toggle('hidden');
  lyricsToggleBtn.classList.toggle('active', !isHidden);
  topLyricsBtn.classList.toggle('active', !isHidden);
}

topLyricsBtn.addEventListener('click', toggleLyricsPanel);

bgCanvasBtn.addEventListener('click', () => setCanvasBgMode('canvas'));
bgArtistBtn.addEventListener('click', async () => {
  setCanvasBgMode('artist');
  if (!currentArtistImageUrl && (lastDetectedArtist || liveSpotifyArtistId)) {
    await refreshArtistImageForCurrentSong();
  }
});

fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (document.body.classList.contains('canvas-mode')) {
      setLayout(previousNonCanvasLayout);
    }
    if (document.body.classList.contains('zen-mode')) {
      setZenMode(false);
    }
  }
});

function setLayout(mode) {
  const normalized = mode === 'canvas-v' || mode === 'canvas-h' ? 'canvas' : mode;
  const layout = normalized === 'vertical' || normalized === 'canvas' ? normalized : 'horizontal';

  if (layout !== 'canvas') {
    previousNonCanvasLayout = layout;
  }

  stage.classList.toggle('layout-vertical', layout === 'vertical');
  document.body.classList.toggle('canvas-mode', layout === 'canvas');
  canvasHud.hidden = layout !== 'canvas';
  canvasTopBar.hidden = layout !== 'canvas';

  layoutButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.layout === layout);
  });
  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, layout);
  } catch {
    // Ignore storage errors
  }
}

layoutButtons.forEach((btn) => {
  btn.addEventListener('click', () => setLayout(btn.dataset.layout));
});

function updatePlayPauseIcons(playing) {
  document.querySelectorAll('.play-btn').forEach((btn) => {
    const playIcon = btn.querySelector('.icon-play');
    const pauseIcon = btn.querySelector('.icon-pause');
    if (playIcon) playIcon.hidden = playing;
    if (pauseIcon) pauseIcon.hidden = !playing;
  });
}

function updateSliderVisuals(pos, duration) {
  const pctNum = duration > 0 ? Math.min(100, Math.max(0, (pos / duration) * 100)) : 0;
  const pctStr = `${pctNum.toFixed(2)}%`;

  [liveSeekSlider, canvasSeekSlider].forEach((slider) => {
    if (!slider) return;
    if (duration > 0) {
      slider.max = String(Math.round(duration * 10) / 10);
      slider.disabled = false;
    } else {
      slider.max = '100';
      slider.disabled = true;
    }
    if (!isUserSeeking) {
      slider.value = String(Math.round(pos * 10) / 10);
    }
    slider.style.setProperty('--seek-pct', pctStr);
  });
}

async function sendMediaControl(action, position = null) {
  try {
    if (useStaticSpotifyMode) {
      const token = await getValidSpotifyAccessToken();
      if (!token) {
        spotifyAuthDrawer.hidden = false;
        setStatus('Connect Spotify first to control playback.', true);
        return;
      }
      let endpoint = '';
      let method = 'POST';
      if (action === 'prev') endpoint = 'https://api.spotify.com/v1/me/player/previous';
      else if (action === 'next') endpoint = 'https://api.spotify.com/v1/me/player/next';
      else if (action === 'toggle') {
        method = 'PUT';
        endpoint = livePlaying
          ? 'https://api.spotify.com/v1/me/player/play'
          : 'https://api.spotify.com/v1/me/player/pause';
      } else if (action === 'seek' && position !== null) {
        method = 'PUT';
        endpoint = `https://api.spotify.com/v1/me/player/seek?position_ms=${Math.max(0, Math.round(position * 1000))}`;
      }
      if (endpoint) {
        const res = await fetch(endpoint, { method, headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 403) {
          setStatus('Spotify Premium is required for remote playback controls.', true);
          setTimeout(() => setStatus(''), 3200);
        }
      }
    } else {
      let url = `/api/control?action=${encodeURIComponent(action)}`;
      if (position !== null) {
        url += `&position=${encodeURIComponent(String(position))}`;
      }
      await fetch(url);
    }
    if (action === 'prev' || action === 'next' || action === 'toggle') {
      setTimeout(() => pollNowPlaying(), 300);
      setTimeout(() => pollNowPlaying(), 900);
    }
  } catch {
    setStatus('Could not reach Spotify playback controls.', true);
  }
}

mediaActionButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.mediaAction;
    if (!action) return;
    if (action === 'toggle') {
      livePlaying = !livePlaying;
      liveLastSyncMs = performance.now();
      updatePlayPauseIcons(livePlaying);
    }
    sendMediaControl(action);
  });
});

[liveSeekSlider, canvasSeekSlider].forEach((slider) => {
  if (!slider) return;
  slider.addEventListener('pointerdown', () => {
    isUserSeeking = true;
  });
  slider.addEventListener('input', () => {
    isUserSeeking = true;
    const val = Number(slider.value) || 0;
    const pctNum = liveDuration > 0 ? Math.min(100, (val / liveDuration) * 100) : 0;
    const pctStr = `${pctNum.toFixed(2)}%`;
    [liveSeekSlider, canvasSeekSlider].forEach((s) => {
      if (!s) return;
      s.value = String(val);
      s.style.setProperty('--seek-pct', pctStr);
    });
    liveTime.textContent = `${formatTime(val)} / ${formatTime(liveDuration)}`;
    canvasTimeCur.textContent = formatTime(val);
    updateSyncedHighlight(val);
  });
  slider.addEventListener('change', () => {
    const val = Number(slider.value) || 0;
    liveBasePosition = val;
    liveLastSyncMs = performance.now();
    isUserSeeking = false;
    sendMediaControl('seek', val);
  });
});

// Click any synced lyric line to jump Spotify playback to that line's timestamp
lyricsText.addEventListener('click', (e) => {
  const lineEl = e.target.closest('.lyric-line');
  if (!lineEl) return;
  const targetTime = Number(lineEl.dataset.time);
  if (!Number.isFinite(targetTime) || targetTime < 0) return;

  liveBasePosition = targetTime;
  liveLastSyncMs = performance.now();
  updateSliderVisuals(targetTime, liveDuration);
  if (liveDuration > 0) {
    liveTime.textContent = `${formatTime(targetTime)} / ${formatTime(liveDuration)}`;
    canvasTimeCur.textContent = formatTime(targetTime);
  }
  updateSyncedHighlight(targetTime);
  sendMediaControl('seek', targetTime);
});

function liveTick() {
  if (!liveSyncEnabled) return;
  const elapsed = livePlaying ? (performance.now() - liveLastSyncMs) / 1000 : 0;
  let pos = liveBasePosition + elapsed;
  if (liveDuration > 0 && pos > liveDuration) pos = liveDuration;

  if (!isUserSeeking) {
    if (liveDuration > 0) {
      liveTime.textContent = `${formatTime(pos)} / ${formatTime(liveDuration)}`;
      canvasTimeCur.textContent = formatTime(pos);
      canvasTimeDur.textContent = formatTime(liveDuration);
    } else {
      liveTime.textContent = formatTime(pos);
      canvasTimeCur.textContent = formatTime(pos);
      canvasTimeDur.textContent = '0:00';
    }
    updateSliderVisuals(pos, liveDuration);
    updateSyncedHighlight(pos);
  }
  liveRafId = requestAnimationFrame(liveTick);
}

async function pollNowPlaying() {
  if (!liveSyncEnabled) return;
  try {
    let np = null;
    if (useStaticSpotifyMode) {
      np = await fetchNowPlayingFromSpotifyApi();
    } else {
      const res = await fetch('/api/now-playing');
      if (!res.ok) return;
      np = await res.json();
    }
    if (!liveSyncEnabled) return;

    if (np && np.needsAuth) {
      livePlaying = false;
      updatePlayPauseIcons(false);
      liveStatus.textContent = 'Click "Connect Spotify" below to enable Live Sync';
      liveTime.textContent = '0:00 / 0:00';
      updateSliderVisuals(0, 0);
      return;
    }

    if (!np || !np.active || !np.track) {
      livePlaying = false;
      updatePlayPauseIcons(false);
      liveStatus.textContent = 'Live Sync · Play any song in Spotify…';
      liveTime.textContent = '0:00 / 0:00';
      updateSliderVisuals(0, 0);
      return;
    }

    if (np.spotify_url) {
      liveSpotifyTrackUrl = np.spotify_url;
    }
    if (np.artist_id) {
      liveSpotifyArtistId = np.artist_id;
    }

    livePlaying = Boolean(np.playing);
    updatePlayPauseIcons(livePlaying);
    if (!isUserSeeking) {
      liveBasePosition = Number(np.position) || 0;
      liveDuration = Number(np.duration) || 0;
      liveLastSyncMs = performance.now();
    }

    const stateLabel = livePlaying ? 'Playing' : 'Paused';
    liveStatus.textContent = `${stateLabel} · ${np.track}${np.artist ? ' — ' + np.artist : ''}`;
    canvasTrackTitle.textContent = np.track;
    canvasTrackArtist.textContent = np.artist || '';

    const nextKey = `${np.artist || ''}|${np.track}`;
    if (nextKey !== liveTrackKey) {
      liveTrackKey = nextKey;
      lastDetectedTrack = np.track;
      lastDetectedArtist = np.artist || '';
      if (!np.artist_id) liveSpotifyArtistId = '';

      // Update Song Logo & Canvas mini cover automatically when track changes
      if (np.cover_url) {
        currentImageUrl = np.cover_url;
        canvasMiniCover.src = np.cover_url;
        canvasBgBlur.src = np.cover_url;
        emptyState.hidden = true;
        logoFrame.classList.add('loading');
        songLogo.classList.remove('loaded');
        songLogo.onload = () => {
          logoFrame.classList.remove('loading');
          songLogo.classList.add('loaded');
          copyUrlBtn.disabled = false;
        };
        songLogo.onerror = () => {
          logoFrame.classList.remove('loading');
        };
        songLogo.src = np.cover_url;
      }

      // Fetch synced lyrics, saved Canvas video & artist photo automatically for the new song
      loadSavedCanvasForCurrentSong();
      refreshArtistImageForCurrentSong();
      fetchLyrics(currentCanonicalUrl, { track: np.track, artist: np.artist || '' });
    }
  } catch {
    if (liveSyncEnabled) {
      liveStatus.textContent = 'Live Sync · Reconnecting…';
    }
  }
}

function setLiveSync(enabled, persist = true) {
  liveSyncEnabled = enabled;
  liveFooter.hidden = !enabled;

  if (persist) {
    try {
      localStorage.setItem(LIVE_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }

  if (livePollTimer) {
    clearInterval(livePollTimer);
    livePollTimer = null;
  }
  if (liveRafId) {
    cancelAnimationFrame(liveRafId);
    liveRafId = null;
  }

  if (enabled) {
    liveTrackKey = '';
    liveStatus.textContent = 'Live Sync · Connecting to Spotify…';
    pollNowPlaying();
    livePollTimer = setInterval(pollNowPlaying, 1200);
    liveRafId = requestAnimationFrame(liveTick);
  }
}

function applySizes(sizes, persist = true) {
  const s = {
    logoSize: Number(sizes.logoSize) || DEFAULT_SIZES.logoSize,
    lyricsWidth: Number(sizes.lyricsWidth) || DEFAULT_SIZES.lyricsWidth,
    lyricsHeight: Number(sizes.lyricsHeight) || DEFAULT_SIZES.lyricsHeight,
    lyricsFont: Number(sizes.lyricsFont) || DEFAULT_SIZES.lyricsFont,
  };

  document.documentElement.style.setProperty('--logo-size', `${s.logoSize}px`);
  document.documentElement.style.setProperty('--lyrics-width', `${s.lyricsWidth}px`);
  document.documentElement.style.setProperty('--lyrics-height', `${s.lyricsHeight}px`);
  document.documentElement.style.setProperty('--lyrics-font-size', `${s.lyricsFont}px`);

  logoSizeRange.value = String(s.logoSize);
  lyricsWidthRange.value = String(s.lyricsWidth);
  lyricsHeightRange.value = String(s.lyricsHeight);
  lyricsFontRange.value = String(s.lyricsFont);

  logoSizeVal.textContent = `${s.logoSize}px`;
  lyricsWidthVal.textContent = `${s.lyricsWidth}px`;
  lyricsHeightVal.textContent = `${s.lyricsHeight}px`;
  lyricsFontVal.textContent = `${s.lyricsFont}px`;

  if (persist) {
    try {
      localStorage.setItem(SIZE_STORAGE_KEY, JSON.stringify(s));
    } catch {
      // Ignore storage errors
    }
  }
}

function readCurrentSliders() {
  return {
    logoSize: Number(logoSizeRange.value),
    lyricsWidth: Number(lyricsWidthRange.value),
    lyricsHeight: Number(lyricsHeightRange.value),
    lyricsFont: Number(lyricsFontRange.value),
  };
}

sizeEditorBtn.addEventListener('click', () => {
  const willShow = sizeEditor.hidden;
  sizeEditor.hidden = !willShow;
  sizeEditorBtn.classList.toggle('active', willShow);
});

[logoSizeRange, lyricsWidthRange, lyricsHeightRange, lyricsFontRange].forEach((slider) => {
  slider.addEventListener('input', () => applySizes(readCurrentSliders()));
});

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = SIZE_PRESETS[btn.dataset.preset];
    if (preset) applySizes(preset);
  });
});

resetSizeBtn.addEventListener('click', () => applySizes(DEFAULT_SIZES));

canvasVideoBtn.addEventListener('click', () => {
  const willShow = canvasDrawer.hidden;
  canvasDrawer.hidden = !willShow;
  canvasVideoBtn.classList.toggle('active', willShow);
});

canvasFileInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) attachCanvasFile(file);
  canvasFileInput.value = '';
});

canvasUrlForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = canvasUrlInput.value.trim();
  if (!url) return;
  const key = getActiveSongKey();
  await saveCanvasForKey(key, { type: 'url', url });
  setCanvasVideoDisplay(url, false);
  canvasUrlInput.value = '';
  setStatus('Looping Canvas video URL saved for this song.');
  setTimeout(() => setStatus(''), 2500);
});

canvasApiForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const template = canvasApiInput.value.trim();
  try {
    if (template) {
      localStorage.setItem(CANVAS_API_STORAGE_KEY, template);
      setStatus('Custom Canvas API saved. Checking current song…');
      await loadSavedCanvasForCurrentSong();
    } else {
      localStorage.removeItem(CANVAS_API_STORAGE_KEY);
      setStatus('Custom Canvas API cleared.');
    }
    setTimeout(() => setStatus(''), 2500);
  } catch {
    setStatus('Could not save Canvas API URL.', true);
  }
});

try {
  canvasApiInput.value = localStorage.getItem(CANVAS_API_STORAGE_KEY) || '';
} catch {}

async function resolveCurrentSpotifyUrl() {
  if (liveSpotifyTrackUrl) return liveSpotifyTrackUrl;
  if (!liveSyncEnabled && currentCanonicalUrl) {
    return currentCanonicalUrl;
  }
  if (!useStaticSpotifyMode && lastDetectedTrack) {
    try {
      const qs = `track=${encodeURIComponent(lastDetectedTrack)}&artist=${encodeURIComponent(lastDetectedArtist || '')}`;
      const res = await fetch(`/api/spotify-url?${qs}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.url) return data.url;
      }
    } catch {}
  }
  return currentCanonicalUrl || '';
}

async function copyCurrentSpotifyUrl(openDownloader = false) {
  setStatus('Finding Spotify song URL…');
  const spUrl = await resolveCurrentSpotifyUrl();

  if (spUrl) {
    try {
      await navigator.clipboard.writeText(spUrl);
      setStatus(
        openDownloader
          ? 'Spotify song URL copied! Paste it into CanvasDownloader.'
          : 'Spotify song URL copied to clipboard.'
      );
    } catch {
      setStatus(`Song URL: ${spUrl}`);
    }
  } else {
    setStatus('Could not find Spotify URL for this track automatically.', true);
  }

  if (openDownloader) {
    window.open('https://www.canvasdownloader.com/', '_blank', 'noopener,noreferrer');
  }
  setTimeout(() => setStatus(''), 3500);
}

copySongUrlBtn.addEventListener('click', () => copyCurrentSpotifyUrl(false));
getCanvasBtn.addEventListener('click', () => copyCurrentSpotifyUrl(true));

clearCanvasBtn.addEventListener('click', async () => {
  await deleteCanvasForKey(getActiveSongKey());
  setCanvasVideoDisplay('');
  setStatus('Canvas video removed.');
  setTimeout(() => setStatus(''), 2000);
});

// Drag-and-drop any MP4/WebM directly onto the Song Logo / Canvas frame
logoFrame.addEventListener('dragover', (e) => {
  e.preventDefault();
  logoFrame.classList.add('drag-over');
});
logoFrame.addEventListener('dragleave', () => {
  logoFrame.classList.remove('drag-over');
});
logoFrame.addEventListener('drop', (e) => {
  e.preventDefault();
  logoFrame.classList.remove('drag-over');
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) attachCanvasFile(file);
});

try {
  const savedSizesRaw = localStorage.getItem(SIZE_STORAGE_KEY);
  if (savedSizesRaw) {
    applySizes(JSON.parse(savedSizesRaw), false);
  } else {
    applySizes(DEFAULT_SIZES, false);
  }
} catch {
  applySizes(DEFAULT_SIZES, false);
}

const params = new URLSearchParams(window.location.search);
const hasExplicitUrl = params.has('url');
const initialInput = params.get('url') || DEFAULT_IFRAME;
if (params.get('zen') === '1') {
  setZenMode(true);
}
if (params.get('lyrics') === '0') {
  lyricsPanel.classList.add('hidden');
  lyricsToggleBtn.classList.remove('active');
}
const paramLayout = params.get('layout');
let savedLayout = 'horizontal';
try {
  savedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY) || 'horizontal';
} catch {
  // Ignore storage errors
}
setLayout(
  paramLayout === 'vertical' ||
    paramLayout === 'horizontal' ||
    paramLayout === 'canvas-h' ||
    paramLayout === 'canvas-v' ||
    paramLayout === 'canvas'
    ? paramLayout
    : savedLayout
);

spotifyAuthBtn.addEventListener('click', () => {
  const willShow = spotifyAuthDrawer.hidden;
  spotifyAuthDrawer.hidden = !willShow;
});

copyRedirectBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(getSpotifyRedirectUri());
    setStatus('Redirect URI copied!');
    setTimeout(() => setStatus(''), 2000);
  } catch {}
});

spotifyAuthForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const cid = spotifyClientIdInput.value.trim();
  if (!cid) {
    setStatus('Please paste your Spotify Client ID first.', true);
    return;
  }
  startSpotifyPkceLogin(cid);
});

spotifyLogoutBtn.addEventListener('click', () => {
  clearSpotifyToken();
  liveSpotifyTrackUrl = '';
  liveTrackKey = '';
  updateSpotifyAuthUi();
  setStatus('Disconnected from Spotify.');
  setTimeout(() => setStatus(''), 2200);
});

async function detectServerModeAndStart() {
  // Handle Spotify PKCE OAuth redirect (?code=...)
  if (new URLSearchParams(window.location.search).has('code')) {
    useStaticSpotifyMode = true;
    await handleSpotifyOAuthCallback();
  } else {
    // Probe whether our local serve.ps1 backend is running
    try {
      const probe = await fetch('/api/now-playing', { cache: 'no-store' });
      useStaticSpotifyMode = !probe.ok;
    } catch {
      useStaticSpotifyMode = true;
    }
  }

  updateSpotifyAuthUi();

  if (useStaticSpotifyMode && !getStoredSpotifyToken()?.access_token) {
    spotifyAuthDrawer.hidden = false;
  }

  if (hasExplicitUrl) {
    fetchSongLogo(initialInput);
    loadSavedCanvasForCurrentSong();
  } else {
    setLiveSync(true, false);
  }
}

try {
  const savedBgMode = localStorage.getItem(CANVAS_BG_MODE_KEY);
  if (savedBgMode === 'artist' || savedBgMode === 'canvas') {
    setCanvasBgMode(savedBgMode, false);
  }
} catch {}

if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

detectServerModeAndStart();
