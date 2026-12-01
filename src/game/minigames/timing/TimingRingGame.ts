import Phaser from 'phaser';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import {
  FAR_PHASE,
  ORBIT_MS,
  TAPS_TO_ESCAPE,
  hintFor,
  isOnTime,
  newTiming,
  tap,
  type TimingState,
} from '../../../core/timingRing';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';

export const TIMING_SCENE_KEY = 'minigame-timing';

const CENTRE = { x: 640, y: 360 };
const RX = 300;
const RY = 150;

/** Point on the oval at a phase; the far point (phase 0.5) is the right-hand end. */
function ovalPoint(phase: number): { x: number; y: number } {
  const a = (phase - FAR_PHASE) * Math.PI * 2;
  return { x: CENTRE.x + RX * Math.cos(a), y: CENTRE.y + RY * Math.sin(a) };
}

export class TimingRingGame extends MiniGameScene {
  private state: TimingState = newTiming();
  private startedAt = 0;
  private tachyon: Phaser.GameObjects.Arc | null = null;
  private ring: Phaser.GameObjects.Arc | null = null;
  private msg: HTMLElement | null = null;
  private retryBtn: HTMLButtonElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;

  constructor() {
    super(TIMING_SCENE_KEY);
  }

  init(data: MiniGameSceneData): void {
    super.init(data);
    this.state = newTiming(data.init.difficulty);
    this.startedAt = 0;
  }

  protected build(): void {
    const g = this.add.graphics();
    g.lineStyle(2, 0x8888aa, 0.6).strokeEllipse(CENTRE.x, CENTRE.y, RX * 2, RY * 2);
    this.add.circle(CENTRE.x, CENTRE.y, 36, 0x000000).setStrokeStyle(3, 0x6644aa);
    const far = ovalPoint(FAR_PHASE);
    this.ring = this.add.circle(far.x, far.y, this.ringRadius()).setStrokeStyle(3, 0x66ddff);
    this.tachyon = this.add.circle(0, 0, 12, 0xffffff);
    this.startedAt = this.time.now;

    const zone = this.add
      .zone(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, DESIGN_WIDTH, DESIGN_HEIGHT)
      .setInteractive();
    zone.on('pointerdown', this.onTap, this);
    const onSpace = (): void => this.onTap();
    this.input.keyboard?.on('keydown-SPACE', onSpace);
    this.onTeardown(() => {
      zone.off('pointerdown', this.onTap, this);
      this.input.keyboard?.off('keydown-SPACE', onSpace);
    });

    this.buildDom();
    this.say(this.miniInit.spec.howToPlay);
    this.placeTachyon();
  }

  update(): void {
    if (!this.isFinished) this.placeTachyon();
  }

  private elapsed(): number {
    return this.time.now - this.startedAt;
  }

  private ringRadius(): number {
    return Math.max(14, this.state.windowMs / 8);
  }

  private placeTachyon(): void {
    if (!this.tachyon) return;
    const p = ovalPoint((this.elapsed() / ORBIT_MS) % 1);
    this.tachyon.setPosition(p.x, p.y);
  }

  private onTap(): void {
    if (this.isFinished || this.state.status === 'escaped') return;
    const t = this.elapsed();
    const hit = isOnTime(this.state, t);
    const missHint = hintFor(this.state, t);
    this.state = tap(this.state, t, this.miniInit.difficulty);
    this.ring?.setRadius(this.ringRadius());
    if (this.state.status === 'escaped') {
      this.flash();
      this.say('You broke free of the black hole!');
      this.setButtons(false, false);
      this.win();
      return;
    }
    if (hit) {
      this.say(`On time! ${this.state.onTime} of ${TAPS_TO_ESCAPE}. The ring gets smaller.`);
      return;
    }
    const skip = this.fail();
    this.say(`${missHint} Keep going, or tap "Try again" to start over.`);
    this.setButtons(true, skip);
  }

  protected resetAttempt(): void {
    this.state = newTiming(this.miniInit.difficulty);
    this.startedAt = this.time.now;
    this.ring?.setRadius(this.ringRadius());
    this.setButtons(false, this.skipAvailable);
    this.say(this.miniInit.spec.howToPlay);
  }

  /** A soft fade, never a hard flash; with reduced motion the change is instant. */
  private flash(): void {
    if (!this.ring) return;
    if (this.miniInit.reducedMotion) {
      this.ring.setAlpha(0.4);
      return;
    }
    this.tweens.add({ targets: this.ring, alpha: 0.2, duration: 900 });
  }

  private buildDom(): void {
    const parent = this.game.canvas.parentElement ?? document.body;
    const root = this.trackDom(document.createElement('div'));
    root.setAttribute('data-timing-ui', '');
    root.style.cssText =
      'position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:20px sans-serif;pointer-events:none;';
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 8px;max-width:640px;';
    const mk = (label: string, fn: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.hidden = true;
      b.style.cssText = 'font:inherit;margin:0 6px;padding:10px 18px;pointer-events:auto;';
      b.addEventListener('click', fn);
      return b;
    };
    const hint = document.createElement('p');
    hint.textContent = this.miniInit.spec.hint;
    hint.style.cssText = 'margin:0 auto 8px;max-width:640px;font-size:16px;opacity:0.85;';
    this.retryBtn = mk('Try again', () => this.retry());
    this.skipBtn = mk('Skip', () => this.skip());
    root.append(msg, hint, this.retryBtn, this.skipBtn);
    parent.append(root);
    this.msg = msg;
    this.onTeardown(() => {
      this.msg = this.retryBtn = this.skipBtn = null;
      this.tachyon = this.ring = null;
    });
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }

  private setButtons(showRetry: boolean, showSkip: boolean): void {
    if (this.retryBtn) this.retryBtn.hidden = !showRetry;
    if (this.skipBtn) this.skipBtn.hidden = !showSkip;
  }
}
