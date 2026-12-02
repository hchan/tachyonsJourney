import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Mini-game sources whose DOM text must follow the Text size setting (T-0398 adds more). */
export const TEXT_SCALE_FILES = [
  'attemptPanel.ts',
  'PlaceholderMiniGame.ts',
  'platformer/PlatformerGame.ts',
  'fusion/FusionGame.ts',
  'zone/ZoneBandGame.ts',
  'ratio/RatioMixerGame.ts',
  'timing/TimingRingGame.ts',
  'colourpick/ColourPickGame.ts',
  'dodge/DodgeGame.ts',
  'string/StringGame.ts',
  'spinpair/SpinPairGame.ts',
  'kitchen/StarKitchenGame.ts',
  'barcode/StarBarcodeGame.ts',
  'fossils/FossilLayersGame.ts',
  'redshift/RedshiftGame.ts',
];

describe('mini-game text follows Text size', () => {
  for (const file of TEXT_SCALE_FILES) {
    it(`${file} has no fixed px font size`, () => {
      const src = readFileSync(join(__dirname, file), 'utf8');
      expect(src).not.toMatch(/font(-size)?:\s*\d+px/);
    });
  }
});
