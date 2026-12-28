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
import { CastOrb, EAR_RADIUS, EAR_Y, SPEAK_SCALE } from '../cast/CastOrb';
import { BOB_AMPLITUDE, CAST_IDS, CAST_LOOKS, type CastId } from '../cast/castLooks';
import { PLANET_DISC, buildBackdrop, hashId, placePlanet, type Disc } from './backdrops';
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
 * hang above them, except a `ground` prop, which stands low beside the cast (T-1959). A taller
 * box (small window, large text) makes `frame()` lift the cast clear of it (T-2056).
 */
const CAMERA_FOV = 40;
const CAMERA_Z = 8;
/** Half the height the camera sees at z = 0. */
const HALF_HEIGHT = CAMERA_Z * Math.tan((CAMERA_FOV * Math.PI) / 360);
const HALF_WIDTH = (HALF_HEIGHT * 16) / 9;
/** A lifted picture stays this far inside the sides of the frame. */
const SIDE_MARGIN = 0.15;
const LEFT_EDGE = SIDE_MARGIN - HALF_WIDTH;
/** How far right a lifted picture may reach beside the planet backdrop, short of its edge. */
const BESIDE_PLANET = 2.4;
/** Least sky between the lowest face and the box, in world units (6 px at 720). */
const BOX_GAP = 0.05;
/** A planet that rises above a tall box keeps at least this share of its height above it. */
const PLANET_SHOWN = 0.75;
/** Sky kept round a risen planet: from the cast, the Menu button and the side of the frame. */
const PLANET_CLEAR = 0.1;
/** The smallest a risen planet gets, in percent of its usual size. */
const PLANET_MIN_PERCENT = 30;
/*
 * The Menu button, going by the sound caption's line above the free band: it ends at most this
 * share of the height lower, and is at most MENU_WIDE of the width for each share of the height
 * down to its lower edge. Measured in the game at 1280x720, 640x360 and 480x270.
 */
const MENU_UNDER_CAPTION = 0.07;
const MENU_WIDE = 0.65;
/** The cast are not shrunk below this to stay under the sound caption: it only shows briefly. */
const CAPTION_MIN_SCALE = 0.7;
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
/** In a lifted picture a hanging prop comes down beside the cast: its height, and the sky between. */
const SIDE_Y = CAST_Y + 0.15;
const SIDE_GAP = 0.25;
/** Centre distance of a joined pair, in scales: they overlap, and each face stays clear. */
const JOINED_GAP = 1.6;
/** Each of the two leans in towards the other, in radians. */
const JOINED_LEAN = 0.1;
/** The one soft glow behind a joined pair: width and height in scales, and its strength. */
const JOINED_GLOW_SIZE = [7, 5] as const;
const JOINED_GLOW_OPACITY = 0.8;
const JOINED_GLOW_RGB = [255, 176, 92] as const;
const JOINED_GLOW_PIXELS = 64;
/** A friend who leaves fades for this long (the second under reduced motion)... */
const LEAVE_FADE_MS = 1000;
const LEAVE_FADE_REDUCED_MS = 300;
/** ...and then those who stay glide to their new places, never under reduced motion. */
const LEAVE_MOVE_MS = 1000;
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

/** The height at z = 0 that shows this share of the way down the picture. */
function atShare(share: number): number {
  return HALF_HEIGHT * (1 - 2 * share);
}

/**
 * Where the planet stands in a lifted picture: raised until PLANET_SHOWN of it is above the box,
 * and only as small as it must be to fit between the picture's right end, the frame and Menu.
 */
function risenPlanet(front: number, { top, bottom }: ClearBand): Disc {
  const menuBottom = top + MENU_UNDER_CAPTION;
  const menuLeft = HALF_WIDTH * (1 - 2 * MENU_WIDE * menuBottom);
  let disc = PLANET_DISC;
  for (let percent = 100; percent >= PLANET_MIN_PERCENT; percent -= 2) {
    const r = (PLANET_DISC.r * percent) / 100;
    const y = Math.max(PLANET_DISC.y, atShare(bottom) + r * (2 * PLANET_SHOWN - 1));
    // Level with Menu it stands to the left; lower, only the button's corner is in its way.
    const clear = r + PLANET_CLEAR;
    const under = Math.max(0, atShare(menuBottom) - y);
    const beside = under < clear ? menuLeft - Math.sqrt(clear ** 2 - under ** 2) : Infinity;
    const x = Math.min(PLANET_DISC.x, beside, HALF_WIDTH - clear);
    disc = { x, y, r };
    if (x - clear >= front && y + clear <= HALF_HEIGHT) break;
  }
  return disc;
}

