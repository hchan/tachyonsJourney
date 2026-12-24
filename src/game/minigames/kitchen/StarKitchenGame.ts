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
  /** The first miss in each attempt is free: hint, progress kept, no missed(). Reset on retry. */
  private freeMissUsed = false;
  private fade = { a: 1 };
  private fading: HTMLButtonElement[] = [];
  private grid: HTMLElement | null = null;
  private goalEl: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  private factEl: HTMLElement | null = null;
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
    this.fade = { a: 1 };
    this.fading = [];
    this.state = newBoard(this.miniInit.seed, this.difficulty);
    this.buildDom();
    this.render();
    this.say(kitchenIntroLine(this.state.goal));
    this.onTeardown(() => {
      this.tweens.killTweensOf(this.fade);
      this.grid = this.goalEl = this.status = this.factEl = null;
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
    this.cells[this.focusAt]?.focus();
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
    const line = kitchenWonLine(FUSION_FACT.text, tagLabel(FUSION_FACT.tag).toLowerCase());
    this.say(line);
    if (this.factEl) this.factEl.textContent = line;
    // The scale size is absent in a bare test scene, so fall back to the 1280x720 game centre.
    const size = this.scale as { width?: number; height?: number } | undefined;
    winSparkle(
      this,
      (size?.width ?? 1280) / 2,
      (size?.height ?? 720) / 2,
      !!this.miniInit.reducedMotion,
    );
    this.win();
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
        check.textContent = '✓ ';
        const label = document.createElement('span');
        label.textContent = text;
        c.replaceChildren(check, label);
      }
      c.setAttribute('aria-label', `${this.describe(i)}${picked ? ', picked' : ''}`);
      c.setAttribute('aria-pressed', this.selected === i ? 'true' : 'false');
      c.setAttribute('tabindex', i === this.focusAt ? '0' : '-1');
      c.style.background = FILL[t];
      c.style.outline = picked ? '4px dashed #fff' : 'none';
      c.style.outlineOffset = picked ? '2px' : '0';
    });
    if (this.goalEl) this.goalEl.textContent = kitchenGoalLine(this.state.helium4, this.state.goal);
  }

  private say(text: string): void {
    if (this.status) this.status.textContent = text;
  }

  private move(dr: number, dc: number): void {
    const r = Math.min(GRID - 1, Math.max(0, Math.floor(this.focusAt / GRID) + dr));
    const c = Math.min(GRID - 1, Math.max(0, (this.focusAt % GRID) + dc));
    this.focusAt = r * GRID + c;
    this.render();
    this.cells[this.focusAt]?.focus();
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
    // pointer so the wheel works over the text too.
    root.style.cssText = `position:absolute;left:0;right:0;top:${MISSION_CLEAR};bottom:0;overflow:auto;padding-bottom:${LINK_CLEAR};box-sizing:border-box;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:auto;`;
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
    this.factEl = para('data-kitchen-fact');

    const grid = document.createElement('div');
    grid.setAttribute('data-kitchen-grid', '');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Star Kitchen tiles');
    grid.style.cssText = `display:inline-grid;grid-template-columns:repeat(${GRID},auto);gap:6px;pointer-events:auto;`;
    grid.addEventListener('keydown', (e) => this.onKey(e as unknown as KeyboardEvent));
    this.grid = grid;
    this.cells = Array.from({ length: GRID * GRID }, (_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-kitchen-tile', String(i));
      b.style.cssText = `font:${uiFont(1.25)} sans-serif;color:#fff;border:2px solid #fff;border-radius:8px;min-width:${HIT_CSS};min-height:${HIT_CSS};padding:6px;pointer-events:auto;`;
      b.addEventListener('click', () => this.pick(i));
      return b;
    });
    grid.append(...this.cells);
    introLine(this.miniInit.spec, root);
    root.append(how, this.goalEl, this.status, grid, this.factEl);
    this.mountOverlay(root);
    // preventScroll: the game starts at its words, not down at the first tile.
    this.cells[0]?.focus({ preventScroll: true });
  }
}
