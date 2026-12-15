import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_QUIZ_QUESTIONS, MIN_QUIZ_FACTS, TAG_CHOICES, explainAnswer } from '../core/tagQuiz';
import { FACT_BOOK_TEXT } from './ui/FactBookPanel';

const DOC = new URL('../../docs/FACT-BOOK.md', import.meta.url);

function checkFactBookDoc(doc: string): string[] {
  const problems: string[] = [];
  const need = (needle: string, why: string): void => {
    if (!doc.includes(needle)) problems.push(`${why}: missing ${needle}`);
  };
  need(`\`MIN_QUIZ_FACTS\` is ${MIN_QUIZ_FACTS}:`, 'MIN_QUIZ_FACTS');
  need(`\`MAX_QUIZ_QUESTIONS\` is ${MAX_QUIZ_QUESTIONS}.`, 'MAX_QUIZ_QUESTIONS');
  need(`\`TAG_CHOICES\` is ${TAG_CHOICES.map((t) => `\`${t}\``).join(', ')}.`, 'TAG_CHOICES');
  const right = explainAnswer('established', 'established').split(' ')[0] ?? '';
  const wrong = explainAnswer('established', 'best-idea').split('. ')[0] + '.';
  need(`A right pick starts "${right}"`, 'right feedback');
  need(`a wrong one "${wrong}"`, 'wrong feedback');
  need(`"${FACT_BOOK_TEXT.empty}"`, 'empty message');
  need(`"${FACT_BOOK_TEXT.quiz}"`, 'quiz button');
  need(`"${FACT_BOOK_TEXT.tipLabel}"`, 'tip label');
  return problems;
}

describe('docs/FACT-BOOK.md', () => {
  const doc = readFileSync(DOC, 'utf8');
  it('matches the quiz constants and panel text', () => {
    expect(checkFactBookDoc(doc)).toEqual([]);
  });
  it('detects drift', () => {
    expect(checkFactBookDoc(doc.replace('is 3:', 'is 4:'))).not.toEqual([]);
    expect(checkFactBookDoc(doc.replace('Try the fact quiz', 'Quiz'))).not.toEqual([]);
  });
});
