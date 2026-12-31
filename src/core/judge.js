/**
 * Unified question mode & grading engine
 * Supports: single, multi, judge, fill (with aliases, math normalization & numeric equivalence), subjective
 */

export function getMode(q) {
  if (q.mode) return q.mode;
  if (!q.a || !q.a.length) return 'subjective';
  if (q.t === '多选题') return 'multi';
  if (q.t === '判断题') return 'judge';
  if (q.t === '填空题') return 'fill';
  if (q.o && q.o.length) return q.a.length > 1 ? 'multi' : 'single';
  return 'fill';
}

export function isSubjective(q) {
  return getMode(q) === 'subjective';
}

function normalizeMathSymbols(str) {
  return str
    .replace(/[−－—–]/g, '-')
    .replace(/＋/g, '+')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/[，、]/g, ',')
    .replace(/\s*([+\-*/=,()])\s*/g, '$1');
}

function parseNumericValue(str) {
  const s = normalizeMathSymbols(String(str ?? '').trim());
  if (!s) return null;
  // Percentage e.g. 78.5%
  const pct = s.match(/^([+-]?\d+(?:\.\d+)?)%$/);
  if (pct) return Number(pct[1]) / 100;
  // Simple fraction e.g. -25/69 or 92/5
  const frac = s.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
  if (frac) {
    const den = Number(frac[2]);
    return den !== 0 ? Number(frac[1]) / den : null;
  }
  // Plain decimal / integer
  if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) {
    return Number(s);
  }
  return null;
}

function normalizeFill(val, caseSensitive = false) {
  let s = normalizeMathSymbols(String(val ?? '').trim());
  if (!caseSensitive) {
    s = s
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/(?<=[\u4e00-\u9fff]) | (?=[\u4e00-\u9fff])/g, '');
  }
  return s;
}

function fillValuesMatch(inputRaw, variantRaw, caseSensitive) {
  const kIn = normalizeFill(inputRaw, caseSensitive);
  const kVar = normalizeFill(variantRaw, caseSensitive);
  if (kIn === kVar) return true;
  const nIn = parseNumericValue(inputRaw);
  const nVar = parseNumericValue(variantRaw);
  if (nIn !== null && nVar !== null) {
    return Math.abs(nIn - nVar) <= 1e-6 * Math.max(1, Math.abs(nVar));
  }
  return false;
}

export function evaluateFill(q, userAnswers = []) {
  const used = new Set();
  const aliasesMap = q.aliases || {};
  const caseSensitive = Boolean(q.caseSensitive);

  return q.a.map((raw, i) => {
    const input = String(userAnswers[i] ?? '').trim();
    if (!input) return 'miss';

    const pool = q.any ? q.a : [raw];
    const match = pool.find((entry) => {
      if (q.any && used.has(entry)) return false;
      const variants = entry.split(' / ').flatMap((w) => [w, ...(aliasesMap[w] || [])]);
      return variants.some((v) => fillValuesMatch(input, v, caseSensitive));
    });

    if (match && q.any) used.add(match);
    if (!match) return 'miss';
    return raw.split(' / ').includes(input) ? 'exact' : 'equivalent';
  });
}

export function judgeObjective(q, userAnswers = []) {
  const mode = getMode(q);
  if (mode === 'subjective') return null;
  if (mode === 'multi') {
    const a = [...userAnswers].filter(Boolean).sort().join('');
    const b = [...q.a].sort().join('');
    return a.length > 0 && a === b;
  }
  if (mode === 'single' || mode === 'judge') {
    if (mode === 'judge') {
      const normJudge = (v) => {
        const s = String(v ?? '').trim().toUpperCase();
        if (['对', '正确', 'T', 'TRUE', '√', '1', 'YES', 'Y'].includes(s)) return '对';
        if (['错', '错误', 'F', 'FALSE', '×', '✕', 'X', '0', 'NO', 'N'].includes(s)) return '错';
        return String(v ?? '').trim();
      };
      return Boolean(userAnswers[0]) && normJudge(userAnswers[0]) === normJudge(q.a[0]);
    }
    return Boolean(userAnswers[0]) && userAnswers[0] === q.a[0];
  }
  if (mode === 'fill') {
    return !evaluateFill(q, userAnswers).includes('miss');
  }
  return null;
}

export function formatCorrectAnswer(q) {
  const mode = getMode(q);
  if (mode === 'subjective') return '';
  if (mode === 'judge') {
    return q.a[0] === '对' ? '✓ 正确（对）' : '✕ 错误（错）';
  }
  if (mode === 'fill') {
    return q.a.map((v, i) => (q.a.length > 1 ? `(${i + 1}) ${v}` : v)).join('　');
  }
  return q.a.join('');
}

export function isAnswered(q, userAnswers = []) {
  const mode = getMode(q);
  if (!userAnswers || !userAnswers.length) return false;
  if (mode === 'subjective') return Boolean(userAnswers[0] && userAnswers[0].trim());
  if (mode === 'fill') {
    return q.a.every((_, i) => Boolean(userAnswers[i] && userAnswers[i].trim()));
  }
  return userAnswers.some((v) => Boolean(v && String(v).trim()));
}
