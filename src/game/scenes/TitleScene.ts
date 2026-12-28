import Phaser from 'phaser';
import { chapterSelectUnlocked, type ChapterChoice } from '../../core/chapterSelect';
import { factBook, type FactBookChapter } from '../../core/factBook';
import { hasProgress, loadSave, type StorageLike } from '../../core/save';
import { CHAPTERS } from '../../story/chapters';
import type { ChapterId, SaveState, Settings } from '../../story/types';
import { mulberry32 } from '../../core/rng';
import { resolveReducedMotion } from '../../core/settings';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { getThreeHost, type ThreeHost } from '../../three/ThreeHost';
import {
  PlanetStage,
  type PageBox,
  type SkyRoom,
  type WordsBox,
} from '../../three/stages/PlanetStage';
import type { TitleSceneData } from '../Director';
import type { ChapterSelectOptions } from '../ui/ChapterSelectPanel';
import type { openFactBookPanel } from '../ui/FactBookPanel';
import { openConfirm } from '../ui/ConfirmDialog';
import { displayFontCss } from '../ui/fonts';
import { shieldDialogs } from '../ui/modalOpen';
import { CAPTION_CLEAR } from '../ui/SoundCaption';
import { watchOsReducedMotion } from '../ui/applySettings';
import type { SettingsPanelOptions } from '../ui/SettingsPanel';
import { findUiRoot } from '../ui/uiRoot';
import { SceneKey } from './keys';
import { CONTEXT_LOSS_FALLBACK_MS, starFallbackFade } from './storyStage';
import {
  REDUCED_MOTION_REGISTRY_KEY,
  osPrefersReducedMotion,
  readReducedMotion,
} from '../reducedMotionRead';
import { webgl2Available } from '../webgl2Available';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../core/design';

/** Registry key where the main session stores the Director (wiring is not done here). */
export const DIRECTOR_REGISTRY_KEY = 'director';
/** Re-export of the shared registry key for the reduced-motion boolean (defined in reducedMotionRead.ts). */
export { REDUCED_MOTION_REGISTRY_KEY };
const REDUCED_MOTION_CHANGE_EVENT = `changedata-${REDUCED_MOTION_REGISTRY_KEY}`;

export const TITLE_TEXT = "Tachyon's Journey";
export const PULSE_PERIOD_MS = 3000;
/** Smallest pulse scale. Heading is 80px, so 0.7 keeps it at 56px or more (readable). */
export const PULSE_MIN = 0.7;
export const TITLE_FONT_PX = 80;
export const PULSE_MAX = 1;
export const STAR_COUNT = 120;
/** The page colour in `index.html`, behind the plain star field. High contrast keeps black. */
const PAGE_COLOUR = 0x0b0e2a;
/** Shown on the title screen until the playtest and the release decision have happened. */
export const PREVIEW_LABEL_TEXT = 'Early preview';

/**
 * Title scale from elapsed time: PULSE_MIN -> PULSE_MAX -> PULSE_MIN over one period,
 * eased with a cosine. Pure and time based. Reduced motion holds full size.
 */
export function titleScale(
  elapsedMs: number,
  reducedMotion = false,
  periodMs = PULSE_PERIOD_MS,
): number {
  if (reducedMotion) return PULSE_MAX;
  const phase = (((elapsedMs % periodMs) + periodMs) % periodMs) / periodMs;
  const wave = (1 - Math.cos(phase * 2 * Math.PI)) / 2; // 0 -> 1 -> 0
  return PULSE_MIN + (PULSE_MAX - PULSE_MIN) * wave;
}

/** Star positions (0..1) for the no-WebGL fallback backdrop. Same seed, same sky. */
export function starField(count: number, seed = 22): { x: number; y: number; r: number }[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => ({ x: rng(), y: rng(), r: 0.5 + rng() * 1.5 }));
}

/** Whether the saved game has progress. Never throws (blocked storage counts as none). */
export function canContinue(storage: StorageLike | undefined): boolean {
  if (!storage) return false;
  try {
    return hasProgress(loadSave(storage));
  } catch {
    return false;
  }
}

function safeLoad(storage: StorageLike): SaveState | undefined {
  try {
    return loadSave(storage);
  } catch {
    return undefined;
  }
}

export interface TitleHandlers {
  readonly showContinue: boolean;
  /** Full Continue label naming the saved chapter; absent keeps the bare "Continue". */
  readonly continueLabel?: string;
  readonly showChapters?: boolean;
  readonly showErase?: boolean;
  readonly onNewGame: () => void;
  readonly onContinue: () => void;
  readonly onChapters?: () => void;
  readonly onFactBook?: () => void;
  readonly onExplore?: () => void;
  readonly onTrailer?: () => void;
  readonly onSettings?: () => void;
  readonly onCredits?: () => void;
  readonly onErase?: () => void;
}

export interface TitleDom {
  readonly root: HTMLElement;
  readonly heading: HTMLElement;
  /** Early-preview note under the heading (DOM text, scales with the text-size setting). */
  readonly preview: HTMLElement;
  /** Role `status` line for the erase failure message. */
  readonly status: HTMLElement;
  newButton: HTMLButtonElement;
  continueButton: HTMLButtonElement | null;
  /** Buttons in display order. */
  buttons: HTMLButtonElement[];
  /** Replaces the button list (for example after an erase) and drops the old listeners. */
  render(handlers: TitleHandlers): void;
  /** Removes every button listener. */
  dispose(): void;
}

/**
 * One column of buttons where it fits; otherwise centred rows that wrap, which need less height and
 * are never wider than the screen. The column needs a 763px tall 16:9 picture, and the picture is
 * as tall as the smaller of the window height and 9/16 of its width (1356px wide for 763px tall).
 */
export const TITLE_BUTTONS_CSS =
  '[data-title-buttons]{flex-direction:column}' +
  '@media (max-height:762px), (max-width:1355px){[data-title-buttons]{flex-direction:row}}';

