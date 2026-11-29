/* How it works: the single source for the stage geometry. The component
   frontmatter turns the track tables into CSS custom properties on the
   stage grid; the client half of this file tweens with the same strings.
   The three flexible columns resolve at runtime, so JS distances come
   from the stage's own computed grid-template-columns, the only DOM read.
   Nothing measures individual elements and no layout depends on JS. */

/* A track is a fixed pixel width, or a flexible column taking an equal
   1fr share of the leftover stage width, floored at its minimum. */
type Track = number | { min: number };

/* Columns c3, c6 and c13 flex so the stage fills the content width; the
   minimums keep the expanded layout at 769px so it fits the stage at the
   1000px fallback breakpoint, 896px after the frame padding. */
export const COLS_COMPACT: readonly Track[] = [
  36, 10, { min: 72 }, 20, 72, { min: 72 }, 2, 27, 14, 32, 0, 116, { min: 32 }, 10, 72, 10, 80, 16,
];
export const COLS_EXPANDED: readonly Track[] = [
  36, 10, { min: 72 }, 20, 72, { min: 72 }, 2, 27, 14, 140, 36, 116, { min: 42 }, 16, 0, 0, 80, 14,
];

/* Row tracks: 1 label, 2 overhang, 3 to 9 the seven lane rows, 10 overhang,
   11 pad, 12 gap (filters only), 13 global panel (filters only). */
export const ROWS_COMPACT: readonly number[] = [28, 14, 22, 22, 22, 22, 22, 22, 22, 14, 8, 0, 0];
export const ROWS_EXPANDED: readonly number[] = [28, 14, 22, 22, 22, 22, 22, 22, 22, 14, 8, 18, 52];

export const tracks = (values: readonly Track[]): string =>
  values
    .map((track) => (typeof track === 'number' ? `${track}px` : `minmax(${track.min}px, 1fr)`))
    .join(' ');

/* Left edge, right edge, and center of a 1-based grid track; an out-of-range
   track reads as width 0. */
const startEdge = (values: readonly number[], track: number): number =>
  values.slice(0, track - 1).reduce((sum, px) => sum + px, 0);
const trackWidth = (values: readonly number[], track: number): number =>
  values[track - 1] ?? 0;
const endEdge = (values: readonly number[], track: number): number =>
  startEdge(values, track) + trackWidth(values, track);
const centerOf = (values: readonly number[], track: number): number =>
  startEdge(values, track) + trackWidth(values, track) / 2;

/* Track widths before the first computed resolve: the flexible minimums. */
const minimumWidths = (values: readonly Track[]): number[] =>
  values.map((track) => (typeof track === 'number' ? track : track.min));

type State = 'bot' | 'pc';
type Filters = 'off' | 'on';
type Gsap = (typeof import('gsap'))['gsap'];
type Timeline = ReturnType<Gsap['timeline']>;

/* Row pixels are fixed, so these stay constants. Column positions vary
   with the resolved flexible widths and are derived inside the layer. */
const OUT_Y = centerOf(ROWS_COMPACT, 6);
const LANE_YS = [3, 5, 7, 9].map((row) => centerOf(ROWS_COMPACT, row));
const BRANCH_YS = [3, 9].map((row) => centerOf(ROWS_COMPACT, row));

/* Branch traffic per cycle: JetStream 3, Webhook 1. */
const BRANCH_DOTS = [3, 1];

interface Layer {
  switchState: (next: State, hadFilters: boolean) => void;
  switchFilters: (next: Filters) => void;
  dispose: () => void;
}

let teardown: (() => void) | null = null;

export function teardownHowItWorks(): void {
  teardown?.();
}

