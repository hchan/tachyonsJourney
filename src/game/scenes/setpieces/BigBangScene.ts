import Phaser from 'phaser';
import {
  BIGBANG_BEATS,
  FLASH_COLOUR,
  FLASH_FADE_MS,
  canFlash,
  flashAlpha,
  screamState,
} from '../../../core/bigbangBeats';
import { timeline } from '../../../core/timeline';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { uiRootFor } from '../../ui/uiRoot';
import { SceneKey } from '../keys';

/** Emitted on the scene's own events when the set piece ends (finished or skipped). Wiring is the Director's job. */
export const BIGBANG_DONE = 'bigbang-done';
/** Optional registry boolean; falls back to the OS `prefers-reduced-motion` setting. */
export const REDUCED_MOTION_REGISTRY_KEY = 'reducedMotion';

const CAPTION_TEXT = 'THE BIG BANG';

/** End-of-set-piece fade to black. Time-based, never a cut; reduced motion gets a short plain fade. */
export const END_FADE_MS = 750;
export const END_FADE_REDUCED_MS = 300;

export function endFadeMs(reduced: boolean): number {
  return reduced ? END_FADE_REDUCED_MS : END_FADE_MS;
}

/**
 * Chapter 1 set piece. Beats come from core/bigbangBeats and are driven by elapsed
 * scene time, so frame rate never changes the pacing. The caption and skip button
 * are DOM nodes. Sound starts only once the browser has unlocked audio (a user tap).
 */
export class BigBangScene extends Phaser.Scene {
  private elapsedMs = 0;
  private finished = false;
  private reduced = false;
  private beats = timeline(BIGBANG_BEATS);
  private flashStarts: number[] = [];
  private flashOverlay?: Phaser.GameObjects.Rectangle;
  private scream?: Phaser.GameObjects.Image;
  private burst?: Phaser.GameObjects.Particles.ParticleEmitter;
  private caption?: HTMLElement;
  private skipButton?: HTMLButtonElement;
  private sounds: Phaser.Sound.BaseSound[] = [];
  /**
   * Systems captured at create time. When the Director stops this scene, Phaser can null
   * `this.cameras`, `this.sound` and friends before our SHUTDOWN handler runs (T-0275).
   */
  private refs?: {
    sound: Phaser.Sound.BaseSoundManager;
    cam: Phaser.Cameras.Scene2D.Camera;
    tweens: Phaser.Tweens.TweenManager;
    time: Phaser.Time.Clock;
  };
  private pendingAudio: (() => void)[] = [];
  private onUnlocked = (): void => {
    const queued = this.pendingAudio;
    this.pendingAudio = [];
    for (const play of queued) play();
  };

  constructor() {
    super(SceneKey.BigBang);
  }

  /** Optional callback from the Director; called once when the set piece ends. */
  private onDone: (() => void) | null = null;

  init(data?: { onDone?: () => void }): void {
    this.onDone = data?.onDone ?? null;
  }

  create(): void {
    // Scene instances are reused on restart: reset all state.
    this.elapsedMs = 0;
    this.finished = false;
    this.beats = timeline(BIGBANG_BEATS);
    this.flashStarts = [];
    this.pendingAudio = [];
    this.sounds = [];
    this.reduced = this.readReducedMotion();

    const { width, height } = this.scale;
    this.refs = { sound: this.sound, cam: this.cameras.main, tweens: this.tweens, time: this.time };
    this.cameras.main.setBackgroundColor(0x000000);
    this.flashOverlay = this.add
      .rectangle(width / 2, height / 2, width, height, FLASH_COLOUR, 0)
      .setDepth(10);
    this.scream = this.add
      .image(width / 2, height / 2, 'tachyonScreaming', 0)
      .setVisible(false)
      .setAlpha(0);

    this.sound.on(Phaser.Sound.Events.UNLOCKED, this.onUnlocked);
    this.createDom();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
  }

  update(_time: number, delta: number): void {
    if (this.finished) return;
    this.elapsedMs += delta;
    for (const beat of this.beats.advance(this.elapsedMs)) this.onBeat(beat.id);

    if (this.flashOverlay) {
      const last = Math.max(-Infinity, ...this.flashStarts);
      this.flashOverlay.setAlpha(flashAlpha(this.elapsedMs - last, this.reduced));
    }

    const state = screamState(this.elapsedMs, DESIGN_WIDTH, DESIGN_HEIGHT, this.reduced);
    if (this.scream && state.visible) {
      this.scream
        .setVisible(true)
        .setAlpha(state.alpha)
        .setDisplaySize(state.size, state.size)
        .setAngle(state.rotationDeg)
        .setFrame(state.frame);
    }
    if (state.done) this.finish();
  }

