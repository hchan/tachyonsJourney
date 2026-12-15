import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../story/chapters';
import { speakerName } from './speakers';

/**
 * Local copy of the known speaker ids (the NAMES table in speakers.ts is not exported).
 * Drift risk: a new cast id must be added here and to speakers.ts together.
 * The test below also checks speakerName() against this list, which catches most drift.
 */
const KNOWN_NAMES: Readonly<Record<string, string>> = {
  tachyon: 'Tachyon',
  'girl-tachyon': 'Girl Tachyon',
  harry: 'Harry',
  helen: 'Helen',
  'harry-and-helen': 'Harry and Helen',
  garry: 'Garry',
  ingrid: 'Ingrid',
  tera: 'Tera',
};

describe('speaker ids in all chapters', () => {
  it('covers 12 chapters', () => {
    expect(CHAPTERS).toHaveLength(12);
  });

  it('the local list matches speakerName()', () => {
    expect(speakerName('narrator')).toBeNull();
    for (const [id, name] of Object.entries(KNOWN_NAMES)) {
      expect(speakerName(id)).toBe(name);
    }
  });

  for (const chapter of CHAPTERS) {
    it(`${chapter.id}: every line speaker is narrator or a known id`, () => {
      const bad: string[] = [];
      for (const beat of chapter.beats) {
        for (const line of beat.lines) {
          if (line.speaker !== 'narrator' && !(line.speaker in KNOWN_NAMES)) {
            bad.push(`${beat.id}/${line.id}: ${line.speaker}`);
          }
        }
      }
      expect(bad).toEqual([]);
    });
  }
});
