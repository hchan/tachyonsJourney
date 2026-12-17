// Resolution matrix data and pure checks (T-0224). No browser here: the suite in suites/matrix.ts
// measures the page and hands the numbers to these functions, so the rules are one place and testable.

export interface MatrixSize {
  name: string;
  width: number;
  height: number;
  dpr: number;
}

/** Every size from the T-0210 matrix (docs/qa/resolutions.md). */
export const SIZES: readonly MatrixSize[] = [
  { name: '1280x720', width: 1280, height: 720, dpr: 1 },
  { name: '1366x768', width: 1366, height: 768, dpr: 1 },
  { name: '1920x1080', width: 1920, height: 1080, dpr: 1 },
  { name: '1920x1080', width: 1920, height: 1080, dpr: 1.25 },
  { name: '2560x1440', width: 2560, height: 1440, dpr: 1 },
  { name: '2560x1440', width: 2560, height: 1440, dpr: 2 },
  { name: '3440x1440', width: 3440, height: 1440, dpr: 1 },
  { name: '3840x2160', width: 3840, height: 2160, dpr: 1 },
  { name: '5120x2880', width: 5120, height: 2880, dpr: 1 },
  { name: '1024x768', width: 1024, height: 768, dpr: 1 },
  { name: '768x1024', width: 768, height: 1024, dpr: 2 },
  { name: '390x844', width: 390, height: 844, dpr: 3 },
  { name: '844x390', width: 844, height: 390, dpr: 3 },
];

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Measure {
  phaser: { css: Box; buffer: { width: number; height: number } };
  /** The back canvas box, or null when it is hidden or absent (it is hidden off the title screen). */
  three: Box | null;
  /** The back canvas pixel buffer, or null when there is no back canvas. */
  threeBuffer?: { width: number; height: number } | null;
  /** The window size in CSS px. When given, nothing visible may leave it. */
  viewport?: { width: number; height: number };
  /**
   * Visible overlay elements (sections, dialogue box, dialogs) with their boxes. `sheet` marks the
   * dialogue box: in portrait it is a modal sheet below the picture (T-1506).
   */
  overlays: { label: string; box: Box; modal?: boolean; sheet?: boolean }[];
  /** Visible buttons with their boxes. */
  buttons: { label: string; box: Box }[];
}

export interface Findings {
  /** Alignment findings: always a failure. */
  hard: string[];
  /** Overlay and tap-size findings: also failures, kept apart so the table can say which. */
  soft: string[];
}

export const ALIGN_TOLERANCE_PX = 1;
export const MIN_BUTTON_PX = 44;
export const BUFFER_TOLERANCE_PX = 2;
/** Mirrors DEFAULT_MAX_PIXEL_RATIO in src/three/ThreeHost.ts. */
export const THREE_MAX_PIXEL_RATIO = 2;
export const BUFFER_BUDGET = { width: 2560, height: 1440 };
const DESIGN_WIDTH = 1280;

const f = (n: number): string => (Math.round(n * 10) / 10).toString();

/** Buffer width the renderer may pick: about css x dpr, at least the 1280 design width, at most the budget. */
export function bufferRange(cssWidth: number, dpr: number): { min: number; max: number } {
  const want = cssWidth * dpr;
  return {
    min: Math.min(want, BUFFER_BUDGET.width) - 1,
    // k rounds up to 0.25 steps, so up to 25% above, never below the design width.
    max: Math.min(BUFFER_BUDGET.width, Math.max(DESIGN_WIDTH, want * 1.25 + 1)),
  };
}