/**
 * Above normal text the content can reach the fixed Privacy link (bottom right, `index.html`), so
 * the section's scrolling area ends above it. A see-through border does that and keeps the section's
 * own background. Its width is the link (44px or its line, plus the 8px offset) less whatever black
 * band the 16:9 picture already leaves under itself, so a taller window loses nothing.
 */
export const TITLE_LINK_CLEAR_CSS =
  'html[data-text-size]:not([data-text-size="normal"]) section[aria-label="Title"]' +
  '{border-bottom:max(0px, max(44px, 1.1rem * var(--ui-scale,1) + 4px) + 8px' +
  ' - max(0px, (100vh - 56.25vw) / 2)) solid transparent}';

/** Between the title's rows. */
const TITLE_GAP = '1.5rem';
const SHORT_WINDOW_GAP = '0.5rem';
const TITLE_SECTION = '.ui-root > section[aria-label="Title"]';
const TITLE_SOUND_CAPTION = '.ui-root:has(> section[aria-label="Title"]) > .sound-caption';
const AT_NORMAL_TEXT = 'html[data-text-size="normal"] ';

/**
 * Sound captions over the title (T-1991): the caption is lifted above the section (10), under the
 * dialogs (20). The section's scroll box starts below the caption's line, with or without words in
 * it, so no button jumps when a caption comes and nothing scrolls under one. Two spacers keep the
 * column centred in the whole picture while there is room to spare.
 * In a short window the line would push the focused button below the bottom edge: the rows are drawn
 * closer there to win the height back.
 * One column of buttons at normal text (the other side of TITLE_BUTTONS_CSS) needs the whole
 * height, so there no line is left and the caption takes the empty top-left corner, narrow enough
 * to stop before the heading. `not (... or ...)` leaves no size between the two: a zoomed window
 * can be a fraction of a pixel past 762 or 1355.
 */
export const TITLE_CAPTION_CSS =
  `${TITLE_SOUND_CAPTION}{z-index:11 !important}` +
  `${TITLE_SECTION}{border-top:${CAPTION_CLEAR} solid transparent}` +
  `${TITLE_SECTION}::before{content:"";flex:1 1 0px;margin-bottom:-${TITLE_GAP}}` +
  `${TITLE_SECTION}::after{content:"";flex:1 1 ${CAPTION_CLEAR};margin-top:-${TITLE_GAP}}` +
  '@media not ((max-height:762px) or (max-width:1355px)){' +
  `${AT_NORMAL_TEXT}${TITLE_SECTION}{border-top:0}` +
  `${AT_NORMAL_TEXT}${TITLE_SECTION}::before,${AT_NORMAL_TEXT}${TITLE_SECTION}::after{content:none}` +
  `${AT_NORMAL_TEXT}${TITLE_SOUND_CAPTION}` +
  '{left:max(0.75rem, env(safe-area-inset-left)) !important;transform:none !important;' +
  'max-width:calc(18% - 1.5rem) !important}}' +
  '@media (max-height:450px), (max-width:800px){' +
  `${TITLE_SECTION}{gap:${SHORT_WINDOW_GAP} !important}` +
  `${TITLE_SECTION}::before{margin-bottom:-${SHORT_WINDOW_GAP}}` +
  `${TITLE_SECTION}::after{margin-top:-${SHORT_WINDOW_GAP}}}`;

/** Above normal text in a short window, and in one too small for the name's two lines. */
const ABOVE_NORMAL = 'html[data-text-size]:not([data-text-size="normal"]) ';
const HUGE_OR_MAX = 'html:is([data-text-size="huge"],[data-text-size="max"]) ';

/** Closer rows, a name with no spare line height and flatter buttons, for the text sizes in `at`. */
const closer = (at: string, padding: string, lineHeight: number): string =>
  `${at}${TITLE_SECTION}{gap:4px !important}` +
  `${at}${TITLE_SECTION}::before{margin-bottom:-4px}` +
  `${at}${TITLE_SECTION}::after{margin-top:-4px}` +
  `${at}${TITLE_SECTION}>h1{line-height:1}` +
  `${at}${TITLE_SECTION} [data-title-buttons]>button` +
  `{padding:${padding} !important;line-height:${lineHeight}}`;

/**
 * The name and the whole focused button on the screen as the title opens (T-2022). Normal text
 * fits as it is. At larger text a full-width button in a short window stops short of the edges, so
 * its focus ring is not cut off at the sides. Huge and largest text also need closer rows there,
 * and a name that stays on one line, in the plain font too. In a tiny window any larger text takes
 * the name on one line, sized to the picture (9% of its width) and never under the buttons' text;
 * and where height is shortest, "Early preview" leaves the column for the bottom left corner, level
 * with the Privacy link, at huge and largest text.
 */
export const TITLE_FIT_CSS =
  '@media (max-height:450px), (max-width:800px){' +
  `${ABOVE_NORMAL}${TITLE_SECTION} [data-title-buttons]>button` +
  '{max-width:calc(100% - 10px) !important}' +
  `${HUGE_OR_MAX}${TITLE_SECTION}>h1{font-size:min(calc(80px * var(--ui-scale,1)),` +
  ' calc(var(--stage-w, 100vw) * 0.09)) !important}' +
  `${closer(HUGE_OR_MAX, '0.25rem 0.8rem', 1.15)}}` +
  '@media (max-height:330px), (max-width:586px){' +
  closer(ABOVE_NORMAL, '2px 0.5rem', 1.1) +
  `${ABOVE_NORMAL}${TITLE_SECTION}>h1{font-size:max(calc(1.65rem * var(--ui-scale,1)),` +
  ' min(calc(var(--stage-w, 100vw) * 0.09), calc(var(--stage-h, 100vh) * 0.16))) !important}}' +
  '@media (max-height:330px){' +
  `${HUGE_OR_MAX}${TITLE_SECTION}>h1+p` +
  '{position:fixed;left:8px;bottom:8px;min-height:44px;display:flex;align-items:center}' +
  // Out of the scroll box it would show half hidden behind a panel. Panels mount beside the
  // title, not in it, so this looks for one anywhere, as index.html does for the Privacy link.
  `${HUGE_OR_MAX}body:has([aria-modal="true"]:not([hidden],[hidden] *)) ${TITLE_SECTION}>h1+p` +
  '{visibility:hidden}}';

