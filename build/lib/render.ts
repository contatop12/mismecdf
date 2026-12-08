/**
 * Monta uma página: front-matter → layout → componentes <x-*> → SEO → HTML minificado.
 */
import * as cheerio from 'cheerio';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { minify } from 'html-minifier-terser';
import { paths } from './paths.ts';
import { getImage } from './images.ts';
import { icon, sprite } from './icons.ts';
import { head, esc, type PageMeta, type HeadAssets } from './seo.ts';
import {
  site, nav, team, teamTerm, partners, reviews, videos, pillars, rodaSteps, rodaRules, courseStages, course, faqs,
  waLink, waMessages, type WaTopic, type Faq,
} from './site.ts';

type Ctx = { meta: PageMeta; icons: Set<string>; faq: Faq[] };
type El = cheerio.Cheerio<any>;
type Component = (el: El, ctx: Ctx) => Promise<string> | string;

const fmt = (n: number) => n.toLocaleString('pt-BR');
const attr = (el: El, k: string, d = '') => el.attr(k) ?? d;
const ic = (ctx: Ctx, name: string, cls = '') => (ctx.icons.add(name), icon(name, cls));

/** Front-matter em comentário HTML no topo: <!--- chave: valor ---> (JSON para listas/objetos). */
export function parsePage(src: string): { meta: Partial<PageMeta>; body: string } {
  const m = src.match(/^\s*<!---([\s\S]*?)--->/);
  if (!m) return { meta: {}, body: src };
  const meta: Record<string, unknown> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0 || !line.trim()) continue;
    const key = line.slice(0, i).trim();
    const raw = line.slice(i + 1).trim();
    meta[key] = /^[[{]/.test(raw) || raw === 'true' || raw === 'false' || /^\d+(\.\d+)?$/.test(raw) ? JSON.parse(raw) : raw;
  }
  return { meta: meta as Partial<PageMeta>, body: src.slice(m[0].length) };
}

async function picture(src: string, alt: string, o: { sizes?: string; cls?: string; priority?: boolean; widths?: number[]; ctx?: Ctx; imgCls?: string }) {
  const info = await getImage(src, o.widths);
  const sizes = o.sizes ?? '100vw';
  if (o.priority && o.ctx) o.ctx.meta.preload = [...(o.ctx.meta.preload ?? []), { avif: info.avif, sizes }];
  return `<picture${o.cls ? ` class="${o.cls}"` : ''}><source type="image/avif" srcset="${info.avif}" sizes="${sizes}"><source type="image/webp" srcset="${info.webp}" sizes="${sizes}"><img${o.imgCls ? ` class="${o.imgCls}"` : ''} src="${info.fallback}" alt="${esc(alt)}" width="${info.width}" height="${info.height}" loading="${o.priority ? 'eager' : 'lazy'}" decoding="${o.priority ? 'sync' : 'async'}"${o.priority ? ' fetchpriority="high"' : ''}></picture>`;
}

const ytThumb = (id: string) => `depoimento-curso-tci-${id}.jpg`;

function faqItems(list: Faq[], ctx: Ctx) {
  ctx.faq.push(...list);
  return list
    .map((f) => `<details class="faq__item"><summary><span>${esc(f.q)}</span>${ic(ctx, 'chevron-down', 'faq__chev')}</summary><div class="faq__answer"><p>${esc(f.a)}</p></div></details>`)
    .join('');
}

