// Servidor local que imita a Vercel: arquivos de public/ e funções de api/.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
const raiz = join(import.meta.dirname, '..'), cfg = JSON.parse(await readFile(join(raiz, 'vercel.json'), 'utf8'));
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export const servidor = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  for (const h of cfg.headers[0].headers) res.setHeader(h.key, h.value);
  const m = u.pathname.match(/^\/api\/([a-z]+)$/);
  if (m) {
    let b = ''; for await (const c of req) b += c;
    req.query = Object.fromEntries(u.searchParams);
    try { req.body = b ? JSON.parse(b) : undefined; } catch { req.body = undefined; }
    res.status = (s) => ((res.statusCode = s), res);
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    return (await import(pathToFileURL(join(raiz, 'api', m[1] + '.js')))).default(req, res);
  }
  const p = u.pathname === '/' || /^\/[sl]\//.test(u.pathname) ? '/index.html' : normalize(u.pathname);
  try { const f = await readFile(join(raiz, 'public', p)); res.setHeader('Content-Type', TIPO[extname(p)] || 'application/octet-stream'); res.end(f); }
  catch { res.statusCode = 404; res.end('Não encontrado'); }
});
if (process.argv[1] === import.meta.filename) servidor.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
