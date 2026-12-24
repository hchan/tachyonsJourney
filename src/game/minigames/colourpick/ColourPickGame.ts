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

/** The scroller's bottom padding, in px. */
const BOTTOM_PAD = 24;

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
  private won = false;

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
    scroller.style.cssText = `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:16px;padding-top:${top};padding-right:24px;padding-bottom:${BOTTOM_PAD}px;padding-left:24px;box-sizing:border-box;overflow:auto;pointer-events:auto;`;
    introLine(this.miniInit.spec, scroller);
    const how = doc.createElement('p');
    how.textContent = this.miniInit.spec.howToPlay;
    const grid = doc.createElement('div');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Particles');
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;justify-content:center;';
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
    this.watchLine([scroller, how, grid, msg]);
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

  /**
   * In a window too small for it even so, a new line that is cut off during play is scrolled to:
   * it sits under the buttons. The padding below it keeps it clear of the Privacy link.
   */
  private scrollToLine(): void {
    const msg = this.msg;
    const scroller = msg?.parentElement;
    if (!msg || !scroller || this.won) return;
    const cut = msg.offsetTop + msg.offsetHeight - scroller.clientHeight;
    if (cut > scroller.scrollTop) scroller.scrollTop = cut + BOTTOM_PAD;
  }

  /**
   * At large text the line (round, hint or win) sits below the fold. Dropping the paragraph
   * margins brings it, and the buttons, higher without reordering anything. A win line that still
   * does not fit goes first, under the mission line: CSS order, not a DOM move, so the live region
   * stays put for screen readers. During play it never does: the line stays by the buttons.
   */
  private fitLine(): void {
    const { msg, how } = this;
    const scroller = msg?.parentElement;
    if (!msg || !how || !scroller) return;
    const below = (): boolean => msg.offsetTop + msg.offsetHeight > scroller.clientHeight;
    // Scrolling down to the win line would slide the text above under the mission line.
    if (this.won) scroller.scrollTop = 0;
    // The roomy layout first: the text may be smaller or the window larger than last time.
    how.style.margin = msg.style.margin = msg.style.order = '';
    if (!below()) return;
    how.style.margin = msg.style.margin = '0';
    if (this.won && below()) msg.style.order = '-1';
  }

  /** Text size, zoom and window changes move the line after it was placed: place it again. */
  private watchLine(nodes: HTMLElement[]): void {
    let frame = 0;
    // A frame later: the overlay has moved by then, and changing the layout inside the observer's
    // callback can raise a window error.
    const later = (): void => {
      if (typeof requestAnimationFrame !== 'function') return this.fitLine();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        this.fitLine();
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
