// ============================================================================
// 《鬼门关合成煎饼摊》v3.0 — 16-Bit Stardew Night Market Edition
// Features: 5 Stages (Stars & Upgrades) · 4-Step Interactive Tutorial
//           1V1 Realtime Sabotage Multiplayer (Rooms + Queue + AI Rival)
//           Live Global D1 Leaderboard (All / Daily / PVP Wins)
// ============================================================================

import {
  PAL,
  FOOD_SPRITES,
  UI_SPRITES,
  GHOST_SPRITES,
  initSprites,
  drawWoodBox,
  drawWoodBtn,
  drawIronSlot,
} from './sprites.js';
import { sfx } from './audio.js';
import { net } from './net.js';

const VW = 240;
const VH = 426;
const SCALE = 3;
const CW = VW * SCALE; // 720
const CH = VH * SCALE; // 1278

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function makeRng(seedStr) {
  let s = hashSeed(seedStr) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ITEMS = {
  // 煎饼合成链 (Lv.1 -> Lv.5)
  p1: { id: 'p1', chain: 'p', lv: 1, name: '素面皮',     next: 'p2', price: 10 },
  p2: { id: 'p2', chain: 'p', lv: 2, name: '加蛋葱油饼', next: 'p3', price: 24 },
  p3: { id: 'p3', chain: 'p', lv: 3, name: '忘情辣煎饼', next: 'p4', price: 56 },
  p4: { id: 'p4', chain: 'p', lv: 4, name: '至尊金箔卷', next: 'p5', price: 130 },
  p5: { id: 'p5', chain: 'p', lv: 5, name: '满汉鬼王饼', next: null, price: 280 },
  // 孟婆汤合成链 (Lv.1 -> Lv.5)
  s1: { id: 's1', chain: 's', lv: 1, name: '淡忘水',     next: 's2', price: 10 },
  s2: { id: 's2', chain: 's', lv: 2, name: '孟婆汤',     next: 's3', price: 24 },
  s3: { id: 's3', chain: 's', lv: 3, name: '断情美式',   next: 's4', price: 56 },
  s4: { id: 's4', chain: 's', lv: 4, name: 'VIP特调',    next: 's5', price: 130 },
  s5: { id: 's5', chain: 's', lv: 5, name: '轮回琼浆露', next: null, price: 280 },
  // 阴间烧烤链 (Lv.1 -> Lv.5，第2关及联机解锁)
  k1: { id: 'k1', chain: 'k', lv: 1, name: '素面筋',     next: 'k2', price: 12 },
  k2: { id: 'k2', chain: 'k', lv: 2, name: '焦香五花串', next: 'k3', price: 28 },
  k3: { id: 'k3', chain: 'k', lv: 3, name: '秘制大腰子', next: 'k4', price: 66 },
  k4: { id: 'k4', chain: 'k', lv: 4, name: '鬼火炙龙虾', next: 'k5', price: 150 },
  k5: { id: 'k5', chain: 'k', lv: 5, name: '地府烤全羊', next: null, price: 320 },
};

const CHAINS = {
  p: ['p1', 'p2', 'p3', 'p4', 'p5'],
  s: ['s1', 's2', 's3', 's4', 's5'],
  k: ['k1', 'k2', 'k3', 'k4', 'k5'],
};

// 难度从小到大、来客从慢到快、菜品从2链Lv.2逐步解锁到3链Lv.5！
const STAGES = [
  { id: 1, title: '第1关 · 奈何桥头试摆摊', desc: '慢节奏入门 · 饼/汤 Lv.1-2',    duration: 55, target: 90,  star2: 150, star3: 210, chains: ['p','s'],     maxLv: 2, spawnSlow: 6.8, spawnFast: 4.8, patienceBase: 30, impGap: 26, vipChance: 0.10 },
  { id: 2, title: '第2关 · 炭火初开烧烤摊', desc: '解锁烧烤链！菜品 Lv.1-3',      duration: 60, target: 180, star2: 280, star3: 390, chains: ['p','s','k'], maxLv: 3, spawnSlow: 5.8, spawnFast: 4.0, patienceBase: 26, impGap: 20, vipChance: 0.14 },
  { id: 3, title: '第3关 · 社畜午夜大排档', desc: '三链提速 · 高频 Lv.3 大菜',    duration: 65, target: 300, star2: 450, star3: 620, chains: ['p','s','k'], maxLv: 3, spawnSlow: 5.0, spawnFast: 3.3, patienceBase: 23, impGap: 14, vipChance: 0.18 },
  { id: 4, title: '第4关 · 逃单小鬼闹夜市', desc: '解锁Lv.4顶配 · 小鬼高频突袭',  duration: 65, target: 460, star2: 680, star3: 920, chains: ['p','s','k'], maxLv: 4, spawnSlow: 4.4, spawnFast: 2.8, patienceBase: 20, impGap: 10, vipChance: 0.22, impBonus: 45 },
  { id: 5, title: '第5关 · 判官夜宴满汉席', desc: '解锁Lv.5传说料理 · 判官双倍赏', duration: 70, target: 680, star2: 980, star3: 1350,chains: ['p','s','k'], maxLv: 5, spawnSlow: 3.9, spawnFast: 2.4, patienceBase: 18, impGap: 9,  vipChance: 0.30 },
  { id: 6, title: '第6关 · 鬼门关厨神无双', desc: '15道全菜系 · 极速狂欢冲榜',    duration: 75, target: 950, star2: 1400,star3: 1900,chains: ['p','s','k'], maxLv: 5, spawnSlow: 3.3, spawnFast: 2.0, patienceBase: 16, impGap: 8,  vipChance: 0.35 },
];

const CUSTOMER_TYPES = [
  { key: 'student', name: '社恐大学生' },
  { key: 'worker',  name: '加班卷王' },
  { key: 'gamer',   name: '熬夜网瘾鬼' },
  { key: 'judge',   name: '大户判官', vip: true },
];

const UPGRADES = [
  { id: 'fire',     name: '猛火铁板', desc: '出摊25%直接出Lv.2', baseCost: 55 },
  { id: 'cilantro', name: '香菜招财', desc: '每单功德收益 +30%', baseCost: 65 },
  { id: 'incense',  name: '定魂香炉', desc: '客人耐心减缓 25%',  baseCost: 55 },
];

const TAUNTS = ['吃我霸王餐小鬼!', '手速太慢啦!', '双倍大菜接招!', '摊神在此!'];

const LAYOUT = {
  hudH: 24,
  sceneTop: 24,
  sceneBot: 174,
  counterY: 160,
  custSlots: [
    { x: 10,  y: 80, w: 68, h: 82 },
    { x: 86,  y: 80, w: 68, h: 82 },
    { x: 162, y: 80, w: 68, h: 82 },
  ],
  boardBox: { x: 8, y: 178, w: 224, h: 158 },
  slotW: 62,
  slotH: 43,
  slotGapX: 7,
  slotGapY: 5,
  slotStartX: 20,
  slotStartY: 193,

  btnPancake: { x: 8,   y: 342, w: 61, h: 36 },
  btnSoup:    { x: 72,  y: 342, w: 61, h: 36 },
  btnSkewer:  { x: 136, y: 342, w: 61, h: 36 },
  btnTrash:   { x: 200, y: 342, w: 32, h: 36 },
  recipeBar:  { x: 8,   y: 382, w: 224, h: 38 },
  recipeTabs: [
    { chain: 'p', label: '饼', x: 13, y: 387, w: 18, h: 9 },
    { chain: 's', label: '汤', x: 13, y: 397, w: 18, h: 9 },
    { chain: 'k', label: '串', x: 13, y: 407, w: 18, h: 9 },
  ],
  muteBtn:    { x: 214, y: 4,   w: 20, h: 16 },
  tauntBtn:   { x: 186, y: 4,   w: 25, h: 16 },
  skipTutBtn: { x: 188, y: 180, w: 40, h: 12 },
};

// Persistent progression
function loadStars() {
  try { return JSON.parse(localStorage.getItem('gp_stage_stars') || '{}'); } catch { return {}; }
}
function saveStars(obj) {
  localStorage.setItem('gp_stage_stars', JSON.stringify(obj));
}

// ============================================================================
// Game State
// ============================================================================
const state = {
  // 'title' | 'stages' | 'lobby' | 'leaderboard' | 'play' | 'stageclear' | 'pvpresult' | 'gameover'
  screen: 'title',
  playMode: 'stage', // 'stage' | 'pvp'
  tick: 0,
  rng: makeRng('GM88'),
  seed: 'GM88',

  // Campaign progression
  stageId: 1,
  stageStars: loadStars(),
  unlockedStage: Math.max(1, Number(localStorage.getItem('gp_unlocked_stage') || 1)),
  tutDone: localStorage.getItem('gp_tut_done') === '1',
  bestGold: Number(localStorage.getItem('gp_pixel_best') || 0),
  upgrades: { fire: 0, cilantro: 0, incense: 0 },

  // Live match state
  timeLeft: 55,
  maxTime: 55,
  gold: 0,         // spendable / stage score
  stageGold: 0,    // earned in current stage or PVP match
  totalGold: 0,
  served: 0,
  combo: 0,
  lives: 3,
  maxLives: 3,
  earnedStars: 0,
  lastRankInfo: null, // { rank, totalPlayers, beatPercent }

  // Interactive Tutorial state
  tutorial: { active: false, step: 0 }, // 0=spawn, 1=merge, 2=serve, 3=bonk
  recipeChain: 'p', // 'p' | 's' | 'k' shown in 5-tier recipe strip
  rushAnnounced: false,

  // Grid & Customers
  grid: Array(9).fill(null),
  selectedSlot: -1,
  lastTapSlot: -1,
  lastTapTime: 0,
  drag: null,
  customers: [null, null, null],
  spawnTimer: 1.0,
  impCooldown: 14,

  // 1V1 Multiplayer state
  lobbyTab: 'menu', // 'menu' | 'matching' | 'room_wait' | 'keypad'
  lobbyMsg: '',
  matchWaitSec: 0,
  keypadInput: '',
  pvp: {
    roomCode: '',
    isAiRival: false,
    rivalName: '等待对手',
    rivalScore: 0,
    rivalLives: 3,
    rivalServed: 0,
    sentImps: 0,
    recvImps: 0,
    aiTimer: 0,
    aiSabotageTimer: 0,
    emoteText: '',
    emoteTimer: 0,
    alertFlash: 0,
    result: 'win', // 'win' | 'loss' | 'draw'
    scoreSyncTimer: 0,
    tauntIdx: 0,
  },

  // Leaderboard state
  lbTab: 'all', // 'all' | 'daily' | 'pvp'
  lbLoading: false,
  lbEntries: [],
  lbMe: null,
  lbError: '',

  // Juice / FX
  shake: 0,
  particles: [],
  floats: [],
  paddles: [],
  banner: { text: '摊饼熬汤，相同合成升级！', timer: 4 },
  pressedBtn: null,
  stars: [],
  fireflies: [],
  steams: [],
};

for (let i = 0; i < 28; i++) {
  state.stars.push({
    x: 6 + ((i * 53) % (VW - 12)),
    y: 26 + ((i * 29) % 44),
    phase: i * 17,
    big: i % 5 === 0,
  });
}
for (let i = 0; i < 12; i++) {
  state.fireflies.push({
    x: (i * 37) % VW,
    y: 50 + ((i * 23) % 98),
    vx: (i % 2 === 0 ? 1 : -1) * (0.08 + (i % 4) * 0.03),
    phase: i * 0.9,
    teal: i % 4 === 0,
  });
}

// ============================================================================
// Canvas Setup
// ============================================================================
const canvas = document.getElementById('gameCanvas');
canvas.width = CW;
canvas.height = CH;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const pxCanvas = document.createElement('canvas');
pxCanvas.width = VW;
pxCanvas.height = VH;
const px = pxCanvas.getContext('2d');
px.imageSmoothingEnabled = false;

initSprites();

function drawText(text, vx, vy, size = 24, color = PAL.ink, align = 'left', shadow = null, stroke = null) {
  const x = Math.round(vx * SCALE);
  const y = Math.round(vy * SCALE);
  ctx.font = `900 ${size}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = Math.max(4, Math.round(size / 5));
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.strokeText(text, x, y);
  }
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(text, x + 2, y + 2);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ============================================================================
// Realtime Multiplayer Event Wiring
// ============================================================================
net.on('queued', () => {
  state.lobbyMsg = '已进入全服匹配队列，等待对手…';
});

net.on('matched', (msg) => {
  state.pvp.roomCode = msg.roomCode;
  state.pvp.rivalName = msg.rivalName || '在线摊主';
  state.lobbyMsg = `匹配成功！对手「${state.pvp.rivalName}」进入房间…`;
  sfx.serve();
});

net.on('room_state', (msg) => {
  state.pvp.roomCode = msg.roomCode;
  const rival = (msg.players || []).find((p) => p.playerId !== net.playerId);
  if (rival) state.pvp.rivalName = rival.nickname;
});

net.on('match_start', (msg) => {
  const rival = (msg.players || []).find((p) => p.playerId !== net.playerId);
  startPvpMatch({
    roomCode: msg.roomCode,
    seed: msg.seed || `PK${msg.roomCode}`,
    rivalName: rival ? rival.nickname : '在线摊主',
    isAiRival: false,
    durationSec: msg.durationSec || 75,
  });
});

net.on('rival_update', (msg) => {
  if (state.screen !== 'play' || state.playMode !== 'pvp') return;
  state.pvp.rivalScore = msg.score || 0;
  state.pvp.rivalLives = msg.lives ?? 3;
  state.pvp.rivalServed = msg.served || 0;
});

net.on('incoming_sabotage', (msg) => {
  if (state.screen !== 'play' || state.playMode !== 'pvp') return;
  receiveSabotage(msg.fromName || state.pvp.rivalName, msg.power || 1, msg.dish || '大菜');
});

net.on('rival_emote', (msg) => {
  if (state.screen !== 'play' || state.playMode !== 'pvp') return;
  state.pvp.emoteText = `${msg.fromName}: ${msg.text}`;
  state.pvp.emoteTimer = 2.8;
  sfx.click();
});

net.on('rival_left', () => {
  if (state.screen === 'play' && state.playMode === 'pvp' && !state.pvp.isAiRival) {
    setBanner('对手掉线逃跑啦！继续冲分拿满胜场奖励！', 3.5);
  }
});

net.on('error', (msg) => {
  state.lobbyMsg = msg.message || '房间加入失败';
  sfx.fail();
});

net.on('net_error', (msg) => {
  state.lobbyMsg = msg.message || '网络波动，可直接挑战夜市宿敌！';
});

// ============================================================================
// Helpers & Gameplay Logic
// ============================================================================
function setBanner(text, sec = 2.6) {
  state.banner.text = text;
  state.banner.timer = sec;
}

function addFloat(text, vx, vy, color = PAL.wheatLight) {
  state.floats.push({ text, x: vx, y: vy, vy: -0.35, life: 56, maxLife: 56, color });
}

function spawnBurst(vx, vy, color = PAL.wheatLight, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = 0.6 + Math.random() * 1.4;
    state.particles.push({
      x: vx,
      y: vy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 0.5,
      life: 24 + Math.floor(Math.random() * 18),
      maxLife: 42,
      color: i % 3 === 0 ? PAL.white : color,
      size: i % 2 === 0 ? 2 : 1,
    });
  }
}

function slotRect(idx) {
  const r = Math.floor(idx / 3);
  const c = idx % 3;
  return {
    x: LAYOUT.slotStartX + c * (LAYOUT.slotW + LAYOUT.slotGapX),
    y: LAYOUT.slotStartY + r * (LAYOUT.slotH + LAYOUT.slotGapY),
    w: LAYOUT.slotW,
    h: LAYOUT.slotH,
  };
}

function currentStage() {
  return STAGES[Math.min(STAGES.length - 1, Math.max(0, state.stageId - 1))];
}

// --- Start Interactive 4-Step Tutorial ---
function startTutorial() {
  net.disconnect();
  state.screen = 'play';
  state.playMode = 'stage';
  state.stageId = 1;
  state.tutorial = { active: true, step: 0 };
  state.timeLeft = 99;
  state.maxTime = 99;
  state.stageGold = 0;
  state.gold = 0;
  state.served = 0;
  state.combo = 0;
  state.lives = 3;
  state.grid = Array(9).fill(null);
  state.grid[0] = { id: 'p1', bounce: 0.8 };
  state.customers = [null, null, null];
  state.selectedSlot = -1;
  state.drag = null;
  setBanner('新手教学 1/4：点左下角「摊面饼」出素面皮！', 10);
  sfx.click();
}

function finishTutorial() {
  state.tutorial.active = false;
  state.tutDone = true;
  localStorage.setItem('gp_tut_done', '1');
  sfx.nightClear();
  spawnBurst(120, 180, PAL.wheatLight, 24);
  startStage(1, true);
}

// --- Start Campaign Stage ---
function startStage(stageNum, fromTutorial = false) {
  net.disconnect();
  state.playMode = 'stage';
  state.screen = 'play';
  state.stageId = stageNum;
  state.tutorial.active = false;
  const stg = currentStage();
  state.seed = `S${stageNum}GM`;
  state.rng = makeRng(state.seed);
  state.maxTime = stg.duration;
  state.timeLeft = stg.duration;
  state.stageGold = fromTutorial ? 30 : 0;
  if (stageNum === 1 && !fromTutorial) {
    state.gold = 0;
    state.totalGold = 0;
    state.upgrades = { fire: 0, cilantro: 0, incense: 0 };
  }
  state.served = 0;
  state.combo = 0;
  state.lives = 3;
  state.grid = Array(9).fill(null);
  state.customers = [null, null, null];
  state.selectedSlot = -1;
  state.drag = null;
  state.spawnTimer = 1.2;
  state.impCooldown = stg.impGap;
  state.lastRankInfo = null;
  state.rushAnnounced = false;
  state.recipeChain = stg.chains.includes('k') && stageNum === 2 ? 'k' : 'p';

  state.grid[0] = { id: 'p1', bounce: 1 };
  state.grid[1] = { id: 'p1', bounce: 1 };
  state.grid[3] = { id: stg.chains.includes('k') ? 'k1' : 's1', bounce: 1 };
  spawnCustomer(1);
  setBanner(fromTutorial
    ? '教学完成送+30功德！冲刺第1关目标 90 功德！'
    : `${stg.title} · 目标 ${stg.target} 功德！`, 3.5);
  sfx.click();
}

// --- Start 1V1 Realtime Sabotage Match ---
function startPvpMatch({ roomCode, seed, rivalName, isAiRival, durationSec = 75 }) {
  state.playMode = 'pvp';
  state.screen = 'play';
  state.tutorial.active = false;
  state.seed = seed || 'PK8888';
  state.rng = makeRng(state.seed);
  state.maxTime = durationSec;
  state.timeLeft = durationSec;
  state.stageGold = 0;
  state.gold = 0;
  state.served = 0;
  state.combo = 0;
  state.lives = 3;
  state.upgrades = { fire: 0, cilantro: 0, incense: 0 };
  state.grid = Array(9).fill(null);
  state.customers = [null, null, null];
  state.selectedSlot = -1;
  state.drag = null;
  state.spawnTimer = 1.2;
  state.impCooldown = 20;
  state.lastRankInfo = null;
  state.rushAnnounced = false;
  state.recipeChain = 'p';

  state.pvp = {
    roomCode: roomCode || 'AI01',
    isAiRival: !!isAiRival,
    rivalName: rivalName || '宿敌·孟婆大弟子',
    rivalScore: 0,
    rivalLives: 3,
    rivalServed: 0,
    sentImps: 0,
    recvImps: 0,
    aiTimer: 2.2,
    aiSabotageTimer: 15,
    emoteText: '',
    emoteTimer: 0,
    alertFlash: 0,
    result: 'win',
    scoreSyncTimer: 0,
    tauntIdx: 0,
  };

  state.grid[0] = { id: 'p1', bounce: 1 };
  state.grid[1] = { id: 'p1', bounce: 1 };
  state.grid[3] = { id: 's1', bounce: 1 };
  spawnCustomer(1);
  setBanner(`1V1开战！合成Lv.3/4大菜即可派小鬼去坑对手！`, 3.5);
  sfx.nightClear();
}

function receiveSabotage(fromName, power = 1, dish = '大菜') {
  state.pvp.recvImps += power;
  state.pvp.alertFlash = 28;
  state.shake = 7;
  for (let k = 0; k < power; k++) {
    // Force replace an empty slot, or if all full, don't overwrite another imp
    const empty = state.customers.findIndex((c) => !c);
    if (empty >= 0) {
      spawnCustomer(empty, true);
    } else {
      // Replace the customer with highest remaining patience if needed so sabotage always lands!
      const nonImp = state.customers.findIndex((c) => c && !c.isImp);
      if (nonImp >= 0) {
        state.customers[nonImp] = null;
        spawnCustomer(nonImp, true);
      }
    }
  }
  addFloat(`对手派来${power}只小鬼!`, 120, 72, PAL.barnBright);
  setBanner(`警报！「${fromName}」用${dish}派来${power}只霸王餐小鬼！`, 3.2);
  sfx.fail();
}

function triggerPvpSabotage(lv, dishName) {
  if (state.playMode !== 'pvp' || lv < 3) return;
  const power = lv >= 5 ? 3 : lv >= 4 ? 2 : 1;
  state.pvp.sentImps += power;
  spawnBurst(120, 44, PAL.barnBright, lv >= 5 ? 24 : 14);
  addFloat(lv >= 5 ? '传说狂潮! 派3只小鬼!' : `派${power}只小鬼坑对手!`, 120, 148, PAL.wheatLight);
  setBanner(`互坑暴击！用「${dishName}」向对手派送 ${power} 只小鬼！`, 2.8);
  if (!state.pvp.isAiRival) {
    net.sendSabotage(power, dishName);
  } else {
    state.pvp.aiTimer += power * 2.5;
  }
}

// 局内动态进度 progress: 0.0 (开局慢热) -> 1.0 (终盘极速高峰)
function matchProgress() {
  return Math.max(0, Math.min(1, 1 - state.timeLeft / Math.max(1, state.maxTime)));
}

function isSkewerUnlocked() {
  return state.playMode === 'pvp' || currentStage().chains.includes('k');
}

function pickOrderItem() {
  const prog = matchProgress();
  const chains = state.playMode === 'pvp' ? ['p', 's', 'k'] : currentStage().chains;
  const prefix = chains[Math.floor(state.rng() * chains.length)];
  const stageMax = state.playMode === 'pvp' ? 5 : currentStage().maxLv;
  // 局内菜品阶数也由浅入深：前35%偏低阶，中后段逐步放开到最高阶！
  const dynMax = prog < 0.32 ? Math.min(stageMax, 2) : prog < 0.65 ? Math.min(stageMax, Math.max(2, stageMax - 1)) : stageMax;
  const r = state.rng();
  let lv = 1;
  if (dynMax <= 2) {
    lv = r < (0.55 - prog * 0.25) ? 1 : 2;
  } else if (dynMax === 3) {
    lv = r < 0.22 ? 1 : r < 0.68 ? 2 : 3;
  } else if (dynMax === 4) {
    lv = r < 0.14 ? 1 : r < 0.48 ? 2 : r < 0.82 ? 3 : 4;
  } else {
    lv = r < 0.10 ? 1 : r < 0.36 ? 2 : r < 0.66 ? 3 : r < 0.88 ? 4 : 5;
  }
  return `${prefix}${lv}`;
}

function spawnCustomer(forceSlot = -1, forceImp = false) {
  const emptySlots = [];
  for (let i = 0; i < 3; i++) if (!state.customers[i]) emptySlots.push(i);
  if (!emptySlots.length) return;
  const idx = (forceSlot >= 0 && !state.customers[forceSlot])
    ? forceSlot
    : emptySlots[Math.floor(state.rng() * emptySlots.length)];

  if (forceImp) {
    const prog = matchProgress();
    const impPatience = Math.max(7.2, 10.5 - prog * 2.5);
    state.customers[idx] = {
      type: 'imp',
      name: '霸王餐小鬼',
      isImp: true,
      want: null,
      patience: impPatience,
      maxPatience: impPatience,
      enterY: 16,
    };
    if (!state.tutorial.active) {
      setBanner('警报！霸王餐小鬼混进来了，快点他挥桃木拍！', 2.6);
      sfx.fail();
    }
    return;
  }

  const prog = matchProgress();
  const rush = prog >= 0.75;
  const baseVip = state.playMode === 'pvp' ? 0.20 : currentStage().vipChance;
  const pool = state.rng() < baseVip + (rush ? 0.14 : 0)
    ? CUSTOMER_TYPES[3]
    : CUSTOMER_TYPES[Math.floor(state.rng() * 3)];
  const want = pickOrderItem();
  const lv = ITEMS[want].lv;
  const stageBase = state.playMode === 'pvp' ? 22 : currentStage().patienceBase;
  // 开局宽裕(1.15x) -> 终盘紧绷(0.84x)，高级菜给额外合成时间
  const paceFactor = 1.15 - prog * 0.31;
  const basePatience = (stageBase * paceFactor + lv * 4.5) * (1 + state.upgrades.incense * 0.25);

  state.customers[idx] = {
    type: pool.key,
    name: pool.name,
    vip: !!pool.vip,
    isImp: false,
    want,
    patience: basePatience,
    maxPatience: basePatience,
    enterY: 16,
  };
}

function spawnIngredient(chain) {
  if (state.tutorial.active && state.tutorial.step !== 0) return;
  if (chain === 'k' && !isSkewerUnlocked()) {
    setBanner('烧烤炭火炉将在第 2 关解锁（1V1联机可直接用）！', 2.2);
    sfx.fail();
    return;
  }
  const empty = state.grid.findIndex((g) => !g);
  if (empty === -1) {
    setBanner('灶台满啦！先合成升级或点右边木桶倒掉', 2);
    sfx.fail();
    state.shake = 4;
    return;
  }
  state.recipeChain = chain;
  const boostChance = state.tutorial.active ? 0 : state.upgrades.fire * 0.25;
  const lv = state.rng() < boostChance ? 2 : 1;
  const id = `${chain}${lv}`;
  state.grid[empty] = { id, bounce: 1 };
  const rect = slotRect(empty);
  const burstCol = chain === 'p' ? PAL.wheatLight : chain === 's' ? PAL.tealLight : PAL.barnBright;
  spawnBurst(rect.x + rect.w / 2, rect.y + rect.h / 2, burstCol, 6);
  sfx.cook();
  if (lv === 2) addFloat('猛火Lv.2!', rect.x + rect.w / 2, rect.y + 4, PAL.wheatLight);

  if (state.tutorial.active && state.tutorial.step === 0 && chain === 'p') {
    state.tutorial.step = 1;
    setBanner('新手教学 2/4：把两张「素面皮」拖到一起或依次点击合成！', 12);
  }
}

function tryMerge(fromIdx, toIdx) {
  if (fromIdx === toIdx) return false;
  const a = state.grid[fromIdx];
  const b = state.grid[toIdx];
  if (!a) return false;
  if (!b) {
    if (state.tutorial.active) return false;
    state.grid[toIdx] = { id: a.id, bounce: 0.5 };
    state.grid[fromIdx] = null;
    state.selectedSlot = toIdx;
    sfx.click();
    return true;
  }
  if (a.id === b.id && ITEMS[a.id].next) {
    const nextId = ITEMS[a.id].next;
    state.grid[toIdx] = { id: nextId, bounce: 1.2 };
    state.grid[fromIdx] = null;
    state.selectedSlot = toIdx;
    const rect = slotRect(toIdx);
    const info = ITEMS[nextId];
    state.recipeChain = info.chain;
    spawnBurst(rect.x + rect.w / 2, rect.y + rect.h / 2, PAL.wheatLight, 14);
    addFloat(`合成 ${info.name}!`, rect.x + rect.w / 2, rect.y + 6, PAL.wheatCream);
    setBanner(`合成成功！升级为 Lv.${info.lv}「${info.name}」`, 2.2);
    state.shake = 3;
    sfx.merge(info.lv);

    // 1V1 Realtime Sabotage on Lv.3 & Lv.4 merges!
    if (state.playMode === 'pvp' && info.lv >= 3) {
      triggerPvpSabotage(info.lv, info.name);
    }

    if (state.tutorial.active && state.tutorial.step === 1 && nextId === 'p2') {
      state.tutorial.step = 2;
      state.customers[1] = {
        type: 'student',
        name: '社恐大学生',
        vip: false,
        isImp: false,
        want: 'p2',
        patience: 99,
        maxPatience: 99,
        enterY: 16,
      };
      setBanner('新手教学 3/4：点上方客人（或把饼拖给他）上菜赚功德！', 12);
    }
    return true;
  }
  return false;
}

function tryServeCustomer(slotIdx, custIdx) {
  const item = state.grid[slotIdx];
  const cust = state.customers[custIdx];
  if (!item || !cust || cust.isImp) return false;
  if (cust.want !== item.id) {
    const cRect = LAYOUT.custSlots[custIdx];
    addFloat('不对哦!', cRect.x + cRect.w / 2, cRect.y + 18, PAL.barnBright);
    sfx.fail();
    return false;
  }
  const info = ITEMS[item.id];
  state.combo += 1;
  const rushBonus = matchProgress() >= 0.75 ? 1.2 : 1.0;
  const mult = (cust.vip ? 2 : 1) * rushBonus * (1 + state.upgrades.cilantro * 0.3) * (1 + Math.min(0.5, (state.combo - 1) * 0.1));
  const reward = Math.round(info.price * mult);
  state.gold += reward;
  state.stageGold += reward;
  state.totalGold += reward;
  state.served += 1;
  if (state.stageGold > state.bestGold) {
    state.bestGold = state.stageGold;
    localStorage.setItem('gp_pixel_best', String(state.bestGold));
  }
  state.grid[slotIdx] = null;
  state.selectedSlot = -1;
  state.customers[custIdx] = null;

  const cRect = LAYOUT.custSlots[custIdx];
  spawnBurst(cRect.x + cRect.w / 2, cRect.y + 38, PAL.wheatLight, 16);
  addFloat(`+${reward}功德`, cRect.x + cRect.w / 2, cRect.y + 18, PAL.wheatLight);
  if (state.combo >= 2) addFloat(`${state.combo}连单!`, cRect.x + cRect.w / 2, cRect.y + 32, PAL.meadowLight);
  setBanner(`${cust.name}满意离开！+${reward} 功德`, 2.2);
  sfx.serve();

  if (state.playMode === 'pvp' && !state.pvp.isAiRival) {
    net.sendScore(state.stageGold, state.lives, state.served);
  }

  if (state.tutorial.active && state.tutorial.step === 2) {
    state.tutorial.step = 3;
    spawnCustomer(1, true);
    state.customers[1].patience = 99;
    state.customers[1].maxPatience = 99;
    setBanner('新手教学 4/4：红角「霸王餐小鬼」来啦！直接点他打飞！', 12);
  }
  return true;
}

function bonkImp(custIdx) {
  const cust = state.customers[custIdx];
  if (!cust || !cust.isImp) return;
  const cRect = LAYOUT.custSlots[custIdx];
  const cx = cRect.x + cRect.w / 2;
  const cy = cRect.y + 42;
  state.paddles.push({ x: cx, y: cy, life: 18, maxLife: 18 });
  spawnBurst(cx, cy, PAL.barnBright, 16);
  const bonus = state.playMode === 'stage' && currentStage().impBonus ? currentStage().impBonus : 30;
  state.gold += bonus;
  state.stageGold += bonus;
  state.totalGold += bonus;
  if (state.stageGold > state.bestGold) {
    state.bestGold = state.stageGold;
    localStorage.setItem('gp_pixel_best', String(state.bestGold));
  }
  addFloat(`啪! +${bonus}`, cx, cRect.y + 16, PAL.wheatLight);
  setBanner(`桃木拍命中！赶跑霸王餐小鬼 +${bonus}功德`, 2.5);
  state.customers[custIdx] = null;
  state.shake = 7;
  sfx.bonk();

  if (state.playMode === 'pvp' && !state.pvp.isAiRival) {
    net.sendScore(state.stageGold, state.lives, state.served);
  }

  if (state.tutorial.active && state.tutorial.step === 3) {
    setTimeout(() => finishTutorial(), 650);
  }
}

function discardSelected(slotIdx = state.selectedSlot) {
  if (state.tutorial.active) return;
  if (slotIdx < 0 || !state.grid[slotIdx]) {
    setBanner('先点选一个灶台食材，再点木桶倒掉', 1.8);
    return;
  }
  const rect = slotRect(slotIdx);
  spawnBurst(rect.x + rect.w / 2, rect.y + rect.h / 2, PAL.parchShadow, 8);
  state.grid[slotIdx] = null;
  state.selectedSlot = -1;
  sfx.click();
}

function buyUpgrade(idx) {
  const u = UPGRADES[idx];
  const lv = state.upgrades[u.id];
  const cost = Math.round(u.baseCost * (1 + lv * 0.6));
  if (lv >= 3 || state.gold < cost) {
    sfx.fail();
    return;
  }
  state.gold -= cost;
  state.upgrades[u.id] += 1;
  sfx.serve();
}

async function finishStageRun() {
  const stg = currentStage();
  const score = state.stageGold;
  if (score >= stg.target) {
    const stars = score >= stg.star3 ? 3 : score >= stg.star2 ? 2 : 1;
    state.earnedStars = stars;
    const prev = state.stageStars[stg.id] || 0;
    if (stars > prev) {
      state.stageStars[stg.id] = stars;
      saveStars(state.stageStars);
    }
    if (stg.id >= state.unlockedStage && stg.id < STAGES.length) {
      state.unlockedStage = stg.id + 1;
      localStorage.setItem('gp_unlocked_stage', String(state.unlockedStage));
    }
    state.screen = 'stageclear';
    sfx.nightClear();
  } else {
    state.earnedStars = 0;
    state.screen = 'gameover';
    sfx.fail();
  }

  // Submit score to Cloudflare D1 Global Leaderboard!
  const res = await net.submitScore({
    score,
    nights: stg.id,
    served: state.served,
    seed: state.seed,
    mode: 'solo',
  });
  if (res && res.ok) state.lastRankInfo = res;
}

async function finishPvpRun() {
  const myScore = state.stageGold;
  const rivalScore = state.pvp.rivalScore;
  const result = myScore > rivalScore ? 'win' : myScore < rivalScore ? 'loss' : 'draw';
  state.pvp.result = result;
  state.screen = 'pvpresult';
  if (!state.pvp.isAiRival) {
    net.sendFinish(myScore, state.served);
    setTimeout(() => net.disconnect(), 400);
  }
  if (result === 'win') sfx.nightClear(); else sfx.fail();

  const res = await net.submitScore({
    score: myScore,
    nights: 1,
    served: state.served,
    seed: state.seed,
    mode: 'pvp',
    pvpResult: result,
  });
  if (res && res.ok) state.lastRankInfo = res;
}

async function openLeaderboard(tab = 'all') {
  state.screen = 'leaderboard';
  state.lbTab = tab;
  state.lbLoading = true;
  state.lbError = '';
  try {
    const data = await net.fetchLeaderboard(tab);
    if (data && data.ok) {
      state.lbEntries = data.entries || [];
      state.lbMe = data.me || null;
    } else {
      state.lbError = '排行榜加载失败，请点击刷新';
    }
  } catch {
    state.lbError = '网络暂时不通，请稍后刷新';
  }
  state.lbLoading = false;
}

function exportPixelPoster() {
  const link = document.createElement('a');
  link.download = `ghost-pancake-v3-${state.seed}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  setBanner('已保存16-Bit像素战绩海报！', 2.5);
}

// ============================================================================
// Update Loop
// ============================================================================
let lastTs = 0;
function update(dt) {
  state.tick += 1;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.5);
  if (state.pvp.alertFlash > 0) state.pvp.alertFlash -= 1;
  if (state.pvp.emoteTimer > 0) state.pvp.emoteTimer = Math.max(0, state.pvp.emoteTimer - dt);
  if (state.banner.timer > 0) state.banner.timer = Math.max(0, state.banner.timer - dt);

  if (state.screen === 'lobby' && state.lobbyTab === 'matching') {
    state.matchWaitSec += dt;
  }

  for (const f of state.fireflies) {
    f.x += f.vx;
    f.phase += 0.04;
    if (f.x < -4) f.x = VW + 4;
    if (f.x > VW + 4) f.x = -4;
  }

  if (state.screen === 'play' && state.tick % 9 === 0) {
    state.grid.forEach((cell, i) => {
      if (cell && Math.random() < 0.35) {
        const r = slotRect(i);
        state.steams.push({
          x: r.x + 14 + Math.random() * (r.w - 28),
          y: r.y + 10,
          vy: -0.18 - Math.random() * 0.12,
          life: 28,
          color: cell.id.startsWith('s') ? PAL.tealLight : PAL.wheatCream,
        });
      }
    });
  }
  for (let i = state.steams.length - 1; i >= 0; i--) {
    const s = state.steams[i];
    s.y += s.vy;
    s.x += Math.sin(state.tick * 0.08 + i) * 0.1;
    if (--s.life <= 0) state.steams.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.05;
    if (--p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floats.length - 1; i >= 0; i--) {
    const f = state.floats[i];
    f.y += f.vy;
    if (--f.life <= 0) state.floats.splice(i, 1);
  }
  for (let i = state.paddles.length - 1; i >= 0; i--) {
    if (--state.paddles[i].life <= 0) state.paddles.splice(i, 1);
  }
  for (const g of state.grid) {
    if (g && g.bounce > 0) g.bounce = Math.max(0, g.bounce - 0.09);
  }

  if (state.screen !== 'play') return;
  for (const c of state.customers) {
    if (c && c.enterY > 0) c.enterY = Math.max(0, c.enterY - 1.2);
  }
  if (state.tutorial.active) return; // Freeze timer & random spawns during tutorial

  // Countdown + Smooth Slow-to-Fast Pacing Curve
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    if (state.playMode === 'pvp') finishPvpRun();
    else finishStageRun();
    return;
  }

  const prog = matchProgress();
  const rush = prog >= 0.75;
  if (rush && !state.rushAnnounced) {
    state.rushAnnounced = true;
    addFloat('夜市高峰! 加速+20%赏!', 120, 96, PAL.wheatLight);
    setBanner('夜市灯火高峰来临！来客提速，全单额外+20%小费！', 3.2);
    sfx.nightClear();
  }

  // PVP AI Rival simulation (accelerates slowly from opening to finale too!)
  if (state.playMode === 'pvp' && state.pvp.isAiRival) {
    state.pvp.aiTimer -= dt;
    if (state.pvp.aiTimer <= 0) {
      const gain = prog < 0.4 ? [12, 24][Math.floor(Math.random() * 2)] : [24, 56, 66][Math.floor(Math.random() * 3)];
      state.pvp.rivalScore += gain;
      state.pvp.rivalServed += 1;
      state.pvp.aiTimer = (4.4 - prog * 1.8) + Math.random() * 2.0;
    }
    state.pvp.aiSabotageTimer -= dt;
    if (state.pvp.aiSabotageTimer <= 0) {
      receiveSabotage(state.pvp.rivalName, prog > 0.75 ? 2 : 1, prog > 0.75 ? '鬼火炙龙虾' : '秘制大腰子');
      state.pvp.aiSabotageTimer = Math.max(11, 20 - prog * 6) + Math.random() * 5;
    }
  }

  // Periodic score sync in real PVP
  if (state.playMode === 'pvp' && !state.pvp.isAiRival) {
    state.pvp.scoreSyncTimer += dt;
    if (state.pvp.scoreSyncTimer >= 1.5) {
      state.pvp.scoreSyncTimer = 0;
      net.sendScore(state.stageGold, state.lives, state.served);
    }
  }

  // Spawn customers: Smoothly interpolate from spawnSlow (opening) -> spawnFast (finale)!
  state.spawnTimer -= dt;
  const activeCount = state.customers.filter(Boolean).length;
  if (state.spawnTimer <= 0 && activeCount < 3) {
    spawnCustomer();
    const slowGap = state.playMode === 'pvp' ? 5.2 : currentStage().spawnSlow;
    const fastGap = state.playMode === 'pvp' ? 2.4 : currentStage().spawnFast;
    const curGap = slowGap + (fastGap - slowGap) * prog;
    state.spawnTimer = rush ? curGap * 0.82 : curGap;
  }

  // Spawn periodic wild imps (rarer at opening, faster late-stage)
  state.impCooldown -= dt;
  if (state.impCooldown <= 0 && activeCount < 3 && !state.customers.some((c) => c && c.isImp)) {
    spawnCustomer(-1, true);
    const baseImp = state.playMode === 'pvp' ? 20 : currentStage().impGap;
    state.impCooldown = Math.max(6.5, baseImp * (1.2 - prog * 0.42));
  }

  // Customer patience decay
  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    if (!c) continue;
    c.patience -= dt;
    if (c.patience <= 0) {
      const cRect = LAYOUT.custSlots[i];
      if (c.isImp) {
        const steal = Math.min(state.stageGold, 20);
        state.stageGold -= steal;
        state.gold = Math.max(0, state.gold - steal);
        addFloat(`被白嫖-${steal}!`, cRect.x + cRect.w / 2, cRect.y + 20, PAL.barnBright);
        setBanner(`哎呀！霸王餐小鬼顺走 ${steal} 功德跑了！`, 2.4);
      } else {
        state.lives -= 1;
        state.combo = 0;
        addFloat('等急走了!', cRect.x + cRect.w / 2, cRect.y + 20, PAL.barnBright);
        setBanner(`${c.name}等太久气走了！口碑 -1`, 2.4);
      }
      state.customers[i] = null;
      state.shake = 6;
      sfx.fail();
      if (state.lives <= 0) {
        if (state.playMode === 'pvp') {
          // In PVP losing all hearts deducts 35 gold and refills 3 hearts so the 75s battle continues!
          state.lives = 3;
          state.stageGold = Math.max(0, state.stageGold - 35);
          addFloat('爆单罚-35!', 120, 110, PAL.barnBright);
          setBanner('摊位爆单罚扣 35 功德，重整旗鼓继续对决！', 2.5);
        } else {
          finishStageRun();
          return;
        }
      }
    }
  }
}

