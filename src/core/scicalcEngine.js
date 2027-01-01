/**
 * SciCalc · Casio fx-991CN X (ClassWiz) style calculation engine.
 * Pure ES module (zero DOM / KaTeX dependencies) suitable for lazy UI & Node tests.
 *
 * Features:
 * - Pratt precedence parser (postfix > ^ > unary minus > implicit mul > ×÷ > +−)
 * - Exact algebraic linear combination Value (rational coeff × {1, π, √r} basis)
 * - Exact special-angle trig (15° & 18° families), inverse trig π values, exact logs
 * - Casio percentage rules, Ans propagation, variables A-F/X/Y/M
 * - Numeric Simpson integral / central-difference derivative
 * - Quadratic/cubic/linear solvers, stats, unit conversions, CODATA constants
 */

/* ---------- Rational numbers ---------- */
export function rgcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}

export function R(n, d = 1) {
  if (!isFinite(n) || !isFinite(d)) return null;
  if (d === 0) return null;
  if (!Number.isInteger(n) || !Number.isInteger(d)) {
    let k = 1;
    while ((n !== Math.floor(n) || d !== Math.floor(d)) && k < 1e15) {
      n *= 2;
      d *= 2;
      k *= 2;
    }
    n = Math.round(n);
    d = Math.round(d);
  }
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) return null;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = rgcd(n, d);
  return { n: n / g, d: d / g };
}

export function rAdd(a, b) {
  if (!a || !b) return null;
  const g = rgcd(a.d, b.d);
  const bd = b.d / g;
  const ad = a.d / g;
  const den = a.d * bd;
  const num = a.n * bd + b.n * ad;
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) return null;
  return R(num, den);
}
export function rSub(a, b) {
  if (!a || !b) return null;
  return rAdd(a, { n: -b.n, d: b.d });
}
export function rMul(a, b) {
  if (!a || !b) return null;
  const g1 = rgcd(a.n, b.d);
  const g2 = rgcd(b.n, a.d);
  const num = (a.n / g1) * (b.n / g2);
  const den = (a.d / g2) * (b.d / g1);
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) return null;
  return R(num, den);
}
export function rDiv(a, b) {
  if (!a || !b || b.n === 0) return null;
  return rMul(a, { n: b.d, d: b.n });
}
const rNum = (a) => a.n / a.d;
const rIs0 = (a) => a.n === 0;
const rIsInt = (a) => a.d === 1;

/* ---------- Value: linear combination over {1, π, √r} ---------- */
function V() {
  return new Map();
}
function vGet(v, k) {
  return v.get(k) || R(0);
}
function vSet(v, k, c) {
  if (!c || rIs0(c)) v.delete(k);
  else v.set(k, c);
}
function vAdd(a, b) {
  if (!a || !b) return null;
  const o = V();
  for (const [k, c] of a) {
    const next = rAdd(vGet(o, k), c);
    if (!next) return null;
    vSet(o, k, next);
  }
  for (const [k, c] of b) {
    const next = rAdd(vGet(o, k), c);
    if (!next) return null;
    vSet(o, k, next);
  }
  return o;
}
function vSub(a, b) {
  if (!a || !b) return null;
  const o = V();
  for (const [k, c] of a) {
    const next = rAdd(vGet(o, k), c);
    if (!next) return null;
    vSet(o, k, next);
  }
  for (const [k, c] of b) {
    const next = rSub(vGet(o, k), c);
    if (!next) return null;
    vSet(o, k, next);
  }
  return o;
}
function vScale(a, r) {
  if (!a || !r) return null;
  const o = V();
  for (const [k, c] of a) {
    const next = rMul(c, r);
    if (!next) return null;
    vSet(o, k, next);
  }
  return o;
}
function squarefree(n) {
  let r = 1;
  for (let p = 2; p * p <= n; p++) {
    if (n % (p * p) === 0) {
      while (n % (p * p) === 0) {
        n /= p * p;
        r *= p;
      }
    }
  }
  return [r, n];
}
const rFloatCache = new Map();
function sqFloat(r) {
  const n = +r.slice(1);
  let f = rFloatCache.get(n);
  if (f === undefined) {
    f = Math.sqrt(n);
    rFloatCache.set(n, f);
  }
  return f;
}
export function vFloat(v) {
  let s = 0;
  for (const [k, c] of v) {
    s += rNum(c) * (k === '1' ? 1 : k === 'π' ? Math.PI : sqFloat(k));
  }
  return s;
}
function vIsRational(v) {
  return v.size === 0 || (v.size === 1 && v.has('1'));
}
export function vRat(v) {
  return vIsRational(v) ? vGet(v, '1') : null;
}

function mulKey(k1, k2) {
  if (k1 === '1') return k2;
  if (k2 === '1') return k1;
  if (k1 === 'π' || k2 === 'π') return null;
  const r1 = +k1.slice(1);
  const r2 = +k2.slice(1);
  const [s, rest] = squarefree(r1 * r2);
  return s === 1 ? '√' + rest : null;
}

function vMulFull(a, b) {
  const o = V();
  for (const [k1, c1] of a) {
    for (const [k2, c2] of b) {
      let key;
      let extra = R(1);
      if (k1 === '1') {
        key = k2;
      } else if (k2 === '1') {
        key = k1;
      } else if (k1 === 'π' || k2 === 'π') {
        return null;
      } else if (k1.startsWith('√') && k2.startsWith('√')) {
        // General surd multiplication: √6 * √2 = √12 = 2√3, √2 * √8 = 4
        const r1 = +k1.slice(1);
        const r2 = +k2.slice(1);
        const [s, rest] = squarefree(r1 * r2);
        key = rest === 1 ? '1' : '√' + rest;
        extra = R(s);
      } else {
        key = mulKey(k1, k2);
        if (key === null) return null;
      }
      const prod = rMul(rMul(c1, c2), extra);
      const next = rAdd(vGet(o, key), prod);
      if (!next) return null;
      vSet(o, key, next);
    }
  }
  return o;
}

function conj(b, key) {
  const o = V();
  vSet(o, '1', vGet(b, '1'));
  vSet(o, key, rMul(vGet(b, key), R(-1)));
  return o;
}

function vDiv(a, b) {
  if (!a || !b) return null;
  const rb = vRat(b);
  if (rb) {
    if (rIs0(rb)) return null;
    const o = V();
    for (const [k, c] of a) {
      const q = rDiv(c, rb);
      if (!q) return null;
      vSet(o, k, q);
    }
    return o;
  }
  if (b.size === 1 && b.has('π')) {
    const cp = vGet(a, 'π');
    if (!rIs0(cp) && a.size === 1) {
      const q = rDiv(cp, vGet(b, 'π'));
      if (!q) return null;
      const o = V();
      vSet(o, '1', q);
      return o;
    }
    return null;
  }
  if (b.size === 1 && !b.has('1') && !b.has('π')) {
    const key = [...b.keys()][0];
    const coef = vGet(b, key);
    const r = +key.slice(1);
    const o = V();
    for (const [k, c] of a) {
      if (k === '1') {
        const q = rDiv(c, rMul(coef, R(r)));
        if (!q) return null;
        vSet(o, key, q);
      } else if (k === key) {
        const q = rDiv(c, coef);
        if (!q) return null;
        vSet(o, '1', q);
      } else if (k === 'π') {
        return null;
      } else {
        const m = vMulFull(V().set(k, R(1)), V().set(key, R(1)));
        if (!m || m.size !== 1) return null;
        const [mk, mc] = [...m.entries()][0];
        const q = rDiv(rMul(c, mc), rMul(coef, R(r)));
        if (!q) return null;
        vSet(o, mk, q);
      }
    }
    return o;
  }
  if (b.size === 2 && b.has('1')) {
    const other = [...b.keys()].find((k) => k !== '1');
    if (other && other.startsWith('√')) {
      const keysA = [...a.keys()].every((k) => k === '1' || k === other);
      if (keysA) {
        const q = vGet(b, other);
        const p = vGet(b, '1');
        const norm = rSub(rMul(p, p), rMul(rMul(q, q), R(+other.slice(1))));
        if (!norm || rIs0(norm)) return null;
        const num = vMulFull(a, conj(b, other));
        if (!num) return null;
        const o = V();
        for (const [k, c] of num) {
          const dv = rDiv(c, norm);
          if (!dv) return null;
          vSet(o, k, dv);
        }
        return o;
      }
    }
  }
  return null;
}

