import {
  GRADES,
  COLLEGES,
  SUBJECTS,
  REPO_CONFIG,
  getGradeMeta,
  getCollegeMeta,
  getMajorMeta
} from '../subjects/registry.js';
import {
  getSubjectProgressSummary,
  getExamDate,
  setExamDate,
  daysUntil
} from '../core/storage.js';
import { formatExamCountdown } from '../core/dateUtils.js';
import { loadWikiDraft } from './wikiEditorModal.js';
import { esc } from '../core/render.js';

const COLLEGE_PREF_KEY = 'feh-selected-college-v1';
const GRADE_PREF_KEY = 'feh-selected-grade-v1';
const MAJOR_PREF_KEY = 'feh-selected-major-v1';

function loadPref(key, allowed) {
  try {
    const v = localStorage.getItem(key);
    if (v === 'all' || allowed.includes(v)) return v;
  } catch {
    // ignore
  }
  return 'all';
}

function savePref(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore
  }
}

let lobbyGrade = loadPref(GRADE_PREF_KEY, GRADES.map((g) => g.id));
let lobbyCollege = loadPref(COLLEGE_PREF_KEY, COLLEGES.map((c) => c.id));
let lobbyMajor = loadPref(
  MAJOR_PREF_KEY,
  COLLEGES.flatMap((c) => (c.majors || []).map((m) => m.id))
);
let lobbyQuery = '';

