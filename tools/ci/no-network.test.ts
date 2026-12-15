import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'no-network.ts');
const base = join(homedir(), '.scratch');
let tmp = '';

before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'no-network-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

// Fixtures are built at runtime so this file itself never contains a flagged pattern on one line.
function run(files: Record<string, string>) {
  const d = mkdtempSync(join(tmp, 'c-'));
  for (const [name, text] of Object.entries(files)) {
    const p = join(d, name);
    mkdirSync(join(p, '..'), { recursive: true });
    writeFileSync(p, text);
  }
  return spawnSync(process.execPath, [script, d], { encoding: 'utf8' });
}

const call = (name: string) => `${name}${'('}'x')`;

describe('no-network', () => {
  it('passes a clean tree and the SVG namespace', () => {
    const r = run({
      'src/a.ts': `const ns = 'http${'://'}www.w3.org/2000/svg';\n`,
      'index.html': '<html></html>\n',
      'dist/assets/x.js': 'XMLHttpRequest; fetch(1)\n',
    });
    assert.equal(r.status, 0, r.stderr);
  });

  it('flags API names in src with file:line rule', () => {
    const r = run({ 'src/a.ts': `\n${call('fetch')};\n` });
    assert.equal(r.status, 1);
    assert.equal(r.stderr.trim(), 'src/a.ts:2 fetch');
  });

  for (const [name, text] of [
    ['XMLHttpRequest', 'new XMLHttpRequest()'],
    ['WebSocket', `new ${'WebSocket'}('x')`],
    ['EventSource', `new ${'EventSource'}('x')`],
    ['sendBeacon', 'navigator.sendBeacon(u)'],
    ['RTCPeerConnection', `new ${'RTCPeerConnection'}()`],
    ['WebTransport', `new ${'WebTransport'}('x')`],
    ['serviceWorker.register', `navigator.serviceWorker.${'register'}('s.js')`],
    ['importScripts', `${'importScripts'}('x.js')`],
    ['window.open', `window.${'open'}('x')`],
  ] as const) {
    it(`flags ${name}`, () => {
      const r = run({ 'src/b.ts': `${text};\n` });
      assert.equal(r.status, 1);
      assert.equal(r.stderr.trim(), `src/b.ts:1 ${name}`);
    });
  }

  it('does not flag a local interface named EventSource', () => {
    assert.equal(run({ 'src/c.ts': 'interface EventSource { on(): void }\n' }).status, 0);
  });

  it('flags an external URL in index.html and in dist', () => {
    const r = run({
      'index.html': `<script src="https${'://'}cdn.example.com/a.js"></script>\n`,
      'dist/assets/x.js': `var u = "http${'://'}evil.example/t";\n`,
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /index\.html:1 external-url/);
    assert.match(r.stderr, /dist\/assets\/x\.js:1 external-url/);
  });

  it('ignores line and block comments in src, but still flags code after them', () => {
    const r = run({
      'src/c.ts': [
        '// never call sendBeacon or fetch' + '(x) or visit http' + '://evil.example',
        '/* window.' + 'open' + "('x') and new " + 'WebSocket' + ' */',
        '/**',
        ' * multi-line XMLHttpRequest' + ' mention',
        ' */',
        `const u = 'http${'://'}ok.example'; ${call('fetch')};`,
        '',
      ].join('\n'),
    });
    assert.equal(r.status, 1);
    assert.equal(r.stderr.trim(), 'src/c.ts:6 fetch\nsrc/c.ts:6 external-url');
  });

  it('does not treat // inside a string as a comment', () => {
    const r = run({ 'src/d.ts': `const a = "x"; const u = 'http${'://'}evil.example/p'; // note\n` });
    assert.equal(r.status, 1);
    assert.equal(r.stderr.trim(), 'src/d.ts:1 external-url');
  });

  it('scans test files too (no exemption)', () => {
    const r = run({ 'src/e.test.ts': `${call('fetch')};\n` });
    assert.equal(r.status, 1);
    assert.equal(r.stderr.trim(), 'src/e.test.ts:1 fetch');
  });

  it('flags wss and ws URLs', () => {
    const r = run({ 'src/f.ts': `const a = 'wss${'://'}h.example/s';\nconst b = 'ws${'://'}h.example';\n` });
    assert.equal(r.status, 1);
    assert.equal(r.stderr.trim(), 'src/f.ts:1 external-url\nsrc/f.ts:2 external-url');
  });

  it('flags protocol-relative URLs in src, html and dist', () => {
    const r = run({
      'src/g.ts': `const u = '${'//'}cdn.example.com/a.js';\n`,
      'index.html': `<script src="${'//'}cdn.example.com/a.js"></script>\n`,
      'dist/assets/x.js': `var u = "${'//'}evil.example/t";\n`,
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /src\/g\.ts:1 external-url/);
    assert.match(r.stderr, /index\.html:1 external-url/);
    assert.match(r.stderr, /dist\/assets\/x\.js:1 external-url/);
  });

  it('does not flag a path-like string or a comment-only // URL', () => {
    const r = run({ 'src/h.ts': "const p = 'a//b'; const q = '/assets/x.png';\n" });
    assert.equal(r.status, 0, r.stderr);
  });

  for (const text of [
    `globalThis.${'open'}('x')`,
    `self.${'open'}('x')`,
    `top.${'open'}('x')`,
    `window['${'open'}']('x')`,
    `const { ${'open'} } = window`,
  ]) {
    it(`flags open on the global: ${text}`, () => {
      const r = run({ 'src/i.ts': `${text};\n` });
      assert.equal(r.status, 1);
      assert.equal(r.stderr.trim(), 'src/i.ts:1 window.open');
    });
  }

  it('scans dist .mjs files for external URLs', () => {
    const r = run({ 'dist/assets/m.mjs': `var u = "http${'://'}evil.example/t";\n` });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /dist\/assets\/m\.mjs:1 external-url/);
  });

  it('the real repo is clean', () => {
    const r = spawnSync(process.execPath, [script], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  });
});
