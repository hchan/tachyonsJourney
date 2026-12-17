import { describe, expect, it } from 'vitest';
import { FATE_QUESTIONS } from '../story/endingChoices';
import { ENDING_IDS } from '../story/types';
import { newSave } from './contracts';
import { addFound, foundSummary, pick, rewindTo, sanitiseFound } from './endingPath';

describe('pick', () => {
  it('follows every option to its outcome', () => {
    for (const q of Object.values(FATE_QUESTIONS)) {
      for (const o of q.options) expect(pick(q.id, o.id)).toEqual(o.outcome);
    }
  });
  it('moves from q1 "same" to q2', () => {
    expect(pick('q1', 'fate.q1.same')).toEqual({ kind: 'question', question: 'q2' });
  });
  it('an unknown option or question carries on with the canonical story', () => {
    expect(pick('q1', 'nope')).toEqual({ kind: 'continue' });
    expect(pick('zz' as never, 'fate.q1.same')).toEqual({ kind: 'continue' });
  });
  it('a built-in property name as the question carries on', () => {
    for (const name of ['toString', 'constructor', '__proto__']) {
      expect(pick(name as never, 'fate.q1.same')).toEqual({ kind: 'continue' });
    }
  });
});

describe('found list', () => {
  it('adds without duplicates, in ENDING_IDS order', () => {
    let l = addFound([], 'no-end');
    l = addFound(l, 'big-freeze');
    l = addFound(l, 'no-end');
    expect(l).toEqual(['big-freeze', 'no-end']);
  });
  it('does not mutate and ignores unknown ids', () => {
    const l = ['big-rip'] as const;
    expect(addFound(l, 'bogus' as never)).toEqual(['big-rip']);
    expect(l).toEqual(['big-rip']);
  });
  it('sanitises junk', () => {
    expect(sanitiseFound(null)).toEqual([]);
    expect(sanitiseFound('x')).toEqual([]);
    expect(sanitiseFound(['no-end', 3, 'x', 'big-freeze', 'no-end'])).toEqual([
      'big-freeze',
      'no-end',
    ]);
  });
  it('summarises', () => {
    expect(foundSummary([])).toBe('0 of 5');
    expect(foundSummary(['big-rip', 'no-end'])).toBe('2 of 5');
    expect(foundSummary([...ENDING_IDS])).toBe('5 of 5');
    expect(foundSummary(['big-rip', 'big-rip', 'x' as never])).toBe('1 of 5');
  });
});

describe('rewindTo', () => {
  it('sets the chapter and step and clears the ending', () => {
    const s = { ...newSave(), ending: 'big-rip' as const, completedChapters: [] };
    const r = rewindTo(s, 'ch12-you-found-me', 2);
    expect(r.chapterId).toBe('ch12-you-found-me');
    expect(r.stepIndex).toBe(2);
    expect(r.ending).toBeNull();
    expect(s.ending).toBe('big-rip');
  });
  it('clamps a bad step to 0', () => {
    expect(rewindTo(newSave(), 'ch12-you-found-me', -3).stepIndex).toBe(0);
    expect(rewindTo(newSave(), 'ch12-you-found-me', 1.5).stepIndex).toBe(0);
  });
});
