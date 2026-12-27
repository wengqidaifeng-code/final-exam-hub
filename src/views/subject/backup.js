import { esc } from '../../core/render.js';
import {
  loadSubjectDB,
  defaultSubjectDB,
  normalizeIncomingPayload,
  previewAndMergeBundle,
  commitMergedBundle
} from '../../core/storage.js';
import { precacheAllResources, getOfflineCacheStatus } from '../../core/offlineCache.js';

export function renderBackupView(ctx) {
  const { root, meta, Q, CHAPTERS, TYPES, byType, byCh, bar, getDb, setDb, save, stat, wrong, countDone, countMastered, view, onNotify, onOpenSync } = ctx;
  const db = getDb();
  const tries = Q.reduce((s, x) => s + stat(x).tries, 0);
  const errs = Q.reduce((s, x) => s + stat(x).errors, 0);
  const rate = tries ? `${(((tries - errs) * 100) / tries).toFixed(1)}%` : '—';

  view(`
    <div class="bookTop">
      <div>
        <small>本地持久化保存 · 支持跨设备进度码无冲突合并、旧版 JSON 导入与全站离线包缓存</small>
        <h1>${esc(meta.shortName)} · 统计与数据同步</h1>
        <p>累计作答 ${tries} 次 · 正确率 ${rate} · 题库进度 ${countDone(Q)} / ${Q.length} · 模考 ${
          db.history.length
        } 场</p>
      </div>
    </div>

    <section>
      <h2>跨设备合并进度（含收藏与避坑笔记）</h2>
      <p class="muted">无需注册登录。生成压缩进度码或 JSON 进度包，在手机/平板/电脑之间双向无冲突合并，重复导入不会多算。</p>
      <div class="row">
        <button type="button" class="primary" id="btnOpenTransfer">打开跨设备合并面板</button>
        <button type="button" id="btnExportSolo">导出本科 JSON 备份</button>
        <button type="button" class="bad" id="btnResetSubject">清空本科本地记录</button>
      </div>
      <label class="fileLabel" style="margin-top:14px">
        <span>快速导入本科备份（兼容旧版单文件 JSON）</span>
        <input type="file" id="soloImportInput" accept=".json,application/json">
      </label>
    </section>

    <section>
      <h2>离线刷题资源包（图书馆 / 地铁 / 断网无忧）</h2>
      <p class="muted">默认仅缓存访问过的页面；点击下方按钮可一次性缓存全站 4 科完整 JSON 题库及全部 58 张压缩 WebP 电路图（总计约 1.8 MB）。</p>
      <div class="row">
        <button type="button" class="primary" id="btnPrecacheAll">📥 一键缓存全站题库与电路图</button>
        <small id="offlineCacheHint">正在检测离线缓存状态…</small>
      </div>
    </section>

    <div class="grid">
      <section>
        <h2>分题型掌握情况</h2>
        ${TYPES.map((t) => {
          const a = byType(t);
          const d = countDone(a);
          const m = countMastered(a);
          return `<div style="margin:10px 0"><div class="between"><b>${esc(t)}</b><small>已练 ${d}/${
            a.length
          } · 掌握 ${m} · 待巩固 ${a.filter(wrong).length}</small></div>${bar(d, a.length)}</div>`;
        }).join('')}
      </section>
      <section>
        <h2>分章节掌握情况</h2>
        ${CHAPTERS.map((c) => {
          const a = byCh(c.ch);
          const d = countDone(a);
          const m = countMastered(a);
          return `<div style="margin:10px 0"><div class="between"><b>${esc(c.code)}</b><small>已练 ${d}/${
            a.length
          } · 掌握 ${m} · 待巩固 ${a.filter(wrong).length}</small></div>${bar(d, a.length)}</div>`;
        }).join('')}
      </section>
    </div>
  `);

  const hintEl = root.querySelector('#offlineCacheHint');
  getOfflineCacheStatus().then(({ supported, count }) => {
    if (!hintEl) return;
    hintEl.textContent = !supported
      ? '当前浏览器不支持离线缓存'
      : count > 10
        ? `✓ 当前已本地缓存 ${count} 个静态/题库/电路图资源`
        : `当前已缓存 ${count} 个基础文件，建议考前点击一键缓存`;
  });

  root.querySelector('#btnPrecacheAll')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const res = await precacheAllResources(({ done, total }) => {
        if (hintEl) hintEl.textContent = `正在离线缓存资源：${done} / ${total}…`;
      });
      if (hintEl) {
        hintEl.textContent = `✓ 离线缓存完成：成功 ${res.cached} / ${res.total} 项${res.failed ? `（失败 ${res.failed} 项）` : ''}`;
      }
      onNotify(`全站离线资源已就绪（共 ${res.cached} 项）`);
    } catch (err) {
      if (hintEl) hintEl.textContent = err.message || '离线缓存失败';
      onNotify(err.message || '离线缓存失败');
    } finally {
      btn.disabled = false;
    }
  });

  root.querySelector('#btnOpenTransfer')?.addEventListener('click', () => onOpenSync());
  root.querySelector('#btnExportSolo')?.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meta.id}-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
    onNotify(`已导出 ${meta.shortName} 本地进度备份`);
  });
  root.querySelector('#btnResetSubject')?.addEventListener('click', () => {
    if (confirm(`确认清空「${meta.name}」的全部刷题进度、错题本、收藏与模考成绩吗？建议先导出备份！`)) {
      setDb(defaultSubjectDB());
      save();
      renderBackupView(ctx);
      onNotify('已重置本科本地进度');
    }
  });
  root.querySelector('#soloImportInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const bundle = normalizeIncomingPayload(parsed, meta.id);
      const { changes, mergedMap, mergedV3, eventsChanged } = previewAndMergeBundle(bundle);
      if (!changes.some((c) => c.changed) && !eventsChanged) {
        onNotify('当前已是最新进度，无新增合并项');
        return;
      }
      const res = commitMergedBundle(bundle, mergedMap, mergedV3);
      if (!res.ok) {
        onNotify(`写入失败：${res.error || '存储空间不足'}`);
        return;
      }
      setDb(loadSubjectDB(meta.id));
      renderBackupView(ctx);
      onNotify('已合并导入备份！');
    } catch {
      onNotify('备份文件格式无效，未改动当前数据');
    }
  });
}
