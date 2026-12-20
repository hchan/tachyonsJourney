/**
 * Versioned save with injected storage. Pure: the caller passes a StorageLike
 * (localStorage in the browser, a Map-backed fake in tests). Loading never throws
 * and never blocks the player: any bad data falls back to a fresh save.
 */
import {
  CHAPTER_IDS,
  ENDING_IDS,
  SAVE_VERSION,
  type ChapterId,
  type EndingId,
  type SaveState,
  type Settings,
  type TextSize,
} from '../story/types';
import { DEFAULT_SETTINGS, newSave } from './contracts';
import { sanitiseFound } from './endingPath';

/** The subset of the Web Storage API the game uses. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Text scale per size. sanitiseSettings accepts exactly these keys; settings.ts re-exports it. */
export const TEXT_SCALE: Readonly<Record<TextSize, number>> = {
  normal: 1,
  large: 1.25,
  huge: 1.5,
  max: 2,
};

export const SAVE_KEY = 'tachyons-journey.save';
/** Holds the raw text of the last save that could not be read, so a later write cannot lose it. */
export const UNREADABLE_KEY = 'tachyons-journey.save.unreadable';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isChapterId = (v: unknown): v is ChapterId =>
  typeof v === 'string' && (CHAPTER_IDS as readonly string[]).includes(v);

const isEndingId = (v: unknown): v is EndingId =>
  typeof v === 'string' && (ENDING_IDS as readonly string[]).includes(v);

export function sanitiseSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return DEFAULT_SETTINGS;
  const size = raw.textSize;
  // Old saves (no soundOn) used musicOn:false for "all sound off".
  const legacySilent = !('soundOn' in raw) && raw.musicOn === false;
  const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
  const vol = raw.volume;
  return {
    reducedMotion:
      typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    textSize:
      typeof size === 'string' && Object.hasOwn(TEXT_SCALE, size)
        ? (size as TextSize)
        : DEFAULT_SETTINGS.textSize,
    soundOn: legacySilent ? false : flag(raw.soundOn, DEFAULT_SETTINGS.soundOn),
    musicOn: legacySilent ? true : flag(raw.musicOn, DEFAULT_SETTINGS.musicOn),
    effectsOn: flag(raw.effectsOn, DEFAULT_SETTINGS.effectsOn),
    volume:
      typeof vol === 'number' && Number.isFinite(vol)
        ? Math.min(1, Math.max(0, vol))
        : DEFAULT_SETTINGS.volume,
    highContrast:
      typeof raw.highContrast === 'boolean' ? raw.highContrast : DEFAULT_SETTINGS.highContrast,
    plainFont: typeof raw.plainFont === 'boolean' ? raw.plainFont : DEFAULT_SETTINGS.plainFont,
  };
}

/** v2 saves keep progress when the saved chapter id is unknown; v0 and v1 saves do not. */
const KEEP_UNKNOWN_CHAPTER = true;

/** Builds a current-version save from loosely shaped fields, or null if unusable. */
function build(
  chapterId: unknown,
  stepIndex: unknown,
  completed: unknown,
  ending: unknown,
  settings: unknown,
  found?: unknown,
  keepUnknownChapter = false,
): SaveState | null {
  if (!keepUnknownChapter && !isChapterId(chapterId)) return null;
  const step =
    typeof stepIndex === 'number' && Number.isInteger(stepIndex) && stepIndex >= 0 ? stepIndex : 0;
  const doneSet = new Set(Array.isArray(completed) ? completed.filter(isChapterId) : []);
  const done = CHAPTER_IDS.filter((id) => doneSet.has(id));
  const endingId = isEndingId(ending) ? ending : null;
  // v0 and v1 saves have no list: the one ending they recorded counts as found.
  const endingsFound = sanitiseFound([
    ...(Array.isArray(found) ? (found as unknown[]) : []),
    ...(endingId === null ? [] : [endingId]),
  ]);
  // A v2 save naming a chapter we no longer know keeps its progress and resumes at the
  // first unfinished chapter (the last one if all are done), at step 0. The last chapter
  // opens with the fate choice, which leads to the ending; no ending is invented here.
  const known = isChapterId(chapterId);
  const resumeId = known
    ? chapterId
    : (CHAPTER_IDS.find((id) => !done.includes(id)) ?? CHAPTER_IDS[CHAPTER_IDS.length - 1]!);
  return {
    version: SAVE_VERSION,
    chapterId: resumeId,
    stepIndex: known ? step : 0,
    completedChapters: done,
    ending: endingId,
    endingsFound,
    settings: sanitiseSettings(settings),
  };
}

