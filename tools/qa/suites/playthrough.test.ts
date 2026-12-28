import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Cdp } from '../cdp.ts';
import { ChapterMemory, type Screen } from '../helpers.ts';
import { readFileSync } from 'node:fs';
import {
  BARCODE_EXTRA_RE,
  BARCODE_LINES_NM,
  BARCODE_NEAR_RE,
  barcodeElementNear,
  barcodeNext,
  type BarcodeMemory,
  fallbackClick,
  fossilMove,
  kitchenTileLabel,
  kitchenTilePair,
  miniGameOverCap,
  OPENING_FADE_WAIT_MS,
  openingCardShot,
  playMini,
  zonePushShoot,
} from './playthrough.ts';

// T-1385: no symlink-launch test for playthrough.ts. Its main() has no usage or bad-arg
// exit: it builds the E2E bundle and starts Chrome straight away, which tests must not do.

test('fallbackClick looks up Try again unscoped: the attempt panel is outside the game root', () => {
  assert.deepEqual(fallbackClick('mg-spin', 'Try again'), { re: '^Try again$', scope: null });
});

test('fallbackClick clicks the first button in the game root when there is no retry', () => {
  assert.deepEqual(fallbackClick('mg-spin', undefined), { re: '', scope: '[data-spin-ui]' });
  assert.deepEqual(fallbackClick('mg-redshift', undefined), {
    re: '',
    scope: '[data-redshift-ui]',
  });
});

/** Feeds ChapterMemory one story-screen reading, counting how often it waits to settle. */
function beats(m: ChapterMemory) {
  const seen = { settled: 0 };
  const at = (chapter: string, step: number, geometries: number, textures = 3) =>
    m.read(
      chapter,
      step,
      () => Promise.resolve({ geometries, textures }),
      () => Promise.resolve(seen.settled++),
    );
  return { seen, at };
}

test('a new beat of the same chapter with more geometry is not growth (T-2113)', async () => {
  const m = new ChapterMemory();
  const { seen, at } = beats(m);
  await at('ch06', 1, 4);
  await at('ch06', 1, 4);
  assert.equal(await at('ch06', 3, 8), null);
  await at('ch06', 3, 8);
  assert.equal(m.leak(), null);
  assert.equal(seen.settled, 2, 'each beat settles once, before its baseline');
});

test("the next chapter's bigger backdrop is not a leak (T-0811)", async () => {
  const m = new ChapterMemory();
  const { at } = beats(m);
  await at('ch01', 1, 4);
  assert.equal(await at('ch02', 1, 5), null);
  assert.equal(m.leak(), null);
});

test('growth between two readings inside one beat is reported, naming the beat', async () => {
  const m = new ChapterMemory();
  const { at } = beats(m);
  await at('ch03', 2, 4);
  await at('ch03', 2, 6, 5);
  const why = 'ch03 step 2: geometries 4 -> 6, textures 3 -> 5';
  assert.equal(m.leak(), why);
  // Leaving the beat hands the same report back, then the new beat starts clean.
  assert.equal(await at('ch03', 4, 9), why);
  assert.equal(m.leak(), null);
  assert.equal(m.current, 'ch03 step 4');
});

test('the zone-push bot shoots by clicking the Shoot button, not by a focus-bound Space key', () => {
  assert.equal(zonePushShoot(), '^Shoot$');
});

test('kitchenTilePair prefers helium-3 twins that touch', () => {
  const labels = Array.from({ length: 25 }, () => '● H');
  labels[7] = '▲ He-3';
  labels[12] = '▲ He-3';
  assert.deepEqual(kitchenTilePair(labels), [7, 12]);
});

test('kitchenTilePair takes D beside H when no helium-3 pair touches', () => {
  const labels: string[] = Array.from({ length: 25 }, () => '■ D');
  labels[0] = '● H';
  assert.deepEqual(kitchenTilePair(labels), [0, 1]);
});

test('kitchenTilePair never pairs the end of one row with the start of the next', () => {
  // Two H at the end of row 1 and the start of row 2, walled in by helium-3 and D.
  const labels: string[] = Array.from({ length: 25 }, () => '■ D');
  labels[4] = '● H';
  labels[5] = '● H';
  labels[3] = '▲ He-3';
  labels[9] = '▲ He-3';
  labels[0] = '▲ He-3';
  labels[6] = '▲ He-3';
  labels[10] = '▲ He-3';
  assert.equal(kitchenTilePair(labels), null);
});

