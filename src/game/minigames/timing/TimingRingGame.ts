import { timingOnTimeLine, timingProgressLine } from '../../../story/miniGameLines';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { progressNoteId } from '../../../core/audio/progressNotes';
import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import {
  FAR_PHASE,
  TAPS_TO_ESCAPE,
  hintFor,
  isOnTime,
  newTiming,
  orbitPeriodMs,
  windowForPeriod,
  phaseAt,
  tap,
  type TimingState,
} from '../../../core/timingRing';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';

export const TIMING_SCENE_KEY = 'minigame-timing';

/** Said on the winning tap, which happens at the far point of the orbit. */
export const WIN_LINE = 'Tachyon swung free, well away from the horizon! Phew ...';

/** The widest the progress and message lines get. */
const LINE_MAX = 640;
/** The space left between the message and the Privacy link. */
const LINK_GAP = 4;

const CENTRE = { x: 640, y: 360 };
const RX = 300;
const RY = 150;

/** Point on the oval at a phase; the far point (phase 0.5) is the right-hand end. */
function ovalPoint(phase: number): { x: number; y: number } {
  const a = (phase - FAR_PHASE) * Math.PI * 2;
  return { x: CENTRE.x + RX * Math.cos(a), y: CENTRE.y + RY * Math.sin(a) };
}

export class TimingRingGame extends MiniGameScene {
  private state: TimingState = newTiming();
  private startedAt = 0;
  /** The orbit period last used to place Tachyon, so a period change can keep his phase. */
  private lastPeriod = orbitPeriodMs(false);
  private tachyon: Phaser.GameObjects.Arc | null = null;
  private ring: Phaser.GameObjects.Arc | null = null;
  private msg: HTMLElement | null = null;
  private progress: HTMLElement | null = null;
  /** True from a miss until Retry: taps then do nothing, so the panel cannot rack up misses. */
  private waitingOnPanel = false;
  /** The focusable game group; Try again returns focus here. */
  private gameArea: HTMLElement | null = null;
  /** True once this attempt's free first mistimed tap has been spent (reset on retry). */
  private freeTryUsed = false;
  /** True once the win fade has been started, so a live switch can snap it. */
  private flashed = false;
  /** True while the words have their own scrolling box under the mission line. */
  private boxed = false;

  constructor() {
    super(TIMING_SCENE_KEY);
  }

  init(data: MiniGameSceneData): void {
    super.init(data);
    this.state = newTiming(data.init.difficulty);
    this.startedAt = 0;
    this.lastPeriod = orbitPeriodMs(this.miniInit.reducedMotion);
    this.waitingOnPanel = false;
    this.freeTryUsed = false;
    this.flashed = false;
    this.boxed = false;
  }

  protected build(): void {
    // html[data-high-contrast="true"], read once at start (as DodgeGame does).
    const hc =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    const g = this.add.graphics();
    if (hc) g.lineStyle(3, 0xffffff, 1);
    else g.lineStyle(2, 0x8888aa, 0.6);
    g.strokeEllipse(CENTRE.x, CENTRE.y, RX * 2, RY * 2);
    this.add
      .circle(CENTRE.x, CENTRE.y, 36, 0x000000)
      .setStrokeStyle(hc ? 4 : 3, hc ? 0xffffff : 0x6644aa, 1);
    const far = ovalPoint(FAR_PHASE);
    this.ring = this.add.circle(far.x, far.y, this.ringRadius()).setStrokeStyle(3, 0x66ddff);
    this.tachyon = this.add.circle(0, 0, 12, 0xffffff);
    this.startedAt = this.time.now;

    // The scene's input, not a full-screen zone: this one fires only for a press on the canvas,
    // so a click on a DOM button above it (Hint, Close) is never a tap.
    this.input.on('pointerdown', this.onTap, this);
    const onSpace = (e?: {
      repeat?: boolean;
      target?: unknown;
      preventDefault?(): void;
    }): void => {
      // Space on the scrolling box is a tap (and, held, nothing): it must not scroll the box.
      if (this.boxed && e?.target === this.gameArea) e?.preventDefault?.();
      if (e?.repeat) return;
      // Space on a focused button (Hint, Close, the miss panel) presses that button; it is not a tap.
      const target = e?.target as { tagName?: string } | null | undefined;
      if (target?.tagName === 'BUTTON') return;
      this.onTap();
    };
    this.input.keyboard?.on('keydown-SPACE', onSpace);
    this.onTeardown(() => {
      this.input.off('pointerdown', this.onTap, this);
      this.input.keyboard?.off('keydown-SPACE', onSpace);
    });

    this.buildDom();
    this.showProgress();
    this.say(this.miniInit.spec.howToPlay);
    this.watchSize();
    this.placeTachyon();
  }

