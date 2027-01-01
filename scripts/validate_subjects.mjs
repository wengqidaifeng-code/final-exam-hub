import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { GRADES, COLLEGES, SUBJECTS } from '../src/subjects/registry.js';
import { getMode } from '../src/core/judge.js';
import { RELEASE_ANNOUNCEMENTS, VALID_ACTION_TYPES } from '../src/core/announcements.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SUBJECTS_DIR = path.join(PUBLIC_DIR, 'data', 'subjects');

const CARD_ID_RE = /^(fc|c)\d+$/;
const SUBJECT_ID_RE = /^[a-z0-9-]+$/;
const BANNED_EXT_RE = /\.(pdf|docx?|pptx?|zip|rar|mp4)$/i;
const MAX_IMG_BYTES = 300 * 1024;

const errors = [];
const warnings = [];

function fail(scope, msg) {
  errors.push(`[${scope}] ${msg}`);
}

function warn(scope, msg) {
  warnings.push(`[${scope}] ${msg}`);
}

function letterToIndex(letter) {
  if (typeof letter !== 'string' || !/^[A-Z]$/.test(letter)) return -1;
  return letter.charCodeAt(0) - 65;
}

function checkMathBalance(scope, fieldName, text) {
  if (!text || typeof text !== 'string') return;
  const stripped = text.replace(/\$\$[\s\S]+?\$\$/g, '');
  const singles = (stripped.match(/(?<!\\)\$/g) || []).length;
  if (singles % 2 !== 0) {
    fail(scope, `${fieldName} 中存在未配对的 KaTeX '$' 符号（共 ${singles} 个）`);
  }
}

function checkGuideHtml(scope, html) {
  if (!html || typeof html !== 'string') return;
  if (/<script\b/i.test(html) || /\son[a-z]+\s*=/i.test(html)) {
    fail(scope, 'studySections html 禁止包含 <script> 或内联事件属性');
  }
  // Strip <pre> and <code> blocks exactly like renderGuideHtml() before checking math
  const noCode = html
    .replace(/<pre\b[\s\S]*?<\/pre>/gi, '')
    .replace(/<code\b[\s\S]*?<\/code>/gi, '');
  const displayCount = (noCode.match(/\$\$/g) || []).length;
  if (displayCount % 2 !== 0) {
    fail(scope, `studySections html 中存在未配对的 '$$' 块级公式符号（共 ${displayCount} 个）`);
  }
  const withoutDisplay = noCode.replace(/\$\$[\s\S]+?\$\$/g, '');
  const singles = (withoutDisplay.match(/(?<!\\)\$/g) || []).length;
  if (singles % 2 !== 0) {
    fail(scope, `studySections html 中存在未配对的 KaTeX '$' 符号（共 ${singles} 个）`);
  }
  // Catch raw '<' or '>' inside inline $...$ (which renderGuideHtml's [^$\n<>]+? regex won't render)
  const inlineMatches = withoutDisplay.match(/(?<!\\)\$[^$\n]+?(?<!\\)\$/g) || [];
  for (const m of inlineMatches) {
    if (/[<>]/.test(m)) {
      fail(scope, `studySections 行内公式包含原始 '<' 或 '>'（请改用 \\lt / \\gt）：${m.slice(0, 80)}`);
      break;
    }
  }
  // Check structural tag balance for core containers
  for (const tag of ['div', 'table', 'details', 'ul', 'ol']) {
    const opens = (html.match(new RegExp(`<${tag}\\b`, 'gi')) || []).length;
    const closes = (html.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
    if (opens !== closes) {
      fail(scope, `studySections html 中 <${tag}> 标签未闭合（开=${opens}, 闭=${closes}）`);
    }
  }
}

// 1. Validate git tracked files do not include banned raw materials
try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
  for (const file of tracked) {
    if (file.startsWith('raw-materials/') || BANNED_EXT_RE.test(file)) {
      fail('compliance', `检测到禁止提交的原始资料文件：${file}`);
    }
  }
} catch {
  warn('compliance', '跳过 git ls-files 原始资料检查（当前目录非 git 环境）');
}

// 2. Validate grades & colleges registry
const seenGradeIds = new Set();
for (const g of GRADES) {
  const scope = `grade:${g?.id || 'unknown'}`;
  if (!SUBJECT_ID_RE.test(g?.id || '')) {
    fail(scope, `年级 id "${g?.id}" 仅允许小写字母、数字和连字符`);
  } else if (seenGradeIds.has(g.id)) {
    fail(scope, `registry.js 中存在重复的年级 id：${g.id}`);
  } else {
    seenGradeIds.add(g.id);
  }
}

