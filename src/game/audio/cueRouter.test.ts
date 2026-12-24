import { EventEmitter } from 'node:events';
import { describe, expect, it } from 'vitest';
import { BIGBANG_CUE_GROUP, SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from '../../core/audio/cueEvents';
import { cueById } from '../../core/audio/recipes';
import { stringNoteCue } from '../../core/audio/stringNotes';
import { WORMHOLE_CUE_GROUP } from '../../core/audio/wormholeCue';
import { connectCueRouter } from './cueRouter';
import type { PlayableCue } from './SynthHost';

function setup(reduced = false) {
  const events = new EventEmitter();
  const reg = new Map<string, unknown>([['reducedMotion', reduced]]);
  const calls: { id: string; reduced: boolean | undefined }[] = [];
  const groups: (string | undefined)[] = [];
  const stops: string[] = [];
  const handlers = new Set<(e: Event) => void>();
  const doc = {
    addEventListener: (_t: 'click', fn: (e: Event) => void) => void handlers.add(fn),
    removeEventListener: (_t: 'click', fn: (e: Event) => void) => void handlers.delete(fn),
  };
  let clock = 1000;
  const synth = {
    cue: (r: { id?: string }, o: { reduced?: boolean; group?: string } = {}) => {
      calls.push({ id: (r as { id: string }).id, reduced: o.reduced });
      groups.push(o.group);
    },
    stopGroup: (g: string) => void stops.push(g),
  };
  const router = connectCueRouter({
    game: { events: events as never, registry: { get: (k) => reg.get(k) } },
    doc,
    synth: synth as never,
    now: () => clock,
  });
  // The target may be a child of the button: `closest` hands back the button that carries the attribute.
  const click = (matches = true, ariaDisabled: string | null = null) => {
    const button = { getAttribute: (name: string) => (name === 'aria-disabled' ? ariaDisabled : null) };
    [...handlers].forEach((h) =>
      h({ target: { closest: () => (matches ? button : null) } } as unknown as Event),
    );
  };
  return { events, reg, calls, groups, stops, handlers, router, click, advance: (ms: number) => (clock += ms) };
}

describe('connectCueRouter', () => {
  it('PlayableCue accepts a string-note recipe without a cast', () => {
    const cue: PlayableCue = stringNoteCue(1);
    expect(cue.caption).toBeTruthy();
  });

  it('plays string-note cues and ignores unknown string-note ids', () => {
    const t = setup(true);
    t.events.emit(SOUND_CUE_EVENT, 'string-note-2');
    expect(t.calls).toEqual([{ id: 'string-note-2', reduced: true }]);
    t.events.emit(SOUND_CUE_EVENT, 'string-note-x');
    expect(t.calls).toHaveLength(1);
  });

  it('plays progress-note cues and ignores unknown progress-note ids', () => {
    const t = setup(true);
    t.events.emit(SOUND_CUE_EVENT, 'progress-note-0');
    t.reg.set('reducedMotion', false);
    t.events.emit(SOUND_CUE_EVENT, 'progress-note-3');
    t.events.emit(SOUND_CUE_EVENT, 'progress-note-x');
    t.events.emit(SOUND_CUE_EVENT, 'progress-note-');
    expect(t.calls).toEqual([
      { id: 'progress-note-0', reduced: true },
      { id: 'progress-note-3', reduced: false },
    ]);
    expect(t.groups).toEqual([undefined, undefined]);
  });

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
    t.events.emit(SOUND_CUE_EVENT, 'bigbang');
    t.events.emit(SOUND_CUE_EVENT, 42);
    t.events.emit(SOUND_CUE_EVENT);
    expect(t.calls).toEqual([]);
  });

  it('plays each Big Bang cue id, in its group, with the registry reduced flag', () => {
    const t = setup(true);
    for (const id of ['bang', 'bigbang-swell', 'bigbang-whoosh']) t.events.emit(SOUND_CUE_EVENT, id);
    expect(t.calls).toEqual([
      { id: 'bang', reduced: true },
      { id: 'bigbang-swell', reduced: true },
      { id: 'bigbang-whoosh', reduced: true },
    ]);
    expect(t.groups).toEqual(Array(3).fill(BIGBANG_CUE_GROUP));
  });

  it('plays both wormhole cue ids in their group, with the registry reduced flag', () => {
    const t = setup(true);
    for (const id of ['wormhole-swell', 'wormhole-heart']) t.events.emit(SOUND_CUE_EVENT, id);
    t.events.emit(SOUND_CUE_EVENT, 'wormhole-nope');
    expect(t.calls).toEqual([
      { id: 'wormhole-swell', reduced: true },
      { id: 'wormhole-heart', reduced: true },
    ]);
    expect(t.groups).toEqual(Array(2).fill(WORMHOLE_CUE_GROUP));
  });

  it('stops the Big Bang and wormhole groups on the stop event, and not after destroy', () => {
    const t = setup();
    t.events.emit(SOUND_CUE_STOP_EVENT);
    expect(t.stops).toEqual([BIGBANG_CUE_GROUP, WORMHOLE_CUE_GROUP]);
    t.router.destroy();
    expect(t.events.listenerCount(SOUND_CUE_STOP_EVENT)).toBe(0);
    t.events.emit(SOUND_CUE_STOP_EVENT);
    expect(t.stops).toHaveLength(2);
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

  it('plays no click for a resting (aria-disabled) button', () => {
    const t = setup();
    t.click(true, 'true');
    expect(t.calls).toEqual([]);
    // The silent press does not use up the gap: a live button still sounds at once.
    t.click(true, 'false');
    expect(t.calls).toHaveLength(1);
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
