// ============================================================================
// 《鬼门关合成煎饼摊》v2.0 — 16-Bit Stardew Night Market Edition (Pure Canvas 2D)
// Virtual Pixel Grid: 240 × 426 (3× integer upscale to 720 × 1278)
// Zero emojis · Zero HTML cards · Strict 4-color night-market palette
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

const VW = 240;
const VH = 426;
const SCALE = 3;
const CW = VW * SCALE; // 720
const CH = VH * SCALE; // 1278

// Seeded PRNG for deterministic friend challenges (#GM88 etc.)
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

const SEEDS = ['GM88', '7749', '2026', '9960'];

const ITEMS = {
  p1: { id: 'p1', chain: 'p', lv: 1, name: '素面皮',     next: 'p2', price: 10 },
  p2: { id: 'p2', chain: 'p', lv: 2, name: '加蛋葱油饼', next: 'p3', price: 24 },
  p3: { id: 'p3', chain: 'p', lv: 3, name: '忘情辣煎饼', next: 'p4', price: 58 },
  p4: { id: 'p4', chain: 'p', lv: 4, name: '至尊金箔卷', next: null, price: 135 },
  s1: { id: 's1', chain: 's', lv: 1, name: '淡忘水',     next: 's2', price: 10 },
  s2: { id: 's2', chain: 's', lv: 2, name: '孟婆汤',     next: 's3', price: 24 },
  s3: { id: 's3', chain: 's', lv: 3, name: '断情美式',   next: 's4', price: 58 },
  s4: { id: 's4', chain: 's', lv: 4, name: 'VIP特调',    next: null, price: 135 },
};

const CUSTOMER_TYPES = [
  { key: 'student', name: '社恐大学生', lines: ['少放葱…算了随便', '不要香菜谢谢…', '刷冥币可以吗'] },
  { key: 'worker',  name: '加班卷王',   lines: ['快点！还要写PPT', '加双蛋提提神！', '喝完汤忘掉甲方面孔'] },
  { key: 'gamer',   name: '熬夜网瘾鬼', lines: ['再打一把就睡', '给我来口提神的', '边排位边啃煎饼'] },
  { key: 'judge',   name: '大户判官',   lines: ['本官赏双倍功德！', '来份顶配的！', '火候不错，重重有赏'], vip: true },
];

const UPGRADES = [
  { id: 'fire',    name: '猛火铁板', desc: '出摊25%直接出Lv.2', baseCost: 60 },
  { id: 'cilantro', name: '香菜招财', desc: '每单功德收益 +30%', baseCost: 75 },
  { id: 'incense', name: '定魂香炉', desc: '客人耐心减缓 25%',  baseCost: 65 },
];

// Layout geometry in virtual pixels (240 × 426)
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
  gridOrigin: { x: 18, y: 196, cell: 42, gapX: 20, gapY: 4 },
  // 3×3 centered inside boardBox: 3*64 + 2*6 = 204? Let's make slots chunky 62×42!
  slotW: 62,
  slotH: 43,
  slotGapX: 7,
  slotGapY: 5,
  slotStartX: 20,
  slotStartY: 193,

  // Bottom action buttons
  btnPancake: { x: 8,   y: 342, w: 88, h: 36 },
  btnSoup:    { x: 100, y: 342, w: 88, h: 36 },
  btnTrash:   { x: 192, y: 342, w: 40, h: 36 },
  recipeBar:  { x: 8,   y: 382, w: 224, h: 38 },
  muteBtn:    { x: 214, y: 4,   w: 20, h: 16 },
};

// ============================================================================
// Game State
// ============================================================================
const state = {
  screen: 'title', // 'title' | 'play' | 'shop' | 'gameover'
  tick: 0,
  seedIdx: 0,
  rng: makeRng('GM88'),
  night: 1,
  timeLeft: 60,
  maxTime: 60,
  gold: 0,
  totalGold: 0,
  served: 0,
  combo: 0,
  lives: 3,
  maxLives: 3,
  bestGold: Number(localStorage.getItem('gp_pixel_best') || 0),
  upgrades: { fire: 0, cilantro: 0, incense: 0 },

  // 9 griddle slots (null or { id, bounce, spawnTick })
  grid: Array(9).fill(null),
  selectedSlot: -1,
  lastTapSlot: -1,
  lastTapTime: 0,

  // Dragging
  drag: null, // { slot, id, x, y, startX, startY, moved }

  // 3 customer slots
  customers: [null, null, null],
  spawnTimer: 1.0,
  impCooldown: 12,

  // Juice / FX
  shake: 0,
  particles: [],
  floats: [],    // { text, x, y, vy, life, maxLife, color }
  paddles: [],   // { x, y, life, maxLife }
  banner: { text: '点击下方按钮摊饼或熬汤，两份相同可合成升级！', timer: 4 },
  pressedBtn: null,

  // Ambient world particles (stars & fireflies)
  stars: [],
  fireflies: [],
  steams: [],
};

// Pre-generate static stars & fireflies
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

// Crisp pixel-snapped Chinese text helper (rendered at 3× scale over 1× pixel world)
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
// Core Gameplay Logic
// ============================================================================
function setBanner(text, sec = 2.6) {
  state.banner.text = text;
  state.banner.timer = sec;
}

