/** Short, kind lines shown for a moment when a mini-game is won (T-0571). Pure data. */
export const WIN_LINES: readonly string[] = [
  'You did it!',
  'Nicely done, explorer!',
  'Well done, star traveller!',
  'That was wonderful!',
];

/** The line for the nth win, cycling through the list so it is predictable and never empty. */
export function winLineFor(n: number): string {
  const i = Number.isFinite(n) ? Math.abs(Math.trunc(n)) % WIN_LINES.length : 0;
  return WIN_LINES[i] as string;
}
