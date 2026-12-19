import { describe, expect, it } from 'vitest';
import { MONTH_NAMES, toCalendar } from '../../core/cosmicCalendar';
import { ch08 } from './ch08-dinosaurs-to-mammals';

describe('ch08 cosmic calendar line', () => {
  const lines = ch08.beats.flatMap((b) => b.lines);
  const first = lines.findIndex((l) => l.text.includes('one year'));
  const line = first < 0 ? undefined : { text: `${lines[first]?.text} ${lines[first + 1]?.text}` };

  it('has the calendar line', () => {
    expect(line).toBeDefined();
  });
  it('puts the dinosaur extinction on the date toCalendar gives', () => {
    const d = toCalendar(66e6);
    expect(line?.text).toContain(`${d.day} ${MONTH_NAMES[d.month - 1]}`);
  });
  it('puts people on 31 December', () => {
    const d = toCalendar(300_000);
    expect(d.month).toBe(12);
    expect(d.day).toBe(31);
    expect(line?.text).toContain('31 December');
    const minutesBeforeMidnight = 24 * 60 - (d.hh * 60 + d.mm + d.ss / 60);
    expect(minutesBeforeMidnight).toBeGreaterThanOrEqual(8);
    expect(minutesBeforeMidnight).toBeLessThanOrEqual(13);
    expect(line?.text).toContain('about 10 minutes before midnight');
  });
});