function addFloat(text, vx, vy, color = PAL.wheatLight) {
  state.floats.push({ text, x: vx, y: vy, vy: -0.35, life: 54, maxLife: 54, color });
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

function startNewRun() {
  state.rng = makeRng(SEEDS[state.seedIdx]);
  state.night = 1;
  state.gold = 0;
  state.totalGold = 0;
  state.served = 0;
  state.combo = 0;
  state.lives = 3;
  state.upgrades = { fire: 0, cilantro: 0, incense: 0 };
  startNight(1);
}

function startNight(nightNum) {
  state.screen = 'play';
  state.night = nightNum;
  state.maxTime = 55 + Math.min(20, (nightNum - 1) * 5);
  state.timeLeft = state.maxTime;
  state.grid = Array(9).fill(null);
  state.customers = [null, null, null];
  state.selectedSlot = -1;
  state.drag = null;
  state.combo = 0;
  state.spawnTimer = 0.6;
  state.impCooldown = Math.max(9, 16 - nightNum * 1.5);
  // Give player 2 starter items so board feels alive right away!
  state.grid[0] = { id: 'p1', bounce: 1 };
  state.grid[1] = { id: 'p1', bounce: 1 };
  state.grid[3] = { id: 's1', bounce: 1 };
  spawnCustomer(1);
  setBanner(`第 ${nightNum} 夜开摊！拖合或点击相同食材升级`, 3.2);
  sfx.click();
}

function pickOrderItem() {
  const r = state.rng();
  const isSoup = state.rng() > 0.52;
  const prefix = isSoup ? 's' : 'p';
  const n = state.night;
  let lv = 1;
  if (n === 1) {
    lv = r < 0.35 ? 1 : r < 0.85 ? 2 : 3;
  } else if (n === 2) {
    lv = r < 0.15 ? 1 : r < 0.58 ? 2 : r < 0.92 ? 3 : 4;
  } else {
    lv = r < 0.32 ? 2 : r < 0.76 ? 3 : 4;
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
    state.customers[idx] = {
      type: 'imp',
      name: '霸王餐小鬼',
      line: '嘿嘿白嫖一份就跑！',
      isImp: true,
      want: null,
      patience: 9.5,
      maxPatience: 9.5,
      enterY: 16,
      hitFlash: 0,
    };
    setBanner('警报！霸王餐小鬼混进来了，快点他挥桃木拍！', 3);
    sfx.fail();
    return;
  }

  // Pick customer archetype (Judge more frequent on later nights / rush hour)
  const rush = state.timeLeft <= 15;
  const vipChance = 0.14 + state.night * 0.04 + (rush ? 0.1 : 0);
  const pool = state.rng() < vipChance
    ? CUSTOMER_TYPES[3]
    : CUSTOMER_TYPES[Math.floor(state.rng() * 3)];
  const want = pickOrderItem();
  const lv = ITEMS[want].lv;
  const basePatience = (18 + lv * 5.5 - Math.min(4, state.night * 0.8)) * (1 + state.upgrades.incense * 0.25);

  state.customers[idx] = {
    type: pool.key,
    name: pool.name,
    line: pool.lines[Math.floor(state.rng() * pool.lines.length)],
    vip: !!pool.vip,
    isImp: false,
    want,
    patience: basePatience,
    maxPatience: basePatience,
    enterY: 16,
    hitFlash: 0,
  };
}

function spawnIngredient(chain) {
  const empty = state.grid.findIndex((g) => !g);
  if (empty === -1) {
    setBanner('灶台满啦！先合成升级或点右边木桶倒掉', 2);
    sfx.fail();
    state.shake = 4;
    return;
  }
  const boostChance = state.upgrades.fire * 0.25;
  const lv = state.rng() < boostChance ? 2 : 1;
  const id = `${chain}${lv}`;
  state.grid[empty] = { id, bounce: 1 };
  const rect = slotRect(empty);
  spawnBurst(rect.x + rect.w / 2, rect.y + rect.h / 2, chain === 'p' ? PAL.wheatLight : PAL.tealLight, 6);
  sfx.cook();
  if (lv === 2) addFloat('猛火Lv.2!', rect.x + rect.w / 2, rect.y + 4, PAL.wheatLight);
}

function tryMerge(fromIdx, toIdx) {
  if (fromIdx === toIdx) return false;
  const a = state.grid[fromIdx];
  const b = state.grid[toIdx];
  if (!a) return false;
  if (!b) {
    // Move to empty slot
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
    spawnBurst(rect.x + rect.w / 2, rect.y + rect.h / 2, PAL.wheatLight, 14);
    addFloat(`合成 ${info.name}!`, rect.x + rect.w / 2, rect.y + 6, PAL.wheatCream);
    setBanner(`合成成功！升级为 Lv.${info.lv}「${info.name}」`, 2.2);
    state.shake = 3;
    sfx.merge(info.lv);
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
  // Serve success!
  const info = ITEMS[item.id];
  state.combo += 1;
  const mult = (cust.vip ? 2 : 1) * (1 + state.upgrades.cilantro * 0.3) * (1 + Math.min(0.5, (state.combo - 1) * 0.1));
  const reward = Math.round(info.price * mult);
  state.gold += reward;
  state.totalGold += reward;
  state.served += 1;
  if (state.totalGold > state.bestGold) {
    state.bestGold = state.totalGold;
    localStorage.setItem('gp_pixel_best', String(state.bestGold));
  }
  state.grid[slotIdx] = null;
  state.selectedSlot = -1;
  state.customers[custIdx] = null;

  const cRect = LAYOUT.custSlots[custIdx];
  spawnBurst(cRect.x + cRect.w / 2, cRect.y + 38, PAL.wheatLight, 16);
  addFloat(`+${reward}功德`, cRect.x + cRect.w / 2, cRect.y + 18, PAL.wheatLight);
  if (state.combo >= 2) {
    addFloat(`${state.combo}连单!`, cRect.x + cRect.w / 2, cRect.y + 32, PAL.meadowLight);
  }
  setBanner(`${cust.name}满意离开！+${reward} 功德`, 2.2);
  sfx.serve();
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
  const bonus = 30 + state.night * 5;
  state.gold += bonus;
  state.totalGold += bonus;
  if (state.totalGold > state.bestGold) {
    state.bestGold = state.totalGold;
    localStorage.setItem('gp_pixel_best', String(state.bestGold));
  }
  addFloat(`啪! +${bonus}`, cx, cRect.y + 16, PAL.wheatLight);
  setBanner(`桃木拍精准命中！赶跑霸王餐小鬼 +${bonus}功德`, 2.5);
  state.customers[custIdx] = null;
  state.shake = 7;
  sfx.bonk();
}

function discardSelected(slotIdx = state.selectedSlot) {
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
  if (lv >= 3) {
    setBanner(`${u.name} 已满级！`, 1.8);
    return;
  }
  if (state.gold < cost) {
    sfx.fail();
    return;
  }
  state.gold -= cost;
  state.upgrades[u.id] += 1;
  sfx.serve();
}

function exportPixelPoster() {
  const rank = state.totalGold >= 800 ? '阴间米其林五星摊神'
    : state.totalGold >= 450 ? '鬼门关金勺主理人'
    : state.totalGold >= 200 ? '夜市稳健烤饼王'
    : '鬼门关实习小摊主';

  const link = document.createElement('a');
  link.download = `ghost-pancake-pixel-${SEEDS[state.seedIdx]}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  setBanner(`已保存像素战绩海报（${rank}）`, 3);
}

// ============================================================================
// Update Loop (Fixed 60fps logic)
// ============================================================================
let lastTs = 0;
function update(dt) {
  state.tick += 1;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.5);
  if (state.banner.timer > 0) state.banner.timer = Math.max(0, state.banner.timer - dt);

  // Ambient fireflies
  for (const f of state.fireflies) {
    f.x += f.vx;
    f.phase += 0.04;
    if (f.x < -4) f.x = VW + 4;
    if (f.x > VW + 4) f.x = -4;
  }

  // Rising pixel steam from griddle items
  if (state.screen === 'play' && state.tick % 9 === 0) {
    state.grid.forEach((cell, i) => {
      if (cell && Math.random() < 0.35) {
        const r = slotRect(i);
        state.steams.push({
          x: r.x + 14 + Math.random() * (r.w - 28),
          y: r.y + 10,
          vy: -0.18 - Math.random() * 0.12,
          life: 28,
          maxLife: 28,
          color: cell.id.startsWith('s') ? PAL.tealLight : PAL.wheatCream,
        });
      }
    });
  }
  for (let i = state.steams.length - 1; i >= 0; i--) {
    const s = state.steams[i];
    s.y += s.vy;
    s.x += Math.sin(state.tick * 0.08 + i) * 0.1;
    s.life -= 1;
    if (s.life <= 0) state.steams.splice(i, 1);
  }

  // Particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life -= 1;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  // Floating popups
  for (let i = state.floats.length - 1; i >= 0; i--) {
    const f = state.floats[i];
    f.y += f.vy;
    f.life -= 1;
    if (f.life <= 0) state.floats.splice(i, 1);
  }

  // Paddles
  for (let i = state.paddles.length - 1; i >= 0; i--) {
    state.paddles[i].life -= 1;
    if (state.paddles[i].life <= 0) state.paddles.splice(i, 1);
  }

  // Grid item bounce decay
  for (const g of state.grid) {
    if (g && g.bounce > 0) g.bounce = Math.max(0, g.bounce - 0.09);
  }

  if (state.screen !== 'play') return;

  // Countdown timer
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.screen = 'shop';
    sfx.nightClear();
    return;
  }

  // Spawn customers
  const rush = state.timeLeft <= 15;
  state.spawnTimer -= dt;
  const activeCount = state.customers.filter(Boolean).length;
  if (state.spawnTimer <= 0 && activeCount < 3) {
    spawnCustomer();
    const baseGap = Math.max(2.6, 5.4 - state.night * 0.45);
    state.spawnTimer = rush ? baseGap * 0.65 : baseGap;
  }

  // Spawn 霸王餐小鬼 periodically
  state.impCooldown -= dt;
  if (state.impCooldown <= 0 && activeCount < 3 && !state.customers.some((c) => c && c.isImp)) {
    spawnCustomer(-1, true);
    state.impCooldown = Math.max(13, 21 - state.night * 1.5);
  }

  // Customer patience
  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    if (!c) continue;
    if (c.enterY > 0) c.enterY = Math.max(0, c.enterY - 1.2);
    c.patience -= dt;
    if (c.patience <= 0) {
      const cRect = LAYOUT.custSlots[i];
      if (c.isImp) {
        const steal = Math.min(state.gold, 20);
        state.gold -= steal;
        addFloat(`被白嫖-${steal}!`, cRect.x + cRect.w / 2, cRect.y + 20, PAL.barnBright);
        setBanner(`哎呀！霸王餐小鬼顺走 ${steal} 功德跑了！`, 2.5);
      } else {
        state.lives -= 1;
        state.combo = 0;
        addFloat('等急走了!', cRect.x + cRect.w / 2, cRect.y + 20, PAL.barnBright);
        setBanner(`${c.name}等太久气走了！口碑 -1`, 2.5);
      }
      state.customers[i] = null;
      state.shake = 6;
      sfx.fail();
      if (state.lives <= 0) {
        state.screen = 'gameover';
        return;
      }
    }
  }
}

// ============================================================================
// Pass 1: Draw Crisp 16-Bit Pixel World on 240 × 426 Buffer
// ============================================================================
function drawNightMarketBackdrop() {
  // 1. Bayer 2x2 dithered Harbor Blue night sky (Sheet 05 exact blues!)
  const topY = LAYOUT.sceneTop;
  const botY = LAYOUT.counterY;
  px.fillStyle = PAL.harborDeep;
  px.fillRect(0, topY, VW, 36);
  // Dither band 1
  px.fillStyle = PAL.harborMid;
  for (let y = topY + 26; y < topY + 36; y++) {
    for (let x = (y % 2); x < VW; x += 2) px.fillRect(x, y, 1, 1);
  }
  px.fillRect(0, topY + 36, VW, 44);
  // Dither band 2 into Harbor Blue #2A4E85
  px.fillStyle = PAL.harbor;
  for (let y = topY + 68; y < topY + 80; y++) {
    for (let x = (y % 2); x < VW; x += 2) px.fillRect(x, y, 1, 1);
  }
  px.fillRect(0, topY + 80, VW, botY - (topY + 80));

  // 2. Twinkling pixel stars
  for (const s of state.stars) {
    const twinkle = Math.floor((state.tick + s.phase) / 22) % 3;
    px.fillStyle = twinkle === 0 ? PAL.wheatCream : twinkle === 1 ? PAL.harborLight : PAL.wheatGold;
    px.fillRect(s.x, s.y, 1, 1);
    if (s.big && twinkle === 0) {
      px.fillStyle = PAL.harborLight;
      px.fillRect(s.x - 1, s.y, 1, 1);
      px.fillRect(s.x + 1, s.y, 1, 1);
      px.fillRect(s.x, s.y - 1, 1, 1);
      px.fillRect(s.x, s.y + 1, 1, 1);
    }
  }

  // 3. Glowing pixel crescent moon (upper right, cleanly below roof eaves!)
  const mx = 202, my = 58;
  px.fillStyle = PAL.harbor;
  px.fillRect(mx - 8, my - 8, 16, 16);
  px.fillStyle = PAL.wheatGold;
  px.fillRect(mx - 5, my - 5, 10, 10);
  px.fillStyle = PAL.wheatCream;
  px.fillRect(mx - 4, my - 4, 8, 8);
  // Crescent cutout
  px.fillStyle = PAL.harborMid;
  px.fillRect(mx - 1, my - 6, 7, 9);
  px.fillRect(mx, my - 4, 6, 7);

  // 4. Distant silhouettes: traditional curved pagoda roof + cozy night-market stalls across harbor
  px.fillStyle = '#182C50';
  // Left distant eaves
  px.fillRect(0, 96, 56, 64);
  px.fillRect(6, 88, 44, 8);
  px.fillRect(14, 82, 28, 6);
  px.fillRect(2, 92, 52, 4);
  // Center distant bridge/archway
  px.fillRect(66, 114, 108, 46);
  // Right distant pavilion
  px.fillRect(184, 92, 56, 68);
  px.fillRect(190, 84, 44, 8);
  px.fillRect(198, 78, 28, 6);
  // Tiny warm lit pixel windows in distant village (Stardew Nightlight magic!)
  px.fillStyle = PAL.wheatGold;
  const wins = [[16, 104], [28, 104], [202, 100], [216, 100], [202, 114], [216, 114]];
  for (const [wx, wy] of wins) {
    px.fillRect(wx, wy, 5, 6);
    px.fillStyle = PAL.wheatCream;
    px.fillRect(wx + 1, wy + 1, 2, 2);
    px.fillStyle = PAL.wheatGold;
  }

  // 5. Night-market wooden stall left & right pillars
  px.fillStyle = PAL.ink;
  px.fillRect(0, topY, 9, botY - topY);
  px.fillRect(VW - 9, topY, 9, botY - topY);
  px.fillStyle = PAL.woodMid;
  px.fillRect(1, topY, 7, botY - topY);
  px.fillRect(VW - 8, topY, 7, botY - topY);
  px.fillStyle = PAL.woodLit;
  px.fillRect(2, topY, 2, botY - topY);
  px.fillRect(VW - 7, topY, 2, botY - topY);

  // 6. Terracotta Barn-Red Tiled Stall Awning (Sheet 05 Barn Red #9E3E22!)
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
    // Scalloped tile bottom drip
    px.fillStyle = PAL.ink;
    px.fillRect(tx, roofY + 17, 12, 3);
    px.fillStyle = PAL.barnRed;
    px.fillRect(tx + 2, roofY + 17, 8, 2);
    px.fillStyle = PAL.wheatGold;
    px.fillRect(tx + 5, roofY + 18, 2, 1);
  }

  // 7. Hanging Wooden Signboard Plaque centered under eaves
  drawWoodBox(px, 54, roofY + 14, 132, 22, PAL.barnDark);

  // 8. Swaying Stardew Warm String Lights across the stall!
  const rush = state.screen === 'play' && state.timeLeft <= 15;
  const sway = Math.sin(state.tick * 0.04) * 1.4;
  // Draw pixel string curve left & right of signboard
  px.fillStyle = PAL.ink;
  for (let x = 9; x < VW - 9; x += 2) {
    const t = (x - 9) / (VW - 18);
    const sag = Math.sin(t * Math.PI) * 14 + sway * Math.sin(t * Math.PI);
    const wy = Math.round(roofY + 22 + sag);
    if (x < 52 || x > 188) px.fillRect(x, wy, 2, 1);
  }
  // Glowing warm bulbs along the string
  const bulbXs = [18, 32, 46, 194, 208, 222];
  bulbXs.forEach((bx, i) => {
    const t = (bx - 9) / (VW - 18);
    const sag = Math.sin(t * Math.PI) * 14 + sway * Math.sin(t * Math.PI);
    const by = Math.round(roofY + 23 + sag);
    const pulse = (Math.floor(state.tick / 14 + i) % 2) === 0;
    // Soft dithered warm halo
    px.fillStyle = rush ? PAL.barnBright : PAL.wheatGold;
    px.fillRect(bx - 2, by, 5, 1);
    px.fillRect(bx, by - 2, 1, 5);
    if (pulse) {
      px.fillRect(bx - 1, by - 1, 3, 3);
    }
    // Bright bulb core
    px.fillStyle = PAL.wheatCream;
    px.fillRect(bx, by, 2, 2);
  });

  // 9. Two swaying Barn-Red lanterns hanging from left & right beams
  const lanSway = Math.round(Math.sin(state.tick * 0.05) * 1.5);
  px.drawImage(UI_SPRITES.lanternRed, 10 + lanSway, roofY + 34);
  px.drawImage(UI_SPRITES.lanternRed, VW - 18 - lanSway, roofY + 34);

  // 10. Drifting golden fireflies & ghostly wisps
  for (const f of state.fireflies) {
    const fy = Math.round(f.y + Math.sin(f.phase) * 3);
    const bright = Math.sin(f.phase * 1.8) > 0;
    px.fillStyle = f.teal
      ? (bright ? PAL.tealLight : PAL.teal)
      : (bright ? PAL.wheatCream : PAL.wheatGold);
    px.fillRect(Math.round(f.x), fy, bright ? 2 : 1, bright ? 2 : 1);
  }

  // 11. Wooden Countertop Bar separating customers from griddle
  const cy = LAYOUT.counterY;
  px.fillStyle = PAL.ink;
  px.fillRect(0, cy, VW, 18);
  px.fillStyle = PAL.woodLit;
  px.fillRect(0, cy + 1, VW, 4);
  px.fillStyle = PAL.woodHi;
  px.fillRect(0, cy + 1, VW, 1);
  px.fillStyle = PAL.woodMid;
  px.fillRect(0, cy + 5, VW, 10);
  // Wood plank seams
  px.fillStyle = PAL.woodDark;
  for (let x = 24; x < VW; x += 48) {
    px.fillRect(x, cy + 5, 1, 10);
  }
  px.fillRect(0, cy + 14, VW, 3);

  // Tiny decorative condiment jars on the countertop edges (gives real stall atmosphere!)
  // Left oil jar + scallion bowl
  px.fillStyle = PAL.ink;
  px.fillRect(10, cy - 6, 7, 8);
  px.fillStyle = PAL.wheatGold;
  px.fillRect(11, cy - 5, 5, 6);
  px.fillStyle = PAL.wheatCream;
  px.fillRect(12, cy - 4, 2, 2);
  // Right chili jar
  px.fillStyle = PAL.ink;
  px.fillRect(VW - 17, cy - 6, 7, 8);
  px.fillStyle = PAL.barnBright;
  px.fillRect(VW - 16, cy - 5, 5, 6);
  px.fillStyle = PAL.meadowLight;
  px.fillRect(VW - 15, cy - 6, 3, 2);
}

function drawCustomersPixel() {
  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    const slot = LAYOUT.custSlots[i];
    const cx = Math.round(slot.x + slot.w / 2);

    if (!c) {
      // Subtle empty stool shadow behind counter
      px.fillStyle = PAL.harborMid;
      px.fillRect(cx - 12, LAYOUT.counterY - 3, 24, 3);
      continue;
    }

    const bobFrame = Math.floor((state.tick + i * 13) / 18) % 2;
    const sprArr = GHOST_SPRITES[c.type] || GHOST_SPRITES.student;
    const spr = sprArr[bobFrame];
    const urgent = c.patience / c.maxPatience < 0.3;
    const jitter = urgent ? ((state.tick % 4 < 2) ? -1 : 1) : 0;

    // Draw 2× scaled chunky pixel ghost standing behind wooden counter (40×40 virtual px)
    const gw = 40, gh = 40;
    const gx = Math.round(cx - gw / 2 + jitter);
    const gy = Math.round(LAYOUT.counterY - gh + 4 + c.enterY);
    px.drawImage(spr, 0, 0, spr.width, spr.height, gx, gy, gw, gh);

    // Speech bubble above customer (Stardew warm parchment bubble!)
    const bx = slot.x + 6;
    const by = slot.y - 6;
    const bw = slot.w - 12;
    const bh = 36;

    // Check if player currently has matching dish ready on griddle!
    const hasMatch = !c.isImp && state.grid.some((g) => g && g.id === c.want);
    const selMatch = !c.isImp && state.selectedSlot >= 0 && state.grid[state.selectedSlot]?.id === c.want;

    drawWoodBox(px, bx, by, bw, bh, c.isImp ? '#FFE0D6' : (selMatch ? '#FFF6D0' : PAL.parchment));
    // Bubble tail pointing down to customer
    px.fillStyle = PAL.ink;
    px.fillRect(cx - 3, by + bh - 1, 6, 3);
    px.fillStyle = PAL.parchment;
    px.fillRect(cx - 2, by + bh - 2, 4, 3);

    if (c.isImp) {
      // Bobbing peach-wood paddle icon inside bubble telling player to BONK!
      const bob = Math.floor(state.tick / 10) % 2 === 0 ? -1 : 1;
      px.drawImage(UI_SPRITES.paddle, cx - 7, by + 5 + bob);
    } else if (c.want) {
      const fs = FOOD_SPRITES[c.want];
      px.drawImage(fs, cx - 9, by + 5);
      // Level pips under food icon
      const lv = ITEMS[c.want].lv;
      for (let s = 0; s < lv; s++) {
        px.fillStyle = PAL.wheatDark;
        px.fillRect(cx - (lv * 4) / 2 + s * 4, by + 25, 3, 2);
        px.fillStyle = PAL.wheatGold;
        px.fillRect(cx - (lv * 4) / 2 + s * 4, by + 24, 3, 2);
      }
      // Ready-to-serve pulsing green pixel arrow!
      if (hasMatch) {
        const bounce = Math.floor(state.tick / 8) % 2;
        px.fillStyle = PAL.ink;
        px.fillRect(bx + bw - 9, by - 4 + bounce, 7, 5);
        px.fillStyle = PAL.meadowLight;
        px.fillRect(bx + bw - 8, by - 3 + bounce, 5, 3);
        px.fillRect(bx + bw - 6, by + bounce, 1, 2);
      }
    }

    // Patience Bar on top edge of counter right under customer
    const barW = 50;
    const barH = 5;
    const barX = Math.round(cx - barW / 2);
    const barY = LAYOUT.counterY + 4;
    const pct = Math.max(0, Math.min(1, c.patience / c.maxPatience));
    px.fillStyle = PAL.ink;
    px.fillRect(barX, barY, barW, barH);
    px.fillStyle = PAL.ironDark;
    px.fillRect(barX + 1, barY + 1, barW - 2, barH - 2);
    const fillW = Math.round((barW - 2) * pct);
    px.fillStyle = c.isImp ? PAL.barnBright : pct > 0.5 ? PAL.meadowLight : pct > 0.25 ? PAL.wheatGold : PAL.barnBright;
    px.fillRect(barX + 1, barY + 1, fillW, barH - 2);
  }
}

function drawHudPixel() {
  // Top Wooden Plank HUD Bar (Stardew exact wood tone)
  px.fillStyle = PAL.ink;
  px.fillRect(0, 0, VW, LAYOUT.hudH);
  px.fillStyle = PAL.woodMid;
  px.fillRect(0, 1, VW, LAYOUT.hudH - 2);
  px.fillStyle = PAL.woodLit;
  px.fillRect(0, 1, VW, 2);
  px.fillStyle = PAL.woodDark;
  px.fillRect(0, LAYOUT.hudH - 3, VW, 2);

  // Clock icon
  px.drawImage(UI_SPRITES.clock, 6, 8);

  // Spinning coin icon
  const coinFrame = Math.floor(state.tick / 16) % 2;
  px.drawImage(UI_SPRITES.coin[coinFrame], 88, 8);

  // 3 pixel hearts
  for (let i = 0; i < state.maxLives; i++) {
    px.drawImage(i < state.lives ? UI_SPRITES.heartFull : UI_SPRITES.heartEmpty, 162 + i * 11, 8);
  }

  // Mute button
  const mb = LAYOUT.muteBtn;
  drawWoodBtn(px, mb.x, mb.y, mb.w, mb.h, 'wood', state.pressedBtn === 'mute');
  px.drawImage(sfx.muted ? UI_SPRITES.soundOff : UI_SPRITES.soundOn, mb.x + 5, mb.y + 4);
}

function drawGriddleAndControlsPixel() {
  // Lower dark timber wall backdrop
  px.fillStyle = '#2B1610';
  px.fillRect(0, LAYOUT.sceneBot, VW, VH - LAYOUT.sceneBot);
  // Subtle horizontal wood paneling lines
  px.fillStyle = '#381D15';
  for (let y = LAYOUT.sceneBot + 8; y < VH; y += 12) {
    px.fillRect(0, y, VW, 1);
  }

  // Main 3x3 Stardew Wooden Craft Board framing the Cast-Iron Griddle
  const bb = LAYOUT.boardBox;
  drawWoodBox(px, bb.x, bb.y, bb.w, bb.h, PAL.parchMid);

  // Selected item id for highlighting mergeable buddies
  const activeId = state.drag ? state.drag.id : (state.selectedSlot >= 0 ? state.grid[state.selectedSlot]?.id : null);
  const activeSlot = state.drag ? state.drag.slot : state.selectedSlot;

  for (let i = 0; i < 9; i++) {
    const r = slotRect(i);
    const cell = state.grid[i];
    let slotState = 'normal';
    if (i === activeSlot) {
      slotState = 'selected';
    } else if (cell && activeId && cell.id === activeId && ITEMS[cell.id].next) {
      slotState = 'merge';
    } else if (cell && state.customers.some((c) => c && !c.isImp && c.want === cell.id)) {
      slotState = 'serve';
    }
    drawIronSlot(px, r.x, r.y, r.w, r.h, slotState, state.tick);

    // Draw food item inside slot (unless currently being dragged away)
    if (cell && !(state.drag && state.drag.moved && state.drag.slot === i)) {
      const spr = FOOD_SPRITES[cell.id];
      const info = ITEMS[cell.id];
      const scalePop = 1 + cell.bounce * 0.25;
      const drawW = Math.round(28 * scalePop);
      const drawH = Math.round(28 * scalePop);
      const ix = Math.round(r.x + (r.w - drawW) / 2);
      const iy = Math.round(r.y + (r.h - drawH) / 2 - 4);
      px.drawImage(spr, 0, 0, spr.width, spr.height, ix, iy, drawW, drawH);

      // Crisp pixel level stars top-right of slot
      for (let s = 0; s < info.lv; s++) {
        px.fillStyle = PAL.ink;
        px.fillRect(r.x + r.w - 6 - s * 5, r.y + 3, 4, 4);
        px.fillStyle = info.lv === 4 ? PAL.wheatCream : PAL.wheatGold;
        px.fillRect(r.x + r.w - 5 - s * 5, r.y + 4, 2, 2);
      }
    }
  }

  // Rising steam pixels
  for (const s of state.steams) {
    px.fillStyle = s.color;
    px.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
  }

  // Bottom 3 chunky Stardew action buttons
  const bp = LAYOUT.btnPancake;
  drawWoodBtn(px, bp.x, bp.y, bp.w, bp.h, 'gold', state.pressedBtn === 'p');
  px.drawImage(UI_SPRITES.ladle, bp.x + 6, bp.y + 12 + (state.pressedBtn === 'p' ? 1 : 0));

  const bs = LAYOUT.btnSoup;
  drawWoodBtn(px, bs.x, bs.y, bs.w, bs.h, 'teal', state.pressedBtn === 's');
  px.drawImage(UI_SPRITES.soupLadle, bs.x + 6, bs.y + 12 + (state.pressedBtn === 's' ? 1 : 0));

  const bt = LAYOUT.btnTrash;
  drawWoodBtn(px, bt.x, bt.y, bt.w, bt.h, 'red', state.pressedBtn === 'trash');
  px.drawImage(UI_SPRITES.trash, bt.x + 15, bt.y + 7 + (state.pressedBtn === 'trash' ? 1 : 0));

  // Bottom Visual Sprite Recipe Strip (Evenly spaced across full wooden bar!)
  const rb = LAYOUT.recipeBar;
  drawWoodBox(px, rb.x, rb.y, rb.w, rb.h, PAL.parchment);
  const pChain = ['p1', 'p2', 'p3', 'p4'];
  const sChain = ['s1', 's2', 's3', 's4'];
  pChain.forEach((id, idx) => {
    const sx = rb.x + 30 + idx * 54;
    px.drawImage(FOOD_SPRITES[id], 0, 0, 18, 18, sx, rb.y + 4, 14, 14);
    if (idx < 3) {
      px.fillStyle = PAL.woodMid;
      px.fillRect(sx + 22, rb.y + 10, 10, 2);
      px.fillRect(sx + 30, rb.y + 9, 2, 4);
    }
  });
  sChain.forEach((id, idx) => {
    const sx = rb.x + 30 + idx * 54;
    px.drawImage(FOOD_SPRITES[id], 0, 0, 18, 18, sx, rb.y + 19, 14, 14);
    if (idx < 3) {
      px.fillStyle = PAL.tealDark;
      px.fillRect(sx + 22, rb.y + 25, 10, 2);
      px.fillRect(sx + 30, rb.y + 24, 2, 4);
    }
  });

  // Dragging ghost sprite under finger
  if (state.drag && state.drag.moved) {
    const spr = FOOD_SPRITES[state.drag.id];
    px.drawImage(spr, 0, 0, spr.width, spr.height, Math.round(state.drag.x - 16), Math.round(state.drag.y - 16), 32, 32);
  }
}

function drawVfxPixel() {
  // Swinging peach-wood paddle VFX
  for (const pad of state.paddles) {
    const p = 1 - pad.life / pad.maxLife;
    const ox = Math.round(pad.x - 8 + Math.sin(p * Math.PI) * 8);
    const oy = Math.round(pad.y - 12 - Math.cos(p * Math.PI) * 6);
    px.drawImage(UI_SPRITES.paddle, 0, 0, 14, 13, ox, oy, 22, 20);
  }
  // Pixel starburst particles
  for (const p of state.particles) {
    px.fillStyle = p.color;
    px.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
}

// ============================================================================
// Modal Screens (Title / Night-End Shop / Game Over — All Stardew Wood UI!)
// ============================================================================
const TITLE_UI = {
  startBtn: { x: 40, y: 282, w: 160, h: 36 },
  seedBtn:  { x: 56, y: 238, w: 128, h: 28 },
};

const SHOP_UI = {
  cards: [
    { x: 20, y: 124, w: 200, h: 52 },
    { x: 20, y: 184, w: 200, h: 52 },
    { x: 20, y: 244, w: 200, h: 52 },
  ],
  nextBtn: { x: 42, y: 316, w: 156, h: 36 },
};

const OVER_UI = {
  retryBtn:  { x: 28, y: 292, w: 88, h: 34 },
  posterBtn: { x: 124, y: 292, w: 88, h: 34 },
};

function drawTitleOverlayPixel() {
  // Clean timber wall background below wooden counter (no overlapping play buttons!)
  px.fillStyle = '#2B1610';
  px.fillRect(0, LAYOUT.sceneBot, VW, VH - LAYOUT.sceneBot);
  px.fillStyle = '#381D15';
  for (let y = LAYOUT.sceneBot + 8; y < VH; y += 12) {
    px.fillRect(0, y, VW, 1);
  }

  // Cute welcoming ghosts standing behind counter
  const frame = Math.floor(state.tick / 18) % 2;
  px.drawImage(GHOST_SPRITES.judge[frame], 0, 0, 20, 20, 100, 122, 40, 40);
  px.drawImage(GHOST_SPRITES.student[frame], 0, 0, 20, 20, 32, 126, 36, 36);
  px.drawImage(GHOST_SPRITES.imp[frame], 0, 0, 20, 20, 172, 126, 36, 36);

  // Center Stardew wooden welcome plaque
  drawWoodBox(px, 14, 184, 212, 152, PAL.parchment);

  // Showcase two Lv.4 flagship sprites flanking title
  px.drawImage(FOOD_SPRITES.p4, 0, 0, 18, 18, 24, 196, 26, 26);
  px.drawImage(FOOD_SPRITES.s4, 0, 0, 18, 18, 190, 196, 26, 26);

  // Seed switch button & Start button
  const sb = TITLE_UI.seedBtn;
  drawWoodBtn(px, sb.x, sb.y, sb.w, sb.h, 'wood', state.pressedBtn === 'seed');
  const st = TITLE_UI.startBtn;
  drawWoodBtn(px, st.x, st.y, st.w, st.h, 'gold', state.pressedBtn === 'start');

  // Bottom visual recipe preview strip on title screen too
  const rb = LAYOUT.recipeBar;
  drawWoodBox(px, rb.x, rb.y, rb.w, rb.h, PAL.parchment);
  ['p1', 'p2', 'p3', 'p4'].forEach((id, idx) => {
    const sx = rb.x + 30 + idx * 54;
    px.drawImage(FOOD_SPRITES[id], 0, 0, 18, 18, sx, rb.y + 4, 14, 14);
    if (idx < 3) {
      px.fillStyle = PAL.woodMid;
      px.fillRect(sx + 22, rb.y + 10, 10, 2);
      px.fillRect(sx + 30, rb.y + 9, 2, 4);
    }
  });
  ['s1', 's2', 's3', 's4'].forEach((id, idx) => {
    const sx = rb.x + 30 + idx * 54;
    px.drawImage(FOOD_SPRITES[id], 0, 0, 18, 18, sx, rb.y + 19, 14, 14);
    if (idx < 3) {
      px.fillStyle = PAL.tealDark;
      px.fillRect(sx + 22, rb.y + 25, 10, 2);
      px.fillRect(sx + 30, rb.y + 24, 2, 4);
    }
  });
}

function drawShopOverlayPixel() {
  px.fillStyle = 'rgba(18, 34, 62, 0.72)';
  px.fillRect(0, 0, VW, VH);
  drawWoodBox(px, 10, 62, 220, 304, PAL.parchment);

  SHOP_UI.cards.forEach((c, idx) => {
    const u = UPGRADES[idx];
    const lv = state.upgrades[u.id];
    const cost = Math.round(u.baseCost * (1 + lv * 0.6));
    const canBuy = lv < 3 && state.gold >= cost;
    drawWoodBtn(px, c.x, c.y, c.w, c.h, canBuy ? 'wood' : 'red', state.pressedBtn === `up${idx}`);
    // Mini icon on left
    const icon = idx === 0 ? FOOD_SPRITES.p3 : idx === 1 ? UI_SPRITES.coin[0] : UI_SPRITES.lanternRed;
    px.drawImage(icon, c.x + 8, c.y + Math.floor((c.h - icon.height) / 2));
  });

  const nb = SHOP_UI.nextBtn;
  drawWoodBtn(px, nb.x, nb.y, nb.w, nb.h, 'gold', state.pressedBtn === 'next');
}

function drawOverOverlayPixel() {
  px.fillStyle = 'rgba(18, 34, 62, 0.76)';
  px.fillRect(0, 0, VW, VH);
  drawWoodBox(px, 16, 94, 208, 252, PAL.parchment);
  px.drawImage(FOOD_SPRITES.p4, 0, 0, 18, 18, 98, 134, 44, 44);
  drawWoodBtn(px, OVER_UI.retryBtn.x, OVER_UI.retryBtn.y, OVER_UI.retryBtn.w, OVER_UI.retryBtn.h, 'gold', state.pressedBtn === 'retry');
  drawWoodBtn(px, OVER_UI.posterBtn.x, OVER_UI.posterBtn.y, OVER_UI.posterBtn.w, OVER_UI.posterBtn.h, 'teal', state.pressedBtn === 'poster');
}

// ============================================================================
// Pass 2: Crisp 3× Chinese Text Layer (Stardew Chinese Edition Sharpness!)
// ============================================================================
function renderTextLayer() {
  // Signboard title (always visible on the wooden plaque under roof)
  drawText('鬼门关煎饼摊', 120, 49, 32, PAL.wheatCream, 'center', PAL.ink, PAL.ink);

  if (state.screen === 'play') {
    // Top HUD texts
    drawText(`夜${state.night} ${Math.ceil(state.timeLeft)}s`, 18, 12, 22, state.timeLeft <= 15 ? PAL.barnBright : PAL.wheatCream, 'left', PAL.ink);
    drawText(`${state.gold}`, 100, 12, 24, PAL.wheatLight, 'left', PAL.ink);

    // Customer names & funny quotes
    for (let i = 0; i < 3; i++) {
      const c = state.customers[i];
      if (!c) continue;
      const slot = LAYOUT.custSlots[i];
      const cx = slot.x + slot.w / 2;
      drawText(c.name, cx, LAYOUT.counterY + 13, 18, c.vip ? PAL.wheatLight : PAL.wheatCream, 'center', PAL.ink, PAL.ink);
      if (c.isImp) {
        drawText('点我拍飞!', cx, slot.y + 22, 19, PAL.crimson, 'center');
      } else {
        drawText(ITEMS[c.want].name, cx, slot.y - 10, 17, PAL.wheatCream, 'center', PAL.ink, PAL.ink);
      }
    }

    // Griddle header & item names
    drawText(state.banner.text, 120, 186, 19, PAL.woodDark, 'center');
    for (let i = 0; i < 9; i++) {
      const cell = state.grid[i];
      if (!cell || (state.drag && state.drag.moved && state.drag.slot === i)) continue;
      const r = slotRect(i);
      drawText(ITEMS[cell.id].name, r.x + r.w / 2, r.y + r.h - 6, 17, PAL.wheatCream, 'center', PAL.ink);
    }

    // Bottom Action Buttons
    const dyP = state.pressedBtn === 'p' ? 1 : 0;
    const dyS = state.pressedBtn === 's' ? 1 : 0;
    const dyT = state.pressedBtn === 'trash' ? 1 : 0;
    drawText('摊面饼', LAYOUT.btnPancake.x + 54, LAYOUT.btnPancake.y + 13 + dyP, 26, PAL.ink, 'center');
    drawText('Lv.1 素皮', LAYOUT.btnPancake.x + 54, LAYOUT.btnPancake.y + 26 + dyP, 16, PAL.woodDark, 'center');

    drawText('熬忘情水', LAYOUT.btnSoup.x + 54, LAYOUT.btnSoup.y + 13 + dyS, 24, PAL.white, 'center', PAL.harborDeep);
    drawText('Lv.1 汤底', LAYOUT.btnSoup.x + 54, LAYOUT.btnSoup.y + 26 + dyS, 16, PAL.wheatCream, 'center');

    drawText('倒掉', LAYOUT.btnTrash.x + 20, LAYOUT.btnTrash.y + 25 + dyT, 18, PAL.wheatCream, 'center', PAL.ink);

    // Recipe bar labels
    drawText('饼', LAYOUT.recipeBar.x + 16, LAYOUT.recipeBar.y + 11, 20, PAL.barnRed, 'center');
    drawText('汤', LAYOUT.recipeBar.x + 16, LAYOUT.recipeBar.y + 26, 20, PAL.tealDark, 'center');

    // Floating feedback numbers
    for (const f of state.floats) {
      ctx.globalAlpha = Math.min(1, f.life / 18);
      drawText(f.text, f.x, f.y, 26, f.color, 'center', PAL.ink, PAL.ink);
      ctx.globalAlpha = 1;
    }
  } else if (state.screen === 'title') {
    drawText('阴间夜市 · 像素合成摊', 120, 204, 22, PAL.barnRed, 'center');
    drawText('摊饼熬汤 · 拖合升级 · 拍飞逃单鬼', 120, 222, 18, PAL.woodDark, 'center');
    drawText(`好友挑战种子：#${SEEDS[state.seedIdx]} ↻`, 120, 252, 20, PAL.wheatCream, 'center', PAL.ink);
    drawText('开始摆摊', 120, 300, 32, PAL.ink, 'center', PAL.wheatLight);
    drawText(`历史最高功德：${state.bestGold}  ·  点击或拖拽游玩`, 120, 358, 20, PAL.wheatCream, 'center', PAL.ink, PAL.ink);
    drawText('饼', LAYOUT.recipeBar.x + 16, LAYOUT.recipeBar.y + 11, 20, PAL.barnRed, 'center');
    drawText('汤', LAYOUT.recipeBar.x + 16, LAYOUT.recipeBar.y + 26, 20, PAL.tealDark, 'center');
  } else if (state.screen === 'shop') {
    drawText(`第 ${state.night} 夜打烊结算`, 120, 82, 30, PAL.barnRed, 'center');
    drawText(`当前功德：${state.gold}   累计：${state.totalGold}`, 120, 106, 21, PAL.woodDark, 'center');

    SHOP_UI.cards.forEach((c, idx) => {
      const u = UPGRADES[idx];
      const lv = state.upgrades[u.id];
      const cost = Math.round(u.baseCost * (1 + lv * 0.6));
      drawText(`${u.name}  Lv.${lv}/3`, c.x + 34, c.y + 17, 23, PAL.wheatCream, 'left', PAL.ink);
      drawText(u.desc, c.x + 34, c.y + 35, 18, PAL.parchment, 'left', PAL.ink);
      drawText(lv >= 3 ? '已满' : `${cost}功德`, c.x + c.w - 10, c.y + 26, 20, lv >= 3 ? PAL.meadowLight : PAL.wheatLight, 'right', PAL.ink);
    });

    drawText(`进入第 ${state.night + 1} 夜`, 120, 334, 28, PAL.ink, 'center', PAL.wheatLight);
  } else if (state.screen === 'gameover') {
    const rank = state.totalGold >= 800 ? '阴间米其林五星摊神'
      : state.totalGold >= 450 ? '鬼门关金勺主理人'
      : state.totalGold >= 200 ? '夜市稳健烤饼王'
      : '鬼门关实习小摊主';
    drawText('今夜收摊 · 夜市战绩', 120, 114, 28, PAL.barnRed, 'center');
    drawText(rank, 120, 194, 26, PAL.woodDark, 'center');
    drawText(`坚持夜数：第 ${state.night} 夜`, 120, 222, 22, PAL.ink, 'center');
    drawText(`累计功德：${state.totalGold}（已出 ${state.served} 单）`, 120, 244, 21, PAL.ink, 'center');
    drawText(`挑战种子：#${SEEDS[state.seedIdx]}   最高：${state.bestGold}`, 120, 266, 19, PAL.barnRed, 'center');
    drawText('再来一局', OVER_UI.retryBtn.x + 44, OVER_UI.retryBtn.y + 17, 24, PAL.ink, 'center');
    drawText('保存海报', OVER_UI.posterBtn.x + 44, OVER_UI.posterBtn.y + 17, 24, PAL.white, 'center', PAL.harborDeep);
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
    drawTitleOverlayPixel();
  } else if (state.screen === 'shop') {
    drawCustomersPixel();
    drawGriddleAndControlsPixel();
    drawShopOverlayPixel();
  } else if (state.screen === 'gameover') {
    drawCustomersPixel();
    drawGriddleAndControlsPixel();
    drawOverOverlayPixel();
  }

  // Blit crisp 1x pixel buffer onto 3x display canvas with optional micro screen shake
  ctx.clearRect(0, 0, CW, CH);
  const sx = state.shake > 0 ? Math.round((Math.random() - 0.5) * state.shake * 2) * SCALE : 0;
  const sy = state.shake > 0 ? Math.round((Math.random() - 0.5) * state.shake * 2) * SCALE : 0;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pxCanvas, 0, 0, VW, VH, sx, sy, CW, CH);

  // Pass 2: Sharp 3x Chinese text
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
// Unified Pointer Input (Touch + Mouse, Tap + Drag-and-Drop!)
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

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  const pt = getVirtualPos(e);

  // Mute button always active
  if (hit(pt, LAYOUT.muteBtn)) {
    state.pressedBtn = 'mute';
    sfx.muted = !sfx.muted;
    if (!sfx.muted) sfx.click();
    return;
  }

  if (state.screen === 'title') {
    if (hit(pt, TITLE_UI.seedBtn)) {
      state.pressedBtn = 'seed';
      state.seedIdx = (state.seedIdx + 1) % SEEDS.length;
      sfx.click();
    } else if (hit(pt, TITLE_UI.startBtn)) {
      state.pressedBtn = 'start';
      startNewRun();
    }
    return;
  }

  if (state.screen === 'shop') {
    SHOP_UI.cards.forEach((c, idx) => {
      if (hit(pt, c)) {
        state.pressedBtn = `up${idx}`;
        buyUpgrade(idx);
      }
    });
    if (hit(pt, SHOP_UI.nextBtn)) {
      state.pressedBtn = 'next';
      startNight(state.night + 1);
    }
    return;
  }

  if (state.screen === 'gameover') {
    if (hit(pt, OVER_UI.retryBtn)) {
      state.pressedBtn = 'retry';
      startNewRun();
    } else if (hit(pt, OVER_UI.posterBtn)) {
      state.pressedBtn = 'poster';
      exportPixelPoster();
    }
    return;
  }

  // === PLAY SCREEN ===
  // 1. Check bottom buttons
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
  if (hit(pt, LAYOUT.btnTrash)) {
    state.pressedBtn = 'trash';
    discardSelected();
    return;
  }

  // 2. Check customer taps (bonk imp OR serve selected/matching dish!)
  for (let i = 0; i < 3; i++) {
    const c = state.customers[i];
    if (!c) continue;
    const hitBox = { x: LAYOUT.custSlots[i].x, y: LAYOUT.custSlots[i].y - 12, w: LAYOUT.custSlots[i].w, h: LAYOUT.custSlots[i].h + 24 };
    if (hit(pt, hitBox)) {
      if (c.isImp) {
        bonkImp(i);
        return;
      }
      // If selected slot matches, serve it; else auto-find matching item on griddle!
      if (state.selectedSlot >= 0 && state.grid[state.selectedSlot]?.id === c.want) {
        tryServeCustomer(state.selectedSlot, i);
        return;
      }
      const matchIdx = state.grid.findIndex((g) => g && g.id === c.want);
      if (matchIdx >= 0) {
        tryServeCustomer(matchIdx, i);
      } else {
        setBanner(`${c.name}要「${ITEMS[c.want].name}」，先在灶台合成吧！`, 2);
        sfx.click();
      }
      return;
    }
  }

  // 3. Check 3×3 griddle slots (start drag OR tap-select/merge!)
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
    // Dropped on trash?
    if (hit(pt, LAYOUT.btnTrash)) {
      discardSelected(drag.slot);
      return;
    }
    // Dropped on customer?
    for (let i = 0; i < 3; i++) {
      const hitBox = { x: LAYOUT.custSlots[i].x, y: LAYOUT.custSlots[i].y - 12, w: LAYOUT.custSlots[i].w, h: LAYOUT.custSlots[i].h + 24 };
      if (state.customers[i] && hit(pt, hitBox)) {
        tryServeCustomer(drag.slot, i);
        return;
      }
    }
    // Dropped on another griddle slot?
    for (let i = 0; i < 9; i++) {
      if (hit(pt, slotRect(i))) {
        if (!tryMerge(drag.slot, i)) {
          // Swap if different non-empty items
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

  // Was a quick TAP on griddle slot `drag.slot`
  const i = drag.slot;
  const now = performance.now();
  // Double-tap auto-serve matching customer!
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
    // Single tap on already selected ready dish tries quick-serve too!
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

// Expose minimal read-only debug hook for automated headless testing
window.__GP_DEBUG__ = {
  getState: () => ({ screen: state.screen, night: state.night, gold: state.gold, served: state.served, grid: state.grid, customers: state.customers }),
  start: () => startNewRun(),
  spawnImp: () => spawnCustomer(-1, true),
};

requestAnimationFrame(loop);
