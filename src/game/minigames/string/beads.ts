import { friendsMet } from '../../../core/friends';
import { speakerName } from '../../ui/speakers';
import { CHAPTERS } from '../../../story/chapters';
import { STRING_MEMORIES, type StringMemory } from '../../../story/stringMemories';
import type { Chapter, ChapterId } from '../../../story/types';

/** The chapter this mini-game belongs to; its own bead is never shown. */
export const STRING_CHAPTER_ID: ChapterId = 'ch12-you-found-me';

export interface MemoryBead {
  readonly chapterId: ChapterId;
  /** Shown as DOM text when the bead is reached: the memory line, else the chapter title. */
  readonly title: string;
  /** The friend met in that chapter, when a memory exists. */
  readonly friend?: string;
}

/**
 * One memory bead per earlier chapter, in registry order. Placeholder chapters
 * (no story yet) and chapter 12 itself are skipped. T-0053 reuses this list.
 */
export function memoryBeads(
  chapters: readonly Chapter[] = CHAPTERS,
  memories: Partial<Record<ChapterId, StringMemory>> = STRING_MEMORIES,
): MemoryBead[] {
  return chapters
    .filter((c) => c.status !== 'placeholder' && c.id !== STRING_CHAPTER_ID)
    .map((c) => {
      const m = memories[c.id];
      return m
        ? { chapterId: c.id, title: m.line, friend: m.friend }
        : { chapterId: c.id, title: c.title };
    });
}

/** DOM text for progress, e.g. "3 of 5", so a reached bead is not shown by colour alone. */
export function beadCountText(reached: number, total: number): string {
  return `${Math.min(Math.max(0, reached), total)} of ${total}`;
}

/** DOM text when a bead is reached: "<friend>: <line>" when a memory exists (format is a draft), else the title. */
export function beadText(bead: MemoryBead): string {
  return bead.friend ? `${bead.friend}: ${bead.title}` : bead.title;
}

/**
 * "<Friend>, chapter N" for bead i (a draft format for the owner), read by a screen reader when the
 * bead is reached. The friend is the memory's friend, else the first cast friend first met in that
 * chapter (src/core/friends.ts); N is the chapter's place in the registry plus 1. Null when the
 * bead has no friend, or i is out of range.
 */
export function beadLabel(
  i: number,
  beads: readonly MemoryBead[] = memoryBeads(),
  chapters: readonly Chapter[] = CHAPTERS,
): string | null {
  const bead = beads[i];
  if (!bead) return null;
  const index = chapters.findIndex((c) => c.id === bead.chapterId);
  if (index < 0) return null;
  const chapterNumber = index + 1;
  const met = friendsMet({ completedChapters: chapters.map((c) => c.id) }, chapters).find(
    (f) => f.chapterNumber === chapterNumber,
  );
  const name = bead.friend ?? (met ? speakerName(met.id) : null);
  return name ? `${name}, chapter ${chapterNumber}` : null;
}
