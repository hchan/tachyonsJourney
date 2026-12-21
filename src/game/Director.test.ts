import { describe, expect, it } from 'vitest';
import { newSave } from '../core/contracts';
import { chapterChoices } from '../core/chapterSelect';
import { bonusGames } from '../core/bonusGames';
import { SAVE_KEY, hasProgress, loadSave, writeSave, type StorageLike } from '../core/save';
import { CHAPTERS } from '../story/chapters/index';
import { chapterSelectUnlocked } from '../core/chapterSelect';
import {
  ENDING_IDS,
  DEFAULT_ENDING,
  type ChapterId,
  type SaveState,
  type Settings,
} from '../story/types';
import {
  Director,
  sceneForStep,
  type DirectorMiniGameData,
  type EndingChoiceSceneData,
  type EndingSceneData,
  type FlowEvent,
  type SceneRunner,
  type StepSceneData,
} from './Director';
import { SCENE_KEYS, SceneKey } from './scenes/keys';

function memoryStorage(): StorageLike & { map: Map<string, string>; writes: number } {
  const map = new Map<string, string>();
  const store = {
    map,
    writes: 0,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.writes += 1;
      map.set(k, v);
    },
    removeItem: (k: string) => void map.delete(k),
  };
  return store;
}

interface Call {
  readonly op: 'start' | 'stop' | 'pause' | 'resume';
  readonly key: SceneKey;
  readonly data?: object;
}

/** Fake runner: records calls; the test plays each started scene by calling its callback. */
function fakeRunner(): SceneRunner & { calls: Call[]; last(): Call } {
  const calls: Call[] = [];
  return {
    calls,
    start: (key, data) => void calls.push({ op: 'start', key, data }),
    stop: (key) => void calls.push({ op: 'stop', key }),
    pause: (key) => void calls.push({ op: 'pause', key }),
    resume: (key) => void calls.push({ op: 'resume', key }),
    last() {
      const starts = calls.filter((c) => c.op === 'start');
      const c = starts[starts.length - 1];
      if (c === undefined) throw new Error('no scene started');
      return c;
    },
  };
}

/** Finishes whatever step scene is running: Done for steps, a win for mini-games. */
function finish(runner: ReturnType<typeof fakeRunner>): void {
  const { key, data } = runner.last();
  if (key === SceneKey.MiniGame) {
    const d = data as DirectorMiniGameData;
    d.onFinish?.({
      chapterId: d.init.chapterId,
      miniGameId: d.init.spec.id,
      outcome: 'won',
      failedAttempts: 0,
    });
  } else {
    (data as StepSceneData).onDone();
  }
}

