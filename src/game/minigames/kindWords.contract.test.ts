import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHAMING_WORDS } from '../../core/kindWords';

/**
 * Shame-word check over strings written in scene code. Story data is checked elsewhere; this
 * scans the source of src/game/minigames/** and ResultScene.ts for player-visible strings:
 * any literal that is a textContent/innerText value, a button label, an aria-label, a say( argument or a label:/hint: value, plus any
 * other multi-word literal (prose). Single-word internal names such as 'missed' are skipped.
 * Comments and test files are not scanned. The wording is the owner's: a real hit goes in
 * ALLOWED with a reason (and is filed for the owner), never silently edited here.
 */

const ROOT = join(__dirname, '..', '..', '..');
const GAME = join(ROOT, 'src', 'game');

/** key = `<path relative to src/game>|<the string>`; value = why it is allowed for now. */
const ALLOWED: Record<string, string> = {
  'minigames/platformer/PlatformerGame.ts|Garry has lost some energy. He is now ${st.phrase}.':
    "describes Garry's energy, not the child; owner to confirm the wording (filed in followups)",
  'scenes/EndingScene.ts|EndingScene: backdrop unmount failed':
    'developer console warning, not shown to the child; owner to confirm (filed in followups)',
  'scenes/storyStage.ts|storyStage: 3D backdrop failed, using the star field':
    'developer console warning, not shown to the child; owner to confirm (filed in followups)',
  'ui/FatalMessage.ts|Something went wrong and the game could not carry on. Nothing is broken for good. Press the button to try again.':
    'child-visible crash message; says the game failed, not the child, and offers retry; owner to confirm wording (filed in followups)',
};

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'testing') walk(p, out);
    } else if (/\.ts$/.test(name) && !/\.test\.ts$/.test(name)) out.push(p);
  }
  return out;
}

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
const DIRECT =
  /(?:textContent|innerText)\s*=\s*$|button\(\s*\w+\s*,\s*$|aria-label['"]\s*,\s*$|ariaLabel\s*[:=]\s*$|\bsay\(\s*$|\b(?:label|hint)\s*:\s*$/;

/** Player-visible string literals in one source text. */
export function playerStrings(source: string): string[] {
  const src = stripComments(source);
  const found: string[] = [];
  for (const m of src.matchAll(LITERAL)) {
    const text = m[1] ?? m[2] ?? m[3] ?? '';
    const before = src.slice(Math.max(0, (m.index ?? 0) - 60), m.index ?? 0);
    if (DIRECT.test(before) || /\s/.test(text.trim())) found.push(text);
  }
  return found;
}

export function shameHits(source: string): string[] {
  return playerStrings(source).filter((s) => SHAMING_WORDS.test(s));
}

const FILES = walk(GAME);

describe('kind words in scene code', () => {
  it('finds source files to scan', () => {
    expect(FILES.length).toBeGreaterThan(10);
  });

  it('player-visible strings carry no shame words (unless allowlisted with a reason)', () => {
    const bad: string[] = [];
    for (const file of FILES) {
      const rel = relative(GAME, file);
      for (const s of shameHits(readFileSync(file, 'utf8'))) {
        if (!ALLOWED[`${rel}|${s}`]) bad.push(`${rel}: ${s}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('every allowlist entry still matches a real hit', () => {
    const live = new Set<string>();
    for (const file of FILES) {
      const rel = relative(GAME, file);
      for (const s of shameHits(readFileSync(file, 'utf8'))) live.add(`${rel}|${s}`);
    }
    for (const [key, reason] of Object.entries(ALLOWED)) {
      expect(reason.length, key).toBeGreaterThan(5);
      expect(live.has(key), `stale allowlist entry: ${key}`).toBe(true);
    }
  });

  it('self-check: fixtures with shame words fail', () => {
    expect(shameHits(`el.textContent = 'Wrong!';`)).toEqual(['Wrong!']);
    expect(shameHits(`button(doc, 'Failed', f)`)).toEqual(['Failed']);
    expect(shameHits(`this.say('Oops! You lost it')`)).toEqual(['Oops! You lost it']);
    expect(shameHits("b.setAttribute('aria-label', 'bad')")).toEqual(['bad']);
    expect(shameHits(`this.say('Wrong!')`)).toEqual(['Wrong!']);
    expect(shameHits(`const o = { label: 'Lost' };`)).toEqual(['Lost']);
    expect(shameHits(`const o = { hint: 'Failed' };`)).toEqual(['Failed']);
  });

  it('self-check: kind copy, internal names and comments pass', () => {
    expect(shameHits(`el.textContent = 'Nearly! Have another go.';`)).toEqual([]);
    expect(shameHits(`const state = 'missed'; // wrong in a comment`)).toEqual([]);
    expect(shameHits(`/* a bad idea */ const k = 'failed';`)).toEqual([]);
  });
});
