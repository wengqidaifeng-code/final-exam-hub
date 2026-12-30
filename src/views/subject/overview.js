import { esc, renderRich } from '../../core/render.js';
import { getGradeMeta, getCollegeMeta } from '../../subjects/registry.js';
import { getExamDate, daysUntil } from '../../core/storage.js';
import { mountCourseComments } from '../../core/comments.js';
import { fetchCloudWikiOverride, mergeOfficialAndCloudWiki } from '../../core/cloudApi.js';
import { openWikiEditorModal, mergeWikiWithDraft, saveWikiDraft } from '../wikiEditorModal.js';
import { svgIcon } from '../../core/uiAssets.js';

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
    { label: '授课教师', value: wiki.teacher, icon: 'user', empty: '暂未填写，欢迎补充' },
    { label: '适用专业 / 年级', value: wiki.major, icon: 'hat', empty: '暂未填写，欢迎补充' },
    { label: '建议认真复习时长', value: wiki.studyDuration, icon: 'clock', empty: '暂未填写，欢迎学长学姐估算' },
    { label: '难度体感 / 挂科预警', value: wiki.difficulty, icon: 'compass', empty: '暂未填写，欢迎补充真实体感' },
    { label: '考核方式与题库依赖', value: wiki.examFormat, icon: 'notes', empty: '暂未填写（如是否只考题库、闭卷规则等）', wide: true },
    { label: '考纲范围与重点提醒', value: wiki.scopeSummary, icon: 'book', empty: '暂未填写，欢迎补充考纲范围', wide: true }
  ];

  const tips = Array.isArray(wiki.tips) ? wiki.tips : [];
  const contributors = Array.isArray(wiki.contributors) ? wiki.contributors : [];

  view(`
    <div class="hero coursePortalHero">
      <div>
        <div class="row" style="margin-bottom:6px">
          ${grade ? `<span class="portalBadge">${esc(grade.name)}</span>` : ''}
          ${college ? `<span class="portalBadge">${esc(college.name)}</span>` : ''}
          ${meta.majorLabel ? `<span class="portalBadge">${esc(meta.majorLabel)}</span>` : ''}
          <span class="portalBadge subtle">${esc(dayText)}</span>
        </div>
        <h1>${esc(meta.name)}</h1>
        <p class="portalDesc">${esc(cfg.subtitle || meta.tagline)}</p>
        <div class="portalStatStrip">
          <span><b>${Q.length}</b> 题库总量</span>
          <span><b>${CHAPTERS.length}</b> 章节要点</span>
          <span><b>${CARDS.length}</b> 速记闪卡</span>
          <span><b>${m}</b> 已掌握</span>
        </div>
        <div class="heroPrimaryActions">
          <button type="button" class="cta" id="btnPortalStudy">${svgIcon('play')}<span>${n > 0 ? '继续刷题复习' : '进入刷题自习室'}</span>${svgIcon('next', false, 'ic-sm')}</button>
          <button type="button" class="ghost" id="btnPortalGuide">${svgIcon('book')}<span>知识精读手册</span></button>
          <button type="button" class="ghost" id="btnPortalSprint">${svgIcon('rocket')}<span>冲刺规划</span></button>
          <button type="button" class="ghost" id="btnPortalExam">${svgIcon('clock')}<span>仿真模考</span></button>
        </div>
        <div class="heroToolRow" role="toolbar" aria-label="更多课程工具">
          ${
            ctx.specialMeta
              ? `<button type="button" class="heroToolBtn" id="btnPortalSpecial">${svgIcon('target')}<span>${esc(ctx.specialMeta.cta)}</span></button>`
              : ''
          }
          ${
            ctx.hasHomework
              ? `<button type="button" class="heroToolBtn" id="btnPortalHomework">${svgIcon('notes')}<span>${esc(
                  stripEmojiPrefix(cfg.tabLabels?.homework || '课后作业')
                )}（${ctx.homeworkCount}题）</span></button>`
              : ''
          }
          <button type="button" class="heroToolBtn" id="btnPortalCheat">${svgIcon('ruler')}<span>考场速查表</span></button>
          <button type="button" class="heroToolBtn" id="btnPortalEditWiki">${svgIcon('pencil')}<span>编辑 / 补充课程百科</span></button>
        </div>
      </div>
      <div class="ring" style="--p:${pct}%"><div>${pct}%<small>刷题进度</small></div></div>
    </div>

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

    <section class="wikiSection">
      <div class="between wikiSectionHead">
        <div>
          <h2>课程档案与考情百科</h2>
          <small>由同学们与学长学姐共同维护 · 未知信息默认留空 · 所有编辑经管理员审核通过后生效</small>
        </div>
        <button type="button" class="primary miniBtn" id="btnEditWikiCard">${svgIcon('pencil', false, 'ic-sm')}<span>编辑 / 补充信息</span></button>
      </div>

      <div class="wikiProfileGrid">
        ${profileFields
          .map(
            (f) => `
            <div class="wikiFieldCard ${f.wide ? 'wide' : ''} ${!f.value ? 'isEmpty' : ''}" data-open-wiki-editor="1" title="点击补充或修改该项">
              <div class="wikiFieldLabel">${svgIcon(f.icon, false, 'ic-sm')}<span>${esc(f.label)}</span></div>
              <div class="wikiFieldVal">${f.value ? renderRich(f.value) : `<span class="emptyHint">${esc(f.empty)}</span>`}</div>
            </div>`
          )
          .join('')}
      </div>

      <div class="wikiTipsWrap">
        <div class="between" style="margin-bottom:10px">
          <h3 style="margin:0">学长学姐复习攻略与避坑指南（${tips.length}）</h3>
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
            : `<div class="wikiEmptyBox">
                <p><b>目前还没有学长学姐写下本科复习攻略</b></p>
                <p class="muted">考完或复习完这门课的同学，欢迎点击下方按钮分享“只刷题库够不够”“大概需要认真学几天”“哪几章最容易挂科”等实用经验，管理员审核通过后将永久留在这里帮助下一届！</p>
                <button type="button" id="btnWriteFirstTip">${svgIcon('pencil', false, 'ic-sm')}<span>我来写第一条百科经验（提交审核）</span></button>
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

    <section class="portalQuickModules">
      <div class="between">
        <h2>本课复习模块快捷入口</h2>
        <small>点击直达对应刷题或背诵工具</small>
      </div>
      <div class="portalModuleGrid">
        <button type="button" class="portalModBtn" data-jump-tab="chapters"><strong>${svgIcon('book', false, 'ic-sm')}知识精读</strong><small>全书 ${CHAPTERS.length} 章考点精讲、挖空背诵与打卡</small></button>
        <button type="button" class="portalModBtn" data-jump-tab="home"><strong>${svgIcon('chart', false, 'ic-sm')}刷题总览</strong><small>今日配额、到期复习与薄弱章分析</small></button>
        <button type="button" class="portalModBtn" data-jump-tab="sprint"><strong>${svgIcon('rocket', false, 'ic-sm')}冲刺规划</strong><small>自主定制冲刺清单、ROI排序与智能建议</small></button>
        ${
          ctx.hasHomework
            ? `<button type="button" class="portalModBtn" data-jump-tab="homework"><strong>${svgIcon('notes', false, 'ic-sm')}${esc(
                stripEmojiPrefix(cfg.tabLabels?.homework || '课后作业')
              )}</strong><small>按教材章节独立整理（共 ${ctx.homeworkCount} 题）</small></button>`
            : ''
        }
        <button type="button" class="portalModBtn" data-jump-tab="types"><strong>${svgIcon('layers', false, 'ic-sm')}${esc(stripEmojiPrefix(cfg.tabLabels?.types || '分题型汇总'))}</strong><small>全库 ${Q.length} 题 · 遮罩自测与笔记</small></button>
        <button type="button" class="portalModBtn" data-jump-tab="cards"><strong>${svgIcon('bolt', false, 'ic-sm')}${esc(stripEmojiPrefix(cfg.tabLabels?.cards || '速记闪卡'))}</strong><small>${CARDS.length} 张高频卡片考期感知记忆</small></button>
        <button type="button" class="portalModBtn" data-jump-tab="exams"><strong>${svgIcon('clock', false, 'ic-sm')}仿真模考</strong><small>按真实考卷结构限时自测</small></button>
      </div>
    </section>

    <section class="commentsSection">
      <div class="between" style="margin-bottom:14px">
        <div>
          <h2>本课最新讨论与单题助记动态</h2>
          <small>汇总同学们在刷题解析区写下的巧记口诀、解题思路与本课综合避坑经验 · 点击题目标签可直达对应题目</small>
        </div>
      </div>
      <div id="courseCommentsMount" class="commentsHost"></div>
    </section>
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
  root.querySelector('#btnPortalSprint')?.addEventListener('click', () => go('sprint'));
  root.querySelector('#btnPortalSpecial')?.addEventListener('click', () => go('special'));
  root.querySelector('#btnPortalHomework')?.addEventListener('click', () => go('homework'));
  root.querySelector('#btnPortalExam')?.addEventListener('click', () => go('exams'));
  root.querySelector('#btnPortalCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelector('#btnPortalEditWiki')?.addEventListener('click', openEditor);
  root.querySelector('#btnEditWikiCard')?.addEventListener('click', openEditor);
  root.querySelector('#btnWriteFirstTip')?.addEventListener('click', openEditor);
  root.querySelector('#btnReopenEditor')?.addEventListener('click', openEditor);
  root.querySelector('#btnDiscardDraft')?.addEventListener('click', () => {
    saveWikiDraft(meta.id, null);
    onNotify('已恢复官方审核版课程百科');
    renderOverviewView(ctx);
  });
  root.querySelectorAll('[data-open-wiki-editor]').forEach((el) => el.addEventListener('click', openEditor));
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
