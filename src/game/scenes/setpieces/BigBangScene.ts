import Phaser from 'phaser';
import {
  BIGBANG_BEATS,
  FLASH_COLOUR,
  FLASH_FADE_MS,
  canFlash,
  flashAlpha,
  screamState,
} from '../../../core/bigbangBeats';
import { SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from '../../../core/audio/cueEvents';
import { cueIdForBeat } from '../../../core/audio/bigbangCue';
import { timeline } from '../../../core/timeline';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { displayFontStack } from '../../ui/fonts';
import { ensureParticleTexture } from '../../ui/particleTexture';
import { uiRootFor } from '../../ui/uiRoot';
import { SceneKey } from '../keys';
import { REDUCED_MOTION_REGISTRY_KEY, readReducedMotion } from '../../reducedMotionRead';

/** Emitted on the scene's own events when the set piece ends (finished or skipped). Wiring is the Director's job. */
export const BIGBANG_DONE = 'bigbang-done';
/** Re-export of the shared registry key for the reduced-motion boolean (defined in reducedMotionRead.ts). */
export { REDUCED_MOTION_REGISTRY_KEY };

const CAPTION_TEXT = 'The Big Bang';

/** End-of-set-piece fade to black. Time-based, never a cut; reduced motion gets a short plain fade. */
export const END_FADE_MS = 750;
export const END_FADE_REDUCED_MS = 300;

/** Running total after one frame. A delta that is not finite is skipped so one bad frame cannot make the total NaN for good. */
export function advanceElapsed(total: number, delta: number): number {
  return Number.isFinite(delta) ? total + delta : total;
}

export function endFadeMs(reduced: boolean): number {
  return reduced ? END_FADE_REDUCED_MS : END_FADE_MS;
}

/**
 * Chapter 1 set piece. Beats come from core/bigbangBeats and are driven by elapsed
 * scene time, so frame rate never changes the pacing. The caption and skip button
 * are DOM nodes. Sound is requested with SOUND_CUE_EVENT; the synth waits for a user tap and honours the sound settings.
 */
export class BigBangScene extends Phaser.Scene {
  private elapsedMs = 0;
  private finished = false;
  private reduced = false;
  /** Set when reduced motion turns on mid-scene: no flash overlay for the rest of the scene. */
  private flashOff = false;
  /** Set by a fresh non-repeat keydown on Skip; a key held from the previous screen never arms it (T-1099). */
  private skipArmed = false;
  private readonly onSkip = (): void => {
    this.finish();
  };
  /**
   * The click itself is never filtered: assistive technology sends a click with no key press
   * (T-1859). A key held from the previous screen is stopped at the key events instead.
   * Space clicks on keyup and Enter on keypress, which gets here without a keydown when that keydown
   * moved focus to Skip: cancel both until a fresh keydown on Skip.
   */
  private readonly onSkipActivate = (e: KeyboardEvent): void => {
    if (!this.skipArmed) e.preventDefault();
  };
  /** A held key from the previous screen auto-repeats keydown; it must not press Skip (T-0968). */
  private readonly onSkipKey = (e: KeyboardEvent): void => {
    if (e.repeat) e.preventDefault();
    else this.skipArmed = true;
  };
  private beats = timeline(BIGBANG_BEATS);
  private flashStarts: number[] = [];
  private flashOverlay?: Phaser.GameObjects.Rectangle;
  private scream?: Phaser.GameObjects.Image;
  private burst?: Phaser.GameObjects.Particles.ParticleEmitter;
  private caption?: HTMLElement;
  private skipButton?: HTMLButtonElement;
  /**
   * Systems captured at create time. When the Director stops this scene, Phaser can null
   * `this.cameras`, `this.game` and friends before our SHUTDOWN handler runs (T-0275).
   */
  private refs?: {
    events: Phaser.Events.EventEmitter;
    cam: Phaser.Cameras.Scene2D.Camera;
    tweens: Phaser.Tweens.TweenManager;
    time: Phaser.Time.Clock;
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
    this.reduced = this.readReducedMotion();
    this.flashOff = false;

    const { width, height } = this.scale;
    this.refs = {
      events: this.game.events,
      cam: this.cameras.main,
      tweens: this.tweens,
      time: this.time,
    };
    this.cameras.main.setBackgroundColor(0x000000);
    this.flashOverlay = this.add
      .rectangle(width / 2, height / 2, width, height, FLASH_COLOUR, 0)
      .setDepth(10);
    // A missing file (see `missingAssets` in PreloadScene) is skipped quietly: the beats, fade and finish still run.
    if (this.textures.exists('tachyonScreaming')) {
      this.scream = this.add
        .image(width / 2, height / 2, 'tachyonScreaming', 0)
        .setVisible(false)
        .setAlpha(0);
    }

    this.createDom();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // off before on: never two listeners, even if a restart skipped shutdown.
    const reg = this.registry.events;
    reg.off(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
    reg.on(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
  }

  /** A mid-scene change to on clears the flash, stops particles and shortens the fade. Off does nothing. */
  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (value !== true || this.reduced) return;
    this.reduced = true;
    this.flashOff = true;
    this.flashStarts = [];
    this.flashOverlay?.setAlpha(0);
    this.burst?.stop();
    this.burst?.destroy();
    this.burst = undefined;
  }

  update(_time: number, delta: number): void {
    if (this.finished) return;
    this.elapsedMs = advanceElapsed(this.elapsedMs, delta);
    for (const beat of this.beats.advance(this.elapsedMs)) this.onBeat(beat.id);

    if (this.flashOverlay && this.flashOff) {
      this.flashOverlay.setAlpha(0);
    } else if (this.flashOverlay) {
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
    }
    this.emitCue(id);
  }

  private bang(): void {
    if (!this.flashOff && canFlash(this.flashStarts, this.elapsedMs))
      this.flashStarts.push(this.elapsedMs);
    // Particles are skipped in reduced motion: the soft overlay fade carries the moment.
    if (!this.reduced) {
      this.burst = this.add.particles(
        DESIGN_WIDTH / 2,
        DESIGN_HEIGHT / 2,
        ensureParticleTexture(this),
        {
          speed: { min: 40, max: 320 },
          lifespan: 4000,
          scale: { start: 0.6, end: 0 },
          alpha: { start: 0.9, end: 0 },
          emitting: false,
        },
      );
      this.burst.explode(60);
    }
  }

  /** Ask the synth for this beat's sound. Silent once the scene has finished or shut down. */
  private emitCue(beat: (typeof BIGBANG_BEATS)[number]['id']): void {
    const cue = cueIdForBeat(beat);
    if (!cue || this.finished || !this.refs) return;
    this.refs.events.emit(SOUND_CUE_EVENT, cue);
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    // The swell and whoosh outlast a skip: ask the synth to fade them out.
    this.refs?.events.emit(SOUND_CUE_STOP_EVENT);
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
    return readReducedMotion(this.registry);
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
      textTransform: 'uppercase',
      color: '#ffe84a',
      fontFamily: displayFontStack(),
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
    skip.addEventListener('click', this.onSkip);
    skip.addEventListener('keydown', this.onSkipKey);
    skip.addEventListener('keypress', this.onSkipActivate);
    skip.addEventListener('keyup', this.onSkipActivate);
    this.skipArmed = false;
    parent.append(caption, skip);
    // Keyboard users land on Skip at once instead of tabbing while the animation runs.
    skip.focus();
    this.caption = caption;
    this.skipButton = skip;
  }

  private teardown(): void {
    this.registry?.events?.off(
      `changedata-${REDUCED_MOTION_REGISTRY_KEY}`,
      this.onReducedMotionChanged,
      this,
    );
    const refs = this.refs;
    this.refs = undefined;
    this.finished = true;
    refs?.events?.emit(SOUND_CUE_STOP_EVENT);
    this.burst?.destroy();
    this.burst = undefined;
    this.caption?.remove();
    this.skipButton?.removeEventListener('click', this.onSkip);
    this.skipButton?.removeEventListener('keydown', this.onSkipKey);
    this.skipButton?.removeEventListener('keypress', this.onSkipActivate);
    this.skipButton?.removeEventListener('keyup', this.onSkipActivate);
    // Release focus before the node goes, so it does not drop to a removed element.
    if (this.skipButton && document.activeElement === this.skipButton) this.skipButton.blur();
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
