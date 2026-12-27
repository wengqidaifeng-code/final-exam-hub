import { esc, renderRich } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { extractUnderlinedTerms, buildBilingualPairs } from '../../core/studyTools.js';

/**
 * Phase B · English Translation Guided Unit-by-Unit Interactive Tutor + AI Prompt Generator
 */
export function renderEnglishSpecialView(ctx) {
  const { root, Q, CHAPTERS, CARDS, byCh, ids, done, wrong, mastered, bar, view, start, specialState, onNotify } = ctx;
  if (specialState.unitIdx == null || !CHAPTERS[specialState.unitIdx]) {
    specialState.unitIdx = 0;
  }
  const c = CHAPTERS[specialState.unitIdx];
  const unitQs = byCh(c.ch);
  const objQs = unitQs.filter((q) => !isSubjective(q));
  const subQs = unitQs.filter(isSubjective);
  const wrongQs = unitQs.filter(wrong);
  const terms = extractUnderlinedTerms(objQs);

  // Pick active passage for sentence-by-sentence interactive translation
  const passageIdx = Math.min(specialState.passageIdx || 0, Math.max(0, subQs.length - 1));
  const activePassage = subQs[passageIdx] || null;
  const pairs = activePassage ? buildBilingualPairs(activePassage.mat || activePassage.q, activePassage.ans) : [];

  const unitDrafts = (specialState.sentenceDrafts ||= {});

  function buildAiTutorPrompt() {
    const wrongLines = wrongQs.slice(0, 6).map((q, i) => `${i + 1}. [${q.t}] ${q.q.replace(/\n/g, ' ')}（正确答案：${(q.a || []).join('')}）`);
    const termLines = terms.slice(0, 8).map((t) => `- ${t.term} → ${t.correctOpt}`);
    return [
      `请你作为我的《大学英语III（翻译）》期末私教，带我交互式复习 **${c.code}：${c.title}**。`,
      `【本单元核心考纲】${c.summary}`,
      `【重点技巧】${(c.focus || []).join('；')}`,
      termLines.length ? `【本单元高频划线词】\n${termLines.join('\n')}` : '',
      wrongLines.length ? `【我在本单元做错/薄弱的题目】\n${wrongLines.join('\n')}` : '【当前状态】本单元暂未留下错题记录，请直接出题摸底。',
      `【互动教学要求】\n1. 一次只出 1 道题或 1 句翻译，等我作答后再点评并指出词类转换/语序问题；\n2. 先考 3 道本单元语境划线词单选（模仿期末机读卡 1–35 题），再出 2 句本单元技巧的英译汉短句练手；\n3. 每次点评控制在 3 行以内，指出最容易扣分的“翻译腔”坑点。`
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">逐 Unit 交互式闯关 · 告别碎页签切换</span>
          <h1>大学英语（翻译）· Unit 闯关导师工作台</h1>
          <p>按 <b>Unit 1–5 & 10–15</b> 逐单元闭环复习：1 分钟心法 → 划线词过关 → 第 56 题热身逐句跟译 → 一键生成本单元 AI 私教提示词</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnEngCheat">📑 全册划线词速背表</button>
      </div>
    </div>

    <div class="unitStrip noPrint">
      ${CHAPTERS.map((u, i) => {
        const uq = byCh(u.ch);
        const pct = uq.length ? Math.round((uq.filter(done).length / uq.length) * 100) : 0;
        return `<button type="button" class="unitPill ${i === specialState.unitIdx ? 'on' : ''}" data-pick-unit="${i}">
          <b>${esc(u.code)}</b>
          <small>${pct}% (${uq.length}题)</small>
        </button>`;
      }).join('')}
    </div>

    <section class="dailyPlanCard">
      <div class="between">
        <div>
          <span class="pill">${esc(c.code)}</span>
          <h2 style="margin:6px 0 4px">${esc(c.title)}</h2>
          <p style="margin:0">${renderRich(c.summary)}</p>
        </div>
        <div class="row">
          <button type="button" id="btnPrevUnit" ${specialState.unitIdx === 0 ? 'disabled' : ''}>← 上一单元</button>
          <button type="button" id="btnNextUnit" ${specialState.unitIdx >= CHAPTERS.length - 1 ? 'disabled' : ''}>下一单元 →</button>
        </div>
      </div>
      ${bar(unitQs.filter(mastered).length, unitQs.length)}
      <div class="grid" style="margin-top:10px">
        <div class="hint" style="margin:0">
          <b>Step 1 · 本单元必背心法</b>
          <ul class="bulletList">${(c.focus || []).map((f) => `<li>${renderRich(f)}</li>`).join('')}</ul>
        </div>
        <div class="warn" style="margin:0">
          <b>高频失分坑点</b>
          <ul class="bulletList">${(c.difficult || []).map((f) => `<li>${renderRich(f)}</li>`).join('')}</ul>
        </div>
      </div>
    </section>

    <section>
      <div class="between">
        <div>
          <h2>Step 2 · 本单元划线词与客观题微闯关（${objQs.length} 题 · ${terms.length} 词条）</h2>
          <small>期末单选 35 题全部来自课内，先扫清本单元语境划线词与判断陷阱</small>
        </div>
        <div class="row">
          <button type="button" class="primary" id="btnUnitObj" ${!objQs.length ? 'disabled' : ''}>刷本单元 ${objQs.length} 道客观题 →</button>
          <button type="button" id="btnUnitWrong" ${!wrongQs.length ? 'disabled' : ''}>只攻本单元错题 (${wrongQs.length})</button>
        </div>
      </div>
      ${
        terms.length
          ? `<div class="unitTermChips">
              ${terms
                .map(
                  (t) =>
                    `<button type="button" class="termFlipChip" data-term-chip="1" title="点击翻转查看语境译法">
                      <span class="termFront"><u class="ulTerm">${esc(t.term)}</u></span>
                      <span class="termBack" hidden>→ ${renderRich(t.correctOpt)}</span>
                    </button>`
                )
                .join('')}
            </div>`
          : '<p class="muted">本单元客观题以翻译理论/句法规则为主，点击上方按钮直接开刷。</p>'
      }
    </section>

    <section>
      <div class="between">
        <div>
          <h2>Step 3 · 逐句互动跟译工作台（本单元 ${subQs.length} 篇语篇）</h2>
          <small>一句一句自己先试译，再展开参考译文与拆解，彻底摆脱整段大题难以下手的挫败感</small>
        </div>
        ${
          subQs.length > 1
            ? `<div class="row">${subQs
                .map(
                  (sq, idx) =>
                    `<button type="button" class="miniBtn ${idx === passageIdx ? 'on' : ''}" data-pick-passage="${idx}">${esc(
                      `${sq.t} #${idx + 1}`
                    )}</button>`
                )
                .join('')}</div>`
            : ''
        }
      </div>
      ${
        activePassage
          ? `<div class="passageGuideMeta">
              <span class="pill gold">${esc(activePassage.t)}</span>
              ${activePassage.ex ? `<span class="pill blue">${esc(activePassage.ex)}</span>` : ''}
              ${activePassage.key ? `<span class="keyTag" style="margin:0">得分抓手：${renderRich(activePassage.key)}</span>` : ''}
            </div>
            <div class="sentenceLab">
              ${pairs
                .map((p, i) => {
                  const key = `${activePassage.id}:${i}`;
                  const val = unitDrafts[key] || '';
                  return `
                    <div class="sentenceCard">
                      <div class="biSrc"><span class="biIdx">${i + 1}</span><div>${renderRich(p.src)}</div></div>
                      <textarea class="sentInput" data-sent-key="${esc(key)}" placeholder="试着把第 ${i + 1} 句译出来，再点击下方核对参考译文...">${esc(
                    val
                  )}</textarea>
                      <div class="between">
                        <button type="button" class="miniBtn" data-sent-reveal="${i}">核对第 ${i + 1} 句参考译文</button>
                      </div>
                      <div class="sentRef" id="sentRef-${i}" hidden><b>参考译文：</b>${renderRich(p.tgt)}</div>
                    </div>`;
                })
                .join('')}
            </div>`
          : '<p class="muted">本单元暂无独立语篇大题，可直接前往 Step 4 用 AI 私教生成本单元句法练习。</p>'
      }
    </section>

    <section>
      <div class="between">
        <div>
          <h2>Step 4 · 一键联动 AI 私教（打包本单元错题与考点）</h2>
          <small>喜欢让 AI 一句一句带着互动复习？点击复制下方精准提示词，直接发给任意 AI 即可继续出变式句追问</small>
        </div>
        <button type="button" class="primary" id="btnCopyAiPrompt">📋 复制本单元 AI 私教 Prompt</button>
      </div>
      <textarea id="aiPromptBox" readonly style="min-height:130px;margin-top:10px;font-size:13.5px">${esc(buildAiTutorPrompt())}</textarea>
    </section>
  `);

  root.querySelector('#btnEngCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelectorAll('[data-pick-unit]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.unitIdx = Number(b.dataset.pickUnit);
      specialState.passageIdx = 0;
      renderEnglishSpecialView(ctx);
    });
  });
  root.querySelector('#btnPrevUnit')?.addEventListener('click', () => {
    specialState.unitIdx--;
    specialState.passageIdx = 0;
    renderEnglishSpecialView(ctx);
  });
  root.querySelector('#btnNextUnit')?.addEventListener('click', () => {
    specialState.unitIdx++;
    specialState.passageIdx = 0;
    renderEnglishSpecialView(ctx);
  });
  root.querySelector('#btnUnitObj')?.addEventListener('click', () => start(ids(objQs)));
  root.querySelector('#btnUnitWrong')?.addEventListener('click', () => start(ids(wrongQs)));
  root.querySelectorAll('[data-term-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const back = chip.querySelector('.termBack');
      if (back) back.hidden = !back.hidden;
      chip.classList.toggle('open', !back?.hidden);
    });
  });
  root.querySelectorAll('[data-pick-passage]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.passageIdx = Number(b.dataset.pickPassage);
      renderEnglishSpecialView(ctx);
    });
  });
  root.querySelectorAll('[data-sent-key]').forEach((ta) => {
    ta.addEventListener('input', () => {
      unitDrafts[ta.dataset.sentKey] = ta.value;
    });
  });
  root.querySelectorAll('[data-sent-reveal]').forEach((b) => {
    b.addEventListener('click', () => {
      const box = root.querySelector(`#sentRef-${b.dataset.sentReveal}`);
      if (box) {
        box.hidden = !box.hidden;
        b.textContent = box.hidden
          ? `核对第 ${Number(b.dataset.sentReveal) + 1} 句参考译文`
          : `收起第 ${Number(b.dataset.sentReveal) + 1} 句参考译文`;
      }
    });
  });
  root.querySelector('#btnCopyAiPrompt')?.addEventListener('click', async () => {
    const box = root.querySelector('#aiPromptBox');
    try {
      await navigator.clipboard.writeText(box.value);
      onNotify(`已复制 ${c.code} AI 私教提示词，可直接粘贴给 AI 开始互动！`);
    } catch {
      box.focus();
      box.select();
      onNotify('已全选提示词，请按 Ctrl+C 复制');
    }
  });
}
