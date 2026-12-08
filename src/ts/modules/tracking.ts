import { consentState } from './cookies';

/** Eventos de conversão no dataLayer; não são enviados se o visitante recusou os cookies. */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (consentState() === 'denied') return;
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...params });
}

export function initTracking() {
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a');
    if (!a) return;
    if (a.dataset.track === 'whatsapp') track('whatsapp_click', { topic: a.dataset.topic ?? 'geral', page: location.pathname });
    else if (a.href.startsWith('tel:')) track('phone_click', { page: location.pathname });
  });
}
