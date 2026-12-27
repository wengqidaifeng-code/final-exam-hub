import { esc } from '../core/render.js';
import { REPO_CONFIG } from '../subjects/registry.js';
import { submitWikiProposal, hasCloudApi } from '../core/cloudApi.js';

const WIKI_DRAFT_PREFIX = 'feh-wiki-draft-v1:';

export function loadWikiDraft(subjectId) {
  try {
    const raw = JSON.parse(localStorage.getItem(WIKI_DRAFT_PREFIX + subjectId));
    return raw && typeof raw === 'object' ? raw : null;
  } catch {
    return null;
  }
}

export function saveWikiDraft(subjectId, wikiObj) {
  try {
    if (!wikiObj) localStorage.removeItem(WIKI_DRAFT_PREFIX + subjectId);
    else localStorage.setItem(WIKI_DRAFT_PREFIX + subjectId, JSON.stringify(wikiObj));
    return true;
  } catch {
    return false;
  }
}

export function mergeWikiWithDraft(officialWiki = {}, subjectId) {
  const base = {
    teacher: '',
    major: '',
    examFormat: '',
    studyDuration: '',
    difficulty: '',
    scopeSummary: '',
    tips: [],
    contributors: [],
    updatedAt: '',
    ...(officialWiki || {})
  };
  const draft = loadWikiDraft(subjectId);
  if (!draft) return { wiki: base, hasDraft: false };
  return {
    wiki: {
      ...base,
      ...draft,
      tips: Array.isArray(draft.tips) ? draft.tips : base.tips
    },
    hasDraft: true
  };
}

function buildIssueUrl(meta, formData) {
  const title = `[课程百科投稿] ${meta.name}`;
  const wikiPatch = {
    teacher: formData.teacher,
    major: formData.major,
    examFormat: formData.examFormat,
    studyDuration: formData.studyDuration,
    difficulty: formData.difficulty,
    scopeSummary: formData.scopeSummary,
    ...(formData.newTipBody
      ? {
          newTip: {
            title: formData.newTipTitle || '复习经验分享',
            tag: formData.newTipTag || '学长学姐经验',
            content: formData.newTipBody,
            author: formData.author || '匿名同学',
            date: new Date().toISOString().slice(0, 10)
          }
        }
      : {})
  };

  const lines = [
    `### 投稿科目`,
    `- 科目名称：${meta.name} (\`${meta.id}\`)`,
    `- 贡献者署名：${formData.author || '匿名同学'}`,
    '',
    `### 课程基本信息（留空表示暂不清楚 / 维持原状）`,
    `- **授课教师**：${formData.teacher || '（未填）'}`,
    `- **适用专业 / 年级**：${formData.major || '（未填）'}`,
    `- **考核方式与题库依赖**：${formData.examFormat || '（未填）'}`,
    `- **建议认真复习时长**：${formData.studyDuration || '（未填）'}`,
    `- **难度体感 / 预警**：${formData.difficulty || '（未填）'}`,
    `- **考纲与重点说明**：${formData.scopeSummary || '（未填）'}`,
    ''
  ];

  if (formData.newTipBody) {
    lines.push(
      `### 新增学长学姐百科 / 避坑指南`,
      `- **标题**：${formData.newTipTitle || '复习经验分享'}`,
      `- **分类标签**：${formData.newTipTag || '学长学姐经验'}`,
      '',
      formData.newTipBody,
      ''
    );
  }

  lines.push(
    `### 管理员审核用 JSON 片段`,
    '```json',
    JSON.stringify(wikiPatch, null, 2),
    '```',
    '',
    `> 管理员审核确认无误后，合入 \`public/data/subjects/${meta.id}.json\` 的 \`wiki\` 字段即可自动更新上线。`
  );

  const params = new URLSearchParams({
    title,
    body: lines.join('\n')
  });
  return `${REPO_CONFIG.url}/issues/new?${params.toString()}`;
}

