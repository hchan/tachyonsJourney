// textmax suite: with Text size 'max' (200 %), every panel must fit the viewport or let its buttons be scrolled into view,
// and no mini-game may print text over text (the sound caption included), put text under a button or a
// button over a button, or leave words or a button out of reach.
// textmax-small runs the mini-games alone in small windows, also with the hint open and after a win.
// Reports only; it never fixes CSS. Run: corepack pnpm qa textmax --local (or textmax-small).
// --shots saves a screenshot of every state; a failing one is always saved.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Cdp } from '../cdp.ts';
import {
  CONTINUE_RE,
  PAGE_HELPERS,
  clickEl,
  ev,
  forceAnswerButton,
  keyEvent,
  pollTrue,
  press,
  sleep,
} from '../helpers.ts';
import { fossilMove, kitchenTilePair } from './playthrough.ts';
import { seedExpression } from './visual.ts';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export interface ViewportSize {
  width: number;
  height: number;
}
export interface ScrollInfo {
  /** Every action button, after scrollIntoView (any ancestor may scroll), lies inside the viewport. */
  buttonsReachable: boolean;
}

/** Problems for one panel; empty when it fits, or when its buttons can be scrolled into view by whichever ancestor scrolls. */
export function panelProblems(box: Box, viewport: ViewportSize, scroll: ScrollInfo): string[] {
  const out: string[] = [];
  if (box.left < 0) out.push(`left edge ${Math.round(box.left)}px is off screen`);
  if (box.top < 0) out.push(`top edge ${Math.round(box.top)}px is off screen`);
  if (box.right > viewport.width)
    out.push(`right edge ${Math.round(box.right)}px passes ${viewport.width}px`);
  if (box.bottom > viewport.height)
    out.push(`bottom edge ${Math.round(box.bottom)}px passes ${viewport.height}px`);
  if (out.length === 0) return [];
  return scroll.buttonsReachable ? [] : out;
}

/** A scrolling ancestor: its visible area, and how far its content can still move each way (px). */
export interface ScrollBox {
  id: number;
  view: Box;
  minDx: number;
  maxDx: number;
  minDy: number;
  maxDy: number;
}
/**
 * How a sticky item moves up and down when its scroller's content shifts by `t`: by `t - lag`, held
 * between minDy and maxDy, where it is pinned.
 */
export interface Pin {
  minDy: number;
  maxDy: number;
  lag: number;
}
/** One line of visible text, or one button or link, as the page shows it now. */
export interface LayoutItem {
  kind: 'text' | 'control';
  name: string;
  /** Child indices from the root ("1.0.3."); a prefix means parent and child. */
  path: string;
  box: Box;
  /** What non-scrolling ancestors let through. */
  clip: Box;
  scroll: ScrollBox | null;
  /** Set when the item, or what holds it, is sticky inside `scroll`. */
  pin?: Pin | null;
  /** True for text that is part of a button or link. */
  inControl: boolean;
  /** Part of the miss / hint panel. */
  panel: boolean;
  /** Painted below the open miss / hint panel, which covers it by design. */
  underPanel: boolean;
}

/** Overlaps and overhangs of up to this many px are line-box rounding, not a fault. */
const TOL = 3;

function cut(a: Box, b: Box): Box {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

function overlaps(a: Box, b: Box): boolean {
  const c = cut(a, b);
  return c.right - c.left > TOL && c.bottom - c.top > TOL;
}

/** Where on screen the item can show. */
function area(item: LayoutItem, vp: ViewportSize): Box {
  const screen = cut(item.clip, { left: 0, top: 0, right: vp.width, bottom: vp.height });
  return item.scroll ? cut(item.scroll.view, screen) : screen;
}

/** True when a shift in [min,max] puts [lo,hi] inside [vLo,vHi] and, if given, clear of [bLo,bHi]. */
function shiftFits(
  [lo, hi]: [number, number],
  [vLo, vHi]: [number, number],
  [min, max]: [number, number],
  avoid?: [number, number],
): boolean {
  const from = Math.max(min, vLo - lo - TOL);
  const to = Math.min(max, vHi - hi + TOL);
  if (from > to) return false;
  return !avoid || from <= avoid[0] - hi + TOL || to >= avoid[1] - lo - TOL;
}

/** How far up or down the item itself can still move. */
function travelY(i: LayoutItem): [number, number] {
  const range = i.pin ?? i.scroll;
  return [range?.minDy ?? 0, range?.maxDy ?? 0];
}

/** Where the item's box is once its scroller's content has shifted down by `t`. */
function shifted(i: LayoutItem, t: number): Box {
  const dy = i.pin ? Math.min(i.pin.maxDy, Math.max(i.pin.minDy, t - i.pin.lag)) : t;
  return { ...i.box, top: i.box.top + dy, bottom: i.box.bottom + dy };
}

/**
 * For two items of one scroller of which at least one is sticky: true when some scroll position shows
 * `a` whole and clear of `b`.
 */
function canPart(a: LayoutItem, b: LayoutItem, vp: ViewportSize): boolean {
  const s = a.scroll!;
  const v = area(a, vp);
  if (!shiftFits([a.box.left, a.box.right], [v.left, v.right], [s.minDx, s.maxDx])) return false;
  const top = v.top - TOL;
  const bottom = v.bottom + TOL;
  // The gap between the two changes evenly between these positions, so no others need trying.
  const lag = a.pin?.lag ?? 0;
  const turns = [s.minDy, s.maxDy, top - a.box.top + lag, bottom - a.box.bottom + lag];
  for (const { pin } of [a, b]) if (pin) turns.push(pin.lag + pin.minDy, pin.lag + pin.maxDy);
  return turns.some((turn) => {
    const t = Math.min(s.maxDy, Math.max(s.minDy, turn));
    const at = shifted(a, t);
    // A hair of slack: the positions above are sums that may not come back exactly.
    return at.top >= top - 0.01 && at.bottom <= bottom + 0.01 && !overlaps(at, shifted(b, t));
  });
}

/** True when scrolling `a` can show it whole and clear of `b`. */
function canClear(a: LayoutItem, b: LayoutItem, vp: ViewportSize): boolean {
  const s = a.scroll;
  if (!s) return false;
  const v = area(a, vp);
  const x: [number, number] = [a.box.left, a.box.right];
  const y: [number, number] = [a.box.top, a.box.bottom];
  return (
    shiftFits(y, [v.top, v.bottom], travelY(a), [b.box.top, b.box.bottom]) ||
    shiftFits(x, [v.left, v.right], [s.minDx, s.maxDx], [b.box.left, b.box.right])
  );
}

function reachable(a: LayoutItem, vp: ViewportSize): boolean {
  const v = area(a, vp);
  const s = a.scroll;
  return (
    shiftFits([a.box.left, a.box.right], [v.left, v.right], [s?.minDx ?? 0, s?.maxDx ?? 0]) &&
    shiftFits([a.box.top, a.box.bottom], [v.top, v.bottom], travelY(a))
  );
}

function collide(a: LayoutItem, b: LayoutItem, vp: ViewportSize): boolean {
  if (a.scroll && a.scroll.id === b.scroll?.id) {
    // Items that move alike never come apart.
    if (JSON.stringify(a.pin ?? null) === JSON.stringify(b.pin ?? null))
      return overlaps(a.box, b.box);
    // Sticking is up and down only: what is side by side stays so.
    if (Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) <= TOL) return false;
    if (a.pin && b.pin) return !canPart(a, b, vp) && !canPart(b, a, vp);
    // Seeing the sticky one is no help: what scrolls on past it must get clear of it.
    return !(a.pin ? canPart(b, a, vp) : canPart(a, b, vp));
  }
  // A scrolling item may show anywhere in its view; a sticky one only along its travel.
  const seen = (i: LayoutItem): Box => {
    if (!i.scroll) return cut(i.box, area(i, vp));
    if (!i.pin) return area(i, vp);
    const swept = {
      left: i.box.left + i.scroll.minDx,
      right: i.box.right + i.scroll.maxDx,
      top: i.box.top + i.pin.minDy,
      bottom: i.box.bottom + i.pin.maxDy,
    };
    return cut(swept, area(i, vp));
  };
  if (!overlaps(seen(a), seen(b))) return false;
  return !canClear(a, b, vp) && !canClear(b, a, vp);
}

