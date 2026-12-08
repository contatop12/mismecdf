/**
 * Build completo do site estático → dist/
 *   npm run build
 */
import { readFile, writeFile, mkdir, rm, readdir, copyFile, stat, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as esbuild from 'esbuild';
import { bundleAsync, browserslistToTargets, Features } from 'lightningcss';
import * as cheerio from 'cheerio';
import { paths } from './lib/paths.ts';
import { site, nav, faqs, course, courseStages, pillars, rodaSteps, team, teamTerm, partners } from './lib/site.ts';
import { renderPage, parsePage } from './lib/render.ts';
import { buildOgImages, makeAppIcons } from './lib/images.ts';
import { abs, type PageMeta, type HeadAssets } from './lib/seo.ts';

const isDev = process.argv.includes('--dev');
const hash = (b: string | Uint8Array) => createHash('sha1').update(b).digest('hex').slice(0, 10);
const targets = browserslistToTargets(['> 0.3% in BR', 'last 2 versions', 'not dead', 'iOS >= 15', 'Safari >= 15']);

async function write(file: string, data: string | Uint8Array) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, data);
}
const outFor = (p: string) => join(paths.dist, p === '/' ? 'index.html' : p.endsWith('/') ? `${p}index.html` : p);

async function buildCss() {
  const opts = { targets, minify: !isDev, include: Features.Nesting | Features.MediaRangeSyntax, errorRecovery: false };
  const critical = await bundleAsync({ ...opts, filename: join(paths.css, 'critical.css') });
  const main = await bundleAsync({ ...opts, filename: join(paths.css, 'main.css') });
  const mainName = `/assets/main.${hash(main.code)}.css`;
  await write(join(paths.dist, mainName), main.code);
  return { criticalCss: Buffer.from(critical.code).toString(), mainCss: mainName };
}

async function buildJs() {
  const res = await esbuild.build({
    entryPoints: [join(paths.ts, 'main.ts')],
    bundle: true,
    splitting: true,
    format: 'esm',
    target: ['es2020', 'safari15'],
    minify: !isDev,
    sourcemap: isDev ? 'inline' : false,
    outdir: paths.distAssets,
    entryNames: '[name].[hash]',
    chunkNames: 'chunks/[name].[hash]',
    metafile: true,
    define: { __GTM_ID__: JSON.stringify(site.analytics.gtm), __DEV__: String(isDev) },
    legalComments: 'none',
  });
  const entry = Object.entries(res.metafile!.outputs).find(([file, o]) => o.entryPoint?.replace(/\\/g, '/').endsWith('src/ts/main.ts') && file.endsWith('.js'));
  if (!entry) throw new Error('Build JS: saída de src/ts/main.ts não encontrada');
  return '/' + entry[0].replace(/\\/g, '/').replace(/^dist[^/]*\//, '');
}

async function copyFonts() {
  const out = join(paths.distAssets, 'fonts');
  await mkdir(out, { recursive: true });
  const names: Record<string, string> = {};
  for (const f of await readdir(paths.fonts)) {
    const buf = await readFile(join(paths.fonts, f));
    const name = f.replace(/\.woff2$/, `.${hash(buf).slice(0, 8)}.woff2`);
    await writeFile(join(out, name), buf);
    names[f] = `/assets/fonts/${name}`;
  }
  return names;
}

/** Data do último commit que tocou o arquivo (lastmod estável entre deploys); sem git, a data em disco. */
function lastModified(file: string, mtime: Date) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: paths.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    if (!git('status', '--porcelain', '--', file)) {
      const iso = git('log', '-1', '--format=%cI', '--', file);
      if (iso) return new Date(iso).toISOString();
    }
  } catch {
    /* sem git */
  }
  return mtime.toISOString();
}

type Built = { meta: PageMeta; html: string; lastmod: string };

async function buildPages(assets: HeadAssets, ogMade: Set<string>) {
  const built: Built[] = [];
  for (const f of (await readdir(paths.pages)).filter((f) => f.endsWith('.html'))) {
    const file = join(paths.pages, f);
    const { meta: fm, body } = parsePage(await readFile(file, 'utf8'));
    const meta = fm as PageMeta;
    if (!meta.path || !meta.title || !meta.description) throw new Error(`${f}: front-matter precisa de path, title e description`);
    if (meta.og && !ogMade.has(meta.og)) {
      console.warn(`⚠ ${f}: arte OG "${meta.og}" não existe em src/assets/og — usando a da home`);
      meta.og = 'home';
    }
    const out = await renderPage(meta, body, assets);
    await write(outFor(meta.path === '/404/' ? '/404.html' : meta.path), out.html);
    built.push({ meta: out.meta, html: out.html, lastmod: lastModified(file, (await stat(file)).mtime) });
  }
  return built;
}

