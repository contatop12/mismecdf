/**
 * Etapas da roda: a etapa no meio da tela fica em destaque e o anel lateral mostra o progresso (1/5 … 5/5).
 */
export function initSteps() {
  document.querySelectorAll<HTMLElement>('[data-steps]').forEach((root) => {
    const items = [...root.querySelectorAll<HTMLElement>('.steps__item')];
    const n = root.querySelector<HTMLElement>('[data-step-n]');
    const wheel = root.querySelector<HTMLElement>('.steps__wheel');
    const set = (i: number) => {
      items.forEach((el, k) => el.classList.toggle('is-active', k === i));
      if (n) n.textContent = String(i + 1);
      wheel?.style.setProperty('--p', String(((i + 1) / items.length) * 100));
    };
    set(0);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) set(items.indexOf(e.target as HTMLElement));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.forEach((el) => io.observe(el));
  });
}
