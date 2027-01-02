/**
 * Study Motivation & Anti-Cheat Leaderboard Engine (Cloudflare Worker + D1 + RealtimeHub)
 *
 * Powers 6 interconnected motivation mechanisms:
 * 1. Site-wide Daily Study Beacon (#1 Leader) + Top 5 with Anon/Compliant Nickname, Crown Titles & Skins
 * 2. Per-Subject Daily Leaders (Micro-tracks so every course has its own spotlight)
 * 3. Site-Wide Collective Energy Pool (Collaborative daily milestone for all contributors)
 * 4. Ambient Zero-Text Study Cheers ("送微光" / "隔空击掌" via RealtimeHub WebSockets)
 * 5. Knowledge Contributor Honors (Resolved Errata, Approved Wikis, Upvoted Mnemonic Comments)
 * 6. Admin Nickname Moderation & Anti-Cheat Controls
 */

import { broadcastToChannel } from './realtimeHub.js';
import { CUSTOM_MOTTO_PREFIX, validateNickname, validateMotto, parseStoredMotto } from './contentFilter.js';

export { validateNickname, validateMotto };

const CLIENT_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const SUBJECT_ID_RE = /^[a-z0-9-]{1,48}$/;
const MAX_DAILY_LEADERBOARD_SEC = 14 * 3600; // Healthy cap: 14h/day
const MAX_DELTA_PER_HEARTBEAT_SEC = 90; // Server-side hard bound per heartbeat
const MIN_HEARTBEAT_GAP_SEC = 5; // Prevent sub-5s spam loops
const FIRST_HEARTBEAT_CAP_SEC = 65;
const NO_ANSWER_CHECKIN_THRESHOLD_SEC = 90 * 60; // 90 min pure timer without answer requires quick verify
const MAX_NICKNAME_CHANGES_PER_DAY = 2;
const MAX_MOTTO_CHANGES_PER_DAY = 3;
const CHEER_COOLDOWN_MS = 3 * 60 * 1000; // 3 min between cheers per client
const CAMPUS_NAT_IP_RATE_MAX = 1200; // High IP ceiling for shared university dorm / campus Wi-Fi NAT
const TOP_BOARD_LIMIT = 15;
const SUBJECT_BOARD_LIMIT = 10;

export const PRESET_ANON_ALIASES = [
  '拉普拉斯小猫',
  '傅里叶漫游者',
  '高斯正态兔',
  '模电稳压器',
  '麦克斯韦旅人',
  '微积分松鼠',
  '线性代数狐',
  '深夜台灯君',
  '贝叶斯猫头鹰',
  '泰勒展开熊',
  '欧拉恒等鹿',
  '示波器守望者',
  '信号采样鲸',
  '香农信息鹤',
  '图灵机青鸟',
  '布尔逻辑喵',
  '马尔可夫雁',
  '电路闭环鹅',
  '宣纸抄书人',
  '自习室微光',
  '考前稳态侠',
  '错题终结喵',
  '图书馆窗边',
  '清晨背书鹿'
];

export const PRESET_MOTTOS = [
  { id: 'steady', text: '稳扎稳打，今天多攻克一章' },
  { id: 'errors', text: '错题清零，考场稳赢' },
  { id: 'focus', text: '放下手机，沉浸这一轮番茄钟' },
  { id: 'together', text: '同窗共学，谁都不掉队' },
  { id: 'pass', text: '基础题零失误，压轴题争高分' },
  { id: 'calm', text: '按部就班，保持自己的节奏' },
  { id: 'morning', text: '早睡早起，高效复习不熬夜' },
  { id: 'concept', text: '吃透原理，举一反三' },
  { id: 'sprint', text: '期末冲刺中，保持专注' },
  { id: 'spark', text: '点亮微光，照亮自习室' }
];

export const ALLOWED_SKIN_IDS = new Set([
  'default',
  'gilded-library',
  'song-celadon',
  'oscilloscope',
  'gauss-blueprint',
  'aurora-observatory',
  'warm-lamp-study'
]);

export const ALLOWED_TITLE_IDS = new Set([
  '',
  'beacon_crown',
  'crown_legend',
  'subject_pilot',
  'dawn_reader',
  'error_reaper',
  'variant_breaker',
  'chapter_healer',
  'pool_luminary',
  'warm_lantern',
  'errata_detective',
  'mnemonic_master',
  'wiki_editor',
  'steady_streak',
  'contract_keeper',
  'true_master'
]);

export const ALLOWED_CHEER_KINDS = new Set(['spark', 'clap', 'pomodoro', 'exam_pass']);

export function getDeterministicAnonTag(clientId) {
  let hash = 2166136261;
  const s = String(clientId || 'guest');
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return String((Math.abs(hash >>> 8) % 89) + 10);
}

export function getDeterministicAnonAlias(clientId) {
  let hash = 2166136261;
  const s = String(clientId || 'guest');
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = Math.abs(hash) % PRESET_ANON_ALIASES.length;
  const tag = String((Math.abs(hash >>> 8) % 89) + 10);
  return `${PRESET_ANON_ALIASES[idx]}#${tag}`;
}

