import { describe, expect, it } from 'vitest';
import type { StorageLike } from '../core/save';
import { CHAPTERS } from '../story/chapters/index';
import { Director, type SceneRunner } from './Director';
import { SceneKey } from './scenes/keys';

interface Call {
  readonly op: 'start' | 'stop' | 'pause' | 'resume';
  readonly key: SceneKey;
}

function fakeRunner(): SceneRunner & { calls: Call[] } {
  const calls: Call[] = [];
  return {
    calls,
    start: (key) => void calls.push({ op: 'start', key }),
    stop: (key) => void calls.push({ op: 'stop', key }),
    pause: (key) => void calls.push({ op: 'pause', key }),
    resume: (key) => void calls.push({ op: 'resume', key }),
  };
}

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe('Director pause state across exitToTitle', () => {
  it('clears paused on exit, makes no resume call, and pauses the next scene afresh', () => {
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, memoryStorage());
    director.begin();
    const firstKey = runner.calls.filter((c) => c.op === 'start').at(-1)!.key;
    director.pause();
    expect(director.paused).toBe(true);
    expect(runner.calls.at(-1)).toEqual({ op: 'pause', key: firstKey });

    director.exitToTitle();
    expect(director.paused).toBe(false);

    const before = runner.calls.length;
    director.resume();
    expect(runner.calls.slice(before).filter((c) => c.op === 'resume')).toEqual([]);

    director.begin();
    const newKey = runner.calls.filter((c) => c.op === 'start').at(-1)!.key;
    director.pause();
    expect(director.paused).toBe(true);
    expect(runner.calls.at(-1)).toEqual({ op: 'pause', key: newKey });
  });
});