/** Readable title text is DOM. The heading is scaled by transform from the tween. */
export function buildTitleDom(doc: Document, handlers: TitleHandlers): TitleDom {
  const root = doc.createElement('section');
  root.setAttribute('aria-label', 'Title');
  Object.assign(root.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '10',
    pointerEvents: 'auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    // `safe` keeps the heading reachable when the content overflows and scrolls.
    justifyContent: 'safe center',
    gap: TITLE_GAP,
    textAlign: 'center',
    boxSizing: 'border-box',
    // Short viewports (a phone on its side) scroll rather than lose buttons.
    overflowY: 'auto',
  });

  const heading = doc.createElement('h1');
  heading.textContent = TITLE_TEXT;
  Object.assign(heading.style, {
    color: '#ffe14d',
    fontFamily: displayFontCss(), // follows Plain font while the Title is up
    fontSize: `calc(${TITLE_FONT_PX}px * var(--ui-scale,1))`,
    margin: '0',
  });
  root.appendChild(heading);

  const preview = doc.createElement('p');
  preview.textContent = PREVIEW_LABEL_TEXT;
  Object.assign(preview.style, {
    color: '#cfe3ff',
    fontSize: uiFont(1.1),
    margin: '0',
  });
  root.appendChild(preview);

  const list = doc.createElement('div');
  list.setAttribute('data-title-buttons', '');
  Object.assign(list.style, {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
    gap: '0.8rem',
  });
  root.appendChild(list);

  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  status.style.color = '#ffffff';
  status.style.margin = '0';
  root.appendChild(status);

  // A media query needs a style sheet. It goes when the section is removed.
  const layout = doc.createElement('style');
  layout.textContent = TITLE_BUTTONS_CSS + TITLE_LINK_CLEAR_CSS;
  root.appendChild(layout);
  const captionLine = doc.createElement('style');
  captionLine.textContent = TITLE_CAPTION_CSS;
  root.appendChild(captionLine);
  const fit = doc.createElement('style');
  fit.textContent = TITLE_FIT_CSS;
  root.appendChild(fit);

  let cleanups: Array<() => void> = [];
  const dom: TitleDom = {
    root,
    heading,
    preview,
    status,
    newButton: undefined as unknown as HTMLButtonElement,
    continueButton: null,
    buttons: [],
    render(h) {
      dom.dispose();
      const made: HTMLButtonElement[] = [];
      const make = (label: string, fn: () => void): HTMLButtonElement => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.style.fontSize = uiFont(1.5);
        b.style.minHeight = HIT_CSS;
        b.style.minWidth = HIT_CSS;
        b.style.maxWidth = '100%';
        b.style.whiteSpace = 'normal';
        b.style.padding = '0.6rem 1.6rem';
        b.style.scrollMargin = '0.5rem'; // room for the focus ring when scrolled into view
        b.addEventListener('click', fn);
        cleanups.push(() => b.removeEventListener('click', fn));
        made.push(b);
        return b;
      };
      dom.continueButton = h.showContinue
        ? make(h.continueLabel ?? 'Continue', h.onContinue)
        : null;
      dom.newButton = make('New game', h.onNewGame);
      if (h.showChapters && h.onChapters) make('Chapters', h.onChapters);
      if (h.onFactBook) make('Fact book', h.onFactBook);
      if (h.onExplore) make('Explore the universe', h.onExplore);
      if (h.onTrailer) make(TRAILER_BUTTON_TEXT, h.onTrailer);
      if (h.onSettings) make('Settings', h.onSettings);
      if (h.onCredits) make('Credits', h.onCredits);
      if (h.showErase && h.onErase) make('Erase save', h.onErase);
      dom.buttons = made;
      list.replaceChildren(...made);
    },
    dispose() {
      for (const c of cleanups) c();
      cleanups = [];
    },
  };
  dom.render(handlers);
  return dom;
}

/** Label of the Title button that starts the trailer (T-1687). */
export const TRAILER_BUTTON_TEXT = 'Watch the trailer';

/** Why the Title was started, so it can say so (set by the lazy scene fallback). */
export type TitleNotice = 'ending-unavailable';

/** Delay before the notice text is set, so a screen reader announces it after focus settles. */
export const NOTICE_DELAY_MS = 150;

export const TITLE_TEXTS = {
  newTitle: 'Start a new journey?',
  newBody: 'Your saved place will be replaced.',
  eraseTitle: 'Erase your saved journey?',
  eraseBody: 'Your settings stay. This cannot be undone.',
  yes: 'Yes',
  no: 'No',
  eraseFailed: 'Could not erase. Your browser blocked it.',
  exploreFailed: 'Could not open Explore. Please try again.',
  factBookFailed: 'Could not open the Fact book. Please try again.',
  creditsFailed: 'Could not open the Credits. Please try again.',
  bonusFailed: 'Could not start that game. Pick another one for now.',
  settingsFailed: 'Could not open Settings. Please try again.',
  endingUnavailable: 'Your ending could not load just now. Press Continue to try again.',
  chaptersFailed: 'Could not open the chapter list. Please try again.',
} as const;

/** "Continue: Chapter 5, The Goldilocks Zone", or bare "Continue" when the chapter is unknown. */
export function continueLabel(state: Pick<SaveState, 'chapterId' | 'ending'> | undefined): string {
  if (!state || state.ending !== null) return 'Continue';
  const i = CHAPTERS.findIndex((c) => c.id === state.chapterId);
  const chapter = CHAPTERS[i];
  return chapter ? `Continue: Chapter ${i + 1}, ${chapter.title}` : 'Continue';
}

