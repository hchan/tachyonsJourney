// Visual suite: still screens only, compared with PNG baselines under tests/qa/baselines/<platform>/.
// Only `linux` baselines are committed (fonts and rasterisation differ per OS). On any other
// platform the suite compares against nothing and reports "skipped" unless --update is given,
// which writes to the local platform folder (gitignore it; do not commit it).
// Stillness: prefers-reduced-motion is emulated and the 3D back canvas is masked.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Cdp } from '../cdp.ts';
import { REPO_ROOT } from '../chrome.ts';
import { decodePng, diffImages, encodePng, type Rect } from '../png.ts';
import { CONTINUE_RE, PAGE_HELPERS, clickEl, ev, pollTrue, press, sleep } from '../helpers.ts';

const WIDTH = 1280;
const HEIGHT = 720;
const TOLERANCE = 8;
const MAX_DIFF_PIXELS = 50;

export const BASELINE_ROOT = join(REPO_ROOT, 'tests', 'qa', 'baselines');

async function evalJson<T>(cdp: Cdp, expression: string): Promise<T> {
  const r = (await cdp.send('Runtime.evaluate', { expression, returnByValue: true })) as {
    result: { value: T };
  };
  return r.result.value;
}

/**
 * Page rectangle of one canvas in DOM order. Index 0 is the three.js back canvas behind Phaser's;
 * index 1 is Phaser's own canvas, masked only on screens whose canvas content moves.
 */
async function canvasMask(cdp: Cdp, scale: number, index: number): Promise<Rect[]> {
  const r = await evalJson<{ x: number; y: number; w: number; h: number } | null>(
    cdp,
    `(() => { const c = document.querySelectorAll('canvas')[${index}]; if (!c) return null;
      const b = c.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })()`,
  );
  if (!r) return [];
  return [
    {
      x: Math.floor(r.x * scale),
      y: Math.floor(r.y * scale),
      w: Math.ceil(r.w * scale),
      h: Math.ceil(r.h * scale),
    },
  ];
}

/** One still screen: a name and how to reach it from a freshly loaded page. */
export interface Screen {
  name: string;
  reach(cdp: Cdp): Promise<void>;
  /** Also mask Phaser's canvas (its content moves, e.g. an orbiting ball); DOM text stays compared. */
  maskGameCanvas?: boolean;
}

const SAVE_KEY = 'tachyons-journey.save';
const CHAPTER_ORDER = [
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
];

/** Page expression that writes a v1 save at a chapter step, or clears the save when null. */
export function seedExpression(chapterId: string, stepIndex: number): string {
  const save = {
    version: 1,
    chapterId,
    stepIndex,
    completedChapters: CHAPTER_ORDER.slice(0, Math.max(0, CHAPTER_ORDER.indexOf(chapterId))),
    ending: null,
    settings: {},
  };
  return `localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))})`;
}

const CLEAR_SAVE = `localStorage.removeItem(${JSON.stringify(SAVE_KEY)})`;

async function reloadWith(cdp: Cdp, expression: string): Promise<void> {
  await ev(cdp, expression);
  await cdp.send('Page.reload');
  await sleep(3000);
}

/** Seeds a save at the step, reloads, presses Continue and waits for the expected screen kind. */
async function reachSeeded(
  cdp: Cdp,
  chapterId: string,
  step: number,
  kind: string,
  settleMs = 1500,
): Promise<void> {
  await reloadWith(cdp, seedExpression(chapterId, step));
  await clickEl(cdp, CONTINUE_RE);
  await pollTrue(cdp, `__qa.screen().kind === ${JSON.stringify(kind)}`, 15_000);
  await sleep(settleMs);
}

export const SCREENS: Screen[] = [
  { name: 'title', reach: (cdp) => reloadWith(cdp, CLEAR_SAVE) },
  // Chapter 2, first story beat (step 0).
  { name: 'story-ch02', reach: (cdp) => reachSeeded(cdp, 'ch02-lost-and-alone', 0, 'story') },
  // Chapter 6, the timing-ring mini-game at its intro (step 4).
  {
    name: 'minigame-ch06',
    maskGameCanvas: true,
    reach: (cdp) => reachSeeded(cdp, 'ch06-circle-of-life', 4, 'mg-timing'),
  },
  // Same, then Space soon after the game starts: far too early for the far point, so a miss.
  {
    name: 'attempt-ch06',
    maskGameCanvas: true,
    reach: async (cdp) => {
      // No settle: the orbit is 3 s and the far point is at 1.5 s, so an early press always misses.
      await reachSeeded(cdp, 'ch06-circle-of-life', 4, 'mg-timing', 0);
      await press(cdp, ' ');
      await pollTrue(cdp, `!!document.querySelector('[data-attempt-panel]')`, 10_000);
      await sleep(800);
    },
  },
];

export function makeVisualSuite(
  platform: string = process.platform,
  update: boolean = process.argv.includes('--update'),
) {
  return async (cdp: Cdp, url: string, out: string): Promise<string[]> => {
    const problems: string[] = [];
    const dir = join(BASELINE_ROOT, platform);
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_HELPERS });
    for (const screen of SCREENS) {
      await cdp.send('Page.navigate', { url });
      await sleep(500);
      await screen.reach(cdp);
      const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as {
        data: string;
      };
      const png = Buffer.from(shot.data, 'base64');
      const file = join(dir, `${screen.name}.png`);
      if (update) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(file, png);
        console.log(`  updated ${file}`);
        continue;
      }
      if (!existsSync(file)) {
        if (platform === 'linux')
          problems.push(`${screen.name}: no baseline (run with --update on Linux)`);
        else console.log(`  ${screen.name}: skipped, no ${platform} baseline`);
        continue;
      }
      const actual = decodePng(png);
      const res = diffImages(decodePng(readFileSync(file)), actual, {
        tolerance: TOLERANCE,
        maxDiffPixels: MAX_DIFF_PIXELS,
        masks: [
          ...(await canvasMask(cdp, 1, 0)),
          ...(screen.maskGameCanvas ? await canvasMask(cdp, 1, 1) : []),
        ],
      });
      if (!res.ok) {
        writeFileSync(join(out, `${screen.name}-actual.png`), png);
        writeFileSync(join(out, `${screen.name}-diff.png`), encodePng(res.diffImage));
        problems.push(
          res.sizeMismatch
            ? `${screen.name}: size differs from baseline`
            : `${screen.name}: ${res.diffPixels} pixels differ (budget ${MAX_DIFF_PIXELS})`,
        );
      }
    }
    return problems;
  };
}

export const visual = makeVisualSuite();