// ============================================================================
// Pass 1: 16-Bit Pixel World Renderer (240 × 426)
// ============================================================================
function drawNightMarketBackdrop() {
  const topY = LAYOUT.sceneTop;
  const botY = LAYOUT.counterY;
  px.fillStyle = PAL.harborDeep;
  px.fillRect(0, topY, VW, 36);
  px.fillStyle = PAL.harborMid;
  for (let y = topY + 26; y < topY + 36; y++) {
    for (let x = (y % 2); x < VW; x += 2) px.fillRect(x, y, 1, 1);
  }
  px.fillRect(0, topY + 36, VW, 44);
  px.fillStyle = PAL.harbor;
  for (let y = topY + 68; y < topY + 80; y++) {
    for (let x = (y % 2); x < VW; x += 2) px.fillRect(x, y, 1, 1);
  }
  px.fillRect(0, topY + 80, VW, botY - (topY + 80));

  for (const s of state.stars) {
    const twinkle = Math.floor((state.tick + s.phase) / 22) % 3;
    px.fillStyle = twinkle === 0 ? PAL.wheatCream : twinkle === 1 ? PAL.harborLight : PAL.wheatGold;
    px.fillRect(s.x, s.y, 1, 1);
  }

  // Crescent moon
  const mx = 202, my = 58;
  px.fillStyle = PAL.harbor;
  px.fillRect(mx - 8, my - 8, 16, 16);
  px.fillStyle = PAL.wheatGold;
  px.fillRect(mx - 5, my - 5, 10, 10);
  px.fillStyle = PAL.wheatCream;
  px.fillRect(mx - 4, my - 4, 8, 8);
  px.fillStyle = PAL.harborMid;
  px.fillRect(mx - 1, my - 6, 7, 9);
  px.fillRect(mx, my - 4, 6, 7);

  // Distant village silhouettes + warm glowing windows
  px.fillStyle = '#182C50';
  px.fillRect(0, 96, 56, 64);
  px.fillRect(6, 88, 44, 8);
  px.fillRect(14, 82, 28, 6);
  px.fillRect(66, 114, 108, 46);
  px.fillRect(184, 92, 56, 68);
  px.fillRect(190, 84, 44, 8);
  px.fillRect(198, 78, 28, 6);
  const wins = [[16, 104], [28, 104], [202, 100], [216, 100], [202, 114], [216, 114]];
  for (const [wx, wy] of wins) {
    px.fillStyle = PAL.wheatGold;
    px.fillRect(wx, wy, 5, 6);
    px.fillStyle = PAL.wheatCream;
    px.fillRect(wx + 1, wy + 1, 2, 2);
  }

  // Pillars
  px.fillStyle = PAL.ink;
  px.fillRect(0, topY, 9, botY - topY);
  px.fillRect(VW - 9, topY, 9, botY - topY);
  px.fillStyle = PAL.woodMid;
  px.fillRect(1, topY, 7, botY - topY);
  px.fillRect(VW - 8, topY, 7, botY - topY);
  px.fillStyle = PAL.woodLit;
  px.fillRect(2, topY, 2, botY - topY);
  px.fillRect(VW - 7, topY, 2, botY - topY);

  // Barn-Red terracotta tiled roof
  const roofY = topY;
  px.fillStyle = PAL.ink;
  px.fillRect(0, roofY, VW, 20);
  for (let tx = 0; tx < VW; tx += 12) {
    px.fillStyle = PAL.barnRed;
    px.fillRect(tx + 1, roofY + 1, 10, 16);
    px.fillStyle = PAL.barnLight;
    px.fillRect(tx + 2, roofY + 2, 4, 13);
    px.fillStyle = PAL.barnDark;
    px.fillRect(tx + 9, roofY + 2, 2, 14);
    px.fillStyle = PAL.ink;
    px.fillRect(tx, roofY + 17, 12, 3);
    px.fillStyle = PAL.barnRed;
    px.fillRect(tx + 2, roofY + 17, 8, 2);
    px.fillStyle = PAL.wheatGold;
    px.fillRect(tx + 5, roofY + 18, 2, 1);
  }

  // Hanging Wooden Signboard
  drawWoodBox(px, 50, roofY + 14, 140, 22, state.pvp.alertFlash > 0 && state.tick % 6 < 3 ? PAL.crimson : PAL.barnDark);

  // Swaying Warm String Lights
  const rush = state.screen === 'play' && state.timeLeft <= 15 && !state.tutorial.active;
  const sway = Math.sin(state.tick * 0.04) * 1.4;
  px.fillStyle = PAL.ink;
  for (let x = 9; x < VW - 9; x += 2) {
    const t = (x - 9) / (VW - 18);
    const sag = Math.sin(t * Math.PI) * 14 + sway * Math.sin(t * Math.PI);
    const wy = Math.round(roofY + 22 + sag);
    if (x < 48 || x > 192) px.fillRect(x, wy, 2, 1);
  }
  [18, 32, 44, 196, 208, 222].forEach((bx, i) => {
    const t = (bx - 9) / (VW - 18);
    const sag = Math.sin(t * Math.PI) * 14 + sway * Math.sin(t * Math.PI);
    const by = Math.round(roofY + 23 + sag);
    const pulse = (Math.floor(state.tick / 14 + i) % 2) === 0;
    px.fillStyle = rush ? PAL.barnBright : PAL.wheatGold;
    px.fillRect(bx - 2, by, 5, 1);
    px.fillRect(bx, by - 2, 1, 5);
    if (pulse) px.fillRect(bx - 1, by - 1, 3, 3);
    px.fillStyle = PAL.wheatCream;
    px.fillRect(bx, by, 2, 2);
  });

  // Swaying lanterns
  const lanSway = Math.round(Math.sin(state.tick * 0.05) * 1.5);
  px.drawImage(UI_SPRITES.lanternRed, 10 + lanSway, roofY + 34);
  px.drawImage(UI_SPRITES.lanternRed, VW - 18 - lanSway, roofY + 34);

  // Fireflies
  for (const f of state.fireflies) {
    const fy = Math.round(f.y + Math.sin(f.phase) * 3);
    const bright = Math.sin(f.phase * 1.8) > 0;
    px.fillStyle = f.teal
      ? (bright ? PAL.tealLight : PAL.teal)
      : (bright ? PAL.wheatCream : PAL.wheatGold);
    px.fillRect(Math.round(f.x), fy, bright ? 2 : 1, bright ? 2 : 1);
  }

  // Wooden Countertop
  const cy = LAYOUT.counterY;
  px.fillStyle = PAL.ink;
  px.fillRect(0, cy, VW, 18);
  px.fillStyle = PAL.woodLit;
  px.fillRect(0, cy + 1, VW, 4);
  px.fillStyle = PAL.woodHi;
  px.fillRect(0, cy + 1, VW, 1);
  px.fillStyle = PAL.woodMid;
  px.fillRect(0, cy + 5, VW, 10);
  px.fillStyle = PAL.woodDark;
  for (let x = 24; x < VW; x += 48) px.fillRect(x, cy + 5, 1, 10);
  px.fillRect(0, cy + 14, VW, 3);

  // Condiment jars
  px.fillStyle = PAL.ink; px.fillRect(10, cy - 6, 7, 8);
  px.fillStyle = PAL.wheatGold; px.fillRect(11, cy - 5, 5, 6);
  px.fillStyle = PAL.wheatCream; px.fillRect(12, cy - 4, 2, 2);
  px.fillStyle = PAL.ink; px.fillRect(VW - 17, cy - 6, 7, 8);
  px.fillStyle = PAL.barnBright; px.fillRect(VW - 16, cy - 5, 5, 6);
  px.fillStyle = PAL.meadowLight; px.fillRect(VW - 15, cy - 6, 3, 2);
}