/** <main> renderizado → Markdown simples (llms-full.txt). */
function mainToMarkdown(html: string) {
  const $ = cheerio.load(html);
  const main = $('main');
  main.find('svg, script, style, form, .marquee__track[aria-hidden], .crumbs, .map, noscript, .pillars__orbit, [data-llms-skip], .steps__wheel').remove();
  const out: string[] = [];
  main.find('h1, h2, h3, h4, p, li, summary, blockquote').each((_, el) => {
    const $el = $(el);
    if ($el.parents('li, blockquote, details summary').length && el.tagName !== 'li') return;
    if (el.tagName === 'li' && $el.find('h3').length) {
      out.push(`- ${$el.find('h3').text().trim()}: ${$el.find('p').last().text().replace(/\s+/g, ' ').trim()}`);
      return;
    }
    if ($el.parents('li').length && el.tagName !== 'li') return;
    const text = $el.text().replace(/\s+/g, ' ').trim();
    if (!text) return;
    const t = el.tagName;
    if (t === 'h1') out.push(`# ${text}`);
    else if (t === 'h2') out.push(`\n## ${text}`);
    else if (t === 'h3' || t === 'summary') out.push(`\n### ${text}`);
    else if (t === 'h4') out.push(`#### ${text}`);
    else if (t === 'li') out.push(`- ${text}`);
    else if (t === 'blockquote') out.push(`> ${text}`);
    else out.push(text);
  });
  return [...new Set(out)].join('\n').replace(/\n{3,}/g, '\n\n');
}

