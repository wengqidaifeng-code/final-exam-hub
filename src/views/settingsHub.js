/**
 * Unified Settings, Theme, Cross-Device Sync, Offline Cache & Storage Health View.
 */
import { esc } from '../core/escape.js';
import { isNativeClient } from '../core/nativeApp.js';
import { checkClientUpdate } from '../core/nativeUpdates.js';
import { COLLEGES, SUBJECTS } from '../subjects/registry.js';
import {
  loadUserProfile,
  hasUserProfile,
  formatProfileFull,
  getScopedSubjectsForCollege
} from '../core/userProfile.js';
import { getColorMode, setColorMode, getExamDate, setExamDate, daysUntil, buildTransferBundle } from '../core/storage.js';
import { getActiveRenderedSkin, getSkinMeta } from '../core/skinsAndTitles.js';
import { loadSyncConfig } from '../core/cloudSync.js';
import { reconcileExamDateAcrossSavedPlans } from '../core/studyPlanner.js';
import { getStorageHealth } from '../core/dataMigration.js';
import { formatExamCountdown } from '../core/dateUtils.js';
import { precacheAllResources, getOfflineCacheStatus } from '../core/offlineCache.js';
import { detectDomainMode, NEW_DOMAIN_URL, LEGACY_DOMAIN_URL } from '../core/domainNotice.js';
import { getPwaInstallState } from '../core/pwaInstall.js';
import { getLatestAnnouncement, hasUnreadAnnouncement } from '../core/announcements.js';
import {
  loadScratchpadPrefs,
  saveScratchpadPrefs,
  getScratchpadStorageStats,
  clearAllScratchpadNotes
} from '../core/scratchpadStore.js';