function drawHudPixel() {
  px.fillStyle = PAL.ink;
  px.fillRect(0, 0, VW, LAYOUT.hudH);
  px.fillStyle = PAL.woodMid;
  px.fillRect(0, 1, VW, LAYOUT.hudH - 2);
  px.fillStyle = PAL.woodLit;
  px.fillRect(0, 1, VW, 2);
  px.fillStyle = PAL.woodDark;
  px.fillRect(0, LAYOUT.hudH - 3, VW, 2);

  if (state.screen === 'play' && state.playMode === 'pvp') {
    // 1V1 Duel Header: Clock + Live Tug-of-War Bar + Taunt + Mute
    px.drawImage(UI_SPRITES.clock, 5, 8);
    // Tug of war bar
    const bx = 42, by = 6, bw = 138, bh = 12;
    px.fillStyle = PAL.ink; px.fillRect(bx, by, bw, bh);
    const total = Math.max(1, state.stageGold + state.pvp.rivalScore);
    const myRatio = state.stageGold === state.pvp.rivalScore ? 0.5 : Math.max(0.12, Math.min(0.88, state.stageGold / total));
    const split = Math.round((bw - 2) * myRatio);
    px.fillStyle = PAL.meadow; px.fillRect(bx + 1, by + 1, split, bh - 2);
    px.fillStyle = PAL.barnRed; px.fillRect(bx + 1 + split, by + 1, bw - 2 - split, bh - 2);
    px.fillStyle = PAL.wheatCream; px.fillRect(bx + split, by, 2, bh);
    // Taunt button
    const tb = LAYOUT.tauntBtn;
    drawWoodBtn(px, tb.x, tb.y, tb.w, tb.h, 'gold', state.pressedBtn === 'taunt');
  } else {
    px.drawImage(UI_SPRITES.clock, 6, 8);
    const coinFrame = Math.floor(state.tick / 16) % 2;
    px.drawImage(UI_SPRITES.coin[coinFrame], 78, 8);
    for (let i = 0; i < state.maxLives; i++) {
      px.drawImage(i < state.lives ? UI_SPRITES.heartFull : UI_SPRITES.heartEmpty, 166 + i * 11, 8);
    }
  }

  const mb = LAYOUT.muteBtn;
  drawWoodBtn(px, mb.x, mb.y, mb.w, mb.h, 'wood', state.pressedBtn === 'mute');
  px.drawImage(sfx.muted ? UI_SPRITES.soundOff : UI_SPRITES.soundOn, mb.x + 5, mb.y + 4);
}

