import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const GAME_DIR = join(process.cwd(), 'src', 'game');

function listSources(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listSources(full));
    else if (name.endsWith('.ts') && !name.endsWith('.test.ts')) out.push(full);
  }
  return out;
}

const BUTTON = /createElement\(\s*['"]button['"]/;
const SIZED = /HIT_CSS|\bHIT\b|min-height\s*:\s*(?:4[4-9]|[5-9]\d|\d{3,})px|minHeight\s*=\s*['"`]44px|minHeight\s*=\s*\w*HIT/;

/** Files whose buttons are verified sized another way. Each needs a reason. */
const ALLOWLIST: Record<string, string> = {};

describe('every DOM button has a 44px hit target', () => {
  const files = listSources(GAME_DIR)
    .map((f) => ({ path: relative(process.cwd(), f), text: readFileSync(f, 'utf8') }))
    .filter((f) => BUTTON.test(f.text));

  it('finds the button-making files', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  for (const f of files) {
    if (f.path in ALLOWLIST) continue;
    it(`${f.path} sizes its buttons`, () => {
      expect(SIZED.test(f.text), `${f.path} creates a button with no HIT_CSS or 44px min-height`).toBe(true);
    });
  }

  it('allowlist entries all carry a reason', () => {
    for (const [path, reason] of Object.entries(ALLOWLIST)) expect(reason.length, path).toBeGreaterThan(10);
  });
});
