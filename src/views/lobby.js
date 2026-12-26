import { SUBJECTS, REPO_CONFIG } from '../subjects/registry.js';
import {
  getSubjectProgressSummary,
  getExamDate,
  setExamDate,
  daysUntil
} from '../core/storage.js';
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
    <div class="hero hubHero">
      <div class="hubHeroMain">
        <div class="hubEyebrow">FINAL EXAM HUB · 期末自习室与课程百科</div>
        <h1>多科目期末复习大厅</h1>
        <p class="hubLead">集课程百科、学长学姐避坑经验、互动讨论区与离线题库刷题于一体。点开任意科目先看考情与评价，再一键开刷。</p>

        <div class="hubKpiGrid">
          <div class="hubKpi">
            <strong>${totalQ}</strong>
            <span>全站收录题目</span>
          </div>
          <div class="hubKpi">
            <strong>${totalDone}</strong>
            <span>已练习题目</span>
          </div>
          <div class="hubKpi">
            <strong>${totalMastered}</strong>
            <span>已掌握题数</span>
          </div>
          <div class="hubKpi">
            <strong>${readyCount} / ${SUBJECTS.length}</strong>
            <span>完整上线科目</span>
          </div>
        </div>

        <div class="row" style="margin-top:18px">
          <button type="button" class="cta" data-enter="maogai" data-tab="overview">进入毛概课程主页 →</button>
          <button type="button" class="ghost" data-enter="english-translation" data-tab="overview">大学英语（翻译）120题</button>
          <button type="button" class="ghost" id="lobbySyncBtn">↻ 跨设备同步进度</button>
        </div>
      </div>

      <div class="hubHeroSide">
        <div class="ring" style="--p:${overallPct}%">
          <div>${overallPct}%<small>总复习进度</small></div>
        </div>
        <div class="hubCountdownPill">
          ${
            upcoming
              ? `📅 最近考试：<b>${esc(upcoming.meta.shortName)}</b> · ${
                  upcoming.days === 0 ? '就在今天' : `还剩 ${upcoming.days} 天`
                }`
              : '📅 可在下方科目卡设定考试日'
          }
        </div>
      </div>
    </div>

    ${
      totalDue || totalWrong
        ? `<section class="quickStrip">
            <div class="between">
              <div>
                <strong>今日复习提醒</strong>
                <small style="display:block">全站当前有 <b>${totalDue}</b> 道到期复习题、<b>${totalWrong}</b> 道待巩固错题</small>
              </div>
              <div class="row">
                ${summaries
                  .filter((x) => x.prog.due > 0 || x.prog.wrong > 0)
                  .map(
                    (x) =>
                      `<button type="button" class="miniBtn" data-enter="${esc(x.meta.id)}" data-tab="home">${esc(
                        x.meta.shortName
                      )} · ${x.prog.due ? `到期 ${x.prog.due}` : `错题 ${x.prog.wrong}`}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </section>`
        : ''
    }

    <div class="lobbyToolbar between">
      <div class="row">
        <h2 style="margin:0">全部科目模块</h2>
        <div class="segTabs" role="tablist" aria-label="科目状态筛选">
          <button type="button" class="${lobbyFilter === 'all' ? 'on' : ''}" data-filter="all">全部 (${
            SUBJECTS.length
          })</button>
          <button type="button" class="${lobbyFilter === 'ready' ? 'on' : ''}" data-filter="ready">完整题库 (${readyCount})</button>
          <button type="button" class="${lobbyFilter === 'building' ? 'on' : ''}" data-filter="building">建设中 (${
            SUBJECTS.length - readyCount
          })</button>
        </div>
      </div>
      <div class="lobbySearchWrap">
        <input type="search" id="lobbySearchInput" placeholder="搜索科目、授课教师、专业..." value="${esc(lobbyQuery)}">
      </div>
    </div>

    <div class="subjectGrid">
      ${
        visible.length
          ? visible
              .map(({ meta, prog, examDate, days, wikiInfo }) => {
                const isReady = meta.status === 'ready';
                const dayBadge =
                  days === null
                    ? '未设考试日'
                    : days > 0
                      ? `距考 ${days} 天`
                      : days === 0
                        ? '今日考试'
                        : '已过考试日';
                return `
                  <article class="subjectCard" style="--card-brand:${meta.theme.brand};--card-soft:${meta.theme.brandSoft};--card-dark:${meta.theme.brandDark}">
                    <div class="subjectAccentBar"></div>
                    <div class="subjectCardBody">
                      <div class="between subjectCardTop">
                        <div class="row subjectIdentity" data-enter="${esc(meta.id)}" data-tab="overview" role="button" tabindex="0">
                          <span class="subjectIcon">${esc(meta.badge)}</span>
                          <div>
                            <h3 class="subjectName">${esc(meta.name)}</h3>
                            <span class="statusPill ${isReady ? 'ready' : 'building'}">${esc(meta.statusLabel)}</span>
                          </div>
                        </div>
                        <span class="dayTag ${days !== null && days >= 0 && days <= 5 ? 'urgent' : ''}">${esc(
                          dayBadge
                        )}</span>
                      </div>

                      <p class="subjectTagline">${esc(meta.tagline)}</p>

                      <div class="wikiChipRow">
                        <span class="wikiChip ${wikiInfo.teacher ? 'filled' : ''}">👨‍🏫 教师：${esc(
                          wikiInfo.teacher || '待补充'
                        )}</span>
                        <span class="wikiChip ${wikiInfo.major ? 'filled' : ''}">🎓 专业：${esc(
                          wikiInfo.major || '待补充'
                        )}</span>
                        <span class="wikiChip ${wikiInfo.studyDuration ? 'filled' : ''}">⏱️ 复习：${esc(
                          wikiInfo.studyDuration || '待补充'
                        )}</span>
                      </div>

                      <div class="subjectMetaRow">
                        <div><b>${prog.total}</b><span>题库</span></div>
                        <div><b>${meta.statsHint.chapters}</b><span>章节</span></div>
                        <div><b>${meta.statsHint.cards}</b><span>闪卡</span></div>
                        <div><b>${prog.exams}</b><span>模考</span></div>
                      </div>

                      <div class="progressLine">
                        <div class="between">
                          <small>已练 ${prog.done} / ${prog.total} 题 · 掌握 ${prog.mastered}</small>
                          <small><b>${prog.pct}%</b></small>
                        </div>
                        <div class="bar"><div style="width:${prog.pct}%;background:var(--card-brand)"></div></div>
                      </div>

                      <div class="between subjectActions">
                        <label class="datePickLabel" title="设定本科考试日期">
                          <span>考试日</span>
                          <input type="date" class="dateInput" data-date-subject="${esc(meta.id)}" value="${esc(
                            examDate
                          )}">
                        </label>
                        <div class="row">
                          <button type="button" class="miniBtn" data-enter="${esc(meta.id)}" data-tab="overview">课程百科</button>
                          <button type="button" class="primary subjectEnterBtn" data-enter="${esc(
                            meta.id
                          )}" data-tab="home">${prog.done > 0 ? '继续刷题 →' : '开始刷题 →'}</button>
                        </div>
                      </div>
                    </div>
                  </article>
                `;
              })
              .join('')
          : `<section style="grid-column:1/-1;text-align:center"><p class="muted">没有找到匹配的科目，试试清空搜索词。</p></section>`
      }
    </div>

    <section class="hubFooterCard">
      <div class="between" style="margin-bottom:14px">
        <h2 style="margin:0">自习室特色与共建说明</h2>
        <a class="extLinkBtn" href="${esc(REPO_CONFIG.url)}" target="_blank" rel="noopener noreferrer">访问 GitHub 仓库 ↗</a>
      </div>
      <div class="guideGrid3">
        <div class="infoTile">
          <h3>📚 课程百科共建</h3>
          <p>每门课点开先进入「课程主页」，支持补充授课老师、适用专业、是否只考题库与复习时长，提交后由管理员审核通过自动生效。</p>
        </div>
        <div class="infoTile">
          <h3>💬 科目独立讨论区</h3>
          <p>每科内置基于 GitHub Discussions 的互动评论区，支持点赞与楼中楼回复，方便交流真题勘误、老师画重点与考前答疑。</p>
        </div>
        <div class="infoTile">
          <h3>📱 离线 PWA + 跨设备同步</h3>
          <p>支持添加到手机/平板主屏幕离线刷题。右上角 <b>↻ 同步进度</b> 可生成压缩进度码，在多台设备间无冲突双向合并刷题记录。</p>
        </div>
      </div>
    </section>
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
    input.addEventListener('change', () => {
      setExamDate(input.dataset.dateSubject, input.value);
      onNotify(input.value ? `已设定考试日期：${input.value}` : '已清除考试日期');
      renderLobby(root, { onOpenSubject, onOpenSync, onNotify });
    });
  });
}
