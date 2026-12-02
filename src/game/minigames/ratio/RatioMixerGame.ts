import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import { adjust, hintFor, judge, lean, MAX_TOKENS, type Mix } from '../../../core/ratio';
import { DESIGN_WIDTH } from '../../../core/design';
import type { MiniGameInit } from '../../../story/types';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';

export const RATIO_SCENE_KEY = 'minigame-ratio';

/** Used when the scene is opened on its own. */
export const STANDALONE_INIT: MiniGameInit = {
  chapterId: 'ch09-smartest-man',
  spec: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission: 'Mix pull and push until the meter balances.',
    howToPlay:
      'Add 2 dark matter for every 5 dark energy: tap the buttons, or press M or N for matter and E or R for energy. Then tap Mix it, or press Enter.',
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
  readonly run: (event?: KeyboardEvent) => void;
}

/** True for a real button (false where the DOM has no HTMLButtonElement). */
function isButton(el: unknown): boolean {
  return typeof HTMLButtonElement !== 'undefined' && el instanceof HTMLButtonElement;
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
  /** True while the shared miss panel is open: keys are ignored then. */
  private panelOpen = false;
  private mixBtn: HTMLButtonElement | null = null;
  private firstControl: HTMLButtonElement | null = null;
  /** Counts, keys note and buttons: hidden while the shared miss panel covers the bottom. */
  private controls: HTMLElement | null = null;

  constructor() {
    super(RATIO_SCENE_KEY);
  }

  override init(data?: Partial<MiniGameSceneData>): void {
    super.init({ init: data?.init ?? STANDALONE_INIT, onFinish: data?.onFinish });
    this.mix = { matter: 0, energy: 0 };
    this.shown = { lean: 0 };
    this.panelOpen = false;
  }

  protected build(): void {
    this.gfx = this.add.graphics();
    this.buildDom();
    this.say(this.miniInit.spec.howToPlay);
    this.refresh(true);
    this.firstControl?.focus();

    const keys: KeyBinding[] = [
      { key: 'keydown-M', run: () => this.change('matter', 1) },
      { key: 'keydown-N', run: () => this.change('matter', -1) },
      { key: 'keydown-E', run: () => this.change('energy', 1) },
      { key: 'keydown-R', run: () => this.change('energy', -1) },
      {
        key: 'keydown-ENTER',
        run: (event) => {
          // Enter on a focused button already clicks it; do not also mix.
          if (isButton(event?.target) || isButton(document.activeElement)) return;
          this.check();
        },
      },
    ];
    const kb = this.input.keyboard;
    for (const { key, run } of keys) kb?.on(key, run);
    this.onTeardown(() => {
      for (const { key, run } of keys) kb?.off(key, run);
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
    });
  }

  protected resetAttempt(): void {
    this.mix = { matter: 0, energy: 0 };
    this.panelOpen = false;
    if (this.controls) this.controls.hidden = false;
    this.say(this.miniInit.spec.howToPlay);
    this.refresh(false);
    this.firstControl?.focus();
  }

  private change(kind: keyof Mix, delta: number): void {
    if (this.isFinished || this.panelOpen) return;
    this.mix = adjust(this.mix, kind, delta);
    this.refresh(false);
  }

  private check(): void {
    if (this.isFinished || this.panelOpen) return;
    const verdict = judge(this.mix, this.miniInit.difficulty);
    if (verdict === 'balanced') {
      this.say(
        'It balances! In this game, 2 dark matter to 5 dark energy keeps the pull and the push even.',
      );
      this.win();
      this.setDisabled(true);
      return;
    }
    if (verdict === 'empty') {
      this.say(hintFor(verdict));
      return;
    }
    this.say(hintFor(verdict));
    if (this.controls) this.controls.hidden = true;
    this.panelOpen = true;
    this.missed();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (!on) return; // OFF does not restart a tween.
    this.tweens.killTweensOf(this.shown);
    this.shown.lean = lean(this.mix);
    this.draw();
  }

  /** Redraw the mini-universe and counts. Tweens the lean unless reduced motion. */
  private refresh(immediate: boolean): void {
    if (this.counts) {
      this.counts.textContent = `Pull: ${this.mix.matter}. Push: ${this.mix.energy}. (Up to ${MAX_TOKENS} each.)`;
    }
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
    const root = this.trackDom(document.createElement('div'));
    root.setAttribute('data-ratio-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;top:0;bottom:0;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    // The message sits at the top so the shared miss panel (bottom) never covers it.
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'position:absolute;left:0;right:0;top:12px;margin:0 auto;max-width:640px;';
    const controls = document.createElement('div');
    controls.setAttribute('data-ratio-controls', '');
    controls.style.cssText = 'position:absolute;left:0;right:0;bottom:12px;';
    const counts = document.createElement('p');
    counts.style.cssText = 'margin:0 auto 6px;max-width:640px;';
    const keysNote = document.createElement('p');
    keysNote.style.cssText = `margin:0 auto 6px;font-size:${uiFont(0.875)};`;
    keysNote.textContent = 'Keys: M and N change the pull. E and R change the push. Enter = mix.';

    const ruleNote = document.createElement('p');
    ruleNote.setAttribute('data-ratio-rule', '');
    ruleNote.style.cssText = `margin:0 auto 6px;font-size:${uiFont(0.875)};`;
    ruleNote.textContent = 'This balance is a game rule, not a measurement.';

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
    this.firstControl = buttons[0] ?? null;
    this.mixBtn = mk('Mix it', () => this.check());
    const hint = mk('Hint', () => this.say(this.miniInit.spec.hint));
    controls.append(counts, keysNote, ruleNote, ...buttons, this.mixBtn, hint);
    root.append(msg, controls);
    this.controls = controls;
    this.mountOverlay(root);
    this.root = root;
    this.msg = msg;
    this.counts = counts;
    this.onTeardown(() => {
      this.root = this.msg = this.counts = this.controls = null;
      this.mixBtn = null;
      this.firstControl = null;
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
