import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import { ZONE_LINES, zoneStrengthLine } from '../../../story/miniGameLines';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import {
  inBand,
  newZone,
  shoot,
  stepHold,
  stepPush,
  zoneConfig,
  zoneEdgeCue,
  zoneHint,
  type ZoneMode,
  type ZoneState,
} from '../../../core/zone';

export const ZONE_SCENE_KEY = 'minigame-zone';

const W = DESIGN_WIDTH;
const H = DESIGN_HEIGHT;
const X0 = 160;
const X1 = 1120;
const Y = 380;
const MIN_STRENGTH = 1;
const MAX_STRENGTH = 15;
const DEFAULT_STRENGTH = 5;
const ZONE_ANNOUNCE_GAP_MS = 1500;
const STEAM_CYCLE_MS = 1600;
/** Draft for the owner. */
const ROUND_NOTE_MS = 2500;
export const ROUND_TWO_TEXT = ZONE_LINES.roundTwo;

/** Chooses the mode from the spec id: ch07 pushes, everything else holds. */
export function zoneModeFor(specId: string): ZoneMode {
  return specId.startsWith('ch07') ? 'push' : 'hold';
}

/**
 * ZoneBand kit: hold a planet in the liquid-water band (steer with left/right keys or
 * the on-screen buttons), or slingshot it into the band (drag back and release).
 * A miss goes through missed(): the shared panel (hint, Retry, Skip from the 2nd miss). No game over.
 */
export class ZoneBandGame extends MiniGameScene {
  private mode: ZoneMode = 'hold';
  private zone!: ZoneState;
  private gfx!: Phaser.GameObjects.Graphics;
  private steer = 0;
  /** True when a pointer on a steer button started the steering: only then does lifting stop it. */
  private pointerSteer = false;
  private steerPointer: number | undefined;
  private dragStart: number | null = null;
  private dom!: HTMLElement;
  private firstControl: HTMLElement | null = null;
  private msg!: HTMLElement;
  /** Non-colour cue: DOM text while the planet is inside the band. */
  private zoneEl!: HTMLElement;
  private reduced = false;
  /** html[data-high-contrast="true"], read at build. */
  private highContrast = false;
  private clock = 0;
  private wasInside = false;
  /** Scene-clock time of the last "In the zone" announcement (null: none yet). */
  private announcedAt: number | null = null;
  private failed = false;
  /** Scene-clock time until which the "next hold" note stays on screen. */
  private noteUntil = 0;
  /** Shape cue last drawn for the planet's side of the band (steam puffs or ice marks). */
  private edgeCue: 'steam' | 'ice' | null = null;
  /** Keyboard shot strength in tenths (1..15); the pull is strength / 10. */
  private strength = DEFAULT_STRENGTH;
  private strengthEl: HTMLElement | null = null;
  /** Visually hidden line in the status region: the strength, only after the player changes it. */
  private heardEl: HTMLElement | null = null;

  constructor() {
    super(ZONE_SCENE_KEY);
  }