function renderCourseCard({ meta, prog, examDate, days, wikiInfo, gradeMeta, collegeMeta, majorMeta }) {
  const isReady = meta.status === 'ready';
  const dayText = formatExamCountdown(days);
  const filledTags = [
    wikiInfo.teacher ? `授课：${wikiInfo.teacher}` : '',
    wikiInfo.studyDuration ? `建议：${wikiInfo.studyDuration}` : ''
  ].filter(Boolean);

  const midAction = meta.hasSpecial
    ? `<button type="button" class="courseSecBtn" data-enter="${esc(meta.id)}" data-tab="special">专项工作台</button>`
    : meta.handbookUrl
      ? `<a class="courseSecBtn courseLinkAction" href="${esc(meta.handbookUrl)}" target="_blank" rel="noopener noreferrer">📘 原版手册 ↗</a>`
      : `<button type="button" class="courseSecBtn" data-enter="${esc(meta.id)}" data-tab="exams">仿真模考</button>`;

  return `
    <article class="courseCard" style="--c-brand:${meta.theme.brand};--c-dark:${meta.theme.brandDark};--c-soft:${meta.theme.brandSoft};--c-border:${meta.theme.brandBorder}">
      <div class="courseCardHead">
        <div class="courseIdent" data-enter="${esc(meta.id)}" data-tab="overview" role="button" tabindex="0">
          <div class="courseBadge">${esc(meta.badge)}</div>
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
                  : collegeMeta
                    ? `<span class="courseCollegePill" style="--col-bg:${collegeMeta.theme.brandSoft};--col-fg:${collegeMeta.theme.brandDark};--col-bd:${collegeMeta.theme.brandBorder}">${esc(
                        collegeMeta.shortName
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

export function renderLobby(root, { onOpenSubject, onOpenSync, onNotify }) {
  const summaries = SUBJECTS.map((s) => {
    const prog = getSubjectProgressSummary(s.id, s.statsHint.questions);
    const examDate = getExamDate(s.id);
    const days = daysUntil(examDate);
    const draft = loadWikiDraft(s.id);
    const gradeMeta = getGradeMeta(s.gradeId);
    const collegeMeta = getCollegeMeta(s.collegeId);
    const majorMeta = getMajorMeta(s.collegeId, s.majorId);
    const wikiInfo = {
      teacher: draft?.teacher || s.wikiPreview?.teacher || '',
      major: draft?.major || s.wikiPreview?.major || '',
      studyDuration: draft?.studyDuration || s.wikiPreview?.studyDuration || '',
      examTag: s.wikiPreview?.examTag || ''
    };
    return { meta: s, prog, examDate, days, wikiInfo, gradeMeta, collegeMeta, majorMeta };
  });

  const activeCollege = lobbyCollege === 'all' ? null : getCollegeMeta(lobbyCollege);
  const availableMajors = activeCollege?.majors || [];
  if (lobbyMajor !== 'all' && !availableMajors.some((m) => m.id === lobbyMajor)) {
    lobbyMajor = 'all';
    savePref(MAJOR_PREF_KEY, 'all');
  }

  const gradeScoped = lobbyGrade === 'all' ? summaries : summaries.filter((x) => x.meta.gradeId === lobbyGrade);
  const collegeScoped =
    lobbyCollege === 'all' ? gradeScoped : gradeScoped.filter((x) => x.meta.collegeId === lobbyCollege);
  const scoped =
    lobbyMajor === 'all' ? collegeScoped : collegeScoped.filter((x) => x.meta.majorId === lobbyMajor);

  const totalQ = scoped.reduce((n, x) => n + x.prog.total, 0);
  const totalDone = scoped.reduce((n, x) => n + x.prog.done, 0);
  const totalMastered = scoped.reduce((n, x) => n + x.prog.mastered, 0);
  const totalDue = scoped.reduce((n, x) => n + x.prog.due, 0);
  const totalWrong = scoped.reduce((n, x) => n + x.prog.wrong, 0);
  const readyCount = scoped.filter((x) => x.meta.status === 'ready').length;
  const overallPct = totalQ ? Math.round((totalDone / totalQ) * 100) : 0;
  const activeGrade = lobbyGrade === 'all' ? null : getGradeMeta(lobbyGrade);

  const upcoming = scoped
    .filter((x) => x.days !== null && x.days >= 0)
    .sort((a, b) => a.days - b.days)[0];

  const kw = lobbyQuery.trim().toLowerCase();
  const visible = scoped.filter(({ meta, wikiInfo, gradeMeta, collegeMeta, majorMeta }) => {
    if (!kw) return true;
    return [
      meta.name,
      meta.shortName,
      meta.tagline,
      gradeMeta?.name || '',
      collegeMeta?.name || '',
      collegeMeta?.shortName || '',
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

  const groupedByCollege = COLLEGES.map((col) => ({
    college: col,
    items: visible.filter((x) => x.meta.collegeId === col.id)
  })).filter((g) => g.items.length > 0);

  root.innerHTML = `
    <section class="lobbyMasthead" ${
      activeCollege
        ? `style="--c-brand:${activeCollege.theme.brand};--c-dark:${activeCollege.theme.brandDark}"`
        : ''
    }>
      <div class="lobbyMastMain">
        <div class="lobbyTitleRow">
          <h1>${activeCollege ? esc(activeCollege.name) : '全部课程题库 · 分年级分学院目录'}</h1>
          <span class="lobbyVerPill">${activeGrade ? esc(activeGrade.name) : `${GRADES.map((g) => g.name).join(' / ')}`} · ${readyCount} / ${scoped.length} 科已上线</span>
        </div>
        <p class="lobbySubtitle">${
          activeCollege
            ? esc(activeCollege.tagline)
            : '按年级、学院与专业/通用课清晰分类的期末题库、速记闪卡、交互式复习手册与同学讨论区。'
        }</p>
        <div class="lobbyMetrics">
          <div class="metricItem"><strong>${totalQ}</strong><span>当前范围题库</span></div>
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
        <div class="miniRing" style="--p:${overallPct}%" aria-label="复习总进度 ${overallPct}%">
          <div>
            <strong>${overallPct}%</strong>
            <span>总进度</span>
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
              <span>待处理复习：<b>${totalDue}</b> 道已到期题 · <b>${totalWrong}</b> 道待巩固错题</span>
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
          <div class="segTabs collegeFilterTabs" role="tablist" aria-label="按年级筛选课程">
            <button type="button" class="${lobbyGrade === 'all' ? 'on' : ''}" data-grade="all">全部 (${SUBJECTS.length})</button>
            ${GRADES.map((g) => {
              const cnt = SUBJECTS.filter((s) => s.gradeId === g.id).length;
              return `<button type="button" class="${lobbyGrade === g.id ? 'on' : ''}" data-grade="${esc(g.id)}">${esc(g.name)} (${cnt})</button>`;
            }).join('')}
          </div>
        </div>

        <div class="lobbyFilterGroup">
          <span class="lobbyFilterLabel">学院</span>
          <div class="segTabs collegeFilterTabs" role="tablist" aria-label="按学院筛选课程">
            <button type="button" class="${lobbyCollege === 'all' ? 'on' : ''}" data-college="all">全部学院 (${gradeScoped.length})</button>
            ${COLLEGES.map((col) => {
              const cnt = gradeScoped.filter((x) => x.meta.collegeId === col.id).length;
              return `<button type="button" class="${lobbyCollege === col.id ? 'on' : ''}" data-college="${esc(
                col.id
              )}">${esc(col.name)} (${cnt})</button>`;
            }).join('')}
          </div>
        </div>

        <div class="lobbySearchBox">
          <span class="searchIcon" aria-hidden="true">⌕</span>
          <input type="search" id="lobbySearchInput" placeholder="搜索年级、学院、专业、科目或教师..." value="${esc(
            lobbyQuery
          )}">
        </div>
      </div>

      ${
        availableMajors.length
          ? `<div class="lobbyFilterRow lobbyMajorBar">
              <div class="lobbyFilterGroup">
                <span class="lobbyFilterLabel">专业</span>
                <div class="segTabs collegeFilterTabs" role="tablist" aria-label="按专业筛选课程">
                  <button type="button" class="${lobbyMajor === 'all' ? 'on' : ''}" data-major="all">全部 (${collegeScoped.length})</button>
                  ${availableMajors
                    .map((m) => {
                      const cnt = collegeScoped.filter((x) => x.meta.majorId === m.id).length;
                      return `<button type="button" class="${lobbyMajor === m.id ? 'on' : ''}" data-major="${esc(
                        m.id
                      )}">${esc(m.name)} (${cnt})</button>`;
                    })
                    .join('')}
                </div>
              </div>
            </div>`
          : ''
      }
    </div>

    ${
      groupedByCollege.length
        ? groupedByCollege
            .map(({ college, items }) => {
              const colQ = items.reduce((n, x) => n + x.prog.total, 0);
              const colCards = items.reduce((n, x) => n + (x.meta.statsHint?.cards || 0), 0);
              const colGrades = [...new Set(items.map((x) => x.gradeMeta?.name).filter(Boolean))];
              const colMajors = college.majors || [];

              let bodyHtml = '';
              if (colMajors.length > 0 && lobbyMajor === 'all') {
                const subGroups = colMajors
                  .map((m) => ({
                    major: m,
                    subItems: items.filter((x) => x.meta.majorId === m.id)
                  }))
                  .filter((g) => g.subItems.length > 0);
                const uncategorized = items.filter((x) => !x.meta.majorId);
                if (uncategorized.length) {
                  subGroups.push({
                    major: { id: '_other', name: '其他课程', isGeneral: false },
                    subItems: uncategorized
                  });
                }

                bodyHtml = subGroups
                  .map(
                    ({ major, subItems }) => `
                      <div class="lobbyMajorGroup">
                        <div class="lobbyMajorSubHead">
                          <span class="courseMajorPill ${major.isGeneral ? 'isGeneral' : ''}">${
                            major.isGeneral ? '📌 通用' : '⚡ 专业'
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
                bodyHtml = `<div class="courseGrid">${items.map(renderCourseCard).join('')}</div>`;
              }

              return `
                <section class="lobbyCollegeSection" style="--c-brand:${college.theme.brand};--c-dark:${college.theme.brandDark};--c-soft:${college.theme.brandSoft};--c-border:${college.theme.brandBorder}">
                  <div class="lobbyCollegeHead">
                    <div class="lobbyCollegeIdent">
                      <span class="lobbyCollegeBadge">${esc(college.badge)}</span>
                      <div>
                        <div class="row" style="gap:6px">
                          <h2>${esc(college.name)}</h2>
                          ${colGrades.map((gn) => `<span class="courseGradePill">${esc(gn)}</span>`).join('')}
                        </div>
                        <p>${esc(college.tagline)}</p>
                      </div>
                    </div>
                    <div class="lobbyCollegeStats">
                      <span><b>${items.length}</b> 门课程</span>
                      <span><b>${colQ}</b> 道题</span>
                      <span><b>${colCards}</b> 张闪卡</span>
                    </div>
                  </div>
                  ${bodyHtml}
                </section>
              `;
            })
            .join('')
        : `<div class="lobbyEmpty">没有找到匹配的课程，请尝试切换年级/学院/专业或清空搜索关键词。</div>`
    }

    <footer class="lobbyFooter">
      <div class="lobbyFooterItems">
        <div><strong>分年级 · 分学院 · 分专业</strong><span>当前已上线大二上 ${SUBJECTS.length} 科，支持通识通用课与专业必修课清晰区分</span></div>
        <div><strong>智能复习与自律</strong><span>跨科目时间预算规划、闭卷隔日复测、热力图与真实成就系统</span></div>
        <div><strong>离线 PWA · 多端同步</strong><span>纯本地存储，通过压缩进度码在手机与电脑间无冲突合并</span></div>
      </div>
      <a class="lobbyRepoLink" href="${esc(REPO_CONFIG.url)}" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>
    </footer>
  `;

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
      savePref(GRADE_PREF_KEY, lobbyGrade);
      renderLobby(root, { onOpenSubject, onOpenSync, onNotify });
    });
  });

  root.querySelectorAll('[data-college]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lobbyCollege = btn.dataset.college;
      lobbyMajor = 'all';
      savePref(COLLEGE_PREF_KEY, lobbyCollege);
      savePref(MAJOR_PREF_KEY, 'all');
      renderLobby(root, { onOpenSubject, onOpenSync, onNotify });
    });
  });

  root.querySelectorAll('[data-major]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lobbyMajor = btn.dataset.major;
      savePref(MAJOR_PREF_KEY, lobbyMajor);
      renderLobby(root, { onOpenSubject, onOpenSync, onNotify });
    });
  });

  const searchInput = root.querySelector('#lobbySearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      lobbyQuery = e.target.value;
      renderLobby(root, { onOpenSubject, onOpenSync, onNotify });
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
      renderLobby(root, { onOpenSubject, onOpenSync, onNotify });
    });
  });
}
