import Phaser from 'phaser';
import { TRAILER_SHOTS } from '../../../story/trailer';
import { fadeAlpha, fadeMs, shotAt, shotMs, totalMs } from '../../../core/trailerTimeline';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { getThreeHost } from '../../../three/ThreeHost';
import type { ThreeHost } from '../../../three/ThreeHost';
import { ChapterStage } from '../../../three/stages/ChapterStage';
import { otherModalOpen } from '../../ui/modalOpen';
import { displayFontStack } from '../../ui/fonts';
import { ensureParticleTexture } from '../../ui/particleTexture';
import { tagLabel } from '../../ui/FactCardView';
import { uiRootFor } from '../../ui/uiRoot';
import { SceneKey } from '../keys';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import { REDUCED_MOTION_REGISTRY_KEY, readReducedMotion } from '../../reducedMotionRead';

const REDUCED_MOTION_CHANGE_EVENT = `changedata-${REDUCED_MOTION_REGISTRY_KEY}`;

export interface TrailerSceneData {
  readonly reducedMotion?: boolean;
  /** Called exactly once, when the trailer ends or is skipped (after the closing fade). */
  readonly onDone: () => void;
}

/** Keys that only move focus or change a modifier: they never skip. */
const NON_SKIP_KEYS: ReadonlySet<string> = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta']);

/** Elapsed time at the start of shot `index`. */
function startOf(index: number, reduced: boolean): number {
  let sum = 0;
  for (let i = 0; i < index; i++) sum += shotMs(i, reduced);
  return sum;
}

/**
 * The silent trailer (T-1686): the T-1685 shots, one 3D backdrop each, with a DOM caption, a visible
 * fact-tag label and a Skip button. Everything is a function of elapsed scene time, so frame rate
 * never changes the pacing. Fades go through black; the stage is swapped only while it is black.
 */
export class TrailerScene extends Phaser.Scene {
  private onDone: (() => void) | null = null;
  private initialReduced = false;
  private reduced = false;
  private elapsedMs = 0;
  private shown = -1;
  private alpha = 1;
  private done = false;
  /** Set once the closing fade has started (end of the shots, or a skip). */
  private ending = false;
  private endAtMs = 0;
  private endFromAlpha = 1;
  /** Set by a fresh non-repeat keydown on Skip; a key held from the previous screen never arms it (T-1099). */
  private skipArmed = false;
  /** True while Skip still waits for its focus: a dialog was open when the trailer started. */
  private focusOwed = false;
  /** Bumped at every shot swap and at teardown: a mount that resolves for an older number is dropped. */
  private gen = 0;
  private hostPromise: Promise<ThreeHost | null> | null = null;
  private host?: ThreeHost;
  private stage?: ChapterStage;
  private overlay?: Phaser.GameObjects.Rectangle;
  /** Faint drifting star dust. Normal motion only: never made under reduced motion, destroyed when it turns on. */
  private dust?: Phaser.GameObjects.Particles.ParticleEmitter;
  private caption?: HTMLElement;
  private tagEl?: HTMLElement;
  private textEl?: HTMLElement;
  /** Pending first fill of the live region; see create. */
  private captionTimer: ReturnType<typeof setTimeout> | undefined;
  private skipButton?: HTMLButtonElement;
  /** Systems captured at create time: Phaser can null them before SHUTDOWN reaches us (T-0275). */
  private refs?: {
    events: Phaser.Events.EventEmitter;
    registry: Phaser.Events.EventEmitter | undefined;
    input: Phaser.Events.EventEmitter | undefined;
    tweens: Phaser.Tweens.TweenManager | undefined;
    time: Phaser.Time.Clock | undefined;
  };

  constructor() {
    super(SceneKey.Trailer);
  }

  init(data?: TrailerSceneData): void {
    this.onDone = data?.onDone ?? null;
    this.initialReduced = data?.reducedMotion === true;
  }

  create(): void {
    // A restart may skip shutdown: free the previous run first.
    this.teardown();
    this.elapsedMs = 0;
    this.shown = -1;
    this.alpha = 1;
    this.done = false;
    this.ending = false;
    this.skipArmed = false;
    this.reduced = this.initialReduced || readReducedMotion(this.registry);

    this.refs = {
      events: this.events,
      registry: (this.registry as { events?: Phaser.Events.EventEmitter } | undefined)?.events,
      input: this.input as unknown as Phaser.Events.EventEmitter | undefined,
      tweens: this.tweens,
      time: this.time,
    };
    this.overlay = this.add
      .rectangle(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, DESIGN_WIDTH, DESIGN_HEIGHT, 0x000000, 1)
      .setDepth(10);
    if (!this.reduced) this.makeDust();
    this.createDom();
    this.hostPromise = getThreeHost(this.game).catch(() => null);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // off before on: never two listeners, even if a restart skipped shutdown.
    this.refs.registry?.off(REDUCED_MOTION_CHANGE_EVENT, this.onReducedMotionChanged);
    this.refs.registry?.on(REDUCED_MOTION_CHANGE_EVENT, this.onReducedMotionChanged);
    this.refs.input?.off('pointerdown', this.onPointer);
    this.refs.input?.on('pointerdown', this.onPointer);
    window.addEventListener('keydown', this.onKey);
    // Empty first, filled one tick later: a region that already holds text when it appears is often not announced.
    this.captionTimer = setTimeout(() => {
      this.captionTimer = undefined;
      this.fillCaption();
    }, 0);
    this.showShot(0);
    this.apply(1);
  }

