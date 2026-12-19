import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MINIGAME_SCENES } from './scenes/minigameMap';
import { SceneKey } from './scenes/keys';

/**
 * docs/KEYBOARD.md, Mini-games table, against the scene sources: every documented key is a key
 * literal in that scene's source, and the "holds" / "once per press" wording agrees with the
 * ALLOWED_HELD list in heldKey.contract.test.ts (read as text; that file is not imported).
 */

const ROOT = join(__dirname, '..', '..');
const MG = join(__dirname, 'minigames');

/** Scene key -> [class name, source file under minigames/]. */
const SCENES: Readonly<Record<string, readonly [string, string]>> = {
  [SceneKey.Spin]: ['SpinPairGame', 'spinpair/SpinPairGame.ts'],
  [SceneKey.Dodge]: ['DodgeGame', 'dodge/DodgeGame.ts'],
  [SceneKey.Fusion]: ['FusionGame', 'fusion/FusionGame.ts'],
  [SceneKey.Kitchen]: ['StarKitchenGame', 'kitchen/StarKitchenGame.ts'],
  [SceneKey.Platformer]: ['PlatformerGame', 'platformer/PlatformerGame.ts'],
  [SceneKey.ColourPick]: ['ColourPickGame', 'colourpick/ColourPickGame.ts'],
  [SceneKey.Barcode]: ['StarBarcodeGame', 'barcode/StarBarcodeGame.ts'],
  [SceneKey.Zone]: ['ZoneBandGame', 'zone/ZoneBandGame.ts'],
  [SceneKey.Timing]: ['TimingRingGame', 'timing/TimingRingGame.ts'],
  [SceneKey.Ratio]: ['RatioMixerGame', 'ratio/RatioMixerGame.ts'],
  [SceneKey.Redshift]: ['RedshiftGame', 'redshift/RedshiftGame.ts'],
  [SceneKey.Force]: ['ForceGame', 'force/ForceGame.ts'],
  [SceneKey.Fossils]: ['FossilLayersGame', 'fossils/FossilLayersGame.ts'],
  [SceneKey.StringPath]: ['StringGame', 'string/StringGame.ts'],
};

interface Row {
  ids: string[];
  keys: string[];
  what: string;
}

/** Doc key names as written in the Keys cell. */
function cellKeys(cell: string): string[] {
  const out: string[] = [];
  for (const raw of cell.split(/[;,]|\bor\b/)) {
    const t = raw
      .replace(/\bon a focused .*$/, '')
      .replace(/\barrows?\b/i, '')
      .trim();
    if (t === '') continue;
    if (/^keys$/i.test(t)) out.push('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
    else if (/^(Up|Down|Left|Right)$/.test(t)) out.push('Arrow' + t);
    else out.push(t);
  }
  return [...new Set(out)];
}

export function miniGameRows(doc: string): Row[] {
  const start = doc.indexOf('## Mini-games');
  const next = doc.indexOf('\n## ', start + 1);
  const section = start < 0 ? '' : doc.slice(start, next < 0 ? undefined : next);
  const rows: Row[] = [];
  for (const line of section.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').map((c) => c.trim());
    const ids = [...(cells[1] ?? '').matchAll(/`([^`]+)`/g)].map((m) => m[1] as string);
    if (ids.length === 0) continue;
    rows.push({ ids, keys: cellKeys(cells[2] ?? ''), what: cells[3] ?? '' });
  }
  return rows;
}

/** The literal spellings a source may use for one documented key. */
function spellings(key: string): string[] {
  const arrow = /^Arrow(Up|Down|Left|Right)$/.exec(key);
  if (arrow) return [key, (arrow[1] as string).toUpperCase()];
  if (key === 'Space') return [' ', 'SPACE'];
  if (key === 'Enter') return ['Enter', 'ENTER'];
  if (key === 'Escape') return ['Escape', 'ESC'];
  if (/^[1-6]$/.test(key))
    return [key, ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'][Number(key) - 1] as string];
  return [key.toUpperCase(), key.toLowerCase()];
}

/** True when the source holds the key as a quoted literal, bare or as `keydown-NAME`. */
export function hasKeyLiteral(src: string, key: string): boolean {
  return spellings(key).some((s) => {
    const esc = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // A quoted literal, bare or as `keydown-NAME`, or an unquoted object key (`ArrowUp: [..]`).
    return (
      new RegExp(`['"\`](?:key(?:down|up)-)?${esc}['"\`]`).test(src) ||
      new RegExp(`\\b${esc}\\s*:`).test(src)
    );
  });
}

