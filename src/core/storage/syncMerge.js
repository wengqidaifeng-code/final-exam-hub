/**
 * Conflict-free subject DB merge and same-day cross-device daily plan reconciliation.
 */
import { normalizeSubjectDB, safeGetItem, safeParseJson } from '../dataMigration.js';
import { OUTCOMES } from '../mastery.js';

/**
 * P0 #7 Fix: Reliable conflict-free merge for a single subject DB.
 * - Compares real attempt timestamp (`lastAt`) first so a newer wrong answer is NEVER overwritten
 *   by an older record that happened to have a larger `due` timestamp.
 * - Merges `starredMeta` and `noteMeta` by `updatedAt` so un-starring and note edits/deletions sync properly.
 * - Preserves local unfinished `exam` draft untouched.
 */
export function mergeSubjectDB(localRaw, remoteRaw) {
  const out = normalizeSubjectDB(localRaw);
  if (!remoteRaw || typeof remoteRaw !== 'object') return out;
  const remote = normalizeSubjectDB(remoteRaw);

  // 1. Merge question/card stats by authentic timestamp + cumulative counters
  for (const [id, rs] of Object.entries(remote.stats || {})) {
    if (!rs || typeof rs !== 'object') continue;
    const ls = out.stats[id];
    if (!ls) {
      out.stats[id] = { ...rs };
      continue;
    }
    const rLast = Number(rs.lastAt) || 0;
    const lLast = Number(ls.lastAt) || 0;

    // Pick the fresher state as primary when timestamps differ; tie-break by tries then errors (conservative)
    let newer;
    let older;
    if (rLast !== lLast) {
      newer = rLast > lLast ? rs : ls;
      older = rLast > lLast ? ls : rs;
    } else if ((rs.tries || 0) !== (ls.tries || 0)) {
      newer = (rs.tries || 0) > (ls.tries || 0) ? rs : ls;
      older = (rs.tries || 0) > (ls.tries || 0) ? ls : rs;
    } else {
      // Same timestamp & tries: keep more conservative (earlier due / higher errors) so errors are not lost
      newer = (rs.errors || 0) >= (ls.errors || 0) ? rs : ls;
      older = newer === rs ? ls : rs;
    }

    const mergedStat = {
      ...older,
      ...newer,
      tries: Math.max(newer.tries || 0, older.tries || 0),
      errors: Math.max(newer.errors || 0, older.errors || 0),
      lastAt: Math.max(rLast, lLast),
      lastOkAt: Math.max(Number(rs.lastOkAt) || 0, Number(ls.lastOkAt) || 0)
    };
    for (const k of ['indTries', 'indCorrect', 'guessed', 'hinted', 'revealed', 'paperCorrect', 'subCorrect', 'lastWrongAt']) {
      const v = Math.max(Number(rs[k]) || 0, Number(ls[k]) || 0);
      if (v > 0 || Object.prototype.hasOwnProperty.call(ls, k) || Object.prototype.hasOwnProperty.call(rs, k)) {
        mergedStat[k] = v;
      }
    }
    out.stats[id] = mergedStat;
  }

  // 2. Merge variantStats
  for (const [vid, rv] of Object.entries(remote.variantStats || {})) {
    const lv = out.variantStats[vid];
    if (!lv || (rv.lastAt || 0) > (lv.lastAt || 0)) {
      out.variantStats[vid] = {
        ...rv,
        tries: Math.max(rv.tries || 0, lv?.tries || 0),
        correct: Math.max(rv.correct || 0, lv?.correct || 0)
      };
    }
  }

  // 3. Deduplicate exam history
  const map = new Map();
  for (const h of [...(remote.history || []), ...(out.history || [])]) {
    if (h && h.time) map.set(`${h.time}-${h.end || 0}`, h);
  }
  out.history = [...map.values()].sort((a, b) => (b.end || 0) - (a.end || 0) || b.time - a.time);

  // 4. Chapter & subjective study marks
  const rank = { '': 0, review: 1, done: 2 };
  for (const [k, v] of Object.entries(remote.chMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.chMarks[k] || ''] || 0)) out.chMarks[k] = v;
  }
  for (const [k, v] of Object.entries(remote.kpMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.kpMarks[k] || ''] || 0)) out.kpMarks[k] = v;
  }
  for (const [k, v] of Object.entries(remote.chNotes || {})) {
    const clean = String(v || '').trim();
    if (clean && (!out.chNotes[k] || clean.length >= String(out.chNotes[k]).length)) {
      out.chNotes[k] = clean;
    }
  }
  for (const [k, v] of Object.entries(remote.subMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.subMarks[k] || ''] || 0)) out.subMarks[k] = v;
  }

  // 5. Starred & un-starred sync via timestamped starredMeta
  for (const [k, rm] of Object.entries(remote.starredMeta || {})) {
    const lm = out.starredMeta[k];
    if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
      out.starredMeta[k] = { val: Boolean(rm.val), updatedAt: Number(rm.updatedAt) || 1 };
      if (rm.val) out.starred[k] = true;
      else delete out.starred[k];
    }
  }

  // 6. Notes updates & deletions sync via timestamped noteMeta
  for (const [k, rm] of Object.entries(remote.noteMeta || {})) {
    const lm = out.noteMeta[k];
    if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
      const clean = String(rm.text || '').trim();
      out.noteMeta[k] = { text: clean, updatedAt: Number(rm.updatedAt) || 1 };
      if (clean) out.notes[k] = clean;
      else delete out.notes[k];
    }
  }

  // 7. Mistakes & vocabMarks
  for (const [k, rm] of Object.entries(remote.mistakes || {})) {
    const lm = out.mistakes[k];
    if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
      out.mistakes[k] = { ...rm };
    }
  }
  for (const [k, rv] of Object.entries(remote.vocabMarks || {})) {
    const lv = out.vocabMarks[k];
    if (!lv || (rv.updatedAt || 0) > (lv.updatedAt || 0)) {
      out.vocabMarks[k] = { ...rv };
    }
  }

  // 8. Templates
  const tplMap = new Map();
  for (const t of [...(out.templates || []), ...(remote.templates || [])]) {
    if (!t || !t.id) continue;
    const prev = tplMap.get(t.id);
    if (!prev || (t.updatedAt || 0) >= (prev.updatedAt || 0)) tplMap.set(t.id, t);
  }
  out.templates = [...tplMap.values()];

  // 9. Sprint plan sync (latest updatedAt wins)
  if (remote.sprintPlan && typeof remote.sprintPlan === 'object' && Array.isArray(remote.sprintPlan.phases)) {
    const localAt = Number(out.sprintPlan?.updatedAt) || 0;
    const remoteAt = Number(remote.sprintPlan.updatedAt) || 0;
    if (!out.sprintPlan || remoteAt > localAt) {
      out.sprintPlan = remote.sprintPlan;
    }
  }

  // 10. Closed-book chapter diagnostics deduplication by id
  const diagMap = new Map();
  for (const d of [...(out.diagnostics || []), ...(remote.diagnostics || [])]) {
    if (d && d.id) diagMap.set(d.id, d);
  }
  out.diagnostics = [...diagMap.values()].sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0)).slice(0, 40);

  if (!out.last && remote.last) out.last = remote.last;
  // Local unfinished exam draft (`out.exam`) is ALWAYS preserved untouched
  return out;
}

