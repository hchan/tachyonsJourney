import { describe, expect, it } from 'vitest';
import { ch11 } from './ch11-war-within-the-universe';
import { ch12 } from './ch12-you-found-me';

describe.each([ch11, ch12])('$id story data', (chapter) => {
  it('is approved with real story, tagged facts and resolving steps', () => {
    expect(chapter.status).toBe('approved');
    expect(chapter.beats.length).toBeGreaterThanOrEqual(2);
    expect(chapter.facts.length).toBeGreaterThanOrEqual(3);
    const beats = new Set(chapter.beats.map((b) => b.id));
    const facts = new Set(chapter.facts.map((f) => f.id));
    for (const s of chapter.steps) {
      if (s.kind === 'story') expect(beats.has(s.beatId)).toBe(true);
      if (s.kind === 'facts') s.factIds.forEach((id) => expect(facts.has(id)).toBe(true));
    }
    const lineIds = chapter.beats.flatMap((b) => b.lines.map((l) => l.id));
    expect(new Set(lineIds).size).toBe(lineIds.length);
  });
});

describe('ch11 science', () => {
  it('gives the 5/27/68 shares and keeps fate claims as best-idea', () => {
    const shares = ch11.facts.find((f) => f.id === 'ch11.fact.shares');
    expect(shares?.body).toMatch(/5%.*27%.*68%/);
    expect(shares?.tag).toBe('established');
    expect(ch11.facts.find((f) => f.id === 'ch11.fact.fate')?.tag).toBe('best-idea');
  });

  it('tags dark energy as established and keeps the cosmological-constant guess best-idea', () => {
    expect(ch11.facts.find((f) => f.id === 'ch11.fact.dark-energy')?.tag).toBe('established');
    const idea = ch11.facts.find((f) => f.id === 'ch11.fact.dark-energy-idea');
    expect(idea?.tag).toBe('best-idea');
    expect(idea?.body).toContain("Einstein's cosmological constant");
  });

  it('dates the stretching discovery to 1998 and calls tachyons an idea, never found', () => {
    expect(ch11.era).toContain('1998');
    const text = ch11.beats.flatMap((b) => b.lines.map((l) => l.text)).join(' ');
    expect(text).toContain('In 1998, astronomers found');
    expect(text).toContain('space is stretching faster and faster');
    expect(text).toContain('How amazing is that?');
    const tach = ch11.facts.find((f) => f.id === 'ch11.fact.faster-than-light');
    expect(tach?.body).toContain('As far as we know, nothing can travel faster than light');
    expect(tach?.body).not.toContain('made-up');
    expect(ch11.miniGame?.mission).toContain('very distant star');
  });
});

describe('ch11 repeats', () => {
  const line = (id: string) => ch11.beats.flatMap((b) => b.lines).find((l) => l.id === id);

  it('picks up ch10 surprise in intro.1', () => {
    expect(line('ch11.intro.1')?.text).toBe(
      'Is the stretching slowing down, or speeding up? Ingrid had promised a surprise. A universe that grows is a universe with a story.',
    );
  });

  it('says the push is winning once in intro.5', () => {
    expect(line('ch11.intro.5')?.text).toBe(
      "In 1998, astronomers found that space is stretching faster and faster. So the push seems to be winning! There's lots left to learn.",
    );
  });

  it('keeps beyond.2 to the light that never arrives, said by Tachyon', () => {
    const l = line('ch11.beyond.2');
    expect(l?.speaker).toBe('tachyon');
    expect(l?.text).toBe(
      'So light leaving the farthest galaxies today may never reach us. The space in between grows faster and faster! How amazing is that?',
    );
  });
});

describe('ch11 beyond', () => {
  it('has Tachyon worry after beyond.2 and before the beyond.5 recovery', () => {
    const lines = ch11.beats.flatMap((b) => b.lines);
    const ids = lines.map((l) => l.id);
    const l = lines.find((x) => x.id === 'ch11.beyond.2b');
    expect(l?.speaker).toBe('tachyon');
    expect(l?.text).toContain('farther away');
    expect(ids.indexOf('ch11.beyond.2b')).toBeGreaterThan(ids.indexOf('ch11.beyond.2'));
    expect(ids.indexOf('ch11.beyond.2b')).toBeLessThan(ids.indexOf('ch11.beyond.5'));
  });

  it('plants the string message idea right after beyond.2b', () => {
    const lines = ch11.beats.flatMap((b) => b.lines);
    const ids = lines.map((l) => l.id);
    const l = lines.find((x) => x.id === 'ch11.beyond.2c');
    expect(l?.speaker).toBe('tachyon');
    expect(l?.text).toContain('string');
    expect(ids.indexOf('ch11.beyond.2c')).toBe(ids.indexOf('ch11.beyond.2b') + 1);
  });

  it('has Tachyon worry his journey might end, between beyond.4 and beyond.5', () => {
    const ids = ch11.beats.flatMap((b) => b.lines).map((l) => l.id);
    const l = ch11.beats.flatMap((b) => b.lines).find((x) => x.id === 'ch11.beyond.4b');
    expect(l?.speaker).toBe('tachyon');
    expect(ids.indexOf('ch11.beyond.4b')).toBe(ids.indexOf('ch11.beyond.4') + 1);
    expect(ids.indexOf('ch11.beyond.5')).toBe(ids.indexOf('ch11.beyond.4b') + 1);
  });

  it('says space has no edge and no middle, and keeps stretching, in 25 words or fewer', () => {
    const line = ch11.beats.flatMap((b) => b.lines).find((l) => l.id === 'ch11.beyond.1');
    expect(line?.text).toMatch(/\bno edge\b/i);
    expect(line?.text).toMatch(/\bno middle\b/i);
    expect(line?.text).toContain('between galaxies');
    expect(line?.text.split(/\s+/).length).toBeLessThanOrEqual(25);
  });
});

describe('ch12 ending', () => {
  it('is the Phase Transition ending with what-if facts', () => {
    expect(ch12.facts.filter((f) => f.tag === 'what-if').length).toBeGreaterThanOrEqual(2);
    const text = ch12.beats.flatMap((b) => b.lines.map((l) => l.text)).join(' ');
    expect(text).toContain('Terry');
    expect(text).toContain('wormhole');
    expect(ch12.facts.find((f) => f.id === 'ch12.fact.phase-again')?.tag).toBe('what-if');
    expect(text).not.toContain('centre');
  });
});

describe('ch11 Planck year (T-1636)', () => {
  it('does not put 2018 next to Planck, as the numbers are the 2013 ones', () => {
    for (const f of ch11.facts) {
      if (/Planck/.test(f.body)) expect(f.body).not.toMatch(/2018/);
    }
  });
});
