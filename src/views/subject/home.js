import { esc, renderRichHtml } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { computeDailyPlan } from '../../core/storage.js';

export function renderHomeView(ctx) {
  const {
    root,
    meta,
    cfg,
    Q,
    CHAPTERS,
    EXAMPLES,
    CARDS,
    TYPES,
    TYPE_META,
    get,
    byType,
    byCh,
    ids,
    shuffle,
    bar,
    getDb,
    done,
    wrong,
    due,
    isStarred,
    countDone,
    countMastered,
    chapterAccuracy,
    view,
    go,
    start,
    typeState
  } = ctx;

  const db = getDb();
  const n = countDone(Q);
  const m = countMastered(Q);
  const pct = Q.length ? Math.round((n / Q.length) * 100) : 0;
  const dueQs = Q.filter(due);
  const wrongQs = Q.filter(wrong);
  const starredQs = Q.filter((x) => isStarred(x.id));
  const unseenQs = Q.filter((x) => !done(x));
  const next = (db.last && get(db.last) && !done(get(db.last)) ? get(db.last) : unseenQs[0]) || Q[0];

  const plan = computeDailyPlan(meta.id, Q.length);
  const dayInfo =
    plan.days === null
      ? ''
      : plan.days > 0
        ? ` · 距考试还有 ${plan.days} 天（考期感知复习已开启）`
        : plan.days === 0
          ? ' · 今日考试！专注错题与收藏速览'
          : '';

  const overviewCards =
    cfg.examOverview && cfg.examOverview.length
      ? cfg.examOverview
      : TYPES.map((t) => ({
          type: t,
          countText: String(byType(t).length),
          exam: TYPE_META[t]?.exam || `收录 ${byType(t).length} 题`
        }));

  const hasKaoyan = Q.some((x) => x.ky);

  view(`
    <div class="hero">
      <div>
        <small>${esc(cfg.subtitle || meta.tagline)}${esc(dayInfo)}</small>
        <h1>${esc(cfg.heroTitle || meta.name)}</h1>
        <p>收录 <b>${CHAPTERS.length}</b> 章共 <b>${Q.length}</b> 道题${
          hasKaoyan ? `（含 ${Q.filter((x) => x.ky).length} 道考研真题）` : ''
        } · 已练 ${n} 题 · 已掌握 ${m} 题${starredQs.length ? ` · 收藏 ${starredQs.length} 题` : ''}</p>
        <div class="row">
          ${
            ctx.specialMeta
              ? `<button type="button" class="cta" id="btnGoSpecial">${esc(ctx.specialMeta.cta)} →</button>`
              : ''
          }
          <button type="button" class="${ctx.specialMeta ? 'ghost' : 'cta'}" id="btnGoTypes">按题型浏览汇总 →</button>
          <button type="button" class="ghost" id="btnOpenCheat">📐 考场速查表</button>
          <button type="button" class="ghost" id="btnOpenCram">🖨️ 考前急救打印</button>
          ${
            EXAMPLES.length
              ? `<button type="button" class="ghost" id="btnGoExamples">${esc(
                  cfg.tabLabels?.examples || '重点例题'
                )}（${EXAMPLES.length}）</button>`
              : ''
          }
          ${
            next
              ? `<button type="button" class="ghost" id="btnContinueNext">继续刷题：${esc(next.chCode)} ${esc(
                  next.t
                )}</button>`
              : ''
          }
        </div>
      </div>
      <div class="ring" style="--p:${pct}%"><div>${pct}%<small>总进度</small></div></div>
    </div>

    ${
      plan.hasWork
        ? `<section class="dailyPlanCard">
            <div class="between">
              <div>
                <span class="pill gold">${
                  plan.days !== null && plan.days > 0
                    ? `距考 ${plan.days} 天 · 今日智能冲刺配额`
                    : plan.days === 0
                      ? '今日考试 · 考前急救清单'
                      : '今日建议复习配额'
                }</span>
                <div class="dailyPlanStats">
                  ${plan.dailyNew ? `<span>新题 <b>${plan.dailyNew}</b> 道</span>` : ''}
                  ${plan.due ? `<span>到期复习 <b>${plan.due}</b> 道</span>` : ''}
                  ${plan.wrong ? `<span>待巩固错题 <b>${plan.wrong}</b> 道</span>` : ''}
                  ${plan.dueCards ? `<span>到期闪卡 <b>${plan.dueCards}</b> 张</span>` : ''}
                  ${starredQs.length ? `<span>★ 收藏 <b>${starredQs.length}</b> 道</span>` : ''}
                </div>
              </div>
              <div class="row">
                <button type="button" class="primary" id="btnStartDailySprint">一键开刷今日任务 →</button>
              </div>
            </div>
          </section>`
        : ''
    }

    ${cfg.examNotice ? `<div class="examBanner">${renderRichHtml(cfg.examNotice)}</div>` : ''}

    ${
      db.exam
        ? `<section><div class="between">
            <div><b>检测到未完成的仿真模考草稿</b><br><small>${esc(db.exam.title)} · 已答 ${
              Object.keys(db.exam.a || {}).length
            } / ${db.exam.q.length} 题</small></div>
            <button type="button" class="primary" id="btnResumeExam">继续模考 →</button>
          </div></section>`
        : ''
    }

    <section>
      <div class="between">
        <h2>按考试题型快速直达</h2>
        <button type="button" class="primary" id="btnGoExams">进入仿真模考</button>
      </div>
      <div class="statGrid">
        ${overviewCards
          .map(
            (x) => `
          <button type="button" class="statCard" data-open-type="${esc(x.type)}">
            <span class="pill">${esc(x.type)}</span>
            <div class="numBig">${esc(String(x.countText))}</div>
            <div class="subInfo">${esc(x.exam)}</div>
          </button>`
          )
          .join('')}
      </div>
      <div class="row">
        <button type="button" class="primary" id="btnStartDue" ${!dueQs.length ? 'disabled' : ''}>到期复习 · ${
          dueQs.length
        }</button>
        <button type="button" id="btnGoErrors" ${!wrongQs.length ? 'disabled' : ''}>错题本 · ${
          wrongQs.length
        }</button>
        <button type="button" id="btnStartStarred" ${!starredQs.length ? 'disabled' : ''}>★ 收藏夹 · ${
          starredQs.length
        }</button>
        <button type="button" id="btnRandObj" ${!Q.some((x) => !isSubjective(x)) ? 'disabled' : ''}>随机刷客观题</button>
        ${hasKaoyan ? `<button type="button" id="btnKaoyan">专刷考研真题</button>` : ''}
        ${CARDS.length ? `<button type="button" id="btnGoCards">背诵 ${CARDS.length} 张速记闪卡</button>` : ''}
      </div>
    </section>

    <section>
      <div class="between">
        <h2>全书 ${CHAPTERS.length} 章学习进度与薄弱度诊断</h2>
        <small>自动统计各章首次/累计正确率，红色标记建议优先补强</small>
      </div>
      <div class="grid">
        ${CHAPTERS.map((c) => {
          const a = byCh(c.ch);
          const d = countDone(a);
          const wCnt = a.filter(wrong).length;
          const acc = chapterAccuracy(c.ch);
          const accBadge =
            acc === null
              ? ''
              : `<span class="pill ${acc < 65 ? 'warn' : acc >= 85 ? 'ok' : 'blue'}">正确率 ${acc}%</span>`;
          return `
            <section class="chapterCard ${wCnt >= 3 || (acc !== null && acc < 65) ? 'weakHighlight' : ''}">
              <div class="between">
                <div class="row">
                  <span class="pill">${esc(c.code)}</span>
                  ${accBadge}
                  ${wCnt ? `<span class="pill warn">错 ${wCnt}</span>` : ''}
                </div>
                <small>共 ${a.length} 题 · 已练 ${d}</small>
              </div>
              <h3 style="margin:8px 0 6px">${esc(c.title)}</h3>
              ${bar(d, a.length)}
              <div class="row">
                <button type="button" class="primary" data-ch-start="${c.ch}" ${!a.length ? 'disabled' : ''}>刷本章题</button>
                ${wCnt ? `<button type="button" data-ch-wrong="${c.ch}">攻本章错题 (${wCnt})</button>` : ''}
                <button type="button" data-ch-view="${c.ch}">本章要点</button>
              </div>
            </section>`;
        }).join('')}
      </div>
    </section>
  `);

  root.querySelector('#btnGoSpecial')?.addEventListener('click', () => go('special'));
  root.querySelector('#btnGoTypes')?.addEventListener('click', () => go('types'));
  root.querySelector('#btnOpenCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelector('#btnOpenCram')?.addEventListener('click', () => ctx.openCramPrint());
  root.querySelector('#btnGoExamples')?.addEventListener('click', () => go('examples'));
  root.querySelector('#btnGoExams')?.addEventListener('click', () => go('exams'));
  root.querySelector('#btnResumeExam')?.addEventListener('click', () => go('exams'));
  root.querySelector('#btnContinueNext')?.addEventListener('click', () => start(ids(Q), Q.indexOf(next)));
  root.querySelector('#btnStartDue')?.addEventListener('click', () => start(ids(dueQs)));
  root.querySelector('#btnGoErrors')?.addEventListener('click', () => go('errors'));
  root.querySelector('#btnStartStarred')?.addEventListener('click', () => start(ids(starredQs)));
  root.querySelector('#btnStartDailySprint')?.addEventListener('click', () => {
    const queueSet = new Set();
    const batch = [];
    const push = (arr, limit = arr.length) => {
      for (const q of arr) {
        if (batch.length >= 40 || limit <= 0) break;
        if (!queueSet.has(q.id)) {
          queueSet.add(q.id);
          batch.push(q.id);
          limit--;
        }
      }
    };
    push(dueQs, 15);
    push(wrongQs, 15);
    if (plan.dailyNew > 0) push(unseenQs, plan.dailyNew);
    if (!batch.length && starredQs.length) push(starredQs, 20);
    if (batch.length) start(batch);
    else if (plan.dueCards) go('cards');
  });
  root.querySelector('#btnRandObj')?.addEventListener('click', () => {
    const pool = Q.filter((x) => !isSubjective(x));
    start(shuffle(ids(pool)).slice(0, Math.min(20, pool.length)));
  });
  root.querySelector('#btnKaoyan')?.addEventListener('click', () => {
    Object.assign(typeState, { t: TYPES[0], ch: -1, src: 'kaoyan', q: '', page: 1, allTypes: true });
    go('types');
  });
  root.querySelector('#btnGoCards')?.addEventListener('click', () => go('cards'));

  root.querySelectorAll('[data-open-type]').forEach((b) => {
    b.addEventListener('click', () => {
      Object.assign(typeState, { t: b.dataset.openType, ch: -1, src: 'all', q: '', page: 1, allTypes: false });
      go('types');
    });
  });
  root.querySelectorAll('[data-ch-start]').forEach((b) => {
    b.addEventListener('click', () => start(ids(byCh(Number(b.dataset.chStart)))));
  });
  root.querySelectorAll('[data-ch-wrong]').forEach((b) => {
    b.addEventListener('click', () => start(ids(byCh(Number(b.dataset.chWrong)).filter(wrong))));
  });
  root.querySelectorAll('[data-ch-view]').forEach((b) => {
    b.addEventListener('click', () => {
      ctx.chState.ch = Number(b.dataset.chView);
      go('chapters');
    });
  });
}
