import Phaser from 'phaser';
import { skipOffered } from '../../core/contracts';
import { SOUND_CUE_EVENT, type OutcomeCueId } from '../../core/audio/cueEvents';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { createStageFrame, type StageFrame } from '../ui/stageFrame';
import { otherModalOpen, shieldDialogs } from '../ui/modalOpen';
import { dismissWinLine } from '../ui/WinMoment';
import { button as panelButton, buildAttemptPanel, type AttemptPanel } from './attemptPanel';
import { mountMiniGameSky } from './miniGameSky';
import type { MiniGameInit, MiniGameResult } from '../../story/types';
import { REDUCED_MOTION_REGISTRY_KEY } from '../reducedMotionRead';

/** Registry key the shell writes the resolved value to (a test asserts it equals shell.ts's). */
export const REGISTRY_REDUCED_MOTION_KEY = REDUCED_MOTION_REGISTRY_KEY;

/** Scene event carrying the one MiniGameResult (same name FusionGame uses). */
export const MINIGAME_FINISH_EVENT = 'minigame-finish';

export interface MiniGameSceneData {
  readonly init: MiniGameInit;
  /** Optional direct callback; the Director may use this or the scene event. */
  readonly onFinish?: (result: MiniGameResult) => void;
}

/**
 * Pure bookkeeping for the ADR 0004 contract: count fails, offer a skip after 2,
 * report exactly once. There is no game over, so there is no losing state here.
 * A win is finished at once but reported only on release(), so the child can see it.
 */
export class MiniGameFlow {
  private fails = 0;
  private done = false;
  private held: MiniGameResult | undefined;

  constructor(
    private readonly init: MiniGameInit,
    private readonly emit: (result: MiniGameResult) => void,
    private readonly cue: (id: OutcomeCueId) => void = () => {},
  ) {}

  get failedAttempts(): number {
    return this.fails;
  }
  get finished(): boolean {
    return this.done;
  }
  get skipAvailable(): boolean {
    return !this.done && skipOffered(this.fails);
  }

  /** Records a failed attempt; the child may retry. Ignored once finished. */
  fail(): void {
    if (this.done) return;
    this.fails += 1;
    this.cue('fail');
  }

  /** Finishes as won and holds the result. Returns false (and cues nothing) if already finished. */
  win(): boolean {
    const result = this.finish('won');
    if (!result) return false;
    this.held = result;
    this.cue('success');
    return true;
  }

  /** Reports the held win, once. Returns false when none is held. */
  release(): boolean {
    const result = this.held;
    if (!result) return false;
    this.held = undefined;
    this.emit(result);
    return true;
  }

  /** Forgets a held win: the child left before releasing it. */
  drop(): void {
    this.held = undefined;
  }

  /** Reports a skip, only once a skip is offered. Returns false otherwise. */
  skip(): boolean {
    if (!this.skipAvailable) return false;
    const reported = this.report('skipped');
    if (reported) this.cue('skip');
    return reported;
  }

  /**
   * For a game that is not built yet: reports skipped once with the real fail
   * count (0), without needing two fails. skip() is unchanged.
   */
  unavailable(): boolean {
    return this.report('skipped');
  }

  private report(outcome: MiniGameResult['outcome']): boolean {
    const result = this.finish(outcome);
    if (!result) return false;
    this.emit(result);
    return true;
  }

  private finish(outcome: MiniGameResult['outcome']): MiniGameResult | undefined {
    if (this.done) return undefined;
    this.done = true;
    return {
      chapterId: this.init.chapterId,
      miniGameId: this.init.spec.id,
      outcome,
      failedAttempts: this.fails,
    };
  }
}

/** Where the mission line starts (scaled), under the HUD. */
export const MISSION_TOP = 'calc(3rem * var(--ui-scale,1))';
/** Where text below the mission line may start: clears a mission line wrapped to 3 lines. */
export const MISSION_CLEAR = 'calc(8rem * var(--ui-scale,1))';
/**
 * Side padding of the mission line, the same left and right: clears the Menu and Hint buttons.
 * Both grow with --ui-scale; Hint also gives up side padding to stay inside (HINT_PAD).
 */
const MISSION_SIDE = 'max(2.5rem + 48px, 3rem * var(--ui-scale,1) + 1rem)';
/**
 * Over 0 where MISSION_SIDE leaves the mission line under 10em for its words (480x270 with the
 * largest text). The line then goes under the corner buttons and takes the whole width. It is in
 * em, so a game that shrinks the line's font keeps it beside the buttons.
 */
