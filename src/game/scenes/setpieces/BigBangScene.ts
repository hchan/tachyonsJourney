import Phaser from 'phaser';
import {
  BIGBANG_BEATS,
  FLASH_FADE_MS,
  REDUCED_FADE_MS,
  SCREAM_AT_MS,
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
import { SPRITESHEETS } from '../../assets';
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

/*
 * The young universe: hot, the same everywhere, then expanding and cooling. A mottled glow
 * fills the view, soft clumps and sparks move apart from each other (space stretches), and
 * the colour goes cream, gold, rose, violet, navy. The glow rises once and then only fades.
 */

/** Time the glow takes to rise. It is the only brightening in the scene. */
export const GLOW_RISE_MS = 450;
export const GLOW_RISE_REDUCED_MS = REDUCED_FADE_MS;

/**
 * Cooling colours as [ms, glowing plasma, the sky between it]. The first row, mixed, is the
 * brightest (the tests cap it), and every later row is darker than the one before.
 */
const COOLING: ReadonlyArray<readonly [number, number, number]> = [
  [900, 0xb48c58, 0x763e2a], // cream over amber
  [2800, 0xb47a2c, 0x702c28], // gold
  [4800, 0xa84e66, 0x541a4e], // rose over plum
  [7000, 0x7a46a6, 0x32165e], // violet
  [9500, 0x3c3a8c, 0x18184a],
  [12500, 0x1e2258, 0x0a0d2a], // navy, close to the story's space colour
];

const rgb = (r: number, g: number, b: number): number =>
  (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);

const channel = (colour: number, shift: number): number => (colour >> shift) & 255;

function mixColour(a: number, b: number, f: number): number {
  const mix = (shift: number): number =>
    channel(a, shift) + (channel(b, shift) - channel(a, shift)) * f;
  return rgb(mix(16), mix(8), mix(0));
}

/** Colours at full glow, `ms` after the bang: `light` for the plasma, `deep` for the sky. */
export function coolingColour(ms: number, part: 'light' | 'deep'): number {
  const at = part === 'light' ? 1 : 2;
  let from = COOLING[0]!;
  for (const to of COOLING) {
    if (ms <= to[0]) {
      const span = to[0] - from[0];
      return mixColour(from[at], to[at], span === 0 ? 0 : Math.max(0, (ms - from[0]) / span));
    }
    from = to;
  }
  return from[at];
}

function scaleColour(colour: number, k: number): number {
  const ch = (shift: number): number => Math.min(255, channel(colour, shift) * k);
  return rgb(ch(16), ch(8), ch(0));
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** 0 to 1: how much of the glow has arrived. Never falls; the cooling colours do the fading. */
export function glowLevel(ms: number, calm: boolean): number {
  return smooth(ms / (calm ? GLOW_RISE_REDUCED_MS : GLOW_RISE_MS));
}

/** How far apart things have moved, 1 at the bang. Fast at first, then slower. */
export function expansion(ms: number): number {
  return Math.sqrt(1 + Math.max(0, ms) / 3200);
}

/** Repeatable 0 to 1 value for a grid point, so every replay paints the same sky. */
function hash(x: number, y: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = smooth(x - xi);
  const fy = smooth(y - yi);
  const top = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * fx;
  const bottom = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * fx;
  return top + (bottom - top) * fy;
}

function fractal(x: number, y: number): number {
  let sum = 0;
  let amp = 0.5;
  for (let i = 0, f = 1; i < 5; i++, f *= 2, amp /= 2) sum += amp * noise(x * f, y * f);
  return sum / 0.96875;
}

type Rgba = readonly [number, number, number, number];

/** Paint a texture once. False when the texture manager cannot make one (the sky stays plain). */
function bake(
  textures: Phaser.Textures.TextureManager,
  key: string,
  width: number,
  height: number,
  pixel: (x: number, y: number) => Rgba,
): boolean {
  if (textures.exists(key)) return true;
  const texture = textures.createCanvas?.(key, width, height);
  if (!texture) return false;
  const picture = texture.context.createImageData(width, height);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) picture.data.set(pixel(x, y), i);
  }
  texture.context.putImageData(picture, 0, 0);
  texture.refresh();
  return true;
}

export const MOTTLE_KEY = 'bigbang-mottle';
export const PUFF_KEY = 'bigbang-puff';