function drawCustomersPixel() {
  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    const slot = LAYOUT.custSlots[i];
    const cx = Math.round(slot.x + slot.w / 2);

    if (!c) {
      px.fillStyle = PAL.harborMid;
      px.fillRect(cx - 12, LAYOUT.counterY - 3, 24, 3);
      continue;
    }

    const bobFrame = Math.floor((state.tick + i * 13) / 18) % 2;
    const spr = (GHOST_SPRITES[c.type] || GHOST_SPRITES.student)[bobFrame];
    const urgent = c.patience / c.maxPatience < 0.3;
    const jitter = urgent ? ((state.tick % 4 < 2) ? -1 : 1) : 0;

    const gw = 40, gh = 40;
    const gx = Math.round(cx - gw / 2 + jitter);
    const gy = Math.round(LAYOUT.counterY - gh + 4 + c.enterY);
    px.drawImage(spr, 0, 0, spr.width, spr.height, gx, gy, gw, gh);

    const bx = slot.x + 6;
    const by = slot.y - 6;
    const bw = slot.w - 12;
    const bh = 36;
    const hasMatch = !c.isImp && state.grid.some((g) => g && g.id === c.want);
    const selMatch = !c.isImp && state.selectedSlot >= 0 && state.grid[state.selectedSlot]?.id === c.want;

    drawWoodBox(px, bx, by, bw, bh, c.isImp ? '#FFE0D6' : (selMatch ? '#FFF6D0' : PAL.parchment));
    px.fillStyle = PAL.ink; px.fillRect(cx - 3, by + bh - 1, 6, 3);
    px.fillStyle = PAL.parchment; px.fillRect(cx - 2, by + bh - 2, 4, 3);

    if (c.isImp) {
      const bob = Math.floor(state.tick / 10) % 2 === 0 ? -1 : 1;
      px.drawImage(UI_SPRITES.paddle, cx - 7, by + 5 + bob);
    } else if (c.want) {
      px.drawImage(FOOD_SPRITES[c.want], cx - 9, by + 5);
      const lv = ITEMS[c.want].lv;
      for (let s = 0; s < lv; s++) {
        px.fillStyle = PAL.wheatDark;
        px.fillRect(cx - (lv * 4) / 2 + s * 4, by + 25, 3, 2);
        px.fillStyle = PAL.wheatGold;
        px.fillRect(cx - (lv * 4) / 2 + s * 4, by + 24, 3, 2);
      }
      if (hasMatch) {
        const bounce = Math.floor(state.tick / 8) % 2;
        px.fillStyle = PAL.ink; px.fillRect(bx + bw - 9, by - 4 + bounce, 7, 5);
        px.fillStyle = PAL.meadowLight;
        px.fillRect(bx + bw - 8, by - 3 + bounce, 5, 3);
        px.fillRect(bx + bw - 6, by + bounce, 1, 2);
      }
    }

    // Patience bar
    const barW = 50, barH = 5;
    const barX = Math.round(cx - barW / 2);
    const barY = LAYOUT.counterY + 4;
    const pct = Math.max(0, Math.min(1, c.patience / c.maxPatience));
    px.fillStyle = PAL.ink; px.fillRect(barX, barY, barW, barH);
    px.fillStyle = PAL.ironDark; px.fillRect(barX + 1, barY + 1, barW - 2, barH - 2);
    px.fillStyle = c.isImp ? PAL.barnBright : pct > 0.5 ? PAL.meadowLight : pct > 0.25 ? PAL.wheatGold : PAL.barnBright;
    px.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * pct), barH - 2);
  }
}

