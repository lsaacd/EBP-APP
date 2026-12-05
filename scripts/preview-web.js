#!/usr/bin/env node
'use strict';

/**
 * Zero-dependency local preview server for docs/ (mirrors Cloudflare Pages routing 1:1).
 * Works cleanly on Windows, macOS, and Linux right after `git clone` or `git pull`:
 *   node scripts/preview-web.js [port]
 *
 * - Supports clean extensionless routes (/support, /privacy, /terms, /identidad, /feedback, /account)
 * - Supports SPA History API routes (/, /himnos, /indice, /favoritos, /himnos/:id)
 * - Serves local docs/audio/*.m4a if present, or redirects to https://audio.himnarioebp.com/ if sparse-cloned
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(REPO_ROOT, 'docs');
const PORT = Number(process.argv[2] || process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
const R2_AUDIO_BASE = 'https://audio.himnarioebp.com/';
const API_BASE = 'https://ebp-himnario-sync.himnario.workers.dev';
const LOCAL_READONLY_API_PATHS = new Set(['/churches', '/turnstile/config', '/app/version']);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
};

const SPA_ROUTES = new Set(['/', '/himnos', '/indice', '/favoritos']);

function resolveDocFile(rawPath) {
  let clean;
  try {
    clean = decodeURIComponent(rawPath);
  } catch {
    return null;
  }
  const normalized = clean.replace(/\/+$/, '') || '/';
  if (SPA_ROUTES.has(normalized) || /^\/himnos\/[^/]+$/i.test(normalized)) {
    return path.join(DOCS_DIR, 'index.html');
  }
  const rel = clean.replace(/^\/+/, '');
  const candidates = [
    path.join(DOCS_DIR, rel),
    path.join(DOCS_DIR, rel, 'index.html'),
    path.join(DOCS_DIR, `${rel}.html`),
  ];
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (!resolved.startsWith(DOCS_DIR)) continue;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return resolved;
    }
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = reqUrl.pathname;

  // Read-only local dev proxy for public Worker GET endpoints (avoids localhost CORS blocks during local preview)
  if (pathname.startsWith('/__local_api/') && (req.method === 'GET' || req.method === 'HEAD')) {
    const upstreamPath = pathname.slice('/__local_api'.length);
    if (!LOCAL_READONLY_API_PATHS.has(upstreamPath)) {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'not_found' }));
      return;
    }
    try {
      const upstream = await fetch(`${API_BASE}${upstreamPath}${reqUrl.search || ''}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      const body = await upstream.text();
      res.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? '' : body);
    } catch {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'upstream_unreachable' }));
    }
    return;
  }

  // Serve local audio if present; otherwise transparently redirect to public R2 audio CDN
  if (pathname.startsWith('/audio/')) {
    const audioName = pathname.slice('/audio/'.length);
    const localAudio = path.resolve(DOCS_DIR, 'audio', audioName);
    if (localAudio.startsWith(path.join(DOCS_DIR, 'audio')) && fs.existsSync(localAudio) && fs.statSync(localAudio).isFile()) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(localAudio).toLowerCase()] || 'audio/mp4', 'Cache-Control': 'no-store' });
      fs.createReadStream(localAudio).pipe(res);
      return;
    }
    res.writeHead(302, { Location: `${R2_AUDIO_BASE}${encodeURIComponent(decodeURIComponent(audioName))}` });
    res.end();
    return;
  }

  const file = resolveDocFile(pathname);
  if (!file) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`404 Not Found: ${pathname}`);
    return;
  }

  const ext = path.extname(file).toLowerCase();
  const isAppleAssoc = file.endsWith('apple-app-site-association');
  res.writeHead(200, {
    'Content-Type': isAppleAssoc ? 'application/json; charset=utf-8' : (MIME[ext] || 'application/octet-stream'),
    'Cache-Control': 'no-store',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`\nHimnario El Buen Pastor — Local Web Preview`);
  console.log(`  Home / Hymnal : http://${HOST}:${PORT}/`);
  console.log(`  Churches Map  : http://${HOST}:${PORT}/churches/`);
  console.log(`  Support       : http://${HOST}:${PORT}/support`);
  console.log(`  Feedback      : http://${HOST}:${PORT}/feedback`);
  console.log(`  Admin Queue   : http://${HOST}:${PORT}/account?admin=1`);
  console.log(`\nPress Ctrl+C to stop.\n`);
});