/** Text this far left of or above the window is parked there on purpose (the -9999px trick). */
const FAR = 5000;

/** Text over text, text under or a button over a button, and words or buttons that cannot be brought on screen. */
export function layoutProblems(items: LayoutItem[], vp: ViewportSize): string[] {
  const out = new Set<string>();
  for (const [i, a] of items.entries()) {
    if (a.kind === 'control') {
      if (!reachable(a, vp)) out.add(`button "${a.name}" cannot be reached`);
    } else if (
      // Words in a button go by the button rule; what the open panel covers is not checked.
      !a.inControl &&
      !a.underPanel &&
      !(a.box.right < -FAR || a.box.bottom < -FAR) &&
      !reachable(a, vp)
    )
      out.add(`text "${a.name}" cannot be scrolled into view`);
    for (const b of items.slice(i + 1)) {
      if (a.path.startsWith(b.path) || b.path.startsWith(a.path)) continue;
      // A button's own words are covered by the button rule.
      if (a.kind === 'text' && b.kind === 'text' && (a.inControl || b.inControl)) continue;
      // What the open panel covers is not checked: a caption painted over covered text is no fault.
      if (a.underPanel || b.underPanel) continue;
      // The panel lies over the game, so across the two only what overlaps right now counts.
      const hit =
        a.panel === b.panel
          ? collide(a, b, vp)
          : overlaps(cut(a.box, area(a, vp)), cut(b.box, area(b, vp)));
      if (!hit) continue;
      if (a.kind === 'control' && b.kind === 'control')
        out.add(`button "${a.name}" overlaps button "${b.name}"`);
      else if (a.kind === 'control') out.add(`text "${b.name}" under button "${a.name}"`);
      else if (b.kind === 'control') out.add(`text "${a.name}" under button "${b.name}"`);
      else out.add(`text "${a.name}" over text "${b.name}"`);
    }
  }
  return [...out];
}

/** A failure already ticketed. The list only shrinks: delete the line when its ticket lands. */
export interface Known {
  ticket: string;
  game: RegExp;
  problem: RegExp;
  /** The one window size it is known at, as "640x360"; every size when absent. */
  size?: string;
}

/** The size nearly every small-window fault is known at. */
const SMALL = '640x360';

export const KNOWN: Known[] = [
  {
    ticket: 'T-1864',
    size: SMALL,
    game: /^ch04\.barcode$/,
    problem: /^text "A soft swell[^"]*" over text "Mission: Read /,
  },
  {
    ticket: 'T-1864',
    size: SMALL,
    game: /^ch04\.barcode$/,
    problem: /^text "nanometres \(nm\)" under button "(Hint|Keep going)"$/,
  },
  {
    ticket: 'T-new-small-caption-over-win-line',
    size: SMALL,
    game: /./,
    problem: /^text "A soft swell as the wormhole glows" over text "You did it!"$/,
  },
  {
    ticket: 'T-new-fusion-privacy-over-launch',
    size: SMALL,
    game: /^ch02\.game$/,
    problem:
      /^(text|button) "(Privacy|Launch new hydrogen)" (under|overlaps) button "(Privacy|Launch new hydrogen)"$/,
  },
  {
    ticket: 'T-new-colour-pick-privacy-over-particle',
    size: SMALL,
    game: /^ch04\.game$/,
    problem:
      /^(text "Privacy" under button "Particle \d|button "Particle \d, [^"]*" overlaps button "Privacy")/,
  },
  {
    ticket: 'T-new-colour-pick-privacy-over-particle',
    size: '900x506',
    game: /^ch04\.game$/,
    problem: /^text "That one is a bit too [^"]*" under button "Privacy"$/,
  },
  {
    ticket: 'T-new-timing-ring-text-overlaps-small',
    size: SMALL,
    game: /^ch06\.game$/,
    problem:
      /^text "(Mission: Help Tachyon swing [^"]*" over text "An orbit |In this game, Tachyon [^"]*" under button "Privacy")/,
  },
  {
    ticket: 'T-new-fossil-list-shorter-than-cards',
    size: SMALL,
    game: /^ch08\.fossils$/,
    problem: /^button "Fossil: (Woolly mammoth|Stegosaurus)" cannot be reached$/,
  },
  {
    ticket: 'T-new-redshift-cards-cut-off-small',
    size: SMALL,
    game: /^ch10\.(game|redshift)$/,
    problem: /^button "Position \d of \d: [^"]*" cannot be reached$/,
  },
  {
    ticket: 'T-new-asteroid-mission-over-text-small',
    size: SMALL,
    game: /^ch11\.game$/,
    problem: /^text "Mission: Help Tachyon reach [^"]*" over text "Asteroids /,
  },
];

const knownEntry = (
  game: string,
  problem: string,
  known: Known[],
  size: string | undefined,
): Known | undefined =>
  known.find((k) => (!k.size || k.size === size) && k.game.test(game) && k.problem.test(problem));

