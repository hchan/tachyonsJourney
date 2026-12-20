/** Pure settings helpers. No phaser, three or DOM. */
import type { SaveState, Settings, TextSize } from '../story/types';
import { TEXT_SCALE, sanitiseSettings } from './save';

// The table lives in save.ts (sanitiseSettings reads its keys); re-exported to avoid an import cycle.
export { TEXT_SCALE } from './save';

/** Returns a new save with the patch merged into settings and sanitised. Progress is untouched. */
export function updateSettings(save: SaveState, patch: Partial<Settings>): SaveState {
  const merged: Record<string, unknown> = { ...save.settings };
  for (const key of Object.keys(save.settings)) {
    const value = (patch as Record<string, unknown>)[key];
    if (value !== undefined) merged[key] = value;
  }
  const clean = sanitiseSettings(merged);
  // A rejected value keeps the previous setting, not the default.
  const prev = save.settings;
  const settings: Settings = {
    reducedMotion:
      typeof merged.reducedMotion === 'boolean' ? clean.reducedMotion : prev.reducedMotion,
    textSize: merged.textSize === clean.textSize ? clean.textSize : prev.textSize,
    soundOn: typeof merged.soundOn === 'boolean' ? clean.soundOn : prev.soundOn,
    musicOn: typeof merged.musicOn === 'boolean' ? clean.musicOn : prev.musicOn,
    effectsOn: typeof merged.effectsOn === 'boolean' ? clean.effectsOn : prev.effectsOn,
    volume: merged.volume === clean.volume ? clean.volume : prev.volume,
    highContrast: typeof merged.highContrast === 'boolean' ? clean.highContrast : prev.highContrast,
    plainFont: typeof merged.plainFont === 'boolean' ? clean.plainFont : prev.plainFont,
  };
  return { ...save, settings };
}

export function textScale(size: TextSize): number {
  return TEXT_SCALE[size];
}

/** The OS can only add calm, never remove it. */
export function resolveReducedMotion(settings: Settings, osPrefersReduced: boolean): boolean {
  return settings.reducedMotion || osPrefersReduced;
}

/** Master switch: off silences everything. */
export function isMuted(settings: Settings): boolean {
  return !settings.soundOn;
}

export function musicAllowed(settings: Settings): boolean {
  return settings.soundOn && settings.musicOn;
}

export function effectsAllowed(settings: Settings): boolean {
  return settings.soundOn && settings.effectsOn;
}
