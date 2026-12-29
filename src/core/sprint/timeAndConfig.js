/**
 * Sprint planner tiers, baseline levels, local date/time formatters, and default config.
 */

export const TARGET_TIERS = {
  pass60: {
    id: 'pass60',
    label: '保 60 分过线',
    badge: '保底 60 分',
    strategy: '优先吃透客观题与高频基础模板，守住 60 分及格红线，果断战略性放弃偏难题。'
  },
  solid75: {
    id: 'solid75',
    label: '先稳 60 · 冲 75+',
    badge: '先稳 60 · 再冲 75+',
    strategy: '按分值性价比倒排顺序：先清高频客观题与套路大题，再背速记卡并清零错题。'
  },
  high85: {
    id: 'high85',
    label: '先稳 60 · 冲 85+ 高分',
    badge: '先稳 60 · 再冲 85+',
    strategy: '全章覆盖 + 错题清零 + 闭卷限时模考 + 难点/综合变式拔高，稳冲 85+ 高分。'
  }
};

export const BASELINE_LEVELS = {
  zero: { id: 'zero', label: '零基础 / 刚开坑', desc: '先看章要点与核心公式，再刷高频客观题建立手感' },
  review: { id: 'review', label: '学过一遍 · 查漏补缺', desc: '边刷边查薄弱章，重点攻克核心大题与易错点' },
  sprint: { id: 'sprint', label: '有基础 · 冲刺提分', desc: '直接主攻未掌握题、错题清零与 1:1 限时模考' }
};

export function uid(prefix = 'sp') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatLocalDateTime(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function parseLocalDateTime(str) {
  if (!str || typeof str !== 'string') return null;
  const m = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const da = Number(m[3]);
  const hh = m[4] != null ? Number(m[4]) : 14;
  const mm = m[5] != null ? Number(m[5]) : 0;
  const d = new Date(y, mo, da, hh, mm, 0, 0);
  if (Number.isNaN(d.getTime())) return null;
  return d.getTime();
}

export function formatShortDateTime(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatMonthDay(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatCountdown(examDateTime, nowMs = Date.now()) {
  const targetMs = parseLocalDateTime(examDateTime);
  if (targetMs === null) {
    return { valid: false, expired: false, hoursLeft: null, text: '尚未设定开考时间', short: '未设时间' };
  }
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { valid: true, expired: true, hoursLeft: 0, text: '已到开考时间 / 自主复盘中', short: '已开考' };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hoursLeft = Math.round((diffMs / 3600000) * 10) / 10;
  const text =
    days > 0
      ? `${days} 天 ${pad2(hours)} 小时 ${pad2(mins)} 分 ${pad2(secs)} 秒`
      : `${pad2(hours)} 小时 ${pad2(mins)} 分 ${pad2(secs)} 秒`;
  const short = days > 0 ? `${days}天${hours}小时` : `${Math.max(1, Math.round(hoursLeft))}小时`;
  return { valid: true, expired: false, hoursLeft, days, hours, mins, secs, text, short };
}

export function defaultSprintConfig({ examDate = '', nowMs = Date.now() } = {}) {
  const roundedStart = new Date(nowMs);
  roundedStart.setSeconds(0, 0);
  const mins = roundedStart.getMinutes();
  roundedStart.setMinutes(mins < 30 ? 0 : 30);

  const hasExplicitDate = Boolean(examDate && /^\d{4}-\d{2}-\d{2}$/.test(examDate));
  let examDateTime = '';
  if (hasExplicitDate) {
    examDateTime = `${examDate}T14:00`;
  } else {
    const defExam = new Date(roundedStart.getTime() + 48 * 3600 * 1000);
    defExam.setHours(14, 0, 0, 0);
    examDateTime = formatLocalDateTime(defExam.getTime());
  }

  return {
    examDateTime,
    examDateIsDefault: !hasExplicitDate,
    examDateUpdatedAt: hasExplicitDate ? nowMs : 0,
    startDateTime: formatLocalDateTime(roundedStart.getTime()),
    dailyHours: 6,
    targetTier: 'solid75',
    baseline: 'review',
    focusChapters: [],
    title: '',
    strategyNote: ''
  };
}