export function knownTicket(
  game: string,
  problem: string,
  known = KNOWN,
  size?: string,
): string | undefined {
  return knownEntry(game, problem, known, size)?.ticket;
}

export interface Triage {
  /** Lines to print: faults that already have a ticket. */
  known: string[];
  /** Faults with no entry; each one fails the run. */
  unlisted: string[];
  used: Known[];
}

/** Sorts one state's problems into those already ticketed and those that fail the run. */
export function triage(
  game: string,
  size: string,
  state: string,
  found: string[],
  known = KNOWN,
): Triage {
  const out: Triage = { known: [], unlisted: [], used: [] };
  for (const p of found) {
    const entry = knownEntry(game, p, known, size);
    const line = `${game} @ ${size} ${state}: ${p}`;
    if (!entry) out.unlisted.push(line);
    else {
      out.known.push(`known (${entry.ticket}) ${line}`);
      out.used.push(entry);
    }
  }
  return out;
}

export const VIEWPORTS: ViewportSize[] = [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
];

/** The sizes of textmax-small: a 1280x720 window at 200 % zoom, and a small one. */
export const SMALL_VIEWPORTS: ViewportSize[] = [
  { width: 640, height: 360 },
  { width: 900, height: 506 },
];

/** Saves <dir>/<file> when the state failed or every state is wanted; true when it did. */
export async function saveShot(
  cdp: Cdp,
  dir: string,
  file: string,
  failed: boolean,
  shots: boolean,
): Promise<boolean> {
  if (!failed && !shots) return false;
  const png = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
  writeFileSync(join(dir, file), Buffer.from(png.data, 'base64'));
  return true;
}

const SAVE_KEY = 'tachyons-journey.save';
const ALL_BEFORE_CH12 = [
  'ch01-she-said-yes',
  'ch02-lost-and-alone',
  'ch03-birth-of-gamma-ray',
  'ch04-escape-into-the-vacuum',
  'ch05-goldilocks-zone',
  'ch06-circle-of-life',
  'ch07-a-planet-called-earth',
  'ch08-dinosaurs-to-mammals',
  'ch10-the-runaway-galaxies',
  'ch11-war-within-the-universe',
];

/** Seeds a save at the step with settings.textSize 'max'. */
export function seedMax(chapterId: string, step: number): string {
  return `(() => { ${seedExpression(chapterId, step)};
    const s = JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)}));
    s.settings = { ...s.settings, textSize: 'max' };
    // Chapter select unlocks once an ending has been found.
    if (s.chapterId === 'ch12-you-found-me') { s.version = 2; s.endingsFound = ['big-freeze']; }
    if (s.chapterId === 'ch12-you-found-me') s.completedChapters = ${JSON.stringify(ALL_BEFORE_CH12)};
    localStorage.setItem(${JSON.stringify(SAVE_KEY)}, JSON.stringify(s)); })()`;
}

interface Measured {
  box: Box;
  scroll: ScrollInfo;
}

/** Measures the panel matching the selector; null when absent. Scrolls its buttons into view. */
function measureExpr(selector: string): string {
  return `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el || !__qa.vis(el)) return null;
    const r = el.getBoundingClientRect();
    const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    const scroll = { buttonsReachable: true };
    for (const b of el.querySelectorAll('button')) {
      if (!__qa.vis(b)) continue;
      const before = [];
      for (let a = b.parentElement; a; a = a.parentElement) before.push([a, a.scrollTop]);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      // An overflow:hidden ancestor can be scrolled by script but not by the player.
      for (const [a, top] of before)
        if (a.scrollTop !== top && !/^(auto|scroll)$/.test(getComputedStyle(a).overflowY)) scroll.buttonsReachable = false;
      const q = b.getBoundingClientRect();
      if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight) scroll.buttonsReachable = false;
    }
    return { box, scroll };
  })()`;
}

interface Panel {
  name: string;
  selector: string;
  /** Opened from the Title screen (no Continue click); the save is the finished game so every button shows. */
  fromTitle?: boolean;
  /** Brings the panel up from a freshly loaded page; false when it cannot be reached. */
  reach(cdp: Cdp): Promise<boolean>;
}

async function load(cdp: Cdp, url: string, seed: string): Promise<void> {
  await cdp.send('Page.navigate', { url });
  await sleep(800);
  await ev(cdp, seed);
  await cdp.send('Page.reload');
  await sleep(3000);
}

