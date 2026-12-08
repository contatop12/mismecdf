/**
 * Aviso de cookies (LGPD): a medição (GTM, que traz o GA4) roda desde a primeira visita.
 * "Entendi" guarda a escolha por 12 meses; "Não quero" para a medição na hora e
 * nas próximas visitas as tags nem são carregadas.
 */
const KEY = 'mismec-consent';
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const TRACKING_COOKIE = /^(_ga.*|_gid|_gat.*|_gcl_.*|_fbp|_fbc|_clck|_clsk)$/;
type Choice = 'granted' | 'denied';

type W = Window & {
  dataLayer: unknown[];
  gtag?: (...a: unknown[]) => void;
  fbq?: (...a: unknown[]) => void;
  clarity?: (...a: unknown[]) => void;
  __gtm?: boolean;
};
const w = window as unknown as W;

/** Lê a escolha guardada (localStorage ou cookie próprio); vencida conta como "sem resposta". */
export function consentState(): Choice | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* modo privado */ }
  if (!raw) raw = document.cookie.match(new RegExp(`(?:^|; )${KEY}=([^;]*)`))?.[1] ?? null;
  if (!raw) return null;
  const [v, exp] = raw.split('|');
  if (exp && Number(exp) < Date.now()) return null;
  return v === 'granted' || v === 'denied' ? v : null;
}

function save(v: Choice) {
  try { localStorage.setItem(KEY, `${v}|${Date.now() + YEAR_MS}`); } catch { /* o cookie guarda */ }
  document.cookie = `${KEY}=${v}; max-age=${YEAR_MS / 1000}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
}

/** apaga os cookies de medição no domínio atual e nos domínios-pai */
function clearTrackingCookies() {
  const names = document.cookie.split('; ').map((c) => c.split('=')[0] ?? '').filter((n) => TRACKING_COOKIE.test(n));
  const labels = location.hostname.split('.');
  const domains = [''];
  for (let i = 0; i <= labels.length - 2; i++) {
    const d = labels.slice(i).join('.');
    domains.push(`; domain=${d}`, `; domain=.${d}`);
  }
  for (const n of names) for (const d of domains) document.cookie = `${n}=; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
}

function stopTracking() {
  w.gtag?.('consent', 'update', { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  w.fbq?.('consent', 'revoke');
  w.clarity?.('consent', false);
  clearTrackingCookies();
}

function loadGtm(id: string, state: Choice | null) {
  if (!id || w.__gtm) return;
  w.__gtm = true;
  w.dataLayer = w.dataLayer || [];
  // gtag precisa usar "arguments": é o formato que o GTM entende no dataLayer
  w.gtag = function () { w.dataLayer.push(arguments); };
  const v = state === 'denied' ? 'denied' : 'granted';
  w.gtag('consent', 'default', { ad_storage: v, analytics_storage: v, ad_user_data: v, ad_personalization: v });
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
  document.head.append(s);
}

export function initCookies(gtmId: string) {
  const box = document.querySelector<HTMLElement>('[data-cookies]');
  const float = document.querySelector<HTMLElement>('.wa-float');
  const state = consentState();

  const show = (on: boolean) => {
    if (!box) return;
    box.hidden = !on;
    if (float) {
      float.style.setProperty('--cookie-h', on ? `${box.offsetHeight}px` : '0px');
      float.classList.toggle('is-raised', on && innerWidth < 640);
    }
  };

  // Quem recusou antes: as tags nem são carregadas. Os demais: medição desde a abertura da página.
  if (state === 'denied') clearTrackingCookies();
  else loadGtm(gtmId, state);
  if (!state) setTimeout(() => show(true), 900);

  box?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-cookie]');
    if (!b) return;
    const c: Choice = b.dataset.cookie === 'nao' ? 'denied' : 'granted';
    save(c);
    show(false);
    if (c === 'denied') stopTracking();
    else loadGtm(gtmId, c); // quem tinha recusado e voltou pelo rodapé
  });
  document.querySelectorAll('[data-cookie-open]').forEach((b) => b.addEventListener('click', () => { show(true); box?.querySelector('button')?.focus(); }));
}
