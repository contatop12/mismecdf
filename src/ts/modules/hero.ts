/**
 * Hero.
 * - O anel de texto gira sozinho e pode ser arrastado (mouse ou dedo): o gesto
 *   acelera, freia ou inverte o giro, e ao soltar a roda mantém o impulso e
 *   volta aos poucos à velocidade de cruzeiro.
 * - A rolagem da página dá um pequeno empurrão no anel.
 * - A roda 3D acompanha levemente o ponteiro.
 * Com "reduzir movimento" ativo, nada se move sozinho: o anel só gira enquanto
 * a pessoa arrasta, sem inércia.
 */
const CRUISE = 360 / 40; // graus por segundo (uma volta a cada 40 s)
const MAX_SPEED = 900; // limite do impulso ao soltar, em graus por segundo
const RELAX = 1.4; // segundos para o impulso voltar ao cruzeiro (constante de tempo)

export function initHero() {
  const art = document.querySelector<HTMLElement>('[data-tilt]');
  if (!art) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ring = art.querySelector<SVGSVGElement>('svg.hero__ring');
  const img = art.querySelector<HTMLElement>('.hero__roda img');

  if (!reduced && img && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      const r = art.getBoundingClientRect();
      if (r.bottom < 0) return;
      const x = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      img.style.setProperty('--tx', `${(x * 18).toFixed(1)}px`);
      img.style.setProperty('--ty', `${(y * 14).toFixed(1)}px`);
    }, { passive: true });
  }

  if (ring) spinnable(art, ring, reduced);
}

function spinnable(art: HTMLElement, ring: SVGSVGElement, reduced: boolean) {
  const cruise = reduced ? 0 : CRUISE;
  let angle = 0;
  let speed = cruise;
  let dir = 1; // sentido do cruzeiro: segue o último gesto
  let dragging = false;
  let pointerId = -1;
  let lastAngle = 0;
  let lastT = 0;
  let visible = true;
  let raf = 0;
  let prev = 0;

  art.classList.add('is-spinnable');
  art.addEventListener('dragstart', (e) => e.preventDefault());

  const paint = () => { ring.style.rotate = `${angle.toFixed(2)}deg`; };

  const pointerAngle = (e: PointerEvent) => {
    const r = art.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return { a: (Math.atan2(dy, dx) * 180) / Math.PI, d: Math.hypot(dx, dy) };
  };

  const frame = (t: number) => {
    raf = 0;
    const dt = Math.min((t - (prev || t)) / 1000, 0.05);
    prev = t;
    if (dragging) { prev = 0; return; }
    const target = cruise * dir;
    speed += (target - speed) * (1 - Math.exp(-dt / RELAX));
    angle = (angle + speed * dt) % 360;
    paint();
    if (visible && !document.hidden && (cruise > 0 || Math.abs(speed) > 0.01)) raf = requestAnimationFrame(frame);
    else prev = 0;
  };
  const wake = () => { if (!raf && !dragging && visible && !document.hidden) raf = requestAnimationFrame(frame); };

  art.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || dragging) return;
    const p = pointerAngle(e);
    if (p.d < 12) return;
    dragging = true;
    pointerId = e.pointerId;
    lastAngle = p.a;
    lastT = e.timeStamp;
    speed = 0;
    try { art.setPointerCapture(e.pointerId); } catch { /* ponteiro já liberado */ }
    art.classList.add('is-dragging');
  });

  art.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const p = pointerAngle(e);
    if (p.d < 12) return;
    let delta = p.a - lastAngle;
    if (delta > 180) delta -= 360;
    else if (delta < -180) delta += 360;
    const dt = Math.max((e.timeStamp - lastT) / 1000, 0.001);
    angle = (angle + delta) % 360;
    // velocidade suavizada do gesto, usada como impulso ao soltar
    speed = speed * 0.6 + (delta / dt) * 0.4;
    lastAngle = p.a;
    lastT = e.timeStamp;
    paint();
  });

  const release = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    art.classList.remove('is-dragging');
    // gesto parado há mais de 120 ms: sem impulso
    if (e.timeStamp - lastT > 120) speed = 0;
    speed = reduced ? 0 : Math.max(-MAX_SPEED, Math.min(MAX_SPEED, speed));
    if (Math.abs(speed) > 1) dir = Math.sign(speed);
    wake();
  };
  art.addEventListener('pointerup', release);
  art.addEventListener('pointercancel', release);

  if (!reduced) {
    let lastY = scrollY;
    addEventListener('scroll', () => {
      const dy = scrollY - lastY;
      lastY = scrollY;
      if (scrollY > innerHeight * 1.5) return;
      angle = (angle + dy * 0.12) % 360;
      paint();
      wake();
    }, { passive: true });
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(art);
  document.addEventListener('visibilitychange', wake);

  paint();
  wake();
}