export const components: Record<string, Component> = {
  'x-icon': (el, ctx) => ic(ctx, attr(el, 'name'), attr(el, 'class')),

  'x-img': (el, ctx) =>
    picture(attr(el, 'src'), attr(el, 'alt'), {
      sizes: el.attr('sizes'),
      cls: el.attr('class'),
      priority: el.is('[priority]'),
      widths: el.attr('widths')?.split(',').map(Number),
      imgCls: el.attr('img-class'),
      ctx,
    }),

  'x-include': async (el) => readFile(join(paths.partials, `${attr(el, 'src')}.html`), 'utf8'),

  /** Texto em círculo (a "roda" de palavras) — decorativo; o texto também aparece como citação na página. */
  'x-ring': (el) => {
    const text = attr(el, 'text');
    const id = `ring-${Math.abs([...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36)}`;
    return `<svg class="ring ${attr(el, 'class')}" viewBox="0 0 600 600" aria-hidden="true" focusable="false"><defs><path id="${id}" d="M300,300 m-262,0 a262,262 0 1,1 524,0 a262,262 0 1,1 -524,0"/></defs><text><textPath href="#${id}" textLength="1640" lengthAdjust="spacing">${esc(text)}</textPath></text></svg>`;
  },

  'x-stats': () => {
    const s = site.stats;
    const n = (v: number, label: string, unit = '') =>
      `<span class="stat"><strong class="stat__n" data-count="${v}" data-unit="${unit}">${unit ? fmt(v / 1000) + ' ' + unit : fmt(v)}</strong> ${label}</span>`;
    return `<p class="stats">Desde ${site.foundingYear}, ${n(s.turmas, 'turmas')} formaram ${n(s.terapeutas, 'terapeutas comunitários')}, que já conduziram ${n(s.rodas, 'rodas', 'mil')} com ${n(s.participantes, 'participantes', 'mil')}.</p>`;
  },

  'x-pillars': (_el, ctx) => {
    const n = pillars.length;
    const tabs = pillars
      .map((p, i) => `<button class="pillars__node" type="button" role="tab" id="pilar-tab-${p.key}" aria-controls="pilar-${p.key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" style="--i:${i};--n:${n}"><span class="pillars__dot" aria-hidden="true"></span><span class="pillars__name">${p.name}</span></button>`)
      .join('');
    const panels = pillars
      .map((p, i) => `<div class="pillars__panel" role="tabpanel" id="pilar-${p.key}" aria-labelledby="pilar-tab-${p.key}" tabindex="0"${i ? ' data-hidden' : ''}><h3>${p.name}</h3><p>${p.text}</p></div>`)
      .join('');
    ic(ctx, 'users');
    return `<div class="pillars" data-pillars><div class="pillars__orbit" role="tablist" aria-label="Os cinco pilares teóricos da TCI">${tabs}</div><div class="pillars__core">${panels}</div></div>`;
  },

  'x-roda-steps': () =>
    `<div class="steps" data-steps><div class="steps__wheel" aria-hidden="true"><svg viewBox="0 0 200 200"><circle class="steps__track" cx="100" cy="100" r="86"/><circle class="steps__progress" cx="100" cy="100" r="86" pathLength="100"/></svg><span class="steps__count"><b data-step-n>1</b>/${rodaSteps.length}</span></div><ol class="steps__list">${rodaSteps
      .map((s, i) => `<li class="steps__item" style="--i:${i}"><span class="steps__num" aria-hidden="true">${i + 1}</span><h3>${s.name}</h3><p>${s.text}</p></li>`)
      .join('')}</ol></div>`,

  'x-roda-rules': (_el, ctx) =>
    `<ul class="rules">${rodaRules.map((r) => `<li>${ic(ctx, 'check')}<span>${r}</span></li>`).join('')}</ul>`,

  'x-course': () => {
    const bar = courseStages
      .map((s, i) => `<span class="hours__seg" style="--w:${(s.hours / course.hours) * 100}%;--i:${i}"><b>${s.hours} h/a</b></span>`)
      .join('');
    const list = courseStages
      .map((s, i) => `<li class="stage" style="--i:${i}"><p class="stage__meta"><span class="stage__num">Etapa ${i + 1}</span> <span>${s.hours} h/a · ${s.mode}</span></p><h3>${s.name}</h3><p>${s.text}</p></li>`)
      .join('');
    return `<div class="course"><div class="hours" role="img" aria-label="Carga horária: 130 horas-aula de módulos teóricos, 50 de vivências e 60 de estágio, total de 240."><div class="hours__bar">${bar}</div><p class="hours__total"><strong>${course.hours} h/a</strong> em até ${course.months} meses</p></div><ol class="stages">${list}</ol></div>`;
  },

  'x-videos': async (_el, ctx) => {
    ic(ctx, 'play');
    const items = await Promise.all(
      videos.map(async (v) =>
        `<li><button class="yt" type="button" data-yt="${v.id}" aria-label="Assistir: ${esc(v.title)}">${await picture(ytThumb(v.id), '', { sizes: '(min-width: 960px) 30vw, (min-width: 600px) 45vw, 90vw', widths: [320, 480] })}<span class="yt__play">${icon('play')}</span></button><p class="yt__title">${esc(v.title)}</p></li>`,
      ),
    );
    return `<ul class="videos">${items.join('')}</ul>`;
  },

  'x-reviews': (el, ctx) => {
    ic(ctx, 'star');
    const limit = Number(attr(el, 'limit', String(reviews.length)));
    const stars = `<span class="stars" role="img" aria-label="5 de 5 estrelas">${icon('star').repeat(5)}</span>`;
    const cards = reviews
      .slice(0, limit)
      .map((r) => `<li class="review"><blockquote><p>${esc(r.text)}</p></blockquote><p class="review__by">${stars}<span><strong>${esc(r.author)}</strong> ${esc(r.when)}</span></p></li>`)
      .join('');
    return `<ul class="reviews">${cards}</ul><p class="reviews__more"><a class="link" href="${site.google.url}" target="_blank" rel="noopener">Nota ${site.google.rating.toFixed(1).replace('.', ',')} no Google · ver todas as avaliações ${ic(ctx, 'arrow-up-right')}</a></p>`;
  },

  'x-team': async () => {
    const cards = await Promise.all(
      team.map(async (t, i) => `<li class="person" style="--k:${i}">${await picture(t.img, `Foto de ${t.name}, ${t.role.toLowerCase()} do MISMECDF`, { sizes: '128px', widths: [128, 256], cls: 'person__photo' })}<p class="person__name">${t.name}</p><p class="person__role">${t.role}</p></li>`),
    );
    return `<p class="team__term">${teamTerm}</p><ul class="team">${cards.join('')}</ul>`;
  },

  'x-partners': async () => {
    const logos = await Promise.all(partners.map(async (p) => `<li class="partner" title="${esc(p.name)}">${await picture(p.img, p.name, { sizes: '112px', widths: [112, 224] })}<span>${esc(p.name.split(' — ')[0])}</span></li>`));
    const track = logos.join('');
    return `<div class="marquee" data-marquee><ul class="marquee__track">${track}</ul><ul class="marquee__track" aria-hidden="true">${track.replace(/alt="[^"]*"/g, 'alt=""')}</ul></div>`;
  },

  'x-faq': (el, ctx) => {
    const sets = attr(el, 'set').split(',').map((s) => s.trim());
    // "tci" (conjunto inteiro) ou "tci:0" (uma pergunta do conjunto)
    const list = sets.flatMap((s) => {
      const [k, i] = s.split(':');
      const all = faqs[k] ?? [];
      return i === undefined ? all : all[Number(i)] ? [all[Number(i)]] : [];
    });
    if (!list.length) throw new Error(`x-faq: conjunto vazio (${sets})`);
    return `<div class="faq">${faqItems(list, ctx)}</div>`;
  },

  'x-nap': (_el, ctx) =>
    `<ul class="nap">
<li>${ic(ctx, 'map-pin')}<span><strong>Endereço</strong><a href="${site.maps.place}" target="_blank" rel="noopener">${site.address.street}<br>${site.address.building} — ${site.address.district}, ${site.address.city} (${site.address.region})<br>CEP ${site.address.postalCode}</a></span></li>
<li>${ic(ctx, 'clock')}<span><strong>Atendimento</strong>${site.hours.display}</span></li>
<li>${ic(ctx, 'whatsapp')}<span><strong>WhatsApp e telefone</strong><a data-wa="geral" href="#">${site.phone.display}</a></span></li>
</ul>`,

  'x-map': (_el, ctx) =>
    `<div class="map" data-map="${esc(site.maps.embed)}"><div class="map__placeholder">${ic(ctx, 'map-pin', 'map__pin')}<p><strong>${site.address.building}</strong><br>${site.address.street} — ${site.address.district}</p><div class="map__actions"><button class="btn btn--ghost" type="button" data-map-load>Carregar mapa</button><a class="btn btn--ghost" href="${site.maps.directions}" target="_blank" rel="noopener">${ic(ctx, 'navigation')}Como chegar</a></div></div></div>`,

  'x-contact-form': (_el, ctx) => {
    ic(ctx, 'send');
    ic(ctx, 'whatsapp');
    const opts = ['Curso de TCI', 'Roda de TCI', 'Roda de TCI na minha instituição', 'Quero ser voluntário(a)', 'Associado efetivo', 'Associado colaborador benemérito', 'Parceria', 'Outros assuntos'];
    return `<form class="form" data-contact action="/api/contato" method="post" novalidate>
<div class="form__row"><label for="f-nome">Nome</label><input id="f-nome" name="nome" type="text" autocomplete="name" required maxlength="120"></div>
<div class="form__grid">
<div class="form__row"><label for="f-tel">Celular com DDD</label><input id="f-tel" name="telefone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" placeholder="(61) 90000-0000"></div>
<div class="form__row"><label for="f-email">E-mail <span class="opt">(opcional)</span></label><input id="f-email" name="email" type="email" autocomplete="email" maxlength="160"></div>
</div>
<div class="form__row"><label for="f-assunto">Assunto</label><select id="f-assunto" name="assunto" required>${opts.map((o) => `<option>${o}</option>`).join('')}</select></div>
<div class="form__row"><label for="f-msg">Mensagem</label><textarea id="f-msg" name="mensagem" rows="5" maxlength="2000" placeholder="Conte como podemos ajudar ou como gostaria de contribuir."></textarea></div>
<div class="form__hp" aria-hidden="true"><label for="f-site">Não preencha</label><input id="f-site" name="site" type="text" tabindex="-1" autocomplete="off"></div>
<p class="form__legal">Usamos seus dados só para responder ao seu contato, conforme a <a class="link" href="/politica-de-privacidade/">Política de Privacidade</a>.</p>
<button class="btn btn--primary" type="submit">${icon('send')}Enviar mensagem</button>
<div class="form__status" role="status" aria-live="polite" hidden></div>
</form>`;
  },

  'x-breadcrumbs': (_el, ctx) => {
    const items = [['Início', '/'] as [string, string?], ...(ctx.meta.breadcrumb ?? [])];
    return `<nav class="crumbs" aria-label="Você está em"><ol>${items
      .map(([name, href], i) => (i < items.length - 1 ? `<li><a href="${href}">${name}</a></li>` : `<li aria-current="page">${name}</li>`))
      .join('')}</ol></nav>`;
  },

  'x-cta': (el, ctx) => {
    const topic = attr(el, 'topic', 'geral') as WaTopic;
    const title = attr(el, 'title', 'Vamos conversar?');
    const text = attr(el, 'text', 'A equipe responde pelo WhatsApp de segunda a sexta, das 14h às 18h.');
    const label = attr(el, 'label', 'Chamar no WhatsApp');
    return `<section class="cta-final" aria-labelledby="cta-${topic}"><div class="wrap cta-final__in"><div class="cta-final__dots" aria-hidden="true">${'<i></i>'.repeat(6)}</div><h2 id="cta-${topic}">${title}</h2><p>${text}</p><div class="actions"><a class="btn btn--wa" data-wa="${topic}" href="#">${ic(ctx, 'whatsapp')}${label}</a><a class="btn btn--ghost-light" href="/contato/">Outras formas de contato</a></div></div></section>`;
  },

  'x-nav': () => nav.map((l) => `<li><a href="${l.href}">${l.label}</a></li>`).join(''),
};

