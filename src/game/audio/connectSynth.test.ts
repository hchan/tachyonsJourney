import { afterEach, describe, expect, it, vi } from 'vitest';
import { MASTER_CAP } from '../../core/audio/mix';
import { DEFAULT_SETTINGS } from '../../core/contracts';
import type { Settings } from '../../story/types';
import { connectSynth, REGISTRY_SYNTH, UNLOCK_EVENTS, VOLUME_CLICK_MIN_GAP_MS } from './connectSynth';
import { FakeAudioContext } from './fakeAudioContext';
import type { SynthHost } from './SynthHost';

function setup(settings: Settings = DEFAULT_SETTINGS, clock = { t: 0 }) {
  const ctx = new FakeAudioContext();
  const handlers = new Map<string, () => void>();
  const win = {
    addEventListener: (t: string, fn: () => void, o?: unknown) => {
      expect(o).toBe(true);
      handlers.set(t, fn);
    },
    removeEventListener: (t: string) => void handlers.delete(t),
  };
  const registry = new Map<string, unknown>();
  let listener: ((s: Settings) => void) | null = null;
  const director = {
    state: { settings },
    onSettingsChange: (fn: (s: Settings) => void) => {
      listener = fn;
      return () => {
        listener = null;
      };
    },
  };
  const conn = connectSynth({
    win,
    game: { registry: { set: (k, v) => registry.set(k, v) } },
    director,
    createContext: () => ctx,
    now: () => clock.t,
  });
  const master = () => ctx.gains[0]!;
  const flush = () => new Promise((r) => setTimeout(r, 0));
  return {
    ctx,
    handlers,
    registry,
    conn,
    master,
    flush,
    change: (s: Settings) => listener?.(s),
    hasListener: () => listener !== null,
  };
}

describe('connectSynth', () => {
  it('registers the synth and listens for every gesture', () => {
    const t = setup();
    expect(t.registry.get(REGISTRY_SYNTH)).toBe(t.conn.synth as SynthHost);
    expect([...t.handlers.keys()].sort()).toEqual([...UNLOCK_EVENTS].sort());
  });

  it('removes listeners once the context is running', async () => {
    const t = setup();
    t.handlers.get('pointerdown')!();
    await t.flush();
    expect(t.ctx.state).toBe('running');
    expect(t.handlers.size).toBe(0);
  });

  it('keeps listeners when resume is rejected', async () => {
    const t = setup();
    t.ctx.resume = () => Promise.reject(new Error('blocked'));
    t.handlers.get('keydown')!();
    await t.flush();
    expect(t.handlers.size).toBe(UNLOCK_EVENTS.length);
  });

  it('removes everything on destroy before any unlock', () => {
    const t = setup();
    t.conn.destroy();
    expect(t.handlers.size).toBe(0);
    expect(t.hasListener()).toBe(false);
    expect(t.ctx.closed).toBe(false);
  });

  it('closes the context on destroy after unlock', async () => {
    const t = setup();
    t.handlers.get('pointerup')!();
    await t.flush();
    t.conn.destroy();
    expect(t.ctx.closed).toBe(true);
  });

  it('ramps master to 0 when muted and back, never above the cap', async () => {
    const t = setup();
    t.handlers.get('pointerdown')!();
    await t.flush();
    expect(t.master().gain.value).toBeCloseTo(MASTER_CAP * DEFAULT_SETTINGS.volume, 10);
    t.change({ ...DEFAULT_SETTINGS, soundOn: false });
    expect(t.master().gain.value).toBe(0);
    t.change({ ...DEFAULT_SETTINGS, soundOn: true });
    expect(t.master().gain.value).toBeCloseTo(MASTER_CAP * DEFAULT_SETTINGS.volume, 10);
    expect(t.master().gain.peak).toBeLessThanOrEqual(MASTER_CAP);
  });

  it('starts silent when settings are already muted', async () => {
    const t = setup({ ...DEFAULT_SETTINGS, soundOn: false });
    t.handlers.get('pointerdown')!();
    await t.flush();
    expect(t.master().gain.value).toBe(0);
  });
});

describe('connectSynth captions', () => {
  it('captions cues in the given parent and removes the node on destroy', () => {
    const nodes: { removed: boolean; textContent: string | null }[] = [];
    const conn = connectSynth({
      win: { addEventListener: () => {}, removeEventListener: () => {} },
      game: { registry: { set: () => {} } },
      director: { state: { settings: DEFAULT_SETTINGS }, onSettingsChange: () => () => {} },
      captions: {
        doc: {
          createElement: () => {
            const n = {
              removed: false,
              textContent: '',
              className: '',
              style: { cssText: '' },
              setAttribute() {},
              remove() {
                n.removed = true;
              },
            };
            nodes.push(n);
            return n;
          },
        },
        parent: { append: () => {} },
      },
      createContext: () => new FakeAudioContext(),
    });
    conn.synth.cue({ id: 'click', layers: [], caption: 'A soft click' });
    expect(nodes[0]!.textContent).toBe('A soft click');
    conn.destroy();
    expect(nodes[0]!.removed).toBe(true);
  });
});

