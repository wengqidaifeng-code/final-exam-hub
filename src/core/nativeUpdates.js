import { getNativeRuntimeKind } from './nativeApp.js';

async function nativeCall(kind, method, args) {
  if (kind === 'tauri') {
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke(method === 'check' ? 'check_native_update' : 'install_native_update', args);
  }
  const { registerPlugin } = await import('@capacitor/core');
  androidPlugin ||= registerPlugin('ExamUpdater');
  return androidPlugin[method](args);
}

let androidPlugin;
let busy = false;

export async function runUpdate({
  kind, manual, call = nativeCall, confirmUpdate, notify
}) {
  if (kind === 'web' || busy) return;
  busy = true;
  let installing = false;
  try {
    const result = await call(kind, 'check', {});
    const version = result?.version;
    if (!version) {
      if (manual) notify('当前已是最新版。');
      return;
    }
    if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid version');
    if (!await confirmUpdate(version)) return;
    installing = true;
    notify('正在下载并校验更新，请保持应用打开…');
    const status = await call(kind, 'install', { version });
    if (kind === 'capacitor') {
      notify(status.permission
        ? '请允许此应用安装更新，返回后重新点「检查更新」。'
        : '请在系统安装界面确认更新。');
    }
  } catch (err) {
    if (manual || installing) {
      notify(String(err?.message || err).includes('SIGNER_MISMATCH')
        ? '安装包签名与当前版本不一致，已停止更新。请先备份学习记录，再联系发布者。'
        : installing ? '更新未完成，请检查网络、存储空间及安装权限后重试。'
          : '暂时无法检查更新，请检查网络或稍后重试。');
    }
  } finally {
    busy = false;
  }
}

function showMessage(message, confirm = false) {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'cleanDialog';
    dialog.setAttribute('aria-label', '客户端更新');
    dialog.innerHTML = `<form method="dialog" style="padding:24px;max-width:420px">
      <h2>客户端更新</h2><p></p><div class="row">
      ${confirm ? '<button class="miniBtn" value="later" autofocus>稍后再说</button>' : ''}
      <button class="primary" value="ok">${confirm ? '下载并安装' : '知道了'}</button>
      </div></form>`;
    dialog.querySelector('p').textContent = message;
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'ok');
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
  });
}

export function checkClientUpdate(manual = false) {
  const kind = getNativeRuntimeKind();
  const status = document.getElementById('clientUpdateStatus');
  const button = document.getElementById('btnClientUpdate');
  if (busy || kind === 'web') return;
  if (button) button.disabled = true;
  if (manual && status) status.textContent = '正在检查更新…';
  return runUpdate({
    kind, manual,
    confirmUpdate: (version) => showMessage(
      `发现客户端 v${version}。请先保存作答进度。${kind === 'tauri' ? '安装时会关闭或重启应用。' : '安装时需要在系统界面确认。'}`, true
    ),
    notify: (message) => {
      if (status?.isConnected) status.textContent = message;
      else if (!message.startsWith('正在')) showMessage(message);
    }
  }).finally(() => {
    if (button) button.disabled = false;
    if (status?.textContent === '正在检查更新…') status.textContent = '';
  });
}

export function startClientUpdates() {
  if (getNativeRuntimeKind() === 'web') return;
  let last = 0;
  const check = () => {
    if (document.hidden || !navigator.onLine || Date.now() - last < 6 * 3600000) return;
    last = Date.now();
    checkClientUpdate();
  };
  setTimeout(check, 4500);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
}
