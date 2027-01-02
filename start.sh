#!/usr/bin/env bash
set -euo pipefail

# Build the production bundle inside the project and serve it in the foreground.
cd "$(dirname "$0")"
PROJECT_DIR="$PWD"
PORT="${PORT:-3000}"
WEB_META_DIR="${OPENCODE_WEB_DIR:-$PROJECT_DIR/../tmp/omgithub-web}"
export PORT

/usr/bin/time -p mkdir -p "$WEB_META_DIR"

# Install dependencies when the dependency tree is missing or out of date.
if [[ ! -d node_modules/vite || ! -f node_modules/.package-lock.json || package.json -nt node_modules/.package-lock.json || package-lock.json -nt node_modules/.package-lock.json ]]; then
  if [[ -f package-lock.json ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
fi

# --bypass-lock prevents a stale watch process from breaking a clean startup;
# this script serves static files and never leaves a builder running in the background.
/usr/bin/time -p node node_modules/vite/bin/vite.js build --base ./ --bypass-lock
/usr/bin/time -p test -f dist/index.html

/usr/bin/time -p node -e '
  const fs = require("node:fs");
  const path = require("node:path");
  const project = path.resolve(process.argv[1]);
  const directory = path.join(project, "dist");
  fs.writeFileSync(process.argv[2], JSON.stringify({ project, directory }));
' "$PROJECT_DIR" "$WEB_META_DIR/deployment-output.json"

# Serve the built static bundle in the foreground without host-header restrictions.
export STATIC_ROOT="$PROJECT_DIR/dist"
exec /usr/bin/time -p node --input-type=module - <<'NODE'
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve(process.env.STATIC_ROOT);
const port = Number(process.env.PORT || 3000);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer((req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end('Method not allowed');
      return;
    }
    const url = new URL(req.url, 'http://localhost');
    let file = resolve(root, `.${decodeURIComponent(url.pathname)}`);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let stat;
    try {
      stat = statSync(file);
      if (stat.isDirectory()) {
        file = join(file, 'index.html');
        stat = statSync(file);
      }
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Server error');
  }
});

server.on('error', (error) => {
  console.error(error);
  process.exit(1);
});
server.listen(port, '0.0.0.0', () => {
  console.log(`Static server ready at http://0.0.0.0:${port}/ (root: ${root})`);
});
const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
NODE
