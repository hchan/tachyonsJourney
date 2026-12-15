import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { newSave } from '../core/contracts';
import { SAVE_KEY, UNREADABLE_KEY, sanitiseSettings } from '../core/save';
import { SAVE_VERSION } from '../story/types';

const DOC = readFileSync(join(__dirname, '..', '..', 'docs', 'SAVE-FORMAT.md'), 'utf8');

/** First-column names of the Fields table. */
function fieldRows(): string[] {
  const section = DOC.split('## Fields')[1]?.split('\n## ')[0] ?? '';
  return [...section.matchAll(/^\|\s*`([A-Za-z]+)`\s*\|/gm)].map((m) => m[1] ?? '');
}

/** Backticked names in the sentence that starts "`settings` holds". */
function settingsNames(): string[] {
  const sentence = /`settings` holds (.*?)\. Defaults are/s.exec(DOC)?.[1] ?? '';
  const names = [...sentence.matchAll(/`([A-Za-z]+)`/g)].map((m) => m[1] ?? '');
  // Drop the textSize option values, which are also backticked.
  return names.filter((n) => !['normal', 'large', 'huge', 'max'].includes(n));
}

describe('docs/SAVE-FORMAT.md matches save.ts', () => {
  it('Fields table rows equal the keys of newSave()', () => {
    expect([...fieldRows()].sort()).toEqual(Object.keys(newSave()).sort());
  });

  it('SAVE_VERSION, SAVE_KEY and UNREADABLE_KEY match the doc', () => {
    expect(DOC).toContain(`\`SAVE_VERSION\` is \`${SAVE_VERSION}\``);
    expect(DOC).toContain(`Key: \`${SAVE_KEY}\` (\`SAVE_KEY\`)`);
    expect(DOC).toContain(`\`${UNREADABLE_KEY}\` (\`UNREADABLE_KEY\`)`);
    expect(DOC).toContain(`## Fields (version ${SAVE_VERSION})`);
  });

  it('settings names equal the keys of sanitiseSettings({})', () => {
    expect([...settingsNames()].sort()).toEqual(Object.keys(sanitiseSettings({})).sort());
  });
});