/** Distance between neighbours in a centred row of `count`. */
function rowSpacing(count: number, width: number, max: number): number {
  return Math.min(max, width / Math.max(count - 1, 1));
}

/** The cast row: every orb's scale, and the x of each member in a centred row. */
function castRow(
  cast: readonly string[],
  joined: StagedArt['joined'],
): { readonly scale: number; readonly xs: readonly number[] } {
  const spacing = rowSpacing(cast.length, CAST_ROW_WIDTH, CAST_MAX_SPACING);
  const scale = Math.min(CAST_MAX_SCALE, spacing * CAST_SCALE_PER_SPACING);
  // A joined pair stands closer than other neighbours; the row stays centred.
  const offsets = [0];
  for (let i = 1; i < cast.length; i++) {
    const pair = cast[i - 1] === joined?.[0] && cast[i] === joined?.[1];
    offsets.push(offsets[i - 1]! + (pair ? scale * JOINED_GAP : spacing));
  }
  return { scale, xs: offsets.map((o) => o - offsets[offsets.length - 1]! / 2) };
}

/** Eases a share of the way, 0 to 1, in and out. */
function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * The part of the picture the DOM leaves free, as shares of its height counted from the top:
 * from the lower edge of the sound caption to the upper edge of the dialogue box.
 */
export interface ClearBand {
  readonly top: number;
  readonly bottom: number;
}

/** A prop's usual place, and how far it reaches from its centre. */
interface PlacedProp {
  readonly root: THREE.Object3D;
  readonly ground: boolean;
  readonly x: number;
  readonly y: number;
  readonly half: number;
  readonly below: number;
  readonly above: number;
}

/** One cast member's place in the row, and how far gone. */
interface Friend {
  readonly id: string;
  readonly slot: ArtSlot;
  leaving: boolean;
  /** 0 to 1, when the slot is hidden. */
  faded: number;
}

/** Those who stay, on their way to the smaller row. */
interface Move {
  progress: number;
  readonly steps: readonly {
    readonly root: THREE.Object3D;
    readonly x: readonly [from: number, to: number];
    readonly scale: readonly [from: number, to: number];
  }[];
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
  private readonly friends: Friend[] = [];
  private move: Move | null = null;
  private joinedGlow: THREE.Object3D | null = null;
  private readonly props: PlacedProp[] = [];
  /** Holds cast, props and glow while the picture is lifted; otherwise they sit in the scene. */
  private readonly lifted: THREE.Group;
  /** The furthest right a lifted picture reaches: the frame, or the planet's edge. */
  private readonly rightEdge: number;
  /** How far the cast row reaches: sideways, down and up (a bob and a speaker's growth included). */
  private readonly row: { readonly half: number; readonly low: number; readonly high: number };
  /** The orb scale the row was built with; a later row scales the slots against it. */
  private readonly builtScale: number;
  /*
   * Fading blends by a constant, so it works on any material, the cast shader included (which
   * writes alpha 1 and has no opacity).
   */
  private readonly fadeBlend: Pick<THREE.Material, 'blending' | 'blendSrc' | 'blendDst'>;

  constructor(three: ThreeModule, art: StagedArt | undefined, options: ChapterStageOptions = {}) {
    super(three);
    this.joined = art?.joined;
    this.fadeBlend = {
      blending: three.CustomBlending,
      blendSrc: three.ConstantAlphaFactor,
      blendDst: three.OneMinusConstantAlphaFactor,
    };
    this.turnsPerMinute = options.turnsPerMinute ?? 1;
    this.reducedMotion = options.reducedMotion ?? false;
    this.camera = new three.PerspectiveCamera(CAMERA_FOV, 16 / 9, 0.1, 200);
    this.camera.position.set(0, 0, CAMERA_Z);
    this.lifted = new three.Group();
    this.rightEdge = art?.backdrop === 'planet' ? BESIDE_PLANET : -LEFT_EDGE;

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
      return slot;
    };

    add(art?.backdrop ?? 'backdrop-none', 0, 0, false, (t) => {
      this.backdrop = buildBackdrop(t, art?.backdrop ?? 'backdrop-none');
      return this.backdrop;
    });

