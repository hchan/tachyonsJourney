import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HARMONIC_CEILING_HZ } from './harmonics';

const doc = readFileSync(new URL('../../../docs/AUDIO.md', import.meta.url), 'utf8');

describe('docs/AUDIO.md harmonics section', () => {
  it('names both harmonic functions', () => {
    expect(doc).toContain('harmonicFreqs');
    expect(doc).toContain('harmonicLayers');
  });
  it('names the ceiling constant and its value', () => {
    expect(doc).toContain('HARMONIC_CEILING_HZ');
    expect(doc).toContain(`${HARMONIC_CEILING_HZ} Hz`);
  });
  it('says StringGame plays the string notes and not that no scene does', () => {
    expect(doc).toMatch(/string.note[^\n]*StringGame|StringGame[^\n]*string.note/i);
    expect(doc).not.toContain('No scene emits');
  });
});
