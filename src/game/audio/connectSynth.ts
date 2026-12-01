/**
 * Creates the one SynthHost, unlocks it on the first user gesture and keeps its
 * on/off state in step with the settings. No scene touches the synth.
 */
import { isMuted } from '../../core/settings';
import type { Settings } from '../../story/types';
import { SynthHost, type AudioContextLike } from './SynthHost';

/** Registry key that holds the SynthHost. */
export const REGISTRY_SYNTH = 'synth';

/** Gestures that may unlock audio. */
export const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'keydown', 'touchend'] as const;

export interface ConnectSynthOptions {
  win: {
    addEventListener(type: string, fn: () => void, options?: boolean | { capture?: boolean }): void;
    removeEventListener(type: string, fn: () => void, options?: boolean | { capture?: boolean }): void;
  };
  game: { registry: { set(key: string, value: unknown): unknown } };
  director: {
    readonly state: { readonly settings: Settings };
    onSettingsChange(fn: (s: Settings) => void): () => void;
  };
  createContext: () => AudioContextLike;
}

export interface SynthConnection {
  readonly synth: SynthHost;
  destroy(): void;
}

export function connectSynth({ win, game, director, createContext }: ConnectSynthOptions): SynthConnection {
  let ctx: AudioContextLike | null = null;
  const synth = new SynthHost({
    createContext: () => {
      ctx = createContext();
      return ctx;
    },
  });
  game.registry.set(REGISTRY_SYNTH, synth);
  synth.setEnabled(!isMuted(director.state.settings));
  const stopSettings = director.onSettingsChange((s) => synth.setEnabled(!isMuted(s)));

  let listening = true;
  const removeListeners = (): void => {
    if (!listening) return;
    listening = false;
    for (const type of UNLOCK_EVENTS) win.removeEventListener(type, onGesture, true);
  };
  const onGesture = (): void => {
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
      stopSettings();
      synth.destroy();
    },
  };
}
