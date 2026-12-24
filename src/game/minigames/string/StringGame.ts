import { stringSkipVisibleLine } from '../../../story/miniGameLines';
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
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { beadCountText, beadLabel, beadText, memoryBeads, type MemoryBead } from './beads';
import { mountStringStage } from './stringStage';
import type { StringStage } from '../../../three/stages/StringStage';

export const STRING_SCENE_KEY = 'minigame-string';

const W = 1280;
const H = 720;
const X0 = 100;
const X1 = W - 100;
const MID_Y = H / 2;
const SWAY_PX = 40;
const STEER_RANGE_PX = 220;
const MAX_STEP_MS = 100;

/** Draft for owner: the opening prompt and one live line per tug (README ~:222-224). Each is 25 words or fewer. */
export const TUG_PROMPT =
  'Tug the string twice. Press Space or Enter, or tap, to pull it toward the centre.';
export const TUG_LINES: readonly string[] = [
  'You tug the string toward the centre. Far away, someone feels it.',
  'You tug again, and the answer comes back at once! Now follow the string.',
];
export const TUG_COUNT = TUG_LINES.length;
const TUG_SHAKE_MS = 400;
const TUG_SHAKE_PX = 14;
export const TUG_SKIP_LABEL = 'Skip the tugs';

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
  private tugs = 0;
  private tugFx = { k: 0 };
  private readonly tugKeys: string[] = ['SPACE', 'ENTER'];
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private msg: HTMLElement | null = null;
  private gameArea: HTMLElement | null = null;
  private count: HTMLElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;
  private readonly keys = { up: false, down: false };
  /** html[data-high-contrast="true"], read once when the game starts. */
  private highContrast = false;
  /** The 3D string behind the game, once loaded. The 2D string stays the playfield. */
  private stage: StringStage | null = null;
  /** Bumped by every mount and teardown, so a load from an earlier run mounts nothing. */
  private stageRun = 0;
  /** For the 3D string only: real tugs plus reached beads (a skipped opening adds none). */
  private stageTugs = 0;
  private msSinceTug = 0;

  constructor() {
    super(STRING_SCENE_KEY);
  }

  private difficulty: StringDifficulty = 'normal';

  private get reduced(): boolean {
    return this.miniInit.reducedMotion;
  }

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.beads = memoryBeads();
    this.positions = beadPositions(this.beads.length);
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.mountStage();
    this.resetAttempt();
  }

  private mountStage(): void {
    const run = ++this.stageRun;
    // ThreeHost disposes the stage on shutdown; here we only let go of it.
    this.onTeardown(() => {
      this.stageRun += 1;
      this.stage = null;
    });
    void mountStringStage({
      game: this.game,
      events: this.events,
      reducedMotion: this.reduced,
      isCurrent: () => this.stageRun === run,
    }).then((stage) => {
      if (!stage || this.stageRun !== run) return;
      this.stage = stage;
      // The setting and the game may both have moved on while it loaded.
      stage.setReducedMotion(this.reduced);
      this.sendStage();
    });
  }

  private sendStage(): void {
    this.stage?.setState({
      progress: this.state.progress,
      tugs: this.stageTugs,
      msSinceTug: this.msSinceTug,
      reachedCount: this.reachedCount,
    });
  }

  /** A player tug or a reached bead: the 3D string starts ringing again. */
  private restartTug(): void {
    this.stageTugs += 1;
    this.msSinceTug = 0;
  }

  protected override playFocus(): HTMLElement | null {
    return this.gameArea;
  }

  protected resetAttempt(): void {
    // Space tugs: keep focus off the Hint button, which a browser would click on Space release.
    this.playFocus()?.focus();
    this.difficulty = this.miniInit.difficulty === 'gentle' ? 'gentle' : 'normal';
    this.state = STRING_START;
    this.elapsed = 0;
    this.reachedCount = 0;
    this.ended = false;
    this.pointerY = null;
    this.tugs = 0;
    this.tugFx.k = 0;
    this.tweens.killTweensOf(this.tugFx);
    if (this.skipBtn) this.skipBtn.hidden = false;
    this.showCount();
    this.say(TUG_PROMPT);
    this.stageTugs = 0;
    this.msSinceTug = 0;
    this.sendStage();
  }

  /** True while the player is still doing the opening tugs. */
  private get opening(): boolean {
    return this.tugs < TUG_COUNT;
  }

  /** One tug: a cue, a live line, and a shake (a tween), or a static highlight under reduced motion. */
  private tug(): void {
    if (!this.opening || this.ended || this.isFinished || this.hintOpen) return;
    this.say(TUG_LINES[this.tugs] ?? '');
    this.game.events.emit(SOUND_CUE_EVENT, stringNoteId(this.tugs));
    this.tugs += 1;
    this.restartTug();
    this.sendStage();
    if (!this.reduced) {
      this.tweens.killTweensOf(this.tugFx);
      this.tugFx.k = 1;
      this.tweens.add({ targets: this.tugFx, k: 0, duration: TUG_SHAKE_MS, ease: 'Sine.easeOut' });
    }
    if (!this.opening) this.endOpening(false);
    this.draw();
  }

  /** The S key or the Skip button: nothing to do once the opening is over, or under the hint. */
  private skipTugs(): void {
    if (this.opening && !this.hintOpen) this.endOpening(true);
  }

  /** Leave the opening. Skipping jumps straight to the glide with no cues. */
  private endOpening(skipped: boolean): void {
    this.tugs = TUG_COUNT;
    if (this.skipBtn) this.skipBtn.hidden = true;
    if (skipped) this.say(this.miniInit.spec.howToPlay);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.gfx) return;
    const dt = Math.min(Math.max(0, deltaMs), MAX_STEP_MS);
    // Before the guard below, so the last tug in 3D still dies away after the win.
    this.msSinceTug += dt;
    if (this.ended || this.isFinished) {
      this.sendStage();
      return;
    }
    if (this.hintOpen) {
      // Held, but still drawn, so a tug shake in flight dies away.
      this.sendStage();
      this.draw();
      return;
    }
    this.elapsed += dt;
    if (this.opening) {
      this.sendStage();
      this.draw();
      return;
    }
    this.state = stepString(this.state, this.steer(), dt, this.difficulty);

    while (
      this.reachedCount < this.beads.length &&
      this.state.progress >= (this.positions[this.reachedCount] ?? 1)
    ) {
      const bead = this.beads[this.reachedCount];
      const label = beadLabel(this.reachedCount, this.beads);
      const text = bead ? beadText(bead) : '';
      this.say(label && bead ? `${label}. ${bead.friend ? bead.title : text}` : text);
      this.game.events.emit(SOUND_CUE_EVENT, stringNoteId(this.reachedCount));
      this.reachedCount += 1;
      this.showCount();
      this.restartTug();
    }
    this.sendStage();
    this.draw();

    if (isStringEnd(this.state)) {
      this.ended = true;
      winSparkle(this, this.tachyonX(), this.tachyonY(), this.reduced);
      this.win();
    }
  }

  protected override releaseHeldInput(): void {
    this.keys.up = this.keys.down = false;
    // A pointer that comes up while blurred sends no pointerup: drop the drag too.
    this.pointerY = null;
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
    return (
      stringY(this.tachyonX(), this.elapsed, this.reduced) - this.state.offset * STEER_RANGE_PX
    );
  }

  /** String height at x with the tug shake added. */
  private bend(x: number, shake: number): number {
    return stringY(x, this.elapsed, this.reduced) + shake * Math.sin(x / 40 + this.elapsed / 40);
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    // Glowing string: a wide dim line under a thin bright one. Steady, no flashing.
    // A tug shakes it (a tween value); under reduced motion it only gets a static highlight.
    const shake = this.reduced ? 0 : this.tugFx.k * TUG_SHAKE_PX;
    const lit = this.reduced && this.tugs > 0 && this.opening;
    const hc = this.highContrast;
    for (const [width, alpha] of [
      [10, 0.25],
      [3, 0.9],
    ] as const) {
      const bright = width === 3 && hc;
      g.lineStyle(lit ? width + 4 : width, lit || bright ? 0xffffff : 0x88ddff, bright ? 1 : alpha);
      g.beginPath();
      g.moveTo(X0, this.bend(X0, shake));
      for (let x = X0 + 20; x <= X1; x += 20) g.lineTo(x, this.bend(x, shake));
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
        if (hc) {
          g.lineStyle(3, 0xffffff, 1);
          g.strokeCircle(x, y, 7);
        }
        g.fillStyle(0x8a8aa8, 1);
        g.fillCircle(x, y, 7);
      }
    });
    g.fillStyle(0x66aaff, 1);
    g.fillCircle(this.tachyonX(), this.tachyonY(), 14);
    // High contrast: a black empty track with a 2 px white outline, so the mint fill stands out.
    g.fillStyle(hc ? 0x000000 : 0xffffff, hc ? 1 : 0.2);
    g.fillRect(X0, 16, X1 - X0, 8);
    if (hc) {
      g.lineStyle(2, 0xffffff, 1);
      g.strokeRect(X0, 16, X1 - X0, 8);
    }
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
    const tapTug = (): void => this.tug();
    this.input.on('pointerdown', tapTug);
    this.input.on('pointerdown', down);
    this.input.on('pointermove', move);
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);

    const kb = this.input.keyboard;
    const handlers: [string, (e?: KeyboardEvent) => void][] = [];
    for (const [name, k] of [
      ['UP', 'up'],
      ['DOWN', 'down'],
    ] as const) {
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
    // Ignore held keys, and keys aimed at the Skip button or a text field.
    const usable = (e?: KeyboardEvent): boolean => {
      if (e?.repeat) return false;
      const tag = (e?.target as { tagName?: string } | null | undefined)?.tagName?.toUpperCase();
      return tag !== 'BUTTON' && tag !== 'INPUT' && tag !== 'TEXTAREA';
    };
    const skipKey = (e?: KeyboardEvent): void => {
      if (usable(e)) this.skipTugs();
    };
    const tugKey = (e?: KeyboardEvent): void => {
      if (usable(e)) this.tug();
    };
    for (const name of this.tugKeys) {
      kb?.on(`keydown-${name}`, tugKey);
      handlers.push([`keydown-${name}`, tugKey]);
    }
    kb?.on('keydown-S', skipKey);
    handlers.push(['keydown-S', skipKey]);
    this.onTeardown(() => {
      this.input.off('pointerdown', tapTug);
      this.input.off('pointerdown', down);
      this.input.off('pointermove', move);
      this.input.off('pointerup', up);
      this.input.off('pointerupoutside', up);
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
      this.keys.up = this.keys.down = false;
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.msg = null;
      this.gameArea = null;
      this.count = null;
      this.skipBtn = null;
      this.tweens.killTweensOf(this.tugFx);
    });
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-string-ui', '');
    introLine(this.miniInit.spec, root);
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.375)} sans-serif;pointer-events:none;`;
    const count = document.createElement('p');
    count.setAttribute('data-string-count', '');
    count.style.cssText = 'margin:0 auto 4px;';
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto;max-width:640px;';
    // The spec's how-to-play line: static text, no aria-live, removed with the overlay.
    const how = document.createElement('p');
    how.setAttribute('data-string-howto', '');
    how.textContent = this.miniInit.spec.howToPlay;
    how.style.cssText = 'margin:0 auto 4px;max-width:640px;';
    const skip = document.createElement('button');
    skip.type = 'button';
    // aria-label keeps the accessible name the plain label; the visible "S Skip the tugs" is aria-hidden.
    skip.setAttribute('aria-label', TUG_SKIP_LABEL);
    skip.setAttribute('aria-keyshortcuts', 'S');
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.textContent = stringSkipVisibleLine(TUG_SKIP_LABEL);
    skip.append(visible);
    skip.style.cssText = 'pointer-events:auto;margin:6px auto 0;min-height:44px;min-width:44px;';
    skip.addEventListener('click', () => this.skipTugs());
    this.skipBtn = skip;
    root.append(count, how, msg, skip);
    this.mountOverlay(root);
    this.msg = msg;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute(
      'aria-label',
      'String game. Press Space or Enter twice to tug the string, then hold the up or down arrow, or drag, to steer. S skips the tugs.',
    );
    root.focus();
    this.gameArea = root;
    this.count = count;
  }

  private showCount(): void {
    if (this.count) this.count.textContent = beadCountText(this.reachedCount, this.beads.length);
  }

  /** The base class already updated miniInit; redraw now so sway stops or resumes at once. */
  protected override onReducedMotionChange(on: boolean): void {
    this.stage?.setReducedMotion(on);
    if (!this.ended && !this.isFinished) this.draw();
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }
}
