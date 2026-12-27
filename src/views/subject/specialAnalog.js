import { esc, renderRich } from '../../core/render.js';
import { hasVariantGenerator, listVariantKeys } from '../../core/variantEngine.js';
import { openVariantModal } from '../variantModal.js';

export function buildVideoUrl(video) {
  if (!video?.bvid) return '';
  return `https://www.bilibili.com/video/${video.bvid}/${video.p ? `?p=${video.p}` : ''}`;
}

export function renderVideoBannerHtml(video) {
  if (!video?.bvid) return '';
  const url = buildVideoUrl(video);
  return `
    <div class="videoRefBox noPrint">
      <div class="between">
        <div>
          <span class="pill blue">📺 B 站姬清影精讲</span>
          <b>${esc(video.title || '对应课后习题讲解')}</b>
          ${video.duration ? `<small>（${esc(video.duration)}）</small>` : ''}
        </div>
        <a class="extLinkBtn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">直达 P${esc(video.p || 1)} 观看 ↗</a>
      </div>
      ${video.tip ? `<div class="videoTipText">💡 <b>姬氏破题抓手：</b>${renderRich(video.tip)}</div>` : ''}
    </div>
  `;
}

/**
 * Phase A · Analog Electronics Telecom Blue-Circle Homework Hub
 */
