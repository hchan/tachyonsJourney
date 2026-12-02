import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BACKDROP_IDS } from './backdrops';

const doc = readFileSync(new URL('../../../docs/THREE-BRIDGE.md', import.meta.url), 'utf8');

describe('docs/THREE-BRIDGE.md', () => {
  it.each([...BACKDROP_IDS])('lists backdrop %s', (id) => {
    expect(doc).toContain(`\`${id}\``);
  });

  it('mentions endingBackdrops', () => {
    expect(doc).toContain('endingBackdrops');
  });

  it('does not call ChapterStage planned', () => {
    const stale = doc
      .split('\n')
      .filter((l) => l.includes('ChapterStage') && l.includes('(planned)'));
    expect(stale).toEqual([]);
  });
});
