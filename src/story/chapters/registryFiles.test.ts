import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './index';

const DIR = new URL('./', import.meta.url);
const FILES = readdirSync(DIR)
  .filter((f) => /^ch\d{2}-.+\.ts$/.test(f) && !f.endsWith('.test.ts'))
  .sort();
const INDEX_SRC = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
const IMPORTED = [...INDEX_SRC.matchAll(/from '\.\/(ch\d{2}-[^']+)'/g)].map((m) => m[1]!);
const CHAPTER_IDS: string[] = CHAPTERS.map((c) => c.id);

describe('chapter files and registry agree', () => {
  it('has one chNN file per registered chapter', () => {
    expect(FILES).toHaveLength(CHAPTER_IDS.length);
  });

  it('each file prefix matches its position in the registry', () => {
    for (const file of FILES) {
      const nn = Number(file.slice(2, 4));
      const stem = file.replace(/\.ts$/, '');
      const pos = CHAPTER_IDS.indexOf(stem);
      expect(pos, `${file} is not a registered chapter id`).toBeGreaterThanOrEqual(0);
      expect(pos + 1, `${file} prefix vs registry position`).toBe(nn);
    }
  });

  it('index.ts imports every chapter file', () => {
    expect([...IMPORTED].sort()).toEqual(FILES.map((f) => f.replace(/\.ts$/, '')));
  });

  it('every registered chapter has a file', () => {
    for (const id of CHAPTER_IDS) {
      expect(FILES, `no file for ${id}`).toContain(`${id}.ts`);
    }
  });
});
