/**
 * Local-only player feedback: a three-face rating and "this was confusing"
 * notes. Pure: the caller passes the store (e.g. safeStorage(...)). Nothing
 * leaves the device; an adult can copy the short export code by hand.
 */
import type { StorageLike } from './save';

export type Rating = 1 | 2 | 3;

export interface FeedbackEntry {
  readonly kind: 'rating' | 'confusing';
  readonly chapterId: string;
  /** Rating 1-3, or the step index for a confusing note. */
  readonly value: number;
}

export const FEEDBACK_KEY = 'tachyon.feedback.v1';
export const MAX_FEEDBACK_ENTRIES = 200;
const MAX_CODE_CHAPTERS = 12;

function isStepIndex(v: number): boolean {
  return Number.isInteger(v) && v >= 0;
}

export function loadFeedback(store: StorageLike): FeedbackEntry[] {
  try {
    const raw = store.getItem(FEEDBACK_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: FeedbackEntry[] = [];
    for (const e of data as unknown[]) {
      if (typeof e !== 'object' || e === null) continue;
      const { kind, chapterId, value } = e as Record<string, unknown>;
      if (
        (kind === 'rating' || kind === 'confusing') &&
        typeof chapterId === 'string' &&
        typeof value === 'number' &&
        Number.isFinite(value) &&
        (kind === 'rating'
          ? value === 1 || value === 2 || value === 3
          : isStepIndex(value))
      ) {
        out.push({ kind, chapterId, value });
      }
    }
    return out.slice(-MAX_FEEDBACK_ENTRIES);
  } catch {
    return [];
  }
}

function append(store: StorageLike, entry: FeedbackEntry): void {
  try {
    const next = [...loadFeedback(store), entry].slice(-MAX_FEEDBACK_ENTRIES);
    store.setItem(FEEDBACK_KEY, JSON.stringify(next));
  } catch {
    // Feedback is optional: a broken store must never break the game.
  }
}

export function recordRating(store: StorageLike, chapterId: string, rating: Rating): void {
  if (rating !== 1 && rating !== 2 && rating !== 3) return;
  append(store, { kind: 'rating', chapterId, value: rating });
}

export function recordConfusing(store: StorageLike, chapterId: string, stepIndex: number): void {
  if (!isStepIndex(stepIndex)) return;
  append(store, { kind: 'confusing', chapterId, value: stepIndex });
}

/**
 * Short code of capital letters and digits: "F" then, per chapter (the 12 most
 * recently touched), 1 base-36 character for its index in `chapterIds` and 1
 * character holding the latest rating (0 = none, 1-3) times 9 plus the
 * confusing-note count (capped at 8). Ids missing from `chapterIds` are
 * skipped. 25 characters for 12 chapters.
 */
export function exportCode(store: StorageLike, chapterIds: readonly string[]): string {
  const entries = loadFeedback(store);
  const byChapter = new Map<string, { rating: number; confusing: number }>();
  for (const e of entries) {
    const cur = byChapter.get(e.chapterId) ?? { rating: 0, confusing: 0 };
    byChapter.delete(e.chapterId); // re-insert so Map order is recency
    if (e.kind === 'rating') cur.rating = e.value;
    else cur.confusing += 1;
    byChapter.set(e.chapterId, cur);
  }
  const known = [...byChapter].filter(([id]) => {
    const i = chapterIds.indexOf(id);
    return i >= 0 && i < 36;
  });
  const recent = known.slice(-MAX_CODE_CHAPTERS);
  let code = 'F';
  for (const [id, c] of recent) {
    code +=
      chapterIds.indexOf(id).toString(36).toUpperCase() +
      (c.rating * 9 + Math.min(c.confusing, 8)).toString(36).toUpperCase();
  }
  return code;
}
