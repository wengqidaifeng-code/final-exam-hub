/**
 * SciCalc · Casio fx-991CN X (ClassWiz) Scientific Calculator Sidebar Drawer.
 *
 * Lazy-loaded ONLY on user demand so katex is never statically pulled into
 * index.html or non-math route chunks. Zero external network / analytics calls.
 */
import katex from 'katex';
import { esc } from '../core/escape.js';
import { svgIcon } from '../core/uiAssets.js';
import { safeGetItem, safeSetItem } from '../core/dataMigration.js';
import {
  evaluateExpression,
  exprToTex,
  texToPlain,
  fmtNum,
  numericIntegral,
  numericDerivative,
  solveQuadratic,
  solveCubic,
  solveLinearSystem,
  computeStats,
  convertUnit,
  UNITS,
  PHYSICAL_CONSTANTS
} from '../core/scicalcEngine.js';
import { latexToEngine, normalizeLatex } from '../core/scicalcLatex.js';

const STORAGE_KEY = 'feh-scicalc-state-v1';
const VAR_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'M'];
const MAX_HIST = 30;

const MODES = [
  { id: 'COMP', icon: '🧮', name: '计算', adv: '' },
  { id: 'STAT', icon: '📊', name: '统计', adv: 'stats' },
  { id: 'EQN', icon: '📐', name: '方程', adv: 'equation' },
  { id: 'MATRIX', icon: '▦', name: '矩阵', adv: '' },
  { id: 'VECTOR', icon: '➚', name: '向量', adv: '' },
  { id: 'BASE', icon: '💾', name: '进制', adv: 'base' },
  { id: 'TABLE', icon: '📈', name: '表格', adv: 'table' },
  { id: 'CONV', icon: '🔁', name: '换算', adv: 'conv' },
  { id: 'CONST', icon: '🌌', name: '常数', adv: 'const' }
];

const ADV_TABS = [
  { id: 'equation', label: '方程' },
  { id: 'stats', label: '统计' },
  { id: 'base', label: '进制' },
  { id: 'table', label: '表格' },
  { id: 'conv', label: '换算' },
  { id: 'const', label: '常数' }
];

const BLUE_LABELS = { '↔R': 1, DEC: 1, HEX: 1, BIN: 1, OCT: 1 };

const SHIFT_MK = {
  '³√': '\\sqrt[3]{\\square}',
  'x³': 'x^{3}',
  'x√': '\\sqrt[x]{\\square}',
  '10ˣ': '10^{x}',
  'eˣ': 'e^{x}',
  'x!': 'x!',
  'sin⁻¹': '\\sin^{-1}',
  'cos⁻¹': '\\cos^{-1}',
  'tan⁻¹': '\\tan^{-1}',
  'd/dx': '\\frac{d}{dx}'
};

const ALPHA_BY_LABEL = {
  '(−)': 'A',
  '°′″': 'B',
  'x⁻¹': 'C',
  sin: 'D',
  cos: 'E',
  tan: 'F',
  ')': 'X',
  STO: '←',
  ENG: 'i',
  'S⇔D': 'y',
  'M+': 'M',
  '×10ˣ': 'e',
  '•': 'RanInt',
  '∫□': ':'
};

const SHIFT_MAP = {
  '³√': '∛(',
  'x³': '^3',
  'x√': 'nthroot(',
  '10ˣ': '10^(',
  'eˣ': 'e^(',
  log: 'log(',
  FACT: '!',
  'x!': '!',
  'sin⁻¹': 'asin(',
  'cos⁻¹': 'acos(',
  'tan⁻¹': 'atan(',
  Abs: 'abs(',
  nPr: 'P',
  nCr: 'C',
  Pol: 'Pol(',
  Rec: 'Rec(',
  Rnd: 'round(',
  'Ran#': 'rand(',
  π: 'π',
  '%': '%',
  ',': ',',
  DEC: '',
  HEX: '',
  BIN: '',
  OCT: '',
  '↔R': ''
};

let singleton = null;

function renderKatexSafe(tex, opts = {}) {
  try {
    return katex.renderToString(tex, { throwOnError: false, strict: false, ...opts });
  } catch {
    return esc(tex);
  }
}

function loadPersistedState() {
  try {
    const raw = safeGetItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const angle = ['D', 'R', 'G'].includes(parsed.angle) ? parsed.angle : 'D';
    const displayMode = Boolean(parsed.displayMode);
    const expanded = Boolean(parsed.expanded);
    const vars = {};
    if (parsed.vars && typeof parsed.vars === 'object') {
      for (const k of VAR_NAMES) {
        const v = parsed.vars[k];
        if (typeof v === 'number' && isFinite(v)) vars[k] = v;
      }
    }
    const hist = Array.isArray(parsed.hist)
      ? parsed.hist
          .filter((h) => h && typeof h.e === 'string' && typeof h.p === 'string')
          .slice(0, MAX_HIST)
          .map((h) => ({ e: h.e, t: String(h.t || h.p), p: h.p }))
      : [];
    return { angle, displayMode, expanded, vars, hist };
  } catch {
    return {};
  }
}

