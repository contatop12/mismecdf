/** Números que contam até o valor final quando aparecem na tela. */
export function initCountUp() {
  const els = document.querySelectorAll<HTMLElement>('[data-count]');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const fmt = new Intl.NumberFormat('pt-BR');
  const render = (el: HTMLElement, v: number) => {
    const unit = el.dataset.unit;
    el.textContent = unit ? `${fmt.format(Math.round(v / 1000))} ${unit}` : fmt.format(Math.round(v));
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const el = e.target as HTMLElement;
        const to = Number(el.dataset.count);
        const t0 = performance.now();
        const dur = 1600;
        const step = (t: number) => {
          const p = Math.min(1, (t - t0) / dur);
          render(el, to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.6 },
  );
  els.forEach((el) => {
    el.style.minWidth = `${el.textContent!.length}ch`;
    io.observe(el);
  });
}
