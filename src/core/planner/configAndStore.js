/**
 * Planner configuration, time-budget estimation, and scoped daily-plan persistence.
 */
import { SUBJECTS } from '../../subjects/registry.js';
import { safeGetItem, safeSetItem, safeParseJson } from '../dataMigration.js';
import { isCardId } from '../reviewScheduler.js';
import { getMode } from '../judge.js';

export const PLANNER_CONFIG_KEY = 'feh-planner-config-v3';
export const DAILY_PLAN_KEY = 'feh-daily-plan-v3';

export const TIME_BUDGET_PRESETS = [
  { minutes: 5, label: '5 分钟', desc: '快速启动' },
  { minutes: 15, label: '15 分钟', desc: '碎片学习' },
  { minutes: 25, label: '25 分钟', desc: '专注学习' },
  { minutes: 45, label: '45 分钟', desc: '强化学习' },
  { minutes: 60, label: '60 分钟', desc: '标准学习' },
  { minutes: 90, label: '90 分钟', desc: '综合复习' },
  { minutes: 120, label: '120 分钟', desc: '深度复习' }
];

/**
 * Baseline estimated minutes per item by subject & question type.
 * Reflects real cognitive & calculation effort across disciplines.
 */
export function estimateQuestionMinutes(subjectId, q, avgSecCache = {}) {
  if (!q) return 1.0;
  if (isCardId(q.id) || q.ask) return 0.45;

  const mode = getMode(q);
  let baseMin = 1.0;
  if (subjectId === 'analog-electronics' || subjectId === 'analog-electronics-opto') {
    if (mode === 'subjective' || q.t === '电路分析题') baseMin = 5.5;
    else if (mode === 'fill') baseMin = 2.0;
    else baseMin = 1.2;
  } else if (subjectId === 'probability' || subjectId === 'probability-statistics') {
    if (mode === 'subjective' || q.t === '计算与解答题') baseMin = 5.0;
    else if (mode === 'fill') baseMin = 2.2;
    else baseMin = 1.3;
  } else if (subjectId === 'signals-and-systems') {
    if (mode === 'subjective' || q.t === '计算与分析题') baseMin = 5.5;
    else if (mode === 'fill') baseMin = 2.2;
    else baseMin = 1.3;
  } else if (subjectId === 'maogai') {
    if (mode === 'subjective') baseMin = 3.5;
    else if (mode === 'multi') baseMin = 0.9;
    else baseMin = 0.65;
  } else if (subjectId === 'english-translation' || subjectId === 'english-iv') {
    if (mode === 'subjective') baseMin = 4.0;
    else baseMin = 0.75;
  } else if (subjectId === 'csapp') {
    if (mode === 'subjective') baseMin = 5.5;
    else if (mode === 'fill') baseMin = 4.0;
    else baseMin = 1.2;
  } else if (subjectId === 'oop-java') {
    if (q.t === '程序设计题') baseMin = 6.0;
    else if (q.t === '阅读程序题') baseMin = 3.5;
    else if (mode === 'fill') baseMin = 3.0;
    else baseMin = 1.1;
  } else if (subjectId === 'computer-networks') {
    if (q.t === '综合应用题') baseMin = 5.0;
    else if (mode === 'subjective') baseMin = 3.0;
    else baseMin = 0.75;
  } else if (subjectId === 'linux-os') {
    if (q.t === '综合应用题' || q.t === '代码题') baseMin = 4.5;
    else if (mode === 'subjective') baseMin = 3.0;
    else baseMin = 0.8;
  } else if (subjectId === 'database-principles') {
    if (mode === 'subjective') baseMin = 4.0;
    else baseMin = 0.85;
  } else {
    baseMin = mode === 'subjective' ? 3.5 : mode === 'fill' ? 1.5 : 0.8;
  }

  // Blend gently with user's actual historical median duration when available
  const histSec = avgSecCache[subjectId];
  if (histSec && histSec >= 10) {
    const histMin = histSec / 60;
    // Scale gently within [0.6x, 1.8x] of baseline
    const ratio = Math.max(0.6, Math.min(1.8, histMin / 1.5));
    return Number((baseMin * (0.75 + 0.25 * ratio)).toFixed(2));
  }
  return baseMin;
}

export function defaultPlannerConfig() {
  const subjects = {};
  for (const s of SUBJECTS) {
    subjects[s.id] = {
      enabled: true,
      paused: false,
      importance: 3, // 1..5
      targetScore: 85, // 60..100
      weakChapters: []
    };
  }
  return {
    dailyMinutes: 45,
    subjects,
    updatedAt: 0
  };
}

export function loadPlannerConfig() {
  const def = defaultPlannerConfig();
  const raw = safeParseJson(safeGetItem(PLANNER_CONFIG_KEY), null);
  if (!raw || typeof raw !== 'object') return def;
  const subjects = { ...def.subjects };
  for (const s of SUBJECTS) {
    if (raw.subjects && raw.subjects[s.id]) {
      subjects[s.id] = {
        ...def.subjects[s.id],
        ...raw.subjects[s.id],
        importance: Math.max(1, Math.min(5, Number(raw.subjects[s.id].importance) || 3)),
        targetScore: Math.max(60, Math.min(100, Number(raw.subjects[s.id].targetScore) || 85)),
        weakChapters: Array.isArray(raw.subjects[s.id].weakChapters) ? raw.subjects[s.id].weakChapters : []
      };
    }
  }
  return {
    dailyMinutes: Math.max(5, Math.min(360, Number(raw.dailyMinutes) || 45)),
    subjects,
    updatedAt: Number(raw.updatedAt) || 0
  };
}

export function savePlannerConfig(cfg) {
  const next = { ...cfg, updatedAt: Date.now() };
  safeSetItem(PLANNER_CONFIG_KEY, next);
  return next;
}

function planStorageKey(scopeId = null) {
  return scopeId ? `${DAILY_PLAN_KEY}:${scopeId}` : DAILY_PLAN_KEY;
}

export function listSavedDailyPlanScopes() {
  const scopes = [];
  if (typeof localStorage === 'undefined') return scopes;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === DAILY_PLAN_KEY) {
        scopes.push(null);
      } else if (k && k.startsWith(`${DAILY_PLAN_KEY}:`)) {
        scopes.push(k.slice(DAILY_PLAN_KEY.length + 1));
      }
    }
  } catch {
    // ignore storage iteration failure
  }
  return scopes;
}

export function isPlanAllCompleted(tasks) {
  return Array.isArray(tasks) && tasks.length > 0 && tasks.every((t) => t.status === 'done');
}

export function loadSavedDailyPlan(scopeId = null) {
  return safeParseJson(safeGetItem(planStorageKey(scopeId)), null);
}

export function saveDailyPlan(plan, scopeId = null) {
  if (!plan) return false;
  const resolvedScope = scopeId ?? plan.scopeId ?? null;
  plan.scopeId = resolvedScope;
  plan.updatedAt = Date.now();
  return safeSetItem(planStorageKey(resolvedScope), plan).ok;
}

export function recomputePlanTotals(plan) {
  const tasks = Array.isArray(plan.tasks) ? plan.tasks : [];
  plan.totalTargetCount = tasks.reduce((s, t) => s + (t.targetCount || 0), 0);
  plan.totalEstMinutes = tasks.reduce((s, t) => s + (t.estMinutes || 0), 0);
  plan.allCompleted = isPlanAllCompleted(tasks);
  return plan;
}
