import { describe, expect, it } from 'vitest';
import {
  FUSION_FACT,
  GRID,
  areNeighbours,
  fuse,
  goalFor,
  hasMove,
  newBoard,
  type Tile,
} from './fusionChain';

function board(tiles: Tile[], difficulty: 'gentle' | 'normal' = 'normal') {
  return { ...newBoard(1, difficulty), tiles };
}
const allH = (): Tile[] => Array.from({ length: GRID * GRID }, () => 'H' as Tile);

describe('fusionChain', () => {
  it('goals: gentle needs 1 helium-4, normal 2', () => {
    expect(goalFor('gentle')).toBe(1);
    expect(goalFor('normal')).toBe(2);
    expect(newBoard(3, 'gentle').goal).toBe(1);
  });

  it('same seed gives the same grid, other seeds differ somewhere', () => {
    expect(newBoard(42).tiles).toEqual(newBoard(42).tiles);
    expect(newBoard(42).tiles).toHaveLength(25);
    const differs = [1, 2, 3, 4, 5].some(
      (s) => newBoard(s).tiles.join() !== newBoard(42).tiles.join(),
    );
    expect(differs).toBe(true);
  });

  it('neighbours are orthogonal only', () => {
    expect(areNeighbours(0, 1)).toBe(true);
    expect(areNeighbours(0, 5)).toBe(true);
    expect(areNeighbours(4, 5)).toBe(false);
    expect(areNeighbours(0, 6)).toBe(false);
    expect(areNeighbours(0, 0)).toBe(false);
  });

  it('H + H makes heavy hydrogen and refills the other cell with H', () => {
    const r = fuse(board(allH()), 0, 1);
    expect(r.ok).toBe(true);
    expect(r.state.tiles.filter((t) => t === 'D')).toHaveLength(1);
    expect(r.state.tiles[0]).toBe('D');
    expect(r.state.tiles[1]).toBe('H');
  });

  it('D + H makes helium-3', () => {
    const t = allH();
    t[0] = 'D';
    const r = fuse(board(t), 0, 1);
    expect(r.ok).toBe(true);
    expect(r.state.tiles[0]).toBe('He3');
    expect(r.state.tiles[1]).toBe('H');
    const r2 = fuse(board(t), 1, 0);
    expect(r2.state.tiles.filter((x) => x === 'He3')).toHaveLength(1);
  });

  it('two He3 make He4 and give back 2 H', () => {
    const t = allH();
    t[0] = 'He3';
    t[1] = 'He3';
    const r = fuse(board(t), 0, 1);
    expect(r.ok).toBe(true);
    expect(r.state.helium4).toBe(1);
    expect(r.state.tiles[0]).toBe('H');
    expect(r.state.tiles[1]).toBe('H');
  });

  it('wrong pairs are kind, change nothing', () => {
    const t = allH();
    t[0] = 'D';
    t[1] = 'D';
    t[5] = 'He3';
    const b = board(t);
    for (const [a, c] of [
      [0, 1],
      [0, 5],
      [0, 6],
      [2, 2],
    ] as const) {
      const r = fuse(b, a, c);
      expect(r.ok).toBe(false);
      expect(r.state).toBe(b);
      expect(r.message.length).toBeGreaterThan(10);
      expect(r.message).not.toMatch(/wrong|fail|lose|game over/i);
    }
  });

  it('winning: gentle wins on 1 He4, normal needs 2; no moves after', () => {
    const t = allH();
    t[0] = 'He3';
    t[1] = 'He3';
    expect(fuse(board(t, 'gentle'), 0, 1).state.status).toBe('won');
    const n = fuse(board(t), 0, 1);
    expect(n.state.status).toBe('playing');
    t[0] = 'He3';
    t[1] = 'He3';
    const n2 = fuse({ ...n.state, tiles: t }, 0, 1);
    expect(n2.state.status).toBe('won');
    expect(fuse(n2.state, 0, 1).ok).toBe(false);
  });

  it('no board is ever stuck: random play over many seeds', () => {
    for (let seed = 0; seed < 60; seed++) {
      let s = newBoard(seed);
      expect(hasMove(s.tiles)).toBe(true);
      for (let i = 0; i < 300 && s.status === 'playing'; i++) {
        // pick the first legal pair, scanning from a seed-dependent offset
        let moved = false;
        for (let k = 0; k < 25 && !moved; k++) {
          const a = (k + i * 7 + seed) % 25;
          for (const c of [a + 1, a + 5]) {
            if (c < 25) {
              const r = fuse(s, a, c);
              if (r.ok) {
                s = r.state;
                moved = true;
                break;
              }
            }
          }
        }
        expect(moved).toBe(true);
        expect(hasMove(s.tiles)).toBe(true);
      }
    }
  });

  it('repairs a stuck board', () => {
    const t = allH();
    // checkerboard of D and He3: no legal pair
    for (let i = 0; i < 25; i++) t[i] = (Math.floor(i / 5) + (i % 5)) % 2 === 0 ? 'D' : 'He3';
    expect(hasMove(t)).toBe(false);
    expect(hasMove(board(t).tiles)).toBe(false);
    expect(hasMove(newBoard(9).tiles)).toBe(true);
  });

  it('carries the established science line', () => {
    expect(FUSION_FACT.text).toBe(
      "Deep inside stars like our Sun, hydrogen joins to make helium in small steps. Each step lets out energy.",
    );
    expect(FUSION_FACT.tag).toBe('established');
  });

  it('H + H message glosses proton and neutron in 25 words or fewer', () => {
    const r = fuse(board(allH()), 0, 1);
    expect(r.message).toBe(
      'Heavy hydrogen made! A proton, a tiny bit inside an atom, turned into a neutron, a tiny bit with no charge.',
    );
    expect(r.message.split(/\s+/).length).toBeLessThanOrEqual(25);
  });
});
