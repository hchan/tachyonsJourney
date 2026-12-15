import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const GAME_DIR = join(process.cwd(), 'src', 'game');

function listSources(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listSources(full));
    else if (name.endsWith('.ts') && !name.endsWith('.test.ts')) out.push(full);
  }
  return out;
}

/** Drop block and line comments so a word in a comment cannot satisfy or trigger a check. */
export function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

/** A DOM control made in code or in an HTML string: button, summary, input, or role=button. */
const BUTTON =
  /createElement\(\s*['"](?:button|summary|input)['"]|<(?:button|summary|input)\b|setAttribute\(\s*['"]role['"]\s*,\s*['"]button['"]|<\w+[^>]*\brole=["']button["']|\.role\s*=\s*['"]button['"]|\brole\s*:\s*['"]button['"]/g;
/** One sizing site: a min-height that is HIT-based or at least 44px, or a call to a local `sized(el)` helper (which sets it). A bare HIT_CSS import does not count. */
const SIZED =
  /min-height\s*:\s*(?:\$\{\s*HIT\w*\s*\}|(?:4[4-9]|[5-9]\d|\d{3,})px)|minHeight\s*(?:=|:)\s*(?:['"`]44px|\w*HIT)|\bsized\(\w+\)/;
/** Inputs that are not tap targets in their own right: hidden, checkbox (sized through its label) and range. */
const EXEMPT_INPUT = /(?:\.type\s*=|\btype\s*[=:]|setAttribute\(\s*['"]type['"]\s*,)\s*\\?['"](?:hidden|checkbox|range)\\?['"]/;

export interface Control {
  /** The control's creation text, then the code up to the next control. */
  segment: string;
  sized: boolean;
}

/**
 * Split the code into one segment per control (creation site up to the next one) and say
 * whether each segment has its own sizing site. Hidden, checkbox and range inputs are skipped.
 */
export function controls(text: string): Control[] {
  const code = stripComments(text);
  const hits = [...code.matchAll(BUTTON)];
  const out: Control[] = [];
  hits.forEach((m, i) => {
    const start = m.index ?? 0;
    const end = i + 1 < hits.length ? (hits[i + 1]?.index ?? code.length) : code.length;
    const segment = code.slice(start, Math.min(end, start + 1500));
    if (/^(?:createElement\(\s*['"]input|<input)/.test(m[0]) && EXEMPT_INPUT.test(segment)) return;
    out.push({ segment, sized: SIZED.test(segment) });
  });
  return out;
}

export function countButtons(text: string): number {
  return controls(text).length;
}
export function countSized(text: string): number {
  return controls(text).filter((c) => c.sized).length;
}

/** Files whose buttons are verified sized another way. Each needs a reason. */
const ALLOWLIST: Record<string, string> = {};

describe('hit-target counting (self check)', () => {
  it('ignores comments and counts per button', () => {
    expect(countSized('// HIT_CSS min-height:44px\n')).toBe(0);
    expect(countButtons("doc.createElement('button'); x.innerHTML = '<button>a</button>';")).toBe(
      2,
    );
    expect(countButtons("// doc.createElement('button')")).toBe(0);
    expect(countButtons("doc.createElement('summary'); doc.createElement('input');")).toBe(2);
    expect(countButtons("el.setAttribute('role', 'button');")).toBe(1);
    expect(countButtons('<div role="button">')).toBe(1);
    expect(countButtons('\'button, [role="button"]\'')).toBe(0);
    const two =
      "a=createElement('button'); b=createElement('button'); a.style.minHeight = HIT_CSS;";
    expect(countSized(two)).toBeLessThan(countButtons(two));
  });

  it('matches per control: one sizing site cannot cover two controls', () => {
    const two = "a=createElement('button'); a.style.minHeight = HIT_CSS; b=createElement('button');";
    expect(controls(two).map((c) => c.sized)).toEqual([true, false]);
    const stray = "a=createElement('button'); b=createElement('button'); x.minHeight = HIT_CSS;";
    expect(controls(stray).map((c) => c.sized)).toEqual([false, true]);
    const both = "a=createElement('button'); sized(a); b=createElement('button'); sized(b);";
    expect(controls(both).map((c) => c.sized)).toEqual([true, true]);
  });

  it('ignores hidden, checkbox and range inputs but not text inputs', () => {
    expect(countButtons("i=createElement('input'); i.type = 'checkbox';")).toBe(0);
    expect(countButtons("i=createElement('input'); i.type = 'range';")).toBe(0);
    expect(countButtons("i=createElement('input'); i.setAttribute('type', 'hidden');")).toBe(0);
    expect(countButtons('h = \'<input type="checkbox" id="a">\';')).toBe(0);
    expect(countButtons("i=createElement('input'); i.type = 'text';")).toBe(1);
    expect(countButtons("i=createElement('input'); j=createElement('button');")).toBe(2);
  });

  it('detects a role set by property or object literal', () => {
    expect(countButtons("el.role = 'button';")).toBe(1);
    expect(countButtons("h('div', { role: 'button' });")).toBe(1);
    expect(countButtons("el.role = 'dialog';")).toBe(0);
  });
});

describe('every DOM button has a 44px hit target', () => {
  const files = listSources(GAME_DIR)
    .map((f) => ({ path: relative(process.cwd(), f), text: readFileSync(f, 'utf8') }))
    .filter((f) => countButtons(f.text) > 0);

  it('finds the button-making files', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  for (const f of files) {
    if (f.path in ALLOWLIST) continue;
    it(`${f.path} sizes its buttons`, () => {
      const unsized = controls(f.text).filter((c) => !c.sized);
      expect(
        unsized.map((c) => c.segment.slice(0, 60)),
        `${f.path} has control(s) with no 44px sizing site of their own`,
      ).toEqual([]);
    });
  }

  it('allowlist entries all carry a reason', () => {
    for (const [path, reason] of Object.entries(ALLOWLIST))
      expect(reason.length, path).toBeGreaterThan(10);
  });
});