describe('Director', () => {
  it('maps every step kind to a scene', () => {
    expect(sceneForStep({ kind: 'story', beatId: 'x' })).toBe(SceneKey.Story);
    expect(sceneForStep({ kind: 'setpiece', setpieceId: 'x' })).toBe(SceneKey.BigBang);
    expect(sceneForStep({ kind: 'setpiece', setpieceId: 'wormhole' })).toBe(SceneKey.Wormhole);
    expect(sceneForStep({ kind: 'setpiece', setpieceId: 'toString' })).toBe(SceneKey.BigBang);
    expect(sceneForStep({ kind: 'minigame', miniGameId: 'x' })).toBe(SceneKey.MiniGame);
    expect(sceneForStep({ kind: 'facts', factIds: [] })).toBe(SceneKey.Result);
  });

  it('scene keys are unique', () => {
    expect(new Set(SCENE_KEYS).size).toBe(SCENE_KEYS.length);
  });

  it('begin starts the first step of chapter 1 from a fresh save', () => {
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, memoryStorage()).begin();
    const { key, data } = runner.last();
    expect(key).toBe(sceneForStep(CHAPTERS[0]!.steps[0]!));
    expect((data as StepSceneData).chapter.id).toBe(CHAPTERS[0]!.id);
  });

  it('currentMission is the mini-game mission, and null on story beats, endings and the title', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.begin();
    expect(director.currentMission()).toBeNull();
    for (let i = 0; i < 50 && runner.last().key !== SceneKey.MiniGame; i++) finish(runner);
    const d = runner.last().data as DirectorMiniGameData;
    expect(runner.last().key).toBe(SceneKey.MiniGame);
    expect(d.init.spec.mission.length).toBeGreaterThan(0);
    expect(director.currentMission()).toBe(d.init.spec.mission);
    finish(runner);
    expect(director.currentMission()).toBeNull();
    for (let i = 0; i < 80 && runner.last().key !== SceneKey.MiniGame; i++) finish(runner);
    expect(director.currentMission()).not.toBeNull();
    director.exitToTitle();
    expect(director.currentMission()).toBeNull();
  });

  it('currentMission is null once the ending shows', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.begin();
    for (let i = 0; i < 2000 && runner.last().key !== SceneKey.Ending; i++) finish(runner);
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect(director.currentMission()).toBeNull();
  });

  it('begin with no chapters goes to the ending', () => {
    const runner = fakeRunner();
    new Director([], runner, memoryStorage()).begin();
    expect(runner.last().key).toBe(SceneKey.Ending);
  });

  it('walks from chapter 1 to the ending, saving after every step', () => {
    const storage = memoryStorage();
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage, { seed: () => 7 });
    director.begin();

    const totalSteps = CHAPTERS.reduce((n, c) => n + c.steps.length, 0);
    const seenChapters: string[] = [];
    let saves = 0;
    for (let i = 0; i < totalSteps; i++) {
      const { key, data } = runner.last();
      expect(key).not.toBe(SceneKey.Ending);
      const chapterId = (data as StepSceneData | DirectorMiniGameData).chapter.id;
      if (seenChapters[seenChapters.length - 1] !== chapterId) seenChapters.push(chapterId);
      if (key === SceneKey.MiniGame) expect((data as DirectorMiniGameData).init.seed).toBe(7);
      finish(runner);
      saves += 1;
      expect(storage.writes).toBe(saves);
      expect(storage.map.has(SAVE_KEY)).toBe(true);
      // The saved state is exactly the Director's state after this step.
      expect(loadSave(storage)).toEqual(director.state);
    }

    expect(saves).toBe(totalSteps);
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect((runner.last().data as EndingSceneData).ending).toBe(DEFAULT_ENDING);
    expect(seenChapters).toEqual(CHAPTERS.filter((c) => c.steps.length > 0).map((c) => c.id));
    expect(director.state.completedChapters).toEqual(seenChapters);
    expect(loadSave(storage).ending).toBe(DEFAULT_ENDING);
  });

  it('stops the previous scene before starting the next', () => {
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, memoryStorage()).begin();
    const first = runner.last().key;
    finish(runner);
    const ops = runner.calls.map((c) => `${c.op}:${c.key}`);
    expect(ops.slice(1, 2)).toEqual([`stop:${first}`]);
  });

  it('ignores a repeated or stale report', () => {
    const storage = memoryStorage();
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    const stale = runner.last().data as StepSceneData;
    stale.onDone();
    const after = director.state;
    stale.onDone();
    expect(director.state).toBe(after);
  });

  it('resumes from a saved position', () => {
    const storage = memoryStorage();
    const ch = CHAPTERS.find((c) => c.steps.length > 1)!;
    const save: SaveState = { ...newSave(), chapterId: ch.id, stepIndex: 1 };
    writeSave(storage, save);
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, storage).begin();
    const { key, data } = runner.last();
    expect(key).toBe(sceneForStep(ch.steps[1]!));
    expect((data as StepSceneData).step).toBe(ch.steps[1]);
  });

  it('a full storage never blocks progress', () => {
    const runner = fakeRunner();
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => undefined,
    };
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    finish(runner);
    expect(director.state.stepIndex + director.state.completedChapters.length).toBeGreaterThan(0);
  });
});

const CUSTOM: Settings = {
  reducedMotion: true,
  textSize: 'huge',
  soundOn: true,
  musicOn: false,
  effectsOn: true,
  volume: 0.8,
  highContrast: true,
  plainFont: false,
};
const PLAYABLE = CHAPTERS.filter((c) => c.status !== 'placeholder' && c.steps.length > 0);

function midGame(): SaveState {
  const ch = PLAYABLE[1]!;
  return { ...newSave(), chapterId: ch.id, stepIndex: 1, completedChapters: [PLAYABLE[0]!.id] };
}

function finishedSave(settings: Settings = CUSTOM): SaveState {
  return {
    ...newSave(settings),
    chapterId: PLAYABLE[PLAYABLE.length - 1]!.id,
    completedChapters: PLAYABLE.map((c) => c.id),
    ending: DEFAULT_ENDING,
    endingsFound: [DEFAULT_ENDING],
  };
}

const ops = (runner: ReturnType<typeof fakeRunner>): string[] =>
  runner.calls.map((c) => `${c.op}:${c.key}`);

