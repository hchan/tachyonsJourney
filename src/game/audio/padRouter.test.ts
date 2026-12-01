import { describe, expect, it } from 'vitest';
import { CHAPTER_PADS } from '../../core/audio/pads';
import { DEFAULT_SETTINGS } from '../../core/contracts';
import { connectSynth } from './connectSynth';
import { FakeAudioContext } from './fakeAudioContext';
import { connectPadRouter, type PadFlowEvent } from './padRouter';

const flow = () => {
  const fns = new Set<(e: PadFlowEvent) => void>();
  return {
    fns,
    director: {
      onFlowChange: (fn: (e: PadFlowEvent) => void) => {
        fns.add(fn);
        return () => void fns.delete(fn);
      },
    },
    emit: (e: PadFlowEvent) => fns.forEach((f) => f(e)),
  };
};

describe('connectPadRouter', () => {
  it('sets the chapter pad, and null for title and ending', () => {
    const f = flow();
    const calls: unknown[] = [];
    connectPadRouter({ director: f.director, synth: { setPad: (p) => void calls.push(p) } });
    f.emit({ kind: 'chapter', chapterId: 'ch01-she-said-yes' });
    f.emit({ kind: 'title' });
    f.emit({ kind: 'ending' });
    expect(calls).toEqual([CHAPTER_PADS['ch01-she-said-yes'], null, null]);
  });

  it('removes its listener on destroy', () => {
    const f = flow();
    const r = connectPadRouter({ director: f.director, synth: { setPad: () => {} } });
    expect(f.fns.size).toBe(1);
    r.destroy();
    r.destroy();
    expect(f.fns.size).toBe(0);
  });
});

describe('connectSynth pad wiring', () => {
  function setup() {
    const ctx = new FakeAudioContext();
    const handlers = new Map<string, () => void>();
    const f = flow();
    const conn = connectSynth({
      win: {
        addEventListener: (t, fn) => void handlers.set(t, fn),
        removeEventListener: (t) => void handlers.delete(t),
      },
      game: { registry: { set: () => {} } },
      director: {
        state: { settings: DEFAULT_SETTINGS },
        onSettingsChange: () => () => {},
        onFlowChange: f.director.onFlowChange,
      },
      createContext: () => ctx,
    });
    return { ctx, handlers, f, conn, flush: () => new Promise((r) => setTimeout(r, 0)) };
  }

  it('does not restart the same chapter pad', async () => {
    const t = setup();
    t.handlers.get('pointerdown')!();
    await t.flush();
    t.f.emit({ kind: 'chapter', chapterId: 'ch02-lost-and-alone' });
    const n = t.ctx.sources.length;
    t.f.emit({ kind: 'chapter', chapterId: 'ch02-lost-and-alone' });
    expect(t.ctx.sources.length).toBe(n);
    expect(n).toBeGreaterThan(0);
  });

  it('starts a pad requested before unlock after unlock', async () => {
    const t = setup();
    t.f.emit({ kind: 'chapter', chapterId: 'ch03-birth-of-gamma-ray' });
    expect(t.ctx.sources.length).toBe(0);
    t.handlers.get('pointerdown')!();
    await t.flush();
    expect(t.ctx.sources.length).toBeGreaterThan(0);
  });

  it('removes the flow listener on destroy', () => {
    const t = setup();
    expect(t.f.fns.size).toBe(1);
    t.conn.destroy();
    expect(t.f.fns.size).toBe(0);
  });
});
