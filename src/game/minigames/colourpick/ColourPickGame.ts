import { uiFont } from '../../../core/uiScale';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import {
  hintFor,
  isGarry,
  newRound,
  ROUND_COUNT,
  wavelengthToHex,
  type ColourPickRound,
  type ParticleShape,
} from '../../../core/colourpick';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';

export const COLOURPICK_SCENE_KEY = 'minigame-colourpick';

/**
 * SVG paths in a 40x40 box, the corners rounded like a toy's. Garry is the star; the cue never
 * depends on colour.
 */
const SHAPE_PATHS: Record<ParticleShape, string> = {
  star: 'M19.1 4.3 Q20 2 20.9 4.3 L25 15 L35.7 15 Q38 15 36.1 16.5 L27.5 23.5 L30.8 34.6 Q31.5 37 29.4 35.6 L20 29 L10.6 35.6 Q8.5 37 9.2 34.6 L12.5 23.5 L3.9 16.5 Q2 15 4.3 15 L15 15 Z',
  circle: 'M20 4 A16 16 0 1 1 19.99 4 Z',
  square: 'M9 5 H31 Q35 5 35 9 V31 Q35 35 31 35 H9 Q5 35 5 31 V9 Q5 5 9 5 Z',
  triangle: 'M18.1 7.4 Q20 4 21.9 7.4 L35.1 31.6 Q37 35 33 35 H7 Q3 35 4.9 31.6 Z',
  diamond: 'M17 5 Q20 2 23 5 L35 17 Q38 20 35 23 L23 35 Q20 38 17 35 L5 23 Q2 20 5 17 Z',
};

/** Wrong picks in one round before the shared Retry/Skip panel appears. */
const WRONG_PICKS_BEFORE_PANEL = 3;

const NUMBER_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'] as const;

/** The scroller's bottom and side padding, in px. */
const BOTTOM_PAD = 24;
const SIDE_PAD = 24;
/** The bottom padding in a strip: more would leave the last line cut off at the end of the scroll. */
const STRIP_PAD = 4;

/** The gap between the scroller's items and a button's padding: usual, and in a cramped window. */
const ROOMY = { gap: '16px', pad: '8px' };
const CRAMPED = { gap: '8px', pad: '2px 8px' };

/** How a particle button is built (buildParticleButton), and how it lies in a strip (fitButtons). */
const UPRIGHT = {
  style: {
    display: '',
    alignItems: '',
    justifyContent: '',
    gap: '',
    minWidth: '72px',
    minHeight: '72px',
  },
  pad: ROOMY.pad,
  shape: '56',
};
const SIDEWAYS = {
  style: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    minWidth: '44px',
    minHeight: '44px',
  },
  pad: '0 1px',
  shape: '32',
};

/** The page's focus ring reaches 5px out: in a strip it is drawn inside the button instead. */
const STRIP_RING = '-3px';

/** The room left between the content and the Privacy link, in px. */
const LINK_GAP = 4;

/** The gap between two buttons side by side: usual, and when the row steps aside from the link. */
const BUTTON_GAP = { usual: '16px', beside: '8px' };

const SVG_NS = 'http://www.w3.org/2000/svg';

/** A dark edge to the words, so they stay clear where they cross the star's bright rim. */
const TEXT_HALO = '0 0 3px #0b0e2a,0 0 6px #0b0e2a,0 1px 2px #0b0e2a';

/** The middle of the room for a face in each shape, down the 40x40 box. */
const FACE_Y: Record<ParticleShape, number> = {
  star: 21,
  circle: 20,
  square: 20,
  triangle: 24.5,
  diamond: 20,
};

/** Where the light catches each shape, upper left: centre x and y. */
const GLEAM: Record<ParticleShape, readonly [number, number]> = {
  star: [18, 11],
  circle: [13, 11],
  square: [11, 10],
  triangle: [17, 14],
  diamond: [14, 11],
};

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/** The colour on the side away from the light: darker and a little cooler. */
function shadeCss(hex: number): string {
  const part = (shift: number, keep: number): number =>
    Math.round(((hex >> shift) & 0xff) * keep) << shift;
  return hexCss(part(16, 0.66) | part(8, 0.6) | part(0, 0.72));
}

function svgNode(
  doc: Document,
  tag: string,
  attrs: Record<string, string | number>,
  ...children: Element[]
): Element {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  for (const child of children) node.appendChild(child);
  return node;
}

