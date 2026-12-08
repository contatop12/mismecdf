/** Mapa do Google: carrega ao clicar ou quando a pessoa chega perto dele (na página de contato). */
export function initMap() {
  document.querySelectorAll<HTMLElement>('[data-map]').forEach((box) => {
    const load = () => {
      if (box.querySelector('iframe')) return;
      const f = document.createElement('iframe');
      f.src = box.dataset.map!;
      f.title = 'Mapa com a localização do MISMECDF na Asa Sul, Brasília';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.allowFullscreen = true;
      box.append(f);
      box.querySelector('.map__placeholder')?.remove();
    };
    box.querySelector('[data-map-load]')?.addEventListener('click', load);
    if (location.pathname.startsWith('/contato')) {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '200px' });
      io.observe(box);
    }
  });
}
