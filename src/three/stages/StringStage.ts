/**
 * The chapter 12 string in 3D (T-1760): a glowing line between Tachyon (left) and Tera
 * (right) with a rider bead at `progress` (gone while it would touch a face), in front of the
 * wormhole backdrop (whose own thin line is hidden here). It sits high and far back, so it is
 * not taken for the 2D string the player steers. Shape and glow come from core/stringResonance; this stage adds the clock,
 * the smoothing and the meshes. The two faces are turned to meet each other's eyes. At the largest Text size, and at every other size in a small
 * window, the pair and its string are drawn higher and smaller, clear of the DOM text and
 * buttons. In smaller windows still the two also move in from Keep going's corner, and where
 * the words are near a tug only pulls the string down. The stage never mounts itself: ThreeHost
 * does, and calls `dispose()` on scene shutdown.
 */
import type * as THREE from 'three';
import {
  TUG_ATTACK_MS,
  TUG_RELEASE_MS,
  displacement,
  glowLevel,
  harmonicCount,
  sampleString,
  tugEnvelope,
} from '../../core/stringResonance';
import { DESIGN_WIDTH } from '../../core/design';
import { TEXT_SCALE } from '../../core/settings';
import { UI_SCALE_MIN } from '../../core/uiScale';
import { MAX_STEP_MS, ThreeStage, type ThreeModule } from '../ThreeStage';
import { collectGltfResources } from '../assets/GltfAssets';
import { CastOrb } from '../cast/CastOrb';
import { BOB_AMPLITUDE } from '../cast/castLooks';
import { MAX_FADE_HZ, buildBackdrop, dotPixels } from './backdrops';

export interface StringStageState {
  /** 0 (left end) to 1 (right end). */
  readonly progress: number;
  /** Tugs so far in this attempt; 0 means none, whatever `msSinceTug` says. */
  readonly tugs: number;
  readonly msSinceTug: number;
  readonly reachedCount: number;
}

export interface StringStageOptions {
  readonly reducedMotion?: boolean;
}

/** World height of the resting string, and how far it swings either side. */
export const STRING_Y = 4;
export const STRING_AMPLITUDE = 0.8;

const STRING_Z = -8;
const HALF_LENGTH = 5.5;
const ORB_X = 6;
const ORB_SCALE = 0.55;
const BEAD_RADIUS = 0.18;
/**
 * Kept between the bead and a face, in world units. An orb is nearer the edge of the view than
 * its centre suggests (perspective), so a gap much smaller than this still touches on screen.
 */
const BEAD_GAP = 0.08;
const POINTS = 97;
const STRING_COLOUR = 0xffd27a;
const BEAD_COLOUR = 0xfff4d6;
const CAMERA_FOV = 40;
const CAMERA_Z = 8;
/**
 * Above normal Text size the mission line can come down over the two faces, and at the largest
 * size Keep going comes in over Tachyon's. One rule for it: the two, their string and the bead
 * are drawn smaller, at the same depth, with the resting string higher: between the progress
 * bar and the line. These are its values at the largest size, in every window.
 */
const LARGEST_TEXT_SCALE = 0.85;
const LARGEST_TEXT_Y = 4.85;
/**
 * At normal, large and huge the rule holds only for a canvas narrower than this (CSS px): in a
 * wider one the line ends short of the faces where they usually are.
 */
const NARROW_CANVAS = { normal: 600, large: 745, huge: 880 } as const;
/** The line's top in such a canvas, in CSS px at text scale 1: 3rem at UI scale 0.75. */
const LINE_TOP_CSS = 36;
/** World units from the middle of the view to its top edge, at the pair's depth: 360 design px. */
const HALF_VIEW = (CAMERA_Z - STRING_Z) * Math.tan((CAMERA_FOV * Math.PI) / 360);
const PX_PER_WORLD = 360 / HALF_VIEW;
/** From a face's resting centre to its furthest point, bob included, in design px at scale 1. */
const FACE_REACH_PX = (ORB_SCALE + BOB_AMPLITUDE) * PX_PER_WORLD;
/** Where the top of a moved face is kept (design px): just under the progress bar. */
const FACE_TOP_PX = 25;
/**
 * In a small window Keep going takes the top-left corner at the win. Its focus ring reaches in,
 * in CSS px, 2.5rem (40px times the text scale) and 48px: the mission line's side room.
 */
const KEEP_REACH_REM_PX = 40;
const KEEP_REACH_CSS = 48;
/** CSS px of air between that ring and Tachyon's face. */
const KEEP_GAP_CSS = 2;
/** The two never come nearer the middle than this (world units): a tiny canvas has no room. */
const MIN_ORB_X = 1.5;
/**
 * How far each face turns on from the camera towards the other: a step this long towards the
 * other is added to a step of 1 towards the camera. About 17 degrees: more reads as a profile.
 */
