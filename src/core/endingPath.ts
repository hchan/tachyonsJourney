/**
 * Ending path logic (T-0443): pick the next step of the chapter 12 fate choice,
 * keep the list of endings found, and rewind a save. Pure: no phaser, three or DOM.
 * Nobody loses: unknown input carries on with the canonical story.
 */
import { FATE_QUESTIONS, type FateOutcome, type FateQuestionId } from '../story/endingChoices';
import { ENDING_IDS, type ChapterId, type EndingId, type SaveState } from '../story/types';

/** The next step after choosing `optionId` on `question`. */
export function pick(question: FateQuestionId, optionId: string): FateOutcome {
  if (!Object.hasOwn(FATE_QUESTIONS, question)) return { kind: 'continue' };
  const q = (FATE_QUESTIONS as Readonly<Record<string, (typeof FATE_QUESTIONS)[FateQuestionId]>>)[
    question
  ];
  const option = q?.options.find((o) => o.id === optionId);
  return option ? option.outcome : { kind: 'continue' };
}

/** Keeps only known endings, once each, in ENDING_IDS order. */
export function sanitiseFound(raw: unknown): readonly EndingId[] {
  if (!Array.isArray(raw)) return [];
  return ENDING_IDS.filter((id) => raw.includes(id));
}

export function addFound(list: readonly EndingId[], id: EndingId): readonly EndingId[] {
  return sanitiseFound([...list, id]);
}

/** For example "2 of 5". */
export function foundSummary(list: readonly EndingId[]): string {
  return `${sanitiseFound(list).length} of ${ENDING_IDS.length}`;
}

/** A copy of the save pointing at `chapterId` and `stepIndex`, with the ending cleared. */
export function rewindTo(save: SaveState, chapterId: ChapterId, stepIndex: number): SaveState {
  const step = Number.isInteger(stepIndex) && stepIndex >= 0 ? stepIndex : 0;
  return { ...save, chapterId, stepIndex: step, ending: null };
}