  protected build(): void {
    this.mode = zoneModeFor(this.miniInit.spec.id);
    this.zone = newZone(zoneConfig(this.mode, this.miniInit.difficulty));
    this.failed = false;
    this.noteUntil = 0;
    this.steer = 0;
    this.dragStart = null;
    this.strength = DEFAULT_STRENGTH;
    this.strengthEl = null;
    this.heardEl = null;
    this.reduced = this.miniInit.reducedMotion;
    this.clock = 0;
    this.wasInside = false;
    this.announcedAt = null;
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.gfx = this.add.graphics();

    this.dom = this.trackDom(document.createElement('div'));
    this.dom.style.cssText = `position:absolute;inset:0;pointer-events:none;color:#fff;font:${uiFont(1.25)} sans-serif;text-align:center;padding:16px;`;
    // All the text starts below the mission line; the intro, when there is one, leads.
    this.dom.style.cssText += `padding-top:${MISSION_CLEAR};`;
    // At large text the lines must still end above the bottom buttons: the intro gets wider.
    const intro = introLine(this.miniInit.spec, this.dom);
    if (intro) intro.style.maxWidth = 'max(720px, 30em)';
    const how = document.createElement('p');
    how.textContent = this.miniInit.spec.howToPlay;
    this.msg = document.createElement('p');
    this.zoneEl = document.createElement('p');
    // And the gaps close up: a paragraph's own 1em at normal text size, smaller as text grows.
    for (const p of [how, this.msg, this.zoneEl])
      p.style.margin = 'clamp(4px, calc((32px - 0.75rem) * var(--ui-scale,1)), 1em) 0';
    // One polite status region wraps both lines; the "In the zone" debounce is unchanged.
    const live = document.createElement('div');
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    // role=status is atomic by default: a strength change would re-read the hint too.
    live.setAttribute('aria-atomic', 'false');
    live.append(this.msg, this.zoneEl);
    this.dom.append(how, live);
    const bar = document.createElement('div');
    bar.style.cssText =
      'position:absolute;bottom:24px;left:0;right:0;display:flex;gap:12px;justify-content:center;pointer-events:auto;';
    const mk = (label: string, keys: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-keyshortcuts', keys);
      b.textContent = label;
      b.style.cssText = 'font:inherit;padding:10px 20px;min-height:44px;min-width:44px;';
      // A key held over from the hint's Close button must not repeat into shots.
      b.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      });
      b.addEventListener('click', onClick);
      return b;
    };
    let shootBtn: HTMLButtonElement | null = null;
    if (this.mode === 'hold') {
      const hold = (v: number) => (b: HTMLButtonElement) => {
        b.style.touchAction = 'none';
        b.addEventListener('pointerdown', (e?: PointerEvent) => {
          // A right or ctrl press opens a menu, which can swallow the release: it never steers.
          if (e?.ctrlKey || (e?.button ?? 0) > 0) return;
          this.steerPointer = e?.pointerId;
          this.startSteer(v, true);
        });
        const lift = (): void => {
          if (this.pointerSteer) this.steer = 0;
        };
        b.addEventListener('pointercancel', lift);
        b.addEventListener('pointerup', lift);
        b.addEventListener('pointerleave', lift);
        // Keyboard: hold Enter or Space on the focused button to steer.
        b.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          // Only a fresh press starts steering; it lasts until the key is let go.
          if (!e.repeat) this.startSteer(v, false);
        });
        b.addEventListener('keyup', (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') this.steer = 0;
        });
        // A mouse press moves focus to its button, blurring the other: only key steering ends here.
        b.addEventListener('blur', () => {
          if (!this.pointerSteer) this.steer = 0;
        });
        return b;
      };
      bar.append(
        hold(-1)(mk(ZONE_LINES.towardStar, 'ArrowLeft Enter Space', () => undefined)),
        hold(1)(mk(ZONE_LINES.awayFromStar, 'ArrowRight Enter Space', () => undefined)),
      );
      // A button gone from the page gets no pointerup: the window still does.
      const released = (e: PointerEvent): void => {
        if (this.pointerSteer && e.pointerId === this.steerPointer) this.steer = 0;
      };
      window.addEventListener('pointerup', released);
      window.addEventListener('pointercancel', released);
      this.onTeardown(() => {
        window.removeEventListener('pointerup', released);
        window.removeEventListener('pointercancel', released);
      });
    } else {
      this.strengthEl = document.createElement('span');
      // The readout is not a live region: the buttons reference it, so its value is exposed on
      // focus. A change is announced by a hidden line inside the game's one status region.
      this.strengthEl.setAttribute('id', 'zone-strength');
      this.strengthEl.style.cssText = 'align-self:center;';
      this.showStrength();
      this.heardEl = document.createElement('p');
      this.heardEl.style.cssText =
        'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);';
      live.append(this.heardEl);
      shootBtn = mk(ZONE_LINES.shoot, 'Enter Space', () => this.fire(this.strength / 10));
      const weaker = mk(ZONE_LINES.weaker, 'ArrowLeft ArrowDown', () =>
        this.setStrength(this.strength - 1),
      );
      const stronger = mk(ZONE_LINES.stronger, 'ArrowRight ArrowUp', () =>
        this.setStrength(this.strength + 1),
      );
      shootBtn.setAttribute('aria-describedby', 'zone-strength');
      weaker.setAttribute('aria-describedby', 'zone-strength');
      stronger.setAttribute('aria-describedby', 'zone-strength');
      bar.append(weaker, this.strengthEl, stronger, shootBtn);
    }
    this.dom.append(bar);
    this.mountOverlay(this.dom);
    // Push mode focuses Shoot, so Space shoots; hold mode focuses its first steer button.
    this.firstControl =
      this.mode === 'push' ? shootBtn : (bar.firstElementChild as HTMLElement | null);
    this.firstControl?.focus();

    const kb = this.input.keyboard;
    if (kb) {
      const down = (e: KeyboardEvent): void => this.onKeyDown(e);
      const up = (e: KeyboardEvent): void => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.steer = 0;
      };
      window.addEventListener('keydown', down);
      window.addEventListener('keyup', up);
      this.onTeardown(() => {
        window.removeEventListener('keydown', down);
        window.removeEventListener('keyup', up);
      });
    }
    if (this.mode === 'push') {
      const onDown = (p: Phaser.Input.Pointer): void => {
        // No drag starts under the hint, so letting go after it closes shoots nothing.
        if (this.hintOpen) return;
        this.dragStart = p.worldX;
      };
      const onUp = (p: Phaser.Input.Pointer): void => {
        if (this.dragStart === null) return;
        this.fire((p.worldX - this.dragStart) / (X1 - X0));
        this.dragStart = null;
      };
      this.input.on('pointerdown', onDown);
      this.input.on('pointerup', onUp);
      this.input.on('pointerupoutside', onUp);
      this.onTeardown(() =>
        this.input.off('pointerdown', onDown).off('pointerup', onUp).off('pointerupoutside', onUp),
      );
    }
    this.showZone();
    this.say(zoneHint(this.zone));
  }

  protected override releaseHeldInput(): void {
    this.steer = 0;
    this.dragStart = null;
  }

  /** Window keydown. A focused button keeps its own Enter and Space; arrows always count. */
  private onKeyDown(e: KeyboardEvent): void {
    // Not while paused or asleep, and not for keys aimed at a dialog (the pause menu).
    const sys = this.sys as Phaser.Scenes.Systems | undefined;
    if (sys && !sys.isActive()) return;
    const target = e.target as { closest?: (sel: string) => unknown } | null;
    if (target?.closest?.('[role=dialog]')) return;
    const onButton = (e.target as HTMLElement | null)?.tagName === 'BUTTON';
    const activate = e.key === ' ' || e.key === 'Enter';
    if (onButton && activate) return;
    if (this.mode === 'push') {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') this.setStrength(this.strength - 1);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') this.setStrength(this.strength + 1);
      else if (activate && !e.repeat) this.fire(this.strength / 10);
    } else if (e.key === 'ArrowLeft') this.startSteer(-1, false);
    else if (e.key === 'ArrowRight') this.startSteer(1, false);
  }

  private startSteer(v: number, byPointer: boolean): void {
    this.steer = v;
    this.pointerSteer = byPointer;
  }

  private setStrength(n: number): void {
    const next = Math.min(MAX_STRENGTH, Math.max(MIN_STRENGTH, n));
    if (next === this.strength) return;
    this.strength = next;
    this.showStrength();
    if (this.heardEl) this.heardEl.textContent = zoneStrengthLine(next, MAX_STRENGTH);
  }

  private showStrength(): void {
    if (this.strengthEl)
      this.strengthEl.textContent = zoneStrengthLine(this.strength, MAX_STRENGTH);
  }

  protected override playFocus(): HTMLElement | null {
    return this.firstControl;
  }

  protected resetAttempt(): void {
    // Space acts on the focused button: keep focus on the first control, not the Hint button.
    this.playFocus()?.focus();
    // Retry keeps the current hold (round).
    this.zone = newZone(zoneConfig(this.mode, this.miniInit.difficulty), this.zone.round);
    this.failed = false;
    this.noteUntil = 0;
    this.wasInside = false;
    this.announcedAt = null;
    this.clearHeard();
    this.clearZone();
    this.showZone();
    this.say(zoneHint(this.zone));
  }

  /** Drag right (positive) pulls back from the target, shooting toward cold. */
  private fire(pull: number): void {
    if (this.hintOpen) return;
    this.zone = shoot(this.zone, -pull);
    this.clearHeard();
  }

  private clearHeard(): void {
    if (this.heardEl) this.heardEl.textContent = '';
  }

  /** Live setting change: stop the edge-mark pulse at once (marks stay, drawn steady). */
  protected override onReducedMotionChange(on: boolean): void {
    this.reduced = on;
    if (this.gfx && this.zone) this.draw();
  }

  /** Announce only on entry, at least ZONE_ANNOUNCE_GAP_MS apart; clear on exit. */
  private showZone(): void {
    const inside = inBand(this.zone.config, this.zone.position);
    if (!inside) this.clearZone();
    else if (!this.wasInside) {
      const due =
        this.announcedAt === null || this.clock - this.announcedAt >= ZONE_ANNOUNCE_GAP_MS;
      if (due) {
        this.zoneEl.textContent = ZONE_LINES.inTheZone;
        this.announcedAt = this.clock;
      }
    }
    this.wasInside = inside;
  }

  private clearZone(): void {
    if (this.zoneEl.textContent !== '') this.zoneEl.textContent = '';
  }

  private say(text: string): void {
    if (this.msg.textContent !== text) this.msg.textContent = text;
  }

  override update(time: number, delta: number): void {
    if (this.isFinished || this.failed) return;
    if (this.hintOpen) {
      // A note still on screen keeps the time it had left.
      if (this.noteUntil > this.clock) this.noteUntil += delta;
      return;
    }
    const dt = Math.min(delta, 100);
    this.clock = time;
    const prevRound = this.zone.round;
    this.zone =
      this.mode === 'hold' ? stepHold(this.zone, dt, this.steer) : stepPush(this.zone, dt);
    if (this.zone.round !== prevRound) {
      this.draw();
      this.noteUntil = time + ROUND_NOTE_MS;
      this.say(ROUND_TWO_TEXT);
      return;
    }
    this.draw();
    this.showZone();
    if (this.zone.status === 'won') {
      this.clearZone();
      this.say(ZONE_LINES.won);
      winSparkle(this, X0 + (X1 - X0) * this.zone.position, Y, this.miniInit.reducedMotion);
      this.win();
    } else if (this.zone.status === 'failed') {
      this.failed = true;
      this.clearZone();
      this.say(zoneHint(this.zone));
      this.missed();
    } else if (time >= this.noteUntil) {
      this.say(zoneHint(this.zone));
    }
  }

  /**
   * One steam puff: it rises 24 px over STEAM_CYCLE_MS and fades to nothing at the top, so
   * the wrap back to the bottom is invisible (no flicker). Reduced motion: no lift, steady.
   */
  private steamPuff(i: number): { lift: number; alpha: number } {
    if (this.reduced) return { lift: 0, alpha: 0.8 };
    const t = (this.clock / STEAM_CYCLE_MS + i / 3) % 1;
    return { lift: t * 24, alpha: 0.8 * (1 - t) };
  }

  private draw(): void {
    const g = this.gfx;
    const c = this.zone.config;
    g.clear();
    g.fillStyle(0xffb347, 1).fillCircle(X0 - 80, Y, 60);
    const hc = this.highContrast;
    const bandX = X0 + (X1 - X0) * c.bandMin;
    const bandW = (X1 - X0) * (c.bandMax - c.bandMin);
    g.fillStyle(0x2a9d8f, hc ? 1 : 0.5).fillRect(bandX, Y - 80, bandW, 160);
    if (hc) g.lineStyle(3, 0xffffff, 1).strokeRect(bandX, Y - 80, bandW, 160);
    // Edge marks: the band reads by shape, not only by teal. They pulse unless motion is reduced.
    const a = this.reduced || hc ? 1 : 0.7 + 0.3 * Math.sin(this.clock / 400);
    const e0 = X0 + (X1 - X0) * c.bandMin;
    const e1 = X0 + (X1 - X0) * c.bandMax;
    g.lineStyle(4, 0xffffff, a);
    g.lineBetween(e0, Y - 90, e0, Y + 90);
    g.lineBetween(e1, Y - 90, e1, Y + 90);
    const px = X0 + (X1 - X0) * this.zone.position;
    this.edgeCue = zoneEdgeCue(this.zone);
    // Water-state cue by shape (static under reduced motion): steam puffs rise when hot,
    // ice crosses sit around the planet when cold.
    if (this.edgeCue === 'steam') {
      for (let i = 0; i < 3; i += 1) {
        const puff = this.steamPuff(i);
        g.fillStyle(0xffffff, puff.alpha).fillCircle(
          px - 20 + i * 20,
          Y - 40 - i * 8 - puff.lift,
          8 - i,
        );
      }
    } else if (this.edgeCue === 'ice') {
      g.lineStyle(3, 0xffffff, 1);
      for (let i = 0; i < 3; i += 1) {
        const ix = px - 24 + i * 24;
        g.lineBetween(ix - 7, Y - 44, ix + 7, Y - 30);
        g.lineBetween(ix + 7, Y - 44, ix - 7, Y - 30);
      }
    }
    g.fillStyle(0x66ccff, 1).fillCircle(px, Y, 24);
    if (this.mode === 'push') {
      // Earth-like look: fixed offsets from the planet, so land and moon travel with it.
      g.fillStyle(0x2e8b57, 1);
      g.fillCircle(px - 8, Y - 6, 8);
      g.fillCircle(px + 8, Y + 5, 7);
      g.fillCircle(px - 4, Y + 12, 5);
      g.fillStyle(0xaaaaaa, 1).fillCircle(px + 36, Y - 20, 6);
    }
    if (hc) g.lineStyle(3, 0xffffff, 1);
    else g.lineStyle(2, 0xffffff, 0.4);
    g.strokeRect(0, 0, W, H);
  }
}