/** Uneven wisps of plasma: white, more or less see-through, tinted by the cooling colour. */
function mottlePixel(x: number, y: number): Rgba {
  const u = x / 56;
  const v = y / 56;
  const n = fractal(
    u + 1.3 * fractal(u + 5.2, v + 1.3),
    v + 1.3 * fractal(u + 8.7, v + 2.8),
  );
  return [255, 255, 255, 255 * smooth((n - 0.3) / 0.42)];
}

const PUFF_SIZE = 128;

/** A soft lumpy clump, clear at the edges. */
function puffPixel(x: number, y: number): Rgba {
  const half = PUFF_SIZE / 2;
  const r = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
  const q = r + (fractal(x / 22, y / 22) - 0.5) * 0.9;
  const a = Math.max(0, 1 - q) ** 1.5 * smooth((1 - r) / 0.3);
  return [255, 255, 255, 255 * Math.min(1, a * 1.6)];
}

// Few and small: together they paint about half a screen, which software drawing can afford.
const PUFF_COLUMNS = 6;
const PUFF_ROWS = 4;
const PUFF_ALPHA = 0.4;

interface Puff {
  image: Phaser.GameObjects.Image;
  /** Offset from the middle of the view before any stretching. */
  dx: number;
  dy: number;
  size: number;
  /** This clump cools this much later than the sky around it. */
  lagMs: number;
}

/** Sparks move away from the middle in proportion to their distance from it, per second. */
const SPARK_DRIFT = 0.085;
const SPARK_COUNT = 160;
const SPARK_TINTS = [0xfff4dc, 0xffd98a, 0xffc0ae, 0xcdbbff, 0xffffff];

/** Time the sparks take to fade when reduced motion is turned on mid-scene. */
export const SPARK_FADE_MS = 600;

/** Time the shade behind the caption takes to go. It ends as Tachyon appears. */
export const SHADE_FADE_MS = 1000;

/**
 * Dark soft patch behind the caption, `ms` after the bang. It is solid across the whole line, so the
 * yellow text keeps 4.5:1 over a white spark. Gone once Tachyon is on screen: it would dim him.
 */
export function captionShade(ms: number): string {
  const level = Math.min(1, (SCREAM_AT_MS - ms) / SHADE_FADE_MS);
  if (level <= 0) return 'none';
  const alpha = (0.72 * level).toFixed(3);
  // The height is a share of the box, so it follows a caption that wraps (one line: about 1.18em).
  return `radial-gradient(10em 49% at 50% 50%, rgba(8,6,20,${alpha}) 65%, rgba(8,6,20,0))`;
}

export const CAPTION_SHADE = captionShade(0);

/**
 * A solid dark edge round every letter (16 shifted copies), then a soft glow. It keeps the text at
 * 4.5:1 over Tachyon's yellow face and the whites of his eyes, with no patch over him.
 */
const CAPTION_EDGE = [
  ...Array.from({ length: 16 }, (_, i) => {
    const turn = (i * Math.PI) / 8;
    const x = (0.08 * Math.cos(turn)).toFixed(3);
    const y = (0.08 * Math.sin(turn)).toFixed(3);
    return `${x}em ${y}em 0 #080614`;
  }),
  '0 0 0.25em #080614',
].join(', ');

/** Room a one-line caption needs at each side to clear the Privacy link and its margin. */
const PRIVACY_ROOM = 'calc(25px + 3rem * var(--ui-scale,1))';

/**
 * That room as padding, so a caption that cannot fit one line between the two sides wraps. Never
 * less than 5.6em between them, which holds "THE BIG" in either font.
 */
const CAPTION_SIDE = `max(0px, min(${PRIVACY_ROOM}, calc(50% - 2.8em)))`;

/**
 * Where a full-size line fits the picture (7.2em) but would run under Privacy, the font shrinks
 * to keep one low line (7.5em holds it in either font); wrapping there would cover Tachyon's face.
 * Narrower pictures wrap at full size (the last term is then huge). Under about 225px tall the font also stops
 * short, or the wrapped caption would reach up under Skip and Menu (36px in a 180px frame).
 */
const CAPTION_FONT = `min(${uiFont(2.5)}, max(24px, calc(var(--stage-h, 100vh) * 0.55 - 63px)), max(calc((var(--stage-w, 100vw) - 2 * ${PRIVACY_ROOM}) / 7.5), calc((7.2 * ${uiFont(2.5)} - var(--stage-w, 100vw)) * 1000)))`;

/**
 * Chapter 1 set piece. Beats come from core/bigbangBeats and are driven by elapsed
 * scene time, so frame rate never changes the pacing. The caption and skip button
 * are DOM nodes. Sound is requested with SOUND_CUE_EVENT; the synth waits for a user tap and honours the sound settings.
 */