  update(_time: number, delta: number): void {
    if (this.done) return;
    if (Number.isFinite(delta) && delta > 0) this.elapsedMs += delta;

    if (this.ending) {
      const t = Math.min(1, (this.elapsedMs - this.endAtMs) / fadeMs(this.reduced));
      this.apply(this.endFromAlpha + (1 - this.endFromAlpha) * t);
      if (t >= 1) this.complete();
      return;
    }
    if (this.elapsedMs >= totalMs(this.reduced)) {
      this.apply(1);
      this.complete();
      return;
    }
    const { index } = shotAt(this.elapsedMs, this.reduced);
    if (index !== this.shown) {
      // The previous shot's out-fade has just ended: this frame is fully black, so swap now.
      this.showShot(index);
      this.apply(1);
      return;
    }
    this.apply(fadeAlpha(this.elapsedMs, this.reduced));
  }

  private makeDust(): void {
    // Slow and faint, default depth is below the black overlay (depth 10), so it fades with the shot. No flashing.
    this.dust = this.add.particles(0, 0, ensureParticleTexture(this), {
      x: { min: 0, max: DESIGN_WIDTH },
      y: { min: 0, max: DESIGN_HEIGHT },
      speedX: { min: -8, max: 8 },
      speedY: { min: -8, max: 8 },
      lifespan: 6000,
      frequency: 250,
      scale: { start: 0.2, end: 0 },
      alpha: { start: 0.45, end: 0 },
    });
  }

  private stopDust(): void {
    this.dust?.stop();
    this.dust?.destroy();
    this.dust = undefined;
  }

  /** Begins the closing fade (the end, a skip, a key or a tap). Done is reported once it is black. */
  private finish(): void {
    if (this.done || this.ending) return;
    this.ending = true;
    this.endAtMs = this.elapsedMs;
    this.endFromAlpha = this.alpha;
  }

  private complete(): void {
    if (this.done) return;
    this.done = true;
    this.onDone?.();
  }

  private apply(alpha: number): void {
    this.alpha = alpha;
    this.overlay?.setAlpha(alpha);
    if (this.caption) this.caption.style.opacity = String(1 - alpha);
  }

  private showShot(index: number): void {
    const shot = TRAILER_SHOTS[index];
    if (!shot) return;
    this.shown = index;
    // While the first fill is pending, its timer writes whichever shot is showing by then.
    if (this.captionTimer === undefined) this.fillCaption();
    const gen = ++this.gen;
    this.unmountStage();
    void this.mountShot(shot.backdrop, gen);
  }

  private fillCaption(): void {
    const shot = TRAILER_SHOTS[this.shown];
    if (!shot) return;
    if (this.textEl) this.textEl.textContent = shot.caption;
    if (this.tagEl) {
      this.tagEl.hidden = shot.tag === undefined;
      // index.html makes `hidden` beat an inline display; this one is kept in step all the same.
      this.tagEl.style.display = shot.tag === undefined ? 'none' : 'inline-block';
      this.tagEl.textContent = shot.tag === undefined ? '' : tagLabel(shot.tag);
    }
  }

  /** The backdrop is a bonus: without WebGL2 or three the DOM captions stand alone. */
  private async mountShot(backdrop: string, gen: number): Promise<void> {
    let stage: ChapterStage | undefined;
    try {
      const host = await this.hostPromise;
      if (!host || gen !== this.gen) return;
      stage = new ChapterStage(
        host.three,
        { backdrop, props: [], cast: [] },
        { reducedMotion: this.reduced },
      );
      host.mountForScene(this.events, stage);
      this.stage = stage;
      this.host = host;
    } catch {
      // Free the stage if it was made but never mounted.
      stage?.dispose();
    }
  }

  private unmountStage(): void {
    const { stage, host } = this;
    this.stage = undefined;
    this.host = undefined;
    try {
      if (stage) host?.unmount(stage);
    } catch (err) {
      console.error('TrailerScene: could not remove the backdrop', err);
    }
  }

