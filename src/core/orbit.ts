export interface Point {
  readonly x: number;
  readonly y: number;
}

const REF_WIDTH = 1024;
const RX = 80;
const RY = 40;
export const ORBIT_PERIOD_MS = 1000;

/** Offset from the ellipse centre (screen y down), after the legacy formula. */
export function orbitOffset(tMs: number, tilt: number, width = REF_WIDTH): Point {
  if (!Number.isFinite(tMs)) tMs = 0;
  if (!Number.isFinite(tilt)) tilt = 0;
  const k = width / REF_WIDTH;
  const xR = RX * k;
  const yR = RY * k;
  const theta = (((tMs / ORBIT_PERIOD_MS) * 2) % 2) * Math.PI;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return {
    x: xR * c * Math.cos(tilt) - yR * s * Math.sin(tilt),
    y: -(yR * s * Math.cos(tilt) + xR * c * Math.sin(tilt)),
  };
}

export function orbitPoint(centre: Point, tMs: number, tilt: number, width = REF_WIDTH): Point {
  const o = orbitOffset(tMs, tilt, width);
  return { x: centre.x + o.x, y: centre.y + o.y };
}