describe('Director shell API', () => {
  it('updateSettings before begin keeps a stored mid-game position', () => {
    const storage = memoryStorage();
    writeSave(storage, midGame());
    const director = new Director(CHAPTERS, fakeRunner(), storage);
    const seen: Settings[] = [];
    const off = director.onSettingsChange((s) => seen.push(s));
    director.updateSettings({ textSize: 'large' });
    const stored = loadSave(storage);
    expect(stored.chapterId).toBe(midGame().chapterId);
    expect(stored.stepIndex).toBe(1);
    expect(stored.completedChapters).toEqual(midGame().completedChapters);
    expect(stored.settings.textSize).toBe('large');
    expect(seen).toEqual([stored.settings]);
    off();
    director.updateSettings({ musicOn: false });
    expect(seen).toHaveLength(1);
    expect(loadSave(storage).settings.musicOn).toBe(false);
  });

  it('sound settings survive write, reload and sanitising', () => {
    const storage = memoryStorage();
    const first = new Director(CHAPTERS, fakeRunner(), storage);
    first.updateSettings({ soundOn: false, effectsOn: false, musicOn: false, volume: 0.35 });
    const reloaded = new Director(CHAPTERS, fakeRunner(), storage);
    expect(reloaded.state.settings).toMatchObject({
      soundOn: false,
      effectsOn: false,
      musicOn: false,
      volume: 0.35,
    });
    expect(loadSave(storage).settings).toEqual(first.state.settings);
    first.updateSettings({ soundOn: true, effectsOn: true, musicOn: true, volume: 1 });
    expect(new Director(CHAPTERS, fakeRunner(), storage).state.settings).toMatchObject({
      soundOn: true,
      effectsOn: true,
      musicOn: true,
      volume: 1,
    });
  });

  it('a volume drag updates listeners on every preview but writes the save once', () => {
    const storage = memoryStorage();
    const director = new Director(CHAPTERS, fakeRunner(), storage);
    const volumes: number[] = [];
    director.onSettingsChange((s) => volumes.push(s.volume));
    const before = storage.writes;
    for (const v of [0.1, 0.2, 0.3, 0.4, 0.5])
      director.updateSettings({ volume: v }, { persist: false });
    expect(volumes).toEqual([0.1, 0.2, 0.3, 0.4, 0.5]);
    expect(director.state.settings.volume).toBe(0.5);
    expect(storage.writes).toBe(before);
    director.updateSettings({ volume: 0.5 });
    expect(storage.writes).toBe(before + 1);
    expect(loadSave(storage).settings.volume).toBe(0.5);
  });

  it('updateSettings does not restart the running scene', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.begin();
    const before = runner.calls.length;
    director.updateSettings({ highContrast: true });
    expect(runner.calls.length).toBe(before);
  });

  it('pause and resume call the runner once with the running key', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.pause();
    director.resume();
    expect(runner.calls).toEqual([]);
    director.begin();
    const key = runner.last().key;
    director.pause();
    director.pause();
    expect(director.paused).toBe(true);
    director.resume();
    director.resume();
    expect(director.paused).toBe(false);
    expect(ops(runner).slice(1)).toEqual([`pause:${key}`, `resume:${key}`]);
  });

  it('exitToTitle starts Title, ignores a stale report, and begin resumes the same step', () => {
    const storage = memoryStorage();
    writeSave(storage, midGame());
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    const { key, data } = runner.last();
    director.pause();
    director.exitToTitle();
    expect(director.paused).toBe(false);
    expect(ops(runner).slice(-2)).toEqual([`stop:${key}`, `start:${SceneKey.Title}`]);
    (data as StepSceneData).onDone();
    expect(runner.last().key).toBe(SceneKey.Title);
    expect(director.state).toEqual(midGame());
    director.begin();
    expect(runner.last().key).toBe(key);
    expect((runner.last().data as StepSceneData).stepIndex).toBe(1);
    expect((runner.last().data as StepSceneData).chapter.id).toBe(midGame().chapterId);
  });

  it('eraseSave clears progress and keeps settings', () => {
    const storage = memoryStorage();
    writeSave(storage, { ...midGame(), settings: CUSTOM });
    const director = new Director(CHAPTERS, fakeRunner(), storage);
    expect(director.eraseSave()).toBe(true);
    const stored = loadSave(storage);
    expect(hasProgress(stored)).toBe(false);
    expect(stored.settings).toEqual(CUSTOM);
    expect(director.state).toEqual(stored);
  });

  it('eraseSave on a throwing storage returns false and does not throw', () => {
    const fail = () => {
      throw new Error('blocked');
    };
    const director = new Director(CHAPTERS, fakeRunner(), {
      getItem: fail,
      setItem: fail,
      removeItem: fail,
    });
    expect(() => director.eraseSave()).not.toThrow();
    expect(director.eraseSave()).toBe(false);
  });

  it('replayChapter on a locked chapter returns false and starts nothing', () => {
    const storage = memoryStorage();
    writeSave(storage, midGame());
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    expect(director.replayChapter(PLAYABLE[0]!.id)).toBe(false);
    expect(director.replayChapter('ch10-the-runaway-galaxies')).toBe(false);
    expect(runner.calls).toEqual([]);
  });

  it('replayChapter walks the chapter then starts Title, leaving progress untouched', () => {
    const storage = memoryStorage();
    writeSave(storage, finishedSave());
    const before = storage.map.get(SAVE_KEY);
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage, { seed: () => 3 });
    const ch = PLAYABLE[2]!;
    expect(director.replayChapter(ch.id)).toBe(true);
    for (let i = 0; i < ch.steps.length; i++) {
      const { key, data } = runner.last();
      expect(key).not.toBe(SceneKey.Title);
      const d = data as StepSceneData | DirectorMiniGameData;
      expect(d.chapter.id).toBe(ch.id);
      expect(d.stepIndex).toBe(i);
      expect(d.step).toBe(ch.steps[i]);
      if (i === 1) director.updateSettings({ textSize: 'normal' });
      finish(runner);
    }
    expect(runner.last().key).toBe(SceneKey.Title);
    const after = loadSave(storage);
    expect(after.settings.textSize).toBe('normal');
    expect(JSON.stringify({ ...after, settings: CUSTOM })).toBe(before);
    expect(director.state).toEqual(after);
  });

  it('chapterChoices matches the pure helper for the current save', () => {
    const storage = memoryStorage();
    writeSave(storage, finishedSave());
    const director = new Director(CHAPTERS, fakeRunner(), storage);
    expect(director.chapterChoices()).toEqual(chapterChoices(CHAPTERS, director.state));
    expect(director.chapterChoices().some((c) => c.state === 'play')).toBe(true);
  });

  it('newGame before begin keeps the saved settings (T-0065)', () => {
    const storage = memoryStorage();
    writeSave(storage, { ...midGame(), settings: CUSTOM });
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.newGame();
    const stored = loadSave(storage);
    expect(stored.settings).toEqual(CUSTOM);
    expect(hasProgress(stored)).toBe(false);
    expect((runner.last().data as StepSceneData).chapter.id).toBe(CHAPTERS[0]!.id);
  });

  it('newGame after an ending keeps the saved settings and resets progress (T-0065)', () => {
    const storage = memoryStorage();
    writeSave(storage, finishedSave(CUSTOM));
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    expect(runner.last().key).toBe(SceneKey.Ending);
    director.updateSettings({ textSize: 'large' });
    director.newGame();
    const stored = loadSave(storage);
    expect(stored.settings).toEqual({ ...CUSTOM, textSize: 'large' });
    expect(hasProgress(stored)).toBe(false);
    expect(stored.ending).toBeNull();
  });
});

