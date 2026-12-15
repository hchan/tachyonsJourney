import { describe, expect, it } from 'vitest';
import { BIGBANG_BEATS, FLASH_FADE_MS, MAX_FLASHES_PER_SECOND } from '../bigbangBeats';
import { MIN_REDUCED_ATTACK_S } from './mix';
import {
  BIGBANG_CUES,
  type BigBangCueId,
  bigBangCueById,
  bigBangLayers,
  bigBangPeak,
  bigBangTransients,
  cueIdForBeat,
  isBigBangCueId,
  maxTransientsPerSecond,
} from './bigbangCue';

describe('Big Bang cue recipes', () => {
  it('has at most 3 transients in any second, full and reduced', () => {
    expect(maxTransientsPerSecond(bigBangTransients(false))).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
    expect(maxTransientsPerSecond(bigBangTransients(true))).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
    expect(bigBangTransients(false).length).toBeGreaterThan(0);
    // The counter itself catches a burst.
    expect(maxTransientsPerSecond([0, 0.1, 0.2, 0.3].map((start) => ({ start, attack: 0.01 })))).toBe(4);
  });

  it('reduced version has no attack under 150 ms and a lower peak', () => {
    for (const cue of BIGBANG_CUES) {
      for (const l of bigBangLayers(cue.id, true)) expect(l.env.attack).toBeGreaterThanOrEqual(MIN_REDUCED_ATTACK_S);
      expect(bigBangPeak(cue.id, true)).toBeLessThan(bigBangPeak(cue.id, false));
    }
    expect(bigBangPeak('bang', true)).toBeLessThanOrEqual(0.3);
  });

  it('the bang swell follows the flash fade', () => {
    for (const l of bigBangCueById('bang').layers) expect(l.env.release).toBe(FLASH_FADE_MS / 1000);
  });

  it('every sounded beat has a recipe with a caption, and the soft whoosh replaces a scream', () => {
    for (const b of BIGBANG_BEATS) {
      const id = cueIdForBeat(b.id);
      if (id) expect(bigBangCueById(id).caption.trim().length).toBeGreaterThan(0);
    }
    expect(cueIdForBeat('caption')).toBeNull();
    expect(cueIdForBeat('scream')).toBe('bigbang-whoosh');
    for (const l of bigBangCueById('bigbang-whoosh').layers) expect(l.env.attack).toBeGreaterThanOrEqual(0.5);
  });

  it('recognises only its own ids', () => {
    expect(isBigBangCueId('bang')).toBe(true);
    expect(isBigBangCueId('success')).toBe(false);
    expect(isBigBangCueId(3)).toBe(false);
  });
});

describe('Big Bang cue error paths', () => {
  it('bigBangCueById throws on an unknown id and names it', () => {
    expect(() => bigBangCueById('nope-xyz' as BigBangCueId)).toThrow(/nope-xyz/);
  });

  it('maxTransientsPerSecond of nothing is 0', () => {
    expect(maxTransientsPerSecond([])).toBe(0);
  });

  it('cueIdForBeat is null for every silent beat', () => {
    const voiced = new Set(['bang', 'music', 'scream']);
    const silent = BIGBANG_BEATS.filter((b) => !voiced.has(b.id));
    expect(silent.length).toBeGreaterThan(0);
    for (const b of silent) expect(cueIdForBeat(b.id)).toBeNull();
  });
});
