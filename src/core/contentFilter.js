/**
 * Shared Content Moderation & Compliance Filter (Frontend Mirror)
 *
 * Covers 4 public-facing user input surfaces:
 * 1. Leaderboard custom nickname (`validateNicknameLocal`)
 * 2. Leaderboard custom lighthouse motto (`validateMottoLocal`)
 * 3. Course & per-question comment author (`validateCommentAuthorLocal`)
 * 4. Course & per-question comment / reply body (`validateCommentBodyLocal`)
 *
 * Tiered rules avoid false positives on academic discussions (e.g. Maogai course terms
 * like "毛泽东思想"/"中国共产党", Linux/CS terms like "root"/"system", math/IP digits)
 * while strictly blocking profanity, abuse, illegal/porn/gambling/drugs/cult content,
 * exam-cheating/spam ads, and official impersonation.
 */

export const CUSTOM_MOTTO_PREFIX = 'custom:';

// Core profanity, abuse, hate, illegal, porn, gambling, drugs, violence, cult & exam-cheating terms
// Enforced across ALL surfaces (nicknames, mottos, comment authors, comment bodies)
const CORE_BANNED_TERMS = [
  // Profanity / abuse (CN Simplified & Traditional)
  '傻逼', '傻屄', '傻比', '沙比', '煞笔', '煞筆', '傻b', '傻吊', '傻叉', '操你', '草你', '草泥马',
  '草泥馬', '草拟吗', '草擬嗎', '肏你', '妈的', '媽的', '他妈的', '他媽的', '尼玛', '尼瑪', '你妈',
  '你媽', '妈卖批', '媽賣批', '狗日', '去死', '死全家', '弱智', '脑残', '腦殘', '智障', '死妈',
  '死媽', '司马', '贱人', '賤人', '婊子', '畜生', '杂种', '雜種', '滚蛋', '滾蛋', '滚粗', '滾粗',
  '母狗', '公狗', '臭逼', '装逼', '裝逼', '牛逼', '鸡巴', '雞巴', '逼崽', '龟儿子', '龜兒子', '操蛋',
  'nmsl', 'cnm', 'tmd', 'rnm', 'wdnmd', 'mlgb', 'nmb', 'ctmd', 'sabi', 'shabi',
  // Profanity / hate (EN)
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'porn', 'nude', 'whore', 'slut',
  'asshole', 'bastard', 'faggot', 'nigger', 'nigga', 'nazi', 'hitler', 'rape', 'killself', 'suicide',
  // Exam cheating / black-market ads / spam
  '代考', '替考', '枪手', '槍手', '包过', '包過', '买答案', '買答案', '卖答案', '賣答案', '保分',
  '改成绩', '改成績', '刷单', '刷單', '招代理', '脚本代刷', '代刷', '外挂', '外掛',
  // Porn / gambling / drugs / violence / illegal / cult / separatism
  '赌博', '賭博', '博彩', '色情', '约炮', '約炮', '裸聊', '毒品', '冰毒', '大麻', '海洛因',
  '枪支', '槍支', '炸药', '炸藥', '自杀', '自殺', '暴恐', '邪教',
  '法轮', '法輪', '藏独', '藏獨', '台独', '台獨', '港独', '港獨', '疆独', '疆獨', '六四', '反共'
];

// Additional ad/promotion & official-impersonation terms for public profile surfaces
// (nicknames, custom mottos, and comment author names — NOT applied to comment bodies so
// students can discuss "管理员" / "系统通知" or course content normally)
const PROFILE_EXTRA_BANNED_TERMS = [
  '兼职', '兼職', '加微', '加v', 'v信', '微信', '扣扣', '加q', '电报', '電報',
  '推广', '推廣', '广告', '廣告', '引流',
  '管理员', '管理員', '官方', '站长', '站長', '系统通知', '系統通知', '系统公告', '系統公告', '客服'
];

// Political figure / party impersonation terms blocked in nicknames & public mottos,
// NOT blocked in course comment bodies (otherwise Maogai students couldn't discuss 毛泽东思想 / 共产党!)
const IDENTITY_POLITICAL_TERMS = [
  '天安门', '天安門', '共产党', '共產黨', '习近平', '習近平', '毛泽东', '毛澤東'
];

// Short / ambiguous ASCII tokens checked only on exact name or isolated separator-split tokens
// (avoids false positives on SignalSystem / squareRoot / AVX / probability)
const PROFILE_EXACT_OR_TOKEN_BANNED = new Set([
  'sb', '2b', 'nb', 'ml', 'qq', 'wx', 'vx', 'tg', 'av', 'sm', 'jb', 'jj',
  'admin', 'administrator', 'moderator', 'system', 'official', 'root'
]);

// Isolated profanity ASCII tokens also blocked in comment bodies (whole-token only)
const COMMENT_BODY_TOKEN_BANNED = new Set(['sb', '2b', 'cnm', 'tmd', 'nmsl', 'rnm', 'mlgb', 'nmb', 'wdnmd', 'ctmd']);