test('miniGameOverCap trips only after the cap and never for an unset start', () => {
  assert.equal(miniGameOverCap(0, 999_999, 240_000), false);
  assert.equal(miniGameOverCap(1000, 241_000, 240_000), false);
  assert.equal(miniGameOverCap(1000, 241_001, 240_000), true);
});

test('kitchenTileLabel matches the tile aria-label "row R, column C, name"', () => {
  assert.equal(kitchenTileLabel(0), '^row 1, column 1,');
  assert.equal(kitchenTileLabel(24), '^row 5, column 5,');
  assert.equal(kitchenTileLabel(7), '^row 2, column 3,');
  assert.ok(new RegExp(kitchenTileLabel(7)).test('row 2, column 3, hydrogen'));
  assert.ok(!new RegExp(kitchenTileLabel(1)).test('row 2, column 3, hydrogen'));
});

/** A tiny model of StarBarcodeGame: the same miss line, judged against a fixed star. */
function playBarcode(star: readonly string[]): { checks: number; won: boolean; pressed: string[] } {
  const mem: BarcodeMemory = { round: '', known: [], out: [] };
  const lines = (es: readonly string[]): number[] =>
    es.flatMap((e) => [...BARCODE_LINES_NM[e]!]).sort((x, y) => x - y);
  let pressed: string[] = [];
  let status = 'Pick the elements.';
  let checks = 0;
  for (let i = 0; i < 40; i++) {
    const act = barcodeNext(mem, { pressed, roundText: 'Round 1 of 2', status });
    if (act.kind === 'press') {
      pressed = pressed.includes(act.element)
        ? pressed.filter((x) => x !== act.element)
        : [...pressed, act.element];
    } else if (act.kind === 'retry') {
      pressed = [];
      status = 'Pick the elements.';
    } else {
      checks++;
      const missing = star.filter((e) => !pressed.includes(e));
      const extra = pressed.filter((e) => !star.includes(e));
      if (!missing.length && !extra.length) return { checks, won: true, pressed };
      const near = missing.length ? ` Look near ${Math.round(lines(missing)[0]!)} nm (x).` : '';
      const ex = extra.length ? ' One of your picks adds a line the star does not have.' : '';
      status = `Not quite, and that is fine.${ex}${near} Try again when you are ready.`;
    }
  }
  return { checks, won: false, pressed };
}

test('barcodeNext solves a hydrogen+calcium star within 3 misses', () => {
  const r = playBarcode(['hydrogen', 'calcium']);
  assert.equal(r.won, true);
  assert.ok(r.checks <= 4, `took ${r.checks} checks`);
  assert.deepEqual([...r.pressed].sort(), ['calcium', 'hydrogen']);
});

test('barcodeNext solves a star that does not hold hydrogen', () => {
  assert.equal(playBarcode(['helium', 'sodium']).won, true);
  assert.equal(playBarcode(['sodium']).won, true);
});

test('barcodeNext maps "near N" to the element with the nearest line', () => {
  assert.equal(barcodeElementNear(588), 'helium');
  assert.equal(barcodeElementNear(589), 'sodium');
  const mem: BarcodeMemory = { round: 'r', known: [], out: [] };
  barcodeNext(mem, {
    pressed: ['hydrogen'],
    roundText: 'r',
    status: 'Not quite. Look near 588 nm (x).',
  });
  assert.ok(mem.known.includes('helium'));
});

test('barcodeNext marks a lone pick that "adds a line" as out, and resets on a new round', () => {
  const mem: BarcodeMemory = { round: 'r1', known: [], out: [] };
  const status =
    'Not quite, and that is fine. One of your picks adds a line the star does not have. Look near 394 nm (x).';
  assert.deepEqual(barcodeNext(mem, { pressed: ['hydrogen'], roundText: 'r1', status }), {
    kind: 'retry',
  });
  assert.deepEqual(mem.out, ['hydrogen']);
  assert.deepEqual(mem.known, ['calcium']);
  barcodeNext(mem, { pressed: [], roundText: 'r2', status: '' });
  assert.deepEqual(mem.out, []);
  assert.deepEqual(mem.known, []);
});

