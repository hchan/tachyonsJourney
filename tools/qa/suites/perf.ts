// QA perf (T-0419): records frame time (p50, p95), draw calls and renderer memory at Title and in
// each set piece, plus the GPU name. Record only: it fails if the page errors or a frame-time
// sample is missing. A budget is (planned), see docs/PERFORMANCE.md. Writes perf.json to the out dir.
// Needs a VITE_E2E=1 build (window.__tjProbe); `qa perf` builds one. The probe reports geometries
// and textures; draw calls are counted by hooking the WebGL draw functions in the page.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Cdp } from '../cdp.ts';
import {
  CONTINUE_RE,
  PAGE_HELPERS,
  clickEl,
  ev,
  memoryOf,
  pollTrue,
  sleep,
  type Memory,
} from '../helpers.ts';

/** The Title button that starts a fresh story (no save, so no confirm). */
export const NEW_GAME_RE = '^New game$';
/** The chapter opening card (T-0926) Continue button; scoped to its dialog like playthrough.ts. */
export const OPENING_CONTINUE_RE = '^Continue$';
export const OPENING_SCOPE = 'section';

const SAVE_KEY = 'tachyons-journey.save';
/** How long each place is sampled for, in ms. */
export const SAMPLE_MS = 3000;

/** The chapters before `ch12` count as done, so Continue lands on the seeded step. */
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

/** Where to sample after Title: a save seeded at a set-piece step (index into the chapter's steps), and the scene it opens. */
export const SETPIECES = [
  { name: 'setpiece-bigbang', chapterId: 'ch01-she-said-yes', stepIndex: 3, setpieceId: 'bigbang' },
  {
    name: 'setpiece-wormhole',
    chapterId: 'ch12-you-found-me',
    stepIndex: 5,
    setpieceId: 'wormhole',
  },
] as const;

export interface PerfSample {
  where: string;
  frames: number;
  p50Ms: number | null;
  p95Ms: number | null;
  /** WebGL draw calls per frame, averaged over the sample. */
  calls: number | null;
  geometries: number | null;
  textures: number | null;
}

/** Nearest-rank percentile of `values` (0 < p <= 100); null for an empty list. */
export function percentile(values: readonly number[], p: number): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const rank = Math.min(s.length, Math.max(1, Math.ceil((p / 100) * s.length)));
  return s[rank - 1]!;
}

export function summarise(
  where: string,
  deltas: readonly number[],
  draws: number,
  memory: Memory | null,
): PerfSample {
  return {
    where,
    frames: deltas.length,
    p50Ms: percentile(deltas, 50),
    p95Ms: percentile(deltas, 95),
    calls: deltas.length ? Math.round(draws / deltas.length) : null,
    geometries: memory ? memory.geometries : null,
    textures: memory ? memory.textures : null,
  };
}

/** Counts draw calls on every WebGL context. */
const DRAW_HOOK = `(() => {
  window.__perfDraws = 0;
  for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const orig = proto[k];
      if (!orig) continue;
      proto[k] = function (...a) { window.__perfDraws++; return orig.apply(this, a); };
    }
  }
})(); true;`;

const sampleExpr = (ms: number): string => `new Promise((resolve) => {
  const deltas = [];
  const d0 = window.__perfDraws || 0;
  let last = performance.now();
  const start = last;
  const tick = (t) => {
    deltas.push(t - last);
    last = t;
    if (t - start >= ${ms}) resolve({ deltas: deltas.slice(1), draws: (window.__perfDraws || 0) - d0 });
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})`;

const RENDERER_EXPR = `(() => {
  const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
  if (!gl) return 'no-webgl';
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  return String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
})()`;

const activeScene = (key: string): string =>
  `window.__tjProbe.scenes().some((s) => s.key === ${JSON.stringify(key)} && s.active)`;

/** Mirrors `hasProgress` (src/core/save.ts): a seed with none gives a Title with no Continue button. */
export function seedHasProgress(chapterId: string, stepIndex: number): boolean {
  return stepIndex > 0 || CHAPTER_ORDER.indexOf(chapterId) > 0;
}

/** Must equal SAVE_VERSION (src/story/types.ts); perf.test.ts checks. A v1 save would reset ch12 to step 0. */
export const SEED_SAVE_VERSION = 2;

function seedExpr(chapterId: string, stepIndex: number): string {
  const done = CHAPTER_ORDER.slice(0, Math.max(0, CHAPTER_ORDER.indexOf(chapterId)));
  const save = {
    version: SEED_SAVE_VERSION,
    chapterId,
    stepIndex,
    completedChapters: done,
    ending: null,
    endingsFound: [],
    settings: {},
  };
  return `localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))})`;
}

export async function perf(
  cdp: Cdp,
  url: string,
  out: string,
  sampleMs: number = SAMPLE_MS,
): Promise<string[]> {
  const problems: string[] = [];
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p['exceptionDetails'] as { text?: string; exception?: { description?: string } };
    problems.push(`pageerror: ${(d.exception?.description ?? d.text ?? '?').slice(0, 300)}`);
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

  const samples: PerfSample[] = [];
  const sampleHere = async (where: string): Promise<void> => {
    const r = await ev<{ deltas: number[]; draws: number } | null>(cdp, sampleExpr(sampleMs));
    const s = summarise(where, r?.deltas ?? [], r?.draws ?? 0, await memoryOf(cdp));
    samples.push(s);
    console.log(
      `  ${where}: p50 ${s.p50Ms}ms p95 ${s.p95Ms}ms calls ${s.calls} geo ${s.geometries} tex ${s.textures}`,
    );
    if (s.frames === 0) problems.push(`no frame-time sample at ${where}`);
  };
  const load = async (): Promise<boolean> => {
    await cdp.send('Page.navigate', { url });
    return pollTrue(cdp, `!!window.__tjProbe && ${activeScene('title')}`, 30_000);
  };

  if (!(await load())) {
    problems.push('Title never appeared (is this a VITE_E2E=1 build?)');
  } else {
    await sleep(1500);
    await sampleHere('title');
    for (const sp of SETPIECES) {
      const progress = seedHasProgress(sp.chapterId, sp.stepIndex);
      await ev(
        cdp,
        progress
          ? seedExpr(sp.chapterId, sp.stepIndex)
          : `localStorage.removeItem(${JSON.stringify(SAVE_KEY)})`,
      );
      if (!(await load()) || !(await clickEl(cdp, progress ? CONTINUE_RE : NEW_GAME_RE))) {
        problems.push(`no frame-time sample at ${sp.name}: could not reach it from Title`);
        continue;
      }
      // The opening card gates a chapter's first story step; it is absent mid-chapter, so a miss is fine.
      await sleep(1000);
      if (await clickEl(cdp, OPENING_CONTINUE_RE, OPENING_SCOPE)) await sleep(500);
      if (!(await pollTrue(cdp, activeScene(sp.name), 20_000))) {
        problems.push(`no frame-time sample at ${sp.name}: the scene never became active`);
        continue;
      }
      await sleep(500);
      await sampleHere(sp.name);
    }
    await ev(cdp, `localStorage.removeItem(${JSON.stringify(SAVE_KEY)})`);
  }

  const webglRenderer = String(await ev<string>(cdp, RENDERER_EXPR).catch(() => 'unknown'));
  console.log(`  webglRenderer ${webglRenderer}`);
  writeFileSync(
    join(out, 'perf.json'),
    JSON.stringify({ webglRenderer, sampleMs, samples }, null, 2),
  );
  return problems;
}
