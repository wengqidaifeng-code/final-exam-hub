#!/usr/bin/env node
/**
 * Release Readiness & Change-Volume Evaluator
 *
 * Inspects git commits since the last `v*` tag (or last version bump) and evaluates
 * whether accumulated user-facing changes meet the repository's release threshold
 * defined in AGENTS.md / CONTRIBUTING.md, avoiding frequent noisy version bumps
 * and announcement popups.
 *
 * Usage:
 *   node scripts/check_release_readiness.mjs          # human-readable report
 *   node scripts/check_release_readiness.mjs --json   # machine-readable JSON
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function runGit(cmd) {
  try {
    return execSync(`git ${cmd}`, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

export function classifyCommits(commits = []) {
  const buckets = {
    majorFeatures: [],
    notableFixes: [],
    dataUpdates: [],
    minorOrInfra: []
  };

  for (const line of commits) {
    const clean = String(line || '').trim();
    if (!clean) continue;
    const match = clean.match(/^([a-f0-9]+)\s+(.*)$/i);
    const subject = match ? match[2] : clean;

    if (/^(feat)(\([^)]+\))?!?:/i.test(subject)) {
      buckets.majorFeatures.push(clean);
    } else if (/^(data)(\([^)]+\))?:/i.test(subject)) {
      buckets.dataUpdates.push(clean);
    } else if (/^(fix|perf)(\([^)]+\))?:/i.test(subject)) {
      if (/\b(worker|infra|ci|workflow|typo|copy|doc|rule|lint)\b/i.test(subject)) {
        buckets.minorOrInfra.push(clean);
      } else {
        buckets.notableFixes.push(clean);
      }
    } else {
      buckets.minorOrInfra.push(clean);
    }
  }

  return buckets;
}

export function evaluateReleaseReadiness({
  currentVersion,
  baseTag,
  commits = [],
  newSubjectsCount = 0,
  questionDelta = 0
} = {}) {
  const buckets = classifyCommits(commits);
  const reasons = [];

  if (newSubjectsCount > 0) {
    reasons.push(`新增 ${newSubjectsCount} 个科目模块`);
  }
  if (questionDelta >= 20) {
    reasons.push(`题库/闪卡净增 ${questionDelta} 项（达到 >=20 门槛）`);
  }
  if (buckets.majorFeatures.length >= 1) {
    reasons.push(`包含 ${buckets.majorFeatures.length} 项新功能提交 (feat)`);
  }
  if (buckets.notableFixes.length >= 3) {
    reasons.push(`累积 ${buckets.notableFixes.length} 项重要修复/优化（达到 >=3 门槛）`);
  }

  const shouldRelease = reasons.length > 0;
  let suggestedBump = 'none';
  if (shouldRelease) {
    suggestedBump =
      newSubjectsCount > 0 || buckets.majorFeatures.length >= 1 || questionDelta >= 20 ? 'minor' : 'patch';
  }

  const verParts = String(currentVersion || '0.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  let nextVersion = `v${verParts.join('.')}`;
  if (suggestedBump === 'minor') {
    nextVersion = `v${verParts[0]}.${verParts[1] + 1}.0`;
  } else if (suggestedBump === 'patch') {
    nextVersion = `v${verParts[0]}.${verParts[1]}.${verParts[2] + 1}`;
  }

  return {
    currentVersion: `v${verParts.join('.')}`,
    baseTag: baseTag || null,
    totalCommits: commits.length,
    buckets,
    newSubjectsCount,
    questionDelta,
    shouldRelease,
    suggestedBump,
    suggestedNextVersion: shouldRelease ? nextVersion : null,
    reasons
  };
}

function runCli() {
  const asJson = process.argv.includes('--json');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const latestTag = runGit('describe --tags --abbrev=0 --match "v*"');
  const range = latestTag ? `${latestTag}..HEAD` : '-n 20';
  const rawLog = runGit(`log ${range} --no-merges --oneline`);
  const commits = rawLog ? rawLog.split(/\r?\n/).filter(Boolean) : [];

  // Estimate new subjects added since latestTag
  let newSubjectsCount = 0;
  if (latestTag) {
    const addedSubjects = runGit(`diff --name-only --diff-filter=A ${latestTag}..HEAD -- public/data/subjects/*.json`);
    newSubjectsCount = addedSubjects ? addedSubjects.split(/\r?\n/).filter(Boolean).length : 0;
  }

  const report = evaluateReleaseReadiness({
    currentVersion: pkg.version,
    baseTag: latestTag,
    commits,
    newSubjectsCount
  });

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`=== 期末自习室 · 发版门槛自动评估 ===`);
  console.log(`当前版本: ${report.currentVersion} | 对比基线: ${report.baseTag || '最近 20 次提交'}`);
  console.log(
    `未发版提交: 共 ${report.totalCommits} 条（feat: ${report.buckets.majorFeatures.length}, fix/perf: ${report.buckets.notableFixes.length}, data: ${report.buckets.dataUpdates.length}, minor/infra: ${report.buckets.minorOrInfra.length}）`
  );
  if (report.shouldRelease) {
    console.log(`✅ 建议发版：是（推荐 ${report.suggestedNextVersion}，类型: ${report.suggestedBump}）`);
    console.log(`触发原因：${report.reasons.join('；')}`);
    console.log(`下一步：同步 package.json、src-tauri/tauri.conf.json 与 src/core/announcements.js，再打 tag 触发三端构建。`);
  } else {
    console.log(`⏸️ 建议发版：否（未达发版门槛，保持当前版本号与公告不变，避免频繁弹窗打扰用户）`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}
