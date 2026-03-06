import {
  getNextBusinessDay,
  isBusinessDay,
  isValidTimeRange,
} from './business-days.util';

describe('business-days.util', () => {
  it('treats Saturday as a valid business day for customer-requested deliveries', () => {
    const saturday = new Date('2026-03-07T00:00:00-03:00');

    expect(isBusinessDay(saturday, [])).toBe(true);
  });

  it('keeps Sunday blocked and moves it to Monday as the next business day', () => {
    const sunday = new Date('2026-03-08T00:00:00-03:00');
    const nextBusinessDay = getNextBusinessDay(sunday, []);

    expect(isBusinessDay(sunday, [])).toBe(false);
    expect(nextBusinessDay.toISOString()).toBe('2026-03-09T03:00:00.000Z');
  });

  it('accepts Saturday time windows between 09:00 and 12:00', () => {
    const saturday = new Date('2026-03-07T00:00:00-03:00');
    const startTime = new Date('2026-03-07T09:00:00-03:00');
    const endTime = new Date('2026-03-07T12:00:00-03:00');

    expect(isValidTimeRange(saturday, startTime, endTime)).toEqual({
      valid: true,
    });
  });
});
