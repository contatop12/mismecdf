/**
 * Consentimento (LGPD): o Google Tag Manager só carrega depois de "Aceitar".
 * A escolha fica no localStorage e pode ser revista em "Preferências de cookies".
 */
const KEY = 'mismec-consent';
type Choice = 'aceitar' | 'recusar';

function loadGtm(id: string) {
  if (!id || (window as unknown as { __gtm?: boolean }).__gtm) return;
  (window as unknown as { __gtm?: boolean }).__gtm = true;
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
  document.head.append(s);
}

export function initCookies(gtmId: string) {
  const box = document.querySelector<HTMLElement>('[data-cookies]');
  const float = document.querySelector<HTMLElement>('.wa-float');
  let choice: Choice | null = null;
  try { choice = localStorage.getItem(KEY) as Choice | null; } catch { /* modo privado */ }

  const show = (on: boolean) => {
    if (!box) return;
    box.hidden = !on;
    if (float) {
      float.style.setProperty('--cookie-h', on ? `${box.offsetHeight}px` : '0px');
      float.classList.toggle('is-raised', on && innerWidth < 640);
    }
  };

  if (choice === 'aceitar') {
    // Carrega depois da primeira interação ou de alguns segundos: não pesa na abertura da página
    const go = () => loadGtm(gtmId);
    ['pointerdown', 'keydown', 'scroll'].forEach((ev) => addEventListener(ev, go, { once: true, passive: true }));
    setTimeout(go, 3500);
  } else if (!choice) {
    setTimeout(() => show(true), 900);
  }

  box?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-cookie]');
    if (!b) return;
    const c = b.dataset.cookie as Choice;
    try { localStorage.setItem(KEY, c); } catch { /* ignora */ }
    show(false);
    if (c === 'aceitar') loadGtm(gtmId);
  });
  document.querySelectorAll('[data-cookie-open]').forEach((b) => b.addEventListener('click', () => { show(true); box?.querySelector('button')?.focus(); }));
}
