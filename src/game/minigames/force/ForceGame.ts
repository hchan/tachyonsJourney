import { FORCE_LINES, forceProgressLine, forceQuestionLine } from '../../../story/miniGameLines';
import Phaser from 'phaser';
import { DESIGN_HEIGHT } from '../../../core/design';
import { DIRS, makeRound, type Dir, type ForceQuestion } from '../../../core/force';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { introLine } from '../introLine';
import { MiniGameScene } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';

export const FORCE_SCENE_KEY = 'minigame-force';

export const ROUND_LENGTH = 5;
/** Questions in a round after "Try it easier". */
export const GENTLE_ROUND_LENGTH = 3;

const CX = 640;
const CY = 250;
const WIRE_LEN = 150;
const WIRE_COLOUR = 0xffcc66;
const FIELD_COLOUR = 0x66aaff;
const WOBBLE_PX = 14;
const WOBBLE_MS = 220;
/**
 * The bottom panel starts below the wire's lowest point. The six buttons stay at its foot; the text
 * above them scrolls when it needs more room.
 */
const PANEL_BOTTOM_PX = 12;
const TIGHT_BOTTOM_PX = 2;
const PANEL_ROOM = (100 * (DESIGN_HEIGHT - CY - WIRE_LEN)) / DESIGN_HEIGHT;
const panelMaxHeight = (bottom: number): string => `calc(${PANEL_ROOM.toFixed(2)}% - ${bottom}px)`;

/**
 * Button sizes: the usual ones, the small ones for when the text would get under two lines, and the
 * cramped ones for when the small ones leave not even one line.
 */
type Size = 'roomy' | 'tight' | 'cramped';
/**
 * What only the cramped buttons set, cleared by the other two sizes. It goes last in each: assigning
 * `font` resets the line height.
 */
const UNCRAMPED = { lineHeight: '', verticalAlign: '', textWrap: '' };
const ROOMY_BUTTON = {
  font: 'inherit',
  margin: '4px',
  padding: '10px 16px',
  minWidth: HIT_CSS,
  minHeight: HIT_CSS,
  ...UNCRAMPED,
};
const TIGHT_BUTTON = {
  font: `${uiFont(1)} sans-serif`,
  margin: '1px 4px',
  padding: '0 8px',
  minWidth: '44px',
  minHeight: '44px',
  ...UNCRAMPED,
};
/** The same text size as the small ones, with less space round it. */
const CRAMPED_BUTTON = {
  ...TIGHT_BUTTON,
  margin: '1px 2px',
  padding: '0 6px',
  lineHeight: '1.05',
  verticalAlign: 'top',
  textWrap: 'balance',
};
/** Cramped, the two long labels wrap, so that the six buttons take two rows and not three. */
const LONG_DIRS: readonly Dir[] = ['into', 'out'];
const WRAPPED_WIDTH = '7em';
/** Two lines of the status text (line-height 1.25), in multiples of its font size. */
const TWO_LINES_EM = 2.5;
/** The least that shows one line of it: the letters, without all of the space between lines. */
const ONE_LINE_EM = 1.15;

const LABEL: Record<Dir, string> = {
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  into: 'Into the screen',
  out: 'Out of the screen',
};

const SPOKEN: Record<Dir, string> = {
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
  into: 'into the screen',
  out: 'out of the screen',
};

/** Screen directions (y grows downwards) for the in-plane ones. */
const SCREEN: Partial<Record<Dir, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const NUMBER_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'] as const;
const ARROW_KEYS: readonly [string, number][] = [
  ['UP', -1],
  ['LEFT', -1],
  ['DOWN', 1],
  ['RIGHT', 1],
];

const LEGEND_LINE =
  'A dot ● means the field or current points out of the screen, at you. A cross ✕ means it points into the screen.';

export const WRONG_HINT =
  'Not quite. Make a corner with your left hand. Pointer: field, N to S. Middle: current. Thumb: which way the wire moves.';

export const RETRY_LEAD = 'No problem, try this one again. ';

