import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { HOOK } from './probes/glCount.ts';

// T-1385: no symlink-launch test for probes/glCount.ts. Its main() has no usage or bad-arg
// exit: it builds an E2E bundle and starts Chrome at once, which a test must not do.
interface Snap {
  index: number;
  owner: string;
  lost: boolean;
  live: Record<string, number>;
  made: Record<string, number>;
}

function makeProto(): Record<string, unknown> {
  const proto: Record<string, unknown> = {};
  for (const k of ['Program', 'Shader', 'Buffer', 'Texture']) {
    proto['create' + k] = () => ({});
    proto['delete' + k] = () => undefined;
  }
  proto['isContextLost'] = () => false;
  return proto;
}

function run() {
  class Ctx1 {}
  class Ctx2 {}
  Object.assign(Ctx1.prototype, makeProto());
  Object.assign(Ctx2.prototype, makeProto());
  const win: Record<string, unknown> = {};
  const sandbox = { window: win, WebGLRenderingContext: Ctx1, WebGL2RenderingContext: Ctx2 };
  vm.runInNewContext(HOOK, sandbox);
  const mk = (proto: object, canvas: unknown) => {
    const c = Object.create(proto) as Record<string, unknown>;
    c['canvas'] = canvas;
    return c as Record<string, (...a: unknown[]) => unknown>;
  };
  const a = mk(Ctx1.prototype, { parentElement: { id: 'three', className: '', tagName: 'DIV' } });
  const b = mk(Ctx2.prototype, { parentElement: null });
  const snap = (): Snap[] =>
    JSON.parse(JSON.stringify((win['__glSnap'] as () => Snap[])())) as Snap[];
  return { a, b, snap };
}

test('live is made minus freed, per kind', () => {
  const { a, snap } = run();
  const p1 = a['createProgram']!();
  a['createProgram']!();
  a['createBuffer']!();
  a['deleteProgram']!(p1);
  const [row] = snap();
  assert.deepEqual(row?.made, { Program: 2, Buffer: 1 });
  assert.deepEqual(row?.live, { Program: 1, Buffer: 1 });
});

test('contexts are tracked separately and owner comes from the parent', () => {
  const { a, b, snap } = run();
  a['createShader']!();
  b['createTexture']!();
  const rows = snap();
  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.owner, 'three');
  assert.equal(rows[1]?.owner, 'detached');
  assert.deepEqual(rows[1]?.live, { Texture: 1 });
});

test('deleting a null object is not counted', () => {
  const { a, snap } = run();
  a['createBuffer']!();
  a['deleteBuffer']!(null);
  assert.deepEqual(snap()[0]?.live, { Buffer: 1 });
});