function vSqrt(a) {
  const r = vRat(a);
  if (r && r.n >= 0 && r.d > 0) {
    const num = r.n * r.d;
    if (Number.isInteger(num) && num >= 0) {
      const isq = Math.round(Math.sqrt(num));
      if (isq * isq === num) {
        const o = V();
        vSet(o, '1', R(isq, r.d));
        return o;
      }
      const [s, rest] = squarefree(num);
      const o = V();
      vSet(o, '√' + rest, R(s, r.d));
      return o;
    }
  }
  if (a.size === 2 && a.has('1')) {
    const key = [...a.keys()].find((k) => k !== '1');
    if (key && key.startsWith('√')) {
      const p = vGet(a, '1');
      const q = vGet(a, key);
      const rv = +key.slice(1);
      if (rIsInt(p) && rIsInt(q)) {
        for (let u = -40; u <= 40; u++) {
          for (let v = -40; v <= 40; v++) {
            if (u === 0 || v === 0) continue;
            if (2 * u * v === q.n / q.d && u * u + v * v * rv === p.n / p.d) {
              const su = u > 0 || (u === 0 && v > 0) ? u : -u;
              const sv = u > 0 || (u === 0 && v > 0) ? v : -v;
              if (su + sv * Math.sqrt(rv) < 0) continue;
              const o = V();
              vSet(o, '1', R(su));
              vSet(o, key, R(sv));
              return o;
            }
          }
        }
      }
    }
  }
  return null;
}

function exactRatNthRoot(r, deg) {
  if (!r || !Number.isInteger(deg) || deg <= 0) return null;
  if (deg === 1) return r;
  if (r.n === 0) return R(0);
  if (r.n < 0 && deg % 2 === 0) return null;
  const sign = r.n < 0 ? -1 : 1;
  const an = Math.abs(r.n);
  const rn = Math.round(Math.pow(an, 1 / deg));
  const rd = Math.round(Math.pow(r.d, 1 / deg));
  if (rn <= 0 || rd <= 0) return null;
  if (Math.pow(rn, deg) === an && Math.pow(rd, deg) === r.d) {
    return R(sign * rn, rd);
  }
  return null;
}

function vPow(a, e) {
  const re = vRat(e);
  if (re) {
    if (re.d === 1) {
      let base = a;
      let out = null;
      let n = Math.abs(re.n);
      if (n > 500) return null;
      while (n) {
        if (n & 1) {
          out = out ? vMulFull(out, base) : base;
          if (!out) return null;
        }
        n >>= 1;
        if (n) {
          base = vMulFull(base, base);
          if (!base) return null;
        }
      }
      if (!out) {
        const o = V();
        vSet(o, '1', R(1));
        return o;
      }
      if (re.n < 0) return vDiv(V().set('1', R(1)), out);
      return out;
    }
    if (re.d === 2) {
      const pos = re.n >= 0 ? a : vDiv(V().set('1', R(1)), a);
      if (!pos) return null;
      const root2 = vSqrt(pos);
      if (!root2) return null;
      return Math.abs(re.n) === 1 ? root2 : vPow(root2, mkRat(Math.abs(re.n)));
    }
    const ra = vRat(a);
    if (ra) {
      if (ra.n === 0 && re.n < 0) return null;
      const rt = exactRatNthRoot(ra, re.d);
      if (rt) {
        const o = V();
        vSet(o, '1', rt);
        return vPow(o, mkRat(re.n));
      }
    }
  }
  return null;
}

/* ---------- Special-angle tables ---------- */
export function mkSurd(n, r, d = 1) {
  const o = V();
  vSet(o, '√' + r, R(n, d));
  return o;
}
export function mkRat(n, d = 1) {
  const o = V();
  vSet(o, '1', R(n, d));
  return o;
}
export function mkPi(c) {
  const o = V();
  vSet(o, 'π', c);
  return o;
}
function surd4(a, b) {
  return vScale(mkSurd(1, b), R(a, 4));
}

const T12 = {};
(function buildT12() {
  const s15 = vAdd(surd4(1, 6), vScale(surd4(1, 2), R(-1)));
  const s75 = vAdd(surd4(1, 6), surd4(1, 2));
  const vals = [
    { s: mkRat(0), c: mkRat(1) },
    { s: s15, c: s75 },
    { s: mkRat(1, 2), c: vScale(mkSurd(1, 3), R(1, 2)) },
    { s: vScale(mkSurd(1, 2), R(1, 2)), c: vScale(mkSurd(1, 2), R(1, 2)) },
    { s: vScale(mkSurd(1, 3), R(1, 2)), c: mkRat(1, 2) },
    { s: s75, c: s15 },
    { s: mkRat(1), c: mkRat(0) }
  ];
  for (let k = 0; k <= 24; k++) {
    const m = k % 24;
    const fp = m <= 12 ? m : 24 - m;
    const idx = fp <= 6 ? fp : 12 - fp;
    const sSign = m <= 12 ? 1 : -1;
    const cSign = (m <= 6 || m >= 18 ? 1 : -1) * (fp > 6 ? -1 : 1);
    const e = vals[idx];
    T12[k] = {
      sin: vScale(e.s, R(sSign)),
      cos: vScale(e.c, R(cSign))
    };
    T12[k].tan = vDiv(T12[k].sin, T12[k].cos);
  }
})();

const T10 = {};
(function buildT10() {
  const s5 = mkSurd(1, 5);
  const sin18 = vAdd(vScale(s5, R(1, 4)), mkRat(-1, 4));
  const cos36 = vAdd(vScale(s5, R(1, 4)), mkRat(1, 4));
  for (let k = 0; k <= 20; k++) {
    const m = k % 20;
    const fp = m <= 10 ? m : 20 - m;
    const idx = fp <= 5 ? fp : 10 - fp;
    const sSign = m <= 10 ? 1 : -1;
    const cSign = (m <= 5 || m >= 15 ? 1 : -1) * (fp > 5 ? -1 : 1);
    let s = null;
    let c = null;
    switch (idx) {
      case 0:
        s = mkRat(0);
        c = mkRat(1);
        break;
      case 1:
        s = sin18;
        c = null;
        break;
      case 2:
        s = null;
        c = cos36;
        break;
      case 3:
        s = cos36;
        c = null;
        break;
      case 4:
        s = null;
        c = sin18;
        break;
      case 5:
        s = mkRat(1);
        c = mkRat(0);
        break;
    }
    T10[k] = {
      sin: s ? vScale(s, R(sSign)) : null,
      cos: c ? vScale(c, R(cSign)) : null
    };
  }
})();

function vIsPiOnly(v) {
  if (v.size === 1 && v.has('π')) return true;
  if (v.size === 2 && v.has('π') && v.has('1') && rIs0(vGet(v, '1'))) return true;
  return false;
}

