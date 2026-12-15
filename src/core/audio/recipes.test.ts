import { describe, expect, it } from 'vitest';
import { MASTER_CAP, MIN_REDUCED_ATTACK_S, clampMaster, envelopeAt, transientsInWindow } from './mix';
import { CUES, cueById, scheduleFor, type CueId, type Layer } from './recipes';

describe('audio mix', () => {
  it('clampMaster never exceeds the cap', () => {
    expect(MASTER_CAP).toBe(0.25);
    for (const g of [0, 0.1, 0.25, 0.5, 1, 99, Infinity]) {
      expect(clampMaster(g)).toBeLessThanOrEqual(0.25);
    }
    expect(clampMaster(-1)).toBe(0);
    expect(clampMaster(NaN)).toBe(0);
  });

  it('envelope ends at 0 after release', () => {
    const env = { attack: 0.1, hold: 0.2, release: 0.3 };
    expect(envelopeAt(env, 0)).toBe(0);
    expect(envelopeAt(env, 0.05)).toBeCloseTo(0.5);
    expect(envelopeAt(env, 0.2)).toBe(1);
    expect(envelopeAt(env, 0.61)).toBe(0);
    expect(envelopeAt(env, 10)).toBe(0);
  });

  it('counts transients in a window', () => {
    const items = [{ start: 0, attack: 0 }, { start: 0.5, attack: 0 }, { start: 1, attack: 0 }];
    expect(transientsInWindow(items, 0, 1)).toBe(2);
  });
});

describe('cue recipes', () => {
  it('reduced schedule has no attack under 150 ms', () => {
    for (const cue of CUES) {
      for (const s of scheduleFor(cue, true)) {
        expect(s.env.attack).toBeGreaterThanOrEqual(0.15);
      }
    }
    expect(scheduleFor(CUES[0]!, false)[0]!.env.attack).toBeLessThan(0.15);
  });

  it('every cue has a non-empty caption', () => {
    expect(CUES.length).toBeGreaterThan(0);
    for (const cue of CUES) expect(cue.caption.trim().length).toBeGreaterThan(0);
  });

  it('every CueId resolves', () => {
    const ids: CueId[] = ['click', 'success', 'bang', 'fail', 'skip'];
    for (const id of ids) expect(cueById(id).id).toBe(id);
    expect(CUES.length).toBe(ids.length);
  });

  it('fail is gentle: no square or sawtooth, peak no louder than success', () => {
    const peak = (layers: readonly Layer[]) => Math.max(...layers.map((l) => l.gain));
    const fail = cueById('fail');
    const all = [...fail.layers, ...(fail.reducedLayers ?? [])];
    for (const l of all) {
      if (l.kind === 'tone') expect(['square', 'sawtooth']).not.toContain(l.wave);
    }
    expect(peak(fail.layers)).toBeLessThanOrEqual(peak(cueById('success').layers));
  });

  it('reduced layers keep attack at or above the minimum for every cue', () => {
    for (const cue of CUES) {
      for (const s of scheduleFor(cue, true)) expect(s.env.attack).toBeGreaterThanOrEqual(MIN_REDUCED_ATTACK_S);
    }
  });
});

describe('cueById errors', () => {
  it('throws on an unknown id and names it', () => {
    expect(() => cueById('nope-xyz' as CueId)).toThrow(/nope-xyz/);
  });
});
