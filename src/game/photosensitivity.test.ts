import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Photosensitivity guard (project rule: at most 3 flashes per second, no large
 * saturated red, fade instead of cutting, respect reduced motion).
 * Read-only scan of src/game (non-test files) at test time.
 */

const GAME_DIR = __dirname;
const SRC_DIR = join(__dirname, '..');
const THREE_DIR = join(SRC_DIR, 'three');

/** Minimum duration of one alpha tween leg. 2 legs per cycle at 500 ms = 1 cycle/s. */
export const MIN_REPEAT_ALPHA_MS = 500;

/**
 * Allowlist: `<path under src>:<rule>` (e.g. `game/x.ts:saturated-red`) -> reason. The reason must name canFlash
 * or reduced motion. Keep empty unless a real exception exists.
 */
export const ALLOWLIST: Readonly<Record<string, string>> = {};

export interface Finding {
  readonly rule: string;
  readonly line: number;
  readonly text: string;
}

function lineOf(src: string, index: number): number {
  return src.slice(0, index).split('\n').length;
}

/** Text of the balanced (...) call starting at the "(" at `open`. */
function callBody(src: string, open: number): string {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '(') depth++;
    else if (src[i] === ')' && --depth === 0) return src.slice(open, i + 1);
  }
  return src.slice(open);
}

export function scanSource(src: string): Finding[] {
  const out: Finding[] = [];
  // 1. Camera flash/shake. `this.flash()` (a scene's own method) is not a camera effect.
  for (const m of src.matchAll(/(?<!\bthis)\.(flash|shake)\(/g)) {
    out.push({ rule: `camera-${m[1]}`, line: lineOf(src, m.index), text: m[0] });
  }
  // 2. Repeating or yoyo alpha tweens with a short or non-literal duration.
  for (const m of src.matchAll(/\.(?:add|addCounter|chain)\(/g)) {
    const body = callBody(src, m.index + m[0].length - 1);
    if (!/\balpha\b/.test(body) || !/\b(yoyo|repeat)\s*:/.test(body)) continue;
    if (/\brepeat\s*:\s*0\b/.test(body) && !/\byoyo\s*:\s*true/.test(body)) continue;
    const d = /\bduration\s*:\s*(\d+(?:\.\d+)?)/.exec(body);
    if (!d || Number(d[1]) < MIN_REPEAT_ALPHA_MS) {
      out.push({ rule: 'short-repeat-alpha', line: lineOf(src, m.index), text: body.slice(0, 80) });
    }
  }
  // 3. Large saturated red literals (0xRRGGBB or #RRGGBB: R >= c0, G and B <= 3f).
  for (const m of src.matchAll(/(?:0x|#)([c-f][0-9a-f])([0-3][0-9a-f])([0-3][0-9a-f])\b/gi)) {
    out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
  }
  // 4. Other saturated red forms: Color(r, g, b) floats, the word red, rgb()/rgba().
  for (const m of src.matchAll(/\bColor\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*[,)]/g)) {
    if (Number(m[1]) >= 0.75 && Number(m[2]) <= 0.25 && Number(m[3]) <= 0.25) {
      out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
    }
  }
  for (const m of src.matchAll(/(?:['"`]|:\s*|=\s*)red\b(?!\w)/gi)) {
    out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
  }
  for (const m of src.matchAll(/\brgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi)) {
    if (Number(m[1]) >= 200 && Number(m[2]) <= 63 && Number(m[3]) <= 63) {
      out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
    }
  }
  return out;
}

function sourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) files.push(...sourceFiles(p));
    else if (/\.ts$/.test(e.name) && !/\.test\.ts$/.test(e.name)) files.push(p);
  }
  return files;
}

describe('photosensitivity guard', () => {
  it('flags a camera flash', () => {
    expect(scanSource('this.cameras.main.flash(250, 255, 255, 255);').map((f) => f.rule)).toEqual(['camera-flash']);
  });

  it('flags a camera shake', () => {
    expect(scanSource('cam.shake(100);').map((f) => f.rule)).toEqual(['camera-shake']);
  });

  it('allows a scene method called flash', () => {
    expect(scanSource('this.flash();')).toEqual([]);
  });

  it('flags a fast alpha strobe', () => {
    const bad = 'this.tweens.add({ targets: s, alpha: 0, duration: 100, yoyo: true, repeat: -1 });';
    expect(scanSource(bad).map((f) => f.rule)).toEqual(['short-repeat-alpha']);
  });

  it('flags a repeating alpha tween with a computed duration', () => {
    const bad = 'this.tweens.add({ targets: s, alpha: 0, duration: d, repeat: -1 });';
    expect(scanSource(bad).map((f) => f.rule)).toEqual(['short-repeat-alpha']);
  });

  it('allows a slow twinkle and a one-shot fade', () => {
    const slow = 'this.tweens.add({ targets: s, alpha: 0.25, duration: 1500 + p, yoyo: true, repeat: -1 });';
    const once = 'this.tweens.add({ targets: s, alpha: 0, duration: 100, onComplete: f });';
    expect(scanSource(slow)).toEqual([]);
    expect(scanSource(once)).toEqual([]);
  });

  it('flags a saturated red fill', () => {
    expect(scanSource('add.rectangle(0, 0, 9, 9, 0xff0000);').map((f) => f.rule)).toEqual(['saturated-red']);
  });

  it('flags a three.js Color of saturated red', () => {
    expect(scanSource('new THREE.Color(1, 0, 0);').map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource('new Color(0.9, 0.1, 0.05)').map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource('new Color(0.2, 0.5, 1)')).toEqual([]);
  });

  it('flags the word red used as a colour', () => {
    expect(scanSource("el.style.color = 'red';").map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource('a { background: red; }').map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource("const reduced = 'reduced';")).toEqual([]);
  });

  it('flags a saturated rgb() red', () => {
    expect(scanSource('fill = "rgb(255, 0, 0)";').map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource('fill = "rgba(220,30,60,0.5)";').map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource('fill = "rgb(255, 128, 0)";')).toEqual([]);
  });

  it('the real src/game and src/three have no unlisted violations', () => {
    const bad: string[] = [];
    const files = [...sourceFiles(GAME_DIR), ...sourceFiles(THREE_DIR)];
    for (const file of files) {
      const rel = relative(SRC_DIR, file);
      for (const f of scanSource(readFileSync(file, 'utf8'))) {
        if (ALLOWLIST[`${rel}:${f.rule}`]) continue;
        bad.push(`${rel}:${f.line} ${f.rule} ${f.text}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('every allowlist entry names canFlash or reduced motion', () => {
    for (const reason of Object.values(ALLOWLIST)) expect(reason).toMatch(/canFlash|reduced[- ]motion/i);
  });
});
