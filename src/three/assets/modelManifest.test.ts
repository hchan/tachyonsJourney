import { describe, expect, it } from 'vitest';
import { CHAPTER_IDS } from '../../story/types';
import { chapterBytes, MODELS, modelUrl } from './modelManifest';

describe('modelManifest', () => {
  it('lists only registered chapters, with unique ids and sane numbers', () => {
    const ids = new Set<string>();
    for (const m of MODELS) {
      expect(ids.has(m.id)).toBe(false);
      ids.add(m.id);
      for (const c of m.chapters) expect(CHAPTER_IDS as readonly string[]).toContain(c);
      expect(m.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(m.bytes).toBeGreaterThan(0);
    }
  });

  it('resolves a listed id to a URL and rejects an unknown one', () => {
    for (const m of MODELS) expect(modelUrl(m.id)).toBe(`${import.meta.env.BASE_URL}${m.path}`);
    expect(() => modelUrl('no-such-model')).toThrow(/Unknown model id/);
  });

  it('totals bytes per chapter', () => {
    expect(chapterBytes('no-such-chapter')).toBe(0);
    for (const c of CHAPTER_IDS) {
      expect(chapterBytes(c)).toBe(MODELS.filter((m) => m.chapters.includes(c)).reduce((s, m) => s + m.bytes, 0));
    }
  });
});
