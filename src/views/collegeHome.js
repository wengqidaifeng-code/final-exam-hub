import { GRADES, COLLEGES, SUBJECTS, REPO_CONFIG, getSubjectsByCollege, getSubjectMeta } from '../subjects/registry.js';
import {
  hasUserProfile,
  formatProfileFull,
  getScopedSubjectsForCollege
} from '../core/userProfile.js';
import { getSubjectProgressSummary, getExamDate, setExamDate, daysUntil } from '../core/storage.js';
import {
  loadPlannerConfig,
  savePlannerConfig,
  reconcileExamDateAcrossSavedPlans
} from '../core/studyPlanner.js';
import { formatExamCountdown } from '../core/dateUtils.js';
import { CAMPUS_SVG } from '../core/campusIllustration.js';
import { svgIcon } from '../core/uiAssets.js';
import { esc } from '../core/escape.js';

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

  const contributeUrl = `${REPO_CONFIG.url}/issues/new?title=${encodeURIComponent(
    '[科目共建] 补充学院课程题库'
  )}&body=${encodeURIComponent(
    '### 所属学院\n人工智能与低空技术学院 / 数学与信息学院\n\n### 适用年级与专业\n大二上 / 具体专业\n\n### 科目名称\n\n### 题库或重点说明\n'
  )}`;

  const hasId = hasUserProfile(profile);
  const mySubjects = hasId ? getScopedSubjectsForCollege(profile.collegeId, profile) : [];
  const cfg = loadPlannerConfig();
  const quickMinutesOptions = [5, 15, 25, 45, 60];
  let selectedQuickSubId = (hasId && mySubjects[0]?.id) || SUBJECTS[0]?.id || 'maogai';
  let selectedQuickMinutes = quickMinutesOptions.includes(cfg.dailyMinutes) ? cfg.dailyMinutes : 45;
  let selectedQuickExamDate = getExamDate(selectedQuickSubId);

  root.innerHTML = `
    <section class="onboardQuickCard" aria-labelledby="welcomeTitle">
      <div class="onboardScene campusScene">
        ${CAMPUS_SVG}
        <div>
          <h1 id="welcomeTitle">今天先学哪一门？</h1>
          <p>选好科目和时间，定下今天的复习计划。</p>
        </div>
      </div>
      <div class="onboardForm">
        <div class="onboardFields">
          <label for="onboardSubjectSel">复习科目
            <select id="onboardSubjectSel">
              ${SUBJECTS.map(
                (s) =>
                  `<option value="${esc(s.id)}" ${s.id === selectedQuickSubId ? 'selected' : ''}>${esc(s.name)}${
                    s.majorLabel ? `（${esc(s.majorLabel)}）` : ''
                  }</option>`
              ).join('')}
            </select>
          </label>
          <label for="onboardExamDate"><span>考试日期 <small>选填</small></span>
            <input type="date" id="onboardExamDate" value="${esc(selectedQuickExamDate)}">
          </label>
        </div>
        <div role="group" aria-labelledby="timeChoicesTitle">
          <div id="timeChoicesTitle">每日学习时间 <small>（分钟）</small></div>
          <div class="onboardMinutes">
            ${quickMinutesOptions.map((m) =>
              `<button type="button" data-onboard-min="${m}" aria-label="${m} 分钟" aria-pressed="${selectedQuickMinutes === m}">${m}</button>`
            ).join('')}
          </div>
        </div>
        <div class="onboardActions">
          <button type="button" class="primary" id="btnOnboardStart">进入今日计划 ${svgIcon('next')}</button>
          <button type="button" class="secondaryBtn" id="btnOnboardTryFew">查看课程</button>
        </div>
        <div class="onboardLinks">
          <button type="button" class="flatBtn" id="homeSyncBtn">${svgIcon('sync')}同步已有记录</button>
          ${
            hasId
              ? `<button type="button" class="flatBtn" id="homeEditIdentityBtn">${svgIcon('hat')}${esc(formatProfileFull(profile))}（修改）</button>`
              : `<button type="button" class="flatBtn" id="homePickIdentityBtn">${svgIcon('hat')}按专业匹配</button>`
          }
          <button type="button" class="flatBtn" id="btnOnboardSkip">浏览学院 ${svgIcon('down')}</button>
        </div>
      </div>
    </section>

    <div class="collegeSectionHead" id="collegePortalSection">
      <h2>学院课程</h2>
      <small>${GRADES.map((g) => g.name).join(' / ')} · 各学院单独记录学习进度</small>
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
                    </div>
                    <div class="courseSubRow">
                      <span class="liveDot ${hasSubjects ? 'ready' : 'building'}"></span>
                      <span class="courseStatusText">${
                        hasSubjects ? `${readyCount} 门课程可练习` : '题库筹备中 · 欢迎共建'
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
                <span class="collegeArrow" aria-hidden="true">${svgIcon('next')}</span>
              </div>

              <div class="collegeCardBody">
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
        <div><strong>分学院独立空间</strong><span>每个学院独立隔离今日学习计划、执行率、低状态日与周复盘</span></div>
        <div><strong>离线可用 · 隐私本地</strong><span>题库与学习记录全部保留在本机，支持压缩进度码跨设备合并</span></div>
        <div><strong>真实数据驱动</strong><span>所有推荐、短订正与隔日独立验证均可追溯到真实作答事件</span></div>
      </div>
      <div class="row">
        <a class="lobbyRepoLink" href="${esc(contributeUrl)}" target="_blank" rel="noopener noreferrer">提交新科目共建 ↗</a>
        <a class="lobbyRepoLink" href="${esc(REPO_CONFIG.url)}" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>
      </div>
    </footer>
  `;

  const subSel = root.querySelector('#onboardSubjectSel');
  const dateInp = root.querySelector('#onboardExamDate');

  subSel?.addEventListener('change', () => {
    selectedQuickSubId = subSel.value;
    selectedQuickExamDate = getExamDate(selectedQuickSubId);
    if (dateInp) dateInp.value = selectedQuickExamDate;
  });

  dateInp?.addEventListener('change', () => {
    selectedQuickExamDate = dateInp.value || '';
  });

  root.querySelectorAll('[data-onboard-min]').forEach((b) => {
    b.addEventListener('click', () => {
      selectedQuickMinutes = Number(b.dataset.onboardMin) || 45;
      root.querySelectorAll('[data-onboard-min]').forEach((x) => {
        x.setAttribute('aria-pressed', String(Number(x.dataset.onboardMin) === selectedQuickMinutes));
      });
    });
  });

  const persistOnboardSelection = () => {
    const nextCfg = loadPlannerConfig();
    nextCfg.dailyMinutes = selectedQuickMinutes;
    savePlannerConfig(nextCfg);
    if (selectedQuickSubId && selectedQuickExamDate !== getExamDate(selectedQuickSubId)) {
      setExamDate(selectedQuickSubId, selectedQuickExamDate);
      reconcileExamDateAcrossSavedPlans(selectedQuickSubId);
    }
  };

  root.querySelector('#btnOnboardStart')?.addEventListener('click', () => {
    persistOnboardSelection();
    const meta = getSubjectMeta(selectedQuickSubId);
    const targetCollegeId = meta?.collegeId || profile?.collegeId || COLLEGES[0].id;
    onOpenCollege(targetCollegeId, 'today');
  });

  root.querySelector('#btnOnboardTryFew')?.addEventListener('click', () => {
    persistOnboardSelection();
    onOpenSubject(selectedQuickSubId, 'home');
  });

  root.querySelector('#btnOnboardSkip')?.addEventListener('click', () => {
    root.querySelector('#collegePortalSection')?.scrollIntoView({ behavior: 'smooth' });
  });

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
}
