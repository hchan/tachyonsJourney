import Phaser from 'phaser';
import { ORBIT_PERIOD_MS, orbitPoint, type Point } from '../../core/orbit';
import { REDUCED_MOTION_REGISTRY_KEY } from '../reducedMotionRead';

const CHANGE_EVENT = `changedata-${REDUCED_MOTION_REGISTRY_KEY}`;

/** Side of the square tap target; big enough for a child's finger. */
const TAP_SIZE = 180;

/** The depth of the atom itself: the electron passes just behind it and just in front. */
const ATOM_DEPTH = 0;

/**
 * A hydrogen atom: a blue electron orbiting on the legacy tilted ellipse, and a tap target. The
 * scene draws the atom itself at `position`. It waits at `start`, and `launch()` sends it in a
 * straight line to `centre` over `travelMs`. The orbit follows scene time; with reduced motion
 * the electron is held still. Call `destroy()` on scene shutdown.
 */
export class Hydrogen {
  readonly tapZone: Phaser.GameObjects.Zone;
  private at: Point;
  private readonly electron: Phaser.GameObjects.Image;
  private readonly progress = { p: 0 };
  private tween: Phaser.Tweens.Tween | null = null;
  private launched = false;
  private onArrive: (() => void) | null = null;
  private hidden = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly start: Point,
    private readonly centre: Point,
    private readonly tilt: number,
    private readonly travelMs: number,
    private reducedMotion: boolean,
    onTap: () => void,
  ) {
    this.at = start;
    this.electron = scene.add.image(start.x, start.y, 'blueBall').setDisplaySize(14, 14);
    this.tapZone = scene.add
      .zone(start.x, start.y, TAP_SIZE, TAP_SIZE)
      .setInteractive({ useHandCursor: true });
    this.tapZone.on('pointerdown', onTap);
    this.syncOrbit(0);
    // Finish a running travel when reduced motion switches on (registry path, as MiniGameScene).
    const bus = (scene.registry as { events?: Phaser.Events.EventEmitter } | undefined)?.events;
    bus?.on(CHANGE_EVENT, this.onRegistryChange);
    this.offRegistry = () => bus?.off(CHANGE_EVENT, this.onRegistryChange);
  }

  private offRegistry: () => void = () => undefined;
  private readonly onRegistryChange = (_parent: unknown, value: unknown): void => {
    this.setReducedMotion(value === true);
  };

  get position(): Point {
    return { x: this.at.x, y: this.at.y };
  }

  /**
   * Sends the hydrogen to the centre. `onArrive` fires when it gets there.
   * With reduced motion on there is no travel, so `onArrive` runs synchronously inside this call.
   */
  launch(onArrive: () => void): void {
    if (this.launched) return;
    this.launched = true;
    this.tapZone.disableInteractive();
    if (this.reducedMotion) {
      // No travel: jump to the centre.
      this.progress.p = 1;
      this.moveTo(1);
      onArrive();
      return;
    }
    this.onArrive = onArrive;
    this.tween = this.scene.tweens.add({
      targets: this.progress,
      p: 1,
      duration: this.travelMs,
      ease: 'Linear',
      onUpdate: () => this.moveTo(this.progress.p),
      onComplete: () => {
        this.tween = null;
        this.onArrive = null;
        onArrive();
      },
    });
  }

  /** Reduced motion switched on or off. Switching on finishes a running travel at once. */
  setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
    if (!on || !this.tween) return;
    const arrive = this.onArrive;
    this.tween.remove();
    this.tween = null;
    this.onArrive = null;
    this.progress.p = 1;
    this.moveTo(1);
    arrive?.();
  }

  /** Back to the start, ready to be tapped again. */
  reset(): void {
    this.tween?.remove();
    this.tween = null;
    this.onArrive = null;
    this.progress.p = 0;
    this.launched = false;
    this.setHidden(false);
    this.moveTo(0);
    this.tapZone.setInteractive({ useHandCursor: true });
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    this.electron.setVisible(!hidden);
  }

  /** Called every frame with scene time in ms. */
  syncOrbit(timeMs: number): void {
    if (this.hidden) return;
    const t = this.reducedMotion ? 0 : timeMs;
    const p = orbitPoint(this.at, t, this.tilt);
    this.electron.setPosition(p.x, p.y);
    // Behind the atom on the far half of the ellipse, in front on the near half.
    const theta = (((t / ORBIT_PERIOD_MS) * 2) % 2) * Math.PI;
    this.electron.setDepth(Math.sin(theta) > 0 ? ATOM_DEPTH - 1 : ATOM_DEPTH + 1);
  }

  destroy(): void {
    this.offRegistry();
    this.tween?.remove();
    this.tween = null;
    this.onArrive = null;
    this.tapZone.off('pointerdown');
    this.tapZone.destroy();
    this.electron.destroy();
  }

  private moveTo(p: number): void {
    const x = this.start.x + (this.centre.x - this.start.x) * p;
    const y = this.start.y + (this.centre.y - this.start.y) * p;
    this.at = { x, y };
    this.tapZone.setPosition(x, y);
  }
}
