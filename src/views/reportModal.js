import { esc } from '../core/escape.js';
import { submitQuestionReport, hasCloudApi } from '../core/cloudApi.js';
import { safeGetItem, safeSetItem } from '../core/dataMigration.js';

const REPORT_CATS = ['答案有误', '解析笔误', '题干/图片有误', '公式渲染异常', '其他建议'];
const NICK_KEY = 'feh-comment-nickname';

export function openReportModal({ subjectMeta, question, questionLabel = '', onNotify }) {
  const old = document.getElementById('errataReportDialog');
  if (old) old.remove();

  let savedNick = '';
  try {
    savedNick = localStorage.getItem(NICK_KEY) || '';
  } catch {
    // ignore
  }

  const snippet = String(question?.q || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);

  const dlg = document.createElement('dialog');
  dlg.id = 'errataReportDialog';
  dlg.className = 'transferDialog';
  dlg.setAttribute('aria-labelledby', 'errataReportTitle');
  dlg.innerHTML = `
    <div class="between">
      <div>
        <span class="pill warn">🚩 题库勘误直报 · 免登录</span>
        <h2 id="errataReportTitle" style="margin-top:6px">报告本题错误或改进建议</h2>
      </div>
      <button type="button" id="closeErrataDlg">关闭</button>
    </div>

    <div class="errataPreviewBox">
      <div class="row" style="margin-bottom:4px">
        <span class="pill">${esc(subjectMeta.name)}</span>
        <span class="pill blue">${esc(question.id)}</span>
        ${questionLabel ? `<small class="muted">${esc(questionLabel)}</small>` : ''}
      </div>
      <div class="muted" style="font-size:13.5px">${esc(snippet)}${snippet.length >= 140 ? '…' : ''}</div>
    </div>

    <form id="errataForm" class="wikiForm" style="margin-top:12px">
      <label>
        <span>问题类型</span>
        <div class="row" style="margin-top:4px" id="errataCatRow">
          ${REPORT_CATS.map(
            (cat, i) =>
              `<button type="button" class="miniBtn ${i === 0 ? 'on' : ''}" data-rcat="${esc(cat)}">${esc(cat)}</button>`
          ).join('')}
        </div>
      </label>
      <label>
        <span>具体哪里有误 / 建议怎么改（必填）</span>
        <textarea name="detail" rows="4" required placeholder="例如：原答案写的是 B，但根据第 3 章定义应选 C；或：第 2 步计算漏了负号，正确结果应为 -12V..."></textarea>
      </label>
      <label>
        <span>你的昵称（选填，留空则匿名）</span>
        <input name="reporter" type="text" maxlength="24" value="${esc(savedNick)}" placeholder="如：24级计科同学 / 匿名">
      </label>
      <div class="row" style="margin-top:14px">
        <button type="submit" class="primary" id="btnSubmitErrata">🚩 一键提交给管理员审核</button>
        <button type="button" id="btnCopyErrata">📋 复制反馈文本</button>
      </div>
      <p class="hint" id="errataStatusHint" role="status">提交后将直接进入管理员后台「勘误审查队列」，核实后尽快修复并更新全站题库。</p>
    </form>
  `;

  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.querySelector('#closeErrataDlg').addEventListener('click', () => dlg.close());

  let selectedCat = REPORT_CATS[0];
  dlg.querySelectorAll('[data-rcat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCat = btn.dataset.rcat;
      dlg.querySelectorAll('[data-rcat]').forEach((b) => b.classList.toggle('on', b === btn));
    });
  });

  const form = dlg.querySelector('#errataForm');
  const hint = dlg.querySelector('#errataStatusHint');
  const submitBtn = dlg.querySelector('#btnSubmitErrata');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const detail = String(fd.get('detail') || '').trim();
    const reporter = String(fd.get('reporter') || '').trim();
    if (detail.length < 2) {
      hint.textContent = '请至少填写 2 个字的问题说明。';
      return;
    }
    if (reporter) {
      safeSetItem(NICK_KEY, reporter);
    }
    if (!hasCloudApi()) {
      hint.textContent = '当前未配置云端接口，请点击「复制反馈文本」发给管理员。';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中…';
    const res = await submitQuestionReport({
      subjectId: subjectMeta.id,
      questionId: question.id,
      questionLabel,
      questionSnippet: snippet,
      category: selectedCat,
      detail,
      reporter
    });
    submitBtn.disabled = false;
    submitBtn.textContent = '🚩 一键提交给管理员审核';

    if (!res.ok) {
      hint.textContent = `提交失败：${res.error}（可改用「复制反馈文本」）`;
      return;
    }

    onNotify?.('✓ 勘误反馈已直达管理员后台，感谢帮助完善题库！');
    dlg.close();
  });

  dlg.querySelector('#btnCopyErrata').addEventListener('click', async () => {
    const fd = new FormData(form);
    const detail = String(fd.get('detail') || '').trim() || '（待补充）';
    const text = `[题库勘误] ${subjectMeta.name} (${subjectMeta.id}) | 题号: ${question.id} (${questionLabel}) | 分类: ${selectedCat}\n题干: ${snippet}\n反馈: ${detail}`;
    try {
      await navigator.clipboard.writeText(text);
      hint.textContent = '✓ 已复制勘误反馈文本到剪贴板！';
    } catch {
      hint.textContent = '无法访问剪贴板，请手动复制说明内容。';
    }
  });

  dlg.showModal();
}
