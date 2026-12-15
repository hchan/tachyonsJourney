import { describe, expect, it } from 'vitest';
import { bonusGames } from '../core/bonusGames';
import { CHAPTERS } from './chapters';
import type { Chapter, FactTag, MiniGameSpec } from './types';

const TAGS: readonly FactTag[] = ['established', 'best-idea', 'what-if'];

/** Known problems in real data, with reasons. Story content is the owner's: do not fix here. */
const KNOWN_PROBLEMS = new Map<string, string>();

function specs(c: Chapter): readonly MiniGameSpec[] {
  return [c.miniGame, ...(c.extraMiniGames ?? [])];
}

function dupes(ids: readonly string[]): string[] {
  return ids.filter((id, i) => ids.indexOf(id) !== i);
}

/** Every structural problem in a chapter list, as stable strings. */
export function structureProblems(
  chapters: readonly Chapter[],
  bonusIds: ReadonlySet<string> = new Set(bonusGames(chapters, []).map((g) => g.miniGameId)),
): string[] {
  const out: string[] = [];
  const allFacts: string[] = [];
  for (const c of chapters) {
    for (const id of new Set(dupes(c.beats.map((b) => b.id)))) {
      out.push(`${c.id}: duplicate beat id ${id}`);
    }
    allFacts.push(...c.facts.map((f) => f.id));
    for (const s of specs(c)) {
      if (s.tip && !TAGS.includes(s.tip.tag)) out.push(`${c.id}: spec ${s.id} tip has bad tag`);
    }
    const usedBeats = new Set<string>();
    const usedFacts = new Set<string>();
    const usedGames = new Set<string>();
    for (const s of c.steps) {
      if (s.kind === 'story') usedBeats.add(s.beatId);
      else if (s.kind === 'facts') s.factIds.forEach((f) => usedFacts.add(f));
      else if (s.kind === 'minigame') usedGames.add(s.miniGameId);
    }
    for (const b of c.beats) {
      if (!usedBeats.has(b.id)) out.push(`${c.id}: unused beat ${b.id}`);
    }
    for (const f of c.facts) {
      if (!usedFacts.has(f.id)) out.push(`${c.id}: unused fact ${f.id}`);
    }
    for (const g of c.extraMiniGames ?? []) {
      if (!usedGames.has(g.id) && !bonusIds.has(g.id)) {
        out.push(`${c.id}: extra spec ${g.id} is neither named by a step nor a bonus game`);
      }
    }
    if (c.status !== 'placeholder' && !usedGames.has(c.miniGame.id)) {
      out.push(`${c.id}: main miniGame ${c.miniGame.id} not named by a step`);
    }
  }
  for (const id of new Set(dupes(allFacts))) out.push(`duplicate fact id ${id} across chapters`);
  return out;
}

describe('story structure lint', () => {
  const base = CHAPTERS[0]!;
  const fact = base.facts[0]!;

  it('flags a duplicate fact id across chapters (fixture)', () => {
    const other: Chapter = { ...CHAPTERS[1]!, facts: [{ ...fact }] };
    expect(structureProblems([base, other])).toContain(
      `duplicate fact id ${fact.id} across chapters`,
    );
  });

  it('flags an unused beat (fixture)', () => {
    const c: Chapter = {
      ...base,
      beats: [...base.beats, { id: 'orphan-beat', lines: [] }],
    };
    expect(structureProblems([c])).toContain(`${c.id}: unused beat orphan-beat`);
  });

  it('flags a bad spec tip tag (fixture)', () => {
    const c: Chapter = {
      ...base,
      miniGame: { ...base.miniGame, tip: { ...fact, tag: 'nope' as FactTag } },
    };
    expect(structureProblems([c]).some((p) => p.includes('bad tag'))).toBe(true);
  });

  it('flags an extra spec absent from the bonus-game list (fixture)', () => {
    const extra = { ...base.miniGame, id: 'fixture.extra' };
    const c: Chapter = { ...base, status: 'placeholder', extraMiniGames: [extra] };
    expect(structureProblems([c])).toContain(
      `${c.id}: extra spec fixture.extra is neither named by a step nor a bonus game`,
    );
    const live: Chapter = { ...base, extraMiniGames: [extra] };
    expect(structureProblems([live]).some((p) => p.includes('fixture.extra'))).toBe(false);
  });

  it('real data has no new problems', () => {
    const fresh = structureProblems(CHAPTERS).filter((p) => !KNOWN_PROBLEMS.has(p));
    expect(fresh).toEqual([]);
  });

  it('KNOWN_PROBLEMS stays current', () => {
    const now = new Set(structureProblems(CHAPTERS));
    for (const k of KNOWN_PROBLEMS.keys()) expect(now.has(k), `${k} fixed; remove`).toBe(true);
  });
});
