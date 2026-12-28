import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Design space guard (T-2054): the world is always 1280x720, but renderScale.ts makes the buffer
 * 1280k x 720k, so a width or height read from the scene's `scale` is wrong when k is above 1.
 * Place things with DESIGN_WIDTH and DESIGN_HEIGHT from core/design instead. Listening to the
 * scale manager, or passing it on, is fine.
 *
 * A read of the size on screen that places nothing can be listed in ALLOWED (T-2068).
 */

const GAME = join(process.cwd(), 'src/game');
const EXCEPT = new Set(['renderScale.ts']);
/**
 * Reads that are right, by file and exact text, one of each.
 * DodgeGame's rimWidth() reads the size on screen only to keep a rim line thick enough to see;
 * it places nothing, and the size in the world would not say how thin the line looks.
 */
const DODGE = 'minigames/dodge/DodgeGame.ts';
const ALLOWED_READ = 'this.game.scale.displaySize?.width';
const ALLOWED: Record<string, string> = { [DODGE]: ALLOWED_READ };

const SIZE = '(?:width|height|gameSize|baseSize|displaySize|parentSize|canvasBounds)';
/** `scale`, `this.scale`, `this.game.scale`, `scene['scale']`, with or without a cast. */
const SCALE = String.raw`(?:\bscale\b|\[\s*['"]scale['"]\s*\])`;
const CAST = String.raw`(?:\s+as\s+(?:\{[^{}]*\}|[\w.]+)(?:\s*\|\s*undefined)?\s*\))?`;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith('.ts') && !p.endsWith('.test.ts')) out.push(p);
  }
  return out;
}

/** Comments out, strings kept (a `//` inside one is not a comment). */
function code(text: string): string {
  return text.replace(
    /('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (_all, kept: string | undefined) => kept ?? ' ',
  );
}

/** Every read of a size from a scale manager in one source text. */
export function scaleSizeReads(text: string): string[] {
  const src = code(text);
  const names = [SCALE];
  // Aliases: `const size = this.scale as {...}`, `const s = this.game.scale;`, `{ scale: s } = this`.
  const alias = new RegExp(
    String.raw`\b(\w+)\s*(?::[^=;(){}]+)?=(?![=>])\s*\(?\s*(?:[\w$]+\s*[?!]?\.\s*)*scale\b(?=\s*(?:[;,)]|as\b|\?\?|\|\|))`,
    'g',
  );
  const renamed = /\{[^{}=]*\bscale\s*:\s*(\w+)[^{}=]*\}\s*=/g;
  for (const re of [alias, renamed]) {
    for (const m of src.matchAll(re)) names.push(String.raw`\b${m[1]}\b`);
  }
  const hits: string[] = [];
  for (const name of new Set(names)) {
    // `.width` or `['width']`, each also after `?.`.
    const read = String.raw`(?:\??\.\s*${SIZE}\b|(?:\?\.)?\s*\[\s*['"\x60]${SIZE}['"\x60]\s*\])`;
    const member = new RegExp(`${name}${CAST}\\s*!?\\s*${read}`, 'g');
    const destructured = new RegExp(
      `\\{[^{}=]*\\b${SIZE}\\b[^{}=]*\\}\\s*=\\s*(?:[\\w$]+\\s*[?!]?\\.\\s*)*${name}`,
      'g',
    );
    for (const re of [member, destructured]) {
      for (const m of src.matchAll(re)) hits.push(m[0].replace(/\s+/g, ' '));
    }
  }
  return hits;
}

/** The size reads in one file that are not allowed, and an allowed one that has gone. */
export function badReads(rel: string, text: string): string[] {
  const allowed = ALLOWED[rel];
  if (allowed === undefined) return scaleSizeReads(text);
  const src = code(text);
  if (!src.includes(allowed)) return [...scaleSizeReads(src), `stale exception: ${allowed}`];
  // Only the first: a second read of the same text is still a hit.
  return scaleSizeReads(src.replace(allowed, '0'));
}

describe('design space guard', () => {
  it.each([
    'const { width, height } = this.scale;',
    'const x = this.scale.width / 2;',
    'const x = this.scale?.height;',
    'const x = scene.scale\n  .width;',
    'const x = this.game.scale.gameSize.width;',
    "const x = scene['scale'].width;",
    "const x = this.scale['width'];",
    'const x = this.scale?.["height"];',
    "const x = scene['scale']['gameSize'].width;",
    'const size = this.scale as { width?: number } | undefined;\nconst x = size?.width;',
    'const x = (this.scale as { width: number }).width;',
    'const s = this.game.scale;\nconst { height } = s;',
    'const { scale: s } = this;\nconst x = s.displaySize;',
  ])('flags %j (self check)', (text) => {
    expect(scaleSizeReads(text)).not.toEqual([]);
  });

  it.each([
    "this.game.scale.on('resize', later);",
    "const scale = this.game.scale;\nscale.off('resize', later);",
    'createStageFrame(document, this.game.canvas, this.game.scale, window);',
    'const { width, height } = box;\nconst scale = uiScale.width;',
    'mesh.scale.set(width, height, 1); const w = mesh.scale.x * width;',
    '// this.scale.width is the buffer size',
  ])('allows %j (self check)', (text) => {
    expect(scaleSizeReads(text)).toEqual([]);
  });

  const rim = `const shown = ${ALLOWED_READ} || 960;`;

  it('allows the one rim read in DodgeGame (self check)', () => {
    expect(badReads(DODGE, rim)).toEqual([]);
  });

  it.each([
    ['a second read of the same text', DODGE, `${rim}\nconst x = ${ALLOWED_READ};`],
    ['another size read beside it', DODGE, `${rim}\nconst x = this.scale.width;`],
    ['a different size', DODGE, `${rim}\nconst y = this.game.scale.displaySize?.height;`],
    ['a different size instead', DODGE, 'const y = this.game.scale.displaySize?.height;'],
    ['the same read in another file', 'scenes/TitleScene.ts', rim],
    ['a stale exception', DODGE, 'const shown = 960;'],
    ['a read only left in a comment', DODGE, `// ${rim}`],
  ])('fails on %s (self check)', (_name, rel, text) => {
    expect(badReads(rel, text)).not.toEqual([]);
  });

  it('no file in src/game reads a width or height from the scale manager', () => {
    const files = walk(GAME).map((f) => f.slice(GAME.length + 1));
    expect(files).toContain('scenes/TitleScene.ts');
    // An exception for a file that has gone is stale too.
    expect(files).toEqual(expect.arrayContaining(Object.keys(ALLOWED)));
    const bad: string[] = [];
    for (const rel of files) {
      if (EXCEPT.has(rel)) continue;
      for (const hit of badReads(rel, readFileSync(join(GAME, rel), 'utf8')))
        bad.push(`${rel}: ${hit}`);
    }
    expect(bad).toEqual([]);
  });
});
