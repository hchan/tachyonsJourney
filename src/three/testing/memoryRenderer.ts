import * as THREE from 'three';
import type { CanvasLike, HostView, Rect, RendererLike } from '../ThreeHost';

// Node has no WebGL, so this renderer stands in for three's own `info.memory` bookkeeping.
// It mimics the real WebGLRenderer: the first render that sees a geometry or texture uploads
// it (`info.memory` counts up), and the renderer's listener on that resource's `dispose` event
// frees it (counts down). It does NOT model: render targets, programs or shader compiles,
// context loss, uploads of resources not reachable from a Mesh, Points or Line, or any real
// GPU memory.
// ThreeHost.test.ts keeps its own RecordingRenderer and resizable TestView on purpose: it needs
// canvas listeners, context loss and recorded sizes, which this shared fake does not model.
export class MemoryRenderer implements RendererLike {
  readonly domElement: CanvasLike = {
    style: {
      position: '',
      left: '',
      top: '',
      width: '',
      height: '',
      pointerEvents: '',
      visibility: '',
    },
  };
  readonly info = { memory: { geometries: 0, textures: 0 } };
  private readonly uploaded = new Set<object>();
  private readonly liveMaterials = new Set<THREE.Material>();
  /**
   * Materials seen by a render and not yet disposed. Kept apart from `info.memory` (which
   * mirrors three's two counters, and tests compare it whole) so a leaked material still shows.
   * Not counted: materials never reached by a render. Textures held in direct material
   * properties and in a ShaderMaterial's `uniforms` (single values or arrays) are uploaded.
   */
  get materials(): number {
    return this.liveMaterials.size;
  }
  setPixelRatio(): void {}
  setSize(): void {}
  dispose(): void {}
  render(scene: THREE.Object3D): void {
    const memory = this.info.memory;
    const upload = (r: THREE.BufferGeometry | THREE.Texture, kind: 'geometries' | 'textures') => {
      if (this.uploaded.has(r)) return;
      this.uploaded.add(r);
      memory[kind]++;
      // three's EventDispatcher has no `once` option, so the listener removes itself.
      const onDispose = () => {
        r.removeEventListener('dispose', onDispose);
        this.uploaded.delete(r);
        memory[kind]--;
      };
      r.addEventListener('dispose', onDispose);
    };
    scene.traverse((obj) => {
      // Meshes, Points, Lines and Sprites upload their material textures; a geometry is
      // uploaded when the object has one.
      const drawn = obj as THREE.Mesh;
      if (!drawn.material) return;
      if (drawn.geometry) upload(drawn.geometry, 'geometries');
      const materials: THREE.Material[] = Array.isArray(drawn.material)
        ? drawn.material
        : [drawn.material];
      for (const m of materials) {
        if (!this.liveMaterials.has(m)) {
          this.liveMaterials.add(m);
          const onDispose = () => {
            m.removeEventListener('dispose', onDispose);
            this.liveMaterials.delete(m);
          };
          m.addEventListener('dispose', onDispose);
        }
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) upload(v, 'textures');
        const uniforms = (m as THREE.ShaderMaterial).uniforms as
          Record<string, { value?: unknown }> | undefined;
        if (uniforms) {
          for (const u of Object.values(uniforms)) {
            const values = Array.isArray(u?.value) ? (u.value as unknown[]) : [u?.value];
            for (const v of values) if (v instanceof THREE.Texture) upload(v, 'textures');
          }
        }
      }
    });
  }
}

export class TestView implements HostView {
  attach(): void {}
  detach(): void {}
  measure(): Rect {
    return { left: 0, top: 0, width: 1280, height: 720 };
  }
  devicePixelRatio(): number {
    return 1;
  }
}
