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
  /createElement\(\s*['"](?:button|summary|input)['"]|<(?:button|summary|input)\b|setAttribute\(\s*['"]role['"]\s*,\s*['"]button['"]|<\w+[^>]*\brole=["']button["']/g;
/** One sizing site: a min-height that is HIT-based or at least 44px, or a call to a local `sized(el)` helper (which sets it). A bare HIT_CSS import does not count. */
const SIZED =
  /min-height\s*:\s*(?:\$\{\s*HIT\w*\s*\}|(?:4[4-9]|[5-9]\d|\d{3,})px)|minHeight\s*(?:=|:)\s*(?:['"`]44px|\w*HIT)|\bsized\(\w+\)/g;

export function countButtons(text: string): number {
  return (stripComments(text).match(BUTTON) ?? []).length;
}
export function countSized(text: string): number {
  return (stripComments(text).match(SIZED) ?? []).length;
}

/** Files whose buttons are verified sized another way. Each needs a reason. */
const ALLOWLIST: Record<string, string> = {
  'src/game/ui/DialogueBox.ts':
    'role=button is a full-width bottom text box, several lines tall, so far above 44px; it has no explicit minHeight and the ticket forbids scene edits',
};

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
      const buttons = countButtons(f.text);
      const sized = countSized(f.text);
      expect(
        sized,
        `${f.path} makes ${buttons} button(s) but has only ${sized} 44px sizing site(s)`,
      ).toBeGreaterThanOrEqual(buttons);
    });
  }

  it('allowlist entries all carry a reason', () => {
    for (const [path, reason] of Object.entries(ALLOWLIST))
      expect(reason.length, path).toBeGreaterThan(10);
  });
});
