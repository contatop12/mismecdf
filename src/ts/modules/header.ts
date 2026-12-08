/** Cabeçalho: some ao rolar para baixo, volta ao subir; menu de celular acessível. */
export function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  const toggle = header.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const nav = document.getElementById('menu');
  let last = scrollY;
  let ticking = false;

  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    const open = toggle?.getAttribute('aria-expanded') === 'true';
    if (!open) header.classList.toggle('is-hidden', y > last && y > 320);
    last = y;
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  // Foco num elemento escondido sob o cabeçalho: mostra o cabeçalho
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  if (!toggle || !nav) return;
  const label = toggle.querySelector('.sr-only');
  const setOpen = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (label) label.textContent = open ? 'Fechar menu' : 'Abrir menu';
    if (open) nav.querySelector<HTMLElement>('a')?.focus();
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
  });
  matchMedia('(min-width: 1081px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}
