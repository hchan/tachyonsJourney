import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FAILS_BEFORE_SKIP } from '../core/contracts';
import { SAVE_KEY } from '../core/save';
import { SCENE_KEYS } from './scenes/keys';

const DOC = new URL('../../docs/ARCHITECTURE.md', import.meta.url);
const MAIN = new URL('../main.ts', import.meta.url);

/** The Key column (second cell) of every row of the scene table. */
function sceneTableKeys(doc: string): string[] {
  const keys: string[] = [];
  let inTable = false;
  for (const line of doc.split('\n')) {
    if (/^\|\s*Scene\s*\|\s*Key\s*\|/.test(line)) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (!line.startsWith('|')) break;
    const cells = line.split('|').map((c) => c.trim());
    const m = /^`([^`]+)`$/.exec(cells[2] ?? '');
    if (m?.[1]) keys.push(m[1]);
  }
  return keys;
}

function checkArchitectureDoc(doc: string, main: string): string[] {
  const problems: string[] = [];
  const keys = sceneTableKeys(doc);
  for (const k of SCENE_KEYS) {
    const n = keys.filter((x) => x === k).length;
    if (n !== 1) problems.push(`scene key ${k} appears ${n} times in the table`);
  }
  for (const k of keys)
    if (!(SCENE_KEYS as readonly string[]).includes(k)) problems.push(`unknown key ${k}`);
  if (!doc.includes(`\`FAILS_BEFORE_SKIP\` (${FAILS_BEFORE_SKIP})`))
    problems.push('FAILS_BEFORE_SKIP value drifted');
  if (!doc.includes(`Key: \`${SAVE_KEY}\``)) problems.push('save key drifted');
  if (!doc.includes('builds a 1280x720')) problems.push('doc lacks "builds a 1280x720"');
  if (!/width:\s*1280/.test(main) || !/height:\s*720/.test(main))
    problems.push('main.ts is not 1280x720');
  const layers = doc.slice(doc.indexOf('## Layers'), doc.indexOf('## Import rules'));
  const coreRow = layers.split('\n').find((l) => l.startsWith('| Core')) ?? '';
  const files = [...coreRow.matchAll(/`([\w-]+\.ts)`/g)].map((m) => m[1]);
  if (files.length === 0) problems.push('Core row names no files');
  for (const f of files)
    if (!existsSync(new URL(`../core/${f}`, import.meta.url))) problems.push(`missing core/${f}`);
  return problems;
}

describe('docs/ARCHITECTURE.md', () => {
  const doc = readFileSync(DOC, 'utf8');
  const main = readFileSync(MAIN, 'utf8');
  it('matches the scene keys, constants, main.ts and core files', () => {
    expect(checkArchitectureDoc(doc, main)).toEqual([]);
  });
  it('detects drift', () => {
    expect(checkArchitectureDoc(doc.replace('| `minigame-ratio`', '| `x`'), main)).not.toEqual([]);
    expect(
      checkArchitectureDoc(doc.replace('| `result` ', '| `minigame-ratio` '), main),
    ).not.toEqual([]);
    expect(checkArchitectureDoc(doc.replace('(2)', '(3)'), main)).not.toEqual([]);
    expect(checkArchitectureDoc(doc.replace('tachyons-journey.save', 'x.save'), main)).not.toEqual(
      [],
    );
    expect(
      checkArchitectureDoc(doc.replace('builds a 1280x720', 'builds a 1024x768'), main),
    ).not.toEqual([]);
    expect(checkArchitectureDoc(doc, main.replace('width: 1280', 'width: 1024'))).not.toEqual([]);
    expect(checkArchitectureDoc(doc.replace('`rng.ts`', '`nope.ts`'), main)).not.toEqual([]);
  });
});

describe('docs name boot.ts, not main.ts, for the wiring', () => {
  const NAMES = ['ARCHITECTURE.md', 'AUDIO.md', 'UI-HELPERS.md', 'UI-SCALE.md'];
  /** Lines that say main.ts creates, calls, passes or owns the wiring that bootGame does. */
  function wiringProblems(name: string, text: string): string[] {
    const out: string[] = [];
    text.split('\n').forEach((line, i) => {
      const at = `${name}:${i + 1}`;
      if (line.includes('?scene=')) out.push(`${at} mentions ?scene=`);
      if (!line.includes('main.ts')) return;
      if (
        /Creates the `Phaser\.Game`|puts the Director|Called once from|calls it|passes `save|dispose\(\)` in|localStorage` in|`main\.ts`, `SoundCaption/.test(
          line,
        )
      )
        out.push(`${at} names main.ts for boot wiring`);
    });
    return out;
  }
  it('no doc puts the boot wiring in main.ts or mentions ?scene=', () => {
    for (const n of NAMES) {
      const text = readFileSync(new URL(`../../docs/${n}`, import.meta.url), 'utf8');
      expect(wiringProblems(n, text)).toEqual([]);
    }
  });
  it('detects the old wording', () => {
    expect(wiringProblems('x', 'Called once from `src/main.ts`, beside the shell.')).not.toEqual(
      [],
    );
    expect(wiringProblems('x', 'Dev shortcut: `?scene=fusion`')).not.toEqual([]);
  });
});