/**
 * One particle in its 40x40 box, soft and toy-like: a shade on the lower right, a gleam on the
 * upper left and a face. The face is the same on all of them, so it never gives Garry away.
 * Clip ids are page-wide: the button's number keeps them apart, and a replay draws the same ones.
 */
function drawParticle(
  doc: Document,
  shape: ParticleShape,
  colour: number,
  slot: number,
): Element[] {
  const d = SHAPE_PATHS[shape];
  const id = `colourpick-clip-${slot}-${shape}`;
  const [gx, gy] = GLEAM[shape];
  const lit = svgNode(
    doc,
    'g',
    { class: 'cp-lit', 'clip-path': `url(#${id})` },
    // The same outline moved towards the light leaves the shade showing on the far side.
    svgNode(doc, 'path', {
      class: 'cp-body',
      d,
      fill: hexCss(colour),
      transform: 'translate(-3 -3.5)',
    }),
    svgNode(doc, 'ellipse', {
      cx: gx,
      cy: gy,
      rx: 3.6,
      ry: 2.2,
      fill: '#fff',
      'fill-opacity': 0.6,
      transform: `rotate(-40 ${gx} ${gy})`,
    }),
  );
  const y = FACE_Y[shape];
  const face = svgNode(doc, 'g', { class: 'cp-face' });
  for (const side of [-1, 1]) {
    const x = 20 + side * 4.3;
    face.appendChild(
      svgNode(doc, 'circle', { class: 'cp-eye', cx: x, cy: y - 1.6, r: 3.1, fill: '#f3f4e0' }),
    );
    face.appendChild(
      svgNode(doc, 'circle', { cx: x - side * 0.2, cy: y - 1.2, r: 1.8, fill: '#10163a' }),
    );
    face.appendChild(
      svgNode(doc, 'circle', { cx: x - side * 0.2 - 0.6, cy: y - 1.9, r: 0.65, fill: '#fff' }),
    );
  }
  face.appendChild(
    svgNode(doc, 'path', {
      d: `M16.8 ${y + 3} Q20 ${y + 7} 23.2 ${y + 3}`,
      fill: 'none',
      stroke: '#10163a',
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
    }),
  );
  return [
    svgNode(doc, 'clipPath', { id }, svgNode(doc, 'path', { d })),
    svgNode(doc, 'path', { class: 'cp-shade', d, fill: shadeCss(colour) }),
    lit,
    svgNode(doc, 'path', {
      class: 'cp-rim',
      d,
      fill: 'none',
      stroke: '#fff',
      'stroke-width': 2,
      'stroke-linejoin': 'round',
    }),
    face,
  ];
}

/** A soft light in the particle's own colour, behind it. High contrast drops it (index.html). */
function glowCss(colour: number): string {
  const rgb = `${colour >> 16},${(colour >> 8) & 0xff},${colour & 0xff}`;
  return `radial-gradient(circle at 50% 62%,rgba(${rgb},0.5),rgba(${rgb},0) 68%)`;
}

/** The star's middle and size, in the picture's 1280x240 box: only its top shows. */
const STAR = { cx: 640, cy: 1120, r: 1000 };

/**
 * The round star Garry has just left, rising from the bottom edge with ripples of light: still,
 * and dim enough that white words stay readable over it. High contrast leaves it out.
 */
