import { esc, renderRich } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { analyzeProbabilityMotifs, PROBABILITY_MOTIFS } from '../../core/probabilityMotifs.js';
import { openVariantModal } from '../variantModal.js';

const CONFUSION_PAIRS = [
  {
    pair: '全概率公式 vs 贝叶斯公式',
    diff: '全概率是“由因推果”求总体发生概率 $P(B)=\\sum P(A_i)P(B\\mid A_i)$；贝叶斯是“由果溯因”求条件后验概率 $P(A_k\\mid B)=\\frac{P(A_k)P(B\\mid A_k)}{P(B)}$。'
  },
  {
    pair: '函数分布：单调变换 vs 非单调变换（如 $Y=X^2$）',
    diff: '非单调函数（$X^2, |X|$）严禁直接套单调反函数导数公式！必须从定义出发写 $F_Y(y)=P(g(X)\\le y)$，拆出正负两支区间再求导。'
  },
  {
    pair: '二维均匀分布：矩形区域 vs 三角形/圆域',
    diff: '仅矩形区域上二维均匀分布的边缘分布仍是均匀分布且 $X,Y$ 独立；三角形、抛物线、圆域上 $X,Y$ 必然不独立，且边缘密度积分限随变量变化。'
  },
  {
    pair: '中心极限定理近似 vs 泊松近似',
    diff: '二项分布 $B(n,p)$ 中 $n$ 很大且 $p$ 极小（$np$ 适中）优先泊松近似；$np\\ge 5$ 且 $n(1-p)\\ge 5$ 或 i.i.d. 之和用中心极限定理标准化 $\\frac{S_n-n\\mu}{\\sqrt{n}\\sigma}\\approx N(0,1)$。'
  }
];

/**
 * Probability Verified Past-Paper Motif Map + Blind Method Identification + Variant Drills (P0 #6 + P2).
 */
