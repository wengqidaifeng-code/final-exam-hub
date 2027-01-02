/**
 * Pure Client-Side Study Report Card Generator (Mechanism 6).
 *
 * Renders a crisp 2x Retina PNG shareable card styled dynamically after the student's
 * equipped skin palette, title badge, verified study duration, conquered wrongs & streak.
 */
import { getSkinMeta, getTitleMeta, resolveCosmeticsMotto } from './skinsAndTitles.js';
import { formatDurationCompact, getLocalDateKey } from './dateUtils.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImageSafe(src, timeoutMs = 4000) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') return resolve(null);
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

export async function generateStudyReportCardDataUrl({
  displayName = '自习室同学',
  skinId = 'default',
  titleId = '',
  mottoMode = 'preset',
  mottoId = 'steady',
  customMotto = '',
  mottoText = '',
  todayEffectiveSec = 0,
  todayAnswered = 0,
  conqueredWrongs = 0,
  currentStreak = 0,
  rank = null,
  isCrown = false,
  dateKey = getLocalDateKey()
} = {}) {
  const W = 1080;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const skin = getSkinMeta(skinId);
  const title = getTitleMeta(titleId);
  const resolvedMotto = resolveCosmeticsMotto({ mottoMode, mottoId, customMotto });
  const motto = String(mottoText || '').trim() || resolvedMotto.mottoText || '稳扎稳打，今天多攻克一章';
  const isDark = skin.tone === 'dark';

  const bgMain = skin.swatches[0] || '#f7f8fc';
  const bgCard = skin.swatches[1] || '#ffffff';
  const accent = skin.swatches[2] || '#514ed6';
  const ink = isDark ? '#f5f2eb' : '#1b2240';
  const muted = isDark ? 'rgba(245,242,235,0.72)' : 'rgba(27,34,64,0.68)';

  // Base fill
  ctx.fillStyle = bgMain;
  ctx.fillRect(0, 0, W, H);

  // Subtle artwork header backdrop if skin has curated artwork
  const artImg = await loadImageSafe(skin.cardArt);
  if (artImg) {
    ctx.save();
    ctx.globalAlpha = isDark ? 0.55 : 0.48;
    const scale = Math.max(W / artImg.width, 320 / artImg.height);
    const dw = artImg.width * scale;
    const dh = artImg.height * scale;
    ctx.drawImage(artImg, (W - dw) / 2, 0, dw, dh);
    ctx.restore();

    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, isDark ? 'rgba(12,14,22,0.38)' : 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.75, bgMain);
    grad.addColorStop(1, bgMain);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 380);
  }

  // Outer editorial frame
  ctx.save();
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 28);
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(27,34,64,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Top meta bar
  ctx.fillStyle = accent;
  ctx.font = '700 22px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('期末自习室 · 真实有效学习战报', 72, 92);

  ctx.fillStyle = muted;
  ctx.font = '500 20px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  const dateLabel = `${dateKey} · ${skin.name}`;
  const dw = ctx.measureText(dateLabel).width;
  ctx.fillText(dateLabel, W - 72 - dw, 92);

  // Title pill
  let nameY = 172;
  if (title || isCrown) {
    const pillText = isCrown ? '👑 今日全站自习灯塔' : `${title.icon} ${title.name}`;
    ctx.font = '700 20px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    const tw = ctx.measureText(pillText).width + 36;
    drawRoundedRect(ctx, 72, 122, tw, 40, 20);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillText(pillText, 90, 149);
    nameY = 224;
  }

  // Student display name
  ctx.fillStyle = ink;
  ctx.font = '700 46px "Noto Serif SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(displayName, 72, nameY, W - 144);

  // Motto
  ctx.fillStyle = muted;
  ctx.font = '400 23px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`“${motto}”`, 72, nameY + 46, W - 144);

  // 4 KPI Metric Cards
  const kpis = [
    { label: '今日有效专注', val: formatDurationCompact(todayEffectiveSec || 0) },
    { label: '今日有效作答', val: `${todayAnswered || 0} 题` },
    { label: '累计攻克错题', val: `${conqueredWrongs || 0} 道` },
    { label: rank ? `全站今日排名` : '连续打卡', val: rank ? `第 ${rank} 名` : `${currentStreak || 0} 天` }
  ];

  const cardY = 340;
  const cardW = 216;
  const cardH = 152;
  const gap = 24;
  kpis.forEach((k, i) => {
    const cx = 72 + i * (cardW + gap);
    drawRoundedRect(ctx, cx, cardY, cardW, cardH, 20);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : bgCard;
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(27,34,64,0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.font = '500 18px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(k.label, cx + 22, cardY + 44);

    ctx.fillStyle = i === 0 ? accent : ink;
    ctx.font = '700 34px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(k.val, cx + 22, cardY + 108, cardW - 44);
  });

  // Footer
  ctx.fillStyle = muted;
  ctx.font = '500 18px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('20268686.xyz · 离线可用 · 防挂机真实专注计时', 72, H - 66);

  const badgeRight = `连续自律 ${currentStreak || 0} 天`;
  const bw = ctx.measureText(badgeRight).width;
  ctx.fillStyle = accent;
  ctx.fillText(badgeRight, W - 72 - bw, H - 66);

  try {
    return canvas.toDataURL('image/png');
  } catch {
    // Fallback without external art image if browser enforces strict canvas taint on file://
    ctx.fillStyle = bgMain;
    ctx.fillRect(0, 0, W, H);
    return canvas.toDataURL('image/png');
  }
}
