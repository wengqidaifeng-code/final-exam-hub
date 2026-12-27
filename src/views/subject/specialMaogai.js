import { esc, renderRich } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { renderClozeAnswerHtml, bindClozeInteractions } from '../../core/studyTools.js';

const BUILTIN_TEMPLATES = [
  {
    id: 'builtin-essay-zongfenzong',
    builtin: true,
    tag: '论述题 20分 · 总分总骨架',
    title: '论述题四段高分结构（是什么 → 为什么 → 怎么干 → 历史与现实意义）',
    content:
      '【总论点】______是中国共产党推进马克思主义中国化时代化的重大理论与实践成果，具有极其深远的历史意义和现实指导价值。\n\n' +
      '【第一，科学内涵与核心要义（是什么）】具体体现在：首先，______；其次，______；再次，______。\n\n' +
      '【第二，历史必然与实践要求（为什么 / 怎么干）】立足中国具体国情与时代特征，我们必须坚持______，把______同______有机统一起来，切实做到______。\n\n' +
      '【总结升华】实践证明，只有坚持党的领导、坚持把马克思主义基本原理同中国具体实际相结合、同中华优秀传统文化相结合，才能不断谱写中国特色社会主义新篇章。'
  },
  {
    id: 'builtin-material-dual',
    builtin: true,
    tag: '材料分析题 20分 · 原理+材料',
    title: '材料分析题双结合模板（亮原理 → 扣材料 → 谈启示）',
    content:
      '(1) 【亮明核心原理】材料深刻体现了______的基本原理/重要论断（写出课本关键词：______）。\n' +
      '【紧扣材料分析】从材料中可以看出，______（提炼材料关键事实/数据），这充分说明______，验证了______的科学性与真理性。\n\n' +
      '(2) 【现实启示与青年担当】站在新的历史起点上，一方面要坚持______，不断推进______；另一方面，作为新时代青年，我们要坚定“四个自信”，把个人理想融入党和国家事业，在全面建设社会主义现代化国家的火热实践中贡献青春力量。'
  },
  {
    id: 'builtin-ending',
    builtin: true,
    tag: '万能结尾段 · 考场救急',
    title: '通用时代意义与青年担当收尾段',
    content:
      '综上所述，______既一脉相承又与时俱进，是党和人民实践经验和集体智慧的结晶。新时代新征程，我们必须坚定理想信念，坚持“两个结合”，把理论学习转化为分析问题和解决问题的实际能力，立志做有理想、敢担当、能吃苦、肯奋斗的新时代好青年。'
  }
];

/**
 * Phase C · Maogai Universal Essay Template Workbench + 50-Min Scantron Speed Drill
 */