const MISSION_SQUEEZE = `10em - var(--stage-w,1280px) + 2 * (${MISSION_SIDE})`;
/**
 * `usual`, or `squeezed` once MISSION_SQUEEZE is over 0: a CSS "if" without JavaScript. The side
 * padding uses it in the `padding` shorthand, not in `padding-left`: the platformer appends its
 * own, and that must be the only one.
 */
const ifSqueezed = (usual: string, squeezed: string): string =>
  `min(max(${usual}, calc((${MISSION_SQUEEZE}) * 9999)), max(${squeezed}, calc((${MISSION_SQUEEZE}) * -9999)))`;
/**
 * The bottom of Menu, and of Hint and Keep going, which are top left in a small window. The
 * kitchen, ratio and timing games start their own views here too, so no lower than this.
 */
const UNDER_CORNERS = `calc(max(.5rem, env(safe-area-inset-top)) + ${HIT_CSS})`;
/**
 * Top of the Hint button: never above the Menu button's bottom edge. Menu stays at least 44px when
 * --ui-scale is below 1 (under 1280px wide), so the scaled 3.25rem alone would cover it there.
 */
const HINT_TOP = `max(3.25rem * var(--ui-scale,1), max(.5rem, env(safe-area-inset-top)) + ${HIT_CSS})`;
/**
 * The Menu button's font, for Hint and Keep going: the browser's own button font (not the
 * inherited one of the panel buttons) at a size that follows --ui-scale.
 */
const BUTTON_FONT = `font:revert;font-size:${uiFont(1)};`;
/**
 * Hint's side padding: 20px, less where the button would reach into the mission line's room. Its
 * word is about 2em wide; the other terms are its right offset, border and 5px to spare.
 */
const HINT_PAD = `min(20px, calc((${MISSION_SIDE} - .5rem - 9px - 2em) / 2))`;

/**
 * The layer of Hint and Keep going: over the game, under every dialog (20 and 21 in index.html). A
 * game that loads behind the Menu mounts them after it, so at 20 they were painted over it.
 */
const CORNER_Z = 19;

/** Only a press that starts this long after the win counts: keys may still be busy from play. */
const KEEP_GOING_WAIT_MS = 800;
/**
 * The accent of Keep going. `!important` so it also holds against the page's high-contrast button
 * rule. White on the fill is 8.1:1; the page's yellow focus ring is 6.2:1 against it.
 */
const KEEP_GOING_LOOK =
  'background:#1346b8!important;color:#ffffff!important;border:2px solid #ffffff!important;border-radius:8px;';

/**
 * The "Keep going" button. A press counts only if it starts late enough after `since()`, a
 * `performance.now()` reading (event times use the same clock). A click with no press event
 * (assistive technology) is judged by its own time.
 */
function keepGoingButton(
  doc: Document,
  since: () => number,
  onPress: () => void,
): HTMLButtonElement {
  const early = (e: Event | undefined): boolean =>
    (e?.timeStamp ?? performance.now()) - since() < KEEP_GOING_WAIT_MS;
  let earlyPointer = false;
  let spaceDown = false;
  const b = panelButton(doc, 'Keep going', (e?: MouseEvent) => {
    // detail counts pointer clicks; it is 0 for a click from a key or assistive technology.
    if (early(e) || (earlyPointer && e?.detail)) return;
    onPress();
  });
  b.addEventListener('pointerdown', (e: Event) => {
    earlyPointer = early(e);
    // Beside an open dialog the press is ignored, so it must not take the dialog's focus either:
    // cancelling the pointer press stops the browser moving it. The click still arrives.
    if (otherModalOpen(doc)) e.preventDefault();
  });
  b.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const good = !e.repeat && !early(e);
    if (!good) e.preventDefault();
    if (e.key === ' ' && !e.repeat) spaceDown = good;
  });
  // Space clicks on keyup: only after a good keydown on this button.
  b.addEventListener('keyup', (e: KeyboardEvent) => {
    if (e.key !== ' ') return;
    if (!spaceDown) e.preventDefault();
    spaceDown = false;
  });
  b.addEventListener('blur', () => {
    spaceDown = false;
  });
  return b;
}