const names = Object.keys(components);
const selfClosing = (html: string) => html.replace(/<(x-[a-z-]+)([^>]*?)\s*\/>/g, '<$1$2></$1>');

/** {{caminho.no.objeto}} → valor */
function interpolate(html: string, vars: Record<string, unknown>) {
  return html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, key: string) => {
    const v = key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), vars);
    if (v === undefined) throw new Error(`Variável desconhecida: ${m}`);
    return String(v);
  });
}

export async function renderPage(meta: PageMeta, body: string, assets: HeadAssets) {
  const ctx: Ctx = { meta: { ...meta, preload: [] }, icons: new Set(['whatsapp', 'instagram', 'facebook', 'youtube', 'menu', 'x', 'arrow-up-right']), faq: [] };
  const vars = { site, year: new Date().getFullYear(), stats: { terapeutas: fmt(site.stats.terapeutas), rodas: fmt(site.stats.rodas), participantes: fmt(site.stats.participantes) } };
  const doc = `<!doctype html><html lang="${site.lang}"><head></head><body class="${meta.bodyClass ?? ''}">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<x-include src="header"></x-include>
<main id="conteudo" tabindex="-1">${body}</main>
<x-include src="footer"></x-include>
<x-include src="flutuante"></x-include>
<x-include src="cookies"></x-include>
</body></html>`;
  const $ = cheerio.load(selfClosing(interpolate(doc, vars)));

  for (let pass = 0; pass < 6; pass++) {
    const els = $(names.join(',')).toArray();
    if (!els.length) break;
    for (const node of els) {
      const el = $(node);
      if (!el.parents('html').length) continue;
      const html = await components[(node as unknown as { tagName: string }).tagName](el, ctx);
      el.replaceWith(selfClosing(interpolate(html, vars)));
    }
  }
  const left = $('*').toArray().find((n) => (n as unknown as { tagName?: string }).tagName?.startsWith('x-'));
  if (left) throw new Error(`Componente desconhecido: <${(left as unknown as { tagName: string }).tagName}> em ${meta.path}`);

  // Links de WhatsApp: <a data-wa="curso"> (tema de site.ts) ou data-wa="mensagem livre"
  $('a[data-wa]').each((_, a) => {
    const el = $(a);
    const v = el.attr('data-wa') ?? 'geral';
    const topic = (v in waMessages ? v : 'geral') as WaTopic;
    el.attr({ href: waLink(v in waMessages ? waMessages[topic] : v), target: '_blank', rel: 'noopener', 'data-track': 'whatsapp', 'data-topic': topic });
    el.removeAttr('data-wa');
  });
  $('a[target="_blank"]').each((_, a) => {
    const rel = new Set(($(a).attr('rel') ?? '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    $(a).attr('rel', [...rel].join(' '));
  });
  // Termos que não podem quebrar no hífen ("on-" / "line", "h/" / "a")
  const nobr = /(\bon-line\b|\d+ h\/a)/g;
  $('body *:not(script):not(style):not(textarea):not(option):not(title)').contents().each((_, n) => {
    const node = n as unknown as { type: string; data?: string };
    if (node.type !== 'text' || !node.data || !node.data.match(nobr)) return;
    $(n).replaceWith(esc(node.data).replace(nobr, '<span class="nobr">$1</span>'));
  });
  // Menu: página atual
  $('.nav a, .footer__nav a').each((_, a) => {
    if ($(a).attr('href') === meta.path) $(a).attr('aria-current', 'page');
  });

  const h1 = $('h1').length;
  if (h1 !== 1) console.warn(`⚠ ${meta.path}: ${h1} <h1> (esperado 1)`);
  $('img:not([alt])').each((_, img) => console.warn(`⚠ ${meta.path}: <img> sem alt`, $(img).attr('src')));

  // FAQ visível → FAQPage
  if (ctx.faq.length) ctx.meta.faq = ctx.faq;

  $('svg use').each((_, u) => {
    const id = $(u).attr('href')?.replace('#i-', '');
    if (id) ctx.icons.add(id);
  });
  $('body').prepend(sprite(ctx.icons));
  $('head').html(head(ctx.meta, assets));
  $('body').append(`<script type="module" src="${assets.mainJs}"></script>`);

  const html = await minify('<!doctype html>' + $.html().replace(/^<!DOCTYPE html>/i, ''), {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true,
    minifyJS: false,
    minifyCSS: false,
    removeRedundantAttributes: true,
    decodeEntities: true,
  });
  return { html, meta: ctx.meta };
}
