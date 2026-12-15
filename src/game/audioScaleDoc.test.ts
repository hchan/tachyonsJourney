import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MASTER_CAP } from '../core/audio/mix';

const root = resolve(__dirname, '../..');
const read = (rel: string): string => readFileSync(join(root, rel), 'utf8');

/** All non-test TypeScript source under the given dirs, joined. */
const sourceOf = (...dirs: string[]): string => {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.ts$/.test(name) && !/\.test\.ts$/.test(name)) out.push(readFileSync(p, 'utf8'));
    }
  };
  for (const d of dirs) walk(join(root, d));
  return out.join('\n');
};

const SRC = sourceOf('src', 'tools');

/** Backticked repo paths (src/, tools/, docs/, index.html) a doc names. */
const pathsIn = (text: string): string[] => {
  const found = [...text.matchAll(/`((?:src|tools|docs)\/[^`\s<>*]+|index\.html)`/g)].map((m) => m[1] ?? '');
  return [...new Set(found)];
};

const DOCS = ['docs/AUDIO.md', 'docs/UI-SCALE.md', 'docs/PERFORMANCE.md'] as const;

// Identifiers each doc relies on; every one must still be defined or used in src or tools.
const NAMES: Readonly<Record<(typeof DOCS)[number], readonly string[]>> = {
  'docs/AUDIO.md': [
    'SynthHost', 'connectSynth', 'connectPadRouter', 'connectCueRouter', 'CHAPTER_PADS', 'PadRecipe',
    'PadFlowEvent', 'setPad', 'setEnabled', 'setVolume', 'setEffectsEnabled', 'setMusicEnabled', 'unlock',
    'SOUND_CUE_EVENT', 'SOUND_CUE_STOP_EVENT', 'BIGBANG_CUE_GROUP', 'OutcomeCueId', 'harmonicFreqs',
    'harmonicLayers', 'HARMONIC_CEILING_HZ', 'stringNoteCue', 'STRING_NOTE_COUNT', 'stringNoteId',
    'reducedLayers', 'onFlowChange', 'exitToTitle', 'isMuted', 'MASTER_CAP',
  ],
  'docs/UI-SCALE.md': [
    'computeUiScale', 'HIT_CSS', 'uiFont', 'uiRootFor', 'createStageFrame', 'applySettings', 'createShell',
    'TEXT_SCALE', 'textScale', 'TextSize', 'textSize', 'data-text-size', 'panelProblems', '--ui-scale',
    '--stage-w', '--stage-h',
  ],
  'docs/PERFORMANCE.md': ['__tjProbe', 'VITE_E2E', 'webglRenderer'],
};

describe('AUDIO, UI-SCALE and PERFORMANCE docs match the code', () => {
  for (const doc of DOCS) {
    const text = read(doc);

    it(`${doc}: every repo path it names exists`, () => {
      const paths = pathsIn(text);
      expect(paths.length).toBeGreaterThan(0);
      for (const p of paths) expect(existsSync(join(root, p)), p).toBe(true);
    });

    it(`${doc}: every name it relies on is in src or tools`, () => {
      for (const n of NAMES[doc]) {
        expect(text, `${n} should be in the doc`).toContain(n);
        expect(SRC, `${n} should be in src or tools`).toContain(n);
      }
    });
  }

  it('AUDIO.md states the real master cap', () => {
    expect(read('docs/AUDIO.md')).toContain(`\`MASTER_CAP\` (${MASTER_CAP})`);
  });

  it('AUDIO.md lists a pad for every chapter id, and the pad ids exist', () => {
    const pads = sourceOf('src/core/audio');
    for (const m of read('docs/AUDIO.md').matchAll(/\| `(ch\d\d-[\w-]+)` +\| `(pad-ch\d\d)`/g)) {
      expect(readdirSync(join(root, 'src/story/chapters')).some((f) => f === `${m[1]}.ts`), m[1]).toBe(true);
      expect(pads, m[2]).toContain(`'${m[2]}'`);
    }
  });

  it('UI-SCALE.md numbers match uiScale.ts', () => {
    const src = read('src/core/uiScale.ts');
    expect(src).toContain('UI_SCALE_MIN = 0.75');
    expect(src).toContain('UI_SCALE_MAX = 3');
    expect(src).toContain('max(44px, calc(2.75rem * var(--ui-scale,1)))');
    expect(read('docs/UI-SCALE.md')).toContain('max(44px, calc(2.75rem * var(--ui-scale,1)))');
  });

  it('PERFORMANCE.md (planned) items have no implementation yet', () => {
    const doc = read('docs/PERFORMANCE.md');
    expect(doc).toMatch(/## Latest numbers\n\n\(planned\)/);
    expect(doc).toMatch(/## Budget\n\n\(planned\)/);
    const perf = read('tools/qa/suites/perf.ts');
    expect(perf.replace(/^\/\/.*$/gm, '')).not.toMatch(/budget/i);
    expect(readdirSync(join(root, 'docs')).filter((f) => /^perf.*\.json$/i.test(f))).toEqual([]);
  });

  it('UI-SCALE.md (not done) item: settings controls are not in the ui root', () => {
    expect(read('docs/UI-SCALE.md')).toContain('Moving the settings controls into it was dropped (T-0244)');
    expect(read('src/game/ui/SettingsPanel.ts')).not.toContain('uiRootFor');
  });
});
