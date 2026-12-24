import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { progressNoteId } from '../../../core/audio/progressNotes';
import {
  DODGE_PLAY_H,
  DODGE_PLAY_W,
  PLAYER_RADIUS,
  RANGE_RADIUS,
  circlesOverlap,
  configFor,
  hazardGone,
  hintFor,
  inRange,
  keyTarget,
  leaderPos,
  moveHazard,
  moveToward,
  newDodge,
  progressFraction,
  progressStep,
  progressText,
  spawnGapMs,
  spawnHazard,
  stepDodge,
  variantFor,
  type DodgeConfig,
  type DodgeState,
  type Hazard,
  type Vec,
} from '../../../core/dodge';
import { mulberry32 } from '../../../core/rng';
import { MiniGameScene } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { drawCastGlyph } from '../castGlyph';

export const DODGE_SCENE_KEY = 'minigame-dodge';

const PLAYER_SPEED = 420;
const STAR_COUNT = 60;
/** One rising note on passing each of these fractions of the way. */
const NOTE_AT = [0.25, 0.5, 0.75] as const;
/** Range ring line widths: thick when in range, thin when out (a shape cue, not only colour). */
export const RING_NEAR_W = 6;
export const RING_FAR_W = 2;
/** Halo on the slowed player. */
export const HALO_W = 3;
export const HALO_GAP = 6;
/** High contrast: white outlines at least this wide, and nothing translucent. */
export const HC_OUTLINE_W = 3;

interface Star {
  x: number;
  y: number;
  s: number;
}

/**
 * Dodge family: ch01 'ch01.game' (keep Girl Tachyon in range) and ch11 'ch11.game'
 * (dodge the receding star's pull). Drag/touch or arrow keys steer. Hits only slow progress.
 */
export class DodgeGame extends MiniGameScene {
  private cfg!: DodgeConfig;
  private state: DodgeState = newDodge();
  private player: Vec = { x: 200, y: DODGE_PLAY_H / 2 };
  private hazards: Hazard[] = [];
  private stars: Star[] = [];
  private rng: () => number = mulberry32(1);
  /** Stars have their own rng so a mid-game toggle never shifts obstacle spawns. */
  private starRng: () => number = mulberry32(1);
  private spawnIn = 0;
  private elapsed = 0;
  private target: Vec | null = null;
  private dragging = false;
  private ended = false;
  /** html[data-high-contrast="true"], read at create. */
  private highContrast = false;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private msg: HTMLElement | null = null;
  private progressEl: HTMLElement | null = null;
  /** The 10% step last written to the DOM line, so it is rewritten only when it changes. */
  private shownStep = -1;
  /** Progress notes played this attempt: also the index of the next one. */
  private notesPlayed = 0;
  private readonly keys = { left: false, right: false, up: false, down: false };

  constructor() {
    super(DODGE_SCENE_KEY);
  }