export function checkMeasure(m: Measure): Findings {
  const hard: string[] = [];
  const soft: string[] = [];
  const p = m.phaser;
  if (m.three) {
    for (const k of ['left', 'top', 'width', 'height'] as const) {
      const d = Math.abs(m.three[k] - p.css[k]);
      if (d > ALIGN_TOLERANCE_PX)
        hard.push(
          `back canvas ${k} ${f(m.three[k])} differs from Phaser canvas ${f(p.css[k])} by ${f(d)} px`,
        );
    }
  }
  if (m.threeBuffer) {
    const t = m.threeBuffer;
    const tol = BUFFER_TOLERANCE_PX;
    // ThreeHost caps its pixel ratio at THREE_MAX_PIXEL_RATIO on purpose (phone fill-rate), so the
    // 3D buffer may be smaller than Phaser's once Phaser's buffer is past that ratio. It is never larger.
    const phaserRatio = p.css.width > 0 ? p.buffer.width / p.css.width : 0;
    const capApplies = phaserRatio > THREE_MAX_PIXEL_RATIO + 0.01;
    const tooBig = t.width - p.buffer.width > tol || t.height - p.buffer.height > tol;
    const tooSmall = p.buffer.width - t.width > tol || p.buffer.height - t.height > tol;
    if (tooBig || (tooSmall && !capApplies))
      hard.push(
        `three buffer ${t.width}x${t.height} differs from Phaser buffer ${p.buffer.width}x${p.buffer.height}`,
      );
  }
  return { hard, soft: soft.concat(checkOverlays(m), checkViewport(m)) };
}

export function isPortrait(v: { width: number; height: number } | undefined): boolean {
  return !!v && v.height > v.width;
}

/** True when the two boxes share more than the 1 px edge tolerance in both directions. */
export function boxesOverlap(a: Box, b: Box): boolean {
  const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  const h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  return w > 1 && h > 1;
}

function checkOverlays(m: Measure): string[] {
  const soft: string[] = [];
  const c = m.phaser.css;
  for (const o of m.overlays) {
    if (o.modal) continue; // fixed, viewport-centred dialogs: checkViewport covers them
    const b = o.box;
    if (o.sheet && isPortrait(m.viewport)) {
      // Portrait sheet: inside the window (checkViewport) and clear of the canvas picture.
      if (boxesOverlap(b, c)) soft.push(`overlay "${o.label}" overlaps the canvas picture`);
      continue;
    }
    const inside =
      b.left >= c.left - 1 &&
      b.top >= c.top - 1 &&
      b.left + b.width <= c.left + c.width + 1 &&
      b.top + b.height <= c.top + c.height + 1;
    if (!inside) soft.push(`overlay "${o.label}" is outside the canvas box`);
  }
  for (const b of m.buttons) {
    if (b.box.width < MIN_BUTTON_PX - 0.5 || b.box.height < MIN_BUTTON_PX - 0.5)
      soft.push(
        `button "${b.label}" is ${f(b.box.width)}x${f(b.box.height)}, under ${MIN_BUTTON_PX}`,
      );
  }
  return soft;
}

/** Nothing visible (overlay or button) may leave the viewport. */
export function checkViewport(m: Measure): string[] {
  const v = m.viewport;
  if (!v) return [];
  const out: string[] = [];
  const outside = (b: Box): boolean =>
    b.left < -1 || b.top < -1 || b.left + b.width > v.width + 1 || b.top + b.height > v.height + 1;
  for (const o of m.overlays)
    if (outside(o.box)) out.push(`overlay "${o.label}" leaves the viewport ${v.width}x${v.height}`);
  for (const b of m.buttons)
    if (outside(b.box)) out.push(`button "${b.label}" leaves the viewport ${v.width}x${v.height}`);
  return out;
}

/** Buffer rules for one size: width about css x dpr up to the budget, 16:9, within the pixel budget. */
export function checkBuffer(m: Measure, dpr: number): string[] {
  const out: string[] = [];
  const { buffer, css } = m.phaser;
  const r = bufferRange(css.width, dpr);
  if (buffer.width < r.min || buffer.width > r.max)
    out.push(
      `Phaser buffer width ${buffer.width} outside ${Math.round(r.min)}..${Math.round(r.max)} for CSS width ${f(css.width)} at DPR ${dpr}`,
    );
  if (Math.abs(buffer.width / buffer.height - 16 / 9) > 0.01)
    out.push(`Phaser buffer ${buffer.width}x${buffer.height} is not 16:9`);
  if (buffer.width * buffer.height > BUFFER_BUDGET.width * BUFFER_BUDGET.height + 1)
    out.push(`Phaser buffer ${buffer.width}x${buffer.height} exceeds the 2560x1440 budget`);
  return out;
}
