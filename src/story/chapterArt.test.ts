import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { beatArt, type ChapterArt } from './types';

const BACKDROPS = ['bigbang-glow', 'nebula', 'planet', 'galaxies', 'cosmic-web', 'star-core', 'star-system', 'sun-aside', 'lensing', 'redshift-field', 'wormhole', 'woodland'];
const CAST = ['tachyon', 'tera', 'harry', 'helen', 'garry', 'garry-green', 'ingrid', 'molly'];
const PROPS = [
  'white-dwarf',
  'black-hole',
  'goldilocks-planet',
  'earth',
  'acorn',
  'acorn-tree',
  'burrow',
  'blackboard',
  'distant-star',
  'asteroid',
  'cosmic-string',
];

describe('chapter art ids', () => {
  it('has at least ch02 to ch05 and ch07 with art', () => {
    const withArt = CHAPTERS.filter((c) => c.art).map((c) => c.id);
    expect(withArt.length).toBeGreaterThanOrEqual(5);
  });
  for (const ch of CHAPTERS) {
    if (!ch.art) continue;
    const art = ch.art;
    it(`${ch.id} has art that uses only known ids`, () => {
      expect(BACKDROPS).toContain(art.backdrop);
      expect(art.cast.length).toBeGreaterThan(0);
      for (const c of art.cast) expect(CAST).toContain(c);
    });
  }
});

describe('beatArt', () => {
  const art: ChapterArt = {
    backdrop: 'nebula',
    props: [{ id: 'earth', slot: 'center' }],
    cast: ['tachyon', 'harry'],
  };

  it('keeps the chapter art when the beat has none', () => {
    expect(beatArt(art, undefined)).toBe(art);
    expect(beatArt(art, {})).toEqual(art);
    expect(beatArt(undefined, undefined)).toBeUndefined();
  });

  it('replaces each field alone', () => {
    expect(beatArt(art, { backdrop: 'star-core' })).toEqual({ ...art, backdrop: 'star-core' });
    const props = [{ id: 'asteroid', slot: 'foreground' }];
    expect(beatArt(art, { props })).toEqual({ ...art, props });
    expect(beatArt(art, { cast: ['tera'] })).toEqual({ ...art, cast: ['tera'] });
    expect(beatArt(art, { joined: ['tachyon', 'harry'] })).toEqual({
      ...art,
      joined: ['tachyon', 'harry'],
    });
  });

  it('replaces all fields together, also over a chapter without art', () => {
    const all = {
      backdrop: 'star-core',
      props: [],
      cast: ['harry', 'helen'],
      joined: ['harry', 'helen'],
    } as const;
    expect(beatArt(art, all)).toEqual(all);
    expect(beatArt(undefined, all)).toEqual(all);
    expect(beatArt(undefined, {})).toEqual({ backdrop: 'backdrop-none', props: [], cast: [] });
  });

  it('takes an empty list as none, not as "not given"', () => {
    expect(beatArt(art, { props: [], cast: [] })).toEqual({ ...art, props: [], cast: [] });
  });

  it('keeps a mood for its own beat only', () => {
    expect(beatArt(art, { moods: { tachyon: 'sad' } })).toEqual({
      ...art,
      moods: { tachyon: 'sad' },
    });
    expect(beatArt(art, {})).not.toHaveProperty('moods');
    expect(beatArt(art, undefined)).not.toHaveProperty('moods');
  });

  it('keeps who leaves for its own beat only', () => {
    const leaves = { harry: 'x.2' };
    expect(beatArt(art, { leaves })).toEqual({ ...art, leaves });
    expect(beatArt(art, {})).not.toHaveProperty('leaves');
    expect(beatArt(art, undefined)).not.toHaveProperty('leaves');
  });

  it('leaves the chapter art unchanged', () => {
    const before = structuredClone(art);
    beatArt(art, { backdrop: 'wormhole', props: [], cast: [] });
    expect(art).toEqual(before);
  });
});

const BEATS = CHAPTERS.flatMap((c) =>
  c.beats.map((b) => [b.id, b, beatArt(c.art, b.art)!] as const),
);

/** The cast ids a speaker can be on stage as; empty for the narrator. */
function castFor(speaker: string): string[] {
  if (speaker === 'girl-tachyon') return ['tera'];
  if (speaker === 'harry-and-helen') return ['harry', 'helen'];
  if (speaker === 'garry') return ['garry', 'garry-green'];
  return CAST.includes(speaker) ? [speaker] : [];
}

