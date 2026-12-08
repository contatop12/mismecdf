/**
 * Hero: a roda acompanha levemente o ponteiro e o anel de texto gira um pouco mais conforme a rolagem.
 */
export function initHero() {
  const art = document.querySelector<HTMLElement>('[data-tilt]');
  if (!art || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const img = art.querySelector<HTMLElement>('.hero__roda img');
  const ring = art.querySelector<SVGElement>('.hero__ring text');

  if (img && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      const r = art.getBoundingClientRect();
      if (r.bottom < 0) return;
      const x = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      img.style.setProperty('--tx', `${(x * 18).toFixed(1)}px`);
      img.style.setProperty('--ty', `${(y * 14).toFixed(1)}px`);
    }, { passive: true });
  }

  if (ring) {
    let ticking = false;
    const update = () => {
      ring.style.transform = `rotate(${(scrollY * 0.12).toFixed(1)}deg)`;
      ticking = false;
    };
    ring.style.transformOrigin = '300px 300px';
    addEventListener('scroll', () => {
      if (!ticking && scrollY < innerHeight * 1.5) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
  }
}
