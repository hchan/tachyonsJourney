/**
 * The colour of light along the scale: violet at 400 nm to red at 700 nm. Soft on purpose: every
 * stop is light enough for the dark lines to stand out, and the red end is muted.
 */
const SPECTRUM: readonly (readonly [nm: number, colour: number])[] = [
  [380, 0x9c82d8],
  [400, 0xa98cee],
  [440, 0x8b9cf5],
  [470, 0x74b4f5],
  [495, 0x6fd6dc],
  [530, 0x8ede8a],
  [560, 0xc4e67a],
  [580, 0xf6e47a],
  [605, 0xf0b478],
  [645, 0xe29078],
  [700, 0xd87a78],
];

/** The soft colour of a wavelength (nm), blended between the two nearest stops. */
export function spectrumColour(nm: number): number {
  const above = SPECTRUM.findIndex(([at]) => at >= nm);
  if (above === 0) return SPECTRUM[0]![1];
  if (above < 0) return SPECTRUM[SPECTRUM.length - 1]![1];
  const [from, a] = SPECTRUM[above - 1]!;
  const [to, b] = SPECTRUM[above]!;
  const t = (nm - from) / (to - from);
  const mix = (shift: number): number => {
    const low = (a >> shift) & 0xff;
    return Math.round(low + (((b >> shift) & 0xff) - low) * t) << shift;
  };
  return mix(16) | mix(8) | mix(0);
}