/** What the Title needs from the Director. Structural, so the scene never imports it. */
export interface TitleDirector {
  readonly state: SaveState;
  begin(): void;
  newGame(): void;
  eraseSave(): boolean;
  updateSettings(patch: Partial<Settings>, options?: { persist?: boolean }): void;
  chapterChoices(): readonly ChapterChoice[];
  replayChapter(id: ChapterId): boolean;
  playBonus(miniGameId: string): boolean;
  /** Starts the silent trailer; absent in older Directors, which hides the button. */
  playTrailer?(): boolean;
}

export interface ExploreOpenOptions {
  onClose(): void;
  /** Focused when the hub closes (the Explore button). */
  returnFocus?: HTMLElement;
  /** Called instead of `onClose` when the hub's code could not be loaded. */
  onError?(): void;
  /** Finished chapters (from `factBook`); the hub offers the recap quiz when there are enough. */
  recapGroups?: readonly FactBookChapter[];
  /** Bonus games for the hub (finished chapters and the play hook). */
  bonus?: { completed: readonly ChapterId[]; onPlay(id: string): void };
  /** Finished chapter ids; when set, the hub offers the Friends button. */
  friendsCompleted?: readonly ChapterId[];
}

/**
 * Loads a panel's code, then opens it. A close before the code arrives opens nothing. A failed
 * load and a throwing open both call `onClose` then `onError`; only the throw is logged.
 */
function lazyOpen<T>(
  name: string,
  load: () => Promise<T>,
  open: (loaded: T) => { close(): void },
  opts: { onClose(): void; onError?(): void },
): { close(): void } {
  let handle: { close(): void } | null = null;
  let cancelled = false;
  const recover = (): void => {
    if (cancelled) return;
    cancelled = true;
    opts.onClose();
    opts.onError?.();
  };
  load().then((loaded) => {
    if (cancelled) return;
    try {
      handle = open(loaded);
    } catch (error) {
      if (cancelled) return;
      console.error(`${name} could not open`, error);
      recover();
    }
  }, recover);
  return {
    close() {
      cancelled = true;
      const h = handle;
      handle = null;
      h?.close();
    },
  };
}

/**
 * Opens the Explore hub. The hub and everything behind it is fetched with `import()` on the
 * first click, so none of it is in the entry chunk. Closing before it arrives opens nothing.
 */
export function openExploreLazy(
  doc: Document,
  host: HTMLElement,
  opts: ExploreOpenOptions,
): { close(): void } {
  return lazyOpen(
    'Explore',
    () => import('../ui/ExplorePanel'),
    (m) =>
      m.openExplorePanel(doc, host, {
        onClose: opts.onClose,
        ...(opts.returnFocus ? { returnFocus: opts.returnFocus } : {}),
        ...(opts.recapGroups ? { recapGroups: opts.recapGroups } : {}),
        ...(opts.bonus ? { bonus: opts.bonus } : {}),
        ...(opts.friendsCompleted ? { friendsCompleted: opts.friendsCompleted } : {}),
      }),
    opts,
  );
}

export interface FactBookLazyOptions {
  groups: Parameters<typeof openFactBookPanel>[2]['groups'];
  onClose(): void;
  /** Called instead of `onClose` when the panel's code could not be loaded. */
  onError?(): void;
}

/**
 * Opens the Fact book. Its code is fetched with `import()` on the click, so it stays out of
 * the entry chunk. Closing (or leaving the scene) before it arrives opens nothing.
 */
export function openFactBookLazy(
  doc: Document,
  host: HTMLElement,
  opts: FactBookLazyOptions,
): { close(): void } {
  return lazyOpen(
    'Fact book',
    () => import('../ui/FactBookPanel'),
    (m) => m.openFactBookPanel(doc, host, { groups: opts.groups, onClose: opts.onClose }),
    opts,
  );
}

export interface CreditsLazyOptions {
  onClose(): void;
  /** Called instead of `onClose` when the panel's code could not be loaded. */
  onError?(): void;
}

/**
 * Opens the Credits panel. Its code and the licence table are fetched with `import()` on the
 * click, so they stay out of the entry chunk. Closing (or leaving the scene) before they
 * arrive opens nothing.
 */
export function openCreditsLazy(
  doc: Document,
  host: HTMLElement,
  opts: CreditsLazyOptions,
): { close(): void } {
  return lazyOpen(
    'Credits',
    () => Promise.all([import('../ui/CreditsPanel'), import('../ui/creditsSource')]),
    ([panel, source]) =>
      panel.openCreditsPanel(doc, host, { rows: source.creditsRows(), onClose: opts.onClose }),
    opts,
  );
}

export interface SettingsLazyOptions extends SettingsPanelOptions {
  /** Called after `onClose` when the panel's code could not be loaded. */
  onError?(): void;
}

export interface ChapterSelectLazyOptions extends ChapterSelectOptions {
  /** Called after `onClose` when the panel's code could not be loaded. */
  onError?(): void;
}

/** `lazyOpen` for a panel that does not restore focus itself: it goes back to the opener. */
function openPanelLazy<O extends { onClose(): void; onError?(): void }>(
  name: string,
  doc: Document,
  load: () => Promise<(opts: O) => { close(): void }>,
  opts: O,
): { close(): void } {
  const opener = doc.activeElement as (HTMLElement & { focus(): void }) | null | undefined;
  const refocus = (): void => {
    if (opener && typeof opener.focus === 'function') opener.focus();
  };
  return lazyOpen(
    name,
    load,
    (open) =>
      open({
        ...opts,
        onClose: () => {
          opts.onClose();
          refocus();
        },
      }),
    opts,
  );
}