describe('story beat art', () => {
  it.each(BEATS)('%s uses only known ids', (_id, _beat, art) => {
    expect(BACKDROPS).toContain(art.backdrop);
    for (const p of art.props) expect(PROPS).toContain(p.id);
    for (const c of art.cast) expect(CAST).toContain(c);
    if (!art.joined) return;
    const [a, b] = art.joined;
    // Both on stage, side by side in the row.
    expect(art.cast).toContain(a);
    expect(art.cast.indexOf(b)).toBe(art.cast.indexOf(a) + 1);
  });

  it.each(BEATS)('%s has every speaking cast member on stage', (_id, beat, art) => {
    const missing = beat.lines
      .map((l) => l.speaker)
      .filter((s) => castFor(s).length > 0)
      // A pair needs both; `garry` needs either of his two looks.
      .filter((s) =>
        s === 'garry'
          ? !castFor(s).some((c) => art.cast.includes(c))
          : !castFor(s).every((c) => art.cast.includes(c)),
      );
    expect(missing).toEqual([]);
  });

  it.each(BEATS)('%s gives a mood only to someone in its cast', (_id, _beat, art) => {
    for (const [who, mood] of Object.entries(art.moods ?? {})) {
      expect(art.cast).toContain(who);
      expect(['sad']).toContain(mood);
    }
  });

  it.each(BEATS)('%s lets only its own cast leave, at one of its own lines', (_id, beat, art) => {
    const ids = beat.lines.map((l) => l.id);
    for (const [who, at] of Object.entries(art.leaves ?? {})) {
      expect(art.cast).toContain(who);
      expect(ids).toContain(at);
      // A pair pressed together cannot be split, and someone gone says nothing.
      expect(art.joined ?? []).not.toContain(who);
      const after = beat.lines.slice(ids.indexOf(at));
      expect(after.filter((l) => castFor(l.speaker).includes(who))).toEqual([]);
    }
  });

  it('takes Garry off the stage when Donum says he has gone, and nobody else anywhere', () => {
    const leaving = BEATS.filter(([, , art]) => art.leaves).map(([id, , art]) => [id, art.leaves]);
    expect(leaving).toEqual([['ch06.donum', { 'garry-green': 'ch06.donum.3' }]]);
  });

  it('shows Tachyon sad in the beats where he is alone and low, and in no other', () => {
    const moods = BEATS.filter(([, , art]) => art.moods).map(([id, , art]) => [id, art.moods]);
    expect(moods).toEqual([
      ['ch01.apart', { tachyon: 'sad' }],
      ['ch02.alone', { tachyon: 'sad' }],
      ['ch12.intro', { tachyon: 'sad' }],
    ]);
  });

  interface Staging {
    readonly backdrop: string;
    readonly cast: readonly string[];
    readonly props: readonly string[];
    readonly joined?: readonly string[];
  }
  const alone = ['tachyon'];
  const staging: Readonly<Record<string, Staging>> = {
    'ch01.wake': { backdrop: 'bigbang-glow', cast: ['tachyon', 'tera'], props: [] },
    'ch01.spin': { backdrop: 'bigbang-glow', cast: ['tachyon', 'tera'], props: [] },
    'ch01.bang': { backdrop: 'bigbang-glow', cast: alone, props: [] },
    'ch01.apart': { backdrop: 'bigbang-glow', cast: alone, props: [] },
    'ch02.alone': { backdrop: 'nebula', cast: alone, props: [] },
    'ch02.wedding': { backdrop: 'nebula', cast: ['tachyon', 'harry', 'helen'], props: [] },
    'ch02.shine': {
      backdrop: 'star-core',
      cast: ['tachyon', 'harry', 'helen'],
      props: [],
      joined: ['harry', 'helen'],
    },
    'ch05.intro': { backdrop: 'star-system', cast: ['tachyon', 'garry-green'], props: [] },
    'ch06.donum': { backdrop: 'planet', cast: ['tachyon', 'garry-green'], props: [] },
    'ch06.star': { backdrop: 'planet', cast: alone, props: ['white-dwarf', 'black-hole'] },
    'ch06.escape': { backdrop: 'planet', cast: alone, props: ['black-hole'] },
    'ch07.intro': { backdrop: 'galaxies', cast: alone, props: ['earth'] },
    'ch07.settled': { backdrop: 'sun-aside', cast: alone, props: ['earth'] },
    'ch08.home': { backdrop: 'woodland', cast: ['molly', 'tachyon'], props: ['burrow', 'acorn-tree'] },
    'ch11.intro': { backdrop: 'cosmic-web', cast: alone, props: [] },
    'ch11.quest': { backdrop: 'cosmic-web', cast: alone, props: ['distant-star', 'asteroid'] },
    'ch11.beyond': { backdrop: 'cosmic-web', cast: alone, props: ['distant-star'] },
    'ch12.intro': { backdrop: 'cosmic-web', cast: alone, props: [] },
    'ch12.string': { backdrop: 'cosmic-web', cast: alone, props: ['cosmic-string'] },
    'ch12.reunion': { backdrop: 'wormhole', cast: ['tachyon', 'tera'], props: [] },
  };

  it("puts Molly's burrow on the ground on her side of the stage", () => {
    const art = BEATS.find(([id]) => id === 'ch08.home')![2];
    // The first ground prop stands left of the cast, so Molly has to be first in the row.
    expect(art.props.filter((p) => p.slot === 'ground').map((p) => p.id)).toEqual(['burrow']);
    expect(art.cast[0]).toBe('molly');
  });

  it.each(Object.entries(staging))('%s shows only who and what is there', (id, want) => {
    const art = BEATS.find(([beatId]) => beatId === id)![2];
    expect({
      backdrop: art.backdrop,
      cast: art.cast,
      props: art.props.map((p) => p.id),
      ...(art.joined ? { joined: art.joined } : {}),
    }).toEqual(want);
  });
});
