import { describe, expect, it } from 'vitest';
import { MONTH_NAMES, toCalendar } from '../../core/cosmicCalendar';
import { ch08 } from './ch08-dinosaurs-to-mammals';

describe('ch08 cosmic calendar line', () => {
  const lines = ch08.beats.flatMap((b) => b.lines);
  const line = lines.find((l) => l.text.includes('one year'));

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
  });
});
