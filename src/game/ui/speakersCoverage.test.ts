import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../story/chapters';
import { KNOWN_SPEAKER_IDS, speakerName } from './speakers';

describe('speaker ids in all chapters', () => {
  it('covers 12 chapters', () => {
    expect(CHAPTERS).toHaveLength(12);
  });

  it('every known id has an explicit display name', () => {
    expect(speakerName('narrator')).toBeNull();
    expect(KNOWN_SPEAKER_IDS.length).toBeGreaterThan(0);
    for (const id of KNOWN_SPEAKER_IDS) {
      expect(speakerName(id)).toBeTruthy();
    }
    expect(speakerName('girl-tachyon')).toBe('Girl Tachyon');
    expect(speakerName('harry-and-helen')).toBe('Harry and Helen');
  });

  for (const chapter of CHAPTERS) {
    it(`${chapter.id}: every line speaker is narrator or a known id`, () => {
      const bad: string[] = [];
      for (const beat of chapter.beats) {
        for (const line of beat.lines) {
          if (line.speaker !== 'narrator' && !KNOWN_SPEAKER_IDS.includes(line.speaker)) {
            bad.push(`${beat.id}/${line.id}: ${line.speaker}`);
          }
        }
      }
      expect(bad).toEqual([]);
    });
  }
});
