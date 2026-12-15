import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * T-1216: readable text is DOM text, never canvas text. Statically scan non-test files under
 * src/game and src/three for Phaser text game objects.
 */

const PATTERNS: readonly RegExp[] = [
  /\badd\s*\.\s*text\s*\(/,
  /\badd\s*\.\s*bitmapText\s*\(/,
  /\bmake\s*\.\s*text\s*\(/,
  /\bmake\s*\.\s*bitmapText\s*\(/,
  /\bGameObjects\s*\.\s*(Bitmap)?Text\b/,
];

/** Allowlist: repo-relative path -> reason it may use canvas text. Every entry needs a reason. */
const ALLOWLIST: Readonly<Record<string, string>> = {};

export function findCanvasText(source: string): string[] {
  const hits: string[] = [];
  source.split('\n').forEach((line, i) => {
    if (PATTERNS.some((p) => p.test(line))) hits.push(`${i + 1}: ${line.trim()}`);
  });
  return hits;
}

function walk(dir: string, out: string[]): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.ts') && !p.endsWith('.test.ts')) out.push(p);
  }
  return out;
}

describe('no canvas text (T-1216)', () => {
  it('flags every banned form in a sample', () => {
    expect(findCanvasText('this.add.text(0, 0, "hi")')).toHaveLength(1);
    expect(findCanvasText('scene.add.bitmapText(0,0,"f","x")')).toHaveLength(1);
    expect(findCanvasText('this.make.text({})')).toHaveLength(1);
    expect(findCanvasText('let t: Phaser.GameObjects.Text;')).toHaveLength(1);
    expect(findCanvasText('this.add.circle(0, 0, 3)')).toHaveLength(0);
  });

  it('every allowlist entry has a reason', () => {
    for (const [file, reason] of Object.entries(ALLOWLIST)) {
      expect(reason.trim().length, file).toBeGreaterThan(0);
    }
  });

  it('src/game and src/three draw no canvas text', () => {
    const root = join(__dirname, '..', '..');
    const files = [...walk(join(root, 'src/game'), []), ...walk(join(root, 'src/three'), [])];
    expect(files.length).toBeGreaterThan(10);
    const offenders: string[] = [];
    for (const f of files) {
      const rel = relative(root, f);
      if (rel in ALLOWLIST) continue;
      for (const h of findCanvasText(readFileSync(f, 'utf8'))) offenders.push(`${rel}:${h}`);
    }
    expect(offenders).toEqual([]);
  });
});
