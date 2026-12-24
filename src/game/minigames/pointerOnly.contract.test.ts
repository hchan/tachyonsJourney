import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Input guard: no mouse-only or touch-only listeners in src (non-test). Input goes through pointer events,
 * click, keys, or Phaser `input.on('pointer*')`, so mouse, touch and pen all work.
 * Exceptions need a reason.
 */

const SRC = join(process.cwd(), 'src');
const LEGACY_EVENTS = /(?:\bon)?(mouse|touch)(down|move|up|start|end|cancel)\b/;

/** file (relative to src, posix) -> reason. */
const ALLOWED: Readonly<Record<string, string>> = {
  'game/audio/connectSynth.ts':
    'UNLOCK_EVENTS lists touchend only as an extra audio-unlock gesture beside pointerdown, pointerup and keydown; it takes no input.',
  'game/minigames/platformer/PlatformerGame.ts':
    'mousedown is only default-prevented, so a press takes no focus; it takes no input. Pinned to that one line below.',
};

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith('.ts') && !p.endsWith('.test.ts')) out.push(p);
  }
  return out;
}

/** Offending lines in one source text. */
export function legacyHits(text: string): string[] {
  return text.split('\n').filter((l) => LEGACY_EVENTS.test(l));
}

describe('pointer-only input guard', () => {
  it('flags a mouse-only listener (self check)', () => {
    expect(legacyHits("el.addEventListener('mousedown', f);")).toHaveLength(1);
    expect(legacyHits("el.addEventListener('pointerdown', f);")).toHaveLength(0);
    expect(legacyHits('el.onmousedown = f;')).toHaveLength(1);
    expect(legacyHits('el.ontouchstart = f;')).toHaveLength(1);
  });

  it('has no mouse-only or touch-only listeners outside the allowlist', () => {
    const bad: string[] = [];
    for (const f of walk(SRC)) {
      const rel = f.slice(SRC.length + 1);
      if (rel in ALLOWED) continue;
      for (const l of legacyHits(readFileSync(f, 'utf8'))) bad.push(`${rel}: ${l.trim()}`);
    }
    expect(bad).toEqual([]);
  });

  it('allows PlatformerGame.ts its one preventDefault line and nothing else', () => {
    const text = readFileSync(join(SRC, 'game/minigames/platformer/PlatformerGame.ts'), 'utf8');
    expect(legacyHits(text).map((l) => l.trim())).toEqual([
      "b.addEventListener('mousedown', (e: MouseEvent) => e.preventDefault());",
    ]);
  });

  it('keeps every allowlist entry live, with a reason', () => {
    for (const [rel, reason] of Object.entries(ALLOWED)) {
      expect(reason.length).toBeGreaterThan(10);
      expect(legacyHits(readFileSync(join(SRC, rel), 'utf8')).length).toBeGreaterThan(0);
    }
  });
});
