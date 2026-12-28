// QA playthrough (T-0223), ported from the owner's pt.mjs.
// Plays the game from Title to the ending in headless Chrome and reports bugs:
//   - 20 Title enter/exit cycles must keep exactly one WebGL context and a flat memory baseline;
//   - renderer.info.memory (geometries, textures) must not grow within a story beat, and Title
//     after the ending must read the same as the first Title;
//   - no pageerror, console.error or off-origin request; no screen stuck for 120 s.
// Usage: node tools/qa/suites/playthrough.ts [--reduced] [--seed-save <chapterId>:<step>]
//        [--cycles 20] [--max-ms 1200000] [--chrome <path>] [--out <dir>]
// Needs a VITE_E2E=1 build; standalone mode builds and serves one, launches its OWN headless
// Chrome and kills only the PIDs it started. `export playthrough` has the runner's Suite shape.
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Cdp } from '../cdp.ts';
import { connectToPage } from '../cdp.ts';
import { launchChrome, resolveChromePath } from '../chrome.ts';
import {
  PAGE_HELPERS,
  buildAndServeE2E,
  clickEl,
  ev,
  flag,
  forceAnswerButton,
  keyEvent,
  ChapterMemory,
  memoryLeak,
  memoryOf,
  CONTINUE_RE,
  titleReturnLeak,
  installSignalCleanup,
  mouseClick,
  pollTrue,
  press,
  redshiftClick,
  screenOf,
  sleep,
  type Memory,
  type Screen,
} from '../helpers.ts';

export interface PlaythroughOptions {
  reduced: boolean;
  /** `<chapterId>:<stepIndex>`; presses Continue from a seeded save. */
  seedSave: string | null;
  cycles: number;
  maxMs: number;
  stuckMs: number;
}

export const DEFAULT_OPTIONS: PlaythroughOptions = {
  reduced: false,
  seedSave: null,
  cycles: 20,
  maxMs: 20 * 60 * 1000,
  stuckMs: 120_000,
};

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

const activeScene = (key: string): string =>
  `window.__tjProbe.scenes().some((s) => s.key === ${JSON.stringify(key)} && s.active)`;

function seedExpr(chapterId: string, stepIndex: number): string {
  const done = CHAPTER_ORDER.slice(0, Math.max(0, CHAPTER_ORDER.indexOf(chapterId)));
  const save = {
    version: 1,
    chapterId,
    stepIndex,
    completedChapters: done,
    ending: null,
    settings: {},
  };
  return `localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))})`;
}

