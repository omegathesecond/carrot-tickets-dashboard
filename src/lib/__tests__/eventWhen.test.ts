import { expect, it } from 'vitest';
import { formatEventDateTimeRange, formatEventStartsEnds } from '../eventWhen';

it('uses event-local dates and times across midnight', () => {
  const event = { eventDate: '2026-08-15', startTime: '2026-08-15T21:30:00Z', endTime: '2026-08-16T01:00:00Z' };
  expect(formatEventDateTimeRange(event)).toBe('Sat, 15 Aug 2026 · 23:30 - Sun, 16 Aug 2026 · 03:00');
  expect(formatEventStartsEnds(event)).toEqual({ starts: '15 August 2026 at 23:30', ends: '16 August 2026 at 03:00' });
});