/**
 * Base for every mini-game. Subclasses build their game in `build()`, call `fail()`
 * on a miss and `win()` on success; the base owns the one-shot finish, retry and
 * skip rules, and tears down listeners, timers, tweens and DOM on shutdown.
 * A mini-game never calls the Director and never writes saves.
 */
export abstract class MiniGameScene extends Phaser.Scene {
  protected miniInit!: MiniGameInit;
  private flow!: MiniGameFlow;
  private readonly domNodes: HTMLElement[] = [];
  private readonly cleanups: (() => void)[] = [];
  private panel: AttemptPanel | undefined;
  private frame: StageFrame | undefined;
  /** True while the child has asked for the hint before any miss (a toggle; not a miss). */
  private hintAsked = false;
  private hintButton: HTMLButtonElement | undefined;
  private missionLine: HTMLElement | undefined;
  private keepButton: HTMLButtonElement | undefined;
  /** When the Keep going press wait began: the win, or later when the dialog over it closed. */
  private keepWaitFrom = 0;
  /** Set only while a dialog covers a game that wants the focus: just built, or won. */
  private dialogWatch: MutationObserver | undefined;

  init(data: MiniGameSceneData): void {
    // One source: the saved setting or the shell's resolved registry value (OS + saved).
    const reducedMotion =
      data.init.reducedMotion || this.registry.get(REGISTRY_REDUCED_MOTION_KEY) === true;
    this.miniInit =
      reducedMotion === data.init.reducedMotion ? data.init : { ...data.init, reducedMotion };
    this.flow = new MiniGameFlow(
      data.init,
      (result) => {
        data.onFinish?.(result);
        this.events.emit(MINIGAME_FINISH_EVENT, result);
      },
      (id) => this.game.events.emit(SOUND_CUE_EVENT, id),
    );
    // A re-init without shutdown must not leak the previous run's nodes, frame or listeners.
    for (const node of this.domNodes.splice(0)) node.remove();
    this.frame?.destroy();
    this.frame = undefined;
    this.resetUi();
    for (const fn of this.cleanups.splice(0)) fn();
    // Games may opt in to live changes in both directions through onReducedMotionChange
    const changeEvent = `changedata-${REGISTRY_REDUCED_MOTION_KEY}`;
    const onChange = (_parent: unknown, value: unknown): void => {
      const on = data.init.reducedMotion || value === true;
      this.miniInit = { ...this.miniInit, reducedMotion: on };
      this.onReducedMotionChange(on);
    };
    // Test doubles for the registry may have no event bus; real Phaser always does.
    const bus = (this.registry as { events?: Phaser.Events.EventEmitter }).events;
    bus?.on(changeEvent, onChange);
    this.cleanups.push(() => bus?.off(changeEvent, onChange));
    this.cleanups.push(() => this.listenForEscape(false));
    this.cleanups.push(() => this.stopDialogWatch());
    // Phaser resets its own keys on blur/pause but fires no keyup: release our held flags.
    // Literal names: Phaser.Core.Events.BLUR and Phaser.Scenes.Events.PAUSE. SLEEP is not wired
    // yet: a third scene listener breaks the "no pile-up" caps in the Timing and ColourPick tests.
    // Test doubles for the game and scene may have no event bus; real Phaser always does.
    const release = (): void => this.releaseHeldInput();
    type Bus = {
      on?: (e: string, f: () => void) => unknown;
      off?: (e: string, f: () => void) => unknown;
    };
    const gameBus = this.game.events as Bus | undefined;
    const sceneBus = this.events as Bus | undefined;
    gameBus?.on?.('blur', release);
    sceneBus?.on?.('pause', release);
    const doc = (typeof document === 'undefined' ? {} : document) as Partial<Document>;
    const onVisibility = (): void => {
      if (doc.visibilityState === 'hidden') release();
    };
    doc.addEventListener?.('visibilitychange', onVisibility);
    this.cleanups.push(() => {
      gameBus?.off?.('blur', release);
      sceneBus?.off?.('pause', release);
      doc.removeEventListener?.('visibilitychange', onVisibility);
    });
    // Registered here, not in create(), so a scene that stops early still tears down.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);
  }

  create(): void {
    this.onTeardown(shieldDialogs(this.game.canvas?.parentElement));
    for (const node of mountMiniGameSky(document, this.miniInit.spec.family)) this.trackDom(node);
    this.mountMission();
    this.mountHintButton();
    if (otherModalOpen(document)) this.buildBehindDialog();
    else this.build();
    this.watchHighContrast();
  }

