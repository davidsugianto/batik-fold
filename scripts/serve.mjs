// Local server that applies the Content-Security-Policy from the YouTube Playables test guide,
// so anything the platform would block also fails here.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT ?? 5173);
const wifi = process.argv.includes('--wifi'); // also reachable from phones on the same network
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const sdk = ['v0', 'v0/', 'v1', 'v1/'].map((v) => `https://www.youtube.com/game_api/${v}`).join(' ');
const csp = [
  "default-src 'none'",
  `script-src 'report-sample' 'self' 'unsafe-eval' 'unsafe-inline' blob: ${sdk}`,
  "object-src 'none'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  "font-src 'self' data: https://fonts.googleapis.com https://fonts.gstatic.com",
  "connect-src 'self' blob: data:",
  'sandbox allow-pointer-lock allow-same-origin allow-scripts',
  "base-uri 'self'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
].join('; ');

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = normalize(join(root, path === '/' ? 'index.html' : path));
  const type = types[extname(file)];
  try {
    if (!type || !file.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('not served');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type.startsWith('text/') ? `${type}; charset=utf-8` : type, 'Content-Security-Policy': csp, 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, wifi ? '0.0.0.0' : '127.0.0.1', () => {
  const hosts = wifi ? Object.values(networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal).map((n) => n.address) : ['localhost'];
  for (const host of hosts) console.log(`Lipat Batik: http://${host}:${port}`);
});
