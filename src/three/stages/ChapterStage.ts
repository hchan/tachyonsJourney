/**
 * A chapter's 3D scene built from its `art` manifest (T-0413), or from a story beat's staging of
 * it (`beatArt`). The backdrop and every
 * prop and cast member is an ArtSlot: a procedural stand-in now, the catalogued model once
 * one exists. Props turn slowly; reduced motion slows them to REDUCED_MOTION_FACTOR.
 * Motion is a function of loop time, with no scale pop. The stage never mounts itself:
 * ThreeHost does, and calls `dispose()` on scene shutdown.
 */
import type * as THREE from 'three';
import type { StagedArt } from '../../story/types';
import { MAX_STEP_MS, ThreeStage, type ThreeModule } from '../ThreeStage';
import { ArtSlot, type ArtSlotOptions } from '../assets/ArtSlot';
import { buildPropLook } from '../assets/propLooks';
import { CastOrb } from '../cast/CastOrb';
import { CAST_IDS, type CastId } from '../cast/castLooks';
import { buildBackdrop, hashId } from './backdrops';
import { REDUCED_MOTION_FACTOR } from './PlanetStage';

export interface ChapterStageOptions {
  readonly reducedMotion?: boolean;
  /** Full turns per minute for props at normal motion. */
  readonly turnsPerMinute?: number;
  readonly catalog?: ArtSlotOptions['catalog'];
  readonly resolveUrl?: ArtSlotOptions['resolveUrl'];
  readonly source?: ArtSlotOptions['source'];
}

/*
 * Framing (T-1937). The camera sees about 10.35 x 5.82 world units at z = 0 and 16:9. The DOM
 * dialogue box covers the bottom quarter, so the cast stand just below the middle and the props
 * hang above them, except a `ground` prop, which stands low beside the cast (T-1959).
 */
const CAST_Y = -0.4;
const CAST_MAX_SCALE = 0.78;
const CAST_MAX_SPACING = 2.6;
/** Widest distance between the outer two cast centres. */
const CAST_ROW_WIDTH = 7.6;
/** An orb's scale as a share of the spacing, so speaking neighbours never touch. */
const CAST_SCALE_PER_SPACING = 0.38;
/** Lowest prop height; a per-slot jitter adds up to PROP_JITTER. */
const PROP_Y = 1.55;
const PROP_JITTER = 0.2;
const PROP_MAX_SPACING = 4.4;
const PROP_ROW_WIDTH = 8;
/** A `ground` prop's height, and how far its centre stands out from the end of the cast row. */
const GROUND_Y = -0.6;
const GROUND_GAP = 1.1;
/** Centre distance of a joined pair, in scales: they overlap, and each face stays clear. */
const JOINED_GAP = 1.6;
/** Each of the two leans in towards the other, in radians. */
const JOINED_LEAN = 0.1;
/** The one soft glow behind a joined pair: width and height in scales, and its strength. */
const JOINED_GLOW_SIZE = [7, 5] as const;
const JOINED_GLOW_OPACITY = 0.8;
const JOINED_GLOW_RGB = [255, 176, 92] as const;
const JOINED_GLOW_PIXELS = 64;
/** Speakers who are a cast member under another name. */
const SPEAKER_CAST: Readonly<Record<string, string>> = { 'girl-tachyon': 'tera' };

/**
 * RGBA pixels of the joined pair's glow. The orbs hide its middle, so it stays strong further out
 * than a backdrop's `glowPixels` and reaches nothing smoothly at the rim.
 */
function warmPixels(size: number): Uint8Array {
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const u = (((i % size) + 0.5) / size) * 2 - 1;
    const v = ((Math.floor(i / size) + 0.5) / size) * 2 - 1;
    const alpha = Math.max(0, 1 - (u * u + v * v)) ** 2;
    pixels.set([...JOINED_GLOW_RGB, Math.round(alpha * 255)], i * 4);
  }
  return pixels;
}

/** Distance between neighbours in a centred row of `count`. */
function rowSpacing(count: number, width: number, max: number): number {
  return Math.min(max, width / Math.max(count - 1, 1));
}

