/* ==========================================================================
   1. SPIELSTAND, 3 SLOTS, WOCHENTABELLE, STRENGE STREAK & BACKUP
   ========================================================================== */
const SAVE_KEY = 'lifeup_solo_v7_save';
const SLOT_KEYS = ['lifeup_solo_slot_1', 'lifeup_solo_slot_2', 'lifeup_solo_slot_3'];
const ACTIVE_SLOT_KEY = 'lifeup_solo_active_slot';
const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const TEN_HOURS_MS = 10 * 60 * 60 * 1000;
const MAX_LEVEL = 150;
const MAX_FLOOR = 150;

function safeGetStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (_) {
    return null;
  }
}

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (_) {}
}

function safeParseJson(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function setTextIfExists(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMondayWeekKey(dateObj = new Date()) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const dayIdx = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dayIdx);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayWeekdayIndex(dateObj = new Date()) {
  return (dateObj.getDay() + 6) % 7;
}

function normalizeHabit(h) {
  const wkKey = getMondayWeekKey();
  const src = h || {};
  return {
    id: src.id || Date.now() + Math.floor(Math.random() * 1000),
    emoji: src.emoji || '⭐',
    title: src.title || 'Gewohnheit',
    coins: Number(src.coins) || 30,
    cooldownUntil: Number(src.cooldownUntil) || 0,
    weekKey: src.weekKey || wkKey,
    weekDays: Array.isArray(src.weekDays) && src.weekDays.length === 7
      ? src.weekDays.map(Boolean)
      : [false, false, false, false, false, false, false],
    completedWeeks: typeof src.completedWeeks === 'number' ? src.completedWeeks : 0
  };
}

function syncHabitWeekIfNeeded(h) {
  const curWk = getMondayWeekKey();
  if (h.weekKey !== curWk) {
    if (Array.isArray(h.weekDays) && h.weekDays.every(Boolean)) {
      h.completedWeeks = (h.completedWeeks || 0) + 1;
    }
    h.weekKey = curWk;
    h.weekDays = [false, false, false, false, false, false, false];
  }
}

function defaultState() {
  const wk = getMondayWeekKey();
  return {
    lang: 'de',
    coins: 300,
    level: 1,
    xp: 0,
    streak: 0,
    streakAwardedTodayKey: '',
    chestPity: 0,
    habits: [
      { id: 1, emoji: '💧', title: '2 Liter Wasser trinken', coins: 35, cooldownUntil: 0, weekKey: wk, weekDays: [false, false, false, false, false, false, false], completedWeeks: 0 },
      { id: 2, emoji: '🏃', title: '20 Min. Sport / Bewegung', coins: 50, cooldownUntil: 0, weekKey: wk, weekDays: [false, false, false, false, false, false, false], completedWeeks: 0 },
      { id: 3, emoji: '🧠', title: '15 Min. konzentriert lernen', coins: 45, cooldownUntil: 0, weekKey: wk, weekDays: [false, false, false, false, false, false, false], completedWeeks: 0 }
    ],
    lastDailyChestAt: 0,
    randomQuest: null,
    inventory: [],
    chestInventory: [],
    discoveredArts: [],
    discoveredFusions: [],
    discoveredSecret: false,
    equipped: { helm: null, chest: null, legs: null, boots: null, weapon: null, accessory: null },
    appearance: { hair: '#92400e', outfit: '#1e293b', trim: '#38bdf8' },
    maxDungeon: 1,
    selectedDungeon: 1,
    lastBattleOutcome: null
  };
}

function hydrateState(raw) {
  const base = defaultState();
  const safeRaw = raw && typeof raw === 'object' ? raw : {};
  const s = Object.assign(base, safeRaw);
  s.appearance = Object.assign(base.appearance, safeRaw.appearance && typeof safeRaw.appearance === 'object' ? safeRaw.appearance : {});
  s.equipped = Object.assign(base.equipped, safeRaw.equipped && typeof safeRaw.equipped === 'object' ? safeRaw.equipped : {});
  s.chestInventory = Array.isArray(safeRaw.chestInventory) ? safeRaw.chestInventory : [];
  s.inventory = Array.isArray(safeRaw.inventory) ? safeRaw.inventory : [];
  s.discoveredArts = Array.isArray(safeRaw.discoveredArts) ? safeRaw.discoveredArts : [];
  s.discoveredFusions = Array.isArray(safeRaw.discoveredFusions) ? safeRaw.discoveredFusions : [];
  if (s.lang !== 'de' && s.lang !== 'en') s.lang = 'de';
  if (typeof s.coins !== 'number' || Number.isNaN(s.coins)) s.coins = 300;
  if (typeof s.level !== 'number' || Number.isNaN(s.level)) s.level = 1;
  if (typeof s.xp !== 'number' || Number.isNaN(s.xp)) s.xp = 0;
  if (typeof s.streak !== 'number' || Number.isNaN(s.streak)) s.streak = 0;
  if (typeof s.chestPity !== 'number' || Number.isNaN(s.chestPity)) s.chestPity = 0;
  if (typeof s.maxDungeon !== 'number' || Number.isNaN(s.maxDungeon)) s.maxDungeon = 1;
  if (typeof s.selectedDungeon !== 'number' || Number.isNaN(s.selectedDungeon)) s.selectedDungeon = 1;
  s.habits = (Array.isArray(safeRaw.habits) ? safeRaw.habits : base.habits).map(normalizeHabit);
  s.habits.forEach(syncHabitWeekIfNeeded);
  return s;
}

function loadInitialSaveSlots() {
  const savedActive = Number(safeGetStorage(ACTIVE_SLOT_KEY));
  const activeSlot = (savedActive === 1 || savedActive === 2 || savedActive === 3) ? savedActive : 1;

  const legacyRaw = safeGetStorage(SAVE_KEY);
  const slot1Raw = safeGetStorage(SLOT_KEYS[0]);
  if (legacyRaw && !slot1Raw) {
    safeSetStorage(SLOT_KEYS[0], legacyRaw);
  }

  const rawActive = safeGetStorage(SLOT_KEYS[activeSlot - 1]);
  const stateObj = hydrateState(safeParseJson(rawActive));
  safeSetStorage(ACTIVE_SLOT_KEY, String(activeSlot));
  return { activeSlot, stateObj };
}

const initialSave = loadInitialSaveSlots();
let activeSlot = initialSave.activeSlot;
let state = initialSave.stateObj;

function getLang() {
  return (state && state.lang === 'en') ? 'en' : 'de';
}

function t(key) {
  const lang = getLang();
  if (typeof I18N !== 'undefined' && I18N) {
    if (I18N[lang] && I18N[lang][key] !== undefined) return I18N[lang][key];
    if (I18N.de && I18N.de[key] !== undefined) return I18N.de[key];
  }
  return key;
}

function getRarityMeta(rId) {
  if (rId === 99 && typeof SECRET_RARITY !== 'undefined') return SECRET_RARITY;
  if (typeof RARITIES !== 'undefined' && Array.isArray(RARITIES) && RARITIES.length > 0) {
    return RARITIES[rId] || RARITIES[0];
  }
  return { id: 0, de: 'Gewöhnlich', en: 'Common', mult: 1.0, sell: 15, cls: 'r-0', hex: '#9ca3af' };
}

function rName(rId) {
  const meta = getRarityMeta(rId);
  return meta[getLang()] || meta.de || '';
}

function tplName(tpl) {
  if (!tpl) return '';
  return tpl[getLang()] || tpl.de || '';
}

function save() {
  const serialized = JSON.stringify(state);
  safeSetStorage(SLOT_KEYS[activeSlot - 1], serialized);
  if (activeSlot === 1) safeSetStorage(SAVE_KEY, serialized);
  renderAll();
}

function switchSaveSlot(slotNum) {
  if (slotNum !== 1 && slotNum !== 2 && slotNum !== 3) return;
  safeSetStorage(SLOT_KEYS[activeSlot - 1], JSON.stringify(state));
  activeSlot = slotNum;
  safeSetStorage(ACTIVE_SLOT_KEY, String(activeSlot));
  const raw = safeGetStorage(SLOT_KEYS[activeSlot - 1]);
  state = hydrateState(safeParseJson(raw));
  save();
  openSettingsModal();
}

/* ==========================================================================
   2. WEB AUDIO HIT-SOUND MIT PITCH-SHIFT
   ========================================================================== */
let audioCtx = null;
function playHitSound(pitchFactor = 1.0) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175 * pitchFactor, now);
    osc.frequency.exponentialRampToValueAtTime(48 * pitchFactor, now + 0.13);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  } catch (_) {}
}

/* ==========================================================================
   3. MODAL-STACK & SICHERES CANVAS-RENDERING
   ========================================================================== */
let modalStack = [];
let activeBattleWindow = false;
let animationLocked = false;

function pushModal(title, bodyHTML, onAfterRender = null) {
  modalStack.push({ title, bodyHTML, onAfterRender });
  renderTopModal();
}

function replaceTopModal(title, bodyHTML, onAfterRender = null) {
  if (modalStack.length === 0) modalStack.push({ title, bodyHTML, onAfterRender });
  else modalStack[modalStack.length - 1] = { title, bodyHTML, onAfterRender };
  renderTopModal();
}

function popModal() {
  if (animationLocked) return;
  modalStack.pop();
  if (modalStack.length === 0) {
    activeBattleWindow = false;
    document.getElementById('modal-backdrop')?.classList.remove('open');
  } else {
    renderTopModal();
  }
}

function handleCloseButton() {
  if (animationLocked) return;
  if (activeBattleWindow && battleState.busy) return;
  if (activeBattleWindow) {
    battleState.active = false;
    activeBattleWindow = false;
    modalStack = [];
    document.getElementById('modal-backdrop')?.classList.remove('open');
    renderAll();
    return;
  }
  popModal();
}

function onBackdropClick(e) {
  if (e.target && e.target.id === 'modal-backdrop' && !activeBattleWindow && !animationLocked) {
    popModal();
  }
}

function renderTopModal() {
  const top = modalStack[modalStack.length - 1];
  if (!top) return;
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const backdrop = document.getElementById('modal-backdrop');
  if (titleEl) titleEl.textContent = top.title;
  if (bodyEl) bodyEl.innerHTML = top.bodyHTML;
  if (backdrop) backdrop.classList.add('open');
  if (typeof top.onAfterRender === 'function') {
    requestAnimationFrame(() => top.onAfterRender());
  }
}

/* ==========================================================================
   4. STATS, PITY, CATALYSTS & SCHMIEDE
   ========================================================================== */
function xpNeeded(lvl) {
  return Math.floor(100 * Math.pow(1.175, lvl - 1));
}

function grantXP(pts) {
  if (state.level >= MAX_LEVEL) {
    state.level = MAX_LEVEL;
    state.xp = 0;
    return;
  }
  state.xp += pts;
  while (state.level < MAX_LEVEL && state.xp >= xpNeeded(state.level)) {
    state.xp -= xpNeeded(state.level);
    state.level++;
  }
  if (state.level >= MAX_LEVEL) {
    state.level = MAX_LEVEL;
    state.xp = 0;
  }
}

function getStreakBoostMultiplier() {
  return state.streak > 0 ? 1.10 : 1.0;
}

function getEquippedBossSetBonus() {
  const slots = ['helm', 'chest', 'legs', 'boots'];
  const eq = slots.map(sl => state.inventory.find(i => i.uid === state.equipped[sl]));
  if (eq.some(it => !it || !it.bossSetKey)) return null;
  const key = eq[0].bossSetKey;
  if (!eq.every(it => it.bossSetKey === key)) return null;
  return Object.values(BOSS_ARMOR_SETS).find(s => s.key === key) || null;
}

function computeStats() {
  const streakMult = getStreakBoostMultiplier();
  const setBonus = getEquippedBossSetBonus();
  const baseHp = 115 + (state.level - 1) * 32;
  let baseDef = 10 + (state.level - 1) * 5;

  const eqWeapon = state.inventory.find(i => i.uid === state.equipped.weapon);
  if (eqWeapon && (eqWeapon.art === 'bow' || eqWeapon.art === 'spearbow')) baseDef += 5;
  if (eqWeapon && eqWeapon.art === 'magestaff') {
    const recipe = FUSION_RECIPES.find(r => r.id === eqWeapon.fusionId);
    baseDef += recipe && recipe.rangedDefBonus ? recipe.rangedDefBonus : 5;
  }
  if (eqWeapon && eqWeapon.art === 'crossbow') baseDef += 6;

  let baseStr = 16 + (state.level - 1) * 4;
  let baseAgi = 11 + (state.level - 1) * 2.4;

  Object.values(state.equipped).forEach(uid => {
    if (!uid) return;
    const item = state.inventory.find(i => i.uid === uid);
    if (item) {
      baseStr += Number(item.str) || 0;
      baseAgi += Number(item.agi) || 0;
    }
  });

  const hpMult = streakMult * (setBonus ? 1 + setBonus.bonus.hp / 100 : 1);
  const defMult = streakMult * (setBonus ? 1 + setBonus.bonus.def / 100 : 1);
  const strMult = streakMult * (setBonus ? 1 + setBonus.bonus.str / 100 : 1);
  const agiMult = streakMult * (setBonus ? 1 + setBonus.bonus.agi / 100 : 1);

  const hp = Math.max(20, Math.round(baseHp * hpMult));
  const def = Math.max(0, Math.round(baseDef * defMult));
  const str = Math.max(2, Math.round(baseStr * strMult));
  const agi = Math.max(1, Math.round(baseAgi * agiMult));

  const resistPct = Math.min(72, Math.round((def / (def + 125)) * 100));
  const dodgePct = Math.min(26, Math.max(0, Math.round((Math.max(0, agi) / (Math.max(0, agi) + 190)) * 100)));

  return {
    hp,
    def,
    resistPct,
    str,
    agi,
    dodgePct,
    streakBoostPct: state.streak > 0 ? 10 : 0,
    setBonus
  };
}

function rollChestRarityWithPity(chestDef) {
  const w = [...(chestDef.weights10k || SHOP_CHESTS[0].weights10k)];
  const hardPity = chestDef.hardPity || 16;
  const softPity = chestDef.softPity || 8;
  const minR = chestDef.pityMinRarity || 3;

  if (state.chestPity + 1 >= hardPity) {
    for (let i = 0; i < minR; i++) w[i] = 0;
  } else if (state.chestPity + 1 > softPity) {
    const extra = (state.chestPity + 1 - softPity) * 650;
    for (let i = 0; i < minR; i++) {
      const cut = Math.min(w[i], Math.round(extra / minR));
      w[i] -= cut;
      w[minR] = (w[minR] || 0) + cut;
    }
  }

  const sum = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  let pickedIdx = 0;
  for (let i = 0; i < w.length; i++) {
    if (r < w[i]) {
      pickedIdx = i;
      break;
    }
    r -= w[i];
  }

  const secretIdx = RARITIES.length;
  const rarityId = pickedIdx === secretIdx ? 99 : pickedIdx;
  if (rarityId === 99 || rarityId >= minR) {
    state.chestPity = 0;
  } else {
    state.chestPity++;
  }
  return rarityId;
}

function rollFromWeights(weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < weights.length; i++) {
    if (r < weights[i]) return i;
    r -= weights[i];
  }
  return 0;
}

function rollAllRaritiesIncludingSecret() {
  const roll = Math.random() * 100;
  if (roll < 0.9) return 99;
  const weights = [26, 22, 16, 11, 7.5, 5.5, 3.8, 2.8, 2.1, 1.6, 1.2, 0.9, 0.6];
  return rollFromWeights(weights);
}

function markDiscovered(item) {
  if (item.rarity === 99) state.discoveredSecret = true;
  if (item.fusionId) {
    if (!state.discoveredFusions.includes(item.fusionId)) state.discoveredFusions.push(item.fusionId);
  } else if (!state.discoveredArts.includes(item.art)) {
    state.discoveredArts.push(item.art);
  }
}

function generateItem(rarityId, slotsFilter = null) {
  const rar = getRarityMeta(rarityId);
  const pool = slotsFilter
    ? ITEM_TEMPLATES.filter(x => slotsFilter.includes(x.slot))
    : ITEM_TEMPLATES;
  const tpl = pool[Math.floor(Math.random() * pool.length)];

  const scale = (v) => {
    if (v === 0) return 0;
    if (v > 0) return Math.max(1, Math.round(v * rar.mult));
    return Math.round(v * (1 + (rar.mult - 1) * 0.25));
  };

  const item = {
    uid: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    slot: tpl.slot,
    type: tpl.type,
    art: tpl.art,
    de: rar.isSecret ? `Geheimer ${tpl.de}` : tpl.de,
    en: rar.isSecret ? `Secret ${tpl.en}` : tpl.en,
    rarity: rar.id,
    str: scale(tpl.str),
    agi: scale(tpl.agi),
    sellPrice: rar.sell
  };
  markDiscovered(item);
  return item;
}

