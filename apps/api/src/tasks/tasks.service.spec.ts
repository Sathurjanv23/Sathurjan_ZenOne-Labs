import { getCalendarTodayYmd } from './tasks.service';

describe('getCalendarTodayYmd timezone midnight boundaries', () => {
  it('resolves Asia/Colombo (UTC+05:30) midnight boundary accurately', () => {
    const beforeColomboMidnight = new Date('2026-12-02T18:29:59.000Z'); // 2026-12-02 23:59:59 +05:30
    const atColomboMidnight = new Date('2026-12-02T18:30:00.000Z'); // 2026-12-03 00:00:00 +05:30

    expect(getCalendarTodayYmd('Asia/Colombo', beforeColomboMidnight)).toBe(
      '2026-12-02',
    );
    expect(getCalendarTodayYmd('Asia/Colombo', atColomboMidnight)).toBe(
      '2026-12-03',
    );
  });

  it('resolves America/New_York (UTC-05:00) midnight boundary accurately', () => {
    const beforeNewYorkMidnight = new Date('2026-12-03T04:59:59.000Z'); // 2026-12-02 23:59:59 -05:00
    const atNewYorkMidnight = new Date('2026-12-03T05:00:00.000Z'); // 2026-12-03 00:00:00 -05:00

    expect(getCalendarTodayYmd('America/New_York', beforeNewYorkMidnight)).toBe(
      '2026-12-02',
    );
    expect(getCalendarTodayYmd('America/New_York', atNewYorkMidnight)).toBe(
      '2026-12-03',
    );
  });

  it('falls back to UTC when timezone header is omitted, invalid, or oversized', () => {
    const instant = new Date('2026-12-02T23:59:59.000Z');

    expect(getCalendarTodayYmd(undefined, instant)).toBe('2026-12-02');
    expect(getCalendarTodayYmd('Invalid/Zone', instant)).toBe('2026-12-02');
    expect(getCalendarTodayYmd('A'.repeat(128), instant)).toBe('2026-12-02');
  });
});
