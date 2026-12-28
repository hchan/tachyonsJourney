import { MONTH_NAMES, UNIVERSE_AGE_YEARS } from '../../core/cosmicCalendar';
import { HIT_CSS } from '../../core/uiScale';
import type { FactTag } from '../../story/types';
import { tagHint, tagLabel } from './FactCardView';
import { nextFocusIndex } from './focusCycle';

/**
 * Cosmic calendar panel (T-0460). DOM only. It takes plain entries it defines itself, so the
 * caller maps the story data (src/story/cosmicCalendar.ts plus toCalendar) onto them.
 * Months list with event buttons; picking one opens a detail card (date, real age, tag in
 * words). Two step buttons zoom into 31 December (hour by hour) and then into its last minute
 * (second by second, in rows of 10); a Back step goes up one level. The panel has no animation or
 * transition at all, so reduced motion (system or in-game) is always honoured.
 */

export interface CosmicPanelEntry {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly tag: FactTag;
  /** Years before today (rounded, as in the data). */
  readonly yearsAgo: number;
  /** 1 to 12. */
  readonly month: number;
  /** 1 to 31. */
  readonly day: number;
  readonly hh: number;
  readonly mm: number;
  readonly ss: number;
}

/** A card that is not a date on the calendar (T-0647). Shown last, at the year level only. */
export interface CosmicPanelFuture {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly tag: FactTag;
}

export const COSMIC_PANEL_TEXT = {
  futureMark: 'A best idea about the future',
  title: 'The cosmic calendar',
  intro:
    'Imagine the whole 13.8 billion years of the universe squeezed into one year. Pick an event to read about it.',
  zoomOn: 'Zoom into 31 December',
  zoomMinute: 'Zoom into the last minute',
  backToYear: 'Back to the whole year',
  backToDay: 'Back to the last day',
  zoomIntro: 'The last day of the year, hour by hour.',
  minuteIntro: (yearsPerSecond: number): string =>
    `The last minute of the year, second by second. Every second here is about ${yearsPerSecond.toLocaleString('en-US')} years.`,
  emptyRow: 'Nothing on our list in these seconds.',
  emptyMonth: 'Nothing on our list this month.',
  emptyHour: 'Nothing on our list this hour.',
  dateLabel: 'On the calendar',
  ageLabel: 'Real age',
  close: 'Close',
} as const;

/** Real years that fit in one calendar second, rounded to the nearest 10. */
export const YEARS_PER_SECOND = Math.round(UNIVERSE_AGE_YEARS / (365 * 86_400) / 10) * 10;

const pad = (n: number): string => String(n).padStart(2, '0');

