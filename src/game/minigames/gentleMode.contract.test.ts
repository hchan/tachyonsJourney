import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SceneKey } from '../scenes/keys';
import { MINIGAME_SCENES } from '../scenes/minigameMap';

/**
 * Source-level contract for "Try it easier" (T-1561). The button sets `difficulty: 'gentle'` in the
 * scene's init, so a scene that never reads `difficulty` from its init ignores the button (ForceGame
 * did, T-1556). Every scene class in MINIGAME_SCENES must read `init.difficulty` (or
 * `miniInit.difficulty`) in its own source, or be in EXEMPT with a one-line reason.
 */

/** Scene class name to the reason it need not read `difficulty`. Keep this EMPTY. */
export const EXEMPT: Readonly<Record<string, string>> = {};

const LAZY = readFileSync(new URL('../scenes/lazyScenes.ts', import.meta.url), 'utf8');

/** Scene key to [class name, source path], read from the lazy loaders in lazyScenes.ts. */
export function keySources(lazySource: string): Record<string, [string, string]> {
  const out: Record<string, [string, string]> = {};
  const re = /\[SceneKey\.(\w+)\]:\s*async \(\) =>\s*\(await import\('([^']+)'\)\)\.(\w+)/g;
  for (const m of lazySource.matchAll(re)) {
    const key = (SceneKey as Record<string, string>)[m[1] as string];
    if (key !== undefined) out[key] = [m[3] as string, m[2] as string];
  }
  return out;
}

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/** True when the code (comments stripped) reads `difficulty` off an init object. */
export function readsDifficulty(source: string): boolean {
  return /[iI]nit\.difficulty\b/.test(stripComments(source));
}

describe('every mini-game honours Try it easier', () => {
  it('the checker fails a planted scene that ignores difficulty', () => {
    const planted = `class P extends MiniGameScene {\n  // difficulty is gentle here\n  build() { const n = 5; }\n}`;
    expect(readsDifficulty(planted)).toBe(false);
  });

  it('the checker passes scenes that read difficulty from init', () => {
    expect(readsDifficulty('const g = this.miniInit.difficulty === "gentle";')).toBe(true);
    expect(readsDifficulty('this.state = newFusion(init.difficulty);')).toBe(true);
  });

  it('a mention in a comment does not count', () => {
    expect(readsDifficulty('// uses miniInit.difficulty\nconst a = 1;')).toBe(false);
  });

  const sources = keySources(LAZY);
  const classes = [...new Set(Object.values(MINIGAME_SCENES))];
  it('maps something to check', () => expect(classes.length).toBeGreaterThan(0));

  for (const [id, key] of Object.entries(MINIGAME_SCENES)) {
    it(`${id} (${key}) reads difficulty or is exempt`, () => {
      const entry = sources[key];
      expect(entry, `no loader source for ${key}`).toBeDefined();
      const [cls, path] = entry as [string, string];
      if (EXEMPT[cls] !== undefined) {
        expect(EXEMPT[cls]?.length).toBeGreaterThan(0);
        return;
      }
      const src = readFileSync(new URL(`../scenes/${path}.ts`, import.meta.url), 'utf8');
      expect(readsDifficulty(src), `${cls} never reads init.difficulty`).toBe(true);
    });
  }

  it('every exemption names a scene that exists', () => {
    for (const cls of Object.keys(EXEMPT)) expect(Object.values(sources).map(([c]) => c)).toContain(cls);
  });
});
