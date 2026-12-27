import { esc, renderRich, renderImageGallery } from '../core/render.js';
import { evaluateFill } from '../core/judge.js';
import { generateVariant } from '../core/variantEngine.js';

/**
 * Interactive "Change Numbers & Recalculate" modal for Analog Electronics & Probability.
 */
export function openVariantModal({ subjectId, variantKey, img = [], onNotify }) {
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

  function render() {
    const fakeQ = {
      t: '填空题',
      a: current.blanks.map((b) => b.answer),
      aliases: Object.fromEntries(current.blanks.map((b) => [b.answer, b.aliases || []]))
    };
    const grades = checked ? evaluateFill(fakeQ, answers) : [];

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:8px">
        <div>
          <span class="pill gold">🎲 改数变式重算（防背答案）</span>
          <h2 style="margin:4px 0 0">${esc(current.title)}</h2>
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

      <div class="row" style="justify-content:flex-end;margin-top:12px">
        ${
          !checked
            ? '<button type="button" class="primary" id="btnCheckVariant">核对计算结果 →</button>'
            : '<button type="button" class="primary" id="btnNextVariant2">🎲 换一组新数继续练</button>'
        }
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
          checked = true;
          render();
        }
      });
    });

    dlg.querySelector('#btnCheckVariant')?.addEventListener('click', () => {
      checked = true;
      render();
    });
  }

  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  render();
  document.body.append(dlg);
  dlg.showModal();
}
