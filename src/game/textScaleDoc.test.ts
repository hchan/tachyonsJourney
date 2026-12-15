import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TEXT_SCALE } from '../core/save';

const read = (name: string): string => readFileSync(resolve(__dirname, '../../docs', name), 'utf8');

const percents = Object.values(TEXT_SCALE).map((f) => Math.round(f * 100));
const factors = Object.values(TEXT_SCALE);

const list = (xs: readonly (number | string)[], last: string, unit: string): string =>
  `${xs.slice(0, -1).join(`${unit}, `)}${unit} ${last} ${xs[xs.length - 1]}${unit}`;

// The exact percentage phrase each doc uses for the root font-size.
const PHRASES: Readonly<Record<string, string>> = {
  'UI-SCALE.md': list(percents, 'or', '%'),
  'ACCESSIBILITY.md': list(percents, 'or', '%'),
  'PLAYER-SHELL.md': `${percents.join('%, ')}%`,
};

describe('text-size scale docs', () => {
  for (const [name, phrase] of Object.entries(PHRASES)) {
    it(`${name} names every TEXT_SCALE percentage exactly, and its home`, () => {
      const text = read(name);
      expect(text).toContain(phrase);
      for (const p of percents) expect(text, `${p}%`).toMatch(new RegExp(`(?<!\\d)${p} ?%`));
      expect(text).toContain('src/core/save.ts');
    });
  }

  it('UI-SCALE.md lists the factors', () => {
    const head = factors.slice(0, -1).join(', ');
    expect(read('UI-SCALE.md')).toContain(`${head} and ${factors[factors.length - 1]}`);
  });
});
