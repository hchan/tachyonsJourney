import { describe, expect, it } from 'vitest';
import { HARMONIC_CEILING_HZ } from './harmonics';
import { MIN_REDUCED_ATTACK_S } from './mix';
import {
  WORMHOLE_CUES,
  WORMHOLE_CUE_GROUP,
  type WormholeCueId,
  isWormholeCueId,
  wormholeCueById,
  wormholeLayers,
  wormholePeak,
} from './wormholeCue';

describe('wormhole cue recipes', () => {
  it('has the swell and the heart chord with their captions', () => {
    expect(WORMHOLE_CUES.map((c) => [c.id, c.caption])).toEqual([
      ['wormhole-swell', 'A soft swell as the wormhole glows'],
      ['wormhole-heart', 'A warm, gentle chord'],
    ]);
    expect(wormholeLayers('wormhole-heart', false).length).toBeGreaterThanOrEqual(3);
  });

  it('keeps every tone finite, audible and under the ceiling, full and reduced', () => {
    for (const cue of WORMHOLE_CUES)
      for (const l of [...cue.layers, ...cue.reducedLayers]) {
        expect(l.kind).toBe('tone');
        if (l.kind !== 'tone') continue;
        for (const f of [l.freq, l.freqEnd ?? l.freq]) {
          expect(f).toBeGreaterThan(20);
          expect(f).toBeLessThan(HARMONIC_CEILING_HZ);
        }
      }
  });

  it('reduced layers attack at the floor or slower and peak lower', () => {
    for (const cue of WORMHOLE_CUES) {
      expect(cue.reducedLayers.length).toBeGreaterThan(0);
      for (const l of cue.reducedLayers) expect(l.env.attack).toBeGreaterThanOrEqual(MIN_REDUCED_ATTACK_S);
      expect(wormholeLayers(cue.id, true)).toEqual(cue.reducedLayers);
      expect(wormholeLayers(cue.id, false)).toEqual(cue.layers);
      expect(wormholePeak(cue.id, true)).toBeLessThan(wormholePeak(cue.id, false));
    }
  });

  it('recognises only its own ids and uses its own voice group', () => {
    expect(isWormholeCueId('wormhole-swell')).toBe(true);
    expect(isWormholeCueId('wormhole-heart')).toBe(true);
    expect(isWormholeCueId('bang')).toBe(false);
    expect(isWormholeCueId(3)).toBe(false);
    expect(WORMHOLE_CUE_GROUP).toBe('wormhole');
  });

  it('wormholeCueById throws on an unknown id and names it', () => {
    expect(() => wormholeCueById('nope-xyz' as WormholeCueId)).toThrow(/nope-xyz/);
  });
});
