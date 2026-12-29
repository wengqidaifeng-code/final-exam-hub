/**
 * Ground-truth Probability Motif Registry (P0 #6 Fix).
 *
 * - Single source of truth for motif IDs, titles, topic tags, precise matching rules,
 *   verified variant generator keys, and confusion comparisons.
 * - Strictly separates official past papers (6 papers across 5 academic years: 2021-2026)
 *   from supplementary textbook exercises (EX5).
 * - Never labels a motif "年年必考" unless it genuinely appears across all 5 academic years.
 */

export const PROBABILITY_MOTIFS = [
  {
    id: 'bayes',
    order: 1,
    code: '母题 1',
    title: '全概率公式与贝叶斯公式',
    topicTag: '全概率与贝叶斯',
    variantKey: 'bayes',
    formula: '$P(B)=\\sum P(A_i)P(B\\mid A_i)$，$P(A_k\\mid B)=\\frac{P(A_k)P(B\\mid A_k)}{P(B)}$',
    stepChecklist: '① 规范设完备事件组 $A_i$ 与结果事件 $B$ → ② 写出先验概率与条件概率 → ③ 全概率公式求分母 $P(B)$ → ④ 贝叶斯公式求后验概率',
    confuseNote: '注意区分“已知原因求结果（正向条件概率/全概率）”与“已知结果反推原因（贝叶斯后验概率）”。',
    match: (q) => /全概率|贝叶斯|阳性预测|后验/.test(`${q.q || ''} ${q.key || ''} ${q.ans || ''}`)
  },
  {
    id: 'density-const',
    order: 2,
    code: '母题 2',
    title: '一维分布律 / 概率密度规范性与分段分布函数',
    topicTag: '一维分布与定常数',
    variantKey: 'density-const',
    formula: '$\\int_{-\\infty}^{+\\infty} f(x)\\,\\mathrm{d}x=1$，$F(x)=\\int_{-\\infty}^{x}f(t)\\,\\mathrm{d}t$，$\\sum p_k=1$',
    stepChecklist: '① 由规范性（求和=1 或全区间积分=1）定未知常数 → ② 分段累加/积分写 $F(x)$（别漏前面完整区间！）→ ③ 检查端点连续与 $F(+\\infty)=1$',
    confuseNote: '分段积分求 $F(x)$ 时最常丢分：第二段忘记加上第一段的完整积分值。',
    match: (q) =>
      q.ch === 1 &&
      /规范性|归一性|分布函数|概率密度|分布律|定常数|定未知参数|定\s*[aAcCkK]/.test(`${q.q || ''} ${q.key || ''}`)
  },
  {
    id: 'func-dist',
    order: 3,
    code: '母题 3',
    title: '随机变量函数分布（Y=g(X)、独立线性组合、max/min）',
    topicTag: '随机变量函数分布',
    variantKey: 'func-dist',
    formula: '$F_Y(y)=P(g(X)\\le y)$，$f_Y(y)=F_Y\'(y)$；独立正态线性组合仍服从正态分布',
    stepChecklist: '① 先确定 $Y$ 的有效取值范围 → ② 用分布函数法 $F_Y(y)=P(g(X)\\le y)$ 转化为 $X$ 的不等式 → ③ 求导得密度函数并写清分段',
    confuseNote: '非单调函数（如 $Y=X^2+1$）切忌盲套单调反函数公式，务必用分布函数法分正负两支合并！',
    match: (q) =>
      /函数.*分布|分布函数法|Y\s*=|Z\s*=|最大值分布|\\max|\\min|独立正态.*线性组合|线性组合的分布|单调线性变换/.test(
        `${q.q || ''} ${q.key || ''}`
      )
  },
  {
    id: '2d-uniform',
    order: 4,
    code: '母题 4',
    title: '二维联合分布、边缘分布与独立性判定',
    topicTag: '二维联合与边缘分布',
    variantKey: '2d-uniform',
    formula: '$f_X(x)=\\int_{-\\infty}^{+\\infty}f(x,y)\\,\\mathrm{d}y$，独立 $\\Leftrightarrow f(x,y)=f_X(x)f_Y(y)$',
    stepChecklist: '① 先画区域 $D$ 草图定积分上下限 → ② 二重积分=1（或面积倒数）定常数 → ③ 积掉另一变量得边缘密度 → ④ 核对乘积与定义域是否可分离',
    confuseNote: '非矩形区域（三角形/抛物线/圆域）上的二维均匀分布，其边缘分布通常不再是均匀分布，且 $X,Y$ 不独立！',
    match: (q) =>
      q.ch === 2 &&
      /联合|边缘|二维|独立.*密度|区域|三角形|抛物线|圆域/.test(`${q.q || ''} ${q.key || ''}`)
  },
  {
    id: 'moments',
    order: 5,
    code: '母题 5',
    title: '数字特征（期望、方差、二阶矩与线性组合）',
    topicTag: '数字特征与常见分布',
    variantKey: 'binomial',
    formula: '$D(X)=E(X^2)-[E(X)]^2$，$E(aX+bY)=aE(X)+bE(Y)$，独立时 $D(aX+bY)=a^2D(X)+b^2D(Y)$',
    stepChecklist: '① 熟背六大分布 $E(X),D(X)$ → ② 遇 $E(X^2)$ 优先套 $D(X)+[E(X)]^2$ → ③ 期望线性无需独立，方差拆解平方系数需独立',
    confuseNote: '常错点：$D(2X-3Y+1)=4D(X)+9D(Y)$，减号平方变加号，常数项方差为 0！',
    match: (q) =>
      q.ch === 3 ||
      /数学期望|方差|协方差|相关系数|E\(X|D\(X|二阶.*矩|报童/.test(`${q.q || ''} ${q.key || ''}`)
  },
  {
    id: 'poisson-common',
    order: 6,
    code: '母题 6',
    title: '泊松 / 指数 / 正态常见分布参数反求与尾概率',
    topicTag: '常见分布参数反求',
    variantKey: 'poisson',
    formula: '$X\\sim P(\\lambda): E(X)=D(X)=\\lambda$；$X\\sim E(\\lambda): P(X>x)=e^{-\\lambda x}$；$X\\sim N(\\mu,\\sigma^2)$ 标准化查 $\\Phi(x)$',
    stepChecklist: '① 识别分布类型与参数含义（指数分布注意 $\\lambda$ 还是 $1/\\lambda$）→ ② 用相邻项比值/尾概率/对称性解参数 → ③ 代入求目标概率',
    confuseNote: '正态分布 $N(\\mu,\\sigma^2)$ 第二参数是方差 $\\sigma^2$，标准化分母是标准差 $\\sigma$！',
    match: (q) =>
      /泊松分布|P\(\\lambda\)|指数分布|E\(\\lambda\)|正态分布.*反求|标准正态|尾概率/.test(`${q.q || ''} ${q.key || ''}`)
  },
  {
    id: 'clt',
    order: 7,
    code: '母题 7',
    title: '中心极限定理与大数定律近似计算',
    topicTag: '中心极限定理近似',
    variantKey: 'clt',
    formula: '$\\frac{\\sum_{i=1}^n X_i - n\\mu}{\\sqrt{n}\\sigma}\\approx N(0,1)$，$\\frac{X-np}{\\sqrt{np(1-p)}}\\approx N(0,1)$',
    stepChecklist: '① 辨认是 i.i.d. 和（列维-林德伯格）还是二项次数（棣莫弗-拉普拉斯）→ ② 写出标准化分母 $\\sqrt{n}\\sigma$（别漏根号！）→ ③ 查 $\\Phi(x)$ 得近似概率',
    confuseNote: '区分“独立同分布之和的近似”与“泊松近似二项分布（$n$ 大 $p$ 极小、$np$ 适中）”。',
    match: (q) =>
      q.ch === 4 || /中心极限定理|切比雪夫|棣莫弗|德莫弗|列维-林德伯格|大数定律/.test(`${q.q || ''} ${q.key || ''}`)
  }
];

export function isOfficialPastPaper(paper) {
  return typeof paper === 'string' && /^\d{4}-\d{4}-[AB]$/.test(paper);
}

export function isHomeworkPaper(paper) {
  return typeof paper === 'string' && /^HW\d+$/i.test(paper);
}

export function getAcademicYear(paper) {
  if (!isOfficialPastPaper(paper)) return null;
  return paper.slice(0, 9); // e.g. '2023-2024'
}

export function analyzeProbabilityMotifs(questions = []) {
  const nonHwQuestions = questions.filter((q) => !isHomeworkPaper(q.paper));
  const officialPapers = [...new Set(nonHwQuestions.map((q) => q.paper).filter(isOfficialPastPaper))].sort().reverse();
  const academicYears = [...new Set(officialPapers.map(getAcademicYear).filter(Boolean))].sort().reverse();
  const supplementaryPapers = [...new Set(nonHwQuestions.map((q) => q.paper).filter((p) => p && !isOfficialPastPaper(p)))];
  const homeworkPapers = [...new Set(questions.map((q) => q.paper).filter(isHomeworkPaper))].sort();

  const motifs = PROBABILITY_MOTIFS.map((m) => {
    const matched = nonHwQuestions.filter((q) => (Array.isArray(q.motifIds) ? q.motifIds.includes(m.id) : m.match(q)));
    const officialItems = matched.filter((q) => isOfficialPastPaper(q.paper));
    const supplementaryItems = matched.filter((q) => !isOfficialPastPaper(q.paper));

    const papersHit = [...new Set(officialItems.map((q) => q.paper))].sort().reverse();
    const yearsHit = [...new Set(papersHit.map(getAcademicYear).filter(Boolean))].sort().reverse();

    const byPaper = {};
    for (const q of officialItems) {
      if (!byPaper[q.paper]) byPaper[q.paper] = [];
      byPaper[q.paper].push(q);
    }

    // Truthful frequency badge derived ONLY from verified academic year & paper coverage
    let frequencyLabel = '选考专题';
    if (academicYears.length > 0 && yearsHit.length === academicYears.length && papersHit.length === officialPapers.length) {
      frequencyLabel = '近 5 学年 6 套卷全覆盖';
    } else if (academicYears.length > 0 && yearsHit.length === academicYears.length) {
      frequencyLabel = `近 ${academicYears.length} 学年均有考查`;
    } else if (papersHit.length >= Math.ceil(officialPapers.length * 0.65)) {
      frequencyLabel = '高频常考';
    } else if (papersHit.length >= 2) {
      frequencyLabel = '阶段常考';
    }

    return {
      ...m,
      items: matched,
      officialItems,
      supplementaryItems,
      papersHit,
      yearsHit,
      byPaper,
      paperCount: papersHit.length,
      yearCount: yearsHit.length,
      totalOfficialPapers: officialPapers.length,
      totalAcademicYears: academicYears.length,
      frequencyLabel
    };
  });

  return {
    officialPapers,
    academicYears,
    supplementaryPapers,
    homeworkPapers,
    motifs
  };
}
