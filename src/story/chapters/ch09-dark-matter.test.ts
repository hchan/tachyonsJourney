import { describe, expect, it } from 'vitest';
import { ch09 } from './ch09-smartest-man';

const words = (s: string): number => s.trim().split(/\s+/).length;
const twist = ch09.beats.find((b) => b.id === 'ch09.twist')!;
const at = (pred: (s: (typeof ch09.steps)[number]) => boolean): number => ch09.steps.findIndex(pred);
const beatAt = (id: string): number => at((s) => s.kind === 'story' && s.beatId === id);
const gameAt = (id: string): number => at((s) => s.kind === 'minigame' && s.miniGameId === id);

describe('ch09 dark matter before the ratio game', () => {
  it('names dark matter, light bending and the cosmic web in the twist beat, 25 words or fewer a line', () => {
    expect(twist).toBeDefined();
    const text = twist.lines.map((l) => l.text.toLowerCase()).join(' ');
    expect(text).toContain('dark matter');
    expect(text).toContain('bend passing light');
    expect(text).toContain('cosmic web');
    for (const b of [twist, ch09.beats.find((x) => x.id === 'ch09.after')!])
      for (const l of b.lines) expect(words(l.text)).toBeLessThanOrEqual(25);
    expect(twist.lines.map((l) => l.id)).toEqual([
      'ch09.twist.1',
      'ch09.twist.2',
      'ch09.twist.3',
      'ch09.twist.4',
      'ch09.twist.5',
      'ch09.twist.6',
    ]);
  });
  it('plays the twist before the ratio game, the force game after it, and the outro after both', () => {
    expect(beatAt('ch09.twist')).toBeGreaterThanOrEqual(0);
    expect(beatAt('ch09.twist')).toBeLessThan(gameAt('ch09.game'));
    expect(gameAt('ch09.force')).toBeGreaterThan(gameAt('ch09.game'));
    expect(beatAt('ch09.after')).toBeGreaterThan(gameAt('ch09.force'));
  });
  it('has the lensing fact (established) and the web fact (best-idea), shown before the game', () => {
    const lensing = ch09.facts.find((f) => f.id === 'ch09.fact.lensing');
    const web = ch09.facts.find((f) => f.id === 'ch09.fact.web');
    expect(lensing?.tag).toBe('established');
    expect(web?.tag).toBe('best-idea');
    const before = ch09.steps
      .slice(0, gameAt('ch09.game'))
      .flatMap((s) => (s.kind === 'facts' ? s.factIds : []));
    expect(before).toContain('ch09.fact.lensing');
    expect(before).toContain('ch09.fact.web');
    for (const f of [lensing!, web!]) expect(words(f.body)).toBeLessThanOrEqual(35);
  });
  it('names the real mix in after.1 and tags the balance tip best-idea', () => {
    const after = ch09.beats.find((b) => b.id === 'ch09.after')!;
    expect(after.lines.find((l) => l.id === 'ch09.after.1')?.text).toContain('real universe');
    expect(ch09.miniGame.tip?.id).toBe('ch09.tip.balance');
    expect(ch09.miniGame.tip?.tag).toBe('best-idea');
  });
});