export async function runPlaythrough(
  cdp: Cdp,
  url: string,
  out: string,
  opts: PlaythroughOptions,
): Promise<string[]> {
  const t0 = Date.now();
  const problems: string[] = [];
  const bug = (msg: string): void => {
    console.log(`  BUG ${msg}`);
    problems.push(msg);
  };
  const log = (msg: string): void =>
    console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${msg}`);
  const origin = new URL(url).origin;
  let shotN = 0;
  const shot = async (name: string): Promise<void> => {
    const r = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
    writeFileSync(
      join(out, `${String(++shotN).padStart(3, '0')}-${name}.png`),
      Buffer.from(r.data, 'base64'),
    );
  };

  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p['exceptionDetails'] as { text?: string; exception?: { description?: string } };
    bug(`pageerror: ${(d.exception?.description ?? d.text ?? '?').slice(0, 300)}`);
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p['type'] !== 'error') return;
    const args = (p['args'] as { value?: unknown; description?: string }[]) ?? [];
    bug(
      `console.error: ${args
        .map((a) => a.value ?? a.description)
        .join(' ')
        .slice(0, 300)}`,
    );
  });
  cdp.on('Network.requestWillBeSent', (p) => {
    const u = (p['request'] as { url: string }).url;
    if (
      !u.startsWith(origin) &&
      !u.startsWith('data:') &&
      !u.startsWith('blob:') &&
      u !== 'about:blank'
    )
      bug(`off-origin request: ${u}`);
  });
  cdp.on('Network.responseReceived', (p) => {
    const r = p['response'] as { url: string; status: number };
    if (r.status >= 400) bug(`HTTP ${r.status}: ${r.url}`);
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_HELPERS });
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });
  if (opts.reduced) {
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
  }

  const load = async (): Promise<void> => {
    await cdp.send('Page.navigate', { url });
    if (!(await pollTrue(cdp, `!!window.__tjProbe && ${activeScene('title')}`, 30_000)))
      throw new Error('Title never appeared (is this a VITE_E2E=1 build?)');
    await sleep(1500);
  };

  await load();
  const baseline: Memory | null = await memoryOf(cdp);
  log(`baseline memory ${JSON.stringify(baseline)}`);

  // ---- Phase 1: Title enter/exit cycles, one WebGL context, flat memory ----
  if (opts.cycles > 0) {
    await ev(cdp, seedExpr('ch02-lost-and-alone', 0));
    await load();
    for (let c = 1; c <= opts.cycles; c++) {
      if (!(await clickEl(cdp, '^Continue'))) throw new Error(`cycle ${c}: no Continue button`);
      if (!(await pollTrue(cdp, activeScene('story'), 20_000)))
        throw new Error(`cycle ${c}: story never started`);
      await sleep(400);
      await press(cdp, 'Escape');
      if (!(await pollTrue(cdp, `!!__qa.find('^Exit to title$')`, 10_000)))
        throw new Error(`cycle ${c}: no Exit to title`);
      await clickEl(cdp, '^Exit to title$');
      await sleep(400);
      await clickEl(cdp, '^Yes, go back$');
      if (!(await pollTrue(cdp, activeScene('title'), 20_000)))
        throw new Error(`cycle ${c}: Title did not return`);
      await sleep(400);
      const contexts = await ev<number>(cdp, 'window.__tjProbe.contexts()');
      if (contexts !== 1)
        bug(`cycle ${c}: ${contexts} WebGL contexts at Title, expected exactly 1`);
    }
    const leak = memoryLeak(baseline, await memoryOf(cdp));
    if (leak) bug(`after ${opts.cycles} Title cycles memory did not return to baseline: ${leak}`);
    log(`${opts.cycles} Title cycles done`);
    await ev(cdp, `localStorage.removeItem(${JSON.stringify(SAVE_KEY)})`);
    await load();
  }

  // ---- Phase 2: the playthrough ----
  if (opts.seedSave) {
    const [chapterId = '', step = '0'] = opts.seedSave.split(':');
    await ev(cdp, seedExpr(chapterId, Number(step)));
    await load();
    await clickEl(cdp, CONTINUE_RE);
  } else {
    await clickEl(cdp, '^New game$');
    await sleep(500);
    if ((await screenOf(cdp)).buttons.includes('Yes')) await clickEl(cdp, '^Yes$');
  }

  const chaptersSeen: string[] = [];
  /** Per-beat memory: only readings from the same story beat are comparable (T-2113). */
  const chapterMemory = new ChapterMemory();
  let lastChapter: string | null = null;
  let lastSig = '';
  let sigSince = Date.now();
  let mg: MgState = { key: '', clickedSkip: false, skipAt: 0, openedAt: 0 };
  const openingShots = new Set<string>();
  let ended = false;
  const checkLeft = (left: string, where: string, leak: string | null): void => {
    log(`left ${left} (${where}): ${leak ?? 'memory steady within the beat'}`);
    if (leak) bug(`memory grew while in ${leak}`);
  };

  while (Date.now() - t0 < opts.maxMs) {
    const s = await screenOf(cdp).catch(() => null);
    if (!s) {
      await sleep(300);
      continue;
    }
    const ch = s.save?.chapterId ?? '?';
    const sig = `${s.kind}|${s.line ?? s.text.slice(0, 120)}|${ch}|${s.save?.stepIndex}`;
    if (sig !== lastSig) {
      lastSig = sig;
      sigSince = Date.now();
    } else if (Date.now() - sigSince > opts.stuckMs) {
      await shot(`stuck-${ch}-${s.kind}`);
      bug(`stuck on ${s.kind} in ${ch} for ${opts.stuckMs / 1000}s: ${s.text.slice(0, 120)}`);
      break;
    }

    if (s.kind === 'ending') {
      await sleep(1500);
      await shot('ending');
      if (chapterMemory.current) checkLeft(chapterMemory.current, 'ending', chapterMemory.leak());
      log('ending reached');
      ended = true;
      break;
    }
    if (s.kind === 'title') {
      await shot(`unexpected-title-${ch}`);
      bug(`returned to Title unexpectedly in ${ch}`);
      if (!(await clickEl(cdp, CONTINUE_RE))) break;
      await sleep(800);
      continue;
    }
    if (s.kind === 'story') {
      const left = chapterMemory.current;
      const leak = await chapterMemory.read(
        ch,
        s.save?.stepIndex,
        () => memoryOf(cdp),
        () => sleep(BEAT_SETTLE_MS),
      );
      if (left && left !== chapterMemory.current)
        checkLeft(left, `now in ${chapterMemory.current}`, leak);
      if (ch !== lastChapter) {
        chaptersSeen.push(ch);
        lastChapter = ch;
        await shot(`${ch}-first-beat`);
      }
      const box = await ev<{ x: number; y: number; hittable: boolean } | null>(
        cdp,
        `(() => { const el = document.querySelector('.dialogue-box'); return el && __qa.centre(el); })()`,
      );
      if (box?.hittable && box.y < 720) await mouseClick(cdp, box.x, box.y);
      else {
        await ev(cdp, `document.querySelector('.dialogue-box')?.focus()`);
        await press(cdp, 'Enter');
      }
      await sleep(120);
      continue;
    }
    if (s.kind === 'bigbang') {
      await sleep(2500);
      await clickEl(cdp, '^Skip$');
      await sleep(800);
      continue;
    }
    if (s.kind === 'facts') {
      if (!(await clickEl(cdp, '.', 'section[aria-label="Fact card"]'))) await press(cdp, 'Enter');
      await sleep(400);
      continue;
    }
    if (s.kind === 'choice') {
      // Phase Transition path: first option of question 1, then "It changes into something new".
      const scope = 'section';
      if (!(await clickEl(cdp, '^Continue$', scope))) {
        const re = /Far in the future/.test(s.text) ? '^It changes' : '^Stays the same';
        if (!(await clickEl(cdp, re, scope))) await clickEl(cdp, '.', scope);
      }
      await sleep(400);
      continue;
    }
    if (s.kind === 'dialog') {
      // The chapter opening card (T-0926) is a dialog with a Continue button: click it.
      const cardShot = openingCardShot(ch, openingShots);
      if (cardShot) {
        const hasQuote = await ev(
          cdp,
          `!!document.querySelector('.chapter-opening .chapter-opening__quote')`,
        );
        await pollTrue(
          cdp,
          `parseFloat(getComputedStyle(document.querySelector('.chapter-opening')).opacity) >= 1`,
          OPENING_FADE_WAIT_MS,
        );
        await shot(cardShot);
        if (!hasQuote) bug(`the opening card in ${ch} has no quote`);
      }
      if (await clickEl(cdp, '^Continue$', 'section')) {
        await sleep(500);
        continue;
      }
      await shot(`unexpected-dialog-${ch}`);
      bug(`unexpected dialog open in ${ch}: ${s.text.slice(0, 120)}`);
      await press(cdp, 'Escape');
      await sleep(500);
      continue;
    }
    if (s.kind.startsWith('mg-')) {
      const key = `${ch}:${s.save?.stepIndex}`;
      if (mg.key !== key) {
        mg = { key, clickedSkip: false, skipAt: 0, openedAt: Date.now() };
        await sleep(1500);
        await shot(`${ch}-${s.kind}`);
        log(`mini-game ${s.kind} in ${ch}`);
      }
      if (miniGameOverCap(mg.openedAt, Date.now(), MINI_GAME_CAP_MS)) {
        await shot(`stuck-${ch}-${s.kind}`);
        bug(
          `${s.kind} in ${ch} open for over ${MINI_GAME_CAP_MS / 1000}s: ${s.text.slice(0, 120)}`,
        );
        break;
      }
      mg = await playMini(cdp, s, ch, mg, bug);
      continue;
    }
    await sleep(250);
  }
  if (!ended) bug('the run did not reach the ending');
  else {
    // The ending's Back to title must leave the same memory as the first Title reading.
    if (!(await clickEl(cdp, '^Back to title$'))) bug('the ending has no Back to title button');
    else if (!(await pollTrue(cdp, activeScene('title'), 20_000)))
      bug('Back to title from the ending never reached Title');
    else {
      await sleep(1500);
      const leak = titleReturnLeak(baseline, await memoryOf(cdp));
      log(`Title after the ending: ${leak ?? 'memory equals the first Title reading'}`);
      if (leak)
        bug(`memory at Title after the ending differs from the first Title reading: ${leak}`);
    }
  }
  if (!(chaptersSeen.length > 0)) bug('no chapter story was ever seen');
  log(`chapters seen: ${chaptersSeen.join(', ')}`);
  return problems;
}

/** A new beat waits this long before its baseline, so the old stage is not counted. */
const BEAT_SETTLE_MS = 1200;

/** Max wait for the opening card's 600 ms opacity fade-in to finish before its screenshot (T-1580). */
export const OPENING_FADE_WAIT_MS = 1500;

/**
 * The screenshot name for a chapter's opening card, once per chapter (T-1571). Records the
 * chapter in `seen`; returns null on a repeat or an unknown chapter (`?`).
 */
export function openingCardShot(ch: string, seen: Set<string>): string | null {
  if (ch === '?' || seen.has(ch)) return null;
  seen.add(ch);
  return `${ch}-opening-card`;
}

type MgState = { key: string; clickedSkip: boolean; skipAt: number; openedAt: number };

/** One mini-game step may stay open this long even while its text keeps changing (T-1519). */
export const MINI_GAME_CAP_MS = 240_000;

/** True once a mini-game step has been open longer than the cap. An unset start never trips. */
export function miniGameOverCap(openedAt: number, now: number, capMs: number): boolean {
  return openedAt > 0 && now - openedAt > capMs;
}

/**
 * Regex for one Star Kitchen tile's aria-label, "row R, column C, <name>" (StarKitchenGame.ts).
 * `__qa.find` searches for buttons inside the scope, so the bot scopes to the grid and matches
 * the label. Row and column are 1-based over a 5-wide grid.
 */
export function kitchenTileLabel(index: number): string {
  return `^row ${Math.floor(index / 5) + 1}, column ${(index % 5) + 1},`;
}

/**
 * Star Kitchen bot: which two tiles to click. `labels` are the 25 tile texts in grid order
 * ("● H", "■ D", "▲ He-3"). Prefers helium-3 twins (they finish a helium-4), then D beside H,
 * then H beside H, the same pairs `fuse` in src/core/fusionChain.ts accepts. Null if none.
 */
export function kitchenTilePair(labels: readonly string[]): [number, number] | null {
  const GRID = 5;
  const kind = labels.map((l) =>
    /He-3/.test(l) ? 'He3' : /D/.test(l) ? 'D' : /H/.test(l) ? 'H' : '?',
  );
  const pairs: [number, number][] = [];
  for (let i = 0; i < kind.length; i++) {
    if (i % GRID < GRID - 1 && i + 1 < kind.length) pairs.push([i, i + 1]);
    if (i + GRID < kind.length) pairs.push([i, i + GRID]);
  }
  const rank = (a: string, b: string): number =>
    a === 'He3' && b === 'He3'
      ? 0
      : (a === 'D' && b === 'H') || (a === 'H' && b === 'D')
        ? 1
        : a === 'H' && b === 'H'
          ? 2
          : 9;
  let best: [number, number] | null = null;
  let bestRank = 9;
  for (const [a, b] of pairs) {
    const r = rank(kind[a] as string, kind[b] as string);
    if (r < bestRank) {
      bestRank = r;
      best = [a, b];
    }
  }
  return best;
}

/**
 * Strong visible lines per element, in nm. A copy of ELEMENT_LINES_NM in src/core/spectralLines.ts:
 * node cannot import that file (its `./rng` import has no extension), and a test compares the two.
 */
export const BARCODE_LINES_NM: Readonly<Record<string, readonly number[]>> = {
  hydrogen: [656.3, 486.1, 434.0, 410.2],
  helium: [587.6, 501.6, 447.1, 402.6],
  sodium: [615.4, 589.0, 589.6, 568.8],
  calcium: [430.8, 422.7, 396.8, 393.4],
};

/** The element buttons in game order, with their labels ("1 Hydrogen"). */
const BARCODE_ORDER = ['hydrogen', 'helium', 'sodium', 'calcium'] as const;

/** The two status phrases StarBarcodeGame's miss line carries; a test pins them. */
export const BARCODE_EXTRA_RE = /adds a line the star does not have/;
export const BARCODE_NEAR_RE = /Look near (\d+) nm/;
/** Misses allowed per round before Skip is taken (a hydrogen+calcium star needs 2). */
export const BARCODE_MAX_MISSES = 8;
const BARCODE_MISS_RE = /^Not quite/;

export interface BarcodeMemory {
  round: string;
  known: string[];
  out: string[];
  /** Misses seen this round; past BARCODE_MAX_MISSES the bot gives up and takes Skip. */
  misses?: number;
}

export interface BarcodeView {
  /** Pressed element ids, in button order. */
  pressed: readonly string[];
  roundText: string;
  status: string;
}

export type BarcodeAction =
  { kind: 'press'; element: string } | { kind: 'check' } | { kind: 'retry' };

/** The element whose line sits nearest to `nm`. */
export function barcodeElementNear(nm: number): string {
  let best = BARCODE_ORDER[0] as string;
  let bestD = Infinity;
  for (const e of BARCODE_ORDER) {
    for (const l of BARCODE_LINES_NM[e]!) {
      const d = Math.abs(l - nm);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
  }
  return best;
}

/** The button label regex for an element. */
export function barcodeLabel(element: string): string {
  return `^${BARCODE_ORDER.indexOf(element as (typeof BARCODE_ORDER)[number]) + 1} `;
}

/**
 * Star Barcode solver: the next action from the DOM (pressed buttons, round line, status line).
 * A miss names the first missing element's nearest line ("Look near N nm": that element is in)
 * and, with a lone pick, whether that pick is wrong ("adds a line": it is out). Memory resets
 * when the round line changes. After a miss it asks to Retry; then it presses each known-in
 * element and Checks, trying an untested element alone when nothing is known.
 */
export function barcodeNext(memory: BarcodeMemory, view: BarcodeView): BarcodeAction {
  if (memory.round !== view.roundText) {
    memory.round = view.roundText;
    memory.known = [];
    memory.out = [];
    memory.misses = 0;
  }
  const add = (list: string[], e: string): void => {
    if (!list.includes(e)) list.push(e);
  };
  if (BARCODE_MISS_RE.test(view.status)) {
    const near = BARCODE_NEAR_RE.exec(view.status);
    if (near) add(memory.known, barcodeElementNear(Number(near[1])));
    if (view.pressed.length === 1) {
      const lone = view.pressed[0]!;
      if (BARCODE_EXTRA_RE.test(view.status)) add(memory.out, lone);
      else add(memory.known, lone);
    }
    memory.misses = (memory.misses ?? 0) + 1;
    return { kind: 'retry' };
  }
  const want = memory.known.filter((e) => !memory.out.includes(e));
  const missing = want.find((e) => !view.pressed.includes(e));
  if (missing) return { kind: 'press', element: missing };
  if (want.length === 0 && view.pressed.length === 0) {
    const probe = BARCODE_ORDER.find((e) => !memory.out.includes(e)) ?? BARCODE_ORDER[0];
    return { kind: 'press', element: probe };
  }
  return { kind: 'check' };
}

/** Fossil names oldest first, as FossilLayersGame shows them (src/core/fossilLayers.ts). */
const FOSSIL_OLDEST_FIRST = ['Trilobite', 'Dimetrodon', 'Stegosaurus', 'T. rex', 'Woolly mammoth'];

const escapeRe = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Fossil layers bot: the next click, from the card name texts ("Trilobite", "T. rex (picked)",
 * "Dimetrodon (placed)") in deck order. A picked card goes to its layer (oldest at the bottom,
 * layer 1, ranked among the dealt fossils); else the first unplaced card is picked. Every
 * placement is right, so the stack wins. Null when nothing is left to click (the dig runs).
 */
export function fossilMove(texts: readonly string[]): string | null {
  const parse = (t: string): { name: string; note: string } => {
    const m = /^(.*?)(?: \((placed|picked)\))?$/.exec(t.trim());
    return { name: m?.[1] ?? t.trim(), note: m?.[2] ?? '' };
  };
  const cards = texts.map(parse);
  const rank = (name: string): number =>
    cards
      .map((c) => FOSSIL_OLDEST_FIRST.indexOf(c.name))
      .filter((r) => r < FOSSIL_OLDEST_FIRST.indexOf(name)).length;
  const picked = cards.find((c) => c.note === 'picked');
  if (picked) return `^Layer ${rank(picked.name) + 1} of `;
  const next = cards.find((c) => c.note === '');
  return next ? `^Fossil: ${escapeRe(next.name)}$` : null;
}

/** Barcode solver memory, shared across the run (it resets itself when the round changes). */
const barcodeMem: BarcodeMemory = { round: '', known: [], out: [] };

/** The label of the button a won mini-game may wait on. */
const KEEP_GOING = 'Keep going';
/** Waited before that press: a game ignores one that comes within 800 ms of the win. */
const KEEP_GOING_WAIT_MS = 900;

/**
 * One mini-game step. Keep going first; otherwise fail on purpose until Skip is offered, then
 * take it (nobody loses for good). Exported for its test.
 */
export async function playMini(
  cdp: Cdp,
  s: Screen,
  ch: string,
  mg: MgState,
  bug: (m: string) => void,
): Promise<MgState> {
  const b = s.buttons;
  if (b.includes(KEEP_GOING)) {
    await sleep(KEEP_GOING_WAIT_MS);
    await clickEl(cdp, `^${KEEP_GOING}$`);
    await sleep(500);
    return mg;
  }
  const skip = b.find((x) => /^(Skip|Skip this game|Skip for now)$/.test(x));
  // The barcode bot prefers Retry over Skip while it is still solving.
  const solving = s.kind === 'mg-barcode' && (barcodeMem.misses ?? 0) < BARCODE_MAX_MISSES;
  if (skip && !mg.clickedSkip && !solving) {
    await clickEl(cdp, `^${skip}$`);
    await sleep(800);
    return { ...mg, clickedSkip: true, skipAt: Date.now() };
  }
  if (mg.clickedSkip && Date.now() - mg.skipAt > 5000) {
    bug(`pressed Skip in ${ch} but the mini-game did not finish`);
    return { ...mg, clickedSkip: false };
  }
  const retry = b.find((x) => /^(Try again|Retry|Start again)$/.test(x));
  switch (s.kind) {
    case 'mg-placeholder':
      await clickEl(cdp, '^(Done|Continue)$', '[data-placeholder-minigame]');
      await sleep(600);
      break;
    case 'mg-colourpick': {
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(300);
        break;
      }
      const c = await ev<{ x: number; y: number } | null>(
        cdp,
        `(() => { const el = [...document.querySelectorAll('[aria-label=Particles] button')].find((x) => !/star/.test(x.getAttribute('aria-label'))); return el && __qa.centre(el); })()`,
      );
      if (c) await mouseClick(cdp, c.x, c.y);
      await sleep(400);
      break;
    }
    case 'mg-ratio':
      // The mixer hides while the miss panel is open: retry first.
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(400);
        break;
      }
      for (const l of [
        '\\+ Dark matter',
        '\\+ Dark matter',
        '\\+ Dark matter',
        '\\+ Dark energy',
      ]) {
        await clickEl(cdp, `^${l}$`);
        await sleep(120);
      }
      await clickEl(cdp, '^Mix it$');
      await sleep(500);
      break;
    case 'mg-fusion':
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(600);
        break;
      }
      await press(cdp, 'l');
      await press(cdp, 'h');
      await sleep(3500);
      break;
    case 'mg-timing':
      // After a miss, taps do nothing until Try again (TimingRingGame.ts).
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(300);
        break;
      }
      await press(cdp, ' ');
      await sleep(700);
      break;
    case 'mg-zone-hold':
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(300);
      }
      await keyEvent(cdp, 'down', 'ArrowLeft');
      await sleep(2500);
      await keyEvent(cdp, 'up', 'ArrowLeft');
      break;
    case 'mg-zone-push':
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(300);
      }
      // Click Shoot: a Space keydown is ignored while a button (Menu, Skip) holds focus.
      await clickEl(cdp, zonePushShoot());
      await sleep(1500);
      break;
    case 'mg-platformer':
      // Walk off the ledge: falls respawn, and every few falls count as a miss.
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(300);
      }
      await keyEvent(cdp, 'down', 'ArrowLeft');
      await press(cdp, ' ');
      await sleep(2500);
      await keyEvent(cdp, 'up', 'ArrowLeft');
      break;
    case 'mg-string':
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(300);
      }
      // StringGame.ts: two Space/Enter tugs open the glide, then up/down steer. Space is a
      // no-op once the glide starts; a stuck game falls back to the Skip button via retry.
      await press(cdp, ' ');
      await sleep(300);
      await press(cdp, ' ');
      await sleep(300);
      await keyEvent(cdp, 'down', 'ArrowDown');
      await sleep(1200);
      await keyEvent(cdp, 'up', 'ArrowDown');
      break;
    case 'mg-redshift': {
      const t = redshiftClick(retry);
      await clickEl(cdp, t.re, t.scope);
      await sleep(700);
      break;
    }
    case 'mg-force': {
      // Skip is taken at the top when offered. A wrong pick opens the shared panel, so retry
      // (looked up unscoped); otherwise answer from the question text, or press any direction
      // button when it cannot be read.
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(400);
        break;
      }
      const question = await ev<string>(
        cdp,
        `(document.querySelector('[data-force-question]') || {}).textContent || ''`,
      );
      const re = forceAnswerButton(question ?? '') ?? '.';
      await clickEl(cdp, re, '[data-force-ui] [role="group"]');
      await sleep(500);
      break;
    }
    case 'mg-kitchen': {
      // Fuse toward helium-4. If the attempt panel is up, retry (Skip is taken at the top).
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(400);
        break;
      }
      const labels = await ev<string[]>(
        cdp,
        `[...document.querySelectorAll('[data-kitchen-tile]')].map((b) => b.textContent || '')`,
      );
      const pair = kitchenTilePair(labels ?? []);
      if (!pair) {
        await clickEl(cdp, '', '[data-kitchen-ui]');
        await sleep(700);
        break;
      }
      for (const i of pair) {
        await clickEl(cdp, kitchenTileLabel(i), '[data-kitchen-grid]');
        await sleep(150);
      }
      await sleep(500);
      break;
    }
    case 'mg-barcode': {
      // Solve the star from the miss hints (barcodeNext); the Skip at the top stays the backstop.
      const dom = await ev<{ pressed: string[]; round: string; status: string }>(
        cdp,
        `({ pressed: [...document.querySelectorAll('[data-element]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('data-element')), round: (document.querySelector('[data-barcode-round]') || {}).textContent || '', status: (document.querySelector('[data-barcode-status]') || {}).textContent || '' })`,
      );
      const act = barcodeNext(barcodeMem, {
        pressed: dom?.pressed ?? [],
        roundText: dom?.round ?? '',
        status: dom?.status ?? '',
      });
      if (act.kind === 'retry') {
        await clickEl(cdp, `^${retry ?? 'Try again'}$`);
        await sleep(400);
        break;
      }
      const re = act.kind === 'check' ? '^Check$' : barcodeLabel(act.element);
      await clickEl(cdp, re, '[data-barcode-ui]');
      await sleep(600);
      break;
    }
    case 'mg-fossil': {
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(400);
        break;
      }
      const names = await ev<string[]>(
        cdp,
        `[...document.querySelectorAll('[data-fossil-name]')].map((s) => s.textContent || '')`,
      );
      const move = fossilMove(names ?? []);
      if (!move) {
        await sleep(1000);
        break;
      }
      await clickEl(cdp, move, '[data-fossil-ui]');
      await sleep(400);
      break;
    }
    case 'mg-spin': {
      // No bot for these yet: click Try again if shown, else the first enabled button in the
      // game root, so the Skip path ends the game.
      const target = fallbackClick(s.kind, retry);
      await clickEl(cdp, target.re, target.scope);
      await sleep(700);
      break;
    }
    default:
      if (retry) {
        await clickEl(cdp, `^${retry}$`);
        await sleep(300);
      } else await sleep(1000);
  }
  return mg;
}

