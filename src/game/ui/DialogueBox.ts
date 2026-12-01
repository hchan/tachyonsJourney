import type { StoryLine } from '../../story/types';
import { READABLE_STACK } from './fonts';

export type TextSize = 'normal' | 'large' | 'huge';
export const TEXT_SIZE_PX: Record<TextSize, number> = { normal: 22, large: 28, huge: 36 };

/** Characters to show after `elapsedMs`. Reduced motion shows everything at once. */
export function visibleChars(
  total: number,
  elapsedMs: number,
  charsPerSecond: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion || charsPerSecond <= 0) return total;
  return Math.max(0, Math.min(total, Math.floor((elapsedMs / 1000) * charsPerSecond)));
}

/** Keys that advance the dialogue. */
export function isAdvanceKey(key: string): boolean {
  return key === 'Enter' || key === ' ' || key === 'Spacebar' || key === 'ArrowRight';
}

export interface DialogueBoxOptions {
  readonly parent: HTMLElement;
  readonly lines: readonly StoryLine[];
  readonly onDone: () => void;
  readonly reducedMotion?: boolean;
  readonly size?: TextSize;
  readonly charsPerSecond?: number;
  /** Speaker display names by id; falls back to the id. */
  readonly speakerNames?: Readonly<Record<string, string>>;
}

/**
 * DOM dialogue: one line at a time in an aria-live region. Tap or press
 * Enter/Space/Right to finish the reveal, then to advance. Typewriter reveal is
 * visual only; the full line is always in the accessible text.
 */
export class DialogueBox {
  readonly root: HTMLElement;
  private readonly speakerEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly full: HTMLElement;
  private index = 0;
  private revealed = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private startedAt = 0;
  private destroyed = false;
  private readonly reduced: boolean;
  private readonly cps: number;

  constructor(private readonly opts: DialogueBoxOptions) {
    const doc = opts.parent.ownerDocument;
    this.reduced = opts.reducedMotion ?? false;
    this.cps = opts.charsPerSecond ?? 40;
    this.root = doc.createElement('div');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-label', 'Story');
    this.root.tabIndex = 0;
    Object.assign(this.root.style, {
      fontFamily: READABLE_STACK,
      fontSize: `${TEXT_SIZE_PX[opts.size ?? 'large']}px`,
      lineHeight: '1.4',
    });
    this.speakerEl = doc.createElement('strong');
    this.textEl = doc.createElement('p');
    this.textEl.setAttribute('aria-hidden', 'true');
    this.full = doc.createElement('p');
    this.full.setAttribute('aria-live', 'polite');
    this.full.setAttribute('role', 'status');
    Object.assign(this.full.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clip: 'rect(0 0 0 0)',
    });
    this.root.append(this.speakerEl, this.textEl, this.full);
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('keydown', this.onKey);
    opts.parent.appendChild(this.root);
    if (opts.lines.length === 0) {
      queueMicrotask(() => this.finish());
    } else {
      this.showLine();
      this.root.focus();
    }
  }

  private get line(): StoryLine {
    return this.opts.lines[this.index] as StoryLine;
  }

  private showLine(): void {
    this.stopTimer();
    const line = this.line;
    this.speakerEl.textContent = this.opts.speakerNames?.[line.speaker] ?? line.speaker;
    this.full.textContent = line.text;
    this.startedAt = Date.now();
    this.revealed = visibleChars(line.text.length, 0, this.cps, this.reduced);
    this.render();
    if (this.revealed < line.text.length) {
      this.timer = setInterval(() => this.tick(), 50);
    }
  }

  private tick(): void {
    this.revealed = visibleChars(
      this.line.text.length,
      Date.now() - this.startedAt,
      this.cps,
      this.reduced,
    );
    this.render();
    if (this.revealed >= this.line.text.length) this.stopTimer();
  }

  private render(): void {
    this.textEl.textContent = this.line.text.slice(0, this.revealed);
  }

  private stopTimer(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** Finish the reveal, or move to the next line, or finish the beat. */
  advance(): void {
    if (this.destroyed) return;
    if (this.revealed < this.line.text.length) {
      this.stopTimer();
      this.revealed = this.line.text.length;
      this.render();
      return;
    }
    if (this.index + 1 < this.opts.lines.length) {
      this.index += 1;
      this.showLine();
      return;
    }
    this.finish();
  }

  private finish(): void {
    if (this.destroyed) return;
    this.destroy();
    this.opts.onDone();
  }

  private readonly onClick = (): void => this.advance();
  private readonly onKey = (e: KeyboardEvent): void => {
    if (isAdvanceKey(e.key)) {
      e.preventDefault();
      this.advance();
    }
  };

  /** Removes the node, timer and listeners. Safe to call twice. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopTimer();
    this.root.removeEventListener('click', this.onClick);
    this.root.removeEventListener('keydown', this.onKey);
    this.root.remove();
  }
}
