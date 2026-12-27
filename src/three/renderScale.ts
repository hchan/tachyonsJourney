/**
 * How sharply the 3D canvas is drawn on a slow computer (T-1963). Pure: no three, no DOM,
 * no clock. ThreeHost feeds it the time between frames.
 *
 * The rule only ever steps down, so it cannot flip back and forth. The step lives as long
 * as the host does: it carries over to the next scene and resets when the page reloads.
 * (`core/renderScale` is a different thing: it sizes both canvases for the display.)
 */

/** Factors on the back canvas's pixel ratio, best first. */
export const SCALE_STEPS = [1, 0.75, 0.5] as const;
/** The 3D canvas draws at most 30 times a second; slow means frames cannot keep that up. */
export const SLOW_FRAME_MS = 36;
/** Ignored at the start of a scene and after a step: loading and shader builds are slow. */
export const WARMUP_MS = 2000;
/** Frame times are averaged over windows this long. */
export const WINDOW_MS = 1500;
/** Slow windows in a row before stepping down. */
export const SLOW_WINDOWS = 2;
/** A frame counts for at most this much, so one long frame cannot make a window slow. */
export const MAX_SAMPLE_MS = 100;
/** A longer gap is not a frame: a hidden tab, a debugger pause, a sleeping laptop. */
export const STALL_MS = 500;

export interface ScaleState {
  /** Index into `SCALE_STEPS`. */
  readonly level: number;
  /** The last index the rule may reach. */
  readonly lowest: number;
  readonly warmupMs: number;
  readonly sumMs: number;
  readonly frames: number;
  readonly slowWindows: number;
}

function measuringFrom(level: number, lowest: number, warmupMs: number): ScaleState {
  return { level, lowest, warmupMs, sumMs: 0, frames: 0, slowWindows: 0 };
}

/**
 * Full resolution. Without antialiasing the last step shows stair-stepped edges on the
 * characters, so the rule stops one step short of it.
 */
export function startScaling(antialias: boolean): ScaleState {
  return measuringFrom(0, SCALE_STEPS.length - (antialias ? 1 : 2), WARMUP_MS);
}

/** Keeps the learnt step and ignores the next moments (new scene, tab shown again). */
export function restartMeasuring(state: ScaleState): ScaleState {
  return measuringFrom(state.level, state.lowest, WARMUP_MS);
}

/** Takes the time between two frames and returns the state, one step lower if due. */
export function sampleFrame(state: ScaleState, frameMs: number): ScaleState {
  // NaN fails both comparisons, so it is ignored too.
  if (!(frameMs > 0 && frameMs <= STALL_MS) || state.level >= state.lowest) return state;
  if (state.warmupMs > 0) return { ...state, warmupMs: state.warmupMs - frameMs };
  const sumMs = state.sumMs + Math.min(frameMs, MAX_SAMPLE_MS);
  const frames = state.frames + 1;
  if (sumMs < WINDOW_MS) return { ...state, sumMs, frames };
  if (sumMs / frames <= SLOW_FRAME_MS) return measuringFrom(state.level, state.lowest, 0);
  const slowWindows = state.slowWindows + 1;
  if (slowWindows < SLOW_WINDOWS) return { ...state, sumMs: 0, frames: 0, slowWindows };
  return measuringFrom(state.level + 1, state.lowest, WARMUP_MS);
}

export function scaleOf(state: ScaleState): number {
  return SCALE_STEPS[state.level] ?? 1;
}

/** Renderer names that mean the processor is doing the drawing. */
const SOFTWARE_NAMES = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** What the browser answered about its graphics, before the renderer exists. */
export interface GraphicsAnswers {
  /** A context was given when asked with `failIfMajorPerformanceCaveat`. */
  readonly strict: boolean;
  /** A context was given with no conditions. */
  readonly plain: boolean;
  /** The GL renderer's name, or empty. */
  readonly name: string;
}

/**
 * Software drawing: the browser refuses a context without a major performance caveat, or
 * the renderer's name says so (a browser told to use SwiftShader reports no caveat). With
 * no context at all there is no answer, and the answer is no. It decides antialiasing,
 * which costs far more than anything else there (title screen: about 12 against 60 fps).
 */
export function drawsInSoftware({ strict, plain, name }: GraphicsAnswers): boolean {
  return plain && (!strict || SOFTWARE_NAMES.test(name));
}
