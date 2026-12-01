import type { CueId } from './recipes';

/** Event name emitted on `game.events` when a mini-game outcome should make a sound. */
export const SOUND_CUE_EVENT = 'sound-cue';

/** The cues a mini-game outcome can request. The payload of SOUND_CUE_EVENT is one of these. */
export type OutcomeCueId = Extract<CueId, 'success' | 'fail' | 'skip'>;
