/**
 * Looks and motion of the particle cast orbs (docs/art/STYLE-BIBLE.md sections 2 and 3).
 * Pure data and pure functions of time: no three, no DOM. Colours are the style bible's
 * starting palette; the owner approves them.
 */

export const CAST_IDS = ['tachyon', 'tera', 'harry', 'helen', 'garry', 'garry-green', 'ingrid', 'molly'] as const;
export type CastId = (typeof CAST_IDS)[number];

export interface CastLook {
  readonly id: CastId;
  /** Body colour as 0xRRGGBB. */
  readonly body: number;
  /** 1 for Tachyon (never a second eye), 2 for everyone else. */
  readonly eyes: 1 | 2;
  /** Blush cheeks (Tera). */
  readonly blush: boolean;
  /** Phase offset in ms so a group of orbs does not bob and blink in step. */
  readonly phaseMs: number;
  /** Worn extra drawn in the cast shader: Harry's bowtie, Helen's veil. */
  readonly accessory?: 'bowtie' | 'veil';
  /** Round ears and a furry animal face (Molly). */
  readonly animal?: 'mouse';
}

export const CAST_LOOKS: Readonly<Record<CastId, CastLook>> = {
  tachyon: { id: 'tachyon', body: 0xf4f32d, eyes: 1, blush: false, phaseMs: 0 },
  tera: { id: 'tera', body: 0xe58ac8, eyes: 2, blush: true, phaseMs: 700 },
  harry: { id: 'harry', body: 0xa9d4f5, eyes: 2, blush: false, phaseMs: 1300, accessory: 'bowtie' },
  helen: { id: 'helen', body: 0xa9d4f5, eyes: 2, blush: false, phaseMs: 1900, accessory: 'veil' },
  garry: { id: 'garry', body: 0x8a4dff, eyes: 2, blush: false, phaseMs: 2500 },
  'garry-green': { id: 'garry-green', body: 0x3ddc5a, eyes: 2, blush: false, phaseMs: 3100 },
  // Infrared: warm ember amber (hue about 31, outside the saturated-red band), slow glow phase.
  ingrid: { id: 'ingrid', body: 0xe08a2e, eyes: 2, blush: false, phaseMs: 3700 },
  // Molly the mammal: warm acorn brown (hue about 30, sat 0.6, not saturated red), own phase.
  molly: { id: 'molly', body: 0x9c6b3c, eyes: 2, blush: false, phaseMs: 4300, animal: 'mouse' },
};

/** Motion scale when reduced motion is on. */
export const CAST_REDUCED_MOTION_FACTOR = 0.2;

export const BOB_PERIOD_MS = 2600;
/** Bob height in orb radii. */
export const BOB_AMPLITUDE = 0.06;
/** One blink every 4 s, lasting 160 ms: at most 0.25 blinks per second (limit is 3). */
export const BLINK_PERIOD_MS = 4000;
export const BLINK_DURATION_MS = 160;

/** Vertical offset of the idle bob at `timeMs`. Zero amplitude factor when reduced. */
export function bobOffset(timeMs: number, phaseMs: number, reducedMotion: boolean): number {
  const scale = reducedMotion ? CAST_REDUCED_MOTION_FACTOR : 1;
  return Math.sin(((timeMs + phaseMs) / BOB_PERIOD_MS) * Math.PI * 2) * BOB_AMPLITUDE * scale;
}

/** Eye openness 1 (open) to 0 (closed). Smooth dip, so it fades rather than cuts. */
export function blinkOpenness(timeMs: number, phaseMs: number): number {
  const t = (((timeMs + phaseMs) % BLINK_PERIOD_MS) + BLINK_PERIOD_MS) % BLINK_PERIOD_MS;
  if (t >= BLINK_DURATION_MS) return 1;
  return Math.abs(Math.cos((t / BLINK_DURATION_MS) * Math.PI));
}