  private onBeat(id: (typeof BIGBANG_BEATS)[number]['id']): void {
    switch (id) {
      case 'bang':
        this.bang();
        break;
      case 'caption':
        if (this.caption) this.caption.style.opacity = '1';
        break;
      case 'music':
        this.playWhenUnlocked('music', { volume: 0.8 });
        break;
      case 'scream':
        this.playWhenUnlocked('tachyonScreaming', { volume: 1, rate: 0.9 });
        break;
    }
  }

  private bang(): void {
    this.playWhenUnlocked('explosion', { volume: 1 });
    if (canFlash(this.flashStarts, this.elapsedMs)) this.flashStarts.push(this.elapsedMs);
    // Particles are skipped in reduced motion: the soft overlay fade carries the moment.
    if (!this.reduced) {
      this.burst = this.add.particles(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, 'particle', {
        speed: { min: 40, max: 320 },
        lifespan: 4000,
        scale: { start: 0.6, end: 0 },
        alpha: { start: 0.9, end: 0 },
        emitting: false,
      });
      this.burst.explode(60);
    }
  }

  private playWhenUnlocked(key: string, config: Phaser.Types.Sound.SoundConfig): void {
    const play = (): void => {
      if (this.finished && key !== 'explosion') return;
      const s = this.sound.add(key, config);
      this.sounds.push(s);
      s.play();
    };
    if (this.sound.locked) this.pendingAudio.push(play);
    else play();
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    const cam = this.cameras.main;
    // Fade the camera (zoom untouched) and only then report done.
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.complete, this);
    cam.fadeOut(endFadeMs(this.reduced), 0, 0, 0);
  }

  private complete(): void {
    this.events.emit(BIGBANG_DONE);
    this.onDone?.();
  }

  private readReducedMotion(): boolean {
    const fromRegistry = this.registry.get(REDUCED_MOTION_REGISTRY_KEY) as boolean | undefined;
    if (typeof fromRegistry === 'boolean') return fromRegistry;
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  private createDom(): void {
    const parent = uiRootFor(this.game).el as unknown as HTMLElement;
    const caption = document.createElement('div');
    caption.setAttribute('role', 'status');
    caption.textContent = CAPTION_TEXT;
    Object.assign(caption.style, {
      position: 'absolute',
      left: '0',
      right: '0',
      bottom: '12%',
      textAlign: 'center',
      color: '#ffe84a',
      fontFamily: "stoneyBilly, 'Trebuchet MS', sans-serif",
      fontSize: uiFont(2.5),
      pointerEvents: 'none',
      opacity: '0',
      transition: `opacity ${FLASH_FADE_MS}ms ease-in`,
    });
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = 'Skip';
    skip.setAttribute('aria-label', 'Skip the Big Bang');
    Object.assign(skip.style, {
      position: 'absolute',
      // Top-left: the shell's fixed Menu button owns the top-right corner (T-0197).
      left: 'calc(16px * var(--ui-scale,1))',
      top: 'calc(16px * var(--ui-scale,1))',
      minWidth: HIT_CSS,
      minHeight: HIT_CSS,
      fontSize: uiFont(1.25),
      pointerEvents: 'auto',
    });
    skip.addEventListener('click', this.finish.bind(this));
    parent.append(caption, skip);
    this.caption = caption;
    this.skipButton = skip;
  }

  private teardown(): void {
    const refs = this.refs;
    this.refs = undefined;
    refs?.sound?.off(Phaser.Sound.Events.UNLOCKED, this.onUnlocked);
    this.pendingAudio = [];
    for (const s of this.sounds) {
      try {
        s.stop();
        s.destroy();
      } catch {
        // Already destroyed with the sound manager: nothing left to release.
      }
    }
    this.sounds = [];
    this.burst?.destroy();
    this.burst = undefined;
    this.caption?.remove();
    this.skipButton?.remove();
    this.caption = undefined;
    this.skipButton = undefined;
    this.flashOverlay = undefined;
    this.scream = undefined;
    refs?.cam?.off(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.complete, this);
    refs?.cam?.resetFX?.();
    refs?.tweens?.killAll();
    refs?.time?.removeAllEvents();
  }
}