function exactTrig(fn, angV) {
  const cpi = angV.get && angV.get('π');
  let k12 = null;
  let k10 = null;
  if (cpi && vIsPiOnly(angV)) {
    const k = rNum(rMul(cpi, R(12)));
    if (Math.abs(k - Math.round(k)) < 1e-9) k12 = ((Math.round(k) % 24) + 24) % 24;
    const k2 = rNum(rMul(cpi, R(10)));
    if (Math.abs(k2 - Math.round(k2)) < 1e-9) k10 = ((Math.round(k2) % 20) + 20) % 20;
  } else {
    const r = vRat(angV);
    if (r) {
      const deg = rNum(r);
      const k = deg / 15;
      const k2 = deg / 18;
      if (Math.abs(k - Math.round(k)) < 1e-9) k12 = ((Math.round(k) % 24) + 24) % 24;
      if (Math.abs(k2 - Math.round(k2)) < 1e-9) k10 = ((Math.round(k2) % 20) + 20) % 20;
    } else {
      return null;
    }
  }
  let res = null;
  if (k12 !== null && T12[k12]) {
    const t = T12[k12];
    if (fn === 'sin') res = t.sin || null;
    if (fn === 'cos') res = t.cos || null;
    if (fn === 'tan' && (k12 === 6 || k12 === 18)) return null;
    if (fn === 'tan') res = t.tan || null;
  }
  if (!res && k10 !== null && T10[k10]) {
    const t = T10[k10];
    if (fn === 'sin') res = t.sin;
    if (fn === 'cos') res = t.cos;
    if (fn === 'tan') res = t.sin && t.cos ? vDiv(t.sin, t.cos) : null;
  }
  return res;
}

const INV_TABLE = [];
(function buildInv() {
  const ang = [];
  for (let k = 1; k <= 6; k++) ang.push([k, 12]);
  for (let k = 1; k <= 4; k++) ang.push([k, 10]);
  for (const [k, d] of ang) {
    const th = (k * Math.PI) / d;
    const entries = [
      [Math.sin(th), 'sin'],
      [Math.cos(th), 'cos'],
      [Math.tan(th), 'tan']
    ];
    for (const [v, f] of entries) {
      if (!isFinite(v)) continue;
      const a12 = d === 12 ? k : null;
      const a10 = d === 10 ? k : null;
      INV_TABLE.push({ v, f, k12: a12, k10: a10 });
      if (f === 'sin') {
        INV_TABLE.push({ v: -v, f, k12: a12 === null ? null : -a12, k10: a10 === null ? null : -a10 });
      }
      if (f === 'cos') {
        INV_TABLE.push({
          v: -v,
          f,
          k12: a12 === null ? null : 12 - a12,
          k10: a10 === null ? null : 10 - a10
        });
      }
      if (f === 'tan') {
        INV_TABLE.push({ v: -v, f, k12: a12 === null ? null : -a12, k10: a10 === null ? null : -a10 });
      }
    }
  }
})();

function exactInvTrig(fn, xV) {
  const x = vFloat(xV);
  const ff = fn.slice(1);
  if ((ff === 'sin' || ff === 'cos') && (x < -1 || x > 1)) return null;
  for (const e of INV_TABLE) {
    if (e.f !== ff) continue;
    if (Math.abs(e.v - x) < 1e-10) {
      if (e.k12 !== null) {
        const kk = fn === 'acos' ? ((e.k12 % 24) + 24) % 24 : e.k12;
        if (fn === 'asin' && (kk > 6 || kk < -6)) continue;
        if (fn === 'acos' && kk > 12) continue;
        if (fn === 'atan' && (kk >= 6 || kk <= -6)) continue;
        return mkPi(R(kk, 12));
      }
      if (e.k10 !== null) {
        const kk = fn === 'acos' ? ((e.k10 % 20) + 20) % 20 : e.k10;
        if (fn === 'asin' && (kk > 5 || kk < -5)) continue;
        if (fn === 'acos' && kk > 10) continue;
        if (fn === 'atan' && (kk >= 5 || kk <= -5)) continue;
        return mkPi(R(kk, 10));
      }
    }
  }
  return null;
}

/* ---------- Lexer ---------- */
export class CalcError extends Error {}

const FUNCS = new Set([
  'sin', 'cos', 'tan', 'sec', 'csc', 'cot',
  'asin', 'acos', 'atan',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'log', 'ln', 'lg', 'exp', 'abs', 'round',
  'floor', 'ceil', 'int', 'frac', 'gcd', 'lcm',
  'nthroot', 'rand', 'RanInt', 'pol', 'rec'
]);

export function tokenize(s) {
  const T = [];
  let i = 0;
  const isD = (c) => c >= '0' && c <= '9';
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i++;
      continue;
    }
    if (isD(c) || (c === '.' && isD(s[i + 1]))) {
      let j = i;
      while (j < s.length && (isD(s[j]) || s[j] === '.')) j++;
      const numStr = s.slice(i, j);
      if (
        (s[j] === 'E' || (s[j] === 'e' && numStr.includes('.'))) &&
        /^[eE][+-]?\d/.test(s.slice(j))
      ) {
        j++;
        if (s[j] === '+' || s[j] === '-') j++;
        while (j < s.length && isD(s[j])) j++;
      }
      T.push({ t: 'num', v: s.slice(i, j) });
      i = j;
      continue;
    }
    if (c === 'π') {
      T.push({ t: 'pi' });
      i++;
      continue;
    }
    if (c === '√' || c === '∛') {
      T.push({ t: 'func', v: c === '√' ? 'sqrt' : 'cbrt' });
      i++;
      continue;
    }
    if (c === '°') {
      i++;
      continue;
    }
    if ((c === 'C' || c === 'P') && !/[a-zA-Z]/.test(s[i + 1] || '')) {
      T.push({ t: 'op', v: c });
      i++;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
      const w = s.slice(i, j);
      const low = w.toLowerCase();
      if (w === 'RanInt') {
        T.push({ t: 'func', v: 'RanInt' });
        i = j;
        continue;
      }
      if (low === 'ans') {
        T.push({ t: 'var', v: 'Ans' });
        i = j;
        continue;
      }
      if (FUNCS.has(low)) {
        T.push({ t: 'func', v: low });
        i = j;
        continue;
      }
      if (low === 'e') {
        T.push({ t: 'num', v: 'e' });
        i = j;
        continue;
      }
      if (low === 'pi') {
        T.push({ t: 'pi' });
        i = j;
        continue;
      }
      if (low === 'mod') {
        T.push({ t: 'op', v: 'mod' });
        i = j;
        continue;
      }
      if (w.length === 1) {
        T.push({ t: 'var', v: w });
        i = j;
        continue;
      }
      throw new CalcError('语法错误：' + w);
    }
    if ('+-−'.includes(c)) {
      T.push({ t: 'op', v: c === '+' ? '+' : '-' });
      i++;
      continue;
    }
    if ('*×·'.includes(c)) {
      T.push({ t: 'op', v: '×' });
      i++;
      continue;
    }
    if ('/÷'.includes(c)) {
      T.push({ t: 'op', v: '÷' });
      i++;
      continue;
    }
    if (c === '^') {
      T.push({ t: 'op', v: '^' });
      i++;
      continue;
    }
    if (c === '(' || c === '（') {
      T.push({ t: 'lp' });
      i++;
      continue;
    }
    if (c === ')' || c === '）') {
      T.push({ t: 'rp' });
      i++;
      continue;
    }
    if (c === ',' || c === '，') {
      T.push({ t: 'comma' });
      i++;
      continue;
    }
    if (c === '!') {
      T.push({ t: 'post', v: '!' });
      i++;
      continue;
    }
    if (c === '%') {
      T.push({ t: 'post', v: '%' });
      i++;
      continue;
    }
    if (c === '²') {
      T.push({ t: 'post', v: '^2' });
      i++;
      continue;
    }
    if (c === '³') {
      T.push({ t: 'post', v: '^3' });
      i++;
      continue;
    }
    if (c === '⁻') {
      if (s[i + 1] === '¹') {
        T.push({ t: 'post', v: '^-1' });
        i += 2;
        continue;
      }
      throw new CalcError('无法识别 ⁻');
    }
    throw new CalcError('无法识别字符：' + c);
  }
  return T;
}

/* ---------- Pratt parser ---------- */
const PREC = { '+': 4, '-': 4, '×': 5, '÷': 5, mod: 5, C: 5, P: 5, '^': 8 };