async function buildSeoFiles(all: Built[]) {
  const indexable = all.filter((p) => !p.meta.noindex && p.meta.type !== '404');
  const pri = (p: Built) => p.meta.priority ?? (p.meta.path === '/' ? 1 : p.meta.type === 'legal' ? 0.2 : 0.8);

  // sitemap.xml (com imagens Open Graph)
  const urls = indexable
    .sort((a, b) => pri(b) - pri(a))
    .map((p) => `  <url><loc>${abs(p.meta.path)}</loc><lastmod>${p.lastmod.slice(0, 10)}</lastmod><changefreq>${p.meta.changefreq ?? (p.meta.type === 'legal' ? 'yearly' : 'monthly')}</changefreq><priority>${pri(p).toFixed(1)}</priority><image:image><image:loc>${abs(`/og/${p.meta.og ?? 'home'}.jpg`)}</image:loc></image:image></url>`);
  await write(join(paths.dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`);

  await write(
    join(paths.dist, 'robots.txt'),
    `# ${site.legalName} (${site.shortName}) — ${site.url}
# Buscadores e assistentes de IA são bem-vindos: o conteúdo é público e queremos
# que as pessoas encontrem informações corretas sobre a TCI, o curso e as rodas.

User-agent: *
Allow: /
Disallow: /api/

# Buscadores e respostas de IA (busca em tempo real e citações)
User-agent: Googlebot
User-agent: Bingbot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: Applebot
User-agent: DuckAssistBot
Allow: /
Disallow: /api/

# Treinamento de modelos (permitido; troque para Disallow se a ONG preferir)
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
Allow: /
Disallow: /api/

# Coletores agressivos sem benefício para a ONG
User-agent: Bytespider
User-agent: AhrefsBot
User-agent: SemrushBot
User-agent: MJ12bot
User-agent: DotBot
Crawl-delay: 10

Sitemap: ${site.url}/sitemap.xml
`,
  );

  // llms.txt (índice) + llms-full.txt (texto integral)
  const byPath = (p: string) => indexable.find((b) => b.meta.path === p);
  const line = (p?: Built) => (p ? `- [${p.meta.title.split(' | ')[0]}](${abs(p.meta.path)}): ${p.meta.description}` : '');
  const llms = `# ${site.legalName} (${site.shortName})

> ${site.description}

Fatos principais (fonte: site oficial ${site.url}):
- Organização não governamental, sem fins lucrativos, fundada em Brasília em ${site.foundingDisplay}. Missão: disseminar a Terapia Comunitária Integrativa (TCI).
- A TCI foi criada na década de 1980 pelo psiquiatra Adalberto Barreto, na Comunidade do Pirambu, em Fortaleza (CE), e integra a Política Nacional de Práticas Integrativas e Complementares do SUS (PNPIC) desde 2017.
- Pilares teóricos da TCI: ${pillars.map((p) => p.name.toLowerCase()).join(', ')}.
- ${course.name}: ${course.hours} horas-aula, formato híbrido, até ${course.months} meses, para ${course.audience.toLowerCase()}. Etapas: ${courseStages.map((s, i) => `${i + 1}) ${s.name} — ${s.hours} h/a, ${s.mode.toLowerCase()}`).join('; ')}.
- O MISMECDF é polo formador filiado à ABRATECOM (Associação Brasileira de Terapia Comunitária), que credencia e certifica os cursos de capacitação.
- Rodas de TCI gratuitas e abertas ao público, presenciais em Brasília e Entorno e on-line desde 2020. Etapas de uma roda: ${rodaSteps.map((s) => s.name.toLowerCase()).join(', ')}.
- Números (desde 2002): ${site.stats.turmas} turmas, ${site.stats.terapeutas.toLocaleString('pt-BR')} terapeutas comunitários formados, ${site.stats.rodas.toLocaleString('pt-BR')} rodas e ${site.stats.participantes.toLocaleString('pt-BR')} participantes.
- Endereço: ${site.address.full}. Atendimento: ${site.hours.display}.
- WhatsApp e telefone: ${site.phone.display} (https://wa.me/${site.phone.wa}).
- Equipe de gestão (${teamTerm}): ${team.map((t) => `${t.name} (${t.role.toLowerCase()})`).join('; ')}.
- Parceiros: ${partners.map((p) => p.name).join('; ')}.
- Avaliação no Google: nota ${site.google.rating.toFixed(1).replace('.', ',')} (${site.google.url}).
- Redes: Instagram ${site.social.instagram} · Facebook ${site.social.facebook} · YouTube ${site.social.youtube}

## Páginas
${['/', ...nav.map((n) => n.href)].map((p) => line(byPath(p))).filter(Boolean).join('\n')}

## Perguntas frequentes
${Object.values(faqs).flat().map((f) => `- ${f.q} ${f.a}`).join('\n')}

## Opcional
- [Conteúdo completo das páginas em texto](${site.url}/llms-full.txt)
- [Sitemap](${site.url}/sitemap.xml)
- [Política de privacidade](${site.url}/politica-de-privacidade/)
`;
  await write(join(paths.dist, 'llms.txt'), llms);
  const full = indexable
    .filter((p) => p.meta.type !== 'legal')
    .map((p) => `<!-- ${abs(p.meta.path)} -->\n${mainToMarkdown(p.html)}`)
    .join('\n\n---\n\n');
  await write(join(paths.dist, 'llms-full.txt'), `# ${site.legalName} (${site.shortName}) — conteúdo completo\n\nFonte: ${site.url} · Gerado em ${new Date().toISOString().slice(0, 10)}\n\n---\n\n${full}\n`);

  await write(
    join(paths.dist, 'manifest.webmanifest'),
    JSON.stringify(
      {
        name: `${site.shortName} — ${site.legalName}`,
        short_name: site.shortName,
        description: site.description,
        lang: site.lang,
        start_url: '/?utm_source=pwa',
        scope: '/',
        display: 'standalone',
        background_color: '#FFFDFA',
        theme_color: site.themeColor,
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Curso de TCI', url: '/curso-de-terapia-comunitaria-integrativa/' },
          { name: 'Rodas de TCI', url: '/rodas-de-terapia-comunitaria-integrativa/' },
          { name: 'Contato', url: '/contato/' },
        ],
      },
      null,
      2,
    ),
  );
  await write(
    join(paths.dist, 'humans.txt'),
    `/* ORGANIZAÇÃO */\n${site.legalName} (${site.shortName})\nSite: ${site.url}\nWhatsApp: ${site.phone.display}\n\n/* DESENVOLVIMENTO */\nDesenvolvido por ${site.credits.name} — ${site.credits.url}\n\n/* SITE */\nAtualizado: ${new Date().toISOString().slice(0, 10)}\nIdioma: Português (Brasil)\nPadrões: HTML5, CSS, TypeScript, Schema.org\nHospedagem: Cloudflare Workers\n`,
  );
  await write(join(paths.dist, '.well-known/security.txt'), `Contact: https://wa.me/${site.phone.wa}\nExpires: ${new Date(Date.now() + 365 * 864e5).toISOString()}\nPreferred-Languages: pt-BR\nCanonical: ${site.url}/.well-known/security.txt\n`);
}

async function buildStatic() {
  if (existsSync(paths.static)) await cp(paths.static, paths.dist, { recursive: true });
  await makeAppIcons(await readFile(join(paths.assetsSrc, 'logo-mark.svg'), 'utf8'));
}

export async function build() {
  const t0 = performance.now();
  await rm(paths.dist, { recursive: true, force: true });
  await mkdir(paths.dist, { recursive: true });
  const [css, mainJs, fonts, ogMade] = await Promise.all([buildCss(), buildJs(), copyFonts(), buildOgImages()]);
  await buildStatic();
  const assets: HeadAssets = { ...css, mainJs, fonts: [fonts['young-serif.woff2'], fonts['atkinson-next.woff2']] };
  // Os nomes com hash das fontes entram no CSS crítico (que declara os @font-face)
  for (const [orig, url] of Object.entries(fonts)) assets.criticalCss = assets.criticalCss.replaceAll(`/assets/fonts/${orig}`, url);
  const pages = await buildPages(assets, ogMade);
  await buildSeoFiles(pages);
  console.log(`✓ ${pages.length} páginas em ${Math.round(performance.now() - t0)} ms → dist/`);
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('build/build.ts')) {
  build().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