const ASK = 'Which way is the wire pushed?';
/** Status line when the miss panel opens: its focused button already reads the hint out. */
const WRONG_SHORT = 'Not quite.';

/** Off the screen for the eyes, still read by screen readers. */
const HEARD_ONLY =
  'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;';

/**
 * Ch09 motor push: each question shows a wire with a current and a magnetic field; the child
 * picks the push direction from six buttons (or keys 1 to 6). Five right answers win (three after
 * "Try it easier"). The first wrong push in an attempt is free: it only shows the hint. The next
 * one opens the shared miss panel; Try again keeps the question the child was on.
 */
export class ForceGame extends MiniGameScene {
  private questions: ForceQuestion[] = [];
  private index = 0;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private highContrast = false;
  private wobble = { k: 0 };
  private root: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  private questionEl: HTMLElement | null = null;
  private progressEl: HTMLElement | null = null;
  private dirBtns: HTMLButtonElement[] = [];
  /** The part of the panel that scrolls, above the buttons. */
  private textEl: HTMLElement | null = null;
  /** The line last scrolled into view. */
  private shown: HTMLElement | null = null;
  /** The button size in use; smaller ones leave room for the text. */
  private size: Size = 'roomy';
  /** True while the shared miss panel is open: picks are ignored then. */
  private panelOpen = false;
  /** The first wrong push in each attempt is free (hint only, no panel). */
  private freeMissUsed = false;

  constructor() {
    super(FORCE_SCENE_KEY);
  }

  protected build(): void {
    this.questions = makeRound(this.miniInit.seed, this.roundLength);
    this.index = 0;
    this.panelOpen = false;
    this.freeMissUsed = false;
    this.wobble = { k: 0 };
    this.size = 'roomy';
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.onTeardown(() => {
      this.tweens.killTweensOf(this.wobble);
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.root = this.status = this.questionEl = this.progressEl = null;
      this.textEl = this.shown = null;
      this.dirBtns = [];
    });
    this.showQuestion('');
    this.focusFirst();
  }

  protected resetAttempt(): void {
    this.tweens.killTweensOf(this.wobble);
    this.wobble.k = 0;
    this.panelOpen = false;
    this.freeMissUsed = false;
    // "Try it easier" shortens the round: the first questions of the same seed stay the same.
    const len = this.roundLength;
    if (this.questions.length > len) this.questions = this.questions.slice(0, len);
    this.index = Math.min(this.index, this.questions.length - 1);
    this.showQuestion(RETRY_LEAD);
    this.focusFirst();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (on) {
      this.tweens.killTweensOf(this.wobble);
      this.wobble.k = 0;
    }
    this.draw();
  }

  // --- play ---------------------------------------------------------------------------------

  private get roundLength(): number {
    return this.miniInit.difficulty === 'gentle' ? GENTLE_ROUND_LENGTH : ROUND_LENGTH;
  }

  private get question(): ForceQuestion {
    return this.questions[Math.min(this.index, this.questions.length - 1)]!;
  }

  private choose(dir: Dir): void {
    if (this.isFinished || this.panelOpen) return;
    const q = this.question;
    if (dir !== q.answer) {
      if (!this.freeMissUsed) {
        // The first wrong push in each attempt is free: hint only, no panel.
        this.freeMissUsed = true;
        this.say(`${WRONG_HINT} `, ASK);
        this.revealHint();
        return;
      }
      this.say(WRONG_SHORT);
      this.panelOpen = true;
      this.missed();
      return;
    }
    this.index += 1;
    this.pushWire();
    if (this.index >= this.questions.length) {
      this.syncProgress();
      this.draw();
      this.say(FORCE_LINES.won);
      this.reveal(this.status);
      winSparkle(this, CX, CY, !!this.miniInit.reducedMotion);
      this.win();
      return;
    }
    this.showQuestion(`Yes! The wire is pushed ${SPOKEN[q.answer]}. `);
  }

