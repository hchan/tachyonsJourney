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

export const COLOURPICK_SCENE_KEY = 'minigame-colourpick';

/** SVG paths in a 40x40 box. Garry is the star; the cue never depends on colour. */
const SHAPE_PATHS: Record<ParticleShape, string> = {
  star: 'M20 2 L25 15 L38 15 L27.5 23.5 L31.5 37 L20 29 L8.5 37 L12.5 23.5 L2 15 L15 15 Z',
  circle: 'M20 4 A16 16 0 1 1 19.99 4 Z',
  square: 'M5 5 H35 V35 H5 Z',
  triangle: 'M20 4 L37 35 H3 Z',
  diamond: 'M20 2 L38 20 L20 38 L2 20 Z',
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

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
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
  btn.style.cssText = `background:#101028;border:2px solid #fff;border-radius:12px;padding:8px;min-width:72px;min-height:72px;cursor:pointer;color:#fff;font:${uiFont(0.875)} sans-serif;pointer-events:auto;`;
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('width', '56');
  svg.setAttribute('height', '56');
  svg.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', SHAPE_PATHS[shape]);
  path.setAttribute('fill', hexCss(wavelengthToHex(wavelengthNm)));
  path.setAttribute('stroke', '#fff');
  path.setAttribute('stroke-width', '2');
  svg.appendChild(path);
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
    scroller.style.cssText = `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:${ROOMY.gap};padding-top:${top};padding-right:${SIDE_PAD}px;padding-bottom:${BOTTOM_PAD}px;padding-left:${SIDE_PAD}px;box-sizing:border-box;overflow:auto;pointer-events:auto;`;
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
    root.append(scroller);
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
        // The scale size is absent in a bare test scene, so fall back to the 1280x720 game centre.
        const size = this.scale as { width?: number; height?: number } | undefined;
        const cx = (size?.width ?? 1280) / 2;
        const cy = (size?.height ?? 720) / 2;
        winSparkle(this, cx, cy, this.miniInit.reducedMotion);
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
   * A mission line so tall that not one upright button fits under it (480x270 at the largest text)
   * leaves a strip. The buttons then lie sideways, number beside a smaller shape, so the box can
   * start under the line with whole buttons in it.
   */
  private fitButtons(): void {
    this.turnButtons(false);
    const { root } = this;
    const mission = this.findMission();
    const button = this.grid?.firstElementChild as HTMLElement | null | undefined;
    if (!root || !mission || !button) return;
    // False in a test double with no layout.
    const strip =
      root.clientHeight - mission.offsetTop - mission.offsetHeight < button.offsetHeight;
    if (strip) this.turnButtons(true);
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
    for (const b of Array.from(this.grid?.children ?? []) as HTMLElement[]) b.style.padding = pad;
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
