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

/** Single pass: drops // and block comments but keeps string and template literals verbatim. */
function stripComments(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    const n = src[i + 1];
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c && (c === '`' || src[j] !== '\n')) {
        j += src[j] === '\\' ? 2 : 1;
      }
      out += src.slice(i, j + 1);
      i = j + 1;
    } else if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (c === '/' && n === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end < 0 ? src.length : end + 2;
      out += ' ';
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
const DIRECT =
  /(?:textContent|innerText)\s*=\s*$|button\(\s*\w+\s*,\s*$|aria-label['"]\s*,\s*$|ariaLabel\s*[:=]\s*$|\bsay\(\s*$|\b(?:label|hint)\s*:\s*$/;

/** A literal right after ? or : in a statement that assigns textContent, innerText or label. */
function isTernaryBranch(src: string, at: number): boolean {
  const head = src.slice(0, at);
  if (!/[?:]\s*$/.test(head)) return false;
  const stmt = head.slice(
    Math.max(head.lastIndexOf(';'), head.lastIndexOf('{'), head.lastIndexOf('}')) + 1,
  );
  return /\b(?:textContent|innerText|label)\s*[:=][^;]*\?/.test(stmt);
}

/** Player-visible string literals in one source text. */
export function playerStrings(source: string): string[] {
  const src = stripComments(source);
  const found: string[] = [];
  for (const m of src.matchAll(LITERAL)) {
    const text = m[1] ?? m[2] ?? m[3] ?? '';
    const before = src.slice(Math.max(0, (m.index ?? 0) - 60), m.index ?? 0);
    if (DIRECT.test(before) || isTernaryBranch(src, m.index ?? 0) || /\s/.test(text.trim())) {
      found.push(text);
    }
  }
  return found;
}

export function shameHits(source: string): string[] {
  return playerStrings(source).filter((s) => SHAMING_WORDS.test(s));
}

/** key = `<path relative to src/game>|<WORD>`; value = why the capitals are allowed for now. */
const ALLOWED_CAPS: Record<string, string> = {
  'minigames/spinpair/SpinPairGame.ts|SAME':
    'hint stresses one word in capitals; reword filed as spinpair-hint-caps',
  'minigames/spinpair/SpinPairGame.ts|DOWN':
    'hint stresses one word in capitals; reword filed as spinpair-hint-caps',
};

/**
 * Words of 3 or more capital letters (screen readers may spell them out letter by letter).
 * By design this skips single all-caps words held in constants, 2-letter words, and capitals
 * stuck to digits or `_`. Template interpolations keep only their quoted literals.
 */
function capsWords(text: string): string[] {
  const flat = text.replace(/\$\{([^}]*)\}/g, (_m, inner: string) => {
    const quoted = inner.match(/'[^']*'|"[^"]*"/g) ?? [];
    return ` ${quoted.map((q) => q.slice(1, -1)).join(' ')} `;
  });
  return flat.match(/\b[A-Z]{3,}\b/g) ?? [];
}

function capsHits(): Set<string> {
  const live = new Set<string>();
  for (const file of FILES) {
    const rel = relative(GAME, file);
    for (const s of playerStrings(readFileSync(file, 'utf8'))) {
      for (const w of capsWords(s)) live.add(`${rel}|${w}`);
    }
  }
  return live;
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

  it('player-visible strings have no all-caps words (screen readers spell them out)', () => {
    const bad = [...capsHits()].filter((k) => !ALLOWED_CAPS[k]);
    expect(bad).toEqual([]);
  });

  it('every caps allowlist entry still matches a real hit', () => {
    const live = capsHits();
    for (const [key, reason] of Object.entries(ALLOWED_CAPS)) {
      expect(reason.length, key).toBeGreaterThan(5);
      expect(live.has(key), `stale caps allowlist entry: ${key}`).toBe(true);
    }
  });

  it('self-check: capsWords flags 3+ capitals and ignores normal case', () => {
    expect(capsWords('THE BIG BANG')).toEqual(['THE', 'BIG', 'BANG']);
    expect(capsWords('The Big Bang, an AI helper')).toEqual([]);
    expect(capsWords('Made by DNA')).toEqual(['DNA']);
    expect(capsWords("${ok ? 'GREAT JOB' : 'Try'}")).toEqual(['GREAT', 'JOB']);
    expect(capsWords('left:${pct(X0, WIDTH)};')).toEqual([]);
  });

  it('self-check: fixtures with shame words fail', () => {
    expect(shameHits(`el.textContent = 'Wrong!';`)).toEqual(['Wrong!']);
    expect(shameHits(`button(doc, 'Failed', f)`)).toEqual(['Failed']);
    expect(shameHits(`this.say('Oops! You lost it')`)).toEqual(['Oops! You lost it']);
    expect(shameHits("b.setAttribute('aria-label', 'bad')")).toEqual(['bad']);
    expect(shameHits(`this.say('Wrong!')`)).toEqual(['Wrong!']);
    expect(shameHits(`const o = { label: 'Lost' };`)).toEqual(['Lost']);
    expect(shameHits(`const o = { hint: 'Failed' };`)).toEqual(['Failed']);
    expect(shameHits(`this.say('Wrong // really');`)).toEqual(['Wrong // really']);
    expect(shameHits(`const a = '/*'; el.textContent = 'Wrong'; const b = '*/';`)).toEqual([
      'Wrong',
    ]);
    expect(shameHits("el.textContent = ok ? 'Great' : 'Failed';")).toEqual(['Failed']);
    expect(shameHits("const o = { label: ok ? 'Lost' : 'Nice' };")).toEqual(['Lost']);
  });

  it('self-check: kind copy, internal names and comments pass', () => {
    expect(shameHits(`el.textContent = 'Nearly! Have another go.';`)).toEqual([]);
    expect(shameHits(`const state = 'missed'; // wrong in a comment`)).toEqual([]);
    expect(shameHits(`/* a bad idea */ const k = 'failed';`)).toEqual([]);
    expect(shameHits(`const u = 'a//b'; // wrong\nconst k = 'failed';`)).toEqual([]);
    expect(shameHits(`const k = ok ? 'failed' : 'wrong';`)).toEqual([]);
  });
});
