/**
 * Routes `game.events` sound cues and delegated UI clicks to the synth.
 * Reduced motion is read from the registry on every cue. Scenes never touch the synth.
 */
import { bigBangCueById, isBigBangCueId } from '../../core/audio/bigbangCue';
import { BIGBANG_CUE_GROUP, SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from '../../core/audio/cueEvents';
import { isProgressNoteId, progressNoteCue } from '../../core/audio/progressNotes';
import { isStringNoteId, stringNoteCue } from '../../core/audio/stringNotes';
import { cueById, type CueId } from '../../core/audio/recipes';
import { WORMHOLE_CUE_GROUP, isWormholeCueId, wormholeCueById } from '../../core/audio/wormholeCue';
import type { PlayableCue, SynthHost } from './SynthHost';
import { REDUCED_MOTION_REGISTRY_KEY } from '../reducedMotionRead';

/** Registry key for the resolved reduced-motion flag (set by the shell). */
export const CUE_REDUCED_MOTION_KEY = REDUCED_MOTION_REGISTRY_KEY;

/** Minimum gap between two UI click sounds. */
export const CLICK_MIN_GAP_MS = 60;

/** Elements that count as a click target. */
export const CLICK_SELECTOR = 'button, [role="button"], input[type="checkbox"]';

const KNOWN_OUTCOMES: readonly CueId[] = ['success', 'fail', 'skip'];

export interface CueRouterOptions {
  game: {
    events: {
      on(event: string, fn: (...args: never[]) => void): unknown;
      off(event: string, fn: (...args: never[]) => void): unknown;
      once(event: string, fn: (...args: never[]) => void): unknown;
    };
    registry: { get(key: string): unknown };
  };
  doc: {
    addEventListener(type: 'click', fn: (e: Event) => void, capture?: boolean): void;
    removeEventListener(type: 'click', fn: (e: Event) => void, capture?: boolean): void;
  };
  synth: Pick<SynthHost, 'cue' | 'stopGroup'>;
  now?: () => number;
}

export interface CueRouter {
  destroy(): void;
}

export function connectCueRouter({
  game,
  doc,
  synth,
  now = () => performance.now(),
}: CueRouterOptions): CueRouter {
  const reduced = (): boolean => game.registry.get(CUE_REDUCED_MOTION_KEY) === true;

  const onCue = (id: unknown): void => {
    if (typeof id !== 'string') return;
    if (isBigBangCueId(id)) {
      synth.cue(bigBangCueById(id), { reduced: reduced(), group: BIGBANG_CUE_GROUP });
      return;
    }
    if (isWormholeCueId(id)) {
      // PlayableCue does not list this recipe yet; the synth reads only its layers and caption.
      const recipe = wormholeCueById(id) as unknown as PlayableCue;
      synth.cue(recipe, { reduced: reduced(), group: WORMHOLE_CUE_GROUP });
      return;
    }
    if (isStringNoteId(id)) {
      const recipe = stringNoteCue(Number(id.slice('string-note-'.length)));
      synth.cue(recipe, { reduced: reduced() });
      return;
    }
    if (isProgressNoteId(id)) {
      // PlayableCue does not list this recipe yet; the synth reads only its layers and caption.
      const recipe = progressNoteCue(Number(id.slice('progress-note-'.length)));
      synth.cue(recipe as unknown as PlayableCue, { reduced: reduced() });
      return;
    }
    if (!KNOWN_OUTCOMES.includes(id as CueId)) return;
    synth.cue(cueById(id as CueId), { reduced: reduced() });
  };

  const onStop = (): void => {
    synth.stopGroup(BIGBANG_CUE_GROUP);
    synth.stopGroup(WORMHOLE_CUE_GROUP);
  };

  let lastClick = -Infinity;
  const onClick = (e: Event): void => {
    const target = e.target as { closest?: (s: string) => unknown } | null;
    if (!target || typeof target.closest !== 'function' || !target.closest(CLICK_SELECTOR)) return;
    const t = now();
    if (t - lastClick < CLICK_MIN_GAP_MS) return;
    lastClick = t;
    synth.cue(cueById('click'), { reduced: reduced() });
  };

  let destroyed = false;
  const destroy = (): void => {
    if (destroyed) return;
    destroyed = true;
    game.events.off(SOUND_CUE_EVENT, onCue);
    game.events.off(SOUND_CUE_STOP_EVENT, onStop);
    game.events.off('destroy', destroy);
    doc.removeEventListener('click', onClick, true);
  };

  game.events.on(SOUND_CUE_EVENT, onCue);
  game.events.on(SOUND_CUE_STOP_EVENT, onStop);
  game.events.once('destroy', destroy);
  doc.addEventListener('click', onClick, true);
  return { destroy };
}