export class BigBangScene extends Phaser.Scene {
  private elapsedMs = 0;
  private finished = false;
  private reduced = false;
  /** Scene time at which reduced motion was turned on mid-scene; unset otherwise. */
  private reducedAtMs?: number;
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
  private scream?: Phaser.GameObjects.Image;
  private burst?: Phaser.GameObjects.Particles.ParticleEmitter;
  private mottle?: Phaser.GameObjects.Image;
  private puffs: Puff[] = [];
  /** Reduced motion at the start: the glow rises slowly and never moves. */
  private calm = false;
  private caption?: HTMLElement;
  /** The shade last written to the caption, so the style is only touched when it changes. */
  private shade = CAPTION_SHADE;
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
    textures: Phaser.Textures.TextureManager;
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
    this.reduced = this.readReducedMotion();
    this.calm = this.reduced;
    this.reducedAtMs = undefined;

    this.refs = {
      events: this.game.events,
      cam: this.cameras.main,
      tweens: this.tweens,
      time: this.time,
      textures: this.textures,
    };
    this.cameras.main.setBackgroundColor(0x000000);
    // Design coordinates throughout: the camera zooms to them, the game size grows with the screen.
    this.createSky();
    // A missing file (see `missingAssets` in PreloadScene) is skipped quietly: the beats, fade and finish still run.
    if (this.textures.exists('tachyonScreaming')) {
      this.scream = this.add
        .image(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, 'tachyonScreaming', 0)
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

  private createSky(): void {
    // The Canvas renderer draws no tint: the layers would stay white. The plain sky still cools.
    // (No renderer only in a test double.)
    const renderer = this.game.renderer as { type: number } | undefined;
    if (renderer && renderer.type === Phaser.CANVAS) {
      this.paintSky();
      return;
    }
    const textures = this.textures;
    const cx = DESIGN_WIDTH / 2;
    const cy = DESIGN_HEIGHT / 2;
    if (bake(textures, MOTTLE_KEY, 512, 288, mottlePixel)) {
      this.mottle = this.add.image(cx, cy, MOTTLE_KEY).setDepth(-30);
      this.mottle.setDisplaySize(DESIGN_WIDTH, DESIGN_HEIGHT);
    }
    if (bake(textures, PUFF_KEY, PUFF_SIZE, PUFF_SIZE, puffPixel)) {
      const cellW = DESIGN_WIDTH / PUFF_COLUMNS;
      const cellH = DESIGN_HEIGHT / PUFF_ROWS;
      for (let i = 0; i < PUFF_COLUMNS * PUFF_ROWS; i++) {
        const dx = ((i % PUFF_COLUMNS) + 0.1 + 0.8 * hash(i, 1)) * cellW - cx;
        const dy = (Math.floor(i / PUFF_COLUMNS) + 0.1 + 0.8 * hash(i, 2)) * cellH - cy;
        const size = 90 + 140 * hash(i, 3) ** 2;
        const image = this.add.image(cx + dx, cy + dy, PUFF_KEY).setDepth(-20);
        image.setDisplaySize(size, size).setAngle(Math.round(360 * hash(i, 4)));
        // Added light: where clumps overlap they glow.
        image.blendMode = 'ADD';
        this.puffs.push({ image, dx, dy, size, lagMs: 300 + 2700 * hash(i, 5) });
      }
    }
    this.paintSky();
  }

  /** Colour, and unless motion is reduced the stretching, both taken from elapsed time. */
  private paintSky(): void {
    const t = this.elapsedMs;
    const level = glowLevel(t, this.calm);
    this.cameras.main.setBackgroundColor(scaleColour(coolingColour(t, 'deep'), level));
    if (this.mottle) this.mottle.tint = scaleColour(coolingColour(t, 'light'), level);
    const thinning = 1 - 0.4 * Math.min(1, t / 12000);
    for (const p of this.puffs) {
      p.image.tint = scaleColour(coolingColour(t - p.lagMs, 'light'), level);
      p.image.setAlpha(PUFF_ALPHA * thinning * level);
    }
    this.paintSparks(level);
    if (this.reduced) return;

    const apart = expansion(t);
    this.mottle?.setDisplaySize(DESIGN_WIDTH * apart, DESIGN_HEIGHT * apart);
    for (const p of this.puffs) {
      p.image.x = DESIGN_WIDTH / 2 + p.dx * apart;
      p.image.y = DESIGN_HEIGHT / 2 + p.dy * apart;
      // Clumps grow much less than the gaps between them.
      const size = p.size * apart ** 0.35;
      p.image.setDisplaySize(size, size);
    }
  }

  /** The sparks follow the glow. After reduced motion is turned on they fade out and are removed. */
  private paintSparks(level: number): void {
    if (!this.burst) return;
    const gone =
      this.reducedAtMs === undefined ? 0 : (this.elapsedMs - this.reducedAtMs) / SPARK_FADE_MS;
    if (gone < 1) {
      this.burst.alpha = level * (1 - gone);
      return;
    }
    this.burst.destroy();
    this.burst = undefined;
  }

  /** A mid-scene change to on stops all movement, fades the sparks and shortens the end fade. Off does nothing. */
  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (value !== true || this.reduced) return;
    this.reduced = true;
    this.reducedAtMs = this.elapsedMs;
    // stop() ends emission; timeScale 0 holds the sparks already out, which stop() alone would not.
    if (this.burst) {
      this.burst.stop();
      this.burst.timeScale = 0;
    }
  }