export class ChapterStage extends ThreeStage {
  readonly camera: THREE.PerspectiveCamera;
  readonly slots: readonly ArtSlot[];
  private readonly spinning: THREE.Object3D[] = [];
  private readonly turnsPerMinute: number;
  reducedMotion: boolean;
  private lastMs: number | null = null;
  /** Own clock: advances at most MAX_STEP_MS per update, so a pause cannot make a jump. */
  private clockMs = 0;
  private angle = 0;
  private readonly orbs: CastOrb[] = [];
  private readonly joined: StagedArt['joined'];
  private backdrop: THREE.Object3D | null = null;

  constructor(three: ThreeModule, art: StagedArt | undefined, options: ChapterStageOptions = {}) {
    super(three);
    this.joined = art?.joined;
    this.turnsPerMinute = options.turnsPerMinute ?? 1;
    this.reducedMotion = options.reducedMotion ?? false;
    this.camera = new three.PerspectiveCamera(40, 16 / 9, 0.1, 200);
    this.camera.position.set(0, 0, 8);

    const slotBase = {
      stage: this,
      three,
      catalog: options.catalog,
      resolveUrl: options.resolveUrl,
      source: options.source,
      reducedMotion: () => this.reducedMotion,
    };
    const slots: ArtSlot[] = [];
    const add = (
      id: string,
      x: number,
      y: number,
      spins: boolean,
      build: ArtSlotOptions['placeholder'],
      placeholderDispose?: () => void,
    ) => {
      const slot = new ArtSlot({ ...slotBase, id, placeholder: build, placeholderDispose });
      slot.root.position.set(x, y, 0);
      this.scene.add(slot.root);
      if (spins) this.spinning.push(slot.root);
      slots.push(slot);
    };

    add(art?.backdrop ?? 'backdrop-none', 0, 0, false, (t) => {
      this.backdrop = buildBackdrop(t, art?.backdrop ?? 'backdrop-none');
      return this.backdrop;
    });

    const props = art?.props ?? [];
    const cast = art?.cast ?? [];
    const spacing = rowSpacing(cast.length, CAST_ROW_WIDTH, CAST_MAX_SPACING);
    const scale = Math.min(CAST_MAX_SCALE, spacing * CAST_SCALE_PER_SPACING);
    // A joined pair stands closer than other neighbours; the row stays centred.
    const offsets = [0];
    for (let i = 1; i < cast.length; i++) {
      const pair = cast[i - 1] === this.joined?.[0] && cast[i] === this.joined?.[1];
      offsets.push(offsets[i - 1]! + (pair ? scale * JOINED_GAP : spacing));
    }
    const xs = offsets.map((o) => o - offsets[offsets.length - 1]! / 2);

    const hanging = props.filter((p) => p.slot !== 'ground').length;
    const propSpacing = rowSpacing(hanging, PROP_ROW_WIDTH, PROP_MAX_SPACING);
    const beside = Math.abs(xs[0]!) + scale + GROUND_GAP;
    let hung = 0;
    let grounded = 0;
    props.forEach((prop) => {
      let x: number;
      let y: number;
      if (prop.slot === 'ground') {
        // Left of the cast first, then right.
        x = grounded++ % 2 === 0 ? -beside : beside;
        y = GROUND_Y;
      } else {
        x = (hung++ - (hanging - 1) / 2) * propSpacing;
        y = PROP_Y + ((hashId(prop.slot) % 100) / 100) * PROP_JITTER;
      }
      add(prop.id, x, y, true, (t) => buildPropLook(t, prop.id, 0.7));
    });
    cast.forEach((id, i) => {
      const x = xs[i]!;
      if ((CAST_IDS as readonly string[]).includes(id)) {
        // The orb shares ref-counted geometry, so only orb.dispose() may free it (once).
        let orb: CastOrb | null = null;
        add(
          id,
          x,
          CAST_Y,
          false,
          (t) => {
            orb = new CastOrb(t, id as CastId);
            orb.setBaseScale(scale);
            orb.setMood(art?.moods?.[id]);
            this.orbs.push(orb);
            return orb.mesh;
          },
          () => orb?.dispose(),
        );
      } else {
        add(id, x, CAST_Y, false, (t) => this.stand(t, scale, 0xffcc88));
      }
    });
    this.slots = slots;
    this.joinPair(three, cast, xs, scale);

    const light = this.own(new three.DirectionalLight(0xffffff, 2));
    light.position.set(4, 3, 5);
    const ambient = this.own(new three.AmbientLight(0xffffff, 0.4));
    this.scene.add(light, ambient);
  }

