/**
 * Auditoria do dist/: links internos, âncoras, H1 único, title/description, canonical, JSON-LD válido,
 * imagens com alt e dimensões, ids duplicados, sitemap ↔ páginas, crédito da P12 no rodapé.
 *   npm run check
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as cheerio from 'cheerio';
import { paths } from './lib/paths.ts';
import { site } from './lib/site.ts';

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const errors: string[] = [];
const warns: string[] = [];
const files = (await walk(paths.dist)).filter((f) => f.endsWith('.html'));
const urlOf = (f: string) => '/' + relative(paths.dist, f).replace(/\\/g, '/').replace(/index\.html$/, '');
const pages = new Map<string, cheerio.CheerioAPI>();
for (const f of files) pages.set(urlOf(f), cheerio.load(await readFile(f, 'utf8')));

const redirects = existsSync(join(paths.dist, '_redirects')) ? (await readFile(join(paths.dist, '_redirects'), 'utf8')).split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/)[0]) : [];

function resolves(href: string) {
  const [p] = href.split('#');
  if (!p) return true;
  if (redirects.includes(p)) return true;
  const f = join(paths.dist, p);
  return existsSync(f) && (!p.endsWith('/') || existsSync(join(f, 'index.html')));
}

const titles = new Map<string, string>();
for (const [url, $] of pages) {
  const is404 = url === '/404.html';
  const title = $('title').text();
  const desc = $('meta[name="description"]').attr('content') ?? '';
  if (!title) errors.push(`${url}: sem <title>`);
  if (title.length > 65) warns.push(`${url}: title com ${title.length} caracteres`);
  if (desc.length < 110 || desc.length > 165) warns.push(`${url}: description com ${desc.length} caracteres`);
  if (titles.has(title)) errors.push(`${url}: title repetido de ${titles.get(title)}`);
  titles.set(title, url);
  if ($('h1').length !== 1) errors.push(`${url}: ${$('h1').length} <h1>`);
  if (!is404 && $('link[rel="canonical"]').attr('href') !== site.url + url) errors.push(`${url}: canonical incorreto (${$('link[rel="canonical"]').attr('href')})`);
  $('script[type="application/ld+json"]').each((_, s) => {
    try { JSON.parse($(s).text()); } catch { errors.push(`${url}: JSON-LD inválido`); }
  });
  $('img').each((_, i) => {
    const img = $(i);
    if (img.attr('alt') === undefined) errors.push(`${url}: <img> sem alt (${img.attr('src')})`);
    if (!img.attr('width') || !img.attr('height')) warns.push(`${url}: <img> sem width/height (${img.attr('src')})`);
  });
  const ids = new Set<string>();
  $('[id]').each((_, e) => {
    const id = $(e).attr('id')!;
    if (ids.has(id)) errors.push(`${url}: id duplicado #${id}`);
    ids.add(id);
  });
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href')!;
    if (href.startsWith('#') && href.length > 1 && !ids.has(href.slice(1)) && !$(href).length) errors.push(`${url}: âncora inexistente ${href}`);
    if (href.startsWith('/') && !href.startsWith('//') && !resolves(href)) errors.push(`${url}: link quebrado ${href}`);
    if (href.startsWith('/') && href.includes('#')) {
      const [p, h] = href.split('#');
      const target = pages.get(p || url);
      if (target && h && !target(`#${h}`).length) errors.push(`${url}: âncora ${href} não existe na página de destino`);
    }
  });
  for (const src of $('img[src], source[srcset]').map((_, e) => ($(e).attr('src') ?? $(e).attr('srcset')!.split(',')[0].trim().split(' ')[0])).get()) {
    if (src.startsWith('/') && !existsSync(join(paths.dist, src))) errors.push(`${url}: imagem inexistente ${src}`);
  }
  const credit = $('footer a[href="https://p12digital.com.br/"]');
  if (!credit.length || !/Desenvolvido por P12 Digital/.test(credit.closest('p, div').text())) errors.push(`${url}: rodapé sem "Desenvolvido por P12 Digital"`);
}

const sitemap = await readFile(join(paths.dist, 'sitemap.xml'), 'utf8');
for (const loc of sitemap.match(/<loc>[^<]+<\/loc>/g) ?? []) {
  const u = loc.replace(/<\/?loc>/g, '').replace(site.url, '');
  if (u.startsWith('/og/')) continue;
  if (!pages.has(u)) errors.push(`sitemap: ${u} não existe no dist`);
}
for (const f of ['robots.txt', 'llms.txt', 'llms-full.txt', 'manifest.webmanifest', '404.html', '_headers', '_redirects', 'favicon.svg']) {
  if (!existsSync(join(paths.dist, f))) errors.push(`falta dist/${f}`);
}
const size = (await Promise.all((await walk(paths.dist)).map((f) => stat(f).then((s) => s.size)))).reduce((a, b) => a + b, 0);

warns.forEach((w) => console.warn('⚠', w));
errors.forEach((e) => console.error('✗', e));
console.log(`${pages.size} páginas · ${(size / 1024 / 1024).toFixed(2)} MB no dist · ${errors.length} erros · ${warns.length} avisos`);
if (errors.length) process.exit(1);