export function parse(tokens) {
  let p = 0;
  const peek = () => tokens[p];

  function parseExpr(minPrec) {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (!t) break;
      if (t.t === 'op' && (t.v === '+' || t.v === '-')) {
        if (PREC[t.v] < minPrec) break;
        p++;
        const right = parseExpr(PREC[t.v] + 1);
        left = { n: 'bin', op: t.v, l: left, r: right };
        continue;
      }
      if (t.t === 'op' && (t.v === '×' || t.v === '÷' || t.v === 'mod' || t.v === 'C' || t.v === 'P')) {
        if (PREC[t.v] < minPrec) break;
        p++;
        const right = parseExpr(PREC[t.v] + 1);
        left = { n: 'bin', op: t.v, l: left, r: right };
        continue;
      }
      if (t.t === 'op' && t.v === '^') {
        if (PREC['^'] < minPrec) break;
        p++;
        const right = parseExpr(PREC['^']);
        left = { n: 'bin', op: '^', l: left, r: right };
        continue;
      }
      if (
        minPrec <= 6 &&
        (t.t === 'num' || t.t === 'pi' || t.t === 'var' || t.t === 'func' || t.t === 'lp')
      ) {
        const right = parseExpr(7);
        left = { n: 'bin', op: '×', l: left, r: right, imp: true };
        continue;
      }
      break;
    }
    return left;
  }

  function parseUnary() {
    const t = peek();
    if (t && t.t === 'op' && t.v === '-') {
      p++;
      return { n: 'neg', v: parseExpr(7) };
    }
    if (t && t.t === 'op' && t.v === '+') {
      p++;
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let e = parsePrimary();
    while (true) {
      const t = peek();
      if (t && t.t === 'post') {
        p++;
        e =
          t.v === '!'
            ? { n: 'post', op: '!', v: e }
            : t.v === '%'
              ? { n: 'post', op: '%', v: e }
              : { n: 'bin', op: '^', l: e, r: { n: 'num', v: Number(t.v.replace('^', '')) } };
        continue;
      }
      break;
    }
    return e;
  }

  function parsePrimary() {
    const t = peek();
    if (!t) throw new CalcError('表达式不完整');
    if (t.t === 'num') {
      p++;
      return { n: 'num', v: t.v === 'e' ? Math.E : parseFloat(t.v) };
    }
    if (t.t === 'pi') {
      p++;
      return { n: 'pi' };
    }
    if (t.t === 'var') {
      p++;
      return { n: 'var', v: t.v };
    }
    if (t.t === 'func') {
      p++;
      const name = t.v;
      if (peek() && peek().t === 'lp') {
        p++;
        const args = [];
        if (peek() && peek().t !== 'rp') {
          args.push(parseExpr(0));
          while (peek() && peek().t === 'comma') {
            p++;
            args.push(parseExpr(0));
          }
        }
        expectRp();
        return { n: 'call', fn: name, args };
      }
      if (
        name === 'sqrt' ||
        name === 'cbrt' ||
        ['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'ln', 'log', 'lg', 'exp', 'abs'].includes(name)
      ) {
        return { n: 'call', fn: name, args: [parseExpr(6)] };
      }
      throw new CalcError(name + ' 需要括号');
    }
    if (t.t === 'lp') {
      p++;
      const e = parseExpr(0);
      expectRp();
      return e.n === 'paren' ? e : { ...e, paren: true };
    }
    throw new CalcError('意外的符号：' + (t.v ?? t.t));
  }

  function expectRp() {
    const t = peek();
    if (!t || t.t !== 'rp') throw new CalcError('缺少右括号');
    p++;
  }

  const e = parseExpr(0);
  if (p < tokens.length) throw new CalcError('表达式有误（多余符号）');
  return e;
}

/* ---------- Evaluator ---------- */
export function dec2rat(x) {
  if (!isFinite(x)) return null;
  if (Number.isInteger(x)) return R(x);
  const s = String(x);
  const m = s.match(/^(-?\d+)\.(\d+)$/);
  if (!m) return null;
  if (m[2].length > 9) return null;
  const den = Math.pow(10, m[2].length);
  const num = Math.round(x * den);
  return R(num, den);
}

export function evaluate(ast, env = {}) {
  const mode = env.angleMode || 'D';

  function exactLog(argR, baseR) {
    if (!argR || !baseR) return null;
    if (rIs0(argR) || rIs0(baseR)) return null;
    const base = rNum(baseR);
    const arg = rNum(argR);
    if (base <= 0 || arg <= 0 || base === 1) return null;
    if ((Number.isInteger(base) || base === 10) && (Number.isInteger(arg) || arg === 10)) {
      for (let k = -40; k <= 40; k++) {
        const p = Math.pow(base, k);
        if (Number.isFinite(p) && Math.abs(p - arg) < 1e-9 * Math.max(1, Math.abs(p))) return k;
      }
    }
    for (let q = 2; q <= 12; q++) {
      for (let p = -36; p <= 36; p++) {
        const a = Math.pow(base, p);
        const b = Math.pow(arg, q);
        if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0 || b === 0) continue;
        if (Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b))) return R(p, q);
      }
    }
    return null;
  }

  function ev(node) {
    switch (node.n) {
      case 'num': {
        if (node.v === Math.E) {
          return { v: V(), f: Math.E, eOnly: true, isE: true };
        }
        const x = node.v;
        const r = Number.isInteger(x) ? R(x) : dec2rat(x);
        const o = V();
        if (r) {
          vSet(o, '1', r);
          return { v: o, f: x };
        }
        return { v: o, f: x, eOnly: true };
      }
      case 'pi': {
        const o = V();
        vSet(o, 'π', R(1));
        return { v: o, f: Math.PI };
      }
      case 'var': {
        const name = node.v;
        if (name === 'Ans') {
          if (env.Ans && typeof env.Ans.f === 'number') {
            return {
              v: env.Ans.v ? new Map(env.Ans.v) : V(),
              f: env.Ans.f,
              eOnly: Boolean(env.Ans.eOnly),
              isE: Boolean(env.Ans.isE)
            };
          }
          if (typeof env.ans === 'number' && isFinite(env.ans)) {
            const r = dec2rat(env.ans);
            const o = V();
            if (r) {
              vSet(o, '1', r);
              return { v: o, f: env.ans };
            }
            return { v: o, f: env.ans, eOnly: true };
          }
          return { v: mkRat(0), f: 0 };
        }
        if (env.vars) {
          const upper = name.toUpperCase();
          const key = Object.prototype.hasOwnProperty.call(env.vars, name)
            ? name
            : upper !== name && Object.prototype.hasOwnProperty.call(env.vars, upper)
              ? upper
              : '';
          if (key) {
            const val = env.vars[key];
            const r = dec2rat(val);
            const o = V();
            if (r) {
              vSet(o, '1', r);
              return { v: o, f: val };
            }
            return { v: o, f: val, eOnly: true };
          }
        }
        throw new CalcError('未定义的变量：' + name);
      }
      case 'neg': {
        const a = ev(node.v);
        const nv = a.eOnly ? null : vScale(a.v, R(-1));
        return nv ? { v: nv, f: -a.f } : { v: V(), f: -a.f, eOnly: true };
      }
      case 'post': {
        const a = ev(node.v);
        if (node.op === '!') {
          const r = a.eOnly ? null : vRat(a.v);
          if (r && rIsInt(r) && r.n >= 0 && r.n <= 170) {
            let f = 1;
            for (let i = 2; i <= r.n; i++) f *= i;
            const rf = R(f);
            if (rf) {
              const o = V();
              vSet(o, '1', rf);
              return { v: o, f };
            }
            return { v: V(), f, eOnly: true };
          }
          if (r && rIsInt(r) && r.n > 170) throw new CalcError('Math ERROR（阶乘 ≤ 170!）');
          throw new CalcError('Math ERROR（阶乘仅支持非负整数）');
        }
        if (node.op === '%') {
          const r = a.eOnly ? null : vRat(a.v);
          const q = r ? rDiv(r, R(100)) : null;
          if (q) {
            const o = V();
            vSet(o, '1', q);
            return { v: o, f: a.f / 100 };
          }
          return { v: V(), f: a.f / 100, eOnly: true };
        }
        throw new CalcError('未知后缀运算符：' + node.op);
      }
      case 'bin':
        return evBin(node);
      case 'call':
        return evCall(node);
      case 'paren':
        return ev(node.v);
    }
    throw new CalcError('内部错误');
  }

  function trigExactFromValue(fn, av) {
    if (av.eOnly) return null;
    if (mode === 'R') return exactTrig(fn, av.v);
    if (mode === 'D') {
      const r = vRat(av.v);
      if (r) {
        const asRad = V();
        vSet(asRad, 'π', rDiv(r, R(180)));
        return exactTrig(fn, asRad);
      }
    }
    return null;
  }

  function evCall(node) {
    const fn = node.fn;
    const args = node.args.map(ev);
    const a = args[0];
    const exact = (v, f) => ({ v, f });
    const floatOnly = (f) => ({ v: V(), f, eOnly: true });

    if (fn === 'rand') return floatOnly(Math.random());
    if (!a) throw new CalcError('参数不足：' + fn);

    switch (fn) {
      case 'sqrt':
      case 'cbrt': {
        if (fn === 'sqrt') {
          if (a.f < 0) throw new CalcError('Math ERROR（负数开平方）');
          if (!a.eOnly) {
            const s = vSqrt(a.v);
            if (s) return exact(s, Math.sqrt(a.f));
          }
          return floatOnly(Math.sqrt(a.f));
        }
        if (!a.eOnly) {
          const ra = vRat(a.v);
          const cr = ra ? exactRatNthRoot(ra, 3) : null;
          if (cr) {
            const o = V();
            vSet(o, '1', cr);
            return exact(o, Math.cbrt(a.f));
          }
        }
        return floatOnly(Math.cbrt(a.f));
      }
      case 'nthroot': {
        const b = args[1];
        if (!b) throw new CalcError('nthroot 需要 2 个参数');
        if (b.f === 0) throw new CalcError('Math ERROR（0 次根无定义）');
        const re = b.eOnly ? null : vRat(b.v);
        const intN = re && re.d === 1 ? re.n : Number.isInteger(b.f) ? b.f : null;
        if (a.f < 0) {
          if (intN === null || Math.abs(intN) % 2 === 0) {
            throw new CalcError('Math ERROR（负数开偶次方）');
          }
          if (a.f === 0 && intN < 0) throw new CalcError('Math ERROR（除以 0）');
          const absRoot = Math.pow(-a.f, 1 / Math.abs(intN));
          const f = -(intN > 0 ? absRoot : 1 / absRoot);
          if (!a.eOnly) {
            const inv = vDiv(V().set('1', R(1)), V().set('1', R(intN)));
            const p = inv ? vPow(a.v, inv) : null;
            if (p) return exact(p, f);
          }
          return floatOnly(f);
        }
        if (!a.eOnly && intN !== null && intN !== 0) {
          const inv = vDiv(V().set('1', R(1)), V().set('1', R(intN)));
          const p = inv ? vPow(a.v, inv) : null;
          if (p) return exact(p, Math.pow(a.f, 1 / intN));
        }
        return floatOnly(Math.pow(a.f, 1 / b.f));
      }
      case 'abs': {
        const r = a.eOnly ? null : vRat(a.v);
        if (r) {
          const o = V();
          vSet(o, '1', R(Math.abs(r.n), r.d));
          return exact(o, Math.abs(a.f));
        }
        return floatOnly(Math.abs(a.f));
      }
      case 'int':
      case 'frac':
      case 'round':
      case 'floor':
      case 'ceil': {
        const r = a.eOnly ? null : vRat(a.v);
        let val = null;
        if (r && (fn === 'int' || fn === 'frac')) {
          const q = Math.trunc(r.n / r.d);
          const intPart = R(q);
          val = fn === 'int' ? intPart : rSub(r, intPart);
        } else if (r) {
          const f =
            fn === 'round'
              ? Math.round(rNum(r))
              : fn === 'floor'
                ? Math.floor(rNum(r))
                : Math.ceil(rNum(r));
          val = R(f);
        }
        if (val) {
          const o = V();
          vSet(o, '1', val);
          return exact(o, vFloat(o));
        }
        const f =
          fn === 'round'
            ? Math.round(a.f)
            : fn === 'floor'
              ? Math.floor(a.f)
              : fn === 'ceil'
                ? Math.ceil(a.f)
                : fn === 'int'
                  ? Math.trunc(a.f)
                  : a.f - Math.trunc(a.f);
        return floatOnly(f);
      }
      case 'sin':
      case 'cos':
      case 'tan': {
        const ex = trigExactFromValue(fn, a);
        const rad = mode === 'D' ? (a.f * Math.PI) / 180 : mode === 'G' ? (a.f * Math.PI) / 200 : a.f;
        let f;
        if (fn === 'tan') {
          const c = Math.cos(rad);
          if (Math.abs(c) < 1e-14) throw new CalcError('Math ERROR（tan 无定义）');
          f = Math.sin(rad) / c;
        } else {
          f = fn === 'sin' ? Math.sin(rad) : Math.cos(rad);
        }
        if (Math.abs(f) < 1e-15) f = 0;
        if (ex) {
          const ef = vFloat(ex);
          if (Math.abs(ef - f) < 1e-10) return exact(ex, ef);
        }
        return floatOnly(f);
      }
      case 'sec':
      case 'csc':
      case 'cot': {
        const rad = mode === 'D' ? (a.f * Math.PI) / 180 : mode === 'G' ? (a.f * Math.PI) / 200 : a.f;
        let f;
        if (fn === 'sec') {
          const c = Math.cos(rad);
          if (Math.abs(c) < 1e-14) throw new CalcError('Math ERROR（sec 无定义）');
          f = 1 / c;
        } else if (fn === 'csc') {
          const s = Math.sin(rad);
          if (Math.abs(s) < 1e-14) throw new CalcError('Math ERROR（csc 无定义）');
          f = 1 / s;
        } else {
          const s = Math.sin(rad);
          if (Math.abs(s) < 1e-14) throw new CalcError('Math ERROR（cot 无定义）');
          f = Math.cos(rad) / s;
        }
        if (Math.abs(f) < 1e-15) f = 0;
        let ex = null;
        if (fn === 'cot') {
          const sx = trigExactFromValue('sin', a);
          const cx = trigExactFromValue('cos', a);
          if (sx && cx) ex = vDiv(cx, sx);
        } else {
          const bx = trigExactFromValue(fn === 'sec' ? 'cos' : 'sin', a);
          if (bx) ex = vDiv(mkRat(1), bx);
        }
        if (ex) {
          const ef = vFloat(ex);
          if (isFinite(ef) && Math.abs(ef - f) < 1e-10) return exact(ex, ef);
        }
        return floatOnly(f);
      }
      case 'asin':
      case 'acos':
      case 'atan': {
        const f0 = fn === 'asin' ? Math.asin(a.f) : fn === 'acos' ? Math.acos(a.f) : Math.atan(a.f);
        if (isNaN(f0)) throw new CalcError('Math ERROR（定义域外）');
        const ex = a.eOnly ? null : exactInvTrig(fn, a.v);
        if (ex) {
          if (mode === 'R') return exact(ex, vFloat(ex));
          if (mode === 'D') {
            const deg = (vFloat(ex) * 180) / Math.PI;
            const r = dec2rat(Number(deg.toFixed(9)));
            if (r) {
              const o = V();
              vSet(o, '1', r);
              return exact(o, deg);
            }
          }
        }
        if (mode === 'D') return floatOnly((f0 * 180) / Math.PI);
        if (mode === 'G') return floatOnly((f0 * 200) / Math.PI);
        return floatOnly(f0);
      }
      case 'sinh':
      case 'cosh':
      case 'tanh':
      case 'asinh':
      case 'acosh':
      case 'atanh': {
        const f = Math[fn](a.f);
        if (isNaN(f)) throw new CalcError('Math ERROR');
        return floatOnly(f);
      }
      case 'ln': {
        if (a.f <= 0) throw new CalcError('Math ERROR（对数定义域外）');
        if (a.isE) return exact(mkRat(1), 1);
        if (!a.eOnly && Math.abs(vFloat(a.v) - 1) < 1e-15) return exact(mkRat(0), 0);
        return floatOnly(Math.log(a.f));
      }
      case 'lg':
      case 'log': {
        if (node.args.length === 2) {
          const b = args[1];
          if (a.f <= 0 || a.f === 1 || b.f <= 0) {
            throw new CalcError('Math ERROR（对数定义域外）');
          }
          if (!a.eOnly && !b.eOnly) {
            const k = exactLog(vRat(b.v), vRat(a.v));
            if (k !== null) {
              const kr = typeof k === 'number' ? R(k) : k;
              const o = V();
              vSet(o, '1', kr);
              return exact(o, rNum(kr));
            }
          }
          return floatOnly(Math.log(b.f) / Math.log(a.f));
        }
        if (a.f <= 0) throw new CalcError('Math ERROR（对数定义域外）');
        if (!a.eOnly) {
          const r = vRat(a.v);
          const k = exactLog(r, R(10));
          if (k !== null) {
            const kr = typeof k === 'number' ? R(k) : k;
            const o = V();
            vSet(o, '1', kr);
            return exact(o, rNum(kr));
          }
        }
        return floatOnly(Math.log10(a.f));
      }
      case 'exp': {
        if (!a.eOnly && Math.abs(vFloat(a.v)) < 1e-15) return exact(mkRat(1), 1);
        return floatOnly(Math.exp(a.f));
      }
      case 'gcd':
      case 'lcm': {
        if (args.length < 2) throw new CalcError(fn.toUpperCase() + ' 需要 2 个参数');
        const r1 = a.eOnly ? null : vRat(a.v);
        const r2 = args[1].eOnly ? null : vRat(args[1].v);
        if (r1 && r2 && rIsInt(r1) && rIsInt(r2)) {
          const g = rgcd(r1.n, r2.n);
          const val = fn === 'gcd' ? g : (Math.abs(r1.n) / g) * Math.abs(r2.n);
          return exact(mkRat(val), val);
        }
        throw new CalcError('Math ERROR（' + fn.toUpperCase() + ' 仅支持整数）');
      }
      case 'RanInt': {
        if (args.length < 2) throw new CalcError('RanInt 需要 2 个参数');
        const lo = Math.ceil(Math.min(a.f, args[1].f));
        const hi = Math.floor(Math.max(a.f, args[1].f));
        return floatOnly(Math.floor(Math.random() * (hi - lo + 1)) + lo);
      }
      case 'pol': {
        const b = args[1];
        if (!b) throw new CalcError('Pol 需要 2 个参数');
        if (!a.eOnly && !b.eOnly) {
          const a2 = vPow(a.v, mkRat(2));
          const b2 = vPow(b.v, mkRat(2));
          const sum = a2 && b2 ? vAdd(a2, b2) : null;
          const exactR = sum ? vSqrt(sum) : null;
          if (exactR) return exact(exactR, Math.hypot(a.f, b.f));
        }
        return floatOnly(Math.hypot(a.f, b.f));
      }
      case 'rec': {
        const b = args[1];
        if (!b) throw new CalcError('Rec 需要 2 个参数');
        const rad = mode === 'D' ? (b.f * Math.PI) / 180 : mode === 'G' ? (b.f * Math.PI) / 200 : b.f;
        return floatOnly(a.f * Math.cos(rad));
      }
      default:
        throw new CalcError('未知函数：' + fn);
    }
  }

  function evBin(node) {
    if (node.op === '+' || node.op === '-') {
      const r = node.r;
      if (r.n === 'post' && r.op === '%') {
        const A = ev(node.l);
        const B = ev(r.v);
        const rA = A.eOnly ? null : vRat(A.v);
        const rB = B.eOnly ? null : vRat(B.v);
        const f = node.op === '+' ? A.f + (A.f * B.f) / 100 : A.f - (A.f * B.f) / 100;
        if (rA && rB) {
          const part = rDiv(rMul(rA, rB), R(100));
          const sum = part ? (node.op === '+' ? rAdd(rA, part) : rSub(rA, part)) : null;
          if (sum) {
            const o = V();
            vSet(o, '1', sum);
            return { v: o, f };
          }
        }
        return { v: V(), f, eOnly: true };
      }
    }
    if (node.op === '×' || node.op === '÷') {
      if (node.r.n === 'post' && node.r.op === '%') {
        const A = ev(node.l);
        const B = ev(node.r.v);
        if (node.op === '÷' && B.f === 0) throw new CalcError('Math ERROR（除以 0）');
        const f = node.op === '×' ? (A.f * B.f) / 100 : (A.f / B.f) * 100;
        const rA = A.eOnly ? null : vRat(A.v);
        const rB = B.eOnly ? null : vRat(B.v);
        if (rA && rB && isFinite(f)) {
          const val = node.op === '×' ? rDiv(rMul(rA, rB), R(100)) : rDiv(rMul(rA, R(100)), rB);
          if (val) {
            const o = V();
            vSet(o, '1', val);
            return { v: o, f };
          }
        }
        return { v: V(), f, eOnly: true };
      }
    }

    const A = ev(node.l);
    const B = ev(node.r);
    switch (node.op) {
      case '+': {
        if (!A.eOnly && !B.eOnly) {
          const v = vAdd(A.v, B.v);
          if (v) return { v, f: A.f + B.f };
        }
        return { v: V(), f: A.f + B.f, eOnly: true };
      }
      case '-': {
        if (!A.eOnly && !B.eOnly) {
          const v = vSub(A.v, B.v);
          if (v) return { v, f: A.f - B.f };
        }
        return { v: V(), f: A.f - B.f, eOnly: true };
      }
      case '×': {
        if (!A.eOnly && !B.eOnly) {
          const v = vMulFull(A.v, B.v);
          if (v) return { v, f: A.f * B.f };
        }
        return { v: V(), f: A.f * B.f, eOnly: true };
      }
      case '÷': {
        if (B.f === 0) throw new CalcError('Math ERROR（除以 0）');
        if (!A.eOnly && !B.eOnly) {
          const v = vDiv(A.v, B.v);
          if (v && isFinite(vFloat(v))) return { v, f: A.f / B.f };
        }
        return { v: V(), f: A.f / B.f, eOnly: true };
      }
      case 'mod': {
        if (B.f === 0) throw new CalcError('Math ERROR（mod 0）');
        const rA = A.eOnly ? null : vRat(A.v);
        const rB = B.eOnly ? null : vRat(B.v);
        if (rA && rB) {
          const q = Math.floor(rNum(rA) / rNum(rB));
          const val = rSub(rA, rMul(rB, R(q)));
          if (val) {
            const o = V();
            vSet(o, '1', val);
            return { v: o, f: A.f % B.f };
          }
        }
        return { v: V(), f: A.f % B.f, eOnly: true };
      }
      case 'C':
      case 'P': {
        const rA = A.eOnly ? null : vRat(A.v);
        const rB = B.eOnly ? null : vRat(B.v);
        if (rA && rB && rIsInt(rA) && rIsInt(rB) && rA.n >= 0 && rB.n >= 0 && rB.n <= rA.n && rA.n <= 170) {
          if (node.op === 'C') {
            let c = 1;
            for (let i = 0; i < rB.n; i++) c = (c * (rA.n - i)) / (i + 1);
            const val = Math.round(c);
            const rv = R(val);
            if (rv) {
              const o = V();
              vSet(o, '1', rv);
              return { v: o, f: val };
            }
            return { v: V(), f: val, eOnly: true };
          }
          let perm = 1;
          for (let i = 0; i < rB.n; i++) perm *= rA.n - i;
          const rv = R(perm);
          if (rv) {
            const o = V();
            vSet(o, '1', rv);
            return { v: o, f: perm };
          }
          return { v: V(), f: perm, eOnly: true };
        }
        throw new CalcError('Math ERROR（nCr/nPr 需要 0≤r≤n≤170 的整数）');
      }
      case '^': {
        let f = Math.pow(A.f, B.f);
        if (isNaN(f) && A.f < 0 && !B.eOnly) {
          const rB = vRat(B.v);
          if (rB && rB.d % 2 === 1) {
            const oddRoot = -Math.pow(-A.f, 1 / rB.d);
            f = Math.pow(oddRoot, rB.n);
          }
        }
        if (isNaN(f) || !isFinite(f)) throw new CalcError('Math ERROR');
        if (!A.eOnly && !B.eOnly) {
          const v = vPow(A.v, B.v);
          if (v && isFinite(vFloat(v))) return { v, f };
        }
        return { v: V(), f, eOnly: true };
      }
      default:
        throw new CalcError('未知运算符：' + node.op);
    }
  }

  const res = ev(ast);
  if (typeof res.f !== 'number' || !isFinite(res.f)) throw new CalcError('Math ERROR');
  return res;
}

