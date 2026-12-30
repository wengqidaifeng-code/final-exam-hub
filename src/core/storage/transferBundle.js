/**
 * Cross-device transfer bundle export, preview/merge, atomic commit, and FEZ/FE1 codec.
 */
import { SUBJECTS, getSubjectMeta, getCollegeMeta } from '../../subjects/registry.js';
import { HUB_META_KEY, safeGetItem, safeSetItem, safeParseJson } from '../dataMigration.js';
import {
  USER_PROFILE_KEY,
  LAST_COLLEGE_KEY,
  loadUserProfileRecord,
  mergeUserProfileRecord
} from '../userProfile.js';
import {
  loadStudyEvents,
  saveStudyEvents,
  loadDailySummaries,
  saveDailySummaries,
  mergeEventsAndSummaries
} from '../studyEvents.js';
import { DISCIPLINE_KEY, mergeDisciplineState } from '../disciplineChallenge.js';
import { COSMETICS_KEY, mergeCosmeticsState } from '../skinsAndTitles.js';
import {
  loadSubjectDB,
  saveSubjectDBDetailed,
  loadHubMeta
} from './subjectStore.js';
import {
  DAILY_PLAN_PREFIX,
  DEFAULT_PLAN_SCOPE_TOKEN,
  storageKeyForPlanScope,
  collectAllStoredDailyPlans,
  mergeSubjectDB,
  mergeDailyPlanRecord
} from './syncMerge.js';

const COACH_STATE_STORAGE_KEY = 'feh-coach-state-v5';
const STUDY_GROUPS_STORAGE_KEY = 'feh-study-groups-v1';
const STUDY_GROUPS_LEFT_STORAGE_KEY = 'feh-study-groups-left-v1';
const COMMENT_NICK_STORAGE_KEY = 'feh-comment-nickname';

function mergeLeftGroupsMap(localRaw, remoteRaw) {
  const out = {};
  for (const src of [localRaw, remoteRaw]) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) continue;
    for (const [roomId, ts] of Object.entries(src)) {
      const n = Number(ts) || 0;
      if (roomId && n > (out[roomId] || 0)) out[roomId] = n;
    }
  }
  const entries = Object.entries(out)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 200);
  return Object.fromEntries(entries);
}

function mergeStudyGroupsList(localRaw, remoteRaw, leftMap = {}) {
  const local = Array.isArray(localRaw) ? localRaw.filter((g) => g && g.roomId && g.memberToken) : [];
  const remote = Array.isArray(remoteRaw) ? remoteRaw.filter((g) => g && g.roomId && g.memberToken) : [];
  const hasTombstones = leftMap && Object.keys(leftMap).length > 0;
  if (!remote.length && !hasTombstones) return local.length ? local : null;
  const byId = new Map();
  for (const g of local) byId.set(String(g.roomId), g);
  for (const rg of remote) {
    const id = String(rg.roomId);
    const prev = byId.get(id);
    if (!prev) {
      byId.set(id, rg);
    } else {
      const pick = (Number(rg.updatedAt) || 0) > (Number(prev.updatedAt) || 0) ? rg : prev;
      byId.set(id, {
        ...prev,
        ...pick,
        joinedAt: Math.max(Number(prev.joinedAt || 0), Number(rg.joinedAt || 0)),
        lastReadMsgId: Math.max(Number(prev.lastReadMsgId || 0), Number(rg.lastReadMsgId || 0)),
        lastKnownMsgId: Math.max(Number(prev.lastKnownMsgId || 0), Number(rg.lastKnownMsgId || 0))
      });
    }
  }
  const filtered = [...byId.values()].filter((g) => {
    const leftAt = Number(leftMap?.[String(g.roomId)] || 0);
    if (!leftAt) return true;
    const latestActive = Math.max(Number(g.joinedAt || 0), Number(g.updatedAt || 0));
    return latestActive > leftAt;
  });
  return filtered.sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
}