describe('Director onFlowChange', () => {
  it('emits chapter, title, replay chapter and ending in order; unsubscribe works', () => {
    const storage = memoryStorage();
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage, { seed: () => 7 });
    const events: FlowEvent[] = [];
    director.onFlowChange(() => {
      throw new Error('bad listener');
    });
    const off = director.onFlowChange((e) => events.push(e));
    director.begin();
    const first = CHAPTERS.find((c) => c.steps.length > 0)!;
    expect(events).toEqual([{ kind: 'chapter', chapterId: first.id }]);
    director.exitToTitle();
    expect(events[1]).toEqual({ kind: 'title' });

    const totalSteps = CHAPTERS.reduce((n, c) => n + c.steps.length, 0);
    director.begin();
    for (let i = 0; i < totalSteps && runner.last().key !== SceneKey.Ending; i++) finish(runner);
    expect(runner.last().key).toBe(SceneKey.Ending);
    const chapterEvents = events.slice(2).filter((e) => e.kind === 'chapter');
    expect(chapterEvents.map((e) => (e as { chapterId: string }).chapterId)).toEqual(
      CHAPTERS.filter((c) => c.steps.length > 0).map((c) => c.id),
    );
    expect(events[events.length - 1]).toEqual({ kind: 'ending' });

    const n = events.length;
    expect(director.replayChapter(first.id)).toBe(true);
    expect(events[n]).toEqual({ kind: 'chapter', chapterId: first.id });
    off();
    director.exitToTitle();
    expect(events.length).toBe(n + 1);
  });
});

describe('Director onSettingsChange guard (T-1152)', () => {
  it('a throwing listener does not block later ones or the save', () => {
    const storage = memoryStorage();
    const director = new Director(CHAPTERS, fakeRunner(), storage);
    const seen: boolean[] = [];
    director.onSettingsChange(() => {
      throw new Error('bad listener');
    });
    director.onSettingsChange((s) => seen.push(s.soundOn));
    expect(() => director.updateSettings({ soundOn: false })).not.toThrow();
    expect(seen).toEqual([false]);
    expect(loadSave(storage).settings.soundOn).toBe(false);
  });
});

