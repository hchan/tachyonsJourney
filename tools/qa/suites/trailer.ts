// trailer suite: the Title's "Watch the trailer" button in headless Chrome: skip, play to the end, and skip under
// reduced motion. DOM only (no VITE_E2E build). A missed wait is a problem string, never a throw or a hang.
// Run: corepack pnpm qa trailer --local
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Cdp } from '../cdp.ts';
import { PAGE_HELPERS, clickEl, ev, pollTrue, sleep } from '../helpers.ts';
import { consoleProblem, requestProblem, responseProblem } from './smoke.ts';

/** Copied from TITLE: TRAILER_BUTTON_TEXT in src/game/scenes/TitleScene.ts (tools do not import game code); the test checks they match. */
export const TRAILER_BUTTON_TEXT = 'Watch the trailer';
/** Sum of the `holdMs` of TRAILER_SHOTS in src/story/trailer.ts (normal motion); the test checks it. */
export const TRAILER_TOTAL_MS = 37_500;
/** The end-of-trailer wait: the trailer length plus 10 s. */
export const END_WAIT_BOUND_MS = TRAILER_TOTAL_MS + 10_000;
/** How long the Title may take to come back after Skip. */
export const SKIP_WAIT_MS = 10_000;
/** Late in the run (the last 15 s) an untagged shot is the final one. */
const LATE_MS = 15_000;
export const SHOT_EVERY_MS = 5000;
export const RUN_NAMES = ['skip', 'end', 'reduced-motion'] as const;

/** Problem string for a wait that timed out, or null when it was met. */
export function waitProblem(run: string, what: string, met: boolean): string | null {
  return met ? null : `${run}: timed out waiting for ${what}`;
}

/** Problem string when focus is not on the "Watch the trailer" button. `active` is the text of document.activeElement, or null. */
export function focusProblem(run: string, active: string | null): string | null {
  if (active === TRAILER_BUTTON_TEXT) return null;
  return `${run}: focus is on ${active === null ? 'nothing' : `"${active}"`}, not the "${TRAILER_BUTTON_TEXT}" button`;
}

/** Problem string when empty caption-tag elements are still displayed. `shown` is how many empty `[data-role="tag"]` elements have a computed display other than none. */
export function emptyTagProblem(run: string, shown: number): string | null {
  return shown === 0
    ? null
    : `${run}: ${shown} empty caption tag element(s) still displayed on the last shot`;
}

const EMPTY_TAGS_SHOWN = `(() => [...document.querySelectorAll('[data-role="tag"]')].filter((e) => !(e.textContent || '').trim() && getComputedStyle(e).display !== 'none').length)()`;
const UNTAGGED_CAPTION_SHOWN = `!!document.querySelector('[data-role="caption-text"]')?.textContent && [...document.querySelectorAll('[data-role="tag"]')].every((e) => !(e.textContent || '').trim())`;
const TITLE_BUTTON = `!!__qa.find('^${TRAILER_BUTTON_TEXT}$')`;
const SKIP_BUTTON = `!!__qa.find('^Skip( the trailer)?$')`;
const ACTIVE_TEXT = `(() => { const a = document.activeElement; return a && a !== document.body ? (a.textContent || '').trim() || a.getAttribute('aria-label') : null; })()`;

async function save(cdp: Cdp, dir: string, name: string, shots: string[]): Promise<void> {
  try {
    const s = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
    const file = join(dir, name);
    writeFileSync(file, Buffer.from(s.data, 'base64'));
    shots.push(file);
  } catch {
    /* a missed screenshot is not a trailer problem */
  }
}

/** Fresh load, wait for the Title button, click it, wait for Skip. Returns a problem or null. */
async function start(cdp: Cdp, url: string, run: string): Promise<string | null> {
  await cdp.send('Page.navigate', { url });
  const title = await pollTrue(cdp, TITLE_BUTTON, 20_000);
  const p = waitProblem(run, 'the Title', title);
  if (p) return p;
  await sleep(500);
  if (!(await clickEl(cdp, `^${TRAILER_BUTTON_TEXT}$`)))
    return `${run}: could not click "${TRAILER_BUTTON_TEXT}"`;
  return waitProblem(run, 'the trailer Skip button', await pollTrue(cdp, SKIP_BUTTON, 10_000));
}

