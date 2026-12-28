import { esc, renderRich } from '../../core/render.js';
import { openVariantModal } from '../variantModal.js';

/**
 * Specialized Workbench for 概率论与数理统计（48学时）— 光电信息科学与工程
 * Covers:
 *   1. 48h Syllabus & Exam Boundary Navigator (Ch1-4 Prob + Ch6-8 Stat, excluding Ch5 & 2-pop)
 *   2. Interactive Statistical Method Blind Drill (U / T / χ² / F & 1-sided vs 2-sided)
 *   3. 9 Parametric Variant Drills (6 Prob + 3 Statistics: MLE / t-CI / Hypothesis Test)
 */

const STAT_BLIND_DRILLS = [
  {
    id: 'sb1',
    stem: '正态总体 $X\\sim N(\\mu,\\sigma^2)$ 中 $\\sigma=2$ 【已知】，随机抽 $n=9$ 袋称重，检验均值是否仍等于 $500\\text{ g}$（$\\alpha=0.05$）。应选什么检验统计量与拒绝域？',
    options: [
      '双侧 $U$ 检验：$U=\\frac{\\bar{X}-\\mu_0}{\\sigma/\\sqrt{n}}$，$|U|\\ge u_{0.025}=1.96$',
      '双侧 $T$ 检验：$T=\\frac{\\bar{X}-\\mu_0}{S/\\sqrt{n}}$，$|T|\\ge t_{0.025}(8)$',
      '右侧 $U$ 检验：$U\\ge u_{0.05}=1.645$',
      '双侧 $\\chi^2$ 检验：自由度 $n-1=8$'
    ],
    ans: 0,
    why: '总体标准差 $\\sigma$ 已知且问“是否仍等于”（无方向性），选用双侧 $U$ 检验，查双侧临界值 $u_{\\alpha/2}=u_{0.025}=1.96$。'
  },
  {
    id: 'sb2',
    stem: '从正态总体抽 $n=7$ 个样本测得 $\\bar{x}=125,\\;s=2.71$（$\\sigma^2$ 【未知】），检验 $H_0:\\mu=124$ vs $H_1:\\mu\\ne 124$（$\\alpha=0.10$）。临界值应查哪一个？',
    options: [
      '$t_{0.05}(6)$',
      '$t_{0.10}(6)$',
      '$t_{0.05}(7)$',
      '$u_{0.05}$'
    ],
    ans: 0,
    why: '方差未知用 $T$ 检验，自由度为 $n-1=6$（绝不是 $7$！）；双侧检验查 $\\alpha/2=0.05$，即 $t_{0.05}(6)$。'
  },
  {
    id: 'sb3',
    stem: '原木中抽 $n=100$ 根，测得 $\\bar{x}=11.2,\\;s=2.6$，问能否认为平均直径【不低于】$12\\text{ cm}$（$\\alpha=0.05$）？正确假设与拒绝域是：',
    options: [
      '$H_0:\\mu\\ge 12,\\;H_1:\\mu<12$，左侧拒绝域 $T\\le -t_{0.05}(99)\\approx -1.645$',
      '$H_0:\\mu=12,\\;H_1:\\mu\\ne 12$，双侧拒绝域 $|T|\\ge 1.96$',
      '$H_0:\\mu\\le 12,\\;H_1:\\mu>12$，右侧拒绝域 $T\\ge 1.645$',
      '$H_0:\\mu\\ge 12,\\;H_1:\\mu<12$，左侧拒绝域 $T\\le -1.96$'
    ],
    ans: 0,
    why: '“不低于 12”含等号放进 $H_0:\\mu\\ge 12$，备择 $H_1:\\mu<12$ 为左侧检验，查单侧 $\\alpha=0.05$ 分位数 $-t_{0.05}(99)\\approx -1.645$。'
  },
  {
    id: 'sb4',
    stem: '正态总体 $X\\sim N(\\mu,\\sigma^2)$ 中【均值 $\\mu$ 已知】，求方差 $\\sigma^2$ 的 $1-\\alpha$ 置信区间，应使用哪个枢轴量？',
    options: [
      '$\\dfrac{\\sum_{i=1}^n(X_i-\\mu)^2}{\\sigma^2}\\sim\\chi^2(n)$（自由度 $n$）',
      '$\\dfrac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$（自由度 $n-1$）',
      '$\\dfrac{\\bar{X}-\\mu}{S/\\sqrt{n}}\\sim t(n-1)$',
      '$\\dfrac{S_1^2/\\sigma_1^2}{S_2^2/\\sigma_2^2}\\sim F(n_1-1,n_2-1)$'
    ],
    ans: 0,
    why: '当 $\\mu$ 已知时直接用 $(X_i-\\mu)^2$，没有用 $\\bar{X}$ 替代 $\\mu$，不损失自由度，服从 $\\chi^2(n)$；仅当 $\\mu$ 未知时才用 $\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$。'
  },
  {
    id: 'sb5',
    stem: '设 $X_1,X_2,X_3,X_4$ 来自 $N(1,\\sigma^2)$，统计量 $\\dfrac{X_1-X_2}{|X_3+X_4-2|}$ 服从什么分布？（2022–2023 48学时原题）',
    options: ['$t(1)$', '$N(0,1)$', '$\\chi^2(1)$', '$F(1,1)$'],
    ans: 0,
    why: '分子 $X_1-X_2\\sim N(0,2\\sigma^2)$ 与分母 $X_3+X_4-2\\sim N(0,2\\sigma^2)$ 独立且同方差，同除以 $\\sqrt{2}\\sigma$ 后化为 $\\frac{U}{|W|}=\\frac{U}{\\sqrt{W^2/1}}\\sim t(1)$。'
  },
  {
    id: 'sb6',
    stem: '总体 $X\\sim N(\\mu,\\sigma^2)$ 未知方差，比较三个线性估计量 $\\hat{\\mu}_1,\\hat{\\mu}_2,\\hat{\\mu}_3$ 哪个更有效，第一步必须先做什么？',
    options: [
      '先验证无偏性 $E(\\hat{\\mu}_k)=\\mu$（即系数之和是否为 $1$），淘汰有偏估计后再比方差',
      '直接比较三者方差大小，方差最小者必最有效',
      '先求极大似然估计，再代入样本均值',
      '直接选系数个数最多的那个估计量'
    ],
    ans: 0,
    why: '有效性仅在「无偏估计量」之间比较！有偏估计（如系数和 $\\ne 1$）即使方差很小也不能评为有效估计。'
  }
];

