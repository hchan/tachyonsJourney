import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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
import { openExplorePanel } from './ExplorePanel';
import { openBonusGamesPanel } from './BonusGamesPanel';
import { openFriendsPanel } from './FriendsPanel';
import { openChapterSelect } from './ChapterSelectPanel';
import { openSettingsPanel } from './SettingsPanel';
import { openTagQuizPanel } from './TagQuizPanel';
import { openFeedbackPanel } from './FeedbackPanel';
import { openConfirm } from './ConfirmDialog';
import { openRecapQuizPanel } from './RecapQuizPanel';
import type { ChapterChoice } from '../../core/chapterSelect';
import type { Settings } from '../../story/types';

/**
 * Teardown contract: open and close each dialog twice. Afterwards no panel nodes remain, the
 * document and window listener counts balance, and key handlers no longer fire.
 * Same kind of fake DOM as panels.a11y.contract.test.ts.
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
  adds = 0;
  removes = 0;
  addEventListener(t: string, f: Fn): void {
    this.adds += 1;
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.removes += 1;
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
  defaultView = new FakeEl('#window', null as unknown as FakeDoc);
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
] as unknown as readonly ChapterChoice[];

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

const PANELS: Array<[string, Open]> = [
  [
    'ConfirmDialog',
    (doc, host, onClose) =>
      openConfirm(doc, host, {
        title: 'Go back?',
        body: 'Your place is saved.',
        yesLabel: 'Yes',
        noLabel: 'No',
        onYes() {},
        onNo: onClose,
      }),
  ],
  [
    'Settings',
    (doc, host, onClose) =>
      openSettingsPanel(doc, host, { settings, osPrefersReduced: false, onChange() {}, onClose }),
  ],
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
  [
    'ChapterSelect',
    (doc, host, onClose) =>
      openChapterSelect(doc, host, { choices: chapterChoices, onPick() {}, onClose }),
  ],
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
];

/** A made-up panel that leaves a node and an Escape listener behind after close. */
const leakyPanel: Open = (doc, host, onClose) => {
  const d = doc as unknown as FakeDoc;
  const root = d.createElement('div');
  root.setAttribute('role', 'dialog');
  const stray = d.createElement('div');
  (host as unknown as FakeEl).appendChild(root);
  (host as unknown as FakeEl).appendChild(stray);
  d.addEventListener('keydown', (e) => {
    if ((e as { key: string }).key === 'Escape') onClose();
  });
  return {
    root,
    close() {
      root.remove();
      onClose();
    },
  };
};

const netListeners = (el: FakeEl): number =>
  [...el.listeners.values()].reduce((n, s) => n + s.size, 0);

/** Returns the leaks found after two open/close cycles (empty means clean). */
function checkTeardown(open: Open): string[] {
  const problems: string[] = [];
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const win = doc.defaultView;
  const before = { doc: netListeners(doc), win: netListeners(win) };
  const onClose = vi.fn();
  for (let cycle = 0; cycle < 2; cycle += 1) {
    const h = open(doc as unknown as Document, host as unknown as HTMLElement, onClose);
    if (host.kids.length === 0) problems.push('open added no nodes to the host');
    h.close();
  }
  if (host.kids.length > 0) problems.push(`${host.kids.length} panel node(s) left in the host`);
  if (netListeners(doc) !== before.doc)
    problems.push(`document listeners unbalanced (${doc.adds} added, ${doc.removes} removed)`);
  if (netListeners(win) !== before.win)
    problems.push(`window listeners unbalanced (${win.adds} added, ${win.removes} removed)`);
  const closes = onClose.mock.calls.length;
  for (const key of ['Escape', 'Enter', 'Tab']) doc.dispatch('keydown', { key });
  if (onClose.mock.calls.length !== closes) problems.push('a key handler still fires after close');
  if (host.kids.length > 0 && !problems.some((p) => p.includes('node(s)')))
    problems.push('a key handler reopened a panel node');
  return problems;
}

describe('DOM panel teardown contract', () => {
  it('catches a made-up panel that leaks a node and a key handler', () => {
    const problems = checkTeardown(leakyPanel);
    expect(problems).toContain('2 panel node(s) left in the host');
    expect(problems).toContain('a key handler still fires after close');
    expect(problems.some((p) => p.startsWith('document listeners unbalanced'))).toBe(true);
  });

  it.each(PANELS)('%s leaves nothing behind after two open/close cycles', (name, open) => {
    expect(checkTeardown(open), `${name} leaks`).toEqual([]);
  });
});
