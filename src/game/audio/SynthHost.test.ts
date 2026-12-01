import { describe, expect, it } from 'vitest';
import { bigBangCueById } from '../../core/audio/bigbangCue';
import { MASTER_CAP } from '../../core/audio/mix';
import { CUES, PADS, type PadRecipe } from '../../core/audio/recipes';
import { FakeAudioContext } from './fakeAudioContext';

class SuspendingContext extends FakeAudioContext {
  suspend(): Promise<void> {
    this.state = 'suspended';
    return Promise.resolve();
  }
}
import { GROUP_STOP_FADE_S, SynthHost } from './SynthHost';

function setup() {
  const ctx = new FakeAudioContext();
  const host = new SynthHost({ createContext: () => ctx });
  const master = () => ctx.gains[0]!;
  return { ctx, host, master };
}
const bang = CUES.find((c) => c.id === 'bang')!;
const click = CUES[0]!;
const space = PADS[0]!;
const other: PadRecipe = { ...space, id: 'other' };

describe('SynthHost', () => {
  it('creates no context until unlock', () => {
    const { ctx, host } = setup();
    expect(ctx.nodes.length).toBe(1);
    expect(host.onCue(() => {})).toBeTypeOf('function');
  });

  it('drops a cue while locked or suspended but still notifies listeners', async () => {
    const { ctx, host } = setup();
    const seen: boolean[] = [];
    host.onCue((_r, i) => seen.push(i.played));
    host.cue(click);
    await host.unlock();
    ctx.state = 'suspended';
    host.cue(click);
    expect(seen).toEqual([false, false]);
    expect(ctx.sources.length).toBe(0);
  });

  it('never lets the master gain exceed MASTER_CAP', async () => {
    const { ctx, host, master } = setup();
    await host.unlock();
    host.cue(bang);
    host.cue(bang, { reduced: true });
    host.setPad(space);
    host.setEnabled(false);
    host.setEnabled(true);
    expect(master().gain.peak).toBeLessThanOrEqual(MASTER_CAP);
    expect(master().gain.peak).toBe(MASTER_CAP);
    expect(ctx.sources.length).toBeGreaterThan(0);
  });

  it('stops and disconnects every cue node after release', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    host.cue(bang);
    expect(ctx.sources.every((s) => s.started)).toBe(true);
    ctx.advance(5);
    expect(ctx.sources.every((s) => s.stopped && !s.connected)).toBe(true);
    expect(ctx.gains.slice(1).every((g) => !g.connected)).toBe(true);
  });

  it('crossfades pads and treats the same id as a no-op', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    host.setPad(space);
    const n = ctx.nodes.length;
    host.setPad(space);
    expect(ctx.nodes.length).toBe(n);
    host.setPad(other);
    expect(ctx.sources.length).toBe(6);
    ctx.advance(10);
    expect(ctx.sources.filter((s) => s.stopped).length).toBe(3);
    host.setPad(null);
    ctx.advance(10);
    expect(ctx.sources.every((s) => s.stopped)).toBe(true);
    expect(ctx.liveNodes.map((n) => n.constructor.name)).toEqual(['FakeGain']); // master only
  });

  it('starts a pad requested before unlock once unlocked', async () => {
    const { ctx, host } = setup();
    host.setPad(space);
    expect(ctx.sources.length).toBe(0);
    await host.unlock();
    expect(ctx.sources.length).toBe(3);
  });

  it('fades to silence when disabled and drops cues', async () => {
    const { ctx, host, master } = setup();
    await host.unlock();
    host.setEnabled(false);
    expect(master().gain.value).toBe(0);
    host.cue(click);
    expect(ctx.sources.length).toBe(0);
  });

  it('unsubscribes cue listeners', async () => {
    const { host } = setup();
    let n = 0;
    const off = host.onCue(() => n++);
    host.cue(click);
    off();
    host.cue(click);
    expect(n).toBe(1);
  });

  it('destroy leaves no live nodes and closes the context', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    host.setPad(space);
    host.cue(bang);
    host.destroy();
    const count = ctx.nodes.length;
    expect(ctx.liveNodes).toEqual([]);
    expect(ctx.sources.every((s) => s.stopped)).toBe(true);
    expect(ctx.closed).toBe(true);
    host.cue(click);
    await host.unlock();
    expect(ctx.nodes.length).toBe(count);
  });

  it('fades out the old pad even while suspended, then starts the wanted pad on unlock', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    host.setPad(space);
    ctx.state = 'suspended';
    host.setPad(other);
    expect(ctx.sources.length).toBe(3);
    expect(ctx.sources.every((s) => s.stopAt !== null)).toBe(true);
    await host.unlock();
    expect(ctx.sources.length).toBe(6);
  });

  it('swallows a rejected ctx.close()', async () => {
    const { ctx, host } = setup();
    ctx.close = () => Promise.reject(new Error('already closed'));
    await host.unlock();
    expect(() => host.destroy()).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
  });

  it('keeps cueing when a listener throws', async () => {
    const { ctx, host } = setup();
    const seen: boolean[] = [];
    host.onCue(() => {
      throw new Error('boom');
    });
    host.onCue((_r, i) => seen.push(i.played));
    await host.unlock();
    expect(() => host.cue(click)).not.toThrow();
    expect(seen).toEqual([true]);
    expect(ctx.sources.length).toBeGreaterThan(0);
  });

  it('caps live voices by dropping the oldest', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    for (let i = 0; i < 60; i++) host.cue(bang);
    const active = ctx.sources.filter((s) => !s.stopped);
    expect(active.length).toBeLessThanOrEqual(32);
    expect(ctx.sources.length).toBeGreaterThan(32);
  });

  it('volume scales the master and never exceeds MASTER_CAP', async () => {
    const { ctx, host, master } = setup();
    await host.unlock();
    ctx.advance(1);
    host.setVolume(0.5);
    ctx.advance(1);
    expect(master().gain.value).toBeCloseTo(MASTER_CAP * 0.5);
    host.setVolume(5);
    ctx.advance(1);
    expect(master().gain.value).toBe(MASTER_CAP);
    expect(master().gain.peak).toBeLessThanOrEqual(MASTER_CAP);
    host.setVolume(-1);
    ctx.advance(1);
    expect(master().gain.value).toBe(0);
  });

  it('music off fades the pad and music on brings it back', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    host.setPad(space);
    expect(ctx.sources.length).toBe(3);
    host.setMusicEnabled(false);
    ctx.advance(10);
    expect(ctx.sources.every((s) => s.stopped)).toBe(true);
    host.setPad(other);
    expect(ctx.sources.length).toBe(3);
    host.setMusicEnabled(true);
    expect(ctx.sources.length).toBe(6);
    expect(ctx.sources.slice(3).every((s) => s.started && !s.stopped)).toBe(true);
  });

  it('effects off drops cues but tells listeners played:false; music still plays', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    const seen: boolean[] = [];
    host.onCue((_r, i) => seen.push(i.played));
    host.setEffectsEnabled(false);
    host.cue(click);
    expect(seen).toEqual([false]);
    expect(ctx.sources.length).toBe(0);
    host.setPad(space);
    expect(ctx.sources.length).toBe(3);
    host.setEffectsEnabled(true);
    host.cue(click);
    expect(seen).toEqual([false, true]);
  });

  it('closes a context whose setup throws and lets a later unlock retry', async () => {
    const made: FakeAudioContext[] = [];
    let fail = true;
    const host = new SynthHost({
      createContext: () => {
        const c = new FakeAudioContext();
        if (fail) {
          c.createGain = () => {
            throw new Error('createGain failed');
          };
        }
        made.push(c);
        return c;
      },
    });
    await expect(host.unlock()).rejects.toThrow('createGain failed');
    expect(made[0]!.closed).toBe(true);
    fail = false;
    await host.unlock();
    await host.unlock();
    expect(made.length).toBe(2);
    expect(made.filter((c) => !c.closed).length).toBe(1);
    host.destroy();
    expect(made.every((c) => c.closed)).toBe(true);
  });

  it('plays a Big Bang recipe and fades its group out with a ramp, not a hard cut', async () => {
    const { ctx, host } = setup();
    await host.unlock();
    host.cue(bigBangCueById('bigbang-swell'), { group: 'bigbang' });
    host.cue(click);
    const swell = ctx.sources.slice(0, 3);
    const clickSrc = ctx.sources[3]!;
    expect(swell.every((s) => s.started)).toBe(true);
    ctx.advance(2);
    host.stopGroup('bigbang');
    // Not cut yet: a stop is scheduled after a short ramp.
    expect(swell.every((s) => !s.stopped)).toBe(true);
    for (const s of swell) {
      expect(s.stopAt).toBeGreaterThan(ctx.currentTime + GROUP_STOP_FADE_S - 1e-9);
      expect(s.stopAt).toBeLessThan(ctx.currentTime + 1);
    }
    // Its gain was ramped to zero.
    const swellGains = ctx.gains.slice(1, 4);
    expect(swellGains.every((g) => g.gain.history.at(-1) === 0)).toBe(true);
    ctx.advance(0.5);
    expect(swell.every((s) => s.stopped && !s.connected)).toBe(true);
    // Other voices (not in the group) are untouched.
    expect(clickSrc.stopAt).not.toBeNull();
    expect(ctx.liveNodes.filter((n) => swell.includes(n as never))).toEqual([]);
  });

  it('stopGroup is a no-op while locked and for unknown groups', async () => {
    const { ctx, host } = setup();
    expect(() => host.stopGroup('bigbang')).not.toThrow();
    await host.unlock();
    host.cue(bigBangCueById('bang'), { group: 'bigbang' });
    host.stopGroup('other');
    ctx.advance(0.1);
    expect(ctx.sources.some((s) => s.stopped)).toBe(false);
  });
});

