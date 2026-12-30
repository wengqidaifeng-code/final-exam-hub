import {
  GRADES,
  COLLEGES,
  REPO_CONFIG,
  getGradeMeta,
  getMajorMeta,
  getSubjectsByCollege,
  isSubjectApplicableToMajor
} from '../subjects/registry.js';
import { loadUserProfile, hasUserProfile, formatProfileShort } from '../core/userProfile.js';
import {
  getSubjectProgressSummary,
  getExamDate,
  setExamDate,
  daysUntil
} from '../core/storage.js';
import { reconcileExamDateAcrossSavedPlans } from '../core/studyPlanner.js';
import { formatExamCountdown } from '../core/dateUtils.js';
import { loadWikiDraft } from './wikiEditorModal.js';
import { esc } from '../core/escape.js';
import { renderBookCover, svgIcon } from '../core/uiAssets.js';

let lastCollegeId = null;
let lobbyGrade = 'all';
let lobbyMajor = 'all';
let lobbyQuery = '';

function renderCourseCard({ meta, prog, examDate, days, wikiInfo, gradeMeta, majorMeta }) {
  const isReady = meta.status === 'ready';
  const dayText = formatExamCountdown(days);
  const filledTags = [
    wikiInfo.teacher ? `授课：${wikiInfo.teacher}` : '',
    wikiInfo.studyDuration ? `建议：${wikiInfo.studyDuration}` : ''
  ].filter(Boolean);

  const midAction = meta.hasSpecial
    ? `<button type="button" class="courseSecBtn" data-enter="${esc(meta.id)}" data-tab="special">专项工作台</button>`
    : `<button type="button" class="courseSecBtn" data-enter="${esc(meta.id)}" data-tab="chapters">${svgIcon('book', false, 'ic-sm')}<span>知识精读</span></button>`;

  return `
    <article class="courseCard" style="--c-brand:${meta.theme.brand};--c-dark:${meta.theme.brandDark};--c-soft:${meta.theme.brandSoft};--c-border:${meta.theme.brandBorder}">
      <div class="courseCardHead">
        <div class="courseIdent" data-enter="${esc(meta.id)}" data-tab="overview" role="button" tabindex="0">
          ${renderBookCover(meta.id)}
          <div class="courseTitleWrap">
            <h3>${esc(meta.name)}</h3>
            <div class="courseSubRow">
              <span class="liveDot ${isReady ? 'ready' : 'building'}"></span>
              ${gradeMeta ? `<span class="courseGradePill">${esc(gradeMeta.shortName)}</span>` : ''}
              ${
                majorMeta
                  ? `<span class="courseMajorPill ${majorMeta.isGeneral ? 'isGeneral' : ''}">${esc(
                      meta.majorLabel || majorMeta.name
                    )}</span>`
                  : ''
              }
              ${
                wikiInfo.examTag
                  ? `<span class="courseExamHint">${esc(wikiInfo.examTag)}</span>`
                  : `<span class="courseStatusText">${esc(meta.statusLabel)}</span>`
              }
            </div>
          </div>
        </div>

        <label class="datePillBtn ${days !== null && days >= 0 && days <= 5 ? 'urgent' : ''} ${
          examDate ? 'hasDate' : ''
        }" title="点击设定或修改本科考试日期">
          <span class="row" style="gap:5px">${svgIcon('calendar', false, 'ic-xs')}${esc(dayText)}</span>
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
          <span>掌握 <b>${prog.masteryPct}%</b></span>
          ${
            prog.accuracy !== null
              ? `<span class="statSep"></span><span>独立正确率 <b>${prog.accuracy}%</b></span>`
              : ''
          }
          ${
            prog.starred > 0
              ? `<span class="statSep"></span><span>★ <b>${prog.starred}</b></span>`
              : ''
          }
          ${
            prog.wrong > 0
              ? `<span class="statSep"></span><span class="statWrong"><b>${prog.wrong}</b> 待巩固</span>`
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
        ${midAction}
        <button type="button" class="coursePriBtn" data-enter="${esc(meta.id)}" data-tab="home">
          ${prog.done > 0 ? '继续刷题' : '开始刷题'}
        </button>
      </div>
    </article>
  `;
}

