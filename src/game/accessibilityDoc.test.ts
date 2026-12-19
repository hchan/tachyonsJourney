import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HIT_CSS } from '../core/uiScale';
import { MINIGAME_SCENES } from './scenes/minigameMap';
import { SceneKey } from './scenes/keys';

const ROOT = join(__dirname, '..', '..');
const DOC = join(ROOT, 'docs', 'ACCESSIBILITY.md');
const PLATFORMER = join(__dirname, 'minigames', 'platformer', 'PlatformerGame.ts');
/** Directories a Source column path may be relative to. */
const SOURCE_DIRS = [
  join(__dirname, 'minigames'),
  join(__dirname, 'ui'),
  __dirname,
];

/** The "Mini-game keyboard controls" table rows (after the header and rule). */
function auditRows(doc: string): string[] {
  const start = doc.indexOf('| Mini-game | Keys | Source |');
  if (start < 0) return [];
  const lines = doc.slice(start).split('\n').slice(2);
  const end = lines.findIndex((l) => !l.startsWith('|'));
  return end < 0 ? lines : lines.slice(0, end);
}

/** Source column paths (backticked, comma separated) that exist in none of the known dirs. */
export function missingSources(doc: string): string[] {
  const rows = auditRows(doc);
  if (rows.length === 0) return ['<audit table not found>'];
  const missing: string[] = [];
  for (const row of rows) {
    const source = row.split('|')[3] ?? '';
    const paths = [...source.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
    if (paths.length === 0) missing.push(`<no source in: ${row}>`);
    for (const p of paths) {
      if (!SOURCE_DIRS.some((d) => existsSync(join(d, p)))) missing.push(p);
    }
  }
  return missing;
}

/** Every backticked `src/...` path in the doc that does not exist (a glob needs its directory). */
export function missingSrcPaths(doc: string): string[] {
  const paths = [...doc.matchAll(/`(src\/[^`\s]+)`/g)].map((m) => m[1]!);
  return [...new Set(paths)].filter((p) => {
    const target = p.includes('*') ? dirname(p) : p;
    return !existsSync(join(ROOT, target));
  });
}

/** Scene key -> source file (under minigames/) of its scene class; a table row names it in Source. */
const SCENE_SOURCE: Readonly<Record<string, string>> = {
  [SceneKey.Spin]: 'spinpair/SpinPairGame.ts',
  [SceneKey.Dodge]: 'dodge/DodgeGame.ts',
  [SceneKey.Fusion]: 'fusion/FusionGame.ts',
  [SceneKey.Kitchen]: 'kitchen/StarKitchenGame.ts',
  [SceneKey.Platformer]: 'platformer/PlatformerGame.ts',
  [SceneKey.ColourPick]: 'colourpick/ColourPickGame.ts',
  [SceneKey.Barcode]: 'barcode/StarBarcodeGame.ts',
  [SceneKey.Zone]: 'zone/ZoneBandGame.ts',
  [SceneKey.Timing]: 'timing/TimingRingGame.ts',
  [SceneKey.Ratio]: 'ratio/RatioMixerGame.ts',
  [SceneKey.Redshift]: 'redshift/RedshiftGame.ts',
  [SceneKey.Force]: 'force/ForceGame.ts',
  [SceneKey.Fossils]: 'fossils/FossilLayersGame.ts',
  [SceneKey.StringPath]: 'string/StringGame.ts',
};

/** Scenes in MINIGAME_SCENES whose source file is named in no row of the audit table. */
export function scenesWithoutRow(doc: string): string[] {
  const rowText = auditRows(doc).join('\n');
  const keys = [...new Set(Object.values(MINIGAME_SCENES))];
  return keys.filter((k) => {
    const src = SCENE_SOURCE[k];
    return src === undefined || !rowText.includes('`' + src + '`');
  });
}

describe('docs/ACCESSIBILITY.md', () => {
  const doc = readFileSync(DOC, 'utf8');

  it('the audit table Source paths exist', () => {
    expect(missingSources(doc)).toEqual([]);
  });

  it('every scene class in MINIGAME_SCENES has a keyboard table row', () => {
    expect(scenesWithoutRow(doc)).toEqual([]);
  });

  it('the keyboard table drops the stale audit date and lists the Kitchen picked cue', () => {
    expect(doc).not.toContain('audit of master, 2026-12-01');
    expect(doc).toContain('aria-label` ends with ", picked"');
  });

  it('a table without the Force row is caught', () => {
    expect(scenesWithoutRow(doc.replace('force/ForceGame.ts', 'force/Gone.ts'))).toEqual([SceneKey.Force]);
  });

  it('every backticked src/ path exists', () => {
    expect(missingSrcPaths(doc)).toEqual([]);
  });

  it('44 px matches HIT_CSS and the platformer buttons; 72 px matches the platformer buttons', () => {
    expect(doc).toContain('at least 44 px');
    expect(doc).toContain('72 px by default');
    expect(HIT_CSS).toContain('44px');
    const src = readFileSync(PLATFORMER, 'utf8');
    expect(src).toContain('min-width:44px;min-height:44px');
    expect(src).toContain('width:72px;height:72px');
  });

  it('the helpers catch a planted bad source and a planted bad src path', () => {
    expect(missingSources(doc.replace('timing/TimingRingGame.ts', 'timing/Gone.ts'))).toEqual(['timing/Gone.ts']);
    expect(missingSrcPaths(doc + '\n`src/core/nope.ts`')).toEqual(['src/core/nope.ts']);
  });
});