export function getSciCalcDrawer({ onOpenChange, onNotify } = {}) {
  if (singleton) {
    if (typeof onOpenChange === 'function') singleton._setOnOpenChange(onOpenChange);
    if (typeof onNotify === 'function') singleton._setOnNotify(onNotify);
    return singleton;
  }

  let openChangeCb = typeof onOpenChange === 'function' ? onOpenChange : () => {};
  let notifyCb = typeof onNotify === 'function' ? onNotify : () => {};

  const saved = loadPersistedState();
  const S = {
    open: false,
    expanded: Boolean(saved.expanded),
    tab: 'calc', // calc | latex | hist | adv
    advSection: 'equation', // equation | stats | base | table | conv | const
    inlineTool: '', // '' | 'sto' | 'rcl' | 'int' | 'deriv'
    expr: '',
    caret: 0,
    result: null,
    ans: 0,
    ansRaw: null,
    shift: false,
    alpha: false,
    angle: saved.angle || 'D',
    mode: 'COMP',
    vars: saved.vars || {},
    hist: saved.hist || [],
    histIdx: -1,
    displayMode: Boolean(saved.displayMode),
    menuOpen: false
  };

  function persistState() {
    try {
      safeSetItem(
        STORAGE_KEY,
        JSON.stringify({
          angle: S.angle,
          displayMode: S.displayMode,
          expanded: S.expanded,
          vars: S.vars,
          hist: S.hist.slice(0, MAX_HIST)
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  // Build root scrim + drawer DOM
  const scrimEl = document.createElement('div');
  scrimEl.id = 'scicalcScrim';
  scrimEl.className = 'scicalcScrim noPrint';
  scrimEl.setAttribute('aria-hidden', 'true');

  const drawerEl = document.createElement('aside');
  drawerEl.id = 'scicalcDrawer';
  drawerEl.className = 'scicalcDrawer noPrint';
  drawerEl.tabIndex = -1;
  drawerEl.setAttribute('role', 'complementary');
  drawerEl.setAttribute('aria-label', '卡西欧 fx-991CN X 科学计算器');
  drawerEl.setAttribute('aria-hidden', 'true');

  drawerEl.innerHTML = `
    <div class="sc-hd">
      <div class="sc-hd-brand">
        <span class="sc-hd-logo" aria-hidden="true">√</span>
        <span class="sc-hd-title">fx-991CN X</span>
      </div>
      <div class="sc-tabs" role="tablist" aria-label="计算器面板">
        <button type="button" class="sc-tab isActive" data-sc-tab="calc" role="tab" aria-selected="true">计算器</button>
        <button type="button" class="sc-tab" data-sc-tab="latex" role="tab" aria-selected="false">LaTeX</button>
        <button type="button" class="sc-tab" data-sc-tab="hist" role="tab" aria-selected="false">历史</button>
        <button type="button" class="sc-tab" data-sc-tab="adv" role="tab" aria-selected="false">高级</button>
      </div>
      <div class="sc-hd-actions">
        <button type="button" class="sc-hd-btn sc-expand-btn" data-sc-act="expand" title="切换双栏/单栏显示">${svgIcon('swap', false, 'ic-xs')}<span>双栏</span></button>
        <button type="button" class="sc-hd-btn sc-close-btn" data-sc-act="close" aria-label="关闭计算器 (Esc / Shift+K)" title="收起计算器 (Shift+K)">${svgIcon('close', false, 'ic-sm')}</button>
      </div>
    </div>

    <div class="sc-body" data-active-tab="calc">
      <div class="sc-calcPane">
        <div class="sc-casio" data-sc-el="casio">
          <div class="sc-casio-top">
            <div class="sc-brand">CASIO<small>fx-991CN X 中文版</small><span class="sc-cls">CLASSWIZ</span></div>
            <div class="sc-solar" title="太阳能板" aria-hidden="true"></div>
          </div>

          <div class="sc-lcd" data-sc-el="lcd">
            <div class="sc-memory-dots" data-sc-el="memDots">${VAR_NAMES.map((n) => `<i>${n}</i>`).join('')}</div>
            <div class="sc-lcd-status">
              <span class="sc-mode" data-sc-el="lcdMode">COMP</span>
              <button type="button" class="sc-lcd-chip" data-sc-act="cycleAngle" data-sc-el="lcdAngle" title="点击切换角度制 DEG / RAD / GRAD">DEG</button>
              <span class="sc-mod-ind" data-sc-el="lcdShift" hidden>S</span>
              <span class="sc-mod-ind alpha" data-sc-el="lcdAlpha" hidden>α</span>
              <span class="sc-lcd-spacer"></span>
              <button type="button" class="sc-lcd-chip" data-sc-act="toggleSD" data-sc-el="lcdSd" title="点击切换精确(STD) / 小数(FIX)">STD</button>
              <button type="button" class="sc-lcd-copy" data-sc-act="copyResult" title="复制计算结果" aria-label="复制计算结果">复制</button>
            </div>
            <div class="sc-lcd-expr" data-sc-el="lcdExpr" data-raw=""><span class="sc-cur"></span></div>
            <div class="sc-lcd-result" data-sc-el="lcdResult"></div>
            <div class="sc-lcd-sub" data-sc-el="lcdSub"></div>
          </div>

          <div class="sc-inlineTool" data-sc-el="inlineTool" hidden></div>
          <div class="sc-keys" data-sc-el="keys"></div>
          <div class="sc-casio-foot">NATURAL-V.P.A.M. · SCIENTIFIC CALCULATOR</div>
        </div>
      </div>

      <div class="sc-auxPane">
        <div class="sc-aux-section" data-sc-panel="latex">
          <div class="sc-card">
            <h3 class="sc-card-h">LaTeX 公式识别 <span class="sc-badge">粘贴即算</span></h3>
            <p class="sc-tip-sm">支持 <code>\\frac</code> <code>\\sqrt</code> <code>\\sqrt[n]</code> <code>\\log_b</code> <code>x^2</code> <code>\\sin</code> 等。</p>
            <textarea class="sc-latex-input" data-sc-el="latexInput" spellcheck="false" placeholder="例如：\\frac{-1+\\sqrt{5}}{2} 或 \\sin(30^\\circ)+\\frac{1}{3}"></textarea>
            <div class="sc-latex-preview-box">
              <div class="sc-lp-label">可视化预览</div>
              <div class="sc-latex-preview" data-sc-el="latexPreview">在上方粘贴公式后这里实时显示</div>
            </div>
            <div class="sc-latex-answer" data-sc-el="latexAnswer" hidden></div>
            <div class="sc-latex-actions">
              <button type="button" class="sc-btn" data-sc-act="latexCalc">识别并计算</button>
              <button type="button" class="sc-btn ghost" data-sc-act="latexToCalc">送入计算器</button>
            </div>
            <div class="sc-latex-samples" data-sc-el="latexSamples">
              <span>试试：</span>
              <button type="button" data-latex="\\frac{1}{3}+\\frac{1}{6}">分数相加</button>
              <button type="button" data-latex="\\sqrt{8}">根式化简</button>
              <button type="button" data-latex="\\sin(30^\\circ)">三角函数</button>
              <button type="button" data-latex="\\frac{-1+\\sqrt{5}}{2}">黄金分割</button>
            </div>
          </div>
        </div>

        <div class="sc-aux-section" data-sc-panel="hist">
          <div class="sc-card">
            <h3 class="sc-card-h">运算历史 <button type="button" class="sc-minibtn" data-sc-act="histClear">清空</button></h3>
            <div class="sc-hist" data-sc-el="hist"><div class="sc-hist-empty">按键计算后显示在这里</div></div>
          </div>
          <div class="sc-card">
            <h3 class="sc-card-h">变量寄存器 <button type="button" class="sc-minibtn" data-sc-act="varsClear">清空</button></h3>
            <div class="sc-var-grid" data-sc-el="varList"></div>
            <p class="sc-tip-sm" style="margin-top:6px">点击已赋值变量直接调入表达式；在计算器中按 <b>STO</b> 存入当前结果。</p>
          </div>
          <div class="sc-card">
            <h3 class="sc-card-h">快捷操作提示</h3>
            <div class="sc-tip">
              · 全局唤出/收起：<kbd>Shift+K</kbd>（焦点在计算器内时支持键盘直接输入）<br>
              · <b style="color:#c99a00">SHIFT</b>：黄色二级功能（如 <b>SHIFT+)</b> 输入逗号 <code>,</code>） · <b style="color:#d24b8a">ALPHA</b>：粉色变量键<br>
              · <b>S⇔D</b> 切换分数/根式精确值与小数；<b>MENU</b> 切换模式与角度制<br>
              · 上下方向键翻阅历史，<b>AC</b> 清空，<b>DEL</b> 退格
            </div>
          </div>
        </div>

        <div class="sc-aux-section" data-sc-panel="adv">
          <div class="sc-adv-pills" role="tablist" aria-label="高级计算工具">
            ${ADV_TABS.map((t) => `<button type="button" class="sc-adv-pill${t.id === 'equation' ? ' isActive' : ''}" data-sc-adv-tab="${t.id}">${t.label}</button>`).join('')}
          </div>
          <div class="sc-card sc-adv-card">
            <div class="sc-adv-pane" data-sc-adv="equation">
              <h3 class="sc-card-h">方程求解</h3>
              <div class="sc-row">
                <label>类型</label>
                <select data-sc-el="eqType">
                  <option value="quad">一元二次 ax²+bx+c=0</option>
                  <option value="cubic">一元三次 ax³+bx²+cx+d=0</option>
                  <option value="sys">线性方程组</option>
                </select>
              </div>
              <div class="sc-eq-coefs" data-sc-el="eqCoefs"></div>
              <button type="button" class="sc-btn" data-sc-act="eqSolve">求解</button>
              <div class="sc-out" data-sc-el="eqOut" hidden></div>
            </div>

            <div class="sc-adv-pane" data-sc-adv="stats" hidden>
              <h3 class="sc-card-h">统计分析</h3>
              <textarea class="sc-textarea" data-sc-el="statData" placeholder="输入数据：空格 / 逗号 / 换行分隔，如 78 85 92 69 88"></textarea>
              <div class="sc-row" style="margin-top:8px">
                <button type="button" class="sc-btn" data-sc-act="statGo">计算</button>
                <button type="button" class="sc-btn ghost" data-sc-act="statClear">清空</button>
              </div>
              <div data-sc-el="statOut"></div>
            </div>

            <div class="sc-adv-pane" data-sc-adv="base" hidden>
              <h3 class="sc-card-h">进制转换（点击任意框输入）</h3>
              <div class="sc-basegrid">
                <div class="sc-basebox"><b>DEC 十进制</b><input class="sc-bv" data-sc-base="10" data-sc-el="bDec" value="255" spellcheck="false"></div>
                <div class="sc-basebox"><b>HEX 十六进制</b><input class="sc-bv" data-sc-base="16" data-sc-el="bHex" value="FF" spellcheck="false"></div>
                <div class="sc-basebox"><b>BIN 二进制</b><input class="sc-bv" data-sc-base="2" data-sc-el="bBin" value="11111111" spellcheck="false"></div>
                <div class="sc-basebox"><b>OCT 八进制</b><input class="sc-bv" data-sc-base="8" data-sc-el="bOct" value="377" spellcheck="false"></div>
              </div>
            </div>

            <div class="sc-adv-pane" data-sc-adv="table" hidden>
              <h3 class="sc-card-h">f(x) 函数表格</h3>
              <div class="sc-row">
                <label>f(x)=</label>
                <input data-sc-el="ftExpr" value="x^2-3x+1" style="flex:1;min-width:130px">
              </div>
              <div class="sc-row">
                <label>a</label><input data-sc-el="ftA" value="-3" style="width:60px">
                <label>b</label><input data-sc-el="ftB" value="3" style="width:60px">
                <label>步长</label><input data-sc-el="ftStep" value="0.5" style="width:60px">
                <button type="button" class="sc-btn" data-sc-act="ftGo">生成</button>
              </div>
              <div class="sc-table-wrap" data-sc-el="ftOut"></div>
            </div>

            <div class="sc-adv-pane" data-sc-adv="conv" hidden>
              <h3 class="sc-card-h">单位换算</h3>
              <div class="sc-row">
                <label>类别</label><select data-sc-el="cvCat"></select>
                <label>数值</label><input data-sc-el="cvVal" value="1" style="width:88px">
              </div>
              <div class="sc-row">
                <label>从</label><select data-sc-el="cvFrom"></select>
                <label>到</label><select data-sc-el="cvTo"></select>
                <button type="button" class="sc-btn" data-sc-act="cvGo">换算</button>
              </div>
              <div class="sc-conv-out" data-sc-el="cvOut"></div>
            </div>

            <div class="sc-adv-pane" data-sc-adv="const" hidden>
              <div class="sc-row" style="justify-content:space-between">
                <h3 class="sc-card-h" style="margin:0">物理常数 (CODATA)</h3>
                <input data-sc-el="constSearch" placeholder="搜索…" style="width:130px">
              </div>
              <div class="sc-const-list" data-sc-el="constList"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="sc-menuMask" data-sc-el="menuMask" aria-hidden="true">
      <div class="sc-menuSheet" role="dialog" aria-label="计算器模式与设置">
        <h3>菜单 / 设置 (MENU)</h3>
        <div class="sc-menu-sub">切换计算模式或角度制 / 显示格式</div>
        <div class="sc-setting-row">
          <span>角度单位</span>
          <div class="sc-seg" data-sc-el="angleSeg">
            <button type="button" data-sc-angle="D">DEG</button>
            <button type="button" data-sc-angle="R">RAD</button>
            <button type="button" data-sc-angle="G">GRAD</button>
          </div>
        </div>
        <div class="sc-setting-row">
          <span>输出格式</span>
          <div class="sc-seg" data-sc-el="fmtSeg">
            <button type="button" data-sc-fmt="exact">精确 STD</button>
            <button type="button" data-sc-fmt="decimal">小数 FIX</button>
          </div>
        </div>
        <div class="sc-mode-grid" data-sc-el="modeGrid"></div>
        <button type="button" class="sc-menu-close" data-sc-act="menuClose">返回计算 (Esc)</button>
      </div>
    </div>

    <div class="sc-toast" data-sc-el="toast" role="status" aria-live="polite"></div>
  `;

  document.body.append(scrimEl, drawerEl);

  const q = (sel) => drawerEl.querySelector(sel);
  const el = (name) => q(`[data-sc-el="${name}"]`);

  let toastTimer = null;
  function showToast(msg) {
    const t = el('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('isShow');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('isShow'), 1900);
  }

  function calcEnv() {
    return { angleMode: S.angle, vars: S.vars, ans: S.ans, Ans: S.ansRaw };
  }

  function renderExpr() {
    const box = el('lcdExpr');
    const before = S.expr.slice(0, S.caret);
    const after = S.expr.slice(S.caret);
    let html = '';
    if (before) html += renderKatexSafe(exprToTex(before));
    html += '<span class="sc-cur"></span>';
    if (after) html += renderKatexSafe(exprToTex(after));
    box.innerHTML = html;
    box.setAttribute('data-raw', S.expr);
    box.scrollLeft = box.scrollWidth;
  }

  function renderResult() {
    const box = el('lcdResult');
    const sub = el('lcdSub');
    const r = S.result;
    box.className = 'sc-lcd-result';
    if (!r) {
      box.innerHTML = '';
      box.setAttribute('data-raw', '');
      sub.textContent = '';
      return;
    }
    if (r.err) {
      box.classList.add('err');
      box.textContent = r.err;
      box.setAttribute('data-raw', r.err);
      sub.textContent = r.errDetail || '';
      return;
    }
    const showTex = S.displayMode ? r.decimal : r.exactTex;
    const showPlain = S.displayMode ? r.decimal : texToPlain(r.exactTex);
    box.setAttribute('data-raw', showPlain);
    box.innerHTML = renderKatexSafe(showTex);
    sub.textContent = r.hasExact && !S.displayMode ? '≈ ' + r.decimal : '';
  }

  function syncStatus() {
    el('lcdMode').textContent = S.mode;
    el('lcdAngle').textContent = S.angle === 'D' ? 'DEG' : S.angle === 'R' ? 'RAD' : 'GRAD';
    el('lcdSd').textContent = S.displayMode ? 'FIX' : 'STD';

    const dots = el('memDots').children;
    for (let i = 0; i < dots.length; i++) {
      const k = dots[i].textContent;
      dots[i].classList.toggle('on', S.vars[k] !== undefined);
    }

    const shiftBtn = drawerEl.querySelector('[data-sc-key="shift"]');
    const alphaBtn = drawerEl.querySelector('[data-sc-key="alpha"]');
    shiftBtn?.classList.toggle('on', S.shift);
    alphaBtn?.classList.toggle('on', S.alpha);
    el('lcdShift').hidden = !S.shift;
    el('lcdAlpha').hidden = !S.alpha;

    const keysEl = el('keys');
    keysEl.classList.toggle('shift-active', S.shift);
    keysEl.classList.toggle('alpha-active', S.alpha);

    el('angleSeg')
      .querySelectorAll('button')
      .forEach((b) => b.classList.toggle('isActive', b.dataset.scAngle === S.angle));
    el('fmtSeg')
      .querySelectorAll('button')
      .forEach((b) =>
        b.classList.toggle('isActive', (b.dataset.scFmt === 'decimal') === S.displayMode)
      );
  }

  function syncLayout() {
    const body = q('.sc-body');
    body.dataset.activeTab = S.tab;
    drawerEl.classList.toggle('isExpanded', S.expanded);
    const expBtn = q('[data-sc-act="expand"]');
    if (expBtn) {
      expBtn.querySelector('span').textContent = S.expanded ? '单栏' : '双栏';
      expBtn.classList.toggle('isActive', S.expanded);
    }
    drawerEl.querySelectorAll('[data-sc-tab]').forEach((btn) => {
      const active = btn.dataset.scTab === S.tab;
      btn.classList.toggle('isActive', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function setTab(tab) {
    if (S.expanded && typeof window !== 'undefined' && window.innerWidth >= 960 && tab === 'calc') {
      S.tab = S.tab === 'calc' ? 'latex' : S.tab;
    } else {
      S.tab = tab;
    }
    syncLayout();
  }

  function toggleExpand() {
    S.expanded = !S.expanded;
    if (S.expanded && S.tab === 'calc') {
      S.tab = 'latex';
    } else if (!S.expanded) {
      S.tab = 'calc';
    }
    persistState();
    syncLayout();
  }

  /* ---------- Editing & calculation ---------- */
  function insert(text, move) {
    S.expr = S.expr.slice(0, S.caret) + text + S.expr.slice(S.caret);
    S.caret += move === undefined ? text.length : move;
    S.result = null;
    renderExpr();
    renderResult();
  }

  function backspace() {
    if (S.caret > 0) {
      S.expr = S.expr.slice(0, S.caret - 1) + S.expr.slice(S.caret);
      S.caret--;
      S.result = null;
      renderExpr();
      renderResult();
    }
  }

  function clearAll() {
    S.expr = '';
    S.caret = 0;
    S.result = null;
    S.histIdx = -1;
    S.shift = false;
    S.alpha = false;
    closeInlineTool();
    renderExpr();
    renderResult();
    syncStatus();
  }

  function moveCaret(delta) {
    S.caret = Math.max(0, Math.min(S.expr.length, S.caret + delta));
    renderExpr();
  }

  function histNav(dir) {
    if (!S.hist.length) return;
    let next = S.histIdx + dir;
    if (next < 0) {
      S.histIdx = -1;
      S.expr = '';
      S.caret = 0;
    } else {
      if (next >= S.hist.length) next = S.hist.length - 1;
      S.histIdx = next;
      S.expr = S.hist[next].e;
      S.caret = S.expr.length;
    }
    S.result = null;
    renderExpr();
    renderResult();
  }

  function doCalc() {
    if (!S.expr) return;
    const r = evaluateExpression(S.expr, calcEnv());
    S.result = r;
    if (!r.err) {
      S.ans = r.value;
      S.ansRaw = r.rawRes;
      S.hist.unshift({ e: S.expr, t: r.exactTex, p: texToPlain(r.exactTex) });
      if (S.hist.length > MAX_HIST) S.hist.pop();
      renderHist();
      persistState();
    } else {
      showToast(r.errDetail || r.err);
    }
    renderResult();
  }

  function toggleSD() {
    S.displayMode = !S.displayMode;
    persistState();
    renderResult();
    syncStatus();
    showToast(S.displayMode ? '小数显示 (FIX)' : '精确显示 (STD)');
  }

  function cycleAngle() {
    S.angle = S.angle === 'D' ? 'R' : S.angle === 'R' ? 'G' : 'D';
    persistState();
    syncStatus();
    showToast('角度单位：' + (S.angle === 'D' ? 'DEG (角度)' : S.angle === 'R' ? 'RAD (弧度)' : 'GRAD (梯度)'));
  }

  function resetAll() {
    S.angle = 'D';
    S.displayMode = false;
    S.vars = {};
    S.hist = [];
    S.ans = 0;
    S.ansRaw = null;
    clearAll();
    renderVar();
    renderHist();
    persistState();
    showToast('已复位：DEG / 精确显示 / 变量与历史已清空');
  }

  function memoryAdd(sign) {
    const v = S.result && !S.result.err ? S.result.value : S.ans;
    S.vars.M = (S.vars.M || 0) + sign * (Number(v) || 0);
    renderVar();
    syncStatus();
    persistState();
    showToast(`M ${sign > 0 ? '+' : '−'}= ${fmtNum(Number(v) || 0)}`);
  }

  /* ---------- Inline micro-bars (replaces window.prompt) ---------- */
  function closeInlineTool() {
    S.inlineTool = '';
    const bar = el('inlineTool');
    if (bar) {
      bar.hidden = true;
      bar.innerHTML = '';
    }
  }

  function openInlineTool(kind) {
    if (S.inlineTool === kind) {
      closeInlineTool();
      return;
    }
    const bar = el('inlineTool');
    if (!bar) return;

    if (kind === 'sto') {
      const val = S.result && !S.result.err ? S.result.value : null;
      if (val === null) {
        showToast('请先按 = 计算出一个结果再存入');
        return;
      }
      S.inlineTool = 'sto';
      bar.hidden = false;
      bar.innerHTML = `
        <div class="sc-it-row">
          <span class="sc-it-lbl">STO 存入 <b>${esc(fmtNum(val))}</b> 至：</span>
          <button type="button" class="sc-it-close" data-sc-it="close" aria-label="关闭">×</button>
        </div>
        <div class="sc-it-chips">
          ${VAR_NAMES.map((n) => {
            const cur = S.vars[n] !== undefined ? `当前=${fmtNum(S.vars[n])}` : '未赋值';
            return `<button type="button" class="sc-it-chip${S.vars[n] !== undefined ? ' hasVal' : ''}" data-sc-sto="${n}" title="${esc(cur)}">${n}</button>`;
          }).join('')}
        </div>`;
      bar.querySelector('[data-sc-it="close"]').onclick = closeInlineTool;
      bar.querySelectorAll('[data-sc-sto]').forEach((b) => {
        b.onclick = () => {
          const name = b.dataset.scSto;
          S.vars[name] = val;
          renderVar();
          syncStatus();
          persistState();
          closeInlineTool();
          showToast(`已存入 ${name} = ${fmtNum(val)}`);
        };
      });
      return;
    }

    if (kind === 'rcl') {
      S.inlineTool = 'rcl';
      bar.hidden = false;
      bar.innerHTML = `
        <div class="sc-it-row">
          <span class="sc-it-lbl">RCL 调出变量：</span>
          <button type="button" class="sc-it-close" data-sc-it="close" aria-label="关闭">×</button>
        </div>
        <div class="sc-it-chips">
          ${VAR_NAMES.map((n) => {
            const has = S.vars[n] !== undefined;
            const cur = has ? fmtNum(S.vars[n]) : '未赋值';
            return `<button type="button" class="sc-it-chip${has ? ' hasVal' : ''}" data-sc-rcl="${n}" ${has ? '' : 'disabled'} title="${esc(cur)}">${n}</button>`;
          }).join('')}
        </div>`;
      bar.querySelector('[data-sc-it="close"]').onclick = closeInlineTool;
      bar.querySelectorAll('[data-sc-rcl]').forEach((b) => {
        b.onclick = () => {
          const name = b.dataset.scRcl;
          if (S.vars[name] !== undefined) {
            insert(fmtNum(S.vars[name]));
            closeInlineTool();
            showToast(`已调出 ${name}`);
          }
        };
      });
      return;
    }

    if (kind === 'int') {
      S.inlineTool = 'int';
      const src = S.expr || 'x^2';
      bar.hidden = false;
      bar.innerHTML = `
        <div class="sc-it-row">
          <span class="sc-it-lbl">∫(${esc(src)})dx</span>
          <label>a<input class="sc-it-inp" data-sc-it="a" value="0" inputmode="decimal"></label>
          <label>b<input class="sc-it-inp" data-sc-it="b" value="1" inputmode="decimal"></label>
          <button type="button" class="sc-it-go" data-sc-it="go">计算</button>
          <button type="button" class="sc-it-close" data-sc-it="close" aria-label="关闭">×</button>
        </div>`;
      bar.querySelector('[data-sc-it="close"]').onclick = closeInlineTool;
      bar.querySelector('[data-sc-it="go"]').onclick = () => {
        const a = parseFloat(bar.querySelector('[data-sc-it="a"]').value);
        const b = parseFloat(bar.querySelector('[data-sc-it="b"]').value);
        try {
          const val = numericIntegral(S.expr || 'x^2', a, b, { angleMode: S.angle, vars: S.vars });
          const dec = fmtNum(val);
          S.result = { exactTex: dec, decimal: dec, value: val, rawRes: null, err: null, hasExact: false };
          S.ans = val;
          S.ansRaw = null;
          renderResult();
          closeInlineTool();
          showToast(`∫ dx ≈ ${dec}`);
        } catch (err) {
          showToast(err?.message || '积分计算失败');
        }
      };
      bar.querySelector('[data-sc-it="a"]')?.focus();
      return;
    }

    if (kind === 'deriv') {
      S.inlineTool = 'deriv';
      const src = S.expr || 'x^2';
      bar.hidden = false;
      bar.innerHTML = `
        <div class="sc-it-row">
          <span class="sc-it-lbl">d/dx (${esc(src)})</span>
          <label>x₀<input class="sc-it-inp" data-sc-it="x0" value="1" inputmode="decimal"></label>
          <button type="button" class="sc-it-go" data-sc-it="go">计算</button>
          <button type="button" class="sc-it-close" data-sc-it="close" aria-label="关闭">×</button>
        </div>`;
      bar.querySelector('[data-sc-it="close"]').onclick = closeInlineTool;
      bar.querySelector('[data-sc-it="go"]').onclick = () => {
        const x0 = parseFloat(bar.querySelector('[data-sc-it="x0"]').value);
        try {
          const val = numericDerivative(S.expr || 'x^2', x0, { angleMode: S.angle, vars: S.vars });
          const dec = fmtNum(val);
          S.result = { exactTex: dec, decimal: dec, value: val, rawRes: null, err: null, hasExact: false };
          S.ans = val;
          S.ansRaw = null;
          renderResult();
          closeInlineTool();
          showToast(`d/dx |x=${x0} ≈ ${dec}`);
        } catch (err) {
          showToast(err?.message || '求导计算失败');
        }
      };
      bar.querySelector('[data-sc-it="x0"]')?.focus();
    }
  }

  /* ---------- Keypad definitions ---------- */
  const K = (m, s, a, v, cls, icon, mk) => ({ m, s: s || '', a: a || '', v, cls: cls || '', icon: icon || '', mk: mk || '' });
  const FN = (m, s, a, fn, cls, mk, keyId) => ({ m, s: s || '', a: a || '', fn, cls: cls || '', mk: mk || '', keyId: keyId || '' });

  function toggleShift() {
    S.shift = !S.shift;
    S.alpha = false;
    syncStatus();
  }
  function toggleAlpha() {
    S.alpha = !S.alpha;
    S.shift = false;
    syncStatus();
  }

  const CTRL_ROW = [
    FN('SHIFT', '', '', toggleShift, 'shiftkey', '', 'shift'),
    FN('ALPHA', '', '', toggleAlpha, 'alphakey', '', 'alpha'),
    { dpad: true },
    FN('MENU', '设置', '', () => openMenu(), 'menu'),
    FN('ON', '', '', () => { clearAll(); showToast('ON / 已清除'); }, 'onkey')
  ];

  const OPTN_ROW = [
    FN('OPTN', 'SOLVE=', '', () => { if (S.shift) openAdv('equation'); else openMenu(); }),
    FN('CALC', '', '', () => { if (S.shift) openAdv('equation'); else insert('Ans'); }),
    null,
    null,
    FN('∫□', 'd/dx', ':', () => { if (S.shift) openInlineTool('deriv'); else openInlineTool('int'); }, '', '\\int\\square'),
    FN('x̄', 'Σ', '=', () => openAdv('stats'), '', '\\bar{x}')
  ];

  const FN_ROWS = [
    [
      K('a b/c', 'd/c', '↔R', '÷', '', 'ab'),
      K('√□', '³√', '', '√(', '', '', '\\sqrt{\\square}'),
      K('x²', 'x³', 'DEC', '^2', '', '', 'x^2'),
      K('x^□', 'x√', 'HEX', '^(', '', '', 'x^{\\square}'),
      K('log□', '10ˣ', 'BIN', 'log(', '', '', '\\log_{\\square}'),
      K('ln', 'eˣ', 'OCT', 'ln(')
    ],
    [
      K('(−)', 'log', 'A', '−'),
      K('°′″', 'FACT', 'B', '°'),
      K('x⁻¹', 'x!', 'C', '^-1', '', '', 'x^{-1}'),
      K('sin', 'sin⁻¹', 'D', 'sin('),
      K('cos', 'cos⁻¹', 'E', 'cos('),
      K('tan', 'tan⁻¹', 'F', 'tan(')
    ],
    [
      FN('STO', 'RCL', '←', () => { if (S.shift) openInlineTool('rcl'); else openInlineTool('sto'); }),
      FN('ENG', '', 'i', () => {
        if (S.alpha) { insert('i'); return; }
        S.displayMode = true;
        persistState();
        renderResult();
        syncStatus();
        showToast('已切换小数显示');
      }),
      K('(', 'Abs', '', '('),
      K(')', ',', 'x', ')'),
      FN('S⇔D', '', 'y', () => { if (S.alpha) { insert('y'); return; } toggleSD(); }),
      FN('M+', 'M−', 'M', () => { if (S.alpha) { insert('M'); return; } memoryAdd(S.shift ? -1 : 1); })
    ]
  ];

  const NUM_ROWS = [
    [
      FN('7', '科学常数', '', () => { if (S.shift) openAdv('const'); else insert('7'); }),
      FN('8', '单位换算', '', () => { if (S.shift) openAdv('conv'); else insert('8'); }),
      FN('9', '复位', '', () => { if (S.shift) resetAll(); else insert('9'); }),
      FN('DEL', '插入/撤消', '', () => backspace(), 'blue'),
      FN('AC', '关机', '', () => clearAll(), 'blue')
    ],
    [K('4', '', '', '4'), K('5', '', '', '5'), K('6', '', '', '6'), K('×', 'nPr', '', '×'), K('÷', 'nCr', '', '÷')],
    [K('1', '', '', '1'), K('2', '', '', '2'), K('3', '', '', '3'), K('+', 'Pol', '', '+'), K('−', 'Rec', '', '−')],
    [
      K('0', 'Rnd', '', '0'),
      K('•', 'Ran#', 'RanInt', '.'),
      K('×10ˣ', 'π', 'e', '×10^', '', '', '\\times10^{x}'),
      K('Ans', '%', '', 'Ans'),
      FN('=', '≈', '', () => {
        if (S.shift) {
          S.displayMode = true;
          persistState();
          renderResult();
          syncStatus();
        } else {
          doCalc();
        }
      }, 'op')
    ]
  ];

  const SHIFT_FN = {
    科学常数: () => openAdv('const'),
    单位换算: () => openAdv('conv'),
    复位: () => resetAll(),
    'd/dx': () => openInlineTool('deriv'),
    Σ: () => openAdv('stats'),
    RCL: () => openInlineTool('rcl'),
    'M−': () => memoryAdd(-1),
    'd/c': () => toggleSD(),
    '≈': () => {
      S.displayMode = true;
      persistState();
      renderResult();
      syncStatus();
    },
    '插入/撤消': () => showToast('当前为光标插入模式'),
    关机: () => clearAll()
  };

  const SHIFT_BY_LABEL = {
    MENU: () => openMenu(),
    OPTN: () => openAdv('equation'),
    '∫□': () => openInlineTool('deriv'),
    'x̄': () => openAdv('stats'),
    STO: () => openInlineTool('rcl'),
    ENG: () => {
      S.displayMode = true;
      persistState();
      renderResult();
      syncStatus();
      showToast('已切换小数显示');
    },
    'S⇔D': () => {
      S.displayMode = true;
      persistState();
      renderResult();
      syncStatus();
    },
    'M+': () => memoryAdd(-1),
    '=': () => {
      S.displayMode = true;
      persistState();
      renderResult();
      syncStatus();
    },
    DEL: () => showToast('当前为光标插入模式'),
    AC: () => clearAll(),
    ON: () => clearAll()
  };

  function onKey(k) {
    if (k.direct) {
      k.fn();
      return;
    }
    if (k.fn === toggleShift || k.fn === toggleAlpha) {
      k.fn();
      return;
    }

    if (S.alpha) {
      const av = k.a || ALPHA_BY_LABEL[k.m];
      if (av) {
        if (av === ':') showToast('ALPHA : 复数模式暂不支持');
        else if (['↔R', 'DEC', 'HEX', 'BIN', 'OCT', '←'].includes(av)) {
          showToast(`请通过「高级 → 进制」使用 ${av}`);
        } else if (av === 'RanInt') {
          insert('RanInt(');
        } else {
          insert(av);
        }
        S.alpha = false;
        syncStatus();
        return;
      }
      S.alpha = false;
      syncStatus();
    }

    if (S.shift) {
      if (SHIFT_BY_LABEL[k.m]) SHIFT_BY_LABEL[k.m]();
      else if (k.s) {
        if (SHIFT_FN[k.s]) SHIFT_FN[k.s]();
        else {
          const t = SHIFT_MAP[k.s];
          if (t) insert(t);
          else if (k.s === 'x!') insert('!');
          else if (k.v) insert(k.v);
        }
      }
      S.shift = false;
      syncStatus();
      return;
    }

    if (k.fn) {
      k.fn();
      syncStatus();
      return;
    }
    insert(k.v);
  }

  function makeKey(k, clsExtra = '') {
    const wrap = document.createElement('div');
    wrap.className = 'sc-key-wrap ' + clsExtra;
    const top = document.createElement('div');
    top.className = 'sc-k-top';
    if (k.s) {
      const s = document.createElement('span');
      s.className = 'sc-k-shift' + (BLUE_LABELS[k.s] ? ' blue' : '');
      if (k.s === 'd/c') {
        s.innerHTML =
          '<svg class="sc-k-ico-sub" viewBox="0 0 18 22" aria-hidden="true">' +
          '<rect x="3" y="1" width="12" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="2"/>' +
          '<rect x="1" y="9.5" width="16" height="2" fill="currentColor"/>' +
          '<rect x="3" y="14" width="12" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
      } else if (k.s === 'Σ') {
        s.innerHTML =
          '<svg class="sc-k-ico-sub" viewBox="0 0 24 24" aria-hidden="true">' +
          '<rect x="3" y="1" width="9" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
          '<path d="M11 6 L4 6 L9.5 12 L4 18 L11 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
          '<rect x="3" y="19" width="9" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
          '<rect x="15" y="11" width="8" height="2" fill="currentColor"/></svg>';
      } else if (SHIFT_MK[k.s]) {
        let mkHtml = '<span class="sc-k-sub-mk">' + renderKatexSafe(SHIFT_MK[k.s]) + '</span>';
        if (k.s === 'd/dx') {
          mkHtml +=
            '<svg class="sc-k-ico-sub sc-k-ico-inline" viewBox="0 0 12 14" aria-hidden="true">' +
            '<rect x="1" y="3" width="10" height="9" rx="1" fill="currentColor"/></svg>';
        }
        s.innerHTML = mkHtml;
      } else {
        s.textContent = k.s;
      }
      top.appendChild(s);
    }
    if (k.a) {
      const a = document.createElement('span');
      a.className = 'sc-k-alpha' + (BLUE_LABELS[k.a] ? ' blue' : '');
      if (k.a === ':') a.innerHTML = '<span class="sc-k-colon"><i></i><i></i></span>';
      else a.textContent = k.a;
      top.appendChild(a);
    }
    wrap.appendChild(top);

    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sc-key ' + (k.cls || '') + ' ' + clsExtra;
    if (k.keyId) b.dataset.scKey = k.keyId;
    if (k.icon === 'ab') {
      b.innerHTML =
        '<svg class="sc-k-ico" viewBox="0 0 20 22" aria-hidden="true">' +
        '<rect x="3" y="1" width="14" height="6" rx="1" fill="currentColor"/>' +
        '<rect x="1" y="9.5" width="18" height="2" fill="currentColor"/>' +
        '<rect x="3" y="14" width="14" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    } else if (k.mk) {
      b.innerHTML = '<span class="sc-k-main-mk">' + renderKatexSafe(k.mk) + '</span>';
    } else {
      b.innerHTML = '<span class="sc-k-main">' + esc(k.m) + '</span>';
    }
    b.addEventListener('click', () => onKey(k));
    wrap.appendChild(b);
    wrap._key = b;
    return wrap;
  }

  function buildKeys() {
    const host = el('keys');
    host.innerHTML = '';

    const r0 = document.createElement('div');
    r0.className = 'sc-krow ctrl';
    CTRL_ROW.forEach((k) => {
      if (k.dpad) {
        const d = document.createElement('div');
        d.className = 'sc-dpad';
        [
          ['▲', 'd-up', () => histNav(1)],
          ['◀', 'd-left', () => moveCaret(-1)],
          ['OK', 'd-ok', () => doCalc()],
          ['▶', 'd-right', () => moveCaret(1)]
        ].forEach(([lbl, cls, handler]) => {
          const w = makeKey({ m: lbl, fn: handler, direct: true }, cls);
          d.appendChild(w);
        });
        r0.appendChild(d);
      } else {
        r0.appendChild(makeKey(k));
      }
    });
    host.appendChild(r0);

    const r1 = document.createElement('div');
    r1.className = 'sc-krow optn';
    OPTN_ROW.forEach((k) => {
      if (k) r1.appendChild(makeKey(k));
      else {
        const sp = document.createElement('div');
        sp.className = 'sc-key-gap';
        r1.appendChild(sp);
      }
    });
    host.appendChild(r1);

    FN_ROWS.forEach((row) => {
      const r = document.createElement('div');
      r.className = 'sc-krow fn';
      row.forEach((k) => r.appendChild(makeKey(k)));
      host.appendChild(r);
    });

    NUM_ROWS.forEach((row) => {
      const r = document.createElement('div');
      r.className = 'sc-krow num';
      row.forEach((k) => r.appendChild(makeKey(k, 'num')));
      host.appendChild(r);
    });
  }

  /* ---------- History & Variables ---------- */
  function renderHist() {
    const box = el('hist');
    if (!S.hist.length) {
      box.innerHTML = '<div class="sc-hist-empty">按键计算后显示在这里</div>';
      return;
    }
    box.innerHTML = S.hist
      .map(
        (h, i) =>
          `<button type="button" class="sc-hist-item" data-sc-hi="${i}">
            <span class="he">${esc(h.e)}</span>
            <span class="hr">${esc(h.p)}</span>
          </button>`
      )
      .join('');
    box.querySelectorAll('[data-sc-hi]').forEach((btn) => {
      btn.onclick = () => {
        const h = S.hist[Number(btn.dataset.scHi)];
        if (!h) return;
        S.expr = h.e;
        S.caret = S.expr.length;
        S.result = null;
        renderExpr();
        renderResult();
        if (!S.expanded) setTab('calc');
        showToast('已回填表达式');
      };
    });
  }

  function renderVar() {
    const box = el('varList');
    box.innerHTML = VAR_NAMES.map((n) => {
      const has = S.vars[n] !== undefined;
      return `<button type="button" class="sc-var-chip${has ? ' hasVal' : ''}" data-sc-var="${n}" ${has ? '' : 'disabled'}>
        <b>${n}</b><span>${has ? esc(fmtNum(S.vars[n])) : '—'}</span>
      </button>`;
    }).join('');
    box.querySelectorAll('[data-sc-var]').forEach((btn) => {
      btn.onclick = () => {
        const n = btn.dataset.scVar;
        if (S.vars[n] === undefined) return;
        insert(fmtNum(S.vars[n]));
        if (!S.expanded) setTab('calc');
        showToast(`已调出 ${n}`);
      };
    });
  }

  /* ---------- MENU overlay ---------- */
  function buildModeGrid() {
    const grid = el('modeGrid');
    grid.innerHTML = MODES.map(
      (m) =>
        `<button type="button" class="sc-mode-item${S.mode === m.id ? ' on' : ''}" data-sc-mode="${m.id}">
          <span class="mi">${m.icon}</span>
          <span class="mn">${m.name}</span>
        </button>`
    ).join('');
    grid.querySelectorAll('[data-sc-mode]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.scMode;
        const meta = MODES.find((m) => m.id === id);
        S.mode = id;
        closeMenu();
        syncStatus();
        buildModeGrid();
        if (meta?.adv) {
          openAdv(meta.adv);
        } else if (id === 'MATRIX' || id === 'VECTOR') {
          showToast(`${id} 模式暂提供常规计算与方程组求解`);
        } else {
          setTab('calc');
          showToast(`已切换到 ${id} 模式`);
        }
      };
    });
  }

  function openMenu() {
    S.menuOpen = true;
    buildModeGrid();
    syncStatus();
    el('menuMask').classList.add('isShow');
    el('menuMask').setAttribute('aria-hidden', 'false');
  }

  function closeMenu() {
    S.menuOpen = false;
    el('menuMask').classList.remove('isShow');
    el('menuMask').setAttribute('aria-hidden', 'true');
  }

  /* ---------- Advanced tools ---------- */
  function openAdv(sectionId) {
    S.advSection = sectionId || 'equation';
    S.tab = 'adv';
    syncLayout();
    drawerEl.querySelectorAll('[data-sc-adv-tab]').forEach((b) => {
      b.classList.toggle('isActive', b.dataset.scAdvTab === S.advSection);
    });
    drawerEl.querySelectorAll('[data-sc-adv]').forEach((pane) => {
      pane.hidden = pane.dataset.scAdv !== S.advSection;
    });
    if (S.advSection === 'equation') buildEqCoefs();
  }

  function buildLinearInputs(n) {
    const vars = n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    let html = '<div class="sc-sys-grid">';
    for (let i = 0; i < n; i++) {
      html += '<div class="sc-sys-row">';
      for (let j = 0; j < n; j++) {
        html += `<input type="number" step="any" class="sc-sys-inp" data-sc-es="${i}_${j}" value="${i === j ? 1 : 0}" aria-label="第${i + 1}行${vars[j]}系数"><span>${vars[j]}${j < n - 1 ? '+' : '='}</span>`;
      }
      html += `<input type="number" step="any" class="sc-sys-inp" data-sc-es="${i}_${n}" value="${i + 1}" aria-label="第${i + 1}行常数项"></div>`;
    }
    html += '</div>';
    return html;
  }

  function buildEqCoefs() {
    const t = el('eqType').value;
    const box = el('eqCoefs');
    if (t === 'quad') {
      box.innerHTML = ['a', 'b', 'c']
        .map(
          (x) =>
            `<label>${x}<input type="number" step="any" data-sc-ec="${x}" value="${x === 'a' ? 1 : 0}" style="width:66px"></label>`
        )
        .join('');
    } else if (t === 'cubic') {
      box.innerHTML = ['a', 'b', 'c', 'd']
        .map(
          (x) =>
            `<label>${x}<input type="number" step="any" data-sc-ec="${x}" value="${x === 'a' ? 1 : 0}" style="width:58px"></label>`
        )
        .join('');
    } else {
      box.innerHTML =
        `<div class="sc-row"><label>元数</label><select data-sc-el="ecN"><option value="2">2 元</option><option value="3">3 元</option></select></div>` +
        `<div data-sc-el="sysInputs">${buildLinearInputs(2)}</div>`;
      const selN = box.querySelector('[data-sc-el="ecN"]');
      selN.onchange = () => {
        const n = parseInt(selN.value, 10) === 3 ? 3 : 2;
        box.querySelector('[data-sc-el="sysInputs"]').innerHTML = buildLinearInputs(n);
      };
    }
  }

  function solveEq() {
    const t = el('eqType').value;
    const out = el('eqOut');
    out.hidden = false;
    try {
      if (t === 'quad' || t === 'cubic') {
        const names = t === 'quad' ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'];
        const vals = names.map((x) => parseFloat(el('eqCoefs').querySelector(`[data-sc-ec="${x}"]`).value) || 0);
        const roots =
          t === 'quad'
            ? solveQuadratic(vals[0], vals[1], vals[2])
            : solveCubic(vals[0], vals[1], vals[2], vals[3]);
        out.innerHTML = '<b>解：</b>' + roots.map((r, i) => `x${i + 1} = ${esc(r)}`).join(' ， ');
      } else {
        const selN = el('eqCoefs').querySelector('[data-sc-el="ecN"]');
        const n = parseInt(selN?.value || '2', 10) === 3 ? 3 : 2;
        const m = [];
        for (let i = 0; i < n; i++) {
          const row = [];
          for (let j = 0; j <= n; j++) {
            const inp = el('eqCoefs').querySelector(`[data-sc-es="${i}_${j}"]`);
            row.push(parseFloat(inp?.value || '0') || 0);
          }
          m.push(row);
        }
        const sol = solveLinearSystem(m, n);
        const labels = n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
        out.innerHTML = '<b>解：</b>' + sol.map((v, i) => `${labels[i]} = ${esc(fmtNum(v))}`).join(' ， ');
      }
    } catch (e) {
      out.innerHTML = `<span style="color:#d64545">${esc(e?.message || '求解失败')}</span>`;
    }
  }

  function runStats() {
    const raw = el('statData')
      .value.split(/[\s,，;；]+/)
      .filter(Boolean)
      .map(Number);
    const res = computeStats(raw);
    const out = el('statOut');
    if (!res) {
      out.innerHTML = '<div class="sc-tip-sm" style="color:#d64545">请输入有效数字</div>';
      return;
    }
    const rows = [
      ['n 样本量', res.n],
      ['Σx 总和', fmtNum(res.sum)],
      ['x̄ 均值', fmtNum(res.mean)],
      ['中位数', fmtNum(res.median)],
      ['最小值 min', fmtNum(res.min)],
      ['最大值 max', fmtNum(res.max)],
      ['方差 σ²', fmtNum(res.variance)],
      ['总体标准差 σ', fmtNum(res.sd)],
      ['样本标准差 s', fmtNum(res.sampleSd)]
    ];
    out.innerHTML =
      '<table class="sc-table"><tr><th>指标</th><th>值</th></tr>' +
      rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join('') +
      '</table>';
  }

  function syncBases(srcInput) {
    const radix = Number(srcInput.dataset.scBase);
    const raw = srcInput.value.trim();
    if (!raw) return;
    const validRe =
      radix === 2
        ? /^-?[01]+$/
        : radix === 8
          ? /^-?[0-7]+$/
          : radix === 10
            ? /^-?\d+$/
            : /^-?[0-9a-fA-F]+$/;
    if (!validRe.test(raw)) return;
    const v = parseInt(raw, radix);
    if (!isFinite(v)) return;
    drawerEl.querySelectorAll('[data-sc-base]').forEach((inp) => {
      if (inp === srcInput) return;
      const r = Number(inp.dataset.scBase);
      inp.value = v.toString(r).toUpperCase();
    });
  }

  function runTable() {
    const expr = el('ftExpr').value.trim();
    const a = parseFloat(el('ftA').value);
    const b = parseFloat(el('ftB').value);
    const step = parseFloat(el('ftStep').value);
    const out = el('ftOut');
    if (!expr || !isFinite(a) || !isFinite(b) || !isFinite(step) || step <= 0) {
      out.innerHTML = '<div class="sc-tip-sm" style="color:#d64545">请输入有效函数与正步长</div>';
      return;
    }
    const rows = [];
    let count = 0;
    for (let x = a; x <= b + 1e-9 && count < 200; x += step, count++) {
      const r = evaluateExpression(expr, { angleMode: S.angle, vars: { ...S.vars, x } });
      rows.push(`<tr><td>${esc(fmtNum(x))}</td><td>${r.err ? '—' : esc(r.decimal)}</td></tr>`);
    }
    out.innerHTML = '<table class="sc-table"><tr><th>x</th><th>f(x)</th></tr>' + rows.join('') + '</table>';
  }

  function fillUnits() {
    const catSel = el('cvCat');
    const fromSel = el('cvFrom');
    const toSel = el('cvTo');
    catSel.innerHTML = Object.keys(UNITS)
      .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`)
      .join('');
    const syncUnitOpts = () => {
      const opts = Object.keys(UNITS[catSel.value] || {})
        .map((u) => `<option value="${esc(u)}">${esc(u)}</option>`)
        .join('');
      fromSel.innerHTML = opts;
      toSel.innerHTML = opts;
      if (toSel.options.length > 1) toSel.selectedIndex = 1;
    };
    syncUnitOpts();
    catSel.onchange = syncUnitOpts;
  }

  function runConv() {
    const cat = el('cvCat').value;
    const from = el('cvFrom').value;
    const to = el('cvTo').value;
    const val = parseFloat(el('cvVal').value);
    const out = el('cvOut');
    if (!isFinite(val)) {
      out.textContent = '请输入有效数值';
      return;
    }
    const res = convertUnit(cat, from, to, val);
    out.textContent = isFinite(res) ? `${fmtNum(val)} ${from} = ${fmtNum(res)} ${to}` : '无法换算';
  }

  function renderConsts(filter = '') {
    const f = filter.trim().toLowerCase();
    const list = el('constList');
    const filtered = PHYSICAL_CONSTANTS.filter(
      (c) => !f || c[0].toLowerCase().includes(f) || c[2].toLowerCase().includes(f)
    );
    list.innerHTML = filtered
      .map(
        (c) =>
          `<button type="button" class="sc-const-item" data-val="${esc(c[1])}" data-name="${esc(c[0])}">
            <b>${esc(c[0])}</b>
            <span class="cv">${esc(c[1])}</span>
            <span class="cu">${esc(c[2])}</span>
          </button>`
      )
      .join('');
    list.querySelectorAll('.sc-const-item').forEach((btn) => {
      btn.onclick = () => {
        insert(btn.dataset.val);
        if (!S.expanded) setTab('calc');
        showToast(`已插入 ${btn.dataset.name}`);
      };
    });
  }

  /* ---------- LaTeX panel ---------- */
  function updateLatexPreview() {
    const src = el('latexInput').value.trim();
    const box = el('latexPreview');
    const ans = el('latexAnswer');
    ans.hidden = true;
    if (!src) {
      box.textContent = '在上方粘贴公式后这里实时显示';
      return;
    }
    box.innerHTML = renderKatexSafe(normalizeLatex(src), { displayMode: true });
  }

  function runLatexCalc() {
    const src = el('latexInput').value.trim();
    const ans = el('latexAnswer');
    if (!src) {
      ans.hidden = false;
      ans.className = 'sc-latex-answer err';
      ans.textContent = '请先粘贴 LaTeX 公式';
      return;
    }
    const eng = latexToEngine(src);
    const r = evaluateExpression(eng, calcEnv());
    ans.hidden = false;
    if (r.err) {
      ans.className = 'sc-latex-answer err';
      ans.textContent = `无法计算：${r.errDetail || r.err}（转写为 ${eng}）`;
      return;
    }
    ans.className = 'sc-latex-answer';
    const showTex = S.displayMode ? r.decimal : r.exactTex;
    ans.innerHTML =
      `<span class="ans-label">计算结果</span>${renderKatexSafe(showTex)}` +
      (r.hasExact && !S.displayMode
        ? `<span class="ans-label ans-approx">≈ ${esc(r.decimal)}</span>`
        : '');
  }

  function sendLatexToCalc(srcOverride) {
    const src = (srcOverride !== undefined ? srcOverride : el('latexInput').value).trim();
    if (!src) {
      showToast('请先粘贴公式');
      return;
    }
    const eng = latexToEngine(src);
    S.expr = eng;
    S.caret = eng.length;
    S.result = null;
    renderExpr();
    renderResult();
    if (!S.expanded) setTab('calc');
    showToast('已送入计算器，按 = 计算');
  }

  /* ---------- Physical keyboard (strictly scoped inside open drawer) ---------- */
  function onKeyDown(e) {
    if (!S.open) return;
    const active = document.activeElement;
    if (!active || !drawerEl.contains(active)) return;

    if (e.key === 'Escape') {
      if (S.menuOpen) {
        e.preventDefault();
        closeMenu();
        return;
      }
      if (S.inlineTool) {
        e.preventDefault();
        closeInlineTool();
        return;
      }
      if (!active.matches('input, textarea, select') && !active.isContentEditable) {
        e.preventDefault();
        close();
        return;
      }
      return;
    }

    if (S.menuOpen) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName) || active.isContentEditable) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const k = e.key;
    // Note: Do NOT hijack bare Shift or CapsLock (breaks typing symbols like ()*+^)
    if (/^[0-9]$/.test(k)) { insert(k); e.preventDefault(); return; }
    if (k === '+') { insert('+'); e.preventDefault(); return; }
    if (k === '-') { insert('−'); e.preventDefault(); return; }
    if (k === '*') { insert('×'); e.preventDefault(); return; }
    if (k === '/') { insert('÷'); e.preventDefault(); return; }
    if (k === '(' || k === ')') { insert(k); e.preventDefault(); return; }
    if (k === ',' || k === '，') { insert(','); e.preventDefault(); return; }
    if (k === '.') { insert('.'); e.preventDefault(); return; }
    if (k === '^' || k === '%' || k === '!') { insert(k); e.preventDefault(); return; }
    if (k === 'Enter' || k === '=') { doCalc(); e.preventDefault(); return; }
    if (k === 'Backspace') { backspace(); e.preventDefault(); return; }
    if (k === 'ArrowLeft') { moveCaret(-1); e.preventDefault(); return; }
    if (k === 'ArrowRight') { moveCaret(1); e.preventDefault(); return; }
    if (k === 'ArrowUp') { histNav(1); e.preventDefault(); return; }
    if (k === 'ArrowDown') { histNav(-1); e.preventDefault(); return; }
    if (/^[a-zA-Z]$/.test(k) && !e.shiftKey) {
      const low = k.toLowerCase();
      const fnMap = { s: 'sin(', c: 'cos(', t: 'tan(', l: 'log(', e: 'e' };
      if (fnMap[low]) {
        insert(fnMap[low]);
        e.preventDefault();
        return;
      }
      if ('abcdefxym'.includes(low)) {
        insert(k.toUpperCase());
        e.preventDefault();
      }
    }
  }

  /* ---------- Event wiring ---------- */
  buildKeys();
  buildModeGrid();
  buildEqCoefs();
  fillUnits();
  renderConsts();
  renderHist();
  renderVar();
  renderExpr();
  renderResult();
  syncStatus();
  syncLayout();

  scrimEl.addEventListener('click', () => close());

  drawerEl.querySelectorAll('[data-sc-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.dataset.scTab));
  });

  drawerEl.querySelectorAll('[data-sc-adv-tab]').forEach((btn) => {
    btn.addEventListener('click', () => openAdv(btn.dataset.scAdvTab));
  });

  drawerEl.querySelectorAll('[data-sc-angle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      S.angle = btn.dataset.scAngle;
      persistState();
      syncStatus();
      showToast(`角度单位已切换为 ${btn.textContent}`);
    });
  });

  drawerEl.querySelectorAll('[data-sc-fmt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      S.displayMode = btn.dataset.scFmt === 'decimal';
      persistState();
      renderResult();
      syncStatus();
    });
  });

  el('menuMask').addEventListener('click', (e) => {
    if (e.target === el('menuMask')) closeMenu();
  });

  drawerEl.addEventListener('click', (e) => {
    const actBtn = e.target.closest('[data-sc-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.scAct;
    if (act === 'close') close();
    else if (act === 'expand') toggleExpand();
    else if (act === 'cycleAngle') cycleAngle();
    else if (act === 'toggleSD') toggleSD();
    else if (act === 'menuClose') closeMenu();
    else if (act === 'copyResult') {
      const raw = el('lcdResult').getAttribute('data-raw') || '';
      if (!raw) {
        showToast('暂无结果可复制');
        return;
      }
      navigator.clipboard?.writeText(raw).then(
        () => showToast('已复制结果：' + raw),
        () => showToast('复制失败，请手动选中')
      );
    } else if (act === 'latexCalc') runLatexCalc();
    else if (act === 'latexToCalc') sendLatexToCalc();
    else if (act === 'histClear') {
      S.hist = [];
      persistState();
      renderHist();
    } else if (act === 'varsClear') {
      S.vars = {};
      persistState();
      renderVar();
      syncStatus();
      showToast('已清空全部变量');
    } else if (act === 'eqSolve') solveEq();
    else if (act === 'statGo') runStats();
    else if (act === 'statClear') {
      el('statData').value = '';
      el('statOut').innerHTML = '';
    } else if (act === 'ftGo') runTable();
    else if (act === 'cvGo') runConv();
  });

  el('eqType').addEventListener('change', buildEqCoefs);
  el('constSearch').addEventListener('input', (e) => renderConsts(e.target.value));
  el('latexInput').addEventListener('input', updateLatexPreview);
  el('latexSamples').querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => {
      el('latexInput').value = b.dataset.latex || '';
      updateLatexPreview();
      runLatexCalc();
    });
  });
  drawerEl.querySelectorAll('[data-sc-base]').forEach((inp) => {
    inp.addEventListener('input', () => syncBases(inp));
  });

  document.addEventListener('keydown', onKeyDown);

  function open() {
    if (S.open) return;
    S.open = true;
    scrimEl.classList.add('isOpen');
    scrimEl.setAttribute('aria-hidden', 'false');
    drawerEl.classList.add('isOpen');
    drawerEl.setAttribute('aria-hidden', 'false');
    syncLayout();
    syncStatus();
    drawerEl.focus({ preventScroll: true });
    openChangeCb(true);
  }

  function close() {
    if (!S.open) return;
    S.open = false;
    closeMenu();
    scrimEl.classList.remove('isOpen');
    scrimEl.setAttribute('aria-hidden', 'true');
    drawerEl.classList.remove('isOpen');
    drawerEl.setAttribute('aria-hidden', 'true');
    openChangeCb(false);
  }

  function toggle() {
    if (S.open) close();
    else open();
  }

  function destroy() {
    document.removeEventListener('keydown', onKeyDown);
    scrimEl.remove();
    drawerEl.remove();
    singleton = null;
  }

  singleton = {
    open,
    close,
    toggle,
    isOpen: () => S.open,
    sendLatex: (tex) => {
      open();
      el('latexInput').value = String(tex || '');
      updateLatexPreview();
      sendLatexToCalc(tex);
    },
    destroy,
    _setOnOpenChange: (fn) => { openChangeCb = fn; },
    _setOnNotify: (fn) => { notifyCb = fn; }
  };

  return singleton;
}
