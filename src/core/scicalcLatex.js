/**
 * LaTeX -> SciCalc Casio engine expression transpiler.
 * Pure ES module (zero DOM / KaTeX dependencies).
 */

function stripDelimiters(s) {
  let out = String(s || '').trim();
  out = out
    .replace(/^\\\[|\\\]$/g, '')
    .replace(/^\\\(|\\\)$/g, '')
    .replace(/^\$\$/g, '')
    .replace(/\$\$$/g, '')
    .replace(/^\$/g, '')
    .replace(/\$$/g, '');
  out = out.replace(/\\(?:lvert|rvert|vert|mid)\b/g, '|');
  out = out.replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|Biggl|Biggr)\b/g, '');
  out = out.replace(/\\(?:displaystyle|textstyle|scriptstyle|limits|nolimits)\b/g, '');
  out = out
    .replace(/\\,/g, '')
    .replace(/\\;/g, '')
    .replace(/\\!/g, '')
    .replace(/\\:/g, '')
    .replace(/\\quad/g, '')
    .replace(/\\qquad/g, '');
  return out.trim();
}

function readGroup(s, pos) {
  while (pos < s.length && s[pos] === ' ') pos++;
  if (s[pos] !== '{') return { body: s[pos] || '', end: pos + 1, simple: true };
  let depth = 0;
  for (let i = pos; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}') {
      depth--;
      if (depth === 0) return { body: s.slice(pos + 1, i), end: i + 1, simple: false };
    }
  }
  return { body: s.slice(pos + 1), end: s.length, simple: false };
}

function readParenGroup(s, pos) {
  while (pos < s.length && s[pos] === ' ') pos++;
  if (s[pos] !== '(') return readGroup(s, pos);
  let depth = 0;
  for (let i = pos; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      depth--;
      if (depth === 0) return { body: s.slice(pos + 1, i), end: i + 1, simple: false };
    }
  }
  return { body: s.slice(pos + 1), end: s.length, simple: false };
}

const FN_MAP = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  cot: 'cot',
  sec: 'sec',
  csc: 'csc',
  arcsin: 'asin',
  arccos: 'acos',
  arctan: 'atan',
  asin: 'asin',
  acos: 'acos',
  atan: 'atan',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  asinh: 'asinh',
  acosh: 'acosh',
  atanh: 'atanh',
  ln: 'ln',
  log: 'log',
  lg: 'lg',
  exp: 'exp',
  abs: 'abs',
  gcd: 'gcd',
  lcm: 'lcm',
  floor: 'floor',
  ceil: 'ceil',
  round: 'round',
  lim: 'lim',
  max: 'max',
  min: 'min'
};

const INV_FN_MAP = {
  sin: 'asin',
  cos: 'acos',
  tan: 'atan',
  sinh: 'asinh',
  cosh: 'acosh',
  tanh: 'atanh'
};

function readFuncArg(s, pos) {
  while (pos < s.length && s[pos] === ' ') pos++;
  if (pos >= s.length) return { body: '', end: pos };
  if (s[pos] === '(') return readParenGroup(s, pos);
  if (s[pos] === '{') return readGroup(s, pos);
  if (s[pos] === '\\') {
    const m = /^\\([A-Za-z]+)/.exec(s.slice(pos));
    if (m) {
      const cmd = m[1].toLowerCase();
      const afterCmd = pos + m[0].length;
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'cfrac' || cmd === 'binom' || cmd === 'dbinom' || cmd === 'tbinom') {
        const g1 = readGroup(s, afterCmd);
        const g2 = readGroup(s, g1.end);
        return { body: s.slice(pos, g2.end), end: g2.end };
      }
      if (cmd === 'sqrt') {
        let idx = afterCmd;
        if (s[idx] === '[') {
          const close = s.indexOf(']', idx);
          if (close > idx) idx = close + 1;
        }
        const g = readGroup(s, idx);
        return { body: s.slice(pos, g.end), end: g.end };
      }
      let end = afterCmd;
      if (s.slice(end, end + 6) === '^\\circ') end += 6;
      else if (s.slice(end, end + 8) === '^{\\circ}') end += 8;
      return { body: s.slice(pos, end), end };
    }
  }
  const atom = /^(?:[0-9.]+|[A-Za-zπ])(?:\s*\^(?:\\circ|\{\\circ\}|[°]))?/.exec(s.slice(pos));
  if (atom) {
    return { body: atom[0], end: pos + atom[0].length };
  }
  return readGroup(s, pos);
}

function isClosingAbsBar(s, idx) {
  let k = idx - 1;
  while (k >= 0 && s[k] === ' ') k--;
  if (k < 0) return false;
  return /[0-9A-Za-zπ°%!)}\]]/.test(s[k]);
}

