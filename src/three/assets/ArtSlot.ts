/**
 * One place in a stage where art goes. It builds a procedural placeholder at once, then
 * tries to load the catalogued model. On success the model fades in and the placeholder is
 * hidden (the stage still owns and frees it). A missing catalog entry, a failed load or an
 * 8 s timeout keeps the placeholder and logs one console.warn. Fading is a function of
 * the time passed to `update()`, never a per-frame step.
 */
import type * as THREE from 'three';
import type { ThreeStage, ThreeModule } from '../ThreeStage';
import { ART_CATALOG, type ArtCatalogEntry } from './artCatalog';
import { collectGltfResources, loadGltf, type GltfSource } from './GltfAssets';
import { modelUrl } from './modelManifest';

export const ART_LOAD_TIMEOUT_MS = 8000;
export const ART_FADE_MS = 400;

export interface ArtSlotOptions {
  readonly stage: ThreeStage;
  readonly three: ThreeModule;
  /** Art id, looked up in the catalog. */
  readonly id: string;
  /** Builds the procedural stand-in. Its resources are adopted by the stage. */
  readonly placeholder: (three: ThreeModule) => THREE.Object3D;
  /**
   * When set, the slot does not adopt the placeholder's geometry and materials; this
   * disposer frees them instead (called once, on stage dispose). For placeholders that
   * share ref-counted resources, such as a CastOrb.
   */
  readonly placeholderDispose?: () => void;
  readonly catalog?: Readonly<Record<string, ArtCatalogEntry>>;
  readonly resolveUrl?: (modelId: string) => string;
  readonly source?: GltfSource;
  readonly timeoutMs?: number;
  /** Reduced motion: show the model without a fade. A function is read when the model loads. */
  readonly reducedMotion?: boolean | (() => boolean);
}

export class ArtSlot {
  /** Add this to the stage scene. Holds the placeholder, then the model. */
  readonly root: THREE.Group;
  private readonly placeholderObject: THREE.Object3D;
  private model: THREE.Object3D | null = null;
  private fadeStart: number | null = null;
  private fading = false;
  private fadeMaterials: THREE.Material[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private settled = false;
  private warned = false;
  private loading: Promise<void> | null = null;
  private originals = new Map<THREE.Material, { transparent: boolean; opacity: number }>();

  constructor(private readonly opts: ArtSlotOptions) {
    this.root = new opts.three.Group();
    this.placeholderObject = opts.placeholder(opts.three);
    this.root.add(this.placeholderObject);
    const handOver = opts.placeholderDispose;
    if (handOver) {
      let freed = false;
      opts.stage.adopt([{ dispose: () => { if (!freed) { freed = true; handOver(); } } }]);
    } else {
      opts.stage.adopt(collectGltfResources({ scene: this.placeholderObject }));
    }
    // The slot is always disposed with its stage (timer cleared, late results ignored).
    opts.stage.adopt([{ dispose: () => this.dispose() }]);
  }

  get showingPlaceholder(): boolean {
    return this.model === null;
  }

  /** Starts the load. Resolves when the slot has settled; never rejects. */
  load(): Promise<void> {
    this.loading ??= this.run();
    return this.loading;
  }

  private async run(): Promise<void> {
    const { id, stage } = this.opts;
    const entry = (this.opts.catalog ?? ART_CATALOG)[id];
    if (!entry) {
      this.warnOnce(`ArtSlot "${id}": no catalog entry, keeping the placeholder`);
      return;
    }
    let timedOut: () => void = () => {};
    const timeout = new Promise<'timeout'>((resolve) => {
      timedOut = () => resolve('timeout');
    });
    this.timer = setTimeout(timedOut, this.opts.timeoutMs ?? ART_LOAD_TIMEOUT_MS);
    try {
      const url = (this.opts.resolveUrl ?? modelUrl)(entry.modelId);
      // A result that arrives after the timeout (or after dispose) is still adopted by the
      // stage inside loadGltf, so it is freed on stage dispose; the slot just ignores it.
      const result = await Promise.race([loadGltf(stage, url, this.opts.source), timeout]);
      if (this.settled || stage.isDisposed) return;
      if (result === 'timeout') {
        this.warnOnce(`ArtSlot "${id}": load timed out, keeping the placeholder`);
      } else if (result) {
        this.show(result.scene);
      }
    } catch (error) {
      if (!this.settled && !stage.isDisposed) {
        this.warnOnce(`ArtSlot "${id}": load failed (${String(error)}), keeping the placeholder`);
      }
    } finally {
      this.clearTimer();
    }
  }

  /** Drives the fade from Phaser's loop time. */
  update(timeMs: number): void {
    if (!this.fading) return;
    this.fadeStart ??= timeMs;
    const t = Math.min(1, (timeMs - this.fadeStart) / ART_FADE_MS);
    for (const m of this.fadeMaterials) m.opacity = t;
    if (t >= 1) {
      for (const m of this.fadeMaterials) {
        const original = this.originals.get(m);
        m.transparent = original?.transparent ?? false;
        m.opacity = original?.opacity ?? 1;
      }
      this.originals.clear();
      this.fadeMaterials = [];
      this.fading = false;
    }
  }

  /** Stops the timer and ignores any late result. The stage frees the resources. */
  dispose(): void {
    this.settled = true;
    this.clearTimer();
    this.root.clear();
    this.model = null;
    this.fadeMaterials = [];
    this.fading = false;
  }

  private show(scene: THREE.Object3D): void {
    if (this.model) this.root.remove(this.model);
    this.model = scene;
    this.placeholderObject.visible = false;
    this.root.add(scene);
    const reduced = this.opts.reducedMotion;
    if (typeof reduced === 'function' ? reduced() : reduced) return;
    const mats = new Set<THREE.Material>();
    scene.traverse((node) => {
      const material = (node as THREE.Mesh).material as
        THREE.Material | THREE.Material[] | undefined;
      if (!material) return;
      for (const m of Array.isArray(material) ? material : [material]) mats.add(m);
    });
    this.fadeMaterials = [...mats];
    this.originals.clear();
    for (const m of mats) {
      this.originals.set(m, { transparent: m.transparent, opacity: m.opacity });
      m.transparent = true;
      m.opacity = 0;
    }
    this.fading = true;
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private warnOnce(message: string): void {
    if (this.warned) return;
    this.warned = true;
    console.warn(message);
  }
}
