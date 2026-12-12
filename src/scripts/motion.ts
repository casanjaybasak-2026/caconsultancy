// Site-wide motion: lazy Lottie animations + scroll-reveal for section content.
// Everything is decorative and respects prefers-reduced-motion.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
type Anim = { play(): void; pause(): void; goToAndStop(v: number, isFrame?: boolean): void; totalFrames: number; addEventListener(n: string, cb: () => void): void };

// ---- Lottie
let lottieLib: Promise<{ loadAnimation(o: object): Anim }> | null = null;
const loadLib = () => (lottieLib ??= import('lottie-web/build/player/lottie_light').then((m) => (m.default ?? m) as never));
const anims = new WeakMap<Element, Anim>();

const lottieObserver = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const el = e.target as HTMLElement;
      const existing = anims.get(el);
      if (existing) {
        if (!reduce) e.isIntersecting ? existing.play() : existing.pause();
        continue;
      }
      if (!e.isIntersecting) continue;
      loadLib()
        .then((lottie) => {
          el.replaceChildren();
          const anim = lottie.loadAnimation({
            container: el,
            renderer: 'svg',
            loop: el.dataset.loop === '1',
            autoplay: !reduce,
            path: el.dataset.lottie,
            rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true },
          });
          if (reduce) anim.addEventListener('DOMLoaded', () => anim.goToAndStop(Math.floor(anim.totalFrames * 0.7), true));
          anims.set(el, anim);
        })
        .catch(() => {});
    }
  },
  { rootMargin: '120px' },
);
document.querySelectorAll('[data-lottie]').forEach((el) => lottieObserver.observe(el));

// ---- Scroll reveal (skips the first hero section and anything containing a form)
if (!reduce && 'IntersectionObserver' in window) {
  const targets = new Set<HTMLElement>();
  document.querySelectorAll<HTMLElement>('main section.section .grid > *, main section.section h2, main [data-reveal]').forEach((el) => {
    if (el.closest('form') || el.querySelector('form, input, select, textarea')) return;
    targets.add(el);
  });
  const vh = window.innerHeight;
  targets.forEach((el) => {
    const i = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.setProperty('--reveal-delay', `${Math.min(i, 6) * 70}ms`);
    el.classList.add('reveal');
    // Already on screen: show immediately so nothing flickers.
    if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('is-visible');
  });
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-visible');
        revealObserver.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  targets.forEach((el) => !el.classList.contains('is-visible') && revealObserver.observe(el));
  document.documentElement.classList.add('motion-ready');
}