describe('connectSynth settings follow', () => {
  afterEach(() => vi.useRealTimers());

  it('a throttled volume change clicks once more when the window ends', async () => {
    vi.useFakeTimers();
    const clock = { t: 1000 };
    const t = setup(DEFAULT_SETTINGS, clock);
    t.handlers.get('pointerdown')!();
    await vi.advanceTimersByTimeAsync(0);
    const ids: string[] = [];
    t.conn.synth.onCue((r) => ids.push(r.id));
    t.change({ ...DEFAULT_SETTINGS, volume: 0.5 });
    clock.t += 10;
    t.change({ ...DEFAULT_SETTINGS, volume: 0.55 });
    clock.t += 10;
    t.change({ ...DEFAULT_SETTINGS, volume: 0.6 });
    expect(ids).toEqual(['click']);
    clock.t += VOLUME_CLICK_MIN_GAP_MS;
    vi.advanceTimersByTime(VOLUME_CLICK_MIN_GAP_MS);
    expect(ids).toEqual(['click', 'click']);
    vi.advanceTimersByTime(1000);
    expect(ids).toHaveLength(2);
  });

  it('destroy cancels a pending trailing click', async () => {
    vi.useFakeTimers();
    const clock = { t: 1000 };
    const t = setup(DEFAULT_SETTINGS, clock);
    t.change({ ...DEFAULT_SETTINGS, volume: 0.5 });
    clock.t += 10;
    t.change({ ...DEFAULT_SETTINGS, volume: 0.55 });
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    t.conn.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('the volume preview is dropped (played:false) while effects are off', async () => {
    const t = setup({ ...DEFAULT_SETTINGS, effectsOn: false });
    t.handlers.get('pointerdown')!();
    await t.flush();
    const played: boolean[] = [];
    t.conn.synth.onCue((_r, info) => played.push(info.played));
    t.change({ ...DEFAULT_SETTINGS, effectsOn: false, volume: 0.5 });
    expect(played).toEqual([false]);
    t.change({ ...DEFAULT_SETTINGS, effectsOn: true, volume: 0.5 });
    expect(played).toEqual([false]);
  });

  it('a volume change plays one click, rate limited; other changes do not', async () => {
    const clock = { t: 1000 };
    const t = setup(DEFAULT_SETTINGS, clock);
    t.handlers.get('pointerdown')!();
    await t.flush();
    const ids: string[] = [];
    t.conn.synth.onCue((r) => ids.push(r.id));
    t.change({ ...DEFAULT_SETTINGS, musicOn: false });
    expect(ids).toEqual([]);
    t.change({ ...DEFAULT_SETTINGS, volume: 0.5 });
    expect(ids).toEqual(['click']);
    clock.t += 10;
    t.change({ ...DEFAULT_SETTINGS, volume: 0.55 });
    expect(ids).toEqual(['click']);
    clock.t += 500;
    t.change({ ...DEFAULT_SETTINGS, volume: 0.6 });
    expect(ids).toEqual(['click', 'click']);
  });

  it('hidden at load: a gesture does not unlock; once visible the next gesture does and listeners go', async () => {
    const ctx = new FakeAudioContext();
    const handlers = new Map<string, () => void>();
    const doc = {
      visibilityState: 'hidden',
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
    const conn = connectSynth({
      win: {
        addEventListener: (t, fn) => void handlers.set(t, fn),
        removeEventListener: (t) => void handlers.delete(t),
      },
      game: { registry: { set: () => undefined } },
      doc,
      director: {
        state: { settings: DEFAULT_SETTINGS },
        onSettingsChange: () => () => undefined,
      },
      createContext: () => ctx,
    });
    const flush = () => new Promise((r) => setTimeout(r, 0));
    handlers.get('pointerdown')!();
    await flush();
    expect(ctx.state).not.toBe('running');
    expect(handlers.size).toBe(UNLOCK_EVENTS.length);
    doc.visibilityState = 'visible';
    handlers.get('pointerdown')!();
    await flush();
    expect(ctx.state).toBe('running');
    expect(handlers.size).toBe(0);
    conn.destroy();
  });
});