export function renderLobby(
  root,
  { college, profile = loadUserProfile(), onOpenSubject, onSwitchCollege, onBackColleges, onOpenIdentity, onOpenSync, onNotify }
) {
  const isMyCollegeWithMajor = Boolean(
    hasUserProfile(profile) && profile.collegeId === college.id && profile.majorId
  );

  if (college?.id !== lastCollegeId) {
    lobbyGrade = hasUserProfile(profile) && profile.collegeId === college.id && profile.gradeId ? profile.gradeId : 'all';
    lobbyMajor = isMyCollegeWithMajor ? 'mine' : 'all';
    lobbyQuery = '';
    lastCollegeId = college?.id || null;
  }
  if (lobbyMajor === 'mine' && !isMyCollegeWithMajor) {
    lobbyMajor = 'all';
  }

  const collegeSubjects = getSubjectsByCollege(college.id);
  const availableMajors = college.majors || [];
  const availableGrades = GRADES.filter((g) => collegeSubjects.some((s) => s.gradeId === g.id));

  const summaries = collegeSubjects.map((s) => {
    const prog = getSubjectProgressSummary(s.id, s.statsHint.questions);
    const examDate = getExamDate(s.id);
    const days = daysUntil(examDate);
    const draft = loadWikiDraft(s.id);
    const gradeMeta = getGradeMeta(s.gradeId);
    const majorMeta = getMajorMeta(s.collegeId, s.majorId);
    const wikiInfo = {
      teacher: draft?.teacher || s.wikiPreview?.teacher || '',
      major: draft?.major || s.wikiPreview?.major || '',
      studyDuration: draft?.studyDuration || s.wikiPreview?.studyDuration || '',
      examTag: s.wikiPreview?.examTag || ''
    };
    return { meta: s, prog, examDate, days, wikiInfo, gradeMeta, majorMeta };
  });

  const gradeScoped = lobbyGrade === 'all' ? summaries : summaries.filter((x) => x.meta.gradeId === lobbyGrade);
  const selectedMajorMeta = availableMajors.find((m) => m.id === lobbyMajor) || null;
  const scoped =
    lobbyMajor === 'all'
      ? gradeScoped
      : lobbyMajor === 'mine'
        ? gradeScoped.filter((x) => isSubjectApplicableToMajor(x.meta, profile.majorId))
        : selectedMajorMeta && !selectedMajorMeta.isGeneral
          ? gradeScoped.filter((x) => isSubjectApplicableToMajor(x.meta, lobbyMajor))
          : gradeScoped.filter((x) => x.meta.majorId === lobbyMajor);

  const totalQ = scoped.reduce((n, x) => n + x.prog.total, 0);
  const totalDone = scoped.reduce((n, x) => n + x.prog.done, 0);
  const totalMastered = scoped.reduce((n, x) => n + x.prog.mastered, 0);
  const totalDue = scoped.reduce((n, x) => n + x.prog.due, 0);
  const totalWrong = scoped.reduce((n, x) => n + x.prog.wrong, 0);
  const readyCount = scoped.filter((x) => x.meta.status === 'ready').length;
  const overallPct = totalQ ? Math.round((totalDone / totalQ) * 100) : 0;

  const upcoming = scoped
    .filter((x) => x.days !== null && x.days >= 0)
    .sort((a, b) => a.days - b.days)[0];

  const kw = lobbyQuery.trim().toLowerCase();
  const visible = scoped.filter(({ meta, wikiInfo, gradeMeta, majorMeta }) => {
    if (!kw) return true;
    return [
      meta.name,
      meta.shortName,
      meta.tagline,
      gradeMeta?.name || '',
      majorMeta?.name || '',
      majorMeta?.shortName || '',
      meta.majorLabel || '',
      wikiInfo.teacher,
      wikiInfo.major,
      wikiInfo.examTag
    ]
      .join(' ')
      .toLowerCase()
      .includes(kw);
  });

  const rerender = () =>
    renderLobby(root, { college, profile, onOpenSubject, onSwitchCollege, onBackColleges, onOpenIdentity, onOpenSync, onNotify });

  let coursesBodyHtml = '';
  if (!visible.length) {
    coursesBodyHtml = `<div class="lobbyEmpty">没有找到匹配的课程，请尝试切换筛选条件或清空搜索关键词。</div>`;
  } else if (
    availableMajors.length > 0 &&
    (lobbyMajor === 'all' || lobbyMajor === 'mine' || (selectedMajorMeta && !selectedMajorMeta.isGeneral))
  ) {
    const subGroups = availableMajors
      .map((m) => ({
        major: m,
        subItems: visible.filter((x) => x.meta.majorId === m.id)
      }))
      .filter((g) => g.subItems.length > 0);
    const uncategorized = visible.filter((x) => !x.meta.majorId);
    if (uncategorized.length) {
      subGroups.push({ major: { id: '_other', name: '其他课程', isGeneral: false }, subItems: uncategorized });
    }
    coursesBodyHtml = subGroups
      .map(
        ({ major, subItems }) => `
          <div class="lobbyMajorGroup">
            <div class="lobbyMajorSubHead">
              <span class="courseMajorPill ${major.isGeneral ? 'isGeneral' : ''}">${
                major.isGeneral ? `${svgIcon('pin', false, 'ic-xs')}<span>通用</span>` : `${svgIcon('bolt', false, 'ic-xs')}<span>专业</span>`
              }</span>
              <h3>${esc(major.name)}</h3>
              <small class="muted">${subItems.length} 门课程 · ${subItems.reduce(
                (n, x) => n + x.prog.total,
                0
              )} 题</small>
            </div>
            <div class="courseGrid">
              ${subItems.map(renderCourseCard).join('')}
            </div>
          </div>
        `
      )
      .join('');
  } else {
    coursesBodyHtml = `<div class="courseGrid">${visible.map(renderCourseCard).join('')}</div>`;
  }

  root.innerHTML = `
    <div class="collegeSwitchBar">
      <button type="button" class="miniBtn" id="btnAllColleges">‹ 全部学院入口</button>
      <div class="collegeSwitchPills" role="tablist" aria-label="快捷切换学院">
        ${COLLEGES.map((c) => {
          const cnt = getSubjectsByCollege(c.id).length;
          return `<button type="button" class="collegeSwitchPill ${c.id === college.id ? 'on' : ''}" data-switch-college="${esc(
            c.id
          )}">${esc(c.name)} <span>(${cnt})</span></button>`;
        }).join('')}
      </div>
      <button type="button" class="miniBtn" id="btnLobbyIdentity">
        ${hasUserProfile(profile) ? `🎓 ${esc(formatProfileShort(profile))} · 修改` : '🎓 选择年级/专业'}
      </button>
    </div>

    <section class="lobbyMasthead" style="--c-brand:${college.theme.brand};--c-dark:${college.theme.brandDark}">
      <div class="lobbyMastMain">
        <div class="lobbyTitleRow">
          <h1>${esc(college.name)} · 课程目录</h1>
          <span class="lobbyVerPill">${availableGrades.map((g) => g.name).join(' / ')} · ${readyCount} / ${
            collegeSubjects.length
          } 科已上线</span>
        </div>
        <p class="lobbySubtitle">${esc(college.tagline)}</p>
        <div class="lobbyMetrics">
          <div class="metricItem"><strong>${collegeSubjects.length}</strong><span>本院科目</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${totalQ}</strong><span>本院题库</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${totalDone}</strong><span>已练习</span></div>
          <div class="metricDivider"></div>
          <div class="metricItem"><strong>${totalMastered}</strong><span>严格掌握</span></div>
          ${
            upcoming
              ? `<div class="metricDivider"></div>
                 <div class="metricItem accent"><strong>${esc(formatExamCountdown(upcoming.days))}</strong><span>${esc(upcoming.meta.shortName)} 考试</span></div>`
              : ''
          }
        </div>
      </div>

      <div class="lobbyMastSide">
        <div class="miniRing" style="--p:${overallPct}%" aria-label="本院复习总进度 ${overallPct}%">
          <div>
            <strong>${overallPct}%</strong>
            <span>本院进度</span>
          </div>
        </div>
        <button type="button" class="lobbySyncBtn" id="lobbySyncBtn">↻ 跨设备同步进度</button>
      </div>
    </section>

    ${
      totalDue || totalWrong
        ? `<div class="reviewNoticeStrip">
            <div class="reviewNoticeLeft">
              <span class="reviewDot"></span>
              <span>本院待处理复习：<b>${totalDue}</b> 道已到期题 · <b>${totalWrong}</b> 道待巩固错题</span>
            </div>
            <div class="row">
              ${scoped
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

    <div class="lobbyFilterPanel">
      <div class="lobbyFilterRow">
        <div class="lobbyFilterGroup">
          <span class="lobbyFilterLabel">年级</span>
          <div class="segTabs collegeFilterTabs" role="tablist" aria-label="按年级筛选">
            <button type="button" class="${lobbyGrade === 'all' ? 'on' : ''}" data-grade="all">全部 (${collegeSubjects.length})</button>
            ${availableGrades
              .map((g) => {
                const cnt = collegeSubjects.filter((s) => s.gradeId === g.id).length;
                return `<button type="button" class="${lobbyGrade === g.id ? 'on' : ''}" data-grade="${esc(g.id)}">${esc(g.name)} (${cnt})</button>`;
              })
              .join('')}
          </div>
        </div>

        ${
          availableMajors.length
            ? `<div class="lobbyFilterGroup">
                <span class="lobbyFilterLabel">专业</span>
                <div class="segTabs collegeFilterTabs" role="tablist" aria-label="按专业筛选">
                  ${
                    isMyCollegeWithMajor
                      ? `<button type="button" class="${lobbyMajor === 'mine' ? 'on' : ''}" data-major="mine">🎯 我的专业含通用 (${
                          gradeScoped.filter((x) => x.meta.majorId === profile.majorId || x.meta.majorId === 'general').length
                        })</button>`
                      : ''
                  }
                  <button type="button" class="${lobbyMajor === 'all' ? 'on' : ''}" data-major="all">全部 (${gradeScoped.length})</button>
                  ${availableMajors
                    .map((m) => {
                      const cnt = m.isGeneral
                        ? gradeScoped.filter((x) => x.meta.majorId === m.id).length
                        : gradeScoped.filter((x) => x.meta.majorId === m.id || x.meta.majorId === 'general').length;
                      return `<button type="button" class="${lobbyMajor === m.id ? 'on' : ''}" data-major="${esc(
                        m.id
                      )}">${esc(m.name)} (${cnt})</button>`;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <div class="lobbySearchBox">
          <span class="searchIcon" aria-hidden="true">⌕</span>
          <input type="search" id="lobbySearchInput" placeholder="搜索本院科目、题型、专业或教师..." value="${esc(
            lobbyQuery
          )}">
        </div>
      </div>
    </div>

    ${coursesBodyHtml}

    <footer class="lobbyFooter">
      <div class="lobbyFooterItems">
        <div><strong>${esc(college.name)}专属大厅</strong><span>只展示本院课程与进度，随时可通过顶部切换其他学院</span></div>
        <div><strong>智能复习与自律</strong><span>时间预算规划、闭卷隔日复测、热力图与真实成就系统</span></div>
        <div><strong>离线 PWA · 多端同步</strong><span>纯本地存储，通过压缩进度码在手机与电脑间无冲突合并</span></div>
      </div>
      <a class="lobbyRepoLink" href="${esc(REPO_CONFIG.url)}" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>
    </footer>
  `;

  root.querySelector('#btnAllColleges')?.addEventListener('click', () => onBackColleges?.());
  root.querySelector('#btnLobbyIdentity')?.addEventListener('click', () => onOpenIdentity?.());
  root.querySelectorAll('[data-switch-college]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.switchCollege !== college.id) onSwitchCollege?.(btn.dataset.switchCollege);
    });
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

  root.querySelectorAll('[data-grade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lobbyGrade = btn.dataset.grade;
      rerender();
    });
  });

  root.querySelectorAll('[data-major]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lobbyMajor = btn.dataset.major;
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
      reconcileExamDateAcrossSavedPlans(input.dataset.dateSubject);
      onNotify(input.value ? `已设定考试日期：${input.value}` : '已清除考试日期');
      rerender();
    });
  });
}