function buildBossSetPieceDrop(floor) {
  const setDef = BOSS_ARMOR_SETS[floor];
  if (!setDef) return null;
  const slotKeys = ['helm', 'chest', 'legs', 'boots'];
  const pickedSlot = slotKeys[Math.floor(Math.random() * slotKeys.length)];
  const [deName, enName, art] = setDef.parts[pickedSlot];
  const rar = getRarityMeta(setDef.rarity);
  const tierMult = 1 + (floor / MAX_FLOOR) * 1.4;

  const item = {
    uid: 'bossset_' + floor + '_' + pickedSlot + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    slot: pickedSlot,
    type: 'Boss-Set',
    art,
    bossSetKey: setDef.key,
    bossSetFloor: floor,
    bossSetColor: setDef.color,
    de: deName,
    en: enName,
    rarity: setDef.rarity,
    str: Math.round((16 + floor * 0.72) * (pickedSlot === 'chest' ? 1.25 : 1.0)),
    agi: Math.round((6 + floor * 0.2) * tierMult * 0.35),
    sellPrice: rar.sell
  };
  markDiscovered(item);
  return item;
}

function buildElementCatalystDrop(floor, world) {
  const elem = ELEMENTS[world.element] || ELEMENTS.frost;
  const rarityId = Math.min(RARITIES.length - 1, Math.max(2, Math.floor(floor / 12) + 2));
  const rar = getRarityMeta(rarityId);
  const item = {
    uid: 'cat_' + world.element + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    slot: 'accessory',
    type: 'Catalyst',
    art: 'catalyst',
    elementKey: elem.key,
    catalystPct: elem.secondHitPct,
    bossSetColor: elem.color,
    de: `${elem.de.split(' ')[0]} Catalyst`,
    en: `${elem.en} Catalyst`,
    rarity: rarityId,
    str: Math.round(14 + floor * 0.55),
    agi: Math.round(8 + floor * 0.22),
    sellPrice: rar.sell
  };
  markDiscovered(item);
  return item;
}

function autoEquipBest() {
  const slots = ['helm', 'chest', 'legs', 'boots', 'weapon', 'accessory'];
  const rRank = (rId) => (rId === 99 ? 13 : rId);
  const score = (it) => (rRank(it.rarity) * 140) + it.str * 2 + it.agi + (it.catalystPct ? it.catalystPct * 25 : 0);

  slots.forEach(sl => {
    const candidates = state.inventory.filter(i => i.slot === sl);
    if (candidates.length === 0) return;
    candidates.sort((a, b) => score(b) - score(a));
    state.equipped[sl] = candidates[0].uid;
  });
  save();
}

/* KATALOG */
function openCatalogModal(filter = 'all') {
  const lang = getLang();
  const isFusionTab = filter === 'fusions';
  const tabs = [
    { k: 'all', label: lang === 'de' ? 'Alle' : 'All' },
    { k: 'weapon', label: t('slotWeapon') },
    { k: 'armor', label: lang === 'de' ? 'Rüstung' : 'Armor' },
    { k: 'accessory', label: t('slotAcc') },
    { k: 'fusions', label: lang === 'de' ? 'Fusionen' : 'Fusions' }
  ];

  const tabBar = `
    <div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:8px;">
      ${tabs.map(tb => `
        <button class="btn btn-sm ${filter === tb.k ? '' : 'btn-ghost'}" onclick="openCatalogModal('${tb.k}')">${tb.label}</button>
      `).join('')}
    </div>
  `;

  let listHTML = '';
  const canvasesToDraw = [];

  if (isFusionTab) {
    listHTML = FUSION_RECIPES.map(rec => {
      const found = state.discoveredFusions.includes(rec.id);
      const cvId = 'cat-fus-' + rec.id;
      canvasesToDraw.push({ id: cvId, art: rec.art, rarity: 5, type: rec.type, silhouette: !found });
      return `
        <div class="habit-card" style="opacity:${found ? '1' : '0.8'};">
          <div class="habit-top-row">
            <div style="display:flex; align-items:center; gap:10px;">
              <canvas id="${cvId}" width="64" height="64" style="width:44px; height:44px; background:#0b1324; border-radius:8px;"></canvas>
              <div>
                <div class="habit-title">${found ? escapeHtml(rec[lang] || rec.de) : '???'}</div>
                <div style="font-size:0.7rem; color:var(--cyan);">${rec.aArt.toUpperCase()} + ${rec.bArt.toUpperCase()} → ${escapeHtml(rec.type)}</div>
              </div>
            </div>
            <span style="font-size:0.72rem; color:${found ? '#4ade80' : 'var(--muted)'}; font-weight:800;">${found ? '✓' : '???'}</span>
          </div>
        </div>
      `;
    }).join('');
  } else {
    const filtered = ITEM_TEMPLATES.filter(it => {
      if (filter === 'all') return true;
      if (filter === 'armor') return ['helm', 'chest', 'legs', 'boots'].includes(it.slot);
      return it.slot === filter;
    });

    listHTML = `<div class="inv-grid">` + filtered.map((tpl, i) => {
      const found = state.discoveredArts.includes(tpl.art);
      const cvId = `cat-art-${filter}-${i}`;
      canvasesToDraw.push({ id: cvId, art: tpl.art, rarity: 2, type: tpl.type, silhouette: !found });
      return `
        <div class="sq-item" style="border-color:${found ? 'var(--cyan)' : '#334155'};">
          <canvas id="${cvId}" width="64" height="64" style="width:42px; height:42px;"></canvas>
          <span class="sq-type-tag" style="color:${found ? '#fff' : '#94a3b8'};">${found ? escapeHtml(tplName(tpl)) : '???'}</span>
        </div>
      `;
    }).join('') + `</div>`;
  }

  const drawCatalogCanvases = () => canvasesToDraw.forEach(c => drawItemPixelArt(c.id, c, c.silhouette));
  const body = tabBar + listHTML;
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('catalogBtn')) {
    replaceTopModal(t('catalogBtn'), body, drawCatalogCanvases);
  } else {
    pushModal(t('catalogBtn'), body, drawCatalogCanvases);
  }
}

/* SCHMIEDE */
function findValidFusionRecipe(w1, w2) {
  if (!w1 || !w2 || w1.uid === w2.uid) return null;
  return FUSION_RECIPES.find(r =>
    (r.aArt === w1.art && r.bArt === w2.art) || (r.aArt === w2.art && r.bArt === w1.art)
  ) || null;
}

function getPossibleFusionsFromInventory() {
  const candidates = state.inventory.filter(i => i.slot === 'weapon' || i.slot === 'accessory');
  const matches = [];
  const seenRecipeIds = new Set();

  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      const rec = findValidFusionRecipe(candidates[i], candidates[j]);
      if (rec && !seenRecipeIds.has(rec.id)) {
        seenRecipeIds.add(rec.id);
        matches.push({ rec, w1: candidates[i], w2: candidates[j] });
      }
    }
  }
  return matches;
}

function drawBlacksmithAndAnvil(smithCvId, anvilCvId) {
  const sc = document.getElementById(smithCvId);
  if (sc) {
    const ctx = sc.getContext('2d');
    ctx.clearRect(0, 0, sc.width, sc.height);
    const px = 4;
    const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
    p(5, 2, 6, 3, '#451a03');
    p(5, 5, 6, 4, '#fed7aa');
    p(6, 6, 1, 1, '#09070d'); p(9, 6, 1, 1, '#09070d');
    p(5, 8, 6, 2, '#78350f');
    p(4, 10, 8, 5, '#7c2d12');
    p(5, 10, 6, 1, '#fbbf24');
    p(2, 10, 2, 4, '#fed7aa'); p(12, 10, 2, 4, '#fed7aa');
    p(13, 6, 1, 6, '#92400e'); p(12, 5, 3, 2, '#94a3b8');
    p(5, 15, 2, 3, '#1e293b'); p(9, 15, 2, 3, '#1e293b');
  }
  const ac = document.getElementById(anvilCvId);
  if (ac) {
    const ctx = ac.getContext('2d');
    ctx.clearRect(0, 0, ac.width, ac.height);
    const px = 4;
    const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
    p(1, 5, 14, 3, '#64748b');
    p(2, 5, 12, 1, '#cbd5e1');
    p(0, 6, 3, 2, '#475569');
    p(5, 8, 6, 3, '#334155');
    p(3, 11, 10, 3, '#1e293b');
    p(3, 13, 10, 1, '#0f172a');
  }
}

function openForgeModal(preselectU1 = null, preselectU2 = null) {
  const lang = getLang();
  const items = state.inventory.filter(i => i.slot === 'weapon' || i.slot === 'accessory');
  const opts = (selUid) => items.map(w =>
    `<option value="${escapeHtml(w.uid)}" ${selUid === w.uid ? 'selected' : ''}>[${escapeHtml(rName(w.rarity))}] ${escapeHtml(tplName(w))} (${escapeHtml(w.type)}, ⚔️${w.str})</option>`
  ).join('');

  const possible = getPossibleFusionsFromInventory();
  const speechHTML = possible.length === 0
    ? (lang === 'de' ? '„Kann dir grade keine Fusion verschmelzen, finde mir noch mehr Waffen.“' : '„Cannot forge any fusion right now, bring me more weapons!“')
    : (lang === 'de' ? `„Ich kann dir <b>${possible.length}</b> Fusion(en) schmieden! Tippe zur Schnellauswahl:“` : `„I can forge <b>${possible.length}</b> fusion(s)! Tap to quick-select:“`) +
      `<div style="margin-top:4px;">` +
      possible.map(m =>
        `<button class="forge-quick-chip" onclick="quickSelectForgePair('${escapeHtml(m.w1.uid)}','${escapeHtml(m.w2.uid)}')">⚡ ${escapeHtml(m.rec[lang] || m.rec.de)}</button>`
      ).join('') +
      `</div>`;

  const recipesHint = FUSION_RECIPES.map(r =>
    `<div style="font-size:0.72rem; color:var(--muted); margin-top:3px;">• <b>${r.aArt}</b> + <b>${r.bArt}</b> → <span style="color:var(--gold);">${escapeHtml(r[lang])}</span></div>`
  ).join('');

  const u1 = preselectU1 || (possible[0] ? possible[0].w1.uid : (items[0] ? items[0].uid : ''));
  const u2 = preselectU2 || (possible[0] ? possible[0].w2.uid : (items[1] ? items[1].uid : ''));

  const html = `
    <div class="forge-scene">
      <canvas id="forge-smith-cv" width="68" height="76" class="idle-bob" style="width:68px; height:76px; flex-shrink:0;"></canvas>
      <div class="forge-speech-bubble">${speechHTML}</div>
    </div>

    <div class="forge-anvil-row">
      <div class="forge-slot-box" id="forge-box-1">
        <canvas id="forge-prev-1" width="64" height="64" style="width:44px; height:44px;"></canvas>
        <span id="forge-lbl-1">--</span>
      </div>
      <div style="text-align:center;">
        <canvas id="forge-anvil-cv" width="64" height="64" style="width:56px; height:56px; display:block; margin:0 auto;"></canvas>
        <span style="font-size:0.6rem; color:var(--gold); font-weight:800;">AMBOSS</span>
      </div>
      <div class="forge-slot-box" id="forge-box-2">
        <canvas id="forge-prev-2" width="64" height="64" style="width:44px; height:44px;"></canvas>
        <span id="forge-lbl-2">--</span>
      </div>
    </div>

    <label>${lang === 'de' ? 'Zutat 1 (Waffe / Zweite Hand)' : 'Ingredient 1 (Weapon / Off-Hand)'}</label>
    <select id="forge-w1" onchange="refreshForgeValidation()">${opts(u1) || '<option value="">--</option>'}</select>

    <label>${lang === 'de' ? 'Zutat 2 (Waffe / Zweite Hand)' : 'Ingredient 2 (Weapon / Off-Hand)'}</label>
    <select id="forge-w2" onchange="refreshForgeValidation()">${opts(u2) || '<option value="">--</option>'}</select>

    <div id="forge-status-msg" style="font-size:0.76rem; font-weight:700; margin-bottom:10px; color:#f87171;"></div>

    <button class="btn btn-gold" style="width:100%;" id="btn-do-fusion" disabled onclick="executeWeaponFusion()">
      🔨 ${lang === 'de' ? 'Auf dem Amboss verschmelzen' : 'Forge on Anvil'}
    </button>

    <div style="background:#070c18; border:1px solid var(--border); border-radius:10px; padding:10px; margin-top:12px;">
      <div style="font-size:0.74rem; font-weight:800; color:var(--cyan);">✨ ${lang === 'de' ? 'Alle Rezepte' : 'All Recipes'} (${FUSION_RECIPES.length})</div>
      ${recipesHint}
    </div>
  `;

  const afterRender = () => {
    drawBlacksmithAndAnvil('forge-smith-cv', 'forge-anvil-cv');
    refreshForgeValidation();
  };

  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('forgeBtn')) {
    replaceTopModal(t('forgeBtn'), html, afterRender);
  } else {
    pushModal(t('forgeBtn'), html, afterRender);
  }
}

function quickSelectForgePair(u1, u2) {
  const s1 = document.getElementById('forge-w1');
  const s2 = document.getElementById('forge-w2');
  if (s1 && s2) {
    s1.value = u1;
    s2.value = u2;
    refreshForgeValidation();
  }
}

function refreshForgeValidation() {
  const lang = getLang();
  const u1 = document.getElementById('forge-w1')?.value;
  const u2 = document.getElementById('forge-w2')?.value;
  const msgEl = document.getElementById('forge-status-msg');
  const btn = document.getElementById('btn-do-fusion');
  if (!msgEl || !btn) return;

  const w1 = state.inventory.find(i => i.uid === u1);
  const w2 = state.inventory.find(i => i.uid === u2);
  const box1 = document.getElementById('forge-box-1');
  const box2 = document.getElementById('forge-box-2');
  const lbl1 = document.getElementById('forge-lbl-1');
  const lbl2 = document.getElementById('forge-lbl-2');

  if (w1) {
    drawItemPixelArt('forge-prev-1', w1);
    if (lbl1) lbl1.textContent = tplName(w1);
    if (box1) box1.classList.add('filled');
  } else if (box1) {
    box1.classList.remove('filled');
  }
  if (w2) {
    drawItemPixelArt('forge-prev-2', w2);
    if (lbl2) lbl2.textContent = tplName(w2);
    if (box2) box2.classList.add('filled');
  } else if (box2) {
    box2.classList.remove('filled');
  }

  const rec = findValidFusionRecipe(w1, w2);
  if (!rec) {
    msgEl.style.color = '#f87171';
    msgEl.textContent = lang === 'de' ? '✕ Diese Kombination ergibt keine gültige Katalog-Fusion.' : '✕ This pair does not match a valid catalog fusion.';
    btn.disabled = true;
  } else {
    msgEl.style.color = '#4ade80';
    msgEl.textContent = `✓ ${lang === 'de' ? 'Ergibt' : 'Result'}: ${rec[lang]}${rec.enemyDodgeReducePct ? ' (-4% Gegner-Ausweichen)' : ''}`;
    btn.disabled = false;
  }
}

function executeWeaponFusion() {
  const lang = getLang();
  const u1 = document.getElementById('forge-w1')?.value;
  const u2 = document.getElementById('forge-w2')?.value;
  const idx1 = state.inventory.findIndex(i => i.uid === u1);
  const idx2 = state.inventory.findIndex(i => i.uid === u2);
  if (idx1 === -1 || idx2 === -1 || idx1 === idx2) return;

  const w1 = state.inventory[idx1];
  const w2 = state.inventory[idx2];
  const match = findValidFusionRecipe(w1, w2);
  if (!match) return;

  Object.keys(state.equipped).forEach(k => {
    if (state.equipped[k] === w1.uid || state.equipped[k] === w2.uid) state.equipped[k] = null;
  });

  const removeOrder = [idx1, idx2].sort((a, b) => b - a);
  state.inventory.splice(removeOrder[0], 1);
  state.inventory.splice(removeOrder[1], 1);

  const r1 = w1.rarity === 99 ? RARITIES.length - 1 : w1.rarity;
  const r2 = w2.rarity === 99 ? RARITIES.length - 1 : w2.rarity;
  const outRarity = r1 === r2
    ? Math.min(RARITIES.length - 1, r1 + (Math.random() < 0.10 ? 2 : 1))
    : Math.min(RARITIES.length - 1, Math.round((r1 + r2) / 2));
  const rar = getRarityMeta(outRarity);

  const strongerStr = Math.max(w1.str, w2.str);
  const roll = Math.random() * 100;
  const boostMult = roll < 60 ? 1.10 : (roll < 90 ? 1.15 : 1.20);
  const finalStr = Math.max(strongerStr + 1, Math.round(strongerStr * boostMult));
  const finalAgi = Math.round(match.agiBonus * (match.agiBonus >= 0 ? rar.mult : 1.1));

  const fusedItem = {
    uid: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    slot: 'weapon',
    type: match.type,
    art: match.art,
    fusionId: match.id,
    de: match.de,
    en: match.en,
    rarity: outRarity,
    str: finalStr,
    agi: finalAgi,
    enemyDodgeReducePct: match.enemyDodgeReducePct || 0,
    sellPrice: rar.sell
  };

  markDiscovered(fusedItem);
  state.inventory.push(fusedItem);
  save();
  popModal();
  showItemsRewardModal(lang === 'de' ? '🔨 Verschmelzung geglückt!' : '🔨 Fusion Complete!', [fusedItem]);
}