  /** A small wobble of the wire in its push direction; reduced motion changes state instantly. */
  private pushWire(): void {
    if (this.miniInit.reducedMotion) return;
    this.tweens.killTweensOf(this.wobble);
    this.wobble.k = 0;
    this.tweens.add({
      targets: this.wobble,
      k: 1,
      duration: WOBBLE_MS,
      yoyo: true,
      onUpdate: () => this.draw(),
      onComplete: () => {
        this.wobble.k = 0;
        this.draw();
      },
    });
  }

  private describe(q: ForceQuestion): string {
    return `The current flows ${SPOKEN[q.current]}. The magnetic field points ${SPOKEN[q.field]}. ${ASK}`;
  }

  private showQuestion(lead: string): void {
    const q = this.question;
    if (this.questionEl) this.questionEl.textContent = this.describe(q);
    this.syncProgress();
    // The description is already on screen in the question line, so the status only voices it.
    this.say(forceQuestionLine(lead, this.index + 1, this.questions.length, ''), this.describe(q));
    this.reveal(this.questionEl);
    this.draw();
  }

  /** Scrolls long text so `el` is at its top; does nothing while everything fits. */
  private reveal(el: HTMLElement | null): void {
    this.shown = el;
    if (this.textEl && el) this.textEl.scrollTop = el.offsetTop ?? 0;
  }

  /** Keeps the question in view with the hint when there is room for both. */
  private revealHint(): void {
    const { textEl: text, questionEl: q, status: s } = this;
    if (!text || !q || !s) return;
    const both = s.offsetTop + s.offsetHeight - q.offsetTop <= text.clientHeight;
    this.reveal(both ? q : s);
  }

  /** Focus a button without moving the text the child is reading. */
  private focusFirst(): void {
    this.dirBtns[0]?.focus({ preventScroll: true });
    this.reveal(this.questionEl);
  }