const seenCollegeIds = new Set();
const collegeMajorsMap = new Map();
for (const c of COLLEGES) {
  const scope = `college:${c?.id || 'unknown'}`;
  if (!SUBJECT_ID_RE.test(c?.id || '')) {
    fail(scope, `学院 id "${c?.id}" 仅允许小写字母、数字和连字符`);
  } else if (seenCollegeIds.has(c.id)) {
    fail(scope, `registry.js 中存在重复的学院 id：${c.id}`);
  } else {
    seenCollegeIds.add(c.id);
    collegeMajorsMap.set(c.id, new Set((c.majors || []).map((m) => m.id)));
  }
  if (!c?.name || !c?.shortName) {
    fail(scope, '学院缺少 name 或 shortName');
  }
}

// 3. Validate registry & each subject JSON
const seenSubjectIds = new Set();
const seenStorageKeys = new Set();
const registeredFiles = new Set();

for (const meta of SUBJECTS) {
  const scope = meta.id || 'unknown-subject';
  if (!SUBJECT_ID_RE.test(meta.id || '')) {
    fail(scope, `科目 id "${meta.id}" 仅允许小写字母、数字和连字符`);
  }
  if (seenSubjectIds.has(meta.id)) {
    fail(scope, `registry.js 中存在重复的科目 id：${meta.id}`);
  }
  seenSubjectIds.add(meta.id);

  if (!meta.collegeId || !seenCollegeIds.has(meta.collegeId)) {
    fail(scope, `科目 collegeId ("${meta.collegeId || ''}") 未在 COLLEGES 中注册`);
  }
  if (!meta.gradeId || !seenGradeIds.has(meta.gradeId)) {
    fail(scope, `科目 gradeId ("${meta.gradeId || ''}") 未在 GRADES 中注册`);
  }
  if (meta.majorId) {
    const allowedMajors = collegeMajorsMap.get(meta.collegeId);
    if (!allowedMajors || !allowedMajors.has(meta.majorId)) {
      fail(scope, `科目 majorId ("${meta.majorId}") 未在所属学院 (${meta.collegeId}) 的 majors 中注册`);
    }
  }
  if (meta.excludeMajors != null) {
    if (!Array.isArray(meta.excludeMajors)) {
      fail(scope, '科目 excludeMajors 必须为专业 ID 数组');
    } else {
      const allowedMajors = collegeMajorsMap.get(meta.collegeId);
      for (const exMajor of meta.excludeMajors) {
        if (!allowedMajors || !allowedMajors.has(exMajor)) {
          fail(scope, `科目 excludeMajors 中的 "${exMajor}" 未在所属学院 (${meta.collegeId}) 的 majors 中注册`);
        }
        if (exMajor === meta.majorId) {
          fail(scope, `科目 excludeMajors 不能包含自身 majorId ("${exMajor}")`);
        }
      }
    }
  }

  if (!meta.storageKey) {
    fail(scope, 'registry.js 缺少 storageKey');
  } else if (seenStorageKeys.has(meta.storageKey)) {
    fail(scope, `registry.js 中存在重复的 storageKey：${meta.storageKey}`);
  } else {
    seenStorageKeys.add(meta.storageKey);
  }

  const relData = String(meta.dataUrl || '').replace(/^\.\//, '');
  const dataPath = path.join(PUBLIC_DIR, relData);
  registeredFiles.add(path.resolve(dataPath));

  if (!fs.existsSync(dataPath)) {
    fail(scope, `数据文件不存在：${meta.dataUrl}`);
    continue;
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  } catch (err) {
    fail(scope, `JSON 解析失败：${err.message}`);
    continue;
  }

  if (data.id !== meta.id) {
    fail(scope, `JSON 顶层 id ("${data.id}") 与 registry.js ("${meta.id}") 不一致`);
  }
  if (data.version !== 1) {
    fail(scope, `JSON 顶层 version 必须为 1，当前为 ${data.version}`);
  }

  const chapters = Array.isArray(data.chapters) ? data.chapters : [];
  const questions = Array.isArray(data.questions) ? data.questions : [];
  const examples = Array.isArray(data.examples) ? data.examples : [];
  const cards = Array.isArray(data.cards) ? data.cards : [];
  const types = Array.isArray(data.meta?.types) ? data.meta.types : [];

  if (!types.length) {
    fail(scope, 'meta.types 不能为空');
  }

  // Sync check with registry.js statsHint
  if (meta.statsHint) {
    if (meta.statsHint.questions !== questions.length) {
      fail(
        scope,
        `registry.js statsHint.questions (${meta.statsHint.questions}) 与实际题目数 (${questions.length}) 不一致`
      );
    }
    if (meta.statsHint.chapters !== chapters.length) {
      fail(
        scope,
        `registry.js statsHint.chapters (${meta.statsHint.chapters}) 与实际章节数 (${chapters.length}) 不一致`
      );
    }
    if (meta.statsHint.cards !== cards.length) {
      fail(
        scope,
        `registry.js statsHint.cards (${meta.statsHint.cards}) 与实际闪卡数 (${cards.length}) 不一致`
      );
    }
  }

  // Chapters
  const chapterSet = new Set();
  const seenSecIds = new Set();
  chapters.forEach((c, idx) => {
    if (c.ch !== idx) {
      fail(scope, `chapters[${idx}].ch 应为连续索引 ${idx}，实际为 ${c.ch}`);
    }
    chapterSet.add(c.ch);
    if (!c.code || !c.title) {
      fail(scope, `chapters[${idx}] 缺少 code 或 title`);
    }
    checkMathBalance(`${scope}:ch${idx}`, 'summary', c.summary);
    (c.focus || []).forEach((t, i) => checkMathBalance(`${scope}:ch${idx}`, `focus[${i}]`, t));
    (c.difficult || []).forEach((t, i) => checkMathBalance(`${scope}:ch${idx}`, `difficult[${i}]`, t));
    (c.studySections || []).forEach((sec, sIdx) => {
      const sScope = `${scope}:ch${idx}:${sec.id || `sec${sIdx}`}`;
      if (!sec.id || !sec.title || !sec.html) {
        fail(sScope, 'studySections 缺少 id、title 或 html');
        return;
      }
      if (seenSecIds.has(sec.id)) {
        fail(sScope, `studySections id 重复：${sec.id}`);
      } else {
        seenSecIds.add(sec.id);
      }
      checkMathBalance(sScope, 'title', sec.title);
      checkGuideHtml(sScope, sec.html);
    });
  });

  // Questions
  const qIds = new Set();
  const checkedImgs = new Set();
  for (const q of questions) {
    const qScope = `${scope}:${q.id || 'missing-id'}`;
    if (!q.id || typeof q.id !== 'string') {
      fail(qScope, '题目缺少字符串类型的 id');
      continue;
    }
    if (qIds.has(q.id)) {
      fail(qScope, `题目 id 重复：${q.id}`);
    }
    qIds.add(q.id);

    if (CARD_ID_RE.test(q.id)) {
      fail(qScope, `题目 id "${q.id}" 匹配闪卡正则 /^(fc|c)\\d+$/，会导致大厅进度统计忽略该题`);
    }
    if (!chapterSet.has(q.ch)) {
      fail(qScope, `章节索引 ch=${q.ch} 不存在于 chapters 中`);
    }
    if (!types.includes(q.t)) {
      fail(qScope, `题型 t="${q.t}" 未在 meta.types 中声明`);
    }
    if (!q.q || !String(q.q).trim()) {
      fail(qScope, '题干 q 不能为空');
    }
    if (!q.ans || !String(q.ans).trim()) {
      fail(qScope, '解析/参考答案 ans 不能为空');
    }

    checkMathBalance(qScope, 'q', q.q);
    checkMathBalance(qScope, 'ans', q.ans);
    checkMathBalance(qScope, 'key', q.key);
    (q.o || []).forEach((opt, i) => checkMathBalance(qScope, `o[${i}]`, opt));

    const mode = getMode(q);
    const opts = Array.isArray(q.o) ? q.o : [];
    const ans = Array.isArray(q.a) ? q.a : [];

    if (mode === 'single' || mode === 'multi') {
      if (opts.length < 2) {
        fail(qScope, `${mode} 题选项 o 至少需要 2 项`);
      }
      if (mode === 'single' && ans.length !== 1) {
        fail(qScope, `单选题答案 a 必须恰好有 1 项，当前为 ${JSON.stringify(ans)}`);
      }
      if (mode === 'multi' && ans.length < 1) {
        fail(qScope, '多选题答案 a 不能为空');
      }
      const seenLetters = new Set();
      for (const letter of ans) {
        const idx = letterToIndex(letter);
        if (idx < 0 || idx >= opts.length) {
          fail(qScope, `答案项 "${letter}" 超出选项范围（共 ${opts.length} 项）`);
        }
        if (seenLetters.has(letter)) {
          fail(qScope, `答案项 "${letter}" 重复`);
        }
        seenLetters.add(letter);
      }
    } else if (mode === 'judge') {
      if (ans.length !== 1 || !['对', '错'].includes(ans[0])) {
        fail(qScope, `判断题答案 a 只能为 ["对"] 或 ["错"]，当前为 ${JSON.stringify(ans)}`);
      }
    } else if (mode === 'fill') {
      if (!ans.length || ans.some((v) => !String(v).trim())) {
        fail(qScope, '填空题答案 a 必须包含非空答案项');
      }
    }

    if (Array.isArray(q.pairs)) {
      if (!q.pairs.length) {
        fail(qScope, 'pairs 不能为空数组');
      } else {
        q.pairs.forEach((p, idx) => {
          if (!p || typeof p.src !== 'string' || !p.src.trim() || typeof p.tgt !== 'string' || !p.tgt.trim()) {
            fail(qScope, `pairs[${idx}] 必须包含非空字符串 src 和 tgt`);
          }
        });
      }
    }

    if (Array.isArray(q.img)) {
      for (const imgPath of q.img) {
        if (typeof imgPath === 'string' && imgPath.startsWith('./')) {
          const fullImg = path.join(PUBLIC_DIR, imgPath.slice(2));
          if (!fs.existsSync(fullImg)) {
            fail(qScope, `引用的本地题图不存在：${imgPath}`);
          } else if (!checkedImgs.has(fullImg)) {
            checkedImgs.add(fullImg);
            const sz = fs.statSync(fullImg).size;
            if (sz > MAX_IMG_BYTES) {
              warn(qScope, `题图体积超过 300KB 建议上限（${Math.round(sz / 1024)}KB）：${imgPath}`);
            }
          }
        }
      }
    }
  }

  // Examples
  const exIds = new Set();
  for (const ex of examples) {
    const exScope = `${scope}:example:${ex.id || 'missing-id'}`;
    if (!ex.id) fail(exScope, '例题缺少 id');
    else if (exIds.has(ex.id)) fail(exScope, `例题 id 重复：${ex.id}`);
    else exIds.add(ex.id);

    if (ex.linkId && !qIds.has(ex.linkId)) {
      fail(exScope, `linkId "${ex.linkId}" 在 questions 中不存在`);
    }
  }

  // Cards
  const cardIds = new Set();
  for (const card of cards) {
    const cScope = `${scope}:card:${card.id || 'missing-id'}`;
    if (!card.id || typeof card.id !== 'string') {
      fail(cScope, '闪卡缺少字符串类型的 id');
      continue;
    }
    if (cardIds.has(card.id)) {
      fail(cScope, `闪卡 id 重复：${card.id}`);
    }
    cardIds.add(card.id);

    if (!CARD_ID_RE.test(card.id)) {
      fail(cScope, `闪卡 id "${card.id}" 必须匹配 /^(fc|c)\\d+$/（如 fc1），以匹配 storage.js 统计规则`);
    }
    if (!card.ask || !card.back) {
      fail(cScope, '闪卡缺少 ask 或 back');
    }
    checkMathBalance(cScope, 'ask', card.ask);
    checkMathBalance(cScope, 'back', card.back);
  }

  // Exam templates
  for (const tpl of data.meta?.examTemplates || []) {
    for (const rule of tpl.rules || []) {
      if (rule.type && !types.includes(rule.type)) {
        fail(scope, `模考模板 "${tpl.id}" 引用了未声明题型 "${rule.type}"`);
      }
      if (Array.isArray(rule.types)) {
        for (const rt of rule.types) {
          if (!types.includes(rt)) {
            fail(scope, `模考模板 "${tpl.id}" 引用了未声明题型 "${rt}"`);
          }
        }
      }
    }
  }
}

// 3. Warn about unregistered JSON files in public/data/subjects
if (fs.existsSync(SUBJECTS_DIR)) {
  for (const file of fs.readdirSync(SUBJECTS_DIR)) {
    if (!file.endsWith('.json')) continue;
    const abs = path.resolve(SUBJECTS_DIR, file);
    if (!registeredFiles.has(abs)) {
      warn('registry', `发现未在 src/subjects/registry.js 中注册的数据文件：public/data/subjects/${file}`);
    }
  }
}

// 4. Validate mandatory release announcements & package.json version sync
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const expectedVer = `v${pkg.version}`;
  if (!Array.isArray(RELEASE_ANNOUNCEMENTS) || RELEASE_ANNOUNCEMENTS.length === 0) {
    fail('announcements', 'src/core/announcements.js 必须至少包含一条版本更新公告');
  } else {
    const seenAnnIds = new Set();
    const latest = RELEASE_ANNOUNCEMENTS[0];
    if (latest?.version !== expectedVer) {
      fail(
        'announcements',
        `最新更新公告版本 (${latest?.version || '空'}) 与 package.json 版本 (${expectedVer}) 不一致，请同步更新`
      );
    }
    for (const [idx, ann] of RELEASE_ANNOUNCEMENTS.entries()) {
      const aScope = `announcements[${idx}]:${ann?.id || 'unknown'}`;
      if (!ann?.id || typeof ann.id !== 'string') {
        fail(aScope, '缺少有效的 id');
      } else if (seenAnnIds.has(ann.id)) {
        fail(aScope, `公告 id 重复：${ann.id}`);
      } else {
        seenAnnIds.add(ann.id);
      }
      if (!/^v\d+\.\d+\.\d+$/.test(ann?.version || '')) {
        fail(aScope, `版本号 "${ann?.version}" 必须符合 vX.Y.Z 格式`);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ann?.date || '')) {
        fail(aScope, `发布日期 "${ann?.date}" 必须符合 YYYY-MM-DD 格式`);
      }
      if (!ann?.title || !ann?.summary) {
        fail(aScope, '公告缺少 title 或 summary');
      }
      if (!Array.isArray(ann?.highlights) || ann.highlights.length === 0) {
        fail(aScope, '公告必须至少包含一条 highlights 更新要点');
      }
      if (!Array.isArray(ann?.actions) || ann.actions.length === 0) {
        fail(aScope, '公告必须至少包含一个可操作的 actions 按钮（让用户可直接体验或执行更新操作）');
      } else {
        for (const act of ann.actions) {
          if (!VALID_ACTION_TYPES.includes(act?.type)) {
            fail(aScope, `包含未支持的公告操作类型 "${act?.type}"`);
          }
          if (!act?.label) {
            fail(aScope, `公告操作 "${act?.type}" 缺少 label 按钮文案`);
          }
          if (act?.type === 'navigate' && (!act.target || !String(act.target).startsWith('#/'))) {
            fail(aScope, `navigate 类型操作必须提供以 "#/" 开头的 target 路由`);
          }
        }
      }
    }
  }
} catch (err) {
  fail('announcements', `校验更新公告失败：${err.message}`);
}

