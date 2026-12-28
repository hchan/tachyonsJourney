import { speakerName } from './speakers';
import type { StoryLine } from '../../story/types';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { bodyFontStack, displayFontCss } from './fonts';
import { otherModalOpen } from './modalOpen';

export interface DialogueOptions {
  reducedMotion: boolean;
  /** Typewriter speed. */
  charsPerSecond?: number;
  /** If set, advance by itself this many ms after a line is fully shown. */
  autoAdvanceMs?: number;
  /** Called each time a line starts (the first line included). */
  onLine?: (line: StoryLine) => void;
  /** Called when the player advances past the last line. */
  onDone: () => void;
}

/** How many characters are visible after `elapsedMs`. Reduced motion shows everything at once. */
export function visibleChars(total: number, elapsedMs: number, cps: number, reducedMotion: boolean): number {
  if (reducedMotion || !Number.isFinite(cps) || cps <= 0) return total;
  if (!Number.isFinite(elapsedMs)) return 0;
  return Math.min(total, Math.max(0, Math.floor((elapsedMs / 1000) * cps)));
}

/** A wrapped line counts as read while no more than this share of its height is below the box: the tails of g or y. */
const UNREAD_SHARE = 0.15;

/** The box's distance from the bottom of the UI root: clears the fixed privacy link (bottom 8px + min-height 44px = 52px, z-index 2). */
const BOX_BOTTOM = 56;
/** From the box down to the cue: more than the focus ring (2px offset + 3px outline, index.html). */
const CUE_GAP = 7;
const CUE_HEIGHT = 'min(1.25rem, 28px)';

let hintCounter = 0;

// Any dialog other than the story (pause, settings, fact book, confirm) marks itself aria-modal.
// The chapter-opening card is also aria-modal but is destroyed before play() runs, so it needs no exclusion here.

/**
 * Portrait phone (html[data-portrait='true'], uiRoot.ts): a bottom sheet fixed to the window, filling the band
 * below the centred canvas so the picture strip stays clear. !important beats the inline landscape styles.
 */
export const PORTRAIT_SHEET_CSS =
  "html[data-portrait='true'] .dialogue-box{position:fixed !important;left:0 !important;right:0 !important;" +
  'bottom:0 !important;top:calc((100dvh + var(--stage-h,100dvh)) / 2) !important;max-width:none !important;' +
  'max-height:none !important;margin:0 !important;' +
  'padding-bottom:max(0.75rem, env(safe-area-inset-bottom)) !important;}' +
  // The sheet reaches the bottom of the window, so the cue for more words sits on its top edge instead.
  "html[data-portrait='true'] .dialogue-box__more{position:fixed !important;bottom:auto !important;" +
  `top:calc((100dvh + var(--stage-h,100dvh)) / 2 - ${CUE_HEIGHT}) !important;}`;

const SHEET_STYLE_ATTR = 'data-dialogue-sheet';
const sheets = new WeakMap<object, { el: HTMLElement; users: number }>();

/** One shared <style> per document, removed when the last box is destroyed. */
function acquireSheet(doc: Document): void {
  const have = sheets.get(doc);
  if (have) {
    have.users += 1;
    return;
  }
  const head = doc.head as HTMLElement | null | undefined;
  if (!head) return;
  const el = doc.createElement('style');
  el.setAttribute(SHEET_STYLE_ATTR, '');
  el.textContent = PORTRAIT_SHEET_CSS;
  head.append(el);
  sheets.set(doc, { el, users: 1 });
}

function releaseSheet(doc: Document): void {
  const have = sheets.get(doc);
  if (!have) return;
  have.users -= 1;
  if (have.users > 0) return;
  have.el.remove();
  sheets.delete(doc);
}

/** Visually hidden but still read by screen readers. */
const HIDDEN_STYLE = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
};

/**
 * DOM dialogue box. The full line goes into an aria-live region one tick after the line starts (screen readers do not
 * hear the typewriter); the animated copy is aria-hidden. Tap, Enter or Space first completes
 * the line, then shows any words below the fold, then advances.
 */
export class DialogueBox {
  readonly element: HTMLElement;
  private readonly speakerEl: HTMLElement;
  private readonly liveEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private readonly copyEl: HTMLElement;
  private readonly visualEl: HTMLElement;
  /** A down chevron under the box while words are below it. A click on it does what a click on the box does. */
  private readonly cueEl: HTMLElement;
  /** Whether the latest single click was on the chevron. */
  private fromCue = false;
  private observer: ResizeObserver | undefined;
  private frame: number | undefined;
  /** Width and font size the words were last wrapped to. */
  private wrap = '';
  private readonly doc: Document;
  private readonly cps: number;
  private lines: readonly StoryLine[] = [];
  private index = 0;
  private shown = 0;
  private startedAt = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private autoTimer: ReturnType<typeof setTimeout> | undefined;
  private liveTimer: ReturnType<typeof setTimeout> | undefined;
  private destroyed = false;
  private reducedMotion: boolean;

