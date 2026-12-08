/**
 * <head> (meta, Open Graph, preloads) e JSON-LD em grafo único por página.
 */
import { site, team, videos, course, courseStages, type Faq } from './site.ts';

export type PageType = 'home' | 'page' | 'about' | 'contact' | 'course' | 'rodas' | 'tci' | 'legal' | '404';

export type PageMeta = {
  path: string;
  title: string;
  description: string;
  type?: PageType;
  breadcrumb?: [string, string?][];
  og?: string; // slug da arte em src/assets/og
  ogAlt?: string;
  noindex?: boolean;
  priority?: number;
  changefreq?: string;
  bodyClass?: string;
  faq?: Faq[];
  preload?: { avif: string; sizes: string }[];
  image?: string;
  videos?: boolean;
};

export type HeadAssets = { criticalCss: string; mainCss: string; mainJs: string; fonts: string[] };

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const abs = (p: string) => (p.startsWith('http') ? p : site.url + p);

const ORG = `${site.url}/#org`;
const WEBSITE = `${site.url}/#website`;

function orgNode() {
  return {
    '@type': ['NGO', 'LocalBusiness'],
    '@id': ORG,
    name: site.name,
    legalName: site.legalName,
    alternateName: site.alternateNames,
    description: site.description,
    url: site.url + '/',
    logo: { '@type': 'ImageObject', url: abs('/logo-mismecdf.png'), width: 600, height: 600 },
    image: abs('/og/home.jpg'),
    foundingDate: site.foundingDate,
    foundingLocation: { '@type': 'Place', name: 'Brasília, DF' },
    telephone: site.phone.e164,
    priceRange: 'Rodas de TCI gratuitas',
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${site.address.street}, ${site.address.building}`,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
    hasMap: site.maps.place,
    openingHoursSpecification: site.hours.spec.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Distrito Federal' },
      { '@type': 'Country', name: 'Brasil' },
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: site.phone.e164,
      contactType: 'customer support',
      availableLanguage: 'Portuguese',
      areaServed: 'BR',
    },
    sameAs: Object.values(site.social),
    knowsAbout: [
      'Terapia Comunitária Integrativa',
      'Rodas de Terapia Comunitária',
      'Práticas Integrativas e Complementares em Saúde (PICS)',
      'Saúde mental comunitária',
      'Formação de terapeutas comunitários',
    ],
    memberOf: { '@type': 'Organization', name: 'ABRATECOM — Associação Brasileira de Terapia Comunitária', url: site.abratecom },
    member: team.map((t) => ({ '@type': 'OrganizationRole', roleName: t.role, member: { '@type': 'Person', name: t.name } })),
  };
}

function courseNode() {
  return {
    '@type': 'Course',
    '@id': `${site.url}/curso-de-terapia-comunitaria-integrativa/#curso`,
    name: course.name,
    description:
      'Formação de terapeutas comunitários com 240 horas-aula, teórico-vivencial e prática, no formato híbrido e com duração de até 10 meses. Aberto a maiores de 18 anos, de qualquer escolaridade.',
    url: `${site.url}/curso-de-terapia-comunitaria-integrativa/`,
    inLanguage: 'pt-BR',
    provider: { '@id': ORG },
    coursePrerequisites: 'Ter 18 anos ou mais. Não exige formação na área da saúde.',
    educationalCredentialAwarded: 'Certificado de Terapeuta Comunitário (curso credenciado pela ABRATECOM)',
    teaches: ['Condução de Rodas de Terapia Comunitária Integrativa', 'Pilares teóricos da TCI', 'Cuidado em grupo e redes solidárias'],
    syllabusSections: courseStages.map((s) => ({ '@type': 'Syllabus', name: `${s.name} (${s.hours} h/a, ${s.mode.toLowerCase()})`, description: s.text })),
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'Blended',
      courseWorkload: `PT${course.hours}H`,
      location: { '@type': 'Place', name: site.address.building, address: site.address.full },
    },
  };
}

function videoNodes() {
  return videos.map((v) => ({
    '@type': 'VideoObject',
    '@id': `https://www.youtube.com/watch?v=${v.id}#video`,
    name: v.title,
    description: `Depoimento sobre o Curso de Terapia Comunitária Integrativa do MISMECDF.`,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`],
    uploadDate: v.uploadDate,
    duration: v.duration,
    embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}`,
    contentUrl: `https://www.youtube.com/watch?v=${v.id}`,
    inLanguage: 'pt-BR',
    publisher: { '@id': ORG },
  }));
}

function rodaServiceNode() {
  return {
    '@type': 'Service',
    '@id': `${site.url}/rodas-de-terapia-comunitaria-integrativa/#servico`,
    name: 'Roda de Terapia Comunitária Integrativa',
    serviceType: 'Roda de Terapia Comunitária Integrativa (TCI)',
    description:
      'Encontro em grupo, conduzido por terapeutas comunitários formados, em que as pessoas partilham sofrimentos, conquistas e superações. Gratuito, presencial em Brasília e Entorno e on-line.',
    provider: { '@id': ORG },
    areaServed: [{ '@type': 'AdministrativeArea', name: 'Distrito Federal' }, { '@type': 'Country', name: 'Brasil' }],
    availableChannel: [
      { '@type': 'ServiceChannel', name: 'Presencial', serviceLocation: { '@type': 'Place', name: 'Brasília e Entorno' } },
      { '@type': 'ServiceChannel', name: 'On-line' },
    ],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL', availability: 'https://schema.org/InStock' },
  };
}

