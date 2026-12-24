import type { CueId } from './recipes';

/** Event name emitted on `game.events` when a mini-game outcome should make a sound. */
export const SOUND_CUE_EVENT = 'sound-cue';

/** The cues a mini-game outcome can request. The payload of SOUND_CUE_EVENT is one of these. */
export type OutcomeCueId = Extract<CueId, 'success' | 'fail' | 'skip'>;

/**
 * Emitted on `game.events` to fade out every voice the Big Bang cues and the wormhole
 * cues started (skip, finish or leaving the scene). No payload. The synth ramps down,
 * never cuts.
 */
export const SOUND_CUE_STOP_EVENT = 'sound-cue-stop';

/** Voice group the router gives to every Big Bang cue, so one stop reaches them all. */
export const BIGBANG_CUE_GROUP = 'bigbang';