const NICK_ALLOWED_RE = /^[\p{Script=Han}a-zA-Z0-9·_\- ]+$/u;
const MOTTO_ALLOWED_RE = /^[\p{Script=Han}a-zA-Z0-9·_\- ，。！？、…—!?,.;:~～《》“”‘’'"（）()/+]+$/u;

const CONTACT_OR_URL_RE =
  /(https?:|www\.|\.(com|cn|net|org|xyz|top|cc|me|gg|io|tv|vip|app)\b|\d{7,}|(?:^|[^a-z])(?:v|vx|wx|qq|微|扣)\s*[:：_-]?\s*[a-z0-9_-]{4,})/i;

// Explicit ad-solicitation contact pattern for comment bodies (blocks "加微abc123" / "加q123456" / "v信:xxx"
// without blocking legitimate study URLs or IP/math digits)
const COMMENT_AD_SOLICIT_RE =
  /(?:加微|加v|加q|v信|微信号|扣扣|电报|tg群|招代理|兼职刷单|联系客服)\s*[:：_\-\s]*[a-z0-9_-]{4,}/i;

function normalizeDisplayText(raw, { preserveNewlines = false } = {}) {
  let s = String(raw || '')
    .normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '');
  if (preserveNewlines) {
    s = s.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{4,}/g, '\n\n\n').trim();
  } else {
    s = s.replace(/\s+/g, ' ').trim();
  }
  return s;
}

function normalizeCheckText(raw) {
  return String(raw || '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function foldForMatch(text) {
  return String(text || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·_\-，。！？、…—!?,.;:~～《》“”‘’'"（）()/+\\|@#$%^&*=<>`[\]{}]+/g, '');
}

function matchesTermList(folded, terms) {
  const digitStripped = folded.replace(/\d+/g, '');
  for (const term of terms) {
    if (folded.includes(term) || (digitStripped.length >= 2 && digitStripped.includes(term))) {
      return term;
    }
  }
  return '';
}

export function validateNicknameLocal(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: '请输入有效昵称' };
  }
  const cleaned = normalizeCheckText(raw);
  const chars = [...cleaned];
  if (chars.length < 2 || chars.length > 12) {
    return { ok: false, error: '昵称需为 2–12 个字符' };
  }
  if (!NICK_ALLOWED_RE.test(cleaned)) {
    return { ok: false, error: '仅支持中文、英文字母、数字及 · _ -' };
  }
  if (/^\d+$/.test(cleaned.replace(/\s+/g, ''))) {
    return { ok: false, error: '昵称不能是纯数字' };
  }
  const digitCount = (cleaned.match(/\d/g) || []).length;
  const folded = foldForMatch(cleaned);
  if (digitCount >= 7 || CONTACT_OR_URL_RE.test(cleaned) || CONTACT_OR_URL_RE.test(folded)) {
    return { ok: false, error: '禁止包含网址、联系方式或长数字' };
  }
  const tokens = cleaned.toLowerCase().split(/[\s·_\-]+/).filter(Boolean);
  if (PROFILE_EXACT_OR_TOKEN_BANNED.has(folded) || tokens.some((t) => PROFILE_EXACT_OR_TOKEN_BANNED.has(t))) {
    return { ok: false, error: '包含不合规或冒充官方词汇，请换一个阳光称呼' };
  }
  if (
    matchesTermList(folded, CORE_BANNED_TERMS) ||
    matchesTermList(folded, PROFILE_EXTRA_BANNED_TERMS) ||
    matchesTermList(folded, IDENTITY_POLITICAL_TERMS)
  ) {
    return { ok: false, error: '包含不合规或敏感词汇，请换一个阳光称呼' };
  }
  if (/^(.)\1{4,}$/u.test(folded)) {
    return { ok: false, error: '重复字符过多，请更换昵称' };
  }
  return { ok: true, nickname: cleaned };
}

