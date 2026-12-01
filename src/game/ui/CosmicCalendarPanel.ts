import { HIT_CSS } from '../../core/uiScale';
import type { FactTag } from '../../story/types';
import { tagHint, tagLabel } from './FactCardView';

/**
 * Cosmic calendar panel (T-0460). DOM only. It takes plain entries it defines itself, so the
 * caller maps the story data (src/story/cosmicCalendar.ts plus toCalendar) onto them.
 * Months list with event buttons; picking one opens a detail card (date, real age, tag in
 * words). A toggle zooms into 31 December, hour by hour. The panel has no animation or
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

export const COSMIC_PANEL_TEXT = {
  title: 'The cosmic calendar',
  intro:
    'Imagine the whole 13.8 billion years of the universe squeezed into one year. Pick an event to read about it.',
  zoomOn: 'Zoom into 31 December',
  zoomOff: 'Back to the whole year',
  zoomIntro: 'The last day of the year, hour by hour.',
  emptyMonth: 'Nothing on our list this month.',
  emptyHour: 'Nothing on our list this hour.',
  dateLabel: 'On the calendar',
  ageLabel: 'Real age',
  close: 'Close',
} as const;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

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
  let zoomed = false;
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

  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.textContent = COSMIC_PANEL_TEXT.zoomOn;
  sized(toggle);
  root.appendChild(toggle);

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
    date.textContent = `${COSMIC_PANEL_TEXT.dateLabel}: ${formatDate(entry, zoomed || (entry.month === 12 && entry.day === 31))}`;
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

  const eventButton = (entry: CosmicPanelEntry, parent: HTMLElement): void => {
    const li = doc.createElement('li');
    const b = doc.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.textContent = `${entry.title} (${formatDate(entry, zoomed)})`;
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

    if (zoomed) {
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
    }
  };

  const focusables = (): HTMLElement[] => {
    const ring: HTMLElement[] = [toggle];
    for (const b of eventButtons) {
      ring.push(b);
      // The open card follows its own button.
      if (card && b === selectedBtn) ring.push(card);
    }
    ring.push(closeBtn);
    return ring;
  };

  const close = (): void => {
    if (closed) return;
    closed = true;
    for (const c of listCleanups) c();
    listCleanups = [];
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
    opts.onClose();
    if (previous?.isConnected) previous.focus?.();
  };

  listenTo(cleanups, toggle, 'click', () => {
    zoomed = !zoomed;
    toggle.setAttribute('aria-pressed', String(zoomed));
    toggle.textContent = zoomed ? COSMIC_PANEL_TEXT.zoomOff : COSMIC_PANEL_TEXT.zoomOn;
    drawList();
  });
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
      const at = ring.indexOf(doc.activeElement as HTMLElement);
      const next = e.shiftKey ? (at <= 0 ? ring.length - 1 : at - 1) : (at + 1) % ring.length;
      (ring[next] as Focusable).focus();
    }
  });

  host.appendChild(root);
  drawList();
  ((eventButtons[0] ?? toggle) as Focusable).focus();
  return { root, close };
}
