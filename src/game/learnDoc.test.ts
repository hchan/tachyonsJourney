import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MIN_RECAP_CHAPTERS } from '../core/recapQuiz';

const DOC = new URL('../../docs/LEARN.md', import.meta.url);
const SOURCE = new URL('./ui/ExplorePanel.ts', import.meta.url);
const NOTES = new URL('../../docs/SCIENCE-NOTES.md', import.meta.url);

const LABELS = ['The cosmic calendar', 'How do we know?', 'Word book', 'Chapter recap quiz'];
const FAIL_LINE = 'Could not open that. Please try again.';
const PANELS = [
  'CosmicCalendarPanel.ts',
  'DiscoveriesPanel.ts',
  'WordBookPanel.ts',
  'RecapQuizPanel.ts',
];
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];

function checkLearnDoc(doc: string, source: string, notes: string): string[] {
  const problems: string[] = [];
  for (const label of LABELS) {
    if (!source.includes(`'${label}'`)) problems.push(`source lacks label ${label}`);
    if (!doc.includes(`| ${label}`)) problems.push(`doc lacks button row ${label}`);
  }
  if (!source.includes(`'${FAIL_LINE}'`)) problems.push('source lacks failure line');
  if (!doc.includes(`"${FAIL_LINE}"`)) problems.push('doc lacks failure line');
  const words = `${NUMBER_WORDS[MIN_RECAP_CHAPTERS] ?? String(MIN_RECAP_CHAPTERS)} chapters`;
  if (!doc.includes(`${words} (\`MIN_RECAP_CHAPTERS\`)`)) problems.push(`doc lacks ${words}`);
  for (const p of PANELS) {
    if (!doc.includes(`\`${p}\``)) problems.push(`doc does not name ${p}`);
    if (!existsSync(new URL(`./ui/${p}`, import.meta.url))) problems.push(`missing file ${p}`);
  }
  for (const id of ['SN-041', 'SN-042']) {
    if (!doc.includes(id)) problems.push(`doc lacks ${id}`);
    if (!new RegExp(`^\\| ${id} \\|`, 'm').test(notes)) problems.push(`no ${id} row`);
  }
  return problems;
}

describe('docs/LEARN.md', () => {
  const doc = readFileSync(DOC, 'utf8');
  const source = readFileSync(SOURCE, 'utf8');
  const notes = readFileSync(NOTES, 'utf8');
  it('matches ExplorePanel, the recap minimum, the panel files and the science notes', () => {
    expect(checkLearnDoc(doc, source, notes)).toEqual([]);
  });
  it('detects drift', () => {
    expect(checkLearnDoc(doc.replace('Word book  ', 'Words      '), source, notes)).not.toEqual([]);
    expect(
      checkLearnDoc(doc.replaceAll('two chapters', 'three chapters'), source, notes),
    ).not.toEqual([]);
    expect(checkLearnDoc(doc, source.replace(FAIL_LINE, 'Oops'), notes)).not.toEqual([]);
    expect(checkLearnDoc(doc, source, notes.replace('| SN-042 |', '| SN-0 |'))).not.toEqual([]);
  });
});
