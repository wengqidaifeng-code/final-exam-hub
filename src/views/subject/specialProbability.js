import { esc, renderRich } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { openVariantModal } from '../variantModal.js';

const MOTIFS = [
  {
    id: 'bayes',
    title: '母题 1 · 古典概型、全概率与贝叶斯公式',
    badge: '第1章核心',
    variantKey: 'bayes',
    formula: '$P(B)=\\sum P(A_i)P(B\\mid A_i)$，$P(A_k\\mid B)=\\frac{P(A_k)P(B\\mid A_k)}{P(B)}$',
    stepChecklist: '① 规范设完备事件组 $A_i$ 与结果事件 $B$ → ② 写清条件概率 → ③ 全概率求分母 → ④ 贝叶斯求后验',
    match: (q) => q.ch === 0
  },
  {
    id: 'dist1d',
    title: '母题 2 · 一维分布函数、概率密度定常数与常见分布',
    badge: '第2章必考',
    variantKey: 'density-const',
    formula: '$\\int_{-\\infty}^{+\\infty} f(x)\\,\\mathrm{d}x=1$，$F(x)=\\int_{-\\infty}^{x}f(t)\\,\\mathrm{d}t$',
    stepChecklist: '① 由规范性积分=1 定常数 → ② 分段写清分布函数 $F(x)$ → ③ 注意积分上下限与端点',
    match: (q) => q.ch === 1 && !/函数.*分布|Y\s*=/.test(q.q)
  },
  {
    id: 'func-dist',
    title: '母题 3 · 随机变量函数分布（Y=g(X)、Z=X+Y、max/min）',
    badge: '高频拉分',
    variantKey: 'poisson',
    formula: '$F_Y(y)=P(g(X)\\le y)$，$f_Z(z)=\\int_{-\\infty}^{+\\infty}f(x,z-x)\\,\\mathrm{d}x$',
    stepChecklist: '① 先求分布函数 $F_Y(y)$ 或 $F_Z(z)$ → ② 确定取值范围 → ③ 求导得密度函数并写清分段',
    match: (q) => /函数.*分布|Z\s*=|Y\s*=|\\max|\\min|卷积/.test(`${q.q} ${q.key || ''}`)
  },
  {
    id: 'dist2d',
    title: '母题 4 · 二维联合密度、边缘分布与独立性判定',
    badge: '压轴必考',
    variantKey: '2d-uniform',
    formula: '$f_X(x)=\\int_{-\\infty}^{+\\infty}f(x,y)\\,\\mathrm{d}y$，独立 $\\Leftrightarrow f(x,y)=f_X(x)f_Y(y)$',
    stepChecklist: '① 画出区域 $D$ 草图定积分上下限 → ② 二重积分=1 定常数 → ③ 积掉另一变量得边缘 → ④ 验证乘积与定义域',
    match: (q) => q.ch === 2
  },
  {
    id: 'moments',
    title: '母题 5 · 数字特征（期望、方差、协方差与相关系数）',
    badge: '年年必考',
    variantKey: 'binomial',
    formula: '$D(X)=E(X^2)-[E(X)]^2$，$\\operatorname{Cov}(X,Y)=E(XY)-E(X)E(Y)$，$\\rho=\\frac{\\operatorname{Cov}}{\\sqrt{D(X)D(Y)}}$',
    stepChecklist: '① 熟套六大分布 $E/D$ 公式 → ② 善用 $E(aX+bY)$ 线性拆解 → ③ 二维正态下不相关才等价于独立',
    match: (q) => q.ch === 3
  },
  {
    id: 'clt',
    title: '母题 6 · 切比雪夫不等式与中心极限定理近似',
    badge: '大题压轴',
    variantKey: 'clt',
    formula: '$\\frac{\\sum_{i=1}^n X_i - n\\mu}{\\sqrt{n}\\sigma}\\approx N(0,1)$',
    stepChecklist: '① 明确单个变量的 $\\mu,\\sigma^2$ → ② 写出总和标准化表达式（分母 $\\sqrt{n}\\sigma$ 别漏根号！）→ ③ 查 $\\Phi(x)$',
    match: (q) => q.ch === 4
  }
];

/**
 * Phase D · Probability 6-Year Past Paper Motif Clustering + Parametric Numeric Drills
 */
export function renderProbabilitySpecialView(ctx) {
  const { root, meta, Q, ids, done, mastered, wrong, bar, view, start, onNotify } = ctx;
  const pastPapers = [...new Set(Q.map((q) => q.paper).filter((p) => p && p.startsWith('20')))];

  const groups = MOTIFS.map((m) => {
    const items = Q.filter(m.match);
    const calcItems = items.filter(isSubjective);
    const papersHit = new Set(items.map((q) => q.paper).filter((p) => p && p.startsWith('20')));
    return {
      ...m,
      items,
      calcItems,
      doneCnt: items.filter(done).length,
      masteredCnt: items.filter(mastered).length,
      wrongCnt: items.filter(wrong).length,
      paperCount: papersHit.size
    };
  });

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">2021–2026 六套历年真题考频母题聚类</span>
          <h1>概率论 · 6 年高频母题图谱 & 换数快算</h1>
          <p>已自动将 <b>${Q.length}</b> 道历年真题按 <b>6 大高频压轴母题</b> 归类，一眼看清哪些套路近 6 年年年必考，配合「🎲 换数快算」练熟计算手感</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnProbCheat">📐 正态表 & 六大分布速查</button>
      </div>
    </div>

    <div class="grid">
      ${groups
        .map(
          (g) => `
          <section class="motifCard">
            <div class="between">
              <div class="row">
                <span class="pill gold">${esc(g.badge)}</span>
                <span class="pill blue">近 ${pastPapers.length} 套卷出现 ${g.paperCount} 套</span>
                ${g.wrongCnt ? `<span class="pill warn">待巩固 ${g.wrongCnt}</span>` : ''}
              </div>
              <small>共 ${g.items.length} 题（大题 ${g.calcItems.length}）</small>
            </div>
            <h2 style="margin:8px 0 4px">${esc(g.title)}</h2>
            <div class="motifFormula">${renderRich(g.formula)}</div>
            <div class="videoTipText">✅ <b>按步拿分清单：</b>${renderRich(g.stepChecklist)}</div>
            ${bar(g.masteredCnt, g.items.length)}
            <div class="row" style="margin-top:8px">
              <button type="button" class="primary miniBtn" data-motif-all="${esc(g.id)}" ${!g.items.length ? 'disabled' : ''}>专攻本母题 (${
                g.items.length
              })</button>
              <button type="button" class="miniBtn" data-motif-calc="${esc(g.id)}" ${!g.calcItems.length ? 'disabled' : ''}>只攻大题 (${
                g.calcItems.length
              })</button>
              <button type="button" class="miniBtn" data-prob-var="${esc(g.variantKey)}">🎲 换数快算</button>
            </div>
          </section>`
        )
        .join('')}
    </div>
  `);

  root.querySelector('#btnProbCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelectorAll('[data-motif-all]').forEach((b) => {
    const g = groups.find((x) => x.id === b.dataset.motifAll);
    b.addEventListener('click', () => g && start(ids(g.items)));
  });
  root.querySelectorAll('[data-motif-calc]').forEach((b) => {
    const g = groups.find((x) => x.id === b.dataset.motifCalc);
    b.addEventListener('click', () => g && start(ids(g.calcItems)));
  });
  root.querySelectorAll('[data-prob-var]').forEach((b) => {
    b.addEventListener('click', () => {
      openVariantModal({ subjectId: meta.id, variantKey: b.dataset.probVar, onNotify });
    });
  });
}