  update(): void {
    if (!this.isFinished) this.placeTachyon();
  }

  private elapsed(): number {
    return this.time.now - this.startedAt;
  }

  private ringRadius(): number {
    return Math.max(14, windowForPeriod(this.state.windowMs, this.period()) / 8);
  }

  /** Orbit period now: 1.5 times longer under reduced motion (read live, so a switch applies at once). */
  private period(): number {
    return orbitPeriodMs(this.miniInit.reducedMotion);
  }

  private placeTachyon(): void {
    if (!this.tachyon) return;
    const p = ovalPoint(phaseAt(this.elapsed(), this.period()));
    this.tachyon.setPosition(p.x, p.y);
  }

  private onTap(): void {
    if (this.isFinished || this.hintOpen || this.waitingOnPanel) return;
    if (this.state.status === 'escaped') return;
    const t = this.elapsed();
    const hit = isOnTime(this.state, t, this.period());
    const missHint = hintFor(this.state, t, this.period());
    this.state = tap(this.state, t, this.miniInit.difficulty, this.period());
    this.showProgress();
    this.ring?.setRadius(this.ringRadius());
    if (this.state.status === 'escaped') {
      this.flash();
      this.say(WIN_LINE);
      const far = ovalPoint(FAR_PHASE);
      winSparkle(this, far.x, far.y, this.miniInit.reducedMotion);
      this.win();
      return;
    }
    if (hit) {
      // Notes count from 0; the winning tap returned above, so only the win cue is heard there.
      this.game.events.emit(SOUND_CUE_EVENT, progressNoteId(this.state.onTime - 1));
      this.say(timingOnTimeLine(this.state.onTime, TAPS_TO_ESCAPE));
      return;
    }
    this.say(missHint);
    if (!this.freeTryUsed) {
      // Free warm-up: hint only; progress and the widened window stay, nothing is reported.
      this.freeTryUsed = true;
      return;
    }
    this.waitingOnPanel = true;
    this.missed();
  }

  protected override playFocus(): HTMLElement | null {
    return this.gameArea;
  }

  protected resetAttempt(): void {
    // Space taps here: keep focus off the Hint button, which a browser would click on Space release.
    this.playFocus()?.focus();
    this.waitingOnPanel = false;
    this.freeTryUsed = false;
    // Progress and the widened window stay; only the orbit restarts.
    this.startedAt = this.time.now;
    this.ring?.setRadius(this.ringRadius());
    this.say(this.miniInit.spec.howToPlay);
  }

  protected override onReducedMotionChange(on: boolean): void {
    // Keep Tachyon's phase across the period change: re-anchor the start time (still time-based).
    // Re-anchor only when the period really changed (the hook can fire with an unchanged value).
    const next = orbitPeriodMs(on);
    if (next !== this.lastPeriod) {
      const phase = phaseAt(this.time.now - this.startedAt, this.lastPeriod);
      this.startedAt = this.time.now - phase * next;
      this.lastPeriod = next;
      this.ring?.setRadius(this.ringRadius());
    }
    if (!on || !this.ring || !this.flashed) return;
    // Snap a running fade to its reduced-motion end state; OFF restarts nothing.
    this.tweens.killTweensOf(this.ring);
    this.ring.setAlpha(0.4);
  }

  /** A soft fade, never a hard flash; with reduced motion the change is instant. */
  private flash(): void {
    if (!this.ring) return;
    this.flashed = true;
    if (this.miniInit.reducedMotion) {
      this.ring.setAlpha(0.4);
      return;
    }
    this.tweens.add({
      targets: this.ring,
      alpha: 0.2,
      duration: 900,
      onComplete: () => {
        this.flashed = false;
      },
    });
  }

