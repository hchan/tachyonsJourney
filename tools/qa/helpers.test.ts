import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Cdp, CdpParams } from './cdp.ts';
import { EventEmitter } from 'node:events';
import {
  buildAndServeE2E,
  CONTINUE_RE,
  exitCleanup,
  quietStop,
  groupStop,
  waitForVite,
  installSignalCleanup,
  keyEvent,
  waitUntilReady,
  memoryLeak,
  press,
  redshiftClick,
  forceAnswerButton,
  titleReturnLeak,
} from './helpers.ts';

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

test('screen() classifies the chapter 12 choice panel as choice', async () => {
  const { runInNewContext } = await import('node:vm');
  const { PAGE_HELPERS } = await import('./helpers.ts');
  const h2 = { textContent: 'Choose what happens next' };
  const doc = {
    querySelector: () => null,
    querySelectorAll: (sel: string) => (sel === 'section h2' ? [h2] : []),
    body: { innerText: 'Choose what happens next' },
  };
  const win: Record<string, unknown> = {};
  runInNewContext(PAGE_HELPERS, {
    window: win,
    document: doc,
    localStorage: { getItem: () => null },
    getComputedStyle: () => ({ visibility: 'visible', display: 'block' }),
  });
  // Only the heading is visible.
  const qa = win.__qa as { vis: (e: unknown) => boolean; screen: () => { kind: string } };
  qa.vis = (e) => e === h2;
  assert.equal(qa.screen().kind, 'choice');
});

async function screenKind(rootSel: string, rootVisible = true): Promise<string> {
  const { runInNewContext } = await import('node:vm');
  const { PAGE_HELPERS } = await import('./helpers.ts');
  const root = { id: rootSel };
  const doc = {
    querySelector: (sel: string) => (sel === rootSel ? root : null),
    querySelectorAll: () => [],
    body: { innerText: '' },
  };
  const win: Record<string, unknown> = {};
  runInNewContext(PAGE_HELPERS, {
    window: win,
    document: doc,
    localStorage: { getItem: () => null },
    getComputedStyle: () => ({ visibility: 'visible', display: 'block' }),
  });
  const qa = win.__qa as { vis: (e: unknown) => boolean; screen: () => { kind: string } };
  qa.vis = (e) => rootVisible && e === root;
  return qa.screen().kind;
}

test('screen() names the five newer mini-game roots', async () => {
  for (const n of ['spin', 'barcode', 'fossil', 'kitchen', 'redshift']) {
    assert.equal(await screenKind(`[data-${n}-ui]`), `mg-${n}`);
  }
});

test('screen() names a mini-game root even when its box measures zero (stage frame not yet synced)', async () => {
  // The stage frame starts 0x0 and the root is left:0;right:0, so vis() is false while the game is up.
  for (const n of ['spin', 'barcode', 'fossil', 'kitchen', 'redshift']) {
    assert.equal(await screenKind(`[data-${n}-ui]`, false), `mg-${n}`);
  }
});

test('every data-<name>-ui root a mini-game sets is named in PAGE_HELPERS', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { PAGE_HELPERS } = await import('./helpers.ts');
  const base = new URL('../../src/game/minigames', import.meta.url).pathname;
  const walk = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? walk(join(d, e.name))
        : e.name.endsWith('.ts') && !e.name.endsWith('.test.ts')
          ? [join(d, e.name)]
          : [],
    );
  const found = new Set<string>();
  for (const f of walk(base))
    for (const m of readFileSync(f, 'utf8').matchAll(/setAttribute\(\s*'(data-[a-z]+-ui)'/g))
      found.add(m[1] as string);
  assert.ok(found.size >= 10, `expected to find the roots, got ${found.size}`);
  const missing = [...found].filter((a) => !PAGE_HELPERS.includes(`[${a}]`));
  assert.deepEqual(missing, []);
});

test('titleReturnLeak reports growth, a null reading, and passes on equal readings', () => {
  const base = { geometries: 3, textures: 2 };
  assert.equal(titleReturnLeak(base, { geometries: 5, textures: 2 }), 'geometries 3 -> 5');
  assert.equal(titleReturnLeak(base, null), 'no reading');
  assert.equal(titleReturnLeak(null, base), 'no reading');
  assert.equal(titleReturnLeak(base, { ...base }), null);
});

test('memoryLeak treats a null reading as a problem, not zero', () => {
  const m = { geometries: 3, textures: 2 };
  assert.equal(memoryLeak(m, null), 'no reading');
  assert.equal(memoryLeak(null, m), 'no reading');
  assert.equal(memoryLeak(m, { geometries: 4, textures: 2 }), 'geometries 3 -> 4');
});

test('redshiftClick checks the row, and retries unscoped once a miss panel is up', () => {
  assert.deepEqual(redshiftClick(undefined), { re: '^Check$', scope: '[data-redshift-ui]' });
  assert.deepEqual(redshiftClick('Try again'), { re: '^Try again$', scope: null });
});

