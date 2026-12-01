import { describe, expect, it } from 'vitest';
import { MASTER_CAP } from '../../core/audio/mix';
import { CUES, PADS, type PadRecipe } from '../../core/audio/recipes';
import { FakeAudioContext } from './fakeAudioContext';
import { SynthHost } from './SynthHost';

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
});