export const DAILY_PLAN_PREFIX = 'feh-daily-plan-v3';
export const DEFAULT_PLAN_SCOPE_TOKEN = '__default__';

export function storageKeyForPlanScope(scopeToken) {
  return !scopeToken || scopeToken === DEFAULT_PLAN_SCOPE_TOKEN
    ? DAILY_PLAN_PREFIX
    : `${DAILY_PLAN_PREFIX}:${scopeToken}`;
}

export function collectAllStoredDailyPlans() {
  const plans = {};
  if (typeof localStorage === 'undefined') return plans;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === DAILY_PLAN_PREFIX) {
        const parsed = safeParseJson(safeGetItem(k), null);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.tasks)) {
          plans[DEFAULT_PLAN_SCOPE_TOKEN] = parsed;
        }
      } else if (k && k.startsWith(`${DAILY_PLAN_PREFIX}:`)) {
        const scopeToken = k.slice(DAILY_PLAN_PREFIX.length + 1);
        const parsed = safeParseJson(safeGetItem(k), null);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.tasks)) {
          plans[scopeToken] = parsed;
        }
      }
    }
  } catch {
    // ignore
  }
  return plans;
}

function taskOwnsEventItem(t, subjectId, itemId) {
  if (!t || !subjectId || !itemId) return false;
  if (t.stage === 'retention' && Array.isArray(t.queueItems)) {
    return t.queueItems.some((qi) => qi.subjectId === subjectId && qi.itemId === itemId);
  }
  return t.subjectId === subjectId && Array.isArray(t.queueIds) && t.queueIds.includes(itemId);
}