  /**
   * A lazy game is started and then paused, so it can be built with the Menu already open. The
   * dialog keeps the focus: what build() asks to focus gets it when the last dialog closes. The
   * focus never moves there and back, which a screen reader would read out twice.
   */
  private buildBehindDialog(): void {
    // Unit tests may run without a DOM; every browser has HTMLElement.
    if (typeof HTMLElement === 'undefined') {
      this.build();
      return;
    }
    const proto = HTMLElement.prototype;
    const real = proto.focus;
    let wanted: (() => void) | undefined;
    // For the length of build(), which is synchronous, focus() only notes who asked last.
    proto.focus = function (this: HTMLElement, options?: FocusOptions): void {
      wanted = () => real.call(this, options);
    };
    try {
      this.build();
    } finally {
      proto.focus = real;
    }
    // A win inside build() already has Keep going waiting for the focus: it stays first.
    if (!wanted || this.dialogWatch) return;
    const take = wanted;
    this.focusAfterDialogs(() => {
      this.dropHeldEnter();
      take();
    });
  }

  /**
   * An Enter held on the button that closed the dialog repeats onto the control that gets the focus,
   * and would press it: drop the repeats until the key is let go or another goes down.
   */
  private dropHeldEnter(): void {
    // Unit tests may run without a full DOM; every browser has this.
    if (typeof document.addEventListener !== 'function') return;
    const stop = (): void => {
      document.removeEventListener('keydown', down, true);
      document.removeEventListener('keyup', up, true);
    };
    const down = (e: KeyboardEvent): void => {
      if (e.key === 'Enter' && e.repeat) e.preventDefault();
      else stop();
    };
    const up = (e: KeyboardEvent): void => {
      if (e.key === 'Enter') stop();
    };
    document.addEventListener('keydown', down, true);
    document.addEventListener('keyup', up, true);
    this.cleanups.push(stop);
  }

  /** Calls onHighContrastChange when the page's high-contrast attribute changes value. */
  private watchHighContrast(): void {
    // Unit tests may run without a MutationObserver or a documentElement; every browser has both.
    if (typeof MutationObserver === 'undefined') return;
    const root = document.documentElement as HTMLElement | undefined;
    if (!root) return;
    const read = (): boolean => root.getAttribute('data-high-contrast') === 'true';
    let on = read();
    // The attribute is rewritten on every settings change: compare, so only a change counts.
    const watch = new MutationObserver(() => {
      if (read() === on) return;
      on = !on;
      this.onHighContrastChange(on);
    });
    watch.observe(root, { attributeFilter: ['data-high-contrast'] });
    this.cleanups.push(() => watch.disconnect());
  }

  /**
   * The always-available Hint button (DOM, HIT_CSS size). Pressing it toggles the attempt panel
   * with only the hint and tip; it never counts as a miss. Removed on shutdown (the listener goes with the node).
   */
  private mountHintButton(): void {
    // It stays in view beside an open dialog (Menu), where a press does nothing: the hint would
    // take the focus out of the dialog, and with it Escape and Tab.
    const button = panelButton(document, 'Hint', () => {
      if (!otherModalOpen(document)) this.setHintAsked(!this.hintAsked);
    });
    // Nor may the pointer press move the focus to the button; the click still arrives.
    button.addEventListener('pointerdown', (e: Event) => {
      if (otherModalOpen(document)) e.preventDefault();
    });
    button.setAttribute('data-hint-button', '');
    button.style.cssText += `position:absolute;right:max(.5rem,env(safe-area-inset-right));top:${HINT_TOP};z-index:${CORNER_Z};${BUTTON_FONT}padding:8px ${HINT_PAD};`;
    this.hintButton = button;
    this.syncHintButton();
    this.mountOverlay(button);
  }

  /**
   * True while the asked-for hint is up (never for the miss panel). Reading it must not cost the
   * round: a game holds its clock and state, and ignores input that acts at once, while this is true.
   */
  protected get hintOpen(): boolean {
    return this.hintAsked;
  }

  private setHintAsked(asked: boolean): void {
    this.hintAsked = asked;
    // A key or finger still down would act again the moment the hint closes.
    if (asked) this.releaseHeldInput();
    // update(0, ...) hides the panel outright on close, even after earlier misses.
    const panel = this.ensurePanel();
    panel.update(0, false, asked);
    this.syncHintButton();
    // Into the panel, as a miss does: a screen reader then reads Close and the hint describing it.
    if (asked && typeof panel.close.focus === 'function') panel.close.focus();
  }

