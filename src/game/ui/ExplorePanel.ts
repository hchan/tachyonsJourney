import { canRecapQuiz } from '../../core/recapQuiz';
import type { FactBookChapter } from '../../core/factBook';
import type { ChapterId } from '../../story/types';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { CHAPTERS } from '../../story/chapters';
import { nextFocusIndex } from './focusCycle';

/**
 * "Explore the universe" hub (T-0464). DOM text only and no motion at all, so reduced motion
 * holds. Three buttons open the cosmic calendar, "How do we know?" and the Word book; a fourth opens the chapter recap quiz once two chapters are finished. Each
 * panel and its data is fetched with `import()` only when its button is clicked, so none of it
 * is in the entry chunk. While a panel is open the hub steps out of the page (and off the
 * keyboard) so there is only ever one modal dialog; closing the panel brings the hub back.
 */

export const EXPLORE_TEXT = {
  title: 'Explore the universe',
  intro: 'Pick something to explore. You can come back any time.',
  calendar: 'The cosmic calendar',
  calendarHint: 'The whole story of the universe squeezed into one year.',
  discoveries: 'How do we know?',
  discoveriesHint: 'The clues scientists found, from oldest to newest.',
  words: 'Word book',
  wordsHint: 'Science words in simple language.',
  recap: 'Chapter recap quiz',
  recapHint: 'Which chapter was that fact from?',
  bonus: 'Bonus games',
  bonusHint: 'Extra games you unlock as you finish chapters.',
  friends: 'Friends you have met',
  friendsHint: 'The characters you have met on the journey.',
  loading: 'Loading...',
  loadFailed: 'Could not open that. Please try again.',
  close: 'Close',
} as const;

/** Opens one sub panel. Built by a loader once its code and data have arrived. */
export type ExploreOpener = (
  doc: Document,
  host: HTMLElement,
  onClose: () => void,
) => { close(): void };

export interface ExploreLoaders {
  calendar(): Promise<ExploreOpener>;
  discoveries(): Promise<ExploreOpener>;
  words(): Promise<ExploreOpener>;
  recap(groups: readonly FactBookChapter[]): Promise<ExploreOpener>;
  bonus(completed: readonly ChapterId[], onPlay: (id: string) => void): Promise<ExploreOpener>;
  friends(completed: readonly ChapterId[]): Promise<ExploreOpener>;
}

/** The real loaders: each one imports its panel and data on demand. */
export const DEFAULT_LOADERS: ExploreLoaders = {
  async calendar() {
    const [panel, story, maths] = await Promise.all([
      import('./CosmicCalendarPanel'),
      import('../../story/cosmicCalendar'),
      import('../../core/cosmicCalendar'),
    ]);
    const entries = story.COSMIC_EVENTS.map((e) => ({
      id: e.id,
      title: e.title,
      body: e.body,
      tag: e.tag,
      yearsAgo: e.yearsAgo,
      ...maths.toCalendar(e.yearsAgo),
    }));
    const future = story.COSMIC_FUTURE[0];
    return (doc, host, onClose) =>
      panel.openCosmicCalendarPanel(doc, host, { entries, future, onClose });
  },
  async discoveries() {
    const [panel, story] = await Promise.all([
      import('./DiscoveriesPanel'),
      import('../../story/discoveries'),
    ]);
    const names = new Map(CHAPTERS.flatMap((c) => c.facts).map((f) => [f.id, f.title] as const));
    const entries = story.DISCOVERIES.map((d) => ({
      id: d.id,
      year: d.year,
      who: d.who,
      clue: d.clue,
      learned: d.learned,
      tag: d.tag,
      linkedFacts: d.factIds.flatMap((id) => names.get(id) ?? []),
    }));
    return (doc, host, onClose) => panel.openDiscoveriesPanel(doc, host, { entries, onClose });
  },
  async words() {
    const panel = await import('./WordBookPanel');
    return (doc, host, onClose) => panel.openWordBookPanel(doc, host, { onClose });
  },
  async recap(groups) {
    const panel = await import('./RecapQuizPanel');
    return (doc, host, onClose) =>
      panel.openRecapQuizPanel(doc, host, { groups, seed: Date.now() >>> 0, onClose });
  },
  async bonus(completed, onPlay) {
    const [panel, core] = await Promise.all([
      import('./BonusGamesPanel'),
      import('../../core/bonusGames'),
    ]);
    const entries = core.bonusGames(CHAPTERS, completed).map((g) => ({
      id: g.miniGameId,
      mission: g.mission,
      chapterNumber: g.chapterNumber,
      chapterTitle: g.chapterTitle,
      unlocked: g.unlocked,
    }));
    return (doc, host, onClose) =>
      panel.openBonusGamesPanel(doc, host, { entries, onPlay, onClose });
  },
  async friends(completed) {
    const [panel, core] = await Promise.all([
      import('./FriendsPanel'),
      import('../../core/friends'),
    ]);
    const entries = core.friendsMet({ completedChapters: completed }, CHAPTERS);
    return (doc, host, onClose) => panel.openFriendsPanel(doc, host, { entries, onClose });
  },
};

export interface ExplorePanelOptions {
  onClose(): void;
  /** Injected in tests; the real dynamic imports by default. */
  loaders?: ExploreLoaders;
  /** Finished chapters (from `factBook`). The recap quiz button shows only when there are enough. */
  recapGroups?: readonly FactBookChapter[];
  /** When set, the hub shows "Bonus games". Play closes the hub, then calls `onPlay(id)`. */
  bonus?: { completed: readonly ChapterId[]; onPlay(id: string): void };
  /** When set, the hub shows "Friends you have met", listing the cast of these finished chapters. */
  friendsCompleted?: readonly ChapterId[];
  /** Focused on close. Safari and Firefox do not focus a clicked button, so pass the opener. */
  returnFocus?: HTMLElement;
}