// 5. Validate PWA manifest and desktop/mobile install icons
const requiredPwaFiles = [
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png'
];
for (const file of requiredPwaFiles) {
  if (!fs.existsSync(path.join(PUBLIC_DIR, file))) {
    fail('pwa', `缺少 PWA 安装必需资源：public/${file}`);
  }
}
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'manifest.webmanifest'), 'utf8'));
  const hasPng192 = (manifest.icons || []).some((i) => i.type === 'image/png' && String(i.sizes).includes('192'));
  const hasPng512 = (manifest.icons || []).some((i) => i.type === 'image/png' && String(i.sizes).includes('512'));
  if (!hasPng192 || !hasPng512) {
    fail('pwa', 'public/manifest.webmanifest 必须同时声明 192x192 与 512x512 PNG 图标以支持桌面/手机安装');
  }
} catch (err) {
  fail('pwa', `public/manifest.webmanifest 解析失败：${err.message}`);
}

for (const w of warnings) {
  console.warn(`WARN  ${w}`);
}

if (errors.length) {
  console.error(`\n校验失败，共发现 ${errors.length} 处问题：\n`);
  for (const e of errors) {
    console.error(`ERROR ${e}`);
  }
  process.exit(1);
}

console.log(
  `校验通过：共检查 ${SUBJECTS.length} 个科目模块（无 Schema、KaTeX 配对、ID 冲突、答案异常或合规问题）。`
);
