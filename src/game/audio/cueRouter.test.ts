import { EventEmitter } from 'node:events';
import { describe, expect, it } from 'vitest';
import { SOUND_CUE_EVENT } from '../../core/audio/cueEvents';
import { cueById } from '../../core/audio/recipes';
import { connectCueRouter } from './cueRouter';

function setup(reduced = false) {
  const events = new EventEmitter();
  const reg = new Map<string, unknown>([['reducedMotion', reduced]]);
  const calls: { id: string; reduced: boolean | undefined }[] = [];
  const handlers = new Set<(e: Event) => void>();
  const doc = {
    addEventListener: (_t: 'click', fn: (e: Event) => void) => void handlers.add(fn),
    removeEventListener: (_t: 'click', fn: (e: Event) => void) => void handlers.delete(fn),
  };
  let clock = 1000;
  const synth = {
    cue: (r: { id?: string }, o: { reduced?: boolean } = {}) => {
      calls.push({ id: (r as { id: string }).id, reduced: o.reduced });
    },
  };
  const router = connectCueRouter({
    game: { events: events as never, registry: { get: (k) => reg.get(k) } },
    doc,
    synth: synth as never,
    now: () => clock,
  });
  const click = (matches = true) =>
    [...handlers].forEach((h) =>
      h({ target: { closest: () => (matches ? {} : null) } } as unknown as Event),
    );
  return { events, reg, calls, handlers, router, click, advance: (ms: number) => (clock += ms) };
}

describe('connectCueRouter', () => {
  it('plays outcome cues with reduced motion from the registry', () => {
    const t = setup(true);
    t.events.emit(SOUND_CUE_EVENT, 'success');
    t.reg.set('reducedMotion', false);
    t.events.emit(SOUND_CUE_EVENT, 'fail');
    expect(t.calls).toEqual([
      { id: cueById('success').id, reduced: true },
      { id: cueById('fail').id, reduced: false },
    ]);
  });

  it('ignores unknown ids and non-string payloads', () => {
    const t = setup();
    t.events.emit(SOUND_CUE_EVENT, 'nope');
    t.events.emit(SOUND_CUE_EVENT, 'bang');
    t.events.emit(SOUND_CUE_EVENT, 42);
    t.events.emit(SOUND_CUE_EVENT);
    expect(t.calls).toEqual([]);
  });

  it('plays click for matching targets only, at most once per 60 ms', () => {
    const t = setup();
    t.click(false);
    expect(t.calls).toHaveLength(0);
    t.click();
    t.advance(59);
    t.click();
    expect(t.calls).toHaveLength(1);
    t.advance(1);
    t.click();
    expect(t.calls).toHaveLength(2);
    expect(t.calls[0]!.id).toBe(cueById('click').id);
  });

  it('removes both listeners on destroy and on game destroy', () => {
    const t = setup();
    expect(t.events.listenerCount(SOUND_CUE_EVENT)).toBe(1);
    expect(t.handlers.size).toBe(1);
    t.events.emit('destroy');
    expect(t.events.listenerCount(SOUND_CUE_EVENT)).toBe(0);
    expect(t.events.listenerCount('destroy')).toBe(0);
    expect(t.handlers.size).toBe(0);
    t.router.destroy();
    t.events.emit(SOUND_CUE_EVENT, 'success');
    expect(t.calls).toEqual([]);
  });
});