export function renderAnalogSpecialView(ctx) {
  const { root, meta, Q, CHAPTERS, ids, done, mastered, wrong, level, bar, view, start, beginExamTemplate, onNotify } = ctx;
  const hwQs = Q.filter((q) => q.paper === 'HW-BLUE');
  const hwDone = hwQs.filter(done).length;
  const hwMastered = hwQs.filter(mastered).length;
  const hwWrong = hwQs.filter(wrong);
  const hwCalc = hwQs.filter((q) => q.t === '电路分析题');
  const bonusQs = Q.filter((q) => q.paper === '2022-REVIEW' || q.paper === '2017');
  const variantKeys = listVariantKeys('analog-electronics');

  const byCh = CHAPTERS.map((c) => ({
    c,
    items: hwQs.filter((q) => q.ch === c.ch)
  })).filter((g) => g.items.length > 0);

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">电信科期末核心主线 · 蓝圈 35 题 + 姬清影精准分 P</span>
          <h1>模电蓝圈必考作业 · 专项通关工作台</h1>
          <p>收录全部 <b>${hwQs.length}</b> 道蓝圈重点作业（已练 ${hwDone} · 已掌握 ${hwMastered} · 待巩固 ${
            hwWrong.length
          }）· 全部对应 B 站 UP 主「姬清影_」<code>BV1XGSkYBESb</code> 具体分 P（全程仅需 ~5.5 小时，比盲刷 52h 省时 89%）</p>
        </div>
      </div>
    </div>

    <section class="dailyPlanCard">
      <div class="between">
        <div>
          <h2 style="margin:0 0 4px">🎯 三步通关电信科模电期末</h2>
          <small>① 先啃透 35 道蓝圈母题（卡壳直接点开姬清影对应 P） → ② 用「改数重算」防期末改数据 → ③ 刷 1~2 道防漏网拓展题</small>
        </div>
      </div>
      ${bar(hwMastered, hwQs.length)}
      <div class="row" style="margin-top:10px">
        <button type="button" class="primary" id="btnHwAll">顺序通关全部 ${hwQs.length} 道蓝圈题 →</button>
        <button type="button" id="btnHwCalc">专攻蓝圈 ${hwCalc.length} 道电路计算大题</button>
        <button type="button" id="btnHwWrong" ${!hwWrong.length ? 'disabled' : ''}>重刷蓝圈错题 (${hwWrong.length})</button>
        <button type="button" id="btnHwExam">⏱️ 电信科蓝圈+2道拓展仿真卷</button>
        <button type="button" id="btnHwBonus">防漏网拓展题池 (${bonusQs.length})</button>
      </div>
    </section>

    <section>
      <div class="between">
        <div>
          <h2>🎲 蓝圈母题 · 改数变式重算实验室（${variantKeys.length} 道核心母题）</h2>
          <small>专门对付“期末把课后习题改几个电阻/电源数值”！每次点击自动生成合理新参数、实时核对答案并给出完整代入过程</small>
        </div>
      </div>
      <div class="row" style="margin-top:10px">
        ${variantKeys
          .map((k) => {
            const q = Q.find((item) => item.id === k);
            const short = q ? q.q.match(/（([^）]+)）/)?.[1] || k : k;
            return `<button type="button" class="miniBtn" data-open-variant="${esc(k)}">🎲 ${esc(short)} 换数重算</button>`;
          })
          .join('')}
      </div>
    </section>

    <section>
      <div class="between">
        <h2>📺 姬清影 B 站分 P 对照通关清单（第 1–8 章）</h2>
        <a class="extLinkBtn" href="https://www.bilibili.com/video/BV1XGSkYBESb/" target="_blank" rel="noopener noreferrer">打开 200P 完整合集 ↗</a>
      </div>
      ${byCh
        .map(
          ({ c, items }) => `
          <div class="specialChGroup">
            <div class="between" style="margin:14px 0 8px">
              <h3>${esc(c.code)} · ${esc(c.title)}（${items.length} 题）</h3>
              <button type="button" class="miniBtn" data-hw-ch="${c.ch}">专刷本章蓝圈</button>
            </div>
            <div class="hwList">
              ${items
                .map((q) => {
                  const st = done(q) ? `<span class="pill ${wrong(q) ? 'warn' : 'ok'}">${level(q)}</span>` : '<span class="pill">未练</span>';
                  const vUrl = buildVideoUrl(q.video);
                  const canVar = hasVariantGenerator(meta.id, q.id);
                  return `
                    <article class="hwRowCard">
                      <div class="between">
                        <div class="row">
                          <span class="pill gold">${esc(q.t)}</span>
                          ${st}
                          <b>${esc(q.q.match(/（([^）]+)）/)?.[1] || q.id)}</b>
                        </div>
                        <div class="row">
                          ${
                            vUrl
                              ? `<a class="extLinkBtn" href="${esc(vUrl)}" target="_blank" rel="noopener noreferrer">📺 P${esc(
                                  q.video.p
                                )} (${esc(q.video.duration || '')}) ↗</a>`
                              : ''
                          }
                          ${canVar ? `<button type="button" class="miniBtn" data-open-variant="${esc(q.id)}">🎲 改数重算</button>` : ''}
                          <button type="button" class="primary miniBtn" data-hw-solo="${esc(q.id)}">去刷题</button>
                        </div>
                      </div>
                      <div class="hwSnippet">${renderRich(q.q.slice(0, 120))}${q.q.length > 120 ? '…' : ''}</div>
                      ${q.video?.tip ? `<div class="videoTipText">💡 ${renderRich(q.video.tip)}</div>` : ''}
                    </article>`;
                })
                .join('')}
            </div>
          </div>`
        )
        .join('')}
    </section>
  `);

  root.querySelector('#btnHwAll')?.addEventListener('click', () => start(ids(hwQs)));
  root.querySelector('#btnHwCalc')?.addEventListener('click', () => start(ids(hwCalc)));
  root.querySelector('#btnHwWrong')?.addEventListener('click', () => start(ids(hwWrong)));
  root.querySelector('#btnHwExam')?.addEventListener('click', () => beginExamTemplate('ae-telecom-blue'));
  root.querySelector('#btnHwBonus')?.addEventListener('click', () => start(ids(bonusQs)));
  root.querySelectorAll('[data-hw-ch]').forEach((b) => {
    b.addEventListener('click', () => start(ids(hwQs.filter((q) => q.ch === Number(b.dataset.hwCh)))));
  });
  root.querySelectorAll('[data-hw-solo]').forEach((b) => {
    b.addEventListener('click', () => start([b.dataset.hwSolo]));
  });
  root.querySelectorAll('[data-open-variant]').forEach((b) => {
    b.addEventListener('click', () => {
      const q = Q.find((item) => item.id === b.dataset.openVariant);
      openVariantModal({ subjectId: meta.id, variantKey: b.dataset.openVariant, img: q?.img || [], onNotify });
    });
  });
}
