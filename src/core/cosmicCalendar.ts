/**
 * Cosmic calendar maths (T-0459): squeeze the age of the universe into one 365-day year.
 * Pure: no phaser, three or DOM.
 */

/** About 13.8 billion years, the age of the universe used for the calendar. */
export const UNIVERSE_AGE_YEARS = 13.8e9;

const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_YEAR = 365 * SECONDS_PER_DAY;
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** Days in each month of the (non-leap) calendar year. */
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export interface CalendarDate {
  /** 1 to 12. */
  readonly month: number;
  /** 1 to 31. */
  readonly day: number;
  readonly hh: number;
  readonly mm: number;
  readonly ss: number;
}

/**
 * Where an event `yearsAgo` falls in the cosmic year. The Big Bang is 1 January 00:00:00
 * and today is 31 December 23:59:59. Input is clamped to 0..UNIVERSE_AGE_YEARS (NaN counts
 * as 0; +Infinity clamps to the Big Bang, -Infinity to today) and the time is rounded to the
 * nearest second.
 */
export function toCalendar(yearsAgo: number): CalendarDate {
  const clamped = Number.isNaN(yearsAgo)
    ? 0
    : Math.min(Math.max(yearsAgo, 0), UNIVERSE_AGE_YEARS);
  const elapsed = (1 - clamped / UNIVERSE_AGE_YEARS) * SECONDS_PER_YEAR;
  const total = Math.min(Math.round(elapsed), SECONDS_PER_YEAR - 1);
  let dayIndex = Math.floor(total / SECONDS_PER_DAY);
  const inDay = total - dayIndex * SECONDS_PER_DAY;
  let month = 1;
  for (const len of MONTH_DAYS) {
    if (dayIndex < len) break;
    dayIndex -= len;
    month += 1;
  }
  return {
    month,
    day: dayIndex + 1,
    hh: Math.floor(inDay / 3600),
    mm: Math.floor((inDay % 3600) / 60),
    ss: inDay % 60,
  };
}