/**
 * What the no-bot mini-games click: Try again when shown, else the first enabled button in the
 * game root. The attempt panel (Try again, Skip for now) is mounted beside the game root, not
 * inside it, so a retry must be looked up unscoped or it is never found and the game stalls.
 */
export function fallbackClick(
  kind: string,
  retry: string | undefined,
): { re: string; scope: string } | { re: string; scope: null } {
  if (retry) return { re: `^${retry}$`, scope: null };
  return { re: '', scope: `[data-${kind.slice(3)}-ui]` };
}

/** The button the ch07 bot presses to shoot; a click works whichever element has focus. */
export function zonePushShoot(): string {
  return '^Shoot$';
}

/** The runner's Suite shape: (cdp, url, out) -> problems. Reads flags from process.argv. */
export const playthrough = (cdp: Cdp, url: string, out: string): Promise<string[]> =>
  runPlaythrough(cdp, url, out, optionsFromArgv());

export function optionsFromArgv(argv = process.argv): PlaythroughOptions {
  return {
    reduced: argv.includes('--reduced'),
    seedSave: flag('--seed-save', argv) ?? null,
    cycles: Number(flag('--cycles', argv) ?? DEFAULT_OPTIONS.cycles),
    maxMs: Number(flag('--max-ms', argv) ?? DEFAULT_OPTIONS.maxMs),
    stuckMs: DEFAULT_OPTIONS.stuckMs,
  };
}

