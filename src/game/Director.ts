import { miniGameInit, newSave } from '../core/contracts';
import { next, current, type Progress } from '../core/progression';
import { loadSave, writeSave, type StorageLike } from '../core/save';
import type { Chapter, MiniGameResult, SaveState, StepRef } from '../story/types';
import { SceneKey } from './scenes/keys';

/** Event names scenes emit when their step is over. Plain strings so this file never loads Phaser. */
export const STEP_DONE_EVENT = 'step-done';
export const BIGBANG_DONE_EVENT = 'bigbang-done';
export const MINIGAME_FINISH_EVENT = 'minigame-finish';

/** The only thing the Director needs from Phaser; a fake in tests. */
export interface SceneRunner {
  start(key: string, data?: object): void;
  /** Calls `handler` once when scene `key` emits `event`. Returns an unsubscribe. */
  once(key: string, event: string, handler: (payload?: unknown) => void): () => void;
}

/** Adapts Phaser's SceneManager (`game.scene`) without importing Phaser. */
export interface SceneManagerLike {
  start(key: string, data?: object): unknown;
  getScene(key: string): { events: { once(e: string, f: (p?: unknown) => void): unknown; off(e: string, f: (p?: unknown) => void): unknown } } | null;
}

export function sceneRunnerFrom(manager: SceneManagerLike): SceneRunner {
  return {
    start: (key, data) => {
      manager.start(key, data);
    },
    once: (key, event, handler) => {
      const events = manager.getScene(key)?.events;
      events?.once(event, handler);
      return () => {
        events?.off(event, handler);
      };
    },
  };
}

/** Which scene plays each step kind. */
export function sceneForStep(step: StepRef): SceneKey {
  switch (step.kind) {
    case 'story':
      return SceneKey.Story;
    case 'setpiece':
      return SceneKey.BigBang;
    case 'minigame':
      return SceneKey.MiniGame;
    case 'facts':
      return SceneKey.Result;
  }
}

function doneEventFor(step: StepRef): string {
  switch (step.kind) {
    case 'setpiece':
      return BIGBANG_DONE_EVENT;
    case 'minigame':
      return MINIGAME_FINISH_EVENT;
    default:
      return STEP_DONE_EVENT;
  }
}

export interface DirectorOptions {
  /** Real scene key per mini-game id (e.g. the fusion scene). Others use the placeholder scene. */
  readonly miniGameScenes?: Readonly<Record<string, string>>;
  /** Seed source for mini-games; injected so runs repeat in tests. */
  readonly seed?: () => number;
}

function isResult(value: unknown): value is MiniGameResult {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Partial<MiniGameResult>;
  return (r.outcome === 'won' || r.outcome === 'skipped') && typeof r.failedAttempts === 'number';
}

/**
 * Walks the chapter registry and is the only code that starts chapter scenes (ADR 0003).
 * Saves after every step. A missing or malformed mini-game result counts as a skip, so a
 * player can never get stuck.
 */
export class Director {
  private save: SaveState = newSave();
  private unsubscribe: (() => void) | null = null;

  constructor(
    private readonly chapters: readonly Chapter[],
    private readonly runner: SceneRunner,
    private readonly storage: StorageLike,
    private readonly options: DirectorOptions = {},
  ) {}

  /** Resumes from the save (or starts fresh when there is none). */
  begin(): void {
    this.save = loadSave(this.storage);
    this.run(current(this.chapters, this.save));
  }

  /** Starts over but keeps the player's settings. */
  newGame(): void {
    this.save = newSave(this.save.settings);
    writeSave(this.storage, this.save);
    this.run(current(this.chapters, this.save));
  }

  /** Stops listening; call when the game is torn down. */
  destroy(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  private run(progress: Progress): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (progress.kind === 'ending') {
      this.runner.start(SceneKey.Ending, { ending: progress.ending });
      return;
    }
    const { step, chapterId, stepIndex } = progress;
    const chapter = this.chapters.find((c) => c.id === chapterId);
    const key =
      step.kind === 'minigame'
        ? (this.options.miniGameScenes?.[step.miniGameId] ?? sceneForStep(step))
        : sceneForStep(step);
    const data: Record<string, unknown> = { step, chapterId, stepIndex };
    if (step.kind === 'minigame' && chapter) {
      data.init = miniGameInit(chapter, this.save.settings, this.options.seed?.() ?? stepIndex);
    }
    // Subscribe before starting so an instantly finishing scene is not missed.
    this.unsubscribe = this.runner.once(key, doneEventFor(step), (payload) => {
      this.advance(step, chapterId, payload);
    });
    this.runner.start(key, data);
  }

  private advance(step: StepRef, chapterId: Progress extends never ? never : string, payload: unknown): void {
    this.unsubscribe = null;
    let result: MiniGameResult | undefined;
    if (step.kind === 'minigame') {
      result = isResult(payload)
        ? payload
        : {
            chapterId: chapterId as MiniGameResult['chapterId'],
            miniGameId: step.miniGameId,
            outcome: 'skipped',
            failedAttempts: 0,
          };
    }
    const { save, progress } = next(this.chapters, this.save, result);
    this.save = save;
    writeSave(this.storage, this.save);
    this.run(progress);
  }
}