function tciNode() {
  return {
    '@type': 'DefinedTerm',
    '@id': `${site.url}/o-que-e-terapia-comunitaria-integrativa/#tci`,
    name: 'Terapia Comunitária Integrativa (TCI)',
    description:
      'Prática de cuidado em grupo criada na década de 1980 pelo psiquiatra Adalberto Barreto, na Comunidade do Pirambu (Fortaleza, CE). Integra a Política Nacional de Práticas Integrativas e Complementares do SUS desde 2017.',
    inDefinedTermSet: 'Práticas Integrativas e Complementares em Saúde (PNPIC-SUS)',
  };
}

export function jsonLd(meta: PageMeta) {
  const url = abs(meta.path);
  const pageType =
    meta.type === 'about' ? 'AboutPage'
    : meta.type === 'contact' ? 'ContactPage'
    : meta.faq?.length && meta.type === 'tci' ? ['WebPage', 'FAQPage']
    : 'WebPage';
  const graph: Record<string, unknown>[] = [
    orgNode(),
    {
      '@type': 'WebSite',
      '@id': WEBSITE,
      url: site.url + '/',
      name: site.name,
      alternateName: site.legalName,
      inLanguage: site.lang,
      publisher: { '@id': ORG },
    },
  ];
  const page: Record<string, unknown> = {
    '@type': pageType,
    '@id': `${url}#webpage`,
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: site.lang,
    isPartOf: { '@id': WEBSITE },
    about: { '@id': ORG },
    publisher: { '@id': ORG },
    primaryImageOfPage: meta.og ? { '@type': 'ImageObject', url: abs(`/og/${meta.og}.jpg`), width: 1200, height: 630 } : undefined,
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer'] },
  };
  if (meta.breadcrumb?.length) {
    const items = [['Início', '/'] as [string, string?], ...meta.breadcrumb];
    page.breadcrumb = { '@id': `${url}#breadcrumb` };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path ?? meta.path) })),
    });
  }
  if (meta.type === 'course' || meta.type === 'home') {
    graph.push(courseNode());
    if (meta.type === 'course') page.mainEntity = { '@id': `${site.url}/curso-de-terapia-comunitaria-integrativa/#curso` };
  }
  if (meta.type === 'rodas' || meta.type === 'home') {
    graph.push(rodaServiceNode());
    if (meta.type === 'rodas') page.mainEntity = { '@id': `${site.url}/rodas-de-terapia-comunitaria-integrativa/#servico` };
  }
  if (meta.type === 'tci') {
    graph.push(tciNode());
    page.about = { '@id': `${site.url}/o-que-e-terapia-comunitaria-integrativa/#tci` };
    page.mentions = { '@type': 'Person', name: 'Adalberto Barreto', jobTitle: 'Psiquiatra, criador da Terapia Comunitária Integrativa', affiliation: { '@type': 'CollegeOrUniversity', name: 'Universidade Federal do Ceará' } };
  }
  if (meta.videos) {
    const v = videoNodes();
    graph.push(...v);
    page.video = v.map((n) => ({ '@id': n['@id'] }));
  }
  if (meta.faq?.length) {
    const faqNode = {
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: meta.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    };
    if (Array.isArray(pageType)) Object.assign(page, { mainEntity: faqNode.mainEntity });
    else graph.push(faqNode);
  }
  graph.push(page);
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

export function head(meta: PageMeta, a: HeadAssets) {
  const url = abs(meta.path);
  const og = abs(`/og/${meta.og ?? 'home'}.jpg`);
  const robots = meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const speculation = JSON.stringify({
    prerender: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/api/*' } }, { not: { selector_matches: '[rel~=nofollow], [target=_blank]' } }] }, eagerness: 'moderate' }],
    prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/api/*' } }] }, eagerness: 'conservative' }],
  });
  return `<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script><script nomodule>document.documentElement.classList.remove('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="${site.themeColor}">
<meta name="color-scheme" content="light">
<meta name="format-detection" content="telephone=no">
${a.fonts.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${(meta.preload ?? []).map((p) => `<link rel="preload" as="image" type="image/avif" imagesrcset="${p.avif}" imagesizes="${p.sizes}" fetchpriority="high">`).join('\n')}
<style>${a.criticalCss}</style>
<link rel="stylesheet" href="${a.mainCss}" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="${a.mainCss}"></noscript>
<link rel="modulepreload" href="${a.mainJs}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="text/plain" href="/llms.txt" title="Resumo do site para assistentes de IA">
<meta name="geo.region" content="BR-DF">
<meta name="geo.placename" content="Brasília">
<meta name="geo.position" content="${site.geo.lat};${site.geo.lng}">
<meta name="ICBM" content="${site.geo.lat}, ${site.geo.lng}">
<meta property="og:locale" content="${site.locale}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.shortName}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(meta.ogAlt ?? meta.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.title)}">
<meta name="twitter:description" content="${esc(meta.description)}">
<meta name="twitter:image" content="${og}">
<script type="application/ld+json">${jsonLd(meta)}</script>
<script type="speculationrules">${speculation}</script>`;
}