  /** Reduced motion changes mid-trailer: keep the same shot and the same place in it. */
  private readonly onReducedMotionChanged = (_parent: unknown, value: unknown): void => {
    if (typeof value !== 'boolean' || value === this.reduced) return;
    const { index, intoMs } = shotAt(this.elapsedMs, this.reduced);
    const oldLen = shotMs(index, this.reduced);
    const fraction = oldLen > 0 ? Math.min(1, intoMs / oldLen) : 0;
    const oldFade = fadeMs(this.reduced);
    const oldElapsed = this.elapsedMs;
    this.reduced = value;
    this.elapsedMs = startOf(index, value) + fraction * shotMs(index, value);
    // A closing fade keeps its progress: scale how far into it we are to the new fade length.
    if (this.ending) {
      this.endAtMs = this.elapsedMs - ((oldElapsed - this.endAtMs) * fadeMs(value)) / oldFade;
    }
    if (value) this.stopDust();
    if (this.stage) this.stage.setReducedMotion(value);
  };

  /** The pause menu has closed: give Skip the focus it did not take at the start. */
  private readonly onResume = (): void => {
    if (!this.focusOwed || otherModalOpen(document)) return;
    this.focusOwed = false;
    this.skipButton?.focus();
  };

  private readonly onPointer = (): void => {
    this.finish();
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.repeat || NON_SKIP_KEYS.has(e.key)) return;
    // Escape belongs to the pause menu.
    if (e.key === 'Escape') return;
    // Act only while focus is on the page body or Skip, and never over another dialog (as DialogueBox does).
    const active = document.activeElement;
    const onBody = !active || active === document.body;
    if (!onBody && active !== this.skipButton) return;
    if (onBody && otherModalOpen(document)) return;
    this.finish();
  };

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

  private createDom(): void {
    const parent = uiRootFor(this.game).el as unknown as HTMLElement;
    const caption = document.createElement('div');
    caption.setAttribute('aria-live', 'polite');
    Object.assign(caption.style, {
      position: 'absolute',
      left: '0',
      right: '0',
      bottom: '12%',
      textAlign: 'center',
      color: '#ffffff',
      fontFamily: displayFontStack(),
      fontSize: uiFont(1.75),
      pointerEvents: 'none',
      opacity: '0',
      padding: '0 8%',
    });
    const tag = document.createElement('span');
    tag.setAttribute('data-role', 'tag');
    tag.hidden = true;
    Object.assign(tag.style, {
      display: 'none',
      marginRight: '0.6em',
      padding: '0.1em 0.6em',
      border: '2px solid #ffe84a',
      borderRadius: '999px',
      color: '#ffe84a',
      fontSize: '0.6em',
      verticalAlign: 'middle',
    });
    const text = document.createElement('span');
    text.setAttribute('data-role', 'caption-text');
    caption.append(tag, text);

    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = 'Skip';
    skip.setAttribute('aria-label', 'Skip the trailer');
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
    parent.append(caption, skip);
    // Keyboard users land on Skip at once instead of tabbing while the trailer runs, unless a
    // dialog is already open (a pause pressed while the trailer loaded): its focus stays put.
    this.focusOwed = otherModalOpen(document);
    if (this.focusOwed) this.events.on(Phaser.Scenes.Events.RESUME, this.onResume);
    else skip.focus();
    this.caption = caption;
    this.tagEl = tag;
    this.textEl = text;
    this.skipButton = skip;
  }

  private teardown(): void {
    this.gen++;
    this.done = true;
    const refs = this.refs;
    this.refs = undefined;
    refs?.registry?.off(REDUCED_MOTION_CHANGE_EVENT, this.onReducedMotionChanged);
    refs?.input?.off('pointerdown', this.onPointer);
    if (typeof window !== 'undefined') window.removeEventListener('keydown', this.onKey);
    refs?.events?.off(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    refs?.events?.off(Phaser.Scenes.Events.RESUME, this.onResume);
    // A restart skips SHUTDOWN, so unmount here (idempotent) rather than wait for the host's hook.
    // Clear the fields first: unmount can throw and the DOM cleanup below must still run.
    this.unmountStage();
    this.hostPromise = null;
    clearTimeout(this.captionTimer);
    this.captionTimer = undefined;
    const skip = this.skipButton;
    skip?.removeEventListener('click', this.onSkip);
    skip?.removeEventListener('keydown', this.onSkipKey);
    skip?.removeEventListener('keypress', this.onSkipActivate);
    skip?.removeEventListener('keyup', this.onSkipActivate);
    // Release focus before the node goes, so it does not drop to a removed element.
    if (skip && typeof document !== 'undefined' && document.activeElement === skip) skip.blur();
    skip?.remove();
    this.caption?.remove();
    this.caption = undefined;
    this.tagEl = undefined;
    this.textEl = undefined;
    this.skipButton = undefined;
    this.overlay = undefined;
    this.stopDust();
    refs?.tweens?.killAll?.();
    refs?.time?.removeAllEvents?.();
  }
}
