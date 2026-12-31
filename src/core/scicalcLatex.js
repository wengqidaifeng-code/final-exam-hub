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
  out = out.replace(/\\(?:left|right)\b/g, '');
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
  cot: '1/tan',
  sec: '1/cos',
  csc: '1/sin',
  arcsin: 'asin',
  arccos: 'acos',
  arctan: 'atan',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  ln: 'ln',
  log: 'log',
  lg: 'lg',
  exp: 'exp',
  lim: 'lim',
  max: 'max',
  min: 'min'
};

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

        if (FN_MAP[low]) {
          out += FN_MAP[low];
          i += m[0].length;
          continue;
        }
        if (low === 'operatorname') {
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
