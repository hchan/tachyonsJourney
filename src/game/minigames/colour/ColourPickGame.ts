import Phaser from 'phaser';
import {
  ROUNDS,
  SCIENCE_TAG,
  TARGET_NM,
  makeRound,
  newColourState,
  pick,
  type ColourState,
  type Photon,
  type PhotonShape,
  type Round,
} from '../../../core/colourPick';
import { mulberry32 } from '../../../core/rng';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';

export const COLOUR_SCENE_KEY = 'minigame-colour';

const ROW_Y = 330;
const RADIUS = 52;

/** Rough display colour for a wavelength (the label and shape carry the meaning). */
function nmToHex(nm: number): number {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
    r = (440 - nm) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = (510 - nm) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = (645 - nm) / 65;
  } else r = 1;
  const c = (v: number): number => Math.round(Math.max(0, Math.min(1, v)) * 255);
  return (c(r) << 16) | (c(g) << 8) | c(b);
}

/** Polygon outline points for a shape, centred on 0,0. */
function outline(shape: PhotonShape, r: number): Phaser.Math.Vector2[] {
  const poly = (n: number, rot: number, inner = 1): Phaser.Math.Vector2[] =>
    Array.from({ length: n }, (_, i) => {
      const a = rot + (i / n) * Math.PI * 2;
      const rr = i % 2 === 1 ? r * inner : r;
      return new Phaser.Math.Vector2(Math.cos(a) * rr, Math.sin(a) * rr);
    });
  switch (shape) {
    case 'triangle':
      return poly(3, -Math.PI / 2);
    case 'square':
      return poly(4, Math.PI / 4);
    case 'diamond':
      return poly(4, 0);
    case 'hexagon':
      return poly(6, 0);
    case 'star':
      return poly(10, -Math.PI / 2, 0.45);
    default:
      return poly(24, 0);
  }
}

const GLYPH: Record<PhotonShape, string> = {
  circle: '●',
  triangle: '▲',
  square: '■',
  diamond: '◆',
  star: '★',
  hexagon: '⬢',
};

/** Ch04: pick Garry, the green photon (about 530 nm), among near wavelengths. */
export class ColourPickGame extends MiniGameScene {
  private rng: () => number = mulberry32(1);
  private state: ColourState = newColourState();
  private round!: Round;
  private focus = 0;
  private gfx: Phaser.GameObjects.Graphics[] = [];
  private ring: Phaser.GameObjects.Graphics | null = null;
  private msg: HTMLElement | null = null;
  private listEl: HTMLElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;
  private readonly keyHandlers: [string, () => void][] = [];

  constructor() {
    super(COLOUR_SCENE_KEY);
  }

  init(data: MiniGameSceneData): void {
    super.init(data);
    this.rng = mulberry32(data.init.seed);
    this.state = newColourState();
    this.focus = 0;
    this.gfx = [];
    this.ring = null;
    this.keyHandlers.length = 0;
  }

  protected build(): void {
    this.buildDom();
    this.bindKey('keydown-LEFT', () => this.moveFocus(-1));
    this.bindKey('keydown-RIGHT', () => this.moveFocus(1));
    this.bindKey('keydown-ENTER', () => this.choose(this.focus));
    this.onTeardown(() => {
      for (const [event, fn] of this.keyHandlers) this.input.keyboard?.off(event, fn);
      this.keyHandlers.length = 0;
      this.gfx = [];
      this.ring = null;
      this.msg = this.listEl = null;
      this.skipBtn = null;
    });
    this.deal();
    this.say(this.miniInit.spec.howToPlay);
  }

  protected resetAttempt(): void {
    this.deal();
  }

  private difficulty(): 'gentle' | 'normal' {
    return this.miniInit.difficulty;
  }

