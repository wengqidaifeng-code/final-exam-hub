/**
 * Interactive Closed-Book Chapter Diagnostic Quiz Modal (章节闭卷诊断测试).
 *
 * - Strictly hides chapter labels, motif badges, highlights & keyword hints during answering.
 * - Supports objective questions, parametric variants (Analog / Probability / Prob-Stat),
 *   and optional subjective self-check step after submission.
 * - Logs authentic first-attempt independent events and generates a Weakness Remediation Checklist.
 */
import { esc, renderRich, renderImageGallery } from '../core/render.js';
import { formatCorrectAnswer } from '../core/judge.js';
import { applyOutcomeToStat, applyVariantOutcome, OUTCOMES } from '../core/mastery.js';
import { loadSubjectDB, saveSubjectDB, getExamDate, daysUntil } from '../core/storage.js';
import { recordStudyEvent } from '../core/studyEvents.js';
import {
  buildChapterDiagnosticQuiz,
  gradeDiagnosticQuiz,
  buildDiagnosticRemediation
} from '../core/chapterDiagnostic.js';
import { openVariantModal } from './variantModal.js';

export function openChapterDiagnosticModal({
  subjectMeta,
  chapter,
  allQuestions = [],
  db: externalDb = null,
  onCompleted = null,
  onStartDrill = null,
  onOpenGuide = null,
  onNotify = null
}) {
  const old = document.getElementById('diagnosticDialog');
  if (old) old.remove();

  const subjectId = subjectMeta.id;
  const freshDb = loadSubjectDB(subjectId);
  const quiz = buildChapterDiagnosticQuiz({
    subjectId,
    chapter,
    allQuestions,
    db: freshDb,
    size: 6,
    includeVariants: true
  });

  if (!quiz.items.length) {
    onNotify?.('当前章节暂无可用于闭卷诊断的题目');
    return;
  }

  const dlg = document.createElement('dialog');
  dlg.id = 'diagnosticDialog';
  dlg.className = 'cheatsheetDialog diagnosticDialog';

  const startedAt = Date.now();
  let stage = 'testing'; // 'testing' | 'selfcheck' | 'report'
  let curIdx = 0;
  const answers = {};
  const subjectiveMarks = {};
  let graded = null;
  let remediation = [];
  let recorded = false;

  const subjectiveItems = quiz.items.filter((it) => it.kind === 'question' && it.isSubjective);

  function commitDiagnosticResults(res) {
    if (recorded) return;
    recorded = true;

    const db = loadSubjectDB(subjectId);
    db.stats = db.stats || {};
    db.variantStats = db.variantStats || {};
    db.diagnostics = Array.isArray(db.diagnostics) ? db.diagnostics : [];

    const days = daysUntil(getExamDate(subjectId));
    const totalElapsedSec = Math.max(5, Math.min(3600, Math.round((Date.now() - startedAt) / 1000)));
    const perItemSec = res.answeredCount > 0 ? Math.max(3, Math.min(300, Math.round(totalElapsedSec / res.answeredCount))) : 0;

    for (const r of res.itemResults) {
      if (r.kind === 'variant') {
        if (r.answered) {
          const nextV = applyVariantOutcome(db.variantStats[r.variantKey], Boolean(r.ok));
          db.variantStats[r.variantKey] = nextV;
          if (externalDb && typeof externalDb === 'object') {
            externalDb.variantStats = externalDb.variantStats || {};
            externalDb.variantStats[r.variantKey] = { ...nextV };
          }
          if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
            window.dispatchEvent(
              new CustomEvent('feh:variant-stats-updated', {
                detail: { subjectId, variantKey: r.variantKey, stat: { ...nextV } }
              })
            );
          }
        }
        recordStudyEvent({
          subjectId,
          itemId: r.variantKey,
          itemType: 'variant',
          chapter: quiz.ch,
          mode: 'diagnostic',
          outcome: r.outcome,
          isVariant: true,
          durationSec: r.answered ? perItemSec : 0
        });
      } else {
        const prev = db.stats[r.questionId] || { tries: 0, errors: 0, streak: 0, due: 0 };
        const { stat: nextStat, changed } = applyOutcomeToStat(prev, r.outcome, days);
        if (changed) {
          db.stats[r.questionId] = nextStat;
          if (externalDb && typeof externalDb === 'object') {
            externalDb.stats = externalDb.stats || {};
            externalDb.stats[r.questionId] = { ...nextStat };
          }
        }
        recordStudyEvent({
          subjectId,
          itemId: r.questionId,
          itemType: 'question',
          chapter: r.ch ?? quiz.ch,
          mode: 'diagnostic',
          outcome: r.outcome,
          isVariant: false,
          durationSec: r.answered ? perItemSec : 0
        });
      }
    }

    const summaryRecord = {
      id: res.id,
      ch: res.ch,
      chCode: res.chCode,
      finishedAt: res.finishedAt,
      totalItems: res.totalItems,
      answeredCount: res.answeredCount,
      independentTries: res.independentTries,
      independentCorrect: res.independentCorrect,
      independentRate: res.independentRate,
      variantTries: res.variantTries,
      variantCorrect: res.variantCorrect,
      roteGapDetected: res.roteGapDetected,
      weakQuestionIds: res.weakQuestionIds,
      weakVariantKeys: res.weakVariantKeys
    };
    db.diagnostics.unshift(summaryRecord);
    db.diagnostics = db.diagnostics.slice(0, 40);
    saveSubjectDB(subjectId, db);
    if (externalDb && typeof externalDb === 'object') {
      externalDb.diagnostics = [...db.diagnostics];
    }
    onCompleted?.(res);
  }

  function finalizeQuiz() {
    graded = gradeDiagnosticQuiz(quiz, answers, subjectiveMarks);
    remediation = buildDiagnosticRemediation(graded);
    commitDiagnosticResults(graded);
    stage = 'report';
    render();
  }

  function renderTesting() {
    const item = quiz.items[curIdx];
    const ans = answers[item.slotId] || [];
    const filledCount = quiz.items.filter((it) => (answers[it.slotId] || []).some((v) => String(v || '').trim())).length;

    let bodyHtml = '';
    if (item.kind === 'variant') {
      bodyHtml = `
        <div class="row" style="margin-bottom:8px">
          <span class="pill gold">🔒 闭卷诊断中（已隐藏章节与母题提示）</span>
          <span class="pill blue">${esc(item.blindLabel)}</span>
        </div>
        ${item.img?.length ? renderImageGallery(item.img, '') : ''}
        <div class="matBox">${renderRich(item.prompt)}</div>
        <div class="variantInputs">
          ${item.blanks
            .map(
              (b, bi) => `
            <label class="variantRow">
              <span class="variantLbl">${renderRich(b.label)}</span>
              <input type="text" data-diag-fill="${bi}" value="${esc(ans[bi] || '')}" placeholder="输入计算结果（支持小数/分数）">
            </label>`
            )
            .join('')}
        </div>
      `;
    } else {
      const q = item.question;
      const mode = item.mode;
      let ctrl = '';
      if (mode === 'single' || mode === 'multi') {
        ctrl =
          (mode === 'multi' ? '<small class="muted">多选题：可勾选多个选项</small>' : '') +
          (q.o || [])
            .map((o, j) => {
              const k = 'ABCDEFGH'[j];
              const on = ans.includes(k);
              return `<button type="button" class="opt ${on ? 'on' : ''}" data-diag-opt="${k}">
                <span class="k">${k}</span>
                <div class="oTxt">${renderRich(o, q.img)}</div>
              </button>`;
            })
            .join('');
      } else if (mode === 'judge') {
        ctrl = `<div class="judgeRow">${['对', '错']
          .map(
            (v) =>
              `<button type="button" class="opt ${ans[0] === v ? 'on' : ''}" data-diag-opt="${v}">${
                v === '对' ? '✓ 正确（对）' : '✕ 错误（错）'
              }</button>`
          )
          .join('')}</div>`;
      } else if (mode === 'fill') {
        ctrl = (q.a || [])
          .map(
            (_, fi) =>
              `<label><input type="text" data-diag-fill="${fi}" placeholder="第 ${fi + 1} 空" value="${esc(ans[fi] || '')}"></label>`
          )
          .join('');
      } else {
        ctrl = `<textarea id="diagSubInput" placeholder="闭卷写出核心思路、公式或答题要点（提交后对照参考答案诚实自评）...">${esc(
          ans[0] || ''
        )}</textarea>`;
      }

      bodyHtml = `
        <div class="row" style="margin-bottom:8px">
          <span class="pill gold">🔒 闭卷诊断中（已隐藏章节、知识点与关键词提示）</span>
          <span class="pill">${esc(item.blindLabel)}</span>
        </div>
        ${q.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(q.mat, q.img)}</div>` : ''}
        <div class="large">${renderRich(q.q, q.img)}</div>
        ${renderImageGallery(q.img, `${q.mat || ''} ${q.q || ''}`)}
        ${ctrl}
      `;
    }

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:8px">
        <div>
          <span class="pill blue">闭卷诊断小测 · 混合 ${quiz.methodCount} 类题型${quiz.variantCount ? ` + ${quiz.variantCount} 道换数变式` : ''}</span>
          <h2 style="margin:6px 0 0">第 ${curIdx + 1} / ${quiz.items.length} 题</h2>
        </div>
        <div class="row">
          <small class="muted">已作答 ${filledCount}/${quiz.items.length}</small>
          <button type="button" id="btnCloseDiag">放弃退出</button>
        </div>
      </div>

      <div class="diagNavDots">
        ${quiz.items
          .map((it, i) => {
            const has = (answers[it.slotId] || []).some((v) => String(v || '').trim());
            return `<button type="button" class="miniBtn ${i === curIdx ? 'primary' : has ? 'on' : ''}" data-diag-jump="${i}">${i + 1}${
              it.kind === 'variant' ? '🎲' : ''
            }</button>`;
          })
          .join('')}
      </div>

      <div class="diagBody">${bodyHtml}</div>

      <div class="between" style="margin-top:14px">
        <button type="button" id="btnDiagPrev" ${curIdx === 0 ? 'disabled' : ''}>← 上一题</button>
        <div class="row">
          ${
            curIdx < quiz.items.length - 1
              ? '<button type="button" class="primary" id="btnDiagNext">下一题 →</button>'
              : ''
          }
          <button type="button" class="${curIdx === quiz.items.length - 1 ? 'primary' : ''}" id="btnDiagSubmit">交卷并生成补弱清单 →</button>
        </div>
      </div>
    `;

    dlg.querySelector('#btnCloseDiag')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnDiagPrev')?.addEventListener('click', () => {
      curIdx = Math.max(0, curIdx - 1);
      render();
    });
    dlg.querySelector('#btnDiagNext')?.addEventListener('click', () => {
      curIdx = Math.min(quiz.items.length - 1, curIdx + 1);
      render();
    });
    dlg.querySelectorAll('[data-diag-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        curIdx = Number(b.dataset.diagJump);
        render();
      });
    });
    dlg.querySelectorAll('[data-diag-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.diagOpt;
        const list = [...(answers[item.slotId] || [])];
        if (item.mode === 'multi') {
          const idx = list.indexOf(k);
          if (idx >= 0) list.splice(idx, 1);
          else list.push(k);
          list.sort();
          answers[item.slotId] = list;
        } else {
          answers[item.slotId] = [k];
        }
        render();
      });
    });
    dlg.querySelectorAll('[data-diag-fill]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const arr = [...(answers[item.slotId] || [])];
        arr[Number(inp.dataset.diagFill)] = inp.value;
        answers[item.slotId] = arr;
      });
    });
    dlg.querySelector('#diagSubInput')?.addEventListener('input', (e) => {
      answers[item.slotId] = [e.target.value];
    });
    dlg.querySelector('#btnDiagSubmit')?.addEventListener('click', () => {
      if (subjectiveItems.length > 0) {
        stage = 'selfcheck';
        render();
      } else {
        finalizeQuiz();
      }
    });
  }

  function renderSelfCheck() {
    const pending = subjectiveItems.filter((it) => typeof subjectiveMarks[it.slotId] !== 'boolean').length;
    dlg.innerHTML = `
      <div class="between" style="margin-bottom:10px">
        <div>
          <span class="pill gold">主观题闭卷自评（交卷后核对）</span>
          <h2 style="margin:6px 0 0">请对照标准答案诚实标注每道主观题是否独立答对</h2>
        </div>
        <button type="button" id="btnCloseDiag">关闭</button>
      </div>
      <div class="diagSelfList">
        ${subjectiveItems
          .map((it, idx) => {
            const q = it.question;
            const userTxt = (answers[it.slotId] || [''])[0] || '（未作答 / 纸笔作答）';
            const mk = subjectiveMarks[it.slotId];
            return `
              <section class="cardMini" style="margin-bottom:10px">
                <div class="between"><b>主观题 ${idx + 1} · ${esc(q.t)}</b><small class="muted">${mk === true ? '✓ 已标掌握' : mk === false ? '✕ 已标未掌握' : '待自评'}</small></div>
                <div style="margin:6px 0">${renderRich(q.q, q.img)}</div>
                <div class="txt"><b>你的作答：</b>${esc(userTxt)}</div>
                <div class="ansPanel"><b>参考答案：</b><div class="ansText">${renderRich(q.ans || '', q.img)}</div></div>
                <div class="row" style="margin-top:8px">
                  <button type="button" class="miniBtn ${mk === false ? 'bad' : ''}" data-sub-mark="${esc(it.slotId)}" data-val="0">✕ 没答出来 / 关键步骤漏了</button>
                  <button type="button" class="miniBtn ${mk === true ? 'good' : ''}" data-sub-mark="${esc(it.slotId)}" data-val="1">✓ 思路与核心要点独立答对</button>
                </div>
              </section>`;
          })
          .join('')}
      </div>
      <div class="between" style="margin-top:12px">
        <small class="muted">${pending > 0 ? `还有 ${pending} 题未自评（不自评将按跳过处理）` : '全部主观题已完成自评'}</small>
        <button type="button" class="primary" id="btnConfirmSelfCheck">生成闭卷诊断报告与补弱清单 →</button>
      </div>
    `;
    dlg.querySelector('#btnCloseDiag')?.addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-sub-mark]').forEach((b) => {
      b.addEventListener('click', () => {
        subjectiveMarks[b.dataset.subMark] = b.dataset.val === '1';
        render();
      });
    });
    dlg.querySelector('#btnConfirmSelfCheck')?.addEventListener('click', finalizeQuiz);
  }

  function renderReport() {
    const res = graded;
    dlg.innerHTML = `
      <div class="between" style="margin-bottom:10px">
        <div>
          <span class="pill ${res.independentRate !== null && res.independentRate >= 80 && !res.roteGapDetected ? 'ok' : 'warn'}">🔒 ${esc(
            res.chCode
          )} 闭卷诊断报告（首次独立作答）</span>
          <h2 style="margin:6px 0 0">${esc(subjectMeta.shortName)} · ${esc(res.chCode)} ${esc(res.chTitle)}</h2>
        </div>
        <button type="button" id="btnCloseDiag">完成关闭</button>
      </div>

      <div class="summaryKpiGrid" style="margin-bottom:12px">
        <div class="summaryKpi">
          <small>首次独立正确率</small>
          <strong>${res.independentRate !== null ? `${res.independentRate}%` : '—'}</strong>
          <span>独立答对 ${res.independentCorrect}/${res.independentTries}</span>
        </div>
        <div class="summaryKpi">
          <small>原题独立表现</small>
          <strong>${res.originalRate !== null ? `${res.originalRate}%` : '—'}</strong>
          <span>答对 ${res.originalCorrect}/${res.originalTries} 题</span>
        </div>
        <div class="summaryKpi">
          <small>同类变式表现</small>
          <strong>${res.variantTries > 0 ? `${res.variantRate}%` : '本章无变式'}</strong>
          <span>${res.variantTries > 0 ? `换数答对 ${res.variantCorrect}/${res.variantTries}` : '以原题混排检验'}</span>
        </div>
        <div class="summaryKpi">
          <small>待补弱项</small>
          <strong>${res.weakQuestionIds.length + res.weakVariantKeys.length} 项</strong>
          <span>跳过 ${res.skipped} 题（不计掌握）</span>
        </div>
      </div>

      <section class="cardMini" style="margin-bottom:12px">
        <h3 style="margin:0 0 8px">🎯 诊断补弱清单</h3>
        <div class="diagRemList">
          ${remediation
            .map(
              (act, idx) => `
            <div class="diagRemItem tone-${esc(act.priority)}">
              <div>
                <b>${esc(act.title)}</b>
                <p class="muted" style="margin:4px 0 0;font-size:13.5px">${esc(act.detail)}</p>
              </div>
              <div class="row">
                ${
                  act.questionIds?.length
                    ? `<button type="button" class="miniBtn primary" data-rem-drill="${idx}">专项重练 (${act.questionIds.length} 题)</button>`
                    : ''
                }
                ${
                  act.variantKeys?.length
                    ? `<button type="button" class="miniBtn primary" data-rem-var="${esc(act.variantKeys[0])}">🎲 换数重算</button>`
                    : ''
                }
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <details open>
        <summary><b>逐题核对明细（现已揭晓章节与解析）</b></summary>
        <div style="margin-top:8px">
          ${res.itemResults
            .map((r, i) => {
              const item = quiz.items[i];
              const badge = r.ok === true ? '<span class="pill ok">✓ 独立答对</span>' : r.ok === false ? '<span class="pill warn">✕ 答错</span>' : '<span class="pill">⏭ 跳过</span>';
              const title = r.kind === 'variant' ? r.realTitle : `${item.question.t} · ${item.question.chCode || ''}`;
              const ansHtml =
                r.kind === 'variant'
                  ? `<div class="ansText">${renderRich(item.solution)}</div>`
                  : `<b>标准答案：${renderRich(formatCorrectAnswer(item.question) || '见下方解析')}</b>${
                      item.question.ans ? `<div class="ansText">${renderRich(item.question.ans, item.question.img)}</div>` : ''
                    }`;
              return `
                <div class="cardMini" style="margin-bottom:8px">
                  <div class="between">
                    <b>#${i + 1} ${esc(title)}</b>
                    ${badge}
                  </div>
                  <div class="muted" style="font-size:13px;margin:4px 0">你的首答：${esc((r.userAnswer || []).filter(Boolean).join(' / ') || '未作答')}</div>
                  <div class="ansPanel" style="margin-top:6px">${ansHtml}</div>
                </div>`;
            })
            .join('')}
        </div>
      </details>

      <div class="row" style="justify-content:flex-end;margin-top:14px">
        ${
          res.weakQuestionIds.length > 0 && onStartDrill
            ? `<button type="button" class="primary" id="btnDiagDrillAllWeak">一键补弱全部薄弱原题 (${res.weakQuestionIds.length} 题) →</button>`
            : ''
        }
        ${onOpenGuide ? '<button type="button" id="btnDiagOpenGuide">回本章精读复习</button>' : ''}
        <button type="button" id="btnDiagDone">关闭报告</button>
      </div>
    `;

    dlg.querySelector('#btnCloseDiag')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnDiagDone')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnDiagOpenGuide')?.addEventListener('click', () => {
      dlg.close();
      onOpenGuide?.();
    });
    dlg.querySelector('#btnDiagDrillAllWeak')?.addEventListener('click', () => {
      dlg.close();
      onStartDrill?.(res.weakQuestionIds, `${res.chCode} 闭卷诊断补弱`);
    });
    dlg.querySelectorAll('[data-rem-drill]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = remediation[Number(b.dataset.remDrill)];
        if (act?.questionIds?.length) {
          dlg.close();
          onStartDrill?.(act.questionIds, `${res.chCode} · ${act.title}`);
        }
      });
    });
    dlg.querySelectorAll('[data-rem-var]').forEach((b) => {
      b.addEventListener('click', () => {
        const vKey = b.dataset.remVar;
        dlg.close();
        openVariantModal({
          subjectId,
          variantKey: vKey,
          db: externalDb,
          onNotify
        });
      });
    });
  }

  function render() {
    if (stage === 'testing') renderTesting();
    else if (stage === 'selfcheck') renderSelfCheck();
    else renderReport();
  }

  dlg.addEventListener('close', () => dlg.remove());
  render();
  document.body.append(dlg);
  dlg.showModal();
}
