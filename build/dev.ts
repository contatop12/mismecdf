/**
 * Servidor local: npm run dev (build + recarga ao salvar) · npm run preview (só serve o dist/).
 * Imita o Workers Static Assets: /pasta → /pasta/, 404.html para o que não existe, _redirects simples.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch, existsSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { paths } from './lib/paths.ts';
import { build } from './build.ts';

const preview = process.argv.includes('--preview');
const PORT = Number(process.env.PORT ?? 4321);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};

let version = Date.now();
const reload = `<script>(()=>{let v;setInterval(async()=>{try{const r=await fetch('/__v');const t=await r.text();if(v&&t!==v)location.reload();v=t}catch{}},800)})()</script>`;

function redirects(): [string, string, number][] {
  const f = join(paths.dist, '_redirects');
  if (!existsSync(f)) return [];
  return readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => { const [a, b, c] = l.split(/\s+/); return [a, b, Number(c ?? 301)]; });
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/__v') return res.end(String(version));
  const rule = redirects().find(([from]) => from === url.pathname);
  if (rule) { res.writeHead(rule[2], { Location: rule[1] }); return res.end(); }
  let file = join(paths.dist, decodeURIComponent(url.pathname));
  try {
    const s = await stat(file).catch(() => null);
    if (s?.isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(307, { Location: url.pathname + '/' }); return res.end(); }
      file = join(file, 'index.html');
    } else if (!s && existsSync(file + '.html')) file += '.html';
    let body: Buffer | string = await readFile(file);
    const type = types[extname(file)] ?? 'application/octet-stream';
    if (!preview && type.startsWith('text/html')) body = body.toString().replace('</body>', reload + '</body>');
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    const nf = join(paths.dist, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(existsSync(nf) ? await readFile(nf) : 'Not found');
  }
}).listen(PORT, () => console.log(`→ http://localhost:${PORT}${preview ? ' (preview)' : ''}`));

if (!preview) {
  await build();
  version = Date.now();
  let timer: NodeJS.Timeout | undefined;
  let running = false;
  for (const dir of [paths.src, join(paths.root, 'build')]) {
    watch(dir, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (running) return;
        running = true;
        try { await build(); version = Date.now(); } catch (e) { console.error(e); }
        running = false;
      }, 150);
    });
  }
}
