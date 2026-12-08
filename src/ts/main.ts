/**
 * Ponto de entrada: módulos leves rodam já; os demais são carregados só nas páginas que os usam.
 */
import { initHeader } from './modules/header';
import { initReveal } from './modules/reveal';
import { initCookies } from './modules/cookies';
import { initTracking } from './modules/tracking';
import { captureAttribution } from './modules/attribution';

declare global {
  const __GTM_ID__: string;
  const __DEV__: boolean;
}

const has = (sel: string) => document.querySelector(sel) !== null;
const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));

captureAttribution();
initHeader();
initReveal();
initCookies(__GTM_ID__);
initTracking();

if (has('[data-tilt]')) import('./modules/hero').then((m) => m.initHero());
if (has('[data-count]')) import('./modules/countup').then((m) => m.initCountUp());
if (has('[data-pillars]')) import('./modules/pillars').then((m) => m.initPillars());
if (has('[data-steps]')) import('./modules/steps').then((m) => m.initSteps());
idle(() => {
  if (has('[data-yt]')) import('./modules/youtube').then((m) => m.initYouTube());
  if (has('[data-map]')) import('./modules/map').then((m) => m.initMap());
  if (has('[data-contact]')) import('./modules/contact').then((m) => m.initContact());
});
