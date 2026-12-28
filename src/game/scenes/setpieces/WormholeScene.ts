import Phaser from 'phaser';
import { SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from '../../../core/audio/cueEvents';
import type { WormholeCueId } from '../../../core/audio/wormholeCue';
import { FLASH_COLOUR, canFlash, flashAlpha, isSaturatedRed } from '../../../core/bigbangBeats';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { displayFontStack } from '../../ui/fonts';
import { otherModalOpen } from '../../ui/modalOpen';
import { uiRootFor } from '../../ui/uiRoot';
import { SceneKey } from '../keys';
import { REDUCED_MOTION_REGISTRY_KEY, endFadeMs } from './BigBangScene';
import { readReducedMotion } from '../../reducedMotionRead';

export const WORMHOLE_CAPTION = 'The wormhole glows, and a heart takes shape.';
/** The heart starts forming here and is complete `HEART_FORM_MS` later. */
export const HEART_START_MS = 3500;
export const HEART_FORM_MS = 2500;
/** The set piece fades out and ends here (full motion). */
export const WORMHOLE_END_MS = 8500;
/** Reduced motion: a calm still frame is held this long, then a short plain fade. */
export const WORMHOLE_REDUCED_HOLD_MS = 4000;
export const HEART_COLOUR = 0xffb3d1;
const RING_COUNT = 14;
const RING_COLOURS = [0x4b3fa8, 0x6a5ae0, 0x3f8fd8] as const;

/** 0 before the heart starts forming, 1 once formed; smooth in between. Pure, time-based. */
export function heartProgress(elapsedMs: number): number {
  const t = Math.min(1, Math.max(0, (elapsedMs - HEART_START_MS) / HEART_FORM_MS));
  return t * t * (3 - 2 * t);
}

/** Ring radius fractions (0 = far end of the tunnel, 1 = near) at a time. Rings flow toward the viewer. */
export function ringFractions(elapsedMs: number, count = RING_COUNT): number[] {
  const flow = (elapsedMs / 4000) % 1;
  return Array.from({ length: count }, (_v, i) => (i / count + flow) % 1);
}

/** Heart outline points around (0,0) with the given half-size. */
export function heartPoints(size: number, steps = 48): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push({ x: (x / 17) * size, y: (y / 17) * size });
  }
  return pts;
}

/**
 * Chapter 12 finale set piece: a swirling tunnel, then a heart forms at its end. Everything is a
 * function of elapsed scene time. Caption and skip are DOM nodes. Reduced motion holds one calm frame.
 * Sound is requested with SOUND_CUE_EVENT; skip and shutdown stop it, the natural end lets it ring out.
 */