function buildScenery(doc: Document): Element[] {
  const { cx, cy, r } = STAR;
  const ring = (radius: number, attrs: Record<string, string | number>): Element =>
    svgNode(doc, 'circle', { cx, cy, r: radius, fill: 'none', ...attrs });
  // Deep orange inside, bright at the edge, then a corona that fades into the sky.
  const reach = r + 70;
  const stop = (radius: number, colour: string, opacity: number): Element =>
    svgNode(doc, 'stop', {
      offset: (radius / reach).toFixed(4),
      'stop-color': colour,
      'stop-opacity': opacity,
    });
  const glow = svgNode(
    doc,
    'radialGradient',
    { id: 'colourpick-starlight', gradientUnits: 'userSpaceOnUse', cx, cy, r: reach },
    stop(r - 130, '#f28a32', 0.46),
    stop(r - 50, '#ffa53d', 0.55),
    stop(r, '#ffd577', 0.7),
    stop(r + 1, '#ffc46b', 0.34),
    stop(r + 24, '#ffb866', 0.13),
    stop(reach, '#ffb866', 0),
  );
  const ripples = [
    [r + 46, 0.34],
    [r + 80, 0.22],
    [r + 114, 0.12],
  ] as const;
  const art = svgNode(
    doc,
    'svg',
    { viewBox: '0 0 1280 240', preserveAspectRatio: 'xMidYMax slice' },
    glow,
    ...ripples.map(([radius, opacity]) =>
      ring(radius, { stroke: '#ffe4ad', 'stroke-width': 3, 'stroke-opacity': opacity }),
    ),
    ring(reach, { fill: 'url(#colourpick-starlight)' }),
    ring(r, { stroke: '#ffe9bd', 'stroke-width': 3, 'stroke-opacity': 0.6 }),
  ) as SVGElement;
  art.setAttribute('data-colourpick-scenery', '');
  art.setAttribute('aria-hidden', 'true');
  art.style.cssText =
    'position:absolute;left:0;bottom:0;width:100%;height:36%;pointer-events:none;';
  // A rule, not an inline value, so switching high contrast mid-game takes effect at once.
  const highContrast = doc.createElement('style');
  // On black the words need no dark edge either.
  highContrast.textContent =
    'html[data-high-contrast="true"] [data-colourpick-scenery]{display:none}' +
    'html[data-high-contrast="true"] [data-colourpick-scroll]{text-shadow:none !important}';
  return [highContrast, art];
}

/** Builds one particle button. Name and shape are readable text, not just colour. */
export function buildParticleButton(
  doc: Document,
  shape: ParticleShape,
  wavelengthNm: number,
  label: string,
  onPick: () => void,
  key?: number,
): HTMLButtonElement {
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', label);
  const colour = wavelengthToHex(wavelengthNm);
  // The shared button look (index.html) gives the border its colour, hover and shadow.
  btn.style.cssText = `background:#24346b;background-image:${glowCss(colour)};border-width:2px;border-style:solid;border-radius:12px;padding:8px;min-width:72px;min-height:72px;cursor:pointer;color:#fff;font:${uiFont(0.875)} sans-serif;pointer-events:auto;`;
  const svg = svgNode(
    doc,
    'svg',
    { viewBox: '0 0 40 40', width: 56, height: 56, 'aria-hidden': 'true' },
    ...drawParticle(doc, shape, colour, key ?? 0),
  );
  if (key !== undefined) {
    // aria-label keeps the accessible name; the visible number is aria-hidden.
    btn.setAttribute('aria-keyshortcuts', String(key));
    const num = doc.createElement('span');
    num.setAttribute('aria-hidden', 'true');
    num.style.cssText = 'display:block;font-weight:bold;';
    num.textContent = String(key);
    btn.append(num);
  }
  btn.appendChild(svg);
  // A held Enter or Space repeats the click on a focused button; swallow the repeats.
  // Registered before click: some test fakes keep only the last listener.
  btn.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  });
  btn.addEventListener('click', onPick);
  return btn;
}

/** Chapter 4: pick Garry (green light) from near wavelengths. Shape cue as well as colour. */
export class ColourPickGame extends MiniGameScene {
  private round!: ColourPickRound;
  private attempt = 0;
  private roundIndex = 0;
  private wrongInRound = 0;
  /** True while the Retry panel is open: picks are ignored until Retry. */
  private awaitingRetry = false;
  private root: HTMLElement | null = null;
  private grid: HTMLElement | null = null;
  private msg: HTMLElement | null = null;
  private how: HTMLElement | null = null;
  private intro: HTMLElement | null = null;
  /** The intro's own width limit, put back before the Privacy link is measured again. */
  private introCap = '';
  /** Where the content starts, from the top of the stage. */
  private contentTop = '';
  private won = false;
  /** True while the buttons lie sideways, to fit a strip under the mission line. */
  private sideways = false;
  /** The upright buttons fit under the mission line only with the cramped padding. */
  private tight = false;

  constructor() {
    super(COLOURPICK_SCENE_KEY);
  }

