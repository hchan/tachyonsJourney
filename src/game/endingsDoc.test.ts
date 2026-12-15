import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FATE_QUESTIONS } from '../story/endingChoices';
import { ENDINGS } from '../story/endings';
import { ENDING_IDS } from '../story/types';

const DOC = new URL('../../docs/ENDINGS.md', import.meta.url);

/** Table rows (cells trimmed) under the first heading line that starts with `heading`. */
function rows(doc: string, heading: string): string[][] {
  const lines = doc.split('\n');
  const start = lines.findIndex((l) => l.startsWith(heading));
  expect(start, `heading ${heading}`).toBeGreaterThanOrEqual(0);
  const out: string[][] = [];
  for (const l of lines.slice(start + 1)) {
    if (l.startsWith('## ')) break;
    if (!l.startsWith('|')) continue;
    const cells = l.slice(1, -1).split('|').map((c) => c.trim());
    if (cells.every((c) => /^-+$/.test(c))) continue;
    out.push(cells);
  }
  return out.slice(1); // drop the header row
}

function checkEndingsDoc(doc: string): string[] {
  const problems: string[] = [];

  const endingRows = rows(doc, '## The five endings');
  for (const id of ENDING_IDS) {
    const row = endingRows.find((r) => r[0] === `\`${id}\``);
    if (!row) problems.push(`ending table is missing ${id}`);
    else if (row[1] !== ENDINGS[id].title) {
      problems.push(`ending ${id}: doc says "${row[1]}", data says "${ENDINGS[id].title}"`);
    }
  }
  if (endingRows.length !== ENDING_IDS.length) {
    problems.push(`ending table has ${endingRows.length} rows, expected ${ENDING_IDS.length}`);
  }

  const answerRows = rows(doc, '## The two questions');
  const options = Object.values(FATE_QUESTIONS).flatMap((q) => q.options);
  if (answerRows.length !== options.length) {
    problems.push(`answer table has ${answerRows.length} rows, expected ${options.length}`);
  }
  for (const o of options) {
    const row = answerRows.find((r) => r[1] === o.label);
    if (!row) {
      problems.push(`answer table is missing "${o.label}"`);
      continue;
    }
    const leads = row[2] ?? '';
    if (o.outcome.kind === 'ending') {
      if (leads !== ENDINGS[o.outcome.ending].title) {
        problems.push(`answer "${o.label}": doc leads to "${leads}", data to "${ENDINGS[o.outcome.ending].title}"`);
      }
    } else if (o.outcome.kind === 'question') {
      if (leads !== `question ${o.outcome.question}`) {
        problems.push(`answer "${o.label}": doc leads to "${leads}", data to question ${o.outcome.question}`);
      }
    } else if (!leads.toLowerCase().includes(ENDINGS['phase-transition'].title.toLowerCase())) {
      problems.push(`answer "${o.label}": doc leads to "${leads}", expected the Phase Transition`);
    }
  }
  return problems;
}

describe('docs/ENDINGS.md matches the ending data', () => {
  const doc = readFileSync(DOC, 'utf8');

  it('has no drift today', () => {
    expect(checkEndingsDoc(doc)).toEqual([]);
  });

  it('reports a renamed ending title', () => {
    const bad = doc.replace('The Big Freeze         |', 'The Big Chill          |');
    expect(bad).not.toBe(doc);
    expect(checkEndingsDoc(bad).length).toBeGreaterThan(0);
  });

  it('reports a changed answer target', () => {
    const bad = doc.replace('| Grows stronger                                           | The Big Rip', '| Grows stronger                                           | The Big Crunch');
    expect(bad).not.toBe(doc);
    expect(checkEndingsDoc(bad).length).toBeGreaterThan(0);
  });
});