export function openWikiEditorModal({ meta, officialWiki, onDraftChanged, onNotify }) {
  const old = document.getElementById('wikiEditorDialog');
  if (old) old.remove();

  const { wiki: current, hasDraft } = mergeWikiWithDraft(officialWiki, meta.id);

  const dlg = document.createElement('dialog');
  dlg.id = 'wikiEditorDialog';
  dlg.className = 'transferDialog wikiEditorDialog';
  dlg.setAttribute('aria-labelledby', 'wikiEditorTitle');
  dlg.innerHTML = `
    <div class="between">
      <div>
        <span class="pill">协同百科 · 管理员审核生效</span>
        <h2 id="wikiEditorTitle" style="margin-top:6px">编辑「${esc(meta.name)}」课程百科</h2>
      </div>
      <button type="button" id="closeWikiEditor">关闭</button>
    </div>
    <p class="muted">欢迎学长学姐与同学补充授课教师、适用专业、是否只考题库、建议复习时长与避坑经验。不清楚的项目可直接留空；提交后由仓库管理员审核通过即自动更新全站。</p>

    <form id="wikiForm" class="wikiForm">
      <div class="grid">
        <label>
          <span>授课教师</span>
          <input name="teacher" type="text" placeholder="如：张XX / 李XX（不清楚可留空）" value="${esc(current.teacher)}">
        </label>
        <label>
          <span>适用专业 / 年级</span>
          <input name="major" type="text" placeholder="如：电子信息 / 自动化 大二上（不清楚可留空）" value="${esc(current.major)}">
        </label>
        <label>
          <span>建议认真复习时长</span>
          <input name="studyDuration" type="text" placeholder="如：考前 3~5 天每天 2 小时（不清楚可留空）" value="${esc(current.studyDuration)}">
        </label>
        <label>
          <span>难度体感 / 挂科预警</span>
          <input name="difficulty" type="text" placeholder="如：中等偏易，刷透题库稳过（不清楚可留空）" value="${esc(current.difficulty)}">
        </label>
      </div>

      <label>
        <span>考核方式与题库依赖度（是否只考题库 / 闭卷规则等）</span>
        <textarea name="examFormat" rows="2" placeholder="如：闭卷机读卡，客观题全出自学习指导原题，主观题结合课堂例题...">${esc(current.examFormat)}</textarea>
      </label>

      <label>
        <span>考纲范围与重点提醒</span>
        <textarea name="scopeSummary" rows="2" placeholder="如：重点看第 1–5 章，第 8 章仅考概念...">${esc(current.scopeSummary)}</textarea>
      </label>

      <hr>
      <h3 style="margin:6px 0 8px">新增一条学长学姐经验 / 避坑指南（选填）</h3>
      <div class="grid">
        <label>
          <span>经验标题</span>
          <input name="newTipTitle" type="text" placeholder="如：只刷题库够不够？3天冲刺路线">
        </label>
        <label>
          <span>标签分类</span>
          <select name="newTipTag">
            <option value="学长学姐经验">学长学姐经验</option>
            <option value="复习路线">复习路线</option>
            <option value="避坑提醒">避坑提醒</option>
            <option value="给分与考情">给分与考情</option>
          </select>
        </label>
      </div>
      <label>
        <span>经验正文</span>
        <textarea name="newTipBody" rows="3" placeholder="写下你的真实复习体验、重点章节或踩过的坑，帮下一届少走弯路..."></textarea>
      </label>
      <label>
        <span>你的署名（审核通过后显示在贡献者栏，留空则匿名）</span>
        <input name="author" type="text" placeholder="如：24级电子信息某学长 / 你的昵称">
      </label>

      <div class="row" style="margin-top:16px">
        <button type="submit" class="primary" id="btnDirectSubmitWiki">${
          hasCloudApi() ? '🚀 免登录一键提交管理员审核 →' : '一键提交管理员审核（GitHub）→'
        }</button>
        <button type="button" id="btnPreviewDraft">保存本地草稿预览</button>
        <button type="button" id="btnCopyWikiJson">复制 JSON / 去提 PR</button>
        ${hasCloudApi() ? '<button type="button" id="btnGithubWikiFallback">改用 GitHub Issue 投稿</button>' : ''}
        ${hasDraft ? '<button type="button" class="bad" id="btnClearDraft">清除本地草稿</button>' : ''}
      </div>
      <p class="hint" id="wikiEditorHint" role="status">${
        hasCloudApi()
          ? '说明：无需 GitHub 账号，点击提交后将直达站内管理员审核队列，审核通过后即全站实时生效！'
          : '说明：点击“一键提交管理员审核”将跳转至 GitHub 自动填好的审核投稿单；若你想直接发起 Pull Request，可点“复制 JSON / 去提 PR”。'
      }</p>
    </form>
  `;

  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.querySelector('#closeWikiEditor').addEventListener('click', () => dlg.close());

  const form = dlg.querySelector('#wikiForm');
  const hint = dlg.querySelector('#wikiEditorHint');

  function readForm() {
    const fd = new FormData(form);
    return {
      teacher: String(fd.get('teacher') || '').trim(),
      major: String(fd.get('major') || '').trim(),
      studyDuration: String(fd.get('studyDuration') || '').trim(),
      difficulty: String(fd.get('difficulty') || '').trim(),
      examFormat: String(fd.get('examFormat') || '').trim(),
      scopeSummary: String(fd.get('scopeSummary') || '').trim(),
      newTipTitle: String(fd.get('newTipTitle') || '').trim(),
      newTipTag: String(fd.get('newTipTag') || '').trim(),
      newTipBody: String(fd.get('newTipBody') || '').trim(),
      author: String(fd.get('author') || '').trim()
    };
  }

  function buildUpdatedWikiObj(data) {
    const tips = [...(current.tips || [])];
    if (data.newTipBody) {
      tips.unshift({
        title: data.newTipTitle || '复习经验分享',
        tag: data.newTipTag || '学长学姐经验',
        content: data.newTipBody,
        author: data.author || '匿名同学',
        date: new Date().toISOString().slice(0, 10)
      });
    }
    const contributors = [...new Set([...(current.contributors || []), ...(data.author ? [data.author] : [])])];
    return {
      teacher: data.teacher,
      major: data.major,
      examFormat: data.examFormat,
      studyDuration: data.studyDuration,
      difficulty: data.difficulty,
      scopeSummary: data.scopeSummary,
      tips,
      contributors,
      updatedAt: new Date().toISOString().slice(0, 10)
    };
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = readForm();
    if (!hasCloudApi()) {
      const url = buildIssueUrl(meta, data);
      window.open(url, '_blank', 'noopener,noreferrer');
      hint.textContent = '已在新标签页打开 GitHub 百科审核单，点击 Submit new issue 即可等待管理员审核通过！';
      if (onNotify) onNotify('已生成 GitHub 审核投稿单');
      return;
    }

    const patch = {
      teacher: data.teacher,
      major: data.major,
      studyDuration: data.studyDuration,
      difficulty: data.difficulty,
      examFormat: data.examFormat,
      scopeSummary: data.scopeSummary,
      ...(data.newTipBody
        ? {
            newTip: {
              title: data.newTipTitle || '复习经验分享',
              tag: data.newTipTag || '学长学姐经验',
              content: data.newTipBody,
              author: data.author || '匿名同学',
              date: new Date().toISOString().slice(0, 10)
            }
          }
        : {})
    };

    const hasContent =
      patch.teacher ||
      patch.major ||
      patch.studyDuration ||
      patch.difficulty ||
      patch.examFormat ||
      patch.scopeSummary ||
      patch.newTip?.content;
    if (!hasContent) {
      hint.textContent = '请至少填写一项课程百科信息或经验内容后再提交。';
      return;
    }

    const btn = dlg.querySelector('#btnDirectSubmitWiki');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '提交中…';
    }
    const res = await submitWikiProposal({
      subjectId: meta.id,
      author: data.author || '匿名同学',
      patch
    });
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🚀 免登录一键提交管理员审核 →';
    }

    if (!res.ok) {
      hint.textContent = `直投失败：${res.error}（可点击「改用 GitHub Issue 投稿」或先保存本地草稿）`;
      return;
    }

    if (onNotify) onNotify('✓ 课程百科投稿已直达管理员审核队列，通过后将全站生效！');
    dlg.close();
  });

  dlg.querySelector('#btnGithubWikiFallback')?.addEventListener('click', () => {
    const url = buildIssueUrl(meta, readForm());
    window.open(url, '_blank', 'noopener,noreferrer');
    hint.textContent = '已在新标签页打开 GitHub 百科审核单。';
  });

  dlg.querySelector('#btnPreviewDraft').addEventListener('click', () => {
    const nextWiki = buildUpdatedWikiObj(readForm());
    saveWikiDraft(meta.id, nextWiki);
    if (onDraftChanged) onDraftChanged();
    if (onNotify) onNotify('已保存本地草稿，正在当前页面预览效果');
    dlg.close();
  });

  dlg.querySelector('#btnCopyWikiJson').addEventListener('click', async () => {
    const nextWiki = buildUpdatedWikiObj(readForm());
    const text = JSON.stringify({ wiki: nextWiki }, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      hint.innerHTML = `已复制标准 <code>wiki</code> JSON！你可以直接前往 <a href="${esc(
        `${REPO_CONFIG.url}/edit/main/public/data/subjects/${meta.id}.json`
      )}" target="_blank" rel="noopener noreferrer">GitHub 在线编辑该科目文件并提交 PR 审核 ↗</a>`;
    } catch {
      hint.textContent = '无法自动访问剪贴板，请改用“一键提交管理员审核”。';
    }
  });

  dlg.querySelector('#btnClearDraft')?.addEventListener('click', () => {
    saveWikiDraft(meta.id, null);
    if (onDraftChanged) onDraftChanged();
    if (onNotify) onNotify('已清除本地草稿，恢复官方审核版');
    dlg.close();
  });

  dlg.showModal();
}
