import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Cdp, CdpParams } from './cdp.ts';
import { keyEvent, press } from './helpers.ts';

function fakeCdp(): { cdp: Cdp; calls: { method: string; params: CdpParams }[] } {
  const calls: { method: string; params: CdpParams }[] = [];
  const cdp: Cdp = {
    send: (method, params = {}) => {
      calls.push({ method, params });
      return Promise.resolve({ result: { value: true } });
    },
    on: () => {},
    close: () => {},
  };
  return { cdp, calls };
}

test('keyEvent uses Runtime.evaluate, never Input.dispatchKeyEvent, by default', async () => {
  const { cdp, calls } = fakeCdp();
  await keyEvent(cdp, 'down', 'ArrowLeft');
  await keyEvent(cdp, 'up', 'ArrowLeft');
  assert.deepEqual(
    calls.map((c) => c.method),
    ['Runtime.evaluate', 'Runtime.evaluate'],
  );
  const down = String(calls[0]?.params.expression);
  assert.match(down, /new KeyboardEvent\("keydown"/);
  assert.match(down, /"keyCode":37/);
  assert.match(down, /"code":"ArrowLeft"/);
  assert.match(down, /"bubbles":true/);
  assert.match(String(calls[1]?.params.expression), /"keyup"/);
});

test('press sends keydown then keyup through Runtime.evaluate only', async () => {
  const { cdp, calls } = fakeCdp();
  await press(cdp, 'Enter', 0);
  assert.deepEqual(
    calls.map((c) => c.method),
    ['Runtime.evaluate', 'Runtime.evaluate'],
  );
  assert.match(String(calls[0]?.params.expression), /"keyCode":13/);
});

test('trusted option still uses Input.dispatchKeyEvent', async () => {
  const { cdp, calls } = fakeCdp();
  await press(cdp, 'h', 0, { trusted: true });
  assert.deepEqual(
    calls.map((c) => c.method),
    ['Input.dispatchKeyEvent', 'Input.dispatchKeyEvent'],
  );
});
