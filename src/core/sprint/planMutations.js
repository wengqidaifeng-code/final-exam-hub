/**
 * Sprint plan schema normalization, progress computation, and immutable editing mutations.
 */
import { TARGET_TIERS, BASELINE_LEVELS, uid } from './timeAndConfig.js';

export function normalizeSprintPlan(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.phases)) return null;
  return {
    version: 1,
    mode: raw.mode === 'custom' ? 'custom' : 'suggested',
    updatedAt: Math.max(0, Number(raw.updatedAt) || 0),
    config: {
      examDateTime: String(raw.config?.examDateTime || ''),
      examDateIsDefault: Boolean(raw.config?.examDateIsDefault),
      examDateUpdatedAt: Math.max(0, Number(raw.config?.examDateUpdatedAt) || 0),
      startDateTime: String(raw.config?.startDateTime || ''),
      dailyHours: Math.max(1, Math.min(16, Number(raw.config?.dailyHours) || 6)),
      targetTier: TARGET_TIERS[raw.config?.targetTier] ? raw.config.targetTier : 'solid75',
      baseline: BASELINE_LEVELS[raw.config?.baseline] ? raw.config.baseline : 'review',
      focusChapters: Array.isArray(raw.config?.focusChapters)
        ? raw.config.focusChapters.map(Number).filter(Number.isFinite)
        : [],
      title: String(raw.config?.title || ''),
      strategyNote: String(raw.config?.strategyNote || '')
    },
    phases: raw.phases
      .filter((p) => p && typeof p === 'object')
      .map((p, idx) => ({
        id: String(p.id || `phase-${idx + 1}`),
        badge: String(p.badge || `阶段${idx + 1}`),
        title: String(p.title || '复习阶段'),
        timeRange: String(p.timeRange || ''),
        goal: String(p.goal || ''),
        items: Array.isArray(p.items)
          ? p.items
              .filter((it) => it && typeof it === 'object')
              .map((it, j) => ({
                id: String(it.id || `item-${idx}-${j}`),
                time: String(it.time || ''),
                title: String(it.title || '复习任务'),
                detail: String(it.detail || ''),
                done: Boolean(it.done),
                custom: Boolean(it.custom),
                links: Array.isArray(it.links) ? it.links.filter((l) => l && l.label && l.kind) : []
              }))
          : []
      })),
    survivalItems: Array.isArray(raw.survivalItems)
      ? raw.survivalItems
          .filter((x) => x && typeof x === 'object')
          .map((x, i) => ({
            id: String(x.id || `surv-${i}`),
            title: String(x.title || ''),
            detail: String(x.detail || ''),
            custom: Boolean(x.custom)
          }))
      : [],
    skipItems: Array.isArray(raw.skipItems)
      ? raw.skipItems
          .filter((x) => x && typeof x === 'object')
          .map((x, i) => ({
            id: String(x.id || `skip-${i}`),
            title: String(x.title || ''),
            detail: String(x.detail || ''),
            custom: Boolean(x.custom)
          }))
      : [],
    examTimeNote: String(raw.examTimeNote || '')
  };
}

export function computeSprintProgress(plan) {
  const items = (plan?.phases || []).flatMap((p) => p.items || []);
  const total = items.length;
  const done = items.filter((it) => it.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}

export function toggleSprintItem(plan, phaseId, itemId) {
  if (!plan) return plan;
  return {
    ...plan,
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id !== phaseId
        ? p
        : {
            ...p,
            items: p.items.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it))
          }
    )
  };
}

export function resetSprintProgress(plan) {
  if (!plan) return plan;
  return {
    ...plan,
    updatedAt: Date.now(),
    phases: plan.phases.map((p) => ({
      ...p,
      items: p.items.map((it) => ({ ...it, done: false }))
    }))
  };
}

