import { describe, expect, it } from 'vitest';
import {
  FIELD,
  companionAt,
  configFor,
  flightHint,
  inRange,
  keyboardTarget,
  newFlight,
  recedeProgress,
  shieldFraction,
  stepFlight,
  type FlightState,
} from './flight';
import { mulberry32 } from './rng';

const cfg = configFor('range', 'normal');
const run = (s: FlightState, ms: number, target: { x: number; y: number } | null, c = cfg) => {
  const rng = mulberry32(1);
  let st = s;
  for (let t = 0; t < ms; t += 50) st = stepFlight(st, c, 50, target, rng);
  return st;
};

describe('flight', () => {
  it('starts flying inside the ring', () => {
    const s = newFlight();
    expect(s.status).toBe('flying');
    expect(inRange(s, cfg)).toBe(true);
  });

  it('is deterministic for a seed', () => {
    const a = run(newFlight(), 5000, null);
    const b = run(newFlight(), 5000, null);
    expect(a).toEqual(b);
  });

  it('wins when the time runs out without trouble', () => {
    const c = { ...cfg, hazardSpeed: 0, spawnEveryMs: 1e9, durationMs: 3000 };
    const s = run({ ...newFlight(), spawnTimerMs: 1e9 }, 3200, companionAt(0), c);
    expect(s.status).toBe('won');
  });

  it('moves toward the target at a bounded speed and stays in the field', () => {
    const s = stepFlight(newFlight(), cfg, 100, { x: 99999, y: -99999 }, mulberry32(1));
    expect(s.player.x).toBeLessThanOrEqual(FIELD.width);
    expect(s.player.y).toBeGreaterThanOrEqual(0);
    const moved = Math.hypot(s.player.x - newFlight().player.x, s.player.y - newFlight().player.y);
    expect(moved).toBeLessThanOrEqual(cfg.playerSpeed * 0.1 + 1);
  });

  it('counts one hit per rock thanks to grace time, then fails at maxHits', () => {
    const p = newFlight().player;
    const rock = { id: 99, x: p.x, y: p.y };
    const c = { ...cfg, hazardSpeed: 0, spawnEveryMs: 1e9 };
    let s: FlightState = { ...newFlight(), hazards: [rock], spawnTimerMs: 1e9 };
    s = stepFlight(s, c, 50, null, mulberry32(1));
    expect(s.hits).toBe(1);
    s = stepFlight(s, c, 50, null, mulberry32(1));
    expect(s.hits).toBe(1);
    s = run(s, 10000, null, { ...c, outOfRangeLimitMs: 1e9 });
    expect(s.status).toBe('failed');
    expect(s.hits).toBe(c.maxHits);
  });

  it('fails when out of range for too long, with a range hint', () => {
    const c = { ...cfg, hazardSpeed: 0, spawnEveryMs: 1e9 };
    const away = { x: FIELD.width - 20, y: FIELD.height - 20 };
    const s = run({ ...newFlight(), spawnTimerMs: 1e9 }, 8000, away, c);
    expect(s.status).toBe('failed');
    expect(s.lastCause).toBe('range');
    expect(flightHint(s, c, 'generic')).toContain('ring');
  });

  it('recede mode has no range rule', () => {
    const c = configFor('recede', 'normal');
    expect(inRange({ ...newFlight(), player: { x: 0, y: 0 } }, c)).toBe(true);
    expect(recedeProgress(0, c)).toBe(0);
    expect(recedeProgress(c.durationMs * 2, c)).toBe(1);
  });

  it('is inert once finished', () => {
    const s = { ...newFlight(), status: 'won' as const };
    expect(stepFlight(s, cfg, 50, null, mulberry32(1))).toBe(s);
  });

  it('gentle is more forgiving than normal', () => {
    const g = configFor('range', 'gentle');
    expect(g.maxHits).toBeGreaterThan(cfg.maxHits);
    expect(g.hazardSpeed).toBeLessThan(cfg.hazardSpeed);
  });

  it('shield fraction and keyboard target', () => {
    expect(shieldFraction({ ...newFlight(), hits: 1 }, cfg)).toBeCloseTo(2 / 3);
    expect(keyboardTarget({ x: 0, y: 0 }, { dx: 0, dy: 0 })).toBeNull();
    expect(keyboardTarget({ x: 0, y: 0 }, { dx: 1, dy: 0 })).toEqual({ x: 200, y: 0 });
  });
});
