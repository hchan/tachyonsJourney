import Phaser from 'phaser';
import {
  FIELD,
  companionAt,
  configFor,
  flightHint,
  keyboardTarget,
  newFlight,
  recedeProgress,
  shieldFraction,
  stepFlight,
  type FlightConfig,
  type FlightState,
  type Vec,
} from '../../../core/flight';
import { mulberry32 } from '../../../core/rng';
import type { MiniGameInit } from '../../../story/types';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';

export const FLIGHT_SCENE_KEY = 'minigame-flight';

/** Used when the scene is opened on its own. Ids containing "recede" use the receding-star mode. */
const STANDALONE_INIT: MiniGameInit = {
  chapterId: 'ch01-she-said-yes',
  spec: {
    id: 'flight',
    family: 'dodge',
    mission: 'Keep Girl Tachyon in range',
    howToPlay:
      'Steer with the pointer (hold your finger down on a phone) or the arrow keys or WASD. Dodge the rocks and stay inside the glowing ring.',
    hint: 'Stay close to the ring and glide between the rocks.',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

/** Dodge game: pointer or keyboard steering, scrolling hazards, range ring, receding star. */
export class FlightField extends MiniGameScene {
  private config!: FlightConfig;
  private state: FlightState = newFlight();
  private rng: () => number = mulberry32(1);
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private pointerTarget: Vec | null = null;
  private readonly keys = { left: false, right: false, up: false, down: false };
  private attemptOver = false;
  private root: HTMLElement | null = null;
  private msg: HTMLElement | null = null;
  private meter: HTMLElement | null = null;
  private retryBtn: HTMLButtonElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;

  constructor() {
    super(FLIGHT_SCENE_KEY);
  }

  init(data?: Partial<MiniGameSceneData>): void {
    super.init({ init: data?.init ?? STANDALONE_INIT, onFinish: data?.onFinish });
    this.attemptOver = false;
    this.pointerTarget = null;
    this.keys.left = this.keys.right = this.keys.up = this.keys.down = false;
  }

  protected build(): void {
    const init = this.miniInit;
    const mode = init.spec.id.includes('recede') ? 'recede' : 'range';
    // Reduced motion also means slower, gentler scrolling.
    this.config = configFor(mode, init.reducedMotion ? 'gentle' : init.difficulty);
    this.rng = mulberry32(init.seed);
    this.state = newFlight();
    this.gfx = this.add.graphics();
    this.buildDom();
    this.say(init.spec.howToPlay);
    this.bindInput();
  }

  protected resetAttempt(): void {
    this.rng = mulberry32(this.miniInit.seed + this.failedAttempts);
    this.state = newFlight();
    this.attemptOver = false;
    this.setButtons(false, false);
    this.say(this.miniInit.spec.howToPlay);
  }

  update(_time: number, delta: number): void {
    if (!this.gfx || this.isFinished) return;
    if (!this.attemptOver) {
      const dir = {
        dx: (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0),
        dy: (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0),
      };
      const target = keyboardTarget(this.state.player, dir) ?? this.pointerTarget;
      this.state = stepFlight(this.state, this.config, delta, target, this.rng);
      if (this.state.status === 'won') {
        this.attemptOver = true;
        this.say('You made it through the field. Well flown!');
        this.win();
      } else if (this.state.status === 'failed') {
        this.attemptOver = true;
        const skipNow = this.fail();
        this.say(
          `${flightHint(this.state, this.config, this.miniInit.spec.hint)} Tap "Try again" when you are ready.`,
        );
        this.setButtons(true, skipNow);
      }
    }
    this.draw();
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    const { state, config } = this;
    g.clear();
    if (config.mode === 'range') {
      const c = companionAt(state.elapsedMs);
      g.lineStyle(4, 0x66ccff, 0.8).strokeCircle(c.x, c.y, config.ringRadius);
      g.fillStyle(0xffe08a, 1).fillCircle(c.x, c.y, 14);
    } else {
      // The star recedes: it shrinks and dims as the journey goes on.
      const p = recedeProgress(state.elapsedMs, config);
      g.fillStyle(0xfff2b0, 1 - p * 0.6).fillCircle(
        FIELD.width - 140,
        FIELD.height / 2,
        60 * (1 - p * 0.85),
      );
    }
    g.fillStyle(0x8a7f78, 1);
    for (const h of state.hazards) g.fillCircle(h.x, h.y, config.hazardRadius);
    const blink = state.graceMs > 0 && Math.floor(state.graceMs / 150) % 2 === 0;
    g.fillStyle(0xffffff, blink && !this.miniInit.reducedMotion ? 0.4 : 1);
    g.fillCircle(state.player.x, state.player.y, config.playerRadius);
    if (this.meter) {
      const pct = Math.round(shieldFraction(state, config) * 100);
      this.meter.setAttribute('aria-valuenow', String(pct));
      this.meter.textContent = `Shield ${pct}%`;
    }
  }

  private bindInput(): void {
    const toField = (p: Phaser.Input.Pointer): Vec => ({ x: p.worldX, y: p.worldY });
    const onPointer = (p: Phaser.Input.Pointer): void => {
      // Mouse follows the pointer; a finger steers only while it is down.
      this.pointerTarget = p.wasTouch && !p.isDown ? null : toField(p);
    };
    const onUp = (p: Phaser.Input.Pointer): void => {
      if (p.wasTouch) this.pointerTarget = null;
    };
    this.input.on('pointermove', onPointer);
    this.input.on('pointerdown', onPointer);
    this.input.on('pointerup', onUp);

    const map: Record<string, keyof typeof this.keys> = {
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
    };
    const set =
      (down: boolean) =>
      (e: KeyboardEvent): void => {
        const k = map[e.code];
        if (k) {
          this.keys[k] = down;
          e.preventDefault();
        }
      };
    const onDown = set(true);
    const onKeyUp = set(false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onKeyUp);
    this.onTeardown(() => {
      this.input.off('pointermove', onPointer);
      this.input.off('pointerdown', onPointer);
      this.input.off('pointerup', onUp);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onKeyUp);
      this.gfx?.destroy();
      this.gfx = null;
    });
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const parent = this.game.canvas.parentElement ?? document.body;
    const root = document.createElement('div');
    root.setAttribute('data-flight-ui', '');
    root.style.cssText =
      'position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:20px sans-serif;pointer-events:none;';
    const meter = document.createElement('div');
    meter.setAttribute('role', 'meter');
    meter.setAttribute('aria-label', 'Shield');
    meter.setAttribute('aria-valuemin', '0');
    meter.setAttribute('aria-valuemax', '100');
    meter.style.cssText = 'margin:0 auto 6px;font-size:16px;';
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
    this.retryBtn = mk('Try again', () => this.retry());
    this.skipBtn = mk('Skip', () => this.skip());
    root.append(meter, msg, this.retryBtn, this.skipBtn);
    parent.append(this.trackDom(root));
    this.root = root;
    this.msg = msg;
    this.meter = meter;
    this.onTeardown(() => {
      this.root = this.msg = this.meter = null;
      this.retryBtn = this.skipBtn = null;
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