export function addSprintPhase(plan, { badge, title, goal = '' }) {
  const nextIdx = (plan?.phases?.length || 0) + 1;
  const nextPhase = {
    id: uid('phase'),
    badge: String(badge || `阶段${nextIdx}`).trim() || `阶段${nextIdx}`,
    title: String(title || '自定义复习阶段').trim() || '自定义复习阶段',
    timeRange: '',
    goal: String(goal || '').trim(),
    items: []
  };
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: [...(plan?.phases || []), nextPhase]
  };
}

export function updateSprintPhase(plan, phaseId, patch) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id !== phaseId
        ? p
        : {
            ...p,
            badge: patch.badge != null ? String(patch.badge).trim() || p.badge : p.badge,
            title: patch.title != null ? String(patch.title).trim() || p.title : p.title,
            goal: patch.goal != null ? String(patch.goal).trim() : p.goal
          }
    )
  };
}

export function deleteSprintPhase(plan, phaseId) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.filter((p) => p.id !== phaseId)
  };
}

export function addSprintItem(plan, phaseId, { time = '', title, detail = '', links = [] }) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return plan;
  const newItem = {
    id: uid('item'),
    time: String(time || '').trim(),
    title: cleanTitle,
    detail: String(detail || '').trim(),
    done: false,
    custom: true,
    links: Array.isArray(links) ? links : []
  };
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) => (p.id === phaseId ? { ...p, items: [...p.items, newItem] } : p))
  };
}

export function updateSprintItem(plan, phaseId, itemId, patch) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id !== phaseId
        ? p
        : {
            ...p,
            items: p.items.map((it) =>
              it.id !== itemId
                ? it
                : {
                    ...it,
                    time: patch.time != null ? String(patch.time).trim() : it.time,
                    title: patch.title != null ? String(patch.title).trim() || it.title : it.title,
                    detail: patch.detail != null ? String(patch.detail).trim() : it.detail,
                    links: Array.isArray(patch.links) ? patch.links : it.links,
                    custom: true
                  }
            )
          }
    )
  };
}

export function deleteSprintItem(plan, phaseId, itemId) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id === phaseId ? { ...p, items: p.items.filter((it) => it.id !== itemId) } : p
    )
  };
}

export function moveSprintItem(plan, phaseId, itemId, delta) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) => {
      if (p.id !== phaseId) return p;
      const idx = p.items.findIndex((it) => it.id === itemId);
      const next = idx + delta;
      if (idx < 0 || next < 0 || next >= p.items.length) return p;
      const arr = [...p.items];
      const [moved] = arr.splice(idx, 1);
      arr.splice(next, 0, moved);
      return { ...p, items: arr };
    })
  };
}

export function appendSuggestedTaskToPlan(plan, suggestedItem) {
  if (!plan || !suggestedItem?.title) return plan;
  let targetPhase = plan.phases.find((p) => p.items.some((it) => !it.done)) || plan.phases[0];
  let nextPlan = plan;
  if (!targetPhase) {
    nextPlan = addSprintPhase(plan, { badge: '阶段一', title: '智能建议任务', goal: '按建议逐项打卡' });
    targetPhase = nextPlan.phases[0];
  }
  return addSprintItem(nextPlan, targetPhase.id, {
    time: suggestedItem.time || '约 45 min',
    title: suggestedItem.title,
    detail: suggestedItem.detail || '',
    links: suggestedItem.links || []
  });
}

export function addNoteListItem(plan, field, { title, detail = '' }) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle || !['survivalItems', 'skipItems'].includes(field)) return plan;
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    [field]: [
      ...(plan[field] || []),
      { id: uid(field === 'survivalItems' ? 'surv' : 'skip'), title: cleanTitle, detail: String(detail || '').trim(), custom: true }
    ]
  };
}

export function deleteNoteListItem(plan, field, itemId) {
  if (!['survivalItems', 'skipItems'].includes(field)) return plan;
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    [field]: (plan[field] || []).filter((x) => x.id !== itemId)
  };
}
