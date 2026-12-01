import { isValidCalendarDate } from './is-calendar-date.validator';

describe('isValidCalendarDate', () => {
  it('accepts valid YYYY-MM-DD dates including leap day 2024-02-29', () => {
    expect(isValidCalendarDate('2026-12-05')).toBe(true);
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
    expect(isValidCalendarDate('2026-01-01')).toBe(true);
  });

  it('rejects invalid calendar dates and malformed strings', () => {
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(isValidCalendarDate('2026-04-31')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);
    expect(isValidCalendarDate('2026-12-5')).toBe(false);
    expect(isValidCalendarDate('not-a-date')).toBe(false);
    expect(isValidCalendarDate(12345)).toBe(false);
  });
});
