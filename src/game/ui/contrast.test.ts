import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../core/contrast';

const read = (p: string): string => readFileSync(resolve(process.cwd(), p), 'utf8');

/**
 * A CSS colour to opaque hex. A translucent colour sits over the canvas, so it is flattened onto
 * white, the worst case for the white text used here.
 */
function toHex(css: string): string {
  const c = css.trim();
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(c);
  if (m) {
    const a = m[4] === undefined ? 1 : Number(m[4]);
    const hex = [m[1], m[2], m[3]]
      .map((v) => Math.round(Number(v) * a + 255 * (1 - a)).toString(16).padStart(2, '0'))
      .join('');
    return `#${hex}`;
  }
  if (c === 'black') return '#000000';
  if (c === 'white') return '#ffffff';
  return c;
}

const COLOUR = String.raw`(#[0-9a-fA-F]{3,6}|rgba?\([^)]*\))`;

/** Value of a `prop: '...'` (TS) or `prop: ...;` (CSS) setting, or `root.style.prop = '...'`. */
function find(src: string, prop: string, from = 0): string {
  const re = new RegExp(String.raw`(?:${prop}\s*[:=]\s*'?|style\.${prop}\s*=\s*')${COLOUR}`, 'g');
  re.lastIndex = from;
  const m = re.exec(src);
  if (!m?.[1]) throw new Error(`no ${prop} colour found after ${from}`);
  return toHex(m[1]);
}

interface Pair {
  name: string;
  fg: string;
  bg: string;
}

function cssRulePair(html: string, selector: string): { fg: string; bg: string } {
  const at = html.indexOf(selector);
  if (at < 0) throw new Error(`no rule ${selector}`);
  const open = html.indexOf('{', at);
  const body = html.slice(open, html.indexOf('}', open));
  return { fg: find(body, 'color'), bg: find(body, 'background') };
}

function pairs(): Pair[] {
  const html = read('index.html');
  const out: Pair[] = [];
  const rotate = html.indexOf('#rotate-hint {', html.indexOf('@media (orientation'));
  const rotateBody = html.slice(rotate, html.indexOf('}', rotate));
  out.push({ name: 'index.html #rotate-hint', fg: find(rotateBody, 'color'), bg: find(rotateBody, 'background') });
  out.push({ name: 'index.html [role="alertdialog"]', ...cssRulePair(html, '[role="alertdialog"]') });
  out.push({ name: 'index.html #privacy-link', ...cssRulePair(html, '#privacy-link') });
  out.push({ name: 'index.html high contrast', ...cssRulePair(html, 'html[data-high-contrast="true"] section,') });
  for (const [name, file] of [
    ['DialogueBox', 'src/game/ui/DialogueBox.ts'],
    ['SettingsPanel', 'src/game/ui/SettingsPanel.ts'],
    ['FatalMessage', 'src/game/ui/FatalMessage.ts'],
    ['EndingScene', 'src/game/scenes/EndingScene.ts'],
    ['ResultScene', 'src/game/scenes/ResultScene.ts'],
  ] as const) {
    const src = read(file);
    out.push({ name, fg: find(src, 'color'), bg: find(src, 'background') });
  }
  return out;
}

describe('DOM text contrast (WCAG AA, 4.5:1)', () => {
  const all = pairs();

  it('finds every expected text box', () => {
    expect(all.map((p) => p.name)).toHaveLength(9);
  });

  for (const p of all) {
    it(`${p.name}: ${p.fg} on ${p.bg}`, () => {
      expect(contrastRatio(p.fg, p.bg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