  constructor(
    private readonly parent: HTMLElement,
    private readonly opts: DialogueOptions,
  ) {
    this.doc = parent.ownerDocument;
    this.cps = opts.charsPerSecond ?? 40;
    this.reducedMotion = opts.reducedMotion;
    const el = this.doc.createElement('div');
    el.className = 'dialogue-box';
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    // Short name; the instruction lives in a hidden element so the line text is not hidden by the label.
    el.setAttribute('aria-label', 'Dialogue');
    const hintId = `dialogue-box-hint-${(hintCounter += 1)}`;
    const copyId = `${hintId}-line`;
    // The hidden copy of the current line comes first, so focusing the box reads the line, then the hint.
    el.setAttribute('aria-describedby', `${copyId} ${hintId}`);
    el.style.fontFamily = bodyFontStack();
    // Size follows --ui-scale, which tracks the canvas box (docs/UI-SCALE.md).
    el.style.fontSize = uiFont(1.25);
    // Bottom overlay of the UI root (the canvas box), so it sits on the picture, not the window.
    Object.assign(el.style, {
      position: 'absolute',
      pointerEvents: 'auto',
      left: '0',
      right: '0',
      bottom: `${BOX_BOTTOM}px`,
      zIndex: '3',
      boxSizing: 'border-box',
      minHeight: HIT_CSS,
      maxHeight: '45%',
      overflowY: 'auto',
      margin: '0 auto',
      maxWidth: 'calc(60rem * var(--ui-scale,1))',
      padding: '0.75rem max(1rem, env(safe-area-inset-right)) max(0.75rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left))',
      background: 'rgba(27, 37, 64, 0.94)',
      color: '#ffffff',
      borderRadius: '16px',
      // Drawn inside, not a border: a border would narrow the text and move its line breaks.
      boxShadow: 'inset 0 0 0 2px #7f9cf0, 0 6px 18px rgba(0, 0, 0, 0.45)',
      cursor: 'pointer',
    });

    this.speakerEl = this.doc.createElement('div');
    this.speakerEl.className = 'dialogue-box__speaker';
    this.speakerEl.style.fontFamily = displayFontCss();

    this.liveEl = this.doc.createElement('div');
    this.liveEl.className = 'dialogue-box__live';
    this.liveEl.setAttribute('aria-live', 'polite');
    Object.assign(this.liveEl.style, HIDDEN_STYLE);

    this.copyEl = this.doc.createElement('div');
    this.copyEl.className = 'dialogue-box__copy';
    this.copyEl.setAttribute('id', copyId);
    Object.assign(this.copyEl.style, HIDDEN_STYLE);

    this.hintEl = this.doc.createElement('div');
    this.hintEl.className = 'dialogue-box__hint';
    this.hintEl.setAttribute('id', hintId);
    this.hintEl.textContent = 'Press Enter or Space, or tap, to continue.';
    Object.assign(this.hintEl.style, HIDDEN_STYLE);

    this.visualEl = this.doc.createElement('div');
    this.visualEl.className = 'dialogue-box__text';
    this.visualEl.setAttribute('aria-hidden', 'true');

    // A sibling, so it covers no words and the box keeps its layout. A shape, so it is not colour alone.
    this.cueEl = this.doc.createElement('div');
    this.cueEl.className = 'dialogue-box__more';
    this.cueEl.setAttribute('aria-hidden', 'true');
    this.cueEl.hidden = true;
    Object.assign(this.cueEl.style, {
      position: 'absolute',
      left: '50%',
      transform: 'translateX(-50%)',
      bottom: `calc(${BOX_BOTTOM - CUE_GAP}px - ${CUE_HEIGHT})`,
      width: 'min(3.5rem, 76px)',
      height: CUE_HEIGHT,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '999px',
      background: 'rgba(27, 37, 64, 0.94)',
      color: '#ffffff',
      boxShadow: 'inset 0 0 0 2px #7f9cf0, 0 3px 8px rgba(0, 0, 0, 0.45)',
      pointerEvents: 'auto',
      cursor: 'pointer',
      zIndex: '3',
    });
    const chevron = this.doc.createElement('span');
    Object.assign(chevron.style, {
      width: 'min(0.5rem, 11px)',
      height: 'min(0.5rem, 11px)',
      borderRight: '3px solid currentColor',
      borderBottom: '3px solid currentColor',
      borderRadius: '2px',
      // Raised so that the turned corner is centred.
      transform: 'translateY(-25%) rotate(45deg)',
    });
    this.cueEl.append(chevron);

    el.append(this.speakerEl, this.visualEl);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('click', this.onBoxClick);
    el.addEventListener('scroll', this.updateCue);
    this.cueEl.addEventListener('pointerdown', this.onPointerDown);
    this.cueEl.addEventListener('click', this.onCueClick);
    this.doc.addEventListener('click', this.onDocClick);
    // On the document, so Enter/Space work after a click on the canvas (focus on the body).
    this.doc.addEventListener('keydown', this.onKey);
    // The live region is a sibling, not a child: screen readers flatten a button's children.
    parent.append(el, this.cueEl, this.liveEl, this.copyEl, this.hintEl);
    this.element = el;
    acquireSheet(this.doc);
    const Observer = this.doc.defaultView?.ResizeObserver;
    if (Observer) {
      // The box for the window, the words for their wrapping.
      this.observer = new Observer(this.onResize);
      this.observer.observe(el);
      this.observer.observe(this.visualEl);
    }
  }

