import { esc, renderRich } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { extractUnderlinedTerms, buildBilingualPairs, normalizeSpellAnswer } from '../../core/studyTools.js';
import { enableClickableEnglishWords, closeWordPopover } from '../wordPopover.js';

const TRANS_ERROR_TAGS = ['漏译关键词', '语序不自然', '词义/词类偏差', '中式翻译腔', '时态/语法误用'];

/**
 * English Translation Guided Unit-by-Unit Interactive Tutor + Active Text Spelling Recall
 * + Translation Error Taxonomy + Vocabulary Mastery Manager + AI Prompt Generator (P2).
 */
export function renderEnglishSpecialView(ctx) {
  closeWordPopover();
  const { root, meta, Q, CHAPTERS, byCh, ids, done, wrong, mastered, bar, view, start, specialState, getDb, save, onNotify } = ctx;
  const db = getDb();
  db.vocabMarks = db.vocabMarks || {};
  db.savedWords = db.savedWords || {};
  db.sentenceDrafts = db.sentenceDrafts || {};
  db.sentTags = db.sentTags || {};

  const getVocabStatus = (t) => db.vocabMarks[t.vocabKey]?.status || db.vocabMarks[t.term]?.status || 'review';
  const isTermMastered = (t) => getVocabStatus(t) === 'mastered';

  if (specialState.unitIdx == null || !CHAPTERS[specialState.unitIdx]) {
    specialState.unitIdx = 0;
  }
  const c = CHAPTERS[specialState.unitIdx];
  const unitQs = byCh(c.ch);
  const objQs = unitQs.filter((q) => !isSubjective(q));
  const subQs = unitQs.filter(isSubjective);
  const wrongQs = unitQs.filter(wrong);
  const terms = extractUnderlinedTerms(objQs);
  const allTerms = extractUnderlinedTerms(Q);

  const subTab = specialState.subTab || 'unit'; // 'unit' | 'vocab'
  const passageIdx = Math.min(specialState.passageIdx || 0, Math.max(0, subQs.length - 1));
  const activePassage = subQs[passageIdx] || null;
  const pairs = activePassage ? buildBilingualPairs(activePassage.mat || activePassage.q, activePassage.ans, activePassage.pairs) : [];

  const unitDrafts = db.sentenceDrafts;
  const sentTags = db.sentTags;
  const sentRevealed = (specialState.sentRevealed ||= {});

  // Pure-text spelling / recall state
  const vocabFilter = specialState.vocabFilter || 'all'; // 'all' | 'review' | 'mastered'
  const filteredTerms = allTerms.filter((t) => {
    const st = getVocabStatus(t);
    if (vocabFilter === 'mastered') return st === 'mastered';
    if (vocabFilter === 'review') return st !== 'mastered';
    return true;
  });
  const spellDeck = filteredTerms.filter((t) => !t.isFullSentence && !t.isGrammarLabel);
  const spellIdx = (specialState.spellIdx || 0) % Math.max(1, spellDeck.length);
  const spellTerm = spellDeck[spellIdx] || null;
  const spellInput = specialState.spellInput || '';
  const spellChecked = Boolean(specialState.spellChecked);
  const spellMatch = spellTerm ? normalizeSpellAnswer(spellInput) === normalizeSpellAnswer(spellTerm.term) : false;

  const masteredVocabCnt = allTerms.filter(isTermMastered).length;
  const savedWordList = Object.entries(db.savedWords || {}).sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0));

  function buildAiTutorPrompt() {
    const wrongLines = wrongQs.slice(0, 6).map((q, i) => `${i + 1}. [${q.t}] ${q.q.replace(/\n/g, ' ')}（正确答案：${(q.a || []).join('')}）`);
    const termLines = terms.slice(0, 8).map((t) => `- ${t.term} → ${t.correctOpt}`);
    return [
      `请你作为我的《大学英语III（翻译）》期末私教，带我交互式复习 **${c.code}：${c.title}**。`,
      `【本单元核心考纲】${c.summary}`,
      `【重点技巧】${(c.focus || []).join('；')}`,
      termLines.length ? `【本单元高频划线词】\n${termLines.join('\n')}` : '',
      wrongLines.length ? `【我在本单元做错/薄弱的题目】\n${wrongLines.join('\n')}` : '【当前状态】本单元暂未留下错题记录，请直接出题摸底。',
      `【互动教学要求】\n1. 一次只出 1 道题或 1 句翻译，等我作答后再点评并指出词类转换/语序/漏译问题；\n2. 先考 3 道本单元语境划线词单选（模仿期末机读卡 1–35 题），再出 2 句本单元技巧的英译汉短句练手；\n3. 每次点评控制在 3 行以内，指出最容易扣分的“翻译腔”坑点。`
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">逐 Unit 交互式闯关 · 独立先译后对 + 词汇拼写回忆 + AI 私教</span>
          <h1>大学英语（翻译）· Unit 闯关导师工作台</h1>
          <p>按 <b>Unit 1–5 & 10–15</b> 逐单元闭环复习；全册重点词汇已掌握 <b>${masteredVocabCnt} / ${allTerms.length}</b> 词条。</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnEngCheat">📑 全册划线词速背表</button>
      </div>
    </div>

    <div class="segTabs" style="margin-bottom:14px">
      <button type="button" class="${subTab === 'unit' ? 'on' : ''}" data-eng-tab="unit">🎓 逐 Unit 导师 & 逐句独立翻译</button>
      <button type="button" class="${subTab === 'vocab' ? 'on' : ''}" data-eng-tab="vocab">🔤 纯文字词汇拼写回忆 & 词库管理 (${allTerms.length})</button>
    </div>

    ${
      subTab === 'unit'
        ? `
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
                <small>点击词条翻转核对语境译法，可一键切换“已掌握 / 待复习”状态</small>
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
                      .map((t) => {
                        const isM = isTermMastered(t);
                        return `<div class="termFlipWrap">
                          <button type="button" class="termFlipChip" data-term-chip="1" title="点击翻转查看语境译法">
                            <span class="termFront"><u class="ulTerm">${esc(t.term)}</u></span>
                            <span class="termBack" hidden>→ ${renderRich(t.correctOpt)}</span>
                          </button>
                          <button type="button" class="miniBtn ${isM ? 'ok' : ''}" data-toggle-vocab="${esc(t.vocabKey)}" title="切换已掌握/待复习">${isM ? '✓ 已掌握' : '待复习'}</button>
                        </div>`;
                      })
                      .join('')}
                  </div>`
                : '<p class="muted">本单元客观题以翻译理论/句法规则为主，点击上方按钮直接开刷。</p>'
            }
          </section>

          <section>
            <div class="between">
              <div>
                <h2>Step 3 · 先独立逐句翻译 → 再核对译文与错因复盘（本单元 ${subQs.length} 篇）</h2>
                <small>请先写出你自己的译文再展开参考译文；核对后可勾选漏译/语序/翻译腔标签沉淀复盘</small>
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
                        const isOpen = Boolean(sentRevealed[key]);
                        const pickedTags = sentTags[key] || [];
                        return `
                          <div class="sentenceCard ${isOpen ? 'isRevealed' : ''}">
                            <div class="biSrc"><span class="biIdx">${i + 1}</span><div>${renderRich(p.src)}</div></div>
                            <textarea class="sentInput" data-sent-key="${esc(key)}" data-sent-num="${i + 1}" placeholder="先独立把第 ${i + 1} 句译出来，再点击下方核对参考译文...">${esc(val)}</textarea>
                            <div class="between">
                              <button type="button" class="miniBtn ${val.trim() ? 'primary' : ''}" data-sent-reveal="${esc(key)}">${
                                isOpen ? `收起第 ${i + 1} 句参考译文` : val.trim() ? `核对第 ${i + 1} 句参考译文 →` : `未作答 · 查看参考译文`
                              }</button>
                              <small class="muted" data-sent-hint="${esc(key)}">${val.trim() ? '✓ 已先独立试译' : '建议先写下译文再对照'}</small>
                            </div>
                            ${
                              isOpen
                                ? `<div class="sentRef">
                                    <b>参考译文：</b>${renderRich(p.tgt)}
                                    <div style="margin-top:8px">
                                      <small class="muted">复盘标注（勾选本句暴露的问题，便于针对改错）：</small>
                                      <div class="mistakeChipRow" style="margin-top:4px">
                                        ${TRANS_ERROR_TAGS.map(
                                          (tag) =>
                                            `<button type="button" class="miniBtn ${pickedTags.includes(tag) ? 'on' : ''}" data-sent-tag="${esc(key)}|${esc(tag)}">${esc(tag)}</button>`
                                        ).join('')}
                                      </div>
                                    </div>
                                  </div>`
                                : ''
                            }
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
                <small>保留原版 AI 私教提示词，一键打包本单元考纲、高频划线词与你的真实错题</small>
              </div>
              <button type="button" class="primary" id="btnCopyAiPrompt">📋 复制本单元 AI 私教 Prompt</button>
            </div>
            <textarea id="aiPromptBox" readonly style="min-height:130px;margin-top:10px;font-size:13.5px">${esc(buildAiTutorPrompt())}</textarea>
          </section>
        `
        : ''
    }

    ${
      subTab === 'vocab'
        ? `
          <section>
            <div class="between">
              <div>
                <h2>🔤 纯文字高频词汇 / 短语拼写与主动回忆</h2>
                <small class="muted">不依赖语音听写：根据语境句与中文含义，手动拼出对应英文高频词/短语并核对</small>
              </div>
              <div class="row">
                <button type="button" class="miniBtn ${vocabFilter === 'all' ? 'on' : ''}" data-vf="all">全部 (${allTerms.length})</button>
                <button type="button" class="miniBtn ${vocabFilter === 'review' ? 'on' : ''}" data-vf="review">待复习 (${allTerms.length - masteredVocabCnt})</button>
                <button type="button" class="miniBtn ${vocabFilter === 'mastered' ? 'on' : ''}" data-vf="mastered">已掌握 (${masteredVocabCnt})</button>
              </div>
            </div>

            ${
              spellTerm
                ? `<div class="flashCard ${spellChecked ? 'isChecked' : ''}" style="margin-top:12px">
                    <div class="between">
                      <span class="pill blue">${esc(spellTerm.chCode)} · 第 ${spellIdx + 1}/${spellDeck.length} 词</span>
                      <button type="button" class="miniBtn ${isTermMastered(spellTerm) ? 'ok' : ''}" data-toggle-vocab="${esc(spellTerm.vocabKey)}">${
                        isTermMastered(spellTerm) ? '✓ 已掌握' : '标记已掌握'
                      }</button>
                    </div>
                    <p style="margin:10px 0 6px"><b>目标含义：</b>${renderRich(spellTerm.correctOpt)}</p>
                    <p class="muted" style="margin:0 0 10px"><b>语境句（目标词已遮罩）：</b>${esc(
                      spellTerm.sentence.replace(/==([^=\n]+)==/g, ' [ ______ ] ')
                    )}</p>
                    <div class="row">
                      <input type="text" id="spellTermInput" placeholder="输入英文词汇或短语拼写..." value="${esc(spellInput)}" style="flex:1;min-width:220px" ${spellChecked ? 'readonly' : ''}>
                      ${
                        !spellChecked
                          ? '<button type="button" class="primary" id="btnCheckSpell">核对拼写 →</button>'
                          : '<button type="button" class="primary" id="btnNextSpell">下一词 →</button>'
                      }
                    </div>
                    ${
                      spellChecked
                        ? `<div class="ansPanel" style="margin-top:10px">
                            <b>${
                              spellMatch
                                ? '✓ 拼写完全准确！'
                                : `参考拼写：${esc(spellTerm.term)}`
                            }</b>
                            ${spellTerm.key ? `<div class="keyTag">${renderRich(spellTerm.key)}</div>` : ''}
                          </div>`
                        : ''
                    }
                  </div>`
                : '<p class="muted" style="margin-top:10px">当前分组下暂无可拼写的短词/短语（整句与语法标签项已保留在下方总表）。</p>'
            }
          </section>

          <section>
            <h2>⭐ 我的生词本（点词收藏 ${savedWordList.length} 词）</h2>
            ${
              savedWordList.length
                ? `<div class="unitTermChips">
                    ${savedWordList
                      .map(
                        ([key, info]) => `<div class="termFlipWrap">
                          <button type="button" class="termFlipChip open" data-term-chip="1">
                            <span class="termFront"><b>${esc(info.lemma || key)}</b> ${info.ipa ? `<small class="muted">${esc(info.ipa)}</small>` : ''}</span>
                            <span class="termBack">→ ${esc(String(info.zh || '').slice(0, 48))}</span>
                          </button>
                          <button type="button" class="miniBtn" data-rm-saved="${esc(key)}" title="移出生词本">移除</button>
                        </div>`
                      )
                      .join('')}
                  </div>`
                : '<p class="muted">在刷题核对答案后点击任意英文单词，即可一键收藏到这里。</p>'
            }
          </section>

          <section>
            <h2>📚 高频划线词与短语状态总表</h2>
            <div class="unitTermChips">
              ${filteredTerms
                .map((t) => {
                  const isM = isTermMastered(t);
                  return `<div class="termFlipWrap">
                    <button type="button" class="termFlipChip" data-term-chip="1">
                      <span class="termFront"><u class="ulTerm">${esc(t.term)}</u> <small>(${esc(t.chCode)})</small></span>
                      <span class="termBack" hidden>→ ${renderRich(t.correctOpt)}</span>
                    </button>
                    <button type="button" class="miniBtn ${isM ? 'ok' : ''}" data-toggle-vocab="${esc(t.vocabKey)}">${isM ? '✓ 已掌握' : '待复习'}</button>
                  </div>`;
                })
                .join('')}
            </div>
          </section>
        `
        : ''
    }
  `);

  root.querySelector('#btnEngCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelectorAll('[data-eng-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.subTab = b.dataset.engTab;
      renderEnglishSpecialView(ctx);
    });
  });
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
  root.querySelector('#btnUnitObj')?.addEventListener('click', () => start(ids(objQs), 0, { taskTitle: `英译 · ${c.code} 客观题` }));
  root.querySelector('#btnUnitWrong')?.addEventListener('click', () => start(ids(wrongQs), 0, { taskTitle: `英译 · ${c.code} 错题` }));
  root.querySelectorAll('[data-term-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const back = chip.querySelector('.termBack');
      if (back) back.hidden = !back.hidden;
      chip.classList.toggle('open', !back?.hidden);
    });
  });
  root.querySelectorAll('[data-toggle-vocab]').forEach((b) => {
    b.addEventListener('click', () => {
      const key = b.dataset.toggleVocab;
      const cur = db.vocabMarks[key]?.status === 'mastered';
      db.vocabMarks[key] = { status: cur ? 'review' : 'mastered', updatedAt: Date.now() };
      save();
      renderEnglishSpecialView(ctx);
    });
  });
  root.querySelectorAll('[data-rm-saved]').forEach((b) => {
    b.addEventListener('click', () => {
      delete db.savedWords[b.dataset.rmSaved];
      save();
      renderEnglishSpecialView(ctx);
    });
  });
  root.querySelectorAll('[data-pick-passage]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.passageIdx = Number(b.dataset.pickPassage);
      renderEnglishSpecialView(ctx);
    });
  });
  let draftSaveTimer = null;
  const scheduleDraftSave = () => {
    if (draftSaveTimer) clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      draftSaveTimer = null;
      save();
    }, 300);
  };
  root.querySelectorAll('[data-sent-key]').forEach((ta) => {
    ta.addEventListener('input', () => {
      const k = ta.dataset.sentKey;
      const n = ta.dataset.sentNum;
      const hasVal = Boolean(ta.value.trim());
      unitDrafts[k] = ta.value;
      const btn = root.querySelector(`[data-sent-reveal="${k}"]`);
      if (btn && !sentRevealed[k]) {
        btn.classList.toggle('primary', hasVal);
        btn.textContent = hasVal ? `核对第 ${n} 句参考译文 →` : '未作答 · 查看参考译文';
      }
      const hint = root.querySelector(`[data-sent-hint="${k}"]`);
      if (hint) {
        hint.textContent = hasVal ? '✓ 已先独立试译' : '建议先写下译文再对照';
      }
      scheduleDraftSave();
    });
    ta.addEventListener('blur', () => {
      if (draftSaveTimer) {
        clearTimeout(draftSaveTimer);
        draftSaveTimer = null;
      }
      save();
    });
  });
  root.querySelectorAll('[data-sent-reveal]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.sentReveal;
      sentRevealed[k] = !sentRevealed[k];
      renderEnglishSpecialView(ctx);
    });
  });
  root.querySelectorAll('[data-sent-tag]').forEach((b) => {
    b.addEventListener('click', () => {
      const [k, tag] = b.dataset.sentTag.split('|');
      const list = sentTags[k] || [];
      const idx = list.indexOf(tag);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(tag);
      sentTags[k] = list;
      save();
      renderEnglishSpecialView(ctx);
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

  // Vocab spelling listeners
  root.querySelectorAll('[data-vf]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.vocabFilter = b.dataset.vf;
      specialState.spellIdx = 0;
      specialState.spellInput = '';
      specialState.spellChecked = false;
      renderEnglishSpecialView(ctx);
    });
  });
  root.querySelector('#spellTermInput')?.addEventListener('input', (e) => {
    specialState.spellInput = e.target.value;
  });
  root.querySelector('#spellTermInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !spellChecked) {
      e.preventDefault();
      specialState.spellChecked = true;
      renderEnglishSpecialView(ctx);
    }
  });
  root.querySelector('#btnCheckSpell')?.addEventListener('click', () => {
    specialState.spellChecked = true;
    renderEnglishSpecialView(ctx);
  });
  root.querySelector('#btnNextSpell')?.addEventListener('click', () => {
    specialState.spellIdx = (spellIdx + 1) % Math.max(1, spellDeck.length);
    specialState.spellInput = '';
    specialState.spellChecked = false;
    renderEnglishSpecialView(ctx);
  });

  // Enable click-any-word lookup strictly on revealed sentences and checked spelling cards
  enableClickableEnglishWords(root, {
    subjectId: meta.id,
    question: activePassage,
    includeSelector: '.sentenceCard.isRevealed .biSrc, .sentenceCard.isRevealed .sentRef, .flashCard.isChecked .ansPanel',
    onSaveWord: (info) => {
      const key = String(info.lemma || info.displayWord || '').toLowerCase();
      if (!key) return false;
      if (db.savedWords[key]) {
        delete db.savedWords[key];
        save();
        return false;
      }
      db.savedWords[key] = {
        word: info.displayWord,
        lemma: info.lemma,
        ipa: info.ipa || '',
        pos: info.pos || '',
        zh: info.courseNote || info.phraseMatch?.zh || info.zh || '',
        updatedAt: Date.now()
      };
      save();
      return true;
    },
    isWordSaved: (lemma) => Boolean(db.savedWords?.[String(lemma || '').toLowerCase()]),
    onNotify
  });
}