  protected build(): void {
    const doc = document;
    const root = doc.createElement('div');
    root.setAttribute('data-colourpick', '');
    root.style.cssText = `position:absolute;inset:0;color:#fff;font:${uiFont(1.25)} sans-serif;text-align:center;box-sizing:border-box;pointer-events:none;`;
    // The root never takes pointer events (it covers the canvas); this child scrolls and does.
    const scroller = doc.createElement('div');
    scroller.setAttribute('data-colourpick-scroll', '');
    // With an intro line the content starts below the mission line, so the two never overlap.
    const top = this.miniInit.spec.intro?.trim() ? MISSION_CLEAR : 'calc(5rem * var(--ui-scale,1))';
    this.contentTop = top;
    scroller.style.cssText = `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:${ROOMY.gap};padding-top:${top};padding-right:${SIDE_PAD}px;padding-bottom:${BOTTOM_PAD}px;padding-left:${SIDE_PAD}px;box-sizing:border-box;overflow:auto;pointer-events:auto;text-shadow:${TEXT_HALO};`;
    const intro = introLine(this.miniInit.spec, scroller);
    this.intro = intro;
    this.introCap = intro?.style.maxWidth ?? '';
    const how = doc.createElement('p');
    how.textContent = this.miniInit.spec.howToPlay;
    const grid = doc.createElement('div');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Particles');
    grid.style.cssText = `display:flex;flex-wrap:wrap;gap:${BUTTON_GAP.usual};justify-content:center;`;
    const msg = doc.createElement('p');
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');
    scroller.append(how, grid, msg);
    // Before the scrolling box, so it is painted under it.
    root.append(...buildScenery(doc), scroller);
    this.mountOverlay(root);
    this.root = root;
    this.grid = grid;
    this.msg = msg;
    this.how = how;
    this.won = false;
    this.roundIndex = 0;
    this.awaitingRetry = false;
    this.bindKeys();
    const mission = this.findMission();
    const link = document.getElementById?.('privacy-link');
    const seen = [scroller, intro, how, grid, msg, mission, link];
    this.watchLine(seen.filter((node): node is HTMLElement => !!node));
    this.resetAttempt();
  }

  /** Number keys 1..N pick the particle in that on-screen position. Removed on shutdown. */
  private bindKeys(): void {
    const kb = this.input.keyboard;
    const handlers: [string, (e?: KeyboardEvent) => void][] = NUMBER_KEYS.map((name, i) => [
      `keydown-${name}`,
      (e) => {
        if (e?.repeat) return;
        const c = this.round?.candidates[i];
        if (c) this.pick(c.id);
      },
    ]);
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }

  /** Retry keeps the current round (a fresh deal of it); build() starts at round 1. */
  protected resetAttempt(): void {
    this.attempt += 1;
    this.awaitingRetry = false;
    this.startRound();
  }

  /** Deals the current round and announces it in the one live region. */
  private startRound(): void {
    this.wrongInRound = 0;
    this.round = newRound(
      this.miniInit.seed + this.attempt * ROUND_COUNT + this.roundIndex,
      this.miniInit.difficulty,
      this.roundIndex,
    );
    const grid = this.grid;
    if (!grid) return;
    grid.replaceChildren();
    this.round.candidates.forEach((c, i) => {
      grid.appendChild(
        buildParticleButton(
          document,
          c.shape,
          c.wavelengthNm,
          `Particle ${i + 1}, ${c.shape} shape`,
          () => this.pick(c.id),
          i + 1,
        ),
      );
    });
    this.setMessage(`Round ${this.roundIndex + 1} of ${ROUND_COUNT}. Which one is Garry?`);
    (grid.firstElementChild as HTMLElement | null)?.focus();
  }

  private pick(id: number): void {
    if (this.isFinished || this.awaitingRetry) return;
    if (isGarry(this.round, id)) {
      if (this.roundIndex + 1 >= ROUND_COUNT) {
        this.won = true;
        this.setMessage('You found Garry!');
        winSparkle(this, DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, this.miniInit.reducedMotion);
        this.win();
        return;
      }
      this.roundIndex += 1;
      this.startRound();
      return;
    }
    // The first wrong picks are free: hint line, same round. The third opens the shared panel
    // (hint, Retry, Skip) so a child is never stuck.
    this.wrongInRound += 1;
    this.setMessage(hintFor(this.round, id));
    if (this.wrongInRound >= WRONG_PICKS_BEFORE_PANEL) {
      this.awaitingRetry = true;
      this.missed();
    }
  }

  private setMessage(text: string): void {
    if (this.msg) this.msg.textContent = text;
    this.fitLine();
    this.scrollToLine();
  }

  /** The shared mission line, on the same stage as this game. */
  private findMission(): HTMLElement | undefined {
    return this.root?.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
  }