const FACE_LEAN = 0.35;
/**
 * A canvas narrower than this (CSS px) keeps its words at the same size while the picture
 * shrinks, so in the usual place a tugged string would swing up into the mission line.
 */
const WORDS_SHRINK_FROM = UI_SCALE_MIN * DESIGN_WIDTH;

/** Fastest the core envelope itself rises and falls, per ms; the stage never moves faster. */
const ENV_RISE_PER_MS = 1.5 / TUG_ATTACK_MS;
const ENV_FALL_PER_MS = 1.5 / TUG_RELEASE_MS;
/** Brightness crosses its whole range in half a fade cycle, and turns no sooner than that. */
const GLOW_HALF_CYCLE_MS = 1000 / (2 * MAX_FADE_HZ);
/** Differences too small to see must not count as a turn. */
const GLOW_DEAD_BAND = 0.001;

export class StringStage extends ThreeStage {
  readonly camera: THREE.PerspectiveCamera;
  reducedMotion: boolean;
  private state: StringStageState = { progress: 0, tugs: 0, msSinceTug: 0, reachedCount: 0 };
  private lastMs: number | null = null;
  /** Own clock: advances at most MAX_STEP_MS per update, so a pause cannot make a jump. */
  private clockMs = 0;
  /** Smoothed tug strength, 0 to 1. */
  private envelope = 0;
  private glow = glowLevel(0, 0);
  private glowDirection = 0;
  private glowTurnedAtMs = 0;
  private readonly samples = new Float32Array(POINTS);
  private readonly positions: THREE.BufferAttribute;
  private readonly bead: THREE.Mesh;
  private readonly tinted: { material: THREE.Material & { color: THREE.Color }; hex: number }[];
  private readonly orbs: CastOrb[];
  private readonly backdrop: THREE.Object3D;
  /** The two orbs, the string and the bead, so that they move as one. */
  private readonly pair: THREE.Group;
  /** The canvas width in CSS px; unknown (never narrow) until the host says. */
  private canvasWidth = Number.POSITIVE_INFINITY;
  /** The line and its glow, narrowed together when the two move in. */
  private readonly thread: THREE.Object3D[];
  /** How far each of the two is from the middle, before the pair's scale. */
  private orbX = ORB_X;
  /** Set where a tug only pulls the string down, away from the words above it. */
  private bowed = false;

  constructor(three: ThreeModule, options: StringStageOptions = {}) {
    super(three);
    this.reducedMotion = options.reducedMotion ?? false;
    this.camera = new three.PerspectiveCamera(CAMERA_FOV, 16 / 9, 0.1, 200);
    this.camera.position.set(0, 0, CAMERA_Z);

    try {
      this.backdrop = buildBackdrop(three, 'wormhole');
      this.backdrop.name = 'backdrop-wormhole';
      this.scene.add(this.backdrop);
      // Its own thin line would read as part of the playfield. Hidden, not removed, so it is
      // still collected below and disposed with the rest.
      this.backdrop.traverse((node) => {
        if (node instanceof three.Line) node.visible = false;
      });
      // The backdrop only: a scene-wide walk would also take the orbs' shared sphere.
      this.adopt(collectGltfResources({ scene: this.backdrop as THREE.Group }));
      this.pair = new three.Group();
      this.pair.name = 'string-pair';
      this.scene.add(this.pair);

      // An orb shares ref-counted geometry, so only its own dispose() may free it.
      this.orbs = (
        [
          ['tachyon', -ORB_X],
          ['tera', ORB_X],
        ] as const
      ).map(([id, x]) => {
        const orb = this.own(new CastOrb(three, id, STRING_Y));
        orb.mesh.position.set(x, STRING_Y, STRING_Z);
        orb.setBaseScale(ORB_SCALE);
        this.pair.add(orb.mesh);
        return orb;
      });

      const points = new Float32Array(POINTS * 3);
      for (let i = 0; i < POINTS; i++) {
        points.set([HALF_LENGTH * ((2 * i) / (POINTS - 1) - 1), STRING_Y, STRING_Z], i * 3);
      }
      const geometry = this.own(new three.BufferGeometry());
      this.positions = new three.BufferAttribute(points, 3);
      this.positions.setUsage(three.DynamicDrawUsage);
      geometry.setAttribute('position', this.positions);

      const lineMaterial = this.own(new three.LineBasicMaterial());
      const line = new three.Line(geometry, lineMaterial);
      line.name = 'string-line';

      // The glow is a soft dot on every point of the same geometry, so one write moves both.
      const dot = this.own(new three.DataTexture(dotPixels(), 16, 16, three.RGBAFormat));
      dot.needsUpdate = true;
      const glowMaterial = this.own(
        new three.PointsMaterial({
          map: dot,
          size: 0.7,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
          blending: three.AdditiveBlending,
        }),
      );
      const halo = new three.Points(geometry, glowMaterial);
      halo.name = 'string-glow';

      const beadMaterial = this.own(new three.MeshBasicMaterial());
      beadMaterial.color.setHex(BEAD_COLOUR, three.LinearSRGBColorSpace);
      this.bead = new three.Mesh(
        this.own(new three.SphereGeometry(BEAD_RADIUS, 16, 12)),
        beadMaterial,
      );
      this.bead.name = 'string-bead';
      this.bead.position.set(-HALF_LENGTH, STRING_Y, STRING_Z);
      this.pair.add(line, halo, this.bead);
      this.thread = [line, halo];

      this.tinted = [
        { material: lineMaterial, hex: STRING_COLOUR },
        { material: glowMaterial, hex: STRING_COLOUR },
      ];
      this.tint();
    } catch (error) {
      // Nobody gets a handle on a half-built stage, so it frees what it made itself.
      try {
        this.dispose();
      } catch {
        // the first error is the one worth reporting
      }
      throw error;
    }
  }