/* ---------- Formatting ---------- */
export function fmtNum(x) {
  if (!isFinite(x)) return String(x);
  if (Math.abs(x) < 1e-14) return '0';
  return Number(x.toPrecision(10)).toString();
}

export function fmtFloat10(x) {
  if (x === 0) return { mant: '0', sci: false };
  if (!isFinite(x)) return { mant: 'ERROR', sci: false };
  const ax = Math.abs(x);
  if (ax >= 1e10 || ax < 1e-9) {
    const s = x.toExponential(9);
    const [m, e] = s.split('e');
    return { mant: m.replace(/\.?0+$/, ''), exp: +e, sci: true };
  }
  let s = x.toPrecision(10);
  if (s.includes('e')) s = x.toFixed(10);
  s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return { mant: s, sci: false };
}

export function ratTex(r) {
  const sign = r.n < 0 ? '-' : '';
  const n = Math.abs(r.n);
  return r.d === 1 ? `${sign}${n}` : `${sign}\\frac{${n}}{${r.d}}`;
}

export function comboTex(v) {
  if (vIsRational(v)) {
    const r = vGet(v, '1');
    return r.n === 0 ? '0' : ratTex(r);
  }
  const keys = [...v.keys()];
  const dens = keys.map((k) => vGet(v, k).d);
  let D = 1;
  for (const d of dens) {
    D = (D / rgcd(D, d)) * d;
    if (!Number.isSafeInteger(D)) return null;
  }
  const overD = D !== 1;
  const terms = [];
  const order = (k) => (k === 'π' ? 0 : k === '1' ? 2 : 1);
  const sk = keys.sort((a, b) => order(a) - order(b) || (a === 'π' ? 0 : +b.slice(1) - +a.slice(1)));
  let first = true;
  for (const k of sk) {
    const c = vGet(v, k);
    const nAbs = Math.abs(c.n) * (D / c.d);
    if (!Number.isSafeInteger(nAbs)) return null;
    const neg = c.n < 0;
    let tex;
    if (k === '1') tex = String(nAbs);
    else if (k === 'π') tex = nAbs === 1 ? '\\pi' : `${nAbs}\\pi`;
    else {
      const rr = k.slice(1);
      const core = `\\sqrt{${rr}}`;
      tex = nAbs === 1 ? core : `${nAbs}${core}`;
    }
    if (first) {
      terms.push((neg ? '-' : '') + tex);
      first = false;
    } else {
      terms.push((neg ? '-' : '+') + tex);
    }
  }
  const body = terms.join('');
  return overD ? `\\frac{${body}}{${D}}` : body;
}

