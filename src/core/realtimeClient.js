/**
 * Reusable WebSocket Real-Time Client (backed by Cloudflare Durable Objects)
 *
 * Features:
 * - Automatic ws:// / wss:// URL resolution from cloudApi.getApiBase()
 * - 25s heartbeat ping to survive mobile NAT & proxy idle timeouts
 * - Exponential backoff reconnect (1s -> 2s -> 4s -> 8s -> 20s)
 * - Clean teardown on destroy() with zero dangling timers or sockets
 */
import { getApiBase } from './cloudApi.js';

export function buildRealtimeWsUrl(wsPath) {
  const base = getApiBase();
  if (!base) return '';
  const wsBase = base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  const suffix = String(wsPath || '').startsWith('/') ? wsPath : `/${wsPath}`;
  return `${wsBase}${suffix}`;
}

export function connectRealtimeSocket(
  wsPath,
  {
    onEvent = () => {},
    onStatusChange = () => {},
    heartbeatMs = 25_000,
    maxBackoffMs = 20_000
  } = {}
) {
  const proto = String(typeof window !== 'undefined' ? window.location?.protocol || '' : '');
  const isBrowserHttp =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof WebSocket !== 'undefined' &&
    /^(https?|tauri|capacitor):$/i.test(proto);

  if (!isBrowserHttp) {
    onStatusChange('unsupported');
    return {
      send: () => false,
      getStatus: () => 'unsupported',
      destroy: () => {}
    };
  }

  const url = buildRealtimeWsUrl(wsPath);
  if (!url) {
    onStatusChange('offline');
    return {
      send: () => false,
      getStatus: () => 'offline',
      destroy: () => {}
    };
  }

  let ws = null;
  let destroyed = false;
  let status = 'connecting';
  let attempt = 0;
  let pingTimer = null;
  let reconnectTimer = null;

  function setStatus(next) {
    if (status === next) return;
    status = next;
    try {
      onStatusChange(next);
    } catch {
      // ignore
    }
  }

  function clearTimers() {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function scheduleReconnect() {
    if (destroyed) return;
    clearTimers();
    const delay = Math.min(maxBackoffMs, 1000 * Math.pow(2, Math.min(attempt, 4)));
    attempt += 1;
    setStatus('reconnecting');
    reconnectTimer = setTimeout(() => {
      if (!destroyed) open();
    }, delay);
  }

  function open() {
    if (destroyed) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      scheduleReconnect();
      return;
    }
    clearTimers();
    setStatus(attempt === 0 ? 'connecting' : 'reconnecting');

    try {
      ws = new WebSocket(url);
    } catch {
      scheduleReconnect();
      return;
    }

    ws.addEventListener('open', () => {
      if (destroyed) {
        try {
          ws.close(1000, 'Destroyed');
        } catch {
          // ignore
        }
        return;
      }
      attempt = 0;
      setStatus('connected');
      pingTimer = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ type: 'ping', t: Date.now() }));
          } catch {
            // ignore
          }
        }
      }, heartbeatMs);
    });

    ws.addEventListener('message', (evt) => {
      if (destroyed) return;
      try {
        const parsed = JSON.parse(String(evt.data || '{}'));
        if (parsed?.type === 'pong') return;
        onEvent(parsed);
      } catch {
        // ignore non-JSON frames
      }
    });

    ws.addEventListener('close', () => {
      clearTimers();
      if (!destroyed) scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      try {
        ws?.close();
      } catch {
        // ignore
      }
    });
  }

  const onOnline = () => {
    if (!destroyed && status !== 'connected') {
      attempt = 0;
      open();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('online', onOnline);
  }

  open();

  return {
    send(payload) {
      if (!ws || ws.readyState !== WebSocket.OPEN) return false;
      try {
        ws.send(JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    },
    getStatus() {
      return status;
    },
    destroy() {
      destroyed = true;
      clearTimers();
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', onOnline);
      }
      try {
        ws?.close(1000, 'Client closed');
      } catch {
        // ignore
      }
      ws = null;
    }
  };
}
