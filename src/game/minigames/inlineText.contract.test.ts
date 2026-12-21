import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Story text lives in data (src/story/miniGameLines.ts), not in scene code. A `say(` or
 * `textContent =` whose argument is a string literal starting with a capital letter is an inline
 * sentence. PENDING names the games T-1713 still has to move; T-1713 empties it.
 */
const HERE = dirname(fileURLToPath(import.meta.url));

const PENDING: readonly string[] = [
  'platformer/PlatformerGame.ts',
  'force/ForceGame.ts',
  'timing/TimingRingGame.ts',
  'barcode/StarBarcodeGame.ts',
  'string/StringGame.ts',
  'redshift/RedshiftGame.ts',
];

function gameFiles(): string[] {
  const out: string[] = [];
  for (const d of readdirSync(HERE, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of readdirSync(join(HERE, d.name))) {
      if (f.endsWith('Game.ts')) out.push(`${d.name}/${f}`);
    }
  }
  return out.sort();
}

const INLINE = /(?:\bsay\(|\btextContent\s*=)\s*(['"`])[A-Z]/g;

function offenders(rel: string): string[] {
  const src = readFileSync(join(HERE, rel), 'utf8');
  return [...src.matchAll(INLINE)].map((m) => {
    const line = src.slice(0, m.index).split('\n').length;
    return `${rel}:${line}`;
  });
}

describe('mini-game sentences live in data', () => {
  it('PENDING names only files that exist', () => {
    for (const rel of PENDING) expect(existsSync(join(HERE, rel)), rel).toBe(true);
  });

  it('no inline capitalised sentence in say( or textContent = outside PENDING', () => {
    const bad = gameFiles()
      .filter((rel) => !PENDING.includes(rel))
      .flatMap(offenders);
    expect(bad).toEqual([]);
  });
});