export const PANELS: Panel[] = [
  {
    name: 'Pause',
    selector: '[aria-labelledby=pause-title]',
    reach: async (cdp) =>
      (await clickEl(cdp, '^Menu$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby=pause-title]')`, 5000),
  },
  {
    name: 'Settings',
    selector: '[aria-labelledby=settings-title]',
    reach: async (cdp) =>
      (await clickEl(cdp, '^Menu$')) &&
      (await sleep(300), await clickEl(cdp, '^Settings$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby=settings-title]')`, 8000),
  },
  {
    name: 'EndingChoice',
    selector: '[role=region][aria-labelledby$="-prompt"]',
    reach: async (cdp) =>
      (await clickEl(cdp, CONTINUE_RE)) &&
      pollTrue(
        cdp,
        `!!document.querySelector('[role=region][aria-labelledby$="-prompt"]')`,
        15_000,
      ),
  },
  {
    name: 'BonusGames',
    selector: '[aria-labelledby^=bonus-title]',
    fromTitle: true,
    reach: async (cdp) =>
      (await clickEl(cdp, '^Explore the universe$')) &&
      (await sleep(1500), await clickEl(cdp, '^Bonus games$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby^=bonus-title]')`, 8000),
  },
  {
    name: 'Explore',
    selector: '[aria-labelledby^=explore-title]',
    fromTitle: true,
    reach: async (cdp) =>
      (await clickEl(cdp, '^Explore the universe$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby^=explore-title]')`, 8000),
  },
  {
    name: 'ChapterSelect',
    selector: '[aria-labelledby=chapter-select-title]',
    fromTitle: true,
    reach: async (cdp) =>
      (await clickEl(cdp, '^Chapters$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby=chapter-select-title]')`, 8000),
  },
  {
    name: 'FactBook',
    selector: '[aria-labelledby=fact-book-title]',
    fromTitle: true,
    reach: async (cdp) =>
      (await clickEl(cdp, '^Fact book$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby=fact-book-title]')`, 8000),
  },
  {
    name: 'RecapQuiz',
    selector: '[aria-labelledby=recap-quiz-title]',
    fromTitle: true,
    reach: async (cdp) =>
      (await clickEl(cdp, '^Explore the universe$')) &&
      (await sleep(1500), await clickEl(cdp, '^Chapter recap quiz$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby=recap-quiz-title]')`, 8000),
  },
  {
    name: 'TagQuiz',
    selector: '[aria-labelledby=tag-quiz-title]',
    fromTitle: true,
    reach: async (cdp) =>
      (await clickEl(cdp, '^Fact book$')) &&
      (await sleep(1000), await clickEl(cdp, '^Try the fact quiz$')) &&
      pollTrue(cdp, `!!document.querySelector('[aria-labelledby=tag-quiz-title]')`, 8000),
  },
];

/** What measurePin needs of an element or its scroller. */
interface Measurable {
  getBoundingClientRect(): { top: number; bottom: number };
}
interface Scroller extends Measurable {
  clientTop: number;
  clientHeight: number;
  scrollTop: number;
  scrollTo(to: { top: number; behavior: 'instant' }): void;
}

/**
 * Page side (its source goes into COLLECT, so it may use nothing outside itself): scrolls to both ends
 * to see how far a sticky element travels, then scrolls back. `inset` is its CSS top and bottom, NaN
 * for auto. Null when the element's own block pushes it past its pin position, which Pin cannot say.
 */
export function measurePin(
  el: Measurable,
  scroller: Scroller,
  inset: { top: number; bottom: number },
): Pin | null {
  const from = scroller.scrollTop;
  const now = el.getBoundingClientRect().top;
  const at = (top: number) => {
    scroller.scrollTo({ top, behavior: 'instant' });
    const r = el.getBoundingClientRect();
    const view = scroller.getBoundingClientRect().top + scroller.clientTop;
    return {
      moved: r.top - now,
      below: r.top - view,
      above: view + scroller.clientHeight - r.bottom,
      scrollTop: scroller.scrollTop,
    };
  };
  const start = at(0);
  const end = at(1e9);
  scroller.scrollTo({ top: from, behavior: 'instant' });
  const toTop = !Number.isNaN(inset.top);
  if (toTop ? end.below < inset.top - 1 : start.above < inset.bottom - 1) return null;
  const lag = toTop ? from - start.moved : from - end.scrollTop - end.moved;
  return { minDy: end.moved, maxDy: start.moved, lag };
}

/** The longest of the captions in src/core/audio; a test keeps it so. */
export const LONGEST_CAPTION = 'A soft swell as the wormhole glows';

/**
 * Page side: every visible line of text and every button, with what clips and scrolls it. The sound
 * caption shows LONGEST_CAPTION while this runs, and is put back as it was.
 */
export const COLLECT = `(() => {
  const CONTROL = 'button,a[href],input,select,textarea,summary,[role=button]';
  const cut = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
  const box = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  const ALL = { left: -1e6, top: -1e6, right: 1e6, bottom: 1e6 };
  const name = (t) => t.replace(/\\s+/g, ' ').trim().slice(0, 40);
  const path = (e) => { let p = ''; for (let n = e; n.parentElement; n = n.parentElement) p = [...n.parentElement.children].indexOf(n) + '.' + p; return p; };
  const shown = (e) => {
    if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a), r = a.getBoundingClientRect();
      if (s.clip !== 'auto' || (s.overflow !== 'visible' && (r.width <= 1 || r.height <= 1))) return false;
    }
    return true;
  };
  const scrollers = [];
  const measurePin = ${measurePin.toString()};
  const frame = (start) => {
    let scroll = null, clip = ALL, inner = ALL, stuck = false, sticky = null, pin = null;
    for (let a = start; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a), r = a.getBoundingClientRect();
      const view = { left: r.left + a.clientLeft, top: r.top + a.clientTop, right: r.left + a.clientLeft + a.clientWidth, bottom: r.top + a.clientTop + a.clientHeight };
      const x = /auto|scroll/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 1;
      const y = /auto|scroll/.test(s.overflowY) && a.scrollHeight > a.clientHeight + 1;
      if (!scroll && !stuck && sticky && (x || y)) {
        pin = measurePin(sticky.el, a, sticky.inset);
        stuck = !pin;
      }
      if (!scroll && !stuck && (x || y)) {
        if (!scrollers.includes(a)) scrollers.push(a);
        scroll = { id: scrollers.indexOf(a), view,
          minDx: x ? a.scrollLeft + a.clientWidth - a.scrollWidth : 0, maxDx: x ? a.scrollLeft : 0,
          minDy: y ? a.scrollTop + a.clientHeight - a.scrollHeight : 0, maxDy: y ? a.scrollTop : 0 };
      } else if (/hidden|clip|auto|scroll/.test(s.overflowX + s.overflowY)) {
        if (scroll || stuck) clip = cut(clip, view);
        else inner = cut(inner, view);
      }
      if (s.position === 'sticky') {
        // The first one below the scroller, pinned at the top or foot, moves as measurePin says; any other stays put.
        const inset = { top: parseFloat(s.top), bottom: parseFloat(s.bottom) };
        if (!scroll && !sticky && !(Number.isNaN(inset.top) && Number.isNaN(inset.bottom))) sticky = { el: a, inset };
        else stuck = true;
      }
      if (s.position === 'fixed') break;
    }
    if (!scroll) { clip = cut(clip, inner); inner = ALL; }
    return { scroll, pin, clip, inner };
  };
  const panel = document.querySelector('[data-attempt-panel]:not([hidden])');
  const item = (kind, el, b, f, label) => {
    const inPanel = !!el.closest('[data-attempt-panel]');
    let underPanel = false;
    if (panel && !inPanel) {
      const i = cut(b, box(panel.getBoundingClientRect()));
      if (i.right > i.left && i.bottom > i.top)
        underPanel = !!document.elementFromPoint((i.left + i.right) / 2, (i.top + i.bottom) / 2)?.closest('[data-attempt-panel]');
    }
    return { kind, name: label, path: path(el), box: b, clip: f.clip, scroll: f.scroll, pin: f.pin,
      inControl: !!el.closest(CONTROL), panel: inPanel, underPanel };
  };
  const out = [];
  const caption = document.querySelector('.sound-caption');
  const was = caption && { text: caption.textContent, opacity: caption.style.opacity };
  if (caption) {
    caption.textContent = ${JSON.stringify(LONGEST_CAPTION)};
    caption.style.opacity = '1';
    // The whole filled box covers what is under it, not only its letters. It is painted over the panel.
    if (shown(caption))
      out.push({ ...item('text', caption, box(caption.getBoundingClientRect()), frame(caption), name(caption.textContent)), underPanel: false });
  }
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const el = t.parentElement;
    if (!name(t.textContent) || el.closest('script,style,noscript,select') || el.closest('.sound-caption') || !shown(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(t);
    const f = frame(el);
    for (const r of range.getClientRects()) {
      const b = cut(box(r), f.inner);
      if (b.right - b.left > 1 && b.bottom - b.top > 1) out.push(item('text', el, b, f, name(t.textContent)));
    }
  }
  for (const el of document.querySelectorAll(CONTROL)) {
    if (!shown(el)) continue;
    out.push(item('control', el, box(el.getBoundingClientRect()), frame(el.parentElement), name(el.getAttribute('aria-label') || el.textContent || el.tagName)));
  }
  if (caption) {
    caption.textContent = was.text;
    caption.style.opacity = was.opacity;
  }
  return out;
})()`;

const PANEL_OPEN = `!!document.querySelector('[data-attempt-panel]:not([hidden])')`;

const textOf = async (cdp: Cdp, selector: string): Promise<string> =>
  ev<string>(cdp, `document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`);

const tap = async (cdp: Cdp, selector: string): Promise<void> => {
  await ev(cdp, `document.querySelector(${JSON.stringify(selector)})?.click()`);
};

const clearText = async (cdp: Cdp, selector: string): Promise<void> => {
  await ev(
    cdp,
    `{ const e = document.querySelector(${JSON.stringify(selector)}); if (e) e.textContent = ''; }`,
  );
};

/** Holds a key until the page expression is true (or `ms` pass), running `also` meanwhile. */
async function holdUntil(
  cdp: Cdp,
  key: string,
  done: string,
  ms: number,
  also?: () => Promise<void>,
): Promise<void> {
  await keyEvent(cdp, 'down', key);
  const end = Date.now() + ms;
  while (Date.now() < end && !(await ev<boolean>(cdp, done))) {
    if (also) await also();
    await sleep(200);
  }
  await keyEvent(cdp, 'up', key);
}

export interface Game {
  id: string;
  chapter: string;
  /** Index of the step in the chapter; 'bonus' when only the Bonus games panel plays it. */
  step: number | 'bonus';
  /** Makes one wrong answer. Absent when the game has no miss. */
  miss?: (cdp: Cdp) => Promise<void>;
  /** Plays a freshly opened game until it is won. */
  win: (cdp: Cdp) => Promise<void>;
}

const spinMiss = async (cdp: Cdp): Promise<void> => {
  const up = '[data-spin-ui] [aria-label="Spin up"]';
  await pollTrue(cdp, `document.querySelector('${up}')?.disabled === false`, 30_000);
  await clearText(cdp, '[data-spin-status]');
  for (let i = 0; i < 60; i++) {
    await tap(cdp, up);
    await sleep(400);
    if (/^Not quite/.test(await textOf(cdp, '[data-spin-status]'))) return;
  }
};

/** Ch01: not moving drifts out of range. */
const rangeMiss = async (cdp: Cdp): Promise<void> => {
  await pollTrue(cdp, PANEL_OPEN, 30_000);
};

/**
 * Ch11 ends only after ten bumps. With Math.imul returning 0 the game's seeded random gives 0, so
 * every hazard comes along the top edge; holding Up then meets them all. Restored afterwards.
 */
const starMiss = async (cdp: Cdp): Promise<void> => {
  await ev(cdp, `{ window.__imul = Math.imul; Math.imul = () => 0; }`);
  await holdUntil(cdp, 'ArrowUp', PANEL_OPEN, 90_000);
  await ev(cdp, `{ Math.imul = window.__imul; }`);
};

const fusionMiss = async (cdp: Cdp): Promise<void> => {
  // Harry travels slower, so launching both at once always misses. Judged when he lands.
  await press(cdp, 'h');
  await press(cdp, 'l');
  await sleep(2200);
};

/** Picks two touching tiles that do not fuse, first making a helium-3 when every pair would. */
const kitchenMiss = async (cdp: Cdp): Promise<void> => {
  for (let tries = 0; tries < 6; tries++) {
    const tiles = await ev<string[]>(
      cdp,
      `[...document.querySelectorAll('[data-kitchen-tile]')].map((b) => b.textContent)`,
    );
    const kind = tiles.map((t) => (/He-3/.test(t) ? 'He3' : /D/.test(t) ? 'D' : 'H'));
    const fuses = (a: string, b: string): boolean =>
      (a === 'H' && b !== 'He3') || (a === 'D' && b === 'H') || (a === 'He3' && b === 'He3');
    let pair: [number, number] | null = null;
    for (let i = 0; i < kind.length && !pair; i++)
      for (const j of [i % 5 < 4 ? i + 1 : -1, i + 5])
        if (j >= 0 && j < kind.length && !fuses(kind[i]!, kind[j]!)) pair ??= [i, j];
    const [a, b] = pair ?? kitchenTilePair(tiles) ?? [0, 1];
    for (const i of [a, b]) await tap(cdp, `[data-kitchen-tile="${i}"]`);
    await sleep(800);
    if (pair) return;
  }
};

const barcodeMiss = async (cdp: Cdp): Promise<void> => {
  await tap(cdp, '[data-element]');
  await clickEl(cdp, '^Check$');
};

/** Walks off the left of the ledge until the fall message (or the panel) shows. */
const fallMiss = async (cdp: Cdp): Promise<void> => {
  const msg = '[data-platformer-ui] [aria-live]';
  await clearText(cdp, msg);
  const fell = `${PANEL_OPEN} || /Oops/.test(document.querySelector('${msg}')?.textContent ?? '')`;
  await holdUntil(cdp, 'ArrowLeft', fell, 40_000, () => press(cdp, ' '));
};

/** Garry is the star, so any other shape is wrong. */
const colourMiss = async (cdp: Cdp): Promise<void> => {
  await tap(cdp, '[aria-label=Particles] button:not([aria-label*="star"])');
};

const holdZoneMiss = async (cdp: Cdp): Promise<void> => {
  await holdUntil(cdp, 'ArrowLeft', PANEL_OPEN, 30_000);
};

/** The weakest shot falls short of the band. */
const pushZoneMiss = async (cdp: Cdp): Promise<void> => {
  for (let i = 0; i < 10; i++) await clickEl(cdp, '^Weaker$');
  await clickEl(cdp, '^Shoot$');
  await sleep(1500);
};

const timingMiss = async (cdp: Cdp): Promise<void> => {
  const msg = '[data-timing-ui] [aria-live]';
  await clearText(cdp, msg);
  for (let i = 0; i < 30; i++) {
    await press(cdp, ' ');
    await sleep(350);
    if (/early|late/i.test(await textOf(cdp, msg))) return;
  }
};

/**
 * Cards go into the layers in deck order, bottom up (the buttons are listed top first). The deal is
 * never already solved in that order; top down it sometimes is. Later misses re-seat one card.
 */
const fossilMiss = async (cdp: Cdp): Promise<void> => {
  await ev(
    cdp,
    `(() => {
      const cards = [...document.querySelectorAll('[aria-label^="Fossil: "]')];
      const layers = () => [...document.querySelectorAll('[aria-label^="Layer "]')];
      if (cards.every((c) => /placed/.test(c.textContent))) {
        layers()[0].click();
        cards.find((c) => !/placed/.test(c.textContent)).click();
        layers()[0].click();
      } else cards.forEach((c, i) => { c.click(); layers()[cards.length - 1 - i].click(); });
    })()`,
  );
};

const ratioMiss = async (cdp: Cdp): Promise<void> => {
  for (const label of ['^\\+ Dark matter$', '^\\+ Dark energy$', '^Mix it$'])
    await clickEl(cdp, label, '[data-ratio-ui]');
};

const forceMiss = async (cdp: Cdp): Promise<void> => {
  const right = forceAnswerButton(await textOf(cdp, '[data-force-question]'));
  await ev(
    cdp,
    `[...document.querySelectorAll('[data-force-dir]')].find((b) => !new RegExp(${JSON.stringify(right ?? '$^')}).test(b.textContent.trim()) && !new RegExp(${JSON.stringify(right ?? '$^')}).test(b.getAttribute('aria-label') ?? ''))?.click()`,
  );
};

const redshiftMiss = async (cdp: Cdp): Promise<void> => {
  await clickEl(cdp, '^Check$', '[data-redshift-ui]');
};

const WON = `!!document.querySelector('[data-keep-going]')`;

/**
 * Keeps the running mini-game scene as window.__qaScene, so a win driver can read the answer. A
 * production build has no hook for it, so the scene is found among the page's live objects.
 */
async function grabScene(cdp: Cdp): Promise<void> {
  const objectGroup = 'textmax';
  const proto = (await cdp.send('Runtime.evaluate', {
    expression: 'Object.prototype',
    objectGroup,
  })) as { result: { objectId: string } };
  const all = (await cdp.send('Runtime.queryObjects', {
    prototypeObjectId: proto.result.objectId,
    objectGroup,
  })) as { objects: { objectId: string } };
  const found = (await cdp.send('Runtime.callFunctionOn', {
    objectId: all.objects.objectId,
    returnByValue: true,
    functionDeclaration: `function () {
      window.__qaScene = this.find((o) => {
        try { return !!o.miniInit && typeof o.win === 'function' && o.sys.isActive(); } catch { return false; }
      });
      return !!window.__qaScene;
    }`,
  })) as { result: { value: boolean } };
  await cdp.send('Runtime.releaseObjectGroup', { objectGroup });
  if (!found.result.value) throw new Error('no running mini-game scene');
}

/** Repeats one move until "Keep going" is up (or the time runs out), retrying after a miss. */
async function playUntilWon(cdp: Cdp, move: () => Promise<unknown>): Promise<void> {
  const end = Date.now() + 90_000;
  while (Date.now() < end && !(await ev<boolean>(cdp, WON))) {
    if (await ev<boolean>(cdp, PANEL_OPEN)) await clickEl(cdp, '^Try again$');
    else await move();
    await sleep(250);
  }
}

/** A win driver whose move is page code, with the scene as `s`. */
const sceneWin =
  (body: string) =>
  async (cdp: Cdp): Promise<void> => {
    await grabScene(cdp);
    await playUntilWon(cdp, () => ev(cdp, `(() => { const s = window.__qaScene; ${body} })()`));
  };

// Each win below ends in the game's own win code. Spin, fusion, kitchen, barcode, colourpick,
// timing, fossils, ratio and force are played right through; the rest first have their state set
// next to the end.
const spinWin = sceneWin(`
  if (s.state.phase !== 'input') return;
  const her = s.state.sequence[s.state.progress];
  // Her partner copies her in round 1 and mirrors her after that.
  const dir = s.state.rule === 'copy' ? her : { up: 'down', down: 'up', left: 'right', right: 'left' }[her];
  document.querySelector('[data-spin-ui] [aria-label="Spin ' + dir + '"]')?.click();
`);

const dodgeWin = sceneWin(`
  if (!s.ended) s.state = { ...s.state, progressMs: s.cfg.winMs - 50 };
`);

/** Harry travels 500 ms longer than Helen, so he is tapped that much sooner. */
const fusionWin = sceneWin(`
  if (s.revealing || s.state.status !== 'aiming' || Object.keys(s.state.launches).length) return;
  s.tap('harry');
  setTimeout(() => s.tap('helen'), 500);
`);

const kitchenWin = async (cdp: Cdp): Promise<void> => {
  await playUntilWon(cdp, async () => {
    const tiles = await ev<string[]>(
      cdp,
      `[...document.querySelectorAll('[data-kitchen-tile]')].map((b) => b.textContent)`,
    );
    for (const i of kitchenTilePair(tiles) ?? []) await tap(cdp, `[data-kitchen-tile="${i}"]`);
    await sleep(500);
  });
};

/** The goal is the last ledge: stand just above it and land. */
const platformerWin = sceneWin(`
  const goal = s.level.platforms[s.level.goal];
  Object.assign(s.player, { x: goal.x + goal.width / 2, y: goal.y + 2, vy: 0, grounded: false, platform: -1 });
`);

const barcodeWin = sceneWin(`
  for (const e of s.round.elements) {
    const b = document.querySelector('[data-element="' + e + '"]');
    if (b?.getAttribute('aria-pressed') !== 'true') b?.click();
  }
  [...document.querySelectorAll('[data-barcode-ui] button')].find((b) => b.textContent.trim() === 'Check')?.click();
`);

const colourWin = sceneWin(`
  const i = s.round.candidates.findIndex((c) => c.id === s.round.garryId);
  document.querySelectorAll('[aria-label=Particles] button')[i]?.click();
`);

const holdZoneWin = sceneWin(`
  const c = s.zone.config;
  s.zone = { ...s.zone, round: c.rounds, inBandMs: 1e9, outMs: 0, position: (c.bandMin + c.bandMax) / 2 };
`);

const pushZoneWin = sceneWin(`
  const c = s.zone.config;
  s.zone = { ...s.zone, velocity: 0, shotsLeft: c.shots - 1, position: (c.bandMin + c.bandMax) / 2 };
`);

/** Taps as Tachyon passes the far point, one tap a lap. */
const timingWin = sceneWin(`
  return new Promise((done) => {
    const until = Date.now() + 6000;
    const tick = () => {
      if (s.isFinished || Date.now() > until) return done();
      if (Math.abs(((s.elapsed() / s.period()) % 1) - 0.5) * s.period() > 40) return requestAnimationFrame(tick);
      s.onTap();
      done();
    };
    tick();
  });
`);

const fossilWin = async (cdp: Cdp): Promise<void> => {
  await playUntilWon(cdp, async () => {
    const names = await ev<string[]>(
      cdp,
      `[...document.querySelectorAll('[data-fossil-name]')].map((s) => s.textContent)`,
    );
    const move = fossilMove(names);
    if (move) await clickEl(cdp, move, '[data-fossil-ui]');
  });
};

const ratioWin = async (cdp: Cdp): Promise<void> => {
  await grabScene(cdp);
  await playUntilWon(cdp, async () => {
    const need = await ev<{ matter: number; energy: number }>(
      cdp,
      `(() => { const s = window.__qaScene, t = s.target(); return { matter: t.matter - s.mix.matter, energy: t.energy - s.mix.energy }; })()`,
    );
    for (let i = 0; i < need.matter; i++)
      await clickEl(cdp, '^\\+ Dark matter$', '[data-ratio-ui]');
    for (let i = 0; i < need.energy; i++)
      await clickEl(cdp, '^\\+ Dark energy$', '[data-ratio-ui]');
    await clickEl(cdp, '^Mix it$', '[data-ratio-ui]');
  });
};

const forceWin = async (cdp: Cdp): Promise<void> => {
  await playUntilWon(cdp, async () => {
    const right = forceAnswerButton(await textOf(cdp, '[data-force-question]'));
    if (right) await clickEl(cdp, right, '[data-force-ui] [role="group"]');
  });
};

const redshiftWin = sceneWin(`
  s.order = [...s.order].sort((a, b) => a.distanceMpc - b.distanceMpc);
  s.refresh();
  document.querySelector('[data-redshift-ui] button[aria-label="Check"]')?.click();
`);

const stringWin = sceneWin(`
  if (s.ended) return;
  s.skipTugs();
  s.readMs = 0;
  s.state = { ...s.state, progress: 1 };
`);

export const GAMES: Game[] = [
  { id: 'ch01.spin', chapter: 'ch01-she-said-yes', step: 2, miss: spinMiss, win: spinWin },
  { id: 'ch01.game', chapter: 'ch01-she-said-yes', step: 7, miss: rangeMiss, win: dodgeWin },
  { id: 'ch02.game', chapter: 'ch02-lost-and-alone', step: 2, miss: fusionMiss, win: fusionWin },
  {
    id: 'ch02.kitchen',
    chapter: 'ch02-lost-and-alone',
    step: 4,
    miss: kitchenMiss,
    win: kitchenWin,
  },
  {
    id: 'ch03.game',
    chapter: 'ch03-birth-of-gamma-ray',
    step: 3,
    miss: fallMiss,
    win: platformerWin,
  },
  {
    id: 'ch04.barcode',
    chapter: 'ch04-escape-into-the-vacuum',
    step: 1,
    miss: barcodeMiss,
    win: barcodeWin,
  },
  {
    id: 'ch04.game',
    chapter: 'ch04-escape-into-the-vacuum',
    step: 4,
    miss: colourMiss,
    win: colourWin,
  },
  {
    id: 'ch05.game',
    chapter: 'ch05-goldilocks-zone',
    step: 2,
    miss: holdZoneMiss,
    win: holdZoneWin,
  },
  { id: 'ch06.game', chapter: 'ch06-circle-of-life', step: 4, miss: timingMiss, win: timingWin },
  {
    id: 'ch07.game',
    chapter: 'ch07-a-planet-called-earth',
    step: 2,
    miss: pushZoneMiss,
    win: pushZoneWin,
  },
  {
    id: 'ch08.fossils',
    chapter: 'ch08-dinosaurs-to-mammals',
    step: 2,
    miss: fossilMiss,
    win: fossilWin,
  },
  {
    id: 'ch08.game',
    chapter: 'ch08-dinosaurs-to-mammals',
    step: 3,
    miss: fallMiss,
    win: platformerWin,
  },
  { id: 'ch09.game', chapter: 'ch09-smartest-man', step: 4, miss: ratioMiss, win: ratioWin },
  { id: 'ch09.force', chapter: 'ch09-smartest-man', step: 5, miss: forceMiss, win: forceWin },
  {
    id: 'ch10.game',
    chapter: 'ch10-the-runaway-galaxies',
    step: 3,
    miss: redshiftMiss,
    win: redshiftWin,
  },
  {
    id: 'ch10.redshift',
    chapter: 'ch10-the-runaway-galaxies',
    step: 'bonus',
    miss: redshiftMiss,
    win: redshiftWin,
  },
  {
    id: 'ch11.game',
    chapter: 'ch11-war-within-the-universe',
    step: 3,
    miss: starMiss,
    win: dodgeWin,
  },
  // The string game has no miss: its opening state is all there is.
  { id: 'ch12.game', chapter: 'ch12-you-found-me', step: 4, win: stringWin },
];

/** Loads the game from a seeded save; false when its screen never shows. */
async function openGame(cdp: Cdp, url: string, game: Game): Promise<boolean> {
  if (game.step === 'bonus') {
    await load(cdp, url, seedMax('ch12-you-found-me', 0));
    await clickEl(cdp, '^Explore the universe$');
    await sleep(1500);
    await clickEl(cdp, '^Bonus games$');
    await sleep(800);
    await ev(
      cdp,
      `[...document.querySelectorAll('[aria-labelledby^=bonus-title] li')].find((li) => li.textContent.includes('Chapter ${Number(game.chapter.slice(2, 4))}:'))?.querySelector('button')?.click()`,
    );
  } else {
    await load(cdp, url, seedMax(game.chapter, game.step));
    await clickEl(cdp, CONTINUE_RE);
  }
  if (!(await pollTrue(cdp, `!!document.querySelector('[data-mission]')`, 15_000))) return false;
  await sleep(1500);
  return true;
}

const SHOW_CAPTION = `(() => {
  const c = document.querySelector('.sound-caption');
  window.__qaCaption = c && { text: c.textContent, opacity: c.style.opacity };
  if (c) { c.textContent = ${JSON.stringify(LONGEST_CAPTION)}; c.style.opacity = '1'; }
})()`;
const HIDE_CAPTION = `(() => {
  const c = document.querySelector('.sound-caption');
  if (c && window.__qaCaption) { c.textContent = window.__qaCaption.text; c.style.opacity = window.__qaCaption.opacity; }
})()`;

/** One run of the mini-game checks. */
export interface Run {
  /** Screenshot folder under <out>, and the log prefix. */
  name: string;
  viewports: ViewportSize[];
  /** Also checks with the hint open, and after a win. */
  hintAndWin: boolean;
}

const NORMAL_RUN: Run = { name: 'textmax', viewports: VIEWPORTS, hintAndWin: false };
const SMALL_RUN: Run = { name: 'textmax-small', viewports: SMALL_VIEWPORTS, hintAndWin: true };

/**
 * Checks each game at each size: as it opens, after one miss, and with the miss panel open when the
 * first miss is free; in a small run also with the hint open, then after a win in a fresh game (at
 * once, while its toast shows, and again when that has gone). Screenshots every failing state (every
 * state with --shots) into <out>/<run.name>/; returns the unknown ones.
 */
export async function textmaxGames(
  cdp: Cdp,
  url: string,
  out: string,
  games = GAMES,
  known = KNOWN,
  run = NORMAL_RUN,
): Promise<string[]> {
  const dir = join(out, run.name);
  mkdirSync(dir, { recursive: true });
  const shots = process.argv.includes('--shots');
  const problems: string[] = [];
  const failing = new Set<string>();
  const used = new Set<Known>();
  for (const vp of run.viewports) {
    const size = `${vp.width}x${vp.height}`;
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      ...vp,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const game of games) {
      const check = async (state: string): Promise<void> => {
        await sleep(700);
        const found = layoutProblems(await ev<LayoutItem[]>(cdp, COLLECT), vp);
        const shot = `${game.id}-${size}-${state}.png`;
        // COLLECT puts the caption away again; a finding that names it needs it in the picture.
        const named = found.some((p) => p.includes(LONGEST_CAPTION));
        if (named) await ev(cdp, SHOW_CAPTION);
        await saveShot(cdp, dir, shot, found.length > 0, shots);
        if (named) await ev(cdp, HIDE_CAPTION);
        if (found.length === 0) return;
        failing.add(game.id);
        const sorted = triage(game.id, size, state, found, known);
        for (const k of sorted.used) used.add(k);
        for (const line of sorted.known) console.log(`  ${line}`);
        for (const line of sorted.unlisted) problems.push(`${line} [${shot}]`);
      };
      const fail = (what: string): void => {
        problems.push(`${game.id} @ ${size}: ${what}`);
      };
      console.log(`${run.name}: ${game.id} @ ${size}`);
      if (!(await openGame(cdp, url, game))) {
        fail('could not open the game');
        continue;
      }
      if (!(await ev<boolean>(cdp, `!!document.querySelector('.sound-caption')`)))
        fail('no sound caption to measure');
      await check('open');
      if (run.hintAndWin) {
        await tap(cdp, '[data-hint-button]');
        if (await pollTrue(cdp, PANEL_OPEN, 5000)) await check('hint');
        else fail('could not open the hint');
        await tap(cdp, '[data-hint-button]');
        if (await ev<boolean>(cdp, PANEL_OPEN)) fail('could not close the hint');
      }
      if (game.miss) {
        let tries = 0;
        while (tries < 5 && !(await ev<boolean>(cdp, PANEL_OPEN))) {
          await game.miss(cdp);
          tries++;
          await sleep(300);
          if (tries === 1) await check('miss');
        }
        if (!(await ev<boolean>(cdp, PANEL_OPEN))) fail('could not reach the miss panel');
        else if (tries > 1) await check('panel');
      }
      if (!run.hintAndWin) continue;
      if (!(await openGame(cdp, url, game))) {
        fail('could not open the game again');
        continue;
      }
      // A driver that trips is one game's failure, not the end of the run.
      try {
        await game.win(cdp);
      } catch (e) {
        fail(`the win driver failed: ${(e as Error).message}`);
      }
      if (!(await ev<boolean>(cdp, WON))) {
        const shot = `${game.id}-${size}-nowin.png`;
        await saveShot(cdp, dir, shot, true, shots);
        fail(`could not reach the win [${shot}]`);
        continue;
      }
      await check('toast');
      await sleep(2500);
      await check('won');
    }
  }
  console.log(
    `${run.name}: games with a failure: ${[...failing].join(', ') || 'none'}; screenshots in ${dir}`,
  );
  const sizes = run.viewports.map((v) => `${v.width}x${v.height}`);
  for (const k of known)
    if (!used.has(k) && (!k.size || sizes.includes(k.size)))
      console.log(`${run.name}: nothing matched the known entry for ${k.ticket} ${k.problem}`);
  return problems;
}

/** The mini-games alone, in small windows. */
export async function textmaxSmall(cdp: Cdp, url: string, out: string): Promise<string[]> {
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_HELPERS });
  return textmaxGames(cdp, url, out, GAMES, KNOWN, SMALL_RUN);
}

export async function textmax(cdp: Cdp, url: string, out: string): Promise<string[]> {
  const problems: string[] = [];
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_HELPERS });
  const dir = join(out, 'textmax');
  mkdirSync(dir, { recursive: true });
  const shots = process.argv.includes('--shots');
  for (const vp of VIEWPORTS) {
    const tag = `${vp.width}x${vp.height}`;
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const panel of PANELS) {
      const finished = panel.name === 'EndingChoice' || panel.fromTitle;
      const chapter = finished ? 'ch12-you-found-me' : 'ch02-lost-and-alone';
      await load(cdp, url, seedMax(chapter, 0));
      if (!finished) {
        await clickEl(cdp, CONTINUE_RE);
        await sleep(1500);
      }
      const found: string[] = [];
      if (!(await panel.reach(cdp))) {
        const sc = await ev<{ kind: string; text: string }>(cdp, '__qa.screen()');
        found.push(`could not open the panel (screen ${sc.kind}: ${sc.text.slice(0, 80)})`);
      } else {
        await sleep(400);
        const m = await ev<Measured | null>(cdp, measureExpr(panel.selector));
        if (!m) found.push('panel not found');
        else found.push(...panelProblems(m.box, vp, m.scroll));
      }
      const shot = `panel-${panel.name}-${tag}.png`;
      const saved = await saveShot(cdp, dir, shot, found.length > 0, shots);
      for (const p of found)
        problems.push(`${panel.name} @ ${tag}: ${p}${saved ? ` [${shot}]` : ''}`);
    }
  }
  return [...problems, ...(await textmaxGames(cdp, url, out))];
}