/**
 * Opens Settings. Its code is fetched with `import()` on the click, so it stays out of the
 * entry chunk. Closing (or leaving the scene) before it arrives opens nothing. Focus returns
 * to the element that was focused at the click.
 */
export function openSettingsLazy(
  doc: Document,
  host: HTMLElement,
  opts: SettingsLazyOptions,
): { close(): void } {
  return openPanelLazy<SettingsLazyOptions>(
    'Settings',
    doc,
    async () => {
      const m = await import('../ui/SettingsPanel');
      return (o) => m.openSettingsPanel(doc, host, o);
    },
    opts,
  );
}

/** Opens the chapter picker, lazily like `openSettingsLazy`. */
export function openChapterSelectLazy(
  doc: Document,
  host: HTMLElement,
  opts: ChapterSelectLazyOptions,
): { close(): void } {
  return openPanelLazy<ChapterSelectLazyOptions>(
    'Chapter list',
    doc,
    async () => {
      const m = await import('../ui/ChapterSelectPanel');
      return (o) => m.openChapterSelect(doc, host, o);
    },
    opts,
  );
}

/** Injected panel openers (the real ones by default). */
export interface TitlePanels {
  confirm: typeof openConfirm;
  settings: typeof openSettingsLazy;
  chapters: typeof openChapterSelectLazy;
  credits: typeof openCreditsLazy;
  factBook: typeof openFactBookLazy;
  explore: typeof openExploreLazy;
}

export interface TitleControllerDeps {
  readonly doc: Document;
  readonly host: HTMLElement;
  /** Where the title section mounts (the `.ui-root`). Defaults to `host`. */
  readonly uiRoot?: HTMLElement;
  readonly director: () => TitleDirector | undefined;
  readonly storage: StorageLike | undefined;
  readonly osPrefersReduced: () => boolean;
  readonly panels?: TitlePanels;
  /** Called after the player changes a setting (the Director already holds the new value). */
  readonly onSettingsChange?: () => void;
  /** Called when a panel is tried again: drop any message still waiting to be written. */
  readonly onNewTry?: () => void;
}

export interface TitleController {
  readonly dom: TitleDom;
  /** Closes any open panel or dialog, removes listeners and the DOM. */
  dispose(): void;
  /** Opens the Explore hub (the button's action). */
  openExplore(): void;
  /** Focuses the "Watch the trailer" button (after the trailer ends). False if it is not shown. */
  focusTrailer(): boolean;
}

