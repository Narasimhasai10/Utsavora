/**
 * Asia/Kolkata (IST, UTC+05:30) date utilities.
 * India does not observe DST, so offset is always +05:30.
 */

export const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns YYYY-MM-DD for the current date in Asia/Kolkata.
 * @param {Date} [now]
 * @returns {string}
 */
export function getTodayIST(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

/**
 * Normalizes a Date or YYYY-MM-DD / ISO string to YYYY-MM-DD in Asia/Kolkata.
 * If already YYYY-MM-DD, returns it directly to avoid timezone drift.
 * @param {string|Date} value
 * @returns {string|null}
 */
export function toDateStringIST(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const d = new Date(trimmed);
    if (Number.isNaN(d.getTime())) return null;
    return getTodayIST(d);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return getTodayIST(value);
  }
  return null;
}

/**
 * Builds an inclusive array of YYYY-MM-DD strings between startDate and endDate.
 * Uses pure UTC calendar stepping on YYYY-MM-DD tuples so DST/local TZ cannot drift days.
 * @param {string|Date} startDate
 * @param {string|Date} [endDate]
 * @returns {string[]}
 */
export function getDateRangeIST(startDate, endDate) {
  const startStr = toDateStringIST(startDate);
  if (!startStr) return [];
  const endStr = toDateStringIST(endDate || startStr) || startStr;
  if (endStr < startStr) return [startStr];

  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  const cur = new Date(Date.UTC(sy, sm - 1, sd));
  const last = new Date(Date.UTC(ey, em - 1, ed));

  const dates = [];
  let safety = 0;
  while (cur <= last && safety < 366) {
    const y = cur.getUTCFullYear();
    const m = String(cur.getUTCMonth() + 1).padStart(2, '0');
    const d = String(cur.getUTCDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    cur.setUTCDate(cur.getUTCDate() + 1);
    safety += 1;
  }
  return dates;
}

/**
 * Returns true if the given date (YYYY-MM-DD or Date/ISO) is strictly before today in IST.
 * @param {string|Date} value
 * @param {Date} [now]
 * @returns {boolean}
 */
export function isPastDateIST(value, now = new Date()) {
  const dateStr = toDateStringIST(value);
  if (!dateStr) return false;
  return dateStr < getTodayIST(now);
}

/**
 * Returns true if the given date is today or in the future in IST.
 * @param {string|Date} value
 * @param {Date} [now]
 * @returns {boolean}
 */
export function isTodayOrFutureIST(value, now = new Date()) {
  const dateStr = toDateStringIST(value);
  if (!dateStr) return false;
  return dateStr >= getTodayIST(now);
}
