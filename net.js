// ============================================================================
// 《鬼门关合成煎饼摊》Multiplayer & Global Leaderboard Client
// Uses same-origin Pages Functions proxy -> Cloudflare Worker (works directly in CN!)
// ============================================================================

const HOST_ORIGIN = (typeof window !== 'undefined' && window.location && window.location.hostname.endsWith('pages.dev'))
  ? window.location.origin
  : 'https://frio-ghost-pancake.pages.dev';

export const API_BASE = HOST_ORIGIN;
const WS_BASE = API_BASE.replace(/^https/, 'wss').replace(/^http/, 'ws');

const FUN_NAMES = [
  '孟婆头号弟子', '奈何桥煎饼侠', '凌晨三点卷饼鬼', '十殿香菜狂魔',
  '忘川摊主小王', '鬼门关金勺神', '双蛋不加葱大王', '判官御用厨神',
  '地府米其林三星', '熬夜摊饼战神', '桃木拍连击王', '黄泉路夜宵霸主',
];

function getOrCreatePlayerId() {
  let id = localStorage.getItem('gp_player_id');
  if (!id) {
    id = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    localStorage.setItem('gp_player_id', id);
  }
  return id;
}

function getOrCreateNickname() {
  let name = localStorage.getItem('gp_nickname');
  if (!name) {
    name = FUN_NAMES[Math.floor(Math.random() * FUN_NAMES.length)];
    localStorage.setItem('gp_nickname', name);
  }
  return name;
}

export const net = {
  playerId: getOrCreatePlayerId(),
  nickname: getOrCreateNickname(),
  ws: null,
  queueWs: null,
  roomCode: '',
  mode: null,
  handlers: {},

  cycleNickname() {
    const idx = FUN_NAMES.indexOf(this.nickname);
    const next = FUN_NAMES[(idx + 1 + Math.floor(Math.random() * 3)) % FUN_NAMES.length];
    this.nickname = next;
    localStorage.setItem('gp_nickname', next);
    return next;
  },

  on(event, fn) {
    this.handlers[event] = fn;
  },

  emit(event, data) {
    if (this.handlers[event]) this.handlers[event](data);
  },

  disconnect() {
    if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    if (this.queueWs) { try { this.queueWs.close(); } catch {} this.queueWs = null; }
    this.roomCode = '';
    this.mode = null;
  },

  async createRoom() {
    const res = await fetch(`${API_BASE}/api/room/create`, { method: 'POST' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || '创建房间失败');
    return data.roomCode;
  },

  connectQueue() {
    this.disconnect();
    this.mode = 'queue';
    const q = new URLSearchParams({ playerId: this.playerId, nickname: this.nickname });
    const ws = new WebSocket(`${WS_BASE}/ws/queue?${q}`);
    this.queueWs = ws;
    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'matched') {
        this.queueWs = null;
        this.emit('matched', msg);
        this.joinRoom(msg.roomCode);
      } else if (msg.type === 'queued') {
        this.emit('queued', msg);
      }
    };
    ws.onerror = () => this.emit('net_error', { message: '匹配服务器连接失败，请稍后重试' });
  },

  joinRoom(code) {
    if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    if (this.queueWs) { try { this.queueWs.close(); } catch {} this.queueWs = null; }
    this.roomCode = String(code).trim();
    this.mode = 'room';
    const q = new URLSearchParams({
      code: this.roomCode,
      playerId: this.playerId,
      nickname: this.nickname,
    });
    const ws = new WebSocket(`${WS_BASE}/ws/room?${q}`);
    this.ws = ws;
    ws.onopen = () => this.emit('room_connected', { roomCode: this.roomCode });
    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      this.emit(msg.type, msg);
    };
    ws.onerror = () => this.emit('net_error', { message: '联机房间连接失败' });
    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
    };
  },

  send(payload) {
    if (this.ws && this.ws.readyState === 1) {
      try { this.ws.send(JSON.stringify(payload)); } catch {}
    }
  },

  sendScore(score, lives, served) {
    this.send({ type: 'score', score, lives, served });
  },

  sendSabotage(power, dish) {
    this.send({ type: 'sabotage', power, dish });
  },

  sendEmote(text) {
    this.send({ type: 'emote', text });
  },

  sendFinish(score, served) {
    this.send({ type: 'finish', score, served });
  },

  async fetchLeaderboard(tab = 'all') {
    const q = new URLSearchParams({ tab, playerId: this.playerId });
    const res = await fetch(`${API_BASE}/api/leaderboard?${q}`);
    return await res.json();
  },

  async submitScore({ score, nights, served, seed, mode, pvpResult }) {
    try {
      const res = await fetch(`${API_BASE}/api/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: this.playerId,
          nickname: this.nickname,
          score,
          nights,
          served,
          seed,
          mode,
          pvpResult,
        }),
      });
      return await res.json();
    } catch {
      return { ok: false };
    }
  },
};
