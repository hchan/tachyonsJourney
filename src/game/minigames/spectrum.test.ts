import { describe, expect, it } from 'vitest';
import { spectrumColour } from './spectrum';

const sources = import.meta.glob(['./barcode/StarBarcodeGame.ts', './redshift/RedshiftGame.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('spectrumColour', () => {
  // The values from before the move out of the barcode game: stops, blends and both clamped ends.
  it.each([
    [300, 0x9c82d8],
    [380, 0x9c82d8],
    [390, 0xa387e3],
    [400, 0xa98cee],
    [420, 0x9a94f2],
    [440, 0x8b9cf5],
    [470, 0x74b4f5],
    [495, 0x6fd6dc],
    [500, 0x73d7d0],
    [530, 0x8ede8a],
    [560, 0xc4e67a],
    [580, 0xf6e47a],
    [587.6, 0xf4d579],
    [605, 0xf0b478],
    [645, 0xe29078],
    [650, 0xe18e78],
    [700, 0xd87a78],
    [800, 0xd87a78],
  ])('keeps the colour of %f nm', (nm, colour) => {
    expect(spectrumColour(nm)).toBe(colour);
  });

  it.each([
    ['./barcode/StarBarcodeGame.ts', 'redshift'],
    ['./redshift/RedshiftGame.ts', 'barcode'],
  ])('%s takes it from the shared file, not from the other game (%s)', (file, other) => {
    const source = sources[file]!;
    expect(source).toContain("import { spectrumColour } from '../spectrum';");
    expect(source).not.toContain(`from '../${other}/`);
  });
});