  private get reduced(): boolean {
    return this.miniInit.reducedMotion;
  }

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.resetAttempt();
  }

  protected resetAttempt(): void {
    // Re-read the difficulty: "Try it easier" switches it between attempts.
    this.cfg = configFor(variantFor(this.miniInit.spec.id), this.miniInit.difficulty);
    this.rng = mulberry32(this.miniInit.seed + this.failedAttempts);
    this.state = newDodge();
    this.player = { x: 200, y: DODGE_PLAY_H / 2 };
    this.hazards = [];
    this.spawnIn = 800;
    this.elapsed = 0;
    this.releaseHeldInput();
    this.ended = false;
    this.notesPlayed = 0;
    this.starRng = mulberry32(this.miniInit.seed + this.failedAttempts + 7919);
    this.stars = [];
    this.setStarCount(this.starTarget());
    this.say(this.miniInit.spec.howToPlay);
    this.showProgress();
  }

  private starTarget(): number {
    return this.reduced ? Math.floor(STAR_COUNT / 4) : STAR_COUNT;
  }

  /** Trim from the end, or grow with the star rng, so the field changes at once. */
  private setStarCount(count: number): void {
    if (this.stars.length > count) this.stars.length = count;
    while (this.stars.length < count) {
      this.stars.push({
        x: this.starRng() * DODGE_PLAY_W,
        y: this.starRng() * DODGE_PLAY_H,
        s: 0.5 + this.starRng() * 1.5,
      });
    }
  }

  protected override releaseHeldInput(): void {
    this.keys.left = this.keys.right = this.keys.up = this.keys.down = false;
    // A pointer that comes up while blurred sends no pointerup: drop the drag too.
    this.dragging = false;
    this.target = null;
  }

  protected override onReducedMotionChange(on: boolean): void {
    this.setStarCount(on ? Math.floor(STAR_COUNT / 4) : STAR_COUNT);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.gfx || this.ended || this.isFinished || this.hintOpen) return;
    const dt = Math.min(deltaMs, 50);
    this.elapsed += dt;
    const slowMotion = this.reduced;

    // Steering: arrow keys win while held, otherwise follow the finger/pointer.
    const dx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const dy = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
    const aim = dx !== 0 || dy !== 0 ? keyTarget(this.player, dx, dy) : this.target;
    const speed = slowMotion ? PLAYER_SPEED * 0.7 : PLAYER_SPEED;
    if (aim) this.player = moveToward(this.player, aim, speed, dt);

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.hazards.push(spawnHazard(this.rng, slowMotion));
      this.spawnIn = spawnGapMs(this.rng, slowMotion);
    }
    this.hazards = this.hazards.map((h) => moveHazard(h, dt)).filter((h) => !hazardGone(h));

    const leader = leaderPos(this.elapsed, slowMotion);
    const hit = this.hazards.some((h) => circlesOverlap(this.player, PLAYER_RADIUS, h, h.r));
    const near = this.cfg.variant === 'star' ? true : inRange(this.player, leader);
    this.state = stepDodge(this.state, dt, { hit, inRange: near }, this.cfg);
    this.draw(leader, near, dt);
    this.showProgress();

    if (this.state.status === 'won') {
      this.ended = true;
      this.say(
        this.cfg.variant === 'star'
          ? 'You made it to the furthest star!'
          : 'You kept up with her. Well flown!',
      );
      winSparkle(this, this.player.x, this.player.y, this.reduced);
      this.win();
    } else if (this.state.status === 'tired') {
      this.ended = true;
      this.say(hintFor(this.state, this.cfg));
      this.missed();
    } else {
      // Only while still playing: the win and miss cues cover the last step.
      this.playProgressNote();
    }
  }

  private playProgressNote(): void {
    const next = NOTE_AT[this.notesPlayed];
    if (next === undefined || progressFraction(this.state, this.cfg) < next) return;
    this.game.events.emit(SOUND_CUE_EVENT, progressNoteId(this.notesPlayed));
    this.notesPlayed += 1;
  }

  private draw(leader: Vec, near: boolean, dt: number): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    // Pixels per millisecond: 0.5 and 0.15 per frame at 60 Hz, times 60 per second.
    const drift = this.reduced ? 0.009 : 0.03;
    g.fillStyle(0xffffff, 0.7);
    for (const s of this.stars) {
      s.x -= s.s * drift * dt;
      if (s.x < 0) s.x += DODGE_PLAY_W;
      g.fillRect(s.x, s.y, s.s, s.s);
    }
    const star = this.cfg.variant === 'star';
    // Leader: Girl Tachyon (ch01) or the receding star (ch11). Soft ring, no flashing.
    // In range is also a shape cue: a thick solid ring, against a thin one when out of range.
    const hc = this.highContrast;
    const ringW = near ? RING_NEAR_W : RING_FAR_W;
    g.lineStyle(hc ? Math.max(ringW, HC_OUTLINE_W) : ringW, near ? 0x66ffcc : 0xffcc66, hc ? 1 : 0.6);
    if (!star) g.strokeCircle(leader.x, leader.y, RANGE_RADIUS);
    const leaderR = star ? 30 : 16;
    if (star) {
      g.fillStyle(0xffee88, 1);
      g.fillCircle(leader.x, leader.y, leaderR);
    } else {
      // ch01: the friend to keep near is Tera.
      drawCastGlyph(g, leader.x, leader.y, leaderR, { body: 0xff88cc, eyes: 2, blush: true });
    }
    if (hc) {
      g.lineStyle(HC_OUTLINE_W, 0xffffff, 1);
      g.strokeCircle(leader.x, leader.y, leaderR);
    }
    for (const h of this.hazards) {
      g.fillStyle(0x8a8a99, 1);
      g.fillCircle(h.x, h.y, h.r);
      if (hc) {
        g.lineStyle(HC_OUTLINE_W, 0xffffff, 1);
        g.strokeCircle(h.x, h.y, h.r);
      }
    }
    if (star) {
      g.fillStyle(0x66aaff, this.state.slowLeftMs > 0 && !hc ? 0.5 : 1);
      g.fillCircle(this.player.x, this.player.y, PLAYER_RADIUS);
    } else {
      // ch01: the ship is Tachyon. The white halo below is the slowed cue.
      drawCastGlyph(g, this.player.x, this.player.y, PLAYER_RADIUS, { body: 0xf4f32d, eyes: 1 });
    }
    if (hc) {
      g.lineStyle(HC_OUTLINE_W, 0xffffff, 1);
      g.strokeCircle(this.player.x, this.player.y, PLAYER_RADIUS);
    }
    if (this.state.slowLeftMs > 0) {
      // Slowed after a hit: a static white halo, so the fade is not the only cue.
      g.lineStyle(HALO_W, 0xffffff, 1);
      g.strokeCircle(this.player.x, this.player.y, PLAYER_RADIUS + HALO_GAP);
    }
    // Progress bar along the top.
    g.fillStyle(0xffffff, 0.2);
    g.fillRect(240, 16, 800, 8);
    g.fillStyle(0x66ffcc, 1);
    g.fillRect(240, 16, 800 * progressFraction(this.state, this.cfg), 8);
  }

  private bindInput(): void {
    const toWorld = (p: Phaser.Input.Pointer): Vec => ({ x: p.worldX, y: p.worldY });
    const down = (p: Phaser.Input.Pointer): void => {
      this.dragging = true;
      this.target = toWorld(p);
    };
    const move = (p: Phaser.Input.Pointer): void => {
      if (this.dragging) this.target = toWorld(p);
    };
    const up = (): void => {
      this.dragging = false;
      this.target = null;
    };
    this.input.on('pointerdown', down);
    this.input.on('pointermove', move);
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);

    const kb = this.input.keyboard;
    const map: [string, keyof DodgeGame['keys']][] = [
      ['LEFT', 'left'],
      ['RIGHT', 'right'],
      ['UP', 'up'],
      ['DOWN', 'down'],
    ];
    const handlers: [string, () => void][] = [];
    for (const [name, k] of map) {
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
      this.gfx?.destroy();
      this.gfx = null;
      this.msg = null;
      this.progressEl = null;
    });
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-dodge-ui', '');
    root.style.cssText =
      `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const progress = document.createElement('p');
    progress.setAttribute('data-dodge-progress', '');
    progress.style.cssText = 'margin:0 auto 4px;max-width:640px;font-weight:bold;';
    introLine(this.miniInit.spec, root);
    root.append(progress);
    this.progressEl = progress;
    this.shownStep = -1;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 8px;max-width:640px;';
    root.append(msg);
    this.mountOverlay(root);
    this.msg = msg;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Dodge game. Steer with the arrow keys or by dragging.');
    root.focus();
  }

  /** Writes the DOM line only when the 10% step changes, never every frame. */
  private showProgress(): void {
    if (!this.progressEl) return;
    const f = progressFraction(this.state, this.cfg);
    const step = progressStep(f);
    if (step === this.shownStep) return;
    this.shownStep = step;
    this.progressEl.textContent = progressText(f);
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }
}
