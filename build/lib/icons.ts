/**
 * Ícones: Lucide (traço) + Simple Icons (marcas, CC0). Cada página recebe um <svg> sprite
 * só com os símbolos usados; no HTML: <x-icon name="phone"></x-icon> → <svg><use href="#i-phone"/></svg>.
 */
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { paths } from './paths.ts';

const require = createRequire(import.meta.url);
const si = require('simple-icons') as Record<string, { path: string }>;

const brands: Record<string, string> = {
  whatsapp: si.siWhatsapp.path,
  instagram: si.siInstagram.path,
  facebook: si.siFacebook.path,
  youtube: si.siYoutube.path,
};

const filled = new Set(['star', 'play']);
const lucideDir = join(paths.root, 'node_modules/lucide-static/icons');
const cache = new Map<string, string>();

function symbol(name: string): string {
  if (cache.has(name)) return cache.get(name)!;
  let out: string;
  if (brands[name]) {
    out = `<symbol id="i-${name}" viewBox="0 0 24 24"><path fill="currentColor" d="${brands[name]}"/></symbol>`;
  } else {
    const file = join(lucideDir, `${name}.svg`);
    if (!existsSync(file)) throw new Error(`Ícone não encontrado: ${name}`);
    const svg = readFileSync(file, 'utf8');
    const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s+/g, ' ').trim();
    out = filled.has(name)
      ? `<symbol id="i-${name}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round">${inner}</symbol>`
      : `<symbol id="i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${inner}</symbol>`;
  }
  cache.set(name, out);
  return out;
}

export function icon(name: string, cls = '') {
  return `<svg class="ic${cls ? ` ${cls}` : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
}

export function sprite(names: Set<string>) {
  return `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${[...names].sort().map(symbol).join('')}</svg>`;
}
