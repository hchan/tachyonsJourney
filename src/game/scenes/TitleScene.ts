import Phaser from 'phaser';
import { displayFontStack } from '../ui/fonts';
import { SceneKey } from './keys';

/** Emitted on the scene's own events when the player taps to continue; the Director listens. */
export const TITLE_START = 'title-start';
/** Optional registry boolean; falls back to the OS `prefers-reduced-motion` setting. */
export const REDUCED_MOTION_REGISTRY_KEY = 'reducedMotion';

export const TITLE_TEXT = "Tachyon's Journey";
export const PULSE_PERIOD_MS = 3000;
export const PULSE_MIN = 0.1;
export const PULSE_MAX = 1;

/**
 * Title scale from elapsed time: PULSE_MIN -> PULSE_MAX -> PULSE_MIN over one period,
 * eased with a cosine so it is smooth. Time based, never per-frame. Reduced motion holds full size.
 */
export function titleScale(elapsedMs: number, reducedMotion = false, periodMs = PULSE_PERIOD_MS): number {
  if (reducedMotion) return PULSE_MAX;
  const phase = (((elapsedMs % periodMs) + periodMs) % periodMs) / periodMs;
  const wave = (1 - Math.cos(phase * 2 * Math.PI)) / 2; // 0 -> 1 -> 0
  return PULSE_MIN + (PULSE_MAX - PULSE_MIN) * wave;
}

export interface TitleDom {
  readonly root: HTMLElement;
  readonly heading: HTMLElement;
  readonly button: HTMLButtonElement;
}

/** Readable title text is DOM. The heading is scaled by transform each update. */
export function buildTitleDom(doc: Document, onStart: () => void): TitleDom {
  const root = doc.createElement('section');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Title');
  Object.assign(root.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '10',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2rem',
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

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = 'Tap to begin';
  button.addEventListener('click', onStart);
  root.appendChild(button);

  return { root, heading, button };
}

/** Pulsing yellow title over the planet backdrop. Tap continues; the Director decides where. */
export class TitleScene extends Phaser.Scene {
  private dom?: TitleDom;
  private onStart?: () => void;
  private elapsedMs = 0;
  private reduced = false;

  constructor() {
    super(SceneKey.Title);
  }

  create(): void {
    this.elapsedMs = 0;
    this.reduced = this.readReducedMotion();
    this.onStart = () => this.events.emit(TITLE_START);
    this.dom = buildTitleDom(document, this.onStart);
    (this.game.canvas.parentElement ?? document.body).appendChild(this.dom.root);
    this.dom.button.focus();
    this.applyScale();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
  }

  update(_time: number, delta: number): void {
    this.elapsedMs += delta;
    this.applyScale();
  }

  private applyScale(): void {
    if (this.dom) this.dom.heading.style.transform = `scale(${titleScale(this.elapsedMs, this.reduced)})`;
  }

  private readReducedMotion(): boolean {
    const fromRegistry = this.registry.get(REDUCED_MOTION_REGISTRY_KEY) as boolean | undefined;
    if (typeof fromRegistry === 'boolean') return fromRegistry;
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private teardown(): void {
    if (this.dom && this.onStart) this.dom.button.removeEventListener('click', this.onStart);
    this.dom?.root.remove();
    this.dom = undefined;
    this.onStart = undefined;
  }
}