function drawTimberWall() {
  px.fillStyle = '#2B1610';
  px.fillRect(0, LAYOUT.sceneBot, VW, VH - LAYOUT.sceneBot);
  px.fillStyle = '#381D15';
  for (let y = LAYOUT.sceneBot + 8; y < VH; y += 12) px.fillRect(0, y, VW, 1);
}

function drawRecipeStripPixel() {
  const rb = LAYOUT.recipeBar;
  drawWoodBox(px, rb.x, rb.y, rb.w, rb.h, PAL.parchment);

  // Left 3 clickable mini chain tabs [饼][汤][串]
  LAYOUT.recipeTabs.forEach((t) => {
    const active = state.recipeChain === t.chain;
    px.fillStyle = PAL.ink;
    px.fillRect(t.x, t.y, t.w, t.h);
    px.fillStyle = active
      ? (t.chain === 'p' ? PAL.wheatGold : t.chain === 's' ? PAL.teal : PAL.barnRed)
      : PAL.parchMid;
    px.fillRect(t.x + 1, t.y + 1, t.w - 2, t.h - 2);
  });

  // 5-tier horizontal sprite chain (Lv.1 -> Lv.5) for active chain!
  const list = CHAINS[state.recipeChain] || CHAINS.p;
  list.forEach((id, idx) => {
    const sx = 37 + idx * 39;
    px.drawImage(FOOD_SPRITES[id], 0, 0, 18, 18, sx, rb.y + 7, 18, 18);
    if (idx < 4) {
      px.fillStyle = state.recipeChain === 's' ? PAL.tealDark : state.recipeChain === 'k' ? PAL.barnRed : PAL.woodMid;
      px.fillRect(sx + 21, rb.y + 15, 11, 2);
      px.fillRect(sx + 30, rb.y + 14, 2, 4);
    }
  });
}

function drawGriddleAndControlsPixel() {
  drawTimberWall();
  const bb = LAYOUT.boardBox;
  drawWoodBox(px, bb.x, bb.y, bb.w, bb.h, PAL.parchMid);

  const activeId = state.drag ? state.drag.id : (state.selectedSlot >= 0 ? state.grid[state.selectedSlot]?.id : null);
  const activeSlot = state.drag ? state.drag.slot : state.selectedSlot;

  for (let i = 0; i < 9; i++) {
    const r = slotRect(i);
    const cell = state.grid[i];
    let slotState = 'normal';
    if (i === activeSlot) slotState = 'selected';
    else if (cell && activeId && cell.id === activeId && ITEMS[cell.id].next) slotState = 'merge';
    else if (cell && state.customers.some((c) => c && !c.isImp && c.want === cell.id)) slotState = 'serve';
    drawIronSlot(px, r.x, r.y, r.w, r.h, slotState, state.tick);

    if (cell && !(state.drag && state.drag.moved && state.drag.slot === i)) {
      const spr = FOOD_SPRITES[cell.id];
      const info = ITEMS[cell.id];
      const scalePop = 1 + cell.bounce * 0.25;
      const drawW = Math.round(28 * scalePop);
      const drawH = Math.round(28 * scalePop);
      const ix = Math.round(r.x + (r.w - drawW) / 2);
      const iy = Math.round(r.y + (r.h - drawH) / 2 - 4);
      px.drawImage(spr, 0, 0, spr.width, spr.height, ix, iy, drawW, drawH);

      for (let s = 0; s < info.lv; s++) {
        px.fillStyle = PAL.ink;
        px.fillRect(r.x + r.w - 6 - s * 4, r.y + 3, 4, 4);
        px.fillStyle = info.lv >= 5 ? PAL.barnBright : info.lv === 4 ? PAL.wheatCream : PAL.wheatGold;
        px.fillRect(r.x + r.w - 5 - s * 4, r.y + 4, 2, 2);
      }
    }
  }

  for (const s of state.steams) {
    px.fillStyle = s.color;
    px.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
  }

  const bp = LAYOUT.btnPancake;
  drawWoodBtn(px, bp.x, bp.y, bp.w, bp.h, 'gold', state.pressedBtn === 'p');
  px.drawImage(UI_SPRITES.ladle, bp.x + 3, bp.y + 12 + (state.pressedBtn === 'p' ? 1 : 0));

  const bs = LAYOUT.btnSoup;
  drawWoodBtn(px, bs.x, bs.y, bs.w, bs.h, 'teal', state.pressedBtn === 's');
  px.drawImage(UI_SPRITES.soupLadle, bs.x + 3, bs.y + 12 + (state.pressedBtn === 's' ? 1 : 0));

  const bk = LAYOUT.btnSkewer;
  const kUnlocked = isSkewerUnlocked();
  drawWoodBtn(px, bk.x, bk.y, bk.w, bk.h, kUnlocked ? 'red' : 'wood', state.pressedBtn === 'k');
  px.drawImage(kUnlocked ? UI_SPRITES.skewerIcon : UI_SPRITES.lock, bk.x + 4, bk.y + 12 + (state.pressedBtn === 'k' ? 1 : 0));

  const bt = LAYOUT.btnTrash;
  drawWoodBtn(px, bt.x, bt.y, bt.w, bt.h, 'wood', state.pressedBtn === 'trash');
  px.drawImage(UI_SPRITES.trash, bt.x + 11, bt.y + 7 + (state.pressedBtn === 'trash' ? 1 : 0));

  drawRecipeStripPixel();

  // Interactive Tutorial pulsing arrow & Skip button!
  if (state.tutorial.active) {
    const bob = Math.round(Math.sin(state.tick * 0.16) * 3);
    const sk = LAYOUT.skipTutBtn;
    drawWoodBtn(px, sk.x, sk.y, sk.w, sk.h, 'red', false);

    if (state.tutorial.step === 0) {
      px.drawImage(UI_SPRITES.arrowDown, bp.x + bp.w / 2 - 5, bp.y - 14 + bob);
    } else if (state.tutorial.step === 1) {
      const r0 = slotRect(0);
      const r1 = slotRect(1);
      px.drawImage(UI_SPRITES.arrowDown, r0.x + r0.w / 2 - 5, r0.y - 10 + bob);
      // Dotted golden merge guide arrow from slot 0 to slot 1
      px.fillStyle = PAL.wheatCream;
      for (let x = r0.x + r0.w - 4; x < r1.x + 14; x += 4) {
        px.fillRect(x, r0.y + 20, 2, 2);
      }
    } else if (state.tutorial.step === 2 || state.tutorial.step === 3) {
      px.drawImage(UI_SPRITES.arrowDown, 115, 62 + bob);
    }
  }

  if (state.drag && state.drag.moved) {
    const spr = FOOD_SPRITES[state.drag.id];
    px.drawImage(spr, 0, 0, spr.width, spr.height, Math.round(state.drag.x - 16), Math.round(state.drag.y - 16), 32, 32);
  }
}