  update(_time: number, delta: number): void {
    if (this.finished) return;
    this.elapsedMs = advanceElapsed(this.elapsedMs, delta);
    for (const beat of this.beats.advance(this.elapsedMs)) this.onBeat(beat.id);
    this.paintSky();
    this.paintShade();

    const state = screamState(
      this.elapsedMs,
      DESIGN_WIDTH,
      DESIGN_HEIGHT,
      this.reduced,
      this.reducedAtMs,
    );
    if (this.scream && state.visible) {
      this.scream
        .setVisible(true)
        .setAlpha(state.alpha)
        // The frame keeps its own shape: `size` is its height.
        .setDisplaySize(
          (state.size * SPRITESHEETS.tachyonScreaming.frameWidth) /
            SPRITESHEETS.tachyonScreaming.frameHeight,
          state.size,
        )
        .setAngle(state.rotationDeg)
        .setFrame(state.frame);
    }
    if (state.done) this.finish();
  }

  private paintShade(): void {
    const shade = captionShade(this.elapsedMs);
    if (!this.caption || shade === this.shade) return;
    this.caption.style.backgroundImage = shade;
    this.shade = shade;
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
    // Particles are skipped in reduced motion: the still glow carries the moment.
    if (!this.reduced && !this.burst) {
      this.burst = this.add.particles(
        DESIGN_WIDTH / 2,
        DESIGN_HEIGHT / 2,
        ensureParticleTexture(this),
        {
          // Sparks start all over the view, not at one point, and every gap between them widens.
          emitZone: {
            type: 'random',
            source: {
              getRandomPoint: (point: { x?: number; y?: number }) => {
                point.x = (Math.random() - 0.5) * DESIGN_WIDTH;
                point.y = (Math.random() - 0.5) * DESIGN_HEIGHT;
              },
            },
          },
          speedX: { onEmit: (spark?: { x: number }) => (spark?.x ?? 0) * SPARK_DRIFT },
          speedY: { onEmit: (spark?: { y: number }) => (spark?.y ?? 0) * SPARK_DRIFT },
          lifespan: 14000,
          scale: { min: 0.15, max: 0.55 },
          blendMode: 'ADD',
          alpha: { start: 0.95, end: 0.25 },
          tint: SPARK_TINTS,
          emitting: false,
        },
      );
      this.burst.depth = -10;
      this.burst.alpha = 0;
      this.burst.explode(SPARK_COUNT);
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
      // The padding gives the shade room; the text itself stays 12% up.
      bottom: 'calc(12% - 0.7em)',
      padding: `0.7em ${CAPTION_SIDE}`,
      backgroundImage: CAPTION_SHADE,
      textShadow: CAPTION_EDGE,
      textAlign: 'center',
      textTransform: 'uppercase',
      color: '#ffe84a',
      fontFamily: displayFontStack(),
      fontSize: CAPTION_FONT,
      // Tight lines: a wrapped caption would otherwise reach up under Skip and Menu.
      lineHeight: '1',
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
    this.shade = CAPTION_SHADE;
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
    this.scream?.destroy();
    this.scream = undefined;
    this.mottle?.destroy();
    this.mottle = undefined;
    for (const p of this.puffs) p.image.destroy();
    this.puffs = [];
    for (const key of [MOTTLE_KEY, PUFF_KEY]) {
      if (refs?.textures?.exists?.(key)) refs.textures.remove?.(key);
    }
    refs?.cam?.off(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.complete, this);
    refs?.cam?.resetFX?.();
    refs?.tweens?.killAll();
    refs?.time?.removeAllEvents();
  }
}
