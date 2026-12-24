// textmax suite: with Text size 'max' (200 %), every panel must fit the viewport or let its buttons be scrolled into view,
// and no mini-game may print text over text (the sound caption included), put text under a button or a
// button over a button, or leave words or a button out of reach.
// Reports only; it never fixes CSS. Run: corepack pnpm qa textmax --local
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
import { kitchenTilePair } from './playthrough.ts';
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
}

export const KNOWN: Known[] = [];

export function knownTicket(game: string, problem: string, known = KNOWN): string | undefined {
  return known.find((k) => k.game.test(game) && k.problem.test(problem))?.ticket;
}

export const VIEWPORTS: ViewportSize[] = [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
];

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

export const GAMES: Game[] = [
  { id: 'ch01.spin', chapter: 'ch01-she-said-yes', step: 2, miss: spinMiss },
  { id: 'ch01.game', chapter: 'ch01-she-said-yes', step: 7, miss: rangeMiss },
  { id: 'ch02.game', chapter: 'ch02-lost-and-alone', step: 2, miss: fusionMiss },
  { id: 'ch02.kitchen', chapter: 'ch02-lost-and-alone', step: 4, miss: kitchenMiss },
  { id: 'ch03.game', chapter: 'ch03-birth-of-gamma-ray', step: 3, miss: fallMiss },
  { id: 'ch04.barcode', chapter: 'ch04-escape-into-the-vacuum', step: 1, miss: barcodeMiss },
  { id: 'ch04.game', chapter: 'ch04-escape-into-the-vacuum', step: 4, miss: colourMiss },
  { id: 'ch05.game', chapter: 'ch05-goldilocks-zone', step: 2, miss: holdZoneMiss },
  { id: 'ch06.game', chapter: 'ch06-circle-of-life', step: 4, miss: timingMiss },
  { id: 'ch07.game', chapter: 'ch07-a-planet-called-earth', step: 2, miss: pushZoneMiss },
  { id: 'ch08.fossils', chapter: 'ch08-dinosaurs-to-mammals', step: 2, miss: fossilMiss },
  { id: 'ch08.game', chapter: 'ch08-dinosaurs-to-mammals', step: 3, miss: fallMiss },
  { id: 'ch09.game', chapter: 'ch09-smartest-man', step: 4, miss: ratioMiss },
  { id: 'ch09.force', chapter: 'ch09-smartest-man', step: 5, miss: forceMiss },
  { id: 'ch10.game', chapter: 'ch10-the-runaway-galaxies', step: 3, miss: redshiftMiss },
  { id: 'ch10.redshift', chapter: 'ch10-the-runaway-galaxies', step: 'bonus', miss: redshiftMiss },
  { id: 'ch11.game', chapter: 'ch11-war-within-the-universe', step: 3, miss: starMiss },
  // The string game has no miss: its opening state is all there is.
  { id: 'ch12.game', chapter: 'ch12-you-found-me', step: 4 },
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

/**
 * Checks each game at each size: as it opens, after one miss, and with the miss panel open when the
 * first miss is free. Screenshots every failing state into <out>/textmax/; returns the unknown ones.
 */
export async function textmaxGames(
  cdp: Cdp,
  url: string,
  out: string,
  games = GAMES,
  known = KNOWN,
): Promise<string[]> {
  const dir = join(out, 'textmax');
  mkdirSync(dir, { recursive: true });
  const problems: string[] = [];
  const failing = new Set<string>();
  const used = new Set<string>();
  for (const vp of VIEWPORTS) {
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
        if (found.length === 0) return;
        const shot = `${game.id}-${size}-${state}.png`;
        const png = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as {
          data: string;
        };
        writeFileSync(join(dir, shot), Buffer.from(png.data, 'base64'));
        failing.add(game.id);
        for (const p of found) {
          const ticket = knownTicket(game.id, p, known);
          const line = `${game.id} @ ${size} ${state}: ${p}`;
          if (ticket) {
            used.add(ticket);
            console.log(`  known (${ticket}) ${line}`);
          } else problems.push(`${line} [${shot}]`);
        }
      };
      console.log(`textmax: ${game.id} @ ${size}`);
      if (!(await openGame(cdp, url, game))) {
        problems.push(`${game.id} @ ${size}: could not open the game`);
        continue;
      }
      if (!(await ev<boolean>(cdp, `!!document.querySelector('.sound-caption')`)))
        problems.push(`${game.id} @ ${size}: no sound caption to measure`);
      await check('open');
      if (!game.miss) continue;
      let tries = 0;
      while (tries < 5 && !(await ev<boolean>(cdp, PANEL_OPEN))) {
        await game.miss(cdp);
        tries++;
        await sleep(300);
        if (tries === 1) await check('miss');
      }
      if (!(await ev<boolean>(cdp, PANEL_OPEN)))
        problems.push(`${game.id} @ ${size}: could not reach the miss panel`);
      else if (tries > 1) await check('panel');
    }
  }
  console.log(
    `textmax: games with a failure: ${[...failing].join(', ') || 'none'}; screenshots in ${dir}`,
  );
  for (const k of known)
    if (!used.has(k.ticket))
      console.log(`textmax: nothing matched the known entry for ${k.ticket}`);
  return problems;
}

export async function textmax(cdp: Cdp, url: string, out: string): Promise<string[]> {
  const problems: string[] = [];
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_HELPERS });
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
      if (!(await panel.reach(cdp))) {
        const sc = await ev<{ kind: string; text: string }>(cdp, '__qa.screen()');
        problems.push(
          `${panel.name} @ ${tag}: could not open the panel (screen ${sc.kind}: ${sc.text.slice(0, 80)})`,
        );
        continue;
      }
      await sleep(400);
      const m = await ev<Measured | null>(cdp, measureExpr(panel.selector));
      if (!m) {
        problems.push(`${panel.name} @ ${tag}: panel not found`);
        continue;
      }
      for (const p of panelProblems(m.box, vp, m.scroll))
        problems.push(`${panel.name} @ ${tag}: ${p}`);
    }
  }
  return [...problems, ...(await textmaxGames(cdp, url, out))];
}
