import { esc, renderRich, renderImageGallery } from '../core/render.js';
import { formatCorrectAnswer } from '../core/judge.js';

/**
 * Generates a compact 2-column A4 "Exam-Eve Cram Sheet" print sheet
 * containing selected Wrong Questions, Starred Questions, Personal Notes, and Flashcards.
 */
export function openCramPrintModal({ meta, data, db, isWrong, onNotify }) {
  const old = document.getElementById('cramPrintDialog');
  if (old) old.remove();

  const Q = data.questions || [];
  const CARDS = data.cards || [];
  const wrongQs = Q.filter(isWrong);
  const starredQs = Q.filter((q) => Boolean(db.starred?.[q.id]));
  const notedQs = Q.filter((q) => Boolean(String(db.notes?.[q.id] || '').trim()));

  const state = {
    includeWrong: wrongQs.length > 0,
    includeStarred: starredQs.length > 0,
    includeNotes: notedQs.length > 0,
    includeCards: true
  };

  const dlg = document.createElement('dialog');
  dlg.id = 'cramPrintDialog';
  dlg.className = 'transferDialog cramDialog';

  function collectQuestions() {
    const map = new Map();
    if (state.includeWrong) wrongQs.forEach((q) => map.set(q.id, q));
    if (state.includeStarred) starredQs.forEach((q) => map.set(q.id, q));
    if (state.includeNotes) notedQs.forEach((q) => map.set(q.id, q));
    return [...map.values()];
  }

  function renderDialog() {
    const pickedQs = collectQuestions();
    const pickedCards = state.includeCards ? CARDS : [];

    dlg.innerHTML = `
      <div class="between">
        <div>
          <span class="pill gold">A4 紧凑双栏排版</span>
          <h2>${esc(meta.shortName)} · 考前急救打印包</h2>
        </div>
        <button type="button" id="closeCramBtn">关闭</button>
      </div>
      <p class="muted">将你的待巩固错题、星标收藏题、个人避坑笔记与高频闪卡整合成紧凑 A4 双栏速览表，打印带到考场门口过一遍即可。</p>

      <div class="cramOpts">
        <label class="cramCheck"><input type="checkbox" id="ckWrong" ${state.includeWrong ? 'checked' : ''}><span>待巩固错题（${wrongQs.length} 题）</span></label>
        <label class="cramCheck"><input type="checkbox" id="ckStar" ${state.includeStarred ? 'checked' : ''}><span>星标收藏题（${starredQs.length} 题）</span></label>
        <label class="cramCheck"><input type="checkbox" id="ckNote" ${state.includeNotes ? 'checked' : ''}><span>含个人笔记的题（${notedQs.length} 题）</span></label>
        <label class="cramCheck"><input type="checkbox" id="ckCards" ${state.includeCards ? 'checked' : ''}><span>高频速记闪卡（${CARDS.length} 张）</span></label>
      </div>

      <div class="hint">
        本次将排版输出：<b>${pickedQs.length}</b> 道重点题（已自动去重） + <b>${pickedCards.length}</b> 张速记闪卡。
      </div>

      <div class="row" style="justify-content:flex-end;margin-top:12px">
        <button type="button" class="primary" id="btnPrintCram" ${
          !pickedQs.length && !pickedCards.length ? 'disabled' : ''
        }>🖨️ 立即打印 / 导出 PDF</button>
      </div>
    `;

    dlg.querySelector('#closeCramBtn').addEventListener('click', () => dlg.close());
    dlg.querySelector('#ckWrong').addEventListener('change', (e) => {
      state.includeWrong = e.target.checked;
      renderDialog();
    });
    dlg.querySelector('#ckStar').addEventListener('change', (e) => {
      state.includeStarred = e.target.checked;
      renderDialog();
    });
    dlg.querySelector('#ckNote').addEventListener('change', (e) => {
      state.includeNotes = e.target.checked;
      renderDialog();
    });
    dlg.querySelector('#ckCards').addEventListener('change', (e) => {
      state.includeCards = e.target.checked;
      renderDialog();
    });

    dlg.querySelector('#btnPrintCram')?.addEventListener('click', () => {
      let sheet = document.getElementById('cramPrintSheet');
      if (sheet) sheet.remove();
      sheet = document.createElement('div');
      sheet.id = 'cramPrintSheet';
      sheet.className = 'cramPrintSheet';

      sheet.innerHTML = `
        <div class="cramSheetHeader">
          <h1>${esc(meta.name)} · 考前急救速览包</h1>
          <small>生成于 ${new Date().toLocaleDateString()} · 重点题 ${pickedQs.length} 道 · 速记卡 ${
        pickedCards.length
      } 张</small>
        </div>
        ${
          pickedQs.length
            ? `<div class="cramSheetCols">
                ${pickedQs
                  .map((q, i) => {
                    const qImgs = Array.isArray(q.img) ? q.img : q.img ? [q.img] : [];
                    const ans = formatCorrectAnswer(q);
                    const note = String(db.notes?.[q.id] || '').trim();
                    const fallbackPoint = q.key || String(q.ans || '').slice(0, 140);
                    return `
                      <div class="cramItem">
                        <div class="cramItemHead"><b>#${i + 1} [${esc(q.t)} · ${esc(q.chCode || '')}]</b>${
                      db.starred?.[q.id] ? ' ★' : ''
                    }</div>
                        <div class="cramStem">${renderRich(q.q, qImgs)}</div>
                        ${renderImageGallery(qImgs, q.q || '')}
                        ${
                          ans
                            ? `<div class="cramAns"><b>答：</b>${renderRich(ans, qImgs)}</div>`
                            : `<div class="cramAns"><b>要点：</b>${renderRich(fallbackPoint, qImgs)}</div>`
                        }
                        ${q.key && ans ? `<div class="cramKey">速记：${renderRich(q.key, qImgs)}</div>` : ''}
                        ${note ? `<div class="cramNote">📝 笔记：${esc(note)}</div>` : ''}
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : ''
        }
        ${
          pickedCards.length
            ? `<h2 class="cramSecTitle">高频速记闪卡（${pickedCards.length} 张）</h2>
              <div class="cramSheetCols">
                ${pickedCards
                  .map(
                    (c, i) => `
                    <div class="cramItem">
                      <div class="cramItemHead"><b>卡${i + 1} · ${esc(c.cat)}</b></div>
                      <div class="cramStem">${renderRich(c.ask)}</div>
                      <div class="cramAns">${renderRich(c.back)}</div>
                    </div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      `;

      document.body.append(sheet);
      document.body.classList.add('printingCram');
      dlg.close();

      const cleanup = () => {
        document.body.classList.remove('printingCram');
        sheet.remove();
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      setTimeout(() => {
        window.print();
        // Fallback cleanup if browser doesn't fire afterprint
        setTimeout(cleanup, 1500);
      }, 80);
      onNotify?.('已打开系统打印面板，可选择“另存为 PDF”或直接双面打印');
    });
  }

  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  renderDialog();
  document.body.append(dlg);
  dlg.showModal();
}
