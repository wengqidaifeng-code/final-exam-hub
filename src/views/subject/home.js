import { svgIcon, renderBookCover } from '../../core/uiAssets.js';
import { progressTrack } from '../studyPanels.js';
import { esc, renderRichHtml } from '../../core/render.js';
import { getGradeMeta, getCollegeMeta } from '../../subjects/registry.js';
import { isSubjective } from '../../core/judge.js';
import { getExamDate, daysUntil } from '../../core/storage.js';
import { formatExamCountdown, getLocalDateKey } from '../../core/dateUtils.js';
import { partitionSubjectReviewBuckets } from '../../core/reviewScheduler.js';
import { loadSavedDailyPlan, generateDailyPlan } from '../../core/studyPlanner.js';
import { loadUserProfile, getPlanScopeId } from '../../core/userProfile.js';
import { loadActiveSession, findResumableSessionForTask } from '../../core/studySession.js';
import { isChapterReadyForDiagnostic } from '../../core/chapterDiagnostic.js';
import { mountCourseReview } from './courseProbability.js';

function stripEmojiPrefix(text) {
  return String(text || '').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').trim();
}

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
    stat,
    done,
    wrong,
    due,
    mastered,
    isStarred,
    getNote,
    countDone,
    countMastered,
    chapterAccuracy,
    view,
    go,
    start,
    typeState,
    errState,
    chState,
    onNotify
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
  const repeatWrongQs = Q.filter((x) => (stat(x).errors || 0) >= 2).sort((a, b) => stat(b).errors - stat(a).errors);
  const starredQs = Q.filter((x) => isStarred(x.id));
  const notedQs = Q.filter((x) => Boolean(getNote(x.id)));
  const chNotesCount = Object.values(db.chNotes || {}).filter((v) => String(v || '').trim()).length;
  const totalNotesCount = notedQs.length + chNotesCount;
  const unseenQs = buckets.unseenIds.map(get).filter(Boolean);
  const next = (db.last && get(db.last) && !done(get(db.last)) ? get(db.last) : unseenQs[0]) || Q[0];

  const homeUi = (ctx.specialState._homeUi ||= { mode: 'practice', showRandPicker: false, randOnlyWeak: true });

  const examDate = getExamDate(meta.id);
  const days = daysUntil(examDate);
  const dayInfo =
    days === null
      ? ''
      : days > 0
        ? ` · 距考试${formatExamCountdown(days)}`
        : days === 0
          ? ' · 今日考试！已暂停新题，专注错题与收藏速览'
          : ' · 考试已结束（已退出自动冲刺，可手动继续复习）';

  // Read pinned today's tasks for this subject (P0 #3: fixed per-day targets; NEVER write single-subject plan into college scope!)
  const todayKey = getLocalDateKey();
  const activeScopeId = getPlanScopeId(meta.collegeId, loadUserProfile());
  const loadValidToday = (sc) => {
    const p = loadSavedDailyPlan(sc);
    return p && p.dateKey === todayKey && Array.isArray(p.tasks) ? p : null;
  };
  const todayPlan =
    loadValidToday(activeScopeId) ||
    loadValidToday(meta.collegeId) ||
    loadValidToday(null) ||
    generateDailyPlan({ subjectDataMap: { [meta.id]: ctx.data } });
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
  const scopeTag = [grade?.name, college?.shortName, meta.majorLabel].filter(Boolean).join(' · ');

  view(`
    <div class="studyPage practiceIntro">
      <section class="studyPanel">
        <div class="courseIdentity">
          ${renderBookCover(meta.id)}
          <div>
            <small>${esc(scopeTag)}${esc(dayInfo)}</small>
            <h1>${esc(cfg.heroTitle || meta.name)}</h1>
            <p>已练 ${n} / ${Q.length} 题 · 已掌握 ${m} 题 · ${CHAPTERS.length} 章${hasKaoyan ? ` · 含 ${Q.filter((x) => x.ky).length} 道考研题` : ''}${starredQs.length ? ` · 收藏 ${starredQs.length} 题` : ''}</p>
            ${progressTrack(pct)}
          </div>
        </div>
        <div class="courseActions">
          ${next ? `<button type="button" class="primary" id="btnContinueNext" title="${esc(next.chCode)} ${esc(next.t)}">${svgIcon('play', true)}<span>${n ? '继续顺序练习' : '开始顺序练习'}</span></button>` : ''}
          ${Q.length ? `<button type="button" id="btnStartReciteAll" title="直接统一显示每题答案与解析，支持逐题背诵或全览通背">${svgIcon('eye')}<span>背诵模式</span></button>` : ''}
          <button type="button" id="btnGoGuide">${svgIcon('book')}<span>章节精读</span></button>
          ${ctx.specialMeta ? `<button type="button" id="btnGoSpecial">${svgIcon('target')}<span>${esc(ctx.specialMeta.cta)}</span></button>` : ''}
          <button type="button" id="btnGoSprint">${svgIcon('rocket')}<span>冲刺规划</span></button>
        </div>
        <div class="heroToolRow" role="toolbar" aria-label="快捷工具">
          ${
            ctx.hasHomework
              ? `<button type="button" class="heroToolBtn" id="btnGoHomework">${svgIcon('notes')}<span>${esc(
                  stripEmojiPrefix(cfg.tabLabels?.homework || '课后作业')
                )}（${ctx.homeworkCount}）</span></button>`
              : ''
          }
          <button type="button" class="heroToolBtn" id="btnGoTypes">${svgIcon('layers')}<span>按题型汇总</span></button>
          <button type="button" class="heroToolBtn" id="btnOpenCheat" title="快捷键 Shift+C">${svgIcon('ruler')}<span>考场速查表</span></button>
          <button type="button" class="heroToolBtn" id="btnOpenCram">${svgIcon('printer')}<span>考前急救打印</span></button>
          ${
            EXAMPLES.length
              ? `<button type="button" class="heroToolBtn" id="btnGoExamples">${svgIcon('star')}<span>${esc(
                  stripEmojiPrefix(cfg.tabLabels?.examples || '重点例题')
                )}（${EXAMPLES.length}）</span></button>`
              : ''
          }
        </div>
      </section>
    </div>
    ${
      resumable
        ? `<section class="resumeBanner">
            <div class="between">
              <div>
                <span class="pill gold">中断学习可恢复</span>
                <b style="margin-left:6px">${esc(resumable.taskTitle || '上次未完成的练习队列')}</b>
                <div class="muted" style="font-size:13.5px">${
                  resumable.reciteMode
                    ? `背诵模式 · 第 ${resumable.idx + 1} / ${resumable.queue.length} 题 · 已背览 ${(resumable.recitedIds || []).length} 题${
                        resumable.ledger?.answered ? ` · 已答 ${resumable.ledger.answered} 题` : ''
                      }`
                    : `进度：第 ${resumable.idx + 1} / ${resumable.queue.length} 题 · 已有效作答 ${resumable.ledger?.answered || 0} 题`
                }</div>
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
          <a href="${meta.collegeId ? `#/college/${esc(meta.collegeId)}` : '#/'}" class="miniBtn" style="text-decoration:none">查看跨科总计划</a>
        </div>
      </div>
    </section>

    ${meta.id === 'probability' && cfg.courseReview ? '<div class="grid" id="courseReview"></div>' : ''}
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

    <section class="quickDockSection">
      <div class="quickPracticeDock">
        <button type="button" class="quickDockTile" id="dockStarred">
          <span class="qdIcon star">${svgIcon('star')}</span>
          <strong>收藏的题</strong>
          <small>${starredQs.length} 题</small>
        </button>
        <button type="button" class="quickDockTile" id="dockAllWrong">
          <span class="qdIcon bad">${svgIcon('close')}</span>
          <strong>所有错题</strong>
          <small>${wrongQs.length} 题</small>
        </button>
        <button type="button" class="quickDockTile" id="dockRepeatWrong">
          <span class="qdIcon repeat">${svgIcon('repeat')}</span>
          <strong>反复错题</strong>
          <small>${repeatWrongQs.length} 题 (错≥2次)</small>
        </button>
        <button type="button" class="quickDockTile ${homeUi.showRandPicker ? 'on' : ''}" id="dockRandPick">
          <span class="qdIcon rand">${svgIcon('shuffle')}</span>
          <strong>随机几题</strong>
          <small>自选 5–30 题</small>
        </button>
        <button type="button" class="quickDockTile" id="dockNotes">
          <span class="qdIcon note">${svgIcon('notes')}</span>
          <strong>笔记 / 词条</strong>
          <small>${totalNotesCount} 条</small>
        </button>
      </div>
      ${
        homeUi.showRandPicker
          ? `<div class="quickRandDrawer">
              <div class="between" style="flex-wrap:wrap;gap:8px">
                <div class="row">
                  <b class="row" style="gap:6px">${svgIcon('shuffle', false, 'ic-sm')}随机抽题速练：</b>
                  ${[5, 10, 15, 20, 30]
                    .map((cnt) => `<button type="button" class="miniBtn primary" data-rand-cnt="${cnt}">${cnt} 题</button>`)
                    .join('')}
                </div>
                <label class="row" style="font-size:13px;cursor:pointer;margin:0">
                  <input type="checkbox" id="chkRandOnlyWeak" ${homeUi.randOnlyWeak ? 'checked' : ''} style="width:auto;min-height:auto">
                  <span>优先抽未掌握 / 错题</span>
                </label>
              </div>
            </div>`
          : ''
      }
    </section>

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
      <div class="between" style="flex-wrap:wrap;gap:10px;margin-bottom:10px">
        <div>
          <h2 style="margin:0 0 2px">全书 ${CHAPTERS.length} 章 · 刷题与知识点双视角</h2>
          <small>${
            homeUi.mode === 'knowledge'
              ? '按章速览核心知识点与背诵进度，点击直达「知识点精读」开启一键挖空背诵'
              : '带「结」表示本章已全部练完，(已练/总题) 显示当前进度，红色标记建议优先补强'
          }</small>
        </div>
        <div class="segTabs">
          <button type="button" class="${homeUi.mode === 'practice' ? 'on' : ''}" data-home-chmode="practice">${svgIcon('notes', false, 'ic-sm')}基础知识（刷题）</button>
          <button type="button" class="${homeUi.mode === 'knowledge' ? 'on' : ''}" data-home-chmode="knowledge">${svgIcon('book', false, 'ic-sm')}知识点（背诵精读）</button>
        </div>
      </div>

      ${
        homeUi.mode === 'knowledge'
          ? `<div class="grid">
              ${CHAPTERS.map((c, idx) => {
                const secs = Array.isArray(c.studySections) ? c.studySections : [];
                const keys = secs.length
                  ? secs.map((s) => s.id)
                  : [...(c.focus || []).map((_, i) => `ch${c.ch}-f${i}`), ...(c.difficult || []).map((_, i) => `ch${c.ch}-d${i}`)];
                const kpMarks = db.kpMarks || {};
                const kpDone = keys.filter((k) => kpMarks[k] === 'done').length;
                const kpTotal = keys.length;
                const kpFinished = kpTotal > 0 && kpDone >= kpTotal;
                const statusTag = kpFinished
                  ? '<span class="chStatusBadge done">结</span>'
                  : kpDone > 0
                  ? `<span class="chStatusBadge prog">(${kpDone}/${kpTotal})</span>`
                  : `<span class="chStatusBadge idle">${kpTotal} 考点</span>`;
                const previewTitles = secs.length
                  ? secs.slice(0, 3).map((s) => s.title)
                  : (c.focus || []).slice(0, 3);
                return `
                  <section class="chapterCard">
                    <div class="between">
                      <div class="row">
                        ${statusTag}
                        <span class="pill">${esc(c.code)}</span>
                        ${secs.length ? `<span class="pill blue">${secs.length} 节精讲</span>` : ''}
                      </div>
                      <small>已背 ${kpDone}/${kpTotal}</small>
                    </div>
                    <h3 style="margin:8px 0 6px">${esc(c.title)}</h3>
                    ${
                      previewTitles.length
                        ? `<div class="homeKpPreview">${previewTitles
                            .map((t) => `<span class="homeKpChip">${esc(t.slice(0, 26))}${t.length > 26 ? '…' : ''}</span>`)
                            .join('')}</div>`
                        : ''
                    }
                    ${bar(kpDone, Math.max(1, kpTotal))}
                    <div class="row">
                      <button type="button" class="primary" data-ch-view="${idx}">${svgIcon('book', false, 'ic-sm')}进入本章精读</button>
                      <button type="button" data-ch-cloze="${idx}">${svgIcon('eyeOff', false, 'ic-sm')}直接挖空背诵</button>
                    </div>
                  </section>`;
              }).join('')}
            </div>`
          : `<div class="grid">
              ${CHAPTERS.map((c, idx) => {
                const a = byCh(c.ch);
                const d = countDone(a);
                const wCnt = a.filter(wrong).length;
                const acc = chapterAccuracy(c.ch);
                const finished = a.length > 0 && d >= a.length;
                const statusTag = finished
                  ? '<span class="chStatusBadge done">结</span>'
                  : d > 0
                  ? `<span class="chStatusBadge prog">(${d}/${a.length})</span>`
                  : '';
                const accBadge =
                  acc === null
                    ? ''
                    : `<span class="pill ${acc < 65 ? 'warn' : acc >= 85 ? 'ok' : 'blue'}">独立正确率 ${acc}%</span>`;
                const chDiag = isChapterReadyForDiagnostic(c, a, db);
                const diagBadge =
                  chDiag.latestRecord?.independentRate != null
                    ? `<span class="pill ${chDiag.latestRecord.independentRate >= 80 && !chDiag.latestRecord.roteGapDetected ? 'ok' : 'warn'}">闭卷诊断 ${chDiag.latestRecord.independentRate}%</span>`
                    : chDiag.recommended
                      ? '<span class="pill gold">可闭卷诊断</span>'
                      : '';
                return `
                  <section class="chapterCard ${wCnt >= 3 || (acc !== null && acc < 65) ? 'weakHighlight' : ''}">
                    <div class="between">
                      <div class="row">
                        ${statusTag}
                        <span class="pill">${esc(c.code)}</span>
                        ${accBadge}
                        ${diagBadge}
                        ${wCnt ? `<span class="pill warn">待巩固 ${wCnt}</span>` : ''}
                      </div>
                      <small>共 ${a.length} 题 · 已练 ${d}</small>
                    </div>
                    <h3 style="margin:8px 0 6px">${esc(c.title)}</h3>
                    ${bar(d, a.length)}
                    <div class="row">
                      <button type="button" class="primary" data-ch-start="${c.ch}" ${!a.length ? 'disabled' : ''}>刷本章题</button>
                      <button type="button" data-ch-recite="${c.ch}" ${!a.length ? 'disabled' : ''} title="直接统一显示本章全部答案与解析">${svgIcon('eye', false, 'ic-sm')}背本章</button>
                      ${wCnt ? `<button type="button" data-ch-wrong="${c.ch}">攻本章错题 (${wCnt})</button>` : ''}
                      <button type="button" data-ch-diag="${idx}" ${!a.length ? 'disabled' : ''}>${svgIcon('lock', false, 'ic-sm')}闭卷诊断</button>
                      <button type="button" data-ch-view="${idx}">${svgIcon('book', false, 'ic-sm')}精读本章</button>
                    </div>
                  </section>`;
              }).join('')}
            </div>`
      }
    </section>
  `);

  root.querySelector('#btnResumeSubSession')?.addEventListener('click', () => {
    if (resumable) ctx.resumeSession(resumable);
  });
  if (meta.id === 'probability' && cfg.courseReview) mountCourseReview(ctx);
  root.querySelector('#btnGoGuide')?.addEventListener('click', () => go('chapters'));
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
  root.querySelector('#btnStartReciteAll')?.addEventListener('click', () => {
    const startIdx = next ? Math.max(0, Q.indexOf(next)) : 0;
    start(ids(Q), startIdx, { reciteMode: true, taskTitle: `${meta.shortName} · 背诵模式` });
  });
  root.querySelector('#btnStartDue')?.addEventListener('click', () => start(ids(dueQs), 0, { taskTitle: `${meta.shortName} · 到期复习` }));
  root.querySelector('#btnGoErrors')?.addEventListener('click', () => go('errors'));
  root.querySelector('#btnStartStarred')?.addEventListener('click', () => start(ids(starredQs), 0, { taskTitle: `${meta.shortName} · 收藏夹巩固` }));
  root.querySelector('#btnStartDailySprint')?.addEventListener('click', () => {
    const t = subRemainingTasks[0];
    if (!t) return;
    const matched = findResumableSessionForTask(t, {
      scopeId: activeScopeId,
      collegeId: meta.collegeId,
      majorId: loadUserProfile()?.majorId || '',
      subjectDataMap: { [meta.id]: ctx.data },
      getExamDateFn: getExamDate,
      plan: todayPlan
    });
    if (matched?.session) {
      ctx.resumeSession(matched.session);
      return;
    }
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
  root.querySelectorAll('[data-ch-recite]').forEach((b) => {
    b.addEventListener('click', () => {
      const chNum = Number(b.dataset.chRecite);
      const chObj = CHAPTERS.find((c) => c.ch === chNum);
      start(ids(byCh(chNum)), 0, {
        reciteMode: true,
        taskTitle: `${meta.shortName} · ${chObj?.code || `第${chNum + 1}章`} 背诵模式`
      });
    });
  });
  root.querySelectorAll('[data-ch-wrong]').forEach((b) => {
    b.addEventListener('click', () => start(ids(byCh(Number(b.dataset.chWrong)).filter(wrong))));
  });
  root.querySelector('#dockStarred')?.addEventListener('click', () => {
    if (!starredQs.length) {
      onNotify('收藏夹还是空的，刷题时按 S 或点 ★ 即可收藏重点题');
      errState.filter = 'starred';
      go('errors');
      return;
    }
    start(ids(starredQs), 0, { taskTitle: `${meta.shortName} · 收藏夹巩固` });
  });
  root.querySelector('#dockAllWrong')?.addEventListener('click', () => {
    errState.filter = 'all';
    go('errors');
  });
  root.querySelector('#dockRepeatWrong')?.addEventListener('click', () => {
    if (!repeatWrongQs.length) {
      onNotify('太棒了！目前没有反复做错（错≥2次）的题目');
      errState.filter = 'repeat';
      go('errors');
      return;
    }
    start(ids(repeatWrongQs), 0, { taskTitle: `${meta.shortName} · 反复错题攻坚` });
  });
  root.querySelector('#dockRandPick')?.addEventListener('click', () => {
    homeUi.showRandPicker = !homeUi.showRandPicker;
    renderHomeView(ctx);
  });
  root.querySelector('#chkRandOnlyWeak')?.addEventListener('change', (e) => {
    homeUi.randOnlyWeak = Boolean(e.target.checked);
  });
  root.querySelectorAll('[data-rand-cnt]').forEach((b) => {
    b.addEventListener('click', () => {
      const cnt = Number(b.dataset.randCnt) || 10;
      const pool = homeUi.randOnlyWeak ? Q.filter((x) => !mastered(x)) : Q;
      const src = pool.length >= Math.min(cnt, Q.length) ? pool : Q;
      const pick = shuffle(ids(src)).slice(0, Math.min(cnt, src.length));
      if (!pick.length) {
        onNotify('当前暂无可抽题目');
        return;
      }
      homeUi.showRandPicker = false;
      start(pick, 0, { taskTitle: `${meta.shortName} · 随机 ${pick.length} 题速练` });
    });
  });
  root.querySelector('#dockNotes')?.addEventListener('click', () => {
    errState.filter = 'noted';
    go('errors');
  });
  root.querySelectorAll('[data-home-chmode]').forEach((b) => {
    b.addEventListener('click', () => {
      homeUi.mode = b.dataset.homeChmode;
      renderHomeView(ctx);
    });
  });
  root.querySelectorAll('[data-ch-view]').forEach((b) => {
    b.addEventListener('click', () => {
      chState.ch = Number(b.dataset.chView);
      chState.subView = 'guide';
      go('chapters');
    });
  });
  root.querySelectorAll('[data-ch-diag]').forEach((b) => {
    b.addEventListener('click', () => {
      const chObj = CHAPTERS[Number(b.dataset.chDiag)];
      if (chObj) ctx.openChapterDiagnostic?.(chObj);
    });
  });
  root.querySelectorAll('[data-ch-cloze]').forEach((b) => {
    b.addEventListener('click', () => {
      chState.ch = Number(b.dataset.chCloze);
      chState.subView = 'guide';
      chState.cloze = true;
      go('chapters');
    });
  });
}
