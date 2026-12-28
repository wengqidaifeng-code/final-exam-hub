import { esc, renderRich } from '../../core/render.js';

export function renderCardsView(ctx) {
  const { root, cfg, CARDS, unique, ids, shuffle, bar, fold, due, wrong, countDone, countMastered, view, start } = ctx;
  const cats = cfg.cardCategories?.length ? cfg.cardCategories : unique(CARDS.map((c) => c.cat));
  const dueC = CARDS.filter(due);
  const wrongC = CARDS.filter(wrong);

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <small>碎片时间高频记忆 · 点击翻转卡片并启用考期感知间隔复习</small>
          <h1>高频考点速记闪卡（${CARDS.length} 张）</h1>
          <p>覆盖核心概念、公式定理、易错辨析与得分口诀</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnCardsCram">🖨️ 打印急救闪卡</button>
      </div>
    </div>
    <section>
      <h2>快速开刷</h2>
      <div class="row">
        <button type="button" class="primary" id="btnDueCards" ${!dueC.length ? 'disabled' : ''}>到期复习卡片 · ${
          dueC.length
        }</button>
        <button type="button" id="btnWrongCards" ${!wrongC.length ? 'disabled' : ''}>待巩固卡片 · ${
          wrongC.length
        }</button>
        <button type="button" id="btnAllCards" ${!CARDS.length ? 'disabled' : ''}>全部 ${
          CARDS.length
        } 张随机抽背</button>
      </div>
    </section>
    <div class="grid">
      ${cats
        .map((cat) => {
          const a = CARDS.filter((c) => c.cat === cat);
          const d = countDone(a);
          const m = countMastered(a);
          return `
            <section>
              <div class="between"><h2>${esc(cat)}</h2><span class="pill">${a.length} 张</span></div>
              <small>已背 ${d} / ${a.length} · 已掌握 ${m}</small>
              ${bar(d, a.length)}
              <div class="row">
                <button type="button" class="primary" data-card-seq="${esc(cat)}">顺序背诵</button>
                <button type="button" data-card-rand="${esc(cat)}">随机抽卡</button>
              </div>
              ${fold(
                '展开本组卡片目录',
                a
                  .map(
                    (c) =>
                      `<div class="cardDirItem"><b>${renderRich(c.ask)}</b><div class="txt cardDirBack">${renderRich(
                        c.back
                      )}</div>${c.tip ? `<small>${renderRich(c.tip)}</small>` : ''}</div>`
                  )
                  .join('')
              )}
            </section>`;
        })
        .join('')}
    </div>
  `);

  root.querySelector('#btnCardsCram')?.addEventListener('click', () => ctx.openCramPrint());
  root.querySelector('#btnDueCards')?.addEventListener('click', () => start(ids(dueC)));
  root.querySelector('#btnWrongCards')?.addEventListener('click', () => start(ids(wrongC)));
  root.querySelector('#btnAllCards')?.addEventListener('click', () => start(shuffle(ids(CARDS))));
  root.querySelectorAll('[data-card-seq]').forEach((b) => {
    b.addEventListener('click', () => start(ids(CARDS.filter((c) => c.cat === b.dataset.cardSeq))));
  });
  root.querySelectorAll('[data-card-rand]').forEach((b) => {
    b.addEventListener('click', () => start(shuffle(ids(CARDS.filter((c) => c.cat === b.dataset.cardRand)))));
  });
}

export function renderErrorsView(ctx) {
  const { root, Q, CHAPTERS, TYPES, byCh, ids, shuffle, stat, wrong, isStarred, getNote, getDb, qLabel, fold, view, start, go, chState, errState } = ctx;
  const db = getDb();
  const chNotesEntries = Object.entries(db.chNotes || {})
    .filter(([, text]) => String(text || '').trim())
    .map(([chKey, text]) => ({
      ch: Number(chKey),
      chapter: CHAPTERS.find((c) => c.ch === Number(chKey)),
      text: String(text).trim()
    }))
    .filter((x) => x.chapter);

  const allWrong = Q.filter(wrong).sort((a, b) => stat(b).errors - stat(a).errors);
  const repeatWrong = Q.filter((x) => (stat(x).errors || 0) >= 2).sort((a, b) => stat(b).errors - stat(a).errors);
  const allStarred = Q.filter((x) => isStarred(x.id));
  const allNoted = Q.filter((x) => Boolean(getNote(x.id)));

  let shownList = allWrong;
  if (errState.filter === 'repeat') shownList = repeatWrong;
  else if (errState.filter === 'starred') shownList = allStarred;
  else if (errState.filter === 'noted') shownList = allNoted;
  else if (errState.filter !== 'all') shownList = allWrong.filter((x) => x.t === errState.filter);

  const masteredOld = Q.filter((x) => stat(x).errors > 0 && !wrong(x));
  const weakChs = CHAPTERS.map((c) => ({ c, w: byCh(c.ch).filter(wrong) }))
    .filter((o) => o.w.length > 0)
    .sort((a, b) => b.w.length - a.w.length);

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <small>错题自动收集（跨时段连对 3 次自动移出）· 同步管理反复错题、星标收藏与避坑笔记</small>
          <h1>错题本与考前收藏夹（待巩固 ${allWrong.length} · 反复错 ${repeatWrong.length} · 收藏 ${allStarred.length}）</h1>
          <p>历史攻克错题 ${masteredOld.length} 题 · 题目笔记 ${allNoted.length} 条 · 章节笔记 ${chNotesEntries.length} 条</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnErrCramPrint">🖨️ 考前 A4 急救打印</button>
      </div>
    </div>
    <section>
      <div class="row">
        <button type="button" class="${errState.filter === 'all' ? 'on' : ''}" data-err-filter="all">全部错题 (${
          allWrong.length
        })</button>
        <button type="button" class="${errState.filter === 'repeat' ? 'on' : ''}" data-err-filter="repeat">🔁 反复错题 (${
          repeatWrong.length
        })</button>
        <button type="button" class="${errState.filter === 'starred' ? 'on' : ''}" data-err-filter="starred">★ 星标收藏 (${
          allStarred.length
        })</button>
        <button type="button" class="${errState.filter === 'noted' ? 'on' : ''}" data-err-filter="noted">📝 笔记与词条 (${
          allNoted.length + chNotesEntries.length
        })</button>
        ${TYPES.map((t) => {
          const cnt = allWrong.filter((x) => x.t === t).length;
          return cnt
            ? `<button type="button" class="${errState.filter === t ? 'on' : ''}" data-err-filter="${esc(t)}">${esc(
                t
              )} (${cnt})</button>`
            : '';
        }).join('')}
      </div>
      <div class="row" style="margin-top:12px">
        <button type="button" class="primary" id="btnRetryErr" ${!shownList.length ? 'disabled' : ''}>立即重刷当前列表 (${
          shownList.length
        })</button>
        <button type="button" id="btnShuffleErr" ${!shownList.length ? 'disabled' : ''}>随机重刷</button>
      </div>
      ${
        weakChs.length
          ? `<div style="margin-top:12px"><small>薄弱章节分布：</small><div class="row">${weakChs
              .map(
                (o) =>
                  `<button type="button" data-weak-ch="${o.c.ch}">${esc(o.c.code)} · 错 ${o.w.length} 题</button>`
              )
              .join('')}</div></div>`
          : ''
      }
      <hr>
      ${
        errState.filter === 'noted' && chNotesEntries.length
          ? `<div style="margin-bottom:14px">
              <div style="margin-bottom:8px"><b>📚 章节精读笔记（${chNotesEntries.length} 条）</b></div>
              ${chNotesEntries
                .map(
                  (cn) => `<button type="button" class="list" data-jump-ch-note="${cn.ch}">${esc(
                    `${cn.chapter.code} · ${cn.chapter.title}\n📝 ${cn.text}`
                  )}</button>`
                )
                .join('')}
            </div>`
          : ''
      }
      ${
        shownList.length
          ? shownList
              .map((x, i) => {
                const note = getNote(x.id);
                const head = `${x.t} · ${qLabel(x)}${stat(x).errors ? ` · 错 ${stat(x).errors} 次` : ''}${
                  isStarred(x.id) ? ' · ★已收藏' : ''
                }`;
                return `<button type="button" class="list" data-err-idx="${i}">${esc(
                  `${head}\n${x.q.slice(0, 80)}${note ? `\n📝 ${note}` : ''}`
                )}</button>`;
              })
              .join('')
          : errState.filter === 'noted' && chNotesEntries.length
          ? ''
          : '<p class="muted">当前分组下暂无题目，继续保持！</p>'
      }
      ${
        masteredOld.length
          ? fold(
              `已连续答对 3 次移出的历史错题 (${masteredOld.length} 题)`,
              masteredOld
                .map(
                  (x, i) =>
                    `<button type="button" class="list" data-old-idx="${i}">${esc(
                      `${x.t} · ${qLabel(x)} · 已掌握\n${x.q.slice(0, 80)}`
                    )}</button>`
                )
                .join('')
            )
          : ''
      }
    </section>
  `);

  root.querySelector('#btnErrCramPrint')?.addEventListener('click', () => ctx.openCramPrint());
  root.querySelectorAll('[data-err-filter]').forEach((b) => {
    b.addEventListener('click', () => {
      errState.filter = b.dataset.errFilter;
      renderErrorsView(ctx);
    });
  });
  root.querySelector('#btnRetryErr')?.addEventListener('click', () => start(ids(shownList)));
  root.querySelector('#btnShuffleErr')?.addEventListener('click', () => start(shuffle(ids(shownList))));
  root.querySelectorAll('[data-weak-ch]').forEach((b) => {
    b.addEventListener('click', () => start(ids(byCh(Number(b.dataset.weakCh)).filter(wrong))));
  });
  root.querySelectorAll('[data-err-idx]').forEach((b) => {
    b.addEventListener('click', () => start(ids(shownList), Number(b.dataset.errIdx)));
  });
  root.querySelectorAll('[data-old-idx]').forEach((b) => {
    b.addEventListener('click', () => start(ids(masteredOld), Number(b.dataset.oldIdx)));
  });
  root.querySelectorAll('[data-jump-ch-note]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = CHAPTERS.findIndex((c) => c.ch === Number(b.dataset.jumpChNote));
      if (idx >= 0) chState.ch = idx;
      go('chapters');
    });
  });
}
