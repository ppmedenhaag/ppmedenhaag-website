// Countdown helpers of src/data/prayer.ts (used by the sholat app, docs/sholat-app.md).
// Run: npm test. Each case runs with the process in three time zones: the results must not depend on the visitor's zone.
import { afterAll, describe, expect, test } from "vitest";
import { amsterdamInstant, amsterdamNow, nextPrayer, prayerState, timesFor, toMinutes } from "../src/data/prayer";

/** UTC instant of an Amsterdam wall time, given the UTC offset in hours that applies then. */
const at = (y: number, m: number, d: number, hhmm: string, offset: number) => {
  const [h, min] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, h - offset, min));
};
const plusMin = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);
const times = (y: number, m: number, d: number) => {
  const t = timesFor(y, m, d);
  if (!t) throw new Error(`no times for ${y}-${m}-${d}`);
  return t;
};

const originalTz = process.env.TZ;
afterAll(() => {
  process.env.TZ = originalTz;
});

for (const tz of ["Europe/Amsterdam", "Asia/Jakarta", "America/New_York"]) {
  describe(`TZ=${tz}`, () => {
    test("setup", () => {
      process.env.TZ = tz;
      expect(new Date(Date.UTC(2026, 6, 1, 12)).getTimezoneOffset()).toBe(
        tz === "Asia/Jakarta" ? -420 : tz === "America/New_York" ? 240 : -120,
      );
    });

    test("amsterdamNow reads Amsterdam wall time, with seconds", () => {
      expect(amsterdamNow(new Date(Date.UTC(2026, 11, 27, 13, 32, 7)))).toEqual({
        year: 2026,
        month: 12,
        day: 27,
        minutes: 14 * 60 + 32,
        seconds: 7,
      });
    });

    test("amsterdamInstant: winter, summer, both DST Sundays, 29 Feb", () => {
      expect(amsterdamInstant(2026, 12, 27, toMinutes("06:41"))).toEqual(at(2026, 12, 27, "06:41", 1));
      expect(amsterdamInstant(2026, 7, 1, toMinutes("04:10"))).toEqual(at(2026, 7, 1, "04:10", 2));
      expect(amsterdamInstant(2026, 3, 29, toMinutes("06:00"))).toEqual(at(2026, 3, 29, "06:00", 2));
      expect(amsterdamInstant(2026, 10, 25, toMinutes("06:00"))).toEqual(at(2026, 10, 25, "06:00", 1));
      expect(amsterdamInstant(2028, 2, 29, toMinutes("06:30"))).toEqual(at(2028, 2, 29, "06:30", 1));
      // day overflow rolls the date: 32 Dec 2026 = 1 Jan 2027
      expect(amsterdamInstant(2026, 12, 32, toMinutes("07:00"))).toEqual(at(2027, 1, 1, "07:00", 1));
    });

    test("each boundary: exactly at a time, that time is current and the next one is next", () => {
      const t = times(2026, 12, 27);
      for (let i = 0; i < 5; i++) {
        const now = at(2026, 12, 27, t[i], 1);
        const n = nextPrayer(now)!;
        expect(n.index).toBe(i + 1);
        expect(n.tomorrow).toBe(false);
        expect(n.ms).toBe(toMinutes(t[i + 1]) * 60_000 - toMinutes(t[i]) * 60_000);
      }
    });

    test("one second before a time counts down to 1 s", () => {
      const t = times(2026, 12, 27);
      const now = new Date(at(2026, 12, 27, t[2], 1).getTime() - 1000);
      expect(nextPrayer(now)).toEqual({ index: 2, time: t[2], tomorrow: false, ms: 1000 });
    });

    test("00:00 to Fadjr: Isha still highlighted, next is today's Fadjr", () => {
      const t = times(2026, 12, 27);
      const now = at(2026, 12, 27, "00:05", 1);
      expect(prayerState(t, 5).active).toBe(5);
      const n = nextPrayer(now)!;
      expect(n).toMatchObject({ index: 0, time: t[0], tomorrow: false });
      expect(n.ms).toBe((toMinutes(t[0]) - 5) * 60_000);
    });

    test("after Isha: tomorrow's Fadjr", () => {
      const t = times(2026, 12, 27);
      const now = plusMin(at(2026, 12, 27, t[5], 1), 1);
      const tomorrow = times(2026, 12, 28);
      const n = nextPrayer(now)!;
      expect(n).toMatchObject({ index: 0, time: tomorrow[0], tomorrow: true });
      expect(n.ms).toBe(at(2026, 12, 28, tomorrow[0], 1).getTime() - now.getTime());
    });

    test("New Year's Eve after Isha: 1 January's Fadjr of the next year", () => {
      const now = at(2026, 12, 31, "23:30", 1);
      const n = nextPrayer(now)!;
      expect(n).toMatchObject({ index: 0, time: times(2027, 1, 1)[0], tomorrow: true });
      expect(n.ms).toBe(at(2027, 1, 1, times(2027, 1, 1)[0], 1).getTime() - now.getTime());
    });

    // Last Sundays of March/October: the night before, the wait to Fadjr is one hour shorter/longer than the wall clock suggests.
    for (const [y, m, d, before, after] of [
      [2026, 3, 29, 1, 2],
      [2026, 10, 25, 2, 1],
      [2027, 3, 28, 1, 2],
      [2027, 10, 31, 2, 1],
    ] as const) {
      test(`DST night before ${y}-${m}-${d}: countdown to Fadjr uses the new offset`, () => {
        const now = at(y, m, d - 1, "23:00", before);
        const fadjr = times(y, m, d)[0];
        const n = nextPrayer(now)!;
        expect(n).toMatchObject({ index: 0, time: fadjr, tomorrow: true });
        expect(n.ms).toBe(at(y, m, d, fadjr, after).getTime() - now.getTime());
        const wallMinutes = 60 + toMinutes(fadjr);
        expect(n.ms / 60_000).toBe(wallMinutes + (before - after) * 60);
      });
      test(`DST Sunday ${y}-${m}-${d}: daytime countdown in the new offset`, () => {
        const t = times(y, m, d);
        const now = plusMin(at(y, m, d, t[2], after), 10);
        expect(nextPrayer(now)!.ms).toBe((toMinutes(t[3]) - toMinutes(t[2]) - 10) * 60_000);
      });
    }

    test("29 Feb 2028 has a schedule and rolls over to 1 March", () => {
      const t = times(2028, 2, 29);
      const n = nextPrayer(plusMin(at(2028, 2, 29, t[5], 1), 1))!;
      expect(n).toMatchObject({ index: 0, time: times(2028, 3, 1)[0], tomorrow: true });
    });
  });
}
