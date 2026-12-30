import { svgIcon, renderBookCover } from '../../core/uiAssets.js';
import { progressTrack } from '../studyPanels.js';
import { esc, renderRich } from '../../core/render.js';
import { getGradeMeta, getCollegeMeta } from '../../subjects/registry.js';
import { getExamDate, daysUntil } from '../../core/storage.js';
import { mountCourseComments } from '../../core/comments.js';
import { fetchCloudWikiOverride, mergeOfficialAndCloudWiki } from '../../core/cloudApi.js';
import { openWikiEditorModal, mergeWikiWithDraft, saveWikiDraft } from '../wikiEditorModal.js';

function stripEmojiPrefix(text) {
  return String(text || '').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').trim();
}

export function renderOverviewView(ctx, cloudWikiOverride = undefined) {
  const { root, meta, data, cfg, Q, CHAPTERS, CARDS, countDone, countMastered, view, go, onNotify } = ctx;
  const n = countDone(Q);
  const m = countMastered(Q);
  const pct = Q.length ? Math.round((n / Q.length) * 100) : 0;
  const examDate = getExamDate(meta.id);
  const days = daysUntil(examDate);
  const dayText =
    days === null ? '未设定考试日' : days > 0 ? `距考试 ${days} 天` : days === 0 ? '今日考试' : '自主复习';

  const effectiveOfficialWiki = mergeOfficialAndCloudWiki(data.wiki, cloudWikiOverride || null);
  const { wiki, hasDraft } = mergeWikiWithDraft(effectiveOfficialWiki, meta.id);
  const grade = getGradeMeta(meta.gradeId);
  const college = getCollegeMeta(meta.collegeId);

  const profileFields = [
    ['授课教师', wiki.teacher], ['适用专业与年级', wiki.major],
    ['建议复习时长', wiki.studyDuration], ['课程难度', wiki.difficulty],
    ['考核方式', wiki.examFormat], ['考纲与重点', wiki.scopeSummary]
  ].filter(([, value]) => value);
  const courseInfo = [grade?.name, college?.name, meta.majorLabel].filter(Boolean);
  const tools = [
    ['cards', 'mark', stripEmojiPrefix(cfg.tabLabels?.cards || '速记闪卡'), `${CARDS.length} 张`],
    ['errors', 'notes', '错题与收藏', '回顾薄弱题目'],
    ['types', 'layers', stripEmojiPrefix(cfg.tabLabels?.types || '分题型汇总'), `共 ${Q.length} 题`],
    ['sprint', 'rocket', '冲刺规划', '安排考前任务', 'btnPortalSprint']
  ];
  if (ctx.specialMeta) tools.push(['special', 'target', ctx.specialMeta.cta, '课程专项', 'btnPortalSpecial']);
  if (ctx.hasHomework) tools.push(['homework', 'file', stripEmojiPrefix(cfg.tabLabels?.homework || '课后作业'), `共 ${ctx.homeworkCount} 题`, 'btnPortalHomework']);

  const tips = Array.isArray(wiki.tips) ? wiki.tips : [];
  const contributors = Array.isArray(wiki.contributors) ? wiki.contributors : [];

  view(`
    <div class="studyPage coursePage">
    <section class="studyPanel courseBoard">
      <div class="campusScene courseLead">
        <span class="campus courseCampus" aria-hidden="true"></span>
        <div class="topicline">${svgIcon('calendar')}${esc(dayText)}</div>
        <h1>${esc(meta.name)}</h1>
        <p>${esc(cfg.subtitle || meta.tagline || '')}</p>
        <div class="courseActions">
          <button type="button" class="primary" id="btnPortalStudy">${svgIcon('play', true)}<span>刷题总览</span></button>
          <button type="button" id="btnPortalGuide">${svgIcon('book')}<span>章节精读</span></button>
          <button type="button" id="btnPortalExam">${svgIcon('clock')}<span>模拟考试</span></button>
        </div>
      </div>
      <div class="courseProgress">
        ${renderBookCover(meta.id, 'sm')}
        <div><div class="spread"><b>已练 ${n} / ${Q.length} 题</b><b>${pct}%</b></div>${progressTrack(pct)}</div>
        <span>已掌握 <b>${m}</b> 题</span><span>共 <b>${CHAPTERS.length}</b> 章</span>
      </div>
    </section>
    <section class="studyPanel">
      <div class="panelTop"><h2>复习工具</h2><button type="button" class="studyLink" id="btnPortalCheat">${svgIcon('file')}考场速查表</button></div>
      <div class="courseTools">
        ${tools.map(([tab, icon, label, note, id]) => `
          <button type="button" data-jump-tab="${tab}" ${id ? `id="${id}"` : ''}>
            ${svgIcon(icon)}<span><b>${esc(label)}</b><small>${esc(note)}</small></span>${svgIcon('next')}
          </button>`).join('')}
      </div>
    </section>
    ${
      hasDraft
        ? `<div class="examBanner">
            <div class="between">
              <div><b>本地百科草稿预览中：</b>你当前的编辑仅在本机可见，提交管理员审核通过后才会对所有同学公开。</div>
              <div class="row">
                <button type="button" class="primary miniBtn" id="btnReopenEditor">继续编辑 / 提交审核</button>
                <button type="button" class="miniBtn" id="btnDiscardDraft">恢复官方版</button>
              </div>
            </div>
          </div>`
        : ''
    }

    <section class="studyPanel courseWiki">
      <div class="panelTop">
        <h2>课程档案</h2>
        <button type="button" class="studyLink" id="btnEditWikiCard">${svgIcon('pencil')}编辑资料</button>
      </div>
      <p class="muted">${courseInfo.map(esc).join(' · ')}</p>
      <dl class="courseFacts">
        ${profileFields.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${renderRich(value)}</dd></div>`).join('')}
      </dl>
      ${profileFields.length ? '' : '<p>暂无考核方式和复习范围，欢迎补充。资料审核后公开。</p>'}
      <div class="wikiTipsWrap">
        <div class="between" style="margin-bottom:10px">
          <h3 style="margin:0">复习经验（${tips.length}）</h3>
          ${wiki.updatedAt ? `<small>最近审核更新：${esc(wiki.updatedAt)}</small>` : ''}
        </div>
        ${
          tips.length
            ? `<div class="wikiTipList">${tips
                .map(
                  (tip) => `
                <article class="wikiTipCard">
                  <div class="between">
                    <strong>${esc(tip.title || '复习经验')}</strong>
                    <span class="pill">${esc(tip.tag || '学长学姐经验')}</span>
                  </div>
                  <div class="txt">${renderRich(tip.content)}</div>
                  <small>贡献者：${esc(tip.author || '匿名同学')}${tip.date ? ` · ${esc(tip.date)}` : ''}</small>
                </article>`
                )
                .join('')}</div>`
            : `<div class="courseEmpty">
                <p>还没有复习经验。你可以分享重点章节、备考用时或容易出错的地方。</p>
                <button type="button" id="btnWriteFirstTip">${svgIcon('pencil', false, 'ic-sm')}<span>分享复习经验</span></button>
              </div>`
        }
        ${
          contributors.length
            ? `<div class="contributorRow"><small>本课百科贡献者致谢：</small>${contributors
                .map((c) => `<span class="pill ok">${esc(c)}</span>`)
                .join('')}</div>`
            : ''
        }
      </div>
    </section>

    <section class="studyPanel commentsSection">
      <div class="between" style="margin-bottom:14px">
        <div>
          <h2>课程讨论</h2>
          <small>点击题目标签可查看原题和讨论。</small>
        </div>
      </div>
      <div id="courseCommentsMount" class="commentsHost"></div>
    </section>
    </div>
  `);

  const openEditor = () =>
    openWikiEditorModal({
      meta,
      officialWiki: effectiveOfficialWiki,
      onDraftChanged: () => renderOverviewView(ctx, cloudWikiOverride),
      onNotify
    });

  root.querySelector('#btnPortalStudy')?.addEventListener('click', () => go('home'));
  root.querySelector('#btnPortalGuide')?.addEventListener('click', () => go('chapters'));
  root.querySelector('#btnPortalExam')?.addEventListener('click', () => go('exams'));
  root.querySelector('#btnPortalCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelector('#btnEditWikiCard')?.addEventListener('click', openEditor);
  root.querySelector('#btnWriteFirstTip')?.addEventListener('click', openEditor);
  root.querySelector('#btnReopenEditor')?.addEventListener('click', openEditor);
  root.querySelector('#btnDiscardDraft')?.addEventListener('click', () => {
    saveWikiDraft(meta.id, null);
    onNotify('已恢复官方审核版课程百科');
    renderOverviewView(ctx);
  });
  root.querySelectorAll('[data-jump-tab]').forEach((b) => b.addEventListener('click', () => go(b.dataset.jumpTab)));

  const commentsMount = root.querySelector('#courseCommentsMount');
  mountCourseComments(commentsMount, {
    meta,
    onNotify,
    onJumpQuestion: (qid) => {
      if (ctx.get?.(qid)) {
        ctx.start([qid], 0, { taskTitle: '讨论区定位刷题' });
      } else {
        onNotify?.('当前题库未找到该题（可能已调整题号）');
      }
    }
  });

  // Fetch approved cloud wiki overrides once per overview render and refresh ONLY if content changed
  // and the user is not actively typing inside the comments section
  if (cloudWikiOverride === undefined) {
    const prevWikiJson = JSON.stringify(effectiveOfficialWiki || {});
    fetchCloudWikiOverride(meta.id).then((cloudWiki) => {
      if (!cloudWiki || ctx.getTab() !== 'overview' || ctx.pState.inPractice) return;
      const nextMerged = mergeOfficialAndCloudWiki(data.wiki, cloudWiki);
      if (JSON.stringify(nextMerged || {}) === prevWikiJson) return;
      const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
      if (activeEl && commentsMount?.contains(activeEl)) return;
      renderOverviewView(ctx, cloudWiki);
    });
  }
}