describe('SynthHost hidden tab', () => {
  async function ready() {
    const ctx = new SuspendingContext();
    const host = new SynthHost({ createContext: () => ctx });
    await host.unlock();
    return { ctx, host };
  }

  it('suspends when hidden and resumes when visible', async () => {
    const { ctx, host } = await ready();
    host.setHidden(true);
    expect(ctx.state).toBe('suspended');
    host.setHidden(false);
    await Promise.resolve();
    expect(ctx.state).toBe('running');
  });

  it('stays suspended while sound is off, and resumes when it comes back on', async () => {
    const { ctx, host } = await ready();
    host.setEnabled(false);
    host.setHidden(true);
    host.setHidden(false);
    await Promise.resolve();
    expect(ctx.state).toBe('suspended');
    host.setEnabled(true);
    await Promise.resolve();
    expect(ctx.state).toBe('running');
  });

  it('does not resume a context it did not suspend', async () => {
    const { ctx, host } = await ready();
    ctx.state = 'suspended';
    host.setHidden(true);
    host.setHidden(false);
    await Promise.resolve();
    expect(ctx.state).toBe('suspended');
  });

  it('ignores visibility after destroy', async () => {
    const { ctx, host } = await ready();
    host.destroy();
    host.setHidden(true);
    expect(ctx.state).toBe('closed');
  });
});
