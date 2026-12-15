/**
 * Index to focus next in a Tab trap. Focus outside the list enters at the
 * first element (Tab) or the last (Shift+Tab). Returns -1 for an empty list.
 */
export function nextFocusIndex<T>(order: readonly T[], active: T | null, shift: boolean): number {
  const n = order.length;
  if (n === 0) return -1;
  const at = active === null ? -1 : order.indexOf(active);
  if (at === -1) return shift ? n - 1 : 0;
  return (at + (shift ? -1 : 1) + n) % n;
}
