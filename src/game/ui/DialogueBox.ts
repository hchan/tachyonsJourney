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
  'padding-bottom:max(0.75rem, env(safe-area-inset-bottom)) !important;}';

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
      bottom: '56px', // clears the fixed privacy link (bottom 8px + min-height 44px = 52px, z-index 2)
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

    el.append(this.speakerEl, this.visualEl);
    el.addEventListener('click', this.onAdvance);
    // On the document, so Enter/Space work after a click on the canvas (focus on the body).
    this.doc.addEventListener('keydown', this.onKey);
    // The live region is a sibling, not a child: screen readers flatten a button's children.
    parent.append(el, this.liveEl, this.copyEl, this.hintEl);
    this.element = el;
    acquireSheet(this.doc);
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

  /**
   * Jumps down to words still below the box, with the last line already read at the top. False when there is
   * nothing more to show: the line fits, or the box has no layout or cannot scroll further.
   */
  private showMore(): boolean {
    const box = this.element;
    const range = this.doc.createRange?.();
    if (!range || !box.clientHeight) return false;
    range.selectNodeContents(this.visualEl);
    // One rect for each wrapped line, where it is now, so scrolling by hand is counted.
    const rows = Array.from(range.getClientRects());
    const top = box.getBoundingClientRect().top + box.clientTop;
    const bottom = top + box.clientHeight;
    const next = rows.findIndex((r) => r.bottom - bottom > r.height * UNREAD_SHARE);
    const hidden = rows[next];
    if (!hidden) return false;
    const read = rows[next - 1];
    // A box too short for two lines has the last read line at the top already: move on to the hidden one.
    const step = read && read.top - top >= 1 ? read.top - top : hidden.top - top;
    const before = box.scrollTop;
    box.scrollTop = before + Math.max(0, step);
    return box.scrollTop > before;
  }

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
    this.element.removeEventListener('click', this.onAdvance);
    this.doc.removeEventListener('keydown', this.onKey);
    this.element.remove();
    if (this.liveTimer !== undefined) clearTimeout(this.liveTimer);
    this.liveTimer = undefined;
    this.liveEl.remove();
    this.copyEl.remove();
    this.hintEl.remove();
  }
}