function findMatchingAbsBar(s, openIdx) {
  let groupDepth = 0;
  let barDepth = 1;
  for (let j = openIdx + 1; j < s.length; j++) {
    const ch = s[j];
    if (ch === '\\') {
      j++;
      continue;
    }
    if (ch === '(' || ch === '{' || ch === '[') groupDepth++;
    else if (ch === ')' || ch === '}' || ch === ']') groupDepth = Math.max(0, groupDepth - 1);
    else if (ch === '|' && groupDepth === 0) {
      if (isClosingAbsBar(s, j)) {
        barDepth--;
        if (barDepth === 0) return j;
      } else {
        barDepth++;
      }
    }
  }
  return -1;
}

const SYM_MAP = {
  pi: 'π',
  infinity: '∞',
  infty: '∞',
  times: '×',
  cdot: '×',
  div: '÷',
  pm: '±',
  mp: '∓',
  circ: '°',
  degree: '°',
  percent: '%',
  leq: '<=',
  geq: '>=',
  neq: '!=',
  ne: '!=',
  approx: '≈',
  equiv: '≈',
  to: '→'
};

export function convertLatex(s) {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];

    if (c === '\\') {
      const m = /^\\([A-Za-z]+)/.exec(s.slice(i));
      if (m) {
        const cmd = m[1];
        const rest = s.slice(i + m[0].length);
        const low = cmd.toLowerCase();

        // Font wrappers: \mathrm{C}, \text{sin}, \mathbf{x} -> unwrap inner body
        if (low === 'mathrm' || low === 'mathit' || low === 'mathbf' || low === 'mathsf' || low === 'text') {
          const gFont = readGroup(rest, 0);
          s = s.slice(0, i) + gFont.body + rest.slice(gFont.end);
          continue;
        }

        // Binomials: \binom{n}{k} / \dbinom / \tbinom
        if (low === 'binom' || low === 'dbinom' || low === 'tbinom') {
          const g1 = readGroup(rest, 0);
          const g2 = readGroup(rest, g1.end);
          out += '(((' + convertLatex(g1.body) + '))C((' + convertLatex(g2.body) + ')))';
          i += m[0].length + g2.end;
          continue;
        }

        // Fractions: \frac{a}{b} / \dfrac / \tfrac / \cfrac
        if (low === 'frac' || low === 'dfrac' || low === 'tfrac' || low === 'cfrac') {
          const g1 = readGroup(rest, 0);
          const g2 = readGroup(rest, g1.end);
          out += '((' + convertLatex(g1.body) + ')/(' + convertLatex(g2.body) + '))';
          i += m[0].length + g2.end;
          continue;
        }

        // Roots: \sqrt{a} or \sqrt[n]{a}
        if (low === 'sqrt') {
          let idx = 0;
          let order = '2';
          if (rest[idx] === '[') {
            const close = rest.indexOf(']', idx);
            if (close > idx) {
              const ordTxt = rest.slice(idx + 1, close).trim();
              if (ordTxt) order = ordTxt;
              idx = close + 1;
            }
          }
          while (idx < rest.length && rest[idx] === ' ') idx++;
          if (rest[idx] === '{') {
            const g = readGroup(rest, idx);
            const inner = convertLatex(g.body);
            if (order === '2') out += '√(' + inner + ')';
            else if (order === '3') out += '∛(' + inner + ')';
            else out += '(' + inner + ')^(1/(' + convertLatex(order) + '))';
            // g.end is already relative to `rest` (fixes upstream double-offset bug)
            i += m[0].length + g.end;
            continue;
          }
          out += '√(';
          i += m[0].length;
          continue;
        }

        // Logarithm with explicit base: \log_{b}{x} or \log_{b}(x)
        if (low === 'log' && rest[0] === '_') {
          const gBase = readGroup(rest, 1);
          const gArg = readParenGroup(rest, gBase.end);
          out += 'log(' + convertLatex(gBase.body) + ',' + convertLatex(gArg.body) + ')';
          i += m[0].length + gArg.end;
          continue;
        }

        if (low === 'operatorname') {
          const gOp = readGroup(rest, 0);
          const opLow = gOp.body.trim().toLowerCase();
          const mappedOp = FN_MAP[opLow] || opLow;
          const afterOp = rest.slice(gOp.end);
          let ws = 0;
          while (ws < afterOp.length && afterOp[ws] === ' ') ws++;
          if (afterOp[ws] === '^') {
            const gExp = readGroup(afterOp, ws + 1);
            const expTrim = gExp.body.trim();
            if ((expTrim === '-1' || expTrim === '−1') && INV_FN_MAP[opLow]) {
              out += INV_FN_MAP[opLow];
              i += m[0].length + gOp.end + gExp.end;
              continue;
            }
            const gArg = readFuncArg(afterOp, gExp.end);
            out += '((' + mappedOp + '(' + convertLatex(gArg.body) + '))^(' + convertLatex(gExp.body) + '))';
            i += m[0].length + gOp.end + gArg.end;
            continue;
          }
          out += mappedOp;
          i += m[0].length + gOp.end;
          continue;
        }

        if (FN_MAP[low]) {
          const mappedFn = FN_MAP[low];
          let ws = 0;
          while (ws < rest.length && rest[ws] === ' ') ws++;
          if (rest[ws] === '^') {
            const gExp = readGroup(rest, ws + 1);
            const expTrim = gExp.body.trim();
            if ((expTrim === '-1' || expTrim === '−1') && INV_FN_MAP[low]) {
              out += INV_FN_MAP[low];
              i += m[0].length + gExp.end;
              continue;
            }
            const gArg = readFuncArg(rest, gExp.end);
            out += '((' + mappedFn + '(' + convertLatex(gArg.body) + '))^(' + convertLatex(gExp.body) + '))';
            i += m[0].length + gArg.end;
            continue;
          }
          out += mappedFn;
          i += m[0].length;
          continue;
        }
        if (SYM_MAP[low] !== undefined) {
          out += SYM_MAP[low];
          i += m[0].length;
          continue;
        }
        if (cmd.length === 1) {
          out += cmd;
          i += m[0].length;
          continue;
        }
        i += m[0].length;
        continue;
      }
      const c2 = s[i + 1];
      if (c2 === '{') {
        out += '{';
        i += 2;
        continue;
      }
      if (c2 === '}') {
        out += '}';
        i += 2;
        continue;
      }
      if (c2 === '%') {
        i += 2;
        continue;
      }
      out += c2 || '';
      i += 2;
      continue;
    }

    // Chinese combinatorics notation: C_n^k, C^k_n, A_n^k, P_n^k
    if ((c === 'C' || c === 'P' || c === 'A') && !/[A-Za-z]/.test(s[i - 1] || '') && (s[i + 1] === '_' || s[i + 1] === '^')) {
      const firstKind = s[i + 1];
      const gFirst = readGroup(s, i + 2);
      let nextPos = gFirst.end;
      while (nextPos < s.length && s[nextPos] === ' ') nextPos++;
      const secondKind = s[nextPos];
      if ((firstKind === '_' && secondKind === '^') || (firstKind === '^' && secondKind === '_')) {
        const gSecond = readGroup(s, nextPos + 1);
        const nBody = firstKind === '_' ? gFirst.body : gSecond.body;
        const kBody = firstKind === '^' ? gFirst.body : gSecond.body;
        const combOp = c === 'C' ? 'C' : 'P';
        out += '(((' + convertLatex(nBody) + '))' + combOp + '((' + convertLatex(kBody) + ')))';
        i = gSecond.end;
        continue;
      }
    }

    if (c === '|') {
      const closeIdx = findMatchingAbsBar(s, i);
      if (closeIdx > i) {
        out += 'abs(' + convertLatex(s.slice(i + 1, closeIdx)) + ')';
        i = closeIdx + 1;
        continue;
      }
    }

    if (c === '^') {
      if (s.slice(i + 1, i + 6) === '\\circ') {
        i += 6;
        continue;
      }
      if (s.slice(i + 1, i + 8) === '{\\circ}') {
        i += 8;
        continue;
      }
      const g = readGroup(s, i + 1);
      const sup = convertLatex(g.body);
      if (sup.length === 1) out += '^' + sup;
      else out += '^(' + sup + ')';
      i = g.end;
      continue;
    }

    if (c === '_') {
      const g2 = readGroup(s, i + 1);
      i = g2.end;
      continue;
    }

    if (c === '{') {
      out += '(';
      i++;
      continue;
    }
    if (c === '}') {
      out += ')';
      i++;
      continue;
    }

    if (c === '×' || c === '·' || c === '*') {
      out += '×';
      i++;
      continue;
    }
    if (c === '÷' || c === '/') {
      out += '÷';
      i++;
      continue;
    }
    if (c === '−' || c === '–') {
      out += '-';
      i++;
      continue;
    }
    if (c === 'π' || c === '√' || c === '∛' || c === '∞' || c === '°' || c === '%') {
      out += c;
      i++;
      continue;
    }

    out += c;
    i++;
  }
  return out;
}

export function latexToEngine(src) {
  const s = stripDelimiters(src);
  return convertLatex(s).replace(/\(\s*\)/g, '');
}

export function normalizeLatex(src) {
  return stripDelimiters(src);
}
