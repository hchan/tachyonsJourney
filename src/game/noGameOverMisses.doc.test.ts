import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const doc = readFileSync(new URL('../../docs/NO-GAME-OVER.md', import.meta.url), 'utf8');

const sources = import.meta.glob('./minigames/*/*Game.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Doc short name -> class name. The doc is not reworded; the map lives here. */
const DOC_TO_CLASS: Record<string, string> = {
  Fusion: 'FusionGame',
  Ratio: 'RatioMixerGame',
  Platformer: 'PlatformerGame',
  Timing: 'TimingRingGame',
  Dodge: 'DodgeGame',
  Zone: 'ZoneBandGame',
  ColourPick: 'ColourPickGame',
  Redshift: 'RedshiftGame',
  Kitchen: 'StarKitchenGame',
  Barcode: 'StarBarcodeGame',
  Fossils: 'FossilLayersGame',
  Spin: 'SpinPairGame',
  Force: 'ForceGame',
};
const CLASS_TO_DOC = Object.fromEntries(Object.entries(DOC_TO_CLASS).map(([d, c]) => [c, d]));
const NEVER_MISS = { StringGame: 'StringGame', PlaceholderMiniGame: 'PlaceholderMiniGame' };

/** Doc names from "Misses go through `missed()` in the A, B and C games". */
export function parseMissNames(text: string): string[] {
  const m = /Misses go through `missed\(\)` in the (.+?) games/.exec(text);
  if (!m) return [];
  return m[1]!
    .split(/,\s*|\s+and\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Names in "The string game (`StringGame`) and the placeholder (`PlaceholderMiniGame`) never miss". */
export function parseNeverMiss(text: string): string[] {
  const m = /The string game \(`(\w+)`\) and the placeholder \(`(\w+)`\) never miss/.exec(text);
  return m ? [m[1]!, m[2]!] : [];
}

/** Class names (file basenames) whose source calls this.missed(. */
export function classesCallingMissed(files: Record<string, string>): string[] {
  return Object.entries(files)
    .filter(([, src]) => src.includes('this.missed('))
    .map(([p]) => /([^/]+)\.ts$/.exec(p)![1]!)
    .sort();
}

describe('parsers', () => {
  const sentence = 'Misses go through `missed()` in the Fusion, Ratio and Spin games (x).';
  it('parses doc names', () => {
    expect(parseMissNames(sentence)).toEqual(['Fusion', 'Ratio', 'Spin']);
  });
  it('a planted extra or removed name produces a diff', () => {
    const planted = sentence.replace('Spin', 'Spin, Bogus');
    expect(parseMissNames(planted)).not.toEqual(parseMissNames(sentence));
    expect(parseMissNames(sentence.replace('Ratio and ', ''))).toEqual(['Fusion', 'Spin']);
  });
  it('detects a planted missed() call', () => {
    const base = { './minigames/a/AGame.ts': 'this.missed();', './minigames/b/BGame.ts': 'x' };
    expect(classesCallingMissed(base)).toEqual(['AGame']);
    expect(classesCallingMissed({ ...base, './minigames/b/BGame.ts': 'this.missed(1)' })).toEqual([
      'AGame',
      'BGame',
    ]);
  });
});

describe('docs/NO-GAME-OVER.md misses list', () => {
  it('names exactly the games whose source calls this.missed(', () => {
    const names = parseMissNames(doc);
    expect(names.length).toBeGreaterThan(0);
    const unknown = names.filter((n) => !(n in DOC_TO_CLASS));
    expect(unknown).toEqual([]);
    const docClasses = names.map((n) => DOC_TO_CLASS[n]!).sort();
    expect(docClasses).toEqual(classesCallingMissed(sources));
  });
  it('maps every calling class back to a doc name', () => {
    for (const c of classesCallingMissed(sources)) expect(CLASS_TO_DOC[c]).toBeDefined();
  });
  it('StringGame and PlaceholderMiniGame never miss', () => {
    expect(parseNeverMiss(doc)).toEqual(Object.values(NEVER_MISS));
    const calling = classesCallingMissed(sources);
    for (const c of Object.keys(NEVER_MISS)) expect(calling).not.toContain(c);
    expect(Object.keys(sources).some((p) => p.endsWith('/StringGame.ts'))).toBe(true);
  });
  it('PlaceholderMiniGame source does not call this.missed(', () => {
    const src = readFileSync(new URL('./minigames/PlaceholderMiniGame.ts', import.meta.url), 'utf8');
    expect(src).not.toContain('this.missed(');
  });
});
