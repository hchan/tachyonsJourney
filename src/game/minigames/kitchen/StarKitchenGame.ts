import {
  FUSION_FACT,
  GRID,
  areNeighbours,
  fuse,
  goalFor,
  newBoard,
  type Difficulty,
  type FusionState,
  type Tile,
} from '../../../core/fusionChain';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { tagLabel } from '../../ui/FactCardView';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import {
  KITCHEN_LINES,
  kitchenGoalLine,
  kitchenIntroLine,
  kitchenPickedLine,
  kitchenWonLine,
} from '../../../story/miniGameLines';
import { introLine } from '../introLine';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';

export const KITCHEN_SCENE_KEY = 'minigame-kitchen';

const FADE_MS = 350;
/** How far the shared win sparkle reaches from its middle, in world px: its drift and half a spark. */
const SPARK_REACH = 130;
/** Half a spark: the part of that reach which is not drift. */
const SPARK_HALF = 10;
/** The smallest reach that still shows: a little over the one still spark of reduced motion. */
const SPARK_LEAST = 60;
/** Scroll room under the last line, so it can be moved above the fixed Privacy link. */
const LINK_CLEAR = 'max(52px, calc(1.25rem * var(--ui-scale,1) + 8px))';
/**
 * The picked look: a second edge inside the tile's border, and a tick on its corner. Neither takes
 * room. No inline `outline` on a tile: it would beat the page's keyboard focus ring.
 */
const PICKED_EDGE = 'inset 0 0 0 3px #000, inset 0 0 0 5px #fff';
const TICK_CSS =
  'position:absolute;top:-7px;right:-7px;font-size:.7em;line-height:1;min-width:1em;padding:2px;border:1px solid #fff;border-radius:50%;background:#000;';
/** Room for a tile's focus ring (2px offset + 3px line), under the pinned message and at the foot. */
const RING_CLEAR = 8;
/** What the ring itself takes. A very short view keeps no more than this beside a tile. */
const RING = 5;
/** The buttons in the game's top corners: a view that starts high must start under them. */
const CORNER_BUTTONS = '[data-hint-button],[data-keep-going],[aria-haspopup="dialog"]';
/** Letter and shape per tile, so colour is never the only clue. */
const LOOK: Record<Tile, { glyph: string; letter: string; name: string }> = {
  H: { glyph: '●', letter: 'H', name: 'hydrogen, circle' },
  D: { glyph: '■', letter: 'D', name: 'heavy hydrogen, square' },
  He3: { glyph: '▲', letter: 'He-3', name: 'helium-3, triangle' },
};

/** The balls of each atom centre, as [x, y, radius] in a 48x44 tile: one for each bit inside it. */
const BALLS: Record<Tile, [number, number, number][]> = {
  H: [[24, 22, 17]],
  D: [
    [15, 20, 13.5],
    [33, 24, 13.5],
  ],
  He3: [
    [24, 13.5, 12],
    [14, 29, 12],
    [34, 29, 12],
  ],
};
/** Lit, middle and shaded colour per tile; the middle is dark enough for the white letters. */
const TONES: Record<Tile, [string, string, string]> = {
  H: ['#8fbcff', '#3563c0', '#203f86'],
  D: ['#dba0ff', '#8142b0', '#52257a'],
  He3: ['#ffc766', '#9c6210', '#6b3d08'],
};

/** A tile's picture: a glowing atom centre, lit from the upper left, on a dark square. */
function tileArt(t: Tile): string {
  const [lit, mid, shade] = TONES[t];
  const stop = (offset: number, colour: string, opacity = 1): string =>
    `<stop offset='${offset}' stop-color='${colour}' stop-opacity='${opacity}'/>`;
  const balls = BALLS[t]
    .map(
      ([x, y, r]) =>
        `<circle class='ball' cx='${x}' cy='${y}' r='${r}' fill='url(#b)'/>` +
        `<circle cx='${x - r * 0.4}' cy='${y - r * 0.48}' r='${r * 0.18}' fill='#fff' opacity='.55'/>`,
    )
    .join('');
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 44'>` +
    `<radialGradient id='g'>${stop(0.5, lit, 0.75)}${stop(1, lit, 0)}</radialGradient>` +
    `<radialGradient id='b' cx='.36' cy='.3' r='.75'>${stop(0, lit)}${stop(0.45, mid)}${stop(1, shade)}</radialGradient>` +
    `<ellipse cx='24' cy='22' rx='24' ry='22' fill='url(#g)'/>${balls}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat #171a45`;
}
const ART: Record<Tile, string> = { H: tileArt('H'), D: tileArt('D'), He3: tileArt('He3') };