  /** The game's latest snapshot. It takes effect at the next update(). */
  setState(state: StringStageState): void {
    this.state = state;
  }

  setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
  }

  override resize(width: number, height: number): void {
    super.resize(width, height);
    if (Number.isFinite(width) && width > 0) this.canvasWidth = width;
  }

  override update(timeMs: number): void {
    if (this.isDisposed || !Number.isFinite(timeMs)) return;
    const dt = this.lastMs === null ? 0 : Math.max(0, timeMs - this.lastMs);
    this.lastMs = timeMs;
    const step = Math.min(dt, MAX_STEP_MS);
    this.clockMs += step;

    const { progress, tugs, msSinceTug, reachedCount } = this.state;
    const tugged = tugs > 0;
    this.followTug(
      tugged ? tugEnvelope(msSinceTug) : 0,
      tugged && msSinceTug <= TUG_ATTACK_MS,
      step,
    );
    // Reduced motion: the tug is one steady brighter level for as long as it lasts.
    const lit = tugged && msSinceTug < TUG_ATTACK_MS + TUG_RELEASE_MS ? 1 : 0;
    this.fadeGlow(glowLevel(progress, this.reducedMotion ? lit : this.envelope), step);
    this.tint();
    this.placePair();
    this.shapeString(harmonicCount(reachedCount), progress);

    const fade = this.backdrop.userData.update as
      ((elapsedSeconds: number, reducedMotion: boolean) => void) | undefined;
    fade?.(this.clockMs / 1000, this.reducedMotion);
    for (const orb of this.orbs) orb.update(this.clockMs, this.reducedMotion);
  }

  /**
   * Moves the envelope towards `target` at a limited rate. A new tug restarts the core
   * envelope at 0, so while it is still attacking the string never sags: it waits for the
   * new tug to catch up.
   */
  private followTug(target: number, attacking: boolean, step: number): void {
    if (target > this.envelope) {
      this.envelope = Math.min(target, this.envelope + ENV_RISE_PER_MS * step);
    } else if (!attacking) {
      this.envelope = Math.max(target, this.envelope - ENV_FALL_PER_MS * step);
    }
  }

  /**
   * Brightness only fades, and turns round at most once per half cycle of MAX_FADE_HZ, so
   * very fast tugging cannot make it flicker.
   */
  private fadeGlow(target: number, step: number): void {
    const gap = Math.abs(target - this.glow);
    if (gap < GLOW_DEAD_BAND || step <= 0) return;
    const direction = Math.sign(target - this.glow);
    if (direction !== this.glowDirection) {
      const tooSoon = this.clockMs - this.glowTurnedAtMs < GLOW_HALF_CYCLE_MS;
      if (this.glowDirection !== 0 && tooSoon) return;
      this.glowDirection = direction;
      this.glowTurnedAtMs = this.clockMs;
    }
    const most = step / GLOW_HALF_CYCLE_MS;
    this.glow = gap <= most ? target : this.glow + direction * most;
  }

  /** Read on each update: the Text size can change from the Menu while the game is up. */
  private placePair(): void {
    const size =
      typeof document === 'undefined'
        ? null
        : document.documentElement?.getAttribute('data-text-size');
    const text = size === 'large' || size === 'huge' || size === 'max' ? size : 'normal';
    const { scale, y } = this.placing(text);
    this.pair.scale.setScalar(scale);
    this.pair.position.set(0, y - scale * STRING_Y, STRING_Z * (1 - scale));
    this.bowed = scale === 1 && this.canvasWidth < WORDS_SHRINK_FROM;

    // The two stay as far apart as Keep going's corner allows, the string joined to both.
    const keep = KEEP_REACH_REM_PX * TEXT_SCALE[text] + KEEP_REACH_CSS + KEEP_GAP_CSS;
    const room = DESIGN_WIDTH / 2 - (keep * DESIGN_WIDTH) / this.canvasWidth;
    const most = room / (scale * PX_PER_WORLD) - ORB_SCALE;
    this.orbX = Math.min(ORB_X, Math.max(MIN_ORB_X, most));
    for (const [i, orb] of this.orbs.entries()) {
      const side = 2 * i - 1;
      orb.mesh.position.x = side * this.orbX;
      this.turnFace(orb.mesh, side, side * this.orbX * scale, y);
    }
    for (const part of this.thread) part.scale.x = this.stringScale();
  }

  /**
   * Turns a face (+Z) to the camera and then a little towards the other one, so that the two
   * meet each other's eyes. `side` is -1 for the left one and 1 for the right; `x` and `y` are
   * where it rests in the world, at depth STRING_Z whatever the pair's scale. The bob is left
   * out, so a face does not nod.
   */
  private turnFace(face: THREE.Object3D, side: number, x: number, y: number): void {
    const depth = CAMERA_Z - STRING_Z;
    const distance = Math.hypot(x, y, depth);
    const across = -x / distance - side * FACE_LEAN;
    const up = -y / distance;
    const ahead = depth / distance;
    // Turned, then tipped: never rolled, so the eyes stay level.
    face.rotation.set(
      Math.atan2(-up, Math.hypot(across, ahead)),
      Math.atan2(across, ahead),
      0,
      'YXZ',
    );
  }

  /** The string ends as far inside each face as it does with the two fully apart. */
  private stringScale(): number {
    return (this.orbX - (ORB_X - HALF_LENGTH)) / HALF_LENGTH;
  }

  /** How big the pair is drawn, and the world height of its resting string. */
  private placing(text: keyof typeof TEXT_SCALE): { scale: number; y: number } {
    if (text === 'max') return { scale: LARGEST_TEXT_SCALE, y: LARGEST_TEXT_Y };
    if (this.canvasWidth >= NARROW_CANVAS[text]) return { scale: 1, y: STRING_Y };
    // The line stays put in CSS px while the faces scale with the canvas: fit them above it.
    const lineTop = (LINE_TOP_CSS * TEXT_SCALE[text] * DESIGN_WIDTH) / this.canvasWidth;
    const scale = Math.min(LARGEST_TEXT_SCALE, (lineTop - FACE_TOP_PX) / (2 * FACE_REACH_PX));
    return { scale, y: (360 - FACE_TOP_PX - scale * FACE_REACH_PX) / PX_PER_WORLD };
  }

  private tint(): void {
    for (const { material, hex } of this.tinted) {
      material.color.setHex(hex, this.three.LinearSRGBColorSpace).multiplyScalar(this.glow);
    }
  }

  private shapeString(harmonics: number, progress: number): void {
    const reduced = this.reducedMotion;
    sampleString(this.samples, this.clockMs, harmonics, this.envelope, reduced);
    for (let i = 0; i < POINTS; i++) {
      const height = this.bend(i / (POINTS - 1), this.samples[i]!);
      this.positions.setY(i, STRING_Y + STRING_AMPLITUDE * height);
    }
    this.positions.needsUpdate = true;
    const u = Number.isNaN(progress) ? 0 : Math.min(1, Math.max(0, progress));
    this.bead.position.x = this.stringScale() * HALF_LENGTH * (2 * u - 1);
    const height = displacement(u, this.clockMs, harmonics, this.envelope, reduced);
    this.bead.position.y = STRING_Y + STRING_AMPLITUDE * this.bend(u, height);
    // The string ends inside the faces: there the bead shrinks away, so it never sits on one.
    const room = this.orbX - ORB_SCALE - BEAD_GAP - Math.abs(this.bead.position.x);
    const size = Math.min(1, Math.max(0, room / BEAD_RADIUS));
    this.bead.scale.setScalar(size);
    this.bead.visible = size > 0;
  }

  /**
   * The string's height at `u` for a displacement. Bowed, it swings half as far about a curve
   * pulled down by the tug's strength, which keeps every point at or under the resting line.
   */
  private bend(u: number, height: number): number {
    if (!this.bowed || this.reducedMotion) return height;
    return height / 2 - this.envelope * Math.sin(Math.PI * u);
  }
}