  /**
   * A mission line so tall that the upright buttons, in all the rows they wrap to, do not fit under
   * it (480x270 at the largest text) leaves a strip. The buttons then lie sideways, number beside a
   * smaller shape, so the box can start under the line with all of them in it.
   */
  private fitButtons(): void {
    this.tight = false;
    this.turnButtons(false);
    const { root, grid } = this;
    const mission = this.findMission();
    if (!root || !grid || !mission) return;
    // Measured without what keepOffLink did last time, so the answer cannot flip between two calls.
    grid.style.maxWidth = '';
    grid.style.columnGap = BUTTON_GAP.usual;
    // False in a test double with no layout.
    const cut = (): boolean =>
      root.clientHeight - mission.offsetTop - mission.offsetHeight < grid.offsetHeight;
    if (!cut()) return;
    // The cramped padding may be all it takes for them to stay upright.
    this.tight = true;
    this.space(CRAMPED);
    if (!cut()) return;
    this.tight = false;
    this.turnButtons(true);
  }

  private turnButtons(sideways: boolean): void {
    this.sideways = sideways;
    const { style, pad, shape } = sideways ? SIDEWAYS : UPRIGHT;
    for (const b of Array.from(this.grid?.children ?? []) as HTMLElement[]) {
      Object.assign(b.style, style);
      b.style.padding = pad;
      // Important: the high-contrast rule in index.html is. Optional: a test double has no such method.
      b.style.setProperty?.(
        'outline-offset',
        sideways ? STRIP_RING : '',
        sideways ? 'important' : '',
      );
      const svg = b.querySelectorAll('svg')[0];
      svg?.setAttribute('width', shape);
      svg?.setAttribute('height', shape);
    }
  }

  /**
   * Starts the scrolling box at the mission line's bottom edge, so scrolled text and buttons are
   * cut off there instead of being drawn under the line. The padding keeps the content where it
   * was. A row of buttons always keeps room, however tall the mission line is.
   */
  private clearMission(): void {
    const { root } = this;
    const scroller = this.msg?.parentElement;
    const mission = this.findMission();
    const button = this.grid?.firstElementChild as HTMLElement | null | undefined;
    if (!root || !scroller || !mission || !button) return;
    const edge = Math.min(
      mission.offsetTop + mission.offsetHeight,
      root.clientHeight - button.offsetHeight,
    );
    // Not finite in a test double with no layout.
    if (!Number.isFinite(edge)) return;
    const top = Math.max(0, edge);
    scroller.style.top = `${top}px`;
    scroller.style.paddingTop = `max(0px, calc(${this.contentTop} - ${top}px))`;
  }

  /**
   * The fixed Privacy link (index.html) sits bottom right, over the scrolling box. A line that
   * would be under it, as placed or once scrolled, steps left, or is narrowed about its own
   * centre when it has no room to step. The row of buttons closes up first, to stay one row.
   */
  private keepOffLink(scroller: HTMLElement): void {
    const { intro, how, grid, msg } = this;
    if (!how || !grid || !msg) return;
    // Measured as if nothing had moved, so the answer cannot flip between two calls.
    for (const el of [intro, how, grid, msg]) {
      if (el) el.style.position = el.style.left = el.style.maxWidth = '';
    }
    if (intro) intro.style.maxWidth = this.introCap;
    grid.style.columnGap = BUTTON_GAP.usual;
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const limit = link.left - LINK_GAP;
    const edge = scroller.getBoundingClientRect().left + SIDE_PAD;
    // Scrolling only moves things up: what ends above the link unscrolled never gets under it.
    const reaches = (r: DOMRect): boolean =>
      r.right > limit && r.left < link.right && r.bottom + scroller.scrollTop > link.top;
    const stepAside = (el: HTMLElement, drawn: DOMRect[]): void => {
      const under = drawn.filter(reaches);
      if (under.length === 0) return;
      const over = Math.ceil(Math.max(...under.map((r) => r.right)) - limit);
      const box = el.getBoundingClientRect();
      if (box.left - over >= edge) {
        el.style.position = 'relative';
        el.style.left = `${-over}px`;
      } else el.style.maxWidth = `${Math.floor(2 * limit - box.left - box.right)}px`;
    };
    // The words as drawn: a short line in a wide paragraph is left alone.
    const words = (line: HTMLElement): DOMRect[] => {
      const range = document.createRange();
      range.selectNodeContents(line);
      return Array.from(range.getClientRects());
    };
    const buttons = Array.from(grid.children) as HTMLElement[];
    const rects = (): DOMRect[] => buttons.map((b) => b.getBoundingClientRect());
    // Top to bottom: narrowing a line moves what follows it down.
    if (intro) stepAside(intro, words(intro));
    stepAside(how, words(how));
    if (rects().some(reaches)) grid.style.columnGap = BUTTON_GAP.beside;
    stepAside(grid, rects());
    stepAside(msg, words(msg));
  }