function drawVfxPixel() {
  for (const pad of state.paddles) {
    const p = 1 - pad.life / pad.maxLife;
    const ox = Math.round(pad.x - 8 + Math.sin(p * Math.PI) * 8);
    const oy = Math.round(pad.y - 12 - Math.cos(p * Math.PI) * 6);
    px.drawImage(UI_SPRITES.paddle, 0, 0, 14, 13, ox, oy, 22, 20);
  }
  for (const p of state.particles) {
    px.fillStyle = p.color;
    px.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
}

// ============================================================================
// UI Rectangles for All Menus (Title / Stages / Lobby / Leaderboard / Results)
// ============================================================================
const TITLE_UI = {
  nickBtn:    { x: 162, y: 188, w: 56, h: 18 },
  stagesBtn:  { x: 20,  y: 214, w: 200, h: 36 },
  pvpBtn:     { x: 20,  y: 256, w: 200, h: 36 },
  lbBtn:      { x: 20,  y: 298, w: 96,  h: 32 },
  tutBtn:     { x: 124, y: 298, w: 96,  h: 32 },
};

const STAGES_UI = {
  cards: STAGES.map((_, i) => ({ x: 18, y: 84 + i * 45, w: 204, h: 41 })),
  backBtn: { x: 64, y: 360, w: 112, h: 30 },
};

const LOBBY_UI = {
  quickBtn:   { x: 24, y: 150, w: 192, h: 38 },
  createBtn:  { x: 24, y: 196, w: 192, h: 38 },
  joinBtn:    { x: 24, y: 242, w: 192, h: 38 },
  backBtn:    { x: 64, y: 334, w: 112, h: 30 },
  // Matching & Room wait
  aiBtn:      { x: 32, y: 236, w: 176, h: 36 },
  copyBtn:    { x: 32, y: 236, w: 176, h: 36 },
  cancelBtn:  { x: 64, y: 286, w: 112, h: 30 },
  // Keypad buttons (0-9, clear, back, confirm)
  keys: [
    '1','2','3','4','5','6','7','8','9','清','0','删'
  ].map((k, i) => ({
    key: k,
    x: 34 + (i % 3) * 58,
    y: 166 + Math.floor(i / 3) * 32,
    w: 52,
    h: 28,
  })),
  confirmJoin: { x: 28, y: 300, w: 112, h: 30 },
  keypadBack:  { x: 146, y: 300, w: 66, h: 30 },
};

const LB_UI = {
  tabs: [
    { id: 'all',   label: '全服总榜', x: 16,  y: 90, w: 66, h: 24 },
    { id: 'daily', label: '今日热榜', x: 87,  y: 90, w: 66, h: 24 },
    { id: 'pvp',   label: '1V1胜场',  x: 158, y: 90, w: 66, h: 24 },
  ],
  refreshBtn: { x: 24,  y: 364, w: 88, h: 28 },
  backBtn:    { x: 128, y: 364, w: 88, h: 28 },
};

const CLEAR_UI = {
  cards: [
    { x: 18, y: 152, w: 204, h: 46 },
    { x: 18, y: 202, w: 204, h: 46 },
    { x: 18, y: 252, w: 204, h: 46 },
  ],
  nextBtn: { x: 20,  y: 314, w: 116, h: 34 },
  lbBtn:   { x: 142, y: 314, w: 78,  h: 34 },
};

const RESULT_UI = {
  primaryBtn: { x: 22,  y: 304, w: 94, h: 34 },
  secondBtn:  { x: 124, y: 304, w: 94, h: 34 },
  homeBtn:    { x: 64,  y: 344, w: 112, h: 26 },
};

// --- Overlay Pixel Drawers ---
function drawTitlePixel() {
  drawTimberWall();
  const frame = Math.floor(state.tick / 18) % 2;
  px.drawImage(GHOST_SPRITES.judge[frame], 0, 0, 20, 20, 100, 122, 40, 40);
  px.drawImage(GHOST_SPRITES.student[frame], 0, 0, 20, 20, 32, 126, 36, 36);
  px.drawImage(GHOST_SPRITES.imp[frame], 0, 0, 20, 20, 172, 126, 36, 36);

  drawWoodBox(px, 10, 180, 220, 196, PAL.parchment);
  drawWoodBtn(px, TITLE_UI.nickBtn.x, TITLE_UI.nickBtn.y, TITLE_UI.nickBtn.w, TITLE_UI.nickBtn.h, 'wood', state.pressedBtn === 'nick');
  drawWoodBtn(px, TITLE_UI.stagesBtn.x, TITLE_UI.stagesBtn.y, TITLE_UI.stagesBtn.w, TITLE_UI.stagesBtn.h, 'gold', state.pressedBtn === 'stages');
  px.drawImage(FOOD_SPRITES.p4, 0, 0, 18, 18, 28, 220, 22, 22);
  drawWoodBtn(px, TITLE_UI.pvpBtn.x, TITLE_UI.pvpBtn.y, TITLE_UI.pvpBtn.w, TITLE_UI.pvpBtn.h, 'teal', state.pressedBtn === 'pvp');
  px.drawImage(UI_SPRITES.swords, 0, 0, 10, 8, 30, 266, 18, 14);
  drawWoodBtn(px, TITLE_UI.lbBtn.x, TITLE_UI.lbBtn.y, TITLE_UI.lbBtn.w, TITLE_UI.lbBtn.h, 'wood', state.pressedBtn === 'lb');
  px.drawImage(UI_SPRITES.trophy, 0, 0, 10, 8, 26, 307, 14, 12);
  drawWoodBtn(px, TITLE_UI.tutBtn.x, TITLE_UI.tutBtn.y, TITLE_UI.tutBtn.w, TITLE_UI.tutBtn.h, 'red', state.pressedBtn === 'tut');
  px.drawImage(UI_SPRITES.paddle, 0, 0, 14, 13, 130, 305, 16, 15);
  drawRecipeStripPixel();
}

function drawStagesPixel() {
  px.fillStyle = 'rgba(18, 34, 62, 0.78)';
  px.fillRect(0, 0, VW, VH);
  drawWoodBox(px, 10, 52, 220, 352, PAL.parchment);
  STAGES_UI.cards.forEach((c, i) => {
    const stg = STAGES[i];
    const unlocked = stg.id <= state.unlockedStage;
    drawWoodBtn(px, c.x, c.y, c.w, c.h, unlocked ? 'wood' : 'red', state.pressedBtn === `stg${i}`);
    const stars = state.stageStars[stg.id] || 0;
    if (!unlocked) {
      px.drawImage(UI_SPRITES.lock, c.x + c.w - 18, c.y + 15);
    } else {
      for (let s = 0; s < 3; s++) {
        px.drawImage(s < stars ? UI_SPRITES.starBig : UI_SPRITES.starDim, c.x + c.w - 36 + s * 10, c.y + 15);
      }
    }
  });
  drawWoodBtn(px, STAGES_UI.backBtn.x, STAGES_UI.backBtn.y, STAGES_UI.backBtn.w, STAGES_UI.backBtn.h, 'gold', state.pressedBtn === 'back');
}

function drawLobbyPixel() {
  px.fillStyle = 'rgba(18, 34, 62, 0.8)';
  px.fillRect(0, 0, VW, VH);
  drawWoodBox(px, 12, 68, 216, 312, PAL.parchment);

  if (state.lobbyTab === 'menu') {
    drawWoodBtn(px, LOBBY_UI.quickBtn.x, LOBBY_UI.quickBtn.y, LOBBY_UI.quickBtn.w, LOBBY_UI.quickBtn.h, 'gold', state.pressedBtn === 'quick');
    drawWoodBtn(px, LOBBY_UI.createBtn.x, LOBBY_UI.createBtn.y, LOBBY_UI.createBtn.w, LOBBY_UI.createBtn.h, 'teal', state.pressedBtn === 'create');
    drawWoodBtn(px, LOBBY_UI.joinBtn.x, LOBBY_UI.joinBtn.y, LOBBY_UI.joinBtn.w, LOBBY_UI.joinBtn.h, 'wood', state.pressedBtn === 'join');
    drawWoodBtn(px, LOBBY_UI.backBtn.x, LOBBY_UI.backBtn.y, LOBBY_UI.backBtn.w, LOBBY_UI.backBtn.h, 'red', state.pressedBtn === 'back');
  } else if (state.lobbyTab === 'matching') {
    const f = Math.floor(state.tick / 14) % 2;
    px.drawImage(GHOST_SPRITES.imp[f], 0, 0, 20, 20, 100, 146, 40, 40);
    drawWoodBtn(px, LOBBY_UI.aiBtn.x, LOBBY_UI.aiBtn.y, LOBBY_UI.aiBtn.w, LOBBY_UI.aiBtn.h, 'gold', state.pressedBtn === 'ai');
    drawWoodBtn(px, LOBBY_UI.cancelBtn.x, LOBBY_UI.cancelBtn.y, LOBBY_UI.cancelBtn.w, LOBBY_UI.cancelBtn.h, 'red', state.pressedBtn === 'cancel');
  } else if (state.lobbyTab === 'room_wait') {
    drawWoodBox(px, 46, 140, 148, 44, PAL.barnDark);
    drawWoodBtn(px, LOBBY_UI.copyBtn.x, LOBBY_UI.copyBtn.y, LOBBY_UI.copyBtn.w, LOBBY_UI.copyBtn.h, 'teal', state.pressedBtn === 'copy');
    drawWoodBtn(px, LOBBY_UI.cancelBtn.x, LOBBY_UI.cancelBtn.y, LOBBY_UI.cancelBtn.w, LOBBY_UI.cancelBtn.h, 'red', state.pressedBtn === 'cancel');
  } else if (state.lobbyTab === 'keypad') {
    drawWoodBox(px, 46, 118, 148, 36, PAL.barnDark);
    LOBBY_UI.keys.forEach((k) => {
      drawWoodBtn(px, k.x, k.y, k.w, k.h, k.key === '清' || k.key === '删' ? 'red' : 'wood', state.pressedBtn === `k_${k.key}`);
    });
    drawWoodBtn(px, LOBBY_UI.confirmJoin.x, LOBBY_UI.confirmJoin.y, LOBBY_UI.confirmJoin.w, LOBBY_UI.confirmJoin.h, 'gold', state.pressedBtn === 'confirmJoin');
    drawWoodBtn(px, LOBBY_UI.keypadBack.x, LOBBY_UI.keypadBack.y, LOBBY_UI.keypadBack.w, LOBBY_UI.keypadBack.h, 'red', state.pressedBtn === 'keypadBack');
  }
}

function drawLeaderboardPixel() {
  px.fillStyle = 'rgba(18, 34, 62, 0.82)';
  px.fillRect(0, 0, VW, VH);
  drawWoodBox(px, 10, 52, 220, 352, PAL.parchment);

  LB_UI.tabs.forEach((t) => {
    drawWoodBtn(px, t.x, t.y, t.w, t.h, state.lbTab === t.id ? 'gold' : 'wood', false);
  });

  // Scroll well
  drawWoodBox(px, 16, 118, 208, 212, PAL.parchMid);
  // Highlight rows
  const shown = state.lbEntries.slice(0, 8);
  shown.forEach((row, i) => {
    const ry = 125 + i * 24;
    const isMe = row.player_id === net.playerId;
    px.fillStyle = isMe ? '#FFE69C' : (i % 2 === 0 ? PAL.parchment : '#E9CE99');
    px.fillRect(21, ry, 198, 21);
    // Rank medal badge
    const medalCol = i === 0 ? PAL.wheatGold : i === 1 ? '#C7D3DF' : i === 2 ? '#C87643' : PAL.woodMid;
    px.fillStyle = PAL.ink; px.fillRect(24, ry + 3, 16, 15);
    px.fillStyle = medalCol; px.fillRect(25, ry + 4, 14, 13);
  });

  // Footer own rank box
  drawWoodBox(px, 16, 333, 208, 26, PAL.barnDark);
  drawWoodBtn(px, LB_UI.refreshBtn.x, LB_UI.refreshBtn.y, LB_UI.refreshBtn.w, LB_UI.refreshBtn.h, 'teal', state.pressedBtn === 'refresh');
  drawWoodBtn(px, LB_UI.backBtn.x, LB_UI.backBtn.y, LB_UI.backBtn.w, LB_UI.backBtn.h, 'gold', state.pressedBtn === 'back');
}

function drawStageClearPixel() {
  px.fillStyle = 'rgba(18, 34, 62, 0.78)';
  px.fillRect(0, 0, VW, VH);
  drawWoodBox(px, 10, 54, 220, 308, PAL.parchment);

  // 3 big stars!
  for (let s = 0; s < 3; s++) {
    px.drawImage(s < state.earnedStars ? UI_SPRITES.starBig : UI_SPRITES.starDim, 0, 0, 9, 8, 84 + s * 26, 88, 20, 18);
  }

  CLEAR_UI.cards.forEach((c, idx) => {
    const u = UPGRADES[idx];
    const lv = state.upgrades[u.id];
    const cost = Math.round(u.baseCost * (1 + lv * 0.6));
    const canBuy = lv < 3 && state.gold >= cost;
    drawWoodBtn(px, c.x, c.y, c.w, c.h, canBuy ? 'wood' : 'red', state.pressedBtn === `up${idx}`);
    const icon = idx === 0 ? FOOD_SPRITES.p3 : idx === 1 ? UI_SPRITES.coin[0] : UI_SPRITES.lanternRed;
    px.drawImage(icon, c.x + 8, c.y + Math.floor((c.h - icon.height) / 2));
  });

  drawWoodBtn(px, CLEAR_UI.nextBtn.x, CLEAR_UI.nextBtn.y, CLEAR_UI.nextBtn.w, CLEAR_UI.nextBtn.h, 'gold', state.pressedBtn === 'next');
  drawWoodBtn(px, CLEAR_UI.lbBtn.x, CLEAR_UI.lbBtn.y, CLEAR_UI.lbBtn.w, CLEAR_UI.lbBtn.h, 'teal', state.pressedBtn === 'lb');
}

function drawResultPixel(isPvp) {
  px.fillStyle = 'rgba(18, 34, 62, 0.8)';
  px.fillRect(0, 0, VW, VH);
  drawWoodBox(px, 14, 82, 212, 298, PAL.parchment);
  if (isPvp) {
    px.drawImage(UI_SPRITES.trophy, 0, 0, 10, 8, 100, 122, 40, 32);
  } else {
    px.drawImage(FOOD_SPRITES.p4, 0, 0, 18, 18, 98, 118, 44, 44);
  }
  drawWoodBtn(px, RESULT_UI.primaryBtn.x, RESULT_UI.primaryBtn.y, RESULT_UI.primaryBtn.w, RESULT_UI.primaryBtn.h, 'gold', state.pressedBtn === 'res1');
  drawWoodBtn(px, RESULT_UI.secondBtn.x, RESULT_UI.secondBtn.y, RESULT_UI.secondBtn.w, RESULT_UI.secondBtn.h, 'teal', state.pressedBtn === 'res2');
  drawWoodBtn(px, RESULT_UI.homeBtn.x, RESULT_UI.homeBtn.y, RESULT_UI.homeBtn.w, RESULT_UI.homeBtn.h, 'wood', state.pressedBtn === 'home');
}

// ============================================================================
// Pass 2: Sharp 3× Chinese Text Layer
// ============================================================================
function renderTextLayer() {
  if (state.screen === 'title' || state.screen === 'play' || state.screen === 'lobby' || state.screen === 'pvpresult' || state.screen === 'gameover') {
    drawText('鬼门关煎饼摊', 120, 49, 31, PAL.wheatCream, 'center', PAL.ink, PAL.ink);
  }

  if (state.screen === 'play') {
    if (state.playMode === 'pvp') {
      drawText(`${Math.ceil(state.timeLeft)}s`, 17, 12, 20, state.timeLeft <= 15 ? PAL.barnBright : PAL.wheatCream, 'left', PAL.ink);
      drawText(`我 ${state.stageGold}`, 46, 12, 18, PAL.wheatCream, 'left', PAL.ink);
      drawText(`${state.pvp.rivalScore} 敌`, 176, 12, 18, PAL.wheatCream, 'right', PAL.ink);
      drawText('嘲讽', LAYOUT.tauntBtn.x + 12.5, LAYOUT.tauntBtn.y + 8, 16, PAL.ink, 'center');
      if (state.pvp.emoteTimer > 0) {
        drawText(state.pvp.emoteText, 120, 68, 22, PAL.wheatLight, 'center', PAL.ink, PAL.ink);
      }
    } else {
      const stg = currentStage();
      drawText(state.tutorial.active ? '新手教学' : `关${stg.id} ${Math.ceil(state.timeLeft)}s`, 17, 12, 20, state.timeLeft <= 15 && !state.tutorial.active ? PAL.barnBright : PAL.wheatCream, 'left', PAL.ink);
      drawText(state.tutorial.active ? `${state.stageGold}` : `${state.stageGold}/${stg.target}`, 90, 12, 20, state.stageGold >= stg.target ? PAL.meadowLight : PAL.wheatLight, 'left', PAL.ink);
    }

    for (let i = 0; i < 3; i++) {
      const c = state.customers[i];
      if (!c) continue;
      const slot = LAYOUT.custSlots[i];
      const cx = slot.x + slot.w / 2;
      drawText(c.name, cx, LAYOUT.counterY + 13, 18, c.vip ? PAL.wheatLight : PAL.wheatCream, 'center', PAL.ink, PAL.ink);
      if (c.isImp) drawText('点我拍飞!', cx, slot.y + 22, 19, PAL.crimson, 'center');
      else drawText(ITEMS[c.want].name, cx, slot.y - 10, 17, PAL.wheatCream, 'center', PAL.ink, PAL.ink);
    }

    drawText(state.banner.text, state.tutorial.active ? 98 : 120, 186, 18, PAL.woodDark, 'center');
    if (state.tutorial.active) {
      drawText('跳过', LAYOUT.skipTutBtn.x + 20, LAYOUT.skipTutBtn.y + 6, 16, PAL.wheatCream, 'center');
    }

    for (let i = 0; i < 9; i++) {
      const cell = state.grid[i];
      if (!cell || (state.drag && state.drag.moved && state.drag.slot === i)) continue;
      const r = slotRect(i);
      drawText(ITEMS[cell.id].name, r.x + r.w / 2, r.y + r.h - 6, 17, PAL.wheatCream, 'center', PAL.ink);
    }

    const dyP = state.pressedBtn === 'p' ? 1 : 0;
    const dyS = state.pressedBtn === 's' ? 1 : 0;
    const dyK = state.pressedBtn === 'k' ? 1 : 0;
    const dyT = state.pressedBtn === 'trash' ? 1 : 0;
    drawText('摊面饼', LAYOUT.btnPancake.x + 38, LAYOUT.btnPancake.y + 13 + dyP, 22, PAL.ink, 'center');
    drawText('素面皮', LAYOUT.btnPancake.x + 38, LAYOUT.btnPancake.y + 26 + dyP, 15, PAL.woodDark, 'center');

    drawText('熬忘情', LAYOUT.btnSoup.x + 38, LAYOUT.btnSoup.y + 13 + dyS, 22, PAL.white, 'center', PAL.harborDeep);
    drawText('淡忘水', LAYOUT.btnSoup.x + 38, LAYOUT.btnSoup.y + 26 + dyS, 15, PAL.wheatCream, 'center');

    const kUnlocked = isSkewerUnlocked();
    drawText(kUnlocked ? '烤阴串' : '2关开', LAYOUT.btnSkewer.x + 38, LAYOUT.btnSkewer.y + 13 + dyK, 22, kUnlocked ? PAL.wheatCream : PAL.parchShadow, 'center', PAL.ink);
    drawText(kUnlocked ? '素面筋' : '烧烤炉', LAYOUT.btnSkewer.x + 38, LAYOUT.btnSkewer.y + 26 + dyK, 15, PAL.parchment, 'center');

    drawText('倒掉', LAYOUT.btnTrash.x + 16, LAYOUT.btnTrash.y + 25 + dyT, 16, PAL.wheatCream, 'center', PAL.ink);

    // 5-tier recipe strip labels
    LAYOUT.recipeTabs.forEach((t) => {
      drawText(t.label, t.x + t.w / 2, t.y + t.h / 2, 16, state.recipeChain === t.chain ? PAL.white : PAL.woodDark, 'center');
    });
    const rList = CHAINS[state.recipeChain] || CHAINS.p;
    rList.forEach((id, idx) => {
      const sx = 37 + idx * 39 + 9;
      drawText(`L${idx + 1}`, sx, LAYOUT.recipeBar.y + 30, 14, PAL.woodDark, 'center');
    });

    for (const f of state.floats) {
      ctx.globalAlpha = Math.min(1, f.life / 18);
      drawText(f.text, f.x, f.y, 26, f.color, 'center', PAL.ink, PAL.ink);
      ctx.globalAlpha = 1;
    }
  } else if (state.screen === 'title') {
    drawText(`摊主：${net.nickname}`, 20, 197, 20, PAL.woodDark, 'left');
    drawText('换名', TITLE_UI.nickBtn.x + 28, TITLE_UI.nickBtn.y + 9, 17, PAL.wheatCream, 'center', PAL.ink);
    drawText('闯关模式（6大夜市关卡）', 130, 232, 24, PAL.ink, 'center', PAL.wheatLight);
    drawText('1V1 联机互坑对战', 130, 274, 24, PAL.white, 'center', PAL.harborDeep);
    drawText('全服榜', 76, 314, 22, PAL.wheatCream, 'center', PAL.ink);
    drawText('新手教程', 180, 314, 21, PAL.wheatCream, 'center', PAL.ink);
    const totalStars = Object.values(state.stageStars).reduce((a, b) => a + b, 0);
    drawText(`已集星：${totalStars}/18  ·  3链15道菜`, 120, 354, 19, PAL.barnRed, 'center');
    LAYOUT.recipeTabs.forEach((t) => {
      drawText(t.label, t.x + t.w / 2, t.y + t.h / 2, 16, state.recipeChain === t.chain ? PAL.white : PAL.woodDark, 'center');
    });
    (CHAINS[state.recipeChain] || CHAINS.p).forEach((id, idx) => {
      drawText(`L${idx + 1}`, 37 + idx * 39 + 9, LAYOUT.recipeBar.y + 30, 14, PAL.woodDark, 'center');
    });
  } else if (state.screen === 'stages') {
    drawText('选择夜市关卡（慢→快）', 120, 68, 26, PAL.barnRed, 'center');
    STAGES_UI.cards.forEach((c, i) => {
      const stg = STAGES[i];
      const unlocked = stg.id <= state.unlockedStage;
      drawText(stg.title, c.x + 9, c.y + 13, 19, unlocked ? PAL.wheatCream : PAL.parchShadow, 'left', PAL.ink);
      drawText(`${stg.desc} · 目标${stg.target}`, c.x + 9, c.y + 28, 15, unlocked ? PAL.parchment : PAL.parchShadow, 'left', PAL.ink);
    });
    drawText('返回主页', 120, 375, 24, PAL.ink, 'center');
  } else if (state.screen === 'lobby') {
    drawText('1V1 实时摆摊互坑大厅', 120, 92, 26, PAL.barnRed, 'center');
    drawText('合成Lv.3/4大菜→直接给对手派霸王餐小鬼！', 120, 114, 17, PAL.woodDark, 'center');

    if (state.lobbyTab === 'menu') {
      drawText('快速匹配（在线真人）', 120, 169, 24, PAL.ink, 'center');
      drawText('创建好友房（生成房号）', 120, 215, 23, PAL.white, 'center', PAL.harborDeep);
      drawText('输入 4 位房号加入', 120, 261, 23, PAL.wheatCream, 'center', PAL.ink);
      if (state.lobbyMsg) drawText(state.lobbyMsg, 120, 304, 18, PAL.barnRed, 'center');
      drawText('返回主页', 120, 349, 22, PAL.wheatCream, 'center', PAL.ink);
    } else if (state.lobbyTab === 'matching') {
      drawText(`正在寻找在线摊主… ${Math.floor(state.matchWaitSec)}s`, 120, 202, 21, PAL.woodDark, 'center');
      drawText('不想等？立刻挑战夜市宿敌', 120, 254, 21, PAL.ink, 'center');
      drawText('取消匹配', 120, 301, 21, PAL.wheatCream, 'center', PAL.ink);
    } else if (state.lobbyTab === 'room_wait') {
      drawText(`房间号：#${state.pvp.roomCode}`, 120, 162, 32, PAL.wheatLight, 'center', PAL.ink);
      drawText('等待好友输入房号或点链接加入…', 120, 206, 19, PAL.woodDark, 'center');
      if (state.lobbyMsg) drawText(state.lobbyMsg, 120, 224, 17, PAL.meadowDark, 'center');
      drawText('复制邀请链接发给好友', 120, 254, 21, PAL.white, 'center', PAL.harborDeep);
      drawText('退出房间', 120, 301, 21, PAL.wheatCream, 'center', PAL.ink);
    } else if (state.lobbyTab === 'keypad') {
      drawText(state.keypadInput.padEnd(4, '_').split('').join(' '), 120, 136, 30, PAL.wheatLight, 'center', PAL.ink);
      LOBBY_UI.keys.forEach((k) => {
        drawText(k.key, k.x + k.w / 2, k.y + k.h / 2, 24, PAL.wheatCream, 'center', PAL.ink);
      });
      drawText('加入房间', LOBBY_UI.confirmJoin.x + 56, LOBBY_UI.confirmJoin.y + 15, 22, PAL.ink, 'center');
      drawText('返回', LOBBY_UI.keypadBack.x + 33, LOBBY_UI.keypadBack.y + 15, 22, PAL.wheatCream, 'center', PAL.ink);
    }
  } else if (state.screen === 'leaderboard') {
    drawText('鬼门关全服排行榜', 120, 71, 28, PAL.barnRed, 'center');
    LB_UI.tabs.forEach((t) => {
      drawText(t.label, t.x + t.w / 2, t.y + 12, 19, state.lbTab === t.id ? PAL.ink : PAL.wheatCream, 'center');
    });

    if (state.lbLoading) {
      drawText('正在拉取全服战绩…', 120, 220, 22, PAL.woodDark, 'center');
    } else if (state.lbError) {
      drawText(state.lbError, 120, 220, 20, PAL.barnRed, 'center');
    } else if (!state.lbEntries.length) {
      drawText('今日榜虚位以待，快去霸榜！', 120, 220, 20, PAL.woodDark, 'center');
    } else {
      state.lbEntries.slice(0, 8).forEach((row, i) => {
        const ry = 135 + i * 24;
        drawText(`${i + 1}`, 32, ry, 20, i < 3 ? PAL.ink : PAL.wheatCream, 'center');
        drawText(String(row.nickname || '神秘摊主').slice(0, 9), 46, ry, 19, PAL.ink, 'left');
        const val = state.lbTab === 'pvp'
          ? `${row.wins}胜 ${row.losses}负`
          : `${row.score}功德`;
        drawText(val, 214, ry, 19, PAL.barnRed, 'right');
      });
    }

    const meText = state.lbMe
      ? `我的排名：第 ${state.lbMe.rank} 名（${state.lbTab === 'pvp' ? `${state.lbMe.wins}胜` : `${state.lbMe.score}功德`}）`
      : `摊主：${net.nickname}（打完一局即自动上榜）`;
    drawText(meText, 120, 346, 18, PAL.wheatCream, 'center', PAL.ink);
    drawText('刷新榜单', LB_UI.refreshBtn.x + 44, LB_UI.refreshBtn.y + 14, 21, PAL.white, 'center', PAL.harborDeep);
    drawText('返回主页', LB_UI.backBtn.x + 44, LB_UI.backBtn.y + 14, 21, PAL.ink, 'center');
  } else if (state.screen === 'stageclear') {
    const stg = currentStage();
    drawText(`第 ${stg.id} 关通关！`, 120, 72, 28, PAL.barnRed, 'center');
    const rk = state.lastRankInfo ? ` · 超过全服 ${state.lastRankInfo.beatPercent}% 摊主!` : '';
    drawText(`本关功德：${state.stageGold}${rk}`, 120, 122, 18, PAL.woodDark, 'center');
    drawText(`可用升级功德：${state.gold}（点击下方升级摊位）`, 120, 140, 17, PAL.barnRed, 'center');

    CLEAR_UI.cards.forEach((c, idx) => {
      const u = UPGRADES[idx];
      const lv = state.upgrades[u.id];
      const cost = Math.round(u.baseCost * (1 + lv * 0.6));
      drawText(`${u.name} Lv.${lv}/3`, c.x + 34, c.y + 15, 21, PAL.wheatCream, 'left', PAL.ink);
      drawText(u.desc, c.x + 34, c.y + 32, 16, PAL.parchment, 'left', PAL.ink);
      drawText(lv >= 3 ? '已满' : `${cost}功德`, c.x + c.w - 8, c.y + 23, 19, lv >= 3 ? PAL.meadowLight : PAL.wheatLight, 'right', PAL.ink);
    });

    const nextLabel = stg.id < STAGES.length ? `进入第 ${stg.id + 1} 关` : '再冲第 6 关';
    drawText(nextLabel, CLEAR_UI.nextBtn.x + 58, CLEAR_UI.nextBtn.y + 17, 23, PAL.ink, 'center');
    drawText('全服榜', CLEAR_UI.lbBtn.x + 39, CLEAR_UI.lbBtn.y + 17, 22, PAL.white, 'center', PAL.harborDeep);
  } else if (state.screen === 'pvpresult') {
    const title = state.pvp.result === 'win' ? '1V1 大获全胜！' : state.pvp.result === 'loss' ? '惜败一筹，再战！' : '势均力敌，平局！';
    drawText(title, 120, 102, 28, state.pvp.result === 'win' ? PAL.meadowDark : PAL.barnRed, 'center');
    drawText(`我方「${net.nickname}」：${state.stageGold} 功德`, 120, 182, 21, PAL.ink, 'center');
    drawText(`对手「${state.pvp.rivalName}」：${state.pvp.rivalScore} 功德`, 120, 208, 21, PAL.barnRed, 'center');
    drawText(`互坑战况：派出 ${state.pvp.sentImps} 只小鬼 · 抵御 ${state.pvp.recvImps} 只`, 120, 236, 18, PAL.woodDark, 'center');
    if (state.lastRankInfo) {
      drawText(`已同步全服榜：排名第 ${state.lastRankInfo.rank}（超${state.lastRankInfo.beatPercent}%）`, 120, 264, 18, PAL.meadowDark, 'center');
    }
    drawText('再来一局', RESULT_UI.primaryBtn.x + 47, RESULT_UI.primaryBtn.y + 17, 23, PAL.ink, 'center');
    drawText('全服排行榜', RESULT_UI.secondBtn.x + 47, RESULT_UI.secondBtn.y + 17, 21, PAL.white, 'center', PAL.harborDeep);
    drawText('返回主页', RESULT_UI.homeBtn.x + 56, RESULT_UI.homeBtn.y + 13, 20, PAL.wheatCream, 'center', PAL.ink);
  } else if (state.screen === 'gameover') {
    const stg = currentStage();
    drawText('差一点点就通关啦！', 120, 102, 26, PAL.barnRed, 'center');
    drawText(`${stg.title}`, 120, 182, 21, PAL.woodDark, 'center');
    drawText(`本关功德：${state.stageGold} / 目标 ${stg.target}`, 120, 210, 22, PAL.ink, 'center');
    drawText(`出单数：${state.served} 单`, 120, 236, 20, PAL.woodDark, 'center');
    if (state.lastRankInfo) {
      drawText(`全服排名：第 ${state.lastRankInfo.rank} 名（超 ${state.lastRankInfo.beatPercent}%）`, 120, 264, 18, PAL.meadowDark, 'center');
    }
    drawText('重新挑战', RESULT_UI.primaryBtn.x + 47, RESULT_UI.primaryBtn.y + 17, 23, PAL.ink, 'center');
    drawText('保存海报', RESULT_UI.secondBtn.x + 47, RESULT_UI.secondBtn.y + 17, 23, PAL.white, 'center', PAL.harborDeep);
    drawText('返回主页', RESULT_UI.homeBtn.x + 56, RESULT_UI.homeBtn.y + 13, 20, PAL.wheatCream, 'center', PAL.ink);
  }
}

// ============================================================================
// Master Render
// ============================================================================
function render() {
  px.clearRect(0, 0, VW, VH);
  drawHudPixel();
  drawNightMarketBackdrop();

  if (state.screen === 'play') {
    drawCustomersPixel();
    drawGriddleAndControlsPixel();
    drawVfxPixel();
  } else if (state.screen === 'title') {
    drawTitlePixel();
  } else if (state.screen === 'stages') {
    drawTitlePixel();
    drawStagesPixel();
  } else if (state.screen === 'lobby') {
    drawTitlePixel();
    drawLobbyPixel();
  } else if (state.screen === 'leaderboard') {
    drawTitlePixel();
    drawLeaderboardPixel();
  } else if (state.screen === 'stageclear') {
    drawCustomersPixel();
    drawGriddleAndControlsPixel();
    drawStageClearPixel();
  } else if (state.screen === 'pvpresult') {
    drawCustomersPixel();
    drawGriddleAndControlsPixel();
    drawResultPixel(true);
  } else if (state.screen === 'gameover') {
    drawCustomersPixel();
    drawGriddleAndControlsPixel();
    drawResultPixel(false);
  }

  ctx.clearRect(0, 0, CW, CH);
  const sx = state.shake > 0 ? Math.round((Math.random() - 0.5) * state.shake * 2) * SCALE : 0;
  const sy = state.shake > 0 ? Math.round((Math.random() - 0.5) * state.shake * 2) * SCALE : 0;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pxCanvas, 0, 0, VW, VH, sx, sy, CW, CH);

  ctx.save();
  ctx.translate(sx, sy);
  renderTextLayer();
  ctx.restore();
}

