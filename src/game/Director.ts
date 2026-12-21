import { miniGameInit, miniGameSpecs, newSave } from '../core/contracts';
import { current, next, type Progress } from '../core/progression';
import { chapterChoices, type ChapterChoice } from '../core/chapterSelect';
import { addFound, rewindTo } from '../core/endingPath';
import { clearSave, loadSave, mergeProgress, writeSave, type StorageLike } from '../core/save';
import { updateSettings } from '../core/settings';
import {
  DEFAULT_ENDING,
  type Chapter,
  type ChapterId,
  type EndingId,
  type MiniGameInit,
  type MiniGameResult,
  type SaveState,
  type Settings,
  type StepRef,
} from '../story/types';
import { SceneKey } from './scenes/keys';

/** The only thing the Director needs from Phaser; a fake in tests. */
export interface SceneRunner {
  start(key: SceneKey, data?: object): void;
  stop(key: SceneKey): void;
  /** Optional: freezes a running scene (Phaser `scene.pause`). */
  pause?(key: SceneKey): void;
  /** Optional: unfreezes a paused scene (Phaser `scene.resume`). */
  resume?(key: SceneKey): void;
}

/**
 * Data handed to the Title scene. `reopen: 'explore'` opens the Explore panel on arrival;
 * `focus: 'trailer'` puts keyboard focus on the "Watch the trailer" button.
 */
export type TitleSceneData = { reopen?: 'explore'; focus?: 'trailer' };

/** `stepIndex` of a bonus mini-game run: it is not a step of the chapter, so it never claims step 0. */
export const BONUS_STEP_INDEX = -1;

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

/**
 * Data handed to the fate choice scene. `onDone` carries on with chapter 12 (Phase Transition);
 * `onEnding` jumps to the chosen ending. Each is honoured once, if not stale.
 */
export interface EndingChoiceSceneData extends StepSceneData {
  readonly onEnding: (ending: EndingId) => void;
  readonly found: readonly EndingId[];
  readonly reducedMotion: boolean;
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

/** A change of high-level flow, for listeners such as audio. */
export type FlowEvent =
  | { readonly kind: 'chapter'; readonly chapterId: ChapterId }
  | { readonly kind: 'title' }
  | { readonly kind: 'ending' };

/** Set-piece scene by `setpieceId`. Unknown ids play the Big Bang scene. */
export const SETPIECE_SCENES: Readonly<Record<string, SceneKey>> = {
  wormhole: SceneKey.Wormhole,
};

/** Which scene plays each step kind. */
export function sceneForStep(step: StepRef): SceneKey {
  switch (step.kind) {
    case 'story':
      return SceneKey.Story;
    case 'setpiece':
      return Object.hasOwn(SETPIECE_SCENES, step.setpieceId)
        ? SETPIECE_SCENES[step.setpieceId]!
        : SceneKey.BigBang;
    case 'minigame':
      return SceneKey.MiniGame;
    case 'facts':
      return SceneKey.Result;
    case 'choice':
      return SceneKey.EndingChoice;
  }
}

/**
 * Walks the chapter registry and is the only code that starts or stops chapter scenes
 * (ADR 0003). Scenes report back through the callback in their start data, so a stale or
 * repeated report is ignored. Saves after every step; a full storage never blocks the player.
 */
export class Director {
  private save: SaveState;
  private running: SceneKey | null = null;
  private token = 0;
  private isPaused = false;
  /** Mission text of the mini-game now running; null on any other step. */
  private activeMission: string | null = null;
  /** Set while replaying a finished chapter; progress fields of the save are then left alone. */
  private replay: Chapter | null = null;
  private readonly settingsListeners = new Set<(s: Settings) => void>();
  private readonly flowListeners = new Set<(e: FlowEvent) => void>();
  /** Chapter last announced, so steps within one chapter emit a single event. */
  private announced: ChapterId | null = null;

  constructor(
    private readonly chapters: readonly Chapter[],
    private readonly runner: SceneRunner,
    private readonly storage: StorageLike,
    private readonly options: DirectorOptions = {},
  ) {
    // Loaded now, so a settings change or New game before begin() keeps progress and settings.
    this.save = loadSave(storage);
  }