  private space({ gap, pad }: typeof ROOMY): void {
    const scroller = this.msg?.parentElement;
    if (scroller) {
      scroller.style.gap = gap;
      scroller.style.paddingBottom = `${this.sideways ? STRIP_PAD : BOTTOM_PAD}px`;
    }
    // Sideways buttons are as small as they go: more padding would push the row onto two.
    if (this.sideways) return;
    for (const b of Array.from(this.grid?.children ?? []) as HTMLElement[]) {
      b.style.padding = this.tight ? CRAMPED.pad : pad;
    }
  }

  /**
   * In a window too small for it even so, a new line that is cut off during play is scrolled to:
   * it sits under the buttons. The padding below it keeps it clear of the Privacy link.
   */
  private scrollToLine(): void {
    const msg = this.msg;
    const scroller = msg?.parentElement;
    if (!msg || !scroller || this.won) return;
    const cut = msg.offsetTop + msg.offsetHeight - scroller.clientHeight;
    // Never past the line's first words: a long hint in a strip is read from its start.
    const to = Math.min(cut + BOTTOM_PAD, msg.offsetTop);
    // A line already in view can still sit low, under the Privacy link: the browser moves the
    // scroll when the gaps close up.
    if (cut > 0 && to > scroller.scrollTop) scroller.scrollTop = to;
  }

  /**
   * At large text the line (round, hint or win) sits below the fold. Dropping the paragraph
   * margins brings it, and the buttons, higher without reordering anything. A win line that still
   * does not fit goes first, under the mission line: CSS order, not a DOM move, so the live region
   * stays put for screen readers. During play it never does: the line stays by the buttons, and
   * if the two cannot be seen together the gaps close up.
   */
  private fitLine(): void {
    const { msg, how, grid } = this;
    const scroller = msg?.parentElement;
    if (!msg || !how || !grid || !scroller) return;
    const below = (): boolean => msg.offsetTop + msg.offsetHeight > scroller.clientHeight;
    // Measuring must not move a child who has scrolled. The win is read from the top instead:
    // a wrong pick may have left the box scrolled.
    const scrolled = this.won ? 0 : scroller.scrollTop;
    if (this.won) scroller.scrollTop = 0;
    // The roomy layout first: the text may be smaller or the window larger than last time.
    how.style.margin = msg.style.margin = msg.style.order = '';
    this.fitButtons();
    this.space(ROOMY);
    this.clearMission();
    this.keepOffLink(scroller);
    if (below()) {
      how.style.margin = msg.style.margin = '0';
      if (this.won) {
        if (below()) msg.style.order = '-1';
      } else if (
        msg.offsetTop + msg.offsetHeight + BOTTOM_PAD - grid.offsetTop >
        scroller.clientHeight
      ) {
        this.space(CRAMPED);
      }
      // Again: a scrollbar that has now gone moved the lines sideways while they were measured.
      this.keepOffLink(scroller);
    }
    scroller.scrollTop = scrolled;
  }

  /** Text size, zoom and window changes move the line after it was placed: place it again. */
  private watchLine(nodes: HTMLElement[]): void {
    let frame = 0;
    const again = (): void => {
      this.fitLine();
      // A wrong-pick hint is brought back too; a round line leaves the focused button in view.
      if (this.wrongInRound > 0) this.scrollToLine();
    };
    // A frame later: the overlay has moved by then, and changing the layout inside the observer's
    // callback can raise a window error.
    const later = (): void => {
      if (typeof requestAnimationFrame !== 'function') return again();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        again();
      });
    };
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    for (const node of nodes) watch?.observe(node);
    // The observer ignores position changes, so a moved canvas is heard here.
    this.game.scale.on('resize', later);
    this.onTeardown(() => {
      watch?.disconnect();
      this.game.scale.off('resize', later);
      if (frame) cancelAnimationFrame(frame);
    });
  }
}