  private buildDom(): void {
    const root = this.trackDom(document.createElement('div'));
    root.setAttribute('data-timing-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    introLine(this.miniInit.spec, root);
    const progress = document.createElement('p');
    progress.setAttribute('data-timing-progress', '');
    progress.style.cssText = 'margin:0 auto 4px;max-width:640px;font-weight:bold;';
    root.append(progress);
    this.progress = progress;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = `margin:0 auto 8px;max-width:${LINE_MAX}px;`;
    root.append(msg);
    this.mountOverlay(root);
    this.msg = msg;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Timing game. Press the space bar or tap at the right moment.');
    root.focus();
    this.gameArea = root;
    // The box takes the pointer only while it scrolls; a press on its words is still a tap.
    root.addEventListener('pointerdown', (e) => {
      // Not one on its scroll bar.
      if (e.target === root && e.offsetX >= root.clientWidth) return;
      this.onTap();
    });
    this.onTeardown(() => {
      this.gameArea = null;
      this.msg = null;
      this.progress = null;
      this.tachyon = this.ring = null;
    });
  }

  private showProgress(): void {
    if (this.progress) {
      this.progress.textContent = timingProgressLine(this.state.onTime, TAPS_TO_ESCAPE);
    }
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
    this.fit();
  }

  /**
   * Words that would rise into the mission line (large text in a small window) get a scrolling
   * box from under that line down to the top of the Privacy link. The box then stays until the
   * window or the text size changes, so it does not jump about as the lines change.
   */
  private fit(): void {
    const root = this.gameArea;
    if (!root) return;
    if (!this.boxed) {
      // Before measuring: a narrower message is a taller block.
      this.setMessageWidth(this.widthBesideLink(root));
      const mission = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
      if (!mission) return;
      const top = mission.offsetTop + mission.offsetHeight;
      if (!(this.roomyTop(root) < top)) return;
      this.layOut({ top, bottom: this.privacyClearance(root) });
    }
    // The newest line is first in the box.
    root.scrollTop = 0;
  }

  /**
   * Where the usual block starts with a three-line message, so a short line is judged like a long
   * one: after a resize it must not settle back on the bottom edge and run under the Privacy link.
   */
  private roomyTop(root: HTMLElement): number {
    const msg = this.msg;
    if (!msg) return root.offsetTop;
    msg.style.minHeight = '3lh';
    const top = root.offsetTop;
    msg.style.minHeight = '';
    return top;
  }

  /** The scrolling box between `room`'s edges, or (null) the usual block on the bottom edge. */
  private layOut(room: { top: number; bottom: number } | null): void {
    const { gameArea: root, msg, progress } = this;
    if (!root || !msg || !progress) return;
    this.boxed = room !== null;
    // The box ends above the Privacy link, so it needs no room beside it.
    if (room) this.setMessageWidth(LINE_MAX);
    Object.assign(root.style, {
      top: room ? `${room.top}px` : '',
      bottom: room ? `${room.bottom}px` : '12px',
      display: room ? 'flex' : '',
      flexDirection: room ? 'column' : '',
      overflowY: room ? 'auto' : '',
      pointerEvents: room ? 'auto' : 'none',
      userSelect: room ? 'none' : '',
    });
    // On screen only: the line to act on, then the count, then the fact to scroll down to.
    msg.style.order = room ? '-2' : '';
    progress.style.order = room ? '-1' : '';
  }

  private setMessageWidth(px: number): void {
    if (this.msg) this.msg.style.maxWidth = `${px}px`;
  }

  /**
   * The widest the centred message can be on the bottom edge without running under the fixed
   * Privacy link: as far each side of the middle as the link's left edge.
   */
  private widthBesideLink(root: HTMLElement): number {
    if (typeof document.getElementById !== 'function') return LINE_MAX;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    const frame = root.parentElement?.getBoundingClientRect();
    // A link wholly below the frame (a tall window) is out of the words' way.
    if (!link || !frame || link.top >= frame.top + frame.height) return LINE_MAX;
    const beside = 2 * (link.left - LINK_GAP - frame.left) - frame.width;
    return Math.min(LINE_MAX, Math.floor(beside));
  }

  /** How far off the frame's bottom edge the box must end to stay above the fixed Privacy link. */
  private privacyClearance(root: HTMLElement): number {
    if (typeof document.getElementById !== 'function') return 12;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    const frame = root.parentElement?.getBoundingClientRect();
    if (!link || !frame) return 12;
    return Math.max(12, Math.ceil(frame.top + frame.height - link.top));
  }

  /** Lays the words out afresh, a frame later, when the window or the text size changes. */
  private watchSize(): void {
    let frame = 0;
    const again = (): void => {
      this.layOut(null);
      this.fit();
    };
    const later = (): void => {
      if (typeof requestAnimationFrame !== 'function') return again();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        again();
      });
    };
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    const stage = this.gameArea?.parentElement;
    const mission = stage?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    for (const node of [stage, mission]) if (node) watch?.observe(node);
    this.game.scale.on('resize', later);
    this.onTeardown(() => {
      watch?.disconnect();
      this.game.scale.off('resize', later);
      if (frame) cancelAnimationFrame(frame);
    });
  }
}
