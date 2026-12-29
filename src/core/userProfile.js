/**
 * Student Identity Profile (Grade / College / Major)
 * Persisted locally in localStorage with `updatedAt` metadata for conflict-free cross-device sync;
 * scopes a student's daily plan, course list, review center, and stats to their exact
 * grade + college + major (+ applicable general courses).
 */
import {
  GRADES,
  COLLEGES,
  SUBJECTS,
  getGradeMeta,
  getCollegeMeta,
  getMajorMeta,
  getSubjectsByCollege,
  isSubjectApplicableToMajor
} from '../subjects/registry.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';

export const USER_PROFILE_KEY = 'feh-user-profile-v1';
export const LAST_COLLEGE_KEY = 'feh-last-college-v1';

export function getSelectableMajors(collegeId) {
  const col = getCollegeMeta(collegeId);
  return (col?.majors || []).filter((m) => !m.isGeneral);
}

export function normalizeUserProfile(raw) {
  if (!raw || typeof raw !== 'object') {
    return { gradeId: '', collegeId: '', majorId: '' };
  }
  const gradeId = GRADES.some((g) => g.id === raw.gradeId) ? raw.gradeId : '';
  const collegeId = COLLEGES.some((c) => c.id === raw.collegeId) ? raw.collegeId : '';
  const selectable = collegeId ? getSelectableMajors(collegeId) : [];
  const majorId = selectable.some((m) => m.id === raw.majorId) ? raw.majorId : '';
  return { gradeId, collegeId, majorId };
}

export function normalizeUserProfileRecord(raw) {
  const base = normalizeUserProfile(raw);
  const hasAny = Boolean(base.gradeId || base.collegeId || base.majorId);
  const rawTs = raw && typeof raw === 'object' ? Number(raw.updatedAt) || 0 : 0;
  const updatedAt = rawTs > 0 ? rawTs : hasAny ? 1 : 0;
  return { ...base, updatedAt };
}

export function loadUserProfileRecord() {
  return normalizeUserProfileRecord(safeParseJson(safeGetItem(USER_PROFILE_KEY), null));
}

export function loadUserProfile() {
  const { gradeId, collegeId, majorId } = loadUserProfileRecord();
  return { gradeId, collegeId, majorId };
}

export function saveUserProfile(profile, { updatedAt = Date.now() } = {}) {
  const norm = normalizeUserProfile(profile);
  const ts = Math.max(1, Number(updatedAt) || Date.now());
  safeSetItem(USER_PROFILE_KEY, { ...norm, updatedAt: ts });
  if (norm.collegeId) {
    safeSetItem(LAST_COLLEGE_KEY, norm.collegeId);
  }
  return norm;
}

export function clearUserProfile({ updatedAt = Date.now() } = {}) {
  const empty = { gradeId: '', collegeId: '', majorId: '' };
  const ts = Math.max(1, Number(updatedAt) || Date.now());
  safeSetItem(USER_PROFILE_KEY, { ...empty, updatedAt: ts });
  return empty;
}

export function mergeUserProfileRecord(localRaw, remoteRaw) {
  const local = normalizeUserProfileRecord(localRaw);
  if (!remoteRaw || typeof remoteRaw !== 'object') return local;
  const remote = normalizeUserProfileRecord(remoteRaw);
  if (remote.updatedAt <= 0) return local;
  if (remote.updatedAt > local.updatedAt) return remote;
  return local;
}

export function hasUserProfile(profile = loadUserProfile()) {
  return Boolean(profile?.gradeId && profile?.collegeId);
}

/**
 * Resolve the list of subjects applicable to a student in `collegeId`.
 * - If the student's profile matches `collegeId` and specifies a concrete `majorId`,
 *   returns subjects matching that `gradeId` (when set) AND `isSubjectApplicableToMajor(s, profile.majorId)`.
 * - Otherwise returns all subjects in `collegeId` (optionally filtered by `gradeId` if matching).
 */
export function getScopedSubjectsForCollege(collegeId, profile = loadUserProfile()) {
  const base = collegeId ? getSubjectsByCollege(collegeId) : SUBJECTS;
  if (!profile || !collegeId || profile.collegeId !== collegeId) return base;

  let list = base;
  if (profile.gradeId) {
    const byGrade = list.filter((s) => s.gradeId === profile.gradeId);
    if (byGrade.length) list = byGrade;
  }
  if (profile.majorId) {
    const byMajor = list.filter((s) => isSubjectApplicableToMajor(s, profile.majorId));
    if (byMajor.length) list = byMajor;
  }
  return list;
}

/**
 * Unique storage scope key for pinned daily plans so different colleges/majors
 * never collide or overwrite each other's daily tasks.
 */
export function getPlanScopeId(collegeId, profile = loadUserProfile()) {
  if (!collegeId) return null;
  if (profile && profile.collegeId === collegeId) {
    return [collegeId, profile.gradeId || 'all', profile.majorId || 'all'].join(':');
  }
  return collegeId;
}

export function formatProfileShort(profile = loadUserProfile()) {
  if (!hasUserProfile(profile)) return '';
  const grade = getGradeMeta(profile.gradeId);
  const college = getCollegeMeta(profile.collegeId);
  const major = profile.majorId ? getMajorMeta(profile.collegeId, profile.majorId) : null;
  const parts = [grade?.shortName, major ? major.shortName : college?.badge || college?.shortName].filter(Boolean);
  return parts.join(' · ');
}

export function formatProfileFull(profile = loadUserProfile()) {
  if (!hasUserProfile(profile)) return '尚未设置学生身份';
  const grade = getGradeMeta(profile.gradeId);
  const college = getCollegeMeta(profile.collegeId);
  const major = profile.majorId ? getMajorMeta(profile.collegeId, profile.majorId) : null;
  return [grade?.name, college?.name, major ? major.name : '本院全部专业'].filter(Boolean).join(' · ');
}
