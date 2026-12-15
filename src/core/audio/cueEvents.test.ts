import { describe, expect, it } from 'vitest';
import { BIGBANG_CUE_GROUP, SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from './cueEvents';
import { CUES } from './recipes';

describe('cue event constants', () => {
  it('pins the event names and group', () => {
    expect(SOUND_CUE_EVENT).toBe('sound-cue');
    expect(SOUND_CUE_STOP_EVENT).toBe('sound-cue-stop');
    expect(BIGBANG_CUE_GROUP).toBe('bigbang');
  });

  it('keeps the play and stop events distinct', () => {
    expect(SOUND_CUE_EVENT).not.toBe(SOUND_CUE_STOP_EVENT);
  });

  it.each(['success', 'fail', 'skip'])('has a recipe for outcome cue %s', (id) => {
    expect(CUES.some((c) => c.id === id)).toBe(true);
  });
});