function mergeCoachStatePayload(localRaw, remoteRaw) {
  const local = localRaw && typeof localRaw === 'object' ? localRaw : {};
  if (!remoteRaw || typeof remoteRaw !== 'object') return localRaw || null;
  const mergeByTs = (a = {}, b = {}, key) => {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) {
      if (!out[k] || (v?.[key] || 0) > (out[k]?.[key] || 0)) out[k] = v;
    }
    return out;
  };
  const retentionSnapshots = { ...(local.retentionSnapshots || {}) };
  for (const [sk, byDate] of Object.entries(remoteRaw.retentionSnapshots || {})) {
    retentionSnapshots[sk] = { ...(retentionSnapshots[sk] || {}) };
    for (const [dk, snap] of Object.entries(byDate || {})) {
      const cur = retentionSnapshots[sk][dk];
      if (!cur || (snap?.expectedItems?.length || 0) > (cur?.expectedItems?.length || 0)) {
        retentionSnapshots[sk][dk] = snap;
      }
    }
  }
  return {
    version: 1,
    dismissedOffers: mergeByTs(local.dismissedOffers, remoteRaw.dismissedOffers, 'dismissedAt'),
    remediatedOffers: mergeByTs(local.remediatedOffers, remoteRaw.remediatedOffers, 'completedAt'),
    voluntaryStops: mergeByTs(local.voluntaryStops, remoteRaw.voluntaryStops, 'stoppedAt'),
    skippedTasks: (remoteRaw.updatedAt || 0) > (local.updatedAt || 0) ? remoteRaw.skippedTasks || {} : local.skippedTasks || {},
    retentionSnapshots,
    budgetAdjustmentUndo: local.budgetAdjustmentUndo || remoteRaw.budgetAdjustmentUndo || null,
    updatedAt: Math.max(Number(local.updatedAt) || 0, Number(remoteRaw.updatedAt) || 0)
  };
}

export function buildTransferBundle(scopeSubjectId = null) {
  const subjects = {};
  const list = scopeSubjectId ? SUBJECTS.filter((s) => s.id === scopeSubjectId) : SUBJECTS;
  for (const s of list) {
    const db = loadSubjectDB(s.id);
    subjects[s.id] = { ...db, exam: null };
  }
  const allEvents = loadStudyEvents();
  const scopedEvents = scopeSubjectId ? allEvents.filter((e) => e.subjectId === scopeSubjectId) : allEvents;
  const allPlans = collectAllStoredDailyPlans();

  let scopedDailyPlans = allPlans;
  let scopedSummaries = loadDailySummaries();
  let scopedPlannerConfig = safeParseJson(safeGetItem('feh-planner-config-v3'), null);
  let scopedHub = loadHubMeta();

  if (scopeSubjectId) {
    // Keep single-subject exports strictly scoped so importing one subject never overwrites other subjects' config/dates
    const singleExamDate = scopedHub.examDates?.[scopeSubjectId];
    const singleExamMeta = scopedHub.examDateMeta?.[scopeSubjectId];
    scopedHub = {
      ...scopedHub,
      examDates: singleExamDate !== undefined ? { [scopeSubjectId]: singleExamDate } : {},
      examDateMeta: singleExamMeta ? { [scopeSubjectId]: singleExamMeta } : {}
    };
    scopedSummaries = {};
    scopedPlannerConfig = scopedPlannerConfig?.subjects?.[scopeSubjectId]
      ? {
          partialSubjectId: scopeSubjectId,
          updatedAt: scopedPlannerConfig.updatedAt || 0,
          subjects: { [scopeSubjectId]: scopedPlannerConfig.subjects[scopeSubjectId] }
        }
      : null;
    scopedDailyPlans = {};
    for (const [scopeToken, plan] of Object.entries(allPlans)) {
      const subTasks = (plan.tasks || []).filter((t) => t.subjectId === scopeSubjectId);
      if (subTasks.length) {
        scopedDailyPlans[scopeToken] = { ...plan, tasks: subTasks, partialSubjectId: scopeSubjectId };
      }
    }
  }

  return {
    format: 'final-exam-hub-bundle',
    version: 3,
    exportedAt: Date.now(),
    scope: scopeSubjectId || 'all',
    hub: scopedHub,
    subjects,
    v3: {
      events: scopedEvents.slice(-1500),
      dailySummaries: scopedSummaries,
      plannerConfig: scopedPlannerConfig,
      dailyPlan: scopeSubjectId ? null : allPlans[DEFAULT_PLAN_SCOPE_TOKEN] || null,
      dailyPlans: scopedDailyPlans,
      achievements: scopeSubjectId ? null : safeParseJson(safeGetItem('feh-achievements-v3'), null),
      discipline: scopeSubjectId ? null : safeParseJson(safeGetItem(DISCIPLINE_KEY), null),
      coachState: scopeSubjectId ? null : safeParseJson(safeGetItem(COACH_STATE_STORAGE_KEY), null),
      userProfile: scopeSubjectId ? null : loadUserProfileRecord(),
      lastCollegeId: scopeSubjectId ? null : safeGetItem(LAST_COLLEGE_KEY) || null,
      studyGroups: scopeSubjectId ? null : safeParseJson(safeGetItem(STUDY_GROUPS_STORAGE_KEY), null),
      studyGroupsLeft: scopeSubjectId ? null : safeParseJson(safeGetItem(STUDY_GROUPS_LEFT_STORAGE_KEY), null),
      commentNickname: scopeSubjectId ? null : safeGetItem(COMMENT_NICK_STORAGE_KEY) || null,
      cosmetics: scopeSubjectId ? null : safeParseJson(safeGetItem(COSMETICS_KEY), null)
    }
  };
}