export function mergeDailyPlanRecord(localPlan, remotePlan, { onlySubjectId = null, mergedEvents = [] } = {}) {
  if (!remotePlan || typeof remotePlan !== 'object' || !Array.isArray(remotePlan.tasks)) {
    return localPlan || null;
  }

  let nextPlan = null;
  if (!localPlan || !Array.isArray(localPlan.tasks)) {
    if (onlySubjectId) return null;
    nextPlan = JSON.parse(JSON.stringify(remotePlan));
  } else if ((remotePlan.dateKey || '') > (localPlan.dateKey || '')) {
    if (onlySubjectId) return localPlan;
    nextPlan = JSON.parse(JSON.stringify(remotePlan));
  } else if ((remotePlan.dateKey || '') < (localPlan.dateKey || '')) {
    nextPlan = JSON.parse(JSON.stringify(localPlan));
  } else {
    // Same-day merge across devices (Phone & PC)
    const base = onlySubjectId
      ? localPlan
      : (remotePlan.updatedAt || 0) >= (localPlan.updatedAt || 0)
        ? remotePlan
        : localPlan;
    const other = base === remotePlan ? localPlan : remotePlan;

    const findPartnerTask = (t) => {
      const byId = (other.tasks || []).find((x) => x.id === t.id);
      if (byId) return byId;
      return (other.tasks || []).find((x) => x.subjectId === t.subjectId && x.stage === t.stage);
    };

    const mergedTasks = (base.tasks || []).map((t) => {
      if (onlySubjectId && t.subjectId !== onlySubjectId) return { ...t };
      const ot = findPartnerTask(t);
      if (!ot) return { ...t };
      const unionIds = [...new Set([...(t.completedIds || []), ...(ot.completedIds || [])])];
      const validUnionIds = Array.isArray(t.queueIds) && t.stage !== 'retention'
        ? unionIds.filter((tok) => {
            const prefix = `${t.subjectId}:`;
            return !tok.startsWith(prefix) || t.queueIds.includes(tok.slice(prefix.length));
          })
        : unionIds;
      const doneCount = Math.min(t.targetCount || 0, Math.max(t.doneCount || 0, ot.doneCount || 0, validUnionIds.length));
      const extraCount = Math.max(t.extraCount || 0, ot.extraCount || 0);
      const status =
        doneCount >= (t.targetCount || 0) && (t.targetCount || 0) > 0
          ? 'done'
          : t.status === 'deferred' && ot.status === 'deferred'
            ? 'deferred'
            : doneCount > 0
              ? 'in_progress'
              : t.status === 'deferred' || ot.status === 'deferred'
                ? 'deferred'
                : 'pending';
      return { ...t, completedIds: validUnionIds, doneCount, extraCount, status };
    });

    nextPlan = {
      ...base,
      tasks: mergedTasks,
      deferredForDate: base.deferredForDate || other.deferredForDate || undefined,
      deferredTasks:
        Array.isArray(base.deferredTasks) && base.deferredTasks.length
          ? base.deferredTasks
          : Array.isArray(other.deferredTasks)
            ? other.deferredTasks
            : undefined,
      extraDoneCount: Math.max(localPlan.extraDoneCount || 0, remotePlan.extraDoneCount || 0),
      updatedAt: Math.max(localPlan.updatedAt || 0, remotePlan.updatedAt || 0)
    };
  }

  // Reconcile any answered attempt events from the same date into task progress
  if (nextPlan && Array.isArray(nextPlan.tasks) && Array.isArray(mergedEvents) && mergedEvents.length) {
    const dayEvents = mergedEvents.filter(
      (ev) =>
        ev &&
        ev.type === 'attempt' &&
        ev.dateKey === nextPlan.dateKey &&
        ev.outcome !== OUTCOMES.SKIPPED &&
        ev.outcome !== OUTCOMES.REVEALED_ONLY &&
        ev.subjectId &&
        ev.itemId &&
        (!onlySubjectId || ev.subjectId === onlySubjectId)
    );
    for (const ev of dayEvents) {
      const token = `${ev.subjectId}:${ev.itemId}`;
      for (const t of nextPlan.tasks) {
        if (!taskOwnsEventItem(t, ev.subjectId, ev.itemId)) continue;
        t.completedIds = Array.isArray(t.completedIds) ? t.completedIds : [];
        if (!t.completedIds.includes(token)) {
          t.completedIds.push(token);
          if ((t.doneCount || 0) < (t.targetCount || 0)) {
            t.doneCount = (t.doneCount || 0) + 1;
          }
          t.status = t.doneCount >= (t.targetCount || 0) && (t.targetCount || 0) > 0 ? 'done' : t.doneCount > 0 ? 'in_progress' : t.status;
        }
        break;
      }
    }
  }

  if (nextPlan && Array.isArray(nextPlan.tasks)) {
    // Strict completion: deferred tasks are NOT completed
    nextPlan.allCompleted = nextPlan.tasks.length > 0 && nextPlan.tasks.every((t) => t.status === 'done');
  }
  return nextPlan;
}
