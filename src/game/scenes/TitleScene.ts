import Phaser from 'phaser';
import { hasProgress, loadSave, type StorageLike } from '../../core/save';
import { mulberry32 } from '../../core/rng';
import { getThreeHost } from '../../three/ThreeHost';
import { PlanetStage } from '../../three/stages/PlanetStage';
import type { Director } from '../Director';
import { displayFontStack } from '../ui/fonts';
import { SceneKey } from './keys';

/** Registry key where the main session stores the Director (wiring is not done here). */
export const DIRECTOR_REGISTRY_KEY = 'director';
/** Optional registry boolean; falls back to the OS `prefers-reduced-motion` setting. */
export const REDUCED_MOTION_REGISTRY_KEY = 'reducedMotion';

export const TITLE_TEXT = "Tachyon's Journey";
export const PULSE_PERIOD_MS = 3000;
export const PULSE_MIN = 0.1;
export const PULSE_MAX = 1;
export const STAR_COUNT = 120;

/**
 * Title scale from elapsed time: PULSE_MIN -> PULSE_MAX -> PULSE_MIN over one period,
 * eased with a cosine. Pure and time based. Reduced motion holds full size.
 */
export function titleScale(
  elapsedMs: number,
  reducedMotion = false,
  periodMs = PULSE_PERIOD_MS,
): number {
  if (reducedMotion) return PULSE_MAX;
  const phase = (((elapsedMs % periodMs) + periodMs) % periodMs) / periodMs;
  const wave = (1 - Math.cos(phase * 2 * Math.PI)) / 2; // 0 -> 1 -> 0
  return PULSE_MIN + (PULSE_MAX - PULSE_MIN) * wave;
}

/** True if a WebGL2 context can be made. Never throws. */
export function webgl2Available(createCanvas: () => { getContext(id: string): unknown }): boolean {
  try {
    return Boolean(createCanvas().getContext('webgl2'));
  } catch {
    return false;
  }
}

/** Star positions (0..1) for the no-WebGL fallback backdrop. Same seed, same sky. */
export function starField(count: number, seed = 22): { x: number; y: number; r: number }[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => ({ x: rng(), y: rng(), r: 0.5 + rng() * 1.5 }));
}

/** Whether the saved game has progress. Never throws (blocked storage counts as none). */
export function canContinue(storage: StorageLike | undefined): boolean {
  if (!storage) return false;
  try {
    return hasProgress(loadSave(storage));
  } catch {
    return false;
  }
}

export interface TitleHandlers {
  readonly showContinue: boolean;
  readonly onNewGame: () => void;
  readonly onContinue: () => void;
}

export interface TitleDom {
  readonly root: HTMLElement;
  readonly heading: HTMLElement;
  readonly newButton: HTMLButtonElement;
  readonly continueButton: HTMLButtonElement | null;
}

/** Readable title text is DOM. The heading is scaled by transform from the tween. */
export function buildTitleDom(doc: Document, handlers: TitleHandlers): TitleDom {
  const root = doc.createElement('section');
  root.setAttribute('aria-label', 'Title');
  Object.assign(root.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '10',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1.5rem',
    textAlign: 'center',
  });

  const heading = doc.createElement('h1');
  heading.textContent = TITLE_TEXT;
  Object.assign(heading.style, {
    color: '#ffe14d',
    fontFamily: displayFontStack(),
    fontSize: '5rem',
    margin: '0',
  });
  root.appendChild(heading);

  const makeButton = (label: string, fn: () => void): HTMLButtonElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.fontSize = '1.5rem';
    b.style.padding = '0.6rem 1.6rem';
    b.addEventListener('click', fn);
    root.appendChild(b);
    return b;
  };
  const continueButton = handlers.showContinue ? makeButton('Continue', handlers.onContinue) : null;
  const newButton = makeButton('New game', handlers.onNewGame);
  return { root, heading, newButton, continueButton };
}

/** Pulsing yellow title over the planet backdrop (stars when WebGL2 is missing). */
export class TitleScene extends Phaser.Scene {
  private dom?: TitleDom;
  private handlers?: TitleHandlers;
  private pulse?: Phaser.Tweens.Tween;
  private stars?: Phaser.GameObjects.Graphics;
  private alive = false;

  constructor() {
    super(SceneKey.Title);
  }

  create(): void {
    // Scene instances are reused on restart: reset all state.
    this.alive = true;
    const reduced = this.readReducedMotion();
    this.handlers = {
      showContinue: canContinue(this.readStorage()),
      onNewGame: () => this.director()?.newGame(),
      onContinue: () => this.director()?.begin(),
    };
    this.dom = buildTitleDom(document, this.handlers);
    (this.game.canvas.parentElement ?? document.body).appendChild(this.dom.root);
    (this.dom.continueButton ?? this.dom.newButton).focus();

    this.setScale(reduced ? PULSE_MAX : PULSE_MIN);
    if (!reduced) {
      this.pulse = this.tweens.addCounter({
        from: PULSE_MIN,
        to: PULSE_MAX,
        duration: PULSE_PERIOD_MS / 2,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        onUpdate: (tween) => this.setScale(tween.getValue() ?? PULSE_MAX),
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    void this.mountBackdrop(reduced);
  }

  private async mountBackdrop(reduced: boolean): Promise<void> {
    try {
      if (!webgl2Available(() => document.createElement('canvas'))) throw new Error('no webgl2');
      const host = await getThreeHost(this.game);
      if (!this.alive) return;
      host.mountForScene(this.events, new PlanetStage(host.three, { reducedMotion: reduced }));
    } catch {
      if (this.alive) this.drawStars();
    }
  }

  private drawStars(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(0x000000);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    for (const s of starField(STAR_COUNT)) g.fillCircle(s.x * width, s.y * height, s.r);
    this.stars = g;
  }

  private setScale(value: number): void {
    if (this.dom) this.dom.heading.style.transform = `scale(${value})`;
  }

  private director(): Director | undefined {
    return this.registry.get(DIRECTOR_REGISTRY_KEY) as Director | undefined;
  }

  private readStorage(): StorageLike | undefined {
    try {
      return window.localStorage;
    } catch {
      return undefined;
    }
  }

  private readReducedMotion(): boolean {
    const fromRegistry = this.registry.get(REDUCED_MOTION_REGISTRY_KEY) as boolean | undefined;
    if (typeof fromRegistry === 'boolean') return fromRegistry;
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  private teardown(): void {
    this.alive = false;
    this.pulse?.remove();
    this.pulse = undefined;
    this.stars?.destroy();
    this.stars = undefined;
    if (this.dom && this.handlers) {
      this.dom.newButton.removeEventListener('click', this.handlers.onNewGame);
      this.dom.continueButton?.removeEventListener('click', this.handlers.onContinue);
    }
    this.dom?.root.remove();
    this.dom = undefined;
    this.handlers = undefined;
  }
}
