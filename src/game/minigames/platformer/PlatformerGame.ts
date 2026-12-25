import {
  PLATFORMER_LINES,
  platformerEnergyLine,
  platformerLedgeLine,
  platformerStageLine,
} from '../../../story/miniGameLines';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { progressNoteId } from '../../../core/audio/progressNotes';
import { uiFont } from '../../../core/uiScale';
import { textScale } from '../../../core/settings';
import type { TextSize } from '../../../story/types';
import type Phaser from 'phaser';
import {
  createPlayer,
  platformAt,
  stepPlayer,
  PLAYER_WIDTH,
  type PlayerState,
} from '../../../core/platformer';
import { levelFor, stageIndexAt, type Level } from '../../../core/platformerLevels';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { drawCastGlyph, type CastLook } from '../castGlyph';
import { askCaptionAside } from '../../ui/SoundCaption';
import { askWinLineClear, type ArtBox } from '../../ui/WinMoment';

export const PLATFORMER_SCENE_KEY = 'minigame-platformer';

const VIEW_W = 1280;
const VIEW_H = 720;
/** Screen height of the take-off surface when the view is at its lowest. */
const GROUND_SCREEN_Y = 600;
const PLATFORM_THICKNESS = 14;
const FLAG_HEIGHT = 56;
/** Picture px the hero's high-contrast ring, and Molly's acorn, reach past the orb. */
const HERO_EDGE = 4;
/**
 * On-screen buttons, and the margin round them and gap between them, in CSS px. buildDom() writes
 * the same numbers out, where accessibilityDoc.test.ts reads them.
 */
const BUTTON_PX = 72;
const EDGE_PX = 12;
/** Largest arrow font, in CSS px: larger ones spill out of the 72px button. */
const ARROW_MAX_PX = 56;
/** Picture px left between the words and the nearest place a ledge or player can be. */
const LEDGE_GAP = 8;
/** A frame shorter than this, in CSS px, has no room for large text: see wordCap(). */
const CAPPED_FRAME = 450;
/** CSS px between the words and what is above them, in such a frame. */
const CAPPED_GAP = 4;
/** Height of one line of words, per px of their font. */
const LINE_HEIGHT = 1.25;
/**
 * A centred sound caption covers the flag or the flag ledge in a climb shorter than this, in CSS px
 * per unit of text size.
 */
const CAPTION_ASIDE_FRAME = 460;
/** CSS px a button's focus ring (index.html) reaches past its box. */
const FOCUS_RING_PX = 5;
/** Garry (ch03, climbs up) and Molly (ch08, carries the acorn home). */
const GARRY_LOOK: CastLook = { body: 0x8a4dff, eyes: 2, blush: false };
const MOLLY_LOOK: CastLook = { body: 0x9c6b3c, eyes: 2, acorn: true };
/** Every this-many falls counts as one miss (shared hint / Retry / Skip panel). */
export const FALLS_PER_MISS = 2;
/** How long one screen-reader click on a move button walks, on the scene clock. */
const STEP_MS = 250;

/**
 * How far right and how low on screen the ledges, and a player standing on them, ever get over
 * their whole motion, in picture px. Read from the moving level even under reduced motion, so the
 * live toggle does not move the words. `bottom` holds only for a view that does not scroll up.
 */
function ledgeReach(id: string, gentle: boolean): { right: number; bottom: number } {
  const { platforms } = levelFor(id, { gentle });
  const right = Math.max(...platforms.map((p) => p.x + p.width + Math.abs(p.move?.ax ?? 0)));
  const lowest = Math.min(...platforms.map((p) => p.y - Math.abs(p.move?.ay ?? 0)));
  return {
    // A player at the very end of a ledge sticks out past it.
    right: right + PLAYER_WIDTH,
    bottom: GROUND_SCREEN_Y - lowest + PLATFORM_THICKNESS,
  };
}

/**
 * The furthest left any ledge that gets higher than `down` on screen ever goes, in picture px;
 * Infinity when none does. A ledge is highest with the view at its lowest. The view follows Garry
 * up, so he is never that high: only an empty ledge is.
 */
