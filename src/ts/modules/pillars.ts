/**
 * Pilares da TCI como abas em roda: clique/toque/setas escolhem o pilar; enquanto ninguém interage
 * e o bloco está visível, a roda avança sozinha a cada 6 s.
 */
export function initPillars() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll<HTMLElement>('[data-pillars]').forEach((root) => {
    const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')!)!);
    let current = 0;
    let timer: number | undefined;
    let touched = false;

    const select = (i: number, focus = false) => {
      current = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === current;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].toggleAttribute('data-hidden', !on);
      });
      if (focus) tabs[current].focus();
      // No celular as abas rolam na horizontal: mantém a escolhida à vista
      if (touched) tabs[current].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    };
    const stop = () => { touched = true; clearInterval(timer); };

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { stop(); select(i); });
      t.addEventListener('keydown', (e) => {
        const k = e.key;
        if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(k)) return;
        e.preventDefault();
        stop();
        if (k === 'Home') select(0, true);
        else if (k === 'End') select(tabs.length - 1, true);
        else select(current + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1), true);
      });
    });
    root.addEventListener('pointerenter', () => clearInterval(timer));
    root.addEventListener('pointerleave', () => { if (!touched) start(); });

    const start = () => {
      if (reduce || touched) return;
      clearInterval(timer);
      timer = window.setInterval(() => select(current + 1), 6000);
    };
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : clearInterval(timer)), { threshold: 0.4 }).observe(root);
    select(0);
  });
}