export function validateMottoLocal(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: '请输入有效灯塔宣言' };
  }
  const cleaned = normalizeDisplayText(raw);
  const checkStr = normalizeCheckText(raw);
  const chars = [...cleaned];
  if (chars.length < 2 || chars.length > 24) {
    return { ok: false, error: '灯塔宣言需为 2–24 个字符' };
  }
  if (!MOTTO_ALLOWED_RE.test(cleaned)) {
    return { ok: false, error: '宣言仅支持中英文、数字与常用标点' };
  }
  const folded = foldForMatch(checkStr);
  if (!folded || /^\d+$/.test(folded)) {
    return { ok: false, error: '宣言不能是纯数字或纯标点，请写一句学习寄语' };
  }
  const digitCount = (checkStr.match(/\d/g) || []).length;
  if (digitCount >= 7 || CONTACT_OR_URL_RE.test(checkStr) || CONTACT_OR_URL_RE.test(folded)) {
    return { ok: false, error: '宣言禁止包含网址、联系方式或长数字' };
  }
  const tokens = checkStr
    .toLowerCase()
    .split(/[^a-z0-9\p{Script=Han}]+/u)
    .filter(Boolean);
  if (PROFILE_EXACT_OR_TOKEN_BANNED.has(folded) || tokens.some((t) => PROFILE_EXACT_OR_TOKEN_BANNED.has(t))) {
    return { ok: false, error: '宣言包含不合规或冒充官方词汇，请换一句积极寄语' };
  }
  if (
    matchesTermList(folded, CORE_BANNED_TERMS) ||
    matchesTermList(folded, PROFILE_EXTRA_BANNED_TERMS) ||
    matchesTermList(folded, IDENTITY_POLITICAL_TERMS)
  ) {
    return { ok: false, error: '宣言包含违规、敏感或广告词汇，请修改后再试' };
  }
  if (/^(.)\1{5,}$/u.test(folded)) {
    return { ok: false, error: '宣言重复字符过多，请写一句真诚的自习寄语' };
  }
  return { ok: true, motto: cleaned };
}

export function validateCommentAuthorLocal(raw) {
  const cleaned = normalizeDisplayText(raw || '');
  if (!cleaned) {
    return { ok: true, author: '匿名同学' };
  }
  const checkStr = normalizeCheckText(raw || '');
  const chars = [...cleaned];
  if (chars.length > 20) {
    return { ok: false, error: '评论昵称不能超过 20 个字符' };
  }
  const digitCount = (checkStr.match(/\d/g) || []).length;
  const folded = foldForMatch(checkStr);
  if (digitCount >= 7 || CONTACT_OR_URL_RE.test(checkStr) || CONTACT_OR_URL_RE.test(folded)) {
    return { ok: false, error: '评论昵称禁止包含网址、联系方式或长数字' };
  }
  const tokens = checkStr
    .toLowerCase()
    .split(/[^a-z0-9\p{Script=Han}]+/u)
    .filter(Boolean);
  if (PROFILE_EXACT_OR_TOKEN_BANNED.has(folded) || tokens.some((t) => PROFILE_EXACT_OR_TOKEN_BANNED.has(t))) {
    return { ok: false, error: '评论昵称包含不合规或冒充官方词汇，请更换昵称' };
  }
  if (
    matchesTermList(folded, CORE_BANNED_TERMS) ||
    matchesTermList(folded, PROFILE_EXTRA_BANNED_TERMS) ||
    matchesTermList(folded, IDENTITY_POLITICAL_TERMS)
  ) {
    return { ok: false, error: '评论昵称包含违规、敏感或广告词汇，请更换昵称' };
  }
  return { ok: true, author: cleaned };
}

export function validateCommentBodyLocal(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: '请输入评论内容' };
  }
  const cleaned = normalizeDisplayText(raw, { preserveNewlines: true });
  const checkStr = normalizeCheckText(raw);
  const chars = [...cleaned];
  if (chars.length < 1 || chars.length > 1500) {
    return { ok: false, error: '评论内容需为 1–1500 字' };
  }
  if (COMMENT_AD_SOLICIT_RE.test(checkStr)) {
    return { ok: false, error: '评论禁止发布广告引流或拉群联系方式' };
  }
  const folded = foldForMatch(checkStr);
  if (matchesTermList(folded, CORE_BANNED_TERMS)) {
    return { ok: false, error: '评论内容包含不文明用语、敏感词或违规广告，请修改后再发布' };
  }
  const asciiTokens = checkStr.toLowerCase().match(/[a-z0-9]+/g) || [];
  if (asciiTokens.some((t) => COMMENT_BODY_TOKEN_BANNED.has(t))) {
    return { ok: false, error: '评论内容包含不文明用语，请保持友善讨论氛围' };
  }
  if (/(.)\1{14,}/u.test(folded)) {
    return { ok: false, error: '请勿发送大量无意义重复刷屏字符' };
  }
  return { ok: true, body: cleaned };
}

export function parseStoredMotto(rawMottoId, presetList = [], fallbackId = 'steady') {
  const s = String(rawMottoId || '').trim();
  if (s.startsWith(CUSTOM_MOTTO_PREFIX)) {
    const customText = s.slice(CUSTOM_MOTTO_PREFIX.length).trim();
    const chk = validateMottoLocal(customText);
    if (chk.ok) {
      return {
        mottoMode: 'custom',
        mottoId: fallbackId,
        customMotto: chk.motto,
        mottoText: chk.motto,
        isCustomMotto: true
      };
    }
  }
  const hit = presetList.find((m) => m.id === s);
  const chosen = hit || presetList.find((m) => m.id === fallbackId) || presetList[0] || { id: fallbackId, text: '' };
  return {
    mottoMode: 'preset',
    mottoId: chosen.id,
    customMotto: '',
    mottoText: hit ? hit.text : s === '' ? '' : chosen.text,
    isCustomMotto: false
  };
}
