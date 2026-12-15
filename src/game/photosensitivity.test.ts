import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

/** Blank out comments, keeping newlines so line numbers stay right. A "//" after ":" or a quote is left alone (URLs). */
function stripComments(src: string): string {
  const blank = (s: string): string => s.replace(/[^\n]/g, ' ');
  return src
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:'"`\\])(\/\/.*)$/gm, (_m, pre: string, c: string) => pre + blank(c));
}

export function scanSource(source: string): Finding[] {
  const src = stripComments(source);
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
  // 2b. Fast looping or repeating timer events that toggle visibility or alpha (period under 333 ms).
  for (const m of src.matchAll(/\.addEvent\(/g)) {
    const body = callBody(src, m.index + m[0].length - 1);
    if (!/\b(loop|repeat)\s*:/.test(body)) continue;
    if (/\brepeat\s*:\s*0\b/.test(body) && !/\bloop\s*:\s*true/.test(body)) continue;
    if (!/\b(setVisible|visible|setAlpha|alpha)\b/.test(body)) continue;
    const d = /\bdelay\s*:\s*(\d+(?:\.\d+)?)/.exec(body);
    if (!d || Number(d[1]) < 333) {
      out.push({ rule: 'fast-event-toggle', line: lineOf(src, m.index), text: body.slice(0, 80) });
    }
  }
  // 3. Large saturated red literals (0xRRGGBB, #RRGGBB, #RRGGBBAA, #RGB: R >= c0, G and B <= 3f).
  for (const m of src.matchAll(/(?:0x([c-f][0-9a-f])([0-3][0-9a-f])([0-3][0-9a-f])|#([c-f][0-9a-f])([0-3][0-9a-f])([0-3][0-9a-f])(?:[0-9a-f]{2})?)\b/gi)) {
    out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
  }
  for (const m of src.matchAll(/#([c-f])([0-3])([0-3])\b/gi)) {
    out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
  }
  // 3b. hsl()/hsla() reds: hue within 15 degrees of 0, saturation >= 75%, lightness 35-65%.
  for (const m of src.matchAll(/\bhsla?\(\s*(\d+(?:\.\d+)?)(?:deg)?\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%/gi)) {
    const h = Number(m[1]) % 360;
    if ((h <= 15 || h >= 345) && Number(m[2]) >= 75 && Number(m[3]) >= 35 && Number(m[3]) <= 65) {
      out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
    }
  }
  // 4. Other saturated red forms: Color(r, g, b) and setRGB(r, g, b) floats, the word red, rgb()/rgba().
  for (const m of src.matchAll(/\b(?:Color|setRGB)\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*[,)]/g)) {
    if (Number(m[1]) >= 0.75 && Number(m[2]) <= 0.25 && Number(m[3]) <= 0.25) {
      out.push({ rule: 'saturated-red', line: lineOf(src, m.index), text: m[0] });
    }
  }
  for (const m of src.matchAll(/(?:['"`]|:\s*|=\s*)red\b(?!\w)(?![- ]?(?:shift|giant))/gi)) {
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

  it('does not flag red-shift, red giant or comments', () => {
    expect(scanSource("const t = 'red-shift';")).toEqual([]);
    expect(scanSource("const t = 'red giant';")).toEqual([]);
    expect(scanSource('// background: red; 0xff0000\nconst a = 1;')).toEqual([]);
    expect(scanSource('/* fill = "red" #f00 */\nconst a = 1;')).toEqual([]);
    expect(scanSource("const a = 1; // el.style.color = 'red'")).toEqual([]);
  });

  it('keeps line numbers after stripping comments', () => {
    expect(scanSource('/* a\nb */\nx = 0xff0000;').map((f) => f.line)).toEqual([3]);
  });

  it('flags short hex, 8-digit hex, setRGB and hsl reds', () => {
    expect(scanSource("c = '#f00';").map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource("c = '#ff0000cc';").map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource('col.setRGB(1, 0, 0);').map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource('col.setRGB(0.2, 0.5, 1);')).toEqual([]);
    expect(scanSource("c = 'hsl(0, 100%, 50%)';").map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource("c = 'hsla(355, 90%, 50%, 0.5)';").map((f) => f.rule)).toEqual(['saturated-red']);
    expect(scanSource("c = 'hsl(210, 100%, 50%)';")).toEqual([]);
    expect(scanSource("c = '#0f0';")).toEqual([]);
  });

  it('flags a fast looping or repeating event that toggles visibility or alpha', () => {
    const loop = 'this.time.addEvent({ delay: 100, loop: true, callback: () => s.setVisible(!s.visible) });';
    const rep = 'this.time.addEvent({ delay: 200, repeat: 9, callback: () => { s.alpha = 1 - s.alpha; } });';
    expect(scanSource(loop).map((f) => f.rule)).toEqual(['fast-event-toggle']);
    expect(scanSource(rep).map((f) => f.rule)).toEqual(['fast-event-toggle']);
  });

  it('allows slow toggles and fast events that do not toggle', () => {
    const slow = 'this.time.addEvent({ delay: 1000, loop: true, callback: () => s.setVisible(!s.visible) });';
    const other = 'this.time.addEvent({ delay: 100, loop: true, callback: () => this.tick() });';
    const once = 'this.time.addEvent({ delay: 100, callback: () => s.setVisible(false) });';
    expect(scanSource(slow)).toEqual([]);
    expect(scanSource(other)).toEqual([]);
    expect(scanSource(once)).toEqual([]);
  });

  it('every allowlist key names an existing file under src/', () => {
    for (const key of Object.keys(ALLOWLIST)) {
      const file = key.slice(0, key.lastIndexOf(':'));
      expect(existsSync(join(SRC_DIR, file)), key).toBe(true);
    }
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