test('the status strings barcodeNext parses are still the ones StarBarcodeGame says', () => {
  const src = readFileSync(
    new URL('../../../src/game/minigames/barcode/StarBarcodeGame.ts', import.meta.url),
    'utf8',
  );
  assert.ok(src.includes('Look near ${Math.round(unmatchedNm[0]!)} nm'));
  assert.ok(BARCODE_NEAR_RE.test('Look near 588 nm'));
  assert.ok(src.includes(' One of your picks adds a line the star does not have.'));
  assert.ok(BARCODE_EXTRA_RE.test('One of your picks adds a line the star does not have.'));
  assert.ok(src.includes('`Not quite, and that is fine.'));
});

test('BARCODE_LINES_NM matches ELEMENT_LINES_NM in src/core/spectralLines.ts', () => {
  // node cannot import that file (its ./rng import has no extension), so compare its text.
  const src = readFileSync(new URL('../../../src/core/spectralLines.ts', import.meta.url), 'utf8');
  const block = /ELEMENT_LINES_NM[^=]*=\s*\{([^}]*)\}/.exec(src)?.[1] ?? '';
  const parsed: Record<string, number[]> = {};
  for (const m of block.matchAll(/(\w+):\s*\[([^\]]*)\]/g))
    parsed[m[1]!] = m[2]!.split(',').map(Number);
  assert.deepEqual(BARCODE_LINES_NM, parsed);
});

test('fossilMove picks the first unplaced card, then puts a picked card in its age layer', () => {
  const deck = ['Woolly mammoth', 'Trilobite', 'T. rex'];
  assert.equal(fossilMove(deck), '^Fossil: Woolly mammoth$');
  assert.equal(fossilMove(['Woolly mammoth (picked)', 'Trilobite', 'T. rex']), '^Layer 3 of ');
  assert.equal(
    fossilMove(['Woolly mammoth (placed)', 'Trilobite (picked)', 'T. rex (placed)']),
    '^Layer 1 of ',
  );
  assert.equal(
    fossilMove(['Woolly mammoth', 'Trilobite (placed)', 'T. rex']),
    '^Fossil: Woolly mammoth$',
  );
  assert.equal(
    fossilMove(['Woolly mammoth (placed)', 'Trilobite (placed)', 'T. rex']),
    '^Fossil: T\\. rex$',
  );
  assert.equal(fossilMove(['Trilobite (placed)', 'T. rex (placed)']), null);
});

test('openingCardShot names a chapter once, then null, and never for ?', () => {
  const seen = new Set<string>();
  assert.equal(openingCardShot('ch03-x', seen), 'ch03-x-opening-card');
  assert.equal(openingCardShot('ch03-x', seen), null);
  assert.equal(openingCardShot('?', seen), null);
});

test('opening card fade wait covers the 600 ms fade and stays short (T-1580)', () => {
  assert.ok(OPENING_FADE_WAIT_MS >= 600);
  assert.ok(OPENING_FADE_WAIT_MS <= 2000);
});

/** One playMini step on a fake page: the button patterns it looked up, and the bugs it reported. */
async function botStep(
  kind: string,
  buttons: string[],
  clickedSkip = false,
): Promise<{ looked: string[]; bugs: string[] }> {
  const looked: string[] = [];
  const bugs: string[] = [];
  const cdp: Cdp = {
    send: (_method, params) => {
      const find = /__qa\.find\(("[^"]*"),/.exec(String(params?.['expression'] ?? ''));
      // A click looks the button up once for its centre; that is the only lookup here.
      if (find) looked.push(JSON.parse(find[1]!) as string);
      return Promise.resolve({ result: { value: { x: 1, y: 1, hittable: true } } });
    },
    on: () => {},
    close: () => {},
  };
  const screen: Screen = { kind, line: null, text: '', buttons, save: null, scenes: [] };
  const mg = { key: 'k', clickedSkip, skipAt: 0, openedAt: 1 };
  await playMini(cdp, screen, 'ch', mg, (m) => bugs.push(m));
  return { looked, bugs };
}

test('the bot presses Keep going before Skip, Try again or any game button', async () => {
  const step = await botStep('mg-ratio', ['Hint', 'Skip', 'Try again', 'Keep going', 'Mix it']);
  assert.deepEqual(step, { looked: ['^Keep going$'], bugs: [] });
});

test('a Keep going after a Skip press is not reported as a game that did not finish', async () => {
  const step = await botStep('mg-spin', ['Keep going'], true);
  assert.deepEqual(step, { looked: ['^Keep going$'], bugs: [] });
});

test('without Keep going the bot still takes Skip first', async () => {
  const step = await botStep('mg-ratio', ['Hint', 'Skip', 'Try again', 'Mix it']);
  assert.deepEqual(step.looked, ['^Skip$']);
});