describe('Director.startMiniGame (T-0276)', () => {
  const withGame = PLAYABLE.find((c) => c.steps.some((x) => x.kind === 'minigame'))!;

  it('starts the mini-game scene with its data, then returns to Title without saving', () => {
    const storage = memoryStorage();
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage, {
      seed: () => 5,
      miniGameScenes: {
        [(withGame.steps.find((x) => x.kind === 'minigame') as { miniGameId: string }).miniGameId]:
          SceneKey.MiniGame,
      },
    });
    expect(director.startMiniGame(withGame.id)).toBe(true);
    const { key, data } = runner.last();
    expect(key).toBe(SceneKey.MiniGame);
    const d = data as DirectorMiniGameData;
    expect(d.chapter.id).toBe(withGame.id);
    expect(d.step.kind).toBe('minigame');
    expect(d.stepIndex).toBe(withGame.steps.findIndex((x) => x.kind === 'minigame'));
    expect(d.init.seed).toBe(5);
    finish(runner);
    expect(runner.last().key).toBe(SceneKey.Title);
    expect(storage.writes).toBe(0);
    expect(hasProgress(director.state)).toBe(false);
  });

  it('returns false and starts nothing for unknown, placeholder or mini-game-less chapters', () => {
    const runner = fakeRunner();
    const ph = {
      ...PLAYABLE[0]!,
      id: 'ch99-placeholder' as ChapterId,
      status: 'placeholder' as const,
    };
    const director = new Director([...CHAPTERS, ph], runner, memoryStorage());
    expect(director.startMiniGame('nope' as ChapterId)).toBe(false);
    expect(director.startMiniGame(ph.id)).toBe(false);
    const none = CHAPTERS.find(
      (c) => c.status !== 'placeholder' && !c.steps.some((x) => x.kind === 'minigame'),
    );
    if (none !== undefined) expect(director.startMiniGame(none.id)).toBe(false);
    expect(runner.calls).toEqual([]);
  });

  it('starts the mini-game named by the step, including an extra one', () => {
    const base = PLAYABLE[0]!;
    const extra = { ...base.miniGame, id: 'extra-game' };
    const chapter = {
      ...base,
      extraMiniGames: [extra],
      steps: [{ kind: 'minigame' as const, miniGameId: 'extra-game' }],
    };
    const runner = fakeRunner();
    new Director([chapter], runner, memoryStorage()).begin();
    expect((runner.last().data as DirectorMiniGameData).init.spec).toBe(extra);
  });

  it('skips a step naming an unknown mini-game id instead of stranding the player (T-1166)', () => {
    const base = PLAYABLE[0]!;
    const story = base.steps.find((s) => s.kind !== 'minigame')!;
    const chapter = { ...base, steps: [{ kind: 'minigame' as const, miniGameId: 'nope' }, story] };
    const runner = fakeRunner();
    const director = new Director([chapter], runner, memoryStorage());
    expect(() => director.begin()).not.toThrow();
    const { key, data } = runner.last();
    expect(key).toBe(sceneForStep(story));
    expect((data as StepSceneData).stepIndex).toBe(1);
  });

  it('does not swallow an error other than an unknown mini-game id (T-1171)', () => {
    const base = PLAYABLE[0]!;
    const chapter = {
      ...base,
      steps: [{ kind: 'minigame' as const, miniGameId: base.miniGame.id }],
    };
    const director = new Director([chapter], fakeRunner(), memoryStorage(), {
      seed: () => {
        throw new Error('seed boom');
      },
    });
    expect(() => director.begin()).toThrow('seed boom');
  });
});