  /** Lays out a fresh round (canvas shapes plus DOM buttons carrying the labels). */
  private deal(): void {
    for (const g of this.gfx) g.destroy();
    this.gfx = [];
    this.listEl?.replaceChildren();
    this.round = makeRound(this.rng, this.difficulty());
    this.focus = 0;
    const n = this.round.photons.length;
    const gap = 1280 / (n + 1);
    this.round.photons.forEach((p, i) => {
      const x = gap * (i + 1);
      const g = this.add.graphics({ x, y: ROW_Y });
      g.fillStyle(nmToHex(p.nm), 1);
      g.lineStyle(5, 0xffffff, 1);
      const pts = outline(p.shape, RADIUS);
      g.fillPoints(pts, true);
      g.strokePoints(pts, true);
      g.setInteractive(
        new Phaser.Geom.Circle(0, 0, RADIUS + 8),
        Phaser.Geom.Circle.Contains,
      );
      g.on('pointerdown', () => this.choose(i));
      if (!this.miniInit.reducedMotion) {
        this.tweens.add({
          targets: g,
          y: ROW_Y - 10,
          duration: 1200 + i * 150,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.gfx.push(g);
      this.listEl?.append(this.photonButton(p, i));
    });
    this.drawRing();
  }

  private photonButton(p: Photon, index: number): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${GLYPH[p.shape]} ${p.shape}: ${p.label}`;
    b.style.cssText = 'font:inherit;margin:4px;padding:8px 12px;';
    b.addEventListener('click', () => this.choose(index));
    return b;
  }

  private moveFocus(step: number): void {
    if (this.isFinished) return;
    const n = this.round.photons.length;
    this.focus = (this.focus + step + n) % n;
    this.drawRing();
    const p = this.round.photons[this.focus] as Photon;
    this.say(`${p.shape}: ${p.label}. Press Enter to pick it.`);
  }

  private drawRing(): void {
    this.ring?.destroy();
    const g = this.gfx[this.focus];
    if (!g) return;
    this.ring = this.add.graphics({ x: g.x, y: ROW_Y });
    this.ring.lineStyle(4, 0xffff66, 1);
    this.ring.strokeCircle(0, 0, RADIUS + 16);
  }

  private choose(index: number): void {
    if (this.isFinished) return;
    const photon = this.round.photons[index];
    if (!photon) return;
    const out = pick(this.state, this.round, photon.id);
    if (out.kind === 'ignored') return;
    this.state = out.state;
    if (out.kind === 'wrong') {
      // Gentle: a hint and a fresh round; never a game over.
      const skip = this.fail();
      this.say(out.hint);
      this.retry();
      if (this.skipBtn) this.skipBtn.hidden = !skip;
      return;
    }
    if (out.won) {
      this.say(
        `You found Garry! Green light is about ${TARGET_NM} nm (${SCIENCE_TAG}).`,
      );
      this.win();
      return;
    }
    this.say(`Yes, that is Garry! Round ${this.state.round + 1} of ${ROUNDS}.`);
    this.deal();
  }

  private bindKey(event: string, fn: () => void): void {
    this.input.keyboard?.on(event, fn);
    this.keyHandlers.push([event, fn]);
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const parent = this.game.canvas.parentElement ?? document.body;
    const root = this.trackDom(document.createElement('div'));
    root.setAttribute('data-colour-ui', '');
    root.style.cssText =
      'position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:18px sans-serif;pointer-events:none;';
    const mission = document.createElement('p');
    mission.textContent = `Mission: ${this.miniInit.spec.mission}`;
    mission.style.cssText = 'margin:0 0 6px;';
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 8px;max-width:720px;';
    const list = document.createElement('div');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', 'Photons');
    list.style.cssText = 'pointer-events:auto;';
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = 'Skip';
    skip.hidden = true;
    skip.style.cssText = 'font:inherit;margin:6px;padding:8px 16px;pointer-events:auto;';
    skip.addEventListener('click', () => this.skip());
    root.append(mission, msg, list, skip);
    parent.append(root);
    this.msg = msg;
    this.listEl = list;
    this.skipBtn = skip;
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }
}
