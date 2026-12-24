import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import {
  adjust,
  EINSTEIN_LINES,
  einsteinMood,
  hintFor,
  judge,
  lean,
  MAX_TOKENS,
  ROUNDS,
  type EinsteinMood,
  type Mix,
} from '../../../core/ratio';
import { DESIGN_WIDTH } from '../../../core/design';
import type { MiniGameInit } from '../../../story/types';
import { RATIO_LINES, ratioBalancesLine, ratioCountsLine } from '../../../story/miniGameLines';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { MiniGameScene, MISSION_CLEAR, type MiniGameSceneData } from '../MiniGameScene';

export const RATIO_SCENE_KEY = 'minigame-ratio';

/** Used when the scene is opened on its own. */
export const STANDALONE_INIT: MiniGameInit = {
  chapterId: 'ch09-smartest-man',
  spec: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission:
      'Mix pull and push to match the real universe: 2 parts dark matter for every 5 parts dark energy.',
    howToPlay:
      'Add 2 dark matter for every 5 dark energy, then tap Mix it. Keys: M adds dark matter and N takes one away, E adds dark energy and R takes one away, Enter mixes.',
    hint: 'Add a little at a time and watch the balance. You can try again as often as you like.',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

const CENTRE = { x: DESIGN_WIDTH / 2, y: 300 };
const BASE_RADIUS = 110;
const TWEEN_MS = 250;
/** With less room than this for the message, the keys and rule notes give way. */
const MESSAGE_LINES = 3;
/** With less room than this, the controls squeeze up too (a short window at the largest text). */
const SQUEEZE_LINES = 2;

const COUNTS_CSS = 'margin:0 auto 6px;max-width:640px;';
/** Squeezed: the counts are set as small as the notes. */
const COUNTS_SQUEEZED_CSS = `margin:0 auto;max-width:640px;line-height:1.15;font-size:${uiFont(0.875)};`;
/** The usual button. */
const BUTTON_CSS =
  'font:inherit;margin:4px;padding:10px 16px;min-width:44px;min-height:44px;pointer-events:auto;';
/** Squeezed: one row, the same text size, each label wrapping onto two lines. Still at least 44px. */
const BUTTON_SQUEEZED_CSS =
  'font:inherit;line-height:1;margin:1px 2px;padding:0 2px;flex:1 1 0;min-width:min-content;min-height:44px;pointer-events:auto;';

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
 * mix is about 2 : 5. The mini-universe on screen leans live. The 2 : 5 mix is measured
 * (`ch09.fact.ratio-real`); that it balances is the game rule.
 * Wrong mixes never end the game (retry, hint, skip after 2).
 */
export class RatioMixerGame extends MiniGameScene {
  private mix: Mix = { matter: 0, energy: 0 };
  /** Index into ROUNDS: round 1 is 2 : 5, round 2 is 4 : 10. */
  private round = 0;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** html[data-high-contrast="true"], read once when the game starts. */
  private highContrast = false;
  /** Currently drawn lean (-1..1), tweened unless reduced motion. */
  private shown = { lean: 0 };
  private root: HTMLElement | null = null;
  /** The scrolling block above the controls: concept line and message. */
  private topBlock: HTMLElement | null = null;
  private msg: HTMLElement | null = null;
  /** Counts, then the keys and rule notes: the part of the controls above the buttons. */
  private head: HTMLElement | null = null;
  private notes: HTMLElement | null = null;
  private counts: HTMLElement | null = null;
  /** The five buttons. */
  private row: HTMLElement | null = null;
  /** Visually hidden copy of the counts inside the live region, so changes are heard. */
  private countsSaid: HTMLElement | null = null;
  /** Last mood posted: the mood line only changes when this does. */
  private mood: EinsteinMood | null = null;
  /** True while the shared miss panel is open: keys are ignored then. */
  private panelOpen = false;
  /** True once this attempt's free first miss has been spent (reset on retry and restart). */
  private freeTryUsed = false;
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
    this.round = 0;
    this.shown = { lean: 0 };
    this.panelOpen = false;
    this.freeTryUsed = false;
    this.mood = null;
  }

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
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
          // A held Enter mixes once per press.
          if (event?.repeat) return;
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
    this.freeTryUsed = false;
    this.mood = null;
    if (this.controls) this.controls.hidden = false;
    this.say(this.round > 0 ? this.roundPrompt() : this.miniInit.spec.howToPlay);
    this.refresh(false);
    this.firstControl?.focus();
  }

  /** The round-2 prompt, shown after the first balance and again after a retry. */
  private roundPrompt(afterWin = false): string {
    const t = this.target();
    return `${afterWin ? 'Now try' : 'Try'} ${t.matter} dark matter and ${t.energy} dark energy.`;
  }

  private target(): Mix {
    return ROUNDS[this.round] ?? ROUNDS[0]!;
  }

  private change(kind: keyof Mix, delta: number): void {
    if (this.isFinished || this.panelOpen) return;
    this.mix = adjust(this.mix, kind, delta);
    this.refresh(false);
  }

  private check(): void {
    if (this.isFinished || this.panelOpen) return;
    const verdict = judge(this.mix, this.miniInit.difficulty, this.target());
    if (verdict === 'balanced' && this.round < ROUNDS.length - 1) {
      // Round 1 is not the win: the same balance again at a bigger size comes next.
      this.round += 1;
      this.mix = { matter: 0, energy: 0 };
      this.mood = null;
      this.refresh(false);
      const t = this.target();
      this.say(ratioBalancesLine(t.matter, t.energy));
      return;
    }
    if (verdict === 'balanced') {
      this.say(RATIO_LINES.twiceStillBalances);
      winSparkle(this, CENTRE.x, CENTRE.y, this.miniInit.reducedMotion);
      this.win();
      this.setDisabled(true);
      return;
    }
    if (verdict === 'empty') {
      this.say(hintFor(verdict, this.target()));
      return;
    }
    this.say(hintFor(verdict, this.target()));
    if (!this.freeTryUsed) {
      // Free first miss: hint only; the mix and round stay, nothing is reported.
      this.freeTryUsed = true;
      return;
    }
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

  /**
   * Redraw the mini-universe and counts. Tweens the lean unless reduced motion. New counts are
   * also announced, except on the first draw, where the how-to-play line is heard instead.
   */
  private refresh(immediate: boolean): void {
    if (this.counts) {
      const text = ratioCountsLine(
        this.mix.matter,
        this.mix.energy,
        MAX_TOKENS,
        this.round + 1,
        ROUNDS.length,
      );
      // An unchanged line is not written again, so it is never read out twice.
      if (this.counts.textContent !== text) {
        this.counts.textContent = text;
        if (!immediate && this.countsSaid) this.countsSaid.textContent = text;
      }
    }
    this.updateMood();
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

  /** Posts Einstein's line only when his mood changes, not every frame. */
  private updateMood(): void {
    const mood = einsteinMood(this.mix, this.miniInit.difficulty, this.target());
    if (mood === this.mood) return;
    const first = this.mood === null;
    this.mood = mood;
    if (first) return; // the how-to-play line stays on screen until the mood changes
    this.say(EINSTEIN_LINES[mood]);
  }

  /** Einstein's face: a shape cue that does not rely on colour (flat zigzag, line, smile). */
  private drawFace(g: Phaser.GameObjects.Graphics): void {
    const x = 90;
    const y = 190;
    g.lineStyle(3, 0xffffff, 1);
    g.strokeCircle(x, y, 32);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x - 11, y - 8, 3);
    g.fillCircle(x + 11, y - 8, 3);
    g.beginPath();
    if (this.mood === 'content') {
      g.arc(x, y + 2, 18, 0.2 * Math.PI, 0.8 * Math.PI, false);
    } else if (this.mood === 'closer') {
      g.moveTo(x - 12, y + 14);
      g.lineTo(x + 12, y + 14);
    } else {
      g.moveTo(x - 14, y + 16);
      g.lineTo(x - 7, y + 10);
      g.lineTo(x, y + 16);
      g.lineTo(x + 7, y + 10);
      g.lineTo(x + 14, y + 16);
    }
    g.strokePath();
  }

  /** Positive lean squeezes the universe in; negative stretches it out. */
  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    const l = this.shown.lean;
    const radius = BASE_RADIUS * (1 - 0.4 * l);
    const balanced = judge(this.mix, this.miniInit.difficulty, this.target()) === 'balanced';
    g.clear();
    this.drawFace(g);
    const hc = this.highContrast;
    if (hc) g.lineStyle(4, 0xffffff, 1);
    else g.lineStyle(4, 0x6688aa, 0.6);
    g.strokeCircle(CENTRE.x, CENTRE.y, BASE_RADIUS);
    g.fillStyle(balanced ? 0x66cc88 : l > 0 ? 0x5577dd : 0xdd9944, hc ? 1 : 0.85);
    g.fillCircle(CENTRE.x, CENTRE.y, radius);
    // Tokens as dots: blue ring inside (pull), orange ring outside (push).
    for (let i = 0; i < this.mix.matter; i++) {
      const a = (i / MAX_TOKENS) * Math.PI * 2;
      // High contrast: shape, not colour (matter = filled white dot, energy = white ring).
      g.fillStyle(hc ? 0xffffff : 0x3355ff, 1);
      g.fillCircle(
        CENTRE.x + Math.cos(a) * (BASE_RADIUS + 30),
        CENTRE.y + Math.sin(a) * (BASE_RADIUS + 30),
        6,
      );
    }
    for (let i = 0; i < this.mix.energy; i++) {
      const a = (i / MAX_TOKENS) * Math.PI * 2;
      const x = CENTRE.x + Math.cos(a) * (BASE_RADIUS + 56);
      const y = CENTRE.y + Math.sin(a) * (BASE_RADIUS + 56);
      if (hc) {
        g.lineStyle(3, 0xffffff, 1);
        g.strokeCircle(x, y, 6);
      } else {
        g.fillStyle(0xff9922, 1);
        g.fillCircle(x, y, 6);
      }
    }
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-ratio-ui', '');
    // A column below the mission line. Controls taller than it run off its top, not off screen.
    root.style.cssText = `position:absolute;left:0;right:0;top:${MISSION_CLEAR};bottom:12px;display:flex;flex-direction:column;justify-content:flex-end;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    // The message sits at the top so the shared miss panel (bottom) never covers it.
    // One polite region holds the message and a hidden copy of the counts, written separately.
    const live = document.createElement('div');
    live.setAttribute('aria-live', 'polite');
    const msg = document.createElement('p');
    msg.style.cssText = 'margin:0 auto;max-width:640px;';
    const countsSaid = document.createElement('div');
    countsSaid.style.cssText =
      'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);';
    live.append(msg, countsSaid);
    // The top block takes the room the controls leave and scrolls inside it.
    const topBlock = document.createElement('div');
    topBlock.style.cssText =
      'position:relative;flex:1 1 0;min-height:0;overflow:hidden auto;pointer-events:auto;';
    const controls = document.createElement('div');
    controls.setAttribute('data-ratio-controls', '');
    controls.style.cssText = 'flex:none;';
    const counts = document.createElement('p');
    counts.style.cssText = COUNTS_CSS;
    const keysNote = document.createElement('p');
    keysNote.style.cssText = `margin:0 auto 6px;font-size:${uiFont(0.875)};`;
    keysNote.textContent = RATIO_LINES.keysNote;

    const ruleNote = document.createElement('p');
    ruleNote.setAttribute('data-ratio-rule', '');
    ruleNote.style.cssText = `margin:0 auto 6px;font-size:${uiFont(0.875)};`;
    ruleNote.textContent = RATIO_LINES.ruleNote;

    const mk = (label: string, keys: string, fn: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-keyshortcuts', keys);
      b.textContent = label;
      b.style.cssText = BUTTON_CSS;
      // At least 44px: touch friendly. Both button styles keep it.
      b.style.minHeight = '44px';
      // A held Enter or Space (also one held over from the last fact card) must not repeat the
      // click: swallow the auto-repeats. Registered before click: some test fakes keep only the
      // last listener.
      b.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      });
      b.addEventListener('click', fn);
      return b;
    };
    const buttons = [
      mk('+ Dark matter', 'M', () => this.change('matter', 1)),
      mk('- Dark matter', 'N', () => this.change('matter', -1)),
      mk('+ Dark energy', 'E', () => this.change('energy', 1)),
      mk('- Dark energy', 'R', () => this.change('energy', -1)),
    ];
    this.firstControl = buttons[0] ?? null;
    this.mixBtn = mk('Mix it', 'Enter', () => this.check());
    const notes = document.createElement('div');
    notes.append(keysNote, ruleNote);
    const head = document.createElement('div');
    head.append(counts, notes);
    const row = document.createElement('div');
    row.append(...buttons, this.mixBtn);
    controls.append(head, row);
    introLine(this.miniInit.spec, topBlock);
    topBlock.append(live);
    root.append(topBlock, controls);
    this.controls = controls;
    this.mountOverlay(root);
    this.root = root;
    this.topBlock = topBlock;
    this.head = head;
    this.notes = notes;
    this.row = row;
    this.msg = msg;
    this.counts = counts;
    this.countsSaid = countsSaid;
    // The root follows the canvas and text size, the page the window, and the counts the miss panel
    // hiding the controls. fit() only resizes the counts when the squeeze turns on or off, and the
    // next call then finds the same answer, so it settles.
    if (typeof ResizeObserver === 'function') {
      const watch = new ResizeObserver(() => this.fit());
      watch.observe(root);
      watch.observe(counts);
      watch.observe(document.body);
      this.onTeardown(() => watch.disconnect());
    }
    this.onTeardown(() => {
      this.root = this.msg = this.counts = this.countsSaid = this.controls = null;
      this.topBlock = this.head = this.notes = this.row = null;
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
    this.fit();
  }

  /**
   * The fixed Privacy link (index.html) sits bottom right, above the game: lift the controls when
   * the last button would be under it, so a tap on Mix it never leaves the game.
   */
  private clearPrivacyLink(): void {
    if (!this.controls || !this.mixBtn) return;
    this.controls.style.paddingBottom = '0px';
    if (typeof document.getElementById !== 'function') return;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const mix = this.mixBtn.getBoundingClientRect();
    const under = mix.top + mix.height - link.top;
    if (under <= 0 || mix.left + mix.width <= link.left || mix.left >= link.left + link.width)
      return;
    this.controls.style.paddingBottom = `${Math.ceil(under) + 4}px`;
  }

  /**
   * The last resort for room: the column starts right under the mission line and ends nearer the
   * bottom edge, the counts shrink and the buttons make one row left of the Privacy link.
   * Turning it off restores the usual layout.
   */
  private squeeze(on: boolean): void {
    const { root, topBlock, controls, counts, row } = this;
    if (!root || !topBlock || !controls || !counts || !row) return;
    // The mission line's real bottom edge: it may end above or below MISSION_CLEAR.
    const mission = on
      ? root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0]
      : undefined;
    topBlock.style.marginTop = mission
      ? `${mission.offsetTop + mission.offsetHeight - root.offsetTop}px`
      : '';
    controls.style.marginBottom = on ? '-8px' : '';
    counts.style.cssText = on ? COUNTS_SQUEEZED_CSS : COUNTS_CSS;
    for (const b of Array.from(row.children) as HTMLElement[]) {
      b.style.cssText = on ? BUTTON_SQUEEZED_CSS : BUTTON_CSS;
    }
    row.style.paddingRight = '';
    // The side padding keeps the end buttons' focus ring on screen.
    row.style.cssText = on
      ? 'display:flex;flex-wrap:wrap;justify-content:center;padding:0 5px;'
      : '';
    if (!on || typeof document.getElementById !== 'function') return;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const box = row.getBoundingClientRect();
    const over = box.left + box.width - link.left;
    if (over > 0) row.style.paddingRight = `${Math.ceil(over) + 4}px`;
  }

  /**
   * Keeps the message readable: the notes move into the scrolling top block when it is too short,
   * the controls squeeze up if two lines still do not fit, then the block is scrolled to the start
   * of the message. Scrolling is instant and moves no focus.
   */
  private fit(): void {
    const { topBlock, msg, head, notes, controls } = this;
    if (!topBlock || !msg || !head || !notes || !controls) return;
    // Measure with everything in its usual place: the notes under the counts, no squeeze.
    head.append(notes);
    this.squeeze(false);
    this.clearPrivacyLink();
    const line =
      typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(msg).fontSize) * 1.2 : 0;
    const short = (lines: number): boolean =>
      !controls.hidden && topBlock.clientHeight < line * lines;
    if (short(MESSAGE_LINES)) topBlock.append(notes);
    if (short(SQUEEZE_LINES)) {
      this.squeeze(true);
      this.clearPrivacyLink();
    }
    topBlock.scrollTop = msg.offsetTop;
  }
}
