/**
 * Pure local-calendar date utilities (timezone & DST safe).
 * All calendar-day diffs use Date.UTC(y, m - 1, d) so DST transitions and
 * near-midnight timestamps never cause off-by-one countdown bugs.
 */

export const DAY_MS = 86400000;

export function pad2(n) {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function getLocalDateKey(input = new Date()) {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input;
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    return `${fallback.getFullYear()}-${pad2(fallback.getMonth() + 1)}-${pad2(fallback.getDate())}`;
  }
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseLocalDate(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const m = dateStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const probe = new Date(y, mo - 1, d);
  if (probe.getFullYear() !== y || probe.getMonth() !== mo - 1 || probe.getDate() !== d) {
    return null;
  }
  return { y, m: mo, d };
}

function toCalendarDayNumber(y, m, d) {
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

/**
 * Exact local calendar day difference from `now` to `dateStr`.
 * - Yesterday => -1
 * - Today (00:00:00 ~ 23:59:59) => 0
 * - Tomorrow => 1
 * - Invalid / empty => null
 */
export function daysUntil(dateStr, now = new Date()) {
  const target = parseLocalDate(dateStr);
  if (!target) return null;
  const ref = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(ref.getTime())) return null;
  const todayNum = toCalendarDayNumber(ref.getFullYear(), ref.getMonth() + 1, ref.getDate());
  const targetNum = toCalendarDayNumber(target.y, target.m, target.d);
  return targetNum - todayNum;
}

export function diffDateKeys(fromKey, toKey) {
  const a = parseLocalDate(fromKey);
  const b = parseLocalDate(toKey);
  if (!a || !b) return null;
  return toCalendarDayNumber(b.y, b.m, b.d) - toCalendarDayNumber(a.y, a.m, a.d);
}

export function shiftLocalDateKey(dateKey, deltaDays) {
  const p = parseLocalDate(dateKey);
  if (!p) return getLocalDateKey();
  const shifted = new Date(p.y, p.m - 1, p.d + deltaDays);
  return getLocalDateKey(shifted);
}

export function getDayRangeKeys(endKey = getLocalDateKey(), count = 7) {
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(shiftLocalDateKey(endKey, -i));
  }
  return out;
}

export function getWeekRangeKeys(now = new Date()) {
  const ref = now instanceof Date ? now : new Date(now);
  const dow = ref.getDay(); // 0=Sun..6=Sat
  const offsetToMon = dow === 0 ? -6 : 1 - dow;
  const monKey = shiftLocalDateKey(getLocalDateKey(ref), offsetToMon);
  return Array.from({ length: 7 }, (_, i) => shiftLocalDateKey(monKey, i));
}

export function formatExamCountdown(days) {
  if (days === null || days === undefined) return '设考试日';
  if (days < 0) return '已结束';
  if (days === 0) return '今日考试';
  return `剩余 ${days} 天`;
}

export function formatDurationCompact(sec = 0) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 60) return `${s}秒`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m < 60) return r > 0 && m < 10 ? `${m}分${r}秒` : `${m}分钟`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm ? `${h}小时${rm}分` : `${h}小时`;
}