describe('fate choice (T-0445)', () => {
  const CH12 = 'ch12-you-found-me' as const;
  const at12 = (): SaveState => ({ ...newSave(), chapterId: CH12, stepIndex: 0 });

  function startAt12(): {
    runner: ReturnType<typeof fakeRunner>;
    director: Director;
    storage: ReturnType<typeof memoryStorage>;
  } {
    const storage = memoryStorage();
    writeSave(storage, at12());
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    return { runner, director, storage };
  }

  it('maps the choice step to the choice scene and chapter 12 opens with it', () => {
    expect(sceneForStep({ kind: 'choice', choiceId: 'x' })).toBe(SceneKey.EndingChoice);
    expect(CHAPTERS.find((c) => c.id === CH12)!.steps[0]!.kind).toBe('choice');
    const { runner } = startAt12();
    expect(runner.last().key).toBe(SceneKey.EndingChoice);
  });

  it('carrying on (onDone) plays the Phase Transition story to the canonical ending', () => {
    const { runner, director } = startAt12();
    finish(runner);
    expect(runner.last().key).not.toBe(SceneKey.EndingChoice);
    for (let i = 0; i < 20 && runner.last().key !== SceneKey.Ending; i++) finish(runner);
    expect((runner.last().data as EndingSceneData).ending).toBe(DEFAULT_ENDING);
    expect(director.state.endingsFound).toEqual([DEFAULT_ENDING]);
  });

  it('reaches all five endings and nobody is stuck: each can be left via another try', () => {
    const { runner, director, storage } = startAt12();
    for (const ending of ENDING_IDS) {
      expect(runner.last().key).toBe(SceneKey.EndingChoice);
      if (ending === DEFAULT_ENDING) {
        for (let i = 0; i < 20 && runner.last().key !== SceneKey.Ending; i++) finish(runner);
      } else {
        (runner.last().data as EndingChoiceSceneData).onEnding(ending);
      }
      expect(runner.last().key).toBe(SceneKey.Ending);
      expect((runner.last().data as EndingSceneData).ending).toBe(ending);
      expect(director.state.ending).toBe(ending);
      expect(loadSave(storage)).toEqual(director.state);
      if (ending !== ENDING_IDS[ENDING_IDS.length - 1])
        expect(director.tryAnotherEnding()).toBe(true);
    }
    expect(director.state.endingsFound).toEqual([...ENDING_IDS]);
  });

  it('tryAnotherEnding rewinds to the choice, keeps chapter select open, and Continue does not skip it', () => {
    const { runner, director, storage } = startAt12();
    (runner.last().data as EndingChoiceSceneData).onEnding('big-rip');
    expect(director.tryAnotherEnding()).toBe(true);
    expect(runner.last().key).toBe(SceneKey.EndingChoice);
    expect((runner.last().data as EndingChoiceSceneData).found).toEqual(['big-rip']);
    expect(director.state.ending).toBeNull();
    expect(chapterSelectUnlocked(director.state)).toBe(true);
    const again = fakeRunner();
    new Director(CHAPTERS, again, storage).begin();
    expect(again.last().key).toBe(SceneKey.EndingChoice);
  });

  it('an old v1 save with an ending still opens the ending screen', () => {
    const storage = memoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        chapterId: CH12,
        stepIndex: 3,
        completedChapters: [],
        ending: 'big-crunch',
        settings: {},
      }),
    );
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, storage).begin();
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect((runner.last().data as EndingSceneData).ending).toBe('big-crunch');
  });

  it('Continue with an unknown saved chapter resumes at the first unfinished chapter (T-0903)', () => {
    const storage = memoryStorage();
    writeSave(storage, {
      ...newSave(),
      chapterId: CH12, // a valid id the registry below no longer holds
      stepIndex: 3,
      completedChapters: [CHAPTERS[0]!.id, CHAPTERS[1]!.id],
    });
    const runner = fakeRunner();
    new Director(
      CHAPTERS.filter((c) => c.id !== CH12),
      runner,
      storage,
    ).begin();
    expect(runner.last().key).not.toBe(SceneKey.Ending);
    expect((runner.last().data as StepSceneData).chapter.id).toBe(CHAPTERS[2]!.id);
    expect(runner.last().key).toBe(sceneForStep(CHAPTERS[2]!.steps[0]!));
    const saved = loadSave(storage);
    expect(saved.chapterId).toBe(CHAPTERS[2]!.id);
    expect(saved.stepIndex).toBe(0);
  });

  it('Continue with a missing mid-registry chapter resumes at the first open one after it (T-0903)', () => {
    const storage = memoryStorage();
    const missing = CHAPTERS[2]!.id;
    writeSave(storage, {
      ...newSave(),
      chapterId: missing,
      completedChapters: [CHAPTERS[0]!.id, CHAPTERS[1]!.id],
    });
    const runner = fakeRunner();
    new Director(
      CHAPTERS.filter((c) => c.id !== missing),
      runner,
      storage,
    ).begin();
    expect((runner.last().data as StepSceneData).chapter.id).toBe(CHAPTERS[3]!.id);
    expect(loadSave(storage).stepIndex).toBe(0);
  });

  it('Continue with a missing chapter and an ending set still shows that ending (T-0903)', () => {
    const storage = memoryStorage();
    writeSave(storage, {
      ...newSave(),
      chapterId: CH12,
      ending: 'big-crunch',
      endingsFound: ['big-crunch'],
    });
    const runner = fakeRunner();
    new Director(
      CHAPTERS.filter((c) => c.id !== CH12),
      runner,
      storage,
    ).begin();
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect((runner.last().data as EndingSceneData).ending).toBe('big-crunch');
  });

  it('Continue with an unknown chapter and everything complete reaches the ending (T-0903)', () => {
    const storage = memoryStorage();
    writeSave(storage, {
      ...newSave(),
      chapterId: CH12,
      completedChapters: CHAPTERS.map((c) => c.id),
    });
    const runner = fakeRunner();
    new Director(
      CHAPTERS.filter((c) => c.id !== CH12),
      runner,
      storage,
    ).begin();
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect(loadSave(storage).ending).toBeNull();
  });

  it('ignores a stale choice report', () => {
    const { runner, director } = startAt12();
    const stale = runner.last().data as EndingChoiceSceneData;
    stale.onEnding('big-freeze');
    const after = director.state;
    stale.onEnding('no-end');
    stale.onDone();
    expect(director.state).toBe(after);
  });

  it('an ending found while replaying chapter 12 counts but leaves progress alone', () => {
    const storage = memoryStorage();
    const done: SaveState = {
      ...newSave(),
      chapterId: CH12,
      completedChapters: PLAYABLE.map((c) => c.id),
      ending: DEFAULT_ENDING,
      endingsFound: [DEFAULT_ENDING],
    };
    writeSave(storage, done);
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    expect(director.replayChapter(CH12)).toBe(true);
    expect(runner.last().key).toBe(SceneKey.EndingChoice);
    (runner.last().data as EndingChoiceSceneData).onEnding('no-end');
    expect(director.state.ending).toBe(DEFAULT_ENDING);
    expect(director.state.endingsFound).toEqual(['phase-transition', 'no-end']);
    const saved = loadSave(storage);
    expect(saved.endingsFound).toEqual(['phase-transition', 'no-end']);
    expect(saved.completedChapters).toEqual(done.completedChapters);
  });

  it('replaying chapter 12 and carrying on reaches the Phase Transition ending (T-1704)', () => {
    const storage = memoryStorage();
    const completed = PLAYABLE.map((c) => c.id);
    writeSave(storage, {
      ...newSave(),
      chapterId: CH12,
      completedChapters: completed,
      ending: 'no-end',
      endingsFound: ['no-end'],
    });
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    expect(director.replayChapter(CH12)).toBe(true);
    expect(runner.last().key).toBe(SceneKey.EndingChoice);
    for (let i = 0; i < 20 && runner.last().key !== SceneKey.Ending; i++) finish(runner);
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect((runner.last().data as EndingSceneData).ending).toBe(DEFAULT_ENDING);
    expect(director.state.endingsFound).toContain(DEFAULT_ENDING);
    expect(director.state.completedChapters).toEqual(completed);
    expect(director.state.ending).toBe('no-end');
  });

  it('tryAnotherEnding after a replay ending rewinds the real save and keeps progress (T-1168)', () => {
    const storage = memoryStorage();
    const completed = PLAYABLE.map((c) => c.id);
    writeSave(storage, {
      ...newSave(),
      chapterId: CH12,
      completedChapters: completed,
      ending: DEFAULT_ENDING,
      endingsFound: [DEFAULT_ENDING],
    });
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    expect(director.replayChapter(CH12)).toBe(true);
    const data = runner.last().data as EndingChoiceSceneData;
    data.onEnding('no-end');
    data.onDone();
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect(director.tryAnotherEnding()).toBe(true);
    expect(director.state.completedChapters).toEqual(completed);
    expect(director.state.endingsFound).toEqual(['phase-transition', 'no-end']);
    expect(director.state.ending).toBeNull();
    const again = fakeRunner();
    new Director(CHAPTERS, again, storage).begin();
    expect(again.last().key).toBe(SceneKey.EndingChoice);
  });

  it('a v1 save in the middle of chapter 12 opens the choice on Continue', () => {
    const storage = memoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        chapterId: CH12,
        stepIndex: 4,
        completedChapters: [],
        ending: null,
        settings: {},
      }),
    );
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, storage).begin();
    expect(runner.last().key).toBe(SceneKey.EndingChoice);
  });

  it('tryAnotherEnding does nothing unless the ending screen is showing', () => {
    const { runner, director } = startAt12();
    const starts = runner.calls.length;
    expect(director.tryAnotherEnding()).toBe(false);
    expect(runner.calls).toHaveLength(starts);
    director.exitToTitle();
    expect(director.tryAnotherEnding()).toBe(false);
  });
});

