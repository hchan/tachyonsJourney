import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const GAME_DIR = __dirname;
const DOC = join(GAME_DIR, '..', '..', 'docs', 'REDUCED-MOTION.md');
const MARKERS = /onReducedMotionChange|onReducedMotionChanged|changedata-reducedMotion/;

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (name.endsWith('.ts') && !/\.(test|spec)\.ts$/.test(name)) out.push(path);
  }
  return out;
}

/** The class that holds the first marker: the last `class X` declared before it. */
function classesReactingToReducedMotion(): { cls: string; file: string }[] {
  const found: { cls: string; file: string }[] = [];
  for (const file of sourceFiles(GAME_DIR)) {
    const text = readFileSync(file, 'utf8');
    const hit = MARKERS.exec(text);
    if (!hit) continue;
    const before = [...text.slice(0, hit.index).matchAll(/\bclass\s+([A-Za-z0-9_]+)/g)];
    // A marker in a module constant sits above its class: fall back to the file's first class.
    const pick = before[before.length - 1] ?? /\bclass\s+([A-Za-z0-9_]+)/.exec(text);
    if (pick?.[1]) found.push({ cls: pick[1], file });
  }
  return found;
}

describe('docs/REDUCED-MOTION.md', () => {
  const doc = readFileSync(DOC, 'utf8');
  const classes = classesReactingToReducedMotion();

  it('finds the known reacting classes (the scan itself works)', () => {
    expect(classes.length).toBeGreaterThanOrEqual(10);
    expect(classes.map((c) => c.cls)).toContain('StoryScene');
  });

  it.each(classes.map((c) => [c.cls, c.file] as const))('names %s (%s)', (cls) => {
    expect(doc).toContain(cls);
  });

  it('says in the StoryScene row that the star twinkle stops', () => {
    const row = doc.split('\n').find((l) => /^\| StoryScene /.test(l));
    expect(row).toBeDefined();
    expect(row).toMatch(/twinkle/i);
  });

  it('has a table row for the scenes added by T-0785 to T-0787', () => {
    for (const cls of [
      'BigBangScene',
      'TitleScene',
      'EndingScene',
      'StarKitchenGame',
      'Hydrogen',
    ]) {
      expect(doc).toMatch(new RegExp(`^\\| ${cls} `, 'm'));
    }
  });
});