export interface ExplorePanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

let counter = 0;

export function openExplorePanel(
  doc: Document,
  host: HTMLElement,
  opts: ExplorePanelOptions,
): ExplorePanelHandle {
  const uid = ++counter;
  const loaders = opts.loaders ?? DEFAULT_LOADERS;
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  let busy = false;
  let sub: { close(): void } | null = null;
  const cleanups: Array<() => void> = [];
  let keyCleanup: (() => void) | null = null;

  const root = doc.createElement('div');
  const titleId = `explore-title-${uid}`;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', titleId);
  root.style.padding = '1rem';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', titleId);
  title.textContent = EXPLORE_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  // Focus lands on the content, not on a button.
  const content = doc.createElement('div');
  content.setAttribute('tabindex', '-1');
  const intro = doc.createElement('p');
  intro.textContent = EXPLORE_TEXT.intro;
  content.appendChild(intro);
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  content.appendChild(status);
  root.appendChild(content);

  const buttons: HTMLElement[] = [];
  const makeButton = (label: string, fontRem: number, fn: () => void): HTMLElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.minHeight = HIT_CSS;
    b.style.minWidth = HIT_CSS;
    b.style.fontSize = uiFont(fontRem);
    b.addEventListener('click', fn);
    cleanups.push(() => b.removeEventListener('click', fn));
    buttons.push(b);
    return b;
  };

  const restore = (): void => {
    sub = null;
    if (closed) return;
    host.appendChild(root);
    listenKeys();
    (content as Focusable).focus();
  };

  const choose = (load: () => Promise<ExploreOpener>): void => {
    if (busy || closed || sub) return;
    busy = true;
    status.textContent = EXPLORE_TEXT.loading;
    load().then(
      (opener) => {
        busy = false;
        if (closed) return;
        status.textContent = '';
        // Step aside first so the sub panel owns Escape and Tab.
        unlistenKeys();
        root.remove();
        try {
          sub = opener(doc, host, restore);
        } catch (error) {
          console.error('Explore panel could not open', error);
          sub = null;
          host.appendChild(root);
          listenKeys();
          status.textContent = EXPLORE_TEXT.loadFailed;
          (content as Focusable).focus();
        }
      },
      () => {
        busy = false;
        if (!closed) status.textContent = EXPLORE_TEXT.loadFailed;
      },
    );
  };

  const items: Array<[string, string, () => Promise<ExploreOpener>]> = [
    [EXPLORE_TEXT.calendar, EXPLORE_TEXT.calendarHint, () => loaders.calendar()],
    [EXPLORE_TEXT.discoveries, EXPLORE_TEXT.discoveriesHint, () => loaders.discoveries()],
    [EXPLORE_TEXT.words, EXPLORE_TEXT.wordsHint, () => loaders.words()],
  ];
  const recapGroups = opts.recapGroups;
  if (recapGroups && canRecapQuiz(recapGroups))
    items.push([EXPLORE_TEXT.recap, EXPLORE_TEXT.recapHint, () => loaders.recap(recapGroups)]);
  const bonus = opts.bonus;
  if (bonus)
    items.push([
      EXPLORE_TEXT.bonus,
      EXPLORE_TEXT.bonusHint,
      () =>
        loaders.bonus(bonus.completed, (id) => {
          close();
          bonus.onPlay(id);
        }),
    ]);
  const friendsCompleted = opts.friendsCompleted;
  if (friendsCompleted)
    items.push([
      EXPLORE_TEXT.friends,
      EXPLORE_TEXT.friendsHint,
      () => loaders.friends(friendsCompleted),
    ]);
  const list = doc.createElement('ul');
  for (const [label, hint, load] of items) {
    const li = doc.createElement('li');
    const b = makeButton(label, 1.2, () => choose(load));
    const p = doc.createElement('span');
    p.textContent = ` ${hint}`;
    li.appendChild(b);
    li.appendChild(p);
    list.appendChild(li);
  }
  content.appendChild(list);

  const closeButton = makeButton(EXPLORE_TEXT.close, 1.2, () => close());
  root.appendChild(closeButton);

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      e.stopPropagation();
      e.preventDefault();
      const order = [content, ...buttons] as Focusable[];
      const active = doc.activeElement as Focusable | null;
      // Focus outside the list enters at the first button, either direction.
      const next =
        active === null || !order.includes(active) ? 1 : nextFocusIndex(order, active, e.shiftKey);
      order[next]?.focus();
    }
  };
  function listenKeys(): void {
    unlistenKeys();
    doc.addEventListener('keydown', onKey);
    keyCleanup = () => doc.removeEventListener('keydown', onKey);
  }
  function unlistenKeys(): void {
    keyCleanup?.();
    keyCleanup = null;
  }

  // Takes the panel off the page without telling anyone.
  const remove = (): void => {
    unlistenKeys();
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
  };

  function close(): void {
    if (closed) return;
    closed = true;
    const s = sub;
    sub = null;
    s?.close();
    remove();
    opts.onClose();
    if (opts.returnFocus) opts.returnFocus.focus();
    else if (previous?.isConnected) previous.focus?.();
  }

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    listenKeys();
    host.appendChild(root);
    (content as Focusable).focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
