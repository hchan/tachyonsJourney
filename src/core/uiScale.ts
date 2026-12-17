import { DESIGN_WIDTH } from './design';

/** Smallest UI scale: phones in portrait stay readable. */
export const UI_SCALE_MIN = 0.75;
/** Largest UI scale: 5120 px wide canvases and beyond. */
export const UI_SCALE_MAX = 3;

/**
 * Hit target size: at least 44 CSS px, growing with the UI scale (2.75rem at scale 1).
 * Use as `min-width`/`min-height`.
 */
export const HIT_CSS = 'max(44px, calc(2.75rem * var(--ui-scale,1)))';

/**
 * UI scale for a canvas that is `cssWidth` CSS pixels wide: cssWidth / 1280, clamped to
 * [0.75, 3]. A non-finite or non-positive width gives 1.
 */
export function computeUiScale(cssWidth: number): number {
  if (!Number.isFinite(cssWidth) || cssWidth <= 0) return 1;
  return Math.min(UI_SCALE_MAX, Math.max(UI_SCALE_MIN, cssWidth / DESIGN_WIDTH));
}

/** CSS font-size that follows the UI scale: `rem` at scale 1. */
export function uiFont(rem: number): string {
  return `calc(${rem}rem * var(--ui-scale,1))`;
}

/** Widest viewport (CSS px) still counted as a phone. */
export const PORTRAIT_PHONE_MAX_WIDTH = 600;

/** True for a portrait phone: taller than wide and narrower than 600 CSS px. */
export function isPortraitPhone(width: number, height: number): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height)) return false;
  return height > width && width < PORTRAIT_PHONE_MAX_WIDTH;
}