/** The warm star the tiles sit on. Painted with shadows round the grid, so it takes no room. */
const STAR_CSS =
  'border-radius:14px;background:radial-gradient(circle at 42% 36%,#bc641a,#93400f 50%,#5e1f14);box-shadow:0 0 0 3px #6e2a12,0 0 0 4px #e8862a,0 0 20px 8px rgba(255,160,60,.5),0 0 60px 24px rgba(255,120,40,.24);';
/** The pinned message's card, the sky's own blue; its shadows widen it without moving the words. */
const CARD = '#141a45';
const CARD_CSS = `background:${CARD};border-radius:12px;box-shadow:0 0 0 2px ${CARD},-10px 0 0 2px ${CARD},10px 0 0 2px ${CARD};`;
/** High contrast: no star or merge light, and a plain black cover under the message. */
const CONTRAST_CSS =
  'html[data-high-contrast="true"] [data-kitchen-grid]{background:none !important;box-shadow:none !important}' +
  'html[data-high-contrast="true"] [data-kitchen-status]{background:#000 !important;box-shadow:none !important}' +
  'html[data-high-contrast="true"] [data-kitchen-merge]{display:none !important}' +
  'html[data-high-contrast="true"] [data-kitchen-veil]{display:none !important}';
/**
 * Every tile holds the longest label, unseen, in the same cell as its own: so it is always the size
 * of a helium-3 tile, wrapped or not, and no tile moves when one appears.
 */
const SIZER_CSS = `[data-kitchen-tile]::after{content:'${LOOK.He3.glyph} ${LOOK.He3.letter}';grid-area:1/1;visibility:hidden;}`;
/**
 * For a grid that all but fills its view: columns close enough to leave the focus ring room at both
 * sides, and the focused tile over its neighbour, so the narrower gap cuts none of its ring.
 */
const CLOSE_CSS =
  '[data-kitchen-close="true"]{column-gap:3px !important;margin-inline:5px !important;isolation:isolate}' +
  '[data-kitchen-close="true"] [data-kitchen-tile]:focus{z-index:1}';
/** A tile's dark square, laid over its picture and cleared, so the picture fades and no ring does. */
const VEIL_CSS =
  'position:absolute;inset:0;z-index:-1;border-radius:6px;box-shadow:inherit;pointer-events:none;background:#171a45;';
/** The soft light of two atom centres running together. It never takes a press. */
const GLOW_CSS =
  'position:absolute;pointer-events:none;border-radius:999px;opacity:0;will-change:transform,opacity;background:radial-gradient(ellipse closest-side,rgba(255,246,214,.95),rgba(255,184,80,.6) 55%,rgba(255,140,50,0));';