export function renderMaogaiSpecialView(ctx) {
  const { root, Q, ids, shuffle, getDb, save, view, start, specialState, onNotify } = ctx;
  const db = getDb();
  const customTpls = Array.isArray(db.templates) ? db.templates : [];
  const allTpls = [...customTpls, ...BUILTIN_TEMPLATES];

  const essayPool = Q.filter((q) => q.t === '论述题' || q.t === '材料分析题' || q.t === '简答题');
  const multiQs = Q.filter((q) => q.t === '多选题');
  const objQs = Q.filter((q) => !isSubjective(q));
  const kaoyanQs = Q.filter((q) => q.ky);

  const pickIdx = Math.min(specialState.essayIdx || 0, Math.max(0, essayPool.length - 1));
  const activeQ = essayPool[pickIdx] || null;
  const draftMap = (specialState.essayDrafts ||= {});
  const curDraft = activeQ ? draftMap[activeQ.id] || '' : '';

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">毛概专项提分 · 50分钟涂卡限速 + 大题万能模板库</span>
          <h1>毛概 · 客观题极速冲刺 & 大题模板组装器</h1>
          <p>前 50 分钟稳拿 60 分客观题（单题 45 秒节奏训练）+ 后半场套用「万能大题模板 + 踩分词挖空」稳拿 40 分论述/材料题</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnMgCheat">📑 易混定位词速查</button>
      </div>
    </div>

    <section class="dailyPlanCard">
      <h2 style="margin:0 0 6px">⚡ 50 分钟涂卡限速刷题（单题 45 秒倒计时节奏条）</h2>
      <small>训练在收卡前稳准拿下单选 30 + 多选 15 + 判断 15，彻底解决多选题犹豫超时问题</small>
      <div class="row" style="margin-top:10px">
        <button type="button" class="primary" id="btnPace60">⏱️ 60 题客观题限速模拟（45秒/题）→</button>
        <button type="button" id="btnPaceMulti">🎯 多选题陷阱 20 题狙击（45秒/题）</button>
        <button type="button" id="btnPaceKy">🏆 考研真题 ${kaoyanQs.length} 题专练</button>
      </div>
    </section>

    <section>
      <div class="between">
        <div>
          <h2>📝 我的大题万能模板库（已收藏 ${customTpls.length} 份自定义 + ${BUILTIN_TEMPLATES.length} 份内置框架）</h2>
          <small>同学发给你的毛概大题模板可直接点击下方粘贴保存，永久存在本地并随 <code>FEZ.</code> 进度码跨设备同步！</small>
        </div>
        <button type="button" class="primary miniBtn" id="btnToggleAddTpl">${
          specialState.addingTpl ? '收起新建框' : '+ 粘贴 / 导入我的大题模板'
        }</button>
      </div>

      ${
        specialState.addingTpl
          ? `<div class="tplEditorBox">
              <div class="row">
                <input type="text" id="newTplTitle" placeholder="模板标题（如：同学分享·毛概20分论述万能模板）" style="flex:2;min-width:200px">
                <input type="text" id="newTplTag" placeholder="适用题型标签（如：论述/材料通用）" style="flex:1;min-width:140px">
              </div>
              <textarea id="newTplContent" placeholder="直接在这里粘贴完整大题模板文本（支持分段与填空占位符）..." style="min-height:130px;margin-top:8px"></textarea>
              <div class="row" style="justify-content:flex-end;margin-top:8px">
                <button type="button" class="primary" id="btnSaveNewTpl">💾 保存到我的模板库</button>
              </div>
            </div>`
          : ''
      }

      <div class="tplGrid">
        ${allTpls
          .map(
            (t) => `
            <article class="tplCard ${t.builtin ? '' : 'isCustom'}">
              <div class="between">
                <div class="row">
                  <span class="pill ${t.builtin ? 'blue' : 'gold'}">${esc(t.tag || '自定义模板')}</span>
                  <b>${esc(t.title)}</b>
                </div>
                <div class="row">
                  <button type="button" class="miniBtn primary" data-insert-tpl="${esc(t.id)}">+ 套用到下方练习</button>
                  ${
                    !t.builtin
                      ? `<button type="button" class="miniBtn bad" data-del-tpl="${esc(t.id)}">删除</button>`
                      : ''
                  }
                </div>
              </div>
              <pre class="tplPreview">${esc(t.content)}</pre>
            </article>`
          )
          .join('')}
      </div>
    </section>

    <section>
      <div class="between">
        <div>
          <h2>✍️ 论述 / 材料分析 · 套模板实战工作台</h2>
          <small>任选一道大题，点击上方模板的「+ 套用到下方练习」直接填空默写，再点关键词挖空核对踩分点</small>
        </div>
        <div class="row">
          <select id="selMgEssay" style="max-width:340px">
            ${essayPool
              .map(
                (q, idx) =>
                  `<option value="${idx}" ${idx === pickIdx ? 'selected' : ''}>${esc(
                    `${q.t} · ${q.chCode} · ${q.q.replace(/\n/g, ' ').slice(0, 34)}…`
                  )}</option>`
              )
              .join('')}
          </select>
          <button type="button" class="miniBtn" id="btnRandEssay">🎲 随机抽一道大题</button>
        </div>
      </div>

      ${
        activeQ
          ? `<div style="margin-top:12px">
              ${activeQ.mat ? `<div class="matBox"><b>【背景材料】</b>\n${renderRich(activeQ.mat)}</div>` : ''}
              <div class="qStem">${renderRich(activeQ.q)}</div>
              ${activeQ.key ? `<div class="keyTag">核心踩分词：${renderRich(activeQ.key)}</div>` : ''}
              <textarea id="mgEssayDraft" placeholder="点击上方任意模板的「+ 套用到下方练习」，或在此直接按总分总默写..." style="min-height:170px;margin-top:10px">${esc(
                curDraft
              )}</textarea>
              <div class="row" style="margin-top:10px">
                <button type="button" class="primary" id="btnToggleMgAns">${
                  specialState.showEssayAns ? '收起参考答案' : '展开参考答案（关键词挖空对照）'
                }</button>
                <button type="button" id="btnClearMgDraft">清空作答区</button>
              </div>
              ${
                specialState.showEssayAns
                  ? `<div class="ansPanel" style="margin-top:10px">${renderClozeAnswerHtml(activeQ.ans, activeQ.key)}</div>`
                  : ''
              }
            </div>`
          : ''
      }
    </section>
  `);

  bindClozeInteractions(root);

  root.querySelector('#btnMgCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelector('#btnPace60')?.addEventListener('click', () => {
    start(shuffle(ids(objQs)).slice(0, Math.min(60, objQs.length)), 0, { paceSec: 45 });
  });
  root.querySelector('#btnPaceMulti')?.addEventListener('click', () => {
    start(shuffle(ids(multiQs)).slice(0, Math.min(20, multiQs.length)), 0, { paceSec: 45 });
  });
  root.querySelector('#btnPaceKy')?.addEventListener('click', () => start(ids(kaoyanQs)));

  root.querySelector('#btnToggleAddTpl')?.addEventListener('click', () => {
    specialState.addingTpl = !specialState.addingTpl;
    renderMaogaiSpecialView(ctx);
  });

  root.querySelector('#btnSaveNewTpl')?.addEventListener('click', () => {
    const title = root.querySelector('#newTplTitle')?.value.trim();
    const tag = root.querySelector('#newTplTag')?.value.trim() || '自定义模板';
    const content = root.querySelector('#newTplContent')?.value.trim();
    if (!title || !content) {
      onNotify('请填写模板标题和模板正文');
      return;
    }
    db.templates = Array.isArray(db.templates) ? db.templates : [];
    db.templates.unshift({
      id: `tpl-${Date.now()}`,
      title,
      tag,
      content,
      updatedAt: Date.now()
    });
    save();
    specialState.addingTpl = false;
    onNotify('大题模板已保存（可随进度码跨设备同步）');
    renderMaogaiSpecialView(ctx);
  });

  root.querySelectorAll('[data-del-tpl]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!confirm('确认删除这条自定义模板吗？')) return;
      db.templates = (db.templates || []).filter((t) => t.id !== b.dataset.delTpl);
      save();
      renderMaogaiSpecialView(ctx);
    });
  });

  root.querySelectorAll('[data-insert-tpl]').forEach((b) => {
    b.addEventListener('click', () => {
      const tpl = allTpls.find((t) => t.id === b.dataset.insertTpl);
      if (!tpl || !activeQ) return;
      const prev = draftMap[activeQ.id] || '';
      draftMap[activeQ.id] = prev ? `${prev}\n\n${tpl.content}` : tpl.content;
      const ta = root.querySelector('#mgEssayDraft');
      if (ta) {
        ta.value = draftMap[activeQ.id];
        ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
        ta.focus();
      }
      onNotify(`已套入模板「${tpl.title}」`);
    });
  });

  root.querySelector('#selMgEssay')?.addEventListener('change', (e) => {
    specialState.essayIdx = Number(e.target.value);
    specialState.showEssayAns = false;
    renderMaogaiSpecialView(ctx);
  });
  root.querySelector('#btnRandEssay')?.addEventListener('click', () => {
    specialState.essayIdx = Math.floor(Math.random() * essayPool.length);
    specialState.showEssayAns = false;
    renderMaogaiSpecialView(ctx);
  });
  root.querySelector('#mgEssayDraft')?.addEventListener('input', (e) => {
    if (activeQ) draftMap[activeQ.id] = e.target.value;
  });
  root.querySelector('#btnToggleMgAns')?.addEventListener('click', () => {
    specialState.showEssayAns = !specialState.showEssayAns;
    renderMaogaiSpecialView(ctx);
  });
  root.querySelector('#btnClearMgDraft')?.addEventListener('click', () => {
    if (activeQ) draftMap[activeQ.id] = '';
    renderMaogaiSpecialView(ctx);
  });
}