function replaceStructuredTexGroups(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if ((ch === '√' || ch === '∛' || ch === '^') && (src[i + 1] === '(' || src[i + 1] === '（')) {
      let depth = 0;
      let j = i + 1;
      let closed = false;
      for (; j < src.length; j++) {
        if (src[j] === '(' || src[j] === '（') depth++;
        else if (src[j] === ')' || src[j] === '）') {
          depth--;
          if (depth === 0) {
            closed = true;
            break;
          }
        }
      }
      const rawInner = closed ? src.slice(i + 2, j) : src.slice(i + 2);
      const innerTex = rawInner.trim() ? exprToTex(rawInner) : '\\square';
      if (ch === '√') out += `\\sqrt{${innerTex}}`;
      else if (ch === '∛') out += `\\sqrt[3]{${innerTex}}`;
      else out += `^{${innerTex}}`;
      i = closed ? j + 1 : src.length;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

export function exprToTex(s) {
  let t = replaceStructuredTexGroups(String(s || ''))
    .replace(/×/g, '\\times ')
    .replace(/÷/g, '\\div ')
    .replace(/−/g, '-')
    .replace(/π/g, '\\pi ')
    .replace(/√(\d+(?:\.\d+)?|[A-Za-z])/g, '\\sqrt{$1}')
    .replace(/∛(\d+(?:\.\d+)?|[A-Za-z])/g, '\\sqrt[3]{$1}')
    .replace(/√/g, '\\sqrt{\\square}')
    .replace(/∛/g, '\\sqrt[3]{\\square}')
    .replace(/²/g, '^{2}')
    .replace(/³/g, '^{3}')
    .replace(/⁻¹/g, '^{-1}')
    .replace(/≤/g, '\\le ');
  t = t.replace(
    /\b(sin|cos|tan|sec|csc|cot|asin|acos|atan|sinh|cosh|tanh|asinh|acosh|atanh|log|ln|lg|exp|abs|round|floor|ceil|int|frac|gcd|lcm|nthroot|rand)\b/g,
    '\\operatorname{$1} '
  );
  t = t.replace(/\bRanInt\b/g, '\\operatorname{RanInt} ');
  t = t.replace(/\bmod\b/g, '\\bmod ');
  t = t.replace(/\bAns\b/g, '\\mathrm{Ans} ');
  t = t.replace(/\bnCr\b/g, '\\,C\\, ').replace(/\bnPr\b/g, '\\,P\\, ');
  t = t.replace(/(\d+)\/(\d+)/g, '\\frac{$1}{$2}');
  t = t.replace(/\^(-?\d+)/g, '^{$1}');
  t = t.replace(/\^-\s*$/, '^{-\\square}').replace(/\^\s*$/, '^{\\square}');
  return t;
}

export function texToPlain(t) {
  let s = String(t || '');
  let prev;
  do {
    prev = s;
    s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)');
  } while (prev !== s);
  return s
    .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
    .replace(/\\pi/g, 'π')
    .replace(/\\times10\^\{(-?\d+)\}/g, 'e$1')
    .replace(/[{}\\]/g, '');
}

export function balanceExpr(src) {
  const s = String(src || '');
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(' || s[i] === '（') depth++;
    else if (s[i] === ')' || s[i] === '）') depth--;
  }
  return depth > 0 ? s + ')'.repeat(depth) : s;
}

/* ---------- High-level evaluation ---------- */
export function evaluateExpression(src, env = {}) {
  try {
    const balanced = balanceExpr(src);
    const ast = parse(tokenize(balanced));
    const res = evaluate(ast, env);
    const value = res.eOnly ? res.f : res.v && res.v.size ? vFloat(res.v) : res.f;
    if (typeof value !== 'number' || !isFinite(value)) {
      return {
        exactTex: '',
        decimal: '',
        value: NaN,
        rawRes: null,
        err: 'Math ERROR',
        errDetail: '结果超出范围或无定义',
        hasExact: false
      };
    }
    const decimal = fmtNum(value);
    const exactCandidate = !res.eOnly && res.v && res.v.size ? comboTex(res.v) : null;
    const exactTex = exactCandidate || decimal;
    return {
      exactTex,
      decimal,
      value,
      rawRes: res,
      err: null,
      errDetail: '',
      hasExact: Boolean(exactCandidate) && exactTex !== decimal
    };
  } catch (e) {
    const msg = String(e?.message || '');
    const isMath = /Math ERROR|DIV0|除以 0|定义域|无定义|超出范围/.test(msg);
    return {
      exactTex: '',
      decimal: '',
      value: NaN,
      rawRes: null,
      err: isMath ? 'Math ERROR' : 'Syntax ERROR',
      errDetail: msg,
      hasExact: false
    };
  }
}

/* ---------- Calculus ---------- */
export function numericIntegral(src, a, b, env = {}) {
  if (!isFinite(a) || !isFinite(b)) throw new CalcError('积分上下限无效');
  const balanced = balanceExpr(src || 'x^2');
  const ast = parse(tokenize(balanced));
  const N = 1000;
  const h = (b - a) / N;
  let sum = 0;
  for (let i = 0; i <= N; i++) {
    const x = a + i * h;
    const r = evaluate(ast, { ...env, vars: { ...(env.vars || {}), x } });
    const fv = r.eOnly ? r.f : r.v ? vFloat(r.v) : r.f;
    if (!isFinite(fv)) throw new CalcError('Math ERROR（被积函数存在奇点或无定义）');
    sum += (i === 0 || i === N ? 1 : i % 2 ? 4 : 2) * fv;
  }
  return (sum * h) / 3;
}

export function numericDerivative(src, x0, env = {}) {
  if (!isFinite(x0)) throw new CalcError('求导点无效');
  const balanced = balanceExpr(src || 'x^2');
  const ast = parse(tokenize(balanced));
  const f = (x) => {
    const r = evaluate(ast, { ...env, vars: { ...(env.vars || {}), x } });
    return r.eOnly ? r.f : r.v ? vFloat(r.v) : r.f;
  };
  const h = 1e-5;
  const val = (f(x0 + h) - f(x0 - h)) / (2 * h);
  if (!isFinite(val)) throw new CalcError('Math ERROR（该点不可导或无定义）');
  return val;
}

/* ---------- Solvers & utilities ---------- */
export function solveQuadratic(a, b, c) {
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) return Math.abs(c) < 1e-12 ? ['恒等（无穷解）'] : ['无解'];
    return [fmtNum(-c / b)];
  }
  const d = b * b - 4 * a * c;
  if (d < 0) {
    const re = -b / (2 * a);
    const im = Math.abs(Math.sqrt(-d) / (2 * a));
    return [`${fmtNum(re)}+${fmtNum(im)}i`, `${fmtNum(re)}−${fmtNum(im)}i`];
  }
  if (Math.abs(d) < 1e-12) return [fmtNum(-b / (2 * a))];
  const s = Math.sqrt(d);
  return [fmtNum((-b + s) / (2 * a)), fmtNum((-b - s) / (2 * a))];
}

