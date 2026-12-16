import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Cdp, CdpParams } from '../cdp.ts';
import { contextLoss } from './context-loss.ts';

// A fake CDP: answers Runtime.evaluate by looking at the expression. No Chrome, no GPU host.
interface Scenario {
  /** Memory readings, in the order the suite takes them: baseline, after restore, after round trip. */
  memory: Array<{ geometries: number; textures: number }>;
  /** Does the host hide the canvas after loseContext()? */
  hidesCanvas: boolean;
}

function fakeCdp(s: Scenario): Cdp {
  let reads = 0;
  const answer = (e: string): unknown => {
    if (e.includes('loseContext()')) return 'ok';
    if (e.includes(`visibility === 'hidden'`)) return s.hidesCanvas;
    if (e.includes('isContextLost()')) return true;
    if (e.includes('window.__tjProbe.contexts()')) return 1;
    if (e === 'window.__tjProbe.memory()') return s.memory[Math.min(reads++, s.memory.length - 1)];
    if (e.includes('__qa.centre')) return { x: 1, y: 1, hittable: false };
    return true;
  };
  return {
    send(method: string, params?: CdpParams): Promise<CdpParams> {
      if (method !== 'Runtime.evaluate') return Promise.resolve({});
      return Promise.resolve({ result: { value: answer(String(params?.['expression'])) } });
    },
    on(): void {},
    close(): void {},
  };
}

const M = { geometries: 4, textures: 3 };

test('a clean run reports no problems', async () => {
  assert.deepEqual(await contextLoss(fakeCdp({ memory: [M, M, M], hidesCanvas: true }), 'x'), []);
});

test('a canvas still visible after loseContext is reported', async () => {
  const p = await contextLoss(fakeCdp({ memory: [M, M, M], hidesCanvas: false }), 'x');
  assert.deepEqual(p, ['the back canvas was not hidden after webglcontextlost']);
});

test('memory not back at the first reading is reported', async () => {
  const grown = { geometries: 6, textures: 3 };
  const p = await contextLoss(fakeCdp({ memory: [M, M, grown], hidesCanvas: true }), 'x');
  assert.deepEqual(p, ['memory did not return to the pre-loss value: geometries 4 -> 6']);
});