async function main(): Promise<number> {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const out = resolve(flag('--out') ?? join(homedir(), '.scratch', 'qa', `play-${stamp}`));
  mkdirSync(out, { recursive: true });
  const closers: (() => unknown)[] = [];
  const signals = installSignalCleanup(closers);
  const served = await buildAndServeE2E(out, (stop) => closers.push(stop));
  if (signals.interrupted() !== null) return signals.interrupted() as number;
  if (!served) {
    console.error('could not build or serve the VITE_E2E build');
    return 2;
  }
  const chrome = await launchChrome({
    chromePath: resolveChromePath(flag('--chrome')),
    outDir: out,
  });
  closers.push(() => chrome.close());
  let problems: string[];
  try {
    const cdp = await connectToPage(chrome.port);
    try {
      problems = await playthrough(cdp, served.url, out);
    } catch (e) {
      problems = [`fatal: ${(e as Error).message}`];
    } finally {
      cdp.close();
    }
  } finally {
    await chrome.close();
    served.stop();
  }
  const interrupted = signals.interrupted();
  if (interrupted !== null) return interrupted;
  writeFileSync(
    join(out, 'report.json'),
    JSON.stringify({ ok: problems.length === 0, problems }, null, 2),
  );
  console.log(`playthrough: ${problems.length === 0 ? 'ok' : 'FAIL'}`);
  for (const p of problems) console.log(`  ${p}`);
  console.log(`report: ${join(out, 'report.json')}`);
  return problems.length === 0 ? 0 : 1;
}

if (import.meta.main) {
  process.exit(await main());
}
