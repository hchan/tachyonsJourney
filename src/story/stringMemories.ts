import type { ChapterId } from './types';

export interface StringMemory {
  readonly friend: string;
  readonly line: string;
}

/** Per-chapter memory shown on the String game's beads. Empty until T-0701 fills it. */
export const STRING_MEMORIES: Partial<Record<ChapterId, StringMemory>> = {};