/** ALLOWED_HELD in heldKey.contract.test.ts: class -> keys, with Space as 'Space'. */
export function allowedHeld(
  test: string,
): Record<string, { loose: string[]; focusedOnly: string[] }> {
  const a = test.indexOf('const ALLOWED_HELD');
  const b = test.indexOf('\n};', a);
  const body = test.slice(a, b);
  const out: Record<string, { loose: string[]; focusedOnly: string[] }> = {};
  let cls = '';
  for (const line of body.split('\n')) {
    const c = /^ {2}(\w+): /.exec(line);
    if (c) {
      cls = c[1] as string;
      out[cls] = { loose: [], focusedOnly: [] };
      if (/Object\.fromEntries\(ARROWS/.test(line))
        out[cls]?.loose.push('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
      continue;
    }
    const k = /^ {4}(?:'([^']+)'|(\w+)): /.exec(line);
    if (k && cls) {
      const raw = (k[1] ?? k[2]) as string;
      const name = raw === ' ' ? 'Space' : raw.length === 1 ? raw.toUpperCase() : raw;
      const focused = /^ {4}\S+: \{\s*$/.test(line);
      (focused ? out[cls]?.focusedOnly : out[cls]?.loose)?.push(name);
    }
  }
  return out;
}

const norm = (k: string): string => (k.length === 1 ? k.toUpperCase() : k);

const UNDOCUMENTED = 'allowed to hold in heldKey.contract.test.ts but the row never says holds: ';

/** Doc problems in one row, as readable strings. Empty when the row is true to the sources. */
export function rowProblems(
  row: Row,
  src: string,
  held: { loose: string[]; focusedOnly: string[] } | undefined,
): string[] {
  const bad: string[] = [];
  for (const k of row.keys)
    if (!hasKeyLiteral(src, k)) bad.push(`key ${k} has no literal in the source`);
  const keys = row.keys.map(norm);
  const looseHeld = keys.filter((k) => held?.loose.includes(k === ' ' ? 'Space' : k));
  const says = {
    holds: /\bholds?\b|while held|may jump again/.test(row.what),
    once: /once per press/.test(row.what),
  };
  if (says.holds && looseHeld.length === 0)
    bad.push('says holds, but no listed key is allowed to hold');
  if (says.once && !says.holds && looseHeld.length === keys.length)
    bad.push(`says once per press only, but ${looseHeld.join(', ')} may hold`);
  if (!says.holds && looseHeld.length > 0) bad.push(UNDOCUMENTED + looseHeld.join(', '));
  return bad;
}

const doc = readFileSync(join(ROOT, 'docs', 'KEYBOARD.md'), 'utf8');
const heldSrc = readFileSync(join(MG, 'heldKey.contract.test.ts'), 'utf8');
const HELD = allowedHeld(heldSrc);
const rows = miniGameRows(doc);

describe('docs/KEYBOARD.md Mini-games table matches the scene sources', () => {
  it('has a row for every id in MINIGAME_SCENES, and only those', () => {
    const documented = rows.flatMap((r) => r.ids).sort();
    expect(documented).toEqual(Object.keys(MINIGAME_SCENES).sort());
  });

  it('the checkers catch a planted false key and a planted wrong hold claim', () => {
    expect(hasKeyLiteral("kb.on('keydown-H', f);", 'H')).toBe(true);
    expect(hasKeyLiteral("kb.on('keydown-H', f);", 'Z')).toBe(false);
    expect(hasKeyLiteral("['UP', 'up']", 'ArrowUp')).toBe(true);
    expect(hasKeyLiteral('const x = 1;', '1')).toBe(false);
    const row = { ids: ['x'], keys: ['H', 'Q'], what: 'Tap; once per press' };
    expect(rowProblems(row, "'keydown-H'", undefined)).toEqual([
      'key Q has no literal in the source',
    ]);
    const holdy = { ids: ['x'], keys: ['H'], what: 'Steer; holds' };
    expect(rowProblems(holdy, "'keydown-H'", { loose: [], focusedOnly: [] })).toHaveLength(1);
    const once = { ids: ['x'], keys: ['H'], what: 'Tap; once per press' };
    expect(rowProblems(once, "'keydown-H'", { loose: ['H'], focusedOnly: [] })).toHaveLength(2);
    const mixed = { ids: ['x'], keys: ['H', 'J'], what: 'Fire (once per press)' };
    expect(
      rowProblems(mixed, "'keydown-H' 'keydown-J'", { loose: ['H'], focusedOnly: [] }),
    ).toHaveLength(1);
    expect(allowedHeld(heldSrc).DodgeGame?.loose).toContain('ArrowLeft');
    expect(allowedHeld(heldSrc).PlatformerGame?.loose).toContain('Space');
  });

  for (const row of rows) {
    for (const id of row.ids) {
      const scene = MINIGAME_SCENES[id];
      const entry = scene ? SCENES[scene] : undefined;
      it(`${id}: documented keys and hold wording match the source`, () => {
        expect(entry, `no scene source known for ${id}`).toBeDefined();
        const [cls, file] = entry as readonly [string, string];
        const src = readFileSync(join(MG, file), 'utf8');
        expect(rowProblems(row, src, HELD[cls])).toEqual([]);
      });
    }
  }
});