const VARIANT_CARDS = [
  { key: 'mle-param', tag: '第7章 · 必考大题', title: '矩估计 & 最大似然估计（MLE）', desc: '模拟 22–23 计算4 / 习题7，随机生成 $\\lambda$ 与样本均值反求估计值' },
  { key: 'ci-mean-t', tag: '第7章 · 必考大题', title: '正态方差未知均值 $t$ 置信区间', desc: '模拟 22–23 综合2 / 习题7.9，换数训练自由度 $n-1$ 与半宽计算' },
  { key: 'hyp-test-t', tag: '第8章 · 压轴必考', title: '单正态总体 $T$ 假设检验决策', desc: '模拟 18–19 解答7 / 22–23 综合2，随机换数算 $|t|$ 并判别拒绝/接受' },
  { key: 'bayes', tag: '第1章 · 必考大题', title: '全概率 + 贝叶斯公式', desc: '多厂次品/正品后验概率改数重算' },
  { key: 'piecewise-pdf', tag: '第2章 · 高频计算', title: '分段密度定常数与分布函数', desc: '规范性求 $c$ 与区间概率积分' },
  { key: 'func-dist', tag: '第2章 · 高频计算', title: '线性随机变量函数密度 $Y=aX+b$', desc: '反函数法求新密度与区间边界' },
  { key: 'joint-uniform', tag: '第3章 · 高频计算', title: '二维区域均匀分布密度与边缘', desc: '三角形/矩形支撑域面积求常数与边缘' },
  { key: 'exp-var', tag: '第4章 · 高频填空', title: '随机变量期望与方差快算', desc: '$D(aX+bY)$ 与 $E(X^2)=D(X)+E(X)^2$' },
  { key: 'poisson-param', tag: '第4章 · 经典技巧', title: '泊松分布相邻概率比求参数', desc: '利用 $P(X=k)=P(X=k-1)$ 秒求 $\\lambda$ 与 $E(X^2)$' }
];

