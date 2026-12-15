// Tiny static file handler for the built app (dist/). No dependencies. Only serves files inside the root.
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';

export const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8', '.bin': 'application/octet-stream',
};

/** Returns an absolute file path inside root, or undefined when the URL points outside or to nothing. */
export function resolveFile(root, url) {
  let path;
  try { path = decodeURIComponent(new URL(url, 'http://x').pathname); } catch { return undefined; }
  if (path.includes('\0')) return undefined;
  const full = normalize(join(root, path.endsWith('/') ? `${path}index.html` : path));
  if (full !== root && !full.startsWith(root + sep)) return undefined;
  try { return statSync(full).isFile() ? full : undefined; } catch { return undefined; }
}

export function staticHandler(root) {
  return (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    const file = resolveFile(root, req.url ?? '/');
    if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found'); return; }
    const size = statSync(file).size;
    const headers = { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const start = range[1] === '' ? Math.max(0, size - Number(range[2])) : Number(range[1]);
      const end = range[1] !== '' && range[2] !== '' ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start > end || start >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return; }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
      if (req.method === 'HEAD') res.end(); else createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { ...headers, 'Content-Length': size });
    if (req.method === 'HEAD') res.end(); else createReadStream(file).pipe(res);
  };
}
