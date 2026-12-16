import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('cli.ts still runs when launched through a symlink (T-1385)', () => {
  // No verb prints usage and exits 99 before any config is read or transport made.
  const base = join(homedir(), '.scratch');
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, 'gpu-cli-link-'));
  try {
    const link = join(dir, 'cli.ts');
    symlinkSync(join(import.meta.dirname, 'cli.ts'), link);
    const r = spawnSync(process.execPath, [link], {
      encoding: 'utf8',
      env: { PATH: process.env['PATH'] ?? '' },
    });
    assert.equal(r.status, 99);
    assert.match(r.stdout, /usage: cli\.ts/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
