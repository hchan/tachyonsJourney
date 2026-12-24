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

export const KITCHEN_SCENE_KEY = 'minigame-kitchen';

const FADE_MS = 350;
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
/** Letter and shape per tile, so colour is never the only clue. */
const LOOK: Record<Tile, { glyph: string; letter: string; name: string }> = {
  H: { glyph: '●', letter: 'H', name: 'hydrogen, circle' },
  D: { glyph: '■', letter: 'D', name: 'heavy hydrogen, square' },
  He3: { glyph: '▲', letter: 'He-3', name: 'helium-3, triangle' },
};
const FILL: Record<Tile, string> = { H: '#2b4a8a', D: '#6a3a8a', He3: '#8a5a1a' };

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
  private fading: HTMLButtonElement[] = [];
  private root: HTMLElement | null = null;
  private grid: HTMLElement | null = null;
  private goalEl: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  private cells: HTMLButtonElement[] = [];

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
    this.fading = [];
    this.state = newBoard(this.miniInit.seed, this.difficulty);
    this.buildDom();
    this.render();
    this.say(kitchenIntroLine(this.state.goal));
    this.watchLayout();
    this.onTeardown(() => {
      this.tweens.killTweensOf(this.fade);
      this.root = this.grid = this.goalEl = this.status = null;
      this.cells = [];
      this.fading = [];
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
    const wasFading = this.fading.length > 0;
    this.tweens.killTweensOf(this.fade);
    this.fade.a = 1;
    this.applyFade();
    this.fading = [];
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
      if (this.fading.length === 0) this.celebrate();
    }
  }

  /** Soft fade on the merged tiles. Reads reduced motion now, every time. */
  private animateMerge(at: number[]): void {
    this.tweens.killTweensOf(this.fade);
    this.fading = [];
    if (this.miniInit.reducedMotion) return;
    this.fading = at.map((i) => this.cells[i]).filter((c): c is HTMLButtonElement => !!c);
    this.fade.a = 0;
    this.applyFade();
    this.tweens.add({
      targets: this.fade,
      a: 1,
      duration: FADE_MS,
      onUpdate: () => this.applyFade(),
      onComplete: () => {
        this.fade.a = 1;
        this.applyFade();
        this.fading = [];
        if (this.state.status === 'won') this.celebrate();
      },
    });
  }

  private applyFade(): void {
    for (const c of this.fading) c.style.opacity = String(this.fade.a);
  }

  private celebrate(): void {
    if (this.isFinished) return;
    // Only in the live message: it is read out, and it describes Keep going.
    this.say(kitchenWonLine(FUSION_FACT.text, tagLabel(FUSION_FACT.tag).toLowerCase()));
    // The scale size is absent in a bare test scene, so fall back to the 1280x720 game centre.
    const size = this.scale as { width?: number; height?: number } | undefined;
    winSparkle(
      this,
      (size?.width ?? 1280) / 2,
      (size?.height ?? 720) / 2,
      !!this.miniInit.reducedMotion,
    );
    this.win();
    // The press that won is not scrolling.
    this.handScrolled = false;
    this.showWinLine();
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
      c.textContent = text;
      if (picked) {
        // A shape cue that does not rely on colour: a visible "✓" (aria-hidden, the label says it).
        const check = document.createElement('span');
        check.setAttribute('aria-hidden', 'true');
        check.setAttribute('data-kitchen-check', '');
        check.textContent = '✓';
        check.style.cssText = TICK_CSS;
        const label = document.createElement('span');
        label.textContent = text;
        c.replaceChildren(check, label);
      }
      c.setAttribute('aria-label', `${this.describe(i)}${picked ? ', picked' : ''}`);
      c.setAttribute('aria-pressed', this.selected === i ? 'true' : 'false');
      c.setAttribute('tabindex', i === this.focusAt ? '0' : '-1');
      c.style.background = FILL[t];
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
    const taken = (status.offsetHeight || 0) + RING_CLEAR;
    const tooTall = taken + (this.cells[this.focusAt]?.offsetHeight || 0) > root.clientHeight;
    status.style.position = tooTall ? 'static' : 'sticky';
    root.style.scrollPaddingTop = `${tooTall ? RING_CLEAR : taken}px`;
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
    // Black like the page behind, so it shows only as cover for the tiles scrolling under it.
    this.status.style.cssText += 'position:sticky;top:0;z-index:1;background:#000;';

    const grid = document.createElement('div');
    grid.setAttribute('data-kitchen-grid', '');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Star Kitchen tiles');
    grid.style.cssText = `display:inline-grid;grid-template-columns:repeat(${GRID},auto);gap:6px;margin-bottom:${RING_CLEAR}px;pointer-events:auto;`;
    grid.addEventListener('keydown', (e) => this.onKey(e as unknown as KeyboardEvent));
    this.root = root;
    this.grid = grid;
    this.cells = Array.from({ length: GRID * GRID }, (_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-kitchen-tile', String(i));
      b.style.cssText = `position:relative;font:${uiFont(1.25)} sans-serif;color:#fff;border:2px solid #fff;border-radius:8px;min-width:${HIT_CSS};min-height:${HIT_CSS};padding:6px;pointer-events:auto;scroll-margin-bottom:${RING_CLEAR}px;`;
      b.addEventListener('click', () => this.pick(i));
      return b;
    });
    grid.append(...this.cells);
    introLine(this.miniInit.spec, root);
    root.append(how, this.goalEl, this.status, grid);
    this.mountOverlay(root);
    // preventScroll: the game starts at its words, not down at the first tile.
    this.cells[0]?.focus({ preventScroll: true });
  }
}