type Box = { x: number; y: number; w: number; h: number };
/** Where the win sparkle goes, in world px, with its drift where that must be less than usual. */
type Spot = { x: number; y: number; spread?: number };
const boxOf = (n: HTMLElement): Box => ({
  x: n.offsetLeft || 0,
  y: n.offsetTop || 0,
  w: n.offsetWidth || 0,
  h: n.offsetHeight || 0,
});
function place(n: HTMLElement, { x, y, w, h }: Box): void {
  Object.assign(n.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
}

/**
 * Ch02 Star Kitchen: a 5x5 grid of DOM buttons. Pick a tile, then a tile beside it, to fuse them.
 * Arrows move the focus, Enter or a click picks, Escape cancels. A pair that does not fit gets a
 * kind hint through missed(); nobody loses for good. Enough helium-4 ends in win().
 */
export class StarKitchenGame extends MiniGameScene {
  private state!: FusionState;
  private selected: number | null = null;
  private focusAt = 0;
  private awaitingRetry = false;
  /** The player has moved or picked: a change of layout keeps that tile in view from then on. */
  private amongTiles = false;
  /** The sizes last laid out for, so a report that changes none of them ends there. */
  private laidOut = '';
  /** Since the win the player has used the view, so it stays where they put it. */
  private handScrolled = false;
  /** The first miss in each attempt is free: hint, progress kept, no missed(). Reset on retry. */
  private freeMissUsed = false;
  private fade = { a: 1 };
  /** The covers clearing from the pictures of the two tiles just fused. */
  private veils = new Map<HTMLButtonElement, HTMLElement>();
  private glow: { node: HTMLElement; anim?: Animation } | null = null;
  private root: HTMLElement | null = null;
  private grid: HTMLElement | null = null;
  private goalEl: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  private cells: HTMLButtonElement[] = [];
  /** Set while the mission line is in the scrolling view: how to put it back. */
  private moved: { line: HTMLElement; home: HTMLElement; next: Node | null; css: string } | null =
    null;

  constructor() {
    super(KITCHEN_SCENE_KEY);
  }

  private get difficulty(): Difficulty {
    return this.miniInit.difficulty === 'gentle' ? 'gentle' : 'normal';
  }

  protected build(): void {
    this.selected = null;
    this.focusAt = 0;
    this.awaitingRetry = false;
    this.freeMissUsed = false;
    this.amongTiles = false;
    this.laidOut = '';
    this.handScrolled = false;
    this.fade = { a: 1 };
    this.veils.clear();
    this.moved = null;
    this.state = newBoard(this.miniInit.seed, this.difficulty);
    this.buildDom();
    this.render();
    this.say(kitchenIntroLine(this.state.goal));
    this.watchLayout();
    this.onTeardown(() => {
      this.tweens.killTweensOf(this.fade);
      this.dropGlow();
      this.root = this.grid = this.goalEl = this.status = null;
      this.cells = [];
      this.veils.clear();
      this.moved = null;
    });
  }

  protected resetAttempt(): void {
    this.awaitingRetry = false;
    this.freeMissUsed = false;
    this.selected = null;
    // "Try it easier" lowers the goal; the board stays as it is.
    const goal = goalFor(this.difficulty);
    if (goal < this.state.goal) {
      this.state = {
        ...this.state,
        goal,
        status: this.state.helium4 >= goal ? 'won' : 'playing',
      };
    }
    this.render();
    if (this.state.status === 'won') this.finish();
    else this.say(KITCHEN_LINES.tryAgain);
    // Focusing a tile would scroll the winning line away.
    if (this.showWinLine()) return;
    this.cells[this.focusAt]?.focus();
    // focus() alone leaves a partly covered tile where it is.
    this.reveal(this.focusAt);
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (!on) return;
    const wasFading = this.veils.size > 0;
    this.tweens.killTweensOf(this.fade);
    this.fade.a = 1;
    this.dropVeils();
    this.dropGlow();
    // A fade cut short must still end in the win it was waiting for.
    if (wasFading && this.state.status === 'won') this.celebrate();
  }

  // --- picking ------------------------------------------------------------------------------

  private pick(i: number): void {
    if (this.isFinished || this.awaitingRetry || this.state.status === 'won') return;
    this.focusAt = i;
    this.amongTiles = true;
    const first = this.selected;
    if (first === null) {
      this.selected = i;
      this.say(kitchenPickedLine(this.describe(i)));
    } else if (first === i) {
      this.selected = null;
      this.say(KITCHEN_LINES.tilePutBack);
    } else if (!areNeighbours(first, i)) {
      this.selected = i;
      this.say(fuse(this.state, first, i).message);
    } else {
      this.selected = null;
      this.tryFuse(first, i);
    }
    this.render();
    // A longer message must not end up over the tile just used.
    if (!this.showWinLine()) this.reveal(i);
  }

  /** Scrolls just enough to show all of a tile, below the pinned message (scroll padding). */
  private reveal(i: number): void {
    const tile = this.cells[i];
    if (typeof tile?.scrollIntoView === 'function') tile.scrollIntoView({ block: 'nearest' });
  }

  /**
   * After a win with the message unpinned, the view goes to the line's first word, until the player
   * uses the view. False in every other case, and then the tiles keep the view.
   */
  private showWinLine(): boolean {
    const { root, status } = this;
    if (!this.isFinished || !root || status?.style.position !== 'static') return false;
    if (!this.handScrolled) root.scrollTop = status.offsetTop;
    return true;
  }

  private tryFuse(a: number, b: number): void {
    const r = fuse(this.state, a, b);
    this.say(r.message);
    if (!r.ok) {
      if (!this.freeMissUsed) {
        this.freeMissUsed = true;
        return;
      }
      this.awaitingRetry = true;
      this.missed();
      return;
    }
    this.state = r.state;
    this.render();
    this.animateMerge([a, b]);
    if (this.state.status === 'won') {
      if (this.veils.size === 0) this.celebrate();
    }
  }

  /**
   * The two tiles' pictures fade back in while a soft light draws together into the first one,
   * where the new atom is. Under reduced motion the light only fades, in place. Reads reduced motion
   * every time.
   */
  private animateMerge(at: number[]): void {
    this.tweens.killTweensOf(this.fade);
    // A fuse cut short by this one gives its two pictures back first.
    this.dropVeils();
    this.dropGlow();
    const [into, other] = at.map((i) => this.cells[i]);
    if (!into || !other) return;
    const node = document.createElement('div');
    node.setAttribute('data-kitchen-merge', '');
    node.setAttribute('aria-hidden', 'true');
    node.style.cssText = GLOW_CSS;
    this.grid?.append(node);
    this.glow = { node };
    const end = boxOf(into);
    if (this.miniInit.reducedMotion) {
      // Nothing moves, and the win does not wait for it.
      place(node, end);
      if (typeof node.animate !== 'function') return this.dropGlow();
      const anim = node.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: FADE_MS });
      anim.onfinish = () => this.dropGlow();
      this.glow.anim = anim;
      return;
    }
    const far = boxOf(other);
    const x = Math.min(end.x, far.x);
    const y = Math.min(end.y, far.y);
    const start: Box = {
      x,
      y,
      w: Math.max(end.x + end.w, far.x + far.w) - x,
      h: Math.max(end.y + end.h, far.y + far.h) - y,
    };
    place(node, start);
    const draw = (): void => {
      const k = this.fade.a;
      const mix = (to: number): number => 1 + (to - 1) * k;
      const dx = (end.x + end.w / 2 - start.x - start.w / 2) * k;
      const dy = (end.y + end.h / 2 - start.y - start.h / 2) * k;
      const sx = mix(end.w / (start.w || 1));
      const sy = mix(end.h / (start.h || 1));
      node.style.transform = `translate(${dx}px,${dy}px) scale(${sx},${sy})`;
      node.style.opacity = String(1 - k * k);
    };
    for (const tile of [into, other]) {
      const veil = document.createElement('span');
      veil.setAttribute('data-kitchen-veil', '');
      veil.setAttribute('aria-hidden', 'true');
      veil.style.cssText = VEIL_CSS;
      tile.append(veil);
      this.veils.set(tile, veil);
    }
    this.fade.a = 0;
    this.applyFade();
    draw();
    this.tweens.add({
      targets: this.fade,
      a: 1,
      duration: FADE_MS,
      onUpdate: () => {
        this.applyFade();
        draw();
      },
      onComplete: () => {
        this.fade.a = 1;
        this.dropVeils();
        this.dropGlow();
        if (this.state.status === 'won') this.celebrate();
      },
    });
  }

  private dropGlow(): void {
    this.glow?.anim?.cancel();
    this.glow?.node.remove();
    this.glow = null;
  }

  private applyFade(): void {
    for (const veil of this.veils.values()) veil.style.opacity = String(1 - this.fade.a);
  }

  private dropVeils(): void {
    for (const veil of this.veils.values()) veil.remove();
    this.veils.clear();
  }

  private celebrate(): void {
    if (this.isFinished) return;
    // Only in the live message: it is read out, and it describes Keep going.
    this.say(kitchenWonLine(FUSION_FACT.text, tagLabel(FUSION_FACT.tag).toLowerCase()));
    this.win();
    // The press that won is not scrolling.
    this.handScrolled = false;
    this.showWinLine();
    // Placed after that scroll, by what is then on screen.
    const { x, y, spread } = this.sparkleSpot();
    const reduced = !!this.miniInit.reducedMotion;
    if (spread === undefined) winSparkle(this, x, y, reduced);
    else winSparkle(this, x, y, reduced, spread);
  }

  /**
   * Where the win sparkle shows, in world px. It is drawn on the canvas, under this board, so it
   * goes left of the tiles, level with the middle of what shows of them, and below any words that
   * reach that far left. With no room there it goes above the words, and failing that it stays
   * mid-world.
   */
  private sparkleSpot(): Spot {
    const middle = { x: DESIGN_WIDTH / 2, y: DESIGN_HEIGHT / 2 };
    const { grid, status } = this;
    const canvas = this.game.canvas.getBoundingClientRect();
    if (!grid || !status || !canvas.width) return middle;
    // All in screen px from the canvas's corner, until the answer.
    const toWorld = DESIGN_WIDTH / canvas.width;
    const reach = SPARK_REACH / toWorld;
    const board = grid.getBoundingClientRect();
    const words = status.getBoundingClientRect();
    const boardLeft = board.left - canvas.left;
    // A narrow strip will do: the sparks are still close together while they are bright.
    if (boardLeft < reach) return this.skySpot(canvas) ?? middle;
    const x = boardLeft / 2;
    const under =
      words.left - canvas.left < x + reach
        ? Math.max(0, words.top + words.height - canvas.top)
        : 0;
    if (canvas.height - under < 2 * reach) return this.skySpot(canvas) ?? middle;
    const boardTop = board.top - canvas.top;
    const top = Math.max(under, boardTop);
    const foot = Math.min(canvas.height, boardTop + board.height);
    const y = Math.min(canvas.height - reach, Math.max(under + reach, (top + foot) / 2));
    return { x: Math.round(x * toWorld), y: Math.round(y * toWorld) };
  }

  /**
   * The strip of sky above the view and the mission line, between the corner buttons: with the
   * largest text in a small window it is the only canvas left. A thin strip gets a tighter burst,
   * and one too thin to show it gets none.
   */
  private skySpot(canvas: DOMRect): Spot | null {
    const { root } = this;
    if (!root) return null;
    let ceiling = root.getBoundingClientRect().top;
    // A mission line in the scrolling view is under the view's top already, wherever it has got to.
    const line = this.moved ? undefined : this.missionText();
    if (line) ceiling = Math.min(ceiling, line.getBoundingClientRect().top);
    let left = 0;
    let right = canvas.width;
    for (const b of Array.from(document.querySelectorAll?.(CORNER_BUTTONS) ?? [])) {
      const box = b.getBoundingClientRect();
      if (!box.height || box.top >= ceiling) continue;
      const from = box.left - canvas.left;
      if (from + box.width / 2 < canvas.width / 2) left = Math.max(left, from + box.width);
      else right = Math.min(right, from);
    }
    const height = ceiling - canvas.top;
    const toWorld = DESIGN_WIDTH / canvas.width;
    const reach = Math.floor((Math.min(height, right - left) / 2) * toWorld);
    if (reach < SPARK_LEAST) return null;
    // Mid-window where the buttons allow.
    const half = reach / toWorld;
    const x = Math.min(right - half, Math.max(left + half, canvas.width / 2));
    const spot = { x: Math.round(x * toWorld), y: Math.round((height / 2) * toWorld) };
    return reach < SPARK_REACH ? { ...spot, spread: reach - SPARK_HALF } : spot;
  }

  private finish(): void {
    this.celebrate();
  }

  // --- DOM ----------------------------------------------------------------------------------

  private describe(i: number): string {
    const t = this.state.tiles[i] as Tile;
    return `row ${Math.floor(i / GRID) + 1}, column ${(i % GRID) + 1}, ${LOOK[t].name}`;
  }

  private render(): void {
    this.cells.forEach((c, i) => {
      const t = this.state.tiles[i] as Tile;
      const text = `${LOOK[t].glyph} ${LOOK[t].letter}`;
      const picked = this.selected === i;
      c.replaceChildren();
      // The button's own text first: the label element below takes its place on the page.
      c.textContent = text;
      const label = document.createElement('span');
      label.textContent = text;
      // The same cell as the unseen sizing label (SIZER_CSS).
      label.style.cssText = 'grid-area:1/1;';
      c.replaceChildren(label);
      if (picked) {
        // A shape cue that does not rely on colour: a visible "✓" (aria-hidden, the label says it).
        const check = document.createElement('span');
        check.setAttribute('aria-hidden', 'true');
        check.setAttribute('data-kitchen-check', '');
        check.textContent = '✓';
        check.style.cssText = TICK_CSS;
        c.replaceChildren(check, label);
      }
      const veil = this.veils.get(c);
      if (veil) c.append(veil);
      c.setAttribute('aria-label', `${this.describe(i)}${picked ? ', picked' : ''}`);
      c.setAttribute('aria-pressed', this.selected === i ? 'true' : 'false');
      c.setAttribute('tabindex', i === this.focusAt ? '0' : '-1');
      c.style.background = ART[t];
      c.style.boxShadow = picked ? PICKED_EDGE : 'none';
    });
    if (this.goalEl) this.goalEl.textContent = kitchenGoalLine(this.state.helium4, this.state.goal);
  }

  private say(text: string): void {
    if (this.status) this.status.textContent = text;
    this.keepMessageInView();
  }

  /**
   * The message is pinned to the top of the scrolling area, and tiles scrolled into view stop below
   * it. A message too tall to leave one tile showing (a small zoomed window) scrolls away instead,
   * and only the ring's room is kept at the top.
   */
  private keepMessageInView(): void {
    const { root, status } = this;
    if (!root || !status) return;
    // Every layout is decided with the view and the mission line in their usual places, so it cannot
    // answer differently once applied. Going back there must lose neither the scroll nor the focus.
    const at = root.scrollTop;
    const line = this.missionText();
    const held = !!line && document.activeElement === line;
    this.usualPlaces();
    this.clearSides();
    const tile = this.cells[this.focusAt]?.offsetHeight || 0;
    this.makeRoom(tile);
    const taken = (status.offsetHeight || 0) + RING_CLEAR;
    const tooTall = taken + tile > root.clientHeight;
    // The same at both ends, so the browser's own focus scroll shows the whole ring too.
    const spare = Math.floor((root.clientHeight - tile) / 2);
    const room = spare < RING_CLEAR ? Math.max(RING, spare) : RING_CLEAR;
    status.style.position = tooTall ? 'static' : 'sticky';
    root.style.scrollPaddingTop = `${tooTall ? room : taken}px`;
    for (const c of this.cells) c.style.scrollMarginBottom = `${room}px`;
    root.scrollTop = at;
    if (held && document.activeElement !== line) line.focus({ preventScroll: true });
  }

  /** The mission line, in its own place or in the scrolling view. */
  private missionText(): HTMLElement | undefined {
    return this.root?.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
  }

  /** The view at its usual size, and the mission line back where the base class mounted it. */
  private usualPlaces(): void {
    const { root, moved } = this;
    if (!root) return;
    root.style.top = MISSION_CLEAR;
    root.style.bottom = '0';
    root.style.paddingBottom = LINK_CLEAR;
    if (!moved) return;
    this.moved = null;
    const { line, home, next, css } = moved;
    line.style.cssText = css;
    home.insertBefore(line, next?.parentNode === home ? next : null);
  }

  /** A grid with less than the ring's room at its sides would have the ring cut off there. */
  private clearSides(): void {
    const { root, grid } = this;
    if (!root || !grid) return;
    // Measured at the usual spacing, or a closed-up grid would open and shut by turns.
    grid.setAttribute('data-kitchen-close', 'false');
    if (grid.offsetWidth > 0 && grid.offsetWidth > root.clientWidth - 2 * RING) {
      grid.setAttribute('data-kitchen-close', 'true');
    }
  }

  /**
   * In a short window with large text the usual top leaves less than a tile and its ring showing.
   * The view then starts higher by what is missing, never above the mission line's real last line.
   * CSS compares that with the window's height, so a taller window keeps the usual top.
   *
   * Where the Privacy link reaches the columns, the view also ends at the link's top, so no tile is
   * ever under it, and takes that height back above as far as the mission line allows. If there is
   * then no room for a tile (480x270, largest text), the line scrolls with the view.
   */
  private makeRoom(tile: number): void {
    const { root, grid } = this;
    const home = root?.parentElement;
    const line = this.missionText();
    const end = (line?.offsetTop || 0) + (line?.offsetHeight || 0);
    if (!root || !grid || !home || !line || !tile || !end) return;
    const need = tile + 2 * RING;
    const under = this.underLink(home, grid);
    if (!under) {
      root.style.top = `min(${MISSION_CLEAR}, max(${end}px, calc(100% - ${need}px)))`;
      return;
    }
    root.style.bottom = `${under}px`;
    root.style.paddingBottom = '0';
    if (home.clientHeight - under - end >= need) {
      root.style.top = `max(${end}px, min(calc(${MISSION_CLEAR} - ${under}px), calc(100% - ${need + under}px)))`;
      return;
    }
    const homeTop = home.getBoundingClientRect().top;
    let below = line.offsetTop;
    for (const b of Array.from(document.querySelectorAll?.(CORNER_BUTTONS) ?? [])) {
      const box = b.getBoundingClientRect();
      // A hidden button has no height, and one lower down is not in a corner.
      if (box.height && box.top - homeTop < end) {
        below = Math.max(below, box.top + box.height - homeTop);
      }
    }
    const css = line.style.cssText;
    this.moved = { line, home, next: line.nextSibling, css };
    root.prepend(line);
    line.style.cssText = `${css};position:static;margin:0 0 6px;padding:0 8px;`;
    root.style.top = `${Math.ceil(below) + RING}px`;
  }

  /** How far up from the game's foot the Privacy link reaches, if it is over the grid's columns. */
  private underLink(home: HTMLElement, grid: HTMLElement): number {
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return 0;
    const box = grid.getBoundingClientRect();
    if (box.left + box.width + RING <= link.left || box.left - RING >= link.right) return 0;
    const foot = home.getBoundingClientRect();
    return Math.max(0, Math.ceil(foot.top + foot.height - link.top));
  }

  /**
   * The window or the text size can change mid-game. The observer sees sizes; the scale manager also
   * reports a move that changes none.
   */
  private watchLayout(): void {
    let frame = 0;
    const later = (): void => {
      // A frame later, once for a burst of reports: by then the browser has laid everything out.
      if (typeof requestAnimationFrame !== 'function') return this.relayout();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.relayout());
    };
    const onResize = (): void => {
      this.laidOut = '';
      later();
    };
    this.game.scale.on('resize', onResize);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    for (const node of [this.root, this.status]) if (node) watch?.observe(node);
    this.onTeardown(() => {
      this.game.scale.off('resize', onResize);
      watch?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  /** Pins or unpins the message for the new sizes, then shows the focused tile again. */
  private relayout(): void {
    const { root, status } = this;
    if (!root || !status) return;
    const tile = this.cells[this.focusAt];
    const sizes = [root.clientWidth, root.clientHeight, status.offsetHeight, tile?.offsetHeight];
    // Pinning and scrolling change none of these, so this cannot set itself off again.
    if (sizes.join() === this.laidOut) return;
    this.laidOut = sizes.join();
    this.keepMessageInView();
    if (this.showWinLine()) return;
    // Until then the view stays where it opened, at the words.
    if (this.amongTiles) this.reveal(this.focusAt);
  }

  private move(dr: number, dc: number): void {
    const r = Math.min(GRID - 1, Math.max(0, Math.floor(this.focusAt / GRID) + dr));
    const c = Math.min(GRID - 1, Math.max(0, (this.focusAt % GRID) + dc));
    this.focusAt = r * GRID + c;
    this.amongTiles = true;
    this.render();
    // Before the focus, which scrolls: the window or the text size may have changed.
    this.keepMessageInView();
    this.cells[this.focusAt]?.focus();
    // focus() alone leaves a partly visible tile where it is.
    this.reveal(this.focusAt);
  }

  private onKey(e: { key: string; repeat?: boolean; preventDefault(): void }): void {
    // After shutdown the grid is gone (teardown nulls it): a stale handler must do nothing.
    if (!this.grid) return;
    // A held Enter or Space picks once: swallow the auto-repeats so no extra click follows.
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      return;
    }
    const step: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const d = step[e.key];
    if (d) {
      e.preventDefault();
      this.move(d[0], d[1]);
    } else if (e.key === 'Escape' && this.selected !== null) {
      e.preventDefault();
      this.selected = null;
      this.say(KITCHEN_LINES.tilePutBack);
      this.render();
    }
    // Enter on a focused button arrives as a click, so it is not handled here.
  }

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-kitchen-ui', '');
    // Scrolls when the text and tiles are taller than the space (large text, zoom); it takes the
    // pointer so the wheel works over the text too. Isolated: the pinned message's z-index stays
    // inside, under the miss and hint panel.
    root.style.cssText = `position:absolute;left:0;right:0;top:${MISSION_CLEAR};bottom:0;overflow:auto;padding-bottom:${LINK_CLEAR};box-sizing:border-box;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:auto;isolation:isolate;`;
    // Wheel, touch, scrollbar or keys. With Ctrl or Cmd held it is zoom, not scrolling; a key still
    // held from another control is not a new use either.
    const used = (e: Event): void => {
      const { ctrlKey, metaKey, repeat } = e as KeyboardEvent;
      if (!ctrlKey && !metaKey && !repeat) this.handScrolled = true;
    };
    for (const type of ['wheel', 'pointerdown', 'keydown']) {
      root.addEventListener(type, used, { passive: true });
    }
    const para = (attr: string): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = 'margin:0 auto 6px;max-width:720px;';
      return p;
    };
    const how = para('data-kitchen-how');
    how.style.font = `${uiFont(1)} sans-serif`;
    how.textContent = this.miniInit.spec.howToPlay;
    this.goalEl = para('data-kitchen-goal');
    this.status = para('data-kitchen-status');
    this.status.setAttribute('aria-live', 'polite');
    // A solid card: it covers the tiles that scroll under it.
    this.status.style.cssText += `position:sticky;top:0;z-index:1;${CARD_CSS}`;

    const grid = document.createElement('div');
    grid.setAttribute('data-kitchen-grid', '');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Star Kitchen tiles');
    grid.style.cssText = `display:inline-grid;grid-template-columns:repeat(${GRID},auto);gap:6px;margin-bottom:${RING_CLEAR}px;pointer-events:auto;position:relative;${STAR_CSS}`;
    grid.addEventListener('keydown', (e) => this.onKey(e as unknown as KeyboardEvent));
    this.root = root;
    this.grid = grid;
    this.cells = Array.from({ length: GRID * GRID }, (_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-kitchen-tile', String(i));
      b.style.cssText = `position:relative;display:grid;place-items:center;isolation:isolate;font:${uiFont(1.25)} sans-serif;color:#fff;text-shadow:0 1px 2px #000,0 0 4px #000;border:2px solid #fff;border-radius:8px;min-width:${HIT_CSS};min-height:${HIT_CSS};padding:6px;pointer-events:auto;scroll-margin-bottom:${RING_CLEAR}px;`;
      b.addEventListener('click', () => this.pick(i));
      return b;
    });
    grid.append(...this.cells);
    const rules = document.createElement('style');
    rules.textContent = SIZER_CSS + CONTRAST_CSS + CLOSE_CSS;
    document.head?.append(rules);
    this.onTeardown(() => rules.remove());
    introLine(this.miniInit.spec, root);
    root.append(how, this.goalEl, this.status, grid);
    this.mountOverlay(root);
    // preventScroll: the game starts at its words, not down at the first tile.
    this.cells[0]?.focus({ preventScroll: true });
  }
}
