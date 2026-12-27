import { COLLEGES, REPO_CONFIG, getSubjectsByCollege } from '../subjects/registry.js';
import {
  getSubjectProgressSummary,
  computeDailyPlan,
  getExamDate,
  setExamDate,
  daysUntil
} from '../core/storage.js';
import { loadWikiDraft } from './wikiEditorModal.js';
import { esc } from '../core/render.js';

let lobbyFilter = 'all';
let lobbyQuery = '';
let lastCollegeId = null;

export function renderLobby(
  root,
  { college, onOpenSubject, onSwitchCollege, onBackColleges, onOpenSync, onNotify }
) {
  if (college?.id !== lastCollegeId) {
    lobbyFilter = 'all';
    lobbyQuery = '';
    lastCollegeId = college?.id || null;
  }

  const collegeSubjects = getSubjectsByCollege(college.id);
  const summaries = collegeSubjects.map((s) => {
    const prog = getSubjectProgressSummary(s.id, s.statsHint.questions);
    const plan = computeDailyPlan(s.id, s.statsHint.questions);
    const examDate = getExamDate(s.id);
    const days = daysUntil(examDate);
    const draft = loadWikiDraft(s.id);
    const wikiInfo = {
      teacher: draft?.teacher || s.wikiPreview?.teacher || '',
      major: draft?.major || s.wikiPreview?.major || '',
      studyDuration: draft?.studyDuration || s.wikiPreview?.studyDuration || '',
      examTag: s.wikiPreview?.examTag || ''
    };
    return { meta: s, prog, plan, examDate, days, wikiInfo };
  });

  const plannedSubjects = summaries
    .filter((x) => x.plan.hasWork && (x.days !== null || x.plan.reviewQuota > 0))
    .sort((a, b) => (a.days ?? 999) - (b.days ?? 999));

  const totalQ = summaries.reduce((n, x) => n + x.prog.total, 0);
  const totalDone = summaries.reduce((n, x) => n + x.prog.done, 0);
  const totalMastered = summaries.reduce((n, x) => n + x.prog.mastered, 0);
  const totalDue = summaries.reduce((n, x) => n + x.prog.due, 0);
  const totalWrong = summaries.reduce((n, x) => n + x.prog.wrong, 0);
  const readyCount = summaries.filter((x) => x.meta.status === 'ready').length;
  const overallPct = totalQ ? Math.round((totalDone / totalQ) * 100) : 0;

  const upcoming = summaries
    .filter((x) => x.days !== null && x.days >= 0)
    .sort((a, b) => a.days - b.days)[0];

  const kw = lobbyQuery.trim().toLowerCase();
  const visible = summaries.filter(({ meta, wikiInfo }) => {
    if (lobbyFilter === 'ready' && meta.status !== 'ready') return false;
    if (lobbyFilter === 'building' && meta.status !== 'building') return false;
    if (!kw) return true;
    return [meta.name, meta.shortName, meta.tagline, wikiInfo.teacher, wikiInfo.major, wikiInfo.examTag]
      .join(' ')
      .toLowerCase()
      .includes(kw);
  });

  const otherReadyCollege = COLLEGES.find(
    (c) => c.id !== college.id && getSubjectsByCollege(c.id).length > 0
  );
  const contributeUrl = `${REPO_CONFIG.url}/issues/new?title=${encodeURIComponent(
    `[科目共建] ${college.name} 新增科目`
  )}&body=${encodeURIComponent(
    `### 所属学院\n${college.name}\n\n### 科目名称\n\n### 题库或考试范围说明\n`
  )}`;

  const rerender = () =>
    renderLobby(root, { college, onOpenSubject, onSwitchCollege, onBackColleges, onOpenSync, onNotify });

  root.innerHTML = `
    <div class="collegeSwitchBar">
      <button type="button" class="miniBtn" id="btnAllColleges">‹ 全部学院</button>
      <div class="collegeSwitchPills" role="tablist" aria-label="快捷切换学院">
        ${COLLEGES.map((c) => {
          const cnt = getSubjectsByCollege(c.id).length;
          return `<button type="button" class="collegeSwitchPill ${c.id === college.id ? 'on' : ''}" data-switch-college="${esc(
            c.id
          )}">${esc(c.name)} <span>(${cnt})</span></button>`;
        }).join('')}
      </div>
    </div>

    <section class="lobbyMasthead" style="--c-brand:${college.theme.brand};--c-dark:${college.theme.brandDark}">
      <div class="lobbyMastMain">
        <div class="lobbyTitleRow">
          <h1>${esc(college.name)}</h1>
          <span class="lobbyVerPill">${
            collegeSubjects.length ? `${readyCount} / ${collegeSubjects.length} 科已上线` : '题库筹备中'
          }</span>
        </div>
        <p class="lobbySubtitle">${esc(college.tagline)}</p>
        <div class="lobbyMetrics">
          <div class="metricItem"><strong>${collegeSubjects.length}</strong><span>本院科目</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${totalQ}</strong><span>本院题库</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${totalDone}</strong><span>已练习</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${totalMastered}</strong><span>已掌握</span></div>
          ${
            upcoming
              ? `<div class="metricDivider"></div>
                 <div class="metricItem accent"><strong>${
                   upcoming.days === 0 ? '今天' : `${upcoming.days} 天`
                 }</strong><span>距 ${esc(upcoming.meta.shortName)} 考试</span></div>`
              : ''
          }
        </div>
      </div>

      <div class="lobbyMastSide">
        <div class="miniRing" style="--p:${overallPct}%" aria-label="本院总复习进度 ${overallPct}%">
          <div>
            <strong>${overallPct}%</strong>
            <span>本院进度</span>
          </div>
        </div>
        <button type="button" class="lobbySyncBtn" id="lobbySyncBtn">↻ 跨设备同步进度</button>
      </div>
    </section>

    ${
      plannedSubjects.length
        ? `<div class="lobbyDailyStrip">
            <div class="between" style="margin-bottom:8px">
              <strong>🎯 今日考前冲刺配额（按考试倒计时动态排程）</strong>
              <small>点击科目直接进入刷题总览一键开刷</small>
            </div>
            <div class="lobbyDailyGrid">
              ${plannedSubjects
                .map(
                  ({ meta, plan, days }) => `
                  <button type="button" class="dailyChipBtn" data-enter="${esc(meta.id)}" data-tab="home">
                    <b>${esc(meta.shortName)}${days !== null && days >= 0 ? ` · ${days === 0 ? '今天考' : `剩 ${days} 天`}` : ''}</b>
                    <small>${
                      [
                        plan.dailyNew ? `新题 ${plan.dailyNew}` : '',
                        plan.due ? `到期 ${plan.due}` : '',
                        plan.wrong ? `错题 ${plan.wrong}` : '',
                        plan.dueCards ? `闪卡 ${plan.dueCards}` : ''
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    }</small>
                  </button>`
                )
                .join('')}
            </div>
          </div>`
        : ''
    }

    ${
      totalDue || totalWrong
        ? `<div class="reviewNoticeStrip">
            <div class="reviewNoticeLeft">
              <span class="reviewDot"></span>
              <span>待处理复习：<b>${totalDue}</b> 道到期题 · <b>${totalWrong}</b> 道错题</span>
            </div>
            <div class="row">
              ${summaries
                .filter((x) => x.prog.due > 0 || x.prog.wrong > 0)
                .map(
                  (x) =>
                    `<button type="button" class="miniBtn" data-enter="${esc(x.meta.id)}" data-tab="home">${esc(
                      x.meta.shortName
                    )} (${x.prog.due ? `到期 ${x.prog.due}` : `错题 ${x.prog.wrong}`})</button>`
                )
                .join('')}
            </div>
          </div>`
        : ''
    }

    ${
      collegeSubjects.length
        ? `
          <div class="lobbyControls">
            <div class="segTabs" role="tablist" aria-label="科目筛选">
              <button type="button" class="${lobbyFilter === 'all' ? 'on' : ''}" data-filter="all">全部课程 (${
                collegeSubjects.length
              })</button>
              <button type="button" class="${lobbyFilter === 'ready' ? 'on' : ''}" data-filter="ready">完整题库 (${readyCount})</button>
              ${
                collegeSubjects.length - readyCount > 0
                  ? `<button type="button" class="${lobbyFilter === 'building' ? 'on' : ''}" data-filter="building">建设中 (${
                      collegeSubjects.length - readyCount
                    })</button>`
                  : ''
              }
            </div>
            <div class="lobbySearchBox">
              <span class="searchIcon" aria-hidden="true">⌕</span>
              <input type="search" id="lobbySearchInput" placeholder="搜索本院科目、题型、授课教师或专业..." value="${esc(
                lobbyQuery
              )}">
            </div>
          </div>

          <div class="courseGrid">
            ${
              visible.length
                ? visible
                    .map(({ meta, prog, examDate, days, wikiInfo }) => {
                      const isReady = meta.status === 'ready';
                      const dayText =
                        days === null
                          ? '设考试日'
                          : days > 0
                            ? `距考 ${days} 天`
                            : days === 0
                              ? '今日考试'
                              : '已考完';
                      const filledTags = [
                        wikiInfo.teacher ? `授课：${wikiInfo.teacher}` : '',
                        wikiInfo.major ? `专业：${wikiInfo.major}` : '',
                        wikiInfo.studyDuration ? `建议：${wikiInfo.studyDuration}` : ''
                      ].filter(Boolean);

                      return `
                        <article class="courseCard" style="--c-brand:${meta.theme.brand};--c-dark:${meta.theme.brandDark};--c-soft:${meta.theme.brandSoft};--c-border:${meta.theme.brandBorder}">
                          <div class="courseCardHead">
                            <div class="courseIdent" data-enter="${esc(meta.id)}" data-tab="overview" role="button" tabindex="0">
                              <div class="courseBadge">${esc(meta.badge)}</div>
                              <div class="courseTitleWrap">
                                <h3>${esc(meta.name)}</h3>
                                <div class="courseSubRow">
                                  <span class="liveDot ${isReady ? 'ready' : 'building'}"></span>
                                  <span class="courseStatusText">${esc(meta.statusLabel)}</span>
                                  ${
                                    wikiInfo.examTag
                                      ? `<span class="courseExamHint">${esc(wikiInfo.examTag)}</span>`
                                      : ''
                                  }
                                </div>
                              </div>
                            </div>

                            <label class="datePillBtn ${days !== null && days >= 0 && days <= 5 ? 'urgent' : ''} ${
                              examDate ? 'hasDate' : ''
                            }" title="点击设定或修改本科考试日期">
                              <span>📅 ${esc(dayText)}</span>
                              <input type="date" class="srDateInput" data-date-subject="${esc(meta.id)}" value="${esc(
                                examDate
                              )}" aria-label="设定${esc(meta.name)}考试日期">
                            </label>
                          </div>

                          <div class="courseCardBody" data-enter="${esc(meta.id)}" data-tab="overview" role="button" tabindex="0">
                            <p class="courseDesc">${esc(meta.tagline)}</p>

                            ${
                              filledTags.length
                                ? `<div class="courseWikiTags">${filledTags
                                    .map((t) => `<span class="courseWikiTag">${esc(t)}</span>`)
                                    .join('')}</div>`
                                : ''
                            }

                            <div class="courseStatBar">
                              <span><b>${prog.total}</b> 题</span>
                              <span class="statSep"></span>
                              <span><b>${meta.statsHint.chapters}</b> 章</span>
                              <span class="statSep"></span>
                              <span><b>${meta.statsHint.cards}</b> 张闪卡</span>
                              ${
                                prog.accuracy !== null
                                  ? `<span class="statSep"></span><span>正确率 <b>${prog.accuracy}%</b></span>`
                                  : ''
                              }
                              ${
                                prog.starred > 0
                                  ? `<span class="statSep"></span><span>★ <b>${prog.starred}</b></span>`
                                  : ''
                              }
                              ${
                                prog.wrong > 0
                                  ? `<span class="statSep"></span><span class="statWrong"><b>${prog.wrong}</b> 错题</span>`
                                  : ''
                              }
                            </div>

                            <div class="courseProgWrap">
                              <div class="courseProgTrack">
                                <div class="courseProgFill" style="width:${prog.pct}%"></div>
                              </div>
                              <span class="courseProgNum">${prog.pct}%</span>
                            </div>
                          </div>

                          <div class="courseCardFoot">
                            <button type="button" class="courseSecBtn" data-enter="${esc(meta.id)}" data-tab="overview">
                              课程主页 & 评论
                            </button>
                            <button type="button" class="coursePriBtn" data-enter="${esc(meta.id)}" data-tab="home">
                              ${prog.done > 0 ? '继续刷题' : '开始刷题'}
                            </button>
                          </div>
                        </article>
                      `;
                    })
                    .join('')
                : `<div class="lobbyEmpty">没有找到匹配的课程，请尝试清空搜索关键词。</div>`
            }
          </div>
        `
        : `
          <section class="collegeEmptyState">
            <div class="collegeEmptyBadge">${esc(college.badge)}</div>
            <h2>${esc(college.name)}题库筹备中</h2>
            <p class="muted">目前尚未录入本学院课程题库（当前 4 门已上线科目均归属于人工智能与低空技术学院）。欢迎学长学姐或任课班级同学提交历年真题、复习重点或直接提 PR 共建！</p>
            <div class="row" style="justify-content:center;margin-top:16px">
              <a class="extLinkBtn" href="${esc(contributeUrl)}" target="_blank" rel="noopener noreferrer">✏️ 发起本院科目共建 Issue ↗</a>
              ${
                otherReadyCollege
                  ? `<button type="button" class="primary" data-switch-college="${esc(
                      otherReadyCollege.id
                    )}">前往${esc(otherReadyCollege.name)}题库 →</button>`
                  : ''
              }
            </div>
          </section>
        `
    }

    <footer class="lobbyFooter">
      <div class="lobbyFooterItems">
        <div><strong>课程百科共建</strong><span>每门课均支持补充教师、专业与避坑攻略，审核后全站生效</span></div>
        <div><strong>独立互动评论区</strong><span>免注册无需 GitHub，直接在课程主页发布经验、点赞与楼中楼回复</span></div>
        <div><strong>离线 PWA · 多端同步</strong><span>纯本地存储，通过压缩进度码在手机与电脑间无冲突合并</span></div>
      </div>
      <a class="lobbyRepoLink" href="${esc(REPO_CONFIG.url)}" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>
    </footer>
  `;

  root.querySelector('#btnAllColleges')?.addEventListener('click', () => onBackColleges());

  root.querySelectorAll('[data-switch-college]').forEach((btn) => {
    btn.addEventListener('click', () => onSwitchCollege(btn.dataset.switchCollege));
  });

  root.querySelectorAll('[data-enter]').forEach((el) => {
    const goTarget = () => onOpenSubject(el.dataset.enter, el.dataset.tab || 'overview');
    el.addEventListener('click', goTarget);
    if (el.getAttribute('role') === 'button') {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          goTarget();
        }
      });
    }
  });

  root.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lobbyFilter = btn.dataset.filter;
      rerender();
    });
  });

  const searchInput = root.querySelector('#lobbySearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      lobbyQuery = e.target.value;
      rerender();
      const next = root.querySelector('#lobbySearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });
  }

  root.querySelector('#lobbySyncBtn')?.addEventListener('click', () => onOpenSync(null));

  root.querySelectorAll('[data-date-subject]').forEach((input) => {
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('change', () => {
      setExamDate(input.dataset.dateSubject, input.value);
      onNotify(input.value ? `已设定考试日期：${input.value}` : '已清除考试日期');
      rerender();
    });
  });
}
