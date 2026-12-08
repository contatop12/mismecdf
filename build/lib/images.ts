/**
 * Pipeline de imagens: AVIF + WebP em várias larguras a partir dos originais em src/assets/img.
 * Nome descritivo + hash do conteúdo (cache imutável). Cache em disco (.cache/img) para builds rápidos.
 */
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile, mkdir, copyFile, access, writeFile, readdir } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { paths } from './paths.ts';

sharp.concurrency(0);

export type ImageInfo = {
  width: number;
  height: number;
  hasAlpha: boolean;
  avif: string;
  webp: string;
  fallback: string;
  widths: number[];
  largest: string;
};

const DEFAULT_WIDTHS = [320, 480, 640, 800, 1080, 1440];
const cache = new Map<string, Promise<ImageInfo>>();
const exists = (p: string) => access(p).then(() => true, () => false);
const sha = (b: Buffer | string) => createHash('sha1').update(b).digest('hex').slice(0, 8);

export function getImage(src: string, widths?: number[]): Promise<ImageInfo> {
  const key = `${src}|${widths?.join(',') ?? ''}`;
  if (!cache.has(key)) cache.set(key, processImage(src, widths));
  return cache.get(key)!;
}

async function processImage(src: string, widths = DEFAULT_WIDTHS): Promise<ImageInfo> {
  const input = join(paths.img, src);
  const buf = await readFile(input).catch(() => {
    throw new Error(`Imagem não encontrada: src/assets/img/${src}`);
  });
  const hash = sha(buf);
  const meta = await sharp(buf).metadata();
  const ow = meta.width!;
  const oh = meta.height!;
  const name = parse(src).name.replace(/[^a-z0-9-]/gi, '-').toLowerCase().slice(0, 80);
  const cap = Math.min(ow, 1600);
  let ws = widths.filter((w) => w < cap);
  ws.push(cap);
  ws = [...new Set(ws)].sort((a, b) => a - b);

  await mkdir(paths.imgCache, { recursive: true });
  await mkdir(paths.distImg, { recursive: true });

  await Promise.all(
    ws.flatMap((w) =>
      (['avif', 'webp'] as const).map(async (fmt) => {
        const file = `${name}.${hash}-${w}.${fmt}`;
        const cached = join(paths.imgCache, file);
        if (!(await exists(cached))) {
          const pipe = sharp(buf).resize({ width: w, withoutEnlargement: true });
          if (fmt === 'avif') await pipe.avif({ quality: meta.hasAlpha ? 58 : 52, effort: 5, chromaSubsampling: meta.hasAlpha ? '4:4:4' : '4:2:0' }).toFile(cached);
          else await pipe.webp({ quality: 78, alphaQuality: 90, effort: 5, smartSubsample: true }).toFile(cached);
        }
        await copyFile(cached, join(paths.distImg, file));
      }),
    ),
  );

  const url = (w: number, fmt: string) => `/img/${name}.${hash}-${w}.${fmt}`;
  const mid = ws.find((w) => w >= 640) ?? ws[ws.length - 1];
  return {
    width: ow,
    height: oh,
    hasAlpha: !!meta.hasAlpha,
    widths: ws,
    avif: ws.map((w) => `${url(w, 'avif')} ${w}w`).join(', '),
    webp: ws.map((w) => `${url(w, 'webp')} ${w}w`).join(', '),
    fallback: url(mid, 'webp'),
    largest: url(ws[ws.length - 1], 'webp'),
  };
}

/**
 * Imagens Open Graph (1200×630). As artes ficam em src/assets/og/<slug>.png (geradas por
 * tools/og/og.html no navegador, com as fontes do site); aqui viram JPEG otimizado.
 */
export async function buildOgImages() {
  const dir = join(paths.assetsSrc, 'og');
  const out = join(paths.dist, 'og');
  await mkdir(out, { recursive: true });
  await mkdir(paths.imgCache, { recursive: true });
  const made = new Set<string>();
  if (!(await exists(dir))) return made;
  for (const f of await readdir(dir)) {
    if (!/\.(png|jpe?g)$/i.test(f)) continue;
    const buf = await readFile(join(dir, f));
    const slug = parse(f).name;
    const cached = join(paths.imgCache, `og-${slug}-${sha(buf)}.jpg`);
    if (!(await exists(cached))) {
      await sharp(buf).resize(1200, 630, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 84, mozjpeg: true }).toFile(cached);
    }
    await copyFile(cached, join(out, `${slug}.jpg`));
    made.add(slug);
  }
  return made;
}

/** Ícones do app (favicon PNG, apple-touch, PWA) a partir do SVG da marca. */
export async function makeAppIcons(svg: string) {
  const sizes: [string, number, 'none' | 'white' | 'brand', number][] = [
    ['favicon-32.png', 32, 'none', 1],
    ['favicon-48.png', 48, 'none', 1],
    ['apple-touch-icon.png', 180, 'white', 0.84],
    ['icon-192.png', 192, 'white', 0.84],
    ['icon-512.png', 512, 'white', 0.84],
    ['icon-maskable-512.png', 512, 'white', 0.66],
  ];
  for (const [name, size, bg, scale] of sizes) {
    const inner = Math.round(size * scale);
    const ic = await sharp(Buffer.from(svg), { density: 384 }).resize(inner, inner).png().toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: bg === 'none' ? { r: 0, g: 0, b: 0, alpha: 0 } : '#ffffff' } })
      .composite([{ input: ic, gravity: 'center' }])
      .png({ compressionLevel: 9 })
      .toFile(join(paths.dist, name));
  }
  await writeFile(join(paths.dist, 'favicon.svg'), svg);
  // Logo quadrado para o schema (Organization.logo): mínimo 112×112, fundo branco.
  await sharp({ create: { width: 600, height: 600, channels: 4, background: '#ffffff' } })
    .composite([{ input: await sharp(Buffer.from(svg), { density: 384 }).resize(520, 520).png().toBuffer(), gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(join(paths.dist, 'logo-mismecdf.png'));
}