describe('Director.playBonus (T-0673)', () => {
  const BONUS_ID = 'ch10.redshift';
  const owner = CHAPTERS.find((c) => c.extraMiniGames?.some((g) => g.id === BONUS_ID))!;

  function setup(completed: readonly ChapterId[]) {
    const storage = memoryStorage();
    writeSave(storage, { ...newSave(), completedChapters: [...completed] });
    const writes = storage.writes;
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage, {
      miniGameScenes: { [BONUS_ID]: SceneKey.Redshift },
    });
    return { storage, writes, runner, director };
  }

  it('returns false and starts nothing for a locked, unknown or placeholder id', () => {
    const { runner, director } = setup([]);
    expect(director.playBonus(BONUS_ID)).toBe(false);
    expect(director.playBonus('nope')).toBe(false);
    expect(runner.calls).toHaveLength(0);
  });

  it('starts the bonus game for an unlocked id and returns to Explore on won or skipped', () => {
    for (const outcome of ['won', 'skipped'] as const) {
      const { storage, writes, runner, director } = setup([owner.id]);
      expect(director.playBonus(BONUS_ID)).toBe(true);
      const { key, data } = runner.last();
      expect(key).toBe(SceneKey.Redshift);
      const d = data as DirectorMiniGameData;
      expect(d.init.spec.id).toBe(BONUS_ID);
      d.onFinish({ chapterId: owner.id, miniGameId: BONUS_ID, outcome, failedAttempts: 0 });
      expect(runner.last().key).toBe(SceneKey.Title);
      expect(runner.last().data).toEqual({ reopen: 'explore' });
      expect(storage.writes).toBe(writes);
    }
  });

  it('ends through exitToTitle: emits title once, ignores a second onFinish, re-announces the chapter', () => {
    const { runner, director } = setup([owner.id]);
    const events: unknown[] = [];
    director.onFlowChange((e) => events.push(e));
    director.playBonus(BONUS_ID);
    const d = runner.last().data as DirectorMiniGameData;
    expect(d.stepIndex).toBe(-1);
    const result = {
      chapterId: owner.id,
      miniGameId: BONUS_ID,
      outcome: 'won',
      failedAttempts: 0,
    } as const;
    d.onFinish(result);
    expect(events).toContainEqual({ kind: 'title' });
    const calls = runner.calls.length;
    d.onFinish(result);
    expect(runner.calls).toHaveLength(calls);
    expect(events.filter((e) => (e as { kind: string }).kind === 'title')).toHaveLength(1);
    events.length = 0;
    director.playBonus(BONUS_ID);
    expect(events).toContainEqual({ kind: 'chapter', chapterId: owner.id });
  });

  it('the inline unlock check agrees with bonusGames() for every bonus game', () => {
    const all = CHAPTERS.filter((c) => c.status !== 'placeholder').map((c) => c.id);
    for (const completed of [[], all]) {
      for (const game of bonusGames(CHAPTERS, completed)) {
        const { director } = setup(completed);
        expect(director.playBonus(game.miniGameId)).toBe(game.unlocked);
      }
    }
  });
});

