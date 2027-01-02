/**
 * Cloudflare Durable Object: RealtimeHub (WebSocket Hibernation API)
 *
 * Powers millisecond real-time push for:
 * 1. Private Study Groups (`group:<roomId>`):
 *    - Instant chat messages, mistake cards, mistake packs, images, reactions, pins, recalls
 *    - Live "xxx is typing..." indicators
 *    - Real-time Cloud Co-Study Focus Desk updates & report cards
 *    - Live Timed PK Room submissions & leaderboard updates
 *    - Real-time WebSocket online member presence
 * 2. Subject / Single-Question Discussions (`subject:<subjectId>`):
 *    - Instant push when a classmate posts a new comment/mnemonic on the current question
 *
 * Uses WebSocket Hibernation (`ctx.acceptWebSocket`) for near-zero idle cost.
 */

export class RealtimeHub {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  getPresenceSnapshot({ excludeWs = null } = {}) {
    const sockets = this.ctx.getWebSockets();
    const memberMap = new Map();
    let liveConnections = 0;
    for (const ws of sockets) {
      if (excludeWs && ws === excludeWs) continue;
      if (typeof ws.readyState === 'number' && (ws.readyState === 2 || ws.readyState === 3)) continue;
      liveConnections += 1;
      let att = null;
      try {
        att = ws.deserializeAttachment();
      } catch {
        att = null;
      }
      if (att?.memberId) {
        memberMap.set(att.memberId, {
          member_id: att.memberId,
          nickname: att.nickname || '匿名同学'
        });
      }
    }
    return {
      connections: liveConnections,
      online_member_ids: [...memberMap.keys()],
      online_members: [...memberMap.values()]
    };
  }

  broadcastJson(payload, { excludeWs = null, filterQuestionId = null } = {}) {
    const text = JSON.stringify(payload);
    const sockets = this.ctx.getWebSockets();
    let delivered = 0;
    for (const ws of sockets) {
      if (excludeWs && ws === excludeWs) continue;
      if (filterQuestionId !== null) {
        let att = null;
        try {
          att = ws.deserializeAttachment();
        } catch {
          att = null;
        }
        if (att?.questionId && att.questionId !== filterQuestionId) {
          continue;
        }
      }
      try {
        ws.send(text);
        delivered += 1;
      } catch {
        try {
          ws.close(1011, 'Send failed');
        } catch {
          // ignore
        }
      }
    }
    return delivered;
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Internal broadcast endpoint called by Worker REST handlers
    if (request.method === 'POST' && url.pathname === '/broadcast') {
      try {
        const body = await request.json();
        const event = body?.event;
        const filterQuestionId = body?.filterQuestionId != null ? String(body.filterQuestionId) : null;
        if (!event || typeof event !== 'object') {
          return new Response(JSON.stringify({ ok: false }), { status: 400 });
        }
        const delivered = this.broadcastJson(event, { filterQuestionId });
        return new Response(JSON.stringify({ ok: true, delivered }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } catch {
        return new Response(JSON.stringify({ ok: false }), { status: 400 });
      }
    }

    // WebSocket upgrade
    const upgradeHeader = request.headers.get('Upgrade') || '';
    if (upgradeHeader.toLowerCase() !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const channelType = url.searchParams.get('channel_type') || 'group';
    const memberId = url.searchParams.get('member_id') || '';
    const nickname = url.searchParams.get('nickname') || '';
    const role = url.searchParams.get('role') || 'member';
    const questionId = url.searchParams.get('question_id') || '';

    const tags = [channelType];
    if (memberId) tags.push(`m:${memberId}`);
    if (questionId) tags.push(`q:${questionId}`);

    this.ctx.acceptWebSocket(server, tags);
    server.serializeAttachment({
      channelType,
      memberId,
      nickname,
      role,
      questionId,
      connectedAt: Date.now()
    });

    const presence = this.getPresenceSnapshot();
    try {
      server.send(
        JSON.stringify({
          type: 'connected',
          channel_type: channelType,
          presence,
          server_time: Date.now()
        })
      );
    } catch {
      // ignore
    }

    if (channelType === 'group' && memberId) {
      this.broadcastJson(
        {
          type: 'group:presence',
          presence,
          server_time: Date.now()
        },
        { excludeWs: server }
      );
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, rawMessage) {
    let data = null;
    try {
      data = JSON.parse(typeof rawMessage === 'string' ? rawMessage : new TextDecoder().decode(rawMessage));
    } catch {
      return;
    }
    if (!data || typeof data !== 'object') return;

    if (data.type === 'ping') {
      try {
        ws.send(JSON.stringify({ type: 'pong', t: Date.now() }));
      } catch {
        // ignore
      }
      return;
    }

    let att = null;
    try {
      att = ws.deserializeAttachment();
    } catch {
      att = null;
    }

    if (data.type === 'typing' && att?.channelType === 'group' && att.memberId) {
      this.broadcastJson(
        {
          type: 'group:typing',
          member_id: att.memberId,
          nickname: att.nickname || '匿名同学',
          at: Date.now()
        },
        { excludeWs: ws }
      );
      return;
    }

    if (data.type === 'update_profile' && att?.channelType === 'group' && att.memberId) {
      const nextNick = String(data.nickname || '').trim().replace(/\s+/g, ' ').slice(0, 20);
      if (nextNick && nextNick !== att.nickname) {
        const nextAtt = { ...att, nickname: nextNick };
        try {
          ws.serializeAttachment(nextAtt);
        } catch {
          // ignore
        }
        const presence = this.getPresenceSnapshot();
        this.broadcastJson({
          type: 'group:presence',
          presence,
          server_time: Date.now()
        });
      }
    }
  }

  async webSocketClose(ws) {
    let att = null;
    try {
      att = ws.deserializeAttachment();
    } catch {
      att = null;
    }
    try {
      ws.close();
    } catch {
      // ignore
    }
    if (att?.channelType === 'group' && att.memberId) {
      const presence = this.getPresenceSnapshot({ excludeWs: ws });
      this.broadcastJson({
        type: 'group:presence',
        presence,
        server_time: Date.now()
      });
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}

/**
 * Helper for Worker REST handlers to broadcast an event to a Durable Object channel.
 * Silently no-ops if REALTIME_HUB binding is unavailable (e.g. local unit tests without DO).
 */
export async function broadcastToChannel(env, channelKey, event, { filterQuestionId = null } = {}) {
  if (!env?.REALTIME_HUB || !channelKey) return false;
  try {
    const id = env.REALTIME_HUB.idFromName(channelKey);
    const stub = env.REALTIME_HUB.get(id);
    const res = await stub.fetch('https://do.internal/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, filterQuestionId })
    });
    return res.ok;
  } catch {
    return false;
  }
}
