/** Per-chapter ambient pads. Pure data: no DOM or AudioContext types. */
import type { ChapterId } from '../../story/types';
import type { PadRecipe } from './recipes';

const pad = (id: string, freqs: readonly number[], gain = 0.2): PadRecipe => ({
  id,
  freqs,
  gain,
  fadeIn: 2,
  fadeOut: 2,
});

export const CHAPTER_PADS: Record<ChapterId, PadRecipe> = {
  'ch01-she-said-yes': pad('pad-ch01', [110, 165, 220]),
  'ch02-lost-and-alone': pad('pad-ch02', [98, 147, 196], 0.15),
  'ch03-birth-of-gamma-ray': pad('pad-ch03', [130.8, 196, 261.6]),
  'ch04-escape-into-the-vacuum': pad('pad-ch04', [73.4, 110, 146.8], 0.15),
  'ch05-goldilocks-zone': pad('pad-ch05', [146.8, 220, 293.7]),
  'ch06-circle-of-life': pad('pad-ch06', [164.8, 246.9, 329.6]),
  'ch07-a-planet-called-earth': pad('pad-ch07', [130.8, 164.8, 196]),
  'ch08-dinosaurs-to-mammals': pad('pad-ch08', [87.3, 130.8, 174.6]),
  'ch09-smartest-man': pad('pad-ch09', [123.5, 185, 246.9]),
  // Placeholder until chapter 10's story is approved.
  'ch10-the-runaway-galaxies': pad('pad-ch10', [110, 165], 0.1),
  'ch11-war-within-the-universe': pad('pad-ch11', [82.4, 123.5, 164.8]),
  'ch12-you-found-me': pad('pad-ch12', [196, 293.7, 392]),
};