export async function initHowItWorks(): Promise<void> {
  const section = document.querySelector<HTMLElement>('[data-how]');
  if (!section || section.dataset.howReady === 'true') return;
  section.dataset.howReady = 'true';

  const stage = section.querySelector<HTMLElement>('[data-stage]');
  const switchEl = section.querySelector<HTMLButtonElement>('[data-switch]');
  const statusEl = section.querySelector<HTMLElement>('[data-sr]');
  const segButtons = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-seg]'));

  let state: State = section.dataset.state === 'bot' ? 'bot' : 'pc';
  let filters: Filters = section.dataset.filters === 'on' ? 'on' : 'off';
  let layer: Layer | null = null;

  const disposers: Array<() => void> = [];
  teardown = () => {
    for (const dispose of disposers) dispose();
    disposers.length = 0;
    layer = null;
    teardown = null;
  };

  const syncAria = () => {
    for (const button of segButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.seg === state));
    }
    if (switchEl) {
      switchEl.setAttribute('aria-checked', String(filters === 'on'));
      switchEl.setAttribute('aria-disabled', String(state === 'bot'));
    }
    if (statusEl) {
      statusEl.textContent =
        state === 'bot'
          ? 'Without Portcullis. Your bot holds the connection: four shards connect straight to your bot, and every deploy reconnects them.'
          : filters === 'on'
            ? 'With Portcullis. Four shards stay inside Portcullis and feed the JetStream and Webhook bridges. Global filters limit which events leave Portcullis. Webhook has its own optional filter and only receives guild events. JetStream has no filter and receives everything that passes the global filter.'
            : 'With Portcullis. Four shards stay inside Portcullis and feed the JetStream and Webhook bridges. Filters off.';
    }
  };

  const setState = (next: State) => {
    if (next === state) return;
    const hadFilters = filters === 'on';
    state = next;
    section.dataset.state = next;
    if (next === 'bot' && hadFilters) {
      filters = 'off';
      section.dataset.filters = 'off';
    }
    syncAria();
    layer?.switchState(next, hadFilters);
  };

  const setFilters = (next: Filters) => {
    if (state === 'bot' || next === filters) return;
    filters = next;
    section.dataset.filters = next;
    syncAria();
    layer?.switchFilters(next);
  };

  const onSegClick = (event: MouseEvent) => {
    const button = event.currentTarget as HTMLButtonElement;
    setState(button.dataset.seg === 'bot' ? 'bot' : 'pc');
  };
  for (const button of segButtons) {
    button.addEventListener('click', onSegClick);
    disposers.push(() => button.removeEventListener('click', onSegClick));
  }

  const onSwitchClick = () => setFilters(filters === 'on' ? 'off' : 'on');
  if (switchEl) {
    switchEl.addEventListener('click', onSwitchClick);
    disposers.push(() => switchEl.removeEventListener('click', onSwitchClick));
  }
  syncAria();

  const { gsap } = await import('gsap');
  if (!section.isConnected || !stage) return;

  const mm = gsap.matchMedia();
  disposers.push(() => mm.revert());

  mm.add(
    { diagram: '(min-width: 1000px)', reduce: '(prefers-reduced-motion: reduce)' },
    (context) => {
      const conditions = context.conditions ?? { diagram: false, reduce: false };
      if (!conditions.diagram || conditions.reduce) return;
      const built = buildLayer(gsap, section, stage, () => ({ state, filters }));
      layer = built;
      return () => {
        layer = null;
        built.dispose();
      };
    },
  );
}