  /**
   * Writes the save after merging in progress another tab stored meanwhile. Chapters and
   * endings found elsewhere are kept in memory too; this tab keeps its own position.
   */
  private persist(keepMyPosition = false): boolean {
    const merged = mergeProgress(loadSave(this.storage), this.save, keepMyPosition);
    this.save = {
      ...this.save,
      completedChapters: merged.completedChapters,
      endingsFound: merged.endingsFound,
    };
    return writeSave(this.storage, merged);
  }

  /** The current save (what was last written). */
  get state(): SaveState {
    return this.save;
  }

  /** True while the running scene is paused. */
  get paused(): boolean {
    return this.isPaused;
  }

  /** The running mini-game's mission text, or null outside a mini-game. Read-only. */
  currentMission(): string | null {
    return this.activeMission;
  }

  /** Resumes from the save, or starts fresh when there is none. */
  begin(): void {
    this.replay = null;
    const { ending, chapterId, completedChapters } = this.save;
    if (ending === null && !this.chapters.some((c) => c.id === chapterId)) {
      // A renamed or removed chapter id: resume at the first unfinished chapter, not the start.
      const open = this.chapters.find(
        (c) => c.steps.length > 0 && !completedChapters.includes(c.id),
      );
      if (open === undefined) {
        // Everything is done: show the ending without saving it, so the fate choice stays open.
        this.show({ kind: 'ending', ending: DEFAULT_ENDING });
        return;
      }
      this.save = { ...this.save, chapterId: open.id, stepIndex: 0 };
      this.persist(true);
    }
    this.show(current(this.chapters, this.save));
  }

  /** Starts over but keeps the player's settings. */
  newGame(): void {
    this.replay = null;
    this.save = newSave(this.save.settings);
    writeSave(this.storage, this.save);
    this.show(current(this.chapters, this.save));
  }

  /**
   * Merges and saves settings, then tells listeners. The running scene keeps going.
   * `{ persist: false }` is a live preview (a slider drag): memory and listeners update,
   * storage is not written. The caller persists the final value with a normal update.
   */
  updateSettings(patch: Partial<Settings>, options?: { persist?: boolean }): void {
    this.save = updateSettings(this.save, patch);
    if (options?.persist !== false) this.persist();
    const settings = this.save.settings;
    for (const fn of [...this.settingsListeners]) {
      try {
        fn(settings);
      } catch {
        // A faulty listener must never block the others (a dropped mute or volume change).
      }
    }
  }

  /** Calls `fn` after every settings change. Returns an unsubscribe. */
  onSettingsChange(fn: (s: Settings) => void): () => void {
    this.settingsListeners.add(fn);
    return () => {
      this.settingsListeners.delete(fn);
    };
  }

  /** Calls `fn` on chapter, title and ending changes. Returns an unsubscribe. */
  onFlowChange(fn: (e: FlowEvent) => void): () => void {
    this.flowListeners.add(fn);
    return () => {
      this.flowListeners.delete(fn);
    };
  }

  private emitFlow(event: FlowEvent): void {
    for (const fn of [...this.flowListeners]) {
      try {
        fn(event);
      } catch {
        // A faulty listener must never break the flow.
      }
    }
  }

  pause(): void {
    if (this.running === null || this.isPaused) return;
    this.isPaused = true;
    this.runner.pause?.(this.running);
  }

  resume(): void {
    if (this.running === null || !this.isPaused) return;
    this.isPaused = false;
    this.runner.resume?.(this.running);
  }

  /** Leaves the current step for the Title. Progress stays at the start of that step. */
  exitToTitle(data?: TitleSceneData): void {
    // The pause menu exits with no data; from the trailer, focus returns to its Title button.
    if (data === undefined && this.running === SceneKey.Trailer) data = { focus: 'trailer' };
    this.token += 1;
    this.replay = null;
    this.isPaused = false;
    if (this.running !== null) this.runner.stop(this.running);
    this.running = null;
    this.activeMission = null;
    this.announced = null;
    this.runner.start(SceneKey.Title, data);
    this.emitFlow({ kind: 'title' });
  }

