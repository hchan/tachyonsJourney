import { uiFont } from '../../../core/uiScale';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { stringNoteId } from '../../../core/audio/stringNotes';
import Phaser from 'phaser';
import {
  STRING_START,
  beadPositions,
  isStringEnd,
  stepString,
  type StringDifficulty,
  type StringState,
} from '../../../core/stringPath';
import { MiniGameScene } from '../MiniGameScene';
import { beadCountText, beadText, memoryBeads, type MemoryBead } from './beads';

export const STRING_SCENE_KEY = 'minigame-string';

const W = 1280;
const H = 720;
const X0 = 100;
const X1 = W - 100;
const MID_Y = H / 2;
const SWAY_PX = 40;
const STEER_RANGE_PX = 220;
const MAX_STEP_MS = 100;

/** Height of the string at x. Pure of frame count; amplitude is 0 under reduced motion. */
export function stringY(x: number, timeMs: number, reduced: boolean): number {
  if (reduced) return MID_Y;
  return MID_Y + SWAY_PX * Math.sin(x / 160 + timeMs / 2500);
}

/**
 * Ch12 follow-the-string v0 (2D). Tachyon glides along a glowing string; steering up or down
 * (arrow keys or dragging) keeps it close. Drifting off only slows it, so it always ends in win().
 */
export class StringGame extends MiniGameScene {
  private beads: MemoryBead[] = [];
  private positions: number[] = [];
  private state: StringState = STRING_START;
  private elapsed = 0;
  private reachedCount = 0;
  private pointerY: number | null = null;
  private ended = false;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private msg: HTMLElement | null = null;
  private count: HTMLElement | null = null;
  private readonly keys = { up: false, down: false };

  constructor() {
    super(STRING_SCENE_KEY);
  }

  private difficulty: StringDifficulty = 'normal';

  private get reduced(): boolean {
    return this.miniInit.reducedMotion;
  }

  protected build(): void {
    this.beads = memoryBeads();
    this.positions = beadPositions(this.beads.length);
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.resetAttempt();
  }

  protected resetAttempt(): void {
    this.difficulty = this.miniInit.difficulty === 'gentle' ? 'gentle' : 'normal';
    this.state = STRING_START;
    this.elapsed = 0;
    this.reachedCount = 0;
    this.ended = false;
    this.pointerY = null;
    this.showCount();
    this.say(this.miniInit.spec.howToPlay);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.gfx || this.ended || this.isFinished) return;
    const dt = Math.min(Math.max(0, deltaMs), MAX_STEP_MS);
    this.elapsed += dt;
    this.state = stepString(this.state, this.steer(), dt, this.difficulty);

    while (this.reachedCount < this.beads.length && this.state.progress >= (this.positions[this.reachedCount] ?? 1)) {
      const bead = this.beads[this.reachedCount];
      this.say(bead ? beadText(bead) : '');
      this.game.events.emit(SOUND_CUE_EVENT, stringNoteId(this.reachedCount));
      this.reachedCount += 1;
      this.showCount();
    }
    this.draw();

    if (isStringEnd(this.state)) {
      this.ended = true;
      this.win();
    }
  }

  /** -1 down, 1 up, 0 none. Keys win while held, otherwise a pointer above or below Tachyon. */
  private steer(): number {
    const key = (this.keys.up ? 1 : 0) - (this.keys.down ? 1 : 0);
    if (key !== 0) return key;
    if (this.pointerY === null) return 0;
    const diff = this.tachyonY() - this.pointerY;
    return Math.abs(diff) < 12 ? 0 : Math.sign(diff);
  }

  private tachyonX(): number {
    return X0 + (X1 - X0) * this.state.progress;
  }

  private tachyonY(): number {
    return stringY(this.tachyonX(), this.elapsed, this.reduced) - this.state.offset * STEER_RANGE_PX;
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    // Glowing string: a wide dim line under a thin bright one. Steady, no flashing.
    for (const [width, alpha] of [[10, 0.25], [3, 0.9]] as const) {
      g.lineStyle(width, 0x88ddff, alpha);
      g.beginPath();
      g.moveTo(X0, stringY(X0, this.elapsed, this.reduced));
      for (let x = X0 + 20; x <= X1; x += 20) g.lineTo(x, stringY(x, this.elapsed, this.reduced));
      g.strokePath();
    }
    this.positions.forEach((p, i) => {
      const x = X0 + (X1 - X0) * p;
      const y = stringY(x, this.elapsed, this.reduced);
      if (i < this.reachedCount) {
        // Reached: bigger, with a white ring, so it differs by shape and not only by colour.
        g.lineStyle(3, 0xffffff, 1);
        g.strokeCircle(x, y, 15);
        g.fillStyle(0xffee88, 1);
        g.fillCircle(x, y, 11);
      } else {
        g.fillStyle(0x8a8aa8, 1);
        g.fillCircle(x, y, 7);
      }
    });
    g.fillStyle(0x66aaff, 1);
    g.fillCircle(this.tachyonX(), this.tachyonY(), 14);
    g.fillStyle(0xffffff, 0.2);
    g.fillRect(X0, 16, X1 - X0, 8);
    g.fillStyle(0x66ffcc, 1);
    g.fillRect(X0, 16, (X1 - X0) * this.state.progress, 8);
  }

  private bindInput(): void {
    const down = (p: Phaser.Input.Pointer): void => {
      this.pointerY = p.worldY;
    };
    const up = (): void => {
      this.pointerY = null;
    };
    const move = (p: Phaser.Input.Pointer): void => {
      if (this.pointerY !== null) this.pointerY = p.worldY;
    };
    this.input.on('pointerdown', down);
    this.input.on('pointermove', move);
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);

    const kb = this.input.keyboard;
    const handlers: [string, () => void][] = [];
    for (const [name, k] of [['UP', 'up'], ['DOWN', 'down']] as const) {
      const on = (): void => {
        this.keys[k] = true;
      };
      const off = (): void => {
        this.keys[k] = false;
      };
      kb?.on(`keydown-${name}`, on);
      kb?.on(`keyup-${name}`, off);
      handlers.push([`keydown-${name}`, on], [`keyup-${name}`, off]);
    }
    this.onTeardown(() => {
      this.input.off('pointerdown', down);
      this.input.off('pointermove', move);
      this.input.off('pointerup', up);
      this.input.off('pointerupoutside', up);
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
      this.keys.up = this.keys.down = false;
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.msg = null;
      this.count = null;
    });
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-string-ui', '');
    root.style.cssText =
      `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.375)} sans-serif;pointer-events:none;`;
    const count = document.createElement('p');
    count.setAttribute('data-string-count', '');
    count.style.cssText = 'margin:0 auto 4px;';
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto;max-width:640px;';
    root.append(count, msg);
    this.mountOverlay(root);
    this.msg = msg;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'String game. Hold the up or down arrow, or drag, to steer.');
    root.focus();
    this.count = count;
  }

  private showCount(): void {
    if (this.count) this.count.textContent = beadCountText(this.reachedCount, this.beads.length);
  }

  /** The base class already updated miniInit; redraw now so sway stops or resumes at once. */
  protected override onReducedMotionChange(on: boolean): void {
    void on;
    if (!this.ended && !this.isFinished) this.draw();
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }
}