/* AUTO-SELL */
function openAutoSellModal() {
  const lang = getLang();
  const rankOf = (rId) => (rId === 99 ? 13 : rId);
  const sellable = state.inventory
    .filter(it => !Object.values(state.equipped).includes(it.uid))
    .sort((a, b) => rankOf(a.rarity) - rankOf(b.rarity));

  if (sellable.length === 0) {
    pushModal('Auto-Sell', `<div style="text-align:center; color:var(--muted); padding:16px;">${lang === 'de' ? 'Keine nicht-ausgerüsteten Items zum Verkaufen.' : 'No unequipped items available to sell.'}</div>`);
    return;
  }

  const rows = sellable.map(it => {
    const rar = getRarityMeta(it.rarity);
    return `
      <label style="display:flex; align-items:center; justify-content:space-between; background:#070c18; border:1px solid var(--border); border-radius:10px; padding:9px 11px; margin-bottom:7px; cursor:pointer;">
        <span style="display:flex; align-items:center; gap:8px;">
          <input type="checkbox" class="autosell-chk" data-uid="${escapeHtml(it.uid)}" data-price="${it.sellPrice}" checked onchange="updateAutoSellSum()" style="width:auto; margin:0;" />
          <strong style="color:${rar.hex};">${escapeHtml(tplName(it))}</strong>
          <small style="color:var(--muted);">(${escapeHtml(rName(it.rarity))})</small>
        </span>
        <span style="color:var(--gold); font-weight:800;">+${it.sellPrice} 🪙</span>
      </label>
    `;
  }).join('');

  pushModal('Auto-Sell', `
    <div style="font-size:0.78rem; color:var(--muted); margin-bottom:8px;">${lang === 'de' ? 'Wähle aus, welche nicht-ausgerüsteten Items verkauft werden sollen:' : 'Select which unequipped items you want to sell:'}</div>
    <div style="max-height:280px; overflow-y:auto;">${rows}</div>
    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px; font-weight:800;">
      <span>${lang === 'de' ? 'Gesamt:' : 'Total:'}</span>
      <span style="color:var(--gold);" id="autosell-total">0 🪙</span>
    </div>
    <button class="btn btn-gold" style="width:100%; margin-top:10px;" onclick="confirmAutoSell()">✅ ${lang === 'de' ? 'Ausgewählte verkaufen' : 'Confirm Sell'}</button>
  `, updateAutoSellSum);
}

function updateAutoSellSum() {
  let sum = 0;
  document.querySelectorAll('.autosell-chk:checked').forEach(ch => { sum += Number(ch.dataset.price) || 0; });
  setTextIfExists('autosell-total', `${sum} 🪙`);
}

function confirmAutoSell() {
  const uids = [];
  let gain = 0;
  document.querySelectorAll('.autosell-chk:checked').forEach(ch => {
    uids.push(ch.dataset.uid);
    gain += Number(ch.dataset.price) || 0;
  });
  if (uids.length === 0) return;
  state.inventory = state.inventory.filter(it => !uids.includes(it.uid));
  state.coins += gain;
  save();
  popModal();
  openInventoryModal('all');
}

/* ==========================================================================
   5. QUESTS, STRENGE STREAK, TRUHE, SHOP & INVENTAR
   ========================================================================== */
