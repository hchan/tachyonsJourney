import { describe, expect, it } from 'vitest';
import {
  STALL_MS,
  WARMUP_MS,
  WINDOW_MS,
  drawsInSoftware,
  restartMeasuring,
  sampleFrame,
  scaleOf,
  startScaling,
  type ScaleState,
} from './renderScale';

/** Feeds frames of `frameMs` until at least `durationMs` has passed. */
function feed(state: ScaleState, frameMs: number, durationMs: number): ScaleState {
  let s = state;
  for (let t = 0; t < durationMs; t += frameMs) s = sampleFrame(s, frameMs);
  return s;
}

const fresh = (): ScaleState => startScaling(true);

describe('3D resolution rule', () => {
  it('leaves a fast computer at full resolution', () => {
    expect(scaleOf(feed(fresh(), 16.7, 120_000))).toBe(1);
  });

  it('leaves a browser capped at 30 frames a second at full resolution', () => {
    expect(scaleOf(feed(fresh(), 33.4, 120_000))).toBe(1);
  });

  it('steps down only after a sustained slow spell, one step at a time', () => {
    const early = feed(fresh(), 80, WARMUP_MS + WINDOW_MS);
    expect(scaleOf(early)).toBe(1);
    const first = feed(early, 80, WINDOW_MS + 100);
    expect(scaleOf(first)).toBe(0.75);
    const second = feed(first, 80, WARMUP_MS + 2 * WINDOW_MS + 200);
    expect(scaleOf(second)).toBe(0.5);
    expect(scaleOf(feed(second, 80, 60_000))).toBe(0.5);
  });

  it('stops at three quarters without antialiasing', () => {
    expect(scaleOf(feed(startScaling(false), 80, 60_000))).toBe(0.75);
  });

  it('ignores single long frames', () => {
    let s = feed(fresh(), 16.7, WARMUP_MS);
    for (let i = 0; i < 40; i++) {
      s = feed(s, 16.7, WINDOW_MS);
      s = sampleFrame(s, STALL_MS - 1);
    }
    expect(scaleOf(s)).toBe(1);
  });

  it('ignores a stall, as after a hidden tab, and unusable numbers', () => {
    const s = feed(fresh(), 16.7, WARMUP_MS + 100);
    for (const ms of [STALL_MS + 1, 60_000, 0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(sampleFrame(s, ms)).toBe(s);
    }
    expect(scaleOf(feed(fresh(), STALL_MS + 1, 600_000))).toBe(1);
  });

  it('ignores the first moments of a scene', () => {
    let s = fresh();
    for (let i = 0; i < 20; i++) s = restartMeasuring(feed(s, 80, WARMUP_MS));
    expect(scaleOf(s)).toBe(1);
  });

  it('forgets a half-measured slow spell when measuring restarts', () => {
    const almost = feed(fresh(), 80, WARMUP_MS + WINDOW_MS + 100);
    const again = feed(restartMeasuring(almost), 80, WARMUP_MS + WINDOW_MS + 100);
    expect(scaleOf(again)).toBe(1);
  });

  it('does not step down when slow and fast spells take turns', () => {
    let s = feed(fresh(), 16.7, WARMUP_MS + 20);
    for (let i = 0; i < 30; i++) {
      s = feed(s, 75, WINDOW_MS);
      s = feed(s, 15, WINDOW_MS);
    }
    expect(scaleOf(s)).toBe(1);
  });

  it('never steps back up, so it cannot flip back and forth', () => {
    const slow = feed(fresh(), 80, WARMUP_MS + 2 * WINDOW_MS + 200);
    expect(scaleOf(slow)).toBe(0.75);
    expect(scaleOf(feed(slow, 16.7, 600_000))).toBe(0.75);
    expect(scaleOf(restartMeasuring(slow))).toBe(0.75);
  });
});

describe('drawsInSoftware', () => {
  const answers = { strict: true, plain: true, name: '' };

  it.each([
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    'llvmpipe (LLVM 15.0.7, 256 bits)',
    'softpipe',
    'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'Software Adapter',
  ])('knows software drawing by its name: %s', (name) => {
    expect(drawsInSoftware({ ...answers, name })).toBe(true);
  });

  it.each([
    'ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Pro, Unspecified Version)',
    'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'NVIDIA GeForce RTX 4060/PCIe/SSE2',
    'WebKit WebGL',
    '',
  ])('leaves a graphics chip alone: %s', (name) => {
    expect(drawsInSoftware({ ...answers, name })).toBe(false);
  });

  it('takes a refused strict context as software, whatever the name', () => {
    expect(drawsInSoftware({ strict: false, plain: true, name: 'WebKit WebGL' })).toBe(true);
  });

  it('says no when the browser gives no context to ask', () => {
    expect(drawsInSoftware({ strict: false, plain: false, name: '' })).toBe(false);
  });
});