export function renderProbabilitySpecialView(ctx) {
  const { root, meta, Q, ids, done, mastered, wrong, bar, view, start, specialState, onNotify, getDb } = ctx;
  const db = getDb();
  const analysis = analyzeProbabilityMotifs(Q);
  const openPaperDrawer = specialState.openPaperDrawer || null;
  const subTab = specialState.subTab || 'motifs'; // 'motifs' | 'blind' | 'compare'

  // Blind method identification state (hides chapter & motif name!)
  const calcAndObjPool = Q.filter((q) => analysis.motifs.some((m) => m.items.some((it) => it.id === q.id)));
  if (specialState.blindIdx == null || !calcAndObjPool[specialState.blindIdx]) {
    specialState.blindIdx = 0;
  }
  const blindQ = calcAndObjPool[specialState.blindIdx] || Q[0];
  const blindTrueMotifs = analysis.motifs.filter((m) => m.items.some((it) => it.id === blindQ?.id));
  const blindPicked = specialState.blindPicked || '';
  const blindRevealed = Boolean(specialState.blindRevealed);
  const blindPlanText = specialState.blindPlanText || '';

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">实证考频统计 · ${analysis.academicYears.length} 个学年 ${analysis.officialPapers.length} 套官方真题（另含 ${analysis.supplementaryPapers.join('/') || '0'} 补充题）</span>
          <h1>概率论 · 真题母题图谱、盲测辨识 & 换数快算</h1>
          <p>严格区分历年真题原卷（<b>${analysis.officialPapers.join(' / ')}</b>）与第 5 章补充练习题；点击任意考频标签可展开核查对应年份试卷与具体原题。</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnProbCheat">📐 正态表 & 六大分布速查</button>
      </div>
    </div>

    <div class="segTabs" style="margin-bottom:14px">
      <button type="button" class="${subTab === 'motifs' ? 'on' : ''}" data-prob-tab="motifs">📊 7 大真题母题图谱</button>
      <button type="button" class="${subTab === 'blind' ? 'on' : ''}" data-prob-tab="blind">🎯 盲测解法辨识（隐去章节名）</button>
      <button type="button" class="${subTab === 'compare' ? 'on' : ''}" data-prob-tab="compare">⚖️ 易混淆母题与积分限对比</button>
    </div>

    ${
      subTab === 'motifs'
        ? `<div class="grid">
            ${analysis.motifs
              .map((g) => {
                const calcItems = g.items.filter(isSubjective);
                const doneCnt = g.items.filter(done).length;
                const masteredCnt = g.items.filter(mastered).length;
                const wrongCnt = g.items.filter(wrong).length;
                const vst = db.variantStats?.[g.variantKey] || { tries: 0, correct: 0 };
                const isDrawerOpen = openPaperDrawer === g.id;

                return `
                  <section class="motifCard">
                    <div class="between">
                      <div class="row">
                        <span class="pill gold">${esc(g.code)} · ${esc(g.frequencyLabel)}</span>
                        <button type="button" class="miniBtn" data-toggle-papers="${esc(g.id)}" title="点击查看具体年份、试卷与原题清单">
                          📄 真题 ${g.paperCount}/${g.totalOfficialPapers} 套（${g.yearCount}/${g.totalAcademicYears} 学年）${isDrawerOpen ? ' ▴' : ' ▾'}
                        </button>
                        ${g.supplementaryItems.length ? `<span class="pill blue">+补充题 ${g.supplementaryItems.length}</span>` : ''}
                        ${wrongCnt ? `<span class="pill warn">待巩固 ${wrongCnt}</span>` : ''}
                      </div>
                      <small>匹配 ${g.items.length} 题（大题 ${calcItems.length}）</small>
                    </div>
                    <h2 style="margin:8px 0 4px">${esc(g.title)}</h2>
                    <div class="motifFormula">${renderRich(g.formula)}</div>
                    <div class="videoTipText">✅ <b>按步拿分清单：</b>${renderRich(g.stepChecklist)}</div>
                    <small class="muted" style="display:block;margin-top:4px">原题已练 ${doneCnt}/${g.items.length} · 原题掌握 ${masteredCnt} · 变式独立算对 ${vst.correct}/${vst.tries}</small>
                    ${bar(masteredCnt, g.items.length)}

                    ${
                      isDrawerOpen
                        ? `<div class="paperDrilldown">
                            <div class="between" style="margin-bottom:6px">
                              <b>真实考频溯源明细（点击题目直接开练）</b>
                              <small class="muted">仅统计官方真题卷，不含补充练习</small>
                            </div>
                            ${
                              g.papersHit.length
                                ? g.papersHit
                                    .map((p) => {
                                      const pQs = g.byPaper[p] || [];
                                      return `<div class="paperRow">
                                        <span class="pill blue">${esc(p)}</span>
                                        <div class="row">
                                          ${pQs
                                            .map(
                                              (q) =>
                                                `<button type="button" class="miniBtn" data-open-prob-q="${esc(q.id)}">${esc(
                                                  `${q.t} #${q.n ?? q.id}`
                                                )}</button>`
                                            )
                                            .join('')}
                                        </div>
                                      </div>`;
                                    })
                                    .join('')
                                : '<small class="muted">官方真题卷中暂无命中记录</small>'
                            }
                            ${
                              g.supplementaryItems.length
                                ? `<div class="paperRow" style="margin-top:6px">
                                    <span class="pill">补充练习（非真题）</span>
                                    <div class="row">
                                      ${g.supplementaryItems
                                        .map(
                                          (q) =>
                                            `<button type="button" class="miniBtn" data-open-prob-q="${esc(q.id)}">${esc(
                                              q.id
                                            )}</button>`
                                        )
                                        .join('')}
                                    </div>
                                  </div>`
                                : ''
                            }
                          </div>`
                        : ''
                    }

                    <div class="row" style="margin-top:10px">
                      <button type="button" class="primary miniBtn" data-motif-all="${esc(g.id)}" ${!g.items.length ? 'disabled' : ''}>专攻本母题 (${g.items.length})</button>
                      <button type="button" class="miniBtn" data-motif-calc="${esc(g.id)}" ${!calcItems.length ? 'disabled' : ''}>只攻大题 (${calcItems.length})</button>
                      <button type="button" class="miniBtn" data-prob-var="${esc(g.variantKey)}">🎲 换数快算</button>
                    </div>
                  </section>`;
              })
              .join('')}
          </div>`
        : ''
    }

    ${
      subTab === 'blind' && blindQ
        ? `<section>
            <div class="between">
              <div>
                <span class="pill gold">盲测训练 · 已隐藏章节号、试卷年份与母题名称</span>
                <h2 style="margin:6px 0 4px">读题判断：这道题该用哪种方法 / 公式？</h2>
                <small class="muted">考场不会告诉你题目来自哪一章。先凭题干判断母题套路并写下思路，再核对解析。</small>
              </div>
              <button type="button" class="miniBtn" id="btnNextBlind">🎲 随机换一题</button>
            </div>
            <div class="matBox" style="margin-top:12px">${renderRich(blindQ.q, blindQ.img)}</div>
            <div style="margin-top:12px">
              <b>Step 1 · 选择本题核心解题方法 / 分布类型：</b>
              <div class="mistakeChipRow" style="margin-top:8px">
                ${PROBABILITY_MOTIFS.map(
                  (m) => `<button type="button" class="miniBtn ${blindPicked === m.id ? 'on' : ''}" data-blind-pick="${esc(m.id)}">${esc(m.topicTag)}</button>`
                ).join('')}
              </div>
            </div>
            <div style="margin-top:12px">
              <b>Step 2 · 先写下你的解题思路 / 分布参数 / 积分上下限（可选）：</b>
              <textarea id="blindPlanArea" placeholder="例如：先画三角形区域 0<y<x<2 → 面积 S=2 定密度 → 求 f_X(x) 时 y 从 0 积到 x..." style="min-height:90px;margin-top:6px">${esc(blindPlanText)}</textarea>
            </div>
            <div class="row" style="margin-top:12px">
              <button type="button" class="primary" id="btnRevealBlind">${blindRevealed ? '重新隐藏解析' : '核对解题方法与完整过程 →'}</button>
              <button type="button" id="btnPracticeBlindQ">进入本题正式作答</button>
            </div>
            ${
              blindRevealed
                ? `<div class="ansPanel" style="margin-top:12px">
                    <div class="between">
                      <b>真实归属：${esc(blindTrueMotifs.map((m) => `${m.code} ${m.topicTag}`).join(' / ') || blindQ.chCode)}</b>
                      <span class="pill ${blindTrueMotifs.some((m) => m.id === blindPicked) ? 'ok' : 'warn'}">${
                        blindPicked
                          ? blindTrueMotifs.some((m) => m.id === blindPicked)
                            ? '✓ 方法判断准确'
                            : '✕ 与本题核心套路不同'
                          : '未选择方法'
                      }</span>
                    </div>
                    ${blindQ.key ? `<div class="keyTag">解题关键：${renderRich(blindQ.key)}</div>` : ''}
                    ${blindQ.ans ? `<div class="ansText">${renderRich(blindQ.ans, blindQ.img)}</div>` : ''}
                  </div>`
                : ''
            }
          </section>`
        : ''
    }

    ${
      subTab === 'compare'
        ? `<div class="grid">
            ${CONFUSION_PAIRS.map(
              (c) => `<section>
                <span class="pill warn">易混辨析</span>
                <h2 style="margin:6px 0">${renderRich(c.pair)}</h2>
                <p style="margin:0">${renderRich(c.diff)}</p>
              </section>`
            ).join('')}
          </div>
          <section>
            <h2>📐 二维积分上下限 & 分布类型专项直达</h2>
            <p class="muted">直接抽取历年真题中涉及二重积分定限、边缘密度和常见分布辨析的题目进行专项突破。</p>
            <div class="row">
              <button type="button" class="primary" id="btnDrill2DLimits">专项练：二维区域画图定积分限</button>
              <button type="button" id="btnDrillDistChoice">专项练：六大分布识别与参数反求</button>
            </div>
          </section>`
        : ''
    }
  `);

  root.querySelector('#btnProbCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelectorAll('[data-prob-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.subTab = b.dataset.probTab;
      renderProbabilitySpecialView(ctx);
    });
  });
  root.querySelectorAll('[data-toggle-papers]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.openPaperDrawer = openPaperDrawer === b.dataset.togglePapers ? null : b.dataset.togglePapers;
      renderProbabilitySpecialView(ctx);
    });
  });
  root.querySelectorAll('[data-open-prob-q]').forEach((b) => {
    b.addEventListener('click', () => start([b.dataset.openProbQ], 0, { taskTitle: '概率论 · 真题溯源单题' }));
  });
  root.querySelectorAll('[data-motif-all]').forEach((b) => {
    const g = analysis.motifs.find((x) => x.id === b.dataset.motifAll);
    b.addEventListener('click', () => g && start(ids(g.items), 0, { taskTitle: `概率论 · ${g.code}` }));
  });
  root.querySelectorAll('[data-motif-calc]').forEach((b) => {
    const g = analysis.motifs.find((x) => x.id === b.dataset.motifCalc);
    b.addEventListener('click', () => g && start(ids(g.items.filter(isSubjective)), 0, { taskTitle: `概率论 · ${g.code} 大题` }));
  });
  root.querySelectorAll('[data-prob-var]').forEach((b) => {
    b.addEventListener('click', () => {
      openVariantModal({
        subjectId: meta.id,
        variantKey: b.dataset.probVar,
        db: ctx.getDb(),
        onNotify,
        onRecorded: () => {
          ctx.syncVariantStats?.();
          renderProbabilitySpecialView(ctx);
        }
      });
    });
  });

  // Blind drill listeners
  root.querySelector('#btnNextBlind')?.addEventListener('click', () => {
    specialState.blindIdx = Math.floor(Math.random() * calcAndObjPool.length);
    specialState.blindPicked = '';
    specialState.blindRevealed = false;
    specialState.blindPlanText = '';
    renderProbabilitySpecialView(ctx);
  });
  root.querySelectorAll('[data-blind-pick]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.blindPicked = b.dataset.blindPick;
      renderProbabilitySpecialView(ctx);
    });
  });
  root.querySelector('#blindPlanArea')?.addEventListener('input', (e) => {
    specialState.blindPlanText = e.target.value;
  });
  root.querySelector('#btnRevealBlind')?.addEventListener('click', () => {
    specialState.blindRevealed = !specialState.blindRevealed;
    renderProbabilitySpecialView(ctx);
  });
  root.querySelector('#btnPracticeBlindQ')?.addEventListener('click', () => {
    if (blindQ) start([blindQ.id], 0, { taskTitle: '概率论 · 盲测转精练' });
  });
  root.querySelector('#btnDrill2DLimits')?.addEventListener('click', () => {
    const m = analysis.motifs.find((x) => x.id === '2d-uniform');
    if (m) start(ids(m.items), 0, { taskTitle: '概率论 · 二维积分限专项' });
  });
  root.querySelector('#btnDrillDistChoice')?.addEventListener('click', () => {
    const m = analysis.motifs.find((x) => x.id === 'poisson-common');
    if (m) start(ids(m.items), 0, { taskTitle: '概率论 · 常见分布辨析专项' });
  });
}