function buildLayer(
  gsap: Gsap,
  section: HTMLElement,
  stage: HTMLElement,
  read: () => { state: State; filters: Filters },
): Layer {
  const find = (selector: string): HTMLElement[] =>
    Array.from(section.querySelectorAll<HTMLElement>(selector));
  const req = (selector: string): HTMLElement => {
    const el = section.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`how-it-works: missing ${selector}`);
    return el;
  };

  const zoneGhost = req('.how-zone-ghost');
  const zoneAmber = req('.how-zone-amber');
  const gateGhost = req('.how-gate-ghost');
  const gateReal = req('.how-gate-real');
  const gateNode = req('.how-gatenode');
  const labelPc = req('.how-label-pc');
  const fork = req('.how-fork');
  const out = req('.how-out');
  const globalPanel = req('.how-global');
  const leader = req('.how-leader');
  const dotsWrap = req('[data-packets]');

  const shards = find('.how-shard');
  const lanesBot = find('.how-lane-bot');
  const lanesAmber = find('.how-lane-amber');
  const lanesGate = find('.how-lane-gate');
  const handlersBot = find('.how-handlers-bot');
  const handlersPc = find('.how-handlers');
  const branches = find('.how-branch');
  const ticks = find('.how-tick');
  const cards = find('.how-card');
  const blines = find('.how-bline');
  const panels = find('.how-panel, .how-nofilter');
  const panelRows = find('.how-stage .how-pr');
  const captionBot = req('.how-caption [data-only="bot"]');
  const captionPc = req('.how-caption [data-only="pc"]');

  /* Everything the layer animates; cleared before each rebuild so the CSS
     rest state (driven by the data attributes) is always the baseline. */
  const animated = [
    zoneGhost, zoneAmber, gateGhost, gateReal, gateNode, labelPc, fork, out,
    globalPanel, leader, captionBot, captionPc, ...shards, ...lanesBot,
    ...lanesAmber, ...lanesGate, ...handlersBot, ...handlersPc, ...branches,
    ...ticks, ...cards, ...blines, ...panels, ...panelRows,
  ];

  let master: Timeline | null = null;
  let packetCycle: Timeline | null = null;
  let wrapTween: ReturnType<Gsap['fromTo']> | null = null;
  let inView = false;

  /* Resolved column widths: the stage's computed grid, the only DOM read.
     Refreshed after each tween and on debounced stage resize. */
  let resolvedCols: number[] = minimumWidths(COLS_COMPACT);

  const resolveWidths = () => {
    const resolved = getComputedStyle(stage)
      .gridTemplateColumns.split(' ')
      .map((value) => parseFloat(value));
    if (resolved.length === COLS_COMPACT.length) resolvedCols = resolved;
  };

  const resetInline = () => {
    gsap.set(animated, { clearProps: 'all' });
    gsap.set(stage, { clearProps: 'gridTemplateColumns,gridTemplateRows' });
  };

  /* Filters open/close: the grid track tween plus the tick/panel swap.
     reshowTicks is false when the collapse rides along with a switch to
     the bot state, where ticks stay hidden. */
  const addFiltersFlip = (tl: Timeline, from: Filters, to: Filters, at: number, reshowTicks: boolean) => {
    tl.fromTo(
      stage,
      {
        gridTemplateColumns: tracks(from === 'on' ? COLS_EXPANDED : COLS_COMPACT),
        gridTemplateRows: tracks(from === 'on' ? ROWS_EXPANDED : ROWS_COMPACT),
      },
      {
        gridTemplateColumns: tracks(to === 'on' ? COLS_EXPANDED : COLS_COMPACT),
        gridTemplateRows: tracks(to === 'on' ? ROWS_EXPANDED : ROWS_COMPACT),
        duration: 0.6,
        ease: 'power3.inOut',
        clearProps: 'gridTemplateColumns,gridTemplateRows',
      },
      at,
    );

    if (to === 'on') {
      tl.to(ticks, { autoAlpha: 0, duration: 0.15, ease: 'power2.in' }, at);
      tl.fromTo(
        leader,
        { scaleY: 0, transformOrigin: '50% 0%' },
        { scaleY: 1, duration: 0.2, ease: 'power2.out', clearProps: 'transform' },
        at + 0.12,
      );
      tl.fromTo(
        panels,
        { clipPath: 'inset(0 0 100% 0)' },
        { clipPath: 'inset(0 0 0% 0)', duration: 0.4, ease: 'power3.inOut', stagger: 0.05, clearProps: 'clipPath' },
        at + 0.05,
      );
      tl.fromTo(
        globalPanel,
        { clipPath: 'inset(0 0 100% 0)' },
        { clipPath: 'inset(0 0 0% 0)', duration: 0.35, ease: 'power3.inOut', clearProps: 'clipPath' },
        at + 0.1,
      );
      tl.from(
        panelRows,
        { autoAlpha: 0, y: 3, duration: 0.25, ease: 'power2.out', stagger: 0.03, clearProps: 'all' },
        at + 0.2,
      );
    } else {
      tl.to(panelRows, { autoAlpha: 0, duration: 0.1, ease: 'none' }, at);
      tl.fromTo(
        panels,
        { clipPath: 'inset(0 0 0% 0)' },
        { clipPath: 'inset(0 0 100% 0)', duration: 0.3, ease: 'power3.inOut', stagger: 0.04 },
        at + 0.05,
      );
      tl.fromTo(
        globalPanel,
        { clipPath: 'inset(0 0 0% 0)' },
        { clipPath: 'inset(0 0 100% 0)', duration: 0.25, ease: 'power3.inOut' },
        at + 0.1,
      );
      tl.to(leader, { scaleY: 0, transformOrigin: '50% 0%', duration: 0.15, ease: 'power2.in' }, at + 0.25);
      if (reshowTicks) {
        tl.fromTo(
          ticks,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.2, ease: 'power2.out', stagger: 0.04, clearProps: 'all' },
          at + 0.35,
        );
      }
    }
  };

  const buildStateMaster = (next: State, hadFilters: boolean): Timeline => {
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    const toBot = next === 'bot';

    /* Zone, gate, label. */
    if (toBot) {
      tl.fromTo(zoneAmber, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.35, clearProps: 'all' }, 0);
      tl.from(zoneGhost, { autoAlpha: 0, duration: 0.35, clearProps: 'all' }, 0.05);
      tl.fromTo(gateReal, { scaleY: 1 }, { scaleY: 0, transformOrigin: '50% 50%', duration: 0.3, clearProps: 'transform' }, 0.05);
      tl.from(gateGhost, { autoAlpha: 0, duration: 0.3, clearProps: 'all' }, 0.2);
      tl.fromTo(gateNode, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 0.6, duration: 0.25, clearProps: 'all' }, 0.05);
      tl.from(labelPc, { opacity: 1, duration: 0.4, clearProps: 'opacity' }, 0);
    } else {
      tl.from(zoneAmber, { autoAlpha: 0, duration: 0.35, clearProps: 'all' }, 0.05);
      tl.fromTo(zoneGhost, { autoAlpha: 0.5 }, { autoAlpha: 0, duration: 0.35, clearProps: 'all' }, 0);
      tl.from(gateReal, { scaleY: 0, transformOrigin: '50% 50%', duration: 0.35, clearProps: 'transform' }, 0.1);
      tl.fromTo(gateGhost, { autoAlpha: 0.5 }, { autoAlpha: 0, duration: 0.3, clearProps: 'all' }, 0.05);
      tl.from(gateNode, { autoAlpha: 0, scale: 0.6, duration: 0.3, clearProps: 'all' }, 0.4);
      tl.from(labelPc, { opacity: 0.5, duration: 0.4, clearProps: 'opacity' }, 0);
    }

    /* Shard chips slide between the two zones. */
    const slide = startEdge(resolvedCols, 15) - startEdge(resolvedCols, 5);
    tl.from(
      shards,
      { x: toBot ? -slide : slide, duration: 0.55, stagger: 0.04, clearProps: 'transform' },
      0.05,
    );

    /* Lanes. */
    if (toBot) {
      tl.fromTo(lanesAmber, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, clearProps: 'all' }, 0.1);
      tl.fromTo(lanesGate, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, clearProps: 'all' }, 0.1);
      tl.from(
        lanesBot,
        { autoAlpha: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.5, stagger: 0.05, clearProps: 'all' },
        0.15,
      );
    } else {
      tl.from(
        lanesAmber,
        { autoAlpha: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.45, stagger: 0.05, clearProps: 'all' },
        0.15,
      );
      tl.from(
        lanesGate,
        { autoAlpha: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.45, stagger: 0.05, clearProps: 'all' },
        0.25,
      );
      tl.fromTo(
        lanesBot,
        { autoAlpha: 1, scaleX: 1 },
        { autoAlpha: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.3, stagger: 0.05, clearProps: 'all' },
        0.05,
      );
    }

    /* Handlers. */
    if (toBot) {
      tl.from(handlersBot, { autoAlpha: 0, x: 8, duration: 0.3, stagger: 0.05, clearProps: 'all' }, 0.35);
    } else {
      tl.fromTo(handlersBot, { autoAlpha: 1, x: 0 }, { autoAlpha: 0, x: 8, duration: 0.25, stagger: 0.05, clearProps: 'all' }, 0.05);
    }

    /* The Portcullis plumbing: fork, output, branches, ticks, cards, lines. */
    if (toBot) {
      const fadingOut = [...branches, out, fork, ...cards, ...blines, ...handlersPc];
      if (!hadFilters) fadingOut.push(...ticks);
      tl.fromTo(fadingOut, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, stagger: 0.03, clearProps: 'all' }, 0.1);
    } else {
      tl.from(fork, { autoAlpha: 0, scaleY: 0, transformOrigin: '50% 0%', duration: 0.3, clearProps: 'all' }, 0.3);
      tl.from(out, { autoAlpha: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.2, clearProps: 'all' }, 0.4);
      tl.from(
        branches,
        { autoAlpha: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.25, stagger: 0.05, clearProps: 'all' },
        0.45,
      );
      tl.from(ticks, { autoAlpha: 0, scale: 0.5, duration: 0.2, stagger: 0.05, clearProps: 'all' }, 0.55);
      tl.from(cards, { autoAlpha: 0, y: 8, duration: 0.2, stagger: 0.05, clearProps: 'all' }, 0.6);
      tl.from(
        blines,
        { autoAlpha: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.2, stagger: 0.05, clearProps: 'all' },
        0.65,
      );
      tl.from(handlersPc, { autoAlpha: 0, x: 8, duration: 0.2, stagger: 0.05, clearProps: 'all' }, 0.7);
    }

    /* Captions. */
    if (toBot) {
      tl.fromTo(captionPc, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, clearProps: 'all' }, 0.1);
      tl.from(captionBot, { autoAlpha: 0, y: 3, duration: 0.3, clearProps: 'all' }, 0.5);
    } else {
      tl.fromTo(captionBot, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, clearProps: 'all' }, 0.1);
      tl.from(captionPc, { autoAlpha: 0, y: 3, duration: 0.3, clearProps: 'all' }, 0.5);
    }

    if (hadFilters) addFiltersFlip(tl, 'on', 'off', 0.15, false);
    tl.to(dotsWrap, { autoAlpha: 0, duration: 0.12, ease: 'none' }, 0);
    tl.eventCallback('onComplete', revivePackets);
    return tl;
  };

  const makeDot = () => {
    const dot = document.createElement('i');
    dot.className = 'how-dot';
    dotsWrap.appendChild(dot);
    return dot;
  };

  const buildPacketCycle = () => {
    packetCycle?.kill();
    dotsWrap.replaceChildren();
    const { state: nowState } = read();
    const barRight = endEdge(resolvedCols, 2);
    const gateX = endEdge(resolvedCols, 7);
    const forkX = startEdge(resolvedCols, 9);
    const botChipEnd = endEdge(resolvedCols, 15);
    const cardEnd = endEdge(resolvedCols, 12);
    const handlersLeft = startEdge(resolvedCols, 17);
    const cycle = gsap.timeline({ repeat: -1, paused: true });

    /* Lane dots run in both states: to the gate, or to the bot's chips. */
    for (let lane = 0; lane < LANE_YS.length; lane++) {
      const dot = makeDot();
      const endX = nowState === 'pc' ? gateX : botChipEnd;
      const run = gsap.timeline();
      run.fromTo(dot, { x: barRight, y: LANE_YS[lane], autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, ease: 'none' });
      run.to(dot, { x: endX, duration: 1.4, ease: 'none' }, 0.15);
      run.to(dot, { autoAlpha: 0, duration: 0.15, ease: 'none' }, 1.4);
      cycle.add(run, lane * 0.4);
    }

    /* Branch dots only while Portcullis holds the connection. */
    if (nowState === 'pc') {
      for (let branch = 0; branch < BRANCH_YS.length; branch++) {
        for (let dotIndex = 0; dotIndex < (BRANCH_DOTS[branch] ?? 0); dotIndex++) {
          const dot = makeDot();
          const run = gsap.timeline();
          run.fromTo(dot, { x: gateX, y: OUT_Y, autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, ease: 'none' });
          run.to(dot, { x: forkX, duration: 0.12, ease: 'none' }, 0.1);
          run.to(dot, { y: BRANCH_YS[branch], duration: 0.2, ease: 'power1.inOut' });
          run.to(dot, { x: cardEnd, duration: 0.55, ease: 'none' });
          run.to(dot, { x: handlersLeft, duration: 0.3, ease: 'none' });
          run.to(dot, { autoAlpha: 0, duration: 0.12, ease: 'none' }, 1.15);
          cycle.add(run, 1.6 + branch * 0.6 + dotIndex * 0.35);
        }
      }
    }
    packetCycle = cycle;
    syncPacketPlay();
  };

  const syncPacketPlay = () => {
    packetCycle?.paused(document.hidden || !inView);
  };

  const revivePackets = () => {
    resolveWidths();
    buildPacketCycle();
    wrapTween?.kill();
    wrapTween = gsap.fromTo(dotsWrap, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'none' });
  };

  const switchState = (next: State, hadFilters: boolean) => {
    master?.kill();
    wrapTween?.kill();
    resetInline();
    master = buildStateMaster(next, hadFilters);
  };

  const switchFilters = (next: Filters) => {
    master?.kill();
    wrapTween?.kill();
    resetInline();
    const tl = gsap.timeline();
    addFiltersFlip(tl, next === 'on' ? 'off' : 'on', next, 0, next === 'off');
    tl.to(dotsWrap, { autoAlpha: 0, duration: 0.12, ease: 'none' }, 0);
    tl.eventCallback('onComplete', revivePackets);
    master = tl;
  };

  const io = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? false;
      syncPacketPlay();
    },
    { rootMargin: '64px' },
  );
  io.observe(section);
  const onVisibility = () => syncPacketPlay();
  document.addEventListener('visibilitychange', onVisibility);

  /* The stage box only changes size with the viewport; the debounce keeps
     the filters track tween's internal changes from triggering a rebuild. */
  let resizeTimer = 0;
  const onStageResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resolveWidths();
      if (!master || !master.isActive()) buildPacketCycle();
    }, 150);
  };
  const ro = new ResizeObserver(onStageResize);
  ro.observe(stage);

  resolveWidths();
  buildPacketCycle();

  return {
    switchState,
    switchFilters,
    dispose: () => {
      master?.kill();
      packetCycle?.kill();
      wrapTween?.kill();
      dotsWrap.replaceChildren();
      gsap.set([...animated, dotsWrap], { clearProps: 'all' });
      gsap.set(stage, { clearProps: 'gridTemplateColumns,gridTemplateRows' });
      io.disconnect();
      ro.disconnect();
      window.clearTimeout(resizeTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
