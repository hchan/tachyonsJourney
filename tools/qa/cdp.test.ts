import assert from 'node:assert/strict';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { parseDevToolsActivePort } from './cdp.ts';
import { launchChrome, resolveChromePath } from './chrome.ts';

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

test('parseDevToolsActivePort reads the first line only', () => {
  assert.equal(parseDevToolsActivePort('41234\n/devtools/browser/abc'), 41234);
  assert.equal(parseDevToolsActivePort('41234'), 41234);
  assert.equal(parseDevToolsActivePort(''), null);
  assert.equal(parseDevToolsActivePort('abc\n123'), null);
  assert.equal(parseDevToolsActivePort('0\n'), null);
  assert.equal(parseDevToolsActivePort('99999\n'), null);
});

test('resolveChromePath prefers flag, then CHROME_PATH', () => {
  assert.equal(resolveChromePath('/a', { CHROME_PATH: '/b' }), '/a');
  assert.equal(resolveChromePath(undefined, { CHROME_PATH: '/b' }), '/b');
});

test('cleanup kills only the spawned PID and removes the profile', async () => {
  const scratch = join(homedir(), '.scratch');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'qa-test-'));
  const fake = join(dir, 'fake-chrome.mjs');
  writeFileSync(
    fake,
    `#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
const a = process.argv.find((x) => x.startsWith('--user-data-dir='));
writeFileSync(a.slice('--user-data-dir='.length) + '/DevToolsActivePort', '40000\\n/devtools/browser/x');
setInterval(() => {}, 1000);
`,
  );
  chmodSync(fake, 0o755);
  const bystander = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], {
    stdio: 'ignore',
  });
  try {
    const h = await launchChrome({ chromePath: fake, outDir: dir });
    assert.equal(h.port, 40000);
    assert.ok(alive(h.pid));
    assert.ok(existsSync(h.profile));
    await h.close();
    for (let i = 0; i < 50 && alive(h.pid); i++) await new Promise((r) => setTimeout(r, 100));
    assert.equal(alive(h.pid), false, 'spawned pid is dead');
    assert.equal(alive(bystander.pid!), true, 'other processes untouched');
    assert.deepEqual(
      readdirSync(dir).filter((f) => f.startsWith('profile-')),
      [],
    );
  } finally {
    bystander.kill('SIGTERM');
    rmSync(dir, { recursive: true, force: true });
  }
});
