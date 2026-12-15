/**
 * Creates the one SynthHost, unlocks it on the first user gesture and keeps its
 * on/off state in step with the settings. No scene touches the synth.
 */
import { cueById } from '../../core/audio/recipes';
import { isMuted } from '../../core/settings';
import type { Settings } from '../../story/types';
import { connectCueRouter, type CueRouter, type CueRouterOptions } from './cueRouter';
import { connectPadRouter, type PadFlowEvent, type PadRouter } from './padRouter';
import {
  createSoundCaption,
  type SoundCaption,
  type SoundCaptionOptions,
} from '../ui/SoundCaption';
import { SynthHost, type AudioContextLike } from './SynthHost';
import { REDUCED_MOTION_REGISTRY_KEY } from '../reducedMotionRead';

/** Registry key that holds the SynthHost. */
export const REGISTRY_SYNTH = 'synth';

/** Minimum gap between two volume-preview clicks. */
export const VOLUME_CLICK_MIN_GAP_MS = 120;

/** Gestures that may unlock audio. */
export const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'keydown', 'touchend'] as const;

export interface ConnectSynthOptions {
  win: {
    addEventListener(type: string, fn: () => void, options?: boolean | { capture?: boolean }): void;
    removeEventListener(
      type: string,
      fn: () => void,
      options?: boolean | { capture?: boolean },
    ): void;
  };
  game: {
    registry: { set(key: string, value: unknown): unknown; get?(key: string): unknown };
    events?: CueRouterOptions['game']['events'];
  };
  /** With `doc` and `game.events`, cue events and UI clicks are routed to the synth. */
  doc?: CueRouterOptions['doc'] & { readonly visibilityState?: string };
  director: {
    readonly state: { readonly settings: Settings };
    onSettingsChange(fn: (s: Settings) => void): () => void;
    /** When present, chapter pads follow the flow. */
    onFlowChange?(fn: (e: PadFlowEvent) => void): () => void;
  };
  /** When present, cues are captioned in this UI root (`uiRootFor(game).el`). */
  captions?: Pick<SoundCaptionOptions, 'doc' | 'parent'>;
  createContext: () => AudioContextLike;
  /** Clock for the volume-preview rate limit; defaults to performance.now. */
  now?: () => number;
}

export interface SynthConnection {
  readonly synth: SynthHost;
  destroy(): void;
}

export function connectSynth({
  win,
  game,
  doc,
  director,
  captions,
  createContext,
  now = () => performance.now(),
}: ConnectSynthOptions): SynthConnection {
  let ctx: AudioContextLike | null = null;
  const synth = new SynthHost({
    createContext: () => {
      ctx = createContext();
      return ctx;
    },
  });
  game.registry.set(REGISTRY_SYNTH, synth);
  // A tab opened in the background starts hidden; shell.ts only reports later changes.
  if (doc?.visibilityState === 'hidden') synth.setHidden(true);
  let lastVolume = director.state.settings.volume;
  let lastPreview = -Infinity;
  let trailing: ReturnType<typeof setTimeout> | null = null;
  const cancelTrailing = (): void => {
    if (trailing !== null) clearTimeout(trailing);
    trailing = null;
  };
  const playPreview = (): void => {
    cancelTrailing();
    lastPreview = now();
    const reduced = game.registry.get?.(REDUCED_MOTION_REGISTRY_KEY) === true;
    synth.cue(cueById('click'), { reduced });
  };
  const applySettings = (s: Settings): void => {
    synth.setEnabled(!isMuted(s));
    synth.setVolume(s.volume);
    synth.setEffectsEnabled(s.effectsOn);
    synth.setMusicEnabled(s.musicOn);
    if (s.volume === lastVolume) return;
    lastVolume = s.volume;
    // One click so the player hears the new level (the synth drops it if sound or effects are off).
    // Inside the rate-limit window the click waits for the window's end, so the last value is heard.
    const wait = VOLUME_CLICK_MIN_GAP_MS - (now() - lastPreview);
    if (wait > 0) {
      trailing ??= setTimeout(playPreview, wait);
      return;
    }
    playPreview();
  };
  applySettings(director.state.settings);
  const stopSettings = director.onSettingsChange(applySettings);
  let router: CueRouter | null = null;
  if (doc && game.events && 'get' in game.registry) {
    router = connectCueRouter({
      game: { events: game.events, registry: game.registry as never },
      doc,
      synth,
    });
  }
  const padRouter: PadRouter | null = director.onFlowChange
    ? connectPadRouter({ director: { onFlowChange: (fn) => director.onFlowChange!(fn) }, synth })
    : null;
  const caption: SoundCaption | null = captions ? createSoundCaption({ ...captions, synth }) : null;

  let listening = true;
  const removeListeners = (): void => {
    if (!listening) return;
    listening = false;
    for (const type of UNLOCK_EVENTS) win.removeEventListener(type, onGesture, true);
  };
  const onGesture = (): void => {
    // No unlock (so no resume) while the tab is hidden; the next gesture retries.
    if (doc?.visibilityState === 'hidden') return;
    synth.unlock().then(
      () => {
        if (ctx?.state === 'running') removeListeners();
      },
      () => {
        // resume() was refused: keep listening for the next gesture.
      },
    );
  };
  for (const type of UNLOCK_EVENTS) win.addEventListener(type, onGesture, true);

  let destroyed = false;
  return {
    synth,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      removeListeners();
      cancelTrailing();
      router?.destroy();
      padRouter?.destroy();
      caption?.destroy();
      stopSettings();
      synth.destroy();
    },
  };
}