test('installSignalCleanup runs every closer once and exits 130 on SIGINT', async () => {
  const handlers = new Map<string, () => void>();
  const exits: number[] = [];
  const proc = {
    once: (e: string, fn: () => void) => handlers.set(e, fn),
    exit: (c: number) => exits.push(c),
  };
  let a = 0;
  let b = 0;
  installSignalCleanup([() => a++, () => Promise.reject(new Error('x')), () => b++], proc as never);
  handlers.get('SIGINT')?.();
  handlers.get('SIGTERM')?.();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(a, 1);
  assert.equal(b, 1);
  assert.deepEqual(exits, [130]);
});

test('waitUntilReady sleeps between tries after a non-ok response', async () => {
  let fetches = 0;
  const sleeps: number[] = [];
  const ok = await waitUntilReady(
    'http://x/',
    {
      fetchFn: () => Promise.resolve({ ok: ++fetches >= 3 }),
      sleepFn: (ms) => {
        sleeps.push(ms);
        return Promise.resolve();
      },
    },
    10,
  );
  assert.equal(ok, true);
  assert.equal(fetches, 3);
  assert.equal(sleeps.length, 2);
});

function fakeProc() {
  const handlers = new Map<string, () => void>();
  const exits: number[] = [];
  return {
    handlers,
    exits,
    proc: {
      once: (e: string, fn: () => void) => handlers.set(e, fn),
      exit: (c: number) => exits.push(c),
    },
  };
}

test('installSignalCleanup exits 143 on SIGTERM and records it for main()', async () => {
  const f = fakeProc();
  const h = installSignalCleanup([], f.proc as never);
  assert.equal(h.interrupted(), null);
  f.handlers.get('SIGTERM')?.();
  assert.equal(h.interrupted(), 143);
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(f.exits, [143]);
});

test('installSignalCleanup waits for an async closer before exiting', async () => {
  const f = fakeProc();
  let finished = false;
  installSignalCleanup(
    [
      () =>
        new Promise<void>((r) =>
          setTimeout(() => {
            finished = true;
            r();
          }, 30),
        ),
    ],
    f.proc as never,
  );
  f.handlers.get('SIGINT')?.();
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(f.exits, []);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(finished, true);
  assert.deepEqual(f.exits, [130]);
});

test('waitUntilReady survives a throwing fetch and gives up false without a last sleep', async () => {
  let fetches = 0;
  let sleeps = 0;
  const ok = await waitUntilReady(
    'http://x/',
    {
      fetchFn: () => {
        fetches++;
        return Promise.reject(new Error('refused'));
      },
      sleepFn: () => {
        sleeps++;
        return Promise.resolve();
      },
    },
    3,
  );
  assert.equal(ok, false);
  assert.equal(fetches, 3);
  assert.equal(sleeps, 2);
});

test('groupStop signals the group once, even after the wrapper exited', () => {
  const sent: number[] = [];
  const kill = (pid: number) => sent.push(pid);
  const stop = groupStop({ pid: 42, exitCode: null, signalCode: null }, kill);
  stop();
  stop();
  stop();
  assert.deepEqual(sent, [-42]);
  groupStop({ pid: 43, exitCode: 0, signalCode: null }, kill)();
  groupStop({ pid: 44, exitCode: null, signalCode: 'SIGTERM' }, kill)();
  assert.deepEqual(sent, [-42, -43, -44]);
});

test('groupStop treats ESRCH as already gone and rethrows other errors', () => {
  const esrch = () => {
    throw Object.assign(new Error('no such process'), { code: 'ESRCH' });
  };
  groupStop({ pid: 45, exitCode: 0, signalCode: null }, esrch)();
  const eperm = () => {
    throw Object.assign(new Error('nope'), { code: 'EPERM' });
  };
  assert.throws(() => groupStop({ pid: 46, exitCode: null, signalCode: null }, eperm)());
});

function fakeChild(exitCode: number | null = null) {
  let onError: (e: Error) => void = () => {};
  return {
    child: {
      exitCode,
      signalCode: null as string | null,
      on: (_ev: 'error', fn: (e: Error) => void) => {
        onError = fn;
      },
    },
    fail: (e: Error) => onError(e),
  };
}

test('waitForVite rejects quickly when the child exits early', async () => {
  const { child } = fakeChild(1);
  let slept = 0;
  await assert.rejects(
    waitForVite(child, 'http://x/', {
      fetchFn: () => Promise.resolve({ ok: false }),
      sleepFn: () => {
        slept++;
        return Promise.resolve();
      },
    }),
    /exited early/,
  );
  assert.equal(slept, 0);
});