export function normalizeIncomingPayload(parsed, fallbackSubjectId = 'maogai') {
  if (!parsed || typeof parsed !== 'object') throw new Error('数据格式无效');
  if (parsed.format === 'final-exam-hub-bundle' && parsed.subjects && typeof parsed.subjects === 'object') {
    return parsed;
  }
  if (parsed.version === 1 && parsed.stats && typeof parsed.stats === 'object') {
    return {
      format: 'final-exam-hub-bundle',
      version: 1,
      exportedAt: Date.now(),
      scope: fallbackSubjectId,
      hub: null,
      subjects: { [fallbackSubjectId]: parsed }
    };
  }
  throw new Error('无法识别的进度文件或进度码');
}

export function previewAndMergeBundle(bundle) {
  const changes = [];
  const mergedMap = {};
  for (const [sid, rdb] of Object.entries(bundle.subjects || {})) {
    const meta = getSubjectMeta(sid);
    if (!meta) continue;
    const local = loadSubjectDB(sid);
    const next = mergeSubjectDB(local, rdb);
    const countTries = (d) => Object.values(d.stats || {}).reduce((n, x) => n + (x.tries || 0), 0);
    const beforeT = countTries(local);
    const afterT = countTries(next);
    const beforeH = (local.history || []).length;
    const afterH = (next.history || []).length;
    mergedMap[sid] = next;
    changes.push({
      sid,
      name: meta.name,
      beforeT,
      afterT,
      beforeH,
      afterH,
      changed: JSON.stringify({ ...local, exam: null }) !== JSON.stringify({ ...next, exam: null })
    });
  }

  let eventsChanged = false;
  let mergedV3 = null;
  if (bundle.v3 && typeof bundle.v3 === 'object') {
    const localEvents = loadStudyEvents();
    const localSummaries = loadDailySummaries();
    const mergedES = mergeEventsAndSummaries(
      localEvents,
      bundle.v3.events || [],
      localSummaries,
      bundle.v3.dailySummaries || {}
    );

    const onlySubjectId = bundle.scope && bundle.scope !== 'all' ? bundle.scope : null;
    const localPlans = collectAllStoredDailyPlans();
    const incomingPlans = {};
    if (bundle.v3.dailyPlans && typeof bundle.v3.dailyPlans === 'object') {
      for (const [scopeToken, rPlan] of Object.entries(bundle.v3.dailyPlans)) {
        if (rPlan && typeof rPlan === 'object' && Array.isArray(rPlan.tasks)) {
          incomingPlans[scopeToken] = rPlan;
        }
      }
    }
    // Backward compatibility with legacy single unscoped `dailyPlan`
    if (bundle.v3.dailyPlan && typeof bundle.v3.dailyPlan === 'object' && Array.isArray(bundle.v3.dailyPlan.tasks)) {
      const legacyScope = bundle.v3.dailyPlan.scopeId || DEFAULT_PLAN_SCOPE_TOKEN;
      if (!incomingPlans[legacyScope]) incomingPlans[legacyScope] = bundle.v3.dailyPlan;
      if (!incomingPlans[DEFAULT_PLAN_SCOPE_TOKEN]) incomingPlans[DEFAULT_PLAN_SCOPE_TOKEN] = bundle.v3.dailyPlan;
    }

    const mergedPlans = {};
    let plansChanged = false;
    const allScopes = new Set([...Object.keys(localPlans), ...Object.keys(incomingPlans)]);
    for (const scopeToken of allScopes) {
      const localP = localPlans[scopeToken] || null;
      const remoteP = incomingPlans[scopeToken] || null;
      if (remoteP) {
        const nextP = mergeDailyPlanRecord(localP, remoteP, {
          onlySubjectId: remoteP.partialSubjectId || onlySubjectId,
          mergedEvents: mergedES.events
        });
        if (nextP) {
          mergedPlans[scopeToken] = nextP;
          if (JSON.stringify(localP) !== JSON.stringify(nextP)) plansChanged = true;
        }
      } else if (localP && mergedES.events.length > localEvents.length) {
        // Even if remote didn't carry this scope's plan, reflect newly merged events into local plan
        const nextP = mergeDailyPlanRecord(localP, localP, {
          onlySubjectId,
          mergedEvents: mergedES.events
        });
        if (nextP && JSON.stringify(localP) !== JSON.stringify(nextP)) {
          mergedPlans[scopeToken] = nextP;
          plansChanged = true;
        }
      }
    }

    const localDiscipline = safeParseJson(safeGetItem(DISCIPLINE_KEY), null);
    const mergedDiscipline = bundle.v3.discipline ? mergeDisciplineState(localDiscipline, bundle.v3.discipline) : null;
    const disciplineChanged =
      Boolean(mergedDiscipline) && JSON.stringify(localDiscipline) !== JSON.stringify(mergedDiscipline);

    const localCoach = safeParseJson(safeGetItem(COACH_STATE_STORAGE_KEY), null);
    const mergedCoach = bundle.v3.coachState ? mergeCoachStatePayload(localCoach, bundle.v3.coachState) : null;
    const coachChanged = Boolean(mergedCoach) && JSON.stringify(localCoach) !== JSON.stringify(mergedCoach);

    const localProfileRec = loadUserProfileRecord();
    const mergedUserProfile =
      !onlySubjectId && bundle.v3.userProfile
        ? mergeUserProfileRecord(localProfileRec, bundle.v3.userProfile)
        : null;
    const profileChanged =
      Boolean(mergedUserProfile) && JSON.stringify(localProfileRec) !== JSON.stringify(mergedUserProfile);

    const localLastCollege = safeGetItem(LAST_COLLEGE_KEY) || '';
    const remoteLastCollege =
      !onlySubjectId && typeof bundle.v3.lastCollegeId === 'string' && getCollegeMeta(bundle.v3.lastCollegeId)
        ? bundle.v3.lastCollegeId
        : '';
    const mergedLastCollegeId = !onlySubjectId
      ? mergedUserProfile?.collegeId || localLastCollege || remoteLastCollege || null
      : null;
    const lastCollegeChanged = Boolean(mergedLastCollegeId) && mergedLastCollegeId !== localLastCollege;

    const localGroups = safeParseJson(safeGetItem(STUDY_GROUPS_STORAGE_KEY), null);
    const localGroupsLeft = safeParseJson(safeGetItem(STUDY_GROUPS_LEFT_STORAGE_KEY), null);
    const hasRemoteGroupsInfo =
      !onlySubjectId &&
      (Array.isArray(bundle.v3.studyGroups) ||
        (bundle.v3.studyGroupsLeft && typeof bundle.v3.studyGroupsLeft === 'object'));
    const mergedStudyGroupsLeft = hasRemoteGroupsInfo
      ? mergeLeftGroupsMap(localGroupsLeft, bundle.v3.studyGroupsLeft)
      : null;
    const mergedStudyGroups = hasRemoteGroupsInfo
      ? mergeStudyGroupsList(localGroups, bundle.v3.studyGroups, mergedStudyGroupsLeft || {})
      : null;
    const groupsChanged =
      (Array.isArray(mergedStudyGroups) && JSON.stringify(localGroups || []) !== JSON.stringify(mergedStudyGroups)) ||
      (Boolean(mergedStudyGroupsLeft) &&
        JSON.stringify(localGroupsLeft || {}) !== JSON.stringify(mergedStudyGroupsLeft));

    const localNick = safeGetItem(COMMENT_NICK_STORAGE_KEY) || '';
    const mergedCommentNickname =
      !onlySubjectId && !localNick && typeof bundle.v3.commentNickname === 'string' && bundle.v3.commentNickname.trim()
        ? bundle.v3.commentNickname.trim().slice(0, 20)
        : null;

    const localCosmetics = safeParseJson(safeGetItem(COSMETICS_KEY), null);
    const mergedCosmetics =
      !onlySubjectId && bundle.v3.cosmetics
        ? mergeCosmeticsState(localCosmetics, bundle.v3.cosmetics)
        : null;
    const cosmeticsChanged =
      Boolean(mergedCosmetics) && JSON.stringify(localCosmetics) !== JSON.stringify(mergedCosmetics);

    eventsChanged =
      mergedES.events.length !== localEvents.length ||
      JSON.stringify(mergedES.summaries) !== JSON.stringify(localSummaries) ||
      plansChanged ||
      disciplineChanged ||
      coachChanged ||
      profileChanged ||
      lastCollegeChanged ||
      groupsChanged ||
      Boolean(mergedCommentNickname) ||
      cosmeticsChanged;

    mergedV3 = {
      events: mergedES.events,
      dailySummaries: mergedES.summaries,
      plannerConfig: bundle.v3.plannerConfig || null,
      dailyPlan: mergedPlans[DEFAULT_PLAN_SCOPE_TOKEN] || bundle.v3.dailyPlan || null,
      dailyPlans: mergedPlans,
      achievements: bundle.v3.achievements || null,
      discipline: mergedDiscipline,
      coachState: mergedCoach,
      userProfile: mergedUserProfile,
      lastCollegeId: mergedLastCollegeId,
      studyGroups: mergedStudyGroups,
      studyGroupsLeft: mergedStudyGroupsLeft,
      commentNickname: mergedCommentNickname,
      cosmetics: mergedCosmetics
    };
  }

  return { changes, mergedMap, mergedV3, eventsChanged };
}

