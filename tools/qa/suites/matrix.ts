// QA matrix (T-0224): two-canvas alignment at every T-0210 size, in a real headless Chrome.
// Per size and screen (title, first story screen, pause): back canvas box equals the Phaser canvas
// box within 1 CSS px, buffer about CSS width x DPR up to the cap, overlays inside the canvas box,
// buttons >= 44 px. Also a no-WebGL2 case. Layout only, never fps (SwiftShader is too slow).
// Needs a VITE_E2E=1 build (window.__tjProbe); `qa matrix` builds one.
import type { Cdp } from '../cdp.ts';
import { CONTINUE_RE, PAGE_HELPERS, clickEl, ev, pollTrue, press, sleep } from '../helpers.ts';
import { seedExpression } from './visual.ts';
import { SIZES, checkBuffer, checkMeasure, type Measure, type MatrixSize } from '../resolutions.ts';

/** Overlay selector used by MEASURE; the opening card uses aria-labelledby, not aria-label. */
export const OVERLAY_SELECTOR =
  'section[aria-label], .chapter-opening, .dialogue-box, [role=dialog]';
/** First screen after New game: the opening card (T-0926), the dialogue box or the Big Bang skip. */
export const FIRST_SCREEN_SELECTOR =
  '.chapter-opening, .dialogue-box, button[aria-label="Skip the Big Bang"]';
/** Title/opening Continue buttons read "Continue: Chapter N, Title". */
export const CONTINUE_FALLBACK = CONTINUE_RE;

const MEASURE = `(() => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
  const b = window.__tjProbe.boxes();
  const three = document.querySelector('#three-layer canvas');
  const threeShown = three && __qa.vis(three);
  const label = (el) => ((el.textContent || '').trim() || el.getAttribute('aria-label') || el.tagName).slice(0, 40);
  const ov = [...document.querySelectorAll(${JSON.stringify(OVERLAY_SELECTOR)})].filter((e) => __qa.vis(e));
  return {
    phaser: b.phaser,
    three: threeShown ? box(three) : null,
    threeBuffer: threeShown ? { width: three.width, height: three.height } : null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    overlays: ov.map((e) => ({ label: e.getAttribute('aria-label') || e.className || e.tagName, box: box(e), modal: e.matches('[role=dialog],[role=alertdialog]'), sheet: e.matches('.dialogue-box') })),
    buttons: [...document.querySelectorAll('button,input,a[href]')].filter((e) => __qa.vis(e)).map((e) => ({ label: label(e), box: box(e) })),
  };
})()`;

const NO_WEBGL2 = `(() => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    return t === 'webgl2' ? null : orig.call(this, t, ...a);
  };
})(); true;`;

interface Row {
  size: string;
  screen: string;
  buffer: string;
  hard: string[];
}

/** The Title's start-over confirm button (TITLE_TEXTS.yes in src/game/scenes/TitleScene.ts). */
export const CONFIRM_YES = '^Yes$';

export interface TitleIo {
  click(re: string): Promise<boolean>;
  /** Wait up to `ms` for a visible control matching `re`. */
  appears(re: string, ms: number): Promise<boolean>;
}

/**
 * Start the story from Title. The suites share one Chrome profile, so a save may exist and New game
 * then asks "start over?": answer Yes. With no save there is no confirm and nothing more to click.
 * Falls back to Continue when there is no New game button. Returns false if neither was clickable.
 */
export async function startFromTitle(io: TitleIo): Promise<boolean> {
  if (await io.click('^New game$')) {
    if (await io.appears(CONFIRM_YES, 1500)) await io.click(CONFIRM_YES);
    return true;
  }
  return io.click(CONTINUE_FALLBACK);
}

export interface LoadIo {
  navigate(): Promise<void>;
  /** Poll for the Title; true when it showed up. */
  titleAppears(): Promise<boolean>;
}

/**
 * Load the page and wait for the Title. A failed dynamic-import chunk fetch never recovers by
 * polling, so when the first wait fails reload once and wait again. Page errors are logged by the
 * suite as they happen, so a real break still shows if both tries fail.
 */
export async function loadTitle(io: LoadIo): Promise<boolean> {
  await io.navigate();
  if (await io.titleAppears()) return true;
  await io.navigate();
  return io.titleAppears();
}

