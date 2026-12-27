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

const MAOGAI_COMPARISONS = [
  { title: '毛泽东思想活的灵魂 vs 党的三大优良作风', a: '活的灵魂：实事求是（精髓）、群众路线、独立自主', b: '三大优良作风：理论联系实际、密切联系群众、批评与自我批评' },
  { title: '新民主主义革命三大法宝 vs 基本纲领', a: '三大法宝：统一战线、武装斗争、党的建设', b: '革命动力：工人、农民（主力军）、城市小资产阶级、民族资产阶级' },
  { title: '社会主义改造：农业 vs 手工业 vs 资本主义工商业', a: '农业：互助组 → 初级社 → 高级社（自愿互利）', b: '资本主义工商业：和平赎买（委托加工→公私合营→全行业公私合营）' },
  { title: '邓小平理论 / 三个代表 / 科学发展观核心主题', a: '邓小平：什么是社会主义、怎样建设社会主义', b: '三个代表：建设什么样的党、怎样建设党；科学发展观：实现什么样的发展、怎样发展' }
];

const MAOGAI_TIMELINE = [
  { year: '1938 年 · 六届六中全会', event: '毛泽东首次提出“马克思主义中国化”命题' },
  { year: '1945 年 · 中共七大', event: '确立毛泽东思想为党的指导思想并写入党章' },
  { year: '1949–1956 年 · 过渡时期', event: '“一化三改”完成，确立社会主义基本制度' },
  { year: '1956 年 · 《论十大关系》与八大', event: '探索中国社会主义建设道路的良好开端' },
  { year: '1978 年 · 十一届三中全会', event: '开启改革开放和社会主义现代化建设历史新时期' },
  { year: '1982 年 · 中共十二大', event: '邓小平首次提出“建设有中国特色的社会主义”重大命题' },
  { year: '1992 年 · 南方谈话与十四大', event: '阐明社会主义本质，确立社会主义市场经济体制目标' },
  { year: '1997 / 2002 / 2012 年', event: '十五大（邓小平理论）、十六大（三个代表）、十八大（科学发展观）分别写入党章' }
];

function extractKeywords(keyText = '') {
  return [...new Set(
    String(keyText || '')
      .split(/[、；;，,+＋：:（()）\s→=]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 20 && !/^\d+$/.test(s))
  )].slice(0, 12);
}