export function renderSettingsHubView(
  root,
  {
    college = null,
    profile = loadUserProfile(),
    onOpenIdentity,
    onApplyThemeMode,
    onOpenWardrobe,
    onOpenBeacon,
    onOpenSync,
    onOpenDomainNotice,
    onOpenPwaInstall,
    onOpenAnnouncements,
    onOpenNativeTools,
    onOpenAudioRecite,
    onNotify
  }
) {
  const visibleColleges = college ? [college] : COLLEGES;
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : SUBJECTS;
  function draw() {
    const mode = getColorMode();
    const activeSkinId = getActiveRenderedSkin();
    const isCustomSkin = activeSkinId && activeSkinId !== 'default';
    const activeSkinMeta = isCustomSkin ? getSkinMeta(activeSkinId) : null;
    const health = getStorageHealth();
    const hasId = hasUserProfile(profile);

    root.innerHTML = `
      <section class="bookTop">
        <div>
          <span class="pill gold">本地离线优先 · 无强制账号 · 向下兼容旧版备份</span>
          <h1>设置、数据同步与离线资源</h1>
          <p>管理学生身份（年级/专业）、外观主题、各科考试日期、跨设备进度码同步、PWA 离线包与本地存储健康度。</p>
        </div>
      </section>

      <section>
        <div class="between" style="flex-wrap:wrap;gap:10px">
          <div>
            <h2 style="margin:0 0 4px">🎓 我的学生身份（年级 · 学院 · 专业）</h2>
            <p class="muted" style="margin:0">${
              hasId
                ? `当前身份：<b>${esc(formatProfileFull(profile))}</b>（自动匹配 ${scopedSubjects.length} 门课程）`
                : '尚未设置学生身份。选择你的年级与专业后，系统会自动过滤无关专业课程并生成专属每日学习计划。'
            }</p>
          </div>
          <button type="button" class="primary" id="btnSettingsIdentity">${hasId ? '修改年级 / 专业' : '🎓 立即选择身份'}</button>
        </div>
      </section>

      <div class="grid">
        <section>
          <h2>🎨 外观主题与馆藏限定皮肤</h2>
          <p class="muted">${
            isCustomSkin
              ? `当前正在穿戴馆藏限定皮肤 <b>「${esc(activeSkinMeta.name)}」</b>（点击下方基础配色将切换回默认皮肤）。`
              : '基础护眼三色模式自动保存；完成真实学习里程碑还能解锁 10 套馆藏精装皮肤与可进化荣誉称号。'
          }</p>
          <div class="row" style="margin-bottom:10px">
            <button type="button" class="${!isCustomSkin && mode === 'light' ? 'primary' : ''}" data-set-theme="light">☀️ 亮色清爽</button>
            <button type="button" class="${!isCustomSkin && mode === 'warm' ? 'primary' : ''}" data-set-theme="warm">📜 暖纸护眼</button>
            <button type="button" class="${!isCustomSkin && mode === 'dark' ? 'primary' : ''}" data-set-theme="dark">🌙 夜间深色</button>
          </div>
          <div class="row">
            <button type="button" class="miniBtn primary" id="btnSettingsOpenWardrobe">🎨 打开 10 套馆藏皮肤与称号衣柜 →</button>
            <button type="button" class="miniBtn" id="btnSettingsOpenBeacon">🪪 设置灯塔榜昵称与宣言</button>
          </div>
        </section>

        <section>
          <h2>↻ 跨设备同步与备份</h2>
          ${(() => {
            const syncCfg = loadSyncConfig();
            return syncCfg.enabled && syncCfg.passphrase
              ? `<p class="muted"><span class="syncStatusPill" style="margin-right:6px">● 云端自动同步中</span>口令 <code>${esc(
                  syncCfg.passphrase
                )}</code> · 同时支持 6 位短码/扫码快传与离线进度码/JSON 兜底。</p>`
              : `<p class="muted">支持 <b>云端口令自动同步</b>（端到端加密）、<b>6 位短码/扫码快传</b>，以及离线进度码（<code>FEZ.</code>）与 JSON 备份。</p>`;
          })()}
          <div class="row">
            <button type="button" class="primary" id="btnHubOpenSync">打开跨设备同步面板</button>
            <button type="button" id="btnHubExportAll">导出全站完整 JSON 备份</button>
          </div>
        </section>
      </div>

      <section>
        <h2>📅 ${college ? `${esc(college.name)} · 考试日期设置` : '各科目考试日期统一设置（按学院分类）'}</h2>
        ${visibleColleges.map((col) => {
          const list = scopedSubjects.filter((s) => s.collegeId === col.id);
          if (!list.length) return '';
          return `
            <div class="dashCollegeGroup">
              <div class="dashCollegeTitle">
                <span class="courseCollegePill" style="--col-bg:${col.theme.brandSoft};--col-fg:${col.theme.brandDark};--col-bd:${col.theme.brandBorder}">${esc(col.badge)}</span>
                <strong>${esc(col.name)}</strong>
                <span class="courseGradePill">大二上</span>
              </div>
              <div class="grid">
                ${list
                  .map((s) => {
                    const d = getExamDate(s.id);
                    const left = daysUntil(d);
                    return `<div class="between" style="padding:10px 12px;border:1px solid var(--line);border-radius:12px">
                      <div>
                        <div class="row" style="gap:6px">
                          <b>${esc(s.name)}</b>
                          ${
                            s.majorLabel
                              ? `<span class="courseMajorPill ${s.majorId === 'general' ? 'isGeneral' : ''}">${esc(
                                  s.majorLabel
                                )}</span>`
                              : ''
                          }
                        </div>
                        <div><small class="muted">${esc(formatExamCountdown(left))}</small></div>
                      </div>
                      <input type="date" data-set-exam="${esc(s.id)}" value="${esc(d)}" style="width:160px">
                    </div>`;
                  })
                  .join('')}
              </div>
            </div>
          `;
        }).join('')}
      </section>

      <div class="grid">
        <section>
          <h2>📥 PWA 全站离线资源包</h2>
          <p class="muted">提前缓存全部 ${SUBJECTS.length} 科 JSON 题库、互动复习手册与高清题图，图书馆/断网环境下无忧刷题。</p>
          <div class="row">
            <button type="button" class="primary" id="btnSettingsPrecache">一键缓存全站离线包</button>
            <small id="settingsOfflineHint">检测中…</small>
          </div>
        </section>

        <section>
          <h2>💾 本地存储与答题纸草稿管理</h2>
          <p class="muted">已用约 <b>${health.usedKB} KB</b> / ${health.softLimitKB} KB（${health.pct}%）${
            health.nearLimit ? ' · <span style="color:var(--bad)">接近上限，建议导出备份</span>' : ' · 空间充裕'
          }</p>
          <div class="bar"><div style="width:${health.pct}%"></div></div>
          <small class="muted">学习事件采用自动滚动归档 + 按日增量汇总缓存，确保长期使用不卡顿。</small>
          <hr>
          <div class="between" style="flex-wrap:wrap;gap:8px">
            <div>
              <b style="font-size:14.5px">✍️ 自由答题纸（本机独立存储）</b>
              <div><small class="muted" id="settingsScratchStats">正在校验本机草稿数量…</small></div>
            </div>
            <div class="row" style="gap:8px">
              <select id="selSettingsScratchMode" aria-label="答题纸默认展开策略" style="width:auto;min-height:36px;padding:4px 10px;font-size:13.5px">
                <option value="auto" ${loadScratchpadPrefs().mode === 'auto' ? 'selected' : ''}>大题自动展开</option>
                <option value="open" ${loadScratchpadPrefs().mode === 'open' ? 'selected' : ''}>始终展开</option>
                <option value="closed" ${loadScratchpadPrefs().mode === 'closed' ? 'selected' : ''}>仅手动打开</option>
              </select>
              <button type="button" class="miniBtn" id="btnSettingsClearScratch">清空本机草稿</button>
            </div>
          </div>
        </section>
      </div>

      <div class="grid">
        <section>
          <h2>⬇️ 下载原生客户端（Windows / macOS / Android）</h2>
          ${isNativeClient() ? `<p>当前版本 ${esc(getLatestAnnouncement().version)} · 启动时自动检查，确认后安装。</p>
            <button class="primary" type="button" id="btnClientUpdate">检查更新</button>
            <p class="muted" role="status" id="clientUpdateStatus"></p>` : ''}
          <p class="muted">${(() => {
            const pwa = getPwaInstallState();
            if (pwa.standalone) {
              return '✅ 当前已作为独立应用运行，享受无浏览器边框的沉浸刷题与离线缓存；也可下载其他设备的安装包。';
            }
            return '告别浏览器快捷方式！直接从本站高速下载 Windows (.exe)、macOS (.dmg) 与 Android (.apk) 独立安装包，与网页版云同步口令互通。';
          })()}</p>
          <div class="row">
            <button type="button" class="primary" id="btnSettingsInstallPwa">⬇️ 打开客户端下载中心</button>
            <button type="button" class="miniBtn" id="btnSettingsNativeTools">🎛️ 增强工具箱</button>
            <button type="button" class="miniBtn" id="btnSettingsAudioRecite">🎧 听背模式</button>
          </div>
        </section>

        <section>
          <h2>📢 版本更新公告与历史日志</h2>
          <p class="muted">${(() => {
            const latest = getLatestAnnouncement();
            const unread = hasUnreadAnnouncement();
            return latest
              ? `当前版本 <b>${esc(latest.version)}</b>（${esc(latest.date)}）${unread ? ' · <span style="color:var(--brand);font-weight:600">有新公告未读</span>' : ''}：${esc(latest.title)}`
              : '查看每次版本更新说明与可操作的新功能快捷入口。';
          })()}</p>
          <div class="row">
            <button type="button" class="primary" id="btnSettingsAnnouncements">查看更新公告与操作</button>
          </div>
        </section>
      </div>

      <section>
        <div class="between" style="flex-wrap:wrap;gap:10px">
          <div>
            <h2 style="margin:0 0 4px">📢 域名升级公告与旧站记录迁移</h2>
            <small class="muted">${(() => {
              const dm = detectDomainMode();
              if (dm === 'legacy') {
                return `当前正在访问旧地址（保留过渡），新主域名为 ${esc(NEW_DOMAIN_URL)}。可随时一键把旧站刷题进度与学习群迁移至新域名。`;
              }
              if (dm === 'new') {
                return `当前正在访问新主域名 ${esc(NEW_DOMAIN_URL)}；原旧地址 ${esc(LEGACY_DOMAIN_URL)} 仍保留可用，方便随时迁回旧记录。`;
              }
              return `主域名：${esc(NEW_DOMAIN_URL)} · 旧过渡地址：${esc(LEGACY_DOMAIN_URL)}（双站并行，随时可查看迁移公告与转发文案）。`;
            })()}</small>
          </div>
          <button type="button" class="miniBtn primary" id="btnSettingsDomainNotice">查看公告 / 迁移旧记录</button>
        </div>
      </section>

      <section>
        <div class="between" style="flex-wrap:wrap;gap:10px">
          <div>
            <h2 style="margin:0 0 4px">🛡️ 管理员审查后台</h2>
            <small class="muted">供站点管理员凭口令进入，查看实时在线人数、审核百科投稿、管理评论与处理刷题勘误。</small>
          </div>
          <a href="#/admin" class="miniBtn" style="text-decoration:none">进入管理员后台 →</a>
        </div>
      </section>
    `;

    root.querySelector('#btnSettingsIdentity')?.addEventListener('click', () => onOpenIdentity?.());
    root.querySelector('#btnClientUpdate')?.addEventListener('click', () => checkClientUpdate(true));
    root.querySelector('#btnSettingsInstallPwa')?.addEventListener('click', () => onOpenPwaInstall?.());
    root.querySelector('#btnSettingsNativeTools')?.addEventListener('click', () => onOpenNativeTools?.());
    root.querySelector('#btnSettingsAudioRecite')?.addEventListener('click', () => onOpenAudioRecite?.());
    root.querySelector('#btnSettingsAnnouncements')?.addEventListener('click', () => onOpenAnnouncements?.());
    root.querySelector('#btnSettingsDomainNotice')?.addEventListener('click', () => onOpenDomainNotice?.());
    root.querySelector('#btnSettingsOpenWardrobe')?.addEventListener('click', () => onOpenWardrobe?.());
    root.querySelector('#btnSettingsOpenBeacon')?.addEventListener('click', () => onOpenBeacon?.());
    root.querySelectorAll('[data-set-theme]').forEach((b) => {
      b.addEventListener('click', () => {
        const next = setColorMode(b.dataset.setTheme);
        onApplyThemeMode?.(next);
        onNotify?.('主题已切换');
        draw();
      });
    });

    root.querySelector('#btnHubOpenSync')?.addEventListener('click', () => onOpenSync?.(null));
    root.querySelector('#btnHubExportAll')?.addEventListener('click', () => {
      const bundle = buildTransferBundle(null);
      const name = `final-exam-hub-v3-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
      onNotify?.(`已导出全站备份 ${name}`);
    });

    root.querySelectorAll('[data-set-exam]').forEach((inp) => {
      inp.addEventListener('change', () => {
        setExamDate(inp.dataset.setExam, inp.value);
        reconcileExamDateAcrossSavedPlans(inp.dataset.setExam);
        onNotify?.(inp.value ? `已设定考试日期：${inp.value}` : '已清除考试日期');
        draw();
      });
    });

    const spStatsEl = root.querySelector('#settingsScratchStats');
    getScratchpadStorageStats().then(({ count, totalStrokes }) => {
      if (!spStatsEl) return;
      spStatsEl.textContent = count
        ? `当前本机已保存 ${count} 页手写草稿（共 ${totalStrokes} 笔 · 不占 5MB 刷题存储额度，不随云同步）`
        : '当前本机暂无已保存的手写草稿（草稿仅存本机，不随云同步）';
    });

    root.querySelector('#selSettingsScratchMode')?.addEventListener('change', (ev) => {
      saveScratchpadPrefs({ mode: ev.target.value });
      onNotify?.('已更新自由答题纸默认展开策略');
    });

    root.querySelector('#btnSettingsClearScratch')?.addEventListener('click', async () => {
      if (!confirm('确定清空本机所有科目的自由答题纸手写草稿吗？此操作不可撤销（不影响做题进度与错题记录）。')) {
        return;
      }
      await clearAllScratchpadNotes();
      onNotify?.('已清空本机全部手写草稿纸');
      draw();
    });

    const offEl = root.querySelector('#settingsOfflineHint');
    getOfflineCacheStatus().then(({ supported, count, syncedAt }) => {
      if (!offEl) return;
      const timeTag = syncedAt
        ? `（上次同步 ${new Date(syncedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}）`
        : '';
      offEl.textContent = !supported
        ? '当前浏览器不支持离线缓存'
        : count > 10
          ? `✓ 已缓存 ${count} 项资源${timeTag}`
          : `已缓存 ${count} 项基础壳层${timeTag}`;
    });

    root.querySelector('#btnSettingsPrecache')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      try {
        const res = await precacheAllResources(({ done, total }) => {
          if (offEl) offEl.textContent = `缓存中 ${done}/${total}…`;
        });
        if (offEl) offEl.textContent = `✓ 已缓存 ${res.cached}/${res.total} 项`;
        onNotify?.(`离线缓存完成（${res.cached} 项）`);
      } catch (err) {
        if (offEl) offEl.textContent = err.message || '缓存失败';
      } finally {
        btn.disabled = false;
      }
    });
  }

  draw();
}
