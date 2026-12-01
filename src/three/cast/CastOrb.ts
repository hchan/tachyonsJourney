/**
 * One cast member as a single mesh: shared low-poly sphere geometry (ref-counted) and
 * its own ShaderMaterial. The orb owns its material; the geometry is disposed with the
 * last orb that uses it. Motion is a pure function of time (castLooks.ts).
 */
import type { ThreeModule } from '../ThreeStage';
import { CAST_LOOKS, bobOffset, blinkOpenness, type CastId } from './castLooks';
import { createCastMaterial } from './castMaterial';

type Geometry = InstanceType<ThreeModule['SphereGeometry']>;
type Material = InstanceType<ThreeModule['ShaderMaterial']>;
type Mesh = InstanceType<ThreeModule['Mesh']>;

/** 20 x 15 segments: 560 triangles. */
export const CAST_SPHERE_WIDTH_SEGMENTS = 20;
export const CAST_SPHERE_HEIGHT_SEGMENTS = 15;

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

export class CastOrb {
  readonly id: CastId;
  readonly mesh: Mesh;
  private readonly material: Material;
  private readonly baseY: number;
  private disposed = false;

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

  /** Pose the orb for `timeMs`. Reduced motion shrinks the bob; blinks stay slow and fade. */
  update(timeMs: number, reducedMotion: boolean): void {
    const phase = CAST_LOOKS[this.id].phaseMs;
    this.mesh.position.y = this.baseY + bobOffset(timeMs, phase, reducedMotion);
    this.material.uniforms['uOpen']!.value = blinkOpenness(timeMs, phase);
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