function loop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// ============================================================================
// Pointer Input
// ============================================================================
function getVirtualPos(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = e.clientX !== undefined ? e.clientX : e.touches[0].clientX;
  const cy = e.clientY !== undefined ? e.clientY : e.touches[0].clientY;
  return {
    x: ((cx - rect.left) / rect.width) * VW,
    y: ((cy - rect.top) / rect.height) * VH,
  };
}
function hit(pt, box) {
  return pt.x >= box.x && pt.x <= box.x + box.w && pt.y >= box.y && pt.y <= box.y + box.h;
}

canvas.addEventListener('pointerdown', async (e) => {
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  const pt = getVirtualPos(e);

  if (hit(pt, LAYOUT.muteBtn)) {
    state.pressedBtn = 'mute';
    sfx.muted = !sfx.muted;
    if (!sfx.muted) sfx.click();
    return;
  }

  if (state.screen === 'title') {
    if (hit(pt, TITLE_UI.nickBtn)) {
      state.pressedBtn = 'nick';
      net.cycleNickname();
      sfx.click();
    } else if (hit(pt, TITLE_UI.stagesBtn)) {
      state.pressedBtn = 'stages';
      sfx.click();
      if (!state.tutDone) startTutorial();
      else state.screen = 'stages';
    } else if (hit(pt, TITLE_UI.pvpBtn)) {
      state.pressedBtn = 'pvp';
      state.lobbyTab = 'menu';
      state.lobbyMsg = '';
      state.screen = 'lobby';
      sfx.click();
    } else if (hit(pt, TITLE_UI.lbBtn)) {
      state.pressedBtn = 'lb';
      sfx.click();
      openLeaderboard('all');
    } else if (hit(pt, TITLE_UI.tutBtn)) {
      state.pressedBtn = 'tut';
      startTutorial();
    } else if (hit(pt, LAYOUT.recipeBar)) {
      // Allow clicking recipe strip tabs on title screen too!
      const hitTab = LAYOUT.recipeTabs.find((t) => hit(pt, t));
      if (hitTab) state.recipeChain = hitTab.chain;
      else state.recipeChain = state.recipeChain === 'p' ? 's' : state.recipeChain === 's' ? 'k' : 'p';
      sfx.click();
    }
    return;
  }

  if (state.screen === 'stages') {
    for (let i = 0; i < STAGES_UI.cards.length; i++) {
      if (hit(pt, STAGES_UI.cards[i])) {
        const stg = STAGES[i];
        if (stg.id <= state.unlockedStage) {
          state.pressedBtn = `stg${i}`;
          startStage(stg.id);
        } else {
          sfx.fail();
        }
        return;
      }
    }
    if (hit(pt, STAGES_UI.backBtn)) {
      state.pressedBtn = 'back';
      state.screen = 'title';
      sfx.click();
    }
    return;
  }

  if (state.screen === 'lobby') {
    if (state.lobbyTab === 'menu') {
      if (hit(pt, LOBBY_UI.quickBtn)) {
        state.pressedBtn = 'quick';
        state.lobbyTab = 'matching';
        state.matchWaitSec = 0;
        state.lobbyMsg = '';
        net.connectQueue();
        sfx.click();
      } else if (hit(pt, LOBBY_UI.createBtn)) {
        state.pressedBtn = 'create';
        state.lobbyMsg = '正在创建联机房间…';
        sfx.click();
        try {
          const code = await net.createRoom();
          state.pvp.roomCode = code;
          state.lobbyTab = 'room_wait';
          state.lobbyMsg = '';
          net.joinRoom(code);
        } catch {
          state.lobbyMsg = '建房失败，请重试';
        }
      } else if (hit(pt, LOBBY_UI.joinBtn)) {
        state.pressedBtn = 'join';
        state.keypadInput = '';
        state.lobbyTab = 'keypad';
        sfx.click();
      } else if (hit(pt, LOBBY_UI.backBtn)) {
        state.pressedBtn = 'back';
        net.disconnect();
        state.screen = 'title';
        sfx.click();
      }
    } else if (state.lobbyTab === 'matching') {
      if (hit(pt, LOBBY_UI.aiBtn)) {
        state.pressedBtn = 'ai';
        net.disconnect();
        startPvpMatch({
          roomCode: 'NPC1',
          seed: `AI${Math.floor(1000 + Math.random() * 8999)}`,
          rivalName: '宿敌·孟婆大弟子',
          isAiRival: true,
          durationSec: 75,
        });
      } else if (hit(pt, LOBBY_UI.cancelBtn)) {
        state.pressedBtn = 'cancel';
        net.disconnect();
        state.lobbyTab = 'menu';
        sfx.click();
      }
    } else if (state.lobbyTab === 'room_wait') {
      if (hit(pt, LOBBY_UI.copyBtn)) {
        state.pressedBtn = 'copy';
        const invite = `${window.location.origin}${window.location.pathname}?room=${state.pvp.roomCode}`;
        if (navigator.clipboard) navigator.clipboard.writeText(invite).catch(() => {});
        state.lobbyMsg = `已复制链接（房号 #${state.pvp.roomCode}）`;
        sfx.serve();
      } else if (hit(pt, LOBBY_UI.cancelBtn)) {
        state.pressedBtn = 'cancel';
        net.disconnect();
        state.lobbyTab = 'menu';
        sfx.click();
      }
    } else if (state.lobbyTab === 'keypad') {
      for (const k of LOBBY_UI.keys) {
        if (hit(pt, k)) {
          state.pressedBtn = `k_${k.key}`;
          sfx.click();
          if (k.key === '清') state.keypadInput = '';
          else if (k.key === '删') state.keypadInput = state.keypadInput.slice(0, -1);
          else if (state.keypadInput.length < 4) state.keypadInput += k.key;
          return;
        }
      }
      if (hit(pt, LOBBY_UI.confirmJoin) && state.keypadInput.length === 4) {
        state.pressedBtn = 'confirmJoin';
        state.pvp.roomCode = state.keypadInput;
        state.lobbyTab = 'room_wait';
        state.lobbyMsg = '正在连接房间…';
        net.joinRoom(state.keypadInput);
        sfx.click();
      } else if (hit(pt, LOBBY_UI.keypadBack)) {
        state.pressedBtn = 'keypadBack';
        state.lobbyTab = 'menu';
        sfx.click();
      }
    }
    return;
  }

  if (state.screen === 'leaderboard') {
    for (const t of LB_UI.tabs) {
      if (hit(pt, t)) {
        sfx.click();
        openLeaderboard(t.id);
        return;
      }
    }
    if (hit(pt, LB_UI.refreshBtn)) {
      state.pressedBtn = 'refresh';
      sfx.click();
      openLeaderboard(state.lbTab);
    } else if (hit(pt, LB_UI.backBtn)) {
      state.pressedBtn = 'back';
      state.screen = 'title';
      sfx.click();
    }
    return;
  }

  if (state.screen === 'stageclear') {
    for (let i = 0; i < CLEAR_UI.cards.length; i++) {
      if (hit(pt, CLEAR_UI.cards[i])) {
        state.pressedBtn = `up${i}`;
        buyUpgrade(i);
        return;
      }
    }
    if (hit(pt, CLEAR_UI.nextBtn)) {
      state.pressedBtn = 'next';
      startStage(Math.min(STAGES.length, state.stageId + 1));
    } else if (hit(pt, CLEAR_UI.lbBtn)) {
      state.pressedBtn = 'lb';
      openLeaderboard('all');
    }
    return;
  }

  if (state.screen === 'pvpresult' || state.screen === 'gameover') {
    if (hit(pt, RESULT_UI.primaryBtn)) {
      state.pressedBtn = 'res1';
      if (state.screen === 'pvpresult') {
        state.lobbyTab = 'menu';
        state.screen = 'lobby';
      } else {
        startStage(state.stageId);
      }
    } else if (hit(pt, RESULT_UI.secondBtn)) {
      state.pressedBtn = 'res2';
      if (state.screen === 'pvpresult') openLeaderboard('pvp');
      else exportPixelPoster();
    } else if (hit(pt, RESULT_UI.homeBtn)) {
      state.pressedBtn = 'home';
      state.screen = 'title';
      sfx.click();
    }
    return;
  }

  // === PLAY SCREEN ===
  if (state.tutorial.active && hit(pt, LAYOUT.skipTutBtn)) {
    finishTutorial();
    return;
  }

  if (state.playMode === 'pvp' && hit(pt, LAYOUT.tauntBtn)) {
    state.pressedBtn = 'taunt';
    const msg = TAUNTS[state.pvp.tauntIdx % TAUNTS.length];
    state.pvp.tauntIdx += 1;
    addFloat(msg, 120, 68, PAL.wheatLight);
    if (!state.pvp.isAiRival) net.sendEmote(msg);
    sfx.click();
    return;
  }

  if (hit(pt, LAYOUT.btnPancake)) {
    state.pressedBtn = 'p';
    spawnIngredient('p');
    return;
  }
  if (hit(pt, LAYOUT.btnSoup)) {
    state.pressedBtn = 's';
    spawnIngredient('s');
    return;
  }
  if (hit(pt, LAYOUT.btnSkewer)) {
    state.pressedBtn = 'k';
    spawnIngredient('k');
    return;
  }
  if (hit(pt, LAYOUT.btnTrash)) {
    state.pressedBtn = 'trash';
    discardSelected();
    return;
  }
  if (hit(pt, LAYOUT.recipeBar)) {
    const hitTab = LAYOUT.recipeTabs.find((t) => hit(pt, t));
    if (hitTab) state.recipeChain = hitTab.chain;
    else state.recipeChain = state.recipeChain === 'p' ? 's' : state.recipeChain === 's' ? 'k' : 'p';
    sfx.click();
    return;
  }

  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    if (!c) continue;
    const hitBox = { x: LAYOUT.custSlots[i].x, y: LAYOUT.custSlots[i].y - 12, w: LAYOUT.custSlots[i].w, h: LAYOUT.custSlots[i].h + 24 };
    if (hit(pt, hitBox)) {
      if (c.isImp) {
        bonkImp(i);
        return;
      }
      if (state.selectedSlot >= 0 && state.grid[state.selectedSlot]?.id === c.want) {
        tryServeCustomer(state.selectedSlot, i);
        return;
      }
      const matchIdx = state.grid.findIndex((g) => g && g.id === c.want);
      if (matchIdx >= 0) tryServeCustomer(matchIdx, i);
      else {
        setBanner(`${c.name}要「${ITEMS[c.want].name}」，先在灶台合成吧！`, 2);
        sfx.click();
      }
      return;
    }
  }

  for (let i = 0; i < 9; i++) {
    if (hit(pt, slotRect(i))) {
      const cell = state.grid[i];
      if (cell) {
        state.drag = { slot: i, id: cell.id, x: pt.x, y: pt.y, startX: pt.x, startY: pt.y, moved: false };
      } else if (state.selectedSlot >= 0) {
        tryMerge(state.selectedSlot, i);
      }
      return;
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!state.drag) return;
  const pt = getVirtualPos(e);
  state.drag.x = pt.x;
  state.drag.y = pt.y;
  if (Math.hypot(pt.x - state.drag.startX, pt.y - state.drag.startY) > 6) {
    state.drag.moved = true;
  }
});

