// title suite: the Title screen with a finished save (every button showing) in several windows, at normal and
// largest text. The heading and every button must be whole once the player has scrolled to it, and every
// button at least 44 px and hittable at its centre and near its edges. At normal text the screen must not
// scroll at all. As it first appears, no button may be under the fixed Privacy link. DOM only (no VITE_E2E
// build).
// Screenshots go to <out>/title/. Run: corepack pnpm qa title --local
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Cdp } from '../cdp.ts';
import { ev, pollTrue, sleep } from '../helpers.ts';
import type { Box, ViewportSize } from './textmax.ts';

/**
 * One column of buttons from 1356x763 up; narrower or shorter windows wrap them into rows (T-1840,
 * T-1871). The first two are just over both limits, the next ones under at least one.
 */
export const TITLE_SIZES: readonly ViewportSize[] = [
  { width: 1920, height: 763 },
  { width: 1366, height: 769 },
  { width: 1920, height: 762 },
  { width: 1280, height: 900 },
  { width: 1024, height: 768 },
  { width: 1366, height: 720 },
  { width: 1280, height: 720 },
  { width: 1280, height: 700 },
  { width: 960, height: 540 },
  { width: 900, height: 506 },
  { width: 640, height: 360 },
];
export const TEXT_SIZES = ['normal', 'max'] as const;
export type QaTextSize = (typeof TEXT_SIZES)[number];

/** Every button a finished save shows, copied from TitleScene.ts (tools do not import game code); the test checks. */
export const TITLE_BUTTONS = [
  'Continue',
  'New game',
  'Chapters',
  'Fact book',
  'Explore the universe',
  'Watch the trailer',
  'Settings',
  'Credits',
  'Erase save',
] as const;
export const HEADING = "Tachyon's Journey";

export const MIN_HIT_PX = 44;
/** Sub-pixel layout rounding. */
const TOL = 1;

const SAVE_KEY = 'tachyons-journey.save';
const TITLE = 'section[aria-label="Title"]';

/** A finished game. Reduced motion holds the pulsing heading at full size, its largest. */
export function finishedSave(textSize: QaTextSize): string {
  return JSON.stringify({
    version: 2,
    chapterId: 'ch12-you-found-me',
    stepIndex: 0,
    completedChapters: [
      'ch01-she-said-yes',
      'ch02-lost-and-alone',
      'ch03-birth-of-gamma-ray',
      'ch04-escape-into-the-vacuum',
      'ch05-goldilocks-zone',
      'ch06-circle-of-life',
      'ch07-a-planet-called-earth',
      'ch08-dinosaurs-to-mammals',
      'ch09-smartest-man',
      'ch10-the-runaway-galaxies',
      'ch11-war-within-the-universe',
      'ch12-you-found-me',
    ],
    ending: 'big-freeze',
    endingsFound: ['big-freeze'],
    settings: { textSize, reducedMotion: true },
  });
}

/** The heading or one button, measured after the player's scrollers have been moved to it. */
export interface TitleItem {
  name: string;
  button: boolean;
  box: Box;
  /** The window, cut down by every ancestor that hides what overflows it. */
  clip: Box;
  /** Points of a button where a press lands on something else. */
  misses: { at: string; by: string }[];
}

/**
 * Scrolls only what the player can scroll (auto or scroll ancestors) to bring each item to the middle,
 * then measures it. Null when the Title is not there.
 */
