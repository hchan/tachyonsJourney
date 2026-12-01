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

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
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

/** Page rectangle of the first canvas in DOM order: the three.js back canvas sits behind Phaser's. */
async function backCanvasMask(cdp: Cdp, scale: number): Promise<Rect[]> {
  const r = await evalJson<{ x: number; y: number; w: number; h: number } | null>(
    cdp,
    `(() => { const c = document.querySelector('canvas'); if (!c) return null;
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
}

export const SCREENS: Screen[] = [{ name: 'title', reach: async () => sleep(3000) }];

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
    for (const screen of SCREENS) {
      await cdp.send('Page.navigate', { url });
      await screen.reach(cdp);
      const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
      const png = Buffer.from(shot.data, 'base64');
      const file = join(dir, `${screen.name}.png`);
      if (update) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(file, png);
        console.log(`  updated ${file}`);
        continue;
      }
      if (!existsSync(file)) {
        if (platform === 'linux') problems.push(`${screen.name}: no baseline (run with --update on Linux)`);
        else console.log(`  ${screen.name}: skipped, no ${platform} baseline`);
        continue;
      }
      const actual = decodePng(png);
      const res = diffImages(decodePng(readFileSync(file)), actual, {
        tolerance: TOLERANCE,
        maxDiffPixels: MAX_DIFF_PIXELS,
        masks: await backCanvasMask(cdp, 1),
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
