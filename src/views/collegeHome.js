import { GRADES, COLLEGES, SUBJECTS, REPO_CONFIG, getSubjectsByCollege } from '../subjects/registry.js';
import {
  hasUserProfile,
  formatProfileFull,
  getScopedSubjectsForCollege
} from '../core/userProfile.js';
import { getSubjectProgressSummary, getExamDate, daysUntil } from '../core/storage.js';
import { formatExamCountdown } from '../core/dateUtils.js';
import { esc } from '../core/render.js';

export function renderCollegeHome(root, { profile = null, onOpenCollege, onOpenSubject, onOpenIdentity, onOpenSync }) {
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
    '### 所属学院\n人工智能与低空技术学院 / 数学与信息学院\n\n### 适用年级与专业\n大二上 / 具体专业\n\n### 科目名称\n\n### 题库或重点说明\n'
  )}`;

  const hasId = hasUserProfile(profile);
  const mySubjects = hasId ? getScopedSubjectsForCollege(profile.collegeId, profile) : [];

  root.innerHTML = `
    <section class="lobbyMasthead collegeMasthead">
      <div class="lobbyMastMain">
        <div class="lobbyTitleRow">
          <h1>期末自习室 · 学院入口大厅</h1>
          <span class="lobbyVerPill">${GRADES.map((g) => g.name).join(' / ')} · ${COLLEGES.length} 个学院 · ${SUBJECTS.length} 科已上线</span>
        </div>
        <p class="lobbySubtitle">请先选择你所在的学院，进入该学院专属的独立学习大厅（今日学习、分专业课程目录、复习中心、学习统计与自律成就均按学院独立隔离，互不干扰）。</p>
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

    <section class="identityBanner ${hasId ? 'isSet' : ''}">
      ${
        hasId
          ? `<div class="identityBannerMain">
              <span class="pill ok">🎓 已绑定我的学生身份</span>
              <div>
                <strong>${esc(formatProfileFull(profile))}</strong>
                <small class="muted">已自动为你匹配 ${mySubjects.length} 门课程：${mySubjects.map((s) => esc(s.shortName)).join('、')}</small>
              </div>
            </div>
            <div class="row">
              <button type="button" class="miniBtn" id="homeEditIdentityBtn">修改年级 / 专业</button>
              <button type="button" class="primary" id="homeEnterMyCollegeBtn">直接进入我的专属大厅 →</button>
            </div>`
          : `<div class="identityBannerMain">
              <span class="pill gold">🎓 推荐先选身份</span>
              <div>
                <strong>选择你的年级、学院与专业</strong>
                <small class="muted">选好后将自动为你匹配本专业必修课与通用课，隐藏无关专业课程并生成专属每日计划</small>
              </div>
            </div>
            <div class="row">
              <button type="button" class="primary" id="homePickIdentityBtn">🎓 立即选择我的身份</button>
            </div>`
      }
    </section>

    <div class="collegeSectionHead">
      <h2>选择所属学院 · 进入专属学习界面</h2>
      <small>当前所有题库面向 <b>大二上</b> 学期；各学院拥有独立的今日学习计划与分专业课程空间</small>
    </div>

    <div class="collegeGrid">
      ${collegeStats
        .map(({ college, subjects, summaries, totalQ, totalCards, readyCount, pct, upcoming }) => {
          const hasSubjects = subjects.length > 0;
          const majors = college.majors || [];

          const chipsHtml = majors.length
            ? majors
                .map((m) => {
                  const subList = summaries.filter((x) => x.meta.majorId === m.id);
                  if (!subList.length) return '';
                  return `
                    <div class="collegePortalMajorRow">
                      <span class="courseMajorPill ${m.isGeneral ? 'isGeneral' : ''}">${esc(m.shortName)}</span>
                      <div class="collegeCourseChips">
                        ${subList
                          .map(
                            ({ meta, prog }) =>
                              `<button type="button" class="collegeCourseChip" data-quick-subject="${esc(meta.id)}">
                                <b>${esc(meta.shortName)}</b>
                                <span>${prog.total} 题</span>
                              </button>`
                          )
                          .join('')}
                      </div>
                    </div>
                  `;
                })
                .join('')
            : `<div class="collegeCourseChips">
                ${summaries
                  .map(
                    ({ meta, prog }) =>
                      `<button type="button" class="collegeCourseChip" data-quick-subject="${esc(meta.id)}">
                        <b>${esc(meta.shortName)}</b>
                        <span>${prog.total} 题</span>
                      </button>`
                  )
                  .join('')}
              </div>`;

          return `
            <article class="collegeCard ${hasSubjects ? '' : 'isPlaceholder'}" style="--c-brand:${college.theme.brand};--c-dark:${college.theme.brandDark};--c-soft:${college.theme.brandSoft};--c-border:${college.theme.brandBorder}">
              <div class="collegeCardHead" data-open-college="${esc(college.id)}" role="button" tabindex="0">
                <div class="collegeIdent">
                  <div class="collegeBadge">${esc(college.badge)}</div>
                  <div class="collegeTitleWrap">
                    <div class="row" style="gap:6px">
                      <h3>${esc(college.name)}</h3>
                      <span class="courseGradePill">大二上</span>
                    </div>
                    <div class="courseSubRow">
                      <span class="liveDot ${hasSubjects ? 'ready' : 'building'}"></span>
                      <span class="courseStatusText">${
                        hasSubjects ? `${readyCount} 科完整题库已上线` : '题库筹备中 · 欢迎共建'
                      }</span>
                      ${
                        upcoming
                          ? `<span class="courseExamHint">近期考试：${esc(upcoming.meta.shortName)} ${esc(
                              formatExamCountdown(upcoming.days)
                            )}</span>`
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
                    ? chipsHtml
                    : `<div class="collegeEmptyHint">当前暂无已录入科目，欢迎提交试卷与重点共同完善。</div>`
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
                <button type="button" class="courseSecBtn" data-open-college="${esc(college.id)}" data-open-tab="courses">
                  本院课程目录
                </button>
                <button type="button" class="coursePriBtn" data-open-college="${esc(college.id)}" data-open-tab="today">
                  进入${esc(college.shortName)}大厅 →
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>

    <footer class="lobbyFooter">
      <div class="lobbyFooterItems">
        <div><strong>分学院独立空间</strong><span>每个学院独立展示今日学习计划、本院课程与统计分析，随时一键切换学院</span></div>
        <div><strong>分年级 · 分专业</strong><span>当前面向大二上学生，清晰区分通识通用课与专业必修课</span></div>
        <div><strong>离线 PWA · 多端同步</strong><span>刷题记录保存在本地，支持压缩进度码跨设备无冲突合并</span></div>
      </div>
      <div class="row">
        <a class="lobbyRepoLink" href="${esc(contributeUrl)}" target="_blank" rel="noopener noreferrer">提交新科目共建 ↗</a>
        <a class="lobbyRepoLink" href="${esc(REPO_CONFIG.url)}" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>
      </div>
    </footer>
  `;

  root.querySelectorAll('[data-open-college]').forEach((el) => {
    const goCollege = () => onOpenCollege(el.dataset.openCollege, el.dataset.openTab || 'today');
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
  root.querySelector('#homePickIdentityBtn')?.addEventListener('click', () => onOpenIdentity?.());
  root.querySelector('#homeEditIdentityBtn')?.addEventListener('click', () => onOpenIdentity?.());
  root.querySelector('#homeEnterMyCollegeBtn')?.addEventListener('click', () => {
    if (profile?.collegeId) onOpenCollege(profile.collegeId, 'today');
  });
}