  /** Picks the button size that fits. The text takes the pointer only while it scrolls. */
  private fitPanel(): void {
    const { textEl: text, status } = this;
    if (!text || !status) return;
    const top = text.scrollTop;
    const wasSize = this.size;
    const em =
      typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(status).fontSize) : 0;
    const under = (lines: number): boolean =>
      text.clientHeight < Math.min(text.scrollHeight, lines * em);
    this.layOut('roomy');
    if (under(TWO_LINES_EM)) this.layOut('tight');
    if (under(ONE_LINE_EM)) this.layOut('cramped');
    // Measuring can move the scroll position: put it back, or find the line again in a new layout.
    if (this.size === wasSize) text.scrollTop = top;
    else this.reveal(this.shown);
    text.style.pointerEvents = text.scrollHeight > text.clientHeight ? 'auto' : 'none';
  }

  private layOut(size: Size): void {
    const { root, textEl, questionEl } = this;
    if (!root || !textEl || !questionEl) return;
    this.size = size;
    const small = size !== 'roomy';
    const cramped = size === 'cramped';
    const bottom = small ? TIGHT_BOTTOM_PX : PANEL_BOTTOM_PX;
    Object.assign(root.style, {
      bottom: `${bottom}px`,
      // Cramped, the panel is as tall as one line and the buttons need, over the foot of the wire.
      maxHeight: cramped ? 'none' : panelMaxHeight(bottom),
      // It then reaches the mission line too: a solid back keeps the two texts apart.
      background: cramped ? '#000' : '',
    });
    // One line of the status text's size at its line height of 1.25; the rest scrolls.
    Object.assign(textEl.style, {
      flex: cramped ? 'none' : '',
      height: cramped ? uiFont(1.25) : '',
    });
    Object.assign(questionEl.style, {
      fontSize: small ? uiFont(1) : '',
      lineHeight: small ? '1.25' : '',
    });
    const look = cramped ? CRAMPED_BUTTON : small ? TIGHT_BUTTON : ROOMY_BUTTON;
    this.dirBtns.forEach((b, i) => {
      const wrap = cramped && LONG_DIRS.includes(DIRS[i]!);
      Object.assign(b.style, look, { maxWidth: wrap ? WRAPPED_WIDTH : '' });
    });
    this.clearPrivacyLink();
  }

  /** Keeps the buttons out from under the fixed Privacy link in the bottom-right corner. */
  private clearPrivacyLink(): void {
    const box = this.dirBtns[0]?.parentElement;
    if (!box) return;
    box.style.paddingRight = '';
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const under = this.dirBtns.some((b) => {
      const r = b.getBoundingClientRect();
      return (
        r.right > link.left && r.left < link.right && r.bottom > link.top && r.top < link.bottom
      );
    });
    if (under)
      box.style.paddingRight = `${Math.ceil(box.getBoundingClientRect().right - link.left)}px`;
  }

  /** Text size, zoom, window and status changes all resize the panel or one of its parts. */
  private watchPanel(nodes: HTMLElement[]): void {
    let frame = 0;
    const later = (): void => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fitPanel();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fitPanel());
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

  private syncProgress(): void {
    if (this.progressEl)
      this.progressEl.textContent = forceProgressLine(this.index, this.questions.length);
  }

  /** Speaks `shown` then `heardOnly` in the one live region; only `shown` appears on screen. */
  private say(shown: string, heardOnly = ''): void {
    if (!this.status) return;
    const parts = [shown, heardOnly].map((text) => {
      const span = document.createElement('span');
      span.textContent = text;
      return span;
    });
    parts[1]!.style.cssText = HEARD_ONLY;
    this.status.replaceChildren(...parts);
  }

  // --- drawing ------------------------------------------------------------------------------

  private strokeStyle(colour: number, wire = false): void {
    if (this.highContrast && wire) this.gfx?.lineStyle(6, 0xffff00, 1);
    else if (this.highContrast) this.gfx?.lineStyle(3, 0xffffff, 1);
    else this.gfx?.lineStyle(2, colour, 1);
  }

  private arrow(x: number, y: number, dir: Dir, len: number): void {
    const g = this.gfx;
    const v = SCREEN[dir];
    if (!g || !v) return;
    const [dx, dy] = v;
    const x1 = x - (dx * len) / 2;
    const y1 = y - (dy * len) / 2;
    const x2 = x + (dx * len) / 2;
    const y2 = y + (dy * len) / 2;
    const head = Math.max(6, len / 4);
    g.lineBetween(x1, y1, x2, y2);
    g.lineBetween(x2, y2, x2 - dx * head - dy * head, y2 - dy * head + dx * head);
    g.lineBetween(x2, y2, x2 - dx * head + dy * head, y2 - dy * head - dx * head);
  }

  /** A mark for any direction: an arrow, a dot (out of the screen) or a cross (into it). */
  private mark(x: number, y: number, dir: Dir, size: number): void {
    const g = this.gfx;
    if (!g) return;
    if (dir === 'out') {
      g.strokeCircle(x, y, size / 2);
      g.fillStyle(this.highContrast ? 0xffffff : FIELD_COLOUR, 1);
      g.fillCircle(x, y, size / 6);
    } else if (dir === 'into') {
      const r = size / 2;
      g.strokeCircle(x, y, r);
      g.lineBetween(x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6);
      g.lineBetween(x - r * 0.6, y + r * 0.6, x + r * 0.6, y - r * 0.6);
    } else this.arrow(x, y, dir, size);
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const q = this.question;
    // The field: a grid of marks.
    this.strokeStyle(FIELD_COLOUR);
    for (let row = -1; row <= 1; row++)
      for (let col = -3; col <= 3; col++) this.mark(CX + col * 90, CY + row * 90, q.field, 30);
    // The wire, nudged along the push while it wobbles (in-plane pushes only).
    const push = SCREEN[q.answer];
    const off = this.miniInit.reducedMotion ? 0 : this.wobble.k * WOBBLE_PX;
    const wx = CX + (push ? push[0] * off : 0);
    const wy = CY + (push ? push[1] * off : 0);
    this.strokeStyle(WIRE_COLOUR, true);
    if (this.highContrast) g.fillStyle(0x000000, 1);
    else g.fillStyle(WIRE_COLOUR, 1);
    if (q.current === 'into' || q.current === 'out') {
      // A wire seen end on.
      g.strokeCircle(wx, wy, 22);
      this.mark(wx, wy, q.current, 30);
    } else {
      const v = SCREEN[q.current]!;
      g.lineBetween(
        wx - v[0] * WIRE_LEN,
        wy - v[1] * WIRE_LEN,
        wx + v[0] * WIRE_LEN,
        wy + v[1] * WIRE_LEN,
      );
      this.arrow(wx, wy, q.current, 60);
    }
  }

  // --- DOM and input ------------------------------------------------------------------------

  private makeButton(label: string, key: number): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    // aria-label keeps the accessible name the plain label; the visible "1 Up" text is aria-hidden.
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-keyshortcuts', String(key));
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.textContent = `${key} ${label}`;
    b.append(visible);
    // A held Enter or Space must choose once: swallow the auto-repeats so no extra click follows.
    b.addEventListener('keydown', (e) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
    b.style.cssText = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};color:#fff;background:#1b1b3a;border:2px solid #fff;pointer-events:auto;`;
    return b;
  }

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-force-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:${PANEL_BOTTOM_PX}px;max-height:${panelMaxHeight(PANEL_BOTTOM_PX)};display:flex;flex-direction:column;box-sizing:border-box;padding:2px 0;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const text = document.createElement('div');
    text.setAttribute('data-force-text', '');
    // Positioned, so each line's offsetTop counts from here.
    text.style.cssText = 'position:relative;min-height:0;overflow:hidden auto;pointer-events:none;';
    const para = (attr: string, extra = ''): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = `margin:0 auto 6px;max-width:720px;${extra}`;
      return p;
    };
    const how = para('data-force-howto', `font-size:${uiFont(1)};`);
    how.textContent = this.miniInit.spec.howToPlay;
    const legend = para('data-force-legend', `font-size:${uiFont(1)};`);
    legend.textContent = LEGEND_LINE;
    this.questionEl = para('data-force-question');
    this.progressEl = para('data-force-progress', `font-size:${uiFont(1)};`);
    // Two lines are reserved so the panel above the buttons does not jump.
    this.status = para(
      'data-force-status',
      `position:relative;font-size:${uiFont(1)};line-height:1.25;min-height:2.5em;`,
    );
    this.status.setAttribute('aria-live', 'polite');
    this.status.setAttribute('aria-atomic', 'true');
    const box = document.createElement('div');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Push direction');
    box.style.cssText = 'flex:none;';
    this.dirBtns = DIRS.map((dir, i) => {
      const b = this.makeButton(LABEL[dir], i + 1);
      b.setAttribute('data-force-dir', dir);
      b.addEventListener('click', () => this.choose(dir));
      box.append(b);
      return b;
    });
    introLine(this.miniInit.spec, text, 'data-force-intro');
    text.append(how, legend, this.questionEl, this.progressEl, this.status);
    root.append(text, box);
    this.root = root;
    this.textEl = text;
    this.mountOverlay(root);
    this.watchPanel([root, text, box, ...(Array.from(text.children) as HTMLElement[])]);
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    const handlers: [string, (e?: KeyboardEvent) => void][] = [
      ...NUMBER_KEYS.map((name, i): [string, (e?: KeyboardEvent) => void] => [
        `keydown-${name}`,
        (e) => {
          if (e?.repeat) return;
          const dir = DIRS[i];
          if (dir) this.choose(dir);
        },
      ]),
      ...ARROW_KEYS.map(([name, step]): [string, (e?: KeyboardEvent) => void] => [
        `keydown-${name}`,
        (e) => {
          // Arrows move focus here, so the page must not scroll.
          e?.preventDefault?.();
          this.moveFocus(step);
        },
      ]),
    ];
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }

  private moveFocus(step: number): void {
    if (this.isFinished || this.dirBtns.length === 0) return;
    const cur = this.dirBtns.indexOf(document.activeElement as HTMLButtonElement);
    const n = this.dirBtns.length;
    const next = cur < 0 ? (step > 0 ? 0 : n - 1) : (cur + step + n) % n;
    this.dirBtns[next]?.focus();
  }
}
