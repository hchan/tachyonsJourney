import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters/index';
import { Director, sceneForStep, type SceneRunner } from './Director';
import { SCENE_KEYS, SceneKey } from './scenes/keys';

describe('Director stub', () => {
  it('maps every step kind to a scene', () => {
    expect(sceneForStep({ kind: 'story', beatId: 'x' })).toBe(SceneKey.Story);
    expect(sceneForStep({ kind: 'setpiece', setpieceId: 'x' })).toBe(SceneKey.BigBang);
    expect(sceneForStep({ kind: 'minigame', miniGameId: 'x' })).toBe(SceneKey.MiniGame);
    expect(sceneForStep({ kind: 'facts', factIds: [] })).toBe(SceneKey.Result);
  });

  it('begin starts the first step of chapter 1', () => {
    const started: string[] = [];
    const runner: SceneRunner = { start: (key) => started.push(key) };
    new Director(CHAPTERS, runner).begin();
    expect(started).toEqual([SceneKey.Story]);
  });

  it('begin with no chapters goes to the ending', () => {
    const started: string[] = [];
    new Director([], { start: (key) => started.push(key) }).begin();
    expect(started).toEqual([SceneKey.Ending]);
  });

  it('scene keys are unique', () => {
    expect(new Set(SCENE_KEYS).size).toBe(SCENE_KEYS.length);
  });
});
