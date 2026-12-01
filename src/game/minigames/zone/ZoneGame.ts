import Phaser from 'phaser';
import {
  configFor,
  newZone,
  nudge,
  progressFraction,
  retryZone,
  setTarget,
  step,
  zoneHint,
  type ZoneState,
} from '../../../core/zone';
import { MiniGameScene } from '../MiniGameScene';

export const ZONE_SCENE_KEY = 'minigame-zone';

const LEFT = 200; // planet x at position 0 (next to the star)
const RIGHT = 1180; // planet x at position 1 (far, cold)
const Y = 360;
const KEY_MOVE_SPEED = 0.6; // target units per second while a key is held

const toPx = (x: number): number => LEFT + x * (RIGHT - LEFT);
const toPos = (px: number): number => (px - LEFT) / (RIGHT - LEFT);

/**
 * 'zone-hold' mini-game. ch05: steer a planet (pointer, touch, arrow keys) and hold it
 * in the Goldilocks band. ch07: Tachyon gives momentum nudges (tap or press a side,
 * or Left/Right keys) that push Earth toward the band. Behaviour comes from
 * init.chapterId. No game over: a timeout offers "Try again", and Skip appears after 2.
 */
export class ZoneGame extends MiniGameScene {
  private state!: ZoneState;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private msg: HTMLElement | null = null;
  private retryBtn: HTMLButtonElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;
  private hintBtn: HTMLButtonElement | null = null;
  private keys: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasInBand = false;

  constructor() {
    super(ZONE_SCENE_KEY);
  }

  protected build(): void {
    this.state = newZone(configFor(this.miniInit));
    this.gfx = this.add.graphics();
    this.keys = this.input.keyboard?.createCursorKeys() ?? null;
    this.buildDom();
    this.say(this.miniInit.spec.howToPlay);

    const onDown = (p: Phaser.Input.Pointer): void => this.pointer(p, true);
    const onMove = (p: Phaser.Input.Pointer): void => {
      if (p.isDown) this.pointer(p, false);
    };
    this.input.on('pointerdown', onDown);
    this.input.on('pointermove', onMove);
    const onKey = (event: KeyboardEvent): void => {
      if (this.state.config.mode !== 'nudge') return;
      if (event.key === 'ArrowLeft') this.apply(nudge(this.state, -1));
      else if (event.key === 'ArrowRight') this.apply(nudge(this.state, 1));
    };
    this.input.keyboard?.on('keydown', onKey);
    this.onTeardown(() => {
      this.input.off('pointerdown', onDown);
      this.input.off('pointermove', onMove);
      this.input.keyboard?.off('keydown', onKey);
      this.keys = null;
      this.gfx?.destroy();
      this.gfx = null;
      this.msg = this.retryBtn = this.skipBtn = this.hintBtn = null;
    });
    this.draw();
  }

  protected resetAttempt(): void {
    this.state = retryZone(this.state);
    this.wasInBand = false;
    this.setButtons(false);
    this.say(this.miniInit.spec.howToPlay);
  }

  update(_time: number, delta: number): void {
    if (!this.state || this.isFinished) return;
    if (this.state.status === 'playing') {
      const dt = Math.min(delta, 100) / 1000;
      if (this.state.config.mode === 'move' && this.keys) {
        const dir = (this.keys.right.isDown ? 1 : 0) - (this.keys.left.isDown ? 1 : 0);
        if (dir !== 0)
          this.state = setTarget(this.state, this.state.target + dir * KEY_MOVE_SPEED * dt);
      }
      this.state = step(this.state, dt);
      this.announce();
      if (this.state.status === 'won') {
        this.say('The planet stayed in the just-right zone. Liquid water is possible here!');
        this.win();
      } else if (this.state.status === 'timeout') {
        const showSkip = this.fail();
        this.say(`Not this time, and that is fine. ${zoneHint(this.state)}`);
        this.setButtons(true, showSkip);
      }
    }
    this.draw();
  }

  private pointer(p: Phaser.Input.Pointer, fresh: boolean): void {
    if (this.isFinished || this.state.status !== 'playing') return;
    if (this.state.config.mode === 'move') {
      this.state = setTarget(this.state, toPos(p.x));
    } else if (fresh) {
      // Tap on the side of Earth you want it pushed toward; farther tap = harder nudge.
      this.apply(nudge(this.state, (p.x - toPx(this.state.x)) / 300));
    }
  }

  private apply(next: ZoneState): void {
    this.state = next;
  }

  /** Politely announce band entry/exit (aria-live), not every frame. */
  private announce(): void {
    const inside =
      this.state.x >= this.state.config.bandLo && this.state.x <= this.state.config.bandHi;
    if (inside !== this.wasInBand) {
      this.wasInBand = inside;
      this.say(zoneHint(this.state));
    }
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    const c = this.state.config;
    g.clear();
    g.fillStyle(0x111133, 1).fillRect(0, 0, 1280, 720);
    // Band, star, planet, progress bar. Static shapes: nothing flashes or pulses.
    g.fillStyle(0x2e8b57, 0.45).fillRect(
      toPx(c.bandLo),
      Y - 140,
      toPx(c.bandHi) - toPx(c.bandLo),
      280,
    );
    g.fillStyle(0xffb300, 1).fillCircle(LEFT - 90, Y, 70);
    g.fillStyle(0x3a7bd5, 1).fillCircle(toPx(this.state.x), Y, 28);
    g.fillStyle(0xffffff, 0.2).fillRect(440, 600, 400, 16);
    g.fillStyle(0x7fdc7f, 1).fillRect(440, 600, 400 * progressFraction(this.state), 16);
  }

  private buildDom(): void {
    const parent = this.game.canvas.parentElement ?? document.body;
    const root = this.trackDom(document.createElement('div'));
    root.setAttribute('data-zone-ui', '');
    root.style.cssText =
      'position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:20px sans-serif;pointer-events:none;';
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 8px;max-width:640px;';
    const mk = (label: string, fn: () => void, hidden: boolean): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.hidden = hidden;
      b.style.cssText = 'font:inherit;margin:0 6px;padding:10px 18px;pointer-events:auto;';
      b.addEventListener('click', fn);
      return b;
    };
    this.hintBtn = mk('Hint', () => this.say(this.miniInit.spec.hint), false);
    this.retryBtn = mk('Try again', () => this.retry(), true);
    this.skipBtn = mk('Skip', () => this.skip(), true);
    root.append(msg, this.hintBtn, this.retryBtn, this.skipBtn);
    parent.append(root);
    this.msg = msg;
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }

  private setButtons(showRetry: boolean, showSkip = false): void {
    if (this.retryBtn) this.retryBtn.hidden = !showRetry;
    if (this.skipBtn) this.skipBtn.hidden = !showSkip;
  }
}