test('waitForVite gives the could-not-start message on a spawn error', async () => {
  const { child, fail } = fakeChild();
  await assert.rejects(
    waitForVite(child, 'http://x/', {
      fetchFn: () => Promise.resolve({ ok: false }),
      sleepFn: () => {
        fail(new Error('spawn corepack ENOENT'));
        return Promise.resolve();
      },
    }),
    /vite preview could not start: spawn corepack ENOENT/,
  );
});

test('waitForVite resolves when up, and says did not start when tries run out', async () => {
  await waitForVite(fakeChild().child, 'http://x/', {
    fetchFn: () => Promise.resolve({ ok: true }),
  });
  await assert.rejects(
    waitForVite(fakeChild().child, 'http://x/', {
      fetchFn: () => Promise.resolve({ ok: false }),
      sleepFn: () => Promise.resolve(),
      tries: 3,
    }),
    /did not start/,
  );
});

test('quietStop swallows and logs a throwing stopper, and runs a good one', () => {
  const logged: string[] = [];
  let ran = 0;
  quietStop(
    () => {
      throw new Error('EPERM boom');
    },
    (m) => logged.push(m),
  )();
  assert.equal(logged.length, 1);
  assert.match(logged[0]!, /EPERM boom/);
  quietStop(
    () => {
      ran++;
    },
    (m) => logged.push(m),
  )();
  assert.equal(ran, 1);
  assert.equal(logged.length, 1);
});

test('waitForVite survives a second error event on a real EventEmitter', async () => {
  const child = Object.assign(new EventEmitter(), {
    exitCode: null as number | null,
    signalCode: null as string | null,
  });
  const p = waitForVite(child, 'http://x/', {
    fetchFn: () => Promise.resolve({ ok: false }),
    sleepFn: () => Promise.resolve(),
    tries: 3,
  });
  assert.doesNotThrow(() => child.emit('error', new Error('a')));
  assert.doesNotThrow(() => child.emit('error', new Error('b')));
  await assert.rejects(p, /could not start: b/);
});

test('exitCleanup runs every cleanup even when the vite stopper and a handle throw', () => {
  const ran: string[] = [];
  const logged: string[] = [];
  exitCleanup(
    () => {
      throw new Error('vite boom');
    },
    [
      {
        cleanup: () => {
          throw new Error('chrome boom');
        },
      },
      { cleanup: () => ran.push('second') },
    ],
    (m) => logged.push(m),
  );
  assert.deepEqual(ran, ['second']);
  assert.equal(logged.length, 2);
});

test('buildAndServeE2E stops vite and returns null when it never comes up, even if kill throws', async () => {
  const kills: number[] = [];
  const hooks: (() => void)[] = [];
  const r = await buildAndServeE2E('/nowhere', undefined, {
    build: () => 0,
    spawnVite: () => ({ pid: 4242, exitCode: null, signalCode: null }),
    ready: () => Promise.resolve(false),
    kill: (pid) => {
      kills.push(pid);
      throw Object.assign(new Error('EPERM'), { code: 'EPERM' });
    },
    onExit: (fn) => hooks.push(fn),
  });
  assert.equal(r, null);
  assert.deepEqual(kills, [-4242]);
  assert.equal(hooks.length, 1);
  assert.doesNotThrow(() => hooks[0]!());
  assert.deepEqual(kills, [-4242]);
});

test('buildAndServeE2E returns null without spawning when the build fails', async () => {
  let spawned = false;
  const r = await buildAndServeE2E('/nowhere', undefined, {
    build: () => 1,
    spawnVite: () => {
      spawned = true;
      return { exitCode: null, signalCode: null };
    },
  });
  assert.equal(r, null);
  assert.equal(spawned, false);
});

test('CONTINUE_RE matches the Title Continue labels and not other text', () => {
  const re = new RegExp(CONTINUE_RE);
  assert.ok(re.test('Continue'));
  assert.ok(re.test('Continue: Chapter 5, The Goldilocks Zone'));
  assert.ok(!re.test('Continue reading'));
  assert.ok(!re.test('Do not Continue'));
});

test('forceAnswerButton gives the push for the current and field in the question text', () => {
  const q = (c: string, f: string): string =>
    `The current flows ${c}. The magnetic field points ${f}. Which way is the wire pushed?`;
  // F = I x B with right = +x, up = +y, out of the screen = +z.
  assert.equal(forceAnswerButton(q('right', 'up')), '^Out of the screen$');
  assert.equal(forceAnswerButton(q('up', 'right')), '^Into the screen$');
  assert.equal(forceAnswerButton(q('out of the screen', 'right')), '^Up$');
  assert.equal(forceAnswerButton(q('into the screen', 'up')), '^Right$');
  assert.equal(forceAnswerButton(q('up', 'out of the screen')), '^Right$');
  // Parallel, opposite or unreadable: no answer, so the bot presses any button.
  assert.equal(forceAnswerButton(q('up', 'down')), null);
  assert.equal(forceAnswerButton('Something else'), null);
});