/** Wires the title buttons to the Director and the injected panels. */
export function createTitleController(deps: TitleControllerDeps): TitleController {
  const { doc, host } = deps;
  const panels: TitlePanels = deps.panels ?? {
    confirm: openConfirm,
    settings: openSettingsLazy,
    chapters: openChapterSelectLazy,
    credits: openCreditsLazy,
    factBook: openFactBookLazy,
    explore: openExploreLazy,
  };
  let open: { close(): void } | null = null;
  /** The Credits handle while it is pending or open: a second click is ignored. */
  let creditsOpen: { close(): void } | null = null;
  let settingsOpen: { close(): void } | null = null;
  let chaptersOpen: { close(): void } | null = null;
  const closeOpen = (): void => {
    const o = open;
    open = null;
    o?.close();
  };
  /**
   * Call before opening a panel: the old message goes, so it does not outlive a try that works
   * and a repeat failure is a change again. `closeOpen` already silences the earlier load.
   */
  const newTry = (): void => {
    deps.onNewTry?.();
    dom.status.textContent = '';
  };
  const progress = (): boolean => {
    const d = deps.director();
    return d ? hasProgress(d.state) : canContinue(deps.storage);
  };
  const openExplore = (): void => {
    closeOpen();
    newTry();
    const opener = dom.buttons.find((b) => b.textContent === 'Explore the universe');
    const d2 = deps.director();
    open = panels.explore(doc, host, {
      ...(d2
        ? {
            recapGroups: factBook(CHAPTERS, d2.state),
            friendsCompleted: d2.state.completedChapters,
            bonus: {
              completed: d2.state.completedChapters,
              onPlay: (id: string) => {
                if (leaving) return;
                closeOpen();
                if (d2.playBonus(id)) {
                  leaving = true;
                } else {
                  dom.status.textContent = TITLE_TEXTS.bonusFailed;
                  opener?.focus();
                }
              },
            },
          }
        : {}),
      ...(opener ? { returnFocus: opener } : {}),
      onClose: () => {
        open = null;
      },
      onError: () => {
        dom.status.textContent = TITLE_TEXTS.exploreFailed;
      },
    });
  };
  const trailerButton = (): HTMLButtonElement | undefined =>
    dom.buttons.find((b) => b.textContent === TRAILER_BUTTON_TEXT);
  /** Scene stops are queued to the next frame, so a second press must not start a second run. */
  let leaving = false;
  const handlers = (): TitleHandlers => {
    const d = deps.director();
    const has = progress();
    const saved = d?.state ?? (deps.storage ? safeLoad(deps.storage) : undefined);
    return {
      showContinue: has,
      continueLabel: continueLabel(saved),
      showChapters: d ? chapterSelectUnlocked(d.state) : false,
      showErase: has,
      onContinue: () => {
        const d = deps.director();
        if (!d || leaving) return;
        leaving = true;
        d.begin();
      },
      onNewGame: () => {
        if (leaving) return;
        if (!progress()) {
          const d = deps.director();
          if (!d) return;
          leaving = true;
          d.newGame();
          return;
        }
        closeOpen();
        open = panels.confirm(doc, host, {
          title: TITLE_TEXTS.newTitle,
          body: TITLE_TEXTS.newBody,
          yesLabel: TITLE_TEXTS.yes,
          noLabel: TITLE_TEXTS.no,
          onYes: () => {
            open = null;
            if (leaving) return;
            const d = deps.director();
            if (!d) return;
            leaving = true;
            d.newGame();
          },
          onNo: () => {
            open = null;
          },
        });
      },
      onErase: () => {
        closeOpen();
        open = panels.confirm(doc, host, {
          title: TITLE_TEXTS.eraseTitle,
          body: TITLE_TEXTS.eraseBody,
          yesLabel: TITLE_TEXTS.yes,
          noLabel: TITLE_TEXTS.no,
          onYes: () => {
            open = null;
            const ok = deps.director()?.eraseSave() ?? false;
            dom.status.textContent = ok ? '' : TITLE_TEXTS.eraseFailed;
            dom.render(handlers());
            dom.newButton.focus();
          },
          onNo: () => {
            open = null;
          },
        });
      },
      onSettings: () => {
        const d2 = deps.director();
        if (!d2) return;
        if (open && open === settingsOpen) return;
        closeOpen();
        newTry();
        open = settingsOpen = panels.settings(doc, host, {
          settings: d2.state.settings,
          osPrefersReduced: deps.osPrefersReduced(),
          onChange: (patch, o) => {
            const d = deps.director();
            if (o === undefined) d?.updateSettings(patch);
            else d?.updateSettings(patch, o);
            deps.onSettingsChange?.();
          },
          onClose: () => {
            open = null;
          },
          onError: () => {
            dom.status.textContent = TITLE_TEXTS.settingsFailed;
          },
        });
      },
      onCredits: () => {
        if (open && open === creditsOpen) return;
        closeOpen();
        newTry();
        open = creditsOpen = panels.credits(doc, host, {
          onClose: () => {
            open = null;
          },
          onError: () => {
            dom.status.textContent = TITLE_TEXTS.creditsFailed;
          },
        });
      },
      onFactBook: () => {
        const d2 = deps.director();
        if (!d2) return;
        closeOpen();
        newTry();
        open = panels.factBook(doc, host, {
          groups: factBook(CHAPTERS, d2.state),
          onClose: () => {
            open = null;
          },
          onError: () => {
            dom.status.textContent = TITLE_TEXTS.factBookFailed;
          },
        });
      },
      onExplore: openExplore,
      ...(d?.playTrailer
        ? {
            onTrailer: () => {
              const d3 = deps.director();
              if (!d3?.playTrailer || leaving) return;
              closeOpen();
              leaving = true;
              if (!d3.playTrailer()) leaving = false;
            },
          }
        : {}),
      onChapters: () => {
        const d2 = deps.director();
        if (!d2) return;
        if (open && open === chaptersOpen) return;
        closeOpen();
        newTry();
        open = chaptersOpen = panels.chapters(doc, host, {
          choices: d2.chapterChoices(),
          onPick: (id) => {
            const d4 = deps.director();
            if (!d4 || leaving) return;
            if (d4.replayChapter(id)) leaving = true;
            else dom.status.textContent = TITLE_TEXTS.chaptersFailed;
          },
          onClose: () => {
            open = null;
          },
          onError: () => {
            dom.status.textContent = TITLE_TEXTS.chaptersFailed;
          },
        });
      },
    };
  };
  // A dialog that closes hands the focus back to its opener, and one that opens takes it: the
  // repeats of a held Enter would then press that button (close, open, close, or Yes and then New
  // game). Drop a repeat once the focus has left the button the press was on. One listener on the
  // document covers every dialog, the ones inside Explore and the Fact book too. Capture: it runs
  // before the dialogs' own listeners.
  let pressedOn: EventTarget | null | undefined; // undefined: Enter was down before the title came
  const dropMovedEnter = (e: KeyboardEvent): void => {
    if (e.key !== 'Enter') return;
    if (!e.repeat) pressedOn = e.target;
    else if (e.target !== pressedOn) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  doc.addEventListener?.('keydown', dropMovedEnter, true);
  // Beside an open dialog a press must not reach the Title's buttons (T-2083). The dialogs mount on
  // `host` itself, which is what the sheet needs.
  const unshield = shieldDialogs(host);
  const dom = buildTitleDom(doc, handlers());
  (deps.uiRoot ?? host).appendChild(dom.root);
  // The title opens at its top, so the name shows. In a very small window with large text the
  // focused button can still be below the edge: Tab scrolls to the next one by itself, and the first
  // ArrowDown brings the focused one into view. Only the first: after that the arrows scroll as
  // usual, also back up to the name. An ArrowUp at the top has nothing above to show.
  (dom.continueButton ?? dom.newButton).focus({ preventScroll: true });
  const revealFocused = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowDown' || e.altKey || e.ctrlKey || e.metaKey) return;
    const focused = dom.buttons.find((b) => b === e.target);
    if (!focused) return;
    dom.root.removeEventListener('keydown', revealFocused);
    if (dom.root.scrollTop > 0) return; // scrolled by wheel or Tab already
    focused.scrollIntoView?.({ block: 'nearest' });
    if (dom.root.scrollTop > 0) e.preventDefault(); // that was this press's scroll
  };
  dom.root.addEventListener('keydown', revealFocused);
  return {
    dom,
    openExplore,
    focusTrailer() {
      const b = trailerButton();
      b?.focus({ preventScroll: true }); // the name stays in view, as on opening
      return b !== undefined;
    },
    dispose() {
      // A dialog that fails to close must not leave the shield or the Title behind.
      try {
        closeOpen();
      } finally {
        unshield();
        doc.removeEventListener?.('keydown', dropMovedEnter, true);
        dom.root.removeEventListener('keydown', revealFocused);
        dom.dispose();
        dom.root.remove();
      }
    },
  };
}

