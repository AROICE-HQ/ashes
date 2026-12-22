// Pure date maths. No DOM, no storage, so all of it is unit tested.

const DAY = 86_400_000;
const YEAR_DAYS = 365.2425;

/** Parse "YYYY-MM-DD" as a local calendar date. `new Date(string)` would read
 *  it as UTC, which shifts the birthday by a day west of Greenwich. */
export function parseDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}

export function toISO(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addYears(d, n) {
  const r = new Date(d);
  r.setFullYear(r.getFullYear() + n);
  return r;
}

export function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Whole calendar days between two dates, immune to daylight saving. */
export function daysBetween(a, b) {
  const utc = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((utc(b) - utc(a)) / DAY);
}

export function fullYears(from, to) {
  let y = to.getFullYear() - from.getFullYear();
  if (addYears(from, y) > to) y--;
  return y;
}

export function ageAt(dob, now = new Date()) {
  const y = fullYears(dob, now);
  return y + daysBetween(addYears(dob, y), now) / YEAR_DAYS;
}

/** The moment the estimate runs out. Lifespan may be fractional. */
export function endDate(dob, lifespan) {
  const whole = Math.floor(lifespan);
  return addDays(addYears(dob, whole), Math.round((lifespan - whole) * YEAR_DAYS));
}

/** Calendar breakdown between two moments: years, then days, then h/m/s. */
export function span(from, to) {
  if (to <= from) return { years: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const years = fullYears(from, to);
  const base = addYears(from, years);
  let days = daysBetween(base, to);
  if (addDays(base, days) > to) days--;
  let s = Math.floor((to - addDays(base, days)) / 1000);
  const hours = Math.floor(s / 3600);
  s %= 3600;
  return { years, days, hours, minutes: Math.floor(s / 60), seconds: s % 60 };
}

/** Position in the grid of weeks: one column per year of life, 52 weeks each.
 *  The last week of a year absorbs its one or two spare days. */
export function weekOf(dob, date) {
  const year = fullYears(dob, date);
  const week = Math.min(51, Math.floor(daysBetween(addYears(dob, year), date) / 7));
  return { year, week, index: year * 52 + week };
}

export function weekRange(dob, index) {
  const start = addDays(addYears(dob, Math.floor(index / 52)), (index % 52) * 7);
  const end = index % 52 === 51
    ? addDays(addYears(dob, Math.floor(index / 52) + 1), -1)
    : addDays(start, 6);
  return { start, end };
}

export const totalWeeks = (lifespan) => Math.round(lifespan * 52);

export const FORMATS = {
  full: { label: 'Years to seconds', left: '{y}y {d}d {h}h {m}m {s}s left', lived: '{y}y {d}d {h}h {m}m {s}s lived' },
  standard: { label: 'Years to minutes', left: '{y}y {d}d {h}h {m}m left', lived: '{y}y {d}d {h}h {m}m lived' },
  simple: { label: 'Years and days', left: '{y}y {d}d left', lived: '{y}y {d}d lived' },
  weeks: { label: 'Weeks', left: '{weeks} weeks left', lived: '{weeks} weeks lived' },
  days: { label: 'Days', left: '{days}d left', lived: '{days}d lived' },
  percent: { label: 'Percentage', left: '{percent}% left', lived: '{percent}% lived' },
};

export const TOKENS = ['y', 'd', 'h', 'm', 's', 'days', 'weeks', 'percent', 'age'];

/** Everything a clock can show at this instant. */
export function reading(dob, lifespan, direction = 'left', now = new Date()) {
  const end = endDate(dob, lifespan);
  const [from, to] = direction === 'lived' ? [dob, now] : [now, end];
  const t = span(from, to);
  const lived = Math.min(1, Math.max(0, (now - dob) / (end - dob)));
  const pad = (n) => String(n).padStart(2, '0');
  const current = weekOf(dob, now).index;
  const weeks = direction === 'lived' ? current : Math.max(0, totalWeeks(lifespan) - current);
  return {
    ended: now >= end,
    lived,
    values: {
      y: String(t.years),
      d: String(t.days),
      h: pad(t.hours),
      m: pad(t.minutes),
      s: pad(t.seconds),
      days: Math.max(0, daysBetween(from, to)).toLocaleString('en-US'),
      weeks: weeks.toLocaleString('en-US'),
      percent: ((direction === 'lived' ? lived : 1 - lived) * 100).toFixed(7),
      age: ageAt(dob, now).toFixed(2),
    },
  };
}

/** Split a template into parts so numbers and words can be styled apart.
 *  Unknown tokens stay visible, so a typo is easy to spot. */
export function fill(template, values) {
  return template
    .split(/(\{\w+\})/)
    .filter(Boolean)
    .map((part) => {
      const key = part.slice(1, -1);
      return part[0] === '{' && Object.hasOwn(values, key)
        ? { value: true, text: values[key] }
        : { value: false, text: part };
    });
}
