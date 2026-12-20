import { describe, expect, it } from 'vitest';
import type { Chapter, FactCard, FactTag, StepRef } from '../story/types';
import { RECAP_MAX_ITEMS, chapterRecap, recapCalendarLine } from './chapterRecap';

const fact = (id: string, tag: FactTag = 'established'): FactCard => ({
  id,
  title: `Title ${id}`,
  body: `Body ${id}`,
  tag,
});

function make(over: Partial<Chapter> & { steps?: readonly StepRef[] }): Chapter {
  return {
    id: 'ch01-she-said-yes',
    title: 'Made up',
    status: 'draft',
    era: 'x',
    scienceTopics: [],
    steps: [],
    beats: [],
    facts: [fact('a'), fact('b', 'best-idea'), fact('c', 'what-if'), fact('d')],
    miniGame: { id: 'm', family: 'placeholder', mission: '', howToPlay: '', hint: '' },
    ...over,
  };
}

describe('chapterRecap', () => {
  it('follows step order and heading/title', () => {
    const r = chapterRecap(
      make({
        steps: [
          { kind: 'facts', factIds: ['c'] },
          { kind: 'story', beatId: 'x' },
          { kind: 'facts', factIds: ['a'] },
        ],
      }),
    );
    expect(r?.heading).toBe('What did we learn?');
    expect(r?.chapterId).toBe('ch01-she-said-yes');
    expect(r?.chapterTitle).toBe('Made up');
    expect(r?.items.map((i) => i.factId)).toEqual(['c', 'a']);
  });

  it('has no repeats', () => {
    const r = chapterRecap(
      make({
        steps: [
          { kind: 'facts', factIds: ['a', 'a'] },
          { kind: 'facts', factIds: ['a', 'b'] },
        ],
      }),
    );
    expect(r?.items.map((i) => i.factId)).toEqual(['a', 'b']);
  });

  it('caps at RECAP_MAX_ITEMS', () => {
    const r = chapterRecap(make({ steps: [{ kind: 'facts', factIds: ['a', 'b', 'c', 'd'] }] }));
    expect(r?.items).toHaveLength(RECAP_MAX_ITEMS);
  });

  it('recapCalendarLine includes the calendar text and ends with a full stop', () => {
    const line = recapCalendarLine('late on 31 December');
    expect(line).toContain('late on 31 December');
    expect(line.endsWith('.')).toBe(true);
  });

  it('falls back to chapter.facts', () => {
    const r = chapterRecap(make({ steps: [{ kind: 'story', beatId: 'x' }] }));
    expect(r?.items.map((i) => i.factId)).toEqual(['a', 'b', 'c']);
  });

  it('is null for a placeholder or no facts', () => {
    expect(chapterRecap(make({ status: 'placeholder' }))).toBeNull();
    expect(chapterRecap(make({ facts: [] }))).toBeNull();
  });

  it('keeps every tag and title', () => {
    const r = chapterRecap(make({ steps: [{ kind: 'facts', factIds: ['a', 'b', 'c'] }] }));
    expect(r?.items).toEqual([
      { factId: 'a', title: 'Title a', tag: 'established' },
      { factId: 'b', title: 'Title b', tag: 'best-idea' },
      { factId: 'c', title: 'Title c', tag: 'what-if' },
    ]);
  });

  it('skips fact ids the chapter does not have', () => {
    const r = chapterRecap(
      make({
        facts: [fact('a'), fact('b')],
        steps: [{ kind: 'facts', factIds: ['a', 'zz', 'b'] }],
      }),
    );
    expect(r?.items.map((i) => i.factId)).toEqual(['a', 'b']);
  });

  it('falls back to chapter.facts when every listed id is missing', () => {
    const r = chapterRecap(
      make({ facts: [fact('a'), fact('b')], steps: [{ kind: 'facts', factIds: ['zz'] }] }),
    );
    expect(r?.items.map((i) => i.factId)).toEqual(['a', 'b']);
  });
})