function ledgeLeft(id: string, gentle: boolean, down: number): number {
  const high = levelFor(id, { gentle }).platforms.filter(
    (p) => GROUND_SCREEN_Y - p.y - Math.abs(p.move?.ay ?? 0) < down,
  );
  return Math.min(...high.map((p) => p.x - Math.abs(p.move?.ax ?? 0)));
}

const percent = (part: number, whole: number): string => `${((part / whole) * 100).toFixed(2)}%`;

/**
 * Platformer family: ch03 'ch03.game' (Garry climbs the moving windows) and ch08
 * 'ch08.game' (Molly carries the acorn home). Physics are pure (core/platformer); this
 * scene only feeds input, draws with Graphics and reports. A fall respawns at the last
 * ledge; every second fall is one missed(). Nobody loses.
 */
export class PlatformerGame extends MiniGameScene {
  private level!: Level;
  private levelGentle = false;
  private player!: PlayerState;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** html[data-high-contrast="true"], read once in build(). */
  private highContrast = false;
  private msg: HTMLElement | null = null;
  private jumpButton: HTMLButtonElement | null = null;
  private falls = 0;
  private bestLedge = 0;
  private stageIdx = -1;
  private stageEl: HTMLElement | null = null;
  private ledgeEl: HTMLElement | null = null;
  /** The lines of text, in a box clear of the ledges that scrolls when they are too tall. */
  private notesEl: HTMLElement | null = null;
  /** True when that box is too tall for its room. Set by fit(). */
  private notesOver = false;
  private padEl: HTMLElement | null = null;
  /** The shared mission line, on the climb only: fit() moves it. Each run has a new one. */
  private missionEl: HTMLElement | null = null;
  /** That line's style as the shared scene made it. */
  private missionCss = '';
  /** The box of all this game's DOM, as tall as the picture. */
  private rootEl: HTMLElement | null = null;
  private introEl: HTMLElement | null = null;
  /** How far down the Hint button reached when last in sight (a miss panel hides it). */
  private hintDown = 0;
  /** Picture px the climb is drawn to the right of its place in the level: see hintShift(). */
  private shift = 0;
  /** Each line with its normal-size width. */
  private lines: [HTMLElement, string][] = [];
  private paused = false;
  private jumpQueued = false;
  private readonly held = { left: false, right: false };
  /** The timed step in progress: -1 left, 1 right, 0 none. */
  private stepDir = 0;
  private stepTimer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super(PLATFORMER_SCENE_KEY);
  }

  protected build(): void {
    this.levelGentle = this.miniInit.difficulty === 'gentle';
    this.level = levelFor(this.miniInit.spec.id, {
      gentle: this.levelGentle,
      reducedMotion: this.miniInit.reducedMotion,
    });
    this.player = createPlayer(this.level.start.x, this.level.start.y);
    this.falls = 0;
    this.bestLedge = 0;
    this.stageIdx = -1;
    this.paused = false;
    this.jumpQueued = false;
    this.held.left = this.held.right = false;
    this.stepDir = 0;
    this.stepTimer = null;
    this.hintDown = 0;
    this.shift = 0;
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindKeys();
    // A move with no change of size is silent to watchSizes(). The overlay's frame asked for
    // 'resize' first (in mountOverlay), so it has moved by the time this runs.
    const refit = (): void => this.fit();
    this.game.scale.on('resize', refit);
    this.onTeardown(() => this.game.scale.off('resize', refit));
    this.say(this.miniInit.spec.howToPlay);
    this.updateStage(false);
    this.updateLedge();
    this.fit();
    // After fit(): a button focused below a small window scrolls the page, which never goes back.
    this.jumpButton?.focus();
    this.onTeardown(askCaptionAside(() => this.captionAside()));
    this.onTeardown(askWinLineClear(() => this.winArt()));
    // Start at the top: a box too tall for its room has the live line and the ledge line there.
    if (this.notesEl) this.notesEl.scrollTop = 0;
    this.draw();
  }

  protected override playFocus(): HTMLElement | null {
    return this.jumpButton;
  }

  /** Retry: carry on from the last ledge (nothing is lost). */
  protected resetAttempt(): void {
    // Space jumps: it belongs to whichever button has focus, so keep focus on Jump.
    this.playFocus()?.focus();
    this.paused = false;
    this.jumpQueued = false;
    this.releaseHeldInput();
    if (!this.levelGentle && this.miniInit.difficulty === 'gentle') {
      // "Try it easier": the gentle level has other ledges, so start it from its first one.
      this.levelGentle = true;
      this.level = levelFor(this.miniInit.spec.id, {
        gentle: true,
        reducedMotion: this.miniInit.reducedMotion,
      });
      this.player = createPlayer(this.level.start.x, this.level.start.y);
      this.falls = 0;
      this.bestLedge = 0;
      this.stageIdx = -1;
      this.updateStage(false);
      this.updateLedge();
    }
    const p = this.player;
    p.x = p.respawn.x;
    p.y = p.respawn.y;
    p.vy = 0;
    p.grounded = false;
    p.platform = -1;
    p.coyote = 0;
    p.buffer = 0;
    this.say(this.miniInit.spec.howToPlay);
  }

  /** Live toggle: stand the windows still (or let them move again) without moving the player. */
  protected override onReducedMotionChange(on: boolean): void {
    this.level = levelFor(this.miniInit.spec.id, { gentle: this.levelGentle, reducedMotion: on });
    this.draw();
  }

  update(_time: number, deltaMs: number): void {
    if (!this.gfx || this.isFinished) return;
    this.showNotes();
    if (this.paused || this.hintOpen) {
      this.draw();
      return;
    }
    const right = this.held.right || this.stepDir === 1;
    const left = this.held.left || this.stepDir === -1;
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    const jumpPressed = this.jumpQueued;
    this.jumpQueued = false;
    const res = stepPlayer(
      this.player,
      this.level.platforms,
      { move, jumpPressed },
      deltaMs / 1000,
    );
    this.draw();
    // A jump pressed just before landing fires on the landing frame, so the player is
    // already airborne again: read that landing from the step's result.
    const ledge = res.landed ? (this.player.respawn.platform ?? -1) : this.player.platform;
    if (ledge > this.bestLedge) {
      this.bestLedge = ledge;
      this.updateStage(true);
      this.updateLedge();
      // Notes count from 0 at the first new ledge. The win cue covers the goal.
      if (this.bestLedge !== this.level.goal) {
        this.game.events.emit(SOUND_CUE_EVENT, progressNoteId(this.bestLedge - 1));
      }
    }

    if (ledge === this.level.goal) {
      this.say(
        this.level.direction === 'up' ? PLATFORMER_LINES.reachedTop : PLATFORMER_LINES.homeAtLast,
      );
      const hero = this.heroOnScreen();
      winSparkle(this, hero.x, hero.y, this.miniInit.reducedMotion);
      this.win();
    } else if (res.respawned) {
      this.falls += 1;
      if (this.falls % FALLS_PER_MISS === 0) {
        this.paused = true;
        this.missed();
      } else {
        this.say(PLATFORMER_LINES.oops);
      }
    }
  }

  /** Jump on the next step. Ignored under the hint, so no jump waits for it to close. */
  private queueJump(): void {
    if (!this.hintOpen) this.jumpQueued = true;
  }

  protected override releaseHeldInput(): void {
    this.held.left = this.held.right = false;
    this.jumpQueued = false;
    this.endStep();
  }

  /**
   * Walks one short way, for a click that has no press to hold. A new step replaces the old one.
   * Ignored under the hint, so no step is left to walk when it closes.
   */
  private step(dir: -1 | 1): void {
    if (this.hintOpen) return;
    this.endStep();
    this.stepDir = dir;
    this.stepTimer = this.time.delayedCall(STEP_MS, () => this.endStep());
  }

  private endStep(): void {
    this.stepTimer?.remove();
    this.stepTimer = null;
    this.stepDir = 0;
  }

  private bindKeys(): void {
    const kb = this.input.keyboard;
    type Handler = (e?: KeyboardEvent) => void;
    const bind = (names: string[], down: Handler, up?: Handler): [string, Handler][] => {
      const out: [string, Handler][] = [];
      for (const n of names) {
        kb?.on(`keydown-${n}`, down);
        out.push([`keydown-${n}`, down]);
        if (up) {
          kb?.on(`keyup-${n}`, up);
          out.push([`keyup-${n}`, up]);
        }
      }
      return out;
    };
    const handlers = [
      ...bind(
        ['LEFT', 'A'],
        () => (this.held.left = true),
        () => (this.held.left = false),
      ),
      ...bind(
        ['RIGHT', 'D'],
        () => (this.held.right = true),
        () => (this.held.right = false),
      ),
      ...bind(['UP', 'W'], () => this.queueJump()),
      // Space on any other focused button (Hint, a move button) is that button's, not a jump.
      ...bind(['SPACE'], (e) => {
        const target = e?.target as HTMLElement | null | undefined;
        if (target?.tagName === 'BUTTON' && target !== this.jumpButton) return;
        this.queueJump();
      }),
    ];
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.msg = null;
      this.stageEl = null;
      this.ledgeEl = null;
      this.notesEl = null;
      this.padEl = null;
      this.missionEl = null;
      this.rootEl = null;
      this.introEl = null;
      this.lines = [];
      this.jumpButton = null;
    });
  }

  /** Readable text and on-screen touch buttons are DOM, inside the stage frame. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-platformer-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;padding-top:${MISSION_CLEAR};box-sizing:border-box;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:12px auto 0;max-width:640px;text-align:center;';
    const pad = document.createElement('div');
    pad.style.cssText =
      'flex:none;margin:auto 12px 12px;display:flex;justify-content:space-between;align-items:flex-end;';
    const mk = (
      label: string,
      name: string,
      keys: string,
      on: {
        pointerDown: () => void;
        keyDown: (e: KeyboardEvent) => void;
        /** A click with no pointer or key press: a screen reader. */
        bareClick: () => void;
        release?: () => void;
      },
    ): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-keyshortcuts', keys);
      b.style.cssText = `min-width:44px;min-height:44px;width:72px;height:72px;font:min(${uiFont(1.75)}, ${ARROW_MAX_PX}px) sans-serif;border-radius:12px;touch-action:none;pointer-events:auto;`;
      b.addEventListener('pointerdown', on.pointerDown);
      // A press takes no focus, so Space after it still jumps. pointerdown cannot stop focus.
      b.addEventListener('mousedown', (e: MouseEvent) => e.preventDefault());
      // Enter and Space are handled here; preventDefault stops the browser's own click.
      const confirm = (e: KeyboardEvent): boolean => e.key === 'Enter' || e.key === ' ';
      b.addEventListener('keydown', (e: KeyboardEvent) => {
        if (!confirm(e)) return;
        e.preventDefault();
        on.keyDown(e);
      });
      b.addEventListener('keyup', (e: KeyboardEvent) => {
        if (!confirm(e)) return;
        e.preventDefault();
        on.release?.();
      });
      // A pointer click counts 1 or more in `detail`, and pointerdown has already acted on it.
      b.addEventListener('click', (e?: MouseEvent) => {
        if (!e?.detail) on.bareClick();
      });
      const release = on.release;
      if (release) {
        for (const ev of ['pointerup', 'pointercancel', 'pointerleave'])
          b.addEventListener(ev, release);
        b.addEventListener('blur', () => {
          release();
          this.endStep();
        });
      }
      return b;
    };
    const move = (label: string, name: string, keys: string, dir: 'left' | 'right') => {
      const hold = (): boolean => (this.held[dir] = true);
      return mk(label, name, keys, {
        pointerDown: hold,
        keyDown: hold,
        bareClick: () => this.step(dir === 'left' ? -1 : 1),
        release: () => (this.held[dir] = false),
      });
    };
    const queueJump = (): void => this.queueJump();
    this.jumpButton = mk('▲', 'Jump', 'Space ArrowUp W', {
      pointerDown: queueJump,
      // A held Space may jump again, as with no button focused; a held Enter counts once.
      keyDown: (e) => {
        if (e.key === ' ' || !e.repeat) queueJump();
      },
      bareClick: queueJump,
    });
    const dirs = document.createElement('div');
    dirs.style.cssText = 'display:flex;gap:12px;';
    dirs.append(
      move('◀', 'Move left', 'ArrowLeft A', 'left'),
      move('▶', 'Move right', 'ArrowRight D', 'right'),
    );
    pad.append(dirs, this.jumpButton);
    const goalNote = document.createElement('p');
    goalNote.setAttribute('data-platformer-goal', '');
    goalNote.textContent =
      this.level.direction === 'up' ? PLATFORMER_LINES.goalUp : PLATFORMER_LINES.goalHome;
    goalNote.style.cssText = 'margin:4px auto 0;max-width:640px;text-align:center;';
    const stage = document.createElement('p');
    stage.setAttribute('data-platformer-stage', '');
    stage.style.cssText = 'margin:4px auto 0;max-width:640px;text-align:center;';
    const ledge = document.createElement('p');
    ledge.setAttribute('data-platformer-ledge', '');
    ledge.style.cssText = 'margin:4px auto 0;max-width:640px;text-align:center;';
    const notes = document.createElement('div');
    notes.setAttribute('data-platformer-notes', '');
    // ch03 climbs: the words go above the buttons, right of the ledges. ch08 runs sideways with
    // ledges right across: the words go below them, between the buttons. fit() places the box.
    const place =
      this.level.direction === 'up'
        ? 'position:relative;flex:0 1 auto;min-height:0;'
        : `position:absolute;bottom:${EDGE_PX}px;`;
    notes.style.cssText = `${place}overflow-y:auto;display:flex;flex-direction:column;`;
    const intro = introLine(this.miniInit.spec, notes);
    notes.append(msg, goalNote, ledge, stage);
    root.append(notes, pad);
    this.mountOverlay(root);
    this.missionEl = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0] ?? null;
    this.missionCss = this.missionEl?.style.cssText ?? '';
    this.msg = msg;
    this.stageEl = stage;
    this.ledgeEl = ledge;
    this.notesEl = notes;
    this.padEl = pad;
    this.rootEl = root;
    this.introEl = intro;
    this.lines = [msg, goalNote, ledge, stage].map((line) => [line, '640px']);
    if (intro) this.lines.push([intro, '720px']);
    // On the climb the words start under the mission line and the Hint button (see placeMission):
    // both can grow with the text size while capped words stay as they are.
    const above = this.level.direction === 'up' ? [this.missionEl, this.hintButtonEl()] : [];
    this.watchSizes([root, msg, ...above.filter((node) => !!node)]);
  }

  /** The shared Hint button, mounted before build() beside this game's own box. */
  private hintButtonEl(): HTMLElement | undefined {
    return this.rootEl?.parentElement?.querySelectorAll<HTMLElement>('[data-hint-button]')[0];
  }

  /** Text size, window and line changes all resize the overlay or the live line. */
  private watchSizes(nodes: HTMLElement[]): void {
    if (typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
    });
    for (const node of nodes) observer.observe(node);
    this.onTeardown(() => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  /**
   * Keeps the words off the ledges, and Jump clear of the fixed Privacy link. Large text also
   * gets wider lines. At any size the box scrolls only when it is too tall for its room.
   */
  private fit(): void {
    const notes = this.notesEl;
    const pad = this.padEl;
    if (!notes || !pad) return;
    const size = document.documentElement?.getAttribute?.('data-text-size');
    const big = size === 'large' || size === 'huge' || size === 'max';
    const cap = big ? this.wordCap() : null;
    notes.style.padding = cap !== null ? '0 4px' : big ? '0 12px' : '';
    for (const [line, width] of this.lines) line.style.maxWidth = big ? '100%' : width;
    this.capWords(notes, cap);
    pad.style.paddingRight = '';
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    const jump = this.jumpButton?.getBoundingClientRect();
    if (
      link &&
      jump &&
      jump.right > link.left &&
      jump.left < link.right &&
      jump.bottom > link.top &&
      jump.top < link.bottom
    ) {
      // 4px more, so the two do not touch.
      pad.style.paddingRight = `${Math.ceil(pad.getBoundingClientRect().right - link.left) + 4}px`;
    }
    if (this.level.direction === 'up') {
      const shift = this.hintShift();
      if (shift !== this.shift) {
        this.shift = shift;
        // After a win nothing else draws.
        this.draw();
      }
    }
    this.placeNotes(notes, parseInt(pad.style.paddingRight || '0', 10));
    this.placeMission(notes, cap);
    const over = notes.scrollHeight > notes.clientHeight;
    // A box too tall for its room shows the live line, then the ledge line; the rest scrolls.
    if (this.msg) this.msg.style.order = over ? '-2' : '';
    if (this.ledgeEl) this.ledgeEl.style.order = over ? '-1' : '';
    this.notesOver = over;
    this.showNotes();
  }

  /**
   * A small window puts Hint, and later Keep going, in the top-left corner, over the path of the
   * ledges. The climb and the words are then drawn further right: the level itself is unchanged.
   * 0 with the button top right. A hidden button (miss panel, win) keeps the last answer. Keep
   * going needs no more room: by the win the view has taken every ledge far below it.
   */
  private hintShift(): number {
    const root = this.rootEl?.getBoundingClientRect();
    const hint = this.hintButtonEl()?.getBoundingClientRect();
    if (!root || !hint || !(root.width > 0) || !(hint.width > 0)) return this.shift;
    const end = hint.left + hint.width - root.left;
    if (end > root.width / 2) return 0;
    const scale = VIEW_W / root.width;
    const right = (end + FOCUS_RING_PX) * scale;
    const down = (hint.top + hint.height + FOCUS_RING_PX - root.top) * scale;
    const left = ledgeLeft(this.miniInit.spec.id, this.levelGentle, down);
    return Math.max(0, Math.ceil(right + LEDGE_GAP - left));
  }

  /**
   * Whether the sound caption goes beside Menu: at the largest text always, and on the climb also
   * where a centred line would cover the flag or its ledge.
   */
  private captionAside(): boolean {
    const size = (document.documentElement?.getAttribute?.('data-text-size') ??
      'normal') as TextSize;
    if (size === 'max') return true;
    if (this.level.direction !== 'up') return false;
    const height = this.rootEl?.getBoundingClientRect().height ?? 0;
    return height > 0 && height < CAPTION_ASIDE_FRAME * textScale(size);
  }

  /**
   * The largest text does not fit in a very short window (640x360 is 1280x720 at 200% zoom). In a
   * 360px frame the words stop at 16px on the climb, which has the least room, and 18px on the run;
   * the cap rises with the frame up to 450px. Null: no cap. Normal text is smaller than any cap.
   */
  private wordCap(): number | null {
    const height = this.rootEl?.getBoundingClientRect().height ?? 0;
    if (height <= 0 || height >= CAPPED_FRAME) return null;
    return Math.max(16, height / 9 - (this.level.direction === 'up' ? 24 : 22));
  }

  private capWords(notes: HTMLElement, cap: number | null): void {
    notes.style.fontSize = cap === null ? '' : `min(${uiFont(1.25)}, ${cap}px)`;
    // The concept line stays a step smaller than the how-to, as at full size.
    if (this.introEl)
      this.introEl.style.fontSize = cap === null ? uiFont(1) : `min(${uiFont(1)}, ${cap * 0.8}px)`;
    if (this.msg) this.msg.style.marginTop = cap === null ? '12px' : '0';
  }

  /**
   * The miss and hint panels let through what is under them, and ch08's words are under them: they
   * are out of sight and out of reach until the panel closes. Otherwise only a box that scrolls
   * takes the pointer and a Tab stop.
   */
  private showNotes(): void {
    const notes = this.notesEl;
    if (!notes) return;
    const covered = this.level.direction !== 'up' && (this.paused || this.hintOpen);
    // Opacity, not visibility, so a screen reader still has the lines.
    notes.style.opacity = covered ? '0' : '';
    const reachable = this.notesOver && !covered;
    notes.style.pointerEvents = reachable ? 'auto' : 'none';
    notes.tabIndex = reachable ? 0 : -1;
  }

  /** `jumpShift` is how far Jump has moved in from the right to clear the Privacy link. */
  private placeNotes(notes: HTMLElement, jumpShift: number): void {
    const reach = ledgeReach(this.miniInit.spec.id, this.levelGentle);
    if (this.level.direction === 'up') {
      notes.style.marginLeft = percent(reach.right + this.shift + LEDGE_GAP, VIEW_W);
      notes.style.marginRight = `${EDGE_PX}px`;
      return;
    }
    notes.style.top = percent(reach.bottom + LEDGE_GAP, VIEW_H);
    const moveButtons = EDGE_PX + BUTTON_PX + EDGE_PX + BUTTON_PX;
    const jump = EDGE_PX + jumpShift + BUTTON_PX;
    // As far in as the wider side needs, so the words stay in the middle.
    notes.style.left = notes.style.right = `${Math.max(moveButtons, jump) + EDGE_PX}px`;
  }

  /**
   * The flag ledge is at the top of the climb, where the shared mission line runs: the line moves
   * into the free side, above the other words. Where it would reach down into them (large text) it
   * stays right across, as the other games have it. In a capped frame it shrinks and stays at the
   * side, and the words start under it and the Hint button instead; it goes across there too where
   * at the side it wraps so far that no whole line of words fits above the buttons.
   *
   * On the run the ledges are right across, so the line stays where it is. A capped frame shrinks
   * it too, so that it ends above Molly on the highest ledge.
   */
  private placeMission(notes: HTMLElement, cap: number | null): void {
    const line = this.missionEl;
    const root = this.rootEl;
    if (!line || !root) return;
    const small = cap === null ? '' : `font-size:min(${uiFont(1.1)}, ${cap}px);`;
    if (this.level.direction !== 'up') {
      line.style.cssText = `${this.missionCss}${small}`;
      return;
    }
    // The left side padding clears buttons, and there are none beside the ledges. The whole style
    // is written each time: a browser cannot hand back one side of the shared `padding`.
    const aside = `${this.missionCss}left:${notes.style.marginLeft};padding-left:0;`;
    if (cap !== null) {
      line.style.cssText = `${aside}${small}`;
      const top = root.getBoundingClientRect().top;
      const hint = this.hintButtonEl()?.getBoundingClientRect();
      if (hint && hint.height > 0) this.hintDown = hint.top + hint.height - top;
      const under = (): number => {
        const box = line.getBoundingClientRect();
        return Math.ceil(Math.max(box.top + box.height - top, this.hintDown)) + CAPPED_GAP;
      };
      let start = under();
      const buttons = this.padEl?.getBoundingClientRect().height ?? 0;
      // Under one line and the words do not show. Much less and the buttons are out of the window,
      // where focusing one scrolls the whole page.
      const words = root.getBoundingClientRect().height - start - buttons - EDGE_PX;
      if (words < cap * LINE_HEIGHT) {
        line.style.cssText = `${this.missionCss}${small}`;
        start = under();
      }
      root.style.paddingTop = `${start}px`;
      return;
    }
    root.style.paddingTop = MISSION_CLEAR;
    line.style.cssText = aside;
    if (line.getBoundingClientRect().bottom > notes.getBoundingClientRect().top)
      line.style.cssText = this.missionCss;
  }

  /** Scrolls the text box to the live line when that line is out of sight. */
  private reveal(): void {
    const notes = this.notesEl;
    const msg = this.msg;
    if (!notes || !msg) return;
    const top = msg.offsetTop;
    const seen =
      top >= notes.scrollTop && top + msg.offsetHeight <= notes.scrollTop + notes.clientHeight;
    if (!seen) notes.scrollTop = top;
  }

  /** Shows Garry's current energy step as text; one live line per change (draft wording for the owner). */
  private updateStage(announce: boolean): void {
    const idx = stageIndexAt(this.level, this.bestLedge);
    if (idx === this.stageIdx) return;
    this.stageIdx = idx;
    const st = this.level.stages?.[idx];
    if (this.stageEl) this.stageEl.textContent = st ? platformerStageLine(st.label) : '';
    if (st && announce) this.say(platformerEnergyLine(st.phrase));
  }

  /** Persistent (not live) line: the highest ledge reached. Changes only on a higher landing (draft wording for the owner). */
  private updateLedge(): void {
    if (this.ledgeEl)
      this.ledgeEl.textContent = platformerLedgeLine(
        this.level.direction === 'up',
        this.bestLedge + 1,
        this.level.platforms.length,
      );
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
    this.fit();
    this.reveal();
  }

  /** A level point on screen: the view follows the player (time-free, no sway), y points up. */
  private toScreen(x: number, y: number): { x: number; y: number } {
    const sideways = this.level.direction === 'sideways';
    const viewX = sideways ? Math.max(0, this.player.x - VIEW_W / 2) : 0;
    const viewY = sideways ? 0 : Math.max(0, this.player.y - 260);
    return { x: x - viewX + this.shift, y: GROUND_SCREEN_Y - (y - viewY) };
  }

  /** The middle of the drawn hero on screen. The level holds the place of their feet. */
  private heroOnScreen(): { x: number; y: number } {
    const feet = this.toScreen(this.player.x, this.player.y);
    return { x: feet.x, y: feet.y - PLAYER_WIDTH / 2 };
  }

  /** The flag and the hero as drawn, for the win line to keep off. */
  private winArt(): ArtBox[] {
    const root = this.rootEl?.getBoundingClientRect();
    if (!root || !(root.width > 0)) return [];
    const scale = root.width / VIEW_W;
    const box = (left: number, top: number, right: number, bottom: number): ArtBox => ({
      left: root.left + left * scale,
      top: root.top + top * scale,
      right: root.left + right * scale,
      bottom: root.top + bottom * scale,
    });
    const goal = this.level.platforms[this.level.goal]!;
    const at = platformAt(goal, this.player.time);
    const ledge = this.toScreen(at.x, at.y);
    const pole = ledge.x + goal.width / 2;
    const hero = this.heroOnScreen();
    const reach = PLAYER_WIDTH / 2 + HERO_EDGE;
    return [
      box(pole - 2, ledge.y - FLAG_HEIGHT, pole + 2 + FLAG_HEIGHT / 2, ledge.y),
      box(hero.x - reach, hero.y - reach, hero.x + reach, hero.y + reach),
    ];
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const { player, level } = this;
    const hc = this.highContrast;
    g.fillStyle(hc ? 0x000000 : 0x10163a, 1);
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    level.platforms.forEach((p, i) => {
      const at = platformAt(p, player.time);
      const screen = this.toScreen(at.x, at.y);
      const isGoal = i === level.goal;
      g.fillStyle(hc ? (isGoal ? 0x66ffcc : 0xffffff) : isGoal ? 0x66ffcc : 0x8a8aff, 1);
      g.fillRect(screen.x, screen.y, p.width, PLATFORM_THICKNESS);
      if (hc) {
        g.lineStyle(3, isGoal ? 0xffff00 : 0xffffff, 1);
        g.strokeRect(screen.x, screen.y, p.width, PLATFORM_THICKNESS);
      }
      if (i === level.goal) {
        // A flag, so the goal does not rely on colour alone.
        const poleX = screen.x + p.width / 2;
        const top = screen.y - FLAG_HEIGHT;
        g.fillStyle(0xffffff, 1);
        g.fillRect(poleX - 2, top, 4, FLAG_HEIGHT);
        g.fillTriangle(
          poleX + 2,
          top,
          poleX + 2 + FLAG_HEIGHT / 2,
          top + FLAG_HEIGHT / 4,
          poleX + 2,
          top + FLAG_HEIGHT / 2,
        );
      }
    });
    const hero = this.heroOnScreen();
    drawCastGlyph(
      g,
      hero.x,
      hero.y,
      PLAYER_WIDTH / 2,
      this.level.direction === 'up' ? GARRY_LOOK : MOLLY_LOOK,
    );
    if (hc) {
      g.lineStyle(3, 0xff00ff, 1);
      g.strokeCircle(hero.x, hero.y, PLAYER_WIDTH / 2 + 2);
    }
  }
}