    const props = art?.props ?? [];
    const cast = art?.cast ?? [];
    const { scale, xs } = castRow(cast, this.joined);
    this.builtScale = scale;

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
      const slot = add(prop.id, x, y, true, (t) => buildPropLook(t, prop.id, 0.7));
      // The stand-in, before it has turned; a model that replaces it is made to the same size.
      // A matrix update is what gives it its tilt, which widens the box.
      slot.root.updateMatrixWorld(true);
      const box = new three.Box3().setFromObject(slot.root);
      this.props.push({
        root: slot.root,
        ground: prop.slot === 'ground',
        x,
        y,
        // It turns about its upright axis, so this is its widest reach to either side.
        half: Math.hypot(Math.max(x - box.min.x, box.max.x - x), Math.max(-box.min.z, box.max.z)),
        below: y - box.min.y,
        above: box.max.y - y,
      });
    });
    cast.forEach((id, i) => {
      const x = xs[i]!;
      let slot: ArtSlot;
      if ((CAST_IDS as readonly string[]).includes(id)) {
        // The orb shares ref-counted geometry, so only orb.dispose() may free it (once).
        let orb: CastOrb | null = null;
        slot = add(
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
        slot = add(id, x, CAST_Y, false, (t) => this.stand(t, scale, 0xffcc88));
      }
      this.friends.push({ id, slot, leaving: false, faded: 0 });
    });
    this.slots = slots;
    this.joinPair(three, cast, xs, scale);
    const reach = scale * SPEAK_SCALE;
    const ears = cast.some((id) => CAST_LOOKS[id as CastId]?.animal);
    this.row = {
      half: cast.length > 0 ? Math.abs(xs[0]!) + reach : 0,
      low: CAST_Y - reach - BOB_AMPLITUDE,
      high: CAST_Y + reach * (ears ? EAR_Y + EAR_RADIUS : 1) + BOB_AMPLITUDE,
    };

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
    const glow = new three.Mesh(this.own(new three.PlaneGeometry(w * scale, h * scale)), material);
    glow.name = 'joined-glow';
    glow.position.set((xs[left]! + xs[right]!) / 2, CAST_Y, -scale - 0.1);
    this.scene.add(glow);
    this.joinedGlow = glow;
  }

  /**
   * Keeps the cast clear of what the DOM covers. While the usual picture is clear of the box it
   * stays as it is. Otherwise the hanging props come down beside the cast, one to each side (a
   * lone one to the left), and all of them rise, shrinking if need be, and stand left of a planet.
   * The planet then rises too, beside them; the rest of the backdrop never moves. Placement is
   * instant: call it only when the covered share changes.
   */
  frame(band: ClearBand): void {
    if (this.isDisposed || this.friends.length === 0) return;
    const { top, bottom } = band;
    const floor = atShare(bottom) + BOX_GAP;
    const grounds = this.props.filter((p) => p.ground);
    let low = Math.min(this.row.low, ...grounds.map((p) => p.y - p.below));
    const lift = Number.isFinite(floor) && floor > low;

    let side = grounds.length;
    let high = this.row.high;
    let left = -this.row.half;
    let right = this.row.half;
    for (const prop of this.props) {
      let { x, y } = prop;
      if (lift && !prop.ground) {
        x = (side++ % 2 === 0 ? -1 : 1) * (this.row.half + SIDE_GAP + prop.half);
        y = SIDE_Y;
        low = Math.min(low, y - prop.below);
        high = Math.max(high, y + prop.above);
      }
      left = Math.min(left, x - prop.half);
      right = Math.max(right, x + prop.half);
      prop.root.position.set(x, y, 0);
    }

    const front = [...this.friends.map((f) => f.slot.root), ...this.props.map((p) => p.root)];
    const all = this.joinedGlow ? [...front, this.joinedGlow] : front;
    if (!lift) {
      this.scene.add(...all);
      this.scene.remove(this.lifted);
      if (this.backdrop) placePlanet(this.three, this.backdrop);
      return;
    }
    const height = high - low;
    const underCaption = (atShare(top) - floor) / height;
    const onScreen = (HALF_HEIGHT - floor) / height;
    const across = (this.rightEdge - LEFT_EDGE) / (right - left);
    const scale = Math.min(1, onScreen, across, Math.max(underCaption, CAPTION_MIN_SCALE));
    this.lifted.add(...all);
    this.lifted.scale.setScalar(scale);
    // Centred, unless that would reach past either side.
    this.lifted.position.x = Math.min(
      Math.max(0, LEFT_EDGE - left * scale),
      this.rightEdge - right * scale,
    );
    this.lifted.position.y = floor - low * scale;
    this.scene.add(this.lifted);
    if (this.backdrop) {
      const end = this.lifted.position.x + right * scale;
      placePlanet(this.three, this.backdrop, risenPlanet(end, band));
    }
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
   * `girl-tachyon` lights `tera`. Two speaking together (`harry-and-helen`) light both,
   * joined or not. Null, the narrator, an off-stage id, a friend who has left or another shared
   * speaker quiets all.
   */
  highlightSpeaker(id: string | null): void {
    const targets = this.speakers(id);
    for (const orb of this.orbs) orb.setSpeaking(targets.includes(orb.id));
  }

  private speakers(id: string | null): readonly string[] {
    if (id === null) return [];
    const here: readonly string[] = this.orbs
      .map((o) => o.id)
      .filter((o) => !this.friends.some((f) => f.id === o && f.leaving));
    const pair = id.split('-and-');
    if (pair.length === 2) return pair.every((p) => here.includes(p)) ? pair : [];
    const name = SPEAKER_CAST[id] ?? id;
    if (here.includes(name)) return [name];
    const matches = here.filter((o) => o.startsWith(`${name}-`));
    return matches.length === 1 ? matches : [];
  }

  /**
   * The friend with this cast id leaves: a gentle fade, then those who stay glide to where they
   * would stand without them. Under reduced motion only a short fade, and nobody moves. `atOnce`
   * is for a stage that arrives after the leaving line: the friend was simply never there.
   */
  leave(id: string, atOnce = false): void {
    const friend = this.friends.find((f) => f.id === id);
    if (this.isDisposed || !friend || friend.leaving) return;
    friend.leaving = true;
    this.orbs.find((o) => o.id === id)?.setSpeaking(false);
    const stay = this.friends.filter((f) => !f.leaving);
    const row = castRow(
      stay.map((f) => f.id),
      this.joined,
    );
    const scale = row.scale / this.builtScale;
    this.move = {
      progress: 0,
      steps: stay.map(({ slot: { root } }, i) => ({
        root,
        x: [root.position.x, row.xs[i]!],
        scale: [root.scale.x, scale],
      })),
    };
    if (atOnce) {
      friend.faded = 1;
      friend.slot.root.visible = false;
      this.advanceMove(1);
    }
  }

  /** Fades whoever is leaving; once nobody is still fading, moves the rest. */
  private advanceLeaving(stepMs: number): void {
    const fadeMs = this.reducedMotion ? LEAVE_FADE_REDUCED_MS : LEAVE_FADE_MS;
    let fading = false;
    for (const friend of this.friends) {
      if (!friend.leaving || friend.faded === 1) continue;
      friend.faded = Math.min(1, friend.faded + stepMs / fadeMs);
      if (friend.faded === 1) {
        friend.slot.root.visible = false;
        continue;
      }
      fading = true;
      const blendAlpha = 1 - ease(friend.faded);
      friend.slot.root.traverse((o) => {
        const { material } = o as THREE.Mesh;
        for (const m of [material ?? []].flat()) {
          Object.assign(m, this.fadeBlend, { transparent: true, blendAlpha });
        }
      });
    }
    if (!fading && !this.reducedMotion) this.advanceMove(stepMs / LEAVE_MOVE_MS);
  }

  /** Takes a pending move this much further (1 is all of it). The joined glow follows its pair. */
  private advanceMove(share: number): void {
    const move = this.move;
    if (!move) return;
    move.progress = Math.min(1, move.progress + share);
    const t = ease(move.progress);
    for (const { root, x, scale } of move.steps) {
      root.position.x = x[0] + (x[1] - x[0]) * t;
      root.scale.setScalar(scale[0] + (scale[1] - scale[0]) * t);
    }
    if (move.progress === 1) this.move = null;
    const pair = this.friends.filter((f) => this.joined?.includes(f.id));
    if (this.joinedGlow && pair.length === 2) {
      const [left, right] = pair.map((f) => f.slot.root) as [THREE.Group, THREE.Group];
      this.joinedGlow.position.x = (left.position.x + right.position.x) / 2;
      this.joinedGlow.scale.setScalar(left.scale.x);
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  override dispose(): void {
    // Drop the orbs first so a late update() cannot pose a freed orb.
    this.orbs.length = 0;
    this.friends.length = 0;
    this.props.length = 0;
    this.lifted.clear();
    this.move = null;
    this.joinedGlow = null;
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
    for (const orb of this.orbs) {
      // Someone who has gone neither bobs nor blinks.
      if (this.friends.some((f) => f.id === orb.id && f.faded === 1)) continue;
      orb.update(this.clockMs, this.reducedMotion);
    }
    this.bobTogether();
    for (const slot of this.slots) slot.update(this.clockMs);
    // After the slots, so a model that has only just arrived fades too.
    this.advanceLeaving(step);
  }

  /** The orbs bob out of step; a joined pair moves as one, on the left one's bob. */
  private bobTogether(): void {
    if (!this.joined) return;
    const left = this.orbs.find((o) => o.id === this.joined![0]);
    const right = this.orbs.find((o) => o.id === this.joined![1]);
    if (left && right) right.mesh.position.y = left.mesh.position.y;
  }
}
