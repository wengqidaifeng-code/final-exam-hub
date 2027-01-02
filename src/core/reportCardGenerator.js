/**
 * Pure Client-Side Study Report Card Poster Generator (Mechanism 6).
 *
 * Renders a crisp 2x Retina PNG shareable poster styled dynamically after the student's
 * equipped skin's bespoke art direction, equipped title, skin×title resonance seal,
 * verified study duration, conquered wrongs & streak.
 *
 * Safe against canvas CORS taint: if the artwork image taints the canvas, automatically
 * re-renders the full poster cleanly without the external image (never outputs a blank image).
 */
import { getSkinMeta, getTitleMeta, getActiveResonance, resolveCosmeticsMotto } from './skinsAndTitles.js';
import { getColorMode } from './storage/subjectStore.js';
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

function drawSkinPosterOrnaments(ctx, { W, H, skinId, accent, isDark, resonance }) {
  ctx.save();
  if (skinId === 'oscilloscope') {
    // Subtle CRT graticule grid + corner calibration ticks
    ctx.strokeStyle = 'rgba(50, 201, 141, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 64; x < W - 64; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 48);
      ctx.lineTo(x, H - 48);
      ctx.stroke();
    }
    for (let y = 48; y < H - 48; y += 48) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(W - 48, y);
      ctx.stroke();
    }
    // Corner brackets
    ctx.strokeStyle = 'rgba(50, 201, 141, 0.65)';
    ctx.lineWidth = 2.5;
    const L = 22;
    const corners = [
      [34, 34, 1, 1],
      [W - 34, 34, -1, 1],
      [34, H - 34, 1, -1],
      [W - 34, H - 34, -1, -1]
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * L);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * L, cy);
      ctx.stroke();
    }
  } else if (skinId === 'gauss-blueprint') {
    // Drafting blueprint grid
    ctx.strokeStyle = 'rgba(28, 83, 173, 0.075)';
    ctx.lineWidth = 1;
    for (let x = 48; x < W - 48; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, H - 40);
      ctx.stroke();
    }
    for (let y = 40; y < H - 40; y += 36) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(W - 40, y);
      ctx.stroke();
    }
  } else if (skinId === 'gilded-library') {
    // Double antique brass editorial border
    drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 22);
    ctx.strokeStyle = 'rgba(204, 169, 110, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (skinId === 'aurora-observatory') {
    // Dual aurora ambient glows
    const g1 = ctx.createRadialGradient(220, 40, 20, 220, 40, 380);
    g1.addColorStop(0, 'rgba(99, 213, 245, 0.22)');
    g1.addColorStop(1, 'rgba(99, 213, 245, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, 380);

    const g2 = ctx.createRadialGradient(W - 220, 60, 20, W - 220, 60, 360);
    g2.addColorStop(0, 'rgba(168, 139, 250, 0.22)');
    g2.addColorStop(1, 'rgba(168, 139, 250, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, 380);
  } else if (skinId === 'warm-lamp-study') {
    const g = ctx.createRadialGradient(W / 2, -20, 20, W / 2, -20, 460);
    g.addColorStop(0, 'rgba(240, 192, 114, 0.28)');
    g.addColorStop(1, 'rgba(240, 192, 114, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 360);
  } else if (skinId === 'song-celadon') {
    // Classical Ru-ware celadon top hairline + vermilion square chop seal
    ctx.strokeStyle = 'rgba(45, 111, 101, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 110);
    ctx.lineTo(W - 72, 110);
    ctx.stroke();

    const sealText = resonance?.sealText || '自习';
    const sx = W - 122;
    const sy = 132;
    drawRoundedRect(ctx, sx, sy, 50, 50, 6);
    ctx.fillStyle = 'rgba(179, 58, 49, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(179, 58, 49, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#a32e25';
    ctx.font = '700 18px "Noto Serif SC", "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.fillText(sealText.slice(0, 2), sx + 25, sy + 32);
    ctx.textAlign = 'left';
  } else if (skinId === 'chalkboard-hall') {
    ctx.setLineDash([8, 6]);
    drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 18);
    ctx.strokeStyle = 'rgba(241, 245, 239, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (skinId === 'amber-terminal') {
    ctx.fillStyle = 'rgba(245, 166, 35, 0.045)';
    for (let y = 36; y < H - 36; y += 6) {
      ctx.fillRect(36, y, W - 72, 1.5);
    }
  } else if (skinId === 'dunhuang-star') {
    const g = ctx.createLinearGradient(72, 110, W - 72, 110);
    g.addColorStop(0, 'rgba(88, 184, 166, 0.7)');
    g.addColorStop(0.5, 'rgba(230, 178, 92, 0.85)');
    g.addColorStop(1, 'rgba(217, 100, 82, 0.7)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(72, 110);
    ctx.lineTo(W - 72, 110);
    ctx.stroke();
  } else if (skinId === 'swiss-bauhaus') {
    ctx.fillStyle = '#d63b2f';
    ctx.fillRect(32, 32, 16, H - 64);
    ctx.fillStyle = '#1c4a9c';
    ctx.fillRect(W - 48, 32, 16, 120);
  }

  // Outer editorial frame
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, skinId === 'swiss-bauhaus' ? 6 : 28);
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(27,34,64,0.13)';
  if (skinId === 'gilded-library') ctx.strokeStyle = 'rgba(204, 169, 110, 0.42)';
  if (skinId === 'oscilloscope') ctx.strokeStyle = 'rgba(50, 201, 141, 0.3)';
  if (skinId === 'gauss-blueprint') ctx.strokeStyle = 'rgba(28, 83, 173, 0.28)';
  if (skinId === 'amber-terminal') ctx.strokeStyle = 'rgba(245, 166, 35, 0.45)';
  if (skinId === 'dunhuang-star') ctx.strokeStyle = 'rgba(230, 178, 92, 0.42)';
  if (skinId === 'swiss-bauhaus') ctx.strokeStyle = '#141414';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export async function generateStudyReportCardDataUrl({
  displayName = '自习室同学',
  skinId = 'default',
  titleId = '',
  forgedTitleText = '',
  seasonStamp = '',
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
  hideRank = false,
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
  const resonance = getActiveResonance(skin.id, title?.id || '');
  const resolvedMotto = resolveCosmeticsMotto({ mottoMode, mottoId, customMotto });
  const motto = String(mottoText || '').trim() || resolvedMotto.mottoText || '稳扎稳打，今天多攻克一章';
  const baseMode = skin.id === 'default' ? getColorMode() : skin.tone;
  const isDark = baseMode === 'dark';

  const bgMain =
    skin.id === 'default'
      ? baseMode === 'dark'
        ? '#141726'
        : baseMode === 'warm'
          ? '#f7f4ec'
          : '#f7f8fc'
      : skin.swatches[0] || '#f7f8fc';
  const bgCard =
    skin.id === 'default'
      ? baseMode === 'dark'
        ? '#1d2136'
        : '#ffffff'
      : skin.swatches[1] || '#ffffff';
  const accent = skin.id === 'default' && isDark ? '#8b87ff' : skin.swatches[2] || '#514ed6';
  const ink = isDark ? '#f5f2eb' : '#1b2240';
  const muted = isDark ? 'rgba(245,242,235,0.72)' : 'rgba(27,34,64,0.68)';
  const isSerifSkin =
    skin.id === 'gilded-library' ||
    skin.id === 'song-celadon' ||
    skin.id === 'warm-lamp-study' ||
    skin.id === 'dunhuang-star';
  const isMonoSkin = skin.id === 'oscilloscope' || skin.id === 'gauss-blueprint' || skin.id === 'amber-terminal';

  const artImg = await loadImageSafe(skin.cardArt);

  function paintPoster(img) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = bgMain;
    ctx.fillRect(0, 0, W, H);

    // Subtle artwork header backdrop if skin has curated artwork
    if (img) {
      ctx.save();
      ctx.globalAlpha = isDark ? 0.52 : 0.45;
      const scale = Math.max(W / img.width, 320 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (W - dw) / 2, 0, dw, dh);
      ctx.restore();

      const grad = ctx.createLinearGradient(0, 0, 0, 360);
      grad.addColorStop(0, isDark ? 'rgba(12,14,22,0.38)' : 'rgba(255,255,255,0.22)');
      grad.addColorStop(0.75, bgMain);
      grad.addColorStop(1, bgMain);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 380);
    }

    drawSkinPosterOrnaments(ctx, { W, H, skinId: skin.id, accent, isDark, resonance });

    // Top meta bar
    const headerBrand =
      skin.id === 'oscilloscope'
        ? 'CH1 // 期末自习室 · 真实有效学习校准记录'
        : skin.id === 'amber-terminal'
          ? 'SYS> FINAL_EXAM_HUB // 1983 有效学习日志'
          : skin.id === 'gauss-blueprint'
            ? 'FIG.01 · 期末自习室 · 数理手稿学习战报'
            : skin.id === 'swiss-bauhaus'
              ? 'NO.01 / 期末自习室 · 秩序学习战报'
              : '期末自习室 · 真实有效学习战报';
    ctx.fillStyle = accent;
    ctx.font = isMonoSkin
      ? '700 20px Consolas, "Cascadia Mono", "PingFang SC", monospace'
      : '700 22px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(headerBrand, 72, 92);

    ctx.fillStyle = muted;
    ctx.font = '500 20px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    const dateLabel = `${dateKey} · ${skin.name}`;
    const dw = ctx.measureText(dateLabel).width;
    ctx.fillText(dateLabel, W - 72 - dw, 92);

    // Title & Crown & Resonance Pills (never erase equipped title when isCrown!)
    let nameY = 176;
    const pills = [];
    if (forgedTitleText) {
      pills.push({ text: `✦ ${forgedTitleText}`, primary: true });
    } else if (title) {
      pills.push({ text: `${title.icon} ${title.name}`, primary: true });
    }
    if (isCrown && title?.id !== 'beacon_crown') {
      pills.push({ text: '👑 今日全站灯塔', primary: !title && !forgedTitleText });
    }
    if (resonance) {
      pills.push({ text: `✦ 共鸣 · ${resonance.label}`, primary: false });
    }
    if (seasonStamp) {
      pills.push({ text: `🔖 ${seasonStamp}`, primary: false });
    }
    if (pills.length) {
      let px = 72;
      ctx.font = '700 19px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      for (const p of pills) {
        const tw = ctx.measureText(p.text).width + 32;
        if (px + tw > W - 140) break;
        drawRoundedRect(ctx, px, 124, tw, 38, skin.id === 'song-celadon' ? 6 : 19);
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.86)';
        ctx.fill();
        ctx.strokeStyle = p.primary ? accent : isDark ? 'rgba(255,255,255,0.28)' : 'rgba(27,34,64,0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = p.primary ? accent : ink;
        ctx.fillText(p.text, px + 16, 150);
        px += tw + 10;
      }
      nameY = 226;
    }

    // Student display name
    ctx.fillStyle = ink;
    ctx.font = isSerifSkin
      ? '700 46px "Noto Serif SC", "Songti SC", "PingFang SC", serif'
      : '700 46px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(displayName, 72, nameY, W - 210);

    // Motto
    ctx.fillStyle = muted;
    ctx.font = isSerifSkin
      ? '400 23px "Noto Serif SC", "PingFang SC", serif'
      : '400 23px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`“${motto}”`, 72, nameY + 46, W - 144);

    // 4 KPI Metric Cards
    const showRank = Boolean(rank && !hideRank);
    const kpis = [
      { label: '今日有效专注', val: formatDurationCompact(todayEffectiveSec || 0) },
      { label: '今日有效作答', val: `${todayAnswered || 0} 题` },
      { label: '累计攻克错题', val: `${conqueredWrongs || 0} 道` },
      { label: showRank ? '全站今日排名' : '连续自律打卡', val: showRank ? `第 ${rank} 名` : `${currentStreak || 0} 天` }
    ];

    const cardY = 342;
    const cardW = 216;
    const cardH = 152;
    const gap = 24;
    const cardRadius = isMonoSkin ? 10 : 20;
    kpis.forEach((k, i) => {
      const cx = 72 + i * (cardW + gap);
      drawRoundedRect(ctx, cx, cardY, cardW, cardH, cardRadius);
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.065)' : bgCard;
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(27,34,64,0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = muted;
      ctx.font = '500 18px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(k.label, cx + 22, cardY + 44);

      ctx.fillStyle = i === 0 ? accent : ink;
      ctx.font = isMonoSkin
        ? '700 32px Consolas, "Cascadia Mono", "PingFang SC", monospace'
        : '700 34px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(k.val, cx + 22, cardY + 108, cardW - 44);
    });

    // Footer
    ctx.fillStyle = muted;
    ctx.font = '500 18px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('20268686.xyz · 离线可用 · 防挂机真实专注计时', 72, H - 66);

    const badgeRight = resonance
      ? `${resonance.sealText} · 连续自律 ${currentStreak || 0} 天`
      : `连续自律 ${currentStreak || 0} 天`;
    const bw = ctx.measureText(badgeRight).width;
    ctx.fillStyle = accent;
    ctx.fillText(badgeRight, W - 72 - bw, H - 66);
  }

  paintPoster(artImg);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    // Re-render complete poster WITHOUT external artwork if browser enforces canvas taint on file://
    paintPoster(null);
    return canvas.toDataURL('image/png');
  }
}
