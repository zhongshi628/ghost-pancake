(() => {
  'use strict';

  // --- 安全本地存储 ---
  const mem = Object.create(null);
  function safeGet(k) {
    try { const v = localStorage.getItem(k); return v !== null ? v : (mem[k] ?? null); }
    catch { return mem[k] ?? null; }
  }
  function safeSet(k, v) {
    mem[k] = String(v);
    try { localStorage.setItem(k, String(v)); } catch {}
  }

  // --- Web Audio 魔性音效引擎（零外部音频文件） ---
  let audioCtx = null;
  let muted = false;
  function ensureAudio() {
    if (muted) return null;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch { return null; }
  }
  function playTone(freq, dur = 0.09, type = 'triangle', vol = 0.12, slideTo = null) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }
  const sfx = {
    spawn: () => playTone(320, 0.07, 'sine', 0.1, 460),
    merge: (lv) => {
      const base = 360 + lv * 120;
      playTone(base, 0.09, 'triangle', 0.14, base * 1.35);
      setTimeout(() => playTone(base * 1.5, 0.12, 'sine', 0.12), 55);
    },
    serve: () => {
      playTone(587, 0.08, 'triangle', 0.14);
      setTimeout(() => playTone(880, 0.13, 'triangle', 0.14), 65);
    },
    slap: () => {
      playTone(180, 0.09, 'sawtooth', 0.16, 70);
      setTimeout(() => playTone(740, 0.1, 'triangle', 0.12), 50);
    },
    angry: () => {
      playTone(260, 0.18, 'sawtooth', 0.14, 130);
      setTimeout(() => playTone(165, 0.25, 'sawtooth', 0.14, 110), 140);
    },
    buy: () => {
      playTone(523, 0.08, 'sine', 0.12);
      setTimeout(() => playTone(659, 0.08, 'sine', 0.12), 70);
      setTimeout(() => playTone(784, 0.14, 'sine', 0.13), 140);
    },
  };

  // --- 可复现好友挑战随机数生成器 ---
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  let rngState = 123456;
  function seedRng(code) {
    rngState = hashSeed(code || 'GM88') || 8888;
  }
  function rand() {
    rngState = (rngState + 0x6D2B79F5) >>> 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // --- 合成料理图鉴（双合成链：煎饼链 + 孟婆汤链） ---
  const ITEMS = {
    p1: { chain: 'p', lv: 1, name: '素面皮', emoji: '🫓', price: 15 },
    p2: { chain: 'p', lv: 2, name: '加蛋香菜饼', emoji: '🥚', price: 42 },
    p3: { chain: 'p', lv: 3, name: '忘情煎饼', emoji: '🌶️', price: 105 },
    p4: { chain: 'p', lv: 4, name: '地府至尊卷', emoji: '👑', price: 260 },
    s1: { chain: 's', lv: 1, name: '淡忘水', emoji: '💧', price: 15 },
    s2: { chain: 's', lv: 2, name: '浓香孟婆汤', emoji: '🥣', price: 42 },
    s3: { chain: 's', lv: 3, name: '断情冰美式', emoji: '🧋', price: 105 },
    s4: { chain: 's', lv: 4, name: '投胎VIP特调', emoji: '✨', price: 260 },
  };

  // --- 抽象搞笑客人库 ---
  const GUEST_POOL = [
    { name: '牛头大哥', avatar: '🐮', quotes: ['快点！后面排着投胎呢！', '给俺加双份阴间香菜！'] },
    { name: '马面老弟', avatar: '🐴', quotes: ['老板别摸鱼，我马蹄都站酸了', '今天鬼门关堵车，搞快点！'] },
    { name: '痴情前任鬼', avatar: '😭', quotes: ['多放辣椒，少放忘情水呜呜', '我忘不掉TA，但煎饼得吃！'] },
    { name: '黑白无常', avatar: '👻', quotes: ['再慢一秒我就顺手勾你魂！', '给本官上点硬菜，别糊弄！'] },
    { name: '熬夜程序员', avatar: '🧑‍💻', quotes: ['刚改完Bug就下来了，来杯美式', '能用功德币开发票吗？'] },
    { name: '孟婆本人', avatar: '👵', quotes: ['听说你这汤比我熬的还上头？', '小伙子手速不错，加把劲！'] },
    { name: '社恐大学生', avatar: '🫣', quotes: ['老板…能不能少放点葱…算了随便', '吃完我就去下辈子早睡！'] },
  ];

  // --- 店铺永久升级项 ---
  const UPGRADES = [
    { id: 'pan', name: '双倍铁锅（暴击出Lv.2）', desc: '点出料有 35% 概率直接出 Lv.2 省一步合成', cost: 120, max: 2 },
    { id: 'ladle', name: '祖传孟婆大勺', desc: '所有客人等待耐心延长 +25%，再也不急眼', cost: 110, max: 3 },
    { id: 'wood', name: '纯金桃木拍', desc: '拍飞霸王餐逃单鬼赏金翻倍（+90 功德币）', cost: 100, max: 2 },
    { id: 'vip', name: '阴间高阶暴利符', desc: 'Lv.3 / Lv.4 高阶合成料理售价 +40%', cost: 160, max: 3 },
  ];

  // --- 游戏状态 ---
  let day = 1;
  let timeLeft = 60;
  let coins = 0;
  let totalCoinsEarned = 0;
  let hearts = 3;
  let combo = 0;
  let maxCombo = 0;
  let servedCount = 0;
  let slappedCount = 0;
  let highestLv = 1;
  let board = Array(9).fill(null); // itemId or null
  let selectedCell = -1;
  let customers = [null, null, null];
  let upgrades = { pan: 0, ladle: 0, wood: 0, vip: 0 };
  let running = false;
  let tickHandle = null;
  let spawnCooldown = 0;
  let seedCode = 'GM88';
  let playerName = '鬼门关厨神';
  let bestScore = parseInt(safeGet('gp_best_score') || '0', 10) || 0;

  // --- DOM ---
  const dayNumEl = document.getElementById('dayNum');
  const timerEl = document.getElementById('timerDisplay');
  const coinEl = document.getElementById('coinDisplay');
  const comboEl = document.getElementById('comboTag');
  const heartsEl = document.getElementById('heartsDisplay');
  const customerRowEl = document.getElementById('customerRow');
  const mergeGridEl = document.getElementById('mergeGrid');
  const toastBarEl = document.getElementById('toastBar');
  const seedTagEl = document.getElementById('seedTag');
  const startOverlay = document.getElementById('startOverlay');
  const shopOverlay = document.getElementById('shopOverlay');
  const endOverlay = document.getElementById('endOverlay');

  document.getElementById('bestScoreLine').textContent = `历史最高总营收：${bestScore} 功德币`;
  document.getElementById('playerName').value = safeGet('gp_player_name') || '';
  document.getElementById('seedInput').value = safeGet('gp_seed_code') || 'GM88';

  function showToast(msg) {
    toastBarEl.textContent = msg;
  }

  function renderHud() {
    dayNumEl.textContent = String(day);
    timerEl.textContent = `${Math.ceil(timeLeft)}s`;
    coinEl.textContent = String(coins);
    if (combo >= 2) {
      comboEl.textContent = `连击 x${combo}`;
      comboEl.classList.remove('hidden');
    } else {
      comboEl.classList.add('hidden');
    }
    heartsEl.textContent = '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(Math.max(0, 3 - hearts));
  }

  function pickOrderItem() {
    const chain = rand() < 0.5 ? 'p' : 's';
    const r = rand();
    let lv = 2;
    if (day === 1) {
      lv = r < 0.28 ? 1 : (r < 0.85 ? 2 : 3);
    } else if (day === 2) {
      lv = r < 0.15 ? 1 : (r < 0.62 ? 2 : (r < 0.92 ? 3 : 4));
    } else {
      lv = r < 0.42 ? 2 : (r < 0.82 ? 3 : 4);
    }
    return `${chain}${lv}`;
  }

  function spawnCustomer() {
    const emptyIdx = customers.map((c, i) => (c ? -1 : i)).filter((i) => i !== -1);
    if (!emptyIdx.length) return;
    const slot = emptyIdx[Math.floor(rand() * emptyIdx.length)];

    // 18% 概率刷出搞笑「霸王餐逃单小鬼」
    if (rand() < 0.18 && !customers.some((c) => c && c.isThief)) {
      customers[slot] = {
        isThief: true,
        name: '霸王餐小鬼',
        avatar: '👹',
        quote: '嘿嘿趁老板不注意顺个煎饼就跑！',
        hp: 2,
        maxPatience: 8.5,
        patience: 8.5,
      };
      showToast('⚠️ 警告：霸王餐小鬼混进来了！快点他【桃木拍】拍飞！');
      renderCustomers();
      return;
    }

    const g = GUEST_POOL[Math.floor(rand() * GUEST_POOL.length)];
    const orderId = pickOrderItem();
    const item = ITEMS[orderId];
    const basePatience = (14 + item.lv * 4.5 - Math.min(4, (day - 1) * 1.1)) * (1 + upgrades.ladle * 0.25);
    customers[slot] = {
      isThief: false,
      name: g.name,
      avatar: g.avatar,
      quote: g.quotes[Math.floor(rand() * g.quotes.length)],
      orderId,
      maxPatience: basePatience,
      patience: basePatience,
    };
    renderCustomers();
  }

  function calcItemPrice(itemId) {
    const it = ITEMS[itemId];
    let p = it.price;
    if (it.lv >= 3 && upgrades.vip > 0) {
      p = Math.round(p * (1 + upgrades.vip * 0.4));
    }
    const comboBonus = combo >= 3 ? 1.25 : (combo >= 2 ? 1.12 : 1.0);
    return Math.round(p * comboBonus);
  }

  function tryServeCustomer(slotIdx, cellIdx) {
    const cust = customers[slotIdx];
    const itemId = board[cellIdx];
    if (!cust || cust.isThief || !itemId || cust.orderId !== itemId) return false;

    const reward = calcItemPrice(itemId);
    coins += reward;
    totalCoinsEarned += reward;
    servedCount++;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    board[cellIdx] = null;
    selectedCell = -1;
    customers[slotIdx] = null;
    sfx.serve();
    showToast(`💰 出餐成功！${cust.name}满意离开，赚得 +${reward} 功德币${combo >= 2 ? `（连击x${combo}！）` : ''}`);
    renderAll();
    return true;
  }

  function findMatchingCustomer(itemId) {
    // 优先给耐心最少的匹配客人出餐
    let bestIdx = -1;
    let lowestP = Infinity;
    customers.forEach((c, i) => {
      if (c && !c.isThief && c.orderId === itemId && c.patience < lowestP) {
        lowestP = c.patience;
        bestIdx = i;
      }
    });
    return bestIdx;
  }

  function renderCustomers() {
    customerRowEl.innerHTML = '';
    const selItem = selectedCell >= 0 ? board[selectedCell] : null;

    customers.forEach((c, idx) => {
      if (!c) {
        const emp = document.createElement('div');
        emp.className = 'cust-empty';
        emp.textContent = '空位待客…';
        customerRowEl.appendChild(emp);
        return;
      }

      const card = document.createElement('div');
      const pct = Math.max(0, Math.min(100, (c.patience / c.maxPatience) * 100));
      const pCls = pct < 28 ? 'low' : (pct < 55 ? 'mid' : '');

      if (c.isThief) {
        card.className = 'cust-card thief';
        card.innerHTML = `
          <div class="cust-avatar">${c.avatar}</div>
          <div class="cust-name">${c.name}</div>
          <div class="cust-quote">${c.quote}</div>
          <button type="button" class="thief-btn">🪵 桃木拍击 (${c.hp})</button>
          <div class="patience-track"><div class="patience-fill low" style="width:${pct}%"></div></div>
        `;
        card.addEventListener('click', () => {
          if (!running) return;
          c.hp--;
          sfx.slap();
          if (c.hp <= 0) {
            const bonus = 45 + upgrades.wood * 45;
            coins += bonus;
            totalCoinsEarned += bonus;
            slappedCount++;
            customers[idx] = null;
            showToast(`🪵 啪！一拍子送走霸王餐小鬼，反爆 +${bonus} 功德赏钱！`);
            renderAll();
          } else {
            renderCustomers();
          }
        });
      } else {
        const item = ITEMS[c.orderId];
        const canServe = selItem === c.orderId;
        const hasOnBoard = board.includes(c.orderId);
        card.className = `cust-card${canServe || hasOnBoard ? ' ready-match' : ''}`;
        card.innerHTML = `
          <div class="cust-avatar">${c.avatar}</div>
          <div class="cust-name">${c.name}</div>
          <div class="cust-quote">“${c.quote}”</div>
          <div class="order-pill">${item.emoji} ${item.name}</div>
          <div class="patience-track"><div class="patience-fill ${pCls}" style="width:${pct}%"></div></div>
        `;
        card.addEventListener('click', () => {
          if (!running) return;
          // 如果选中了匹配格，直接递；或者灶台里本来就有这道菜，点击客人也直接秒递！
          if (selItem === c.orderId) {
            tryServeCustomer(idx, selectedCell);
          } else {
            const matchCell = board.indexOf(c.orderId);
            if (matchCell !== -1) {
              tryServeCustomer(idx, matchCell);
            } else {
              showToast(`灶台上还没有「${item.name} (Lv.${item.lv})」，先点两个低一阶的合成吧！`);
            }
          }
        });
      }
      customerRowEl.appendChild(card);
    });
  }

  function renderBoard() {
    mergeGridEl.innerHTML = '';
    const selItem = selectedCell >= 0 ? board[selectedCell] : null;

    board.forEach((itemId, idx) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      if (!itemId) {
        cell.className = 'cell';
        cell.innerHTML = '<span style="font-size:11px;color:rgba(174,163,196,0.3);">空灶</span>';
      } else {
        const it = ITEMS[itemId];
        const isSel = idx === selectedCell;
        const canMergeWithSel = !isSel && selItem === itemId && it.lv < 4;
        const matchCust = findMatchingCustomer(itemId) !== -1;
        cell.className = `cell lv${it.lv}${isSel ? ' selected' : ''}${canMergeWithSel ? ' merge-hint' : ''}`;
        cell.innerHTML = `
          ${matchCust ? '<span class="cell-serve-dot">可交</span>' : ''}
          <span class="cell-lv">Lv.${it.lv}</span>
          <span class="cell-emoji">${it.emoji}</span>
          <span class="cell-name">${it.name}</span>
        `;
      }

      cell.addEventListener('click', () => {
        if (!running) return;
        if (!itemId) {
          // 如果已选中某料理，点空格直接挪位
          if (selectedCell >= 0 && board[selectedCell]) {
            board[idx] = board[selectedCell];
            board[selectedCell] = null;
            selectedCell = -1;
            renderBoard();
          }
          return;
        }

        // 情况 1：再次点击已选中的料理 -> 如果有客人正好要它，一键自动出餐！
        if (selectedCell === idx) {
          const cIdx = findMatchingCustomer(itemId);
          if (cIdx !== -1) {
            tryServeCustomer(cIdx, idx);
          } else {
            selectedCell = -1;
            renderBoard();
          }
          return;
        }

        // 情况 2：已选中同类且同阶（<Lv.4）-> 魔性二合一合成升级！
        if (selectedCell >= 0 && board[selectedCell] === itemId) {
          const it = ITEMS[itemId];
          if (it.lv < 4) {
            const nextId = `${it.chain}${it.lv + 1}`;
            board[idx] = nextId;
            board[selectedCell] = null;
            selectedCell = -1;
            if (it.lv + 1 > highestLv) highestLv = it.lv + 1;
            sfx.merge(it.lv + 1);
            const nextItem = ITEMS[nextId];
            showToast(`✨ 合成成功！进化为 Lv.${nextItem.lv}「${nextItem.emoji} ${nextItem.name}」！`);
            renderAll();
            return;
          }
        }

        // 情况 3：如果未选中任何格，且点击的是正好有客人要的满级/匹配料理，选中并提示双击或点客人秒交
        selectedCell = idx;
        const cIdx = findMatchingCustomer(itemId);
        if (cIdx !== -1) {
          showToast(`已选中「${ITEMS[itemId].name}」，再点一下它（或点上方客人）立刻出餐！`);
        } else if (ITEMS[itemId].lv < 4) {
          showToast(`已选中「${ITEMS[itemId].name}」，再点另一个相同的即可合成升级！`);
        }
        renderAll();
      });

      mergeGridEl.appendChild(cell);
    });
  }

  function renderAll() {
    renderHud();
    renderCustomers();
    renderBoard();
  }

  function spawnIngredient(chain) {
    if (!running) return;
    const emptyIdx = board.indexOf(null);
    if (emptyIdx === -1) {
      showToast('⚠️ 灶台 9 格全满啦！快把两个相同的合成，或选中后点「丢弃选中」！');
      sfx.angry();
      return;
    }
    const critLv2 = upgrades.pan > 0 && rand() < (upgrades.pan * 0.25 + 0.1);
    const id = `${chain}${critLv2 ? 2 : 1}`;
    board[emptyIdx] = id;
    if (critLv2 && highestLv < 2) highestLv = 2;
    sfx.spawn();
    if (critLv2) showToast(`🔥 双倍铁锅暴击！直接出了一阶进化「${ITEMS[id].name}」！`);
    renderAll();
  }

  document.getElementById('spawnPancakeBtn').addEventListener('click', () => spawnIngredient('p'));
  document.getElementById('spawnSoupBtn').addEventListener('click', () => spawnIngredient('s'));
  document.getElementById('trashBtn').addEventListener('click', () => {
    if (!running || selectedCell < 0 || !board[selectedCell]) {
      showToast('先点选灶台里一个多余的食材，再点丢弃。');
      return;
    }
    board[selectedCell] = null;
    selectedCell = -1;
    renderAll();
  });

  document.getElementById('muteBtn').addEventListener('click', () => {
    muted = !muted;
    document.getElementById('muteBtn').textContent = muted ? '🔇' : '🔊';
  });

  // --- 主循环（100ms 步进，省电丝滑） ---
  function startDayLoop() {
    running = true;
    timeLeft = 60;
    selectedCell = -1;
    customers = [null, null, null];
    spawnCooldown = 0.4;
    renderAll();

    if (tickHandle) clearInterval(tickHandle);
    tickHandle = setInterval(() => {
      if (!running) return;
      const dt = 0.1;
      timeLeft -= dt;
      spawnCooldown -= dt;

      if (spawnCooldown <= 0) {
        const activeCount = customers.filter(Boolean).length;
        if (activeCount < 3) {
          spawnCustomer();
          spawnCooldown = Math.max(2.0, 4.4 - day * 0.45);
        }
      }

      let changed = false;
      customers.forEach((c, idx) => {
        if (!c) return;
        c.patience -= dt;
        if (c.patience <= 0) {
          changed = true;
          if (c.isThief) {
            const stolen = Math.min(coins, 35);
            coins -= stolen;
            showToast(`😱 霸王餐小鬼跑掉了！顺走了 ${stolen} 功德币！`);
          } else {
            hearts--;
            combo = 0;
            showToast(`💢 ${c.name}等不及气走了！摊位口碑 -1 颗心！`);
          }
          sfx.angry();
          customers[idx] = null;
        }
      });

      if (hearts <= 0) {
        endRun(false);
        return;
      }

      if (timeLeft <= 0) {
        timeLeft = 0;
        openShop();
        return;
      }

      renderHud();
      if (changed) renderAll();
      else {
        // 仅更新耐心条宽度，避免每 100ms 重建 DOM 影响点击
        const fills = customerRowEl.querySelectorAll('.patience-fill');
        let fIdx = 0;
        customers.forEach((c) => {
          if (!c) return;
          const el = fills[fIdx++];
          if (!el) return;
          const pct = Math.max(0, Math.min(100, (c.patience / c.maxPatience) * 100));
          el.style.width = `${pct}%`;
          el.className = `patience-fill ${c.isThief || pct < 28 ? 'low' : (pct < 55 ? 'mid' : '')}`;
        });
      }
    }, 100);
  }

  function openShop() {
    running = false;
    clearInterval(tickHandle);
    if (totalCoinsEarned > bestScore) {
      bestScore = totalCoinsEarned;
      safeSet('gp_best_score', String(bestScore));
    }
    document.getElementById('shopTitle').textContent = `🎉 第 ${day} 夜圆满打烊！`;
    document.getElementById('shopSummary').textContent = `当前持有 ${coins} 功德币（累计营收 ${totalCoinsEarned} · 出餐 ${servedCount} 单 · 拍飞逃单鬼 ${slappedCount} 次）`;
    renderShopItems();
    shopOverlay.classList.remove('hidden');
  }

  function renderShopItems() {
    const box = document.getElementById('shopList');
    box.innerHTML = '';
    UPGRADES.forEach((u) => {
      const lv = upgrades[u.id] || 0;
      const isMax = lv >= u.max;
      const price = Math.round(u.cost * (1 + lv * 0.65));
      const row = document.createElement('div');
      row.className = 'shop-item';
      row.innerHTML = `
        <div>
          <strong>${u.name} (Lv.${lv}/${u.max})</strong>
          <small>${u.desc}</small>
        </div>
        <button type="button" class="buy-btn" ${isMax || coins < price ? 'disabled' : ''}>
          ${isMax ? '已满级' : `${price} 币升级`}
        </button>
      `;
      row.querySelector('.buy-btn').addEventListener('click', () => {
        if (isMax || coins < price) return;
        coins -= price;
        upgrades[u.id] = lv + 1;
        sfx.buy();
        document.getElementById('shopSummary').textContent = `当前持有 ${coins} 功德币（累计营收 ${totalCoinsEarned} · 出餐 ${servedCount} 单 · 拍飞逃单鬼 ${slappedCount} 次）`;
        renderHud();
        renderShopItems();
      });
      box.appendChild(row);
    });
  }

  function getRankTitle() {
    if (totalCoinsEarned >= 1800) return '阴间米其林五星总厨';
    if (totalCoinsEarned >= 1000) return '鬼门关首富大掌柜';
    if (totalCoinsEarned >= 500) return '孟婆亲传金牌接班人';
    if (totalCoinsEarned >= 220) return '地府夜市熟练摊主';
    return '黑白无常头号重点关注对象';
  }

  function renderPosterCard() {
    const canvas = document.getElementById('posterCanvas');
    const ctx = canvas.getContext('2d');
    const W = 760, H = 1040;

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#221833');
    g.addColorStop(1, '#110d1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // 红色牌匾
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(190, 56, 380, 56);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(190, 56, 380, 56);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 28px -apple-system, PingFang SC, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('鬼 門 關 煎 餅 攤', W / 2, 94);

    ctx.fillStyle = '#fbf6ec';
    ctx.font = 'bold 36px -apple-system, PingFang SC, sans-serif';
    ctx.fillText(`${playerName} · 营业战报`, W / 2, 174);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 24px -apple-system, PingFang SC, sans-serif';
    ctx.fillText(`获得称号：【${getRankTitle()}】`, W / 2, 224);

    // 4 格核心数据
    const stats = [
      ['累计营收功德币', `${totalCoinsEarned} 币`, '#f6c453'],
      ['坚持营业夜数', `第 ${day} 夜`, '#fbf6ec'],
      ['成功出餐 / 最高连击', `${servedCount} 单 / x${maxCombo}`, '#34d399'],
      ['拍飞霸王餐小鬼', `${slappedCount} 次`, '#fca5a5'],
    ];
    ctx.textAlign = 'left';
    stats.forEach(([k, v, col], i) => {
      const x = i % 2 === 0 ? 54 : 392;
      const y = i < 2 ? 276 : 418;
      ctx.fillStyle = '#181226';
      ctx.fillRect(x, y, 314, 122);
      ctx.strokeStyle = 'rgba(246,196,83,0.3)';
      ctx.strokeRect(x, y, 314, 122);
      ctx.fillStyle = '#aea3c4';
      ctx.font = 'bold 20px -apple-system, PingFang SC, sans-serif';
      ctx.fillText(k, x + 22, y + 40);
      ctx.fillStyle = col;
      ctx.font = 'bold 34px -apple-system, PingFang SC, sans-serif';
      ctx.fillText(v, x + 22, y + 92);
    });

    // 好友挑战码框
    ctx.fillStyle = 'rgba(229, 72, 77, 0.16)';
    ctx.fillRect(54, 580, W - 108, 220);
    ctx.strokeStyle = 'rgba(229, 72, 77, 0.55)';
    ctx.strokeRect(54, 580, W - 108, 220);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fecaca';
    ctx.font = 'bold 24px -apple-system, PingFang SC, sans-serif';
    ctx.fillText('好友同款种子挑战码（客人顺序 100% 相同）', W / 2, 634);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 64px -apple-system, PingFang SC, sans-serif';
    ctx.fillText(`# ${seedCode}`, W / 2, 722);
    ctx.fillStyle = '#e6dff5';
    ctx.font = '20px -apple-system, PingFang SC, sans-serif';
    ctx.fillText('不服来战！开局填这个挑战码，看谁先被黑白无常掀摊子！', W / 2, 772);

    ctx.fillStyle = '#aea3c4';
    ctx.font = 'bold 20px -apple-system, PingFang SC, sans-serif';
    ctx.fillText('《鬼门关合成煎饼摊》 · 手机点开即玩 · 搞笑经营×魔性合成', W / 2, H - 64);

    document.getElementById('posterPreview').src = canvas.toDataURL('image/png');
  }

  function endRun(isManualPoster) {
    running = false;
    clearInterval(tickHandle);
    if (totalCoinsEarned > bestScore) {
      bestScore = totalCoinsEarned;
      safeSet('gp_best_score', String(bestScore));
    }
    document.getElementById('endTitle').textContent = isManualPoster ? '📸 我的鬼门关营业战报' : '💀 黑白无常掀了你的摊子！';
    document.getElementById('endSummary').textContent = `坚持到第 ${day} 夜，总营收 ${totalCoinsEarned} 功德币，获得称号「${getRankTitle()}」！`;
    renderPosterCard();
    shopOverlay.classList.add('hidden');
    endOverlay.classList.remove('hidden');
  }

  function startNewRun() {
    playerName = document.getElementById('playerName').value.trim() || '鬼门关厨神';
    seedCode = (document.getElementById('seedInput').value.trim() || 'GM88').toUpperCase();
    safeSet('gp_player_name', playerName);
    safeSet('gp_seed_code', seedCode);
    seedTagEl.textContent = `种子 #${seedCode}`;
    seedRng(seedCode);

    day = 1;
    coins = 0;
    totalCoinsEarned = 0;
    hearts = 3;
    combo = 0;
    maxCombo = 0;
    servedCount = 0;
    slappedCount = 0;
    highestLv = 1;
    board = ['p1', 'p1', 's1', 's1', null, null, null, null, null];
    upgrades = { pan: 0, ladle: 0, wood: 0, vip: 0 };

    startOverlay.classList.add('hidden');
    shopOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    ensureAudio();
    startDayLoop();
  }

  document.getElementById('startGameBtn').addEventListener('click', startNewRun);
  document.getElementById('nextDayBtn').addEventListener('click', () => {
    day++;
    shopOverlay.classList.add('hidden');
    startDayLoop();
  });
  document.getElementById('openPosterFromShop').addEventListener('click', () => endRun(true));
  document.getElementById('restartBtn').addEventListener('click', () => {
    endOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    document.getElementById('bestScoreLine').textContent = `历史最高总营收：${bestScore} 功德币`;
  });
  document.getElementById('copyChallengeBtn').addEventListener('click', () => {
    const txt = `我在《鬼门关合成煎饼摊》坚持到第 ${day} 夜，赚了 ${totalCoinsEarned} 功德币，拿下「${getRankTitle()}」称号！\n好友同款挑战码：${seedCode}\n点开输入同款挑战码来破我纪录：https://frio-ghost-pancake.pages.dev/`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => alert('已复制好友挑战战书，直接粘贴发给朋友吧！')).catch(() => alert(txt));
    } else {
      alert(txt);
    }
  });

  // 注册 PWA
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
})();
