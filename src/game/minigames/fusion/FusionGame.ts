import Phaser from 'phaser';
import { mulberry32, randomTilt } from '../../../core/rng';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import {
  TRAVEL_MS,
  canSkip,
  hintFor,
  launch,
  newFusion,
  resultFor,
  retry,
  type FusionState,
  type HydrogenId,
} from '../../../core/fusion';
import type { MiniGameInit, MiniGameResult } from '../../../story/types';
import { IMAGES } from '../../assets';
import { Hydrogen } from '../../actors/Hydrogen';
import { createStageFrame, type StageFrame } from '../../ui/stageFrame';

export const FUSION_SCENE_KEY = 'minigame-fusion';

/** Scene event carrying the one MiniGameResult. */
export const MINIGAME_FINISH_EVENT = 'minigame-finish';

export interface FusionSceneData {
  readonly init?: MiniGameInit;
  /** Optional direct callback; the Director may use this or the scene event. */
  readonly onFinish?: (result: MiniGameResult) => void;
}

/** Used when the scene is opened on its own (?scene=fusion). */
const STANDALONE_INIT: MiniGameInit = {
  chapterId: 'ch02-lost-and-alone',
  spec: {
    id: 'fusion',
    family: 'tap-sync',
    mission: 'Help Harry and Helen fuse',
    howToPlay:
      'Tap Harry (top) and Helen (left) so they reach the middle together. Harry is slower, so tap him first.',
    hint: 'Tap Harry first, then Helen a moment later.',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

const CENTRE = { x: DESIGN_WIDTH / 2, y: DESIGN_HEIGHT / 2 };
const HARRY_START = { x: DESIGN_WIDTH / 2, y: 90 };
const HELEN_START = { x: 120, y: 360 };

export class FusionGame extends Phaser.Scene {
  private data0: FusionSceneData = {};
  private init0: MiniGameInit = STANDALONE_INIT;
  private state: FusionState = newFusion();
  private actors: Record<HydrogenId, Hydrogen> | null = null;
  private arrived = 0;
  private finished = false;
  private revealTimer: Phaser.Time.TimerEvent | null = null;
  private dom: HTMLElement | null = null;
  private frame: StageFrame | null = null;
  private msg: HTMLElement | null = null;
  private retryBtn: HTMLButtonElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;
  private readonly keyHandlers: [string, () => void][] = [];

  constructor() {
    super(FUSION_SCENE_KEY);
  }

  init(data?: FusionSceneData): void {
    this.data0 = data ?? {};
    this.init0 = this.data0.init ?? STANDALONE_INIT;
    this.state = newFusion(this.init0.difficulty);
    this.arrived = 0;
    this.finished = false;
    this.actors = null;
    // Registered here, not in create(), so a scene that stops early still tears down.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);
  }

  preload(): void {
    // Normally Preload has loaded these; standalone runs load them here.
    if (!this.textures.exists('redBall')) this.load.image('redBall', IMAGES.redBall);
    if (!this.textures.exists('blueBall')) this.load.image('blueBall', IMAGES.blueBall);
    if (!this.textures.exists('particle')) this.load.image('particle', IMAGES.particle);
  }

  create(): void {
    const rng = mulberry32(this.init0.seed);
    const reduced = this.init0.reducedMotion;
    const make = (id: HydrogenId, start: { x: number; y: number }): Hydrogen =>
      new Hydrogen(this, start, CENTRE, randomTilt(rng), TRAVEL_MS[id], reduced, () =>
        this.tap(id),
      );
    this.actors = { harry: make('harry', HARRY_START), helen: make('helen', HELEN_START) };

    this.buildDom();
    this.say(this.init0.spec.howToPlay);

    // Keyboard fallback: H for Harry, L for Helen.
    this.bindKey('keydown-H', () => this.tap('harry'));
    this.bindKey('keydown-L', () => this.tap('helen'));
  }

  update(time: number): void {
    this.actors?.harry.syncOrbit(time);
    this.actors?.helen.syncOrbit(time);
  }

  private tap(id: HydrogenId): void {
    if (this.finished || !this.actors || this.state.status !== 'aiming') return;
    const next = launch(this.state, id, this.time.now);
    if (next === this.state) return;
    this.state = next;
    this.actors[id].launch(() => this.arrive());
    if (next.status !== 'aiming') {
      // Both are on their way; reveal the outcome when the slower one lands.
      const { harry, helen } = next.launches;
      const last = Math.max((harry ?? 0) + TRAVEL_MS.harry, (helen ?? 0) + TRAVEL_MS.helen);
      this.revealTimer = this.time.delayedCall(Math.max(0, last - this.time.now) + 30, () =>
        this.reveal(),
      );
    }
  }

  private arrive(): void {
    this.arrived += 1;
  }

  private reveal(): void {
    this.revealTimer = null;
    if (!this.actors) return;
    if (this.state.status === 'won') {
      this.burst();
      this.actors.harry.setHidden(true);
      this.actors.helen.setHidden(true);
      this.say('Fusion! Harry and Helen made helium and a burst of energy.');
      this.report(resultFor(this.state, this.init0, false));
      return;
    }
    // Miss: gentle, no penalty. They drift back and the child may retry.
    this.say(`${hintFor(this.state)} Tap "Try again" when you are ready.`);
    this.setButtons(true, canSkip(this.state));
  }

  private onRetry(): void {
    if (this.finished || !this.actors || this.state.status !== 'missed') return;
    this.state = retry(this.state);
    this.arrived = 0;
    this.actors.harry.reset();
    this.actors.helen.reset();
    this.setButtons(false, false);
    this.say(this.init0.spec.howToPlay);
  }

  private onSkip(): void {
    this.report(resultFor(this.state, this.init0, true));
  }

  private report(result: MiniGameResult | null): void {
    if (!result || this.finished) return;
    this.finished = true;
    this.setButtons(false, false);
    this.data0.onFinish?.(result);
    this.events.emit(MINIGAME_FINISH_EVENT, result);
  }

  /** Radial sparks. With reduced motion: a single soft fade, no travel. */
  private burst(): void {
    const reduced = this.init0.reducedMotion;
    const count = reduced ? 1 : 14;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const spark = this.add
        .image(CENTRE.x, CENTRE.y, 'particle')
        .setScale(reduced ? 3 : 0.6)
        .setDepth(10);
      this.tweens.add({
        targets: spark,
        x: CENTRE.x + (reduced ? 0 : Math.cos(a) * 160),
        y: CENTRE.y + (reduced ? 0 : Math.sin(a) * 160),
        alpha: 0,
        duration: reduced ? 900 : 700,
        onComplete: () => spark.destroy(),
      });
    }
  }

  private bindKey(event: string, fn: () => void): void {
    this.input.keyboard?.on(event, fn);
    this.keyHandlers.push([event, fn]);
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-fusion-ui', '');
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
    this.retryBtn = mk('Try again', () => this.onRetry());
    this.skipBtn = mk('Skip', () => this.onSkip());
    root.append(msg, this.retryBtn, this.skipBtn);
    this.frame = createStageFrame(document, this.game.canvas, this.game.scale, window);
    this.frame.el.append(root);
    root.style.pointerEvents = 'none';
    this.dom = root;
    this.msg = msg;
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }

  private setButtons(showRetry: boolean, showSkip: boolean): void {
    if (this.retryBtn) this.retryBtn.hidden = !showRetry;
    if (this.skipBtn) this.skipBtn.hidden = !showSkip;
  }

  private readonly onShutdown = (): void => {
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);
    this.teardown();
  };

  private teardown(): void {
    this.events.off(MINIGAME_FINISH_EVENT);
    for (const [event, fn] of this.keyHandlers) this.input.keyboard?.off(event, fn);
    this.keyHandlers.length = 0;
    this.revealTimer?.remove();
    this.revealTimer = null;
    this.actors?.harry.destroy();
    this.actors?.helen.destroy();
    this.actors = null;
    this.tweens.killAll();
    this.dom?.remove();
    this.frame?.destroy();
    this.frame = null;
    this.dom = this.msg = null;
    this.retryBtn = this.skipBtn = null;
  }
}