export function solveCubic(a, b, c, d) {
  if (Math.abs(a) < 1e-12) return solveQuadratic(b, c, d);
  const f = (x) => ((a * x + b) * x + c) * x + d;
  const crit = [];
  const disc = 4 * b * b - 12 * a * c;
  if (disc >= 0) {
    const sd = Math.sqrt(disc);
    crit.push((-2 * b + sd) / (6 * a), (-2 * b - sd) / (6 * a));
  }
  const bound = Math.max(10, Math.abs(b / a) + Math.abs(c / a) + Math.abs(d / a) + 1) * 100;
  const pts = [-bound, ...crit.filter((p) => p > -bound && p < bound), bound].sort((x, y) => x - y);
  const roots = [];
  const pushUnique = (r) => {
    if (!roots.some((prev) => Math.abs(prev - r) < 1e-6)) roots.push(r);
  };
  for (let i = 0; i < pts.length - 1; i++) {
    let lo = pts[i];
    let hi = pts[i + 1];
    const flo = f(lo);
    const fhi = f(hi);
    if (Math.abs(flo) < 1e-9) pushUnique(lo);
    if (flo * fhi < 0) {
      for (let k = 0; k < 200; k++) {
        const mid = (lo + hi) / 2;
        if (f(lo) * f(mid) <= 0) hi = mid;
        else lo = mid;
      }
      pushUnique((lo + hi) / 2);
    }
  }
  if (Math.abs(f(bound)) < 1e-9) pushUnique(bound);
  return roots.length ? roots.sort((x, y) => x - y).map(fmtNum) : ['无实根'];
}