export async function matrix(cdp: Cdp, url: string): Promise<string[]> {
  const problems: string[] = [];
  const rows: Row[] = [];
  const bug = (msg: string): void => {
    console.log(`  BUG ${msg}`);
    problems.push(msg);
  };
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p['exceptionDetails'] as { text?: string; exception?: { description?: string } };
    bug(`pageerror: ${(d.exception?.description ?? d.text ?? '?').slice(0, 300)}`);
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_HELPERS });
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });

  const measure = async (s: MatrixSize, screen: string): Promise<void> => {
    await sleep(500);
    const m = await ev<Measure>(cdp, MEASURE);
    const buf = checkBuffer(m, s.dpr);
    const found = checkMeasure(m);
    const hard = [...buf, ...found.hard, ...found.soft];
    rows.push({
      size: `${s.name}@${s.dpr}`,
      screen,
      buffer: `${m.phaser.buffer.width}x${m.phaser.buffer.height}`,
      hard,
    });
  };

  const title = `window.__tjProbe && window.__tjProbe.scenes().some((x) => x.key === 'title' && x.active)`;
  for (const s of SIZES) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: s.width,
      height: s.height,
      deviceScaleFactor: s.dpr,
      mobile: false,
    });
    const loaded = await loadTitle({
      navigate: async () => {
        await cdp.send('Page.navigate', { url });
      },
      titleAppears: () => pollTrue(cdp, title, 60_000),
    });
    if (!loaded) {
      bug(`${s.name}@${s.dpr}: Title never appeared`);
      continue;
    }
    await sleep(1500);
    await measure(s, 'title');
    // Live resize: shrink to the first size and back, the canvases must follow.
    const io: TitleIo = {
      click: (re) => clickEl(cdp, re),
      appears: (re, ms) => pollTrue(cdp, `!!__qa.find(${JSON.stringify(re)})`, ms),
    };
    if (await startFromTitle(io)) {
      if (
        await pollTrue(
          cdp,
          `!!document.querySelector(${JSON.stringify(FIRST_SCREEN_SELECTOR)})`,
          30_000,
        )
      ) {
        await measure(s, 'first screen');
        // Dismiss the opening card so the pause check still runs over the dialogue box.
        if (await pollTrue(cdp, `!!document.querySelector('.chapter-opening')`, 500)) {
          await clickEl(cdp, CONTINUE_RE, '.chapter-opening');
          if (!(await pollTrue(cdp, `!!document.querySelector('.dialogue-box')`, 15_000)))
            bug(`${s.name}@${s.dpr}: no dialogue box after the opening card`);
        }
        await press(cdp, 'Escape');
        if (await pollTrue(cdp, `!!__qa.find('^Exit to title$')`, 10_000)) {
          await measure(s, 'pause');
          // Portrait phone only (T-1506): the settings panel, then a mini-game screen.
          if (s.width === 390 && s.height === 844) {
            if (
              (await clickEl(cdp, '^Settings$')) &&
              (await pollTrue(
                cdp,
                `!!document.querySelector('[aria-labelledby=settings-title]')`,
                8000,
              ))
            )
              await measure(s, 'settings');
            else bug(`${s.name}@${s.dpr}: settings panel did not open`);
            await ev(cdp, seedExpression('ch06-circle-of-life', 4));
            await cdp.send('Page.reload');
            await sleep(3000);
            if (
              (await clickEl(cdp, CONTINUE_RE)) &&
              (await pollTrue(cdp, `__qa.screen().kind === 'mg-timing'`, 15_000))
            )
              await measure(s, 'mini-game');
            else bug(`${s.name}@${s.dpr}: mini-game screen did not appear`);
          }
        }
      } else bug(`${s.name}@${s.dpr}: New game did not reach a story screen`);
    } else bug(`${s.name}@${s.dpr}: no New game or Continue button at Title`);
  }

  // No WebGL2: the game must still start on Title with no page error.
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const id = (await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: NO_WEBGL2 })) as {
    identifier: string;
  };
  await cdp.send('Page.navigate', { url });
  const started = await pollTrue(
    cdp,
    `!!document.querySelector('section[aria-label="Title"]')`,
    60_000,
  );
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id.identifier });
  if (!started) bug('no WebGL2: Title did not appear');
  else console.log('  no WebGL2: Title appeared');

  console.log('size            screen        buffer      result');
  for (const r of rows) {
    const res = r.hard.length ? 'FAIL' : 'ok';
    console.log(`  ${r.size.padEnd(15)} ${r.screen.padEnd(13)} ${r.buffer.padEnd(11)} ${res}`);
    for (const h of r.hard) bug(`${r.size} ${r.screen}: ${h}`);
  }
  return problems;
}