function formatRemainingHM(msLeft) {
  const mins = Math.max(1, Math.ceil(msLeft / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function getTodayDateKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function areAllHabitsDoneNow(now = Date.now()) {
  return state.habits.length > 0 && state.habits.every(h => (h.cooldownUntil || 0) > now);
}

function enforceStrictStreakRules(now = Date.now(), allowAward = false) {
  if (!areAllHabitsDoneNow(now)) {
    state.streak = 0;
    return;
  }
  const todayKey = getTodayDateKey();
  if (allowAward && state.streakAwardedTodayKey !== todayKey) {
    state.streak = Math.max(1, state.streak + 1);
    state.streakAwardedTodayKey = todayKey;
  } else if (state.streak === 0) {
    state.streak = 1;
    state.streakAwardedTodayKey = todayKey;
  }
}

function renderQuests() {
  const lang = getLang();
  const now = Date.now();
  state.habits.forEach(syncHabitWeekIfNeeded);
  enforceStrictStreakRules(now, false);
  drawChestPixelArt('daily-chest-cv', 'gold');

  setTextIfExists('lbl-streak-txt', t('streakLbl'));
  setTextIfExists('streak-count', state.streak);
  setTextIfExists('streak-bonus-txt', state.streak > 0 ? `+10% ${lang === 'de' ? 'Alle Stats aktiv' : 'All Stats active'}` : '+0% All Stats');

  const remaining = FIVE_HOURS_MS - (now - (state.lastDailyChestAt || 0));
  const btn = document.getElementById('btn-daily-chest');
  const desc = document.getElementById('daily-chest-desc');
  if (btn && desc) {
    if (remaining <= 0) {
      btn.disabled = false;
      btn.textContent = lang === 'de' ? '🎁 Truhe öffnen' : '🎁 Open Chest';
      desc.textContent = lang === 'de' ? 'Bereit! Danach 5 Stunden Cooldown.' : 'Ready! 5-hour cooldown after claiming.';
    } else {
      btn.disabled = true;
      btn.textContent = `⏳ ${formatRemainingHM(remaining)}`;
      desc.textContent = lang === 'de' ? `Nächste Öffnung in ${formatRemainingHM(remaining)}.` : `Available in ${formatRemainingHM(remaining)}.`;
    }
  }

  const dayNames = WEEKDAY_LABELS[lang] || WEEKDAY_LABELS.de;
  const todayIdx = getTodayWeekdayIndex();

  const habitListEl = document.getElementById('habit-list');
  if (habitListEl) {
    habitListEl.innerHTML = state.habits.map(h => {
      const cdLeft = (h.cooldownUntil || 0) - now;
      const onCd = cdLeft > 0;
      const pal = WEEK_PALETTE[(h.completedWeeks || 0) % WEEK_PALETTE.length];

      const weekCells = dayNames.map((dLbl, idx) => {
        const filled = Boolean(h.weekDays && h.weekDays[idx]);
        const isToday = idx === todayIdx;
        const boxStyle = filled ? `background:${pal.bg}; border-color:${pal.border}; color:${pal.text};` : '';
        return `
          <div class="day-cell ${isToday ? 'is-today' : ''}">
            <span class="day-lbl" style="${isToday ? 'color:#fde047;' : ''}">${dLbl}</span>
            <div class="day-box" style="${boxStyle}">${filled ? '✓' : ''}</div>
          </div>
        `;
      }).join('');

      return `
        <div class="habit-card ${onCd ? 'cooldown-active' : ''}">
          <div class="habit-top-row">
            <div class="habit-left ${onCd ? '' : 'clickable'}" ${onCd ? '' : `onclick="completeHabitWithCooldown(${h.id})"`}>
              <span class="habit-emoji">${escapeHtml(h.emoji)}</span>
              <div>
                <div class="habit-title">${escapeHtml(h.title)}</div>
                <div class="habit-reward">+${h.coins} 🪙 & +${Math.max(15, Math.round(h.coins * 0.75))} XP • W${(h.completedWeeks || 0) + 1} (${pal.name})</div>
              </div>
            </div>
            <div style="display:flex; gap:5px; align-items:center;">
              ${onCd ? `<span class="habit-cd-badge">⏳ ${formatRemainingHM(cdLeft)}</span>` : `<button class="btn btn-green btn-sm" onclick="completeHabitWithCooldown(${h.id})">✓</button>`}
              <button class="btn btn-ghost btn-sm" onclick="openHabitModal(${h.id})">✏️</button>
              <button class="btn btn-ghost btn-sm" onclick="deleteHabit(${h.id})">🗑️</button>
            </div>
          </div>
          <div class="week-grid-table">${weekCells}</div>
        </div>
      `;
    }).join('');
  }

  const rqArea = document.getElementById('random-quest-area');
  if (rqArea) {
    if (!state.randomQuest) {
      rqArea.innerHTML = `<button class="btn" style="width:100%;" onclick="createRandomQuest()">${t('genQuest')}</button>`;
    } else {
      rqArea.innerHTML = `
        <div class="habit-card" style="margin-bottom:0;">
          <div class="habit-top-row">
            <div class="habit-left">
              <span class="habit-emoji">${escapeHtml(state.randomQuest.emoji)}</span>
              <div>
                <div class="habit-title">${escapeHtml(state.randomQuest[lang] || state.randomQuest.de)}</div>
                <div class="habit-reward">${lang === 'de' ? 'Belohnung: 1 Item (Alle Stufen • 0,9% Geheimnis)' : 'Reward: 1 Item (All Tiers • 0.9% Secret)'}</div>
              </div>
            </div>
            <button class="btn btn-gold btn-sm" onclick="claimRandomQuest()">✅</button>
          </div>
        </div>
      `;
    }
  }
}

function completeHabitWithCooldown(id) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  syncHabitWeekIfNeeded(h);
  const now = Date.now();
  if ((h.cooldownUntil || 0) > now) return;

  h.cooldownUntil = now + TEN_HOURS_MS;
  h.weekDays[getTodayWeekdayIndex()] = true;
  if (h.weekDays.every(Boolean)) {
    h.completedWeeks = (h.completedWeeks || 0) + 1;
    h.weekDays = [false, false, false, false, false, false, false];
  }

  state.coins += h.coins;
  grantXP(Math.max(15, Math.round(h.coins * 0.75)));
  enforceStrictStreakRules(now, true);
  save();
}

function openHabitModal(editId = null) {
  const lang = getLang();
  const h = editId ? state.habits.find(x => x.id === editId) : null;
  pushModal(h ? (lang === 'de' ? 'Aufgabe bearbeiten' : 'Edit Habit') : (lang === 'de' ? 'Neue Aufgabe' : 'New Habit'), `
    <label>Emoji</label>
    <input id="h-emoji" value="${escapeHtml(h ? h.emoji : '⚡')}" maxlength="4" />
    <label>${lang === 'de' ? 'Name' : 'Title'}</label>
    <input id="h-title" value="${escapeHtml(h ? h.title : '')}" />
    <label>Coins</label>
    <input id="h-coins" type="number" min="5" max="500" value="${h ? h.coins : 30}" />
    <button class="btn" style="width:100%;" onclick="saveHabit(${editId || 'null'})">💾 ${lang === 'de' ? 'Speichern' : 'Save'}</button>
  `);
}

function saveHabit(editId) {
  const emoji = document.getElementById('h-emoji')?.value.trim() || '⭐';
  const title = document.getElementById('h-title')?.value.trim();
  const coins = Math.max(5, Math.min(1000, Number(document.getElementById('h-coins')?.value) || 25));
  if (!title) return;
  if (editId) {
    const h = state.habits.find(x => x.id === editId);
    if (h) { h.emoji = emoji; h.title = title; h.coins = coins; }
  } else {
    state.habits.push(normalizeHabit({ id: Date.now(), emoji, title, coins, cooldownUntil: 0 }));
    state.streak = 0;
  }
  popModal();
  save();
}

function deleteHabit(id) {
  state.habits = state.habits.filter(h => h.id !== id);
  state.streak = 0;
  save();
}

function createRandomQuest() {
  state.randomQuest = { ...RANDOM_QUESTS[Math.floor(Math.random() * RANDOM_QUESTS.length)] };
  save();
}

function claimRandomQuest() {
  const lang = getLang();
  if (!state.randomQuest) return;
  state.randomQuest = null;
  grantXP(25);
  const item = generateItem(rollAllRaritiesIncludingSecret());
  state.inventory.push(item);
  save();
  showItemsRewardModal(lang === 'de' ? '🎲 Zufalls-Quest Belohnung' : '🎲 Random Quest Reward', [item]);
}

function showItemsRewardModal(title, items, onDone = null) {
  let html = items.map(it => {
    const rar = getRarityMeta(it.rarity);
    return `
      <div style="display:flex; align-items:center; gap:10px; background:#070c18; border:1px solid ${rar.hex}; border-radius:12px; padding:10px; margin-bottom:8px;">
        <canvas id="rew-cv-${escapeHtml(it.uid)}" width="64" height="64" style="width:48px; height:48px;"></canvas>
        <div>
          <div style="font-weight:800; color:${rar.hex};">${escapeHtml(tplName(it))}</div>
          <div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(rName(it.rarity))} • ${escapeHtml(it.type)}</div>
          <div style="font-size:0.74rem; margin-top:2px;">⚔️ ${it.str >= 0 ? '+' + it.str : it.str} | 💨 ${it.agi >= 0 ? '+' + it.agi : it.agi}${it.catalystPct ? ` | ✨ Second-Hit ${it.catalystPct}%` : ''}</div>
        </div>
      </div>
    `;
  }).join('');
  html += `<button class="btn" style="width:100%;" id="btn-reward-ok">OK</button>`;
  pushModal(title, html, () => {
    items.forEach(it => drawItemPixelArt('rew-cv-' + it.uid, it));
    const okBtn = document.getElementById('btn-reward-ok');
    if (okBtn) okBtn.onclick = () => { popModal(); if (typeof onDone === 'function') onDone(); };
  });
}

/* TRUHEN-INVENTAR */
function openChestInventoryModal() {
  const lang = getLang();
  const list = state.chestInventory || [];
  const topBar = list.length > 0 ? `<button class="btn btn-green" style="width:100%; margin-bottom:10px;" onclick="startOpenAllChests()">⚡ ${t('openAll')} (${list.length})</button>` : '';
  const body = list.length === 0
    ? `<div style="text-align:center; color:var(--muted); padding:18px; font-size:0.82rem;">${lang === 'de' ? 'Noch keine Boss-Truhen im Inventar. Besiege jedes 10. Level (Boss-Ebene), um Truhen zu erhalten!' : 'No boss chests yet. Defeat every 10th floor (Boss) to earn chests!'}</div>`
    : topBar + list.map((ch, idx) => `
        <div class="habit-card">
          <div class="habit-top-row">
            <div style="display:flex; align-items:center; gap:10px;">
              <canvas id="cinv-cv-${idx}" width="64" height="64" style="width:44px; height:44px;"></canvas>
              <div>
                <div class="habit-title">${escapeHtml(ch[lang] || ch.de)}</div>
                <div style="font-size:0.7rem; color:var(--gold);">${lang === 'de' ? `Boss-Beute (Ebene ${ch.floor || '?'})` : `Boss Drop (Floor ${ch.floor || '?'})`}</div>
              </div>
            </div>
            <button class="btn btn-gold btn-sm" onclick="openOwnedChestTapWindow(${idx})">${lang === 'de' ? 'Öffnen' : 'Open'}</button>
          </div>
        </div>
      `).join('');

  pushModal(`${t('chestInvBtn')} (${list.length})`, body, () => {
    list.forEach((ch, idx) => drawChestPixelArt('cinv-cv-' + idx, ch.chestArt || 'diamond'));
  });
}

const waitMs = (ms) => new Promise(res => setTimeout(res, ms));

async function startOpenAllChests() {
  const lang = getLang();
  if (animationLocked || !state.chestInventory || state.chestInventory.length === 0) return;
  animationLocked = true;
  const queue = [...state.chestInventory];
  const collected = [];

  const renderOpenAllView = (activeChestDef, stripItems, currentStepIdx) => {
    const rewardChips = collected.map(it => {
      const rar = getRarityMeta(it.rarity);
      return `
        <div class="openall-item-chip" style="border-color:${rar.hex};">
          <canvas id="oa-rew-${escapeHtml(it.uid)}" width="48" height="48" style="width:36px; height:36px;"></canvas>
          <span style="font-size:0.54rem; color:${rar.hex}; font-weight:800; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(tplName(it))}</span>
        </div>
      `;
    }).join('');

    const cardsHTML = stripItems.map((it, idx) => {
      const rar = getRarityMeta(it.rarity);
      return `
        <div class="cs2-card" id="oa-card-${idx}" style="border-color:${rar.hex};">
          <canvas id="oa-cv-${idx}" width="64" height="64" style="width:46px; height:46px;"></canvas>
          <span style="font-size:0.56rem; color:${rar.hex}; font-weight:800; white-space:nowrap; overflow:hidden; max-width:95%; text-overflow:ellipsis;">${escapeHtml(tplName(it))}</span>
        </div>
      `;
    }).join('');

    const html = `
      <div>
        ${collected.length > 0 ? `<div class="openall-rewards-box"><div style="font-size:0.74rem; font-weight:900; color:var(--gold);">${t('rewardsTitle')} (${collected.length}/${queue.length})</div><div class="openall-rewards-grid">${rewardChips}</div></div>` : ''}
        <div style="text-align:center; font-size:0.76rem; color:var(--cyan); font-weight:800;">${escapeHtml(activeChestDef[lang] || activeChestDef.de)} (${currentStepIdx + 1}/${queue.length})</div>
        <div class="cs2-roller-viewport" id="oa-vp"><div class="cs2-marker-line"></div><div class="cs2-strip" id="oa-strip">${cardsHTML}</div></div>
      </div>
    `;
    replaceTopModal(t('openAll'), html, () => {
      stripItems.forEach((it, idx) => drawItemPixelArt('oa-cv-' + idx, it));
      collected.forEach(it => drawItemPixelArt('oa-rew-' + it.uid, it));
    });
  };

  for (let i = 0; i < queue.length; i++) {
    const ch = queue[i];
    const chestDef = SHOP_CHESTS.find(x => x.id === ch.chestId) || SHOP_CHESTS[2];
    const wonItem = generateItem(rollChestRarityWithPity(chestDef));

    const totalCards = i === 0 ? 30 : 18;
    const winIndex = i === 0 ? 23 : 12;
    const stripItems = [];
    for (let k = 0; k < totalCards; k++) {
      if (k === winIndex) stripItems.push(wonItem);
      else stripItems.push(generateItem(rollFromWeights((chestDef.weights10k || SHOP_CHESTS[0].weights10k).slice(0, RARITIES.length))));
    }

    renderOpenAllView(chestDef, stripItems, i);
    await waitMs(40);

    const vp = document.getElementById('oa-vp');
    const strip = document.getElementById('oa-strip');
    const winCard = document.getElementById('oa-card-' + winIndex);
    const spinMs = i === 0 ? 2600 : 480;

    if (vp && strip && winCard) {
      const vpRect = vp.getBoundingClientRect();
      const cardRect = winCard.getBoundingClientRect();
      const targetX = (vpRect.left + vpRect.width / 2) - (cardRect.left + cardRect.width / 2);
      strip.style.transition = `transform ${spinMs}ms cubic-bezier(0.08, 0.85, 0.16, 1)`;
      strip.style.transform = `translateX(${targetX}px)`;
    }

    await waitMs(spinMs + 120);
    collected.push(wonItem);
    state.inventory.push(wonItem);
  }

  state.chestInventory = [];
  save();

  const finalChips = collected.map(it => {
    const rar = getRarityMeta(it.rarity);
    return `
      <div class="openall-item-chip" style="border-color:${rar.hex};">
        <canvas id="oa-final-${escapeHtml(it.uid)}" width="48" height="48" style="width:40px; height:40px;"></canvas>
        <span style="font-size:0.56rem; color:${rar.hex}; font-weight:800; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(tplName(it))}</span>
      </div>
    `;
  }).join('');

  replaceTopModal(t('rewardsTitle'), `
    <div class="openall-rewards-box" style="max-height:310px;">
      <div style="font-size:0.82rem; font-weight:900; color:var(--gold); margin-bottom:6px;">🎉 ${t('rewardsTitle')} ${collected.length} Items</div>
      <div class="openall-rewards-grid">${finalChips}</div>
    </div>
    <button class="btn btn-green" style="width:100%;" onclick="unlockAndPopModal()">✅ ${t('claimRewards')}</button>
  `, () => collected.forEach(it => drawItemPixelArt('oa-final-' + it.uid, it)));
  animationLocked = false;
}

function openOwnedChestTapWindow(chestIdx) {
  const ch = state.chestInventory[chestIdx];
  if (!ch) return;
  const def = SHOP_CHESTS.find(x => x.id === ch.chestId) || SHOP_CHESTS[2];
  openChestTapStep(def, () => { state.chestInventory.splice(chestIdx, 1); save(); });
}

function startDailyChestTapFlow() {
  if (Date.now() - (state.lastDailyChestAt || 0) < FIVE_HOURS_MS) return;
  const dailyDef = {
    id: 'daily', chestArt: 'diamond', de: 'Tägliche Truhe', en: 'Daily Chest',
    softPity: 10, hardPity: 18, pityMinRarity: 3,
    weights10k: [4410, 3190, 1400, 600, 220, 65, 15, 0, 0, 0, 0, 0, 0, 90]
  };
  openChestTapStep(dailyDef, () => { state.lastDailyChestAt = Date.now(); save(); });
}

function openChestTapStep(chestDef, onClaimCommit) {
  const lang = getLang();
  const availChips = RARITIES
    .map((r, idx) => ({ r, w10k: (chestDef.weights10k && chestDef.weights10k[idx]) || 0 }))
    .filter(x => x.w10k > 0)
    .map(x => `<span class="pool-chip" style="color:${x.r.hex}; border-color:${x.r.hex};">${x.r[lang]} (${(x.w10k / 100).toFixed(2)}%)</span>`)
    .join('') + `<span class="pool-chip" style="color:${SECRET_RARITY.hex}; border-color:${SECRET_RARITY.hex};">${SECRET_RARITY[lang]} (0.90%)</span>`;

  window._pendingChestDef = chestDef;
  window._pendingChestCommit = onClaimCommit;
  pushModal(chestDef[lang] || chestDef.de, `
    <div style="text-align:center; padding:8px 0;">
      <div style="font-size:0.74rem; color:var(--muted); margin-bottom:6px;">1 Item • Pity: ${state.chestPity}/${chestDef.hardPity || 16} • <span style="color:#e879f9;">${lang === 'de' ? 'Boss-Sets nicht in Truhen' : 'Boss sets excluded'}</span></div>
      <div class="pool-preview-strip">${availChips}</div>
      <div id="tap-chest-box" onclick="triggerChestUnboxing('${chestDef.id}')" style="cursor:pointer; margin:16px auto; display:inline-block; padding:12px; border-radius:16px; background:#070c18; border:2px dashed var(--gold);">
        <canvas id="tap-chest-cv" width="96" height="96" class="idle-bob" style="width:92px; height:92px; display:block; margin:0 auto;"></canvas>
        <div style="margin-top:8px; font-weight:900; color:var(--gold); letter-spacing:1px; font-size:0.95rem;">${lang === 'de' ? 'Tippe!' : 'Tap!'}</div>
      </div>
    </div>
  `, () => drawChestPixelArt('tap-chest-cv', chestDef.chestArt || 'wood'));
}

async function triggerChestUnboxing(chestId) {
  const lang = getLang();
  if (animationLocked) return;
  const chestDef = window._pendingChestDef || SHOP_CHESTS.find(c => c.id === chestId) || SHOP_CHESTS[0];
  const commitFn = window._pendingChestCommit;
  animationLocked = true;

  const wonItem = generateItem(rollChestRarityWithPity(chestDef));
  const totalCards = 34;
  const winIndex = 26;
  const stripItems = [];
  for (let i = 0; i < totalCards; i++) {
    if (i === winIndex) stripItems.push(wonItem);
    else stripItems.push(generateItem(rollFromWeights((chestDef.weights10k || SHOP_CHESTS[0].weights10k).slice(0, RARITIES.length))));
  }

  const cardsHTML = stripItems.map((it, idx) => {
    const rar = getRarityMeta(it.rarity);
    return `<div class="cs2-card" id="cs2-card-${idx}" style="border-color:${rar.hex};"><canvas id="cs2-cv-${idx}" width="64" height="64" style="width:48px; height:48px;"></canvas><span style="font-size:0.58rem; color:${rar.hex}; font-weight:800; white-space:nowrap; overflow:hidden; max-width:95%; text-overflow:ellipsis;">${escapeHtml(tplName(it))}</span></div>`;
  }).join('');

  replaceTopModal(chestDef[lang] || chestDef.de, `
    <div style="text-align:center;">
      <div style="font-size:0.78rem; color:var(--cyan); font-weight:700;">${lang === 'de' ? 'Unboxing läuft...' : 'Unboxing in progress...'}</div>
      <div class="cs2-roller-viewport" id="cs2-vp"><div class="cs2-marker-line"></div><div class="cs2-strip" id="cs2-strip">${cardsHTML}</div></div>
      <div id="cs2-won-banner" style="min-height:42px; font-weight:900; font-size:0.92rem; margin-top:8px;"></div>
    </div>
  `, () => stripItems.forEach((it, idx) => drawItemPixelArt('cs2-cv-' + idx, it)));

  await waitMs(60);
  const vp = document.getElementById('cs2-vp');
  const strip = document.getElementById('cs2-strip');
  const winCard = document.getElementById('cs2-card-' + winIndex);
  if (vp && strip && winCard) {
    const vpRect = vp.getBoundingClientRect();
    const cardRect = winCard.getBoundingClientRect();
    strip.style.transition = 'transform 3.4s cubic-bezier(0.08, 0.85, 0.16, 1)';
    strip.style.transform = `translateX(${(vpRect.left + vpRect.width / 2) - (cardRect.left + cardRect.width / 2)}px)`;
  }

  await waitMs(3500);
  state.inventory.push(wonItem);
  if (typeof commitFn === 'function') commitFn();
  else save();

  const rar = getRarityMeta(wonItem.rarity);
  const banner = document.getElementById('cs2-won-banner');
  if (banner) {
    banner.innerHTML = `<div style="color:${rar.hex};">🎉 ${escapeHtml(tplName(wonItem))} (${escapeHtml(rName(wonItem.rarity))})</div><button class="btn" style="width:100%; margin-top:10px;" onclick="unlockAndPopModal()">OK</button>`;
  }
  animationLocked = false;
}

function unlockAndPopModal() {
  animationLocked = false;
  popModal();
}

/* SHOP & GLÜCKSRAD */
function openShopModal() {
  const lang = getLang();
  const chestsHTML = SHOP_CHESTS.map(c => `
    <div class="habit-card">
      <div class="habit-top-row">
        <div style="display:flex; align-items:center; gap:9px; flex:1;">
          <canvas id="shop-ch-cv-${c.id}" width="64" height="64" style="width:42px; height:42px;"></canvas>
          <div>
            <div style="display:flex; align-items:center; gap:6px;">
              <strong>${escapeHtml(c[lang])}</strong>
              <button class="info-btn" onclick="openChestChances('${c.id}')">i</button>
            </div>
            <div style="font-size:0.7rem; color:var(--muted);">1 Item • Pity ${state.chestPity}/${c.hardPity} • 0.9% Secret</div>
          </div>
        </div>
        <button class="btn btn-gold btn-sm" ${state.coins < c.price ? 'disabled' : ''} onclick="buyShopChest('${c.id}')">${c.price} 🪙</button>
      </div>
    </div>
  `).join('');

  pushModal(t('shopBtn'), `
    <div style="font-size:0.78rem; font-weight:800; color:var(--cyan); margin-bottom:6px;">${t('chestsTitle')}</div>
    ${chestsHTML}
    <div style="font-size:0.78rem; font-weight:800; color:var(--gold); margin:12px 0 6px;">${t('luckySpinTitle')}</div>
    <div style="background:#070c18; border:1px solid var(--gold); border-radius:14px; padding:12px; text-align:center;">
      <canvas id="pixel-wheel-cv" width="160" height="160" style="width:148px; height:148px; margin:0 auto; display:block;"></canvas>
      <div id="spin-result-txt" style="font-size:0.84rem; font-weight:800; margin:8px 0; color:var(--cyan);">${lang === 'de' ? 'Bereit — Rad bremst langsam ab!' : 'Ready — Wheel slows down smoothly!'}</div>
      <button class="btn btn-gold" style="width:100%;" id="btn-spin-wheel" ${state.coins < 650 ? 'disabled' : ''} onclick="runPixelWheelSpin()">${t('spinCost')}</button>
    </div>
  `, () => {
    SHOP_CHESTS.forEach(c => drawChestPixelArt('shop-ch-cv-' + c.id, c.chestArt));
    drawPixelWheelCanvas(currentWheelAngle);
  });
}

function openChestChances(chestId) {
  const lang = getLang();
  const c = SHOP_CHESTS.find(x => x.id === chestId);
  if (!c) return;
  const rows = RARITIES.map((r, i) => {
    const pct = ((c.weights10k[i] || 0) / 100).toFixed(2);
    return `<div style="display:flex; justify-content:space-between; padding:6px 10px; border-bottom:1px solid var(--border); opacity:${Number(pct) === 0 ? '0.35' : '1'};"><span style="color:${r.hex}; font-weight:700;">● ${r[lang]}</span><strong>${pct}%</strong></div>`;
  }).join('') + `<div style="display:flex; justify-content:space-between; padding:6px 10px; color:${SECRET_RARITY.hex}; font-weight:800;"><span>● ${SECRET_RARITY[lang]}</span><strong>0.90%</strong></div>`;
  pushModal(`ℹ️ ${c[lang]}`, `<div style="font-size:0.74rem; color:var(--cyan); margin-bottom:8px;">Soft-Pity: ${c.softPity} • Hard-Pity: ${c.hardPity} (${rName(c.pityMinRarity)}+)</div><div style="background:#070c18; border-radius:10px; border:1px solid var(--border); margin-bottom:10px;">${rows}</div><button class="btn" style="width:100%;" onclick="popModal()">◀ ${lang === 'de' ? 'Zurück' : 'Back'}</button>`);
}

function buyShopChest(chestId) {
  if (animationLocked) return;
  const c = SHOP_CHESTS.find(x => x.id === chestId);
  if (!c || state.coins < c.price) return;
  state.coins -= c.price;
  setTextIfExists('coin-count', state.coins);
  openChestTapStep(c, () => save());
}

function drawPixelWheelCanvas(angleRad) {
  const cv = document.getElementById('pixel-wheel-cv');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  const cx = 80, cy = 84, radius = 54;
  const segs = SPIN_REWARDS.length;
  const step = (Math.PI * 2) / segs;

  ctx.fillStyle = '#7f1d1d'; ctx.fillRect(60, 138, 40, 12);
  ctx.fillStyle = '#fef3c7'; ctx.fillRect(54, 148, 52, 6);

  for (let i = 0; i < segs; i++) {
    const a0 = angleRad + i * step;
    const a1 = a0 + step;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, radius, a0, a1); ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fef3c7'; ctx.fill();
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.stroke();
    const mid = (a0 + a1) / 2;
    ctx.fillStyle = getRarityMeta(SPIN_REWARDS[i].rarity).hex;
    ctx.fillRect(cx + Math.cos(mid) * 38 - 3, cy + Math.sin(mid) * 38 - 3, 6, 6);
  }

  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#b45309'; ctx.fillRect(cx - 8, cy - 8, 16, 16);
  ctx.fillStyle = '#7f1d1d'; ctx.fillRect(cx - 4, cy - 4, 8, 8);
  ctx.fillStyle = '#fde047'; ctx.fillRect(cx - 6, 14, 12, 16); ctx.fillRect(cx - 3, 28, 6, 8);
}

let currentWheelAngle = 0;
async function runPixelWheelSpin() {
  if (animationLocked || state.coins < 650) return;
  animationLocked = true;
  state.coins -= 650;
  setTextIfExists('coin-count', state.coins);
  const btn = document.getElementById('btn-spin-wheel');
  if (btn) btn.disabled = true;

  const winIdx = rollFromWeights(SPIN_REWARDS.map(x => x.weight));
  const prize = SPIN_REWARDS[winIdx];
  const segAngle = (Math.PI * 2) / SPIN_REWARDS.length;
  const desiredAngle = (-Math.PI / 2) - (winIdx * segAngle + segAngle / 2);
  const startAngle = currentWheelAngle;
  const normDiff = ((desiredAngle - startAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const endAngle = startAngle + Math.PI * 2 * 6 + normDiff;
  const t0 = performance.now();

  await new Promise(resolve => {
    function frame(now) {
      const p = Math.min(1, (now - t0) / 3600);
      currentWheelAngle = startAngle + (endAngle - startAngle) * (1 - Math.pow(1 - p, 4));
      drawPixelWheelCanvas(currentWheelAngle);
      if (p < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });

  animationLocked = false;
  if (prize.type === 'coins') {
    state.coins += prize.amount;
    save();
    setTextIfExists('spin-result-txt', `🎉 +${prize.amount} Coins!`);
    const b = document.getElementById('btn-spin-wheel');
    if (b) b.disabled = state.coins < 650;
  } else {
    const newItem = generateItem(Math.random() < 0.009 ? 99 : prize.rarity);
    state.inventory.push(newItem);
    save();
    showItemsRewardModal('🎡 Pixel Lucky Wheel', [newItem]);
  }
}

/* INVENTAR */
function openInventoryModal(filterSlot = 'all') {
  const lang = getLang();
  const rankOf = (rId) => (rId === 99 ? 13 : rId);
  const list = filterSlot === 'all' ? state.inventory : state.inventory.filter(i => i.slot === filterSlot);
  const sorted = [...list].sort((a, b) => rankOf(b.rarity) - rankOf(a.rarity));
  const slots = ['all', 'helm', 'chest', 'legs', 'boots', 'weapon', 'accessory'];

  const topControls = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
      <div style="display:flex; gap:6px; overflow-x:auto; flex:1;">
        ${slots.map(s => `<button class="btn btn-sm ${filterSlot === s ? '' : 'btn-ghost'}" onclick="openInventoryModal('${s}')">${s === 'all' ? (lang === 'de' ? 'Alle' : 'All') : t('slot' + s.charAt(0).toUpperCase() + s.slice(1))}</button>`).join('')}
      </div>
      <button class="btn btn-gold btn-sm" onclick="openAutoSellModal()">🪙 Auto-Sell</button>
    </div>
  `;

  const grid = sorted.length === 0
    ? `<div style="text-align:center; color:var(--muted); padding:20px; font-size:0.84rem;">${lang === 'de' ? 'Keine Items vorhanden.' : 'No items here.'}</div>`
    : `<div class="inv-grid">` + sorted.map(it => {
        const rar = getRarityMeta(it.rarity);
        const isEq = state.equipped[it.slot] === it.uid;
        return `<div class="sq-item ${rar.cls}" onclick="openItemDetailModal('${escapeHtml(it.uid)}')">${isEq ? `<span class="sq-eq-tag">EQ</span>` : ''}<canvas id="sq-cv-${escapeHtml(it.uid)}" width="64" height="64" style="width:46px; height:46px;"></canvas><span class="sq-type-tag">${escapeHtml(it.type)}</span></div>`;
      }).join('') + `</div>`;

  const drawInvCanvases = () => sorted.forEach(it => drawItemPixelArt('sq-cv-' + it.uid, it));
  const body = topControls + grid;
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('invBtn')) replaceTopModal(t('invBtn'), body, drawInvCanvases);
  else pushModal(t('invBtn'), body, drawInvCanvases);
}

function openItemDetailModal(uid) {
  const lang = getLang();
  const it = state.inventory.find(i => i.uid === uid);
  if (!it) return;
  const rar = getRarityMeta(it.rarity);
  const isEq = state.equipped[it.slot] === uid;
  const setInfo = it.bossSetFloor && BOSS_ARMOR_SETS[it.bossSetFloor]
    ? `<div style="margin-top:6px; color:#e9d5ff; font-size:0.74rem;">👑 ${escapeHtml(BOSS_ARMOR_SETS[it.bossSetFloor][lang])} (4/4 Bonus aktiv)</div>`
    : '';
  const elemInfo = it.elementKey && ELEMENTS[it.elementKey]
    ? `<div style="margin-top:4px; color:${ELEMENTS[it.elementKey].color}; font-size:0.76rem; font-weight:800;">✨ ${escapeHtml(ELEMENTS[it.elementKey][lang])} • Second-Hit ${it.catalystPct}%</div>`
    : '';

  pushModal(lang === 'de' ? 'Item-Details' : 'Item Details', `
    <div style="text-align:center; margin-bottom:12px;">
      <canvas id="det-cv-${escapeHtml(it.uid)}" width="96" height="96" style="width:80px; height:80px; background:#070c18; border:2px solid ${rar.hex}; border-radius:14px; padding:6px;"></canvas>
      <div style="font-size:1.05rem; font-weight:900; color:${rar.hex}; margin-top:8px;">${escapeHtml(tplName(it))}</div>
      <div style="font-size:0.78rem; color:var(--muted);">${escapeHtml(rName(it.rarity))} • ${escapeHtml(it.type)} (${it.slot})</div>
      ${setInfo}
      ${elemInfo}
    </div>
    <div style="background:#070c18; border:1px solid var(--border); border-radius:12px; padding:10px; margin-bottom:12px; font-size:0.84rem;">
      <div>⚔️ Strength: <strong style="color:${it.str >= 0 ? '#4ade80' : '#f87171'};">${it.str >= 0 ? '+' + it.str : it.str}</strong></div>
      <div style="margin-top:4px;">💨 Agility: <strong style="color:${it.agi >= 0 ? '#4ade80' : '#f87171'};">${it.agi >= 0 ? '+' + it.agi : it.agi}</strong></div>
      ${it.enemyDodgeReducePct ? `<div style="margin-top:4px; color:#c084fc;">🎯 Gegner-Ausweichen: <strong>-${it.enemyDodgeReducePct}%</strong></div>` : ''}
    </div>
    <div style="display:flex; gap:8px;">
      <button class="btn" style="flex:1;" onclick="equipFromDetail('${escapeHtml(it.uid)}')">${isEq ? (lang === 'de' ? 'Ablegen' : 'Unequip') : (lang === 'de' ? 'Ausrüsten' : 'Equip')}</button>
      ${!isEq ? `<button class="btn btn-gold" onclick="sellFromDetail('${escapeHtml(it.uid)}')">🪙 ${lang === 'de' ? 'Verkaufen' : 'Sell'} (+${it.sellPrice})</button>` : ''}
    </div>
  `, () => drawItemPixelArt('det-cv-' + it.uid, it));
}

function equipFromDetail(uid) {
  const it = state.inventory.find(i => i.uid === uid);
  if (!it) return;
  state.equipped[it.slot] = state.equipped[it.slot] === uid ? null : uid;
  save();
  popModal();
  openInventoryModal('all');
}

function sellFromDetail(uid) {
  const idx = state.inventory.findIndex(i => i.uid === uid);
  if (idx === -1 || state.equipped[state.inventory[idx].slot] === uid) return;
  state.coins += state.inventory[idx].sellPrice;
  state.inventory.splice(idx, 1);
  save();
  popModal();
  openInventoryModal('all');
}

/* ==========================================================================
   6. AUSSEHEN, EINSTELLUNGEN, 3 SPIELSTÄNDE & SAVE-BACKUP
   ========================================================================== */
function openAppearanceModal() {
  const lang = getLang();
  const hairs = [
    { label: 'Braun', hex: '#92400e' }, { label: 'Schwarz', hex: '#0f172a' },
    { label: 'Silber', hex: '#e2e8f0' }, { label: 'Rot', hex: '#dc2626' }, { label: 'Violett', hex: '#9333ea' }
  ];
  const outfits = [
    { label: 'Schatten-Blau', hex: '#1e293b' }, { label: 'Karmesin', hex: '#7f1d1d' },
    { label: 'Smaragd', hex: '#14532d' }, { label: 'Königs-Lila', hex: '#4c1d95' }
  ];
  const trims = [
    { label: 'Cyan', hex: '#38bdf8' }, { label: 'Gold', hex: '#fbbf24' },
    { label: 'Pink', hex: '#ec4899' }, { label: 'Grün', hex: '#22c55e' }
  ];

  pushModal(t('appearanceTitle'), `
    <label>${lang === 'de' ? 'Haarfarbe' : 'Hair Color'}</label>
    <select id="app-hair">${hairs.map(h => `<option value="${h.hex}" ${state.appearance.hair === h.hex ? 'selected' : ''}>${h.label}</option>`).join('')}</select>
    <label>${lang === 'de' ? 'Kleidungsfarbe' : 'Outfit Color'}</label>
    <select id="app-outfit">${outfits.map(o => `<option value="${o.hex}" ${state.appearance.outfit === o.hex ? 'selected' : ''}>${o.label}</option>`).join('')}</select>
    <label>${lang === 'de' ? 'Akzent / Klinge' : 'Accent / Blade'}</label>
    <select id="app-trim">${trims.map(tr => `<option value="${tr.hex}" ${state.appearance.trim === tr.hex ? 'selected' : ''}>${tr.label}</option>`).join('')}</select>
    <button class="btn" style="width:100%;" onclick="saveAppearance()">💾 ${lang === 'de' ? 'Speichern' : 'Save'}</button>
  `);
}

function saveAppearance() {
  state.appearance.hair = document.getElementById('app-hair')?.value || state.appearance.hair;
  state.appearance.outfit = document.getElementById('app-outfit')?.value || state.appearance.outfit;
  state.appearance.trim = document.getElementById('app-trim')?.value || state.appearance.trim;
  save();
  popModal();
}

function openSettingsModal() {
  const lang = getLang();
  const backupJson = JSON.stringify(state);
  const slotCards = [1, 2, 3].map(num => {
    const raw = num === activeSlot ? JSON.stringify(state) : safeGetStorage(SLOT_KEYS[num - 1]);
    let summary = lang === 'de' ? 'Leer (Neuer Spielstand)' : 'Empty (New Save)';
    if (raw) {
      const parsed = safeParseJson(raw);
      if (parsed) summary = `Lv.${parsed.level || 1} • ${parsed.coins ?? 0} 🪙 • Ebene ${parsed.maxDungeon || 1}`;
    }
    return `
      <button class="slot-card-btn ${num === activeSlot ? 'active-slot' : ''}" onclick="switchSaveSlot(${num})">
        <div>
          <div style="font-weight:900; color:${num === activeSlot ? 'var(--gold)' : 'var(--cyan)'};">Slot ${num} ${num === activeSlot ? '• AKTIV' : ''}</div>
          <div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(summary)}</div>
        </div>
        <span style="font-size:0.78rem; font-weight:800;">${num === activeSlot ? '✓' : (lang === 'de' ? 'Laden' : 'Load')}</span>
      </button>
    `;
  }).join('');

  const body = `
    <label>${t('langLabel')}</label>
    <select id="cfg-lang" onchange="changeLang(this.value)">
      <option value="de" ${state.lang === 'de' ? 'selected' : ''}>Deutsch (Standard)</option>
      <option value="en" ${state.lang === 'en' ? 'selected' : ''}>English</option>
    </select>

    <div style="background:#070c18; border:1px solid var(--border); border-radius:12px; padding:12px; margin-top:6px;">
      <div style="font-weight:800; color:var(--gold); margin-bottom:8px;">🗂️ ${lang === 'de' ? 'Spielstände (3 Slots)' : 'Save Slots (3)'}</div>
      ${slotCards}
    </div>

    <div style="background:#070c18; border:1px solid var(--border); border-radius:12px; padding:12px; margin-top:10px;">
      <div style="font-weight:800; color:var(--cyan); margin-bottom:6px;">💾 Backup (Export / Import)</div>
      <textarea id="save-backup-box" rows="3" style="font-size:0.72rem;">${escapeHtml(backupJson)}</textarea>
      <div style="display:flex; gap:8px;">
        <button class="btn btn-sm" style="flex:1;" onclick="copyBackupSave()">📋 Kopieren</button>
        <button class="btn btn-green btn-sm" style="flex:1;" onclick="importBackupSave()">📥 Laden</button>
      </div>
    </div>

    <div style="background:rgba(239,68,68,0.08); border:1px solid rgba(239,68,68,0.4); border-radius:12px; padding:12px; margin-top:10px;">
      <div style="font-weight:800; color:#fca5a5; margin-bottom:4px;">${t('resetTitle')}</div>
      <div style="font-size:0.76rem; color:var(--muted); margin-bottom:10px;">${t('resetDesc')}</div>
      <button class="btn btn-red" style="width:100%;" onclick="resetProgressKeepHabits()">${t('resetBtn')}</button>
    </div>
  `;

  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('settingsTitle')) replaceTopModal(t('settingsTitle'), body);
  else pushModal(t('settingsTitle'), body);
}

function copyBackupSave() {
  const box = document.getElementById('save-backup-box');
  if (!box) return;
  box.select();
  navigator.clipboard?.writeText(box.value).catch(() => {});
}

function importBackupSave() {
  const box = document.getElementById('save-backup-box');
  if (!box) return;
  const parsed = safeParseJson(box.value);
  if (!parsed) return;
  state = hydrateState(parsed);
  save();
  popModal();
}

function changeLang(newLang) {
  state.lang = newLang === 'en' ? 'en' : 'de';
  save();
}

function resetProgressKeepHabits() {
  const savedHabits = state.habits.map(h => normalizeHabit({ ...h, cooldownUntil: 0 }));
  const keptLang = state.lang;
  const keptApp = { ...state.appearance };
  state = defaultState();
  state.lang = keptLang;
  state.appearance = keptApp;
  state.habits = savedHabits;
  save();
  popModal();
}

/* ==========================================================================
   7. ANTIKES BESTIARIUM, DUNGEONS (150) & KAMPF (SECOND-HIT + CATALYSTS)
   ========================================================================== */
let bestiaryPageIdx = 0;

function getWorldForFloor(floor) {
  return DUNGEON_WORLDS.find(w => floor >= w.min && floor <= w.max) || DUNGEON_WORLDS[0];
}

function openBestiaryModal(pageIdx = null) {
  const lang = getLang();
  if (pageIdx !== null) bestiaryPageIdx = Math.max(0, Math.min(DUNGEON_WORLDS.length - 1, pageIdx));
  else bestiaryPageIdx = Math.max(0, DUNGEON_WORLDS.indexOf(getWorldForFloor(state.selectedDungeon)));

  const w = DUNGEON_WORLDS[bestiaryPageIdx];
  const elem = ELEMENTS[w.element] || ELEMENTS.frost;
  const weakColor = w.weakBonusPct >= 50 ? '#e879f9' : '#4ade80';

  const mobRows = w.mobs.map((m, idx) => `
    <div class="bestiary-mob-row">
      <canvas id="best-mob-${idx}" width="48" height="48" class="bestiary-mob-thumb"></canvas>
      <div style="font-size:0.8rem; font-weight:700;">${escapeHtml(m[lang] || m.de)}</div>
    </div>
  `).join('') + `
    <div class="bestiary-mob-row" style="border-color:rgba(248,113,113,0.65);">
      <canvas id="best-boss-cv" width="48" height="48" class="bestiary-mob-thumb"></canvas>
      <div style="font-size:0.82rem; font-weight:900; color:#fca5a5;">👑 Boss: ${escapeHtml(w.boss[lang] || w.boss.de)}</div>
    </div>
  `;

  const roadmapRows = ARMOR_ROADMAP.map(r => {
    const setObj = Object.values(BOSS_ARMOR_SETS).find(s => s.key === r.setKey);
    return `<div style="font-size:0.74rem; margin-top:4px;"><b>${r.floors}:</b> <span style="color:#fde68a;">${escapeHtml(setObj ? setObj[lang] : r.de)}</span> • <span style="color:#93c5fd;">${escapeHtml(r[lang])}</span></div>`;
  }).join('');

  const body = `
    <div class="bestiary-page">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span class="bestiary-badge" style="color:${w.color}; border-color:${w.color};">${lang === 'de' ? 'Seite' : 'Page'} ${bestiaryPageIdx + 1} / ${DUNGEON_WORLDS.length}</span>
        <span style="font-size:0.74rem; color:#fde68a; font-weight:800;">${lang === 'de' ? 'Ebene' : 'Floor'} ${w.min}–${w.max}</span>
      </div>
      <div style="font-size:1.12rem; font-weight:900; color:${w.color}; margin-bottom:10px;">${escapeHtml(w[lang] || w.de)}</div>
      <div style="margin-bottom:10px;">
        <div style="font-size:0.7rem; color:#d6c39c; font-weight:800; margin-bottom:5px;">👾 ${lang === 'de' ? 'GEGNER & BOSS' : 'ENEMIES & BOSS'}</div>
        ${mobRows}
      </div>
      <div style="background:rgba(10,7,4,0.52); border:1px solid rgba(217,119,6,0.35); border-radius:10px; padding:9px; margin-bottom:8px;">
        <div style="font-size:0.7rem; color:#d6c39c; font-weight:800; margin-bottom:3px;">📜 ${lang === 'de' ? 'BIOM-DROP-TABELLE & ELEMENT' : 'BIOME DROP TABLE & ELEMENT'}</div>
        <div style="font-size:0.78rem; color:${elem.color}; font-weight:800;">✨ ${escapeHtml(elem[lang])} (Second-Hit ${elem.secondHitPct}%)</div>
        <div style="font-size:0.74rem; color:#f5ebd6; margin-top:2px;">🛡️ Rüstung: <b>${w.armorDropPct}%</b> • 🔮 Catalyst: <b>${w.catalystDropPct}%</b></div>
      </div>
      <div style="background:rgba(10,7,4,0.52); border:1px solid ${weakColor}; border-radius:10px; padding:9px; margin-bottom:8px;">
        <div style="font-size:0.7rem; color:#d6c39c; font-weight:800; margin-bottom:2px;">⚔️ ${lang === 'de' ? 'SCHWÄCHE' : 'WEAKNESS'}</div>
        <div style="font-size:0.86rem; font-weight:900; color:${weakColor};">${escapeHtml(w.weakName[lang] || w.weakName.de)} (+${w.weakBonusPct}% DMG)</div>
      </div>
      <div style="background:rgba(10,7,4,0.45); border:1px solid rgba(217,119,6,0.28); border-radius:10px; padding:9px;">
        <div style="font-size:0.7rem; color:#fde68a; font-weight:800;">🧭 ${lang === 'de' ? 'RÜSTUNGS-FAHRPLAN (100–150)' : 'ARMOR ROADMAP (100–150)'}</div>
        ${roadmapRows}
      </div>
    </div>
    <div class="bestiary-nav-row">
      <button class="btn btn-ghost btn-sm" ${bestiaryPageIdx === 0 ? 'disabled' : ''} onclick="openBestiaryModal(${bestiaryPageIdx - 1})">◀ ${lang === 'de' ? 'Zurück' : 'Prev'}</button>
      <span style="font-size:0.74rem; color:var(--muted); font-weight:800;">${bestiaryPageIdx + 1} / ${DUNGEON_WORLDS.length}</span>
      <button class="btn btn-ghost btn-sm" ${bestiaryPageIdx === DUNGEON_WORLDS.length - 1 ? 'disabled' : ''} onclick="openBestiaryModal(${bestiaryPageIdx + 1})">${lang === 'de' ? 'Weiter' : 'Next'} ▶</button>
    </div>
  `;

  const drawBestiaryThumbs = () => {
    w.mobs.forEach((m, idx) => drawEnemyPixelArt('best-mob-' + idx, w, m.kind));
    drawEnemyPixelArt('best-boss-cv', w, 'boss');
  };

  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent.includes(t('bestiaryBtn'))) replaceTopModal(`📕 ${t('bestiaryBtn')} (${DUNGEON_WORLDS.length})`, body, drawBestiaryThumbs);
  else pushModal(`📕 ${t('bestiaryBtn')} (${DUNGEON_WORLDS.length})`, body, drawBestiaryThumbs);
}

function getEncounterList(floor) {
  const lang = getLang();
  const world = getWorldForFloor(floor);
  const unit = ((floor - 1) % 10) + 1;
  let scale = floor <= 35 ? Math.pow(1.072, floor - 1) : Math.pow(1.072, 34) * Math.pow(1.046, floor - 35);
  if (floor > 100) scale *= Math.pow(1.042, floor - 100);

  const isNineWave = unit === 9;
  const count = unit === 10 ? 1 : (isNineWave ? 3 : (unit >= 4 ? 2 : 1));
  const nineHpMult = isNineWave ? 0.62 : 1.0;
  const nineAtkMult = isNineWave ? 0.65 : 1.0;

  const enemies = [];
  for (let i = 0; i < count; i++) {
    if (unit === 10) {
      const bossMult = floor === 150 ? 1.25 : 1.0;
      const maxHp = Math.round(165 * scale * bossMult);
      enemies.push({ name: world.boss[lang] || world.boss.de, kind: 'boss', maxHp, hp: maxHp, atk: Math.round(17.5 * scale * bossMult), coinDrop: Math.round(50 + Math.min(95, floor * 0.5)), xpDrop: Math.round(74 * scale) });
    } else {
      const mob = world.mobs[(floor + i) % world.mobs.length];
      const maxHp = Math.round(78 * scale * nineHpMult);
      enemies.push({ name: `${mob[lang] || mob.de} #${i + 1}`, kind: mob.kind, maxHp, hp: maxHp, atk: Math.round(11.5 * scale * nineAtkMult), coinDrop: Math.min(85, Math.max(14, Math.round(14 + floor * 0.45))), xpDrop: Math.round(30 * scale) });
    }
  }
  return { world, unit, isBoss: unit === 10, enemies };
}

function renderDungeonPath() {
  const lang = getLang();
  const pathEl = document.getElementById('dungeon-path');
  setTextIfExists('dungeon-progress-txt', `${lang === 'de' ? 'Frei' : 'Unlocked'}: ${state.maxDungeon}/${MAX_FLOOR}`);
  if (!pathEl) return;

  let html = '';
  for (let f = 1; f <= MAX_FLOOR; f++) {
    const w = getWorldForFloor(f);
    const isBoss = f % 10 === 0;
    const unlocked = f <= state.maxDungeon;
    const cleared = f < state.maxDungeon;
    const isCur = f === state.selectedDungeon;
    html += `
      <div class="path-node-row">
        <div class="path-node ${unlocked ? 'unlocked' : 'locked'} ${cleared ? 'cleared' : ''} ${isCur ? 'current' : ''} ${isBoss ? 'boss-node' : ''}" onclick="selectFloor(${f})">
          <div style="font-size:1.1rem;">${!unlocked ? '🔒' : (cleared ? '✅' : (isBoss ? '👑' : '⚔️'))}</div>
          <div>
            <div style="font-weight:900; font-size:0.84rem; color:${isBoss ? '#fca5a5' : '#fff'};">${lang === 'de' ? 'Ebene' : 'Floor'} ${f} ${isBoss ? 'BOSS' : ''}</div>
            <div style="font-size:0.66rem; color:${w.color};">${w[lang]}</div>
          </div>
        </div>
      </div>
    `;
  }
  pathEl.innerHTML = html;
  renderSelectedFloorSummary();
}

function selectFloor(f) {
  if (f > state.maxDungeon || battleState.busy) return;
  state.selectedDungeon = f;
  state.lastBattleOutcome = null;
  renderDungeonPath();
}

function renderSelectedFloorSummary() {
  const lang = getLang();
  const enc = getEncounterList(state.selectedDungeon);
  const firstE = enc.enemies[0];
  const bossSet = BOSS_ARMOR_SETS[state.selectedDungeon];
  const elem = ELEMENTS[enc.world.element] || ELEMENTS.frost;
  setTextIfExists('sel-floor-title', `${lang === 'de' ? 'Ebene' : 'Floor'} ${state.selectedDungeon} • ${enc.world[lang]}`);
  setTextIfExists('sel-floor-count', `${lang === 'de' ? 'Gegner' : 'Enemies'}: ${enc.enemies.length}`);
  setTextIfExists('sel-floor-info', `${firstE.name} • ❤️ ${firstE.maxHp} • ⚔️ ${firstE.atk} • ${elem[lang]} (${elem.secondHitPct}%) • Schwäche: ${enc.world.weakName[lang]} (+${enc.world.weakBonusPct}%)${enc.isBoss && bossSet ? ` • 👑 ${bossSet[lang]} (${enc.world.armorDropPct}%) + Catalyst (${enc.world.catalystDropPct}%)` : ''}`);

  const postBox = document.getElementById('post-battle-choice');
  if (!postBox) return;
  if (state.lastBattleOutcome && state.lastBattleOutcome.floor === state.selectedDungeon) {
    postBox.style.display = 'block';
    if (state.lastBattleOutcome.won && state.selectedDungeon < MAX_FLOOR) {
      postBox.innerHTML = `<button class="btn btn-green" style="width:100%;" onclick="advanceToNextFloor()">➡️ ${lang === 'de' ? `Weiter / Advance (Ebene ${state.selectedDungeon + 1})` : `Continue / Advance (Floor ${state.selectedDungeon + 1})`}</button>`;
    } else if (!state.lastBattleOutcome.won) {
      postBox.innerHTML = `<button class="btn btn-ghost" style="width:100%;" onclick="retreatFromFloor()">↩️ ${lang === 'de' ? 'Rückzug' : 'Retreat'}</button>`;
    } else postBox.style.display = 'none';
  } else postBox.style.display = 'none';
}

function advanceToNextFloor() {
  if (state.selectedDungeon < MAX_FLOOR) { state.selectedDungeon++; state.lastBattleOutcome = null; save(); }
}

function retreatFromFloor() {
  state.lastBattleOutcome = null;
  renderSelectedFloorSummary();
}

let battleState = { active: false, busy: false, floor: 1, world: null, isBoss: false, enemies: [], waveIdx: 0, playerHp: 100, playerMaxHp: 100 };

function openBattleWindow() {
  const lang = getLang();
  if (battleState.busy) return;
  const stats = computeStats();
  const enc = getEncounterList(state.selectedDungeon);
  battleState = { active: true, busy: true, floor: state.selectedDungeon, world: enc.world, isBoss: enc.isBoss, enemies: enc.enemies, waveIdx: 0, playerHp: stats.hp, playerMaxHp: stats.hp };
  activeBattleWindow = true;

  if (enc.isBoss) {
    const bossEnemy = enc.enemies[0];
    const bossSet = BOSS_ARMOR_SETS[battleState.floor];
    pushModal('👑 BOSS INTRO', `
      <div class="boss-intro-box">
        <div class="boss-intro-bar-wrap" id="boss-intro-bar">
          <div style="display:flex; justify-content:space-between; font-size:0.74rem; font-weight:800; color:#fca5a5;">
            <span>${escapeHtml(bossEnemy.name)}</span>
            <span>HP ${bossEnemy.maxHp}</span>
          </div>
          <div class="boss-intro-hp-bg"><div class="boss-intro-hp-fill" id="boss-intro-hp-fill"></div></div>
        </div>
        <div style="font-size:0.72rem; letter-spacing:2px; color:#fca5a5; font-weight:900;">⚠️ BOSS ALARM • EBENE ${battleState.floor}</div>
        <div class="boss-intro-anim" style="margin:10px 0;"><canvas id="boss-intro-cv" width="128" height="128" class="idle-bob" style="width:118px; height:118px; margin:0 auto; display:block;"></canvas></div>
        <div style="font-size:1.12rem; font-weight:900; color:#fff;">${escapeHtml(bossEnemy.name)}</div>
        <div style="font-size:0.76rem; color:var(--gold); margin-top:4px;">${bossSet ? `👑 ${escapeHtml(bossSet[lang])} • +${bossSet.bonus.hp}% HP / +${bossSet.bonus.str}% STR` : ''}</div>
        <button class="btn btn-red" style="width:100%; margin-top:12px;" onclick="startBossBattleAfterIntro()">⚔️ ${lang === 'de' ? 'Kampf beginnen' : 'Enter Boss Fight'}</button>
      </div>
    `, () => {
      drawEnemyPixelArt('boss-intro-cv', battleState.world, 'boss');
      const barWrap = document.getElementById('boss-intro-bar');
      const hpFill = document.getElementById('boss-intro-hp-fill');
      requestAnimationFrame(() => {
        if (barWrap) barWrap.classList.add('visible');
        setTimeout(() => { if (hpFill) hpFill.style.width = '100%'; }, 160);
      });
    });
    return;
  }
  renderBattleArenaModal();
}

function startBossBattleAfterIntro() {
  popModal();
  renderBattleArenaModal(true);
}

function renderBattleArenaModal(fromBossIntro = false) {
  const lang = getLang();
  const stats = computeStats();
  battleState.busy = false;
  pushModal(`${lang === 'de' ? 'Ebene' : 'Floor'} ${battleState.floor} • ${battleState.world[lang]}`, `
    <div class="battle-stage-box" id="arena-camera-box">
      <div style="display:flex; justify-content:space-between; font-size:0.74rem; color:var(--muted);">
        <span id="mw-wave-txt">1 / ${battleState.enemies.length}</span>
        <span style="color:var(--cyan); font-weight:700;">⚔️ ${stats.str} | 🛡️ ${stats.resistPct}% | 💨 ${stats.dodgePct}%</span>
      </div>
      <div class="fighters-stage">
        <div class="fighter-unit" id="unit-enemy">
          <div class="sprite-frame" id="frame-enemy"><canvas id="mw-enemy-cv" width="96" height="96" class="idle-bob" style="width:96px; height:96px;"></canvas></div>
          <div id="mw-enemy-name" style="font-weight:800; font-size:0.8rem; color:#fca5a5;"></div>
          <div class="hp-bar-stack" id="mw-enemy-hp-stack"><div class="hp-trail" id="mw-enemy-trail" style="width:100%;"></div><div class="hp-current enemy" id="mw-enemy-hp-bar" style="width:100%;"></div></div>
          <div class="hp-text" id="mw-enemy-hp-txt"></div>
        </div>
        <div style="font-weight:900; color:var(--cyan); align-self:center;">VS</div>
        <div class="fighter-unit" id="unit-player">
          <div class="sprite-frame" id="frame-player"><canvas id="mw-player-cv" width="96" height="128" class="idle-bob" style="width:82px; height:110px;"></canvas></div>
          <div style="font-weight:800; font-size:0.8rem; color:var(--cyan);">${t('you')} (Lv.${state.level})</div>
          <div class="hp-bar-stack"><div class="hp-trail" id="mw-player-trail" style="width:100%;"></div><div class="hp-current" id="mw-player-hp-bar" style="width:100%;"></div></div>
          <div class="hp-text" id="mw-player-hp-txt"></div>
        </div>
      </div>
      <button class="btn btn-red" style="width:100%;" id="mw-btn-strike" onclick="mwExecuteExchangeRound()">⚔️ ${lang === 'de' ? 'Schlagabtausch ausführen' : 'Execute Exchange'}</button>
      <div class="battle-log" id="mw-battle-log"></div>
    </div>
  `, () => {
    drawHeroPixelArt('mw-player-cv');
    updatePlayerHPVisuals();
    mwSetupWave(0);
    if (fromBossIntro) {
      const eStack = document.getElementById('mw-enemy-hp-stack');
      if (eStack) {
        eStack.style.transform = 'translateY(-14px)';
        requestAnimationFrame(() => setTimeout(() => { eStack.classList.add('settle-drop'); eStack.style.transform = ''; }, 90));
      }
    }
  });
}

function mwAppendLog(msg) {
  const log = document.getElementById('mw-battle-log');
  if (!log) return;
  log.innerHTML += `<div>${msg}</div>`;
  log.scrollTop = log.scrollHeight;
}

function mwSetupWave(idx) {
  battleState.waveIdx = idx;
  const e = battleState.enemies[idx];
  const unitEl = document.getElementById('unit-enemy');
  if (unitEl) { unitEl.style.opacity = '1'; unitEl.style.transform = 'translateX(45px)'; setTimeout(() => { unitEl.style.transform = 'translateX(0px)'; }, 30); }
  setTextIfExists('mw-wave-txt', `${idx + 1} / ${battleState.enemies.length}`);
  setTextIfExists('mw-enemy-name', e.name);
  drawEnemyPixelArt('mw-enemy-cv', battleState.world, e.kind);
  updateEnemyHPVisuals(e);
  const btn = document.getElementById('mw-btn-strike');
  if (btn) btn.disabled = battleState.busy;
  mwAppendLog(`<span style="color:var(--cyan);">⚔️ ${escapeHtml(e.name)}</span>`);
}

function updateEnemyHPVisuals(enemy) {
  const pct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
  const bar = document.getElementById('mw-enemy-hp-bar');
  const trail = document.getElementById('mw-enemy-trail');
  if (bar) bar.style.width = pct + '%';
  setTextIfExists('mw-enemy-hp-txt', `${enemy.hp} / ${enemy.maxHp} HP`);
  setTimeout(() => { if (trail) trail.style.width = pct + '%'; }, 250);
}

function updatePlayerHPVisuals() {
  const pct = Math.max(0, Math.min(100, (battleState.playerHp / battleState.playerMaxHp) * 100));
  const bar = document.getElementById('mw-player-hp-bar');
  const trail = document.getElementById('mw-player-trail');
  if (bar) bar.style.width = pct + '%';
  setTextIfExists('mw-player-hp-txt', `${battleState.playerHp} / ${battleState.playerMaxHp} HP`);
  setTimeout(() => { if (trail) trail.style.width = pct + '%'; }, 250);
}

function spawnImpactSparks(frameId, color = '#fde047') {
  const frame = document.getElementById(frameId);
  if (!frame) return;
  const count = 6 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'spark-dot';
    dot.style.background = color;
    dot.style.boxShadow = `0 0 6px ${color}`;
    const size = 4 + Math.floor(Math.random() * 4);
    dot.style.width = size + 'px'; dot.style.height = size + 'px';
    dot.style.borderRadius = Math.random() < 0.5 ? '50%' : '1px';
    dot.style.left = '50%'; dot.style.top = '45%';
    frame.appendChild(dot);
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 24 + Math.random() * 18;
    requestAnimationFrame(() => {
      dot.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0.2)`;
      dot.style.opacity = '0';
    });
    setTimeout(() => dot.remove(), 260);
  }
}

function spawnFloatingDamage(frameId, labelText, tier = 'normal', color = null) {
  const frame = document.getElementById(frameId);
  if (!frame) return;
  const pop = document.createElement('div');
  pop.className = `floating-dmg dmg-${tier}`;
  if (color) pop.style.color = color;
  pop.textContent = labelText;
  frame.appendChild(pop);
  setTimeout(() => pop.remove(), 660);
}

async function runDodgeAnimation(side) {
  const lang = getLang();
  const unitEl = document.getElementById('unit-' + side);
  const canvasEl = document.getElementById(side === 'player' ? 'mw-player-cv' : 'mw-enemy-cv');
  const dashX = side === 'player' ? 28 : -28;
  spawnFloatingDamage('frame-' + side, lang === 'de' ? 'AUSGEWICHEN!' : 'DODGED!', 'dodge');
  if (canvasEl) canvasEl.classList.add('dodge-ghost');
  if (unitEl) unitEl.style.transform = `translateX(${dashX}px) translateY(-6px)`;
  await waitMs(170);
  if (unitEl) unitEl.style.transform = `translateX(${Math.round(dashX * 0.4)}px)`;
  await waitMs(140);
  if (canvasEl) canvasEl.classList.remove('dodge-ghost');
  if (unitEl) unitEl.style.transform = 'translateX(0px)';
  await waitMs(110);
}

function shakeCamera120ms() {
  const cam = document.getElementById('arena-camera-box');
  if (!cam) return;
  ['translateX(-5px)', 'translateX(5px)', 'translateX(-4px)', 'translateX(0px)'].forEach((tr, idx) => {
    setTimeout(() => { cam.style.transform = tr; }, idx * 30);
  });
}

async function runFourBeatAttack(attackerSide, defenderSide, dmgAmount, tier, pitchFactor) {
  const atkEl = document.getElementById('unit-' + attackerSide);
  const defEl = document.getElementById('unit-' + defenderSide);
  const defCanvas = document.getElementById(defenderSide === 'enemy' ? 'mw-enemy-cv' : 'mw-player-cv');
  const dirSign = attackerSide === 'player' ? -1 : 1;

  if (atkEl) atkEl.style.transform = `translateX(${dirSign * 14}px)`;
  await waitMs(120);
  if (atkEl) atkEl.style.transform = `translateX(${-dirSign * 28}px)`;
  await waitMs(100);
  if (defCanvas) defCanvas.classList.add('hit-flash-white');
  spawnImpactSparks('frame-' + defenderSide);
  spawnFloatingDamage('frame-' + defenderSide, `-${dmgAmount}`, tier);
  playHitSound(pitchFactor);
  shakeCamera120ms();
  await waitMs(70);
  if (defCanvas) defCanvas.classList.remove('hit-flash-white');
  if (atkEl) atkEl.style.transform = 'translateX(0px)';
  if (defEl) defEl.style.transform = `translateX(${-dirSign * 9}px)`;
  await waitMs(90);
  if (defEl) defEl.style.transform = 'translateX(0px)';
  await waitMs(90);
}

async function animateKnockoutSlideOff(side = 'enemy') {
  const unitEl = document.getElementById('unit-' + side);
  if (!unitEl) return;
  for (let i = 0; i < 3; i++) { unitEl.style.opacity = '0.15'; await waitMs(80); unitEl.style.opacity = '1'; await waitMs(80); }
  unitEl.style.transform = 'translateY(80px)';
  unitEl.style.opacity = '0';
  await waitMs(220);
}

async function mwExecuteExchangeRound() {
  const lang = getLang();
  if (battleState.busy || !battleState.active) return;
  battleState.busy = true;
  const btn = document.getElementById('mw-btn-strike');
  if (btn) btn.disabled = true;

  try {
    const stats = computeStats();
    const enemy = battleState.enemies[battleState.waveIdx];
    const eqWeapon = state.inventory.find(i => i.uid === state.equipped.weapon);
    const eqAcc = state.inventory.find(i => i.uid === state.equipped.accessory);
    const dodgePenalty = (eqWeapon && (eqWeapon.enemyDodgeReducePct || eqWeapon.art === 'assassinsdagger')) ? 0.04 : 0;
    const enemyDodgeChance = Math.max(0, Math.min(0.12, 0.03 + battleState.floor * 0.0005) - dodgePenalty);

    if (Math.random() < enemyDodgeChance) {
      await runDodgeAnimation('enemy');
      mwAppendLog(`💨 ${escapeHtml(enemy.name)} ${lang === 'de' ? 'weicht aus!' : 'dodges!'}`);
    } else {
      const variance = 0.9 + Math.random() * 0.2;
      const isWeaknessHit = eqWeapon && battleState.world && eqWeapon.art === battleState.world.weakArt;
      const playerDmg = Math.max(1, Math.round(stats.str * variance * (isWeaknessHit ? 1 + battleState.world.weakBonusPct / 100 : 1.0)));
      enemy.hp = Math.max(0, enemy.hp - playerDmg);
      updateEnemyHPVisuals(enemy);
      await runFourBeatAttack('player', 'enemy', playerDmg, isWeaknessHit || variance > 1.05 ? 'strong' : (variance < 0.95 ? 'weak' : 'normal'), isWeaknessHit ? 0.80 : 1.0);
      mwAppendLog(`🗡️ ${t('you')} → <b>${playerDmg}</b> DMG${isWeaknessHit ? ` <span style="color:#fde047;">(SCHWÄCHE +${battleState.world.weakBonusPct}%!)</span>` : ''}.`);

      if (enemy.hp > 0 && eqAcc && eqAcc.catalystPct && ELEMENTS[eqAcc.elementKey]) {
        const elem = ELEMENTS[eqAcc.elementKey];
        await waitMs(elem.delayMs);
        const secDmg = Math.max(1, Math.round(playerDmg * (eqAcc.catalystPct / 100)));
        enemy.hp = Math.max(0, enemy.hp - secDmg);
        updateEnemyHPVisuals(enemy);
        spawnImpactSparks('frame-enemy', elem.color);
        spawnFloatingDamage('frame-enemy', `-${secDmg} ${elem.de.split(' ')[0]}`, 'elem', elem.color);
        playHitSound(1.35);
        mwAppendLog(`✨ <span style="color:${elem.color};">Second-Hit (${elem.de.split(' ')[0]} ${eqAcc.catalystPct}%) → <b>-${secDmg}</b> DMG!</span>`);
      }
    }

    if (enemy.hp <= 0) { await animateKnockoutSlideOff('enemy'); await mwHandleEnemyDefeated(enemy); return; }
    await waitMs(350);

    if (Math.random() < stats.dodgePct / 100) {
      await runDodgeAnimation('player');
      mwAppendLog(`💨 ${lang === 'de' ? 'Ausgewichen! (Agility)' : 'Dodged! (Agility)'}`);
      await waitMs(250);
    } else {
      const enemyDmg = Math.max(1, Math.round(enemy.atk * (0.9 + Math.random() * 0.2) * (1 - stats.resistPct / 100)));
      battleState.playerHp = Math.max(0, battleState.playerHp - enemyDmg);
      updatePlayerHPVisuals();
      await runFourBeatAttack('enemy', 'player', enemyDmg, enemyDmg >= Math.round(enemy.atk * 0.95) ? 'strong' : 'normal', 1.08);
      mwAppendLog(`💥 ${escapeHtml(enemy.name)} → <b style="color:#fca5a5;">${enemyDmg}</b> DMG.`);
    }

    if (battleState.playerHp <= 0) {
      await animateKnockoutSlideOff('player');
      mwAppendLog(`<div style="color:var(--red); font-weight:800;">💀 ${lang === 'de' ? 'Niederlage!' : 'Defeated!'}</div>`);
      await waitMs(550);
      finishBattleWindow(false);
      return;
    }

    battleState.busy = false;
    if (btn) btn.disabled = false;
  } catch (_) {
    battleState.busy = false;
    if (btn) btn.disabled = false;
  }
}

async function mwHandleEnemyDefeated(enemy) {
  const lang = getLang();
  state.coins += enemy.coinDrop;
  grantXP(enemy.xpDrop);
  mwAppendLog(`🏆 ${escapeHtml(enemy.name)} ${lang === 'de' ? 'besiegt' : 'defeated'}! +${enemy.coinDrop} 🪙, +${enemy.xpDrop} XP`);
  await waitMs(500);

  if (battleState.waveIdx + 1 < battleState.enemies.length) {
    battleState.busy = false;
    mwSetupWave(battleState.waveIdx + 1);
  } else {
    const finishedFloor = battleState.floor;
    if (finishedFloor === state.maxDungeon && state.maxDungeon < MAX_FLOOR) state.maxDungeon++;

    if (finishedFloor % 10 === 0) {
      const bossChest = finishedFloor >= 100 ? SHOP_CHESTS[4] : (finishedFloor >= 50 ? SHOP_CHESTS[3] : (finishedFloor >= 20 ? SHOP_CHESTS[2] : SHOP_CHESTS[1]));
      const chestEntry = { chestId: bossChest.id, chestArt: bossChest.chestArt, de: bossChest.de, en: bossChest.en, floor: finishedFloor };
      state.chestInventory.push(chestEntry);

      let specialItem = null;
      if (Math.random() < (battleState.world.armorDropPct || 30) / 100) {
        specialItem = buildBossSetPieceDrop(finishedFloor);
        if (specialItem) state.inventory.push(specialItem);
      }

      let catalystItem = null;
      if (Math.random() < (battleState.world.catalystDropPct || 10) / 100) {
        catalystItem = buildElementCatalystDrop(finishedFloor, battleState.world);
        if (catalystItem) state.inventory.push(catalystItem);
      }

      save();
      battleState.busy = false;
      openBossVictoryModal(enemy.name, finishedFloor, enemy.coinDrop, enemy.xpDrop, chestEntry, specialItem, catalystItem);
      return;
    }

    mwAppendLog(`<div style="color:var(--green); font-weight:800;">✅ ${lang === 'de' ? `Sieg auf Ebene ${finishedFloor}!` : `Victory on Floor ${finishedFloor}!`}</div>`);
    await waitMs(650);
    finishBattleWindow(true);
  }
}

function openBossVictoryModal(bossName, floor, coinsEarned, xpEarned, chestEntry, specialItem, catalystItem = null) {
  const lang = getLang();
  const rar = specialItem ? getRarityMeta(specialItem.rarity) : null;
  const catRar = catalystItem ? getRarityMeta(catalystItem.rarity) : null;
  const setDef = BOSS_ARMOR_SETS[floor];
  pushModal(lang === 'de' ? '🏆 BOSS BESIEGT' : '🏆 BOSS DEFEATED', `
    <div style="text-align:center;">
      <div style="font-size:1.05rem; font-weight:900; color:var(--gold); margin-bottom:6px;">👑 ${escapeHtml(bossName)} ${lang === 'de' ? 'besiegt!' : 'Defeated!'}</div>
      <div style="background:#070c18; border:1px solid var(--border); border-radius:12px; padding:10px; margin-bottom:10px; font-size:0.84rem; font-weight:800;"><span style="color:var(--gold);">+${coinsEarned} 🪙</span> • <span style="color:var(--cyan);">+${xpEarned} XP</span></div>
      <div style="display:flex; align-items:center; gap:10px; background:#070c18; border:1px solid var(--gold); border-radius:12px; padding:10px; margin-bottom:10px; text-align:left;"><canvas id="vic-chest-cv" width="64" height="64" style="width:46px; height:46px;"></canvas><div><div style="font-weight:800; color:var(--gold);">${escapeHtml(chestEntry[lang] || chestEntry.de)}</div><div style="font-size:0.72rem; color:var(--muted);">${lang === 'de' ? 'Im Truhen-Inventar abgelegt' : 'Added to Chest Inventory'}</div></div></div>
      ${specialItem ? `<div style="display:flex; align-items:center; gap:10px; background:#070c18; border:1px solid ${rar.hex}; border-radius:12px; padding:10px; margin-bottom:10px; text-align:left;"><canvas id="vic-item-cv" width="64" height="64" style="width:46px; height:46px;"></canvas><div><div style="font-weight:800; color:${rar.hex};">✨ ${escapeHtml(tplName(specialItem))}</div><div style="font-size:0.72rem; color:var(--muted);">${escapeHtml(rName(specialItem.rarity))} • ${escapeHtml(setDef ? setDef[lang] : specialItem.type)}</div><div style="font-size:0.74rem; margin-top:2px;">⚔️ +${specialItem.str} | 💨 ${specialItem.agi >= 0 ? '+' + specialItem.agi : specialItem.agi}</div></div></div>` : ''}
      ${catalystItem ? `<div style="display:flex; align-items:center; gap:10px; background:#070c18; border:1px solid ${catRar.hex}; border-radius:12px; padding:10px; margin-bottom:14px; text-align:left;"><canvas id="vic-cat-cv" width="64" height="64" style="width:46px; height:46px;"></canvas><div><div style="font-weight:800; color:${catRar.hex};">🔮 ${escapeHtml(tplName(catalystItem))}</div><div style="font-size:0.72rem; color:var(--cyan);">Second-Hit ${catalystItem.catalystPct}% • ⚔️ +${catalystItem.str}</div></div></div>` : ''}
      <button class="btn btn-green" style="width:100%;" onclick="closeBossVictoryAndBattle()">✅ ${lang === 'de' ? 'Belohnung einsammeln & fortfahren' : 'Claim Rewards & Continue'}</button>
    </div>
  `, () => {
    drawChestPixelArt('vic-chest-cv', chestEntry.chestArt || 'diamond');
    if (specialItem) drawItemPixelArt('vic-item-cv', specialItem);
    if (catalystItem) drawItemPixelArt('vic-cat-cv', catalystItem);
  });
}

function closeBossVictoryAndBattle() {
  const floor = battleState.floor;
  battleState.active = false; battleState.busy = false; activeBattleWindow = false; modalStack = [];
  document.getElementById('modal-backdrop')?.classList.remove('open');
  state.lastBattleOutcome = { floor, won: true };
  save();
}

function finishBattleWindow(won) {
  const floor = battleState.floor;
  battleState.active = false; battleState.busy = false; activeBattleWindow = false; modalStack = [];
  document.getElementById('modal-backdrop')?.classList.remove('open');
  state.lastBattleOutcome = { floor, won };
  save();
}

/* ==========================================================================
   8. PIXEL-ART (ECHTE RÜSTUNGS-TEXTUREN, BOSS-SPRITES & RENDERING)
   ========================================================================== */
function drawHeroPixelArt(canvasId) {
  const c = document.getElementById(canvasId);
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  const px = 4;
  const p = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x * px, y * px, w * px, h * px); };

  const eqHelm = state.inventory.find(i => i.uid === state.equipped.helm);
  const eqChest = state.inventory.find(i => i.uid === state.equipped.chest);
  const eqLegs = state.inventory.find(i => i.uid === state.equipped.legs);
  const eqBoots = state.inventory.find(i => i.uid === state.equipped.boots);
  const eqWeapon = state.inventory.find(i => i.uid === state.equipped.weapon);
  const eqAcc = state.inventory.find(i => i.uid === state.equipped.accessory);

  p(5, 29, 14, 2, '#020617aa');
  if (state.streak > 0) { p(6, 11, 1, 8, '#fbbf2466'); p(17, 11, 1, 8, '#fbbf2466'); }

  if (eqHelm) {
    const hCol = eqHelm.bossSetColor || getRarityMeta(eqHelm.rarity).hex;
    if (eqHelm.art === 'bonehelm') {
      p(6, 2, 2, 3, '#f8fafc'); p(16, 2, 2, 3, '#f8fafc');
      p(7, 3, 10, 7, '#e2e8f0'); p(8, 5, 3, 3, '#09070d'); p(13, 5, 3, 3, '#09070d');
      p(9, 6, 1, 1, hCol); p(14, 6, 1, 1, hCol);
      p(8, 9, 8, 2, '#cbd5e1'); p(9, 9, 1, 2, '#09070d'); p(12, 9, 1, 2, '#09070d'); p(15, 9, 1, 2, '#09070d');
    } else if (eqHelm.art === 'hood') {
      p(6, 2, 12, 8, hCol); p(8, 5, 8, 5, '#0f172a');
      p(9, 7, 2, 2, '#38bdf8'); p(13, 7, 2, 2, '#38bdf8');
    } else {
      p(9, 1, 5, 2, '#ef4444'); p(7, 3, 10, 4, '#050811'); p(7, 3, 10, 3, hCol);
      p(8, 6, 8, 5, '#fed7aa'); p(9, 8, 2, 2, '#050811'); p(13, 8, 2, 2, '#050811');
      p(9, 8, 1, 1, '#38bdf8'); p(13, 8, 1, 1, '#38bdf8');
    }
  } else {
    p(7, 2, 10, 2, '#050811'); p(7, 3, 10, 3, state.appearance.hair); p(6, 4, 2, 4, state.appearance.hair);
    p(8, 6, 8, 5, '#fed7aa'); p(9, 8, 2, 2, '#050811'); p(13, 8, 2, 2, '#050811');
    p(9, 8, 1, 1, state.appearance.trim); p(13, 8, 1, 1, state.appearance.trim);
  }

  const chestCol = eqChest ? (eqChest.bossSetColor || getRarityMeta(eqChest.rarity).hex) : state.appearance.outfit;
  p(6, 11, 12, 9, '#050811'); p(7, 12, 10, 7, chestCol); p(11, 12, 2, 7, state.appearance.trim);
  p(3, 11, 4, 5, chestCol); p(17, 11, 4, 5, chestCol);
  if (eqChest && eqChest.bossSetKey) {
    p(4, 10, 2, 1, '#f8fafc'); p(18, 10, 2, 1, '#f8fafc');
    p(8, 14, 8, 1, '#09070d'); p(8, 16, 8, 1, '#09070d');
  }
  p(7, 18, 10, 2, '#78350f'); p(11, 18, 2, 2, '#fbbf24');

  const legsCol = eqLegs ? (eqLegs.bossSetColor || getRarityMeta(eqLegs.rarity).hex) : '#0f172a';
  p(7, 20, 4, 7, legsCol); p(13, 20, 4, 7, legsCol);
  if (eqLegs && eqLegs.bossSetKey) { p(7, 22, 4, 1, '#e2e8f0'); p(13, 22, 4, 1, '#e2e8f0'); }

  const bootsCol = eqBoots ? (eqBoots.bossSetColor || getRarityMeta(eqBoots.rarity).hex) : '#475569';
  p(6, 27, 5, 3, bootsCol); p(13, 27, 5, 3, bootsCol);
  if (eqBoots && eqBoots.bossSetKey) { p(6, 27, 2, 1, '#ffffff'); p(13, 27, 2, 1, '#ffffff'); }

  if (eqWeapon) {
    const wCol = getRarityMeta(eqWeapon.rarity).hex;
    const art = eqWeapon.art;
    if (art === 'hammer' || art === 'chainhammer' || art === 'morningstar') {
      p(20, 12, 2, 12, '#92400e'); p(17, 8, 8, 5, '#050811'); p(18, 9, 6, 3, wCol);
    } else if (art === 'axe' || art === 'twinaxe') {
      p(20, 9, 2, 15, '#92400e'); p(18, 10, 2, 6, wCol);
    } else if (art === 'bow' || art === 'daggerbow' || art === 'spearbow') {
      p(21, 7, 2, 15, wCol); p(20, 7, 1, 15, '#e2e8f0');
    } else if (art === 'magestaff') {
      p(20, 8, 2, 16, '#78350f'); p(19, 4, 4, 4, wCol);
    } else if (art === 'spear') {
      p(20, 10, 2, 15, '#92400e'); p(19, 4, 4, 6, wCol);
    } else if (art === 'dagger' || art === 'blade' || art === 'assassinsdagger') {
      p(20, 12, 2, 7, art === 'assassinsdagger' ? '#c084fc' : wCol); p(19, 19, 4, 1, '#fbbf24');
    } else {
      p(20, 4, art === 'gsword' ? 3 : 2, 15, wCol); p(18, 19, 6, 2, '#fbbf24'); p(20, 21, 2, 4, '#92400e');
    }
  }

  if (eqAcc) {
    const aCol = eqAcc.bossSetColor || getRarityMeta(eqAcc.rarity).hex;
    if (eqAcc.art === 'shield') { p(2, 13, 3, 7, '#050811'); p(3, 14, 2, 5, aCol); }
    else if (eqAcc.art === 'catalyst') { p(2, 13, 3, 3, aCol); p(3, 12, 1, 5, '#ffffff'); }
    else { p(2, 15, 2, 3, aCol); }
  }
}

function drawEnemyPixelArt(canvasId, world, kind) {
  const c = document.getElementById(canvasId);
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  const px = 4, col = world.color, dark = '#1e1b4b', outline = '#09070d', highlight = '#f8fafc';
  const p = (x, y, w, h, color = col) => { ctx.fillStyle = color; ctx.fillRect(x * px, y * px, w * px, h * px); };
  p(5, 21, 14, 2, '#00000066');

  if (kind === 'boss') {
    const style = world.bossStyle || 'skeleton_king';
    if (style === 'skeleton_king') {
      p(6, 1, 12, 2, '#fbbf24'); p(7, 3, 10, 8, '#e2e8f0'); p(8, 5, 3, 3, '#09070d'); p(13, 5, 3, 3, '#09070d');
      p(5, 11, 14, 10, '#334155'); p(8, 13, 8, 2, '#e2e8f0'); p(8, 16, 8, 2, '#e2e8f0');
    } else if (style === 'blood_knight') {
      p(9, 1, 6, 3, '#ef4444'); p(6, 4, 12, 7, '#7f1d1d'); p(8, 6, 8, 2, '#fde047');
      p(4, 11, 16, 10, '#991b1b'); p(2, 12, 2, 10, '#cbd5e1');
    } else if (style === 'frost_monarch') {
      p(5, 2, 14, 3, '#bae6fd'); p(7, 5, 10, 6, '#0284c7'); p(8, 7, 2, 2, '#ffffff'); p(14, 7, 2, 2, '#ffffff');
      p(5, 11, 14, 10, '#0369a1'); p(11, 12, 2, 9, '#e0f2fe');
    } else if (style === 'ant_king') {
      p(5, 1, 2, 4, '#c084fc'); p(17, 1, 2, 4, '#c084fc'); p(6, 4, 12, 7, '#3b0764'); p(7, 6, 10, 2, '#f43f5e');
      p(4, 11, 16, 10, '#581c87'); p(2, 14, 2, 6, '#a855f7'); p(20, 14, 2, 6, '#a855f7');
    } else if (style === 'dragon_emperor') {
      p(4, 1, 3, 5, '#06b6d4'); p(17, 1, 3, 5, '#06b6d4'); p(6, 4, 12, 7, '#0f172a'); p(7, 6, 10, 2, '#fde047');
      p(3, 11, 18, 10, '#164e63'); p(1, 7, 2, 12, '#22d3ee'); p(21, 7, 2, 12, '#22d3ee');
    } else if (style === 'monarch_ashborn') {
      p(5, 1, 14, 3, '#fbbf24'); p(6, 4, 12, 7, '#09070d'); p(7, 6, 10, 2, '#e879f9');
      p(3, 11, 18, 10, '#1e1b4b'); p(2, 9, 2, 12, '#e879f9'); p(20, 9, 2, 12, '#e879f9');
    } else {
      p(4, 2, 3, 4, '#fbbf24'); p(17, 2, 3, 4, '#fbbf24'); p(6, 4, 12, 7, outline); p(7, 5, 10, 5, col);
      p(7, 7, 3, 2, '#fef08a'); p(14, 7, 3, 2, '#fef08a'); p(4, 11, 16, 10, outline); p(5, 12, 14, 8, dark);
      p(2, 12, 3, 8, col); p(19, 12, 3, 8, col);
    }
    return;
  }

  if (kind === 'skeleton') { p(7, 3, 10, 8, '#e2e8f0'); p(8, 5, 3, 3, outline); p(13, 5, 3, 3, outline); p(8, 12, 8, 8, '#cbd5e1'); p(19, 6, 2, 14, col); }
  else if (kind === 'slime') { p(5, 10, 14, 11, outline); p(6, 11, 12, 9, col); p(7, 9, 10, 3, col); p(8, 13, 2, 3, highlight); p(14, 13, 2, 3, highlight); }
  else if (kind === 'spider') { p(7, 10, 10, 8, outline); p(8, 11, 8, 6, col); p(3, 12, 4, 2, dark); p(17, 12, 4, 2, dark); p(8, 13, 2, 2, '#ef4444'); p(14, 13, 2, 2, '#ef4444'); }
  else if (kind === 'serpent') { p(5, 14, 14, 6, col); p(14, 9, 6, 7, col); p(17, 11, 2, 2, '#fde047'); }
  else if (kind === 'gargoyle') { p(2, 7, 5, 8, dark); p(17, 7, 5, 8, dark); p(7, 6, 10, 13, col); p(9, 9, 2, 2, '#fde047'); p(13, 9, 2, 2, '#fde047'); }
  else if (kind === 'construct') { p(5, 5, 14, 15, dark); p(6, 6, 12, 13, col); p(9, 10, 6, 4, '#fde047'); }
  else if (kind === 'maw') { p(4, 5, 16, 15, outline); p(6, 7, 12, 11, col); p(8, 10, 8, 6, '#09070d'); p(9, 10, 2, 2, highlight); p(13, 10, 2, 2, highlight); }
  else if (kind === 'stalker') { p(8, 4, 8, 16, outline); p(9, 5, 6, 14, dark); p(8, 8, 8, 2, col); p(2, 10, 4, 2, highlight); }
  else if (kind === 'wyvern') { p(2, 9, 6, 6, col); p(16, 9, 6, 6, col); p(8, 7, 8, 11, dark); p(10, 9, 4, 3, highlight); }
  else { p(5, 5, 14, 15, outline); p(6, 6, 12, 13, col); p(8, 9, 2, 3, highlight); p(14, 9, 2, 3, highlight); }
}

function drawChestPixelArt(canvasId, chestArt) {
  const c = document.getElementById(canvasId);
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  const px = 4;
  const p = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x * px, y * px, w * px, h * px); };
  let wood = '#92400e', trim = '#fbbf24', gem = '#38bdf8';
  if (chestArt === 'steel') { wood = '#475569'; trim = '#cbd5e1'; gem = '#22d3ee'; }
  else if (chestArt === 'diamond') { wood = '#0369a1'; trim = '#7dd3fc'; gem = '#e0f2fe'; }
  else if (chestArt === 'vault') { wood = '#4c1d95'; trim = '#facc15'; gem = '#f472b6'; }
  else if (chestArt === 'monarch') { wood = '#0f172a'; trim = '#e879f9'; gem = '#ffffff'; }
  p(2, 5, 12, 9, '#050811'); p(3, 6, 10, 7, wood); p(3, 9, 10, 1, trim); p(7, 8, 2, 3, gem);
}

function drawItemPixelArt(canvasId, item, silhouette = false) {
  const c = document.getElementById(canvasId);
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  const px = 4;
  const rar = getRarityMeta(item.rarity);
  const mainCol = silhouette ? '#475569' : (item.bossSetColor || rar.hex);
  const darkCol = silhouette ? '#1e293b' : '#09070d';
  const p = (x, y, w, h, color = mainCol) => { ctx.fillStyle = color; ctx.fillRect(x * px, y * px, w * px, h * px); };
  const art = item.art || 'sword';

  if (art === 'catalyst') { p(7, 2, 2, 12, '#ffffff'); p(2, 7, 12, 2, '#ffffff'); p(5, 5, 6, 6, mainCol); return; }
  if (art === 'dualsword') { p(4, 2, 2, 10, mainCol); p(3, 11, 4, 1, '#fbbf24'); p(10, 3, 2, 10, mainCol); p(9, 12, 4, 1, '#fbbf24'); return; }
  if (art === 'daggerbow') { p(3, 2, 2, 12, mainCol); p(5, 3, 6, 1, '#e2e8f0'); p(5, 13, 6, 1, '#e2e8f0'); p(8, 6, 6, 2, '#fbbf24'); return; }
  if (art === 'chainhammer') { p(3, 3, 10, 5, mainCol); p(7, 8, 2, 6, '#92400e'); p(12, 10, 2, 4, '#cbd5e1'); return; }
  if (art === 'spearbow') { p(3, 2, 2, 12, '#e2e8f0'); p(8, 2, 2, 12, mainCol); p(7, 1, 4, 2, '#fbbf24'); return; }
  if (art === 'twinaxe') { p(7, 2, 2, 13, '#92400e'); p(3, 4, 4, 5, mainCol); p(9, 6, 4, 5, mainCol); return; }
  if (art === 'magestaff') { p(7, 5, 2, 10, '#78350f'); p(5, 2, 6, 4, mainCol); p(7, 3, 2, 2, '#ffffff'); return; }
  if (art === 'assassinsdagger') { p(7, 2, 2, 9, '#c084fc'); p(5, 11, 6, 1, '#fbbf24'); p(7, 12, 2, 3, '#3b0764'); return; }
  if (art === 'sword' || art === 'gsword' || art === 'blade') { p(7, 2, art === 'gsword' ? 3 : 2, 10, mainCol); p(5, 11, 6, 2, '#fbbf24'); p(7, 13, 2, 2, '#92400e'); }
  else if (art === 'dagger') { p(7, 4, 2, 7, mainCol); p(6, 11, 4, 1, '#fbbf24'); p(7, 12, 2, 2, '#78350f'); }
  else if (art === 'hammer' || art === 'morningstar') { p(3, 3, 10, 5, mainCol); p(7, 8, 2, 6, '#92400e'); }
  else if (art === 'axe') { p(9, 2, 2, 13, '#92400e'); p(4, 3, 5, 6, mainCol); }
  else if (art === 'bow' || art === 'crossbow') { p(4, 2, 2, 12, mainCol); p(6, 2, 1, 12, '#e2e8f0'); }
  else if (art === 'spear') { p(7, 1, 2, 4, mainCol); p(7, 5, 2, 10, '#92400e'); }
  else if (art === 'helm' || art === 'bonehelm' || art === 'hood') { p(4, 4, 8, 7, mainCol); p(5, 7, 6, 3, darkCol); if (art === 'bonehelm') { p(3, 3, 2, 2, '#fff'); p(11, 3, 2, 2, '#fff'); } }
  else if (art === 'armor') { p(3, 4, 10, 9, mainCol); p(6, 5, 4, 7, darkCol); }
  else if (art === 'pants') { p(4, 4, 3, 9, mainCol); p(9, 4, 3, 9, mainCol); p(4, 4, 8, 2, '#78350f'); }
  else if (art === 'boots') { p(3, 6, 4, 6, mainCol); p(9, 6, 4, 6, mainCol); }
  else if (art === 'shield') { p(4, 3, 8, 10, mainCol); p(6, 5, 4, 6, darkCol); }
  else if (art === 'ring') { p(4, 4, 8, 8, mainCol); p(6, 6, 4, 4, '#070c18'); }
  else { p(5, 4, 6, 8, mainCol); p(7, 6, 2, 4, '#ffffff'); }
}

function renderCharacterAndSlots() {
  const lang = getLang();
  const stats = computeStats();
  setTextIfExists('char-lvl', state.level);
  const need = xpNeeded(state.level);
  setTextIfExists('xp-text', state.level >= MAX_LEVEL ? 'MAX LVL 150' : `${state.xp} / ${need} XP`);
  const xpBar = document.getElementById('xp-bar');
  if (xpBar) xpBar.style.width = (state.level >= MAX_LEVEL ? 100 : Math.min(100, (state.xp / need) * 100)) + '%';

  setTextIfExists('char-streak-val', state.streak);
  setTextIfExists('char-streak-boost', state.streak > 0 ? `+10% ${lang === 'de' ? 'Alle Stats aktiv' : 'All Stats active'}` : '+0% All Stats');
  setTextIfExists('stat-hp', stats.hp);
  setTextIfExists('stat-def', stats.def);
  setTextIfExists('stat-str', stats.str);
  setTextIfExists('stat-agi', stats.agi);
  setTextIfExists('stat-res-label', stats.resistPct + t('resistSuffix'));
  setTextIfExists('stat-dodge-label', stats.dodgePct + t('dodgeSuffix'));
  setTextIfExists('inv-count', state.inventory.length);
  setTextIfExists('chest-inv-count', (state.chestInventory || []).length);

  const setBox = document.getElementById('active-set-bonus-box');
  if (setBox) {
    if (stats.setBonus) {
      setBox.style.display = 'block';
      setBox.textContent = `👑 ${stats.setBonus[lang]} (4/4): +${stats.setBonus.bonus.hp}% HP, +${stats.setBonus.bonus.str}% STR, +${stats.setBonus.bonus.def}% DEF, +${stats.setBonus.bonus.agi}% AGI`;
    } else setBox.style.display = 'none';
  }

  ['helm', 'chest', 'legs', 'boots', 'weapon', 'accessory'].forEach(slot => {
    const el = document.getElementById('slot-' + slot);
    const cv = document.getElementById('slot-ico-' + slot);
    if (!el) return;
    const valEl = el.querySelector('.slot-val');
    const item = state.inventory.find(i => i.uid === state.equipped[slot]);
    if (item) {
      const rar = getRarityMeta(item.rarity);
      if (valEl) { valEl.textContent = tplName(item); valEl.style.color = rar.hex; }
      el.style.borderColor = rar.hex;
      if (cv) { cv.style.display = 'block'; drawItemPixelArt('slot-ico-' + slot, item); }
    } else {
      if (valEl) { valEl.textContent = lang === 'de' ? 'Leer' : 'Empty'; valEl.style.color = 'var(--muted)'; }
      el.style.borderColor = 'var(--border)';
      if (cv) cv.style.display = 'none';
    }
  });
  drawHeroPixelArt('hero-canvas');
}

function applyI18nLabels() {
  setTextIfExists('hdr-sub', t('sub'));
  setTextIfExists('nav-lbl-quests', t('quests'));
  setTextIfExists('nav-lbl-char', t('char'));
  setTextIfExists('nav-lbl-dungeons', t('dungeons'));
  setTextIfExists('lbl-shop-btn', t('shopBtn'));
  setTextIfExists('lbl-daily-chest', t('dailyChest'));
  setTextIfExists('lbl-habits-title', t('habitsTitle'));
  setTextIfExists('lbl-new-habit', t('newHabit'));
  setTextIfExists('lbl-rand-quest-title', t('randQuestTitle'));
  setTextIfExists('lbl-rand-quest-sub', t('randQuestSub'));
  setTextIfExists('lbl-inv-btn', t('invBtn'));
  setTextIfExists('lbl-chest-inv-btn', t('chestInvBtn'));
  setTextIfExists('lbl-auto-equip', t('autoEquip'));
  setTextIfExists('lbl-catalog-btn', t('catalogBtn'));
  setTextIfExists('lbl-forge-btn', t('forgeBtn'));
  setTextIfExists('lbl-bestiary-btn', t('bestiaryBtn'));
  setTextIfExists('sub-hp', t('levelGrowth'));
  setTextIfExists('sub-str', t('dmgStat'));
  setTextIfExists('lbl-slot-helm', t('slotHelm'));
  setTextIfExists('lbl-slot-chest', t('slotChest'));
  setTextIfExists('lbl-slot-legs', t('slotLegs'));
  setTextIfExists('lbl-slot-boots', t('slotBoots'));
  setTextIfExists('lbl-slot-weapon', t('slotWeapon'));
  setTextIfExists('lbl-slot-accessory', t('slotAcc'));
  setTextIfExists('lbl-dungeon-path-title', t('pathTitle'));
  setTextIfExists('lbl-enter-floor', t('enterFloor'));
}

function renderAll() {
  setTextIfExists('coin-count', state.coins);
  applyI18nLabels();
  renderCharacterAndSlots();
  renderQuests();
  renderDungeonPath();
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tabName)?.classList.add('active');
  document.getElementById('nav-' + tabName)?.classList.add('active');
  renderAll();
}

setInterval(() => {
  if (document.getElementById('tab-habits')?.classList.contains('active')) renderQuests();
}, 30000);

renderAll();
