/** A small web server for dist/, at the same address path as GitHub Pages.  npm run serve */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const root = join(import.meta.dirname, 'dist'), base = '/sightline-og/', port = Number(process.argv[2]) || 3032;

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (!url.pathname.startsWith(base)) { res.writeHead(302, { location: base }).end(); return; }
  try {
    let path = normalize(decodeURIComponent(url.pathname.slice(base.length)) || '.'); if (path === '.' || path.endsWith(sep)) path = join(path, 'index.html');
    const file = join(root, path); if (!file.startsWith(root + sep)) throw new Error('outside dist');
    const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }).end(await readFile(join(root, '404.html')).catch(() => 'Not found')); }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`));