canvas.addEventListener('pointerup', (e) => {
  state.pressedBtn = null;
  if (!state.drag) return;
  const drag = state.drag;
  state.drag = null;
  const pt = getVirtualPos(e);

  if (drag.moved) {
    if (hit(pt, LAYOUT.btnTrash)) {
      discardSelected(drag.slot);
      return;
    }
    for (let i = 0; i < 3; i++) {
      const hitBox = { x: LAYOUT.custSlots[i].x, y: LAYOUT.custSlots[i].y - 12, w: LAYOUT.custSlots[i].w, h: LAYOUT.custSlots[i].h + 24 };
      if (state.customers[i] && hit(pt, hitBox)) {
        tryServeCustomer(drag.slot, i);
        return;
      }
    }
    for (let i = 0; i < 9; i++) {
      if (hit(pt, slotRect(i))) {
        if (!tryMerge(drag.slot, i) && !state.tutorial.active) {
          if (i !== drag.slot && state.grid[i]) {
            const tmp = state.grid[i];
            state.grid[i] = state.grid[drag.slot];
            state.grid[drag.slot] = tmp;
            state.selectedSlot = i;
            sfx.click();
          }
        }
        return;
      }
    }
    return;
  }

  const i = drag.slot;
  const now = performance.now();
  if (state.lastTapSlot === i && now - state.lastTapTime < 340) {
    const ci = state.customers.findIndex((c) => c && !c.isImp && c.want === state.grid[i]?.id);
    if (ci >= 0) {
      tryServeCustomer(i, ci);
      state.lastTapSlot = -1;
      return;
    }
  }
  state.lastTapSlot = i;
  state.lastTapTime = now;

  if (state.selectedSlot === -1) {
    state.selectedSlot = i;
    sfx.click();
  } else if (state.selectedSlot === i) {
    const ci = state.customers.findIndex((c) => c && !c.isImp && c.want === state.grid[i]?.id);
    if (ci >= 0) tryServeCustomer(i, ci);
    else state.selectedSlot = -1;
  } else {
    if (!tryMerge(state.selectedSlot, i)) {
      state.selectedSlot = i;
      sfx.click();
    }
  }
});

// Auto-join friend room if opened via ?room=8842 invite link!
const urlRoom = new URLSearchParams(window.location.search).get('room');
if (urlRoom && /^\d{4}$/.test(urlRoom)) {
  state.screen = 'lobby';
  state.lobbyTab = 'room_wait';
  state.pvp.roomCode = urlRoom;
  state.lobbyMsg = `正在加入好友房间 #${urlRoom}…`;
  net.joinRoom(urlRoom);
}

window.__GP_DEBUG__ = {
  getState: () => ({
    screen: state.screen,
    playMode: state.playMode,
    stageId: state.stageId,
    tutorial: state.tutorial,
    stageGold: state.stageGold,
    pvp: state.pvp,
    lbEntries: state.lbEntries.length,
  }),
  openScreen: (s) => {
    if (s === 'leaderboard') openLeaderboard('all');
    else if (s === 'tutorial') startTutorial();
    else if (s === 'pvp_ai') startPvpMatch({ roomCode: 'AI88', seed: 'AI88', rivalName: '宿敌·孟婆大弟子', isAiRival: true, durationSec: 75 });
    else state.screen = s;
  },
  triggerSabotageDemo: () => receiveSabotage('黑白无常拼单王', 1, '忘情辣煎饼'),
};

requestAnimationFrame(loop);