  /** Leans a joined pair together and puts one still, warm glow behind them. */
  private joinPair(
    three: ThreeModule,
    cast: readonly string[],
    xs: readonly number[],
    scale: number,
  ): void {
    if (!this.joined) return;
    const [left, right] = this.joined.map((id) => cast.indexOf(id)) as [number, number];
    if (left < 0 || right < 0) return;
    for (const orb of this.orbs) {
      if (orb.id === this.joined[0]) orb.mesh.rotation.z = -JOINED_LEAN;
      if (orb.id === this.joined[1]) orb.mesh.rotation.z = JOINED_LEAN;
    }
    const size = JOINED_GLOW_PIXELS;
    const map = this.own(new three.DataTexture(warmPixels(size), size, size));
    map.colorSpace = three.SRGBColorSpace;
    map.magFilter = three.LinearFilter;
    map.minFilter = three.LinearFilter;
    map.needsUpdate = true;
    const material = this.own(
      new three.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        opacity: JOINED_GLOW_OPACITY,
      }),
    );
    const [w, h] = JOINED_GLOW_SIZE;
    const glow = new three.Mesh(
      this.own(new three.PlaneGeometry(w * scale, h * scale)),
      material,
    );
    glow.name = 'joined-glow';
    glow.position.set((xs[left]! + xs[right]!) / 2, CAST_Y, -scale - 0.1);
    this.scene.add(glow);
  }

  /** Procedural stand-in for a prop or cast member. The slot adopts its resources. */
  private stand(three: ThreeModule, size: number, color: number): THREE.Object3D {
    return new three.Mesh(
      new three.IcosahedronGeometry(size, 1),
      new three.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true }),
    );
  }

  /** Starts every slot's model load. Never rejects. */
  loadArt(): Promise<void> {
    return Promise.all(this.slots.map((s) => s.load())).then(() => undefined);
  }

  /**
   * The orb with this cast id speaks. StoryScene passes lowercased ids. With no exact match, the
   * single orb whose id starts with `<id>-` speaks (`garry` lights `garry-green`), and
   * `girl-tachyon` lights `tera`. A joined pair speaking together (`harry-and-helen`) lights
   * both. Null, the narrator, an off-stage id or another shared speaker quiets all.
   */
  highlightSpeaker(id: string | null): void {
    const targets = this.speakers(id);
    for (const orb of this.orbs) orb.setSpeaking(targets.includes(orb.id));
  }

  private speakers(id: string | null): readonly string[] {
    if (id === null) return [];
    if (this.joined && id === this.joined.join('-and-')) return this.joined;
    const name = SPEAKER_CAST[id] ?? id;
    if (this.orbs.some((o) => o.id === name)) return [name];
    const matches = this.orbs.filter((o) => o.id.startsWith(`${name}-`));
    return matches.length === 1 ? [matches[0]!.id] : [];
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  override dispose(): void {
    // Drop the orbs first so a late update() cannot pose a freed orb.
    this.orbs.length = 0;
    super.dispose();
  }

  override update(timeMs: number): void {
    if (this.isDisposed || !Number.isFinite(timeMs)) return;
    const dt = this.lastMs === null ? 0 : Math.max(0, timeMs - this.lastMs);
    this.lastMs = timeMs;
    const step = Math.min(dt, MAX_STEP_MS);
    this.clockMs += step;
    const factor = this.reducedMotion ? REDUCED_MOTION_FACTOR : 1;
    const turns = (step / 60_000) * this.turnsPerMinute * factor;
    this.angle = (this.angle + turns * Math.PI * 2) % (Math.PI * 2);
    for (const obj of this.spinning) obj.rotation.y = this.angle;
    const fade = this.backdrop?.userData.update as
      ((elapsedSeconds: number, reducedMotion: boolean) => void) | undefined;
    fade?.(this.clockMs / 1000, this.reducedMotion);
    for (const orb of this.orbs) orb.update(this.clockMs, this.reducedMotion);
    this.bobTogether();
    for (const slot of this.slots) slot.update(this.clockMs);
  }

  /** The orbs bob out of step; a joined pair moves as one, on the left one's bob. */
  private bobTogether(): void {
    if (!this.joined) return;
    const left = this.orbs.find((o) => o.id === this.joined![0]);
    const right = this.orbs.find((o) => o.id === this.joined![1]);
    if (left && right) right.mesh.position.y = left.mesh.position.y;
  }
}