  /** Close or Escape on the hint-only panel: focus goes back into the game, else to the Hint button. */
  private closeHint(): void {
    this.setHintAsked(false);
    (this.playFocus() ?? this.hintButton)?.focus();
  }

  private focusInPanel(): boolean {
    for (let n = document.activeElement as HTMLElement | null; n; n = n.parentElement)
      if (n === this.panel?.root) return true;
    return false;
  }

  /**
   * Escape closes the hint-only panel from wherever focus is. With a modal dialog open (pause menu,
   * settings) the key is that dialog's. Focus outside the panel stays where it is.
   */
  private readonly onEscape = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || e.repeat || otherModalOpen(document)) return;
    e.preventDefault();
    // One Escape does one thing: a game's own Escape (a put-back) must not fire too.
    e.stopPropagation();
    if (this.focusInPanel()) this.closeHint();
    else this.setHintAsked(false);
  };

  /**
   * On only while the asked-for hint is open. On window in the capture phase, so it runs before the
   * pause menu's document listener (which skips a prevented event) whichever was added first.
   */
  private listenForEscape(on: boolean): void {
    // Some unit tests run a scene with no window, or a bare one; a real window has both methods.
    if (typeof window === 'undefined') return;
    window.removeEventListener?.('keydown', this.onEscape, true);
    if (on) window.addEventListener?.('keydown', this.onEscape, true);
  }

  /** Hidden while the miss panel is up (it has the hint) and once finished; aria-expanded follows. */
  private resetUi(): void {
    // Now, not when the browser notices the removal: the panel watches its own layout.
    this.panel?.dispose();
    this.panel = undefined;
    this.hintButton = undefined;
    this.missionLine = undefined;
    this.keepButton = undefined;
    this.hintAsked = false;
  }

  private syncHintButton(): void {
    const b = this.hintButton;
    if (this.flow.finished) {
      // A win or skip closes whatever panel is up, the hint-only one too.
      this.hintAsked = false;
      this.panel?.update(this.flow.failedAttempts, true);
    }
    // Every change to hintAsked comes through here.
    this.listenForEscape(this.hintAsked);
    if (b) {
      b.hidden = this.flow.finished || (!this.hintAsked && this.panel?.root.hidden === false);
      b.setAttribute('aria-expanded', `${this.hintAsked}`);
    }
    // Last, so it sees everything the finish hid, the hint button included, and runs without one.
    if (this.flow.finished) this.blurIfHidden();
  }

  /** After a finish hides the panel, a focused control inside it would strand keyboard users: move it to the mission line. */
  private blurIfHidden(): void {
    if (!this.missionLine) return;
    const active = document.activeElement as HTMLElement | null;
    if (!active || active === document.body) return;
    for (let n: HTMLElement | null = active; n; n = n.parentElement) {
      if (n.hidden) {
        // The mission line is always visible; it swallows a held key's repeats like the buttons do.
        this.missionLine.focus();
        return;
      }
    }
  }

  private ensurePanel(): AttemptPanel {
    if (!this.panel) {
      this.panel = buildAttemptPanel(document, this.miniInit.spec, {
        onRetry: () => this.retry(),
        onSkip: () => this.skip(),
        onEasier: () => this.tryEasier(),
        onClose: () => this.closeHint(),
      });
      this.panel.setGentle(this.miniInit.difficulty === 'gentle');
      this.mountOverlay(this.panel.root);
    }
    return this.panel;
  }

  /**
   * The persistent mission line: static DOM text at the top of the stage, under the HUD.
   * Not a live region (the single live region is the game's own status line). Removed on shutdown.
   */
  private mountMission(): void {
    const line = document.createElement('p');
    line.setAttribute('data-mission', '');
    line.textContent = `Mission: ${this.miniInit.spec.mission}`;
    line.style.cssText = `position:absolute;left:0;right:0;top:${ifSqueezed(MISSION_TOP, UNDER_CORNERS)};margin:0;padding:0 ${ifSqueezed(MISSION_SIDE, '.5rem')};color:#fff;font:${uiFont(1.1)} sans-serif;text-align:center;pointer-events:none;`;
    line.tabIndex = -1;
    line.style.outline = 'none';
    line.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
    this.missionLine = line;
    this.mountOverlay(line);
  }

  /** Called when the reduced-motion setting changes mid-scene. No-op by default. */
  protected onReducedMotionChange(on: boolean): void {
    void on;
  }

  /**
   * Called when `data-high-contrast` on the page turns on or off while the scene is up. It is watched
   * from just after `build()`, and never called for the starting value: `build()` reads that itself.
   *
   * The settings are reached through the Menu, which pauses the scene, so an override must repaint at
   * once: no `update()` runs, and the scene's timers and tweens stand still. The game may also be won
   * already, with the finished picture still on screen. Do not restart or rebuild the scene: `build()`
   * resets the child's progress. No-op by default.
   */
  protected onHighContrastChange(on: boolean): void {
    void on;
  }

  /**
   * Clear every held-input flag (keys, and pointer drags where a game tracks them). Called on game blur, scene pause
   * and when the tab is hidden (the browser sends no keyup then), and when the hint opens. No-op by default.
   */
  protected releaseHeldInput(): void {}

  /** The element to focus when play resumes (a closed hint, Try again), or null for none. */
  protected playFocus(): HTMLElement | null {
    return null;
  }

  /** Id of win text outside the live line, to be read with Keep going; null for none. */
  protected winDetailId(): string | null {
    return null;
  }

  /** Build the game. Called once from create(). */
  protected abstract build(): void;

  /** Reset the game for another attempt. Called by retry(). */
  protected abstract resetAttempt(): void;

  protected get failedAttempts(): number {
    return this.flow.failedAttempts;
  }
  protected get skipAvailable(): boolean {
    return this.flow.skipAvailable;
  }
  protected get isFinished(): boolean {
    return this.flow.finished;
  }

  /**
   * Finish as won: the success cue plays at once, but the game stays on screen and the result
   * waits for Keep going. Safe to call more than once; only the first counts.
   */
  protected win(): void {
    const won = this.flow.win();
    this.syncHintButton();
    if (!won) return;
    // Covers leaving without Keep going (Menu, a restart).
    this.onTeardown(this.dropWinLine);
    this.mountKeepGoing();
  }

  /** Report the held win. Does nothing when no win is held, even before init. */
  keepGoing(): void {
    if (this.flow?.release()) this.dropWinLine();
  }

  /** The win line was placed around this game's text: it must not stay over the next screen. */
  private readonly dropWinLine = (): void => {
    dismissWinLine(this.game.events);
  };

  /** In the Hint button's place (Hint is hidden by now); the label wraps beside the mission line. */
  private mountKeepGoing(): void {
    // create() never ran (unit tests): there is no stage to put it on.
    if (!this.missionLine) return;
    this.keepWaitFrom = performance.now();
    const button = keepGoingButton(
      document,
      () => this.keepWaitFrom,
      () => {
        // It stays in view beside an open dialog (Menu): the story must not move on behind it.
        if (!otherModalOpen(document)) this.keepGoing();
      },
    );
    button.setAttribute('data-keep-going', '');
    // No inline outline: it would override the page's :focus-visible ring. That ring reaches 5px out,
    // so the width stops 5px short of the side room to keep it off the mission line.
    button.style.cssText += `position:absolute;right:max(.5rem,env(safe-area-inset-right));top:${HINT_TOP};z-index:${CORNER_Z};max-width:calc(${MISSION_SIDE} - .5rem - 5px);padding:2px 6px;${BUTTON_FONT}${KEEP_GOING_LOOK}`;
    this.keepButton = button;
    this.mountOverlay(button);
    this.describeKeepGoing(button);
    this.focusKeepGoing();
  }

  /**
   * Moving focus can cut off the game's announcement, so the button is described by that line,
   * and by the game's win detail when it has one.
   */
  private describeKeepGoing(button: HTMLElement): void {
    const el = this.frame?.el as unknown as Partial<ParentNode> | undefined;
    const live = el?.querySelectorAll?.('[aria-live]')[0];
    const ids: string[] = [];
    if (live) {
      const id = live.id || 'minigame-live';
      live.setAttribute('id', id);
      ids.push(id);
    }
    const detail = this.winDetailId();
    if (detail) ids.push(detail);
    if (ids.length) button.setAttribute('aria-describedby', ids.join(' '));
  }

  private focusKeepGoing(): void {
    const button = this.keepButton;
    if (!button) return;
    // A win can come from a settings change (reduced motion): an open dialog keeps its focus.
    if (!otherModalOpen(document)) {
      button.focus();
      return;
    }
    this.focusAfterDialogs(() => {
      // The win is only now in full view: a second press meant for the dialog must not count.
      this.keepWaitFrom = performance.now();
      button.focus();
    });
  }

  /**
   * Dialogs leave the DOM when they close, after handing focus back to their opener: watch for
   * the last one going, then take focus. The latest call wins: a win replaces the built control.
   */
  private focusAfterDialogs(take: () => void): void {
    this.stopDialogWatch();
    // Unit tests run without a DOM; every browser has MutationObserver.
    if (typeof MutationObserver === 'undefined') return;
    this.dialogWatch = new MutationObserver(() => {
      if (otherModalOpen(document)) return;
      this.stopDialogWatch();
      take();
    });
    this.dialogWatch.observe(document.body, { childList: true, subtree: true });
  }

  private stopDialogWatch(): void {
    this.dialogWatch?.disconnect();
    this.dialogWatch = undefined;
  }

  /** Record a failed attempt. Returns true when a skip should now be shown. */
  protected fail(): boolean {
    this.flow.fail();
    return this.flow.skipAvailable;
  }

  /**
   * A miss: records it, then shows the shared kind panel (hint and Retry, plus
   * Skip from the second miss). Focus moves to Retry. Mini-games never build their own.
   */
  protected missed(): void {
    this.fail();
    if (this.flow.finished) return;
    const panel = this.ensurePanel();
    this.hintAsked = false;
    panel.update(this.flow.failedAttempts, false);
    this.syncHintButton();
    const target = panel.focusTarget();
    if (typeof target.focus === 'function') target.focus();
  }

  protected retry(): void {
    if (this.flow.finished) return;
    this.hintAsked = false;
    this.panel?.update(0, false);
    this.syncHintButton();
    // The panel (and the Try again button holding focus) is now hidden: land on the Hint button,
    // before resetAttempt so a game may still move focus to its own first control.
    if (this.hintButton && !this.hintButton.hidden) this.hintButton.focus();
    this.resetAttempt();
    // A reset can win at once (Star Kitchen, gentle): the game's own focus must not take it back.
    this.focusKeepGoing();
  }

  /** The child chose "Try it easier": gentle tuning for the rest of this run, then retry. */
  protected tryEasier(): void {
    if (this.flow.finished) return;
    this.miniInit = { ...this.miniInit, difficulty: 'gentle' };
    this.panel?.setGentle(true);
    this.retry();
  }

  /** Report that this game is not available yet (skipped, no fails needed). */
  protected unavailable(): void {
    this.flow.unavailable();
    this.syncHintButton();
  }

  protected skip(): void {
    if (this.flow.skip()) this.syncHintButton();
  }

  /** Track a DOM node (removed on shutdown). Readable text is DOM, not canvas. */
  protected trackDom<T extends HTMLElement>(node: T): T {
    this.domNodes.push(node);
    return node;
  }

  /**
   * Mounts a playfield overlay inside `#stage-frame`, which tracks the Phaser canvas box
   * (not the letterbox). pointer-events is left as the caller set it (the frame is `none`, so
   * children opt in with `auto`). The node is removed on shutdown, with the frame and its listeners.
   * Pause, settings and confirm dialogs do not use this: they stay viewport-fixed.
   */
  protected mountOverlay<T extends HTMLElement>(node: T): T {
    if (!this.frame) {
      this.frame = createStageFrame(document, this.game.canvas, this.game.scale, window);
    }
    this.frame.el.append(this.trackDom(node));
    return node;
  }

  /** Register cleanup (listener removal etc.) to run on shutdown. */
  protected onTeardown(fn: () => void): void {
    this.cleanups.push(fn);
  }

  private readonly onShutdown = (): void => {
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);
    // First, before any DOM goes: the scene object is reused, and a key-up lost now never comes.
    this.releaseHeldInput();
    // Leaving before Keep going saves nothing.
    this.flow.drop();
    for (const fn of this.cleanups.splice(0)) fn();
    this.events.off(MINIGAME_FINISH_EVENT);
    this.time.removeAllEvents();
    this.tweens.killAll();
    for (const node of this.domNodes.splice(0)) node.remove();
    this.frame?.destroy();
    this.frame = undefined;
    this.resetUi();
  };
}
