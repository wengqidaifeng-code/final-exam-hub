import { esc, renderRich } from '../../core/render.js';
import { hasVariantGenerator, listVariantKeys } from '../../core/variantEngine.js';
import { openVariantModal } from '../variantModal.js';

const ROUTE_STORAGE_KEY = 'feh-ae-handbook-route-v1';

function loadRouteProgress() {
  try {
    const raw = localStorage.getItem(ROUTE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveRouteProgress(map) {
  try {
    localStorage.setItem(ROUTE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function buildVideoUrl(video) {
  if (!video?.bvid) return '';
  return `https://www.bilibili.com/video/${video.bvid}/${video.p ? `?p=${video.p}` : ''}`;
}

export function renderJiNotesHtml(notes, { open = true, compact = false } = {}) {
  if (!notes) return '';
  const steps = Array.isArray(notes.steps) ? notes.steps : [];
  const pitfalls = Array.isArray(notes.pitfalls) ? notes.pitfalls : [];
  const summaryLabel = compact
    ? '📖 展开本地精讲笔记（原理 · 步骤 · 避坑 · 变式，免跳 B 站）'
    : '📖 姬清影本地精讲笔记（免跳 B 站自学 · 原理 / 步骤 / 避坑 / 变式）';
  return `
    <details class="jiNoteFold${compact ? ' isCompact' : ''}" ${open ? 'open' : ''}>
      <summary class="jiNoteSummary">${summaryLabel}</summary>
      <div class="jiNoteBody">
        ${
          notes.concept
            ? `<div class="jiNoteSec">
                <div class="jiNoteLabel">🧠 底层原理与前置知识</div>
                <div class="jiNoteText">${renderRich(notes.concept)}</div>
              </div>`
            : ''
        }
        ${
          steps.length
            ? `<div class="jiNoteSec">
                <div class="jiNoteLabel">🧭 姬氏分步破题法</div>
                <ol class="jiNoteSteps">${steps.map((s) => `<li>${renderRich(s)}</li>`).join('')}</ol>
              </div>`
            : ''
        }
        ${
          pitfalls.length
            ? `<div class="jiNoteSec jiNoteWarn">
                <div class="jiNoteLabel">⚠️ 姬老师高频避坑</div>
                <ul class="jiNoteList">${pitfalls.map((p) => `<li>${renderRich(p)}</li>`).join('')}</ul>
              </div>`
            : ''
        }
        ${
          notes.takeaway
            ? `<div class="jiNoteSec jiNoteTakeaway">
                <div class="jiNoteLabel">🔁 考场变式迁移</div>
                <div class="jiNoteText">${renderRich(notes.takeaway)}</div>
              </div>`
            : ''
        }
      </div>
    </details>
  `;
}

export function renderVideoBannerHtml(video) {
  if (!video?.bvid && !video?.notes) return '';
  const url = buildVideoUrl(video);
  const hasNotes = Boolean(video.notes);
  return `
    <div class="videoRefBox${hasNotes ? ' hasLocalNotes' : ''}">
      <div class="between">
        <div>
          <span class="pill blue">${hasNotes ? '📖 姬清影精讲 · 本地笔记' : '📺 B 站姬清影精讲'}</span>
          <b>${esc(video.title || '对应课后习题讲解')}</b>
          ${video.duration ? `<small>（${esc(video.duration)}）</small>` : ''}
        </div>
        ${
          url
            ? `<a class="extLinkBtn noPrint" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${hasNotes ? `原视频 P${esc(video.p || 1)} ↗` : `直达 P${esc(video.p || 1)} 观看 ↗`}</a>`
            : ''
        }
      </div>
      ${video.tip ? `<div class="videoTipText">💡 <b>姬氏破题抓手：</b>${renderRich(video.tip)}</div>` : ''}
      ${hasNotes ? renderJiNotesHtml(video.notes, { open: true }) : ''}
    </div>
  `;
}

const CN_NUM_MAP = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };
const CIRCLED_NUM_MAP = { '①': 1, '②': 2, '③': 3, '④': 4, '⑤': 5, '⑥': 6, '⑦': 7, '⑧': 8, '⑨': 9, '⑩': 10 };

function parseCnOrDigit(s) {
  if (!s) return 0;
  if (/^\d+$/.test(s)) return Number(s);
  return CN_NUM_MAP[s] || CIRCLED_NUM_MAP[s] || 0;
}

function parseSubItem(tag) {
  const mCirc = tag.match(/[①②③④⑤⑥⑦⑧⑨⑩]/);
  if (mCirc) return CIRCLED_NUM_MAP[mCirc[0]] || 0;
  const mParen = tag.match(/\((\d+)\)/);
  if (mParen) return Number(mParen[1]);
  return 0;
}

/**
 * Deterministic textbook sort key for blue-circle homework questions:
 * Chapter asc -> Self-tests (by number & sub-item) -> Textbook exercises (by ch.num & sub-item)
 * -> Chapter highlights/supplemental/examples.
 */
export function parseBlueSortKey(q) {
  const tag = (q.q?.match(/^（([^）]+)）/)?.[1] || '').trim();
  const ch = Number(q.ch ?? 99);
  const sub = parseSubItem(tag);

  // Self-test questions: e.g. 第1章自测题二, 第1章自测题五 T1.5, 第4章自测题一(2), 自测二⑧
  const mSelf = tag.match(/自测题?([一二三四五六七八九十\d]+)/);
  if (mSelf) {
    return [ch, 1, parseCnOrDigit(mSelf[1]), 0, sub, q.t === '单选题' ? 0 : q.t === '填空题' ? 1 : 2];
  }

  // Standard textbook exercise numbers: e.g. 习题 1.1③, 1.1①, 习题 2.4, 习题 6.1 & 6.3, 5.13④及接法
  const mEx = tag.match(/^(?:习题\s*)?(\d+)\.(\d+)/);
  if (mEx) {
    const major = Number(mEx[1]);
    const minor = Number(mEx[2]);
    // Put combined/supplemental sub-variants slightly after base or in sub-item order
    const hasAmp = tag.includes('&') ? 1 : 0;
    const isFollowup = /及接法/.test(tag) ? 1 : 0;
    // Special alignment: 5.1①② precedes 习题 5.1 (sub=0); 5.3 (原5.3②) sits between 5.3① and 5.3③; 6.1 · 运算选型 precedes 6.1 & 6.3
    let subRank = sub;
    if (major === 5 && minor === 1 && tag === '习题 5.1') subRank = 3;
    else if (major === 5 && minor === 3 && tag === '习题 5.3') subRank = 2;
    else if (major === 5 && minor === 13 && tag === '习题 5.13') subRank = 1;
    else if (major === 6 && minor === 1 && !hasAmp) subRank = 0;
    else if (major === 6 && minor === 1 && hasAmp) subRank = 1;
    else if (major === 7 && minor === 3 && tag === '习题 7.3') subRank = 1;
    return [ch, 2, major, minor, subRank, isFollowup];
  }

  // Chapter focus conceptual questions: 第8章重点
  if (/重点/.test(tag)) {
    return [ch, 1, 0, 0, q.t === '单选题' ? 1 : 2, 0];
  }

  // Supplemental homework / worked examples: 作业 7.2.7, 第8章例 4.3.1
  const mExtra = tag.match(/(\d+)\.(\d+)\.(\d+)/);
  if (mExtra) {
    return [ch, 3, Number(mExtra[1]), Number(mExtra[2]), Number(mExtra[3]), 0];
  }

  return [ch, 4, 999, 999, 999, 0];
}

export function sortBlueQuestions(list) {
  return [...list].sort((a, b) => {
    const ka = parseBlueSortKey(a);
    const kb = parseBlueSortKey(b);
    for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
      if ((ka[i] || 0) !== (kb[i] || 0)) return (ka[i] || 0) - (kb[i] || 0);
    }
    return String(a.id).localeCompare(String(b.id));
  });
}

/**
 * Truncate rich text safely without splitting inside $...$, $$...$$, or 【图N】 tokens.
 */
export function truncateRichSnippet(text, maxLen = 120) {
  const s = String(text ?? '');
  if (s.length <= maxLen) return { text: s, truncated: false };
  const tokenRe = /\$\$[\s\S]+?\$\$|(?<!\\)\$(?!\s)[^$\n]+?(?<!\s)\$|【图\d+】/g;
  let cut = maxLen;
  for (const m of s.matchAll(tokenRe)) {
    const start = m.index;
    const end = start + m[0].length;
    if (start < cut && end > cut) {
      cut = start;
      break;
    }
    if (start >= cut) break;
  }
  const clean = s.slice(0, Math.max(24, cut)).replace(/[，、；：,\s]+$/, '');
  return { text: clean, truncated: clean.length < s.length };
}

const HANDBOOK_ROUTE = [
  { id: 's1', badge: 'S1', step: '第1次', title: '第1章 器件基础', desc: '全部作业题（自测二/五、1.1①～④、1.2、1.4、1.6、1.10）；重点看 1.6、1.10 和自测五（T1.5）。', target: '能判断二极管、稳压管和三极管的工作状态', qIds: ['ae-hw-2', 'ae-hb-1', 'ae-hw-37', 'ae-hw-38', 'ae-hw-1', 'ae-hw-1-fet', 'ae-hw-39', 'ae-hb-2', 'ae-hw-3', 'ae-hw-4', 'ae-hb-3'] },
  { id: 's2', badge: 'S2', step: '第2次', title: '第2章 放大电路（一）', desc: '2.4、2.6、2.7；Q 点、直接耦合戴维南图解法与偏置故障。', target: '能画负载线并准确求 Q 点', qIds: ['ae-hb-4', 'ae-hw-5', 'ae-hb-5'] },
  { id: 's3', badge: 'S3', step: '第3次', title: '第2章 放大电路（二）', desc: '2.12、2.16、2.18；共集射随、场效应管与复合管。', target: '能认组态并写 $A_u, R_i, R_o$', qIds: ['ae-hw-6', 'ae-hw-7', 'ae-hw-8'] },
  { id: 's4', badge: 'S4', step: '第4次', title: '第3章 集成运放与差分', desc: '自测二（含⑧）、3.3、3.4、3.6、作业 7.2.7；差分与多级放大。', target: '分清差模/共模和单端/双端输出', qIds: ['ae-hw-10', 'ae-hw-9', 'ae-hw-44', 'ae-hw-11', 'ae-hw-45', 'ae-hw-12', 'ae-hw-13'] },
  { id: 's5', badge: 'S5', step: '第5次', title: '第4章 频率响应', desc: '自测一(2)(3)(4)、自测三、4.2；截止频率、相位与波特图反推传函。', target: '能读波特图并写传递函数表达式', qIds: ['ae-hw-16', 'ae-hw-14', 'ae-hw-15', 'ae-hw-17', 'ae-hw-18'] },
  { id: 's6', badge: 'S6', step: '第6次', title: '第5章 反馈（一）', desc: '5.1（含①②）、5.2、5.3①～④、5.4、5.7；直流/交流、正/负反馈与四种组态判别。', target: '秒判电压/电流、串联/并联负反馈', qIds: ['ae-hw-46', 'ae-hb-6', 'ae-hb-7', 'ae-hw-49', 'ae-hw-19', 'ae-hw-50', 'ae-hw-51', 'ae-hb-8', 'ae-hb-9'] },
  { id: 's7', badge: 'S7', step: '第7次', title: '第5章 反馈（二）', desc: '5.9～5.11、5.13（含④及接法）；深度负反馈估算、故障分析与电路选型。', target: '能写 $F$、$A_{uf}$ 并分析开短路故障', qIds: ['ae-hb-10', 'ae-hw-21', 'ae-hw-22', 'ae-hw-20', 'ae-hw-55'] },
  { id: 's8', badge: 'S8', step: '第8次', title: '第6章 信号运算（一）', desc: '6.1～6.3、6.6；反相/同相比例、限幅、T 型网络与加减法。', target: '熟练用虚短虚断写输入输出关系', qIds: ['ae-hw-56', 'ae-hw-23', 'ae-hb-11', 'ae-hw-58', 'ae-hw-24'] },
  { id: 's9', badge: 'S9', step: '第9次', title: '第6章 信号运算（二）', desc: '6.10、6.11、6.18、6.20；多运放、积分波形、乘法器与滤波。', target: '能画积分波形并判断滤波类型与阶数', qIds: ['ae-hb-12', 'ae-hw-25', 'ae-hb-13', 'ae-hw-26'] },
  { id: 's10', badge: 'S10', step: '第10次', title: '第7章 波形与信号处理', desc: '7.1①～⑥、7.3（含③）、7.14、7.17、7.22；振荡、比较器波形与精密整流。', target: '能画比较器波形并算 $T=(R_1+R_2)C\\ln 3$', qIds: ['ae-hw-64', 'ae-hw-27', 'ae-hw-65', 'ae-hw-66', 'ae-hw-67', 'ae-hw-28', 'ae-hw-29', 'ae-hw-68', 'ae-hw-31', 'ae-hw-30', 'ae-hb-14'] },
  { id: 's11', badge: 'S11', step: '第11次', title: '第8章功放 & 全盘自测', desc: '第 8 章甲乙类 OCL 功放例题 + 遮住答案重刷错题与公式速查。', target: '完整走通 1–8 章考前闭环', qIds: ['ae-hw-32', 'ae-hw-33', 'ae-hw-34', 'ae-hw-35'] }
];

const HANDBOOK_VARIANTS = [
  { ch: 0, title: '第1章 变式1 · 三极管状态', prompt: '$V_{CC}=12\\text{V}$，$R_c=2\\text{k}\\Omega$，$R_b=100\\text{k}\\Omega$，$\\beta=100$，$U_{BE}=0.7\\text{V}$；基极加 $3\\text{V}$。判断 $T$ 的工作状态并求 $I_C$、$U_{CE}$。', ans: '先假设放大：$I_B=\\frac{3-0.7}{100\\text{k}\\Omega}=23\\mu\\text{A}$；$I_C=\\beta I_B=2.3\\text{mA}$；$U_{CE}=12-2.3\\text{mA}\\times 2\\text{k}\\Omega=7.4\\text{V}>0.7\\text{V}$，故**放大区**成立。' },
  { ch: 0, title: '第1章 变式2 · 稳压管带负载', prompt: '$U_Z=6\\text{V}$，$R=1\\text{k}\\Omega$，$R_L=1\\text{k}\\Omega$，$I_{Z\\min}=5\\text{mA}$，$I_{Z\\max}=20\\text{mA}$，$U_i=20\\text{V}$。求 $U_o$ 和 $I_Z$。', ans: '假设稳压击穿：$I_Z=\\frac{20-6}{1\\text{k}\\Omega}-\\frac{6}{1\\text{k}\\Omega}=14-6=8\\text{mA}$，位于 $5\\sim 20\\text{mA}$ 内；故稳压成立，$U_o=6\\text{V}$，$I_Z=8\\text{mA}$。' },
  { ch: 1, title: '第2章 变式1 · 共射 Q 点与小信号', prompt: '$V_{CC}=12\\text{V}$，$R_b=500\\text{k}\\Omega$，$R_c=4\\text{k}\\Omega$，$\\beta=100$，$U_{BE}=0.7\\text{V}$，$r_{bb\'}=100\\Omega$，$R_L=\\infty$。求 $Q$、$r_{be}$、$A_u$、$R_i$、$R_o$。', ans: '$I_{BQ}=\\frac{12-0.7}{500\\text{k}\\Omega}\\approx 22.6\\mu\\text{A}$，$I_{CQ}\\approx 2.26\\text{mA}$，$U_{CEQ}=12-2.26\\times 4\\approx 2.96\\text{V}$；$r_{be}\\approx 100+101\\times\\frac{26}{2.28}\\approx 1.26\\text{k}\\Omega$；$A_u=-\\frac{100\\times 4}{1.26}\\approx -317$，$R_i\\approx 1.26\\text{k}\\Omega$，$R_o=4\\text{k}\\Omega$。' },
  { ch: 1, title: '第2章 变式2 · 共集估算', prompt: '$V_{CC}=12\\text{V}$，$R_b=200\\text{k}\\Omega$，$R_e=2\\text{k}\\Omega$，$\\beta=80$，$r_{be}=1\\text{k}\\Omega$，$R_s=1\\text{k}\\Omega$，$R_L=\\infty$。求 $A_u$、$R_i$、$R_o$。', ans: '$I_{BQ}=\\frac{12-0.7}{200\\text{k}+81\\times 2\\text{k}}\\approx 31.2\\mu\\text{A}$；$A_u=\\frac{81\\times 2}{1+81\\times 2}\\approx 0.994$；$R_i=200\\text{k}\\parallel(1\\text{k}+162\\text{k})\\approx 90\\text{k}\\Omega$；$R_o\\approx 2\\text{k}\\parallel\\frac{1\\text{k}+1\\text{k}}{81}\\approx 24\\Omega$。' },
  { ch: 2, title: '第3章 变式1 · 差分单端/双端', prompt: '$\\beta=100$，$r_{be}=2.6\\text{k}\\Omega$，$R_c=5\\text{k}\\Omega$，$u_{i1}=10\\text{mV}$，$u_{i2}=6\\text{mV}$。求 $u_{id}$、$u_{ic}$、单端 $A_d$ 和 $\\Delta u_o$。', ans: '$u_{id}=10-6=4\\text{mV}$，$u_{ic}=\\frac{10+6}{2}=8\\text{mV}$；单端 $A_d=-\\frac{100\\times 5}{2\\times 2.6}\\approx -96.2$，$\\Delta u_o=-96.2\\times 4\\text{mV}\\approx -0.385\\text{V}$。若改为双端输出，$A_d\\approx -192.3$。' },
  { ch: 2, title: '第3章 变式2 · 运放三级分工', prompt: '集成运放输入级为什么要用差分放大电路？中间级和输出级通常各起什么作用？', ans: '输入级采用差分放大以抑制零点漂移和共模干扰；中间级多用共射电路提供高电压增益；输出级常用互补对称或共集电路，增强带负载能力并减小非线性失真。' },
  { ch: 3, title: '第4章 变式1 · 参数反写传函', prompt: '中频电压增益为 $100$（$40\\text{dB}$），$f_L=20\\text{Hz}$，$f_H=200\\text{kHz}$，中频相位为 $-180^\\circ$。写出 $\\dot{A}_u(f)$ 的表达式。', ans: '$$\\dot{A}_u(f) \\approx \\frac{-100\\cdot \\mathrm{j}\\frac{f}{20}}{\\left(1+\\mathrm{j}\\frac{f}{20}\\right)\\left(1+\\mathrm{j}\\frac{f}{200\\times 10^3}\\right)}$$ $f_L$ 与 $f_H$ 分别为下限与上限 $-3\\text{dB}$ 截止频率。' },
  { ch: 3, title: '第4章 变式2 · 截止频率与相位', prompt: '单管共射电路在 $f=f_L$ 和 $f=f_H$ 时，电压增益约为中频的多少？相位各是多少？', ans: '两处增益均约为中频的 $0.707$ 倍（$-3\\text{dB}$）；相位方面：$f_L$ 处约 $-135^\\circ$（超前 $45^\\circ$），$f_H$ 处约 $-225^\\circ$（滞后 $45^\\circ$）。' },
  { ch: 4, title: '第5章 变式1 · 深度负反馈稳定性', prompt: '电压串联负反馈：$A=1000$，$F=0.01$。求 $1+AF$、$A_f$；若开环 $A$ 变化 $10\\%$，闭环 $A_f$ 相对变化约多少？', ans: '$AF=10$，$1+AF=11$；$A_f=\\frac{1000}{11}\\approx 90.9$；相对变化 $\\frac{\\Delta A_f}{A_f}\\approx\\frac{\\Delta A/A}{1+AF}=\\frac{10\\%}{11}\\approx 0.91\\%$。' },
  { ch: 4, title: '第5章 变式2 · 反馈组态与阻抗', prompt: '要稳定输出电压并提高输入电阻，应引入哪种反馈？要稳定输出电流并降低输入电阻呢？', ans: '稳定输出电压且提高 $R_i$ → **电压串联负反馈**；稳定输出电流且降低 $R_i$ → **电流并联负反馈**。' },
  { ch: 5, title: '第6章 变式1 · 反相加法器', prompt: '$R_1=10\\text{k}\\Omega$，$R_2=20\\text{k}\\Omega$，$R_f=100\\text{k}\\Omega$，$u_{i1}=0.2\\text{V}$，$u_{i2}=0.5\\text{V}$。求输出 $u_o$。', ans: '$u_o=-\\left(\\frac{100}{10}\\times 0.2 + \\frac{100}{20}\\times 0.5\\right)=-(2+2.5)=-4.5\\text{V}$。' },
  { ch: 5, title: '第6章 变式2 · 反相积分器', prompt: '$R=10\\text{k}\\Omega$，$C=1\\mu\\text{F}$，$u_i=1\\text{V}$ 恒定，$u_o(0)=0$。求 $10\\text{ms}$ 后 $u_o$ 为多少？', ans: '时间常数 $RC=10\\text{ms}$；$u_o=-\\frac{1}{RC}u_i t=-\\frac{1}{0.01}\\times 1\\times 0.01=-1\\text{V}$。' },
  { ch: 6, title: '第7章 变式1 · 改变定时电阻', prompt: '习题 7.17 中若 $R_2$ 改为 $30\\text{k}\\Omega$，其余参数（$R_1=10\\text{k}\\Omega, C=0.1\\mu\\text{F}$）不变。求 $T$、$T_1$、$T_2$。', ans: '$T=(R_1+R_2)C\\ln 3=40\\text{k}\\times 0.1\\mu\\text{F}\\times\\ln 3\\approx 4.4\\text{ms}$；$T_1=R_1C\\ln 3\\approx 1.1\\text{ms}$；$T_2=R_2C\\ln 3\\approx 3.3\\text{ms}$。' },
  { ch: 6, title: '第7章 变式2 · 窗口比较器', prompt: '窗口比较器阈值为 $1\\text{V}$ 和 $3\\text{V}$，窗口外输出高电平 $6\\text{V}$、窗口内输出低电平 $0\\text{V}$；当 $u_i=0.5\\text{V}, 2\\text{V}, 4\\text{V}$ 时 $u_o$ 分别为多少？', ans: '窗口内 $(1,3)\\text{V}$ 输出 $0\\text{V}$，窗口外输出 $6\\text{V}$：故 $0.5\\text{V}\\to 6\\text{V}$，$2\\text{V}\\to 0\\text{V}$，$4\\text{V}\\to 6\\text{V}$。' }
];

const HANDBOOK_PITFALLS = [
  '三极管不算 $U_{CE}$ 就直接写“放大”：必须算完 $U_{CE}$，不够大就是饱和。',
  '稳压管不算 $I_Z$：$I_Z < I_{Z\\min}$ 时没有击穿，必须按开路分压计算。',
  '习题 2.4 / 2.7 把直接耦合 $R_L$ 当隔直：无隔直电容时 $Q$ 点会变，必须先做戴维南等效。',
  '差分单端输出忘写分母 $2$：$A_d = -\\frac{\\beta R_c}{2r_{be}}$。',
  '串联/并联搞反：牢记“串联增 $R_i$、并联减 $R_i$；电压减 $R_o$、电流增 $R_o$”。',
  '习题 5.10 故障分析不检查反馈：$R_1$ 开路或短路后，先看电路是否仍存在负反馈。',
  '积分器忘负号或斜率方向：$u_i>0 \\Rightarrow u_o$ 线性下降，$\\Delta u_o = -\\frac{u_i}{RC}\\Delta t$。',
  '滞回比较器在上下阈值之间乱翻转：中间区域必须严格保持原输出状态不变。',
  '习题 7.17 把 $\\ln 3$ 误写成 $\\ln 2$：$\\pm 12\\text{V}$ 与 $\\pm 6\\text{V}$ 比值为 $3$，故必为 $\\ln 3$。',
  '波形题漏标幅值与单位：$\\pm 6\\text{V}$、$\\pm 12\\text{V}$、$\\pm 2.5\\text{V}$ 与转折时刻务必标清。'
];

const BJT_REGION_CASES = [
  { id: 'bjt1', prompt: '硅 NPN 管测得静态电位：$U_B = 2.7\\text{V}$，$U_E = 2.0\\text{V}$，$U_C = 6.5\\text{V}$。该管处于？', ans: '放大区', explain: '$U_{BE}=0.7\\text{V}>0$（发射结正偏），$U_{BC}=2.7-6.5=-3.8\\text{V}<0$（集电结反偏），故处于**放大区**。' },
  { id: 'bjt2', prompt: '硅 NPN 管测得静态电位：$U_B = 1.0\\text{V}$，$U_E = 0.3\\text{V}$，$U_C = 0.6\\text{V}$。该管处于？', ans: '饱和区', explain: '$U_{BE}=0.7\\text{V}$ 正偏，且 $U_{BC}=1.0-0.6=+0.4\\text{V}>0$ 亦正偏（$U_{CE}=0.3\\text{V}$），故处于**饱和区**。' },
  { id: 'bjt3', prompt: '硅 NPN 管测得静态电位：$U_B = 0.2\\text{V}$，$U_E = 0\\text{V}$，$U_C = 12\\text{V}$（$V_{CC}=12\\text{V}$）。该管处于？', ans: '截止区', explain: '$U_{BE}=0.2\\text{V}<0.5\\text{V}$ 未导通，集电极电流几乎为 0，$U_C\\approx V_{CC}$，处于**截止区**。' },
  { id: 'bjt4', prompt: '固定偏置共射电路 $V_{CC}=12\\text{V}$，$R_b=200\\text{k}\\Omega$，$R_c=3\\text{k}\\Omega$，$\\beta=100$，$U_{BE}=0.7\\text{V}$。判断工作区：', ans: '饱和区', explain: '$I_B\\approx\\frac{12-0.7}{200\\text{k}}=56.5\\mu\\text{A}$，若放大则 $\\beta I_B R_c = 5.65\\text{mA}\\times 3\\text{k}=16.95\\text{V} > V_{CC}=12\\text{V}$，明显进入**饱和区**！' },
  { id: 'bjt5', prompt: '硅 PNP 管测得静态电位：$U_E = 5.0\\text{V}$，$U_B = 4.3\\text{V}$，$U_C = 1.2\\text{V}$。该管处于？', ans: '放大区', explain: 'PNP 管发射结正偏要求 $U_E > U_B$（$U_{EB}=0.7\\text{V}$），集电结反偏要求 $U_B > U_C$（$4.3>1.2$），满足**放大区**条件！' }
];

const KEY_FORMULAS = [
  { name: 'BJT 小信号输入电阻 $r_{be}$', formula: '$r_{be} = r_{bb\'} + (1+\\beta)\\frac{U_T}{I_{EQ}}$（常温 $U_T\\approx 26\\text{mV}$，$r_{bb\'}\\approx 200\\Omega$）', unitCheck: '注意 $I_{EQ}$ 用 $\\text{mA}$ 代入时，$26\\text{mV}/I_{EQ}(\\text{mA})$ 结果单位直接为 $\\Omega$！' },
  { name: '共射放大倍数 $A_u$（无射极负反馈）', formula: '$A_u = -\\frac{\\beta R_L\'}{r_{be}}$，其中 $R_L\' = R_c \\parallel R_L$', unitCheck: '别漏反相负号！$R_L\'$ 与 $r_{be}$ 必须统一为 $\\Omega$ 或 $\\text{k}\\Omega$。' },
  { name: '共集（射随器）输入与输出电阻', formula: '$R_i = R_b \\parallel [r_{be} + (1+\\beta)R_L\']$，$R_o = R_e \\parallel \\frac{r_{be}+R_b\\parallel R_s}{1+\\beta}$', unitCheck: '射随器 $A_u\\approx 1$（同相）、$R_i$ 大、$R_o$ 小（通常几十欧姆，注意单位 $\\Omega$ vs $\\text{k}\\Omega$）。' },
  { name: '差分放大电路双入单出差模增益 $A_d$', formula: '$A_d = -\\frac{\\beta R_c}{2r_{be}}$（双端输出无分母 2）；$R_{id}=2r_{be}$', unitCheck: '先判断输入输出方式（双/单入、双/单出），恒流源下共模增益 $A_c\\approx 0$。' },
  { name: '直接耦合带载 $R_L$ 戴维南等效（2.4 / 2.7）', formula: '$V_{CC}\'=\\frac{R_L}{R_c+R_L}V_{CC}$，$R_c\'=R_c\\parallel R_L$，$U_{CEQ}=V_{CC}\'-I_{CQ}R_c\'$', unitCheck: '无隔直电容时 $R_L$ 改变直流工作点 $Q$；最大不失真有效值 $U_{om}$ 别忘除以 $\\sqrt{2}$！' },
  { name: '理想 OCL 甲乙类功放三红线', formula: '$P_{om}=\\frac{V_{CC}^2}{2R_L}$，$P_{T1\\max}\\approx 0.2P_{om}$，$|U_{(BR)CEO}|>2V_{CC}$', unitCheck: '若计入 $U_{CES}$ 与射极电阻 $R_3$，先算 $U_{omax}=\\frac{V_{CC}-|U_{CES}|}{R_3+R_L}R_L$ 再代 $\\frac{U_{omax}^2}{2R_L}$。' }
];

const CIRCUIT_STEP_GUIDES = [
  'Step 1 · 画直流通路（电容开路、交流源置零）→ 判工作区（检查 $I_{BQ}R_c\\beta$ 是否超 $V_{CC}$）',
  'Step 2 · 求静态工作点 $Q$（$I_{BQ}, I_{CQ}, U_{CEQ}$），核对单位 $\\mu\\text{A}/\\text{mA}/\\text{V}$',
  'Step 3 · 算小信号参数 $r_{be} = 200 + (1+\\beta)\\frac{26}{I_{EQ}(\\text{mA})}$ 或 $g_m$',
  'Step 4 · 画微变等效电路（电容短路、直流源接地）→ 求 $A_u$（检查正负号）、$R_i$、$R_o$'
];

/**
 * Analog Electronics Telecom Blue-Circle Homework Hub + Handbook Route + Step-by-Step Circuit Lab.
 */
export function renderAnalogSpecialView(ctx) {
  const { root, meta, Q, CHAPTERS, ids, done, mastered, wrong, level, bar, view, start, beginExamTemplate, specialState, getDb, onNotify } = ctx;
  const db = getDb();
  const hwQs = sortBlueQuestions(Q.filter((q) => q.paper === 'HW-BLUE'));
  const hwMastered = hwQs.filter(mastered).length;
  const scopes = [
    { title: '本次蓝圈作业', items: hwQs.filter((q) => q.alsoFrom?.includes('本次蓝圈作业')), note: '第 1–3、5–7 章。页码对应新版作业 PDF，合并题和拆分小问按本站练习计数。' },
    { title: '第4章自练', items: hwQs.filter((q) => q.alsoFrom?.includes('第4章自练')), note: '自测一③④、自测三和习题 4.2，按清单自行练习。' },
    { title: '拓展', items: hwQs.filter((q) => !q.bluePages), note: '保留旧版补充题、综合练习与第 8 章重点。' },
    { title: '全部重点', items: hwQs, note: '第 1–8 章全部蓝圈、自练和拓展，共用作答记录。' }
  ].filter((group) => group.items.length);
  const scope = scopes.find((group) => group.title === specialState.blueScope) || scopes[0];
  const selected = scope.items;
  const hwWrong = selected.filter(wrong);
  const selectedCalc = selected.filter((q) => q.t === '电路分析题');
  const hwCalc = hwQs.filter((q) => q.t === '电路分析题');
  const bonusQs = Q.filter((q) => q.paper === '2022-REVIEW' || q.paper === '2017');
  const variantKeys = listVariantKeys('analog-electronics');

  const subTab = specialState.subTab || 'blue'; // 'blue' | 'handbook' | 'steps' | 'formulas'
  const bjtIdx = (specialState.bjtIdx || 0) % BJT_REGION_CASES.length;
  const bjtCase = BJT_REGION_CASES[bjtIdx];
  const bjtPick = specialState.bjtPick || '';
  const stepQIdx = Math.min(specialState.stepQIdx || 0, Math.max(0, hwCalc.length - 1));
  const activeCalcQ = hwCalc[stepQIdx] || hwQs[0];
  const stepChecks = (specialState.stepChecks ||= {});
  const formulaReveal = (specialState.formulaReveal ||= {});
  const varChFilter = specialState.varChFilter ?? -1;
  const routeMap = loadRouteProgress();
  const routeDoneCnt = HANDBOOK_ROUTE.filter((r) => routeMap[r.id]).length;

  const byCh = CHAPTERS.map((c) => ({
    c,
    items: selected.filter((q) => q.ch === c.ch)
  })).filter((g) => g.items.length > 0);

  const varMastered = variantKeys.filter((k) => (db.variantStats?.[k]?.correct || 0) >= 2).length;
  const varTotalCorrect = variantKeys.reduce((s, k) => s + (db.variantStats?.[k]?.correct || 0), 0);

  const filteredHandbookVars =
    varChFilter === -1 ? HANDBOOK_VARIANTS : HANDBOOK_VARIANTS.filter((v) => v.ch === varChFilter);

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <span class="pill gold">蓝圈与章节重点 ${hwQs.length} 题 · 含 ${hwQs.filter((q) => q.video?.notes).length} 份姬清影精讲笔记</span>
          <h1>模电蓝圈作业与章节重点</h1>
          <p>原题已掌握 <b>${hwMastered}/${hwQs.length}</b> · 手册路线打卡 <b>${routeDoneCnt}/${HANDBOOK_ROUTE.length}</b> · 改数变式独立掌握 <b>${varMastered}/${variantKeys.length}</b>（累计算对 ${varTotalCorrect} 次）</p>
        </div>
      </div>
    </div>

    <div class="segTabs" style="margin-bottom:14px">
      <button type="button" class="${subTab === 'blue' ? 'on' : ''}" data-ae-tab="blue">🎯 蓝圈 ${hwQs.length} 题 & 变式</button>
      <button type="button" class="${subTab === 'handbook' ? 'on' : ''}" data-ae-tab="handbook">📘 11轮复习路线 & 14变式/避坑</button>
      <button type="button" class="${subTab === 'steps' ? 'on' : ''}" data-ae-tab="steps">🔧 工作区判断 & 电路分步</button>
      <button type="button" class="${subTab === 'formulas' ? 'on' : ''}" data-ae-tab="formulas">📐 核心公式默写 & 避坑</button>
    </div>

    ${
      subTab === 'blue'
        ? `
          <section class="dailyPlanCard">
            <div class="between">
              <div>
                <h2>第五版教材 · 作业清单</h2>
                <div class="row" aria-label="选择练习范围">
                  ${scopes.map(({ title, items }) => `<button type="button" class="${title === scope.title ? 'primary' : ''}" aria-pressed="${title === scope.title}" data-blue-scope="${title}">${title} · ${items.length}</button>`).join('')}
                </div>
                <p>${scope.note}</p>
                <small>已练 ${selected.filter(done).length} / ${selected.length} · 已掌握 ${selected.filter(mastered).length} 题</small>
              </div>
            </div>
            ${bar(selected.filter(done).length, selected.length)}
            <div class="row" style="margin-top:10px">
              <button type="button" class="primary" id="btnHwAll">按顺序练 ${selected.length} 题 →</button>
              <button type="button" id="btnHwCalc" ${!selectedCalc.length ? 'disabled' : ''}>电路分析题 (${selectedCalc.length})</button>
              <button type="button" id="btnHwWrong" ${!hwWrong.length ? 'disabled' : ''}>重练错题 (${hwWrong.length})</button>
            </div>
            <div class="row" style="margin-top:10px">
              <small>其他练习</small>
              <button type="button" id="btnHwExam">⏱️ 电信科蓝圈+2道拓展仿真卷</button>
              <button type="button" id="btnHwBonus">2022重点 & 2017真题 (${bonusQs.length})</button>
            </div>
          </section>

          <section>
            <div class="between">
              <div>
                <h2>🎲 蓝圈母题 · 改数变式重算实验室（${variantKeys.length} 道核心母题）</h2>
                <small>原题掌握度与变式掌握度完全分离，防止“背熟课本数字却换数就算错”</small>
              </div>
            </div>
            <div class="row" style="margin-top:10px">
              ${variantKeys
                .map((k) => {
                  const q = Q.find((item) => item.id === k);
                  const short = q ? q.q.match(/（([^）]+)）/)?.[1] || k : k;
                  const vst = db.variantStats?.[k] || { tries: 0, correct: 0 };
                  return `<button type="button" class="miniBtn ${vst.correct >= 2 ? 'ok' : ''}" data-open-variant="${esc(k)}">🎲 ${esc(short)}（变式 ${vst.correct}/${vst.tries}）</button>`;
                })
                .join('')}
            </div>
          </section>

          <section>
            <div class="between">
              <h2>${scope.title} · 题目与讲解（${selected.length} 题）</h2>
              <a class="extLinkBtn" href="https://www.bilibili.com/video/BV1XGSkYBESb/" target="_blank" rel="noopener noreferrer">打开姬清影 200P 合集 ↗</a>
            </div>
            ${byCh
              .map(
                ({ c, items }) => `
                <div class="specialChGroup">
                  <div class="between" style="margin:14px 0 8px">
                    <h3>${esc(c.code)} · ${esc(c.title)}（${items.length} 题）</h3>
                    <button type="button" class="miniBtn" data-hw-ch="${c.ch}">练本章 ${items.length} 题</button>
                  </div>
                  <div class="hwList">
                    ${items
                      .map((q) => {
                        const st = done(q) ? `<span class="pill ${wrong(q) ? 'warn' : 'ok'}">原题:${level(q)}</span>` : '<span class="pill">原题:未练</span>';
                        const vUrl = buildVideoUrl(q.video);
                        const canVar = hasVariantGenerator(meta.id, q.id);
                        const vst = db.variantStats?.[q.id];
                        const varBadge = canVar
                          ? `<span class="pill ${vst?.correct >= 2 ? 'ok' : 'blue'}">变式:${vst ? `${vst.correct}/${vst.tries}` : '0/0'}</span>`
                          : '';
                        const snip = truncateRichSnippet(q.q, 120);
                        return `
                          <article class="hwRowCard">
                            <div class="between">
                              <div class="row">
                                <span class="pill gold">${esc(q.t)}</span>
                                ${q.bluePages ? `<span class="pill blue">PDF 第 ${esc(q.bluePages)} 页</span>` : '<span class="pill">拓展</span>'}
                                ${st}
                                ${varBadge}
                                <b>${esc(q.q.match(/（([^）]+)）/)?.[1] || q.id)}</b>
                              </div>
                              <div class="row">
                                ${
                                  vUrl
                                    ? `<a class="extLinkBtn" href="${esc(vUrl)}" target="_blank" rel="noopener noreferrer">📺 P${esc(
                                        q.video.p
                                      )}${q.video.duration ? ` (${esc(q.video.duration)})` : ''} ↗</a>`
                                    : ''
                                }
                                ${canVar ? `<button type="button" class="miniBtn" data-open-variant="${esc(q.id)}">🎲 改数重算</button>` : ''}
                                <button type="button" class="primary miniBtn" data-hw-solo="${esc(q.id)}">去刷题</button>
                              </div>
                            </div>
                            <div class="hwSnippet">${renderRich(snip.text)}${snip.truncated ? '…' : ''}</div>
                            ${q.video?.tip ? `<div class="videoTipText">💡 ${renderRich(q.video.tip)}</div>` : ''}
                            ${q.video?.notes ? renderJiNotesHtml(q.video.notes, { open: false, compact: true }) : ''}
                          </article>`;
                      })
                      .join('')}
                  </div>
                </div>`
              )
              .join('')}
          </section>
        `
        : ''
    }

    ${
      subTab === 'handbook'
        ? `
          <section class="dailyPlanCard">
            <div class="between">
              <div>
                <h2 style="margin:0 0 4px">🗺️ 《模电期末复习手册》11 轮知识块复习路线（已打卡 ${routeDoneCnt}/${HANDBOOK_ROUTE.length}）</h2>
                <small>按知识依赖推进，每次 60–90 分钟；勾选进度自动保存，点击每轮卡片右侧即可直接开刷对应蓝圈题</small>
              </div>
              <button type="button" class="miniBtn" id="btnResetRoute">重置打卡</button>
            </div>
            ${bar(routeDoneCnt, HANDBOOK_ROUTE.length)}
            <div class="grid" style="margin-top:12px">
              ${HANDBOOK_ROUTE.map((r) => {
                const validIds = r.qIds.filter((id) => Q.some((x) => x.id === id));
                const checked = Boolean(routeMap[r.id]);
                return `
                  <article class="hwRowCard" style="${checked ? 'border-left:4px solid var(--ok)' : ''}">
                    <div class="between">
                      <label class="row" style="margin:0;cursor:pointer">
                        <input type="checkbox" data-route-chk="${esc(r.id)}" ${checked ? 'checked' : ''} style="width:auto;min-height:auto">
                        <span class="pill ${checked ? 'ok' : 'blue'}">${esc(r.badge)} · ${esc(r.step)}</span>
                        <b>${esc(r.title)}</b>
                      </label>
                      <button type="button" class="miniBtn primary" data-route-start="${esc(r.id)}" ${!validIds.length ? 'disabled' : ''}>刷本轮 ${validIds.length} 题 →</button>
                    </div>
                    <p class="muted" style="margin:8px 0 6px;font-size:13.5px">${renderRich(r.desc)}</p>
                    <span class="pill ok" style="font-size:12px">🎯 ${renderRich(r.target)}</span>
                  </article>`;
              }).join('')}
            </div>
          </section>

          <section>
            <div class="between" style="margin-bottom:10px">
              <div>
                <h2 style="margin:0 0 4px">🧩 手册 7 章精选拓展变式自测（${HANDBOOK_VARIANTS.length} 题）</h2>
                <small>原题掌握后，用同考点换数/换问法检验是否真正理解（先纸笔算完再展开核对）</small>
              </div>
              <div class="row">
                <button type="button" class="miniBtn ${varChFilter === -1 ? 'on' : ''}" data-vch="-1">全部 (${HANDBOOK_VARIANTS.length})</button>
                ${[0, 1, 2, 3, 4, 5, 6]
                  .map(
                    (c) =>
                      `<button type="button" class="miniBtn ${varChFilter === c ? 'on' : ''}" data-vch="${c}">第${c + 1}章</button>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="grid">
              ${filteredHandbookVars
                .map(
                  (v) => `
                  <article class="hwRowCard">
                    <div class="row" style="margin-bottom:6px">
                      <span class="pill gold">${esc(v.title)}</span>
                    </div>
                    <div class="txt" style="margin:4px 0 8px">${renderRich(v.prompt)}</div>
                    <details>
                      <summary>展开参考解答</summary>
                      <div class="ansPanel" style="margin-top:8px"><div class="ansText">${renderRich(v.ans)}</div></div>
                    </details>
                  </article>`
                )
                .join('')}
            </div>
          </section>

          <section>
            <h2>⚠ 考前 10 大常见扣分陷阱排雷（来自复习手册）</h2>
            <ol class="cheatList" style="margin-top:8px">
              ${HANDBOOK_PITFALLS.map((p) => `<li style="margin:6px 0">${renderRich(p)}</li>`).join('')}
            </ol>
          </section>
        `
        : ''
    }

    ${
      subTab === 'steps'
        ? `
          <section>
            <div class="between">
              <div>
                <span class="pill gold">高频易错快测 · 第 ${bjtIdx + 1}/${BJT_REGION_CASES.length} 题</span>
                <h2 style="margin:6px 0 4px">⚡ 三极管工作区快速判断（截止 / 放大 / 饱和）</h2>
              </div>
              <button type="button" class="miniBtn" id="btnNextBjt">下一判断场景 →</button>
            </div>
            <div class="matBox" style="margin-top:8px">${renderRich(bjtCase.prompt)}</div>
            <div class="row" style="margin-top:10px">
              ${['截止区', '放大区', '饱和区']
                .map(
                  (opt) =>
                    `<button type="button" class="${bjtPick === opt ? (opt === bjtCase.ans ? 'good' : 'bad') : ''}" data-bjt-opt="${opt}">${opt}</button>`
                )
                .join('')}
            </div>
            ${
              bjtPick
                ? `<div class="ansPanel" style="margin-top:10px">
                    <b>${bjtPick === bjtCase.ans ? '✓ 判断准确！' : `✕ 正确答案：${bjtCase.ans}`}</b>
                    <div class="ansText">${renderRich(bjtCase.explain)}</div>
                  </div>`
                : ''
            }
          </section>

          ${
            activeCalcQ
              ? `<section>
                  <div class="between">
                    <div>
                      <h2>🔧 电路分析分步骤草稿自评（${renderRich('Q 点 → $r_{be}$ → 小信号动态')}）</h2>
                      <small class="muted">勾掉每一步在草稿纸上独立完成的推导，避免直接看答案造成“看懂了以为会算”的错觉</small>
                    </div>
                    <select id="selStepCalcQ" style="max-width:300px">
                      ${hwCalc
                        .map(
                          (q, i) =>
                            `<option value="${i}" ${i === stepQIdx ? 'selected' : ''}>${esc(
                              `${q.chCode} · ${q.q.match(/（([^）]+)）/)?.[1] || q.id}`
                            )}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                  <div class="matBox" style="margin-top:10px">${renderRich(activeCalcQ.q, activeCalcQ.img)}</div>
                  <div class="focusOptList" style="margin-top:12px">
                    ${CIRCUIT_STEP_GUIDES.map((st, si) => {
                      const ck = `${activeCalcQ.id}:${si}`;
                      return `<label class="checkCard">
                        <input type="checkbox" data-step-chk="${esc(ck)}" ${stepChecks[ck] ? 'checked' : ''}>
                        <div>${renderRich(st)}</div>
                      </label>`;
                    }).join('')}
                  </div>
                  <div class="row" style="margin-top:12px">
                    <button type="button" class="primary" id="btnToggleStepAns">${specialState.showStepAns ? '隐藏完整推导' : '纸笔算完 → 核对完整推导过程'}</button>
                    ${hasVariantGenerator(meta.id, activeCalcQ.id) ? `<button type="button" data-open-variant="${esc(activeCalcQ.id)}">🎲 本题换数重算</button>` : ''}
                    <button type="button" data-hw-solo="${esc(activeCalcQ.id)}">进入正式刷题记分</button>
                  </div>
                  ${
                    specialState.showStepAns
                      ? `<div class="ansPanel" style="margin-top:10px">
                          <div class="ansText">${renderRich(activeCalcQ.ans, activeCalcQ.img)}</div>
                        </div>`
                      : ''
                  }
                </section>`
              : ''
          }
        `
        : ''
    }

    ${
      subTab === 'formulas'
        ? `<section>
            <h2>📐 模电关键公式闭卷默写 & 单位避坑核对</h2>
            <p class="muted">${renderRich('先在草稿纸上写出公式并核对单位换算（$\\mu\\text{A}/\\text{mA}$、$\\Omega/\\text{k}\\Omega$、负号），再点击卡片展开验证。')}</p>
            <div class="grid">
              ${KEY_FORMULAS.map((f, i) => {
                const open = Boolean(formulaReveal[i]);
                return `<article class="kmCard">
                  <div class="between">
                    <b>${renderRich(f.name)}</b>
                    <button type="button" class="miniBtn" data-toggle-formula="${i}">${open ? '收起' : '翻转核对'}</button>
                  </div>
                  ${
                    open
                      ? `<div class="motifFormula" style="margin-top:8px">${renderRich(f.formula)}</div>
                         <div class="warn" style="margin-top:6px;padding:8px 10px;font-size:13.5px">⚠ <b>单位与符号检查：</b>${renderRich(f.unitCheck)}</div>`
                      : '<p class="muted" style="margin:10px 0 0">先默写一遍公式与单位，再点击“翻转核对”。</p>'
                  }
                </article>`;
              }).join('')}
            </div>
          </section>`
        : ''
    }
  `);

  root.querySelectorAll('[data-ae-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.subTab = b.dataset.aeTab;
      renderAnalogSpecialView(ctx);
    });
  });
  root.querySelectorAll('[data-blue-scope]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.blueScope = b.dataset.blueScope;
      renderAnalogSpecialView(ctx);
      root.querySelector('[data-blue-scope][aria-pressed="true"]')?.focus({ preventScroll: true });
    });
  });
  root.querySelector('#btnHwAll')?.addEventListener('click', () => start(ids(selected)));
  root.querySelector('#btnHwCalc')?.addEventListener('click', () => start(ids(selectedCalc)));
  root.querySelector('#btnHwWrong')?.addEventListener('click', () => start(ids(hwWrong)));
  root.querySelector('#btnHwExam')?.addEventListener('click', () => beginExamTemplate('ae-telecom-blue'));
  root.querySelector('#btnHwBonus')?.addEventListener('click', () => start(ids(bonusQs)));
  root.querySelectorAll('[data-hw-ch]').forEach((b) => {
    b.addEventListener('click', () => start(ids(selected.filter((q) => q.ch === Number(b.dataset.hwCh)))));
  });
  root.querySelectorAll('[data-hw-solo]').forEach((b) => {
    b.addEventListener('click', () => start([b.dataset.hwSolo]));
  });
  root.querySelectorAll('[data-open-variant]').forEach((b) => {
    b.addEventListener('click', () => {
      const q = Q.find((item) => item.id === b.dataset.openVariant);
      openVariantModal({
        subjectId: meta.id,
        variantKey: b.dataset.openVariant,
        img: q?.img || [],
        db: ctx.getDb(),
        onNotify,
        onRecorded: () => {
          ctx.syncVariantStats?.();
          renderAnalogSpecialView(ctx);
        }
      });
    });
  });

  // Handbook route & variant listeners
  root.querySelectorAll('[data-route-chk]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const next = loadRouteProgress();
      if (inp.checked) next[inp.dataset.routeChk] = true;
      else delete next[inp.dataset.routeChk];
      saveRouteProgress(next);
      renderAnalogSpecialView(ctx);
    });
  });
  root.querySelector('#btnResetRoute')?.addEventListener('click', () => {
    saveRouteProgress({});
    onNotify?.('已清空 11 轮复习路线打卡记录');
    renderAnalogSpecialView(ctx);
  });
  root.querySelectorAll('[data-route-start]').forEach((b) => {
    b.addEventListener('click', () => {
      const r = HANDBOOK_ROUTE.find((x) => x.id === b.dataset.routeStart);
      if (!r) return;
      const validIds = r.qIds.filter((id) => Q.some((x) => x.id === id));
      start(validIds);
    });
  });
  root.querySelectorAll('[data-vch]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.varChFilter = Number(b.dataset.vch);
      renderAnalogSpecialView(ctx);
    });
  });

  // Steps & BJT listeners
  root.querySelectorAll('[data-bjt-opt]').forEach((b) => {
    b.addEventListener('click', () => {
      specialState.bjtPick = b.dataset.bjtOpt;
      renderAnalogSpecialView(ctx);
    });
  });
  root.querySelector('#btnNextBjt')?.addEventListener('click', () => {
    specialState.bjtIdx = (bjtIdx + 1) % BJT_REGION_CASES.length;
    specialState.bjtPick = '';
    renderAnalogSpecialView(ctx);
  });
  root.querySelector('#selStepCalcQ')?.addEventListener('change', (e) => {
    specialState.stepQIdx = Number(e.target.value);
    specialState.showStepAns = false;
    renderAnalogSpecialView(ctx);
  });
  root.querySelectorAll('[data-step-chk]').forEach((inp) => {
    inp.addEventListener('change', () => {
      stepChecks[inp.dataset.stepChk] = inp.checked;
    });
  });
  root.querySelector('#btnToggleStepAns')?.addEventListener('click', () => {
    specialState.showStepAns = !specialState.showStepAns;
    renderAnalogSpecialView(ctx);
  });
  root.querySelectorAll('[data-toggle-formula]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = b.dataset.toggleFormula;
      formulaReveal[idx] = !formulaReveal[idx];
      renderAnalogSpecialView(ctx);
    });
  });
}