  /** Show a run of lines from the first one. An empty run finishes at once. */
  show(lines: readonly StoryLine[]): void {
    if (this.destroyed) return;
    this.lines = lines;
    this.index = 0;
    if (lines.length === 0) {
      this.opts.onDone();
      return;
    }
    this.beginLine();
    // Leave focus in an open modal (pause menu, confirm dialog).
    if (!otherModalOpen(this.doc)) this.element.focus();
  }

  /** Turn reduced motion on or off. Turning it on finishes a typing line at once. */
  setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
    const line = this.line;
    if (on && line && this.timer !== undefined) this.finishLine();
  }

  private get line(): StoryLine | undefined {
    return this.lines[this.index];
  }

  private beginLine(): void {
    const line = this.line;
    if (!line) return;
    this.clearTimers();
    // A long line scrolls the box at large text; the next one must not open part-way down.
    this.element.scrollTop = 0;
    this.opts.onLine?.(line);
    const name = speakerName(line.speaker);
    this.speakerEl.textContent = name ?? '';
    this.speakerEl.style.display = name === null ? 'none' : '';
    const heard = line.spoken ?? line.text;
    const full = name === null ? heard : `${name}: ${heard}`;
    this.copyEl.textContent = full;
    // Empty first, filled one tick later: a region that already holds text when it appears is often not announced.
    this.liveEl.textContent = '';
    this.liveTimer = setTimeout(() => {
      this.liveTimer = undefined;
      if (!this.destroyed) this.liveEl.textContent = full;
    }, 0);
    this.startedAt = performance.now();
    this.shown = 0;
    if (this.reducedMotion) {
      this.finishLine();
      return;
    }
    this.render();
    this.timer = setInterval(() => this.tick(), 30);
    this.wrap = this.wrapKey();
    this.updateCue();
  }

  private tick(): void {
    const line = this.line;
    if (!line) return;
    this.shown = visibleChars(line.text.length, performance.now() - this.startedAt, this.cps, false);
    this.render();
    if (this.shown >= line.text.length) this.finishLine();
  }

  private render(): void {
    this.visualEl.textContent = (this.line?.text ?? '').slice(0, this.shown);
  }

  private finishLine(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    this.shown = this.line?.text.length ?? 0;
    this.render();
    this.wrap = this.wrapKey();
    this.updateCue();
    const ms = this.opts.autoAdvanceMs;
    if (ms !== undefined && ms > 0) {
      this.autoTimer = setTimeout(() => this.next(), ms);
    }
  }

  private next(): void {
    if (this.destroyed) return;
    this.index += 1;
    if (this.index >= this.lines.length) {
      this.clearTimers();
      this.opts.onDone();
      return;
    }
    this.beginLine();
  }

  /** The wrapped lines where they are now (so scrolling by hand counts), and the first with words still below the box, or -1. */
  private findBelow(): { rows: DOMRect[]; top: number; next: number } {
    const box = this.element;
    const range = this.doc.createRange?.();
    if (!range || !box.clientHeight) return { rows: [], top: 0, next: -1 };
    range.selectNodeContents(this.visualEl);
    // One rect for each wrapped line.
    const rows = Array.from(range.getClientRects());
    const top = box.getBoundingClientRect().top + box.clientTop;
    const bottom = top + box.clientHeight;
    return { rows, top, next: rows.findIndex((r) => r.bottom - bottom > r.height * UNREAD_SHARE) };
  }

  /**
   * Jumps down to words still below the box, with the last line already read at the top. False when there is
   * nothing more to show: the line fits, the box has no layout, or it cannot move as much as half a line.
   */
  private showMore(): boolean {
    const box = this.element;
    const { rows, top, next } = this.findBelow();
    const hidden = rows[next];
    if (!hidden) return false;
    const read = rows[next - 1];
    const half = hidden.height / 2;
    // A short box, or one scrolled by hand, has the last read line at the top already: move on to the hidden one.
    const step = read && read.top - top >= half ? read.top - top : hidden.top - top;
    const before = box.scrollTop;
    box.scrollTop = before + Math.max(0, step);
    this.updateCue();
    return box.scrollTop - before >= half;
  }

  /** Shown once the line has finished typing, while words are below the box. */
  private readonly updateCue = (): void => {
    this.cueEl.hidden = this.timer !== undefined || this.findBelow().next < 0;
  };

  private wrapKey(): string {
    const size = this.doc.defaultView?.getComputedStyle?.(this.visualEl).fontSize;
    return `${this.visualEl.clientWidth}|${size}`;
  }

  /** One frame later, so that nothing is changed from inside the observer's own callback. */
  private readonly onResize = (): void => {
    const win = this.doc.defaultView;
    if (!win || this.destroyed || this.frame !== undefined) return;
    this.frame = win.requestAnimationFrame(() => {
      this.frame = undefined;
      const wrap = this.wrapKey();
      // Rewrapped words (window or text size): back to the first one, so none are left unread above the view.
      if (wrap !== this.wrap) {
        this.wrap = wrap;
        this.element.scrollTop = 0;
      }
      this.updateCue();
    });
  };

  private readonly onAdvance = (): void => {
    const line = this.line;
    if (!line) return;
    if (this.shown < line.text.length) {
      this.finishLine();
      return;
    }
    // A pending auto-advance keeps its time: it is only cancelled when this press moves on.
    if (this.showMore()) return;
    if (this.autoTimer !== undefined) clearTimeout(this.autoTimer);
    this.autoTimer = undefined;
    this.next();
  };

  /**
   * Beside an open dialog a press on the box or the chevron must not take the dialog's focus: cancelling the
   * pointer press stops the browser moving it. The click still arrives.
   */
  private readonly onPointerDown = (e: Event): void => {
    if (otherModalOpen(this.doc)) e.preventDefault();
  };

  /** A click moves nothing while a dialog is open. */
  private readonly onBoxClick = (): void => {
    if (!otherModalOpen(this.doc)) this.onAdvance();
  };

  /**
   * A press on the chevron takes the focus off the box, so the click gives it back. Before moving on, so that
   * whatever comes after the last line keeps the focus it takes.
   */
  private readonly onCueClick = (): void => {
    if (!this.line || otherModalOpen(this.doc)) return;
    this.element.focus({ preventScroll: true });
    this.onAdvance();
  };

  /** The chevron goes once the last words are up, so the second click of a double click lands behind it. */
  private readonly onDocClick = (e: MouseEvent): void => {
    const target = e.target as Node | null;
    const onCue = this.cueEl.contains(target);
    if (e.detail === 1) this.fromCue = onCue;
    // A click on the box has already moved on through its own listener.
    else if (e.detail > 1 && this.fromCue && !onCue && !this.element.contains(target)) this.onCueClick();
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    // After the last line there is nothing to advance, so leave the key alone.
    if (!this.line) return;
    // Act only while focus is on the page body or the box, and never over another dialog.
    const active = this.doc.activeElement;
    const onBody = !active || active === this.doc.body;
    if (!onBody && active !== this.element && !this.element.contains(active)) return;
    if (onBody && otherModalOpen(this.doc)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      this.onAdvance();
    }
  };

  private clearTimers(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    if (this.autoTimer !== undefined) clearTimeout(this.autoTimer);
    if (this.liveTimer !== undefined) clearTimeout(this.liveTimer);
    this.liveTimer = undefined;
    this.timer = undefined;
    this.autoTimer = undefined;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    releaseSheet(this.doc);
    this.clearTimers();
    this.element.removeEventListener('pointerdown', this.onPointerDown);
    this.element.removeEventListener('click', this.onBoxClick);
    this.element.removeEventListener('scroll', this.updateCue);
    this.observer?.disconnect();
    this.observer = undefined;
    if (this.frame !== undefined) this.doc.defaultView?.cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.cueEl.removeEventListener('pointerdown', this.onPointerDown);
    this.cueEl.removeEventListener('click', this.onCueClick);
    this.doc.removeEventListener('click', this.onDocClick);
    this.cueEl.remove();
    this.doc.removeEventListener('keydown', this.onKey);
    this.element.remove();
    if (this.liveTimer !== undefined) clearTimeout(this.liveTimer);
    this.liveTimer = undefined;
    this.liveEl.remove();
    this.copyEl.remove();
    this.hintEl.remove();
  }
}
