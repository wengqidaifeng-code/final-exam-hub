import { SUBJECTS, REPO_CONFIG } from '../subjects/registry.js';
import {
  getSubjectProgressSummary,
  getExamDate,
  setExamDate,
  daysUntil
} from '../core/storage.js';
import { formatExamCountdown } from '../core/dateUtils.js';
import { loadWikiDraft } from './wikiEditorModal.js';
import { esc } from '../core/render.js';

let lobbyFilter = 'all';
let lobbyQuery = '';

export function renderLobby(root, { onOpenSubject, onOpenSync, onNotify }) {
  const summaries = SUBJECTS.map((s) => {
    const prog = getSubjectProgressSummary(s.id, s.statsHint.questions);
    const examDate = getExamDate(s.id);
    const days = daysUntil(examDate);
    const draft = loadWikiDraft(s.id);
    const wikiInfo = {
      teacher: draft?.teacher || s.wikiPreview?.teacher || '',
      major: draft?.major || s.wikiPreview?.major || '',
      studyDuration: draft?.studyDuration || s.wikiPreview?.studyDuration || '',
      examTag: s.wikiPreview?.examTag || ''
    };
    return { meta: s, prog, examDate, days, wikiInfo };
  });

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

  root.innerHTML = `
    <section class="lobbyMasthead">
      <div class="lobbyMastMain">
        <div class="lobbyTitleRow">
          <h1>全部课程题库</h1>
          <span class="lobbyVerPill">${readyCount} / ${SUBJECTS.length} 科已上线</span>
        </div>
        <p class="lobbySubtitle">按学科组织的期末题库、公式闪卡、专项工作台、课程百科与同学讨论区。可直接设置每门课考试日期。</p>
        <div class="lobbyMetrics">
          <div class="metricItem"><strong>${totalQ}</strong><span>全站题库</span></div>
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
        <div class="miniRing" style="--p:${overallPct}%" aria-label="全站总复习进度 ${overallPct}%">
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

    <div class="lobbyControls">
      <div class="segTabs" role="tablist" aria-label="科目筛选">
        <button type="button" class="${lobbyFilter === 'all' ? 'on' : ''}" data-filter="all">全部课程 (${
          SUBJECTS.length
        })</button>
        <button type="button" class="${lobbyFilter === 'ready' ? 'on' : ''}" data-filter="ready">完整题库 (${readyCount})</button>
      </div>
      <div class="lobbySearchBox">
        <span class="searchIcon" aria-hidden="true">⌕</span>
        <input type="search" id="lobbySearchInput" placeholder="搜索科目、题型、授课教师或专业..." value="${esc(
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
                const dayText = formatExamCountdown(days);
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
                      <button type="button" class="courseSecBtn" data-enter="${esc(meta.id)}" data-tab="special">
                        专项工作台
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

    <footer class="lobbyFooter">
      <div class="lobbyFooterItems">
        <div><strong>课程百科共建</strong><span>每门课均支持补充教师、专业与避坑攻略，审核后全站生效</span></div>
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

  root.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lobbyFilter = btn.dataset.filter;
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
