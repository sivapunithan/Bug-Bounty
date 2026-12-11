import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

// Text files are compressed once at startup and served from memory: far less to send
// through the tunnel when a whole class opens the page at the same moment.
export function compressed(dist) {
  const files = new Map();
  let names = [];
  try {
    names = readdirSync(dist, { recursive: true });
  } catch {} // not built yet
  for (const name of names) {
    const type = TYPES[extname(name)];
    if (!type) continue;
    const raw = readFileSync(join(dist, name));
    files.set(`/${name}`, { type, raw, br: brotliCompressSync(raw), gzip: gzipSync(raw) });
  }
  if (files.has('/index.html')) {
    files.set('/', files.get('/index.html'));
    files.set('/host', files.get('/index.html'));
  }

  return (req, res, next) => {
    const file = files.get(req.path);
    if (!file || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
    const accepted = req.headers['accept-encoding'] ?? '';
    const encoding = ['br', 'gzip'].find((e) => accepted.includes(e));
    res.set({
      'Content-Type': file.type,
      Vary: 'Accept-Encoding',
      // built files have a new name whenever they change, so phones can keep them
      'Cache-Control': req.path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    if (encoding) res.set('Content-Encoding', encoding);
    res.send(encoding ? file[encoding] : file.raw);
  };
}