  /**
   * From the ending screen: rewinds to the fate choice to look for another ending.
   * Keeps progress and the endings found. False unless the ending screen is showing, or when no chapter has a choice step.
   */
  tryAnotherEnding(): boolean {
    if (this.running !== SceneKey.Ending) return false;
    for (const chapter of this.chapters) {
      const index = chapter.steps.findIndex((s) => s.kind === 'choice');
      if (index < 0) continue;
      this.replay = null;
      this.save = rewindTo(this.save, chapter.id, index);
      this.persist(true);
      this.show(current(this.chapters, this.save));
      return true;
    }
    return false;
  }

  /** Deletes progress but keeps settings. False (never throws) if storage is blocked. */
  eraseSave(): boolean {
    const cleared = clearSave(this.storage);
    this.save = newSave(this.save.settings);
    const written = writeSave(this.storage, this.save);
    return cleared && written;
  }

  /** The chapter select list for the current save. */
  chapterChoices(): readonly ChapterChoice[] {
    return chapterChoices(this.chapters, this.save);
  }

  /** Replays a finished chapter from its first step, then returns to the Title. */
  replayChapter(id: ChapterId): boolean {
    const choice = this.chapterChoices().find((c) => c.id === id);
    const chapter = this.chapters.find((c) => c.id === id);
    if (choice?.state !== 'play' || chapter === undefined) return false;
    this.replay = chapter;
    this.announced = null;
    this.showReplay(0);
    return true;
  }

  /**
   * Dev/QA entry: plays one chapter's mini-game step, then returns to the Title.
   * Never touches the save. False for an unknown or placeholder chapter, or one with no mini-game.
   */
  startMiniGame(id: ChapterId): boolean {
    const chapter = this.chapters.find((c) => c.id === id);
    if (chapter === undefined || chapter.status === 'placeholder') return false;
    const stepIndex = chapter.steps.findIndex((s) => s.kind === 'minigame');
    const step = chapter.steps[stepIndex];
    if (step === undefined) return false;
    this.replay = null;
    this.announced = null;
    this.play(chapter, step, stepIndex, () => this.exitToTitle());
    return true;
  }

  /**
   * Plays an unlocked bonus mini-game, then returns to the Title with `{ reopen: 'explore' }`.
   * Never touches the save. False if the id is unknown, its chapter is a placeholder or not
   * completed, or a step of the chapter already plays it.
   */
  playBonus(miniGameId: string): boolean {
    const chapter = this.chapters.find((c) => c.extraMiniGames?.some((g) => g.id === miniGameId));
    if (chapter === undefined || chapter.status === 'placeholder') return false;
    if (!this.save.completedChapters.includes(chapter.id)) return false;
    if (chapter.steps.some((s) => s.kind === 'minigame' && s.miniGameId === miniGameId))
      return false;
    this.replay = null;
    this.announced = null;
    this.play(chapter, { kind: 'minigame', miniGameId }, BONUS_STEP_INDEX, () =>
      this.exitToTitle({ reopen: 'explore' }),
    );
    return true;
  }

  /**
   * Plays the silent trailer, then returns to the Title with focus on the trailer button.
   * Never reads or writes the save. A stale `onDone` (the player left meanwhile) is ignored.
   */
  playTrailer(): boolean {
    this.token += 1;
    const token = this.token;
    this.replay = null;
    this.isPaused = false;
    this.activeMission = null;
    this.announced = null;
    if (this.running !== null) this.runner.stop(this.running);
    this.running = SceneKey.Trailer;
    this.runner.start(SceneKey.Trailer, {
      reducedMotion: this.save.settings.reducedMotion,
      onDone: () => {
        if (token === this.token) this.exitToTitle({ focus: 'trailer' });
      },
    });
    return true;
  }

  private showReplay(stepIndex: number): void {
    const chapter = this.replay;
    const step = chapter?.steps[stepIndex];
    if (chapter === null || step === undefined) {
      // Carrying on past the fate choice in the last chapter ends in the canonical ending.
      const last = [...this.chapters].reverse().find((c) => c.steps.length > 0);
      if (chapter !== null && chapter === last) this.replayEnding(DEFAULT_ENDING);
      else this.exitToTitle();
      return;
    }
    this.play(
      chapter,
      step,
      stepIndex,
      () => this.showReplay(stepIndex + 1),
      (ending) => this.replayEnding(ending),
    );
  }

