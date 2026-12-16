// textmax suite: with Text size 'max' (200 %), every panel must fit the viewport or let its buttons be scrolled into view.
// Reports overflow only; it never fixes CSS. Run: corepack pnpm qa textmax --local
import type { Cdp } from '../cdp.ts';
import { CONTINUE_RE, PAGE_HELPERS, clickEl, ev, pollTrue, sleep } from '../helpers.ts';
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

export async function textmax(cdp: Cdp, url: string): Promise<string[]> {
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
  return problems;
}