/** Pulsing yellow title over the planet backdrop (stars when 3D cannot show). */
export class TitleScene extends Phaser.Scene {
  private controller?: TitleController;
  private heading?: HTMLElement;
  private pulse?: Phaser.Tweens.Tween;
  private stage?: PlanetStage;
  private host?: ThreeHost;
  private reduced = false;
  private osReduced = false;
  private stopOsWatch?: () => void;
  private stars?: Phaser.GameObjects.Graphics;
  /** Set while the planet is mounted: its 3D context may be lost at any time. */
  private unwatchContext?: () => void;
  /** Runs while a loss is still too short for the stars. */
  private starWait?: Phaser.Time.TimerEvent;
  private starFade?: Phaser.Tweens.Tween;
  private alive = false;
  /** Bumped in init and teardown so a backdrop mount that awaited across a restart bails. */
  private generation = 0;
  private reopen = false;
  private focusTrailer = false;
  private notice: TitleNotice | undefined;
  private noticeTimer?: Phaser.Time.TimerEvent;
  private reopenTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super(SceneKey.Title);
  }

  init(data?: TitleSceneData & { notice?: TitleNotice }): void {
    this.generation++;
    this.reopen = data?.reopen === 'explore';
    this.focusTrailer = data?.focus === 'trailer';
    this.notice = data?.notice;
  }

  create(): void {
    // Scene instances are reused on restart: reset all state.
    this.alive = true;
    const reduced = this.readReducedMotion();
    this.reduced = reduced;
    this.osReduced = this.readOs();
    this.controller = createTitleController({
      doc: document,
      host: this.game.canvas.parentElement ?? document.body,
      uiRoot: findUiRoot(this.game),
      director: () => this.director(),
      storage: this.readStorage(),
      osPrefersReduced: () => osPrefersReducedMotion(),
      onSettingsChange: () => {
        this.refreshReducedMotion();
        if (this.stars) this.paintStarBacking(this.stars.alpha);
      },
      onNewTry: () => this.cancelNotice(),
    });
    this.stopOsWatch = watchOsReducedMotion(window, (os) => {
      this.osReduced = os;
      this.refreshReducedMotion();
    });
    this.heading = this.controller.dom.heading;
    if (this.focusTrailer) {
      this.focusTrailer = false;
      this.controller.focusTrailer();
    }
    if (this.notice === 'ending-unavailable') {
      const status = this.controller.dom.status;
      this.noticeTimer = this.time.delayedCall(NOTICE_DELAY_MS, () => {
        status.textContent = TITLE_TEXTS.endingUnavailable;
      });
    }
    this.notice = undefined;

    this.startPulse(reduced);

    // Off before on: a restart that skipped teardown must not stack a second listener.
    this.registryEvents()?.off(REDUCED_MOTION_CHANGE_EVENT, this.onRegistryReducedMotion, this);
    this.registryEvents()?.on(REDUCED_MOTION_CHANGE_EVENT, this.onRegistryReducedMotion, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.teardown, this);
    void this.mountBackdrop();
    if (this.reopen) {
      this.reopen = false;
      this.reopenTimer = this.time.delayedCall(0, () => this.controller?.openExplore());
    }
  }

  private async mountBackdrop(): Promise<void> {
    const gen = this.generation;
    let stage: PlanetStage | undefined;
    let host: ThreeHost | undefined;
    try {
      if (!webgl2Available()) throw new Error('no webgl2');
      host = await getThreeHost(this.game);
      if (!this.alive || gen !== this.generation) return;
      stage = new PlanetStage(host.three, {
        reducedMotion: this.reduced,
        words: () => this.wordsBox(),
        tachyon: () => this.skyRoom(),
      });
      this.stage = stage;
      this.host = host;
      host.mountForScene(this.events, stage);
      this.watchContext(host);
    } catch {
      if (stage) {
        this.stopContextWatch();
        if (this.stage === stage) this.stage = undefined;
        try {
          host?.unmount(stage); // it may be on show already
          stage.dispose(); // safe to repeat
        } catch {
          // already disposed or never mounted: nothing more to free
        }
      }
      if (this.alive && gen === this.generation) this.drawStars();
    }
  }

  /**
   * The name and the "Early preview" line, which the planet is dimmed behind. Read from the
   * current title on each call, so the stage keeps no element and gets null once it is gone.
   * In the column the line is centred under the name. Off that centre it is in the corner
   * (`TITLE_FIT_CSS`), and the box ends with the name (T-2038).
   */
  private wordsBox(): WordsBox | null {
    const dom = this.controller?.dom;
    if (!dom?.root.isConnected) return null; // gone, or not on the page
    const screen = dom.root.getBoundingClientRect();
    const name = dom.heading.getBoundingClientRect();
    const line = dom.preview.getBoundingClientRect();
    const offCentre = Math.abs(line.left + line.width / 2 - (name.left + name.width / 2));
    return {
      screenTop: screen.top,
      screenHeight: screen.height,
      top: name.top,
      bottom: offCentre > 2 ? name.bottom : line.bottom,
    };
  }

  /**
   * The open sky on the title, for Tachyon beside the planet: the screen, the line under the room
   * kept for captions, and everything he must not cover. Read afresh on each call, as above.
   */
  private skyRoom(): SkyRoom | null {
    const dom = this.controller?.dom;
    if (!dom?.root.isConnected) return null;
    const boxOf = (el: Element): PageBox => {
      const { left, top, right, bottom } = el.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    const screen = boxOf(dom.root);
    // The name pulses: keep clear of its full size, so that he does not breathe with it.
    const name = boxOf(dom.heading);
    const x = (name.left + name.right) / 2;
    const y = (name.top + name.bottom) / 2;
    const { offsetWidth: width, offsetHeight: height } = dom.heading;
    const fullName = {
      left: x - width / 2,
      top: y - height / 2,
      right: x + width / 2,
      bottom: y + height / 2,
    };
    const privacy = document.getElementById('privacy-link');
    return {
      screen,
      ceiling: screen.top + dom.root.clientTop,
      taken: [
        fullName,
        ...[dom.preview, ...dom.buttons, dom.status].map(boxOf),
        ...(privacy ? [boxOf(privacy)] : []),
      ],
    };
  }

  private startPulse(reduced: boolean): void {
    this.pulse?.remove();
    this.pulse = undefined;
    this.setScale(reduced ? PULSE_MAX : PULSE_MIN);
    if (reduced) return;
    this.pulse = this.tweens.addCounter({
      from: PULSE_MIN,
      to: PULSE_MAX,
      duration: PULSE_PERIOD_MS / 2,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
      onUpdate: (tween) => this.setScale(tween.getValue() ?? PULSE_MAX),
    });
  }

  /** Re-resolves the setting plus the OS preference and applies it to the planet and the pulse. */
  private refreshReducedMotion(): void {
    if (!this.alive) return;
    const settings = this.director()?.state.settings;
    const next = resolveReducedMotion(
      { reducedMotion: settings?.reducedMotion ?? false } as Settings,
      this.osReduced,
    );
    if (next === this.reduced) return;
    this.reduced = next;
    this.stage?.setReducedMotion(next);
    this.startPulse(next);
  }

  /** Registry change: when Less motion turns on, stop the pulse and snap to full size. */
  private onRegistryReducedMotion(_parent: unknown, value: unknown): void {
    if (!this.alive || value !== true || this.reduced) return;
    this.reduced = true;
    this.stage?.setReducedMotion(true);
    this.startPulse(true);
  }

  private registryEvents(): Phaser.Events.EventEmitter | undefined {
    return (this.registry as { events?: Phaser.Events.EventEmitter }).events;
  }

  private readOs(): boolean {
    return osPrefersReducedMotion();
  }

  private drawStars(alpha = 1): void {
    this.paintStarBacking(alpha);
    const g = this.add.graphics();
    if (alpha < 1) g.setAlpha(alpha);
    g.fillStyle(0xffffff, 1);
    for (const s of starField(STAR_COUNT))
      g.fillCircle(s.x * DESIGN_WIDTH, s.y * DESIGN_HEIGHT, s.r);
    this.stars = g;
  }

  /**
   * The host hides its canvas while the context is lost, and stars stand in: at once when the Title
   * opens that way, after the story scenes' wait when it is lost later, so a short loss does not
   * flicker. The watch stays for the next loss.
   */
  private watchContext(host: ThreeHost): void {
    this.unwatchContext = host.onContextChange((lost) => {
      if (!lost) {
        this.cancelStarWait();
        if (!this.stars) return;
        this.removeStars();
        this.cameras.main.setBackgroundColor(); // see-through again: the planet is behind
      } else if (!this.stars && !this.starWait) {
        this.starWait = this.time.delayedCall(CONTEXT_LOSS_FALLBACK_MS, () => {
          this.starWait = undefined;
          this.fadeInStars();
        });
      }
    });
    if (host.isContextLost) this.drawStars();
  }

  /** The stars and their backing come up from nothing: a fade, never a cut. */
  private fadeInStars(): void {
    this.drawStars(0);
    this.starFade = this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: starFallbackFade(this.reduced).durationMs,
      onUpdate: (tween) => {
        const alpha = tween.getValue() ?? 1;
        this.stars?.setAlpha(alpha);
        this.paintStarBacking(alpha);
      },
    });
  }

  private cancelStarWait(): void {
    this.starWait?.remove();
    this.starWait = undefined;
  }

  private stopContextWatch(): void {
    this.unwatchContext?.();
    this.unwatchContext = undefined;
    this.cancelStarWait();
  }

  private removeStars(): void {
    this.starFade?.remove();
    this.starFade = undefined;
    this.stars?.destroy();
    this.stars = undefined;
  }

  private paintStarBacking(alpha = 1): void {
    const highContrast = document.documentElement?.getAttribute('data-high-contrast') === 'true';
    const colour = highContrast ? 0x000000 : PAGE_COLOUR;
    this.cameras.main.setBackgroundColor(
      alpha < 1
        ? {
            r: (colour >> 16) & 0xff,
            g: (colour >> 8) & 0xff,
            b: colour & 0xff,
            a: Math.round(alpha * 255),
          }
        : colour,
    );
  }

  private setScale(value: number): void {
    if (this.heading) this.heading.style.transform = `scale(${value})`;
  }

  private director(): TitleDirector | undefined {
    return this.registry.get(DIRECTOR_REGISTRY_KEY) as TitleDirector | undefined;
  }

  private readStorage(): StorageLike | undefined {
    try {
      return window.localStorage;
    } catch {
      return undefined;
    }
  }

  private readReducedMotion(): boolean {
    return readReducedMotion(this.registry);
  }

  private cancelNotice(): void {
    this.noticeTimer?.remove();
    this.noticeTimer = undefined;
  }

  private teardown(): void {
    // Whichever of SHUTDOWN or DESTROY fires first, drop the other so it cannot run later.
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.teardown, this);
    this.alive = false;
    this.generation++;
    this.reopenTimer?.remove();
    this.reopenTimer = undefined;
    this.cancelNotice();
    this.stopOsWatch?.();
    this.stopOsWatch = undefined;
    this.registryEvents()?.off(REDUCED_MOTION_CHANGE_EVENT, this.onRegistryReducedMotion, this);
    // Before the unmount: if that throws, no watcher or star picture is left behind.
    this.stopContextWatch();
    this.removeStars();
    // SHUTDOWN also unmounts through the host's own hook; DESTROY has none, so unmount here
    // (safe to repeat: it hides the canvas and disposes the stage once). The Title's DOM goes
    // even if that throws.
    try {
      if (this.stage) this.host?.unmount(this.stage);
    } finally {
      this.stage = undefined;
      this.host = undefined;
      this.pulse?.remove();
      this.pulse = undefined;
      if (this.controller) this.controller.dom.status.textContent = '';
      this.controller?.dispose();
      this.controller = undefined;
      this.heading = undefined;
    }
  }
}
