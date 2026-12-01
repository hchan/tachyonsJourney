import { miniGameInit, newSave } from '../core/contracts';
import { current, next, type Progress } from '../core/progression';
import { loadSave, writeSave, type StorageLike } from '../core/save';
import {
  CANONICAL_ENDING,
  type Chapter,
  type EndingId,
  type MiniGameInit,
  type MiniGameResult,
  type SaveState,
  type StepRef,
} from '../story/types';
import { SceneKey } from './scenes/keys';

/** The only thing the Director needs from Phaser; a fake in tests. */
export interface SceneRunner {
  start(key: SceneKey, data?: object): void;
  stop(key: SceneKey): void;
}

/** Data handed to a story, set-piece or facts scene. It calls `onDone` once when finished. */
export interface StepSceneData {
  readonly chapter: Chapter;
  readonly step: StepRef;
  readonly stepIndex: number;
  readonly onDone: () => void;
}

/** Data handed to a mini-game scene. It calls `onFinish` once with its result. */
export interface DirectorMiniGameData {
  readonly chapter: Chapter;
  readonly step: StepRef;
  readonly stepIndex: number;
  readonly init: MiniGameInit;
  readonly onFinish: (result: MiniGameResult) => void;
}

export interface EndingSceneData {
  readonly ending: EndingId;
}

export interface DirectorOptions {
  /** Seed source for mini-games; injected so runs repeat in tests. */
  readonly seed?: () => number;
  /** Scene to use for a given mini-game id (e.g. the fusion scene); others use the placeholder. */
  readonly miniGameScenes?: Readonly<Record<string, SceneKey>>;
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

/**
 * Walks the chapter registry and is the only code that starts or stops chapter scenes
 * (ADR 0003). Scenes report back through the callback in their start data, so a stale or
 * repeated report is ignored. Saves after every step; a full storage never blocks the player.
 */
export class Director {
  private save: SaveState = newSave();
  private running: SceneKey | null = null;
  private token = 0;

  constructor(
    private readonly chapters: readonly Chapter[],
    private readonly runner: SceneRunner,
    private readonly storage: StorageLike,
    private readonly options: DirectorOptions = {},
  ) {}

  /** The current save (what was last written). */
  get state(): SaveState {
    return this.save;
  }

  /** Resumes from the save, or starts fresh when there is none. */
  begin(): void {
    this.save = loadSave(this.storage);
    this.show(current(this.chapters, this.save));
  }

  /** Starts over but keeps the player's settings. */
  newGame(): void {
    this.save = newSave(this.save.settings);
    writeSave(this.storage, this.save);
    this.show(current(this.chapters, this.save));
  }

  private show(progress: Progress): void {
    this.token += 1;
    const token = this.token;
    if (this.running !== null) this.runner.stop(this.running);

    if (progress.kind === 'ending') {
      this.running = SceneKey.Ending;
      const data: EndingSceneData = { ending: progress.ending };
      this.runner.start(SceneKey.Ending, data);
      return;
    }

    const { step, stepIndex } = progress;
    const chapter = this.chapters.find((c) => c.id === progress.chapterId);
    if (chapter === undefined) {
      this.show({ kind: 'ending', ending: this.save.ending ?? CANONICAL_ENDING });
      return;
    }

    if (step.kind === 'minigame') {
      const key = this.options.miniGameScenes?.[step.miniGameId] ?? SceneKey.MiniGame;
      const data: DirectorMiniGameData = {
        chapter,
        step,
        stepIndex,
        init: miniGameInit(chapter, this.save.settings, this.options.seed?.() ?? stepIndex),
        onFinish: (result) => {
          if (token === this.token) this.advance(result);
        },
      };
      this.running = key;
      this.runner.start(key, data);
      return;
    }

    const key = sceneForStep(step);
    const data: StepSceneData = {
      chapter,
      step,
      stepIndex,
      onDone: () => {
        if (token === this.token) this.advance();
      },
    };
    this.running = key;
    this.runner.start(key, data);
  }

  private advance(result?: MiniGameResult): void {
    const out = next(this.chapters, this.save, result);
    this.save = out.save;
    writeSave(this.storage, this.save);
    this.show(out.progress);
  }
}
