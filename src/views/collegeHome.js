import { COLLEGES, SUBJECTS, REPO_CONFIG, getSubjectsByCollege } from '../subjects/registry.js';
import { getSubjectProgressSummary, getExamDate, daysUntil } from '../core/storage.js';
import { esc } from '../core/render.js';

export function renderCollegeHome(root, { onOpenCollege, onOpenSubject, onOpenSync }) {
  const collegeStats = COLLEGES.map((college) => {
    const subjects = getSubjectsByCollege(college.id);
    const summaries = subjects.map((s) => ({
      meta: s,
      prog: getSubjectProgressSummary(s.id, s.statsHint.questions),
      days: daysUntil(getExamDate(s.id))
    }));
    const totalQ = summaries.reduce((n, x) => n + x.prog.total, 0);
    const totalDone = summaries.reduce((n, x) => n + x.prog.done, 0);
    const totalMastered = summaries.reduce((n, x) => n + x.prog.mastered, 0);
    const totalCards = subjects.reduce((n, s) => n + (s.statsHint?.cards || 0), 0);
    const readyCount = subjects.filter((s) => s.status === 'ready').length;
    const pct = totalQ ? Math.round((totalDone / totalQ) * 100) : 0;
    const upcoming = summaries
      .filter((x) => x.days !== null && x.days >= 0)
      .sort((a, b) => a.days - b.days)[0];

    return {
      college,
      subjects,
      summaries,
      totalQ,
      totalDone,
      totalMastered,
      totalCards,
      readyCount,
      pct,
      upcoming
    };
  });

  const allTotalQ = collegeStats.reduce((n, c) => n + c.totalQ, 0);
  const allTotalDone = collegeStats.reduce((n, c) => n + c.totalDone, 0);
  const allTotalCards = collegeStats.reduce((n, c) => n + c.totalCards, 0);
  const allPct = allTotalQ ? Math.round((allTotalDone / allTotalQ) * 100) : 0;

  const contributeUrl = `${REPO_CONFIG.url}/issues/new?title=${encodeURIComponent(
    '[科目共建] 补充学院课程题库'
  )}&body=${encodeURIComponent(
    '### 所属学院\n数学与信息学院 / 人工智能与低空技术学院\n\n### 科目名称\n\n### 题库或重点说明\n'
  )}`;

  root.innerHTML = `
    <section class="lobbyMasthead collegeMasthead">
      <div class="lobbyMastMain">
        <div class="lobbyTitleRow">
          <h1>期末自习室 · 学院入口</h1>
          <span class="lobbyVerPill">${COLLEGES.length} 个学院 · ${SUBJECTS.length} 科题库</span>
        </div>
        <p class="lobbySubtitle">先选择你所在的学院，再进入对应学院的期末复习大厅。每个学院独立维护课程题库、课程百科与同学讨论区。</p>
        <div class="lobbyMetrics">
          <div class="metricItem"><strong>${COLLEGES.length}</strong><span>已接入学院</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${SUBJECTS.length}</strong><span>已上线科目</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${allTotalQ}</strong><span>全站总题库</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${allTotalCards}</strong><span>速记闪卡</span></div>
        </div>
      </div>

      <div class="lobbyMastSide">
        <div class="miniRing" style="--p:${allPct}%" aria-label="全站总复习进度 ${allPct}%">
          <div>
            <strong>${allPct}%</strong>
            <span>总进度</span>
          </div>
        </div>
        <button type="button" class="lobbySyncBtn" id="homeSyncBtn">↻ 跨设备同步进度</button>
      </div>
    </section>

    <div class="collegeSectionHead">
      <h2>选择所属学院</h2>
      <small>点击学院卡片进入对应学科自习大厅，或直接点选下方科目快捷直达</small>
    </div>

    <div class="collegeGrid">
      ${collegeStats
        .map(({ college, subjects, summaries, totalQ, totalCards, readyCount, pct, upcoming }) => {
          const hasSubjects = subjects.length > 0;
          return `
            <article class="collegeCard ${hasSubjects ? '' : 'isPlaceholder'}" style="--c-brand:${college.theme.brand};--c-dark:${college.theme.brandDark};--c-soft:${college.theme.brandSoft};--c-border:${college.theme.brandBorder}">
              <div class="collegeCardHead" data-open-college="${esc(college.id)}" role="button" tabindex="0">
                <div class="collegeIdent">
                  <div class="collegeBadge">${esc(college.badge)}</div>
                  <div class="collegeTitleWrap">
                    <h3>${esc(college.name)}</h3>
                    <div class="courseSubRow">
                      <span class="liveDot ${hasSubjects ? 'ready' : 'building'}"></span>
                      <span class="courseStatusText">${
                        hasSubjects ? `${readyCount} 科完整题库已上线` : '题库筹备中 · 欢迎共建'
                      }</span>
                      ${
                        upcoming
                          ? `<span class="courseExamHint">近期考试：${esc(upcoming.meta.shortName)} ${
                              upcoming.days === 0 ? '今天' : `剩 ${upcoming.days} 天`
                            }</span>`
                          : ''
                      }
                    </div>
                  </div>
                </div>
                <span class="collegeArrow" aria-hidden="true">→</span>
              </div>

              <div class="collegeCardBody">
                <p class="courseDesc">${esc(college.tagline)}</p>

                ${
                  hasSubjects
                    ? `<div class="collegeCourseChips">
                        ${summaries
                          .map(
                            ({ meta, prog }) =>
                              `<button type="button" class="collegeCourseChip" data-quick-subject="${esc(meta.id)}">
                                <b>${esc(meta.shortName)}</b>
                                <span>${prog.total} 题</span>
                              </button>`
                          )
                          .join('')}
                      </div>`
                    : `<div class="collegeEmptyHint">
                        当前暂无已录入科目，欢迎数学与信息学院同学提交试卷、重点或共同完善本院题库。
                      </div>`
                }

                <div class="courseStatBar">
                  <span><b>${subjects.length}</b> 门课程</span>
                  <span class="statSep"></span>
                  <span><b>${totalQ}</b> 道题目</span>
                  <span class="statSep"></span>
                  <span><b>${totalCards}</b> 张闪卡</span>
                </div>

                ${
                  hasSubjects
                    ? `<div class="courseProgWrap">
                        <div class="courseProgTrack">
                          <div class="courseProgFill" style="width:${pct}%"></div>
                        </div>
                        <span class="courseProgNum">${pct}%</span>
                      </div>`
                    : ''
                }
              </div>

              <div class="collegeCardFoot">
                ${
                  hasSubjects
                    ? `<button type="button" class="coursePriBtn collegeEnterFull" data-open-college="${esc(
                        college.id
                      )}">进入${esc(college.shortName)}学院大厅 →</button>`
                    : `<button type="button" class="courseSecBtn" data-open-college="${esc(
                        college.id
                      )}">查看学院大厅</button>
                       <a class="coursePriBtn collegeLinkBtn" href="${esc(
                         contributeUrl
                       )}" target="_blank" rel="noopener noreferrer">提交本院科目共建 ↗</a>`
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>

    <footer class="lobbyFooter">
      <div class="lobbyFooterItems">
        <div><strong>按学院模块化管理</strong><span>各学院独立展示本院课程与考情，互不干扰、随时一键切换</span></div>
        <div><strong>课程百科与讨论区</strong><span>每门课均内置课程百科、避坑攻略、点赞与楼中楼评论</span></div>
        <div><strong>离线 PWA · 多端同步</strong><span>刷题记录保存在本地，可通过压缩进度码跨设备无冲突合并</span></div>
      </div>
      <a class="lobbyRepoLink" href="${esc(REPO_CONFIG.url)}" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>
    </footer>
  `;

  root.querySelectorAll('[data-open-college]').forEach((el) => {
    const goCollege = () => onOpenCollege(el.dataset.openCollege);
    el.addEventListener('click', goCollege);
    if (el.getAttribute('role') === 'button') {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          goCollege();
        }
      });
    }
  });

  root.querySelectorAll('[data-quick-subject]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onOpenSubject(btn.dataset.quickSubject, 'overview');
    });
  });

  root.querySelector('#homeSyncBtn')?.addEventListener('click', () => onOpenSync(null));
}
