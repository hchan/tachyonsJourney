import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Cdp } from './cdp.ts';
import {
  NEW_GAME_RE,
  SEED_SAVE_VERSION,
  SETPIECES,
  perf,
  percentile,
  seedHasProgress,
  summarise,
} from './suites/perf.ts';

test('percentile is nearest-rank and null when empty', () => {
  assert.equal(percentile([], 50), null);
  assert.equal(percentile([5, 1, 3, 2, 4], 50), 3);
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 10);
  assert.equal(percentile([7], 95), 7);
});

test('summarise averages draw calls per frame and keeps missing memory null', () => {
  const s = summarise('x', [16, 17, 33], 30, { geometries: 4, textures: 2 });
  assert.deepEqual(s, {
    where: 'x',
    frames: 3,
    p50Ms: 17,
    p95Ms: 33,
    calls: 10,
    geometries: 4,
    textures: 2,
  });
  assert.equal(summarise('y', [], 0, null).calls, null);
});

interface FakeOpts {
  deltas?: number[];
  error?: boolean;
}

/** A fake page: always on the wanted scene, returns canned samples, never touches a browser. */
function fakeCdp(o: FakeOpts = {}): Cdp {
  const handlers = new Map<string, (p: Record<string, unknown>) => void>();
  return {
    on: (m, fn) => void handlers.set(m, fn),
    close() {},
    async send(method, params) {
      if (method !== 'Runtime.evaluate') return {};
      const e = String(params?.['expression'] ?? '');
      const value = (v: unknown): Record<string, unknown> => ({ result: { value: v } });
      if (e.includes('requestAnimationFrame')) {
        if (o.error)
          handlers.get('Runtime.exceptionThrown')?.({ exceptionDetails: { text: 'boom' } });
        return value({ deltas: o.deltas ?? [16, 16, 17, 40], draws: 8 });
      }
      if (e.includes('UNMASKED_RENDERER_WEBGL')) return value('Fake GPU');
      if (e.includes('memory()')) return value({ geometries: 3, textures: 1 });
      if (e.includes('__qa.find')) return value({ x: 1, y: 1, hittable: false });
      return value(true);
    },
  };
}

test('perf records Title and both set pieces plus the GPU name', async () => {
  const out = mkdtempSync(join(tmpdir(), 'perf-test-'));
  const problems = await perf(fakeCdp(), 'http://x/', out, 1);
  assert.deepEqual(problems, []);
  const r = JSON.parse(readFileSync(join(out, 'perf.json'), 'utf8')) as {
    webglRenderer: string;
    samples: { where: string; p50Ms: number; p95Ms: number; calls: number; geometries: number }[];
  };
  assert.equal(r.webglRenderer, 'Fake GPU');
  assert.deepEqual(
    r.samples.map((s) => s.where),
    ['title', 'setpiece-bigbang', 'setpiece-wormhole'],
  );
  assert.equal(r.samples[0]!.p50Ms, 16);
  assert.equal(r.samples[0]!.p95Ms, 40);
  assert.equal(r.samples[0]!.calls, 2);
  assert.equal(r.samples[0]!.geometries, 3);
});

test('perf fails when a frame-time sample is missing', async () => {
  const out = mkdtempSync(join(tmpdir(), 'perf-test-'));
  const problems = await perf(fakeCdp({ deltas: [] }), 'http://x/', out, 1);
  assert.equal(problems.length, 3);
  assert.match(problems[0]!, /no frame-time sample at title/);
});

test('perf fails on a page error', async () => {
  const out = mkdtempSync(join(tmpdir(), 'perf-test-'));
  const problems = await perf(fakeCdp({ error: true }), 'http://x/', out, 1);
  assert.ok(problems.some((p) => p.startsWith('pageerror: boom')));
});

test('perf suite clicks Continue through CONTINUE_RE, not the bare label', () => {
  const src = readFileSync(new URL('./suites/perf.ts', import.meta.url), 'utf8');
  assert.ok(!src.includes("clickEl(cdp, '^Continue$'"), 'unscoped ^Continue$ click remains');
  assert.ok(src.includes('CONTINUE_RE'));
});

test('both set pieces are seeded mid-chapter and reached by Continue; New game is only for a fresh save', () => {
  const bb = SETPIECES[0];
  assert.equal(seedHasProgress(bb.chapterId, bb.stepIndex), true);
  assert.equal(seedHasProgress('ch01-she-said-yes', 0), false);
  const wh = SETPIECES[1];
  assert.equal(seedHasProgress(wh.chapterId, wh.stepIndex), true);
  assert.equal(NEW_GAME_RE, '^New game$');
  const src = readFileSync(new URL('./suites/perf.ts', import.meta.url), 'utf8');
  assert.ok(src.includes('progress ? CONTINUE_RE : NEW_GAME_RE'));
});

test('the set-piece path clicks the opening-card Continue before polling the scene', () => {
  const src = readFileSync(new URL('./suites/perf.ts', import.meta.url), 'utf8');
  const click = src.indexOf('clickEl(cdp, OPENING_CONTINUE_RE, OPENING_SCOPE)');
  const poll = src.indexOf('pollTrue(cdp, activeScene(sp.name)');
  assert.ok(click > 0, 'opening-card Continue click missing');
  assert.ok(click < poll, 'the click must come before polling activeScene');
});

test('every SETPIECES entry seeds the chapter step that is that set-piece', () => {
  for (const sp of SETPIECES) {
    const src = readFileSync(
      join(import.meta.dirname, '../../src/story/chapters', `${sp.chapterId}.ts`),
      'utf8',
    );
    const body = src.slice(src.indexOf('steps:'));
    // Top-level step objects sit at 4-space indent; kind is on the same or next line.
    const kinds = [
      ...body.matchAll(/^ {4}\{\s*(?:\n\s*)?kind: '(\w+)'(?:, (?:\w+): '([^']*)')?/gm),
    ].map((m) => [m[1], m[2]]);
    assert.deepEqual(kinds[sp.stepIndex], ['setpiece', sp.setpieceId], sp.name);
  }
});

test('the seeded save version equals SAVE_VERSION and seeds endingsFound', () => {
  const types = readFileSync(new URL('../../src/story/types.ts', import.meta.url), 'utf8');
  const m = /export const SAVE_VERSION = (\d+)/.exec(types);
  assert.ok(m, 'SAVE_VERSION not found in src/story/types.ts');
  assert.equal(SEED_SAVE_VERSION, Number(m[1]));
  const src = readFileSync(new URL('./suites/perf.ts', import.meta.url), 'utf8');
  assert.ok(src.includes('version: SEED_SAVE_VERSION'));
  assert.ok(src.includes('endingsFound: []'));
});
