// Calendar maths in Bangladesh time (UTC+6, no daylight saving).
// "Today", "this month", earnings per day… all follow the Dhaka calendar.
const OFFSET = 6 * 3600 * 1000;

// { y, m (0-11), d } of an instant, in Dhaka
export function dhakaParts(date = new Date()) {
  const t = new Date(new Date(date).getTime() + OFFSET);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
}

// The instant when that Dhaka calendar day starts (month/day may overflow, like Date.UTC)
export const dhakaStart = (y, m = 0, d = 1) => new Date(Date.UTC(y, m, d) - OFFSET);

export const DAY = 86400000;
