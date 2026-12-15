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

  it('the real repo is clean', () => {
    const r = spawnSync(process.execPath, [script], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  });
});