/**
 * Commit merged bundle atomically-as-possible and strictly report any write failure.
 * Returns { ok: boolean, failedKeys: string[], error: string | null }.
 */
export function commitMergedBundle(bundle, mergedMap, mergedV3 = null) {
  const failedKeys = [];
  let lastError = null;

  for (const [sid, next] of Object.entries(mergedMap || {})) {
    const res = saveSubjectDBDetailed(sid, next);
    if (!res.ok) {
      failedKeys.push(sid);
      lastError = res.error;
    }
  }

  if (bundle.hub) {
    const hub = loadHubMeta();
    hub.examDateMeta = hub.examDateMeta || {};
    const remoteDates = bundle.hub.examDates || {};
    const remoteMeta = bundle.hub.examDateMeta || {};

    for (const [sid, val] of Object.entries(remoteDates)) {
      const rm = remoteMeta[sid] || { val, updatedAt: 1 };
      const lm = hub.examDateMeta[sid];
      if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
        if (rm.val) hub.examDates[sid] = rm.val;
        else delete hub.examDates[sid];
        hub.examDateMeta[sid] = rm;
      }
    }
    const r = safeSetItem(HUB_META_KEY, hub);
    if (!r.ok) {
      failedKeys.push('hub');
      lastError = r.error;
    }
  }

  if (mergedV3) {
    const r1 = saveStudyEvents(mergedV3.events);
    const r2 = saveDailySummaries(mergedV3.dailySummaries);
    if (!r1.ok || !r2.ok) {
      failedKeys.push('events');
      lastError = r1.error || r2.error;
    }
    if (mergedV3.plannerConfig) {
      const localCfg = safeParseJson(safeGetItem('feh-planner-config-v3'), null);
      if (mergedV3.plannerConfig.partialSubjectId) {
        const sid = mergedV3.plannerConfig.partialSubjectId;
        if (localCfg && mergedV3.plannerConfig.subjects?.[sid]) {
          const nextCfg = {
            ...localCfg,
            subjects: { ...(localCfg.subjects || {}), [sid]: mergedV3.plannerConfig.subjects[sid] }
          };
          const r3 = safeSetItem('feh-planner-config-v3', nextCfg);
          if (!r3.ok) {
            failedKeys.push('plannerConfig');
            lastError = r3.error;
          }
        }
      } else if (!localCfg || (mergedV3.plannerConfig.updatedAt || 0) > (localCfg.updatedAt || 0)) {
        const r3 = safeSetItem('feh-planner-config-v3', mergedV3.plannerConfig);
        if (!r3.ok) {
          failedKeys.push('plannerConfig');
          lastError = r3.error;
        }
      }
    }
    if (mergedV3.dailyPlans && Object.keys(mergedV3.dailyPlans).length > 0) {
      for (const [scopeToken, nextPlan] of Object.entries(mergedV3.dailyPlans)) {
        if (!nextPlan) continue;
        const r4 = safeSetItem(storageKeyForPlanScope(scopeToken), nextPlan);
        if (!r4.ok) {
          failedKeys.push(`dailyPlan:${scopeToken}`);
          lastError = r4.error;
        }
      }
    } else if (mergedV3.dailyPlan) {
      const localPlan = safeParseJson(safeGetItem(DAILY_PLAN_PREFIX), null);
      const nextPlan = mergeDailyPlanRecord(localPlan, mergedV3.dailyPlan, { mergedEvents: mergedV3.events });
      if (nextPlan) {
        const r4 = safeSetItem(DAILY_PLAN_PREFIX, nextPlan);
        if (!r4.ok) {
          failedKeys.push('dailyPlan');
          lastError = r4.error;
        }
      }
    }
    if (mergedV3.achievements) {
      const localAch = safeParseJson(safeGetItem('feh-achievements-v3'), { unlocked: {} });
      const nextAch = { unlocked: { ...(localAch?.unlocked || {}) } };
      for (const [aid, info] of Object.entries(mergedV3.achievements.unlocked || {})) {
        if (!nextAch.unlocked[aid] || (info.unlockedAt || 0) < (nextAch.unlocked[aid].unlockedAt || Infinity)) {
          nextAch.unlocked[aid] = info;
        }
      }
      safeSetItem('feh-achievements-v3', nextAch);
    }
    if (mergedV3.discipline) {
      const r5 = safeSetItem(DISCIPLINE_KEY, mergedV3.discipline);
      if (!r5.ok) {
        failedKeys.push('discipline');
        lastError = r5.error;
      }
    }
    if (mergedV3.coachState) {
      const r6 = safeSetItem(COACH_STATE_STORAGE_KEY, mergedV3.coachState);
      if (!r6.ok) {
        failedKeys.push('coachState');
        lastError = r6.error;
      }
    }
    if (mergedV3.userProfile && mergedV3.userProfile.updatedAt > 0) {
      const r7 = safeSetItem(USER_PROFILE_KEY, mergedV3.userProfile);
      if (!r7.ok) {
        failedKeys.push('userProfile');
        lastError = r7.error;
      }
    }
    if (mergedV3.lastCollegeId && getCollegeMeta(mergedV3.lastCollegeId)) {
      const r8 = safeSetItem(LAST_COLLEGE_KEY, mergedV3.lastCollegeId);
      if (!r8.ok) {
        failedKeys.push('lastCollegeId');
        lastError = r8.error;
      }
    }
    if (Array.isArray(mergedV3.studyGroups)) {
      const r9 = safeSetItem(STUDY_GROUPS_STORAGE_KEY, mergedV3.studyGroups);
      if (!r9.ok) {
        failedKeys.push('studyGroups');
        lastError = r9.error;
      }
    }
    if (mergedV3.studyGroupsLeft && typeof mergedV3.studyGroupsLeft === 'object' && Object.keys(mergedV3.studyGroupsLeft).length > 0) {
      const r10 = safeSetItem(STUDY_GROUPS_LEFT_STORAGE_KEY, mergedV3.studyGroupsLeft);
      if (!r10.ok) {
        failedKeys.push('studyGroupsLeft');
        lastError = r10.error;
      }
    }
    if (mergedV3.commentNickname) {
      safeSetItem(COMMENT_NICK_STORAGE_KEY, mergedV3.commentNickname);
    }
    if (mergedV3.cosmetics) {
      const r11 = safeSetItem(COSMETICS_KEY, mergedV3.cosmetics);
      if (!r11.ok) {
        failedKeys.push('cosmetics');
        lastError = r11.error;
      }
    }
  }

  return {
    ok: failedKeys.length === 0,
    failedKeys,
    error: failedKeys.length ? lastError || `写入失败（${failedKeys.join(', ')}）` : null
  };
}

