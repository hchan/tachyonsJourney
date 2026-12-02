import { describe, expect, it } from 'vitest';
import { HARMONIC_CEILING_HZ } from './harmonics';
import { MIN_REDUCED_ATTACK_S } from './mix';
import { CUES } from './recipes';
import { isStringNoteId, stringNoteCue, stringNoteId, STRING_NOTE_COUNT } from './stringNotes';

const sum = (ls: readonly { gain: number }[]) => ls.reduce((a, l) => a + l.gain, 0);
const indices = Array.from({ length: STRING_NOTE_COUNT }, (_, i) => i);

describe('string note cues', () => {
  it('ids round-trip and reject others', () => {
    expect(stringNoteId(3)).toBe('string-note-3');
    for (const i of indices) {
      expect(isStringNoteId(stringNoteId(i))).toBe(true);
      expect(stringNoteCue(i).id).toBe(stringNoteId(i));
    }
    expect(isStringNoteId('success')).toBe(false);
    expect(isStringNoteId('string-note-')).toBe(false);
    expect(isStringNoteId('string-note-x')).toBe(false);
    expect(isStringNoteId(4)).toBe(false);
  });

  it('bases rise with i', () => {
    const base = (i: number) => stringNoteCue(i).layers[0]!;
    for (const i of indices.slice(1)) {
      expect(base(i).kind === 'tone' && base(i - 1).kind === 'tone').toBe(true);
      expect((base(i) as { freq: number }).freq).toBeGreaterThan(
        (base(i - 1) as { freq: number }).freq,
      );
    }
  });

  it('keeps every frequency under the ceiling', () => {
    for (const i of indices) {
      for (const l of [...stringNoteCue(i).layers, ...stringNoteCue(i).reducedLayers]) {
        if (l.kind === 'tone') expect(l.freq).toBeLessThanOrEqual(HARMONIC_CEILING_HZ);
      }
    }
  });

  it('is no louder than success, and reduced is lighter', () => {
    const success = CUES.find((c) => c.id === 'success')!;
    for (const i of indices) {
      const cue = stringNoteCue(i);
      expect(sum(cue.layers)).toBeLessThanOrEqual(sum(success.layers));
      expect(cue.reducedLayers.length).toBeGreaterThan(0);
      expect(cue.reducedLayers.length).toBeLessThan(cue.layers.length);
      for (const l of cue.reducedLayers)
        expect(l.env.attack).toBeGreaterThanOrEqual(MIN_REDUCED_ATTACK_S);
      expect(cue.caption).toBe('Soft string note');
    }
  });
});
