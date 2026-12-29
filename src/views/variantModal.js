import { esc, renderRich, renderImageGallery } from '../core/render.js';
import { evaluateFill } from '../core/judge.js';
import { generateVariant, resolveVariantKey } from '../core/variantEngine.js';
import { loadSubjectDB, saveSubjectDB } from '../core/storage.js';
import { applyVariantOutcome, OUTCOMES } from '../core/mastery.js';
import { recordStudyEvent } from '../core/studyEvents.js';

/**
 * Interactive "Change Numbers & Recalculate" modal for Analog Electronics & Probability.
 * v3.0:
 * - Tracks variant mastery separately from original textbook question mastery (`db.variantStats`)
 * - Logs authentic variant study events for retention & achievement tracking
 * - Checks unit hints on Analog Electronics calculations
 */
export function openVariantModal({ subjectId, variantKey, img = [], db: externalDb = null, onNotify, onRecorded = null, onSaved = null }) {
  const old = document.getElementById('variantDialog');
  if (old) old.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'variantDialog';
  dlg.className = 'cheatsheetDialog variantDialog';

  let current = generateVariant(subjectId, variantKey);
  if (!current) {
    onNotify?.('本题暂未配置改数模板');
    return;
  }
  let answers = [];
  let checked = false;
  let startedAt = Date.now();
  let unitWarning = '';

  function detectUnitWarning(blanks, ansArr) {
    if (subjectId !== 'analog-electronics' && subjectId !== 'analog-electronics-opto') return '';
    for (let i = 0; i < blanks.length; i++) {
      const val = String(ansArr[i] || '').trim();
      const lbl = String(blanks[i].label || '');
      if (!val) continue;
      if (lbl.includes('mA') && /uA|μA|(?<!m)A$/i.test(val)) return `第 ${i + 1} 空要求单位为 mA，注意换算（1mA = 1000μA）`;
      if (lbl.includes('k\\Omega') && /(?<!k)Ω$/i.test(val)) return `第 ${i + 1} 空要求单位为 kΩ，注意换算（1kΩ = 1000Ω）`;
      if (lbl.includes('ms') && /(?<!m)s$/i.test(val)) return `第 ${i + 1} 空要求单位为 ms，注意 1s = 1000ms`;
    }
    return '';
  }

  function submitAndRecord() {
    if (checked) return;
    checked = true;
    const fakeQ = {
      t: '填空题',
      a: current.blanks.map((b) => b.answer),
      aliases: Object.fromEntries(current.blanks.map((b) => [b.answer, b.aliases || []]))
    };
    const grades = evaluateFill(fakeQ, answers);
    const hasAnyInput = answers.some((a) => String(a || '').trim().length > 0);
    const allCorrect = hasAnyInput && !grades.includes('miss');
    unitWarning = detectUnitWarning(current.blanks, answers);

    if (hasAnyInput) {
      const db = loadSubjectDB(subjectId);
      db.variantStats = db.variantStats || {};
      const canonicalKey = resolveVariantKey(subjectId, variantKey) || variantKey;
      const nextStat = applyVariantOutcome(db.variantStats[variantKey], allCorrect);
      db.variantStats[variantKey] = nextStat;
      if (canonicalKey !== variantKey) {
        db.variantStats[canonicalKey] = applyVariantOutcome(db.variantStats[canonicalKey], allCorrect);
      }
      saveSubjectDB(subjectId, db);

      if (externalDb && typeof externalDb === 'object') {
        externalDb.variantStats = externalDb.variantStats || {};
        externalDb.variantStats[variantKey] = { ...nextStat };
        if (canonicalKey !== variantKey) {
          externalDb.variantStats[canonicalKey] = { ...db.variantStats[canonicalKey] };
        }
      }

      if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
        window.dispatchEvent(
          new CustomEvent('feh:variant-stats-updated', {
            detail: { subjectId, variantKey, stat: { ...nextStat } }
          })
        );
      }

      recordStudyEvent({
        subjectId,
        itemId: variantKey,
        itemType: 'variant',
        mode: 'variant',
        outcome: allCorrect ? OUTCOMES.INDEPENDENT_CORRECT : OUTCOMES.INDEPENDENT_WRONG,
        isVariant: true,
        durationSec: Math.max(5, Math.round((Date.now() - startedAt) / 1000))
      });
      onSaved?.({ allCorrect, variantKey, stat: nextStat });
      onRecorded?.({ allCorrect, variantKey, stat: nextStat });
    }
    render();
  }

  function render() {
    const db = loadSubjectDB(subjectId);
    const vst = db.variantStats?.[variantKey] || { tries: 0, correct: 0, streak: 0 };
    const fakeQ = {
      t: '填空题',
      a: current.blanks.map((b) => b.answer),
      aliases: Object.fromEntries(current.blanks.map((b) => [b.answer, b.aliases || []]))
    };
    const grades = checked ? evaluateFill(fakeQ, answers) : [];
    const hasAnyInput = answers.some((a) => String(a || '').trim().length > 0);
    const allCorrect = checked && hasAnyInput && !grades.includes('miss');

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:8px">
        <div>
          <div class="row">
            <span class="pill gold">🎲 改数变式重算（独立于原题掌握度）</span>
            <span class="pill ${vst.correct >= 2 ? 'ok' : 'blue'}">变式已算对 ${vst.correct} / ${vst.tries} 次</span>
          </div>
          <h2 style="margin:6px 0 0">${esc(current.title)}</h2>
        </div>
        <div class="row">
          <button type="button" class="miniBtn" id="btnNextVariant">🎲 再换一组数</button>
          <button type="button" id="btnCloseVariant">关闭</button>
        </div>
      </div>

      ${img?.length ? renderImageGallery(img, '') : ''}
      <div class="matBox" style="margin-top:8px">${renderRich(current.prompt)}</div>

      <div class="variantInputs">
        ${current.blanks
          .map((b, i) => {
            const g = grades[i];
            const badge = checked
              ? g === 'miss'
                ? `<span class="pill warn">✕ 参考：${esc(b.answer)}</span>`
                : `<span class="pill ok">✓ 正确</span>`
              : '';
            return `
              <label class="variantRow">
                <span class="variantLbl">${renderRich(b.label)}</span>
                <input type="text" data-v-idx="${i}" value="${esc(answers[i] || '')}" placeholder="输入数值（支持小数或分数）" ${
              checked ? 'readonly' : ''
            }>
                ${badge}
              </label>`;
          })
          .join('')}
      </div>

      ${unitWarning ? `<div class="warn" style="margin-top:8px">⚠ 单位提醒：${esc(unitWarning)}</div>` : ''}

      <div class="between" style="margin-top:12px">
        <small class="muted">${
          checked
            ? hasAnyInput
              ? allCorrect
                ? '✓ 变式独立算对！已计入变式掌握度与「举一反三」进度。'
                : '本次变式有误，对照推导后建议再换一组数重算验证。'
              : '未填数值直接查看推导，不计入变式正确记录。'
            : '建议在草稿纸上完整列式计算后再填入数值核对。'
        }</small>
        <div class="row">
          ${
            !checked
              ? '<button type="button" class="primary" id="btnCheckVariant">核对计算结果 →</button>'
              : '<button type="button" class="primary" id="btnNextVariant2">🎲 换一组新数继续练</button>'
          }
        </div>
      </div>

      ${
        checked
          ? `<div class="ansPanel" style="margin-top:12px">
              <b>完整代入推导过程</b>
              <div class="ansText">${renderRich(current.solution)}</div>
            </div>`
          : ''
      }
    `;

    dlg.querySelector('#btnCloseVariant').addEventListener('click', () => dlg.close());
    const reroll = () => {
      current = generateVariant(subjectId, variantKey);
      answers = [];
      checked = false;
      unitWarning = '';
      startedAt = Date.now();
      render();
    };
    dlg.querySelector('#btnNextVariant')?.addEventListener('click', reroll);
    dlg.querySelector('#btnNextVariant2')?.addEventListener('click', reroll);

    dlg.querySelectorAll('[data-v-idx]').forEach((inp) => {
      inp.addEventListener('input', () => {
        answers[Number(inp.dataset.vIdx)] = inp.value;
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !checked) {
          e.preventDefault();
          submitAndRecord();
        }
      });
    });

    dlg.querySelector('#btnCheckVariant')?.addEventListener('click', submitAndRecord);
  }

  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  render();
  document.body.append(dlg);
  dlg.showModal();
}
