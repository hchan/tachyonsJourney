// QA context loss (T-0349): loses and restores the WebGL context in a real headless Chrome.
// The Node tests count memory with a fake renderer; only a real browser can show that three's
// own restore listener runs before ours and that renderer.info.memory returns to baseline.
// Steps: Title (it mounts the planet stage) -> read memory -> WEBGL_lose_context.loseContext()
// -> the host hides the canvas -> restoreContext() -> the canvas is visible again and draws
// -> enter a chapter and Exit to title -> memory is back at the first reading.
// Needs a VITE_E2E=1 build (window.__tjProbe); `qa context-loss` builds one. Keys are DOM
// KeyboardEvents (T-0337), never Input.dispatchKeyEvent.
import type { Cdp } from '../cdp.ts';
import {
  PAGE_HELPERS,
  clickEl,
  ev,
  memoryLeak,
  memoryOf,
  pollTrue,
  press,
  sleep,
} from '../helpers.ts';

const SAVE_KEY = 'tachyons-journey.save';
const CANVAS = `document.querySelector('#three-layer canvas')`;

/** Counts draw calls on every WebGL context, so "still draws" is observed, not assumed. */
const DRAW_HOOK = `(() => {
  window.__draws = 0;
  for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const orig = proto[k];
      if (!orig) continue;
      proto[k] = function (...a) { window.__draws++; return orig.apply(this, a); };
    }
  }
})(); true;`;

const activeScene = (key: string): string =>
  `window.__tjProbe.scenes().some((s) => s.key === ${JSON.stringify(key)} && s.active)`;

export async function contextLoss(cdp: Cdp, url: string): Promise<string[]> {
  const problems: string[] = [];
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
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: DRAW_HOOK });
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const save = {
    version: 1,
    chapterId: 'ch02-lost-and-alone',
    stepIndex: 0,
    completedChapters: ['ch01-she-said-yes'],
    ending: null,
    settings: {},
  };
  const load = async (): Promise<void> => {
    await cdp.send('Page.navigate', { url });
    if (!(await pollTrue(cdp, `!!window.__tjProbe && ${activeScene('title')}`, 30_000)))
      throw new Error('Title never appeared (is this a VITE_E2E=1 build?)');
    // The host loads three lazily; wait for it and for its first frame.
    if (!(await pollTrue(cdp, `!!window.__tjProbe.memory() && window.__draws > 0`, 15_000)))
      throw new Error('the Title 3D stage never drew (no ThreeHost or no draw call)');
  };
  // Seed a save so Title offers Continue, then reload so Title reads it.
  await load();
  await ev(
    cdp,
    `localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))})`,
  );
  await load();

  const baseline = await memoryOf(cdp);
  console.log(`  baseline memory ${JSON.stringify(baseline)}`);

  const visibility = `${CANVAS}.style.visibility`;
  const lose = await ev<string>(
    cdp,
    `(() => {
      const c = ${CANVAS};
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_lose_context');
      if (!ext) return 'no WEBGL_lose_context';
      window.__ext = ext;
      ext.loseContext();
      return 'ok';
    })()`,
  );
  if (lose !== 'ok') throw new Error(lose);
  if (!(await pollTrue(cdp, `${visibility} === 'hidden'`, 5_000)))
    bug('the back canvas was not hidden after webglcontextlost');
  if (
    !(await ev<boolean>(
      cdp,
      `(${CANVAS}.getContext('webgl2') || ${CANVAS}.getContext('webgl')).isContextLost()`,
    ))
  )
    bug('the context is not lost after loseContext()');

  await ev(cdp, `window.__draws = 0; window.__ext.restoreContext(); true`);
  if (!(await pollTrue(cdp, `${visibility} === 'visible'`, 10_000)))
    bug('the back canvas stayed hidden after webglcontextrestored');
  if (!(await pollTrue(cdp, `window.__draws > 0`, 10_000)))
    bug('no draw call after the context was restored: the scene does not draw');
  const contexts = await ev<number>(cdp, 'window.__tjProbe.contexts()');
  if (contexts !== 1) bug(`${contexts} WebGL contexts after restore, expected exactly 1`);
  const afterRestore = await memoryOf(cdp);
  console.log(`  memory after restore ${JSON.stringify(afterRestore)}`);

  // Enter a chapter and leave it: memory must come back to the pre-loss value.
  if (!(await clickEl(cdp, '^Continue$'))) throw new Error('no Continue button at Title');
  if (!(await pollTrue(cdp, activeScene('story'), 20_000))) throw new Error('story never started');
  await sleep(600);
  await press(cdp, 'Escape');
  if (!(await pollTrue(cdp, `!!__qa.find('^Exit to title$')`, 10_000)))
    throw new Error('no Exit to title');
  await clickEl(cdp, '^Exit to title$');
  await sleep(400);
  await clickEl(cdp, '^Yes, go back$');
  if (!(await pollTrue(cdp, activeScene('title'), 20_000))) throw new Error('Title did not return');
  await sleep(1500);
  const after = await memoryOf(cdp);
  console.log(`  memory after chapter round trip ${JSON.stringify(after)}`);
  const leak = memoryLeak(baseline, after);
  if (leak) bug(`memory did not return to the pre-loss value: ${leak}`);
  if (!(await pollTrue(cdp, `window.__draws > 0`, 5_000))) bug('the Title scene does not draw');
  await ev(cdp, `localStorage.removeItem(${JSON.stringify(SAVE_KEY)})`);
  return problems;
}
