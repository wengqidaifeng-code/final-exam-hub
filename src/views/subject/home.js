import { esc, renderRichHtml } from '../../core/render.js';
import { getGradeMeta, getCollegeMeta } from '../../subjects/registry.js';
import { isSubjective } from '../../core/judge.js';
import { getExamDate, daysUntil } from '../../core/storage.js';
import { formatExamCountdown } from '../../core/dateUtils.js';
import { partitionSubjectReviewBuckets } from '../../core/reviewScheduler.js';
import { loadSavedDailyPlan, getOrCreateTodayPlan } from '../../core/studyPlanner.js';
import { loadUserProfile, getPlanScopeId } from '../../core/userProfile.js';
import { loadActiveSession } from '../../core/studySession.js';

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

  const buckets = partitionSubjectReviewBuckets(
    db,
    Q.map((x) => x.id),
    CARDS.map((c) => c.id)
  );
  const dueQs = buckets.dueAllIds.map(get).filter(Boolean);
  const wrongQs = Q.filter(wrong);
  const starredQs = Q.filter((x) => isStarred(x.id));
  const unseenQs = buckets.unseenIds.map(get).filter(Boolean);
  const next = (db.last && get(db.last) && !done(get(db.last)) ? get(db.last) : unseenQs[0]) || Q[0];

  const examDate = getExamDate(meta.id);
  const days = daysUntil(examDate);
  const dayInfo =
    days === null
      ? ''
      : days > 0
        ? ` · 距考试${formatExamCountdown(days)}（考期感知复习已开启）`
        : days === 0
          ? ' · 今日考试！已暂停新题，专注错题与收藏速览'
          : ' · 考试已结束（已退出自动冲刺，可手动继续复习）';

  // Read pinned today's tasks for this subject (P0 #3: fixed per-day targets, no infinite refresh!)
  const activeScopeId = getPlanScopeId(meta.collegeId, loadUserProfile());
  const todayPlan =
    loadSavedDailyPlan(activeScopeId) ||
    loadSavedDailyPlan(meta.collegeId) ||
    loadSavedDailyPlan() ||
    getOrCreateTodayPlan({ subjectDataMap: { [meta.id]: ctx.data }, scopeId: activeScopeId });
  const subTasks = (todayPlan?.tasks || []).filter((t) => t.subjectId === meta.id);
  const subTarget = subTasks.reduce((s, t) => s + (t.targetCount || 0), 0);
  const subDone = subTasks.reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0);
  const subExtra = subTasks.reduce((s, t) => s + (t.extraCount || 0), 0);
  const subRemainingTasks = subTasks.filter((t) => t.status !== 'done' && t.status !== 'deferred');
  const allSubTasksDone = subTasks.length > 0 && subRemainingTasks.length === 0;

  // Interrupt-resume detection for this subject
  const activeSession = loadActiveSession();
  const resumable = activeSession && activeSession.subjectId === meta.id ? activeSession : null;

  const overviewCards =
    cfg.examOverview && cfg.examOverview.length
      ? cfg.examOverview
      : TYPES.map((t) => ({
          type: t,
          countText: String(byType(t).length),
          exam: TYPE_META[t]?.exam || `收录 ${byType(t).length} 题`
        }));

  const hasKaoyan = Q.some((x) => x.ky);
  const grade = getGradeMeta(meta.gradeId);
  const college = getCollegeMeta(meta.collegeId);
  const handbookUrl = cfg.handbookUrl || meta.handbookUrl || '';
  const scopeTag = [grade?.name, college?.shortName, meta.majorLabel].filter(Boolean).join(' · ');

  view(`
    <div class="hero">
      <div>
        <small>${scopeTag ? `【${esc(scopeTag)}】 ` : ''}${esc(cfg.subtitle || meta.tagline)}${esc(dayInfo)}</small>
        <h1>${esc(cfg.heroTitle || meta.name)}</h1>
        <p>收录 <b>${CHAPTERS.length}</b> 章共 <b>${Q.length}</b> 道题${
          hasKaoyan ? `（含 ${Q.filter((x) => x.ky).length} 道考研真题）` : ''
        } · 已练 ${n} 题 · 稳定掌握 ${m} 题${starredQs.length ? ` · 收藏 ${starredQs.length} 题` : ''}</p>
        <div class="row">
          ${
            handbookUrl
              ? `<a class="ghost" style="text-decoration:none;display:inline-flex;align-items:center" href="${esc(handbookUrl)}" target="_blank" rel="noopener noreferrer">📘 原版复习手册 ↗</a>`
              : ''
          }
          ${
            ctx.specialMeta
              ? `<button type="button" class="cta" id="btnGoSpecial">${esc(ctx.specialMeta.cta)} →</button>`
              : ''
          }
          ${
            ctx.hasHomework
              ? `<button type="button" class="ghost" id="btnGoHomework">${esc(
                  cfg.tabLabels?.homework || '📝 课后作业'
                )}（${ctx.homeworkCount}）</button>`
              : ''
          }
          <button type="button" class="${ctx.specialMeta ? 'ghost' : 'cta'}" id="btnGoTypes">按题型浏览汇总 →</button>
          <button type="button" class="ghost" id="btnGoSprint">🚀 冲刺规划</button>
          <button type="button" class="ghost" id="btnOpenCheat" title="快捷键 Shift+C">📐 考场速查表</button>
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
              ? `<button type="button" class="ghost" id="btnContinueNext">顺序刷题：${esc(next.chCode)} ${esc(
                  next.t
                )}</button>`
              : ''
          }
        </div>
      </div>
      <div class="ring" style="--p:${pct}%"><div>${pct}%<small>总进度</small></div></div>
    </div>

    ${
      resumable
        ? `<section class="resumeBanner">
            <div class="between">
              <div>
                <span class="pill gold">中断学习可恢复</span>
                <b style="margin-left:6px">${esc(resumable.taskTitle || '上次未完成的练习队列')}</b>
                <div class="muted" style="font-size:13.5px">进度：第 ${resumable.idx + 1} / ${resumable.queue.length} 题 · 已有效作答 ${resumable.ledger?.answered || 0} 题</div>
              </div>
              <div class="row">
                <button type="button" class="primary" id="btnResumeSubSession">继续上次学习 →</button>
              </div>
            </div>
          </section>`
        : ''
    }

    <section class="dailyPlanCard">
      <div class="between">
        <div>
          <span class="pill ${allSubTasksDone ? 'ok' : 'gold'}">${
            allSubTasksDone
              ? '✓ 今日本科固定目标已完成'
              : days === 0
                ? '今日考试 · 考前急救任务'
                : days !== null && days < 0
                  ? '考试已结束 · 自由复习模式'
                  : `今日固定学习目标（${subDone} / ${subTarget || 0}）`
          }</span>
          <div class="dailyPlanStats">
            ${
              subTasks.length
                ? subTasks
                    .map(
                      (t) =>
                        `<span>${t.status === 'done' ? '✓ ' : ''}${esc(t.stageLabel)} <b>${t.doneCount}/${t.targetCount}</b>（约 ${t.estMinutes} 分钟）</span>`
                    )
                    .join('')
                : `<span>到期复习 <b>${dueQs.length}</b> 题</span><span>待巩固错题 <b>${wrongQs.length}</b> 题</span><span>到期闪卡 <b>${buckets.dueCardIds.length}</b> 张</span>`
            }
            ${subExtra > 0 ? `<span class="pill blue">额外加练 +${subExtra}</span>` : ''}
          </div>
          ${
            subRemainingTasks[0]?.reason
              ? `<small class="muted">推荐依据：${esc(subRemainingTasks[0].reason)}</small>`
              : ''
          }
        </div>
        <div class="row">
          ${
            subRemainingTasks.length
              ? `<button type="button" class="primary" id="btnStartDailySprint">开始本科今日任务 →</button>`
              : allSubTasksDone
                ? `<button type="button" id="btnExtraDrill">额外加练一组 →</button>`
                : `<button type="button" class="primary" id="btnStartDueOrNew">开始复习 →</button>`
          }
          <a href="#/" class="miniBtn" style="text-decoration:none">查看跨科总计划</a>
        </div>
      </div>
    </section>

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
        <button type="button" class="primary" id="btnStartDue" ${!dueQs.length ? 'disabled' : ''}>已到期复习 · ${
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
        ${CARDS.length ? `<button type="button" id="btnGoCards">速记闪卡 · ${CARDS.length} 张${buckets.dueCardIds.length ? `（到期 ${buckets.dueCardIds.length}）` : ''}</button>` : ''}
      </div>
    </section>

    <section>
      <div class="between">
        <h2>全书 ${CHAPTERS.length} 章学习进度与独立正确率诊断</h2>
        <small>独立首答正确率仅统计揭示答案前的真实作答，红色标记建议优先补强</small>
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
              : `<span class="pill ${acc < 65 ? 'warn' : acc >= 85 ? 'ok' : 'blue'}">独立正确率 ${acc}%</span>`;
          return `
            <section class="chapterCard ${wCnt >= 3 || (acc !== null && acc < 65) ? 'weakHighlight' : ''}">
              <div class="between">
                <div class="row">
                  <span class="pill">${esc(c.code)}</span>
                  ${accBadge}
                  ${wCnt ? `<span class="pill warn">待巩固 ${wCnt}</span>` : ''}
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

  root.querySelector('#btnResumeSubSession')?.addEventListener('click', () => {
    if (resumable) ctx.resumeSession(resumable);
  });
  root.querySelector('#btnGoSpecial')?.addEventListener('click', () => go('special'));
  root.querySelector('#btnGoSprint')?.addEventListener('click', () => go('sprint'));
  root.querySelector('#btnGoHomework')?.addEventListener('click', () => go('homework'));
  root.querySelector('#btnGoTypes')?.addEventListener('click', () => go('types'));
  root.querySelector('#btnOpenCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelector('#btnOpenCram')?.addEventListener('click', () => ctx.openCramPrint());
  root.querySelector('#btnGoExamples')?.addEventListener('click', () => go('examples'));
  root.querySelector('#btnGoExams')?.addEventListener('click', () => go('exams'));
  root.querySelector('#btnResumeExam')?.addEventListener('click', () => go('exams'));
  root.querySelector('#btnContinueNext')?.addEventListener('click', () => start(ids(Q), Q.indexOf(next)));
  root.querySelector('#btnStartDue')?.addEventListener('click', () => start(ids(dueQs), 0, { taskTitle: `${meta.shortName} · 到期复习` }));
  root.querySelector('#btnGoErrors')?.addEventListener('click', () => go('errors'));
  root.querySelector('#btnStartStarred')?.addEventListener('click', () => start(ids(starredQs), 0, { taskTitle: `${meta.shortName} · 收藏夹巩固` }));
  root.querySelector('#btnStartDailySprint')?.addEventListener('click', () => {
    const t = subRemainingTasks[0];
    if (!t) return;
    const remainQueue = (t.queueIds || []).filter((id) => !(t.completedIds || []).includes(`${meta.id}:${id}`));
    const qIds = remainQueue.length ? remainQueue : t.queueIds || [];
    if (qIds.length) {
      start(qIds, 0, {
        mode: 'daily',
        taskId: t.id,
        taskTitle: t.title,
        cardMode: Boolean(t.isCardTask)
      });
    } else if (t.isCardTask) {
      go('cards');
    }
  });
  root.querySelector('#btnExtraDrill')?.addEventListener('click', () => {
    const pool = dueQs.length ? dueQs : unseenQs.length ? unseenQs : wrongQs.length ? wrongQs : Q;
    start(ids(pool).slice(0, 10), 0, { taskTitle: `${meta.shortName} · 额外加练` });
  });
  root.querySelector('#btnStartDueOrNew')?.addEventListener('click', () => {
    const pool = dueQs.length ? dueQs : unseenQs.length ? unseenQs : wrongQs.length ? wrongQs : starredQs;
    if (pool.length) start(ids(pool).slice(0, 12), 0, { taskTitle: `${meta.shortName} · 自由复习` });
    else if (buckets.dueCardIds.length) start(buckets.dueCardIds, 0, { taskTitle: `${meta.shortName} · 到期闪卡` });
    else go('cards');
  });
  root.querySelector('#btnRandObj')?.addEventListener('click', () => {
    const pool = Q.filter((x) => !isSubjective(x));
    start(shuffle(ids(pool)).slice(0, Math.min(20, pool.length)), 0, { taskTitle: `${meta.shortName} · 随机客观题` });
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
