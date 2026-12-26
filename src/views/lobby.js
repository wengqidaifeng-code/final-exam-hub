import { SUBJECTS } from '../subjects/registry.js';
import {
  getSubjectProgressSummary,
  getExamDate,
  setExamDate,
  daysUntil
} from '../core/storage.js';
import { esc } from '../core/render.js';

export function renderLobby(root, { onOpenSubject, onOpenSync, onNotify }) {
  const summaries = SUBJECTS.map((s) => {
    const prog = getSubjectProgressSummary(s.id, s.statsHint.questions);
    const examDate = getExamDate(s.id);
    const days = daysUntil(examDate);
    return { meta: s, prog, examDate, days };
  });

  const totalQ = summaries.reduce((n, x) => n + x.prog.total, 0);
  const totalDone = summaries.reduce((n, x) => n + x.prog.done, 0);
  const totalMastered = summaries.reduce((n, x) => n + x.prog.mastered, 0);
  const totalDue = summaries.reduce((n, x) => n + x.prog.due, 0);
  const totalWrong = summaries.reduce((n, x) => n + x.prog.wrong, 0);
  const overallPct = totalQ ? Math.round((totalDone / totalQ) * 100) : 0;

  const upcoming = summaries
    .filter((x) => x.days !== null && x.days >= 0)
    .sort((a, b) => a.days - b.days)[0];

  const countdownBanner = upcoming
    ? `最近考试：${esc(upcoming.meta.shortName)}（${esc(upcoming.examDate)} · ${
        upcoming.days === 0 ? '就在今天！' : `还剩 ${upcoming.days} 天`
      }）`
    : '点击下方科目卡片可自由设定各科考试日期，自动生成倒计时';

  root.innerHTML = `
    <div class="hero hubHero">
      <div>
        <small>FINAL EXAM HUB · 多科目模块化期末自习室</small>
        <h1>期末复习 · 一站式刷题大厅</h1>
        <p>共收录 <b>${SUBJECTS.length}</b> 个科目模块 · 已练 <b>${totalDone}</b> / ${totalQ} 题 · 已掌握 <b>${totalMastered}</b> 题${
          totalDue ? ` · 到期复习 <b>${totalDue}</b> 题` : ''
        }</p>
        <div class="heroSub">${countdownBanner}</div>
        <div class="row" style="margin-top:16px">
          <button type="button" class="cta" data-enter="maogai">立即刷毛概（355题全库）→</button>
          <button type="button" class="ghost" id="lobbySyncBtn">↻ 跨设备同步 / 合并进度</button>
        </div>
      </div>
      <div class="ring" style="--p:${overallPct}%">
        <div>${overallPct}%<small>总复习进度</small></div>
      </div>
    </div>

    ${
      totalDue || totalWrong
        ? `<section class="quickStrip">
            <div class="between">
              <div>
                <strong>今日待办提醒</strong>
                <small style="display:block">全站当前有 ${totalDue} 道到期间隔复习题、${totalWrong} 道待巩固错题</small>
              </div>
              <div class="row">
                ${summaries
                  .filter((x) => x.prog.due > 0 || x.prog.wrong > 0)
                  .map(
                    (x) =>
                      `<button type="button" data-enter="${esc(x.meta.id)}">${esc(x.meta.shortName)} · ${
                        x.prog.due ? `到期 ${x.prog.due}` : `错题 ${x.prog.wrong}`
                      }</button>`
                  )
                  .join('')}
              </div>
            </div>
          </section>`
        : ''
    }

    <div class="sectionHead between">
      <h2>全部复习科目（${SUBJECTS.length}）</h2>
      <small>每个科目独立存储进度与错题，支持一键跨设备合并</small>
    </div>

    <div class="subjectGrid">
      ${summaries
        .map(({ meta, prog, examDate, days }) => {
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
                <div class="between">
                  <div class="row">
                    <span class="subjectIcon">${esc(meta.badge)}</span>
                    <div>
                      <h3 class="subjectName">${esc(meta.name)}</h3>
                      <span class="statusPill ${isReady ? 'ready' : 'building'}">${esc(meta.statusLabel)}</span>
                    </div>
                  </div>
                  <span class="dayTag ${days !== null && days >= 0 && days <= 5 ? 'urgent' : ''}">${esc(dayBadge)}</span>
                </div>

                <p class="subjectTagline">${esc(meta.tagline)}</p>

                <div class="subjectMetaRow">
                  <span>题库 <b>${prog.total}</b></span>
                  <span>章节 <b>${meta.statsHint.chapters}</b></span>
                  <span>闪卡 <b>${meta.statsHint.cards}</b></span>
                  <span>模考 <b>${prog.exams}</b> 场</span>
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
                    <input type="date" class="dateInput" data-date-subject="${esc(meta.id)}" value="${esc(examDate)}">
                  </label>
                  <button type="button" class="primary subjectEnterBtn" data-enter="${esc(meta.id)}">
                    ${prog.done > 0 ? '继续复习 →' : '进入自习室 →'}
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>

    <section class="hubFooterCard">
      <h2>使用说明与后续扩展</h2>
      <div class="grid">
        <div class="infoTile">
          <h3>离线与多端使用</h3>
          <p>本站支持 PWA 离线缓存：手机或平板用浏览器打开后，可选择「添加到主屏幕」像 App 一样离线刷题。换设备时点击右上角 <b>↻ 同步进度</b>，复制进度码即可无冲突合并。</p>
        </div>
        <div class="infoTile">
          <h3>模块化扩展架构</h3>
          <p>每个科目独立保存在 <code>public/data/subjects/*.json</code>，内置 KaTeX 数学公式、翻译划线词与电路图点击放大。当前毛概 355 题完整版已就绪，其余三科将按「英语翻译 → 概率论 → 模电」依次补全全量真题与重点。</p>
        </div>
      </div>
    </section>
  `;

  root.querySelectorAll('[data-enter]').forEach((btn) => {
    btn.addEventListener('click', () => onOpenSubject(btn.dataset.enter));
  });

  const syncBtn = root.querySelector('#lobbySyncBtn');
  if (syncBtn) syncBtn.addEventListener('click', () => onOpenSync(null));

  root.querySelectorAll('[data-date-subject]').forEach((input) => {
    input.addEventListener('change', () => {
      setExamDate(input.dataset.dateSubject, input.value);
      onNotify(input.value ? `已设定考试日期：${input.value}` : '已清除考试日期');
      renderLobby(root, { onOpenSubject, onOpenSync, onNotify });
    });
  });
}
