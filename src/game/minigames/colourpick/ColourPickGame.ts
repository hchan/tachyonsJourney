import { MiniGameScene } from '../MiniGameScene';
import {
  hintFor,
  isGarry,
  newRound,
  wavelengthToHex,
  type ColourPickRound,
  type ParticleShape,
} from '../../../core/colourpick';

export const COLOURPICK_SCENE_KEY = 'minigame-colourpick';

/** SVG paths in a 40x40 box. Garry is the star; the cue never depends on colour. */
const SHAPE_PATHS: Record<ParticleShape, string> = {
  star: 'M20 2 L25 15 L38 15 L27.5 23.5 L31.5 37 L20 29 L8.5 37 L12.5 23.5 L2 15 L15 15 Z',
  circle: 'M20 4 A16 16 0 1 1 19.99 4 Z',
  square: 'M5 5 H35 V35 H5 Z',
  triangle: 'M20 4 L37 35 H3 Z',
  diamond: 'M20 2 L38 20 L20 38 L2 20 Z',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/** Builds one particle button. Name and shape are readable text, not just colour. */
export function buildParticleButton(
  doc: Document,
  shape: ParticleShape,
  wavelengthNm: number,
  label: string,
  onPick: () => void,
): HTMLButtonElement {
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', label);
  btn.style.cssText =
    'background:#101028;border:2px solid #fff;border-radius:12px;padding:8px;min-width:72px;min-height:72px;cursor:pointer;color:#fff;font:14px sans-serif;pointer-events:auto;';
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('width', '56');
  svg.setAttribute('height', '56');
  svg.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', SHAPE_PATHS[shape]);
  path.setAttribute('fill', hexCss(wavelengthToHex(wavelengthNm)));
  path.setAttribute('stroke', '#fff');
  path.setAttribute('stroke-width', '2');
  svg.appendChild(path);
  btn.appendChild(svg);
  btn.addEventListener('click', onPick);
  return btn;
}

/** Chapter 4: pick Garry (green light) from near wavelengths. Shape cue as well as colour. */
export class ColourPickGame extends MiniGameScene {
  private round!: ColourPickRound;
  private attempt = 0;
  private root: HTMLElement | null = null;
  private grid: HTMLElement | null = null;
  private msg: HTMLElement | null = null;
  private retryBtn: HTMLButtonElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;

  constructor() {
    super(COLOURPICK_SCENE_KEY);
  }

  protected build(): void {
    const doc = document;
    const root = doc.createElement('div');
    root.setAttribute('data-colourpick', '');
    root.style.cssText =
      'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;color:#fff;font:20px sans-serif;text-align:center;padding:24px;box-sizing:border-box;overflow:auto;pointer-events:none;';
    const mission = doc.createElement('p');
    mission.textContent = `Mission: ${this.miniInit.spec.mission}`;
    const how = doc.createElement('p');
    how.textContent = `${this.miniInit.spec.howToPlay} Garry is also the only star-shaped particle.`;
    const grid = doc.createElement('div');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Particles');
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;justify-content:center;';
    const msg = doc.createElement('p');
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');
    const retryBtn = this.actionButton('Try again', () => this.retry());
    const skipBtn = this.actionButton('Skip this game', () => this.skip());
    root.append(mission, how, grid, msg, retryBtn, skipBtn);
    this.mountOverlay(root);
    this.root = root;
    this.grid = grid;
    this.msg = msg;
    this.retryBtn = retryBtn;
    this.skipBtn = skipBtn;
    this.resetAttempt();
  }

  protected resetAttempt(): void {
    this.round = newRound(this.miniInit.seed + this.attempt, this.miniInit.difficulty);
    this.attempt += 1;
    const grid = this.grid;
    if (!grid) return;
    grid.replaceChildren();
    this.round.candidates.forEach((c, i) => {
      grid.appendChild(
        buildParticleButton(
          document,
          c.shape,
          c.wavelengthNm,
          `Particle ${i + 1}, ${c.shape} shape`,
          () => this.pick(c.id),
        ),
      );
    });
    this.setMessage('Which one is Garry?');
    this.setButtons(false, false);
    (grid.firstElementChild as HTMLElement | null)?.focus();
  }

  private pick(id: number): void {
    if (this.isFinished) return;
    if (isGarry(this.round, id)) {
      this.setMessage('You found Garry!');
      this.setButtons(false, false);
      this.win();
      return;
    }
    const skipNow = this.fail();
    this.setMessage(`${hintFor(this.round, id)} Tap "Try again" when you are ready.`);
    this.setButtons(true, skipNow);
  }

  private setMessage(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }

  private setButtons(retry: boolean, skip: boolean): void {
    if (this.retryBtn) this.retryBtn.hidden = !retry;
    if (this.skipBtn) this.skipBtn.hidden = !skip;
  }

  private actionButton(text: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.hidden = true;
    b.style.cssText = 'font:inherit;padding:10px 24px;pointer-events:auto;';
    b.addEventListener('click', onClick);
    return b;
  }
}
