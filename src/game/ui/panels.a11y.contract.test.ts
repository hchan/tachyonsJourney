import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { factBook } from '../../core/factBook';
import { toCalendar } from '../../core/cosmicCalendar';
import { parseLicences } from '../../core/licences';
import { CHAPTERS } from '../../story/chapters';
import { COSMIC_EVENTS } from '../../story/cosmicCalendar';
import { openCosmicCalendarPanel, type CosmicPanelEntry } from './CosmicCalendarPanel';
import { openCreditsPanel } from './CreditsPanel';
import { openDiscoveriesPanel } from './DiscoveriesPanel';
import { openFactBookPanel } from './FactBookPanel';
import { openWordBookPanel } from './WordBookPanel';
import { openChapterSelect } from './ChapterSelectPanel';
import { openExplorePanel } from './ExplorePanel';
import { openBonusGamesPanel } from './BonusGamesPanel';
import { openFriendsPanel } from './FriendsPanel';
import { openSettingsPanel } from './SettingsPanel';
import { openTagQuizPanel } from './TagQuizPanel';
import { openFeedbackPanel } from './FeedbackPanel';
import { openConfirm } from './ConfirmDialog';
import { mountPauseMenu } from './PauseMenu';
import { openRecapQuizPanel } from './RecapQuizPanel';
import { ChapterRecapCard } from './ChapterRecapCard';
import { EPILOGUE_CARDS_TEXT, EpilogueCards } from './EpilogueCards';
import { epilogueCards } from '../../story/epilogueCards';
import type { ChapterRecap } from '../../core/chapterRecap';
import type { ChapterChoice } from '../../core/chapterSelect';
import type { Settings } from '../../story/types';

/**
 * Accessibility contract for every `open*Panel(doc, host, opts)` dialog (docs/ACCESSIBILITY.md,
 * "DOM panel contract"). Uses the same kind of fake DOM as the per-panel tests.
 */