export function solveLinearSystem(matrix, n) {
  const m = matrix.map((r) => r.slice());
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k;
    }
    if (Math.abs(m[p][i]) < 1e-12) {
      throw new CalcError('系数矩阵奇异，方程组无唯一解');
    }
    const tmp = m[i];
    m[i] = m[p];
    m[p] = tmp;
    const pivot = m[i][i];
    for (let j = i + 1; j <= n; j++) m[i][j] /= pivot;
    m[i][i] = 1;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const factor = m[r][i];
      for (let c = i; c <= n; c++) m[r][c] -= factor * m[i][c];
    }
  }
  return m.map((r) => r[n]);
}

export function computeStats(values) {
  const raw = values.filter((x) => typeof x === 'number' && isFinite(x));
  if (!raw.length) return null;
  const n = raw.length;
  const sum = raw.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const sorted = raw.slice().sort((a, b) => a - b);
  const variance = raw.reduce((a, b) => a + (b - mean) * (b - mean), 0) / n;
  const sd = Math.sqrt(variance);
  const sampleSd = n > 1 ? Math.sqrt((variance * n) / (n - 1)) : 0;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return {
    n,
    sum,
    mean,
    median,
    min: sorted[0],
    max: sorted[n - 1],
    variance,
    sd,
    sampleSd
  };
}

export const UNITS = {
  长度: { m: 1, km: 1000, cm: 0.01, mm: 0.001, 英里: 1609.344, 英尺: 0.3048, 英寸: 0.0254 },
  质量: { kg: 1, g: 0.001, t: 1000, 磅: 0.453592, 盎司: 0.0283495 },
  温度: { '℃': 1, '℉': 1, K: 1 },
  面积: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, 公顷: 10000 },
  速度: { 'm/s': 1, 'km/h': 0.277778, mph: 0.44704 },
  时间: { s: 1, min: 60, h: 3600, 天: 86400 }
};

export function convertUnit(cat, from, to, val) {
  if (!isFinite(val)) return NaN;
  if (cat === '温度') {
    if (from === to) return val;
    let c = val;
    if (from === '℉') c = ((val - 32) * 5) / 9;
    else if (from === 'K') c = val - 273.15;
    if (to === '℃') return c;
    if (to === '℉') return (c * 9) / 5 + 32;
    if (to === 'K') return c + 273.15;
    return c;
  }
  const table = UNITS[cat];
  if (!table || !(from in table) || !(to in table)) return NaN;
  return (val * table[from]) / table[to];
}

export const PHYSICAL_CONSTANTS = [
  ['π 圆周率', '3.141592653589793', ''],
  ['e 自然常数', '2.718281828459045', ''],
  ['√2', '1.4142135623730951', ''],
  ['光速 c', '299792458', 'm/s'],
  ['万有引力常数 G', '6.67430×10^-11', 'm³·kg⁻¹·s⁻²'],
  ['普朗克常数 h', '6.62607015×10^-34', 'J·s'],
  ['电子电荷 e', '1.602176634×10^-19', 'C'],
  ['电子质量 me', '9.1093837015×10^-31', 'kg'],
  ['质子质量 mp', '1.67262192369×10^-27', 'kg'],
  ['阿伏伽德罗常数 NA', '6.02214076×10^23', 'mol⁻¹'],
  ['玻尔兹曼常数 k', '1.380649×10^-23', 'J/K'],
  ['气体常数 R', '8.314462618', 'J/(mol·K)'],
  ['真空介电常数 ε0', '8.8541878128×10^-12', 'F/m'],
  ['真空磁导率 μ0', '1.25663706212×10^-6', 'N/A²'],
  ['标准重力 g', '9.80665', 'm/s²']
];
