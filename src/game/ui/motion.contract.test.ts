import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const UI_DIR = join(process.cwd(), 'src', 'game', 'ui');

/** Drop block and line comments so a word in a comment cannot satisfy or trigger a check. */
export function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

/**
 * Code that sets motion: a transition, an animation, smooth scrolling, or a transform. A static
 * centring transform (`translateX(-50%)`, `translate(-50%, -50%)`) is a position, not motion.
 */
const MOTION =
  /\btransition\s*[:=]|\banimation(?:-\w+)?\s*[:=]|\.animate\(|scroll-behavior\s*:|scrollBehavior\s*[:=]|behavior\s*:\s*['"]smooth|\btransform\s*[:=]\s*(?!['"`]?translate(?:X|Y)?\(-50%(?:\s*,\s*-50%)?\))/;
/** Code that reads reduced motion (the option, the data attribute or the media query). */
const READS_REDUCED = /reducedMotion|reduced-motion|prefers-reduced-motion|dataset\.motion/;
/** A header that promises no motion. */
const NO_MOTION_HEADER = /\bno (?:motion|animation)\b/i;

export function setsMotion(text: string): boolean {
  return MOTION.test(stripComments(text));
}
export function readsReducedMotion(text: string): boolean {
  return READS_REDUCED.test(stripComments(text));
}
export function claimsNoMotion(text: string): boolean {
  return NO_MOTION_HEADER.test((/\/\*[\s\S]*?\*\//.exec(text) ?? [''])[0]);
}

/** Files that set motion without reading reduced motion. Each needs a reason. */
const ALLOWLIST: Record<string, string> = {};

/** Panels whose header says they have no motion. */
const NO_MOTION_PANELS = [
  'CosmicCalendarPanel.ts',
  'DiscoveriesPanel.ts',
  'ExplorePanel.ts',
  'SoundCaption.ts',
];

const files = readdirSync(UI_DIR)
  .filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts'))
  .map((name) => ({ name, text: readFileSync(join(UI_DIR, name), 'utf8') }));

describe('motion detection (self check)', () => {
  it('spots transitions, animations, transforms and smooth scrolling', () => {
    expect(setsMotion("el.style.transition = 'opacity 1s';")).toBe(true);
    expect(setsMotion('css = "animation: spin 1s;"')).toBe(true);
    expect(setsMotion("el.style.transform = 'scale(2)';")).toBe(true);
    expect(setsMotion('x.scrollIntoView({ behavior: "smooth" });')).toBe(true);
    expect(setsMotion('html{scroll-behavior:smooth}')).toBe(true);
  });
  it('ignores comments, static centring and plain code', () => {
    expect(setsMotion('// el.style.transition = 1')).toBe(false);
    expect(setsMotion('/* animation: x */ const a = 1;')).toBe(false);
    expect(setsMotion("css = 'transform:translateX(-50%);top:1px'")).toBe(false);
    expect(setsMotion('const transitions = 3;')).toBe(false);
  });
  it('reads reduced motion only in code', () => {
    expect(readsReducedMotion('if (opts.reducedMotion) {}')).toBe(true);
    expect(readsReducedMotion("q = '(prefers-reduced-motion: reduce)'")).toBe(true);
    expect(readsReducedMotion('// reducedMotion')).toBe(false);
    expect(readsReducedMotion('const a = 1;')).toBe(false);
  });
  it('recognises a no-motion header', () => {
    expect(claimsNoMotion('/** Panel with no animation at all. */ code')).toBe(true);
    expect(claimsNoMotion('/** Panel. */ // no motion')).toBe(false);
  });
});

describe('ui motion contract', () => {
  it('finds the ui sources', () => {
    expect(files.length).toBeGreaterThan(20);
    expect(files.some((f) => setsMotion(f.text))).toBe(true);
  });

  for (const f of files) {
    if (!setsMotion(f.text) || f.name in ALLOWLIST) continue;
    it(`${f.name} reads reduced motion because it sets motion`, () => {
      expect(readsReducedMotion(f.text), `${f.name} sets motion but never reads reduced motion`).toBe(
        true,
      );
    });
  }

  for (const name of NO_MOTION_PANELS) {
    const f = files.find((x) => x.name === name);
    it(`${name} says no motion and sets none`, () => {
      expect(f, `${name} exists`).toBeDefined();
      expect(claimsNoMotion(f?.text ?? '')).toBe(true);
      expect(setsMotion(f?.text ?? '')).toBe(false);
    });
  }

  it('allowlist entries all carry a reason', () => {
    for (const [path, reason] of Object.entries(ALLOWLIST))
      expect(reason.length, path).toBeGreaterThan(10);
  });
});
