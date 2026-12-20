import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters/index';
import { SAVE_KEY, type StorageLike } from '../core/save';
import { Director, type SceneRunner } from './Director';
import { SceneKey } from './scenes/keys';

interface Call {
  readonly op: 'start' | 'stop';
  readonly key: SceneKey;
  readonly data?: object;
}

function fakeRunner(): SceneRunner & { calls: Call[]; last(): Call } {
  const calls: Call[] = [];
  return {
    calls,
    start: (key, data) => void calls.push({ op: 'start', key, data }),
    stop: (key) => void calls.push({ op: 'stop', key }),
    pause: () => {},
    resume: () => {},
    last() {
      const starts = calls.filter((c) => c.op === 'start');
      const c = starts[starts.length - 1];
      if (c === undefined) throw new Error('no scene started');
      return c;
    },
  };
}

function memoryStorage(): StorageLike & { map: Map<string, string>; writes: number; reads: number } {
  const map = new Map<string, string>();
  const store = {
    map,
    writes: 0,
    reads: 0,
    getItem: (k: string) => {
      store.reads += 1;
      return map.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      store.writes += 1;
      map.set(k, v);
    },
    removeItem: (k: string) => void map.delete(k),
  };
  return store;
}

type TrailerData = { reducedMotion: unknown; onDone: () => void };

describe('Director.playTrailer', () => {
  it('starts the trailer with the reduced-motion setting and an onDone', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    expect(director.playTrailer()).toBe(true);
    const { key, data } = runner.last();
    expect(key).toBe(SceneKey.Trailer);
    const d = data as TrailerData;
    expect(d.reducedMotion).toBe(director.state.settings.reducedMotion);
    expect(typeof d.onDone).toBe('function');
  });

  it('stops the running scene first', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.begin();
    const running = runner.last().key;
    director.playTrailer();
    const stopAt = runner.calls.findIndex((c) => c.op === 'stop' && c.key === running);
    const startAt = runner.calls.findIndex((c) => c.op === 'start' && c.key === SceneKey.Trailer);
    expect(stopAt).toBeGreaterThan(-1);
    expect(stopAt).toBeLessThan(startAt);
  });

  it('never reads or writes the save', () => {
    const runner = fakeRunner();
    const storage = memoryStorage();
    storage.map.set(SAVE_KEY, '{"keep":"me"}');
    const director = new Director(CHAPTERS, runner, storage);
    const writes = storage.writes;
    const reads = storage.reads;
    const before = JSON.stringify(director.state);
    director.playTrailer();
    (runner.last().data as TrailerData).onDone();
    expect(storage.map.get(SAVE_KEY)).toBe('{"keep":"me"}');
    expect(storage.writes).toBe(writes);
    expect(storage.reads).toBe(reads);
    expect(JSON.stringify(director.state)).toBe(before);
  });

  it('the end (or Skip) returns to the Title with focus on the trailer button', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.playTrailer();
    (runner.last().data as TrailerData).onDone();
    const { key, data } = runner.last();
    expect(key).toBe(SceneKey.Title);
    expect(data).toEqual({ focus: 'trailer' });
    expect(runner.calls.some((c) => c.op === 'stop' && c.key === SceneKey.Trailer)).toBe(true);
  });

  it('exitToTitle() with no data during the trailer focuses the trailer button', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.playTrailer();
    director.exitToTitle();
    const { key, data } = runner.last();
    expect(key).toBe(SceneKey.Title);
    expect(data).toEqual({ focus: 'trailer' });
  });

  it('exitToTitle() outside the trailer starts the Title without focus', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.begin();
    director.exitToTitle();
    const { key, data } = runner.last();
    expect(key).toBe(SceneKey.Title);
    expect(data).toBeUndefined();
  });

  it('a stale onDone is ignored', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.playTrailer();
    const stale = (runner.last().data as TrailerData).onDone;
    director.begin();
    const startsBefore = runner.calls.filter((c) => c.op === 'start').length;
    stale();
    expect(runner.calls.filter((c) => c.op === 'start').length).toBe(startsBefore);
    expect(runner.last().key).not.toBe(SceneKey.Title);
  });
});
