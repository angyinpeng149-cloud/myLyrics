import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3456);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function normalizeSpotifyUrl(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return null;

  let text = rawInput.trim();

  // Extract src attribute if an <iframe> snippet was pasted
  const srcMatch = text.match(/src\s*=\s*["']([^"']+)["']/i);
  if (srcMatch) {
    text = srcMatch[1];
  }

  // Handle spotify:track:<id> URI format
  const uriMatch = text.match(/spotify:(track|album|playlist|episode|show|artist):([a-zA-Z0-9]+)/i);
  if (uriMatch) {
    return `https://open.spotify.com/${uriMatch[1].toLowerCase()}/${uriMatch[2]}`;
  }

  // Handle open.spotify.com URLs (including /embed/ and /intl-xx/)
  const urlMatch = text.match(
    /https?:\/\/open\.spotify\.com\/(?:embed\/)?(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show|artist)\/([a-zA-Z0-9]+)/i
  );
  if (urlMatch) {
    return `https://open.spotify.com/${urlMatch[1].toLowerCase()}/${urlMatch[2]}`;
  }

  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (reqUrl.pathname === '/api/oembed') {
      const rawUrl = reqUrl.searchParams.get('url') || '';
      const canonicalUrl = normalizeSpotifyUrl(rawUrl);

      if (!canonicalUrl) {
        return sendJson(res, 400, {
          error: 'Please paste a valid Spotify embed iframe, link, or URI.',
        });
      }

      const oembedEndpoint = `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`;
      const upstream = await fetch(oembedEndpoint, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SpotifySongLogoViewer/1.0',
        },
      });

      if (!upstream.ok) {
        return sendJson(res, upstream.status, {
          error: `Spotify returned HTTP ${upstream.status}. Make sure the track link is public and valid.`,
        });
      }

      const data = await upstream.json();
      if (!data.thumbnail_url) {
        return sendJson(res, 404, {
          error: 'No artwork found for this Spotify item.',
        });
      }

      return sendJson(res, 200, {
        thumbnail_url: data.thumbnail_url,
        width: data.thumbnail_width || 300,
        height: data.thumbnail_height || 300,
        canonical_url: canonicalUrl,
      });
    }

    // Serve static files from ./public
    let safePath = decodeURIComponent(reqUrl.pathname);
    if (safePath === '/') safePath = '/index.html';

    const resolvedPath = path.resolve(PUBLIC_DIR, '.' + safePath);
    if (!resolvedPath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const content = await fs.readFile(resolvedPath);
    const ext = path.extname(resolvedPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    res.end(content);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    console.error('Server error:', err);
    sendJson(res, 500, { error: 'Internal server error while fetching Spotify artwork.' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Spotify Song Logo app running at http://localhost:${PORT}`);
});
