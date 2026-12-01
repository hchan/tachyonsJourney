import Phaser from 'phaser';
import { adjust, hintFor, judge, lean, MAX_TOKENS, type Mix } from '../../../core/ratio';
import { DESIGN_WIDTH } from '../../../core/design';
import type { MiniGameInit } from '../../../story/types';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';

export const RATIO_SCENE_KEY = 'minigame-ratio';

/** Used when the scene is opened on its own. */
const STANDALONE_INIT: MiniGameInit = {
  chapterId: 'ch09-smartest-man',
  spec: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission: "Mix gravity (a pull) and dark energy (a push) in Einstein's model until it balances.",
    howToPlay: 'Mix the two forces in a 5 : 14 ratio of gravity to expansion.',
    hint: 'Add a little at a time and watch the balance. You can try again as often as you like.',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

const CENTRE = { x: DESIGN_WIDTH / 2, y: 300 };
const BASE_RADIUS = 110;
const TWEEN_MS = 250;

interface KeyBinding {
  readonly key: string;
  readonly run: () => void;
}

/**
 * Chapter 9 mini-game: add and remove dark-matter and dark-energy tokens until the
 * mix is about 2 : 5. The mini-universe on screen leans live; the ratio is a game rule,
 * not a measurement. Wrong mixes never end the game (retry, hint, skip after 2).
 */
export class RatioMixerGame extends MiniGameScene {
  private mix: Mix = { matter: 0, energy: 0 };
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** Currently drawn lean (-1..1), tweened unless reduced motion. */
  private shown = { lean: 0 };
  private root: HTMLElement | null = null;
  private msg: HTMLElement | null = null;
  private counts: HTMLElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;
  private mixBtn: HTMLButtonElement | null = null;

  constructor() {
    super(RATIO_SCENE_KEY);
  }

  override init(data?: Partial<MiniGameSceneData>): void {
    super.init({ init: data?.init ?? STANDALONE_INIT, onFinish: data?.onFinish });
    this.mix = { matter: 0, energy: 0 };
    this.shown = { lean: 0 };
  }

  protected build(): void {
    this.gfx = this.add.graphics();
    this.buildDom();
    this.say(this.miniInit.spec.howToPlay);
    this.refresh(true);

    const keys: KeyBinding[] = [
      { key: 'keydown-M', run: () => this.change('matter', 1) },
      { key: 'keydown-N', run: () => this.change('matter', -1) },
      { key: 'keydown-E', run: () => this.change('energy', 1) },
      { key: 'keydown-R', run: () => this.change('energy', -1) },
      { key: 'keydown-ENTER', run: () => this.check() },
    ];
    const kb = this.input.keyboard;
    for (const { key, run } of keys) kb?.on(key, run);
    this.onTeardown(() => {
      for (const { key, run } of keys) kb?.off(key, run);
      this.gfx?.destroy();
      this.gfx = null;
    });
  }

  protected resetAttempt(): void {
    this.mix = { matter: 0, energy: 0 };
    this.say(this.miniInit.spec.howToPlay);
    this.refresh(false);
  }

  private change(kind: keyof Mix, delta: number): void {
    if (this.isFinished) return;
    this.mix = adjust(this.mix, kind, delta);
    this.refresh(false);
  }

  private check(): void {
    if (this.isFinished) return;
    const verdict = judge(this.mix, this.miniInit.difficulty);
    if (verdict === 'balanced') {
      this.say(
        'It balances! In this game a mix of about 2 : 5 keeps the pull and the push even. ' +
          'That is a game rule, not a measurement of the real universe.',
      );
      this.win();
      this.setDisabled(true);
      return;
    }
    if (verdict !== 'empty') this.fail();
    this.say(`${hintFor(verdict)} You can keep adjusting, or tap "Start again".`);
    this.showSkip();
  }

  private showSkip(): void {
    if (this.skipBtn) this.skipBtn.hidden = !this.skipAvailable;
  }

  /** Redraw the mini-universe and counts. Tweens the lean unless reduced motion. */
  private refresh(immediate: boolean): void {
    if (this.counts) {
      this.counts.textContent = `Dark matter (pull): ${this.mix.matter}. Dark energy (push): ${this.mix.energy}. Most of each: ${MAX_TOKENS}.`;
    }
    this.showSkip();
    const target = lean(this.mix);
    this.tweens.killTweensOf(this.shown);
    if (immediate || this.miniInit.reducedMotion) {
      this.shown.lean = target;
      this.draw();
      return;
    }
    this.tweens.add({
      targets: this.shown,
      lean: target,
      duration: TWEEN_MS,
      onUpdate: () => this.draw(),
      onComplete: () => this.draw(),
    });
  }

  /** Positive lean squeezes the universe in; negative stretches it out. */
  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    const l = this.shown.lean;
    const radius = BASE_RADIUS * (1 - 0.4 * l);
    const balanced = judge(this.mix, this.miniInit.difficulty) === 'balanced';
    g.clear();
    g.lineStyle(4, 0x6688aa, 0.6);
    g.strokeCircle(CENTRE.x, CENTRE.y, BASE_RADIUS);
    g.fillStyle(balanced ? 0x66cc88 : l > 0 ? 0x5577dd : 0xdd9944, 0.85);
    g.fillCircle(CENTRE.x, CENTRE.y, radius);
    // Tokens as dots: blue ring inside (pull), orange ring outside (push).
    for (let i = 0; i < this.mix.matter; i++) {
      const a = (i / MAX_TOKENS) * Math.PI * 2;
      g.fillStyle(0x3355ff, 1);
      g.fillCircle(
        CENTRE.x + Math.cos(a) * (BASE_RADIUS + 30),
        CENTRE.y + Math.sin(a) * (BASE_RADIUS + 30),
        6,
      );
    }
    for (let i = 0; i < this.mix.energy; i++) {
      const a = (i / MAX_TOKENS) * Math.PI * 2;
      g.fillStyle(0xff9922, 1);
      g.fillCircle(
        CENTRE.x + Math.cos(a) * (BASE_RADIUS + 56),
        CENTRE.y + Math.sin(a) * (BASE_RADIUS + 56),
        6,
      );
    }
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const parent = this.game.canvas.parentElement ?? document.body;
    const root = this.trackDom(document.createElement('div'));
    root.setAttribute('data-ratio-ui', '');
    root.style.cssText =
      'position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:20px sans-serif;pointer-events:none;';
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 6px;max-width:640px;';
    const counts = document.createElement('p');
    counts.style.cssText = 'margin:0 auto 6px;max-width:640px;';
    const keysNote = document.createElement('p');
    keysNote.style.cssText = 'margin:0 auto 6px;font-size:14px;';
    keysNote.textContent =
      'Keys: M or N = more or less dark matter. E or R = more or less dark energy. Enter = mix.';

    const mk = (label: string, fn: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      // At least 44px: touch friendly.
      b.style.cssText =
        'font:inherit;margin:4px;padding:10px 16px;min-width:44px;min-height:44px;pointer-events:auto;';
      b.addEventListener('click', fn);
      return b;
    };
    const buttons = [
      mk('+ Dark matter', () => this.change('matter', 1)),
      mk('- Dark matter', () => this.change('matter', -1)),
      mk('+ Dark energy', () => this.change('energy', 1)),
      mk('- Dark energy', () => this.change('energy', -1)),
    ];
    this.mixBtn = mk('Mix it', () => this.check());
    const again = mk('Start again', () => this.retry());
    const hint = mk('Hint', () => this.say(this.miniInit.spec.hint));
    this.skipBtn = mk('Skip', () => this.skip());
    this.skipBtn.hidden = true;
    root.append(msg, counts, keysNote, ...buttons, this.mixBtn, again, hint, this.skipBtn);
    parent.append(root);
    this.root = root;
    this.msg = msg;
    this.counts = counts;
    this.onTeardown(() => {
      this.root = this.msg = this.counts = null;
      this.skipBtn = this.mixBtn = null;
    });
  }

  private setDisabled(disabled: boolean): void {
    this.root?.querySelectorAll('button').forEach((b) => {
      b.disabled = disabled;
    });
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }
}
