import Phaser from 'phaser';
import { MiniGameScene } from '../MiniGameScene';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import {
  newZone,
  shoot,
  stepHold,
  stepPush,
  zoneConfig,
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

/** Chooses the mode from the spec id: ch07 pushes, everything else holds. */
export function zoneModeFor(specId: string): ZoneMode {
  return specId.startsWith('ch07') ? 'push' : 'hold';
}

/**
 * ZoneBand kit: hold a planet in the liquid-water band (steer with left/right keys or
 * the on-screen buttons), or slingshot it into the band (drag back and release).
 * A failed attempt shows a hint, Try again, and Skip once offered. No game over.
 */
export class ZoneBandGame extends MiniGameScene {
  private mode: ZoneMode = 'hold';
  private zone!: ZoneState;
  private gfx!: Phaser.GameObjects.Graphics;
  private steer = 0;
  private dragStart: number | null = null;
  private dom!: HTMLElement;
  private msg!: HTMLElement;
  private retryBtn!: HTMLButtonElement;
  private skipBtn!: HTMLButtonElement;
  private failed = false;

  constructor() {
    super(ZONE_SCENE_KEY);
  }

  protected build(): void {
    this.mode = zoneModeFor(this.miniInit.spec.id);
    this.zone = newZone(zoneConfig(this.mode, this.miniInit.difficulty));
    this.failed = false;
    this.steer = 0;
    this.dragStart = null;
    this.gfx = this.add.graphics();

    const parent = this.game.canvas.parentElement ?? document.body;
    this.dom = this.trackDom(document.createElement('div'));
    this.dom.style.cssText =
      'position:absolute;inset:0;pointer-events:none;color:#fff;font:20px sans-serif;text-align:center;padding:16px;';
    const how = document.createElement('p');
    how.textContent = this.miniInit.spec.howToPlay;
    this.msg = document.createElement('p');
    this.msg.setAttribute('role', 'status');
    this.msg.setAttribute('aria-live', 'polite');
    this.dom.append(how, this.msg);
    const bar = document.createElement('div');
    bar.style.cssText =
      'position:absolute;bottom:24px;left:0;right:0;display:flex;gap:12px;justify-content:center;pointer-events:auto;';
    const mk = (label: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'font:inherit;padding:10px 20px;';
      b.addEventListener('click', onClick);
      return b;
    };
    this.retryBtn = mk('Try again', () => this.again());
    this.skipBtn = mk('Skip', () => this.skip());
    this.retryBtn.hidden = true;
    this.skipBtn.hidden = true;
    if (this.mode === 'hold') {
      const hold = (v: number) => (b: HTMLButtonElement) => {
        b.addEventListener('pointerdown', () => (this.steer = v));
        b.addEventListener('pointerup', () => (this.steer = 0));
        b.addEventListener('pointerleave', () => (this.steer = 0));
        return b;
      };
      bar.append(
        hold(-1)(mk('Toward star', () => undefined)),
        hold(1)(mk('Away from star', () => undefined)),
      );
    } else {
      bar.append(mk('Shoot', () => this.fire(0.25)));
    }
    bar.append(this.retryBtn, this.skipBtn);
    this.dom.append(bar);
    parent.append(this.dom);

    const kb = this.input.keyboard;
    if (kb) {
      const down = (e: KeyboardEvent): void => {
        if (e.key === 'ArrowLeft') this.steer = -1;
        else if (e.key === 'ArrowRight') this.steer = 1;
        else if (e.key === ' ' && this.mode === 'push') this.fire(0.25);
      };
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
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => (this.dragStart = p.worldX));
      this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (this.dragStart === null) return;
        this.fire((p.worldX - this.dragStart) / (X1 - X0));
        this.dragStart = null;
      });
      this.onTeardown(() => this.input.off('pointerdown').off('pointerup'));
    }
    this.say(zoneHint(this.zone));
  }

  protected resetAttempt(): void {
    this.zone = newZone(this.zone.config);
    this.failed = false;
    this.retryBtn.hidden = true;
    this.skipBtn.hidden = true;
    this.say(zoneHint(this.zone));
  }

  private again(): void {
    this.retry();
  }

  /** Drag right (positive) pulls back from the target, shooting toward cold. */
  private fire(pull: number): void {
    this.zone = shoot(this.zone, -pull);
  }

  private say(text: string): void {
    if (this.msg.textContent !== text) this.msg.textContent = text;
  }

  override update(_time: number, delta: number): void {
    if (this.isFinished || this.failed) return;
    const dt = Math.min(delta, 100);
    this.zone =
      this.mode === 'hold' ? stepHold(this.zone, dt, this.steer) : stepPush(this.zone, dt);
    this.draw();
    if (this.zone.status === 'won') {
      this.say('You found the Goldilocks Zone!');
      this.win();
    } else if (this.zone.status === 'failed') {
      this.failed = true;
      const skip = this.fail();
      this.say(`${this.miniInit.spec.hint}`);
      this.retryBtn.hidden = false;
      this.skipBtn.hidden = !skip;
    } else {
      this.say(zoneHint(this.zone));
    }
  }

  private draw(): void {
    const g = this.gfx;
    const c = this.zone.config;
    g.clear();
    g.fillStyle(0xffb347, 1).fillCircle(X0 - 80, Y, 60);
    g.fillStyle(0x2a9d8f, 0.5).fillRect(
      X0 + (X1 - X0) * c.bandMin,
      Y - 80,
      (X1 - X0) * (c.bandMax - c.bandMin),
      160,
    );
    g.fillStyle(0x66ccff, 1).fillCircle(X0 + (X1 - X0) * this.zone.position, Y, 24);
    g.lineStyle(2, 0xffffff, 0.4).strokeRect(0, 0, W, H);
  }
}