export const MEASURE = `(() => {
  const root = document.querySelector(${JSON.stringify(TITLE)});
  if (!root) return null;
  const plain = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  const inner = (a) => {
    const r = a.getBoundingClientRect(), left = r.left + a.clientLeft, top = r.top + a.clientTop;
    return { left, top, right: left + a.clientWidth, bottom: top + a.clientHeight };
  };
  const describe = (e) => !e ? 'nothing' : e.id ? '#' + e.id : e.tagName.toLowerCase() + ' "' + (e.textContent || '').trim().slice(0, 30) + '"';
  return [...root.querySelectorAll('h1,button')].map((el) => {
    const button = el.tagName === 'BUTTON';
    for (let a = el.parentElement; a; a = a.parentElement) {
      if (!/^(auto|scroll)$/.test(getComputedStyle(a).overflowY)) continue;
      const r = el.getBoundingClientRect(), v = inner(a);
      a.scrollLeft += (r.left + r.right - v.left - v.right) / 2;
      a.scrollTop += (r.top + r.bottom - v.top - v.bottom) / 2;
    }
    const box = plain(el.getBoundingClientRect());
    if (!button) {
      // A word wider than the heading's box hangs out of it: measure the text too.
      const range = document.createRange();
      range.selectNodeContents(el);
      const t = range.getBoundingClientRect();
      box.left = Math.min(box.left, t.left);
      box.right = Math.max(box.right, t.right);
    }
    const clip = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (let a = el.parentElement; a; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const v = inner(a);
      clip.left = Math.max(clip.left, v.left);
      clip.top = Math.max(clip.top, v.top);
      clip.right = Math.min(clip.right, v.right);
      clip.bottom = Math.min(clip.bottom, v.bottom);
    }
    const misses = [];
    if (button) {
      const cx = (box.left + box.right) / 2, cy = (box.top + box.bottom) / 2;
      // Edges 3 px in; corners 8 px in, clear of rounded corners.
      const l = box.left + 8, r = box.right - 8, t = box.top + 8, b = box.bottom - 8;
      for (const [at, x, y] of [
        ['centre', cx, cy],
        ['left edge', box.left + 3, cy], ['right edge', box.right - 3, cy],
        ['top edge', cx, box.top + 3], ['bottom edge', cx, box.bottom - 3],
        ['top left corner', l, t], ['top right corner', r, t],
        ['bottom left corner', l, b], ['bottom right corner', r, b],
      ]) {
        const hit = document.elementFromPoint(x, y);
        if (hit !== el && !(hit && el.contains(hit))) misses.push({ at, by: describe(hit) });
      }
    }
    return { name: (el.textContent || '').trim(), button, box, clip, misses };
  });
})()`;

/**
 * The buttons whose visible part is under the Privacy link as the screen stands; run it before
 * MEASURE, which scrolls. Null when the Title or the link is not there.
 */
export const UNDER_LINK = `(() => {
  const root = document.querySelector(${JSON.stringify(TITLE)});
  const link = document.getElementById('privacy-link');
  if (!root || !link) return null;
  const l = link.getBoundingClientRect(), r = root.getBoundingClientRect();
  const left = r.left + root.clientLeft, top = r.top + root.clientTop;
  const right = left + root.clientWidth, bottom = top + root.clientHeight;
  return [...root.querySelectorAll('button')].filter((el) => {
    const b = el.getBoundingClientRect();
    return Math.min(b.right, right, l.right) - Math.max(b.left, left, l.left) > ${TOL}
      && Math.min(b.bottom, bottom, l.bottom) - Math.max(b.top, top, l.top) > ${TOL};
  }).map((el) => (el.textContent || '').trim());
})()`;

/** What is wrong with one Title state; empty when the heading and every expected button are usable. */
export function titleProblems(items: TitleItem[]): string[] {
  const out: string[] = [];
  if (!items.some((i) => !i.button && i.name === HEADING)) out.push('the heading is missing');
  for (const label of TITLE_BUTTONS)
    if (!items.some((i) => i.button && i.name === label))
      out.push(`the "${label}" button is missing`);
  for (const i of items) {
    const what = i.button ? `the "${i.name}" button` : 'the heading';
    const over: [string, number][] = [
      ['left', i.clip.left - i.box.left],
      ['top', i.clip.top - i.box.top],
      ['right', i.box.right - i.clip.right],
      ['bottom', i.box.bottom - i.clip.bottom],
    ];
    const cut = over.filter(([, px]) => px > TOL).map(([side, px]) => `${Math.round(px)}px ${side}`);
    if (cut.length) out.push(`${what} is cut off (${cut.join(', ')})`);
    if (!i.button) continue;
    const width = i.box.right - i.box.left;
    const height = i.box.bottom - i.box.top;
    if (width < MIN_HIT_PX - TOL / 2 || height < MIN_HIT_PX - TOL / 2)
      out.push(
        `${what} is ${Math.round(width)}x${Math.round(height)}px, under ${MIN_HIT_PX}px`,
      );
    if (i.misses.length)
      out.push(`${what} cannot be hit at ${i.misses.map((m) => `${m.at} (${m.by})`).join(', ')}`);
  }
  return out;
}

