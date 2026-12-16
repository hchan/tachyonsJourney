import { DESIGN_HEIGHT, DESIGN_WIDTH } from './design';

/** Default cap on internal render scale. */
export const RENDER_SCALE_CAP = 3;
/** Default pixel budget: 2560x1440 (about 3.7M pixels). */
export const RENDER_PIXEL_BUDGET = 2560 * 1440;
/** Scales are multiples of this step. */
export const RENDER_SCALE_STEP = 0.25;

export interface RenderScaleInput {
  /** CSS width of the displayed canvas, in CSS pixels. */
  displayWidth: number;
  /** Device pixel ratio. */
  dpr: number;
  /** Largest allowed scale. Default 3; a non-finite value (NaN, Infinity) falls back to the default, so it is never "no cap". */
  cap?: number;
  /** Largest allowed buffer area in pixels. Default 2560x1440; a non-finite or non-positive value falls back to the default. */
  pixelBudget?: number;
}

/**
 * Internal render scale k for the 1280x720 design space: the buffer is
 * 1280k x 720k. k is displayWidth/1280*dpr clamped to [1, cap], rounded up to
 * the next 0.25, then reduced (in 0.25 steps, never below 1) until the buffer
 * fits the pixel budget.
 */
export function computeRenderScale(input: RenderScaleInput): number {
  const rawCap = input.cap;
  const cap = Math.max(1, rawCap !== undefined && Number.isFinite(rawCap) ? rawCap : RENDER_SCALE_CAP);
  const rawBudget = input.pixelBudget;
  const budget =
    rawBudget !== undefined && Number.isFinite(rawBudget) && rawBudget > 0 ? rawBudget : RENDER_PIXEL_BUDGET;
  const raw = (input.displayWidth / DESIGN_WIDTH) * input.dpr;
  const wanted = Number.isFinite(raw) ? raw : 1;
  const clamped = Math.min(cap, Math.max(1, wanted));
  // Subtract a tiny epsilon so exact multiples (e.g. 2.0) do not round up.
  let k = Math.ceil(clamped / RENDER_SCALE_STEP - 1e-9) * RENDER_SCALE_STEP;
  const fits = (s: number): boolean => DESIGN_WIDTH * s * (DESIGN_HEIGHT * s) <= budget + 1e-6;
  while (k > 1 && !fits(k)) k -= RENDER_SCALE_STEP;
  return Math.max(1, k);
}
