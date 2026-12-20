import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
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
  /\b(?:fill|stroke)Text\b/,
];

const SRC_DIR = join(__dirname, '..');

/** Allowlist: path relative to src/ (e.g. `game/x.ts`) -> reason it may use canvas text. Every entry needs a reason. */
const ALLOWLIST: Readonly<Record<string, string>> = {};

/** Scans the whole source (not line by line) so a call split across lines is still found. */
export function findCanvasText(source: string): string[] {
  const hits: string[] = [];
  for (const p of PATTERNS) {
    for (const m of source.matchAll(new RegExp(p.source, 'g'))) {
      const line = source.slice(0, m.index).split('\n').length;
      hits.push(`${line}: ${m[0].replace(/\s+/g, ' ').trim()}`);
    }
  }
  return hits.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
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

  it('flags 2D canvas text drawing (fillText, strokeText)', () => {
    expect(findCanvasText('ctx.fillText("a",0,0)')).toHaveLength(1);
    expect(findCanvasText('ctx.strokeText("a",0,0)')).toHaveLength(1);
    expect(findCanvasText('ctx\n  .fillText\n("a",0,0)')).toHaveLength(1);
    expect(findCanvasText('ctx.fillRect(0,0,1,1)')).toHaveLength(0);
  });

  it('flags a call split across lines, with the right line number', () => {
    expect(findCanvasText('const a = 1;\nthis.add\n  .text(0, 0, "hi");')).toHaveLength(1);
    expect(findCanvasText('x\nscene.add\n.bitmapText(0,0,"f","x")')[0]).toMatch(/^2:/);
    expect(findCanvasText('Phaser.GameObjects\n  .Text')).toHaveLength(1);
  });

  it('every allowlist key names an existing file under src/', () => {
    for (const file of Object.keys(ALLOWLIST)) {
      expect(existsSync(join(SRC_DIR, file)), file).toBe(true);
    }
  });

  it('every allowlist entry has a reason', () => {
    for (const [file, reason] of Object.entries(ALLOWLIST)) {
      expect(reason.trim().length, file).toBeGreaterThan(0);
    }
  });

  it('src/game and src/three draw no canvas text', () => {
    const files = [
      ...walk(join(SRC_DIR, 'game'), []),
      ...walk(join(SRC_DIR, 'three'), []),
      join(SRC_DIR, 'main.ts'),
    ];
    expect(files.length).toBeGreaterThan(10);
    expect(files).toContain(join(SRC_DIR, 'main.ts'));
    const offenders: string[] = [];
    for (const f of files) {
      const rel = relative(SRC_DIR, f);
      if (rel in ALLOWLIST) continue;
      for (const h of findCanvasText(readFileSync(f, 'utf8'))) offenders.push(`${rel}:${h}`);
    }
    expect(offenders).toEqual([]);
  });
});