async function shot(cdp: Cdp, file: string): Promise<void> {
  const s = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
  writeFileSync(file, Buffer.from(s.data, 'base64'));
}

/** Seeds the save and reloads; false when the Title does not come back. */
async function loadTitle(cdp: Cdp, url: string, textSize: QaTextSize): Promise<boolean> {
  await cdp.send('Page.navigate', { url });
  if (!(await pollTrue(cdp, `!!document.querySelector('${TITLE} button')`))) return false;
  await ev(
    cdp,
    `localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(finishedSave(textSize))}); window.__tjOld = true`,
  );
  await cdp.send('Page.reload');
  // The marker tells the old page from the reloaded one.
  if (!(await pollTrue(cdp, `!window.__tjOld && !!document.querySelector('${TITLE} button')`)))
    return false;
  await ev(cdp, 'document.fonts.ready.then(() => true)');
  await sleep(1000);
  return true;
}

export async function title(cdp: Cdp, url: string, out: string): Promise<string[]> {
  const problems: string[] = [];
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p['exceptionDetails'] as { text?: string; exception?: { description?: string } };
    problems.push(`pageerror: ${(d.exception?.description ?? d.text ?? '?').slice(0, 300)}`);
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  const dir = join(out, 'title');
  mkdirSync(dir, { recursive: true });
  for (const size of TITLE_SIZES) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      ...size,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const textSize of TEXT_SIZES) {
      const tag = `${size.width}x${size.height}-${textSize}`;
      const add = (p: string): void => void problems.push(`${tag}: ${p}`);
      if (!(await loadTitle(cdp, url, textSize))) {
        add('the Title never appeared');
        continue;
      }
      const state = await ev<{ text: string | null; width: number; height: number }>(
        cdp,
        `({ text: document.documentElement.getAttribute('data-text-size'), width: innerWidth, height: innerHeight })`,
      );
      // Without this a setting that stopped applying would pass as the other one.
      if (state.text !== textSize) add(`text size is ${state.text}, not ${textSize}`);
      if (state.width !== size.width || state.height !== size.height)
        add(`the window is ${state.width}x${state.height}`);
      await shot(cdp, join(dir, `${tag}.png`));
      const under = await ev<string[] | null>(cdp, UNDER_LINK);
      if (!under) add('the Privacy link is missing');
      for (const name of under ?? [])
        add(`the "${name}" button is under the Privacy link before any scrolling`);
      const items = await ev<TitleItem[] | null>(cdp, MEASURE);
      for (const p of titleProblems(items ?? [])) add(p);
      const scrolls = await ev<boolean>(
        cdp,
        `(() => { const s = document.querySelector('${TITLE}'); s.scrollTop = 0; return s.scrollHeight > s.clientHeight; })()`,
      );
      if (scrolls && textSize === 'normal') add('the screen scrolls');
      if (scrolls) {
        await sleep(200);
        await shot(cdp, join(dir, `${tag}-top.png`));
        await ev(cdp, `document.querySelector('${TITLE}').scrollTop = 1e9`);
        await sleep(200);
        await shot(cdp, join(dir, `${tag}-bottom.png`));
      }
    }
  }
  await ev(cdp, `localStorage.removeItem(${JSON.stringify(SAVE_KEY)})`);
  console.log(`title: screenshots in ${dir}`);
  return problems;
}
