import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import { MINIGAME_SCENES } from './scenes/minigameMap';

const root = new URL('../../', import.meta.url);
const read = (rel: string): string => readFileSync(new URL(rel, root), 'utf8');

/** Every non-test .ts source under a directory, concatenated. */
function sourceOf(dir: URL): string {
  let out = '';
  for (const name of readdirSync(dir)) {
    const url = new URL(name, dir);
    if (statSync(url).isDirectory()) out += sourceOf(new URL(`${name}/`, dir));
    else if (name.endsWith('.ts') && !name.endsWith('.test.ts')) out += readFileSync(url, 'utf8');
  }
  return out;
}

/** Mini-game ids named in backticks, like `ch02.kitchen`. */
export function minigameIdsIn(doc: string): string[] {
  return [...new Set([...doc.matchAll(/`(ch\d\d\.[a-z]+)`/g)].map((m) => m[1] as string))];
}

export function checkMinigamesDoc(doc: string, mapIds: string[], registryIds: string[]): string[] {
  const problems: string[] = [];
  const named = minigameIdsIn(doc);
  for (const id of named)
    if (!mapIds.includes(id)) problems.push(`doc id ${id} not in minigameMap`);
  for (const id of registryIds)
    if (!mapIds.includes(id)) problems.push(`registry id ${id} not mapped`);
  for (const id of mapIds) {
    if (!registryIds.includes(id)) problems.push(`mapped id ${id} not in registry`);
    if (!named.includes(id) && !/^ch\d\d\.game$/.test(id))
      problems.push(`mapped id ${id} not in doc`);
  }
  return problems;
}

/** Names written as `name()` in backticks. */
export function callNamesIn(doc: string): string[] {
  return [...new Set([...doc.matchAll(/`([A-Za-z_]\w*)\([^`]*\)`/g)].map((m) => m[1] as string))];
}

/** Calls the doc makes on browser, Phaser or three.js objects, which src/three does not define. */
const EXTERNAL = new Set([
  'import',
  'requestAnimationFrame',
  'setPixelRatio',
  'setSize',
  'forceContextLoss',
  'preventDefault',
  'getContext',
  'dispose',
]);

export function checkThreeDoc(doc: string, src: string): string[] {
  return callNamesIn(doc)
    .filter((n) => !EXTERNAL.has(n))
    .filter((n) => !new RegExp(`\\b${n}\\b`).test(src))
    .map((n) => `THREE-BRIDGE names ${n}() but src/three has no such name`);
}

/** ci:* script names written in a doc. */
export function ciCommandsIn(doc: string): string[] {
  return [...new Set([...doc.matchAll(/\bci:[a-z-]+/g)].map((m) => m[0]))];
}

export function checkCiCommands(doc: string, scripts: Record<string, string>): string[] {
  return ciCommandsIn(doc)
    .filter((c) => !(c in scripts))
    .map((c) => `BRANCHING.md names ${c}, not in package.json`);
}

const scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts;
const registryIds = CHAPTERS.flatMap((c) => [
  c.miniGame.id,
  ...(c.extraMiniGames ?? []).map((m) => m.id),
]);

describe('MINIGAMES.md', () => {
  it('matches minigameMap and the registry', () => {
    expect(
      checkMinigamesDoc(read('docs/MINIGAMES.md'), Object.keys(MINIGAME_SCENES), registryIds),
    ).toEqual([]);
  });
  it('fails on a planted unknown id', () => {
    const doc = read('docs/MINIGAMES.md') + '\n`ch99.fake`';
    expect(checkMinigamesDoc(doc, Object.keys(MINIGAME_SCENES), registryIds)).toContain(
      'doc id ch99.fake not in minigameMap',
    );
  });
});

describe('THREE-BRIDGE.md', () => {
  const src =
    sourceOf(new URL('src/three/', root)) +
    sourceOf(new URL('src/core/', root)) +
    read('src/game/scenes/TitleScene.ts'); // webgl2Available lives here
  it('names only methods and functions that exist', () => {
    expect(checkThreeDoc(read('docs/THREE-BRIDGE.md'), src)).toEqual([]);
  });
  it('fails on a planted missing method', () => {
    expect(checkThreeDoc('`ghostMethod()`', src)).toHaveLength(1);
  });
});

describe('BRANCHING.md', () => {
  it('names only ci:* scripts that exist in package.json', () => {
    const doc = read('docs/BRANCHING.md');
    expect(ciCommandsIn(doc).length).toBeGreaterThan(0);
    expect(checkCiCommands(doc, scripts)).toEqual([]);
  });
  it('fails on a planted unknown command', () => {
    expect(checkCiCommands('`corepack pnpm ci:nope`', scripts)).toHaveLength(1);
  });
});