export function renderProbStatSpecialView(ctx) {
  const { root, meta, Q, done, getDb, save, start, beginExamTemplate, view, onNotify } = ctx;
  const db = getDb();
  const sState = {
    blindIdx: 0,
    blindPick: null,
    blindDone: 0,
    blindRight: 0
  };

  const countByPaper = (pid) => Q.filter((x) => x.paper === pid);
  const doneCount = (list) => list.filter((x) => done(x)).length;

  function render() {
    const p2223 = countByPaper('2022-2023-48h-A');
    const p1819 = countByPaper('2018-2019-48h-A');
    const ex6 = countByPaper('EX6');
    const ex7 = countByPaper('EX7');
    const ex8 = countByPaper('EX8');
    const statAll = Q.filter((x) => x.ch >= 4);
    const probAll = Q.filter((x) => x.ch <= 3);

    const drill = STAT_BLIND_DRILLS[sState.blindIdx];

    view(`
      <section class="specialHeroCard">
        <div class="between" style="flex-wrap:wrap;gap:10px">
          <div>
            <span class="pill gold">光电信息科学与工程 · 48学时专属工作台</span>
            <h2 style="margin:6px 0 4px">概率论与数理统计 · 冲刺导航与数理统计盲测</h2>
            <p class="muted" style="margin:0">
              精准对齐 48 学时考纲（第 1–4 章概率论 + 第 6–8 章数理统计），已剔除超纲的第 5 章及双正态/非正态题。
            </p>
          </div>
          <div class="row">
            <button type="button" class="primary" id="btnPsExam2223">📝 22-23 48学时模考</button>
            <button type="button" id="btnPsExam1819">📝 18-19 48学时模考</button>
            <button type="button" id="btnPsExamStat">⚡ 第6–8章专项卷</button>
          </div>
        </div>
        <div class="statStrip" style="margin-top:12px">
          <div class="statBox"><b>${doneCount(statAll)} / ${statAll.length}</b><span>第 6–8 章数理统计</span></div>
          <div class="statBox"><b>${doneCount(p2223)} / ${p2223.length}</b><span>22-23 48学时原卷</span></div>
          <div class="statBox"><b>${doneCount(p1819)} / ${p1819.length}</b><span>18-19 48学时原卷</span></div>
          <div class="statBox"><b>${doneCount(probAll)} / ${probAll.length}</b><span>第 1–4 章概率真题</span></div>
        </div>
      </section>

      <section>
        <h3>① 48 学时核心题源直达（按原卷与课后习题突破）</h3>
        <div class="grid2" style="gap:10px">
          <div class="cardMini">
            <div class="between"><b>2022-2023-1（48学时）A卷</b><span class="pill">${doneCount(p2223)}/${p2223.length}</span></div>
            <p class="muted" style="font-size:.86rem;margin:6px 0">${renderRich('含抽样分布 $t(1)$、$E(S^2)$、$\\lambda^2xe^{-\\lambda x}$ 矩/MLE、土地面积 90% 置信区间 + $T$ 检验与单双侧简答。')}</p>
            <button type="button" class="miniBtn primary" data-ps-paper="2022-2023-48h-A">逐题精刷 (18题)</button>
          </div>
          <div class="cardMini">
            <div class="between"><b>2018-2019 概率统计 A卷</b><span class="pill">${doneCount(p1819)}/${p1819.length}</span></div>
            <p class="muted" style="font-size:.86rem;margin:6px 0">${renderRich('含 $N(\\mu,4)$ 置信区间、$\\chi^2(n)$、$U(1,\\theta)$ 矩估计、$B(N,p)$ MLE 与污水浓度 $T$ 检验（已附勘误）。')}</p>
            <button type="button" class="miniBtn primary" data-ps-paper="2018-2019-48h-A">逐题精刷 (19题)</button>
          </div>
          <div class="cardMini">
            <div class="between"><b>第 6 章课后习题 · 样本与抽样分布</b><span class="pill">${doneCount(ex6)}/${ex6.length}</span></div>
            <p class="muted" style="font-size:.86rem;margin:6px 0">${renderRich('样本方差、三大分布分位数、$\\chi^2(1)/F(1,n-1)$ 构造、$E(T)=0$ 证明与样本量反求。')}</p>
            <button type="button" class="miniBtn" data-ps-paper="EX6">刷习题 6 (7题)</button>
          </div>
          <div class="cardMini">
            <div class="between"><b>第 7 章课后习题 · 参数估计（1–13 题）</b><span class="pill">${doneCount(ex7)}/${ex7.length}</span></div>
            <p class="muted" style="font-size:.86rem;margin:6px 0">${renderRich('指数/几何/二项/$\\theta x^{\\theta-1}$ 点估计、无偏与有效性、单正态均值/方差置信区间与样本量反求。')}</p>
            <button type="button" class="miniBtn" data-ps-paper="EX7">刷习题 7 (13题)</button>
          </div>
          <div class="cardMini">
            <div class="between"><b>第 8 章课后习题 · 假设检验（1–8 题）</b><span class="pill">${doneCount(ex8)}/${ex8.length}</span></div>
            <p class="muted" style="font-size:.86rem;margin:6px 0">${renderRich('全覆盖单正态均值 $U/T$ 双侧与单侧检验、均值已知/未知方差 $\\chi^2$ 检验与大样本次品率检验。')}</p>
            <button type="button" class="miniBtn" data-ps-paper="EX8">刷习题 8 (8题)</button>
          </div>
          <div class="cardMini">
            <div class="between"><b>第 6–8 章全部数理统计合集</b><span class="pill">${doneCount(statAll)}/${statAll.length}</span></div>
            <p class="muted" style="font-size:.86rem;margin:6px 0">一键串联两套 48 学时原卷中的统计题 + 习题 6–8，集中攻克 35–42 分高分板块。</p>
            <button type="button" class="miniBtn primary" id="btnPsStatAll">专攻全部数理统计 (${statAll.length}题)</button>
          </div>
        </div>
      </section>

      <section>
        <div class="between" style="flex-wrap:wrap;gap:8px">
          <div>
            <h3 style="margin:0">${renderRich('② 数理统计方法速判盲测（$U / T / \\chi^2 / F$ 与单双侧拒绝域）')}</h3>
            <p class="muted" style="margin:4px 0 0;font-size:.86rem">${renderRich('不看章节标签，30 秒内判定用哪种统计量、自由度是 $n$ 还是 $n-1$、查 $\\alpha$ 还是 $\\alpha/2$。')}</p>
          </div>
          <span class="pill">第 ${sState.blindIdx + 1} / ${STAT_BLIND_DRILLS.length} 题 · 本轮正确 ${sState.blindRight}/${sState.blindDone}</span>
        </div>
        <div class="cardMini" style="margin-top:10px">
          <div class="txt" style="margin-bottom:10px;font-weight:600">${renderRich(drill.stem)}</div>
          <div class="optList">
            ${drill.options
              .map((opt, idx) => {
                let cls = 'opt';
                if (sState.blindPick != null) {
                  if (idx === drill.ans) cls += ' ok';
                  else if (idx === sState.blindPick) cls += ' bad';
                }
                return `<button type="button" class="${cls}" data-blind-opt="${idx}" ${
                  sState.blindPick != null ? 'disabled' : ''
                }><span>${String.fromCharCode(65 + idx)}.</span> <span>${renderRich(opt)}</span></button>`;
              })
              .join('')}
          </div>
          ${
            sState.blindPick != null
              ? `<div class="explain" style="margin-top:10px">
                  <b>${sState.blindPick === drill.ans ? '✅ 判定精准！' : '❌ 易错提醒：'}</b>
                  ${renderRich(drill.why)}
                </div>
                <div class="row" style="margin-top:10px">
                  <button type="button" class="primary" id="btnBlindNext">${
                    sState.blindIdx + 1 < STAT_BLIND_DRILLS.length ? '下一道盲测 →' : '重新开始盲测'
                  }</button>
                </div>`
              : ''
          }
        </div>
      </section>

      <section>
        <h3>③ 改数变式重算训练（概率 6 大母题 + 数理统计 3 大压轴母题）</h3>
        <p class="muted" style="font-size:.86rem;margin-top:0">每次打开自动更换参数，独立填空核对，变式成绩独立记入学习记录。</p>
        <div class="grid3" style="gap:10px">
          ${VARIANT_CARDS.map(
            (v) => `
            <div class="cardMini">
              <span class="pill">${esc(v.tag)}</span>
              <div style="font-weight:700;margin:6px 0 4px">${renderRich(v.title)}</div>
              <p class="muted" style="font-size:.83rem;margin:0 0 8px">${renderRich(v.desc)}</p>
              <button type="button" class="miniBtn" data-ps-variant="${esc(v.key)}">🎲 换数训练</button>
            </div>
          `
          ).join('')}
        </div>
      </section>
    `);

    root.querySelector('#btnPsExam2223')?.addEventListener('click', () => beginExamTemplate('ps-paper-2223-48h'));
    root.querySelector('#btnPsExam1819')?.addEventListener('click', () => beginExamTemplate('ps-paper-1819-48h'));
    root.querySelector('#btnPsExamStat')?.addEventListener('click', () => beginExamTemplate('ps-stat-sprint'));

    root.querySelectorAll('[data-ps-paper]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.psPaper;
        const list = countByPaper(pid);
        start(list.map((x) => x.id), 0, { mode: 'practice', taskTitle: `${meta.shortName} · ${pid}` });
      });
    });

    root.querySelector('#btnPsStatAll')?.addEventListener('click', () => {
      start(statAll.map((x) => x.id), 0, { mode: 'practice', taskTitle: '第 6–8 章数理统计全集' });
    });

    root.querySelectorAll('[data-blind-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pick = Number(btn.dataset.blindOpt);
        sState.blindPick = pick;
        sState.blindDone += 1;
        if (pick === drill.ans) sState.blindRight += 1;
        render();
      });
    });

    root.querySelector('#btnBlindNext')?.addEventListener('click', () => {
      sState.blindIdx = (sState.blindIdx + 1) % STAT_BLIND_DRILLS.length;
      if (sState.blindIdx === 0) {
        sState.blindDone = 0;
        sState.blindRight = 0;
      }
      sState.blindPick = null;
      render();
    });

    root.querySelectorAll('[data-ps-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.psVariant;
        openVariantModal({
          subjectId: meta.id,
          variantKey: key,
          db: ctx.getDb(),
          onRecorded: () => {
            ctx.syncVariantStats?.();
            render();
          },
          onNotify
        });
      });
    });
  }

  render();
}
