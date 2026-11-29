/* Hero motion: entrance, scroll depth, and the draggable gate easter egg.
   Hidden initial states are JS-owned: the component's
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
  const gateStage = hero.querySelector<HTMLElement>('[data-hero-gate-stage]');
  const gate = hero.querySelector<SVGGElement>('[data-hero-gate]');
  const gateControl = hero.querySelector<HTMLElement>('[data-hero-gate-control]');
  const wild = hero.querySelector<HTMLElement>('[data-hero-wild]');
  if (!title || !lede || !actions || !art || !copy || !gateStage || !gate || !gateControl || !wild) return;

  try {
    const [{ gsap }, { SplitText }, { ScrollTrigger }, { Draggable }] = await Promise.all([
      import('gsap'),
      import('gsap/SplitText'),
      import('gsap/ScrollTrigger'),
      import('gsap/Draggable'),
    ]);
    gsap.registerPlugin(SplitText, ScrollTrigger, Draggable);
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

    mm.add(
      { reduce: '(prefers-reduced-motion: reduce)', allow: '(prefers-reduced-motion: no-preference)' },
      (context) => {
        const reduceMotion = context.conditions?.reduce ?? false;
        const gateTravel = Number(gateStage.dataset.gateTravel);
        if (!Number.isFinite(gateTravel) || gateTravel <= 0) return;

        const wildMeta = wild.querySelectorAll<HTMLElement>('[data-hero-wild-meta]');
        const wildLines = wild.querySelectorAll<HTMLElement>('[data-hero-wild-line]');
        const wildStamp = wild.querySelector<HTMLElement>('[data-hero-wild-stamp]');
        const wildTargets = [wild, ...wildMeta, ...wildLines, ...(wildStamp ? [wildStamp] : [])];
        const wildTimeline = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
        wildTimeline
          .fromTo(
            wild,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.38, ease: 'power3.out' },
            0,
          )
          .fromTo(
            wildMeta,
            { y: 8, opacity: 0, filter: 'blur(6px)' },
            { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.26, stagger: 0.05 },
            0.12,
          )
          .fromTo(
            wildLines,
            { y: 26, opacity: 0, scale: 0.92, rotation: -4, filter: 'blur(10px)' },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              rotation: 0,
              filter: 'blur(0px)',
              duration: 0.42,
              stagger: 0.09,
              ease: 'back.out(2.2)',
            },
            0.06,
          );
        if (wildStamp) {
          wildTimeline.fromTo(
            wildStamp,
            { y: 8, opacity: 0, scale: 1.6, rotation: -22 },
            { y: 0, opacity: 0.88, scale: 1, rotation: -8, duration: 0.38, ease: 'back.out(2.4)' },
            0.32,
          );
        }

        let currentProgress = 0;
        const renderProgress = (lift: number) => {
          const progress = gsap.utils.clamp(0, 1, lift);
          const value = Math.round(progress * 100);
          currentProgress = progress;
          wildTimeline.progress(gsap.utils.clamp(0, 1, (progress - 0.72) / 0.28));
          gateControl.setAttribute('aria-valuenow', String(value));
          gateControl.setAttribute(
            'aria-valuetext',
            value === 0 ? 'Closed' : value === 100 ? 'Fully raised — Wild inside' : `Raised ${value}%`,
          );
        };
        const renderY = (y: number) => renderProgress(-y / gateTravel);
        const animateGate = (progress: number) => {
          const targetProgress = gsap.utils.clamp(0, 1, progress);
          gsap.killTweensOf(gate);
          gsap.to(gate, {
            y: -gateTravel * targetProgress,
            duration: reduceMotion ? 0 : 0.85,
            ease: 'power3.inOut',
            overwrite: true,
            onUpdate: () => renderY(Number(gsap.getProperty(gate, 'y'))),
            onComplete: () => renderProgress(targetProgress),
          });
        };

        gsap.set(gate, { y: 0 });
        renderProgress(0);
        const draggables = Draggable.create(gate, {
          trigger: gateControl,
          type: 'y',
          bounds: { minY: -gateTravel, maxY: 0 },
          cursor: 'grab',
          activeCursor: 'grabbing',
          edgeResistance: 1,
          minimumMovement: 6,
          allowNativeTouchScrolling: false,
          zIndexBoost: false,
          onPressInit: () => gsap.killTweensOf(gate),
          onDrag: () => renderY(Number(gsap.getProperty(gate, 'y'))),
          onDragEnd: () => renderY(Number(gsap.getProperty(gate, 'y'))),
          onClick: () => animateGate(currentProgress > 0.5 ? 0 : 1),
        });

        const onGateKeyDown = (event: KeyboardEvent) => {
          let targetProgress = currentProgress;
          switch (event.key) {
            case 'ArrowUp':
              targetProgress += event.shiftKey ? 0.25 : 0.1;
              break;
            case 'ArrowDown':
              targetProgress -= event.shiftKey ? 0.25 : 0.1;
              break;
            case 'PageUp':
              targetProgress += 0.25;
              break;
            case 'PageDown':
              targetProgress -= 0.25;
              break;
            case 'Home':
              targetProgress = 0;
              break;
            case 'End':
              targetProgress = 1;
              break;
            case ' ':
            case 'Enter':
              targetProgress = currentProgress > 0.5 ? 0 : 1;
              break;
            default:
              return;
          }
          event.preventDefault();
          animateGate(targetProgress);
        };
        gateControl.addEventListener('keydown', onGateKeyDown);

        return () => {
          for (const draggable of draggables) draggable.kill();
          gateControl.removeEventListener('keydown', onGateKeyDown);
          gsap.killTweensOf([gate, ...wildTargets]);
          wildTimeline.kill();
          currentProgress = 0;
          gateControl.setAttribute('aria-valuenow', '0');
          gateControl.setAttribute('aria-valuetext', 'Closed');
          gsap.set([gate, ...wildTargets, gateControl], { clearProps: 'all' });
        };
      },
    );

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