/**
 * Maogai Universal Essay Template Workbench + Active Keyword Recall + Confusable Concepts & Timeline (P2).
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

  const subTab = specialState.subTab || 'essay'; // 'essay' | 'recall' | 'concepts'
  const pickIdx = Math.min(specialState.essayIdx || 0, Math.max(0, essayPool.length - 1));
  const activeQ = essayPool[pickIdx] || null;
  const draftMap = (specialState.essayDrafts ||= {});
  const curDraft = activeQ ? draftMap[activeQ.id] || '' : '';

  // Auxiliary keyword check (explicitly framed as non-semantic helper!)
  const keywords = activeQ ? extractKeywords(activeQ.key) : [];
  const hitKeywords = keywords.filter((kw) => curDraft.includes(kw));
  const missedKeywords = keywords.filter((kw) => !curDraft.includes(kw));

  const timelineReveal = (specialState.timelineReveal ||= {});

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">毛概专项提分 · 50分钟涂卡限速 + 关键词主动回忆 + 易混概念与时间线</span>
          <h1>毛概 · 客观题极速冲刺 & 闭卷主动回忆工作台</h1>
          <p>前 50 分钟稳拿 60 分客观题（单题 45 秒节奏训练）+ 后半场通过提纲默写、分点核对与模板套用稳拿主观大题。</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnMgCheat">📑 易混定位词速查</button>
      </div>
    </div>

    <div class="segTabs" style="margin-bottom:14px">
      <button type="button" class="${subTab === 'essay' ? 'on' : ''}" data-mg-tab="essay">✍️ 大题提纲默写 & 模板库</button>
      <button type="button" class="${subTab === 'recall' ? 'on' : ''}" data-mg-tab="recall">⚡ 50min 限速 & 随机闭卷抽背</button>
      <button type="button" class="${subTab === 'concepts' ? 'on' : ''}" data-mg-tab="concepts">🗓️ 易混概念对比 & 易错时间线</button>
    </div>

    ${
      subTab === 'recall'
        ? `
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
            <h2>🔒 主观题随机闭卷抽背（隐藏关键词与章节提示）</h2>
            <p class="muted">随机抽取 5 道简答 / 论述 / 材料分析题进入闭卷复测模式，先独立写出提纲与得分点，再逐点自评。</p>
            <div class="row">
              <button type="button" class="primary" id="btnClosedSubQuiz">🔒 随机抽 5 道大题闭卷抽背 →</button>
              <button type="button" id="btnClosedShortQuiz">🔒 专抽简答题分点默写 (5题)</button>
            </div>
          </section>
        `
        : ''
    }

    ${
      subTab === 'essay'
        ? `
          <section>
            <div class="between">
              <div>
                <h2>✍️ 论述 / 材料分析 / 简答 · 提纲默写与关键词自检</h2>
                <small>先独立默写要点或套用下方模板，再展开关键词辅助对照与挖空背诵</small>
              </div>
              <div class="row">
                <select id="selMgEssay" style="max-width:340px">
                  ${essayPool
                    .map(
                      (q, idx) =>
                        `<option value="${idx}" ${idx === pickIdx ? 'selected' : ''}>${esc(
                          `${q.t} · ${q.chCode} · ${q.q.replace(/\n/g, ' ').slice(0, 32)}…`
                        )}</option>`
                    )
                    .join('')}
                </select>
                <button type="button" class="miniBtn" id="btnRandEssay">🎲 随机抽题</button>
              </div>
            </div>

            ${
              activeQ
                ? `<div style="margin-top:12px">
                    ${activeQ.mat ? `<div class="matBox"><b>【背景材料】</b>\n${renderRich(activeQ.mat)}</div>` : ''}
                    <div class="qStem">${renderRich(activeQ.q)}</div>
                    <textarea id="mgEssayDraft" placeholder="先闭卷列出得分提纲（1/2/3点）或点击下方模板套用填空..." style="min-height:160px;margin-top:10px">${esc(
                      curDraft
                    )}</textarea>
                    <div class="row" style="margin-top:10px">
                      <button type="button" class="primary" id="btnToggleMgAns">${
                        specialState.showEssayAns ? '收起参考答案与自检' : '展开参考答案与关键词对照 →'
                      }</button>
                      <button type="button" id="btnClearMgDraft">清空作答区</button>
                      <button type="button" id="btnPracticeThisEssay">进入正式刷题计入 SRS</button>
                    </div>
                    ${
                      specialState.showEssayAns
                        ? `<div class="ansPanel" style="margin-top:12px">
                            ${
                              keywords.length
                                ? `<div class="hint" style="margin:0 0 10px">
                                    <b>关键词辅助自检（命中 ${hitKeywords.length} / ${keywords.length} 个参考词）：</b>
                                    <div class="row" style="margin-top:6px">
                                      ${hitKeywords.map((k) => `<span class="pill ok">✓ ${esc(k)}</span>`).join('')}
                                      ${missedKeywords.map((k) => `<span class="pill warn">○ 遗漏：${esc(k)}</span>`).join('')}
                                    </div>
                                    <small class="muted" style="display:block;margin-top:6px">⚠ 声明：此功能仅为字符级关键词辅助参考，不等同于语义评分。请以你自己对照下方参考答案分点核对为准。</small>
                                  </div>`
                                : ''
                            }
                            ${renderClozeAnswerHtml(activeQ.ans, activeQ.key)}
                          </div>`
                        : ''
                    }
                  </div>`
                : ''
            }
          </section>

          <section>
            <div class="between">
              <div>
                <h2>📝 我的大题万能模板库（${customTpls.length} 份自定义 + ${BUILTIN_TEMPLATES.length} 份内置结构）</h2>
                <small>自定义模板永久保存在本地并随 <code>FEZ.</code> 进度码跨设备同步</small>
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
                    <textarea id="newTplContent" placeholder="直接粘贴完整大题模板文本..." style="min-height:130px;margin-top:8px"></textarea>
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
                        <button type="button" class="miniBtn primary" data-insert-tpl="${esc(t.id)}">+ 套用到上方默写区</button>
                        ${!t.builtin ? `<button type="button" class="miniBtn bad" data-del-tpl="${esc(t.id)}">删除</button>` : ''}
                      </div>
                    </div>
                    <pre class="tplPreview">${esc(t.content)}</pre>
                  </article>`
                )
                .join('')}
            </div>
          </section>
        `
        : ''
    }

    ${
      subTab === 'concepts'
        ? `
          <section>
            <h2>⚖️ 高频相似概念对比（防单选/多选张冠李戴）</h2>
            <div class="grid">
              ${MAOGAI_COMPARISONS.map(
                (c) => `<article class="kmCard">
                  <h3 style="margin:0 0 6px">${esc(c.title)}</h3>
                  <div class="hint" style="margin:0 0 6px;padding:8px 10px">${esc(c.a)}</div>
                  <div class="warn" style="margin:0;padding:8px 10px">${esc(c.b)}</div>
                </article>`
              ).join('')}
            </div>
          </section>
          <section>
            <div class="between">
              <div>
                <h2>🗓️ 核心历史时间线闭卷抽背</h2>
                <small class="muted">先看着年份/会议名称在心里回想核心历史事件，再点击展开核对</small>
              </div>
              <button type="button" class="miniBtn" id="btnToggleAllTimeline">全部展开 / 收起</button>
            </div>
            <div class="timelineList" style="margin-top:10px">
              ${MAOGAI_TIMELINE.map((t, i) => {
                const open = Boolean(timelineReveal[i]);
                return `<div class="timelineRow" data-tl-idx="${i}">
                  <span class="pill gold">${esc(t.year)}</span>
                  <div class="timelineBody">${open ? esc(t.event) : '<span class="muted">点击核对本节点核心历史事件与理论突破…</span>'}</div>
                </div>`;
              }).join('')}
            </div>
          </section>
        `
        : ''
    }
  `);

  bindClozeInteractions(root);

  root.querySelector('#btnMgCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelectorAll('[data-mg-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.subTab = b.dataset.mgTab;
      renderMaogaiSpecialView(ctx);
    });
  });

  root.querySelector('#btnPace60')?.addEventListener('click', () => {
    start(shuffle(ids(objQs)).slice(0, Math.min(60, objQs.length)), 0, { paceSec: 45, taskTitle: '毛概 · 50分钟限速冲刺' });
  });
  root.querySelector('#btnPaceMulti')?.addEventListener('click', () => {
    start(shuffle(ids(multiQs)).slice(0, Math.min(20, multiQs.length)), 0, { paceSec: 45, taskTitle: '毛概 · 多选题狙击' });
  });
  root.querySelector('#btnPaceKy')?.addEventListener('click', () => start(ids(kaoyanQs), 0, { taskTitle: '毛概 · 考研真题专练' }));
  root.querySelector('#btnClosedSubQuiz')?.addEventListener('click', () => {
    start(shuffle(ids(essayPool)).slice(0, Math.min(5, essayPool.length)), 0, { isRetention: true, taskTitle: '毛概 · 随机闭卷大题抽背' });
  });
  root.querySelector('#btnClosedShortQuiz')?.addEventListener('click', () => {
    const shorts = Q.filter((q) => q.t === '简答题');
    const pool = shorts.length ? shorts : essayPool;
    start(shuffle(ids(pool)).slice(0, Math.min(5, pool.length)), 0, { isRetention: true, taskTitle: '毛概 · 简答题闭卷分点默写' });
  });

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
    db.templates.unshift({ id: `tpl-${Date.now()}`, title, tag, content, updatedAt: Date.now() });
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
  root.querySelector('#btnPracticeThisEssay')?.addEventListener('click', () => {
    if (activeQ) start([activeQ.id], 0, { taskTitle: `毛概 · ${activeQ.t}默写` });
  });

  root.querySelectorAll('[data-tl-idx]').forEach((row) => {
    row.addEventListener('click', () => {
      const idx = row.dataset.tlIdx;
      timelineReveal[idx] = !timelineReveal[idx];
      renderMaogaiSpecialView(ctx);
    });
  });
  root.querySelector('#btnToggleAllTimeline')?.addEventListener('click', () => {
    const anyClosed = MAOGAI_TIMELINE.some((_, i) => !timelineReveal[i]);
    MAOGAI_TIMELINE.forEach((_, i) => {
      timelineReveal[i] = anyClosed;
    });
    renderMaogaiSpecialView(ctx);
  });
}
