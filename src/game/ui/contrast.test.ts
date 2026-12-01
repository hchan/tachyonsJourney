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
      .map((v) =>
        Math.round(Number(v) * a + 255 * (1 - a))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
    return `#${hex}`;
  }
  if (c === 'black') return '#000000';
  if (c === 'white') return '#ffffff';
  return c;
}

const COLOUR = String.raw`(#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\([^)]*\))`;

/** Value of a `prop: '...'` (TS) or `prop: ...;` (CSS) setting, or `root.style.prop = '...'`. */
function find(src: string, prop: string, from = 0): string {
  const re = new RegExp(
    String.raw`(?:(?<![-\w])${prop}\s*[:=]\s*'?|style\.${prop}\s*=\s*')${COLOUR}`,
    'g',
  );
  re.lastIndex = from;
  const m = re.exec(src);
  if (!m?.[1]) throw new Error(`no ${prop} colour found after ${from}`);
  return toHex(m[1]);
}

/** The lines around the first `color`/`background` setting, up to a blank line or a brace. */
function styleBlock(src: string): string {
  const lines = src.split('\n');
  const at = lines.findIndex((l) =>
    /(?<![-\w])(?:color|background)\s*[:=]|style\.(?:color|background)\s*=/.test(l),
  );
  if (at < 0) throw new Error('no style block found');
  const stop = (l: string): boolean => l.trim() === '' || /[{}]/.test(l);
  let a = at;
  let b = at;
  while (a > 0 && !stop(lines[a - 1] ?? '')) a--;
  while (b < lines.length - 1 && !stop(lines[b + 1] ?? '')) b++;
  return lines.slice(a, b + 1).join('\n');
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
  out.push({
    name: 'index.html #rotate-hint',
    fg: find(rotateBody, 'color'),
    bg: find(rotateBody, 'background'),
  });
  out.push({
    name: 'index.html [role="alertdialog"]',
    ...cssRulePair(html, '[role="alertdialog"]'),
  });
  out.push({ name: 'index.html #privacy-link', ...cssRulePair(html, '#privacy-link') });
  out.push({
    name: 'index.html high contrast',
    ...cssRulePair(html, 'html[data-high-contrast="true"] section,'),
  });
  // The shared dialog rule styles the Fact book, PauseMenu, ChapterSelectPanel, CreditsPanel and
  // ConfirmDialog (role=dialog / alertdialog). Match it from its own line, not the high-contrast rule.
  const dialogAt = html.indexOf('\n      [role="dialog"],\n      [role="alertdialog"] {');
  if (dialogAt < 0) throw new Error('no shared dialog rule');
  const dialogBody = html.slice(html.indexOf('{', dialogAt), html.indexOf('}', dialogAt));
  out.push({
    name: 'index.html dialog panels (FactBook, PauseMenu, ChapterSelect, Credits, ConfirmDialog)',
    fg: find(dialogBody, 'color'),
    bg: find(dialogBody, 'background'),
  });
  for (const [name, file] of [
    ['DialogueBox', 'src/game/ui/DialogueBox.ts'],
    ['SettingsPanel', 'src/game/ui/SettingsPanel.ts'],
    ['FatalMessage', 'src/game/ui/FatalMessage.ts'],
    ['EndingScene', 'src/game/scenes/EndingScene.ts'],
    ['ResultScene', 'src/game/scenes/ResultScene.ts'],
    ['SoundCaption', 'src/game/ui/SoundCaption.ts'],
    ['mini-game attempt panel', 'src/game/minigames/attemptPanel.ts'],
    ['ColourPick swatch button', 'src/game/minigames/colourpick/ColourPickGame.ts'],
  ] as const) {
    const src = styleBlock(read(file));
    out.push({ name, fg: find(src, 'color'), bg: find(src, 'background') });
  }
  return out;
}

describe('colour lookup', () => {
  it('does not pick up border-color or outline-color', () => {
    const css = 'border-color: #ff0000; outline-color: #00ff00; color: #123456;';
    expect(find(css, 'color')).toBe('#123456');
    expect(() => find('border-color: #ff0000;', 'color')).toThrow();
  });

  it('accepts only 3 or 6 digit hex', () => {
    expect(() => find('color: #12345;', 'color')).toThrow();
    expect(find('color: #abc;', 'color')).toBe('#abc');
  });
});

/**
 * Pairs known to fall under 4.5:1. Colours are not changed here: each entry is a finding for a
 * fix ticket. Empty today (every checked pair passes). Remove the entry when the colour is fixed.
 */
const KNOWN_LOW: ReadonlySet<string> = new Set<string>();

describe('DOM text contrast (WCAG AA, 4.5:1)', () => {
  const all = pairs();

  it('finds every expected text box', () => {
    expect(all.map((p) => p.name)).toHaveLength(13);
  });

  it('covers the Fact book, PauseMenu, ChapterSelectPanel, CreditsPanel, ConfirmDialog, SoundCaption and mini-game overlays', () => {
    const names = all.map((p) => p.name).join('|');
    for (const w of [
      'FactBook',
      'PauseMenu',
      'ChapterSelect',
      'Credits',
      'ConfirmDialog',
      'SoundCaption',
      'attempt panel',
      'ColourPick',
    ]) {
      expect(names).toContain(w);
    }
  });

  for (const p of all) {
    const check = KNOWN_LOW.has(p.name) ? it.fails : it;
    check(`${p.name}: ${p.fg} on ${p.bg}`, () => {
      expect(contrastRatio(p.fg, p.bg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
