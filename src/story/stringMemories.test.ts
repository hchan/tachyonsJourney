import { describe, expect, it } from 'vitest';
import { STRING_MEMORIES } from './stringMemories';
import { CHAPTER_IDS } from './types';

const TAGS: readonly string[] = ['established', 'best-idea', 'what-if'];
const FIELDS: readonly string[] = ['friend', 'line', 'tag'];

/** Returns a list of problems; empty means the map is well formed. */
function problems(map: Readonly<Record<string, unknown>>): string[] {
  const out: string[] = [];
  for (const [key, entry] of Object.entries(map)) {
    if (!(CHAPTER_IDS as readonly string[]).includes(key)) out.push(`bad key ${key}`);
    const e = entry as Record<string, unknown> | null;
    if (typeof e !== 'object' || e === null) {
      out.push(`${key}: not an object`);
      continue;
    }
    for (const f of ['friend', 'line']) {
      if (typeof e[f] !== 'string' || (e[f] as string).trim() === '') out.push(`${key}: bad ${f}`);
    }
    // StringMemory has no tag field today; if one is ever added it must be a valid FactTag.
    if ('tag' in e && !TAGS.includes(e.tag as string)) out.push(`${key}: bad tag`);
    for (const f of Object.keys(e)) if (!FIELDS.includes(f)) out.push(`${key}: unknown field ${f}`);
  }
  return out;
}

describe('STRING_MEMORIES content', () => {
  const ids = CHAPTER_IDS.filter((id) => id !== 'ch12-you-found-me');

  it('has an entry for every chapter ch01 to ch11', () => {
    expect(Object.keys(STRING_MEMORIES).sort()).toEqual([...ids].sort());
  });

  it('keeps every line at 12 words or fewer and non-empty', () => {
    for (const id of ids) {
      const e = STRING_MEMORIES[id];
      expect(e?.friend.trim().length ?? 0, `${id} friend`).toBeGreaterThan(0);
      const words = (e?.line ?? '').trim().split(/\s+/).filter(Boolean);
      expect(words.length, `${id} line`).toBeGreaterThan(0);
      expect(words.length, `${id} line`).toBeLessThanOrEqual(12);
    }
  });
});

describe('STRING_MEMORIES shape', () => {
  it('has only valid chapter ids and well-formed entries', () => {
    expect(problems(STRING_MEMORIES)).toEqual([]);
  });

  it('detects a bad key', () => {
    expect(problems({ 'ch99-nope': { friend: 'A', line: 'B' } })).toEqual(['bad key ch99-nope']);
  });

  it('detects a bad entry and bad tag', () => {
    expect(problems({ 'ch01-she-said-yes': { friend: '', line: 'x', tag: 'maybe' } })).toEqual([
      'ch01-she-said-yes: bad friend',
      'ch01-she-said-yes: bad tag',
    ]);
  });

  it('accepts a good entry', () => {
    expect(problems({ 'ch01-she-said-yes': { friend: 'A', line: 'B', tag: 'what-if' } })).toEqual([]);
  });
});
