/**
 * One cast member as a single mesh: shared sphere geometry (ref-counted) and
 * its own ShaderMaterial. The orb owns its material; the geometry is disposed with the
 * last orb that uses it. Motion is a pure function of time (castLooks.ts).
 */
import type { ThreeModule } from '../ThreeStage';
import { CAST_LOOKS, bobOffset, blinkOpenness, type CastId } from './castLooks';
import { createCastMaterial } from './castMaterial';

type Geometry = InstanceType<ThreeModule['SphereGeometry']>;
type Material = InstanceType<ThreeModule['ShaderMaterial']>;
type Mesh = InstanceType<ThreeModule['Mesh']>;

/** 48 x 32 segments (2976 triangles): no corners at the edge when the cast is drawn large. */
export const CAST_SPHERE_WIDTH_SEGMENTS = 48;
export const CAST_SPHERE_HEIGHT_SEGMENTS = 32;

let sharedGeometry: Geometry | null = null;
let sharedRefs = 0;

function acquireGeometry(three: ThreeModule): Geometry {
  if (!sharedGeometry) {
    sharedGeometry = new three.SphereGeometry(
      1,
      CAST_SPHERE_WIDTH_SEGMENTS,
      CAST_SPHERE_HEIGHT_SEGMENTS,
    );
  }
  sharedRefs++;
  return sharedGeometry;
}

/** Only CastOrb.dispose() (and the constructor's failure path) may call this: one release per acquire. */
function releaseGeometry(): void {
  sharedRefs--;
  if (sharedRefs <= 0 && sharedGeometry) {
    sharedGeometry.dispose();
    sharedGeometry = null;
    sharedRefs = 0;
  }
}

/** Orbs currently holding the shared geometry (0 when it is freed). */
export function sharedCastGeometryRefs(): number {
  return sharedRefs;
}

/** The speaking orb grows to this scale factor, over SPEAK_TWEEN_MS (motion allowed only). */
export const SPEAK_SCALE = 1.15;
export const SPEAK_TWEEN_MS = 200;

export class CastOrb {
  readonly id: CastId;
  readonly mesh: Mesh;
  private readonly material: Material;
  private readonly baseY: number;
  private disposed = false;
  private baseScale = 1;
  private speaking = false;
  private reducedMotion = false;
  /** 0 (quiet) to 1 (speaking), moved by elapsed time at 1 per SPEAK_TWEEN_MS. */
  private mix = 0;
  private lastMs: number | null = null;

  constructor(three: ThreeModule, id: CastId, y = 0) {
    this.id = id;
    this.baseY = y;
    const look = CAST_LOOKS[id];
    const material = createCastMaterial(three, look);
    let acquired = false;
    try {
      const geometry = acquireGeometry(three);
      acquired = true;
      this.mesh = new three.Mesh(geometry, material);
      this.mesh.name = `cast-${id}`;
      this.mesh.position.y = y;
    } catch (error) {
      // Nothing owns the material or the geometry ref yet: free them before rethrowing.
      material.dispose();
      if (acquired) releaseGeometry();
      throw error;
    }
    this.material = material;
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  /** The resting scale; a speaking orb grows to SPEAK_SCALE times this. */
  setBaseScale(scale: number): void {
    this.baseScale = scale;
    const grow = this.reducedMotion ? 1 : 1 + (SPEAK_SCALE - 1) * this.mix;
    this.mesh.scale.setScalar(scale * grow);
  }

  /** Marks the orb as speaking (brighter, and bigger when motion is allowed) or not. Takes effect in update(). */
  setSpeaking(on: boolean): void {
    this.speaking = on;
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }

  /** Pose the orb for `timeMs`. Reduced motion shrinks the bob; blinks stay slow and fade. */
  update(timeMs: number, reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    const phase = CAST_LOOKS[this.id].phaseMs;
    this.mesh.position.y = this.baseY + bobOffset(timeMs, phase, reducedMotion);
    this.material.uniforms['uOpen']!.value = blinkOpenness(timeMs, phase);
    const dt = this.lastMs === null ? 0 : Math.max(0, timeMs - this.lastMs);
    this.lastMs = timeMs;
    const step = dt / SPEAK_TWEEN_MS;
    this.mix = this.speaking ? Math.min(1, this.mix + step) : Math.max(0, this.mix - step);
    this.material.uniforms['uGlow']!.value = this.mix;
    // Reduced motion: brightness only, no scale change.
    const grow = reducedMotion ? 1 : 1 + (SPEAK_SCALE - 1) * this.mix;
    this.mesh.scale.setScalar(this.baseScale * grow);
  }

  /** Frees the material and releases the shared geometry. Safe to call twice. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.mesh.removeFromParent();
    this.material.dispose();
    releaseGeometry();
  }
}
