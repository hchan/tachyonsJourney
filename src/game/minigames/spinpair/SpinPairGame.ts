import Phaser from 'phaser';
import {
  ROUND_COUNT,
  advanceRound,
  answerSpin,
  beginInput,
  createSpinPair,
  playbackTiming,
  retryRound,
  roundRule,
  type Spin,
  type SpinDifficulty,
  type SpinPairState,
} from '../../../core/spinPair';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { tagHint, tagLabel } from '../../ui/FactCardView';
import { MiniGameScene } from '../MiniGameScene';

export const SPIN_SCENE_KEY = 'minigame-spin';

const CX = 640;
const CY = 320;
const REACH_PX = 110;
/** Pause after a finished round that has no tip to show. */
const ROUND_PAUSE_MS = 900;

export const SPIN_GLYPH: Record<Spin, string> = { up: '↑', down: '↓', left: '←', right: '→' };
const OFFSET: Record<Spin, readonly [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const KEYS: readonly [string, Spin][] = [
  ['UP', 'up'],
  ['DOWN', 'down'],
  ['LEFT', 'left'],
  ['RIGHT', 'right'],
];

/** Mirror wording: the answer is "found" in the linked direction, never "you answer her". */
export function ruleLine(round: number): string {
  return roundRule(round) === 'copy'
    ? 'Her partner spins the same way. Yours is found in the SAME direction as hers.'
    : 'Her partner spins the opposite way. When hers is UP, yours is found DOWN.';
}

/**
 * Ch01 spin-pair: watch her spin (arrow glyph, position and a DOM line, never colour alone),
 * then give the linked spin with the arrow keys or four buttons. One wrong move gives a free
 * replay; a second miss uses the shared kind panel. Three rounds end in win().
 */
export class SpinPairGame extends MiniGameScene {
  private state!: SpinPairState;
  private tipShown = false;
  private awaitingRetry = false;
  private lit: Spin | null = null;
  private pulse = { k: 0 };
  private pending: Phaser.Time.TimerEvent[] = [];
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private moveLine: HTMLElement | null = null;
  private glyph: HTMLElement | null = null;
  private ruleEl: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  private tipBox: HTMLElement | null = null;
  private buttons: HTMLButtonElement[] = [];

  constructor() {
    super(SPIN_SCENE_KEY);
  }

  private get difficulty(): SpinDifficulty {
    return this.miniInit.difficulty === 'gentle' ? 'gentle' : 'normal';
  }

  protected build(): void {
    this.tipShown = false;
    this.lit = null;
    this.pulse = { k: 0 };
    this.awaitingRetry = false;
    this.state = createSpinPair(this.miniInit.seed, this.difficulty);
    this.gfx = this.add.graphics();
    this.buildDom();
    // Buttons are off while her spin plays, so the rule line holds focus until they wake.
    this.ruleEl?.focus();
    this.bindInput();
    this.onTeardown(() => {
      this.clearPending();
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.moveLine = this.glyph = this.ruleEl = this.status = this.tipBox = null;
      this.buttons = [];
    });
    this.startPlayback();
  }

  protected resetAttempt(): void {
    this.awaitingRetry = false;
    // "Try it easier" changes the round lengths, so rebuild the current round at the new level.
    if (this.state.difficulty !== this.difficulty) {
      let s = createSpinPair(this.state.seed, this.difficulty);
      while (s.round < this.state.round) s = advanceRound({ ...s, phase: 'roundWon' });
      this.state = s;
    } else {
      this.state = retryRound(this.state);
    }
    this.startPlayback();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (on) {
      this.tweens.killTweensOf(this.pulse);
      this.pulse.k = 0;
    }
    this.draw();
  }

  // --- playback -----------------------------------------------------------------------------

  private clearPending(): void {
    for (const t of this.pending) t.remove();
    this.pending = [];
    this.tweens.killTweensOf(this.pulse);
    this.lit = null;
  }

  private later(ms: number, fn: () => void): void {
    const timer: Phaser.Time.TimerEvent = this.time.delayedCall(ms, () => {
      this.pending = this.pending.filter((t) => t !== timer);
      fn();
    });
    this.pending.push(timer);
  }

  /** Her spin plays back on timers (never per-frame counting). */
  private startPlayback(lead = 'Watch her spin.'): void {
    this.clearPending();
    this.setButtonsEnabled(false);
    const { moveMs, onMs } = playbackTiming(this.state.difficulty);
    const seq = this.state.sequence;
    if (this.ruleEl)
      this.ruleEl.textContent = `Round ${this.state.round} of ${ROUND_COUNT}. ${ruleLine(this.state.round)}`;
    this.say(lead);
    seq.forEach((dir, i) => {
      this.later((i + 1) * moveMs, () => this.showMove(i, dir));
      this.later((i + 1) * moveMs + onMs, () => this.hideMove());
    });
    this.later((seq.length + 1) * moveMs, () => {
      this.state = beginInput(this.state);
      this.setButtonsEnabled(true);
      this.buttons[0]?.focus();
      this.say(`Your turn: ${seq.length} moves. Give the linked spin for each one.`);
      this.draw();
    });
    this.draw();
  }

  private showMove(i: number, dir: Spin): void {
    this.tweens.killTweensOf(this.pulse);
    this.lit = dir;
    const total = this.state.sequence.length;
    if (this.moveLine)
      this.moveLine.textContent = `Move ${i + 1} of ${total}: ${dir.toUpperCase()}`;
    if (this.glyph) this.glyph.textContent = SPIN_GLYPH[dir];
    // Reduced motion: only the highlight, no spin tween.
    if (!this.miniInit.reducedMotion) {
      this.pulse.k = 0;
      this.tweens.add({
        targets: this.pulse,
        k: 1,
        duration: playbackTiming(this.state.difficulty).onMs,
        onUpdate: () => this.draw(),
      });
    }
    this.draw();
  }

  private hideMove(): void {
    this.tweens.killTweensOf(this.pulse);
    this.lit = null;
    this.pulse.k = 0;
    if (this.glyph) this.glyph.textContent = '';
    this.draw();
  }

  // --- answering ----------------------------------------------------------------------------

  /** One path for keys and buttons. */
  private answer(dir: Spin): void {
    if (this.isFinished || this.awaitingRetry || this.state.phase !== 'input') return;
    const { state, result } = answerSpin(this.state, dir);
    this.state = state;
    switch (result) {
      case 'ok':
        this.say(`Good. ${this.state.progress} of ${this.state.sequence.length}.`);
        break;
      case 'replay':
        this.startPlayback('Not quite. Watch her spin once more, then try again.');
        break;
      case 'missed':
        this.awaitingRetry = true;
        this.setButtonsEnabled(false);
        this.say('Not quite. Pick Try again, or ask for an easier one.');
        this.missed();
        break;
      case 'roundWon':
        this.roundDone();
        break;
      case 'won':
        this.setButtonsEnabled(false);
        this.say('You matched every spin!');
        this.win();
        break;
    }
  }

  private roundDone(): void {
    this.setButtonsEnabled(false);
    const tip = this.miniInit.spec.tip;
    if (this.state.round === 1 && tip && !this.tipShown) {
      this.tipShown = true;
      this.showTip(tip.title, tip.body, tagLabel(tip.tag), tagHint(tip.tag));
      return;
    }
    this.say('Round complete!');
    this.later(ROUND_PAUSE_MS, () => this.nextRound());
  }

  private nextRound(): void {
    this.state = advanceRound(this.state);
    this.startPlayback();
  }

  private showTip(title: string, body: string, label: string, hint: string): void {
    const box = this.tipBox;
    if (!box) return;
    box.replaceChildren();
    const h = document.createElement('h3');
    h.style.cssText = 'margin:0 0 4px;font:inherit;font-weight:bold;';
    h.textContent = title;
    const p = document.createElement('p');
    p.style.cssText = 'margin:0 0 4px;';
    p.textContent = body;
    const tag = document.createElement('p');
    tag.setAttribute('data-spin-tag', '');
    tag.style.cssText = `margin:0 0 8px;font-size:${uiFont(1)};`;
    tag.textContent = `${label}: ${hint}`;
    const ok = this.makeButton('Got it', () => {
      box.hidden = true;
      box.replaceChildren();
      this.nextRound();
    });
    box.append(h, p, tag, ok);
    box.hidden = false;
    ok.focus();
  }

  // --- drawing and DOM ----------------------------------------------------------------------

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    // Two spinners, hers and the partner (shown as a ring only). Position carries the meaning.
    g.lineStyle(4, 0x8a8aa8, 1);
    g.strokeCircle(CX, CY, REACH_PX);
    g.fillStyle(0x66aaff, 1);
    g.fillCircle(CX, CY, 16);
    if (this.lit) {
      const [dx, dy] = OFFSET[this.lit];
      const grow = this.miniInit.reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(this.pulse.k * Math.PI);
      g.fillStyle(0xffee88, 1);
      g.fillCircle(CX + dx * REACH_PX, CY + dy * REACH_PX, 22 * (1 + 0.3 * grow));
    }
  }

  private setButtonsEnabled(on: boolean): void {
    for (const b of this.buttons) b.disabled = !on;
  }

  private say(text: string): void {
    if (this.status) this.status.textContent = text;
  }

  private makeButton(label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};pointer-events:auto;`;
    b.addEventListener('click', fn);
    return b;
  }

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-spin-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const para = (attr: string, extra = ''): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = `margin:0 auto 6px;max-width:720px;${extra}`;
      return p;
    };
    this.ruleEl = para('data-spin-rule');
    this.ruleEl.setAttribute('tabindex', '-1');
    this.moveLine = para('data-spin-move');
    this.glyph = para('data-spin-glyph', `font-size:${uiFont(3)};min-height:1.2em;`);
    this.glyph.setAttribute('aria-hidden', 'true');
    this.status = para('data-spin-status');
    // One polite region wraps the move line and the status so each is still announced.
    const live = document.createElement('div');
    live.setAttribute('aria-live', 'polite');
    live.append(this.moveLine, this.glyph, this.status);

    const tip = document.createElement('div');
    tip.setAttribute('data-spin-tip', '');
    tip.setAttribute('role', 'region');
    tip.setAttribute('aria-label', 'Did you know?');
    tip.hidden = true;
    tip.style.cssText =
      'margin:0 auto 8px;max-width:640px;padding:12px;background:#1b1b3a;border:2px solid #fff;pointer-events:auto;';
    this.tipBox = tip;

    const pad = document.createElement('div');
    this.buttons = KEYS.map(([, dir]) => {
      const b = this.makeButton(SPIN_GLYPH[dir], () => this.answer(dir));
      b.setAttribute('aria-label', `Spin ${dir}`);
      return b;
    });
    pad.append(...this.buttons);
    root.append(this.ruleEl, live, tip, pad);
    this.mountOverlay(root);
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    const handlers: [string, () => void][] = KEYS.map(([name, dir]) => [
      `keydown-${name}`,
      () => this.answer(dir),
    ]);
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }
}