function parseAnonAliasBase(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const base = s.replace(/#\d{2,4}$/, '');
  return PRESET_ANON_ALIASES.includes(base) ? base : '';
}

function formatScopedAnonAlias(rawAlias, clientId) {
  const base = parseAnonAliasBase(rawAlias);
  if (!base) return getDeterministicAnonAlias(clientId);
  const m = String(rawAlias || '').trim().match(/#(\d{2,4})$/);
  const tag = m ? m[1] : getDeterministicAnonTag(clientId);
  return `${base}#${tag}`;
}

function getChinaDayKey(ms = Date.now()) {
  const d = new Date(ms + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getChinaShiftedDayKeys(days = 7, now = Date.now()) {
  const keys = [];
  for (let i = days - 1; i >= 0; i--) {
    keys.push(getChinaDayKey(now - i * 86400 * 1000));
  }
  return keys;
}

function resolvePublicMotto(profile) {
  const raw = String(profile?.motto_id || '');
  if (Number(profile?.nickname_banned || 0) && raw.startsWith(CUSTOM_MOTTO_PREFIX)) {
    return parseStoredMotto('steady', PRESET_MOTTOS, 'steady');
  }
  return parseStoredMotto(raw, PRESET_MOTTOS, 'steady');
}

function resolvePublicDisplay(profile, clientId) {
  const anon = profile?.anon_alias
    ? formatScopedAnonAlias(profile.anon_alias, clientId)
    : getDeterministicAnonAlias(clientId);
  const canShowNick =
    profile &&
    profile.display_mode === 'nickname' &&
    !Number(profile.nickname_banned || 0) &&
    profile.nickname &&
    validateNickname(profile.nickname).ok;
  return {
    displayName: canShowNick ? profile.nickname : anon,
    isAnon: !canShowNick,
    anonAlias: anon
  };
}

function parseSubjectSecJson(raw) {
  try {
    const obj = JSON.parse(raw || '{}');
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
  } catch {
    // ignore
  }
  return {};
}

function getSecretPepper(env) {
  return String(env?.ADMIN_TOKEN || 'feh-motivation-pepper-v1');
}

async function buildPublicRef(sha256Hex, env, dayKey, clientId) {
  const h = await sha256Hex(`feh-pubref:${getSecretPepper(env)}:${dayKey}:${clientId}`);
  return h.slice(0, 16);
}

async function buildCheerRef(sha256Hex, env, dayKey, clientId) {
  const h = await sha256Hex(`feh-cheer:${getSecretPepper(env)}:${dayKey}:${clientId}`);
  return h.slice(0, 12);
}

const motivationIsoState = new WeakMap();
function getMotivationState(env) {
  const key = (env && typeof env.DB === 'object' && env.DB) || globalThis;
  let st = motivationIsoState.get(key);
  if (!st) {
    st = {
      cheerCooldowns: new Map(),
      mottoChanges: new Map()
    };
    motivationIsoState.set(key, st);
  }
  return st;
}

function getMottoChangesToday(env, dayKey, clientId) {
  const st = getMotivationState(env);
  const rec = st.mottoChanges.get(clientId);
  if (!rec || rec.dayKey !== dayKey) return 0;
  return Number(rec.count || 0);
}

function incrementMottoChangesToday(env, dayKey, clientId) {
  const st = getMotivationState(env);
  if (st.mottoChanges.size > 4000) {
    for (const [k, v] of st.mottoChanges.entries()) {
      if (v.dayKey !== dayKey) st.mottoChanges.delete(k);
    }
  }
  const cur = getMottoChangesToday(env, dayKey, clientId);
  st.mottoChanges.set(clientId, { dayKey, count: cur + 1 });
  return cur + 1;
}

function checkCampusSafeRateLimit(helpers, env, request, scope, clientId, maxPerClient, now = Date.now()) {
  if (typeof helpers.checkMemoryRateLimit === 'function' && typeof helpers.getIsolateState === 'function') {
    const isoState = helpers.getIsolateState(env);
    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const ipOk = helpers.checkMemoryRateLimit(isoState, `mot_ip:${scope}`, clientIp, CAMPUS_NAT_IP_RATE_MAX, now);
    if (!ipOk) return false;
    if (clientId) {
      return helpers.checkMemoryRateLimit(isoState, `mot_cid:${scope}`, clientId, maxPerClient, now);
    }
    return true;
  }
  return true;
}

async function ensureStudyProfile(env, clientId, now = Date.now()) {
  const existing = await env.DB.prepare('SELECT * FROM study_profiles WHERE client_id = ?')
    .bind(clientId)
    .first();
  if (existing) return existing;
  const anon = getDeterministicAnonAlias(clientId);
  await env.DB.prepare(
    `INSERT OR IGNORE INTO study_profiles
      (client_id, display_mode, anon_alias, nickname, motto_id, equipped_title, equipped_skin, created_at, updated_at)
     VALUES (?, 'anon', ?, '', 'steady', '', 'default', ?, ?)`
  )
    .bind(clientId, anon, now, now)
    .run();
  return (
    (await env.DB.prepare('SELECT * FROM study_profiles WHERE client_id = ?').bind(clientId).first()) || {
      client_id: clientId,
      display_mode: 'anon',
      anon_alias: anon,
      nickname: '',
      motto_id: 'steady',
      equipped_title: '',
      equipped_skin: 'default',
      nickname_changed_day: '',
      nickname_changes_today: 0,
      nickname_banned: 0,
      crown_count: 0,
      crown_total_sec: 0,
      cheers_sent: 0,
      cheers_received: 0
    }
  );
}

async function queryContributorHonors(env, clientId) {
  const honors = {
    resolvedReports: 0,
    approvedWikis: 0,
    maxCommentLikes: 0,
    totalCommentLikes: 0,
    mnemonicComments: 0
  };
  if (!clientId) return honors;
  try {
    const [rStat, wStat, cStat] = await Promise.all([
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM question_reports WHERE client_id = ? AND status = 'resolved'`)
        .bind(clientId)
        .first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM wiki_submissions WHERE client_id = ? AND status = 'approved'`)
        .bind(clientId)
        .first(),
      env.DB.prepare(
        `SELECT
           COUNT(*) AS cnt,
           COALESCE(MAX(likes), 0) AS max_likes,
           COALESCE(SUM(likes), 0) AS sum_likes
         FROM course_comments
         WHERE client_id = ? AND status = 'approved'`
      )
        .bind(clientId)
        .first()
    ]);
    honors.resolvedReports = Number(rStat?.cnt || 0);
    honors.approvedWikis = Number(wStat?.cnt || 0);
    honors.mnemonicComments = Number(cStat?.cnt || 0);
    honors.maxCommentLikes = Number(cStat?.max_likes || 0);
    honors.totalCommentLikes = Number(cStat?.sum_likes || 0);
  } catch {
    // Graceful fallback before migration 0008 runs on legacy DB
  }
  return honors;
}

async function computeMotivationSnapshot(env, { clientId = '', subjectId = '', settings = {}, sha256Hex, now = Date.now() }) {
  const dayKey = getChinaDayKey(now);
  const enabled = settings.show_study_beacon !== false;
  const targetMin = Math.max(60, Math.min(100000, Number(settings.daily_pool_target_min) || 6000));
  const targetSec = targetMin * 60;

  let topRows = [];
  let totalEffectiveSec = 0;
  let totalConquered = 0;
  let participantsCount = 0;
  let qualifiedParticipants = 0;
  let totalRanked = 0;
  let schemaReady = true;

  try {
    const [topRes, aggRow] = await Promise.all([
      env.DB.prepare(
        `SELECT l.client_id, l.effective_sec, l.answered_count, l.conquered_count,
                l.active_subject_id, l.subject_sec_json, l.last_study_at, l.updated_at,
                p.display_mode, p.anon_alias, p.nickname, p.motto_id,
                p.equipped_title, p.equipped_skin, p.nickname_banned, p.crown_count, p.crown_total_sec
         FROM daily_study_leaderboard l
         LEFT JOIN study_profiles p ON p.client_id = l.client_id
         WHERE l.day_key = ? AND l.hidden_from_board = 0 AND l.effective_sec > 0
         ORDER BY l.effective_sec DESC, l.updated_at ASC
         LIMIT ${TOP_BOARD_LIMIT}`
      )
        .bind(dayKey)
        .all(),
      env.DB.prepare(
        `SELECT
           COALESCE(SUM(effective_sec), 0) AS total_sec,
           COALESCE(SUM(conquered_count), 0) AS total_conq,
           SUM(CASE WHEN effective_sec > 0 THEN 1 ELSE 0 END) AS participants,
           SUM(CASE WHEN effective_sec >= 900 OR conquered_count >= 5 THEN 1 ELSE 0 END) AS qualified,
           COUNT(*) AS total_ranked
         FROM daily_study_leaderboard
         WHERE day_key = ? AND hidden_from_board = 0 AND effective_sec > 0`
      )
        .bind(dayKey)
        .first()
    ]);

    topRows = topRes.results || [];
    if (aggRow && aggRow.total_ranked != null) {
      totalEffectiveSec = Math.max(0, Number(aggRow.total_sec || 0));
      totalConquered = Math.max(0, Number(aggRow.total_conq || 0));
      participantsCount = Math.max(0, Number(aggRow.participants || aggRow.total_ranked || 0));
      qualifiedParticipants = Math.max(0, Number(aggRow.qualified || 0));
      totalRanked = Math.max(0, Number(aggRow.total_ranked || 0));
    } else {
      // Fallback for minimal test mocks that don't implement SQL aggregate row
      totalRanked = topRows.length;
      for (const r of topRows) {
        const sec = Math.max(0, Number(r.effective_sec || 0));
        totalEffectiveSec += sec;
        totalConquered += Math.max(0, Number(r.conquered_count || 0));
        if (sec > 0) participantsCount += 1;
        if (sec >= 900 || Number(r.conquered_count || 0) >= 5) qualifiedParticipants += 1;
      }
    }
  } catch {
    schemaReady = false;
  }

  const formatEntry = async (r, rank) => {
    const disp = resolvePublicDisplay(r, r.client_id);
    const motto = resolvePublicMotto(r);
    return {
      rank,
      publicRef: await buildPublicRef(sha256Hex, env, dayKey, r.client_id),
      displayName: disp.displayName,
      isAnon: disp.isAnon,
      effectiveSec: Number(r.effective_sec || 0),
      answeredCount: Number(r.answered_count || 0),
      conqueredCount: Number(r.conquered_count || 0),
      subjectId: String(r.active_subject_id || ''),
      mottoMode: motto.mottoMode,
      mottoId: motto.mottoId,
      mottoText: motto.mottoText,
      isCustomMotto: motto.isCustomMotto,
      titleId: String(r.equipped_title || (rank === 1 ? 'beacon_crown' : '')),
      skinId: String(r.equipped_skin || ''),
      crownCount: Number(r.crown_count || 0),
      isSelf: Boolean(clientId && r.client_id === clientId),
      isActiveNow: now - Number(r.last_study_at || 0) < 5 * 60 * 1000
    };
  };

  const topList = [];
  for (let i = 0; i < topRows.length; i++) {
    topList.push(await formatEntry(topRows[i], i + 1));
  }
  const beacon = topList[0] || null;

  // Per-Subject Leader & Top 10 (Mechanism 2) — filter by JSON key match so niche subjects scale beyond Top 300
  let subjectLeader = null;
  const subjectTopList = [];
  let mySubjectSec = 0;
  let mySubjectRank = null;
  let subjectTotalRanked = 0;
  let mySubjectGapToPrevSec = 0;
  if (schemaReady && subjectId && SUBJECT_ID_RE.test(subjectId)) {
    try {
      const subPattern = `%"${subjectId}"%`;
      const subRes = await env.DB.prepare(
        `SELECT l.client_id, l.effective_sec, l.answered_count, l.conquered_count,
                l.subject_sec_json, l.last_study_at, l.updated_at,
                p.display_mode, p.anon_alias, p.nickname, p.motto_id, p.equipped_title, p.equipped_skin, p.nickname_banned, p.crown_count
         FROM daily_study_leaderboard l
         LEFT JOIN study_profiles p ON p.client_id = l.client_id
         WHERE l.day_key = ? AND l.hidden_from_board = 0 AND l.subject_sec_json LIKE ?
         ORDER BY l.effective_sec DESC
         LIMIT 200`
      )
        .bind(dayKey, subPattern)
        .all();
      const candidates = (subRes.results && subRes.results.length > 0) ? subRes.results : topRows;
      const scored = [];
      for (const r of candidates) {
        const subMap = parseSubjectSecJson(r.subject_sec_json);
        const sSec = Math.max(0, Number(subMap[subjectId] || 0));
        if (clientId && r.client_id === clientId) {
          mySubjectSec = sSec;
        }
        if (sSec > 0) {
          scored.push({ row: r, sSec });
        }
      }
      scored.sort((a, b) => b.sSec - a.sSec || Number(a.row.updated_at || 0) - Number(b.row.updated_at || 0));
      subjectTotalRanked = scored.length;

      if (clientId) {
        const myIdx = scored.findIndex((x) => x.row.client_id === clientId);
        if (myIdx >= 0) {
          mySubjectRank = myIdx + 1;
          if (myIdx > 0) {
            const rawSubGap = Math.max(0, scored[myIdx - 1].sSec - mySubjectSec);
            mySubjectGapToPrevSec = rawSubGap === 0 ? 1 : rawSubGap;
          }
        } else if (scored.length > 0) {
          mySubjectGapToPrevSec = Math.max(1, scored[0].sSec - mySubjectSec);
        }
      }

      const topSubSlice = scored.slice(0, SUBJECT_BOARD_LIMIT);
      for (let i = 0; i < topSubSlice.length; i++) {
        const { row: r, sSec } = topSubSlice[i];
        const disp = resolvePublicDisplay(r, r.client_id);
        const motto = resolvePublicMotto(r);
        subjectTopList.push({
          rank: i + 1,
          subjectId,
          publicRef: await buildPublicRef(sha256Hex, env, dayKey, r.client_id),
          displayName: disp.displayName,
          isAnon: disp.isAnon,
          subjectEffectiveSec: sSec,
          effectiveSec: Number(r.effective_sec || sSec),
          answeredCount: Number(r.answered_count || 0),
          conqueredCount: Number(r.conquered_count || 0),
          titleId: String(r.equipped_title || (i === 0 ? 'subject_pilot' : '')),
          skinId: String(r.equipped_skin || ''),
          crownCount: Number(r.crown_count || 0),
          mottoMode: motto.mottoMode,
          mottoId: motto.mottoId,
          mottoText: motto.mottoText,
          isCustomMotto: motto.isCustomMotto,
          isSelf: Boolean(clientId && r.client_id === clientId),
          isActiveNow: now - Number(r.last_study_at || 0) < 5 * 60 * 1000
        });
      }
      subjectLeader = subjectTopList[0] || null;
    } catch {
      // ignore on partial mock
    }
  }

  // Caller personal state (dedicated row + exact SQL rank so #301+ learners are NEVER lost)
  let me = null;
  let contributorHonors = {
    resolvedReports: 0,
    approvedWikis: 0,
    maxCommentLikes: 0,
    totalCommentLikes: 0,
    mnemonicComments: 0
  };
  if (clientId && CLIENT_ID_RE.test(clientId) && schemaReady) {
    const profile = await ensureStudyProfile(env, clientId, now);
    const inTopIdx = topRows.findIndex((r) => r.client_id === clientId);
    let myRow = inTopIdx >= 0 ? topRows[inTopIdx] : null;
    let myRank = inTopIdx >= 0 ? inTopIdx + 1 : null;
    let gapToPrevSec = 0;

    if (!myRow) {
      myRow = await env.DB.prepare(
        `SELECT effective_sec, answered_count, conquered_count, subject_sec_json, updated_at, hidden_from_board
         FROM daily_study_leaderboard
         WHERE day_key = ? AND client_id = ?`
      )
        .bind(dayKey, clientId)
        .first();
      if (myRow && subjectId && mySubjectSec === 0) {
        const subMap = parseSubjectSecJson(myRow.subject_sec_json);
        mySubjectSec = Math.max(0, Number(subMap[subjectId] || 0));
      }
      if (myRow && !Number(myRow.hidden_from_board || 0) && Number(myRow.effective_sec || 0) > 0) {
        const higher = await env.DB.prepare(
          `SELECT COUNT(*) AS cnt FROM daily_study_leaderboard
           WHERE day_key = ? AND hidden_from_board = 0 AND effective_sec > 0
             AND (effective_sec > ? OR (effective_sec = ? AND updated_at < ?))`
        )
          .bind(dayKey, Number(myRow.effective_sec), Number(myRow.effective_sec), Number(myRow.updated_at || 0))
          .first();
        myRank = Number(higher?.cnt || 0) + 1;

        const prevAhead = await env.DB.prepare(
          `SELECT effective_sec FROM daily_study_leaderboard
           WHERE day_key = ? AND hidden_from_board = 0 AND effective_sec > 0
             AND (effective_sec > ? OR (effective_sec = ? AND updated_at < ?))
           ORDER BY effective_sec ASC, updated_at DESC LIMIT 1`
        )
          .bind(dayKey, Number(myRow.effective_sec), Number(myRow.effective_sec), Number(myRow.updated_at || 0))
          .first();
        if (prevAhead && myRank > 1) {
          const rawGap = Math.max(0, Number(prevAhead.effective_sec) - Number(myRow.effective_sec));
          gapToPrevSec = rawGap === 0 ? 1 : rawGap;
        }
      }
    } else if (inTopIdx > 0) {
      const rawGap = Math.max(0, Number(topRows[inTopIdx - 1].effective_sec || 0) - Number(myRow.effective_sec || 0));
      gapToPrevSec = rawGap === 0 ? 1 : rawGap;
    }

    const mySec = myRow && !Number(myRow.hidden_from_board || 0) ? Number(myRow.effective_sec || 0) : 0;
    const topSec = topRows[0] ? Number(topRows[0].effective_sec || 0) : 0;
    if (myRank === null && topSec > 0) {
      gapToPrevSec = Math.max(0, topSec - mySec);
    }

    const disp = resolvePublicDisplay(profile, clientId);
    contributorHonors = await queryContributorHonors(env, clientId);
    const cheerRef = await buildCheerRef(sha256Hex, env, dayKey, clientId);

    const changesToday = profile.nickname_changed_day === dayKey ? Number(profile.nickname_changes_today || 0) : 0;
    const mottoChangesToday = getMottoChangesToday(env, dayKey, clientId);
    const resolvedMotto = resolvePublicMotto(profile);
    me = {
      rank: myRank,
      totalRanked,
      effectiveSec: mySec,
      answeredCount: myRow ? Number(myRow.answered_count || 0) : 0,
      conqueredCount: myRow ? Number(myRow.conquered_count || 0) : 0,
      gapToPrevSec,
      gapToCrownSec: myRank !== 1 && topSec >= mySec && myRank !== null ? Math.max(1, topSec - mySec) : topSec > mySec ? Math.max(0, topSec - mySec) : 0,
      isCrown: myRank === 1 && mySec > 0,
      isTop3: myRank !== null && myRank <= 3 && mySec > 0,
      isSubjectLeader: Boolean(subjectLeader?.isSelf && Number(subjectLeader.subjectEffectiveSec || 0) >= 60),
      subjectEffectiveSec: mySubjectSec,
      subjectRank: mySubjectRank,
      subjectTotalRanked,
      subjectGapToPrevSec: mySubjectGapToPrevSec,
      qualifiedForPool: mySec >= 900 || (myRow ? Number(myRow.conquered_count || 0) >= 5 : false),
      cheerRef,
      profile: {
        displayMode: profile.display_mode || 'anon',
        anonAlias: disp.anonAlias,
        nickname: profile.nickname || '',
        displayName: disp.displayName,
        isAnon: disp.isAnon,
        mottoMode: resolvedMotto.mottoMode,
        mottoId: resolvedMotto.mottoId,
        customMotto: resolvedMotto.customMotto,
        mottoText: resolvedMotto.mottoText,
        isCustomMotto: resolvedMotto.isCustomMotto,
        equippedTitle: profile.equipped_title || '',
        equippedSkin: profile.equipped_skin || 'default',
        nicknameBanned: Boolean(Number(profile.nickname_banned || 0)),
        remainingNicknameChanges: Math.max(0, MAX_NICKNAME_CHANGES_PER_DAY - changesToday),
        remainingMottoChanges: Math.max(0, MAX_MOTTO_CHANGES_PER_DAY - mottoChangesToday),
        crownCount: Number(profile.crown_count || 0),
        crownTotalSec: Number(profile.crown_total_sec || 0),
        cheersSent: Number(profile.cheers_sent || 0)
      }
    };
  }

  const pct = targetSec > 0 ? Math.min(100, Math.round((totalEffectiveSec / targetSec) * 100)) : 0;

  return {
    ok: true,
    enabled,
    schemaReady,
    dayKey,
    beacon,
    topList,
    subjectLeader,
    subjectTopList,
    pool: {
      totalEffectiveSec,
      targetEffectiveSec: targetSec,
      totalConquered,
      participantsCount,
      qualifiedParticipants,
      pct,
      milestoneReached: totalEffectiveSec >= targetSec
    },
    me,
    contributorHonors
  };
}

export async function handleMotivationRoutes(request, env, url, path, helpers) {
  const { jsonResponse, readJsonLimited, sha256Hex, getSiteSettings, setSiteSetting, requireAdmin } = helpers;

  // ==================== Public Motivation Snapshot ====================
  if (request.method === 'GET' && path === '/motivation/snapshot') {
    // Prefer X-Client-Id header so client_id is never logged in query strings; keep query fallback for legacy callers
    const rawCid = String(request.headers.get('X-Client-Id') || url.searchParams.get('client_id') || '').trim();
    const subjectId = String(url.searchParams.get('subject_id') || '').trim();
    const settings = await getSiteSettings(env);
    const validCid = CLIENT_ID_RE.test(rawCid) ? rawCid : '';
    const snap = await computeMotivationSnapshot(env, {
      clientId: validCid,
      subjectId: SUBJECT_ID_RE.test(subjectId) ? subjectId : '',
      settings,
      sha256Hex
    });
    const cacheHdr = validCid
      ? { 'Cache-Control': 'no-store' }
      : { 'Cache-Control': 'public, max-age=10, stale-while-revalidate=30' };
    return jsonResponse(request, snap, 200, cacheHdr);
  }

  // ==================== Historical / 7-Day Steady Leaderboard ====================
  if (request.method === 'GET' && path === '/motivation/history') {
    const rawCid = String(request.headers.get('X-Client-Id') || url.searchParams.get('client_id') || '').trim();
    const validCid = CLIENT_ID_RE.test(rawCid) ? rawCid : '';
    const range = String(url.searchParams.get('range') || '7d').trim() === 'yesterday' ? 'yesterday' : '7d';
    const now = Date.now();
    const dayKeyToday = getChinaDayKey(now);

    if (range === 'yesterday') {
      const yesterdayKey = getChinaDayKey(now - 86400 * 1000);
      const settings = await getSiteSettings(env);
      const snap = await computeMotivationSnapshot(env, {
        clientId: validCid,
        subjectId: '',
        settings,
        sha256Hex,
        now: now - 86400 * 1000
      });
      const cacheHdr = validCid
        ? { 'Cache-Control': 'no-store' }
        : { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=180' };
      return jsonResponse(
        request,
        {
          ok: true,
          range: 'yesterday',
          dayKey: yesterdayKey,
          beacon: snap.beacon,
          list: snap.topList || [],
          pool: snap.pool,
          me: snap.me
        },
        200,
        cacheHdr
      );
    }

    // 7-day rolling steady leaderboard (encourages consistent daily study over single-day sprints)
    const windowKeys = getChinaShiftedDayKeys(7, now);
    const startKey = windowKeys[0];
    const endKey = windowKeys[windowKeys.length - 1];
    try {
      const [aggRes, poolRes] = await Promise.all([
        env.DB.prepare(
          `SELECT l.client_id,
                  SUM(l.effective_sec) AS total_sec,
                  SUM(l.answered_count) AS total_ans,
                  SUM(l.conquered_count) AS total_conq,
                  COUNT(DISTINCT l.day_key) AS active_days,
                  MAX(l.updated_at) AS last_updated_at,
                  p.display_mode, p.anon_alias, p.nickname, p.motto_id,
                  p.equipped_title, p.equipped_skin, p.nickname_banned, p.crown_count
           FROM daily_study_leaderboard l
           LEFT JOIN study_profiles p ON p.client_id = l.client_id
           WHERE l.day_key >= ? AND l.day_key <= ? AND l.hidden_from_board = 0 AND l.effective_sec > 0
           GROUP BY l.client_id
           ORDER BY total_sec DESC, active_days DESC, last_updated_at ASC
           LIMIT ${TOP_BOARD_LIMIT}`
        )
          .bind(startKey, endKey)
          .all(),
        env.DB.prepare(
          `SELECT
             COALESCE(SUM(effective_sec), 0) AS total_sec,
             COALESCE(SUM(conquered_count), 0) AS total_conq,
             COUNT(DISTINCT client_id) AS participants
           FROM daily_study_leaderboard
           WHERE day_key >= ? AND day_key <= ? AND hidden_from_board = 0 AND effective_sec > 0`
        )
          .bind(startKey, endKey)
          .first()
      ]);

      const rows = aggRes?.results || [];
      const list = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const disp = resolvePublicDisplay(r, r.client_id);
        const motto = resolvePublicMotto(r);
        list.push({
          rank: i + 1,
          publicRef: await buildPublicRef(sha256Hex, env, dayKeyToday, r.client_id),
          displayName: disp.displayName,
          isAnon: disp.isAnon,
          effectiveSec: Math.max(0, Number(r.total_sec || 0)),
          answeredCount: Math.max(0, Number(r.total_ans || 0)),
          conqueredCount: Math.max(0, Number(r.total_conq || 0)),
          activeDays: Math.max(1, Number(r.active_days || 1)),
          mottoText: motto.mottoText,
          isCustomMotto: motto.isCustomMotto,
          titleId: String(r.equipped_title || ''),
          crownCount: Number(r.crown_count || 0),
          isSelf: Boolean(validCid && r.client_id === validCid)
        });
      }

      let me = null;
      if (validCid) {
        const inIdx = list.findIndex((x) => x.isSelf);
        if (inIdx >= 0) {
          const item = list[inIdx];
          const prevSec = inIdx > 0 ? list[inIdx - 1].effectiveSec : item.effectiveSec;
          me = {
            rank: item.rank,
            totalRanked: Math.max(list.length, Number(poolRes?.participants || list.length)),
            effectiveSec: item.effectiveSec,
            answeredCount: item.answeredCount,
            conqueredCount: item.conqueredCount,
            activeDays: item.activeDays,
            gapToPrevSec: inIdx > 0 ? Math.max(1, prevSec - item.effectiveSec) : 0
          };
        } else {
          const myAgg = await env.DB.prepare(
            `SELECT SUM(effective_sec) AS total_sec,
                    SUM(answered_count) AS total_ans,
                    SUM(conquered_count) AS total_conq,
                    COUNT(DISTINCT day_key) AS active_days
             FROM daily_study_leaderboard
             WHERE day_key >= ? AND day_key <= ? AND client_id = ? AND hidden_from_board = 0 AND effective_sec > 0`
          )
            .bind(startKey, endKey, validCid)
            .first();
          const mySec = Math.max(0, Number(myAgg?.total_sec || 0));
          me = {
            rank: null,
            totalRanked: Math.max(list.length, Number(poolRes?.participants || list.length)),
            effectiveSec: mySec,
            answeredCount: Math.max(0, Number(myAgg?.total_ans || 0)),
            conqueredCount: Math.max(0, Number(myAgg?.total_conq || 0)),
            activeDays: Math.max(0, Number(myAgg?.active_days || 0)),
            gapToPrevSec: list.length ? Math.max(1, list[list.length - 1].effectiveSec - mySec) : 0
          };
        }
      }

      const cacheHdr = validCid
        ? { 'Cache-Control': 'no-store' }
        : { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' };
      return jsonResponse(
        request,
        {
          ok: true,
          range: '7d',
          startKey,
          endKey,
          list,
          pool: {
            totalEffectiveSec: Math.max(0, Number(poolRes?.total_sec || 0)),
            totalConquered: Math.max(0, Number(poolRes?.total_conq || 0)),
            participantsCount: Math.max(list.length, Number(poolRes?.participants || 0))
          },
          me
        },
        200,
        cacheHdr
      );
    } catch {
      return jsonResponse(request, { ok: true, range: '7d', startKey, endKey, list: [], pool: { totalEffectiveSec: 0, totalConquered: 0, participantsCount: 0 }, me: null });
    }
  }

  // ==================== Verified Study Heartbeat (Anti-Cheat + Campus NAT Safe) ====================
  if (request.method === 'POST' && path === '/motivation/heartbeat') {
    const parsed = await readJsonLimited(request, 8 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const body = parsed.data || {};

    const clientId = String(body.client_id || request.headers.get('X-Client-Id') || '').trim();
    if (!CLIENT_ID_RE.test(clientId)) {
      return jsonResponse(request, { error: 'Invalid client_id' }, 400);
    }

    const now = Date.now();
    if (!checkCampusSafeRateLimit(helpers, env, request, 'hb', clientId, 25, now)) {
      return jsonResponse(request, { error: '学习心跳过于频繁，请稍后再试' }, 429);
    }

    const rawSub = String(body.subject_id || '').trim();
    const subjectId = SUBJECT_ID_RE.test(rawSub) ? rawSub : '';
    const claimedSec = Math.max(0, Math.min(300, Math.round(Number(body.delta_effective_sec) || 0)));
    const deltaAnswered = Math.max(0, Math.min(30, Math.round(Number(body.delta_answered) || 0)));
    const deltaConquered = Math.max(0, Math.min(20, Math.round(Number(body.delta_conquered) || 0)));
    const checkinAck = Boolean(body.checkin_ack);

    const dayKey = getChinaDayKey(now);
    const settings = await getSiteSettings(env);

    try {
      await ensureStudyProfile(env, clientId, now);
      const prev = await env.DB.prepare(
        `SELECT effective_sec, answered_count, conquered_count, subject_sec_json,
                last_study_at, continuous_no_answer_sec, suspicious_flags, hidden_from_board
         FROM daily_study_leaderboard
         WHERE day_key = ? AND client_id = ?`
      )
        .bind(dayKey, clientId)
        .first();

      const prevSec = Number(prev?.effective_sec || 0);
      const prevLastAt = Number(prev?.last_study_at || 0);
      const prevNoAns = Number(prev?.continuous_no_answer_sec || 0);
      const prevFlags = Number(prev?.suspicious_flags || 0);

      // Strict wall-clock bounding (zero per-ping inflation bonus; rejects sub-5s rapid spam loops)
      let maxAllowedSec = FIRST_HEARTBEAT_CAP_SEC;
      if (prevLastAt > 0) {
        const wallElapsedSec = Math.max(0, Math.floor((now - prevLastAt) / 1000));
        maxAllowedSec = wallElapsedSec < MIN_HEARTBEAT_GAP_SEC ? 0 : Math.min(MAX_DELTA_PER_HEARTBEAT_SEC, wallElapsedSec);
      }

      let creditedSec = Math.min(claimedSec, maxAllowedSec);
      let suspiciousDelta = 0;
      // Only flag genuinely forged out-of-bounds claims (>120s), never normal client timer jitter or 85s backlog flushes
      if (claimedSec > Math.max(MAX_DELTA_PER_HEARTBEAT_SEC + 30, maxAllowedSec + 90)) {
        suspiciousDelta = 1;
      }

      // Healthy daily cap (14h/day)
      const remainingDailyCap = Math.max(0, MAX_DAILY_LEADERBOARD_SEC - prevSec);
      creditedSec = Math.min(creditedSec, remainingDailyCap);

      // Anti-AFK check: if 90+ continuous minutes with 0 answers and no explicit checkin ack, pause leaderboard credit
      let nextNoAns = deltaAnswered > 0 || checkinAck ? 0 : prevNoAns + creditedSec;
      let needsCheckin = false;
      if (nextNoAns > NO_ANSWER_CHECKIN_THRESHOLD_SEC && deltaAnswered === 0 && !checkinAck) {
        creditedSec = 0;
        needsCheckin = true;
      }

      const nextSec = prevSec + creditedSec;
      const nextAns = Number(prev?.answered_count || 0) + deltaAnswered;
      const nextConq = Number(prev?.conquered_count || 0) + deltaConquered;
      const subMap = parseSubjectSecJson(prev?.subject_sec_json);

      // Attribute creditedSec across per-subject deltas when supplied (prevents losing subject time when flushing on Hub)
      let effectiveSubjectId = subjectId;
      const rawSubDeltas = body.subject_deltas && typeof body.subject_deltas === 'object' && !Array.isArray(body.subject_deltas)
        ? body.subject_deltas
        : null;
      const validSubEntries = [];
      let totalSubClaimed = 0;
      if (rawSubDeltas) {
        for (const [sid, rawVal] of Object.entries(rawSubDeltas)) {
          if (!SUBJECT_ID_RE.test(sid) || sid === 'hub' || sid === 'unknown') continue;
          const v = Math.max(0, Math.min(300, Math.round(Number(rawVal) || 0)));
          if (v > 0) {
            validSubEntries.push([sid, v]);
            totalSubClaimed += v;
          }
        }
      }
      if (!effectiveSubjectId && validSubEntries.length > 0) {
        validSubEntries.sort((a, b) => b[1] - a[1]);
        effectiveSubjectId = validSubEntries[0][0];
      }

      if (creditedSec > 0) {
        if (validSubEntries.length > 0 && totalSubClaimed > 0) {
          let remainingToAllocate = creditedSec;
          validSubEntries.sort((a, b) => b[1] - a[1]);
          for (let i = 0; i < validSubEntries.length; i++) {
            const [sid, v] = validSubEntries[i];
            const share =
              i === validSubEntries.length - 1
                ? Math.min(remainingToAllocate, v)
                : Math.min(remainingToAllocate, Math.max(1, Math.round((creditedSec * v) / totalSubClaimed)));
            if (share > 0) {
              subMap[sid] = Math.min(MAX_DAILY_LEADERBOARD_SEC, Number(subMap[sid] || 0) + share);
              remainingToAllocate -= share;
            }
            if (remainingToAllocate <= 0) break;
          }
          if (remainingToAllocate > 0 && effectiveSubjectId) {
            subMap[effectiveSubjectId] = Math.min(
              MAX_DAILY_LEADERBOARD_SEC,
              Number(subMap[effectiveSubjectId] || 0) + remainingToAllocate
            );
          }
        } else if (effectiveSubjectId) {
          subMap[effectiveSubjectId] = Math.min(
            MAX_DAILY_LEADERBOARD_SEC,
            Number(subMap[effectiveSubjectId] || 0) + creditedSec
          );
        }
      }

      // Query authoritative D1 #1 leader before writing (no cross-isolate stale cache!)
      const prevLeader = await env.DB.prepare(
        `SELECT client_id, effective_sec FROM daily_study_leaderboard
         WHERE day_key = ? AND hidden_from_board = 0 AND effective_sec > 0
         ORDER BY effective_sec DESC, updated_at ASC LIMIT 1`
      )
        .bind(dayKey)
        .first();

      let writeApplied = true;
      if (!prev) {
        await env.DB.prepare(
          `INSERT INTO daily_study_leaderboard
            (day_key, client_id, effective_sec, answered_count, conquered_count, active_subject_id,
             subject_sec_json, last_study_at, continuous_no_answer_sec, suspicious_flags, hidden_from_board, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
           ON CONFLICT(day_key, client_id) DO NOTHING`
        )
          .bind(
            dayKey,
            clientId,
            nextSec,
            nextAns,
            nextConq,
            effectiveSubjectId,
            JSON.stringify(subMap),
            now,
            nextNoAns,
            prevFlags + suspiciousDelta,
            now
          )
          .run();
      } else {
        // Optimistic CAS on last_study_at prevents concurrent double-credit race conditions
        const upd = await env.DB.prepare(
          `UPDATE daily_study_leaderboard
           SET effective_sec = ?,
               answered_count = ?,
               conquered_count = ?,
               active_subject_id = CASE WHEN ? != '' THEN ? ELSE active_subject_id END,
               subject_sec_json = ?,
               last_study_at = ?,
               continuous_no_answer_sec = ?,
               suspicious_flags = suspicious_flags + ?,
               updated_at = ?
           WHERE day_key = ? AND client_id = ? AND last_study_at = ?`
        )
          .bind(
            nextSec,
            nextAns,
            nextConq,
            effectiveSubjectId,
            effectiveSubjectId,
            JSON.stringify(subMap),
            now,
            nextNoAns,
            suspiciousDelta,
            now,
            dayKey,
            clientId,
            prevLastAt
          )
          .run();
        if (upd?.meta && typeof upd.meta.changes === 'number' && upd.meta.changes === 0) {
          writeApplied = false;
          creditedSec = 0;
        }
      }

      if (writeApplied && creditedSec > 0) {
        const newLeader = await env.DB.prepare(
          `SELECT client_id, effective_sec FROM daily_study_leaderboard
           WHERE day_key = ? AND hidden_from_board = 0 AND effective_sec > 0
           ORDER BY effective_sec DESC, updated_at ASC LIMIT 1`
        )
          .bind(dayKey)
          .first();

        if (newLeader && newLeader.client_id === clientId) {
          const tookCrown = !prevLeader || prevLeader.client_id !== clientId;
          await env.DB.prepare(
            `UPDATE study_profiles
             SET crown_count = crown_count + ?,
                 crown_total_sec = crown_total_sec + ?,
                 updated_at = ?
             WHERE client_id = ?`
          )
            .bind(tookCrown ? 1 : 0, creditedSec, now, clientId)
            .run();
        }
      }

      const snap = await computeMotivationSnapshot(env, {
        clientId,
        subjectId: subjectId || effectiveSubjectId,
        settings,
        sha256Hex,
        now
      });
      return jsonResponse(request, {
        ...snap,
        writeApplied,
        creditedSec,
        creditedAnswered: writeApplied ? deltaAnswered : 0,
        creditedConquered: writeApplied ? deltaConquered : 0,
        needsCheckin
      });
    } catch {
      return jsonResponse(request, { ok: true, schemaReady: false, creditedSec: 0, needsCheckin: false });
    }
  }

  // ==================== Profile, Nickname & Cosmetics Settings ====================
  if (request.method === 'POST' && path === '/motivation/profile') {
    const parsed = await readJsonLimited(request, 8 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const body = parsed.data || {};
    const clientId = String(body.client_id || request.headers.get('X-Client-Id') || '').trim();
    if (!CLIENT_ID_RE.test(clientId)) {
      return jsonResponse(request, { error: 'Invalid client_id' }, 400);
    }

    const now = Date.now();
    if (!checkCampusSafeRateLimit(helpers, env, request, 'profile', clientId, 10, now)) {
      return jsonResponse(request, { error: '修改资料过于频繁，请稍后再试' }, 429);
    }

    const dayKey = getChinaDayKey(now);
    try {
      const cur = await ensureStudyProfile(env, clientId, now);

      let nextDisplayMode = cur.display_mode || 'anon';
      if (body.display_mode !== undefined) {
        const dm = String(body.display_mode);
        if (!['anon', 'nickname'].includes(dm)) {
          return jsonResponse(request, { error: 'display_mode 仅支持 anon 或 nickname' }, 400);
        }
        nextDisplayMode = dm;
      }

      let nextAnon = formatScopedAnonAlias(cur.anon_alias, clientId);
      if (body.anon_alias !== undefined) {
        const base = parseAnonAliasBase(body.anon_alias);
        if (base) {
          nextAnon = formatScopedAnonAlias(base, clientId);
        }
      }

      let nextNickname = cur.nickname || '';
      let nextChangedDay = cur.nickname_changed_day || '';
      let nextChangesToday = nextChangedDay === dayKey ? Number(cur.nickname_changes_today || 0) : 0;

      if (body.nickname !== undefined) {
        const rawNick = String(body.nickname || '').trim();
        if (rawNick && rawNick !== nextNickname) {
          if (Number(cur.nickname_banned || 0)) {
            return jsonResponse(request, { error: '当前设备因违规昵称已被限制自定义昵称，请使用安全匿名代号' }, 403);
          }
          if (nextChangesToday >= MAX_NICKNAME_CHANGES_PER_DAY) {
            return jsonResponse(request, { error: `每天最多修改 ${MAX_NICKNAME_CHANGES_PER_DAY} 次昵称，请明天再试` }, 429);
          }
          const check = validateNickname(rawNick);
          if (!check.ok) {
            return jsonResponse(request, { error: check.error }, 400);
          }
          nextNickname = check.nickname;
          nextChangedDay = dayKey;
          nextChangesToday += 1;
        } else if (!rawNick && nextDisplayMode === 'anon') {
          nextNickname = '';
        }
      }

      if (nextDisplayMode === 'nickname') {
        if (Number(cur.nickname_banned || 0)) {
          return jsonResponse(request, { error: '当前设备已被限制使用自定义昵称，已保持匿名展示' }, 403);
        }
        if (!nextNickname || !validateNickname(nextNickname).ok) {
          return jsonResponse(request, { error: '请先设置一个合规的 2–12 字昵称，再切换为昵称展示' }, 400);
        }
      }

      let nextMotto = cur.motto_id || 'steady';
      const curParsedMotto = resolvePublicMotto(cur);
      const reqMottoMode =
        body.motto_mode !== undefined ? String(body.motto_mode).trim() : null;

      if (reqMottoMode !== null && !['preset', 'custom'].includes(reqMottoMode)) {
        return jsonResponse(request, { error: 'motto_mode 仅支持 preset 或 custom' }, 400);
      }

      if (reqMottoMode === 'custom') {
        if (Number(cur.nickname_banned || 0)) {
          return jsonResponse(
            request,
            { error: '当前设备因违规记录已被限制自定义昵称与宣言，请使用精选预设宣言' },
            403
          );
        }
        const rawCustomMotto =
          body.custom_motto !== undefined ? String(body.custom_motto || '').trim() : curParsedMotto.customMotto;
        const mChk = validateMotto(rawCustomMotto);
        if (!mChk.ok) {
          return jsonResponse(request, { error: mChk.error }, 400);
        }
        const encoded = `${CUSTOM_MOTTO_PREFIX}${mChk.motto}`;
        if (encoded !== nextMotto) {
          const usedToday = getMottoChangesToday(env, dayKey, clientId);
          if (usedToday >= MAX_MOTTO_CHANGES_PER_DAY) {
            return jsonResponse(
              request,
              { error: `每天最多修改 ${MAX_MOTTO_CHANGES_PER_DAY} 次自定义灯塔宣言，请明天再试` },
              429
            );
          }
          incrementMottoChangesToday(env, dayKey, clientId);
          nextMotto = encoded;
        }
      } else if (reqMottoMode === 'preset' || body.motto_id !== undefined) {
        const mid = String(body.motto_id ?? curParsedMotto.mottoId ?? 'steady').trim();
        if (mid === '' || PRESET_MOTTOS.some((m) => m.id === mid)) {
          nextMotto = mid;
        } else if (reqMottoMode === 'preset') {
          nextMotto = 'steady';
        }
      }

      let nextTitle = cur.equipped_title || '';
      if (body.equipped_title !== undefined) {
        const tid = String(body.equipped_title || '').trim();
        if (ALLOWED_TITLE_IDS.has(tid)) nextTitle = tid;
      }

      let nextSkin = cur.equipped_skin || 'default';
      if (body.equipped_skin !== undefined) {
        const sid = String(body.equipped_skin || '').trim();
        if (ALLOWED_SKIN_IDS.has(sid)) nextSkin = sid;
      }

      await env.DB.prepare(
        `UPDATE study_profiles
         SET display_mode = ?, anon_alias = ?, nickname = ?, motto_id = ?,
             equipped_title = ?, equipped_skin = ?, nickname_changed_day = ?,
             nickname_changes_today = ?, updated_at = ?
         WHERE client_id = ?`
      )
        .bind(
          nextDisplayMode,
          nextAnon,
          nextNickname,
          nextMotto,
          nextTitle,
          nextSkin,
          nextChangedDay,
          nextChangesToday,
          now,
          clientId
        )
        .run();

      const rawSub = String(body.subject_id || url.searchParams.get('subject_id') || '').trim();
      const validSubId = SUBJECT_ID_RE.test(rawSub) ? rawSub : '';
      const settings = await getSiteSettings(env);
      const snap = await computeMotivationSnapshot(env, {
        clientId,
        subjectId: validSubId,
        settings,
        sha256Hex,
        now
      });
      return jsonResponse(request, { ok: true, ...snap });
    } catch {
      return jsonResponse(request, { error: '激励服务正在初始化，请稍后再试' }, 503);
    }
  }

  // ==================== Ambient Zero-Text Study Cheer ("送微光") ====================
  if (request.method === 'POST' && path === '/motivation/cheer') {
    const parsed = await readJsonLimited(request, 4 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const body = parsed.data || {};
    const clientId = String(body.client_id || request.headers.get('X-Client-Id') || '').trim();
    if (!CLIENT_ID_RE.test(clientId)) {
      return jsonResponse(request, { error: 'Invalid client_id' }, 400);
    }
    const rawSub = String(body.subject_id || '').trim();
    const subjectId = SUBJECT_ID_RE.test(rawSub) ? rawSub : '';
    const kind = ALLOWED_CHEER_KINDS.has(String(body.kind || 'spark')) ? String(body.kind || 'spark') : 'spark';

    const now = Date.now();
    const dayKey = getChinaDayKey(now);
    const isoState = getMotivationState(env);
    const lastCheerAt = isoState.cheerCooldowns.get(clientId) || 0;
    if (now - lastCheerAt < CHEER_COOLDOWN_MS) {
      const waitSec = Math.ceil((CHEER_COOLDOWN_MS - (now - lastCheerAt)) / 1000);
      return jsonResponse(request, { error: `刚送出过微光，${waitSec} 秒后可再次传递加油`, retryAfterSec: waitSec }, 429);
    }

    if (!checkCampusSafeRateLimit(helpers, env, request, 'cheer', clientId, 10, now)) {
      return jsonResponse(request, { error: '发送加油过于频繁，请稍后再试' }, 429);
    }

    isoState.cheerCooldowns.set(clientId, now);
    if (isoState.cheerCooldowns.size > 4000) {
      for (const [k, ts] of isoState.cheerCooldowns.entries()) {
        if (now - ts > CHEER_COOLDOWN_MS * 2) isoState.cheerCooldowns.delete(k);
      }
    }

    let senderName = getDeterministicAnonAlias(clientId);
    let senderTitle = '';
    try {
      const profile = await ensureStudyProfile(env, clientId, now);
      const disp = resolvePublicDisplay(profile, clientId);
      senderName = disp.displayName;
      senderTitle = profile.equipped_title || '';
      await env.DB.prepare(
        `UPDATE study_profiles SET cheers_sent = cheers_sent + 1, updated_at = ? WHERE client_id = ?`
      )
        .bind(now, clientId)
        .run();
    } catch {
      // ignore if schema not yet migrated
    }

    const senderRef = await buildCheerRef(sha256Hex, env, dayKey, clientId);
    const event = {
      type: 'study:cheer',
      kind,
      subject_id: subjectId,
      sender_name: senderName,
      sender_title: senderTitle,
      sender_ref: senderRef,
      sent_at: now
    };

    const deliveredSub = subjectId
      ? await broadcastToChannel(env, `subject:${subjectId}`, event)
      : false;
    const deliveredGlobal = await broadcastToChannel(env, 'global:study', event);

    return jsonResponse(request, {
      ok: true,
      kind,
      subject_id: subjectId,
      senderRef,
      delivered: Boolean(deliveredSub || deliveredGlobal),
      cooldownSec: Math.round(CHEER_COOLDOWN_MS / 1000)
    });
  }

  // ==================== Report Offensive Leaderboard Nickname ====================
  if (request.method === 'POST' && path === '/motivation/report-nickname') {
    const parsed = await readJsonLimited(request, 4 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const body = parsed.data || {};
    const publicRef = String(body.public_ref || '').trim().toLowerCase();
    const reporterId = String(body.client_id || request.headers.get('X-Client-Id') || '').trim();
    const reason = String(body.reason || '疑似违规昵称').trim().slice(0, 120);
    if (!/^[a-f0-9]{16}$/.test(publicRef)) {
      return jsonResponse(request, { error: '无效的举报目标' }, 400);
    }

    const now = Date.now();
    if (!checkCampusSafeRateLimit(helpers, env, request, 'nick_report', CLIENT_ID_RE.test(reporterId) ? reporterId : 'anon', 10, now)) {
      return jsonResponse(request, { error: '举报过于频繁，请稍后再试' }, 429);
    }

    const dayKey = getChinaDayKey(now);
    try {
      const { results } = await env.DB.prepare(
        `SELECT l.client_id, p.display_mode, p.nickname, p.motto_id
         FROM daily_study_leaderboard l
         JOIN study_profiles p ON p.client_id = l.client_id
         WHERE l.day_key = ?
           AND ((p.display_mode = 'nickname' AND p.nickname != '') OR p.motto_id LIKE 'custom:%')
         ORDER BY l.effective_sec DESC
         LIMIT 500`
      )
        .bind(dayKey)
        .all();

      let matched = null;
      for (const r of results || []) {
        const ref = await buildPublicRef(sha256Hex, env, dayKey, r.client_id);
        if (ref === publicRef) {
          matched = r;
          break;
        }
      }
      const matchedMotto = matched ? resolvePublicMotto(matched) : null;
      const hasCustomNick = Boolean(matched && matched.display_mode === 'nickname' && matched.nickname);
      const hasCustomMotto = Boolean(matchedMotto?.isCustomMotto);
      if (!matched || (!hasCustomNick && !hasCustomMotto)) {
        return jsonResponse(request, { error: '未找到对应的自定义昵称或宣言记录（可能已恢复预设）' }, 404);
      }

      const reportedLabel =
        hasCustomNick && hasCustomMotto
          ? `${matched.nickname}｜宣言：${matchedMotto.customMotto}`
          : hasCustomNick
            ? matched.nickname
            : `宣言：${matchedMotto.customMotto}`;

      const id = crypto.randomUUID();
      const createdAt = new Date(now).toISOString();
      await env.DB.prepare(
        `INSERT INTO nickname_reports
          (id, target_client_id, reported_nickname, reason, reporter_client_id, status, created_at, reviewed_at)
         VALUES (?, ?, ?, ?, ?, 'open', ?, '')`
      )
        .bind(id, matched.client_id, reportedLabel, reason, CLIENT_ID_RE.test(reporterId) ? reporterId : '', createdAt)
        .run();

      return jsonResponse(request, { ok: true, id, message: '已提交给管理员核查，感谢共同维护自习室氛围' }, 201);
    } catch {
      return jsonResponse(request, { error: '举报服务暂不可用，请稍后再试' }, 503);
    }
  }

  // ==================== Admin Motivation & Nickname Moderation ====================
  if (path === '/admin/motivation' && request.method === 'GET') {
    const auth = helpers.adminAuthed ? { ok: true } : requireAdmin(request, env);
    if (!auth.ok) return jsonResponse(request, { error: auth.error }, auth.status);

    const dayKey = getChinaDayKey();
    const settings = await getSiteSettings(env, { bypassCache: true });
    const rStatus = (url.searchParams.get('r_status') || 'all').trim();
    const rLimit = Math.max(1, Math.min(100, Math.round(Number(url.searchParams.get('r_limit')) || 30)));
    const rOffset = Math.max(0, Math.round(Number(url.searchParams.get('r_offset')) || 0));
    const bLimit = Math.max(1, Math.min(100, Math.round(Number(url.searchParams.get('b_limit')) || 30)));
    const bOffset = Math.max(0, Math.round(Number(url.searchParams.get('b_offset')) || 0));

    let board = [];
    let reports = [];
    let boardTotal = 0;
    let reportsTotal = 0;
    let reportsOpenCount = 0;
    try {
      const hasRFilter = rStatus !== 'all' && ['open', 'resolved', 'ignored'].includes(rStatus);
      const rWhere = hasRFilter ? 'WHERE status = ?' : '';
      const rBinds = hasRFilter ? [rStatus] : [];
      const [bRes, rRes, bCnt, rCnt, rOpen] = await Promise.all([
        env.DB.prepare(
          `SELECT l.client_id, l.effective_sec, l.answered_count, l.conquered_count,
                  l.active_subject_id, l.suspicious_flags, l.hidden_from_board, l.updated_at,
                  p.display_mode, p.anon_alias, p.nickname, p.motto_id, p.nickname_banned, p.crown_count
           FROM daily_study_leaderboard l
           LEFT JOIN study_profiles p ON p.client_id = l.client_id
           WHERE l.day_key = ?
           ORDER BY l.effective_sec DESC
           LIMIT ? OFFSET ?`
        )
          .bind(dayKey, bLimit, bOffset)
          .all(),
        env.DB.prepare(
          `SELECT id, target_client_id, reported_nickname, reason, status, created_at, reviewed_at
           FROM nickname_reports
           ${rWhere}
           ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, created_at DESC
           LIMIT ? OFFSET ?`
        )
          .bind(...rBinds, rLimit, rOffset)
          .all(),
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM daily_study_leaderboard WHERE day_key = ?')
          .bind(dayKey)
          .first()
          .catch(() => null),
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM nickname_reports ${rWhere}`)
          .bind(...rBinds)
          .first()
          .catch(() => null),
        env.DB.prepare("SELECT COUNT(*) AS cnt FROM nickname_reports WHERE status = 'open'")
          .first()
          .catch(() => null)
      ]);
      board = (bRes.results || []).map((row) => {
        const parsedMotto = resolvePublicMotto(row);
        const disp = resolvePublicDisplay(row, row.client_id);
        return {
          ...row,
          public_display_name: disp.displayName,
          anon_alias: disp.anonAlias,
          motto_mode: parsedMotto.mottoMode,
          motto_text: parsedMotto.mottoText,
          is_custom_motto: parsedMotto.isCustomMotto
        };
      });
      reports = rRes.results || [];
      boardTotal = Math.max(bOffset + board.length, Number(bCnt?.cnt || 0));
      reportsTotal = Math.max(rOffset + reports.length, Number(rCnt?.cnt || 0));
      reportsOpenCount = Number(rOpen?.cnt ?? reports.filter((x) => x.status === 'open').length);
    } catch {
      // Schema not migrated yet
    }

    return jsonResponse(request, {
      ok: true,
      dayKey,
      settings,
      board,
      boardTotal,
      boardLimit: bLimit,
      boardOffset: bOffset,
      boardHasMore: bOffset + board.length < boardTotal,
      reports,
      reportsTotal,
      reportsOpenCount,
      reportsLimit: rLimit,
      reportsOffset: rOffset,
      reportsHasMore: rOffset + reports.length < reportsTotal
    });
  }

  if (path === '/admin/motivation/moderate' && request.method === 'POST') {
    const auth = helpers.adminAuthed ? { ok: true } : requireAdmin(request, env);
    if (!auth.ok) return jsonResponse(request, { error: auth.error }, auth.status);

    const parsed = await readJsonLimited(request, 8 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const body = parsed.data || {};
    const action = String(body.action || '').trim();
    const targetClientId = String(body.client_id || '').trim();
    const reportId = String(body.report_id || '').trim();
    const now = Date.now();
    const dayKey = getChinaDayKey(now);
    const nowIso = new Date(now).toISOString();

    try {
      if (action === 'reset_nickname' && CLIENT_ID_RE.test(targetClientId)) {
        await env.DB.prepare(
          `UPDATE study_profiles SET display_mode = 'anon', nickname = '', updated_at = ? WHERE client_id = ?`
        )
          .bind(now, targetClientId)
          .run();
      } else if (action === 'reset_motto' && CLIENT_ID_RE.test(targetClientId)) {
        await env.DB.prepare(
          `UPDATE study_profiles SET motto_id = 'steady', updated_at = ? WHERE client_id = ?`
        )
          .bind(now, targetClientId)
          .run();
      } else if (action === 'ban_nickname' && CLIENT_ID_RE.test(targetClientId)) {
        await env.DB.prepare(
          `UPDATE study_profiles SET display_mode = 'anon', nickname = '', nickname_banned = 1, motto_id = CASE WHEN motto_id LIKE 'custom:%' THEN 'steady' ELSE motto_id END, updated_at = ? WHERE client_id = ?`
        )
          .bind(now, targetClientId)
          .run();
        await env.DB.prepare(
          `UPDATE nickname_reports SET status = 'resolved', reviewed_at = ? WHERE target_client_id = ? AND status = 'open'`
        )
          .bind(nowIso, targetClientId)
          .run();
      } else if (action === 'unban_nickname' && CLIENT_ID_RE.test(targetClientId)) {
        await env.DB.prepare(
          `UPDATE study_profiles SET nickname_banned = 0, updated_at = ? WHERE client_id = ?`
        )
          .bind(now, targetClientId)
          .run();
      } else if (action === 'hide_entry' && CLIENT_ID_RE.test(targetClientId)) {
        await env.DB.prepare(
          `UPDATE daily_study_leaderboard SET hidden_from_board = 1, updated_at = ? WHERE day_key = ? AND client_id = ?`
        )
          .bind(now, dayKey, targetClientId)
          .run();
      } else if (action === 'unhide_entry' && CLIENT_ID_RE.test(targetClientId)) {
        await env.DB.prepare(
          `UPDATE daily_study_leaderboard SET hidden_from_board = 0, updated_at = ? WHERE day_key = ? AND client_id = ?`
        )
          .bind(now, dayKey, targetClientId)
          .run();
      } else if ((action === 'resolve_report' || action === 'ignore_report') && reportId) {
        const nextSt = action === 'resolve_report' ? 'resolved' : 'ignored';
        await env.DB.prepare(
          `UPDATE nickname_reports SET status = ?, reviewed_at = ? WHERE id = ?`
        )
          .bind(nextSt, nowIso, reportId)
          .run();
      } else if (action === 'update_settings') {
        if (body.show_study_beacon != null) {
          await setSiteSetting(env, 'show_study_beacon', Boolean(body.show_study_beacon) ? 'true' : 'false');
        }
        if (body.daily_pool_target_min != null) {
          const mins = Math.max(60, Math.min(100000, Math.round(Number(body.daily_pool_target_min) || 6000)));
          await setSiteSetting(env, 'daily_pool_target_min', String(mins));
        }
      } else {
        return jsonResponse(request, { error: '不支持的管理操作或缺少目标参数' }, 400);
      }
      return jsonResponse(request, { ok: true, action });
    } catch {
      return jsonResponse(request, { error: '数据库尚未完成激励系统迁移' }, 503);
    }
  }

  return null;
}