/* ---- Gzip + Base64 compact progress code (FEZ.xxx / FE1.xxx) ---- */
const utf = new TextEncoder();

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(s);
}

export async function encodeProgressCode(bundle) {
  const bytes = utf.encode(JSON.stringify(bundle));
  if (typeof globalThis.CompressionStream === 'function' && typeof globalThis.DecompressionStream === 'function') {
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
      const buf = new Uint8Array(await new Response(stream).arrayBuffer());
      return 'FEZ.' + toBase64(buf);
    } catch {
      // fall through to plain base64
    }
  }
  return 'FE1.' + toBase64(bytes);
}

export async function decodeProgressCode(code) {
  const s = String(code || '').replace(/\s/g, '');
  if (!/^FE[1Z]\./.test(s) || s.length > 12000000) {
    throw new Error('进度码格式不正确（应以 FEZ. 或 FE1. 开头）');
  }
  const bytes = Uint8Array.from(atob(s.slice(4)), (c) => c.charCodeAt(0));
  if (s.startsWith('FE1.')) {
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let size = 0;
  const chunks = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 8000000) {
      await reader.cancel();
      throw new Error('进度码体积超出限制');
    }
    chunks.push(value);
  }
  const text = await new Blob(chunks).text();
  return JSON.parse(text);
}
