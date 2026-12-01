import type { Chapter, StepRef } from '../story/types';
import { SceneKey } from './scenes/keys';

/** The only thing the Director needs from Phaser; a fake in tests (T-0021). */
export interface SceneRunner {
  start(key: SceneKey, data?: object): void;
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
 * Stub. Walks the chapter registry and is the only code that starts chapter scenes
 * (ADR 0003). Saving and progression arrive in T-0021 with T-0013.
 */
export class Director {
  constructor(
    private readonly chapters: readonly Chapter[],
    private readonly runner: SceneRunner,
  ) {}

  /** Starts the first step of the first chapter. */
  begin(): void {
    const step = this.chapters[0]?.steps[0];
    this.runner.start(step ? sceneForStep(step) : SceneKey.Ending, { step });
  }
}
