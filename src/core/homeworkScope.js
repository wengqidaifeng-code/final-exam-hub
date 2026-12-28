/**
 * Pure homework identification & college/major scope guard helpers.
 * Ensures college/major-scoped homework banks (e.g., AI & Low-Altitude general Probability HW1-HW4)
 * only mount inside their designated college + major subject workspace.
 */

export function isHomeworkQuestion(q) {
  return Boolean(q && typeof q.paper === 'string' && /^HW\d+$/i.test(q.paper));
}

export function isHomeworkAllowedForSubject(meta, cfg) {
  const scope = cfg?.homeworkScope;
  if (!scope) return true;
  if (scope.collegeId && meta?.collegeId !== scope.collegeId) return false;
  if (scope.majorId && meta?.majorId !== scope.majorId) return false;
  return true;
}