  /** An ending chosen while replaying a chapter: remember it, leave progress alone. */
  private replayEnding(ending: EndingId): void {
    this.save = { ...this.save, endingsFound: addFound(this.save.endingsFound, ending) };
    this.persist();
    this.replay = null;
    this.show({ kind: 'ending', ending });
  }

  /** An ending chosen in the story: it becomes the save's ending and counts as found. */
  private chooseEnding(chapter: Chapter, ending: EndingId): void {
    const completed = this.save.completedChapters.includes(chapter.id)
      ? this.save.completedChapters
      : [...this.save.completedChapters, chapter.id];
    this.save = {
      ...this.save,
      completedChapters: completed,
      ending,
      endingsFound: addFound(this.save.endingsFound, ending),
    };
    this.persist();
    this.show({ kind: 'ending', ending });
  }

  private show(progress: Progress): void {
    if (progress.kind === 'ending') {
      this.token += 1;
      this.isPaused = false;
      this.activeMission = null;
      if (this.running !== null) this.runner.stop(this.running);
      this.running = SceneKey.Ending;
      const data: EndingSceneData = { ending: progress.ending };
      this.announced = null;
      this.runner.start(SceneKey.Ending, data);
      this.emitFlow({ kind: 'ending' });
      return;
    }

    const chapter = this.chapters.find((c) => c.id === progress.chapterId);
    if (chapter === undefined) {
      this.show({ kind: 'ending', ending: this.save.ending ?? DEFAULT_ENDING });
      return;
    }
    this.play(
      chapter,
      progress.step,
      progress.stepIndex,
      (result) => this.advance(result),
      (ending) => this.chooseEnding(chapter, ending),
    );
  }

  /** Stops the running scene and starts the one for this step; `done` runs once, if not stale. */
  private play(
    chapter: Chapter,
    step: StepRef,
    stepIndex: number,
    done: (result?: MiniGameResult) => void,
    chosen?: (ending: EndingId) => void,
  ): void {
    this.token += 1;
    const token = this.token;
    this.isPaused = false;
    this.activeMission = null;
    if (this.running !== null) this.runner.stop(this.running);
    if (this.announced !== chapter.id) {
      this.announced = chapter.id;
      this.emitFlow({ kind: 'chapter', chapterId: chapter.id });
    }

    if (step.kind === 'minigame') {
      const key = this.options.miniGameScenes?.[step.miniGameId] ?? SceneKey.MiniGame;
      if (!miniGameSpecs(chapter).some((s) => s.id === step.miniGameId)) {
        // Unknown id: never strand the player with no scene; carry on as skipped.
        this.running = null;
        done({
          chapterId: chapter.id,
          miniGameId: step.miniGameId,
          outcome: 'skipped',
          failedAttempts: 0,
        });
        return;
      }
      const init: MiniGameInit = miniGameInit(
        chapter,
        this.save.settings,
        this.options.seed?.() ?? stepIndex,
        step.miniGameId,
      );
      const data: DirectorMiniGameData = {
        chapter,
        step,
        stepIndex,
        init,
        onFinish: (result) => {
          if (token === this.token) done(result);
        },
      };
      this.activeMission = data.init.spec.mission;
      this.running = key;
      this.runner.start(key, data);
      return;
    }

    const key = sceneForStep(step);
    if (step.kind === 'choice') {
      const choiceData: EndingChoiceSceneData = {
        chapter,
        step,
        stepIndex,
        found: this.save.endingsFound,
        reducedMotion: this.save.settings.reducedMotion,
        onDone: () => {
          if (token === this.token) done();
        },
        onEnding: (ending) => {
          if (token === this.token) chosen?.(ending);
        },
      };
      this.running = key;
      this.runner.start(key, choiceData);
      return;
    }
    const data: StepSceneData = {
      chapter,
      step,
      stepIndex,
      onDone: () => {
        if (token === this.token) done();
      },
    };
    this.running = key;
    this.runner.start(key, data);
  }

  private advance(result?: MiniGameResult): void {
    const out = next(this.chapters, this.save, result);
    this.save = out.save;
    if (out.progress.kind === 'ending') {
      this.save = {
        ...this.save,
        endingsFound: addFound(this.save.endingsFound, out.progress.ending),
      };
    }
    this.persist();
    this.show(out.progress);
  }
}
