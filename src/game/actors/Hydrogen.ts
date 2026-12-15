import Phaser from 'phaser';
import { ORBIT_PERIOD_MS, orbitPoint, type Point } from '../../core/orbit';
import { REDUCED_MOTION_REGISTRY_KEY } from '../reducedMotionRead';

const CHANGE_EVENT = `changedata-${REDUCED_MOTION_REGISTRY_KEY}`;

/** Side of the square tap target; big enough for a child's finger. */
const TAP_SIZE = 180;

/** Heavy hydrogen: a second core dot sits this far to the right of the first, overlapping it. */
const HEAVY_OFFSET = 22;

/**
 * The second core dot is a neutron, so it is grey, not proton red (two red dots would read as
 * helium). A multiply tint on the red ball stays red, so it is painted solid grey in FILL mode.
 */
export const NEUTRON_TINT = 0xcccccc;

/** Value of `Phaser.TintModes.FILL` (kept literal so scene test doubles need no TintModes). */
export const TINT_MODE_FILL = 1;

/**
 * A red proton with a blue electron orbiting on the legacy tilted ellipse.
 * It waits at `start`, and `launch()` sends it in a straight line to `centre`
 * over `travelMs`. The orbit follows scene time; with reduced motion the
 * electron is held still. Call `destroy()` on scene shutdown.
 */
export class Hydrogen {
  readonly tapZone: Phaser.GameObjects.Zone;
  private readonly proton: Phaser.GameObjects.Image;
  private readonly electron: Phaser.GameObjects.Image;
  private readonly progress = { p: 0 };
  private tween: Phaser.Tweens.Tween | null = null;
  private launched = false;
  private onArrive: (() => void) | null = null;
  private hidden = false;
  private heavy = false;
  /** The second core dot of heavy hydrogen; only visible while `heavy` is on. */
  private readonly extraCore: Phaser.GameObjects.Image;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly start: Point,
    private readonly centre: Point,
    private readonly tilt: number,
    private readonly travelMs: number,
    private reducedMotion: boolean,
    onTap: () => void,
  ) {
    this.proton = scene.add.image(start.x, start.y, 'redBall').setDisplaySize(36, 36);
    this.electron = scene.add.image(start.x, start.y, 'blueBall').setDisplaySize(14, 14);
    this.extraCore = scene.add
      .image(start.x + HEAVY_OFFSET, start.y, 'redBall')
      .setDisplaySize(30, 30)
      .setTint(NEUTRON_TINT)
      .setTintMode(TINT_MODE_FILL)
      .setVisible(false);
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
    return { x: this.proton.x, y: this.proton.y };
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

  /** Heavy look: a two-dot core, as heavy hydrogen. Static, so reduced motion needs nothing. */
  setHeavy(heavy: boolean): void {
    this.heavy = heavy;
    this.extraCore.setVisible(heavy && !this.hidden);
    this.placeExtra();
  }

  get isHeavy(): boolean {
    return this.heavy;
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    this.proton.setVisible(!hidden);
    this.electron.setVisible(!hidden);
    this.extraCore.setVisible(this.heavy && !hidden);
  }

  /** Called every frame with scene time in ms. */
  syncOrbit(timeMs: number): void {
    if (this.hidden) return;
    const t = this.reducedMotion ? 0 : timeMs;
    const centre = { x: this.proton.x, y: this.proton.y };
    const p = orbitPoint(centre, t, this.tilt);
    this.electron.setPosition(p.x, p.y);
    // Behind the proton on the far half of the ellipse, in front on the near half.
    const theta = (((t / ORBIT_PERIOD_MS) * 2) % 2) * Math.PI;
    this.electron.setDepth(Math.sin(theta) > 0 ? this.proton.depth - 1 : this.proton.depth + 1);
  }

  destroy(): void {
    this.offRegistry();
    this.tween?.remove();
    this.tween = null;
    this.onArrive = null;
    this.tapZone.off('pointerdown');
    this.tapZone.destroy();
    this.proton.destroy();
    this.electron.destroy();
    this.extraCore.destroy();
  }

  private placeExtra(): void {
    this.extraCore.setPosition(this.proton.x + HEAVY_OFFSET, this.proton.y);
    this.extraCore.setDepth(this.proton.depth + 0.5);
  }

  private moveTo(p: number): void {
    const x = this.start.x + (this.centre.x - this.start.x) * p;
    const y = this.start.y + (this.centre.y - this.start.y) * p;
    this.proton.setPosition(x, y);
    this.tapZone.setPosition(x, y);
    this.placeExtra();
  }
}
