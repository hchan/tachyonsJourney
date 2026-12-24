import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { scienceNoteLinks } from './scienceNoteLinks';

const doc = readFileSync(new URL('../../docs/SCIENCE-NOTES.md', import.meta.url), 'utf8');
const tiers = new Map<string, string>();
for (const line of doc.split('\n')) {
  const m = /^\| (SN-\d{3}) \|(?:[^|]*\|){2}\s*([a-z -]+?)\s*\|/.exec(line);
  if (m?.[1] && m[2]) tiers.set(m[1], m[2]);
}
const facts = new Map(CHAPTERS.flatMap((c) => c.facts.map((f) => [f.id, f] as const)));
const tips = new Map(
  CHAPTERS.flatMap((c) => [c.miniGame, ...(c.extraMiniGames ?? [])])
    .flatMap((m) => (m.tip ? [m.tip] : []))
    .map((t) => [t.id, t] as const),
);

/** Checks one map; returns the problems found. */
export function checkLinks(links: Readonly<Record<string, string>>): string[] {
  const bad: string[] = [];
  for (const [id, noteId] of Object.entries(links)) {
    const card = facts.get(id) ?? tips.get(id);
    const tier = tiers.get(noteId);
    if (!card) bad.push(`${id}: no such fact or tip`);
    else if (tier === undefined) bad.push(`${id}: ${noteId} not in the doc table`);
    else if (tier !== card.tag) bad.push(`${id}: tag ${card.tag} but ${noteId} is ${tier}`);
  }
  return bad;
}

describe('scienceNoteLinks', () => {
  it('links only real facts to real rows of the same tier', () => {
    expect(checkLinks(scienceNoteLinks)).toEqual([]);
  });

  it('links every chapter fact to a row (T-1763)', () => {
    expect([...facts.keys()].filter((id) => !(id in scienceNoteLinks))).toEqual([]);
  });

  it('links every game tip to a row (T-1764)', () => {
    expect([...tips.keys()].filter((id) => !(id in scienceNoteLinks))).toEqual([]);
  });

  it('links every chapter 10 fact that has a row', () => {
    expect(Object.keys(scienceNoteLinks).filter((k) => k.startsWith('ch10.fact.'))).toHaveLength(7);
  });

  it('catches a missing fact, a missing note and a tier mismatch', () => {
    expect(checkLinks({ 'ch99.fact.nope': 'SN-001' })).toHaveLength(1);
    expect(checkLinks({ 'ch01.fact.big-bang': 'SN-999' })).toHaveLength(1);
    expect(checkLinks({ 'ch01.fact.big-bang': 'SN-015' })).toHaveLength(1);
    expect(checkLinks({ 'ch01.tip.linked-spins': 'SN-015' })).toHaveLength(1);
  });
});
