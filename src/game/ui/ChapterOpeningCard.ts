import type { ChapterOpening } from '../../core/chapterOpening';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { bodyFontStack, displayFontCss } from './fonts';
import { otherModalOpen } from './modalOpen';

/** Draft strings for the owner. */
export const OPENING_TEXT = {
  chapter: (n: number, title: string): string => `Chapter ${n}: ${title}`,
  calendar: (date: string): string => `On the cosmic calendar: ${date}`,
  continue: 'Continue',
} as const;

const FADE_MS = 600;
/** Card padding above the words and below Continue: 1rem, less in a short window. */
const EDGE = 'min(1rem, 5vh)';
/** Room over Continue for its focus outline (3px, offset 2px), taken back from the gap above. */
const OUTLINE_ROOM = '6px';
/** Any dialog other than this card (pause, settings, fact book, confirm) marks itself aria-modal. */
const OWN_ROOT = '.chapter-opening';

/** DOM card shown before a chapter's first story step. Fades in (not with reduced motion); Continue, Enter or Space. */
export class ChapterOpeningCard {
  readonly element: HTMLElement;
  private readonly button: HTMLButtonElement;
  private calendarEl?: HTMLElement;
  private liveEl!: HTMLElement;
  private done = false;
  private prevFocus: HTMLElement | null;
  private raf?: number;
  private readonly onKey = (ev: KeyboardEvent): void => {
    // Act only while focus is on the page body or inside the card, not in another dialog.
    const active = document.activeElement;
    if (active && active !== document.body && !this.element.contains(active)) return;
    // Focus on body (a click on the canvas or a dialog's padding) gives no licence to act over another modal.
    if (!active || active === document.body) {
      if (otherModalOpen(document, OWN_ROOT)) return;
    }
    if (ev.key === 'Tab') {
      // One focusable control: keep focus on it (Tab and Shift+Tab).
      ev.preventDefault();
      this.button.focus();
      return;
    }
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    // A key held down from the previous screen must not skip the card.
    if (ev.repeat) return;
    this.finish();
  };

  constructor(
    parent: HTMLElement,
    opening: ChapterOpening,
    private readonly opts: { reducedMotion: boolean; onContinue: () => void },
  ) {
    // The page document: the UI root always lives in it.
    const doc = document;
    this.prevFocus = doc.activeElement as HTMLElement | null;
    const el = doc.createElement('section');
    el.className = 'chapter-opening';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.tabIndex = -1;
    el.style.fontFamily = bodyFontStack();
    el.style.pointerEvents = 'auto';

    const heading = doc.createElement('h2');
    heading.className = 'chapter-opening__title';
    heading.id = `chapter-opening-title-${opening.number}`;
    heading.textContent = OPENING_TEXT.chapter(opening.number, opening.title);
    heading.style.fontFamily = displayFontCss();
    heading.style.fontSize = uiFont(1.75);
    el.setAttribute('aria-labelledby', heading.id);

    const era = doc.createElement('p');
    era.className = 'chapter-opening__era';
    era.textContent = opening.era;
    era.style.fontSize = uiFont(1.125);

    // The live region exists before any date does, so a late date is announced.
    const live = doc.createElement('div');
    live.className = 'chapter-opening__live';
    live.setAttribute('aria-live', 'polite');
    this.liveEl = live;

    el.append(heading, era);
    if (opening.quote) {
      const quote = doc.createElement('blockquote');
      quote.className = 'chapter-opening__quote';
      quote.textContent = opening.quote;
      quote.style.fontSize = uiFont(1.125);
      el.append(quote);
    }
    el.append(live);
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'chapter-opening__continue';
    button.textContent = OPENING_TEXT.continue;
    button.style.fontSize = uiFont(1.0625);
    button.style.minHeight = HIT_CSS;
    button.style.minWidth = HIT_CSS;
    button.addEventListener('click', () => this.finish());
    // Continue stays at the bottom of the card while the words scroll under it, so the card can
    // open at its first word and a late calendar line cannot push the button out of sight.
    const actions = doc.createElement('div');
    actions.className = 'chapter-opening__actions';
    Object.assign(actions.style, {
      display: 'flex',
      flexDirection: 'column',
      position: 'sticky',
      bottom: '0',
      background: 'inherit',
      paddingTop: OUTLINE_ROOM,
      marginTop: `-${OUTLINE_ROOM}`,
      paddingBottom: EDGE,
    });
    el.style.paddingTop = EDGE;
    el.style.paddingBottom = '0';
    actions.append(button);
    el.append(actions);
    document.addEventListener('keydown', this.onKey);

    if (!opts.reducedMotion) {
      el.style.opacity = '0';
      el.style.transition = `opacity ${FADE_MS}ms ease-in`;
      const win = doc.defaultView;
      if (win) this.raf = win.requestAnimationFrame(() => (el.style.opacity = '1'));
      else el.style.opacity = '1';
    }

    parent.append(el);
    // Leave focus in an open dialog (pause menu, settings), as DialogueBox does.
    if (!otherModalOpen(doc, OWN_ROOT)) button.focus();
    this.element = el;
    this.button = button;
    this.setCalendar(opening.calendar);
  }

  /** Adds, updates or (with null) removes the cosmic calendar line; the date can arrive after the card shows. */
  setCalendar(date: string | null): void {
    if (date === null) {
      this.calendarEl?.remove();
      this.calendarEl = undefined;
      return;
    }
    if (!this.calendarEl) {
      const cal = document.createElement('p');
      cal.className = 'chapter-opening__calendar';
      cal.style.fontSize = uiFont(1.0625);
      this.liveEl.append(cal);
      this.calendarEl = cal;
    }
    this.calendarEl.textContent = OPENING_TEXT.calendar(date);
  }

  private finish(): void {
    if (this.done) return;
    this.done = true;
    this.opts.onContinue();
  }

  /** Removes the card and its listeners; safe to call twice. */
  destroy(): void {
    this.done = true;
    const active = document.activeElement;
    const ownsFocus = !active || active === document.body || this.element.contains(active);
    if (this.raf !== undefined) document.defaultView?.cancelAnimationFrame(this.raf);
    this.raf = undefined;
    document.removeEventListener('keydown', this.onKey);
    this.calendarEl = undefined;
    this.button.remove();
    this.element.remove();
    const prev = this.prevFocus;
    this.prevFocus = null;
    // Capture before removal: restore only if focus is still ours (inside the card) or lost to body.
    if (prev?.isConnected && ownsFocus) prev.focus();
  }
}