export class WormholeScene extends Phaser.Scene {
  private elapsedMs = 0;
  private finished = false;
  private reduced = false;
  private flashStarts: number[] = [];
  private flashed = false;
  private heartCued = false;
  private gfx?: Phaser.GameObjects.Graphics;
  private flashOverlay?: Phaser.GameObjects.Rectangle;
  private caption?: HTMLElement;
  private skipButton?: HTMLButtonElement;
  /** Set by a fresh non-repeat keydown on Skip; a key held from the previous screen never arms it (T-1099). */
  private skipArmed = false;
  /** Set when a dialog was open at the start, so Skip still has to take the focus (T-2037). */
  private focusOwed = false;
  /** The pause menu has closed: give Skip the focus it did not take at the start. */
  private readonly onResume = (): void => {
    if (!this.focusOwed || otherModalOpen(document)) return;
    this.focusOwed = false;
    this.skipButton?.focus();
  };
  private readonly onSkip = (): void => {
    // Only a skip cuts the sound short; the natural end lets the heart chord fade with the scene.
    if (!this.finished) this.refs?.events.emit(SOUND_CUE_STOP_EVENT);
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
  private onDone: (() => void) | null = null;
  private refs?: {
    cam: Phaser.Cameras.Scene2D.Camera;
    tweens: Phaser.Tweens.TweenManager;
    time: Phaser.Time.Clock;
    events: Phaser.Events.EventEmitter;
  };

  constructor() {
    super(SceneKey.Wormhole);
  }

  init(data?: { onDone?: () => void }): void {
    this.onDone = data?.onDone ?? null;
  }

  create(): void {
    this.elapsedMs = 0;
    this.finished = false;
    this.flashStarts = [];
    this.flashed = false;
    this.heartCued = false;
    this.reduced = this.readReducedMotion();
    const { width, height } = this.scale;
    this.refs = {
      cam: this.cameras.main,
      tweens: this.tweens,
      time: this.time,
      events: this.game.events,
    };
    this.cameras.main.setBackgroundColor(0x05030f);
    this.gfx = this.add.graphics().setDepth(1);
    this.flashOverlay = this.add
      .rectangle(width / 2, height / 2, width, height, FLASH_COLOUR, 0)
      .setDepth(10);
    this.createDom();
    // Reduced motion: one calm frame (heart formed), no flow.
    this.draw(this.reduced ? HEART_START_MS + HEART_FORM_MS : 0);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // off before on: never two listeners, even if a restart skipped shutdown.
    const reg = this.registry.events;
    reg.off(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
    reg.on(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
    this.emitCue('wormhole-swell');
    // Reduced motion shows the heart from the first frame.
    if (this.reduced) this.emitHeartCue();
  }

  /** A mid-scene settings change: reduced holds the calm frame and uses the short fade. */
  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (typeof value !== 'boolean' || value === this.reduced) return;
    this.reduced = value;
    if (this.finished) return;
    this.draw(value ? HEART_START_MS + HEART_FORM_MS : this.elapsedMs);
    if (value) {
      this.flashOverlay?.setAlpha(0);
      this.emitHeartCue();
    }
  }

  update(_time: number, delta: number): void {
    if (this.finished) return;
    this.elapsedMs += delta;
    if (this.reduced) {
      if (this.elapsedMs >= WORMHOLE_REDUCED_HOLD_MS) this.finish();
      return;
    }
    this.draw(this.elapsedMs);
    if (this.elapsedMs >= HEART_START_MS) this.emitHeartCue();
    if (!this.flashed && this.elapsedMs >= HEART_START_MS + HEART_FORM_MS) {
      this.flashed = true;
      if (canFlash(this.flashStarts, this.elapsedMs)) this.flashStarts.push(this.elapsedMs);
    }
    if (this.flashOverlay) {
      const last = Math.max(-Infinity, ...this.flashStarts);
      this.flashOverlay.setAlpha(flashAlpha(this.elapsedMs - last, false) * 0.5);
    }
    if (this.elapsedMs >= WORMHOLE_END_MS) this.finish();
  }

  private draw(atMs: number): void {
    const g = this.gfx;
    if (!g) return;
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.hypot(width, height) / 2;
    g.clear();
    const spin = this.reduced ? 0 : atMs / 1500;
    ringFractions(this.reduced ? 0 : atMs).forEach((f, i) => {
      const r = maxR * f * f + 6;
      const colour = RING_COLOURS[i % RING_COLOURS.length] ?? RING_COLOURS[0];
      g.lineStyle(2 + 6 * f, colour, 0.25 + 0.5 * f);
      // A rotating offset gives the swirl; arcs are open so the tunnel reads as a spiral.
      const start = spin * (1 + f) + i * 0.7;
      g.beginPath();
      g.arc(cx, cy, r, start, start + Math.PI * 1.6);
      g.strokePath();
    });
    const p = heartProgress(atMs);
    if (p > 0) {
      const pulse = this.reduced ? 1 : 1 + 0.04 * Math.sin(atMs / 400);
      g.fillStyle(HEART_COLOUR, 0.4 + 0.6 * p);
      g.beginPath();
      heartPoints(height * 0.18 * p * pulse).forEach((q, i) => {
        if (i === 0) g.moveTo(cx + q.x, cy + q.y);
        else g.lineTo(cx + q.x, cy + q.y);
      });
      g.closePath();
      g.fillPath();
    }
  }

  private emitHeartCue(): void {
    if (this.heartCued) return;
    this.heartCued = true;
    this.emitCue('wormhole-heart');
  }

  /** Ask the synth for a sound. Silent once the scene has finished or shut down. */
  private emitCue(id: WormholeCueId): void {
    if (this.finished) return;
    this.refs?.events.emit(SOUND_CUE_EVENT, id);
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    const cam = this.cameras.main;
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.complete, this);
    cam.fadeOut(endFadeMs(this.reduced), 0, 0, 0);
  }

  private complete(): void {
    this.onDone?.();
  }

  private readReducedMotion(): boolean {
    return readReducedMotion(this.registry);
  }

  private createDom(): void {
    const parent = uiRootFor(this.game).el as unknown as HTMLElement;
    const caption = document.createElement('div');
    caption.setAttribute('role', 'status');
    caption.textContent = WORMHOLE_CAPTION;
    Object.assign(caption.style, {
      position: 'absolute',
      left: '0',
      right: '0',
      bottom: '12%',
      textAlign: 'center',
      color: '#ffe0ee',
      fontFamily: displayFontStack(),
      fontSize: uiFont(2),
      pointerEvents: 'none',
    });
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = 'Skip';
    skip.setAttribute('aria-label', 'Skip the wormhole');
    Object.assign(skip.style, {
      position: 'absolute',
      // Top-left: the shell's Menu button owns the top-right corner (T-0197).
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
    // Keyboard users land on Skip at once instead of tabbing while the animation runs, unless a
    // dialog is already open (a pause pressed while the scene loaded): its focus stays put.
    this.events.off(Phaser.Scenes.Events.RESUME, this.onResume);
    this.focusOwed = otherModalOpen(document);
    if (this.focusOwed) this.events.on(Phaser.Scenes.Events.RESUME, this.onResume);
    else skip.focus();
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
    refs?.events.emit(SOUND_CUE_STOP_EVENT);
    this.events.off(Phaser.Scenes.Events.RESUME, this.onResume);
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
    this.gfx?.destroy();
    this.gfx = undefined;
    this.flashOverlay = undefined;
    refs?.cam?.off(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.complete, this);
    refs?.cam?.resetFX?.();
    refs?.tweens?.killAll();
    refs?.time?.removeAllEvents();
  }
}

/** Guard: the heart and tunnel colours are never a large saturated red. */
export const WORMHOLE_COLOURS_SAFE = [HEART_COLOUR, ...RING_COLOURS].every(
  (c) => !isSaturatedRed(c),
);