/**
 * Migrates any parsed save to the current shape, or returns null if it cannot.
 * v0 (early prototype shape): { version: 0, chapter, step, done, settings? }.
 * v1 has no `endingsFound`: it becomes `[ending]` or `[]`.
 */
export function migrate(raw: unknown): SaveState | null {
  if (!isRecord(raw)) return null;
  if (raw.version === 0) {
    return build(raw.chapter, raw.step, raw.done, null, raw.settings);
  }
  if (raw.version === 1) {
    const s = build(raw.chapterId, raw.stepIndex, raw.completedChapters, raw.ending, raw.settings);
    // Chapter 12 now opens with the fate choice: an unfinished v1 save restarts it there.
    return s !== null && s.chapterId === 'ch12-you-found-me' && s.ending === null
      ? { ...s, stepIndex: 0 }
      : s;
  }
  if (raw.version === SAVE_VERSION) {
    return build(
      raw.chapterId,
      raw.stepIndex,
      raw.completedChapters,
      raw.ending,
      raw.settings,
      raw.endingsFound,
      KEEP_UNKNOWN_CHAPTER,
    );
  }
  return null; // unknown or future version
}

/** True if a save exists that is not a fresh start (for a "Continue" button). */
export function hasProgress(save: SaveState): boolean {
  return (
    save.stepIndex > 0 ||
    save.completedChapters.length > 0 ||
    save.ending !== null ||
    save.endingsFound.length > 0
  );
}

/** Loads the save. Missing, corrupt, unknown or throwing storage all give a fresh save (keeping settings if the JSON had them). */
export function loadSave(storage: StorageLike): SaveState {
  try {
    const text = storage.getItem(SAVE_KEY);
    if (text === null) return newSave();
    let parsed: unknown = null;
    let migrated: SaveState | null = null;
    try {
      parsed = JSON.parse(text);
      migrated = migrate(parsed);
    } catch {
      migrated = null;
    }
    if (migrated !== null) return migrated;
    keepUnreadable(storage, text);
    // Readable JSON with a settings object: keep the settings (never progress), so a
    // reduced-motion player is not handed full motion by a save we cannot migrate.
    if (isRecord(parsed) && isRecord(parsed.settings)) {
      return newSave(sanitiseSettings(parsed.settings));
    }
    return newSave();
  } catch {
    return newSave();
  }
}

/** Copies unreadable save text to the backup key, keeping the first backup if one differs. Never throws. */
function keepUnreadable(storage: StorageLike, text: string): void {
  try {
    const earlier = storage.getItem(UNREADABLE_KEY);
    if (earlier !== null && earlier !== text) return;
    storage.setItem(UNREADABLE_KEY, text);
  } catch {
    // Storage is full or blocked: the fresh save still loads.
  }
}

/**
 * Combines the save on disk (maybe from another tab) with this tab's save before writing.
 * Chapters and endings are unions (registry order); the further position wins (later
 * chapter, then higher step) and brings its `ending` with it; settings stay `mine`.
 * `keepMyPosition` skips the position rule for a deliberate rewind.
 */
export function mergeProgress(
  onDisk: SaveState,
  mine: SaveState,
  keepMyPosition = false,
): SaveState {
  const rank = (id: ChapterId): number => (CHAPTER_IDS as readonly string[]).indexOf(id);
  // A finished run (an ending set) is past every position; the ending step resets stepIndex.
  const further = (x: SaveState, y: SaveState): boolean =>
    (x.ending !== null) !== (y.ending !== null)
      ? x.ending !== null
      : rank(x.chapterId) !== rank(y.chapterId)
        ? rank(x.chapterId) > rank(y.chapterId)
        : x.stepIndex > y.stepIndex;
  const diskAhead = !keepMyPosition && further(onDisk, mine);
  const lead = diskAhead ? onDisk : mine;
  const done = new Set<ChapterId>([...mine.completedChapters, ...onDisk.completedChapters]);
  return {
    ...mine,
    chapterId: lead.chapterId,
    stepIndex: lead.stepIndex,
    ending: lead.ending,
    completedChapters: CHAPTER_IDS.filter((id) => done.has(id)),
    endingsFound: sanitiseFound([...mine.endingsFound, ...onDisk.endingsFound]),
  };
}

/** Writes the save. Returns false (never throws) if storage is full or blocked. */
export function writeSave(storage: StorageLike, save: SaveState): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

/** Deletes the save and the unreadable-save backup. Returns false (never throws) if storage is blocked. */
export function clearSave(storage: StorageLike): boolean {
  try {
    storage.removeItem(SAVE_KEY);
    storage.removeItem(UNREADABLE_KEY);
    return true;
  } catch {
    return false;
  }
}
