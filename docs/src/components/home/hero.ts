/* Hero motion: one entrance timeline, a single shine sweep, and mild
   scroll depth. Hidden initial states are JS-owned: the component's
   inline script adds .hero-anim before first paint (full loads only,
   desktop width, motion allowed), the from() tweens here take over and
   drop the class in the same synchronous block, and the inline script's
   1.5s failsafe keeps the text visible if this module never runs. */

let cleanup: (() => void) | null = null;

export function teardownHero(): void {
  cleanup?.();
  cleanup = null;
}

export async function initHero(): Promise<void> {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero || hero.dataset.heroReady === 'true') return;
  hero.dataset.heroReady = 'true';

  const title = hero.querySelector<HTMLElement>('.hero-title');
  const lede = hero.querySelector<HTMLElement>('.hero-lede');
  const actions = hero.querySelector<HTMLElement>('[data-hero-actions]');
  const art = hero.querySelector<HTMLElement>('.art');
  const copy = hero.querySelector<HTMLElement>('.hero-copy');
  if (!title || !lede || !actions || !art || !copy) return;

  try {
    const [{ gsap }, { SplitText }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/SplitText'),
      import('gsap/ScrollTrigger'),
    ]);
    gsap.registerPlugin(SplitText, ScrollTrigger);
    if (!hero.isConnected) return;

    const mm = gsap.matchMedia();
    cleanup = () => mm.revert();

    /* Entrance and shine, whenever motion is allowed. The split hands the
       "gate." gradient to its own word element; the em keeps it if this
       never runs. The from() states are applied before .hero-anim is
       dropped, so the pre-hidden copy never flashes. */
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const split = SplitText.create(title, { type: 'words', aria: 'auto', wordsClass: 'hero-word' });
      const accentWord = title.querySelector<HTMLElement>('.hero-accent .hero-word');
      if (accentWord) {
        accentWord.classList.add('hero-word-accent');
        title.classList.add('hero-split');
      }

      const timeline = gsap.timeline();
      timeline.from(split.words, { y: 24, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06 });
      timeline.from([lede, actions], { y: 12, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.08 }, 0.35);
      if (accentWord) {
        timeline.fromTo(
          accentWord,
          { backgroundPosition: '150% 0%, 0% 0%' },
          { backgroundPosition: '-40% 0%, 0% 0%', duration: 0.8, ease: 'power2.inOut' },
          1.7,
        );
      }
      document.documentElement.classList.remove('hero-anim');

      return () => {
        split.revert();
        title.classList.remove('hero-split');
        accentWord?.classList.remove('hero-word-accent');
      };
    });

    /* Scroll depth: desktop only, scrubbed, never fading. */
    mm.add(
      { desktop: '(min-width: 768px)', reduce: '(prefers-reduced-motion: reduce)' },
      (context) => {
        const conditions = context.conditions ?? { desktop: false, reduce: false };
        if (!conditions.desktop || conditions.reduce) return;
        const depth = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.5 };
        gsap.to(art, { y: -30, ease: 'none', scrollTrigger: { ...depth } });
        gsap.to(copy, { y: -8, ease: 'none', scrollTrigger: { ...depth } });
      },
    );
  } catch {
    /* Motion libraries failed to load: everything stays visible. */
    document.documentElement.classList.remove('hero-anim');
    cleanup?.();
    cleanup = null;
  }
}