type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  value = '';
  htmlFor = '';
  isConnected = true;
  own = '';
  id = '';
  className = '';
  dataset: Record<string, string> = {};
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get ownerDocument(): FakeDoc {
    return this.doc;
  }
  get children(): FakeEl[] {
    return this.kids;
  }
  get textContent(): string {
    return this.own + this.kids.map((k) => k.textContent).join('');
  }
  set textContent(v: string) {
    this.own = v;
    this.kids = [];
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
    if (k === 'id') this.id = v;
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  append(...c: FakeEl[]): void {
    for (const k of c) this.appendChild(k);
  }
  replaceChildren(...c: FakeEl[]): void {
    this.kids = [];
    for (const k of c) this.appendChild(k);
  }
  removeAttribute(k: string): void {
    delete this.attrs[k];
  }
  contains(n: FakeEl): boolean {
    return this.all().includes(n);
  }
  remove(): void {
    if (!this.parent) return;
    this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
    this.isConnected = false;
  }
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  dispatch(t: string, e: object = {}): void {
    for (const f of [...(this.listeners.get(t) ?? [])])
      f({ preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
}

class FakeDoc extends FakeEl {
  activeElement: FakeEl | null = null;
  constructor() {
    super('#document', null as unknown as FakeDoc);
    this.doc = this;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

interface Handle {
  root: unknown;
  close(): void;
}
type Open = (doc: Document, host: HTMLElement, onClose: () => void) => Handle;

const calendarEntries: CosmicPanelEntry[] = COSMIC_EVENTS.map((e) => ({
  id: e.id,
  title: e.title,
  body: e.body,
  tag: e.tag,
  yearsAgo: e.yearsAgo,
  ...toCalendar(e.yearsAgo),
}));

const licenceRows = parseLicences(
  readFileSync(join(import.meta.dirname, '../../../public/assets/LICENSES.md'), 'utf8'),
);

/** A made-up panel: a dialog with an unnamed button. It must fail the contract. */
const brokenPanel: Open = (doc, host, onClose) => {
  const d = doc as unknown as FakeDoc;
  const previous = d.activeElement;
  const root = d.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Broken');
  const button = d.createElement('button');
  root.appendChild(button);
  (host as unknown as FakeEl).appendChild(root);
  button.focus();
  const close = (): void => {
    root.remove();
    onClose();
    previous?.focus();
  };
  d.addEventListener('keydown', (e) => {
    if ((e as { key: string }).key === 'Escape') close();
  });
  return { root, close };
};

const settings: Settings = {
  reducedMotion: false,
  textSize: 'normal',
  soundOn: true,
  musicOn: true,
  effectsOn: true,
  volume: 0.8,
  highContrast: false,
  plainFont: false,
};

const chapterChoices = [
  { id: 'a', title: 'Alpha', number: 1, state: 'play' },
  { id: 'b', title: 'Beta', number: 2, state: 'locked' },
  { id: 'c', title: 'Gamma', number: 3, state: 'coming-soon' },
] as unknown as readonly ChapterChoice[];

/** PauseMenu opens from its Menu button; the dialog root is the one it appends to the host. */
const openPauseMenu: Open = (doc, host, onClose) => {
  const h = host as unknown as FakeEl;
  const menu = mountPauseMenu(doc, host, {
    onPause() {},
    onResume: onClose,
    onOpenSettings() {},
    onOpenFactBook() {},
    onExitToTitle() {},
  });
  h.kids.find((k) => k.tag === 'button')?.dispatch('click');
  const root = h.kids.find((k) => k.attrs.role === 'dialog');
  return { root, close: () => menu.close({ resume: true }) };
};

const openConfirmDialog: Open = (doc, host, onClose) =>
  openConfirm(doc, host, {
    title: 'Go back?',
    body: 'Your place is saved.',
    yesLabel: 'Yes',
    noLabel: 'No',
    onYes() {},
    onNo: onClose,
  });

/*
 * EndingChoicePanel is left out on purpose: it is an inline labelled `region` of the ending scene
 * (a group of option buttons, no dialog role, no Escape key), not a modal dialog, like
 * ChapterRecapCard below. Its a11y is covered in EndingChoicePanel.test.ts.
 */

const REAL: Array<[string, Open]> = [
  [
    'Feedback',
    (doc, host, onClose) =>
      openFeedbackPanel(doc, host, {
        store: { getItem: () => null, setItem() {}, removeItem() {} },
        chapterId: 'a',
        stepIndex: 0,
        chapterIds: ['a', 'b'],
        onClose,
      }),
  ],
  ['ConfirmDialog', openConfirmDialog],
  [
    'Settings',
    (doc, host, onClose) =>
      openSettingsPanel(doc, host, { settings, osPrefersReduced: false, onChange() {}, onClose }),
  ],
  [
    'ChapterSelect',
    (doc, host, onClose) =>
      openChapterSelect(doc, host, { choices: chapterChoices, onPick() {}, onClose }),
  ],
  [
    'TagQuiz',
    (doc, host, onClose) =>
      openTagQuizPanel(doc, host, {
        questions: [
          { factId: 'a', title: 'Fact A', body: 'Body A', answer: 'established' },
          { factId: 'b', title: 'Fact B', body: 'Body B', answer: 'what-if' },
        ],
        onClose,
      }),
  ],
  ['Explore', (doc, host, onClose) => openExplorePanel(doc, host, { onClose })],
  [
    'BonusGames',
    (doc, host, onClose) =>
      openBonusGamesPanel(doc, host, {
        entries: [
          { id: 'a', mission: 'Game A', chapterNumber: 1, chapterTitle: 'Alpha', unlocked: true },
          { id: 'b', mission: 'Game B', chapterNumber: 2, chapterTitle: 'Beta', unlocked: false },
        ],
        onPlay() {},
        onClose,
      }),
  ],
  [
    'Friends',
    (doc, host, onClose) =>
      openFriendsPanel(doc, host, {
        entries: [{ id: 'tachyon', chapterNumber: 1, chapterTitle: 'Alpha' }, { id: 'tera' }],
        onClose,
      }),
  ],
  ['WordBook', (doc, host, onClose) => openWordBookPanel(doc, host, { onClose })],
  [
    'Discoveries',
    (doc, host, onClose) =>
      openDiscoveriesPanel(doc, host, {
        entries: [
          {
            id: 'a',
            year: 1800,
            who: 'William Herschel',
            clue: 'A warm thermometer.',
            learned: 'Hidden light exists.',
            tag: 'best-idea',
            linkedFacts: [],
          },
        ],
        onClose,
      }),
  ],
  [
    'FactBook',
    (doc, host, onClose) =>
      openFactBookPanel(doc, host, {
        groups: factBook(CHAPTERS, { completedChapters: [CHAPTERS[0]?.id as never] }),
        onClose,
        quizSeed: 1,
      }),
  ],
  [
    'CosmicCalendar',
    (doc, host, onClose) =>
      openCosmicCalendarPanel(doc, host, { entries: calendarEntries, onClose }),
  ],
  ['Credits', (doc, host, onClose) => openCreditsPanel(doc, host, { rows: licenceRows, onClose })],
  [
    'RecapQuiz',
    (doc, host, onClose) =>
      openRecapQuizPanel(doc, host, {
        groups: factBook(CHAPTERS, {
          completedChapters: [CHAPTERS[0]?.id as never, CHAPTERS[1]?.id as never],
        }),
        seed: 1,
        onClose,
      }),
  ],
];

/** Panels the docs table in docs/ACCESSIBILITY.md does not list yet (none: every panel is named). */
const UNDOCUMENTED = new Set<string>();

/** Panels that fail the contract today: name, opener, and the violation that must still be reported. */
const KNOWN_GAPS: Array<[string, Open, string]> = [];

/** A made-up region (no dialog role): the contract must reject it. */
const regionPanel: Open = (doc, host, onClose) => {
  const h = brokenPanel(doc, host, onClose);
  (h.root as FakeEl).setAttribute('role', 'region');
  return h;
};

/** A made-up toggle panel that closes on Escape but forgets to return focus. */
const noFocusReturnPanel: Open = (doc, host, onClose) => {
  const d = doc as unknown as FakeDoc;
  const root = d.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Forgetful');
  const button = d.createElement('button');
  button.textContent = 'Resume';
  root.appendChild(button);
  (host as unknown as FakeEl).appendChild(root);
  button.focus();
  const close = (): void => {
    root.remove();
    onClose();
  };
  d.addEventListener('keydown', (e) => {
    if ((e as { key: string }).key === 'Escape') close();
  });
  return { root, close };
};

function accessibleName(el: FakeEl, root: FakeEl): string {
  const label = el.attrs['aria-label']?.trim();
  if (label) return label;
  const ref = el.attrs['aria-labelledby'];
  if (ref) {
    const target = root.all().find((n) => n.attrs.id === ref);
    if (target) return target.textContent.trim();
  }
  return el.textContent.trim();
}

/** Returns a list of contract violations (empty means the panel passes). */
function checkContract(open: Open, opts: { escapeToggles?: boolean } = {}): string[] {
  const problems: string[] = [];
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.textContent = 'Open';
  opener.focus();
  const onClose = vi.fn();
  const h = open(doc as unknown as Document, host as unknown as HTMLElement, onClose);
  const root = h.root as FakeEl;

  if (root.attrs.role !== 'dialog' && root.attrs.role !== 'alertdialog')
    problems.push('root has no dialog role');
  if (!accessibleName(root, root)) problems.push('dialog has no label');

  // display:none buttons are out of the accessibility tree, so they need no name.
  for (const b of root.all().filter((n) => n.tag === 'button' && n.style.display !== 'none')) {
    if (!accessibleName(b, root)) problems.push('a button has no accessible name');
  }

  const start = doc.activeElement;
  if (!start || !root.all().includes(start)) problems.push('focus does not start inside the panel');

  // Tab wraps: pressing Tab stays inside the panel and returns to the start within a full cycle.
  let wrapped = false;
  for (let i = 0; i < 200 && start; i += 1) {
    doc.dispatch('keydown', { key: 'Tab' });
    const now = doc.activeElement;
    if (!now || !root.all().includes(now)) {
      problems.push('Tab left the panel');
      break;
    }
    if (now === start) {
      wrapped = true;
      break;
    }
  }
  if (start && !wrapped && !problems.includes('Tab left the panel')) {
    problems.push('Tab does not wrap around');
  }
  doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
  if (!doc.activeElement || !root.all().includes(doc.activeElement)) {
    problems.push('Shift+Tab left the panel');
  }

  // Escape that also opens the panel (PauseMenu) gets ONE press: a second would reopen it.
  doc.dispatch('keydown', { key: 'Escape' });
  if (!opts.escapeToggles) doc.dispatch('keydown', { key: 'Escape' });
  if (onClose.mock.calls.length !== 1) problems.push('Escape did not close exactly once');
  if (host.kids.includes(root)) problems.push('DOM not removed after Escape');
  if (doc.activeElement !== opener) problems.push('focus not returned to the opener');
  return problems;
}

/** Total listeners still attached to the document, across all event types. */
function listenerCount(doc: FakeDoc): number {
  return [...doc.listeners.values()].reduce((n, set) => n + set.size, 0);
}

/** Returns a list of leak violations: document listeners left behind after close (empty means none). */
function checkListenerLeak(open: Open): string[] {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const before = listenerCount(doc);
  const h = open(doc as unknown as Document, host as unknown as HTMLElement, () => {});
  h.close();
  return listenerCount(doc) === before ? [] : ['document listeners left after close'];
}

describe('DOM panel accessibility contract', () => {
  it('fails a made-up panel with an unnamed button', () => {
    const problems = checkContract(brokenPanel);
    expect(problems).toContain('a button has no accessible name');
  });

  it('rejects a root with role region', () => {
    expect(checkContract(regionPanel)).toContain('root has no dialog role');
  });

  it.each(REAL)('%s panel meets the contract', (_name, open) => {
    expect(checkContract(open)).toEqual([]);
  });

  it.each(REAL)('%s panel releases its document listeners after close', (_name, open) => {
    expect(checkListenerLeak(open)).toEqual([]);
  });

  it('a made-up panel that never removes its Escape listener is caught', () => {
    expect(checkListenerLeak(brokenPanel)).toContain('document listeners left after close');
  });

  it('PauseMenu (Escape toggles) meets the contract with one Escape', () => {
    expect(checkContract(openPauseMenu, { escapeToggles: true })).toEqual([]);
  });

  it('the toggle check fails when focus is not returned', () => {
    expect(checkContract(noFocusReturnPanel, { escapeToggles: true })).toContain(
      'focus not returned to the opener',
    );
  });

  it.each(KNOWN_GAPS)('%s panel still has its known gap', (_name, open, reason) => {
    expect(checkContract(open)).toContain(reason);
  });

  it('lists every panel in docs/ACCESSIBILITY.md', () => {
    const doc = readFileSync(join(import.meta.dirname, '../../../docs/ACCESSIBILITY.md'), 'utf8');
    for (const [name] of [...REAL, ...KNOWN_GAPS, ['PauseMenu']]) {
      if (!UNDOCUMENTED.has(name)) expect(doc).toContain(name);
    }
  });

  it('records no known gaps', () => {
    expect(KNOWN_GAPS.map(([n]) => n)).toEqual([]);
  });

  it('RecapQuiz really has facts to quiz on (the fixture is not empty)', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const h = openRecapQuizPanel(doc as unknown as Document, host as unknown as HTMLElement, {
      groups: factBook(CHAPTERS, {
        completedChapters: [CHAPTERS[0]?.id as never, CHAPTERS[1]?.id as never],
      }),
      seed: 1,
      onClose() {},
    });
    const buttons = (h.root as unknown as FakeEl).all().filter((n) => n.tag === 'button');
    expect(buttons.filter((b) => b.textContent.startsWith('Chapter ')).length).toBeGreaterThan(1);
    h.close();
  });

  /**
   * ChapterRecapCard is an inline card shown under the last fact card, not a dialog: it has no
   * dialog role, takes no focus, has no buttons and no Escape key, so the dialog items (role,
   * focus on open, Escape, focus return) do not apply. The contract here is the inline one:
   * a named region, focus left alone, no key handling, and removal on destroy.
   */
  describe('ChapterRecapCard (inline card, not a dialog)', () => {
    const recap = {
      heading: 'What you learned',
      items: [{ factId: 'f1', title: 'Fact one', tag: 'established' }],
    } as unknown as ChapterRecap;

    it('is a named region that leaves focus alone and cleans up', () => {
      const doc = new FakeDoc();
      const parent = doc.createElement('div');
      const opener = doc.createElement('button');
      opener.focus();
      const card = new ChapterRecapCard(parent as unknown as HTMLElement, recap);
      const el = card.element as unknown as FakeEl;
      const heading = el.all().find((n) => n.tag === 'h2');
      expect(el.attrs.role).not.toBe('dialog');
      expect(heading?.id).toBeTruthy();
      expect(el.attrs['aria-labelledby']).toBe(heading?.id);
      expect(heading?.textContent.trim()).not.toBe('');
      expect(el.all().filter((n) => n.tag === 'button')).toHaveLength(0);
      expect(doc.activeElement).toBe(opener);
      expect(parent.kids).toContain(el);
      card.destroy();
      card.destroy();
      expect(parent.kids).not.toContain(el);
      expect(doc.activeElement).toBe(opener);
    });
  });

  /** EpilogueCards is an inline collapsed details: a named group holding a list of labelled items. */
  describe('EpilogueCards (inline details, not a dialog)', () => {
    it('is a named group of labelled list items and cleans up', () => {
      const doc = new FakeDoc();
      const parent = doc.createElement('div');
      const opener = doc.createElement('button');
      opener.focus();
      const cards = epilogueCards('big-freeze', ['big-rip']);
      const panel = new EpilogueCards(parent as unknown as HTMLElement, cards);
      const el = panel.element as unknown as FakeEl;
      expect(el.attrs.role).not.toBe('dialog');
      expect(el.attrs['aria-label']?.trim()).toBeTruthy();
      const items = el.all().filter((n) => n.tag === 'li');
      expect(items).toHaveLength(cards.length);
      for (const li of items) expect(li.attrs['aria-label']?.trim()).toBeTruthy();
      expect(
        items.some((li) =>
          li.attrs['aria-label']?.endsWith(`, ${EPILOGUE_CARDS_TEXT.found.toLowerCase()}`),
        ),
      ).toBe(true);
      for (const li of items) {
        const id = li.attrs['aria-describedby'];
        expect(id).toBeTruthy();
        expect(el.all().filter((n) => (n as unknown as { id: string }).id === id)).toHaveLength(1);
      }
      expect(doc.activeElement).toBe(opener);
      panel.destroy();
      expect(parent.kids).not.toContain(el);
    });
  });
});