async function backAtTitle(
  cdp: Cdp,
  run: string,
  bound: number,
  problems: string[],
): Promise<void> {
  const back = await pollTrue(cdp, `${TITLE_BUTTON} && !${SKIP_BUTTON}`, bound);
  const w = waitProblem(run, 'the Title to return', back);
  if (w) {
    problems.push(w);
    return;
  }
  await sleep(300);
  const f = focusProblem(run, await ev<string | null>(cdp, ACTIVE_TEXT));
  if (f) problems.push(f);
}

export const shots: string[] = [];

export async function trailer(cdp: Cdp, url: string, out: string): Promise<string[]> {
  const origin = new URL(url).origin;
  const problems: string[] = [];
  const add = (p: string | null): void => {
    if (p) problems.push(p);
  };
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p['exceptionDetails'] as { text?: string; exception?: { description?: string } };
    problems.push(`pageerror: ${d.exception?.description ?? d.text ?? '?'}`);
  });
  cdp.on('Runtime.consoleAPICalled', (p) =>
    add(
      consoleProblem(p['type'], (p['args'] as { value?: unknown; description?: string }[]) ?? []),
    ),
  );
  cdp.on('Network.requestWillBeSent', (p) =>
    add(requestProblem((p['request'] as { url: string }).url, origin)),
  );
  cdp.on('Network.responseReceived', (p) => {
    const r = p['response'] as { url: string; status: number };
    add(responseProblem(r.url, r.status));
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_HELPERS });
  const dir = join(out, 'trailer');
  mkdirSync(dir, { recursive: true });
  const taken: string[] = [];

  const skipRun = async (run: string, shot: string): Promise<void> => {
    const bad = await start(cdp, url, run);
    if (bad) {
      problems.push(bad);
      return;
    }
    await sleep(1000);
    await save(cdp, dir, shot, taken);
    if (!(await clickEl(cdp, '^Skip( the trailer)?$'))) {
      problems.push(`${run}: could not click Skip`);
      return;
    }
    await backAtTitle(cdp, run, SKIP_WAIT_MS, problems);
  };

  await skipRun('skip', 'skip.png');

  // Play to the end, a screenshot about every 5 s.
  {
    const run = 'end';
    const bad = await start(cdp, url, run);
    if (bad) problems.push(bad);
    else {
      const t0 = Date.now();
      let n = 0;
      let back = false;
      let tagChecked = false;
      while (Date.now() - t0 < END_WAIT_BOUND_MS && !back) {
        await sleep(SHOT_EVERY_MS);
        // The last shot has no tag: once an untagged caption is on screen late in the run, check the empty tag.
        if (!tagChecked && Date.now() - t0 > TRAILER_TOTAL_MS - LATE_MS) {
          const late = await pollTrue(cdp, UNTAGGED_CAPTION_SHOWN, LATE_MS);
          if (late) {
            tagChecked = true;
            await sleep(1000);
            await save(cdp, dir, 'end-title.png', taken);
            add(emptyTagProblem(run, await ev<number>(cdp, EMPTY_TAGS_SHOWN).catch(() => 0)));
          }
        }
        if (Date.now() - t0 < TRAILER_TOTAL_MS)
          await save(cdp, dir, `end-${String(++n).padStart(2, '0')}.png`, taken);
        back = await ev<boolean>(cdp, `${TITLE_BUTTON} && !${SKIP_BUTTON}`).catch(() => false);
      }
      await backAtTitle(cdp, run, Math.max(1000, END_WAIT_BOUND_MS - (Date.now() - t0)), problems);
    }
  }

  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await skipRun('reduced-motion', 'reduced-motion.png');
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  shots.splice(0, shots.length, ...taken);
  for (const f of taken) console.log(`  screenshot: ${f}`);
  return problems;
}
