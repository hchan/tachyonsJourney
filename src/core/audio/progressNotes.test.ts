import { describe, expect, it } from 'vitest';
import { HARMONIC_CEILING_HZ } from './harmonics';
import { MIN_REDUCED_ATTACK_S } from './mix';
import {
  isProgressNoteId,
  progressNoteCue,
  progressNoteId,
  PROGRESS_NOTE_COUNT,
} from './progressNotes';
import { CUES, type Layer } from './recipes';

const sum = (ls: readonly Layer[]) => ls.reduce((a, l) => a + l.gain, 0);
const freq = (i: number) => (progressNoteCue(i).layers[0] as { freq: number }).freq;
const indices = Array.from({ length: PROGRESS_NOTE_COUNT }, (_, i) => i);

describe('progress note cues', () => {
  it('ids round-trip and reject others', () => {
    expect(progressNoteId(3)).toBe('progress-note-3');
    for (const i of indices) {
      expect(isProgressNoteId(progressNoteId(i))).toBe(true);
      expect(progressNoteCue(i).id).toBe(progressNoteId(i));
    }
    for (const bad of ['success', 'string-note-1', 'progress-note-', 'progress-note-x', 'progress-note--1', 4])
      expect(isProgressNoteId(bad)).toBe(false);
  });

  it('notes rise with i', () => {
    for (const i of indices.slice(1)) expect(freq(i)).toBeGreaterThan(freq(i - 1));
  });

  it('clamps bad indices to the first or last note', () => {
    const top = PROGRESS_NOTE_COUNT - 1;
    for (const i of [-1, -Infinity, NaN, 0.9]) expect(freq(i)).toBe(freq(0));
    for (const i of [PROGRESS_NOTE_COUNT, 999, Infinity]) expect(freq(i)).toBe(freq(top));
  });

  it('keeps every frequency under the ceiling', () => {
    for (const i of indices) {
      const cue = progressNoteCue(i);
      for (const l of [...cue.layers, ...cue.reducedLayers]) {
        expect(l.kind).toBe('tone');
        if (l.kind === 'tone') expect(l.freq).toBeLessThanOrEqual(HARMONIC_CEILING_HZ);
      }
    }
  });

  it('is short, quieter than success, and reduced is lighter', () => {
    const success = CUES.find((c) => c.id === 'success')!;
    for (const i of indices) {
      const cue = progressNoteCue(i);
      expect(cue.caption).toBe('Soft rising note');
      expect(sum(cue.layers)).toBeLessThan(sum(success.layers));
      expect(cue.reducedLayers.length).toBeGreaterThan(0);
      expect(sum(cue.reducedLayers)).toBeLessThan(sum(cue.layers));
      for (const l of [...cue.layers, ...cue.reducedLayers])
        expect(l.start + l.env.attack + l.env.hold + l.env.release).toBeLessThanOrEqual(0.5);
      for (const l of cue.reducedLayers)
        expect(l.env.attack).toBeGreaterThanOrEqual(MIN_REDUCED_ATTACK_S);
    }
  });
});