function trim(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/** "about 4.6 billion years ago", "about 300,000 years ago", "right now". */
export function formatAge(yearsAgo: number): string {
  if (yearsAgo <= 0) return 'right now';
  if (yearsAgo >= 1e9) return `about ${trim(yearsAgo / 1e9)} billion years ago`;
  if (yearsAgo >= 1e6) return `about ${trim(yearsAgo / 1e6)} million years ago`;
  return `about ${Math.round(yearsAgo).toLocaleString('en-US')} years ago`;
}

/** "2 September" or, with the time, "31 December, 23:48:12". */
export function formatDate(e: CosmicPanelEntry, withTime: boolean): string {
  const base = `${e.day} ${MONTH_NAMES[e.month - 1] ?? ''}`;
  return withTime ? `${base}, ${pad(e.hh)}:${pad(e.mm)}:${pad(e.ss)}` : base;
}

export interface CosmicCalendarPanelOptions {
  entries: readonly CosmicPanelEntry[];
  /** Optional "what comes next" card, listed after the months at the year level only. */
  future?: CosmicPanelFuture;
  onClose(): void;
}

export interface CosmicCalendarPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

let panelCount = 0;

export function openCosmicCalendarPanel(
  doc: Document,
  host: HTMLElement,
  opts: CosmicCalendarPanelOptions,
): CosmicCalendarPanelHandle {
  panelCount += 1;
  const titleId = `cosmic-calendar-title-${panelCount}`;
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  let level: 0 | 1 | 2 = 0;
  const cleanups: Array<() => void> = [];
  // Listeners of the list, dropped and re-made each time the list is drawn.
  let listCleanups: Array<() => void> = [];
  let eventButtons: HTMLElement[] = [];

  type Target = {
    addEventListener: (t: string, f: never) => void;
    removeEventListener: (t: string, f: never) => void;
  };
  const listenTo = (
    store: Array<() => void>,
    target: Target,
    type: string,
    fn: (e: never) => void,
  ): void => {
    target.addEventListener(type, fn as never);
    store.push(() => target.removeEventListener(type, fn as never));
  };

  const sized = (b: HTMLElement): void => {
    b.style.minHeight = HIT_CSS;
    b.style.minWidth = HIT_CSS;
  };

  const root = doc.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', titleId);
  root.style.padding = '1rem';
  root.style.overflowY = 'auto';

  const title = doc.createElement('h2');
  title.setAttribute('id', titleId);
  title.textContent = COSMIC_PANEL_TEXT.title;
  root.appendChild(title);

  const intro = doc.createElement('p');
  intro.textContent = COSMIC_PANEL_TEXT.intro;
  root.appendChild(intro);

  const zoomBtn = doc.createElement('button');
  zoomBtn.type = 'button';
  zoomBtn.textContent = COSMIC_PANEL_TEXT.zoomOn;
  sized(zoomBtn);
  root.appendChild(zoomBtn);

  const backBtn = doc.createElement('button');
  backBtn.type = 'button';
  backBtn.textContent = COSMIC_PANEL_TEXT.backToYear;
  sized(backBtn);
  root.appendChild(backBtn);

  const listBox = doc.createElement('div');
  root.appendChild(listBox);

  // No aria-live: focus moves to the card, which announces it.
  const detailBox = doc.createElement('div');
  root.appendChild(detailBox);

  const closeBtn = doc.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = COSMIC_PANEL_TEXT.close;
  sized(closeBtn);
  root.appendChild(closeBtn);

  let card: HTMLElement | null = null;
  let selectedBtn: HTMLElement | null = null;

  const clearDetail = (): void => {
    card?.remove();
    card = null;
    selectedBtn?.setAttribute('aria-expanded', 'false');
    selectedBtn = null;
  };

  const showDetail = (entry: CosmicPanelEntry, btn: HTMLElement): void => {
    clearDetail();
    const c = doc.createElement('div');
    c.setAttribute('role', 'region');
    c.setAttribute('aria-label', entry.title);
    c.setAttribute('tabindex', '-1');
    const h = doc.createElement('h3');
    h.textContent = entry.title;
    c.appendChild(h);
    const date = doc.createElement('p');
    date.textContent = `${COSMIC_PANEL_TEXT.dateLabel}: ${formatDate(entry, level > 0 || (entry.month === 12 && entry.day === 31))}`;
    c.appendChild(date);
    const age = doc.createElement('p');
    age.textContent = `${COSMIC_PANEL_TEXT.ageLabel}: ${formatAge(entry.yearsAgo)}`;
    c.appendChild(age);
    const body = doc.createElement('p');
    body.textContent = entry.body;
    c.appendChild(body);
    // The tag is words, never colour only.
    const tag = doc.createElement('p');
    tag.textContent = `${tagLabel(entry.tag)}. ${tagHint(entry.tag)}`;
    c.appendChild(tag);
    detailBox.appendChild(c);
    card = c;
    selectedBtn = btn;
    btn.setAttribute('aria-expanded', 'true');
    (c as Focusable).focus();
  };

  const showFuture = (f: CosmicPanelFuture, btn: HTMLElement): void => {
    clearDetail();
    const c = doc.createElement('div');
    c.setAttribute('role', 'region');
    c.setAttribute('aria-label', f.title);
    c.setAttribute('tabindex', '-1');
    const h = doc.createElement('h3');
    h.textContent = f.title;
    c.appendChild(h);
    const mark = doc.createElement('p');
    mark.textContent = COSMIC_PANEL_TEXT.futureMark;
    c.appendChild(mark);
    const body = doc.createElement('p');
    body.textContent = f.body;
    c.appendChild(body);
    const tag = doc.createElement('p');
    tag.textContent = `${tagLabel(f.tag)}. ${tagHint(f.tag)}`;
    c.appendChild(tag);
    detailBox.appendChild(c);
    card = c;
    selectedBtn = btn;
    btn.setAttribute('aria-expanded', 'true');
    (c as Focusable).focus();
  };

  const eventButton = (entry: CosmicPanelEntry, parent: HTMLElement): void => {
    const li = doc.createElement('li');
    // Without this, neighbouring buttons touch. It folds into the list's own bottom margin.
    li.style.marginBottom = '0.5rem';
    const b = doc.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.textContent = `${entry.title} (${formatDate(entry, level > 0)})`;
    sized(b);
    listenTo(listCleanups, b, 'click', () => showDetail(entry, b));
    li.appendChild(b);
    parent.appendChild(li);
    eventButtons.push(b);
  };

  const drawList = (): void => {
    for (const c of listCleanups) c();
    listCleanups = [];
    eventButtons = [];
    clearDetail();
    // The list node is kept (so its place in the page order stays); only its children are redrawn.
    for (const k of [...listBox.children]) k.remove();

    if (level === 2) {
      const p = doc.createElement('p');
      p.textContent = COSMIC_PANEL_TEXT.minuteIntro(YEARS_PER_SECOND);
      listBox.appendChild(p);
      const last = opts.entries.filter(
        (e) => e.month === 12 && e.day === 31 && e.hh === 23 && e.mm === 59,
      );
      for (let from = 0; from < 60; from += 10) {
        const h = doc.createElement('h3');
        h.textContent = `23:59:${pad(from)} to 23:59:${pad(from + 9)}`;
        listBox.appendChild(h);
        const ul = doc.createElement('ul');
        const here = last.filter((e) => e.ss >= from && e.ss < from + 10);
        if (here.length === 0) {
          const li = doc.createElement('li');
          li.textContent = COSMIC_PANEL_TEXT.emptyRow;
          ul.appendChild(li);
        }
        for (const e of here) eventButton(e, ul);
        listBox.appendChild(ul);
      }
    } else if (level === 1) {
      const p = doc.createElement('p');
      p.textContent = COSMIC_PANEL_TEXT.zoomIntro;
      listBox.appendChild(p);
      const day = opts.entries.filter((e) => e.month === 12 && e.day === 31);
      for (let hour = 0; hour < 24; hour += 1) {
        const h = doc.createElement('h3');
        h.textContent = `${pad(hour)}:00`;
        listBox.appendChild(h);
        const ul = doc.createElement('ul');
        const here = day.filter((e) => e.hh === hour);
        if (here.length === 0) {
          const li = doc.createElement('li');
          li.textContent = COSMIC_PANEL_TEXT.emptyHour;
          ul.appendChild(li);
        }
        for (const e of here) eventButton(e, ul);
        listBox.appendChild(ul);
      }
    } else {
      MONTH_NAMES.forEach((name, i) => {
        const h = doc.createElement('h3');
        h.textContent = name;
        listBox.appendChild(h);
        const ul = doc.createElement('ul');
        const here = opts.entries.filter((e) => e.month === i + 1);
        if (here.length === 0) {
          const li = doc.createElement('li');
          li.textContent = COSMIC_PANEL_TEXT.emptyMonth;
          ul.appendChild(li);
        }
        for (const e of here) eventButton(e, ul);
        listBox.appendChild(ul);
      });
      const future = opts.future;
      if (future) {
        const h = doc.createElement('h3');
        h.textContent = COSMIC_PANEL_TEXT.futureMark;
        listBox.appendChild(h);
        const ul = doc.createElement('ul');
        const li = doc.createElement('li');
        const b = doc.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-expanded', 'false');
        b.textContent = future.title;
        sized(b);
        listenTo(listCleanups, b, 'click', () => showFuture(future, b));
        li.appendChild(b);
        ul.appendChild(li);
        listBox.appendChild(ul);
        eventButtons.push(b);
      }
    }
  };

  const focusables = (): HTMLElement[] => {
    const ring: HTMLElement[] = [];
    if (level < 2) ring.push(zoomBtn);
    if (level > 0) ring.push(backBtn);
    for (const b of eventButtons) {
      ring.push(b);
      // The open card follows its own button.
      if (card && b === selectedBtn) ring.push(card);
    }
    ring.push(closeBtn);
    return ring;
  };

  // Takes the panel off the page without telling anyone.
  const remove = (): void => {
    for (const c of listCleanups) c();
    listCleanups = [];
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
  };

  const close = (): void => {
    if (closed) return;
    closed = true;
    remove();
    opts.onClose();
    if (previous?.isConnected) previous.focus?.();
  };

  const setShown = (b: HTMLElement, shown: boolean): void => {
    if (shown) b.removeAttribute('hidden');
    else b.setAttribute('hidden', '');
  };
  const setLevel = (next: 0 | 1 | 2, focusOn: HTMLElement): void => {
    level = next;
    zoomBtn.textContent = level === 0 ? COSMIC_PANEL_TEXT.zoomOn : COSMIC_PANEL_TEXT.zoomMinute;
    backBtn.textContent = level === 2 ? COSMIC_PANEL_TEXT.backToDay : COSMIC_PANEL_TEXT.backToYear;
    // A hidden button must not keep focus or stay reachable.
    setShown(zoomBtn, level < 2);
    setShown(backBtn, level > 0);
    drawList();
    focusOn.focus();
  };
  listenTo(cleanups, zoomBtn, 'click', () =>
    setLevel(level === 0 ? 1 : 2, level === 0 ? zoomBtn : backBtn),
  );
  listenTo(cleanups, backBtn, 'click', () => setLevel(level === 2 ? 1 : 0, zoomBtn));
  listenTo(cleanups, closeBtn, 'click', close);
  listenTo(cleanups, doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Keep Tab inside the dialog: cycle through the controls in page order.
      e.stopPropagation();
      e.preventDefault();
      const ring = focusables();
      const next = nextFocusIndex(ring, doc.activeElement as HTMLElement | null, e.shiftKey);
      (ring[next] as Focusable).focus();
    }
  });

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    host.appendChild(root);
    setShown(backBtn, false);
    drawList();
    ((eventButtons[0] ?? zoomBtn) as Focusable).focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