describe('Director main-flow edge cases (T-0791)', () => {
  const CH11 = 'ch11-war-within-the-universe' as const;

  it('a main-flow mini-game finishing skipped moves on and completes the chapter', () => {
    const base = PLAYABLE[0]!;
    const a = { ...base, steps: [{ kind: 'minigame' as const, miniGameId: base.miniGame.id }] };
    const b = PLAYABLE[1]!;
    const runner = fakeRunner();
    const director = new Director([a, b], runner, memoryStorage());
    director.begin();
    expect(runner.last().key).toBe(SceneKey.MiniGame);
    const d = runner.last().data as DirectorMiniGameData;
    d.onFinish({
      chapterId: a.id,
      miniGameId: base.miniGame.id,
      outcome: 'skipped',
      failedAttempts: 2,
    });
    expect(director.state.completedChapters).toContain(a.id);
    expect(director.state.chapterId).toBe(b.id);
    expect((runner.last().data as StepSceneData | DirectorMiniGameData).chapter.id).toBe(b.id);
    expect((runner.last().data as StepSceneData).stepIndex).toBe(0);
  });

  it('exitToTitle part-way through a replay, then begin, opens the ending and not the replay', () => {
    const storage = memoryStorage();
    writeSave(storage, finishedSave());
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    const ch = PLAYABLE[2]!;
    expect(director.replayChapter(ch.id)).toBe(true);
    finish(runner);
    director.exitToTitle();
    director.begin();
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect((runner.last().data as EndingSceneData).ending).toBe(DEFAULT_ENDING);
  });

  it('replayChapter into ch11 ignores a stale onDone from the scene before it', () => {
    const storage = memoryStorage();
    writeSave(storage, finishedSave());
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    expect(director.replayChapter(PLAYABLE[2]!.id)).toBe(true);
    const stale = runner.last().data as StepSceneData;
    expect(director.replayChapter(CH11)).toBe(true);
    const calls = runner.calls.length;
    stale.onDone();
    expect(runner.calls).toHaveLength(calls);
    const d = runner.last().data as StepSceneData | DirectorMiniGameData;
    expect(d.chapter.id).toBe(CH11);
    expect(d.stepIndex).toBe(0);
  });

  it('pause then replayChapter leaves paused false', () => {
    const storage = memoryStorage();
    writeSave(storage, finishedSave());
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    director.pause();
    expect(director.paused).toBe(true);
    expect(director.replayChapter(PLAYABLE[0]!.id)).toBe(true);
    expect(director.paused).toBe(false);
  });

  it('a stored stepIndex past the end of its chapter opens the next chapter at step 0', () => {
    const storage = memoryStorage();
    const first = PLAYABLE[0]!;
    writeSave(storage, { ...newSave(), chapterId: first.id, stepIndex: first.steps.length + 5 });
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, storage).begin();
    const d = runner.last().data as StepSceneData | DirectorMiniGameData;
    expect(d.chapter.id).toBe(PLAYABLE[1]!.id);
    expect(d.stepIndex).toBe(0);
  });

  it('keeps progress another tab stored when saving (T-1621)', () => {
    const storage = memoryStorage();
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    // Another tab finishes ch01 and ch02 and moves on.
    const [c1, c2, c3] = CHAPTERS.map((c) => c.id);
    writeSave(storage, {
      ...newSave(),
      chapterId: c3!,
      stepIndex: 2,
      completedChapters: [c1!, c2!],
    });
    (runner.last().data as StepSceneData).onDone();
    const stored = loadSave(storage);
    expect(stored.completedChapters).toEqual([c1, c2]);
    expect(stored.chapterId).toBe(c3);
    expect(stored.stepIndex).toBe(2);
    // This tab keeps its own position in memory but adopts the other tab's chapters.
    expect(director.state.chapterId).toBe(c1);
    expect(director.state.completedChapters).toContain(c2);
  });

  it('newGame does not merge a further stored save back (T-1621)', () => {
    const storage = memoryStorage();
    const director = new Director(CHAPTERS, fakeRunner(), storage);
    writeSave(storage, midGame());
    director.newGame();
    expect(hasProgress(loadSave(storage))).toBe(false);
  });
});
