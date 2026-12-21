/* ==========================================================================
   1. SPIELSTAND, 3 SLOTS, GOD-MODE SNAPSHOT, WOCHENTABELLE & BACKUP
   ========================================================================== */
const SAVE_KEY = 'lifeup_solo_v7_save';
const SLOT_KEYS = ['lifeup_solo_slot_1', 'lifeup_solo_slot_2', 'lifeup_solo_slot_3'];
const ACTIVE_SLOT_KEY = 'lifeup_solo_active_slot';
const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const TEN_HOURS_MS = 10 * 60 * 60 * 1000;
const MAX_LEVEL = 150;
const MAX_FLOOR = 150;

function safeGetStorage(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
function safeSetStorage(key, value) { try { localStorage.setItem(key, value); } catch (_) {} }
function safeParseJson(raw) { if (!raw) return null; try { return JSON.parse(raw); } catch (_) { return null; } }
function setTextIfExists(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function getMondayWeekKey(dateObj = new Date()) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const dayIdx = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dayIdx);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function getTodayWeekdayIndex(dateObj = new Date()) { return (dateObj.getDay() + 6) % 7; }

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
    weekDays: Array.isArray(src.weekDays) && src.weekDays.length === 7 ? src.weekDays.map(Boolean) : [false, false, false, false, false, false, false],
    completedWeeks: typeof src.completedWeeks === 'number' ? src.completedWeeks : 0
  };
}

function syncHabitWeekIfNeeded(h) {
  const curWk = getMondayWeekKey();
  if (h.weekKey !== curWk) {
    if (Array.isArray(h.weekDays) && h.weekDays.every(Boolean)) h.completedWeeks = (h.completedWeeks || 0) + 1;
    h.weekKey = curWk;
    h.weekDays = [false, false, false, false, false, false, false];
  }
}

function defaultState() {
  const wk = getMondayWeekKey();
  return {
    lang: 'de', coins: 300, level: 1, xp: 0, streak: 0, streakAwardedTodayKey: '', chestPity: 0,
    godMode: false, godModeBackup: null,
    habits: [
      { id: 1, emoji: '💧', title: '2 Liter Wasser trinken', coins: 35, cooldownUntil: 0, weekKey: wk, weekDays: [false, false, false, false, false, false, false], completedWeeks: 0 },
      { id: 2, emoji: '🏃', title: '20 Min. Sport / Bewegung', coins: 50, cooldownUntil: 0, weekKey: wk, weekDays: [false, false, false, false, false, false, false], completedWeeks: 0 },
      { id: 3, emoji: '🧠', title: '15 Min. konzentriert lernen', coins: 45, cooldownUntil: 0, weekKey: wk, weekDays: [false, false, false, false, false, false, false], completedWeeks: 0 }
    ],
    lastDailyChestAt: 0, randomQuest: null, inventory: [], chestInventory: [],
    discoveredArts: [], discoveredFusions: [], discoveredSecret: false,
    defeatedBosses: [],
    equipped: { helm: null, chest: null, legs: null, boots: null, weapon: null, accessory: null },
    appearance: { hair: '#92400e', outfit: '#1e293b', trim: '#38bdf8' },
    maxDungeon: 1, selectedDungeon: 1, lastBattleOutcome: null
  };
}

function hydrateState(raw) {
  const base = defaultState();
  const safeRaw = raw && typeof raw === 'object' ? raw : {};
  const s = Object.assign(base, safeRaw);
  s.appearance = Object.assign(base.appearance, safeRaw.appearance && typeof safeRaw.appearance === 'object' ? safeRaw.appearance : {});
  s.equipped = Object.assign(base.equipped, safeRaw.equipped && typeof safeRaw.equipped === 'object' ? safeRaw.equipped : {});
  s.chestInventory = Array.isArray(safeRaw.chestInventory) ? safeRaw.chestInventory : [];
  s.inventory = Array.isArray(safeRaw.inventory) ? safeRaw.inventory.map(it => ({ favorite: false, ...it })) : [];
  s.discoveredArts = Array.isArray(safeRaw.discoveredArts) ? safeRaw.discoveredArts : [];
  s.discoveredFusions = Array.isArray(safeRaw.discoveredFusions) ? safeRaw.discoveredFusions : [];
  s.defeatedBosses = Array.isArray(safeRaw.defeatedBosses) ? safeRaw.defeatedBosses : [];
  s.godMode = Boolean(safeRaw.godMode);
  s.godModeBackup = safeRaw.godModeBackup && typeof safeRaw.godModeBackup === 'object' ? safeRaw.godModeBackup : null;
  if (s.lang !== 'de' && s.lang !== 'en') s.lang = 'de';
  if (typeof s.coins !== 'number' || Number.isNaN(s.coins)) s.coins = 300;
  if (typeof s.level !== 'number' || Number.isNaN(s.level)) s.level = 1;
  if (typeof s.xp !== 'number' || Number.isNaN(s.xp)) s.xp = 0;
  if (typeof s.streak !== 'number' || Number.isNaN(s.streak)) s.streak = 0;
  if (typeof s.chestPity !== 'number' || Number.isNaN(s.chestPity)) s.chestPity = 0;
  if (typeof s.maxDungeon !== 'number' || Number.isNaN(s.maxDungeon)) s.maxDungeon = 1;
  if (typeof s.selectedDungeon !== 'number' || Number.isNaN(s.selectedDungeon)) s.selectedDungeon = 1;
  s.maxDungeon = Math.max(1, Math.min(MAX_FLOOR, Math.floor(s.maxDungeon)));
  s.selectedDungeon = Math.max(1, Math.min(MAX_FLOOR, Math.floor(s.selectedDungeon)));
  s.habits = (Array.isArray(safeRaw.habits) ? safeRaw.habits : base.habits).map(normalizeHabit);
  s.habits.forEach(syncHabitWeekIfNeeded);
  return s;
}

function loadInitialSaveSlots() {
  const savedActive = Number(safeGetStorage(ACTIVE_SLOT_KEY));
  const activeSlot = (savedActive === 1 || savedActive === 2 || savedActive === 3) ? savedActive : 1;
  const legacyRaw = safeGetStorage(SAVE_KEY);
  const slot1Raw = safeGetStorage(SLOT_KEYS[0]);
  if (legacyRaw && !slot1Raw) safeSetStorage(SLOT_KEYS[0], legacyRaw);
  const rawActive = safeGetStorage(SLOT_KEYS[activeSlot - 1]);
  const stateObj = hydrateState(safeParseJson(rawActive));
  safeSetStorage(ACTIVE_SLOT_KEY, String(activeSlot));
  return { activeSlot, stateObj };
}

const initialSave = loadInitialSaveSlots();
let activeSlot = initialSave.activeSlot;
let state = initialSave.stateObj;

function getLang() { return (state && state.lang === 'en') ? 'en' : 'de'; }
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
  if (typeof RARITIES !== 'undefined' && Array.isArray(RARITIES) && RARITIES.length > 0) return RARITIES[rId] || RARITIES[0];
  return { id: 0, de: 'Gewöhnlich', en: 'Common', mult: 1.0, sell: 15, cls: 'r-0', hex: '#9ca3af' };
}
function rName(rId) { const meta = getRarityMeta(rId); return meta[getLang()] || meta.de || ''; }
function tplName(tpl) { if (!tpl) return ''; return tpl[getLang()] || tpl.de || ''; }

function hasDefeatedBossFloor(floor) {
  return Array.isArray(state.defeatedBosses) && state.defeatedBosses.includes(Number(floor));
}
function markBossFloorDefeated(floor) {
  const f = Number(floor);
  if (!Array.isArray(state.defeatedBosses)) state.defeatedBosses = [];
  if (!state.defeatedBosses.includes(f)) state.defeatedBosses.push(f);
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
  state = hydrateState(safeParseJson(safeGetStorage(SLOT_KEYS[activeSlot - 1])));
  save();
  openSettingsModal();
}

/* ==========================================================================
   1B. GOD-MODE TOGGLE (SNAPSHOT, MAX GEHEIMNIS SET, ALLE ITEMS, 1M COINS)
   ========================================================================== */
function createCleanSnapshot(srcState) {
  const copy = JSON.parse(JSON.stringify(srcState));
  copy.godMode = false;
  copy.godModeBackup = null;
  return copy;
}

function buildGodSecretItems() {
  const rar = SECRET_RARITY;
  const items = [];
  const equippedIds = {};

  ITEM_TEMPLATES.forEach((tpl, idx) => {
    const uid = `god_sec_${tpl.id}_${idx}`;
    const strVal = Math.max(40, Math.round(Math.abs(tpl.str) * rar.mult * 2.5));
    const agiVal = Math.max(25, Math.round(Math.abs(tpl.agi) * rar.mult * 1.4));
    const item = {
      uid,
      slot: tpl.slot,
      type: tpl.type,
      art: tpl.art,
      de: `Geheimer ${tpl.de} [MAX]`,
      en: `Secret ${tpl.en} [MAX]`,
      rarity: 99,
      str: strVal,
      agi: agiVal,
      sellPrice: rar.sell,
      favorite: true,
      isGodItem: true
    };
    items.push(item);
    if (!equippedIds[tpl.slot]) equippedIds[tpl.slot] = uid;
  });

  Object.values(ELEMENTS).forEach((el, i) => {
    items.push({
      uid: `god_cat_${el.key}_${i}`,
      slot: 'accessory',
      type: 'Catalyst',
      art: 'catalyst',
      elementKey: el.key,
      catalystPct: 30,
      bossSetColor: el.color,
      de: `Geheimer ${el.de.split(' ')[0]} Catalyst [MAX]`,
      en: `Secret ${el.en} Catalyst [MAX]`,
      rarity: 99,
      str: 450,
      agi: 180,
      sellPrice: rar.sell,
      favorite: true,
      isGodItem: true
    });
  });

  return { items, equippedIds };
}

function toggleGodMode(enabled) {
  if (enabled) {
    if (!state.godMode) state.godModeBackup = createCleanSnapshot(state);
    const { items, equippedIds } = buildGodSecretItems();
    state.godMode = true;
    state.coins = 1000000;
    state.level = MAX_LEVEL;
    state.xp = 0;
    state.maxDungeon = MAX_FLOOR;
    state.inventory = [...state.inventory.filter(i => !i.isGodItem), ...items];
    state.equipped = {
      helm: equippedIds.helm || null,
      chest: equippedIds.chest || null,
      legs: equippedIds.legs || null,
      boots: equippedIds.boots || null,
      weapon: equippedIds.weapon || null,
      accessory: items.find(i => i.elementKey === 'sunfire')?.uid || equippedIds.accessory || null
    };
    save();
  } else {
    if (state.godModeBackup) {
      const restored = hydrateState(state.godModeBackup);
      restored.lang = state.lang;
      restored.appearance = { ...state.appearance };
      state = restored;
    } else {
      state.godMode = false;
      state.inventory = state.inventory.filter(i => !i.isGodItem);
      state.coins = Math.min(state.coins, 5000);
    }
    save();
  }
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
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.14);
  } catch (_) {}
}

/* ==========================================================================
   3. MODAL-STACK & SICHERES CANVAS-RENDERING
   ========================================================================== */
let modalStack = [];
let activeBattleWindow = false;
let animationLocked = false;

function pushModal(title, bodyHTML, onAfterRender = null) { modalStack.push({ title, bodyHTML, onAfterRender }); renderTopModal(); }
function replaceTopModal(title, bodyHTML, onAfterRender = null) {
  if (modalStack.length === 0) modalStack.push({ title, bodyHTML, onAfterRender });
  else modalStack[modalStack.length - 1] = { title, bodyHTML, onAfterRender };
  renderTopModal();
}
function popModal() {
  if (animationLocked) return;
  modalStack.pop();
  if (modalStack.length === 0) { activeBattleWindow = false; document.getElementById('modal-backdrop')?.classList.remove('open'); }
  else renderTopModal();
}
function handleCloseButton() {
  if (animationLocked) return;
  if (activeBattleWindow && battleState.busy) return;
  if (activeBattleWindow) {
    stopBossIdleLoop();
    battleState.active = false; battleState.busy = false; battleState.bossIntroCharging = false;
    activeBattleWindow = false; modalStack = [];
    document.getElementById('modal-backdrop')?.classList.remove('open');
    renderAll(); return;
  }
  popModal();
}
function onBackdropClick(e) { if (e.target && e.target.id === 'modal-backdrop' && !activeBattleWindow && !animationLocked) popModal(); }
function renderTopModal() {
  const top = modalStack[modalStack.length - 1];
  if (!top) return;
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const backdrop = document.getElementById('modal-backdrop');
  if (titleEl) titleEl.textContent = top.title;
  if (bodyEl) bodyEl.innerHTML = top.bodyHTML;
  if (backdrop) backdrop.classList.add('open');
  if (typeof top.onAfterRender === 'function') requestAnimationFrame(() => top.onAfterRender());
}

/* ==========================================================================
   4. STATS (GEBUFFT: XP & HP), PITY, CATALYSTS & SCHMIEDE
   ========================================================================== */
function xpNeeded(lvl) { return Math.floor(75 * Math.pow(1.135, lvl - 1)); }
function grantXP(pts) {
  const buffedPts = Math.round(pts * 1.45);
  if (state.level >= MAX_LEVEL) { state.level = MAX_LEVEL; state.xp = 0; return; }
  state.xp += buffedPts;
  while (state.level < MAX_LEVEL && state.xp >= xpNeeded(state.level)) { state.xp -= xpNeeded(state.level); state.level++; }
  if (state.level >= MAX_LEVEL) { state.level = MAX_LEVEL; state.xp = 0; }
}
function getStreakBoostMultiplier() { return state.streak > 0 ? 1.15 : 1.0; }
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
  const baseHp = 180 + (state.level - 1) * 58;
  let baseDef = 12 + (state.level - 1) * 5.5;
  const eqWeapon = state.inventory.find(i => i.uid === state.equipped.weapon);
  if (eqWeapon && (eqWeapon.art === 'bow' || eqWeapon.art === 'spearbow')) baseDef += 5;
  if (eqWeapon && eqWeapon.art === 'magestaff') {
    const recipe = FUSION_RECIPES.find(r => r.id === eqWeapon.fusionId);
    baseDef += recipe && recipe.rangedDefBonus ? recipe.rangedDefBonus : 5;
  }
  if (eqWeapon && eqWeapon.art === 'crossbow') baseDef += 6;
  let baseStr = 18 + (state.level - 1) * 4.5;
  let baseAgi = 12 + (state.level - 1) * 2.6;
  Object.values(state.equipped).forEach(uid => {
    if (!uid) return;
    const item = state.inventory.find(i => i.uid === uid);
    if (item) { baseStr += Number(item.str) || 0; baseAgi += Number(item.agi) || 0; }
  });
  const hp = Math.max(20, Math.round(baseHp * streakMult * (setBonus ? 1 + setBonus.bonus.hp / 100 : 1)));
  const def = Math.max(0, Math.round(baseDef * streakMult * (setBonus ? 1 + setBonus.bonus.def / 100 : 1)));
  const str = Math.max(2, Math.round(baseStr * streakMult * (setBonus ? 1 + setBonus.bonus.str / 100 : 1)));
  const agi = Math.max(1, Math.round(baseAgi * streakMult * (setBonus ? 1 + setBonus.bonus.agi / 100 : 1)));
  const resistPct = Math.min(72, Math.round((def / (def + 125)) * 100));
  const dodgePct = Math.min(26, Math.max(0, Math.round((Math.max(0, agi) / (Math.max(0, agi) + 190)) * 100)));
  return { hp, def, resistPct, str, agi, dodgePct, streakBoostPct: state.streak > 0 ? 15 : 0, setBonus };
}

function rollChestRarityWithPity(chestDef) {
  const w = [...(chestDef.weights10k || SHOP_CHESTS[0].weights10k)];
  const hardPity = chestDef.hardPity || 16;
  const softPity = chestDef.softPity || 8;
  const minR = chestDef.pityMinRarity || 3;
  if (state.chestPity + 1 >= hardPity) { for (let i = 0; i < minR; i++) w[i] = 0; }
  else if (state.chestPity + 1 > softPity) {
    const extra = (state.chestPity + 1 - softPity) * 650;
    for (let i = 0; i < minR; i++) { const cut = Math.min(w[i], Math.round(extra / minR)); w[i] -= cut; w[minR] = (w[minR] || 0) + cut; }
  }
  const sum = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum, pickedIdx = 0;
  for (let i = 0; i < w.length; i++) { if (r < w[i]) { pickedIdx = i; break; } r -= w[i]; }
  const rarityId = pickedIdx === RARITIES.length ? 99 : pickedIdx;
  if (rarityId === 99 || rarityId >= minR) state.chestPity = 0; else state.chestPity++;
  return rarityId;
}

function rollFromWeights(weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < weights.length; i++) { if (r < weights[i]) return i; r -= weights[i]; }
  return 0;
}

function rollAllRaritiesIncludingSecret() {
  if (Math.random() * 100 < 0.9) return 99;
  return rollFromWeights([26, 22, 16, 11, 7.5, 5.5, 3.8, 2.8, 2.1, 1.6, 1.2, 0.9, 0.6]);
}

function markDiscovered(item) {
  if (item.rarity === 99) state.discoveredSecret = true;
  if (item.fusionId) { if (!state.discoveredFusions.includes(item.fusionId)) state.discoveredFusions.push(item.fusionId); }
  else if (!state.discoveredArts.includes(item.art)) state.discoveredArts.push(item.art);
}

function generateItem(rarityId, slotsFilter = null) {
  const rar = getRarityMeta(rarityId);
  const pool = slotsFilter ? ITEM_TEMPLATES.filter(x => slotsFilter.includes(x.slot)) : ITEM_TEMPLATES;
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const scale = (v) => v === 0 ? 0 : (v > 0 ? Math.max(1, Math.round(v * rar.mult)) : Math.round(v * (1 + (rar.mult - 1) * 0.25)));
  const item = {
    uid: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    slot: tpl.slot, type: tpl.type, art: tpl.art,
    de: rar.isSecret ? `Geheimer ${tpl.de}` : tpl.de,
    en: rar.isSecret ? `Secret ${tpl.en}` : tpl.en,
    rarity: rar.id, str: scale(tpl.str), agi: scale(tpl.agi), sellPrice: rar.sell, favorite: false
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
    slot: pickedSlot, type: 'Boss-Set', art, bossSetKey: setDef.key, bossSetFloor: floor, bossSetColor: setDef.color,
    de: deName, en: enName, rarity: setDef.rarity, favorite: false,
    str: Math.round((16 + floor * 0.72) * (pickedSlot === 'chest' ? 1.25 : 1.0)),
    agi: Math.round((6 + floor * 0.2) * tierMult * 0.35), sellPrice: rar.sell
  };
  markDiscovered(item);
  return item;
}

function buildElementCatalystDrop(floor, world) {
  const elem = ELEMENTS[world.element] || ELEMENTS.frost;
  const rarityId = Math.min(RARITIES.length - 1, Math.max(2, Math.floor(floor / 12) + 2));
  const rar = getRarityMeta(rarityId);
  const buffedPct = Math.min(30, Math.max(15, elem.secondHitPct + Math.round((floor / MAX_FLOOR) * 4)));
  const item = {
    uid: 'cat_' + world.element + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    slot: 'accessory', type: 'Catalyst', art: 'catalyst', elementKey: elem.key, catalystPct: buffedPct, bossSetColor: elem.color,
    de: `${elem.de.split(' ')[0]} Catalyst`, en: `${elem.en} Catalyst`, rarity: rarityId, favorite: false,
    str: Math.round(22 + floor * 0.85), agi: Math.round(10 + floor * 0.25), sellPrice: rar.sell
  };
  markDiscovered(item);
  return item;
}

function autoEquipBest() {
  const slots = ['helm', 'chest', 'legs', 'boots', 'weapon', 'accessory'];
  const rRank = (rId) => (rId === 99 ? 13 : rId);
  const score = (it) => (rRank(it.rarity) * 140) + it.str * 2 + it.agi + (it.catalystPct ? it.catalystPct * 35 : 0);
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
  const tabBar = `<div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:8px;">${tabs.map(tb => `<button class="btn btn-sm ${filter === tb.k ? '' : 'btn-ghost'}" onclick="openCatalogModal('${tb.k}')">${tb.label}</button>`).join('')}</div>`;
  let listHTML = '';
  const canvasesToDraw = [];
  if (isFusionTab) {
    listHTML = FUSION_RECIPES.map(rec => {
      const found = state.discoveredFusions.includes(rec.id);
      const cvId = 'cat-fus-' + rec.id;
      canvasesToDraw.push({ id: cvId, art: rec.art, rarity: 5, type: rec.type, silhouette: !found });
      return `<div class="habit-card" style="opacity:${found ? '1' : '0.8'};"><div class="habit-top-row"><div style="display:flex; align-items:center; gap:10px;"><canvas id="${cvId}" width="96" height="96" style="width:46px; height:46px; background:#0b1324; border-radius:8px;"></canvas><div><div class="habit-title">${found ? escapeHtml(rec[lang] || rec.de) : '???'}</div><div style="font-size:0.7rem; color:var(--cyan);">${rec.aArt.toUpperCase()} + ${rec.bArt.toUpperCase()} → ${escapeHtml(rec.type)}</div></div></div><span style="font-size:0.72rem; color:${found ? '#4ade80' : 'var(--muted)'}; font-weight:800;">${found ? '✓' : '???'}</span></div></div>`;
    }).join('');
  } else {
    const filtered = ITEM_TEMPLATES.filter(it => filter === 'all' ? true : (filter === 'armor' ? ['helm', 'chest', 'legs', 'boots'].includes(it.slot) : it.slot === filter));
    listHTML = `<div class="inv-grid">` + filtered.map((tpl, i) => {
      const found = state.discoveredArts.includes(tpl.art);
      const cvId = `cat-art-${filter}-${i}`;
      canvasesToDraw.push({ id: cvId, art: tpl.art, rarity: 2, type: tpl.type, silhouette: !found });
      return `<div class="sq-item" style="border-color:${found ? 'var(--cyan)' : '#334155'};"><canvas id="${cvId}" width="96" height="96" style="width:44px; height:44px;"></canvas><span class="sq-type-tag" style="color:${found ? '#fff' : '#94a3b8'};">${found ? escapeHtml(tplName(tpl)) : '???'}</span></div>`;
    }).join('') + `</div>`;
  }
  const drawCatalogCanvases = () => canvasesToDraw.forEach(c => drawItemPixelArt(c.id, c, c.silhouette));
  const body = tabBar + listHTML;
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('catalogBtn')) replaceTopModal(t('catalogBtn'), body, drawCatalogCanvases);
  else pushModal(t('catalogBtn'), body, drawCatalogCanvases);
}

/* SCHMIEDE */
function findValidFusionRecipe(w1, w2) {
  if (!w1 || !w2 || w1.uid === w2.uid) return null;
  return FUSION_RECIPES.find(r => (r.aArt === w1.art && r.bArt === w2.art) || (r.aArt === w2.art && r.bArt === w1.art)) || null;
}
function getPossibleFusionsFromInventory() {
  const candidates = state.inventory.filter(i => i.slot === 'weapon' || i.slot === 'accessory');
  const matches = [], seenRecipeIds = new Set();
  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      const rec = findValidFusionRecipe(candidates[i], candidates[j]);
      if (rec && !seenRecipeIds.has(rec.id)) { seenRecipeIds.add(rec.id); matches.push({ rec, w1: candidates[i], w2: candidates[j] }); }
    }
  }
  return matches;
}

function drawBlacksmithAndAnvil(smithCvId, anvilCvId) {
  const sc = document.getElementById(smithCvId);
  if (sc) {
    const ctx = sc.getContext('2d'); ctx.clearRect(0, 0, sc.width, sc.height); const px = 3;
    const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
    const po = (x, y, w, h, col) => { p(x - 1, y, 1, h, '#05070c'); p(x + w, y, 1, h, '#05070c'); p(x, y - 1, w, 1, '#05070c'); p(x, y + h, w, 1, '#05070c'); p(x, y, w, h, col); };
    po(6, 2, 10, 4, '#451a03');
    po(6, 6, 10, 6, '#fed7aa');
    p(8, 8, 2, 2, '#09070d'); p(13, 8, 2, 2, '#09070d');
    p(8, 10, 6, 1, '#9a3412');
    po(5, 12, 12, 8, '#7c2d12');
    p(6, 12, 10, 2, '#fbbf24');
    po(2, 13, 3, 6, '#fed7aa'); po(17, 13, 3, 6, '#fed7aa');
    po(18, 6, 2, 10, '#92400e'); po(16, 4, 6, 3, '#94a3b8');
    po(6, 20, 4, 4, '#1e293b'); po(12, 20, 4, 4, '#1e293b');
  }
  const ac = document.getElementById(anvilCvId);
  if (ac) {
    const ctx = ac.getContext('2d'); ctx.clearRect(0, 0, ac.width, ac.height); const px = 3;
    const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
    const po = (x, y, w, h, col) => { p(x - 1, y, 1, h, '#05070c'); p(x + w, y, 1, h, '#05070c'); p(x, y - 1, w, 1, '#05070c'); p(x, y + h, w, 1, '#05070c'); p(x, y, w, h, col); };
    po(2, 6, 18, 4, '#64748b');
    p(3, 6, 16, 1, '#e2e8f0');
    po(0, 7, 4, 3, '#475569');
    po(7, 10, 8, 5, '#334155');
    po(4, 15, 14, 4, '#1e293b');
    p(8, 7, 6, 1, '#fb923c');
  }
}

function openForgeModal(preselectU1 = null, preselectU2 = null) {
  const lang = getLang();
  const items = state.inventory.filter(i => i.slot === 'weapon' || i.slot === 'accessory');
  const opts = (selUid) => items.map(w => `<option value="${escapeHtml(w.uid)}" ${selUid === w.uid ? 'selected' : ''}>[${escapeHtml(rName(w.rarity))}] ${escapeHtml(tplName(w))} (${escapeHtml(w.type)}, ⚔️${w.str})</option>`).join('');
  const possible = getPossibleFusionsFromInventory();
  const speechHTML = possible.length === 0
    ? (lang === 'de' ? '„Kann dir grade keine Fusion verschmelzen, finde mir noch mehr Waffen.“' : '„Cannot forge any fusion right now, bring me more weapons!“')
    : (lang === 'de' ? `„Ich kann dir <b>${possible.length}</b> Fusion(en) schmieden! Tippe zur Schnellauswahl:“` : `„I can forge <b>${possible.length}</b> fusion(s)! Tap to quick-select:“`) +
      `<div style="margin-top:4px;">` + possible.map(m => `<button class="forge-quick-chip" onclick="quickSelectForgePair('${escapeHtml(m.w1.uid)}','${escapeHtml(m.w2.uid)}')">⚡ ${escapeHtml(m.rec[lang] || m.rec.de)}</button>`).join('') + `</div>`;
  const recipesHint = FUSION_RECIPES.map(r => `<div style="font-size:0.72rem; color:var(--muted); margin-top:3px;">• <b>${r.aArt}</b> + <b>${r.bArt}</b> → <span style="color:var(--gold);">${escapeHtml(r[lang])}</span></div>`).join('');
  const u1 = preselectU1 || (possible[0] ? possible[0].w1.uid : (items[0] ? items[0].uid : ''));
  const u2 = preselectU2 || (possible[0] ? possible[0].w2.uid : (items[1] ? items[1].uid : ''));

  const html = `
    <div class="forge-scene">
      <canvas id="forge-smith-cv" width="76" height="84" class="idle-bob" style="width:72px; height:80px; flex-shrink:0;"></canvas>
      <div class="forge-speech-bubble">${speechHTML}</div>
    </div>
    <div class="forge-anvil-row" id="forge-anvil-row">
      <div class="forge-slot-box" id="forge-box-1"><canvas id="forge-prev-1" width="96" height="96" style="width:46px; height:46px;"></canvas><span id="forge-lbl-1">--</span></div>
      <div style="text-align:center;"><canvas id="forge-anvil-cv" width="72" height="72" style="width:60px; height:60px; display:block; margin:0 auto;"></canvas><span style="font-size:0.6rem; color:var(--gold); font-weight:800;">AMBOSS</span></div>
      <div class="forge-slot-box" id="forge-box-2"><canvas id="forge-prev-2" width="96" height="96" style="width:46px; height:46px;"></canvas><span id="forge-lbl-2">--</span></div>
    </div>
    <label>${lang === 'de' ? 'Zutat 1 (Waffe / Zweite Hand)' : 'Ingredient 1 (Weapon / Off-Hand)'}</label>
    <select id="forge-w1" onchange="refreshForgeValidation()">${opts(u1) || '<option value="">--</option>'}</select>
    <label>${lang === 'de' ? 'Zutat 2 (Waffe / Zweite Hand)' : 'Ingredient 2 (Weapon / Off-Hand)'}</label>
    <select id="forge-w2" onchange="refreshForgeValidation()">${opts(u2) || '<option value="">--</option>'}</select>
    <div id="forge-status-msg" style="font-size:0.76rem; font-weight:700; margin-bottom:10px; color:#f87171;"></div>
    <button class="btn btn-gold" style="width:100%;" id="btn-do-fusion" disabled onclick="executeWeaponFusion()">🔨 ${lang === 'de' ? 'Auf dem Amboss verschmelzen' : 'Forge on Anvil'}</button>
    <div style="background:#070c18; border:1px solid var(--border); border-radius:10px; padding:10px; margin-top:12px;"><div style="font-size:0.74rem; font-weight:800; color:var(--cyan);">✨ ${lang === 'de' ? 'Alle Rezepte' : 'All Recipes'} (${FUSION_RECIPES.length})</div>${recipesHint}</div>
  `;
  const afterRender = () => { drawBlacksmithAndAnvil('forge-smith-cv', 'forge-anvil-cv'); refreshForgeValidation(); };
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('forgeBtn')) replaceTopModal(t('forgeBtn'), html, afterRender);
  else pushModal(t('forgeBtn'), html, afterRender);
}

function quickSelectForgePair(u1, u2) {
  const s1 = document.getElementById('forge-w1'), s2 = document.getElementById('forge-w2');
  if (s1 && s2) { s1.value = u1; s2.value = u2; refreshForgeValidation(); }
}

function refreshForgeValidation() {
  const lang = getLang();
  const u1 = document.getElementById('forge-w1')?.value, u2 = document.getElementById('forge-w2')?.value;
  const msgEl = document.getElementById('forge-status-msg'), btn = document.getElementById('btn-do-fusion');
  if (!msgEl || !btn) return;
  const w1 = state.inventory.find(i => i.uid === u1), w2 = state.inventory.find(i => i.uid === u2);
  const box1 = document.getElementById('forge-box-1'), box2 = document.getElementById('forge-box-2');
  const lbl1 = document.getElementById('forge-lbl-1'), lbl2 = document.getElementById('forge-lbl-2');
  if (w1) { drawItemPixelArt('forge-prev-1', w1); if (lbl1) lbl1.textContent = tplName(w1); box1?.classList.add('filled'); } else box1?.classList.remove('filled');
  if (w2) { drawItemPixelArt('forge-prev-2', w2); if (lbl2) lbl2.textContent = tplName(w2); box2?.classList.add('filled'); } else box2?.classList.remove('filled');
  const rec = findValidFusionRecipe(w1, w2);
  if (!rec) { msgEl.style.color = '#f87171'; msgEl.textContent = lang === 'de' ? '✕ Diese Kombination ergibt keine gültige Katalog-Fusion.' : '✕ This pair does not match a valid catalog fusion.'; btn.disabled = true; }
  else { msgEl.style.color = '#4ade80'; msgEl.textContent = `✓ ${lang === 'de' ? 'Ergibt' : 'Result'}: ${rec[lang]}${rec.enemyDodgeReducePct ? ' (-4% Gegner-Ausweichen)' : ''}`; btn.disabled = false; }
}

async function executeWeaponFusion() {
  const lang = getLang();
  if (animationLocked) return;
  const u1 = document.getElementById('forge-w1')?.value, u2 = document.getElementById('forge-w2')?.value;
  const idx1 = state.inventory.findIndex(i => i.uid === u1), idx2 = state.inventory.findIndex(i => i.uid === u2);
  if (idx1 === -1 || idx2 === -1 || idx1 === idx2) return;
  const w1 = state.inventory[idx1], w2 = state.inventory[idx2], match = findValidFusionRecipe(w1, w2);
  if (!match) return;

  animationLocked = true;
  const anvilRow = document.getElementById('forge-anvil-row');
  if (anvilRow) { anvilRow.classList.add('forging-flash'); playHitSound(0.75); }
  await waitMs(430);

  Object.keys(state.equipped).forEach(k => { if (state.equipped[k] === w1.uid || state.equipped[k] === w2.uid) state.equipped[k] = null; });
  const removeOrder = [idx1, idx2].sort((a, b) => b - a);
  state.inventory.splice(removeOrder[0], 1); state.inventory.splice(removeOrder[1], 1);

  const r1 = w1.rarity === 99 ? RARITIES.length - 1 : w1.rarity, r2 = w2.rarity === 99 ? RARITIES.length - 1 : w2.rarity;
  const outRarity = r1 === r2 ? Math.min(RARITIES.length - 1, r1 + (Math.random() < 0.10 ? 2 : 1)) : Math.min(RARITIES.length - 1, Math.round((r1 + r2) / 2));
  const rar = getRarityMeta(outRarity);
  const strongerStr = Math.max(w1.str, w2.str);
  const roll = Math.random() * 100;
  const boostMult = roll < 60 ? 1.10 : (roll < 90 ? 1.15 : 1.20);
  const fusedItem = {
    uid: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    slot: 'weapon', type: match.type, art: match.art, fusionId: match.id, de: match.de, en: match.en,
    rarity: outRarity, favorite: false, str: Math.max(strongerStr + 1, Math.round(strongerStr * boostMult)),
    agi: Math.round(match.agiBonus * (match.agiBonus >= 0 ? rar.mult : 1.1)),
    enemyDodgeReducePct: match.enemyDodgeReducePct || 0, sellPrice: rar.sell
  };
  markDiscovered(fusedItem);
  state.inventory.push(fusedItem);
  animationLocked = false;
  save();
  popModal();
  showItemsRewardModal(lang === 'de' ? '🔨 Verschmelzung geglückt!' : '🔨 Fusion Complete!', [fusedItem]);
}

/* AUTO-SELL (RESPEKTIERT FAVORITEN) */
function openAutoSellModal() {
  const lang = getLang();
  const rankOf = (rId) => (rId === 99 ? 13 : rId);
  const sellable = state.inventory
    .filter(it => !Object.values(state.equipped).includes(it.uid) && !it.favorite)
    .sort((a, b) => rankOf(a.rarity) - rankOf(b.rarity));
  const favCount = state.inventory.filter(it => it.favorite).length;
  if (sellable.length === 0) {
    pushModal('Auto-Sell', `<div style="text-align:center; color:var(--muted); padding:16px;">${lang === 'de' ? `Keine verkaufbaren Items (★ Favoriten geschützt: ${favCount}).` : `No sellable items (★ Favorites protected: ${favCount}).`}</div>`);
    return;
  }
  const rows = sellable.map(it => {
    const rar = getRarityMeta(it.rarity);
    return `<label style="display:flex; align-items:center; justify-content:space-between; background:#070c18; border:1px solid var(--border); border-radius:10px; padding:9px 11px; margin-bottom:7px; cursor:pointer;"><span style="display:flex; align-items:center; gap:8px;"><input type="checkbox" class="autosell-chk" data-uid="${escapeHtml(it.uid)}" data-price="${it.sellPrice}" checked onchange="updateAutoSellSum()" style="width:auto; margin:0;" /><strong style="color:${rar.hex};">${escapeHtml(tplName(it))}</strong><small style="color:var(--muted);">(${escapeHtml(rName(it.rarity))})</small></span><span style="color:var(--gold); font-weight:800;">+${it.sellPrice} 🪙</span></label>`;
  }).join('');
  pushModal('Auto-Sell', `<div style="font-size:0.78rem; color:var(--muted); margin-bottom:8px;">${lang === 'de' ? `★ Favoriten (${favCount}) sind vor Auto-Sell geschützt.` : `★ Favorites (${favCount}) are protected from Auto-Sell.`}</div><div style="max-height:280px; overflow-y:auto;">${rows}</div><div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px; font-weight:800;"><span>${lang === 'de' ? 'Gesamt:' : 'Total:'}</span><span style="color:var(--gold);" id="autosell-total">0 🪙</span></div><button class="btn btn-gold" style="width:100%; margin-top:10px;" onclick="confirmAutoSell()">✅ ${lang === 'de' ? 'Ausgewählte verkaufen' : 'Confirm Sell'}</button>`, updateAutoSellSum);
}
function updateAutoSellSum() {
  let sum = 0;
  document.querySelectorAll('.autosell-chk:checked').forEach(ch => { sum += Number(ch.dataset.price) || 0; });
  setTextIfExists('autosell-total', `${sum} 🪙`);
}
function confirmAutoSell() {
  const uids = []; let gain = 0;
  document.querySelectorAll('.autosell-chk:checked').forEach(ch => { uids.push(ch.dataset.uid); gain += Number(ch.dataset.price) || 0; });
  if (uids.length === 0) return;
  state.inventory = state.inventory.filter(it => !uids.includes(it.uid) || it.favorite);
  state.coins += gain;
  save(); popModal(); openInventoryModal('all');
}

/* ==========================================================================
   5. QUESTS, STRENGE STREAK, TRUHE, SHOP & INVENTAR
   ========================================================================== */
function formatRemainingHM(msLeft) { const mins = Math.max(1, Math.ceil(msLeft / 60000)); return `${Math.floor(mins / 60)}h ${mins % 60}m`; }
function getTodayDateKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function areAllHabitsDoneNow(now = Date.now()) { return state.habits.length > 0 && state.habits.every(h => (h.cooldownUntil || 0) > now); }
function enforceStrictStreakRules(now = Date.now(), allowAward = false) {
  if (!areAllHabitsDoneNow(now)) { state.streak = 0; return; }
  const todayKey = getTodayDateKey();
  if (allowAward && state.streakAwardedTodayKey !== todayKey) { state.streak = Math.max(1, state.streak + 1); state.streakAwardedTodayKey = todayKey; }
  else if (state.streak === 0) { state.streak = 1; state.streakAwardedTodayKey = todayKey; }
}

function renderQuests() {
  const lang = getLang(), now = Date.now();
  state.habits.forEach(syncHabitWeekIfNeeded);
  enforceStrictStreakRules(now, false);
  drawChestPixelArt('daily-chest-cv', 'gold');
  setTextIfExists('lbl-streak-txt', t('streakLbl'));
  setTextIfExists('streak-count', state.streak);
  setTextIfExists('streak-bonus-txt', state.streak > 0 ? `+15% ${lang === 'de' ? 'Alle Stats aktiv' : 'All Stats active'}` : '+0% All Stats');
  const remaining = FIVE_HOURS_MS - (now - (state.lastDailyChestAt || 0));
  const btn = document.getElementById('btn-daily-chest'), desc = document.getElementById('daily-chest-desc');
  if (btn && desc) {
    if (remaining <= 0) { btn.disabled = false; btn.textContent = lang === 'de' ? '🎁 Truhe öffnen' : '🎁 Open Chest'; desc.textContent = lang === 'de' ? 'Bereit! Danach 5 Stunden Cooldown.' : 'Ready! 5-hour cooldown after claiming.'; }
    else { btn.disabled = true; btn.textContent = `⏳ ${formatRemainingHM(remaining)}`; desc.textContent = lang === 'de' ? `Nächste Öffnung in ${formatRemainingHM(remaining)}.` : `Available in ${formatRemainingHM(remaining)}.`; }
  }
  const dayNames = WEEKDAY_LABELS[lang] || WEEKDAY_LABELS.de, todayIdx = getTodayWeekdayIndex();
  const habitListEl = document.getElementById('habit-list');
  if (habitListEl) {
    habitListEl.innerHTML = state.habits.map(h => {
      const cdLeft = (h.cooldownUntil || 0) - now, onCd = cdLeft > 0, pal = WEEK_PALETTE[(h.completedWeeks || 0) % WEEK_PALETTE.length];
      const weekCells = dayNames.map((dLbl, idx) => {
        const filled = Boolean(h.weekDays && h.weekDays[idx]), isToday = idx === todayIdx;
        return `<div class="day-cell ${isToday ? 'is-today' : ''}"><span class="day-lbl" style="${isToday ? 'color:#fde047;' : ''}">${dLbl}</span><div class="day-box" style="${filled ? `background:${pal.bg}; border-color:${pal.border}; color:${pal.text};` : ''}">${filled ? '✓' : ''}</div></div>`;
      }).join('');
      return `<div class="habit-card ${onCd ? 'cooldown-active' : ''}"><div class="habit-top-row"><div class="habit-left ${onCd ? '' : 'clickable'}" ${onCd ? '' : `onclick="completeHabitWithCooldown(${h.id})"`}><span class="habit-emoji">${escapeHtml(h.emoji)}</span><div><div class="habit-title">${escapeHtml(h.title)}</div><div class="habit-reward">+${h.coins} 🪙 & +${Math.max(22, Math.round(h.coins * 1.1))} XP • W${(h.completedWeeks || 0) + 1} (${pal.name})</div></div></div><div style="display:flex; gap:5px; align-items:center;">${onCd ? `<span class="habit-cd-badge">⏳ ${formatRemainingHM(cdLeft)}</span>` : `<button class="btn btn-green btn-sm" onclick="completeHabitWithCooldown(${h.id})">✓</button>`}<button class="btn btn-ghost btn-sm" onclick="openHabitModal(${h.id})">✏️</button><button class="btn btn-ghost btn-sm" onclick="deleteHabit(${h.id})">🗑️</button></div></div><div class="week-grid-table">${weekCells}</div></div>`;
    }).join('');
  }
  const rqArea = document.getElementById('random-quest-area');
  if (rqArea) {
    rqArea.innerHTML = !state.randomQuest
      ? `<button class="btn" style="width:100%;" onclick="createRandomQuest()">${t('genQuest')}</button>`
      : `<div class="habit-card" style="margin-bottom:0;"><div class="habit-top-row"><div class="habit-left"><span class="habit-emoji">${escapeHtml(state.randomQuest.emoji)}</span><div><div class="habit-title">${escapeHtml(state.randomQuest[lang] || state.randomQuest.de)}</div><div class="habit-reward">${lang === 'de' ? 'Belohnung: 1 Item (Alle Stufen • 0,9% Geheimnis)' : 'Reward: 1 Item (All Tiers • 0.9% Secret)'}</div></div></div><button class="btn btn-gold btn-sm" onclick="claimRandomQuest()">✅</button></div></div>`;
  }
}

function completeHabitWithCooldown(id) {
  const h = state.habits.find(x => x.id === id); if (!h) return;
  syncHabitWeekIfNeeded(h); const now = Date.now();
  if ((h.cooldownUntil || 0) > now) return;
  h.cooldownUntil = now + TEN_HOURS_MS; h.weekDays[getTodayWeekdayIndex()] = true;
  if (h.weekDays.every(Boolean)) { h.completedWeeks = (h.completedWeeks || 0) + 1; h.weekDays = [false, false, false, false, false, false, false]; }
  state.coins += h.coins; grantXP(Math.max(22, Math.round(h.coins * 1.1)));
  enforceStrictStreakRules(now, true); save();
}
function openHabitModal(editId = null) {
  const lang = getLang(), h = editId ? state.habits.find(x => x.id === editId) : null;
  pushModal(h ? (lang === 'de' ? 'Aufgabe bearbeiten' : 'Edit Habit') : (lang === 'de' ? 'Neue Aufgabe' : 'New Habit'), `<label>Emoji</label><input id="h-emoji" value="${escapeHtml(h ? h.emoji : '⚡')}" maxlength="4" /><label>${lang === 'de' ? 'Name' : 'Title'}</label><input id="h-title" value="${escapeHtml(h ? h.title : '')}" /><label>Coins</label><input id="h-coins" type="number" min="5" max="500" value="${h ? h.coins : 30}" /><button class="btn" style="width:100%;" onclick="saveHabit(${editId || 'null'})">💾 ${lang === 'de' ? 'Speichern' : 'Save'}</button>`);
}
function saveHabit(editId) {
  const emoji = document.getElementById('h-emoji')?.value.trim() || '⭐', title = document.getElementById('h-title')?.value.trim();
  const coins = Math.max(5, Math.min(1000, Number(document.getElementById('h-coins')?.value) || 25));
  if (!title) return;
  if (editId) { const h = state.habits.find(x => x.id === editId); if (h) { h.emoji = emoji; h.title = title; h.coins = coins; } }
  else { state.habits.push(normalizeHabit({ id: Date.now(), emoji, title, coins, cooldownUntil: 0 })); state.streak = 0; }
  popModal(); save();
}
function deleteHabit(id) { state.habits = state.habits.filter(h => h.id !== id); state.streak = 0; save(); }
function createRandomQuest() { state.randomQuest = { ...RANDOM_QUESTS[Math.floor(Math.random() * RANDOM_QUESTS.length)] }; save(); }
function claimRandomQuest() {
  const lang = getLang(); if (!state.randomQuest) return;
  state.randomQuest = null; grantXP(38);
  const item = generateItem(rollAllRaritiesIncludingSecret()); state.inventory.push(item); save();
  showItemsRewardModal(lang === 'de' ? '🎲 Zufalls-Quest Belohnung' : '🎲 Random Quest Reward', [item]);
}

function showItemsRewardModal(title, items, onDone = null) {
  let html = items.map(it => {
    const rar = getRarityMeta(it.rarity);
    return `<div style="display:flex; align-items:center; gap:10px; background:#070c18; border:1px solid ${rar.hex}; border-radius:12px; padding:10px; margin-bottom:8px;"><canvas id="rew-cv-${escapeHtml(it.uid)}" width="96" height="96" style="width:50px; height:50px;"></canvas><div><div style="font-weight:800; color:${rar.hex};">${escapeHtml(tplName(it))}</div><div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(rName(it.rarity))} • ${escapeHtml(it.type)}</div><div style="font-size:0.74rem; margin-top:2px;">⚔️ ${it.str >= 0 ? '+' + it.str : it.str} | 💨 ${it.agi >= 0 ? '+' + it.agi : it.agi}${it.catalystPct ? ` | ✨ Second-Hit ${it.catalystPct}%` : ''}</div></div></div>`;
  }).join('') + `<button class="btn" style="width:100%;" id="btn-reward-ok">OK</button>`;
  pushModal(title, html, () => {
    items.forEach(it => drawItemPixelArt('rew-cv-' + it.uid, it));
    const okBtn = document.getElementById('btn-reward-ok');
    if (okBtn) okBtn.onclick = () => { popModal(); if (typeof onDone === 'function') onDone(); };
  });
}

/* TRUHEN-INVENTAR */
function openChestInventoryModal() {
  const lang = getLang(), list = state.chestInventory || [];
  const topBar = list.length > 0 ? `<button class="btn btn-green" style="width:100%; margin-bottom:10px;" onclick="startOpenAllChests()">⚡ ${t('openAll')} (${list.length})</button>` : '';
  const body = list.length === 0
    ? `<div style="text-align:center; color:var(--muted); padding:18px; font-size:0.82rem;">${lang === 'de' ? 'Noch keine Boss-Truhen im Inventar.' : 'No boss chests yet.'}</div>`
    : topBar + list.map((ch, idx) => `<div class="habit-card"><div class="habit-top-row"><div style="display:flex; align-items:center; gap:10px;"><canvas id="cinv-cv-${idx}" width="96" height="96" style="width:46px; height:46px;"></canvas><div><div class="habit-title">${escapeHtml(ch[lang] || ch.de)}</div><div style="font-size:0.7rem; color:var(--gold);">${lang === 'de' ? `Boss-Beute (Ebene ${ch.floor || '?'})` : `Boss Drop (Floor ${ch.floor || '?'})`}</div></div></div><button class="btn btn-gold btn-sm" onclick="openOwnedChestTapWindow(${idx})">${lang === 'de' ? 'Öffnen' : 'Open'}</button></div></div>`).join('');
  pushModal(`${t('chestInvBtn')} (${list.length})`, body, () => list.forEach((ch, idx) => drawChestPixelArt('cinv-cv-' + idx, ch.chestArt || 'diamond')));
}

const waitMs = (ms) => new Promise(res => setTimeout(res, ms));

async function startOpenAllChests() {
  const lang = getLang();
  if (animationLocked || !state.chestInventory || state.chestInventory.length === 0) return;
  animationLocked = true;
  const queue = [...state.chestInventory], collected = [];
  const renderOpenAllView = (activeChestDef, stripItems, currentStepIdx) => {
    const rewardChips = collected.map(it => `<div class="openall-item-chip" style="border-color:${getRarityMeta(it.rarity).hex};"><canvas id="oa-rew-${escapeHtml(it.uid)}" width="72" height="72" style="width:38px; height:38px;"></canvas><span style="font-size:0.54rem; color:${getRarityMeta(it.rarity).hex}; font-weight:800; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(tplName(it))}</span></div>`).join('');
    const cardsHTML = stripItems.map((it, idx) => `<div class="cs2-card" id="oa-card-${idx}" style="border-color:${getRarityMeta(it.rarity).hex};"><canvas id="oa-cv-${idx}" width="96" height="96" style="width:48px; height:48px;"></canvas><span style="font-size:0.56rem; color:${getRarityMeta(it.rarity).hex}; font-weight:800; white-space:nowrap; overflow:hidden; max-width:95%; text-overflow:ellipsis;">${escapeHtml(tplName(it))}</span></div>`).join('');
    replaceTopModal(t('openAll'), `<div>${collected.length > 0 ? `<div class="openall-rewards-box"><div style="font-size:0.74rem; font-weight:900; color:var(--gold);">${t('rewardsTitle')} (${collected.length}/${queue.length})</div><div class="openall-rewards-grid">${rewardChips}</div></div>` : ''}<div style="text-align:center; font-size:0.76rem; color:var(--cyan); font-weight:800;">${escapeHtml(activeChestDef[lang] || activeChestDef.de)} (${currentStepIdx + 1}/${queue.length})</div><div class="cs2-roller-viewport" id="oa-vp"><div class="cs2-marker-line"></div><div class="cs2-strip" id="oa-strip">${cardsHTML}</div></div></div>`, () => {
      stripItems.forEach((it, idx) => drawItemPixelArt('oa-cv-' + idx, it));
      collected.forEach(it => drawItemPixelArt('oa-rew-' + it.uid, it));
    });
  };
  for (let i = 0; i < queue.length; i++) {
    const ch = queue[i], chestDef = SHOP_CHESTS.find(x => x.id === ch.chestId) || SHOP_CHESTS[2], wonItem = generateItem(rollChestRarityWithPity(chestDef));
    const totalCards = i === 0 ? 30 : 18, winIndex = i === 0 ? 23 : 12, stripItems = [];
    for (let k = 0; k < totalCards; k++) stripItems.push(k === winIndex ? wonItem : generateItem(rollFromWeights((chestDef.weights10k || SHOP_CHESTS[0].weights10k).slice(0, RARITIES.length))));
    renderOpenAllView(chestDef, stripItems, i);
    await waitMs(40);
    const vp = document.getElementById('oa-vp'), strip = document.getElementById('oa-strip'), winCard = document.getElementById('oa-card-' + winIndex), spinMs = i === 0 ? 2600 : 480;
    if (vp && strip && winCard) {
      const targetX = (vp.getBoundingClientRect().left + vp.getBoundingClientRect().width / 2) - (winCard.getBoundingClientRect().left + winCard.getBoundingClientRect().width / 2);
      strip.style.transition = `transform ${spinMs}ms cubic-bezier(0.08, 0.85, 0.16, 1)`; strip.style.transform = `translateX(${targetX}px)`;
    }
    await waitMs(spinMs + 120);
    collected.push(wonItem); state.inventory.push(wonItem);
  }
  state.chestInventory = []; save();
  const finalChips = collected.map(it => `<div class="openall-item-chip" style="border-color:${getRarityMeta(it.rarity).hex};"><canvas id="oa-final-${escapeHtml(it.uid)}" width="72" height="72" style="width:42px; height:42px;"></canvas><span style="font-size:0.56rem; color:${getRarityMeta(it.rarity).hex}; font-weight:800; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(tplName(it))}</span></div>`).join('');
  replaceTopModal(t('rewardsTitle'), `<div class="openall-rewards-box" style="max-height:310px;"><div style="font-size:0.82rem; font-weight:900; color:var(--gold); margin-bottom:6px;">🎉 ${t('rewardsTitle')} ${collected.length} Items</div><div class="openall-rewards-grid">${finalChips}</div></div><button class="btn btn-green" style="width:100%;" onclick="unlockAndPopModal()">✅ ${t('claimRewards')}</button>`, () => collected.forEach(it => drawItemPixelArt('oa-final-' + it.uid, it)));
  animationLocked = false;
}

function openOwnedChestTapWindow(chestIdx) {
  const ch = state.chestInventory[chestIdx]; if (!ch) return;
  const def = SHOP_CHESTS.find(x => x.id === ch.chestId) || SHOP_CHESTS[2];
  openChestTapStep(def, () => { state.chestInventory.splice(chestIdx, 1); save(); });
}
function startDailyChestTapFlow() {
  if (Date.now() - (state.lastDailyChestAt || 0) < FIVE_HOURS_MS) return;
  openChestTapStep({ id: 'daily', chestArt: 'diamond', de: 'Tägliche Truhe', en: 'Daily Chest', softPity: 10, hardPity: 18, pityMinRarity: 3, weights10k: [4410, 3190, 1400, 600, 220, 65, 15, 0, 0, 0, 0, 0, 0, 90] }, () => { state.lastDailyChestAt = Date.now(); save(); });
}
function openChestTapStep(chestDef, onClaimCommit) {
  const lang = getLang();
  const availChips = RARITIES.map((r, idx) => ({ r, w10k: (chestDef.weights10k && chestDef.weights10k[idx]) || 0 })).filter(x => x.w10k > 0)
    .map(x => `<span class="pool-chip" style="color:${x.r.hex}; border-color:${x.r.hex};">${x.r[lang]} (${(x.w10k / 100).toFixed(2)}%)</span>`).join('') + `<span class="pool-chip" style="color:${SECRET_RARITY.hex}; border-color:${SECRET_RARITY.hex};">${SECRET_RARITY[lang]} (0.90%)</span>`;
  window._pendingChestDef = chestDef; window._pendingChestCommit = onClaimCommit;
  pushModal(chestDef[lang] || chestDef.de, `<div style="text-align:center; padding:8px 0;"><div style="font-size:0.74rem; color:var(--muted); margin-bottom:6px;">1 Item • Pity: ${state.chestPity}/${chestDef.hardPity || 16}</div><div class="pool-preview-strip">${availChips}</div><div id="tap-chest-box" onclick="triggerChestUnboxing('${chestDef.id}')" style="cursor:pointer; margin:16px auto; display:inline-block; padding:12px; border-radius:16px; background:#070c18; border:2px dashed var(--gold);"><canvas id="tap-chest-cv" width="112" height="112" class="idle-bob" style="width:96px; height:96px; display:block; margin:0 auto;"></canvas><div style="margin-top:8px; font-weight:900; color:var(--gold); letter-spacing:1px; font-size:0.95rem;">${lang === 'de' ? 'Tippe!' : 'Tap!'}</div></div></div>`, () => drawChestPixelArt('tap-chest-cv', chestDef.chestArt || 'wood'));
}
async function triggerChestUnboxing(chestId) {
  const lang = getLang(); if (animationLocked) return;
  const chestDef = window._pendingChestDef || SHOP_CHESTS.find(c => c.id === chestId) || SHOP_CHESTS[0], commitFn = window._pendingChestCommit;
  animationLocked = true;
  const wonItem = generateItem(rollChestRarityWithPity(chestDef)), totalCards = 34, winIndex = 26, stripItems = [];
  for (let i = 0; i < totalCards; i++) stripItems.push(i === winIndex ? wonItem : generateItem(rollFromWeights((chestDef.weights10k || SHOP_CHESTS[0].weights10k).slice(0, RARITIES.length))));
  const cardsHTML = stripItems.map((it, idx) => `<div class="cs2-card" id="cs2-card-${idx}" style="border-color:${getRarityMeta(it.rarity).hex};"><canvas id="cs2-cv-${idx}" width="96" height="96" style="width:50px; height:50px;"></canvas><span style="font-size:0.58rem; color:${getRarityMeta(it.rarity).hex}; font-weight:800; white-space:nowrap; overflow:hidden; max-width:95%; text-overflow:ellipsis;">${escapeHtml(tplName(it))}</span></div>`).join('');
  replaceTopModal(chestDef[lang] || chestDef.de, `<div style="text-align:center;"><div style="font-size:0.78rem; color:var(--cyan); font-weight:700;">${lang === 'de' ? 'Unboxing läuft...' : 'Unboxing in progress...'}</div><div class="cs2-roller-viewport" id="cs2-vp"><div class="cs2-marker-line"></div><div class="cs2-strip" id="cs2-strip">${cardsHTML}</div></div><div id="cs2-won-banner" style="min-height:42px; font-weight:900; font-size:0.92rem; margin-top:8px;"></div></div>`, () => stripItems.forEach((it, idx) => drawItemPixelArt('cs2-cv-' + idx, it)));
  await waitMs(60);
  const vp = document.getElementById('cs2-vp'), strip = document.getElementById('cs2-strip'), winCard = document.getElementById('cs2-card-' + winIndex);
  if (vp && strip && winCard) { strip.style.transition = 'transform 3.4s cubic-bezier(0.08, 0.85, 0.16, 1)'; strip.style.transform = `translateX(${(vp.getBoundingClientRect().left + vp.getBoundingClientRect().width / 2) - (winCard.getBoundingClientRect().left + winCard.getBoundingClientRect().width / 2)}px)`; }
  await waitMs(3500);
  state.inventory.push(wonItem);
  if (typeof commitFn === 'function') commitFn(); else save();
  const rar = getRarityMeta(wonItem.rarity), banner = document.getElementById('cs2-won-banner');
  if (banner) banner.innerHTML = `<div style="color:${rar.hex};">🎉 ${escapeHtml(tplName(wonItem))} (${escapeHtml(rName(wonItem.rarity))})</div><button class="btn" style="width:100%; margin-top:10px;" onclick="unlockAndPopModal()">OK</button>`;
  animationLocked = false;
}
function unlockAndPopModal() { animationLocked = false; popModal(); }

/* SHOP & GLÜCKSRAD */
function openShopModal() {
  const lang = getLang();
  const spinCost = typeof WHEEL_SPIN_COST === 'number' ? WHEEL_SPIN_COST : 3000;
  const chestsHTML = SHOP_CHESTS.map(c => `<div class="habit-card"><div class="habit-top-row"><div style="display:flex; align-items:center; gap:9px; flex:1;"><canvas id="shop-ch-cv-${c.id}" width="96" height="96" style="width:44px; height:44px;"></canvas><div><div style="display:flex; align-items:center; gap:6px;"><strong>${escapeHtml(c[lang])}</strong><button class="info-btn" onclick="openChestChances('${c.id}')">i</button></div><div style="font-size:0.7rem; color:var(--muted);">1 Item • Pity ${state.chestPity}/${c.hardPity} • 0.9% Secret</div></div></div><button class="btn btn-gold btn-sm" ${state.coins < c.price ? 'disabled' : ''} onclick="buyShopChest('${c.id}')">${c.price} 🪙</button></div></div>`).join('');
  const top6Chips = TOP6_WHEEL_POOL.map(p => {
    const meta = getRarityMeta(p.rarity);
    return `<span class="pool-chip" style="color:${meta.hex}; border-color:${meta.hex};">${escapeHtml(p[lang] || p.de)} (${p.weight}%)</span>`;
  }).join('');
  pushModal(t('shopBtn'), `<div style="font-size:0.78rem; font-weight:800; color:var(--cyan); margin-bottom:6px;">${t('chestsTitle')}</div>${chestsHTML}<div style="font-size:0.78rem; font-weight:800; color:var(--gold); margin:12px 0 6px;">${t('luckySpinTitle')}</div><div style="background:#070c18; border:1px solid var(--gold); border-radius:14px; padding:12px; text-align:center;"><div class="pool-preview-strip" style="justify-content:center; flex-wrap:wrap; margin-bottom:8px;">${top6Chips}</div><canvas id="pixel-wheel-cv" width="160" height="160" style="width:148px; height:148px; margin:0 auto; display:block;"></canvas><div id="spin-result-txt" style="font-size:0.84rem; font-weight:800; margin:8px 0; color:var(--cyan);">${lang === 'de' ? `Einsatz: ${spinCost} 🪙 — Nur Top-6-Stufen!` : `Stake: ${spinCost} 🪙 — Top 6 Rarities Only!`}</div><button class="btn btn-gold" style="width:100%;" id="btn-spin-wheel" ${state.coins < spinCost ? 'disabled' : ''} onclick="runPixelWheelSpin()">${t('spinCost')}</button></div>`, () => { SHOP_CHESTS.forEach(c => drawChestPixelArt('shop-ch-cv-' + c.id, c.chestArt)); drawPixelWheelCanvas(currentWheelAngle); });
}
function openChestChances(chestId) {
  const lang = getLang(), c = SHOP_CHESTS.find(x => x.id === chestId); if (!c) return;
  const rows = RARITIES.map((r, i) => `<div style="display:flex; justify-content:space-between; padding:6px 10px; border-bottom:1px solid var(--border); opacity:${((c.weights10k[i] || 0) / 100) === 0 ? '0.35' : '1'};"><span style="color:${r.hex}; font-weight:700;">● ${r[lang]}</span><strong>${((c.weights10k[i] || 0) / 100).toFixed(2)}%</strong></div>`).join('') + `<div style="display:flex; justify-content:space-between; padding:6px 10px; color:${SECRET_RARITY.hex}; font-weight:800;"><span>● ${SECRET_RARITY[lang]}</span><strong>0.90%</strong></div>`;
  pushModal(`ℹ️ ${c[lang]}`, `<div style="font-size:0.74rem; color:var(--cyan); margin-bottom:8px;">Soft-Pity: ${c.softPity} • Hard-Pity: ${c.hardPity} (${rName(c.pityMinRarity)}+)</div><div style="background:#070c18; border-radius:10px; border:1px solid var(--border); margin-bottom:10px;">${rows}</div><button class="btn" style="width:100%;" onclick="popModal()">◀ ${lang === 'de' ? 'Zurück' : 'Back'}</button>`);
}
function buyShopChest(chestId) {
  if (animationLocked) return; const c = SHOP_CHESTS.find(x => x.id === chestId);
  if (!c || state.coins < c.price) return; state.coins -= c.price; setTextIfExists('coin-count', state.coins);
  openChestTapStep(c, () => save());
}
function drawPixelWheelCanvas(angleRad) {
  const cv = document.getElementById('pixel-wheel-cv'); if (!cv) return;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  const cx = 80, cy = 84, radius = 54, segs = TOP6_WHEEL_POOL.length, step = (Math.PI * 2) / segs;
  ctx.fillStyle = '#7f1d1d'; ctx.fillRect(60, 138, 40, 12); ctx.fillStyle = '#fef3c7'; ctx.fillRect(54, 148, 52, 6);
  for (let i = 0; i < segs; i++) {
    const a0 = angleRad + i * step, a1 = a0 + step, mid = (a0 + a1) / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, radius, a0, a1); ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#312e81' : '#0f172a'; ctx.fill(); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = getRarityMeta(TOP6_WHEEL_POOL[i].rarity).hex; ctx.fillRect(cx + Math.cos(mid) * 37 - 4, cy + Math.sin(mid) * 37 - 4, 8, 8);
  }
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#b45309'; ctx.fillRect(cx - 8, cy - 8, 16, 16); ctx.fillStyle = '#fde047'; ctx.fillRect(cx - 4, cy - 4, 8, 8);
  ctx.fillStyle = '#fde047'; ctx.fillRect(cx - 6, 14, 12, 16); ctx.fillRect(cx - 3, 28, 6, 8);
}
let currentWheelAngle = 0;
async function runPixelWheelSpin() {
  const spinCost = typeof WHEEL_SPIN_COST === 'number' ? WHEEL_SPIN_COST : 3000;
  if (animationLocked || state.coins < spinCost) return;
  animationLocked = true; state.coins -= spinCost; setTextIfExists('coin-count', state.coins);
  const btn = document.getElementById('btn-spin-wheel'); if (btn) btn.disabled = true;
  const winIdx = rollFromWeights(TOP6_WHEEL_POOL.map(x => x.weight)), prize = TOP6_WHEEL_POOL[winIdx];
  const segAngle = (Math.PI * 2) / TOP6_WHEEL_POOL.length, desiredAngle = (-Math.PI / 2) - (winIdx * segAngle + segAngle / 2);
  const startAngle = currentWheelAngle, normDiff = ((desiredAngle - startAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), endAngle = startAngle + Math.PI * 2 * 6 + normDiff, t0 = performance.now();
  await new Promise(resolve => { function frame(now) { const p = Math.min(1, (now - t0) / 3800); currentWheelAngle = startAngle + (endAngle - startAngle) * (1 - Math.pow(1 - p, 4)); drawPixelWheelCanvas(currentWheelAngle); if (p < 1) requestAnimationFrame(frame); else resolve(); } requestAnimationFrame(frame); });
  animationLocked = false;
  const newItem = generateItem(prize.rarity);
  state.inventory.push(newItem);
  save();
  showItemsRewardModal('🎡 3000 🪙 Risiko-Spin', [newItem]);
}

/* INVENTAR */
function openInventoryModal(filterSlot = 'all') {
  const lang = getLang(), rankOf = (rId) => (rId === 99 ? 13 : rId);
  const list = filterSlot === 'all' ? state.inventory : state.inventory.filter(i => i.slot === filterSlot);
  const sorted = [...list].sort((a, b) => rankOf(b.rarity) - rankOf(a.rarity));
  const slots = ['all', 'helm', 'chest', 'legs', 'boots', 'weapon', 'accessory'];
  const topControls = `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;"><div style="display:flex; gap:6px; overflow-x:auto; flex:1;">${slots.map(s => `<button class="btn btn-sm ${filterSlot === s ? '' : 'btn-ghost'}" onclick="openInventoryModal('${s}')">${s === 'all' ? (lang === 'de' ? 'Alle' : 'All') : t('slot' + s.charAt(0).toUpperCase() + s.slice(1))}</button>`).join('')}</div><button class="btn btn-gold btn-sm" onclick="openAutoSellModal()">🪙 Auto-Sell</button></div>`;
  const grid = sorted.length === 0 ? `<div style="text-align:center; color:var(--muted); padding:20px; font-size:0.84rem;">${lang === 'de' ? 'Keine Items vorhanden.' : 'No items here.'}</div>` : `<div class="inv-grid">` + sorted.map(it => `<div class="sq-item ${getRarityMeta(it.rarity).cls}" onclick="openItemDetailModal('${escapeHtml(it.uid)}')">${it.favorite ? `<span class="sq-fav-tag">★</span>` : ''}${state.equipped[it.slot] === it.uid ? `<span class="sq-eq-tag">EQ</span>` : ''}<canvas id="sq-cv-${escapeHtml(it.uid)}" width="96" height="96" style="width:48px; height:48px;"></canvas><span class="sq-type-tag">${escapeHtml(it.type)}</span></div>`).join('') + `</div>`;
  const drawInvCanvases = () => sorted.forEach(it => drawItemPixelArt('sq-cv-' + it.uid, it));
  const body = topControls + grid;
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('invBtn')) replaceTopModal(t('invBtn'), body, drawInvCanvases);
  else pushModal(t('invBtn'), body, drawInvCanvases);
}

function toggleItemFavorite(uid) {
  const it = state.inventory.find(i => i.uid === uid);
  if (!it) return;
  it.favorite = !it.favorite;
  save();
  openItemDetailModal(uid);
}

function openItemDetailModal(uid) {
  const lang = getLang(), it = state.inventory.find(i => i.uid === uid); if (!it) return;
  const rar = getRarityMeta(it.rarity), isEq = state.equipped[it.slot] === uid, isFav = Boolean(it.favorite);
  const setInfo = it.bossSetFloor && BOSS_ARMOR_SETS[it.bossSetFloor] ? `<div style="margin-top:6px; color:#e9d5ff; font-size:0.74rem;">👑 ${escapeHtml(BOSS_ARMOR_SETS[it.bossSetFloor][lang])} (4/4 Bonus aktiv)</div>` : '';
  const elemInfo = it.elementKey && ELEMENTS[it.elementKey] ? `<div style="margin-top:4px; color:${ELEMENTS[it.elementKey].color}; font-size:0.76rem; font-weight:800;">✨ ${escapeHtml(ELEMENTS[it.elementKey][lang])} • Second-Hit ${it.catalystPct}%</div>` : '';
  const body = `<div style="text-align:center; margin-bottom:12px;"><canvas id="det-cv-${escapeHtml(it.uid)}" width="112" height="112" style="width:84px; height:84px; background:#070c18; border:2px solid ${rar.hex}; border-radius:14px; padding:6px;"></canvas><div style="font-size:1.05rem; font-weight:900; color:${rar.hex}; margin-top:8px;">${escapeHtml(tplName(it))}</div><div style="font-size:0.78rem; color:var(--muted);">${escapeHtml(rName(it.rarity))} • ${escapeHtml(it.type)} (${it.slot})</div>${setInfo}${elemInfo}<button class="btn btn-sm ${isFav ? 'btn-gold' : 'btn-ghost'}" style="margin-top:8px;" onclick="toggleItemFavorite('${escapeHtml(it.uid)}')">${isFav ? (lang === 'de' ? '★ Favorisiert (Sell-All geschützt)' : '★ Favorited (Protected)') : (lang === 'de' ? '☆ Favorisieren' : '☆ Favorite')}</button></div><div style="background:#070c18; border:1px solid var(--border); border-radius:12px; padding:10px; margin-bottom:12px; font-size:0.84rem;"><div>⚔️ Strength: <strong style="color:${it.str >= 0 ? '#4ade80' : '#f87171'};">${it.str >= 0 ? '+' + it.str : it.str}</strong></div><div style="margin-top:4px;">💨 Agility: <strong style="color:${it.agi >= 0 ? '#4ade80' : '#f87171'};">${it.agi >= 0 ? '+' + it.agi : it.agi}</strong></div>${it.enemyDodgeReducePct ? `<div style="margin-top:4px; color:#c084fc;">🎯 Gegner-Ausweichen: <strong>-${it.enemyDodgeReducePct}%</strong></div>` : ''}</div><div style="display:flex; gap:8px;"><button class="btn" style="flex:1;" onclick="equipFromDetail('${escapeHtml(it.uid)}')">${isEq ? (lang === 'de' ? 'Ablegen' : 'Unequip') : (lang === 'de' ? 'Ausrüsten' : 'Equip')}</button>${!isEq && !isFav ? `<button class="btn btn-gold" onclick="sellFromDetail('${escapeHtml(it.uid)}')">🪙 ${lang === 'de' ? 'Verkaufen' : 'Sell'} (+${it.sellPrice})</button>` : ''}</div>`;
  const drawDet = () => drawItemPixelArt('det-cv-' + it.uid, it);
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === (lang === 'de' ? 'Item-Details' : 'Item Details')) replaceTopModal(lang === 'de' ? 'Item-Details' : 'Item Details', body, drawDet);
  else pushModal(lang === 'de' ? 'Item-Details' : 'Item Details', body, drawDet);
}
function equipFromDetail(uid) { const it = state.inventory.find(i => i.uid === uid); if (!it) return; state.equipped[it.slot] = state.equipped[it.slot] === uid ? null : uid; save(); popModal(); openInventoryModal('all'); }
function sellFromDetail(uid) { const idx = state.inventory.findIndex(i => i.uid === uid); if (idx === -1 || state.equipped[state.inventory[idx].slot] === uid || state.inventory[idx].favorite) return; state.coins += state.inventory[idx].sellPrice; state.inventory.splice(idx, 1); save(); popModal(); openInventoryModal('all'); }

/* ==========================================================================
   6. AUSSEHEN, EINSTELLUNGEN (MIT GOD-MODE TOGGLE), 3 SLOTS & BACKUP
   ========================================================================== */
function openAppearanceModal() {
  const lang = getLang();
  const hairs = [{ label: 'Braun', hex: '#92400e' }, { label: 'Schwarz', hex: '#0f172a' }, { label: 'Silber', hex: '#e2e8f0' }, { label: 'Rot', hex: '#dc2626' }, { label: 'Violett', hex: '#9333ea' }];
  const outfits = [{ label: 'Schatten-Blau', hex: '#1e293b' }, { label: 'Karmesin', hex: '#7f1d1d' }, { label: 'Smaragd', hex: '#14532d' }, { label: 'Königs-Lila', hex: '#4c1d95' }];
  const trims = [{ label: 'Cyan', hex: '#38bdf8' }, { label: 'Gold', hex: '#fbbf24' }, { label: 'Pink', hex: '#ec4899' }, { label: 'Grün', hex: '#22c55e' }];
  pushModal(t('appearanceTitle'), `<label>${lang === 'de' ? 'Haarfarbe' : 'Hair Color'}</label><select id="app-hair">${hairs.map(h => `<option value="${h.hex}" ${state.appearance.hair === h.hex ? 'selected' : ''}>${h.label}</option>`).join('')}</select><label>${lang === 'de' ? 'Kleidungsfarbe' : 'Outfit Color'}</label><select id="app-outfit">${outfits.map(o => `<option value="${o.hex}" ${state.appearance.outfit === o.hex ? 'selected' : ''}>${o.label}</option>`).join('')}</select><label>${lang === 'de' ? 'Akzent / Klinge' : 'Accent / Blade'}</label><select id="app-trim">${trims.map(tr => `<option value="${tr.hex}" ${state.appearance.trim === tr.hex ? 'selected' : ''}>${tr.label}</option>`).join('')}</select><button class="btn" style="width:100%;" onclick="saveAppearance()">💾 ${lang === 'de' ? 'Speichern' : 'Save'}</button>`);
}
function saveAppearance() {
  state.appearance.hair = document.getElementById('app-hair')?.value || state.appearance.hair;
  state.appearance.outfit = document.getElementById('app-outfit')?.value || state.appearance.outfit;
  state.appearance.trim = document.getElementById('app-trim')?.value || state.appearance.trim;
  save(); popModal();
}
function openSettingsModal() {
  const lang = getLang(), backupJson = JSON.stringify(state);
  const slotCards = [1, 2, 3].map(num => {
    const raw = num === activeSlot ? JSON.stringify(state) : safeGetStorage(SLOT_KEYS[num - 1]);
    let summary = lang === 'de' ? 'Leer (Neuer Spielstand)' : 'Empty (New Save)';
    if (raw) { const parsed = safeParseJson(raw); if (parsed) summary = `Lv.${parsed.level || 1} • ${parsed.coins ?? 0} 🪙 • Ebene ${parsed.maxDungeon || 1}`; }
    return `<button class="slot-card-btn ${num === activeSlot ? 'active-slot' : ''}" onclick="switchSaveSlot(${num})"><div><div style="font-weight:900; color:${num === activeSlot ? 'var(--gold)' : 'var(--cyan)'};">Slot ${num} ${num === activeSlot ? '• AKTIV' : ''}</div><div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(summary)}</div></div><span style="font-size:0.78rem; font-weight:800;">${num === activeSlot ? '✓' : (lang === 'de' ? 'Laden' : 'Load')}</span></button>`;
  }).join('');

  const godToggleHTML = `
    <div class="god-toggle-card">
      <div>
        <div style="font-weight:900; color:#fae8ff; font-size:0.88rem;">⚡ God-Mode</div>
        <div style="font-size:0.72rem; color:#d8b4fe; line-height:1.35;">
          ${lang === 'de'
            ? 'Max Geheimnis-Ausrüstung, alle Items in Geheimnis, 1.000.000 🪙 & alle 150 Dungeon-Ebenen. Beim Ausschalten wird dein vorheriger Spielstand wiederhergestellt.'
            : 'Max Secret gear, all Secret items, 1,000,000 🪙 & all 150 floors. Turning off restores your previous save.'}
        </div>
      </div>
      <label class="god-switch" aria-label="God-Mode Toggle">
        <input type="checkbox" id="cfg-god-mode" ${state.godMode ? 'checked' : ''} onchange="toggleGodMode(this.checked)" />
        <span class="god-slider"></span>
      </label>
    </div>
  `;

  const body = `<label>${t('langLabel')}</label><select id="cfg-lang" onchange="changeLang(this.value)"><option value="de" ${state.lang === 'de' ? 'selected' : ''}>Deutsch (Standard)</option><option value="en" ${state.lang === 'en' ? 'selected' : ''}>English</option></select>${godToggleHTML}<div style="background:#070c18; border:1px solid var(--border); border-radius:12px; padding:12px; margin-top:10px;"><div style="font-weight:800; color:var(--gold); margin-bottom:8px;">🗂️ ${lang === 'de' ? 'Spielstände (3 Slots)' : 'Save Slots (3)'}</div>${slotCards}</div><div style="background:#070c18; border:1px solid var(--border); border-radius:12px; padding:12px; margin-top:10px;"><div style="font-weight:800; color:var(--cyan); margin-bottom:6px;">💾 Backup (Export / Import)</div><textarea id="save-backup-box" rows="3" style="font-size:0.72rem;">${escapeHtml(backupJson)}</textarea><div style="display:flex; gap:8px;"><button class="btn btn-sm" style="flex:1;" onclick="copyBackupSave()">📋 Kopieren</button><button class="btn btn-green btn-sm" style="flex:1;" onclick="importBackupSave()">📥 Laden</button></div></div><div style="background:rgba(239,68,68,0.08); border:1px solid rgba(239,68,68,0.4); border-radius:12px; padding:12px; margin-top:10px;"><div style="font-weight:800; color:#fca5a5; margin-bottom:4px;">${t('resetTitle')}</div><div style="font-size:0.76rem; color:var(--muted); margin-bottom:10px;">${t('resetDesc')}</div><button class="btn btn-red" style="width:100%;" onclick="resetProgressKeepHabits()">${t('resetBtn')}</button></div>`;
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent === t('settingsTitle')) replaceTopModal(t('settingsTitle'), body);
  else pushModal(t('settingsTitle'), body);
}
function copyBackupSave() { const box = document.getElementById('save-backup-box'); if (!box) return; box.select(); navigator.clipboard?.writeText(box.value).catch(() => {}); }
function importBackupSave() { const box = document.getElementById('save-backup-box'); if (!box) return; const parsed = safeParseJson(box.value); if (!parsed) return; state = hydrateState(parsed); save(); popModal(); }
function changeLang(newLang) { state.lang = newLang === 'en' ? 'en' : 'de'; save(); }
function resetProgressKeepHabits() {
  const savedHabits = state.habits.map(h => normalizeHabit({ ...h, cooldownUntil: 0 }));
  const keptLang = state.lang, keptApp = { ...state.appearance };
  state = defaultState(); state.lang = keptLang; state.appearance = keptApp; state.habits = savedHabits;
  save(); popModal();
}

/* ==========================================================================
   7. ANTIKES BESTIARIUM (OHNE FAHRPLAN, MIT AUFKLAPPBAREN BOSS-DROPS),
      DUNGEONS (150) & KAMPF (CHAR LINKS / GEGNER RECHTS)
   ========================================================================== */
let bestiaryPageIdx = 0;
let bestiaryDropsOpen = false;
function getWorldForFloor(floor) { return DUNGEON_WORLDS.find(w => floor >= w.min && floor <= w.max) || DUNGEON_WORLDS[0]; }

function toggleBestiaryDrops() {
  const w = DUNGEON_WORLDS[bestiaryPageIdx];
  const bossKnown = Boolean(w && (hasDefeatedBossFloor(w.max) || state.godMode));
  if (!bossKnown) return;
  bestiaryDropsOpen = !bestiaryDropsOpen;
  openBestiaryModal(bestiaryPageIdx);
}

function buildBossDropListHTML(world, lang) {
  const setDef = BOSS_ARMOR_SETS[world.max];
  const elem = ELEMENTS[world.element] || ELEMENTS.frost;
  const catName = `${elem[lang].split(' ')[0]} Catalyst`;
  const perPartPct = ((world.armorDropPct || 25) / 4).toFixed(1);
  const catPct = (world.catalystDropPct || 14).toFixed(1);
  const slotOrder = [
    { key: 'helm', label: t('slotHelm') },
    { key: 'chest', label: t('slotChest') },
    { key: 'legs', label: t('slotLegs') },
    { key: 'boots', label: t('slotBoots') }
  ];
  const partRows = setDef
    ? slotOrder.map(s => {
        const partTuple = setDef.parts[s.key] || [s.label, s.label, 'armor'];
        const partName = lang === 'en' ? partTuple[1] : partTuple[0];
        return `<div class="bestiary-drop-row"><span>🛡️ <b>${escapeHtml(s.label)}</b>: ${escapeHtml(partName)}</span><span style="color:#fde68a; font-weight:800;">${perPartPct}%</span></div>`;
      }).join('')
    : '';
  return `
    <div class="bestiary-drops-panel">
      <div style="font-size:0.7rem; font-weight:900; color:var(--gold); margin-bottom:6px;">
        🎁 ${lang === 'de' ? `Boss-Drop-Liste (${setDef ? escapeHtml(setDef[lang]) : 'Set'} • Gesamt ${world.armorDropPct}%)` : `Boss Drop Table (${setDef ? escapeHtml(setDef[lang]) : 'Set'} • Total ${world.armorDropPct}%)`}
      </div>
      ${partRows}
      <div class="bestiary-drop-row" style="border:1px solid ${elem.color}66;">
        <span style="color:${elem.color}; font-weight:800;">🔮 ${escapeHtml(catName)} (Second-Hit ${elem.secondHitPct}%)</span>
        <span style="color:${elem.color}; font-weight:900;">${catPct}%</span>
      </div>
    </div>
  `;
}

function openBestiaryModal(pageIdx = null) {
  const lang = getLang();
  if (pageIdx !== null) {
    if (pageIdx !== bestiaryPageIdx) bestiaryDropsOpen = false;
    bestiaryPageIdx = Math.max(0, Math.min(DUNGEON_WORLDS.length - 1, pageIdx));
  } else {
    bestiaryPageIdx = Math.max(0, DUNGEON_WORLDS.indexOf(getWorldForFloor(state.selectedDungeon)));
    bestiaryDropsOpen = false;
  }
  const w = DUNGEON_WORLDS[bestiaryPageIdx], elem = ELEMENTS[w.element] || ELEMENTS.frost, weakColor = w.weakBonusPct >= 50 ? '#e879f9' : '#4ade80';
  const bossKnown = hasDefeatedBossFloor(w.max) || state.godMode;
  const bossLabel = bossKnown ? (w.boss[lang] || w.boss.de) : '???';
  const dropsAccordionHTML = bossKnown && bestiaryDropsOpen ? buildBossDropListHTML(w, lang) : '';

  const mobRows = w.mobs.map((m, idx) => `<div class="bestiary-mob-row"><canvas id="best-mob-${idx}" width="80" height="80" class="bestiary-mob-thumb"></canvas><div style="font-size:0.8rem; font-weight:700;">${escapeHtml(m[lang] || m.de)}</div></div>`).join('')
    + `<div class="bestiary-boss-accordion">
        <button type="button" class="bestiary-boss-trigger ${bossKnown ? '' : 'locked'}" onclick="toggleBestiaryDrops()" ${bossKnown ? '' : 'disabled'}>
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            <canvas id="best-boss-cv" width="96" height="96" class="bestiary-mob-thumb ${bossKnown ? '' : 'boss-silhouette-lock'}"></canvas>
            <div style="min-width:0;">
              <div style="font-size:0.82rem; font-weight:900; color:#fca5a5;">👑 Boss: ${escapeHtml(bossLabel)}</div>
              <div style="font-size:0.68rem; color:#d6c39c;">${bossKnown ? (lang === 'de' ? 'Tippen für Boss-Drops (4 Rüstungsteile + Catalyst)' : 'Tap for Boss Drops (4 Armor Parts + Catalyst)') : (lang === 'de' ? 'Noch nicht besiegt — Drops gesperrt' : 'Not defeated yet — Drops locked')}</div>
            </div>
          </div>
          <span class="bestiary-arrow ${bossKnown && bestiaryDropsOpen ? 'open' : ''}">${bossKnown ? '▸' : '🔒'}</span>
        </button>
        ${dropsAccordionHTML}
      </div>`;

  const body = `<div class="bestiary-page"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><span class="bestiary-badge" style="color:${w.color}; border-color:${w.color};">${lang === 'de' ? 'Seite' : 'Page'} ${bestiaryPageIdx + 1} / ${DUNGEON_WORLDS.length}</span><span style="font-size:0.74rem; color:#fde68a; font-weight:800;">${lang === 'de' ? 'Ebene' : 'Floor'} ${w.min}–${w.max}</span></div><div style="font-size:1.12rem; font-weight:900; color:${w.color}; margin-bottom:10px;">${escapeHtml(w[lang] || w.de)}</div><div style="margin-bottom:10px;"><div style="font-size:0.7rem; color:#d6c39c; font-weight:800; margin-bottom:5px;">👾 ${lang === 'de' ? 'GEGNER & BOSS' : 'ENEMIES & BOSS'}</div>${mobRows}</div><div style="background:rgba(10,7,4,0.52); border:1px solid rgba(217,119,6,0.35); border-radius:10px; padding:9px; margin-bottom:8px;"><div style="font-size:0.7rem; color:#d6c39c; font-weight:800; margin-bottom:3px;">📜 ${lang === 'de' ? 'BIOM-DROP-TABELLE & ELEMENT' : 'BIOME DROP TABLE & ELEMENT'}</div><div style="font-size:0.78rem; color:${elem.color}; font-weight:800;">✨ ${escapeHtml(elem[lang])} (Second-Hit ${elem.secondHitPct}%)</div><div style="font-size:0.74rem; color:#f5ebd6; margin-top:2px;">🛡️ Rüstung: <b>${w.armorDropPct}%</b> • 🔮 Catalyst: <b>${w.catalystDropPct}%</b></div></div><div style="background:rgba(10,7,4,0.52); border:1px solid ${weakColor}; border-radius:10px; padding:9px;"><div style="font-size:0.7rem; color:#d6c39c; font-weight:800; margin-bottom:2px;">⚔️ ${lang === 'de' ? 'SCHWÄCHE' : 'WEAKNESS'}</div><div style="font-size:0.86rem; font-weight:900; color:${weakColor};">${escapeHtml(w.weakName[lang] || w.weakName.de)} (+${w.weakBonusPct}% DMG)</div></div></div><div class="bestiary-nav-row"><button class="btn btn-ghost btn-sm" ${bestiaryPageIdx === 0 ? 'disabled' : ''} onclick="openBestiaryModal(${bestiaryPageIdx - 1})">◀ ${lang === 'de' ? 'Zurück' : 'Prev'}</button><span style="font-size:0.74rem; color:var(--muted); font-weight:800;">${bestiaryPageIdx + 1} / ${DUNGEON_WORLDS.length}</span><button class="btn btn-ghost btn-sm" ${bestiaryPageIdx === DUNGEON_WORLDS.length - 1 ? 'disabled' : ''} onclick="openBestiaryModal(${bestiaryPageIdx + 1})">${lang === 'de' ? 'Weiter' : 'Next'} ▶</button></div>`;
  const drawBestiaryThumbs = () => { w.mobs.forEach((m, idx) => drawEnemyPixelArt('best-mob-' + idx, w, m.kind)); drawEnemyPixelArt('best-boss-cv', w, 'boss', !bossKnown); };
  if (modalStack.length > 0 && document.getElementById('modal-title')?.textContent.includes(t('bestiaryBtn'))) replaceTopModal(`📕 ${t('bestiaryBtn')} (${DUNGEON_WORLDS.length})`, body, drawBestiaryThumbs);
  else pushModal(`📕 ${t('bestiaryBtn')} (${DUNGEON_WORLDS.length})`, body, drawBestiaryThumbs);
}

function getEncounterList(floor) {
  const lang = getLang(), world = getWorldForFloor(floor), unit = ((floor - 1) % 10) + 1;
  let scale = floor <= 35 ? Math.pow(1.072, floor - 1) : Math.pow(1.072, 34) * Math.pow(1.046, floor - 35);
  if (floor > 100) scale *= Math.pow(1.042, floor - 100);
  const isNineWave = unit === 9, count = unit === 10 ? 1 : (isNineWave ? 3 : (unit >= 4 ? 2 : 1));
  const nineHpMult = isNineWave ? 0.62 : 1.0, nineAtkMult = isNineWave ? 0.65 : 1.0, enemies = [];
  for (let i = 0; i < count; i++) {
    if (unit === 10) {
      const bossMult = floor === 150 ? 1.25 : 1.0, maxHp = Math.round(165 * scale * bossMult);
      enemies.push({ name: world.boss[lang] || world.boss.de, kind: 'boss', maxHp, hp: maxHp, atk: Math.round(17.5 * scale * bossMult), coinDrop: Math.round(50 + Math.min(95, floor * 0.5)), xpDrop: Math.round(105 * scale) });
    } else {
      const mob = world.mobs[(floor + i) % world.mobs.length], maxHp = Math.round(78 * scale * nineHpMult);
      enemies.push({ name: `${mob[lang] || mob.de} #${i + 1}`, kind: mob.kind, maxHp, hp: maxHp, atk: Math.round(11.5 * scale * nineAtkMult), coinDrop: Math.min(85, Math.max(14, Math.round(14 + floor * 0.45))), xpDrop: Math.round(44 * scale) });
    }
  }
  return { world, unit, isBoss: unit === 10, enemies };
}

function renderDungeonPath() {
  const lang = getLang(), pathEl = document.getElementById('dungeon-path');
  const maxAllowed = state.godMode ? MAX_FLOOR : Math.max(1, Math.min(MAX_FLOOR, Number(state.maxDungeon) || 1));
  if (state.selectedDungeon > maxAllowed) state.selectedDungeon = maxAllowed;
  setTextIfExists('dungeon-progress-txt', `${lang === 'de' ? 'Frei' : 'Unlocked'}: ${maxAllowed}/${MAX_FLOOR}`);
  if (!pathEl) return;
  let html = '';
  for (let f = 1; f <= MAX_FLOOR; f++) {
    const w = getWorldForFloor(f), isBoss = f % 10 === 0, unlocked = f <= maxAllowed, cleared = f < state.maxDungeon, isCur = f === state.selectedDungeon;
    html += `<div class="path-node-row"><div class="path-node ${unlocked ? 'unlocked' : 'locked'} ${cleared ? 'cleared' : ''} ${isCur ? 'current' : ''} ${isBoss ? 'boss-node' : ''}" onclick="selectFloor(${f})"><div style="font-size:1.1rem;">${!unlocked ? '🔒' : (cleared ? '✅' : (isBoss ? '👑' : '⚔️'))}</div><div><div style="font-weight:900; font-size:0.84rem; color:${isBoss ? '#fca5a5' : '#fff'};">${lang === 'de' ? 'Ebene' : 'Floor'} ${f} ${isBoss ? 'BOSS' : ''}</div><div style="font-size:0.66rem; color:${w.color};">${w[lang]}</div></div></div></div>`;
  }
  pathEl.innerHTML = html;
  renderSelectedFloorSummary();
}
function selectFloor(f) {
  const maxAllowed = state.godMode ? MAX_FLOOR : Math.max(1, Math.min(MAX_FLOOR, Number(state.maxDungeon) || 1));
  if (f > maxAllowed) return;
  battleState.busy = false;
  battleState.bossIntroCharging = false;
  state.selectedDungeon = f;
  state.lastBattleOutcome = null;
  renderDungeonPath();
}

function renderSelectedFloorSummary() {
  const lang = getLang(), enc = getEncounterList(state.selectedDungeon), firstE = enc.enemies[0], bossSet = BOSS_ARMOR_SETS[state.selectedDungeon], elem = ELEMENTS[enc.world.element] || ELEMENTS.frost;
  const bossMasked = enc.isBoss && !hasDefeatedBossFloor(state.selectedDungeon) && !state.godMode;
  const shownName = bossMasked ? '???' : firstE.name;
  setTextIfExists('sel-floor-title', `${lang === 'de' ? 'Ebene' : 'Floor'} ${state.selectedDungeon} • ${enc.world[lang]}`);
  setTextIfExists('sel-floor-count', `${lang === 'de' ? 'Gegner' : 'Enemies'}: ${enc.enemies.length}`);
  setTextIfExists('sel-floor-info', `${shownName} • ❤️ ${firstE.maxHp} • ⚔️ ${firstE.atk} • ${elem[lang]} (15–30% Second-Hit) • Schwäche: ${enc.world.weakName[lang]} (+${enc.world.weakBonusPct}%)${enc.isBoss && bossSet ? ` • 👑 ${bossSet[lang]} (${enc.world.armorDropPct}%) + Catalyst (${enc.world.catalystDropPct}%)` : ''}`);
  const postBox = document.getElementById('post-battle-choice');
  if (!postBox) return;
  if (state.lastBattleOutcome && state.lastBattleOutcome.floor === state.selectedDungeon) {
    postBox.style.display = 'block';
    if (state.lastBattleOutcome.won && state.selectedDungeon < MAX_FLOOR) postBox.innerHTML = `<button class="btn btn-green" style="width:100%;" onclick="advanceToNextFloor()">➡️ ${lang === 'de' ? `Weiter / Advance (Ebene ${state.selectedDungeon + 1})` : `Continue / Advance (Floor ${state.selectedDungeon + 1})`}</button>`;
    else if (!state.lastBattleOutcome.won) postBox.innerHTML = `<button class="btn btn-ghost" style="width:100%;" onclick="retreatFromFloor()">↩️ ${lang === 'de' ? 'Rückzug' : 'Retreat'}</button>`;
    else postBox.style.display = 'none';
  } else postBox.style.display = 'none';
  const openBtn = document.getElementById('btn-open-battle');
  if (openBtn) openBtn.disabled = false;
}
function advanceToNextFloor() {
  battleState.busy = false;
  battleState.bossIntroCharging = false;
  animationLocked = false;
  if (state.selectedDungeon < MAX_FLOOR) {
    const nextFloor = state.selectedDungeon + 1;
    if (!state.godMode && nextFloor > state.maxDungeon) state.maxDungeon = nextFloor;
    state.selectedDungeon = nextFloor;
    state.lastBattleOutcome = null;
    save();
  }
}
function retreatFromFloor() {
  battleState.busy = false;
  battleState.bossIntroCharging = false;
  animationLocked = false;
  state.lastBattleOutcome = null;
  if (state.selectedDungeon > 1 && state.selectedDungeon === state.maxDungeon) {
    state.selectedDungeon = state.selectedDungeon - 1;
  }
  save();
}

let battleState = { active: false, busy: false, bossIntroCharging: false, bossRevealed: true, floor: 1, world: null, isBoss: false, enemies: [], waveIdx: 0, playerHp: 100, playerMaxHp: 100 };
let bossIdleRafId = null;

function stopBossIdleLoop() {
  if (bossIdleRafId !== null) { cancelAnimationFrame(bossIdleRafId); bossIdleRafId = null; }
}

function startBossIdleLoop(world, kind, silhouette = false) {
  stopBossIdleLoop();
  const t0 = performance.now();
  const tick = (now) => {
    if (!battleState.active) { stopBossIdleLoop(); return; }
    const cv = document.getElementById('mw-enemy-cv');
    if (cv) drawEnemyPixelArt('mw-enemy-cv', world, kind, silhouette, (now - t0) / 1000);
    bossIdleRafId = requestAnimationFrame(tick);
  };
  bossIdleRafId = requestAnimationFrame(tick);
}

function openBattleWindow() {
  const lang = getLang();
  if (battleState.busy && battleState.active) return;
  battleState.busy = false;
  const stats = computeStats(), enc = getEncounterList(state.selectedDungeon);
  const bossNeedsCharge = enc.isBoss && !hasDefeatedBossFloor(state.selectedDungeon) && !state.godMode;
  battleState = {
    active: true, busy: bossNeedsCharge, bossIntroCharging: bossNeedsCharge, bossRevealed: !bossNeedsCharge,
    floor: state.selectedDungeon, world: enc.world, isBoss: enc.isBoss, enemies: enc.enemies,
    waveIdx: 0, playerHp: stats.hp, playerMaxHp: stats.hp
  };
  activeBattleWindow = true;
  renderBattleArenaModal(bossNeedsCharge);
}

function renderBattleArenaModal(withBossCharge = false) {
  const lang = getLang(), stats = computeStats(), firstEnemy = battleState.enemies[0];
  const bossBannerHTML = battleState.isBoss ? `
    <div class="boss-inline-banner" id="boss-inline-banner">
      <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.74rem; font-weight:900; color:#fca5a5;">
        <span id="boss-charge-status">${withBossCharge ? (lang === 'de' ? '⚡ SPRINT-LADUNG • ???' : '⚡ SPRINT CHARGE • ???') : `👑 ${escapeHtml(firstEnemy.name)}`}</span>
        <span id="boss-charge-pct">${withBossCharge ? '0%' : '100%'}</span>
      </div>
      <div class="boss-sprint-track"><div class="boss-sprint-fill" id="boss-sprint-fill" style="width:${withBossCharge ? '0%' : '100%'};"></div></div>
      <div class="boss-hp-charge-track"><div class="boss-hp-charge-fill" id="boss-hp-charge-fill" style="width:${withBossCharge ? '0%' : '100%'};"></div></div>
    </div>
  ` : '';

  const enemyHpBarHTML = battleState.isBoss
    ? ''
    : `<div class="hp-bar-stack"><div class="hp-trail" id="mw-enemy-trail" style="width:100%;"></div><div class="hp-current enemy" id="mw-enemy-hp-bar" style="width:100%;"></div></div>`;

  pushModal(`${lang === 'de' ? 'Ebene' : 'Floor'} ${battleState.floor} • ${battleState.world[lang]}`, `
    <div class="battle-stage-box" id="arena-camera-box">
      ${bossBannerHTML}
      <div class="battle-hud-row">
        <span class="battle-stats-hud">⚔️ ${stats.str} | 🛡️ ${stats.resistPct}% | 💨 ${stats.dodgePct}%</span>
        <span class="battle-wave-hud" id="mw-wave-txt">1 / ${battleState.enemies.length}</span>
      </div>
      <div class="fighters-stage">
        <div class="fighter-unit" id="unit-player">
          <div class="sprite-frame" id="frame-player"><canvas id="mw-player-cv" width="128" height="160" class="idle-bob" style="width:94px; height:124px;"></canvas></div>
          <div style="font-weight:800; font-size:0.8rem; color:var(--cyan);">${t('you')} (Lv.${state.level})</div>
          <div class="hp-bar-stack"><div class="hp-trail" id="mw-player-trail" style="width:100%;"></div><div class="hp-current" id="mw-player-hp-bar" style="width:100%;"></div></div>
          <div class="hp-text" id="mw-player-hp-txt"></div>
        </div>
        <div style="font-weight:900; color:var(--cyan); align-self:center;">VS</div>
        <div class="fighter-unit" id="unit-enemy">
          <div class="sprite-frame" id="frame-enemy"><canvas id="mw-enemy-cv" width="112" height="112" class="idle-bob ${withBossCharge ? 'boss-silhouette-lock' : ''}" style="width:104px; height:104px;"></canvas></div>
          <div id="mw-enemy-name" style="font-weight:800; font-size:0.8rem; color:#fca5a5;"></div>
          ${enemyHpBarHTML}
          <div class="hp-text" id="mw-enemy-hp-txt"></div>
        </div>
      </div>
      <button class="btn btn-red" style="width:100%;" id="mw-btn-strike" ${battleState.busy ? 'disabled' : ''} onclick="mwExecuteExchangeRound()">⚔️ ${lang === 'de' ? 'Schlagabtausch ausführen' : 'Execute Exchange'}</button>
      <div class="battle-log" id="mw-battle-log"></div>
    </div>
  `, () => {
    drawHeroPixelArt('mw-player-cv');
    updatePlayerHPVisuals();
    mwSetupWave(0, withBossCharge);
    if (withBossCharge) runInlineBossCharge(battleState.enemies[0]);
  });
}

function runInlineBossCharge(bossEnemy) {
  const lang = getLang();
  const durationMs = 2400;
  const t0 = performance.now();
  const sprintFill = document.getElementById('boss-sprint-fill');
  const hpChargeFill = document.getElementById('boss-hp-charge-fill');
  const pctEl = document.getElementById('boss-charge-pct');
  const statusEl = document.getElementById('boss-charge-status');
  const enemyTxt = document.getElementById('mw-enemy-hp-txt');
  const enemyCv = document.getElementById('mw-enemy-cv');
  const nameEl = document.getElementById('mw-enemy-name');

  const frame = (now) => {
    if (!battleState.active) return;
    const rawT = Math.min(1, (now - t0) / durationMs);
    const sprintT = Math.min(1, rawT * 1.14);
    const hpT = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
    const pct = Math.round(hpT * 100);

    if (sprintFill) sprintFill.style.width = `${(sprintT * 100).toFixed(1)}%`;
    if (hpChargeFill) hpChargeFill.style.width = `${pct}%`;
    if (enemyTxt) enemyTxt.textContent = `${Math.round(bossEnemy.maxHp * hpT)} / ${bossEnemy.maxHp} HP`;
    if (pctEl) pctEl.textContent = `${pct}%`;

    if (rawT < 1) {
      requestAnimationFrame(frame);
    } else {
      battleState.bossIntroCharging = false;
      battleState.bossRevealed = true;
      battleState.busy = false;
      if (enemyCv) {
        enemyCv.classList.remove('boss-silhouette-lock');
        enemyCv.classList.add('boss-revealed');
      }
      if (nameEl) nameEl.textContent = bossEnemy.name;
      if (statusEl) statusEl.textContent = `👑 ${bossEnemy.name}`;
      playHitSound(0.65);
      const btn = document.getElementById('mw-btn-strike');
      if (btn) btn.disabled = false;
      mwAppendLog(`<span style="color:var(--gold); font-weight:800;">👑 ${escapeHtml(bossEnemy.name)} ${lang === 'de' ? 'enthüllt!' : 'revealed!'}</span>`);
      startBossIdleLoop(battleState.world, bossEnemy.kind, false);
    }
  };
  requestAnimationFrame(frame);
}

function mwAppendLog(msg) { const log = document.getElementById('mw-battle-log'); if (!log) return; log.innerHTML += `<div>${msg}</div>`; log.scrollTop = log.scrollHeight; }
function mwSetupWave(idx, isMaskedBoss = false) {
  battleState.waveIdx = idx; const e = battleState.enemies[idx], unitEl = document.getElementById('unit-enemy');
  if (unitEl) { unitEl.style.opacity = '1'; unitEl.style.transform = 'translateX(45px)'; setTimeout(() => { unitEl.style.transform = 'translateX(0px)'; }, 30); }
  setTextIfExists('mw-wave-txt', `${idx + 1} / ${battleState.enemies.length}`);
  setTextIfExists('mw-enemy-name', isMaskedBoss ? '???' : e.name);
  drawEnemyPixelArt('mw-enemy-cv', battleState.world, e.kind, isMaskedBoss);
  const trail = document.getElementById('mw-enemy-trail');
  if (trail) trail.style.width = '100%';
  if (!isMaskedBoss) updateEnemyHPVisuals(e);
  if (e.kind === 'boss') startBossIdleLoop(battleState.world, e.kind, isMaskedBoss);
  else stopBossIdleLoop();
  const btn = document.getElementById('mw-btn-strike'); if (btn) btn.disabled = battleState.busy;
  mwAppendLog(`<span style="color:var(--cyan);">⚔️ ${escapeHtml(isMaskedBoss ? '???' : e.name)}</span>`);
}
function updateEnemyHPVisuals(enemy) {
  const pct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
  const chargeFill = document.getElementById('boss-hp-charge-fill');
  const pctEl = document.getElementById('boss-charge-pct');
  const bar = document.getElementById('mw-enemy-hp-bar');
  const trail = document.getElementById('mw-enemy-trail');
  if (chargeFill) chargeFill.style.width = pct + '%';
  if (pctEl) pctEl.textContent = `${Math.round(pct)}%`;
  if (bar) bar.style.width = pct + '%';
  setTextIfExists('mw-enemy-hp-txt', `${enemy.hp} / ${enemy.maxHp} HP`);
  if (trail) setTimeout(() => { trail.style.width = pct + '%'; }, 240);
}
function updatePlayerHPVisuals() { const pct = Math.max(0, Math.min(100, (battleState.playerHp / battleState.playerMaxHp) * 100)), bar = document.getElementById('mw-player-hp-bar'), trail = document.getElementById('mw-player-trail'); if (bar) bar.style.width = pct + '%'; setTextIfExists('mw-player-hp-txt', `${battleState.playerHp} / ${battleState.playerMaxHp} HP`); setTimeout(() => { if (trail) trail.style.width = pct + '%'; }, 250); }

function spawnImpactSparks(frameId, color = '#fde047') {
  const frame = document.getElementById(frameId); if (!frame) return;
  const count = 7 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span'); dot.className = 'spark-dot'; dot.style.background = color; dot.style.boxShadow = `0 0 8px ${color}`;
    const size = 4 + Math.floor(Math.random() * 4); dot.style.width = size + 'px'; dot.style.height = size + 'px'; dot.style.borderRadius = Math.random() < 0.5 ? '50%' : '1px'; dot.style.left = '50%'; dot.style.top = '45%';
    frame.appendChild(dot);
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4, dist = 26 + Math.random() * 18;
    requestAnimationFrame(() => { dot.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0.2)`; dot.style.opacity = '0'; });
    setTimeout(() => dot.remove(), 270);
  }
}
function spawnFloatingDamage(frameId, labelText, tier = 'normal', color = null) {
  const frame = document.getElementById(frameId); if (!frame) return;
  const pop = document.createElement('div'); pop.className = `floating-dmg dmg-${tier}`; if (color) pop.style.color = color; pop.textContent = labelText;
  frame.appendChild(pop); setTimeout(() => pop.remove(), 660);
}
async function runDodgeAnimation(side) {
  const lang = getLang(), unitEl = document.getElementById('unit-' + side), canvasEl = document.getElementById(side === 'player' ? 'mw-player-cv' : 'mw-enemy-cv'), dashX = side === 'player' ? -28 : 28;
  spawnFloatingDamage('frame-' + side, lang === 'de' ? 'AUSGEWICHEN!' : 'DODGED!', 'dodge');
  if (canvasEl) canvasEl.classList.add('dodge-ghost'); if (unitEl) unitEl.style.transform = `translateX(${dashX}px) translateY(-6px)`;
  await waitMs(170); if (unitEl) unitEl.style.transform = `translateX(${Math.round(dashX * 0.4)}px)`;
  await waitMs(140); if (canvasEl) canvasEl.classList.remove('dodge-ghost'); if (unitEl) unitEl.style.transform = 'translateX(0px)'; await waitMs(110);
}
function shakeCamera120ms() { const cam = document.getElementById('arena-camera-box'); if (!cam) return; ['translateX(-5px)', 'translateX(5px)', 'translateX(-4px)', 'translateX(0px)'].forEach((tr, idx) => setTimeout(() => { cam.style.transform = tr; }, idx * 30)); }
async function runFourBeatAttack(attackerSide, defenderSide, dmgAmount, tier, pitchFactor) {
  const atkEl = document.getElementById('unit-' + attackerSide), defEl = document.getElementById('unit-' + defenderSide), defCanvas = document.getElementById(defenderSide === 'enemy' ? 'mw-enemy-cv' : 'mw-player-cv'), dirSign = attackerSide === 'player' ? 1 : -1;
  if (atkEl) atkEl.style.transform = `translateX(${-dirSign * 14}px)`; await waitMs(120);
  if (atkEl) atkEl.style.transform = `translateX(${dirSign * 28}px)`; await waitMs(100);
  if (defCanvas) defCanvas.classList.add('hit-flash-white');
  spawnImpactSparks('frame-' + defenderSide); spawnFloatingDamage('frame-' + defenderSide, `-${dmgAmount}`, tier); playHitSound(pitchFactor); shakeCamera120ms();
  await waitMs(75); if (defCanvas) defCanvas.classList.remove('hit-flash-white');
  if (atkEl) atkEl.style.transform = 'translateX(0px)'; if (defEl) defEl.style.transform = `translateX(${dirSign * 9}px)`; await waitMs(90);
  if (defEl) defEl.style.transform = 'translateX(0px)'; await waitMs(90);
}
async function animateKnockoutSlideOff(side = 'enemy') { const unitEl = document.getElementById('unit-' + side); if (!unitEl) return; for (let i = 0; i < 3; i++) { unitEl.style.opacity = '0.15'; await waitMs(80); unitEl.style.opacity = '1'; await waitMs(80); } unitEl.style.transform = 'translateY(80px)'; unitEl.style.opacity = '0'; await waitMs(220); }

async function mwExecuteExchangeRound() {
  const lang = getLang(); if (battleState.busy || !battleState.active || battleState.bossIntroCharging) return;
  battleState.busy = true; const btn = document.getElementById('mw-btn-strike'); if (btn) btn.disabled = true;
  try {
    const stats = computeStats(), enemy = battleState.enemies[battleState.waveIdx];
    const eqWeapon = state.inventory.find(i => i.uid === state.equipped.weapon), eqAcc = state.inventory.find(i => i.uid === state.equipped.accessory);
    const dodgePenalty = (eqWeapon && (eqWeapon.enemyDodgeReducePct || eqWeapon.art === 'assassinsdagger')) ? 0.04 : 0;
    const enemyDodgeChance = Math.max(0, Math.min(0.12, 0.03 + battleState.floor * 0.0005) - dodgePenalty);
    if (Math.random() < enemyDodgeChance) { await runDodgeAnimation('enemy'); mwAppendLog(`💨 ${escapeHtml(enemy.name)} ${lang === 'de' ? 'weicht aus!' : 'dodges!'}`); }
    else {
      const variance = 0.9 + Math.random() * 0.2, isWeaknessHit = eqWeapon && battleState.world && eqWeapon.art === battleState.world.weakArt;
      const godMult = state.godMode ? 12 : 1;
      const playerDmg = Math.max(1, Math.round(stats.str * variance * godMult * (isWeaknessHit ? 1 + battleState.world.weakBonusPct / 100 : 1.0)));
      enemy.hp = Math.max(0, enemy.hp - playerDmg); updateEnemyHPVisuals(enemy);
      await runFourBeatAttack('player', 'enemy', playerDmg, isWeaknessHit || variance > 1.05 ? 'strong' : (variance < 0.95 ? 'weak' : 'normal'), isWeaknessHit ? 0.80 : 1.0);
      mwAppendLog(`🗡️ ${t('you')} → <b>${playerDmg}</b> DMG${isWeaknessHit ? ` <span style="color:#fde047;">(SCHWÄCHE +${battleState.world.weakBonusPct}%!)</span>` : ''}.`);
      if (enemy.hp > 0 && eqAcc && eqAcc.catalystPct && ELEMENTS[eqAcc.elementKey]) {
        const elem = ELEMENTS[eqAcc.elementKey]; await waitMs(elem.delayMs);
        const catPct = Math.min(30, Math.max(15, eqAcc.catalystPct));
        const secDmg = Math.max(1, Math.round(playerDmg * (catPct / 100)));
        enemy.hp = Math.max(0, enemy.hp - secDmg); updateEnemyHPVisuals(enemy);
        spawnImpactSparks('frame-enemy', elem.color); spawnFloatingDamage('frame-enemy', `-${secDmg} ${elem.de.split(' ')[0]}`, 'elem', elem.color); playHitSound(1.35);
        mwAppendLog(`✨ <span style="color:${elem.color};">Catalyst Second-Hit (${elem.de.split(' ')[0]} ${catPct}%): -${secDmg} DMG!</span>`);
      }
    }
    if (enemy.hp <= 0) {
      await animateKnockoutSlideOff('enemy'); state.coins += enemy.coinDrop; grantXP(enemy.xpDrop);
      if (battleState.waveIdx + 1 < battleState.enemies.length) {
        battleState.playerHp = Math.min(battleState.playerMaxHp, battleState.playerHp + Math.round(battleState.playerMaxHp * 0.14));
        updatePlayerHPVisuals(); mwSetupWave(battleState.waveIdx + 1, false); battleState.busy = false; return;
      }
      await handleBattleVictory(); return;
    }
    if (state.godMode) {
      await runDodgeAnimation('player');
      mwAppendLog(`⚡ GOD-MODE: ${escapeHtml(enemy.name)} ${lang === 'de' ? 'verfehlt!' : 'misses!'}`);
    } else if (Math.random() < stats.dodgePct / 100) {
      await runDodgeAnimation('player');
      mwAppendLog(`💨 ${t('you')} ${lang === 'de' ? 'weichst aus!' : 'dodge!'}`);
    } else {
      const eDmg = Math.max(1, Math.round(enemy.atk * (1 - stats.resistPct / 100) * (0.9 + Math.random() * 0.2)));
      battleState.playerHp = Math.max(0, battleState.playerHp - eDmg); updatePlayerHPVisuals();
      await runFourBeatAttack('enemy', 'player', eDmg, 'normal', 1.25);
      mwAppendLog(`👾 ${escapeHtml(enemy.name)} → <b>-${eDmg}</b> HP.`);
      if (battleState.playerHp <= 0) { await animateKnockoutSlideOff('player'); await handleBattleDefeat(); return; }
    }
    battleState.busy = false; if (btn) btn.disabled = false;
  } catch (err) {
    battleState.busy = false;
    if (btn) btn.disabled = false;
    mwAppendLog(`<span style="color:#f87171;">⚠️ ${escapeHtml(err && err.message ? err.message : 'Kampffehler')}</span>`);
  }
}

async function handleBattleVictory() {
  const lang = getLang(), floor = battleState.floor, world = battleState.world;
  stopBossIdleLoop();
  const bonusCoins = battleState.isBoss ? 120 + floor * 2 : 25 + floor;
  state.coins += bonusCoins; grantXP(battleState.isBoss ? 120 + floor * 2 : 35);
  const droppedItems = [];
  if (battleState.isBoss) {
    markBossFloorDefeated(floor);
    const chestDef = SHOP_CHESTS[Math.min(SHOP_CHESTS.length - 1, Math.floor(floor / 30) + 1)];
    state.chestInventory.push({ chestId: chestDef.id, chestArt: chestDef.chestArt, de: chestDef.de, en: chestDef.en, floor });
    if (BOSS_ARMOR_SETS[floor] && Math.random() * 100 < (world.armorDropPct || 25)) { const setPiece = buildBossSetPieceDrop(floor); if (setPiece) { state.inventory.push(setPiece); droppedItems.push(setPiece); } }
    if (Math.random() * 100 < (world.catalystDropPct || 14)) { const catItem = buildElementCatalystDrop(floor, world); state.inventory.push(catItem); droppedItems.push(catItem); }
  }
  if (floor >= state.maxDungeon && floor < MAX_FLOOR) state.maxDungeon = floor + 1;
  state.lastBattleOutcome = { floor, won: true };
  battleState.active = false; battleState.busy = false; battleState.bossIntroCharging = false;
  save();
  const dropSummary = droppedItems.length > 0 ? `<div style="margin-top:6px; color:var(--gold); font-size:0.78rem;">🎁 ${droppedItems.map(d => escapeHtml(tplName(d))).join(', ')}</div>` : '';
  const body = `<div style="text-align:center; padding:8px 0;"><div style="font-size:1.25rem; font-weight:900; color:#4ade80;">🏆 ${lang === 'de' ? 'Ebene gesäubert!' : 'Floor Cleared!'}</div><div style="font-size:0.86rem; margin-top:8px;">+${bonusCoins} 🪙${battleState.isBoss ? (lang === 'de' ? ' + 1 Boss-Truhe!' : ' + 1 Boss Chest!') : ''}</div>${dropSummary}<div style="display:flex; gap:8px; margin-top:14px;">${floor < MAX_FLOOR ? `<button class="btn btn-green" style="flex:1;" onclick="closeBossVictoryAndAdvance()">➡️ ${lang === 'de' ? 'Advance' : 'Advance'}</button>` : ''}<button class="btn btn-ghost" style="flex:1;" onclick="finishBattleWindow()">${lang === 'de' ? 'Schließen' : 'Close'}</button></div></div>`;
  replaceTopModal(lang === 'de' ? 'Sieg!' : 'Victory!', body);
}
async function handleBattleDefeat() {
  const lang = getLang();
  stopBossIdleLoop();
  state.lastBattleOutcome = { floor: battleState.floor, won: false };
  battleState.active = false; battleState.busy = false; battleState.bossIntroCharging = false;
  save();
  replaceTopModal(lang === 'de' ? 'Niederlage' : 'Defeat', `<div style="text-align:center; padding:8px 0;"><div style="font-size:1.15rem; font-weight:900; color:#f87171;">💀 ${lang === 'de' ? 'Du wurdest besiegt' : 'You were defeated'}</div><div style="display:flex; gap:8px; margin-top:14px;"><button class="btn btn-red" style="flex:1;" onclick="retryBattleWindow()">🔁 ${lang === 'de' ? 'Nochmal' : 'Retry'}</button><button class="btn btn-ghost" style="flex:1;" onclick="retreatFromBattleWindow()">↩️ ${lang === 'de' ? 'Rückzug' : 'Retreat'}</button></div></div>`);
}
function closeBossVictoryAndAdvance() {
  stopBossIdleLoop();
  battleState.active = false; battleState.busy = false; battleState.bossIntroCharging = false;
  animationLocked = false;
  activeBattleWindow = false; modalStack = [];
  document.getElementById('modal-backdrop')?.classList.remove('open');
  advanceToNextFloor();
}
function retryBattleWindow() {
  stopBossIdleLoop();
  battleState.active = false; battleState.busy = false; battleState.bossIntroCharging = false;
  activeBattleWindow = false; modalStack = [];
  document.getElementById('modal-backdrop')?.classList.remove('open');
  openBattleWindow();
}
function retreatFromBattleWindow() {
  stopBossIdleLoop();
  battleState.active = false; battleState.busy = false; battleState.bossIntroCharging = false;
  animationLocked = false;
  activeBattleWindow = false; modalStack = [];
  document.getElementById('modal-backdrop')?.classList.remove('open');
  retreatFromFloor();
}
function finishBattleWindow() {
  stopBossIdleLoop();
  battleState.active = false; battleState.busy = false; battleState.bossIntroCharging = false;
  animationLocked = false;
  activeBattleWindow = false; modalStack = [];
  document.getElementById('modal-backdrop')?.classList.remove('open');
  renderAll();
}

/* ==========================================================================
   8. PIXEL-ART ENGINE (CHARAKTER, 15 BOSS-DESIGNS, MOBS, ITEMS & TRUHEN)
   ========================================================================== */
function drawHeroPixelArt(canvasId) {
  const cv = document.getElementById(canvasId); if (!cv) return;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  const px = 4, app = state.appearance || { hair: '#92400e', outfit: '#1e293b', trim: '#38bdf8' };
  const eqHelm = state.inventory.find(i => i.uid === state.equipped.helm), eqChest = state.inventory.find(i => i.uid === state.equipped.chest), eqLegs = state.inventory.find(i => i.uid === state.equipped.legs), eqBoots = state.inventory.find(i => i.uid === state.equipped.boots), eqWeapon = state.inventory.find(i => i.uid === state.equipped.weapon), eqAcc = state.inventory.find(i => i.uid === state.equipped.accessory);
  const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
  const po = (x, y, w, h, col) => { p(x - 1, y, 1, h, '#05070c'); p(x + w, y, 1, h, '#05070c'); p(x, y - 1, w, 1, '#05070c'); p(x, y + h, w, 1, '#05070c'); p(x, y, w, h, col); };
  const helmCol = eqHelm ? (eqHelm.bossSetColor || getRarityMeta(eqHelm.rarity).hex) : app.hair, chestCol = eqChest ? (eqChest.bossSetColor || getRarityMeta(eqChest.rarity).hex) : app.outfit, legsCol = eqLegs ? (eqLegs.bossSetColor || '#1e293b') : '#1e293b', bootsCol = eqBoots ? (eqBoots.bossSetColor || '#334155') : '#334155', bladeCol = eqWeapon ? (eqWeapon.bossSetColor || getRarityMeta(eqWeapon.rarity).hex) : app.trim;

  p(6, 35, 20, 4, 'rgba(2, 6, 23, 0.65)');
  po(10, 26, 5, 8, legsCol); po(17, 26, 5, 8, legsCol);
  po(9, 33, 6, 4, bootsCol); po(17, 33, 6, 4, bootsCol);
  po(9, 15, 14, 11, chestCol);
  p(10, 15, 12, 2, app.trim);
  po(11, 5, 10, 9, '#fed7aa');
  p(13, 8, 2, 2, '#09070d'); p(18, 8, 2, 2, '#09070d');
  if (eqHelm) {
    po(10, 2, 12, 5, helmCol);
    if (eqHelm.art === 'bonehelm') { po(9, 1, 3, 4, '#f8fafc'); po(20, 1, 3, 4, '#f8fafc'); }
  } else { po(10, 2, 12, 4, app.hair); }
  po(5, 16, 4, 8, chestCol); po(23, 16, 4, 8, chestCol);

  if (eqWeapon) {
    if (eqWeapon.art === 'bow' || eqWeapon.art === 'spearbow' || eqWeapon.art === 'daggerbow') {
      ctx.strokeStyle = bladeCol; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(27, 20, 9, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    } else if (eqWeapon.art === 'magestaff') {
      po(26, 5, 2, 28, '#7c3aed'); po(24, 3, 6, 5, '#38bdf8');
    } else {
      po(26, 5, 3, 19, bladeCol); p(23, 21, 9, 2, '#fbbf24'); po(26, 23, 3, 5, '#451a03');
      if (eqWeapon.art === 'dualsword' || eqWeapon.art === 'twinaxe') { po(3, 9, 2, 15, bladeCol); }
    }
  } else { po(26, 9, 2, 15, app.trim); p(24, 21, 6, 2, '#fbbf24'); }

  if (eqAcc) {
    const acCol = eqAcc.bossSetColor || getRarityMeta(eqAcc.rarity).hex;
    if (eqAcc.art === 'catalyst') { po(3, 16, 5, 6, acCol); p(4, 17, 3, 4, '#ffffff'); }
    else if (eqAcc.art === 'shield') { po(2, 15, 6, 10, acCol); p(4, 17, 2, 6, '#fbbf24'); }
    else { po(4, 18, 4, 4, acCol); }
  }
}

function drawEnemyPixelArt(canvasId, world, kind, silhouette = false, animTime = 0) {
  const cv = document.getElementById(canvasId); if (!cv) return;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  const px = 4, baseCol = silhouette ? '#05070c' : (world ? world.color : '#ef4444'), eyeCol = silhouette ? '#05070c' : '#fde047';
  const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
  const po = (x, y, w, h, col) => {
    const out = silhouette ? '#000000' : '#05070c';
    p(x - 1, y, 1, h, out); p(x + w, y, 1, h, out); p(x, y - 1, w, 1, out); p(x, y + h, w, 1, out);
    p(x, y, w, h, col);
  };

  const bob = Math.round(Math.sin(animTime * 3.2) * 1.4);
  const pulse = Math.round((Math.sin(animTime * 5) + 1) * 0.5);

  if (kind === 'boss') {
    const style = (world && world.bossStyle) || 'skeleton_king';
    p(4, 24, 20, 3, silhouette ? 'rgba(0,0,0,0.9)' : 'rgba(2, 6, 23, 0.72)');

    switch (style) {
      case 'skeleton_king': // Baruka: Knochenkrone + Umhang + Sense
        po(8, 3 + bob, 12, 7, '#f8fafc');
        po(7, 1 + bob, 3, 3, '#fbbf24'); po(13, 0 + bob, 2, 4, '#fbbf24'); po(18, 1 + bob, 3, 3, '#fbbf24');
        p(10, 6 + bob, 2, 2, eyeCol); p(16, 6 + bob, 2, 2, eyeCol);
        po(6, 10 + bob, 16, 13, '#334155');
        po(22, 2 + bob, 2, 22, '#94a3b8'); po(17, 2 + bob, 9, 4, '#e2e8f0');
        break;
      case 'plague_behemoth': // Necros: Breiter Mutanten-Koloss mit Giftblasen
        po(4, 7 + bob, 20, 17, '#166534');
        po(9, 3 + bob, 10, 6, '#4ade80');
        p(11, 5 + bob, 2, 2, '#fde047'); p(16, 5 + bob, 2, 2, '#fde047');
        po(2, 11 + bob, 4, 9, '#84cc16'); po(22, 11 + bob, 4, 9, '#84cc16');
        break;
      case 'forest_sovereign': // Antler-Wächter mit Geweih
        po(5, 1 + bob, 3, 6, '#a16207'); po(20, 1 + bob, 3, 6, '#a16207');
        po(8, 5 + bob, 12, 8, '#365314');
        p(11, 8 + bob, 2, 2, '#a3e635'); p(15, 8 + bob, 2, 2, '#a3e635');
        po(6, 13 + bob, 16, 11, '#14532d');
        break;
      case 'blood_knight': // Igris: Federbusch-Helm + Karmesin-Rüstung + Großschwert
        po(12, 0 + bob, 4, 4, '#ef4444');
        po(8, 4 + bob, 12, 8, '#991b1b');
        p(10, 7 + bob, 8, 2, '#fef08a');
        po(6, 12 + bob, 16, 12, '#7f1d1d');
        po(23, 3 + bob, 3, 18, '#f87171');
        break;
      case 'frost_monarch': // Sillad: Kristall-Diadem + Eismantel
        po(7, 2 + bob, 14, 4, '#bae6fd');
        po(8, 5 + bob, 12, 7, '#0284c7');
        p(10, 8 + bob, 2, 2, '#ffffff'); p(16, 8 + bob, 2, 2, '#ffffff');
        po(5, 12 + bob, 18, 12, '#0369a1');
        break;
      case 'ant_king': // Beru: Chitin-Mandibeln + Flügel
        po(3, 10 + bob, 5, 6, '#581c87'); po(20, 10 + bob, 5, 6, '#581c87');
        po(8, 4 + bob, 12, 8, '#3b0764');
        p(10, 6 + bob, 2, 3, '#f0abfc'); p(16, 6 + bob, 2, 3, '#f0abfc');
        po(6, 12 + bob, 16, 12, '#4c1d95');
        break;
      case 'demon_lord': // Baran: Geschwungene Hörner + Flammenbrust
        po(5, 1 + bob, 4, 6, '#dc2626'); po(19, 1 + bob, 4, 6, '#dc2626');
        po(8, 5 + bob, 12, 7, '#7f1d1d');
        p(11, 7 + bob, 2, 2, '#fde047'); p(15, 7 + bob, 2, 2, '#fde047');
        po(5, 12 + bob, 18, 12, '#450a0a'); p(11, 15 + bob, 6, 5, '#fb923c');
        break;
      case 'architect': // System-Architekt: Geometrischer Halo + Kern
        po(6, 3 + bob, 16, 18, '#1e293b');
        p(9, 6 + bob, 10, 12, '#0f172a');
        po(11, 9 + bob, 6, 6, '#facc15');
        po(12, 1 + bob, 4, 2, '#38bdf8');
        break;
      case 'void_lord': // Leerenfürst: Schwebende Riss-Schultern
        po(4, 9 + bob, 5, 8, '#be185d'); po(19, 9 + bob, 5, 8, '#be185d');
        po(8, 4 + bob, 12, 19, '#311042');
        p(11, 8 + bob, 6, 3, '#f472b6');
        break;
      case 'dragon_emperor': // Antares: Drachenkopf + Feuerkamm
        po(5, 2 + bob, 18, 9, '#0e7490');
        po(7, 0 + bob, 14, 3, '#22d3ee');
        p(9, 6 + bob, 3, 2, '#fde047'); p(16, 6 + bob, 3, 2, '#fde047');
        po(4, 11 + bob, 20, 13, '#164e63');
        break;
      case 'abyss_warden': // Abyss-Hüter: Kapuze + Kettenlaterne
        po(7, 3 + bob, 14, 9, '#431407');
        p(11, 7 + bob, 6, 2, '#fb923c');
        po(5, 12 + bob, 18, 12, '#1c1917');
        po(23, 14 + bob, 3, 5, '#f97316');
        break;
      case 'solarex_titan': // Solarex-Titan: Sonnenkranz + Goldpanzer
        po(4, 2 + bob, 20, 4, '#fde047');
        po(7, 6 + bob, 14, 18, '#65a30d');
        p(10, 9 + bob, 8, 3, '#fef08a');
        break;
      case 'nebular_oracle': // Nebular-Orakel: Sternenkrone + Robe
        po(9, 1 + bob, 10, 4, '#5eead4');
        po(7, 5 + bob, 14, 19, '#115e59');
        p(12, 10 + bob, 4, 4, '#99f6e4');
        break;
      case 'celestial_seraph': // Celestial-Seraph: Engelsflügel + Halo
        po(1, 7 + bob, 6, 11, '#e0e7ff'); po(21, 7 + bob, 6, 11, '#e0e7ff');
        po(9, 4 + bob, 10, 20, '#4f46e5');
        p(10, 1 + bob, 8, 2, '#a5b4fc');
        break;
      case 'monarch_ashborn': // Ewiger Monarch Ashborn: Schatten-Monarch-Krone + Aura
      default:
        po(7, 1 + bob, 2, 5, '#e879f9'); po(13, 0 + bob, 2, 6, '#ffffff'); po(19, 1 + bob, 2, 5, '#e879f9');
        po(8, 5 + bob, 12, 8, '#1e1b4b');
        p(10, 8 + bob, 2, 2, '#e879f9'); p(16, 8 + bob, 2, 2, '#38bdf8');
        po(5, 13 + bob, 18, 11, '#090d16');
        p(12, 15 + bob, 4, 6, pulse ? '#e879f9' : '#38bdf8');
        break;
    }
    return;
  }

  p(5, 23, 18, 3, silhouette ? 'rgba(0,0,0,0.9)' : 'rgba(2, 6, 23, 0.65)');
  if (kind === 'slime') { po(5, 11, 18, 12, baseCol); p(9, 14, 3, 3, eyeCol); p(16, 14, 3, 3, eyeCol); }
  else if (kind === 'spider') { po(7, 10, 14, 9, baseCol); p(10, 12, 2, 2, eyeCol); p(16, 12, 2, 2, eyeCol); p(3, 12, 4, 8, baseCol); p(21, 12, 4, 8, baseCol); }
  else if (kind === 'serpent') { po(9, 5, 10, 18, baseCol); p(11, 8, 2, 2, eyeCol); p(15, 8, 2, 2, eyeCol); }
  else if (kind === 'gargoyle' || kind === 'wyvern') { po(1, 7, 6, 10, baseCol); po(21, 7, 6, 10, baseCol); po(8, 6, 12, 16, baseCol); p(11, 9, 2, 2, eyeCol); p(15, 9, 2, 2, eyeCol); }
  else if (kind === 'construct') { po(6, 5, 16, 18, '#475569'); p(10, 10, 8, 4, eyeCol); }
  else if (kind === 'maw') { po(6, 6, 16, 17, baseCol); p(8, 13, 12, 5, '#09070d'); p(10, 12, 2, 2, '#f8fafc'); p(16, 12, 2, 2, '#f8fafc'); }
  else if (kind === 'stalker') { po(9, 4, 10, 8, baseCol); p(11, 7, 2, 2, eyeCol); p(15, 7, 2, 2, eyeCol); po(7, 12, 14, 11, '#1e293b'); }
  else { po(8, 4, 12, 8, baseCol); p(10, 7, 2, 2, eyeCol); p(16, 7, 2, 2, eyeCol); po(6, 12, 16, 11, '#1e293b'); }
}

function drawItemPixelArt(canvasId, item, silhouette = false) {
  const cv = document.getElementById(canvasId); if (!cv) return;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  const px = 4, rar = getRarityMeta(item.rarity), mainCol = silhouette ? '#1e293b' : (item.bossSetColor || rar.hex), accentCol = silhouette ? '#334155' : '#fef08a';
  const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
  const po = (x, y, w, h, col) => { p(x - 1, y, 1, h, '#05070c'); p(x + w, y, 1, h, '#05070c'); p(x, y - 1, w, 1, '#05070c'); p(x, y + h, w, 1, '#05070c'); p(x, y, w, h, col); };
  const art = item.art || 'sword';
  if (art === 'catalyst') { po(8, 4, 8, 16, mainCol); p(10, 7, 4, 10, '#ffffff'); }
  else if (art === 'helm' || art === 'bonehelm' || art === 'hood') { po(6, 7, 12, 11, mainCol); p(8, 12, 8, 3, '#09070d'); if (art === 'bonehelm') { po(5, 4, 3, 5, accentCol); po(16, 4, 3, 5, accentCol); } }
  else if (art === 'armor') { po(5, 6, 14, 13, mainCol); p(10, 6, 4, 13, accentCol); }
  else if (art === 'pants') { po(6, 6, 12, 5, mainCol); po(6, 11, 5, 9, mainCol); po(13, 11, 5, 9, mainCol); }
  else if (art === 'boots') { po(6, 6, 5, 11, mainCol); po(6, 14, 9, 4, mainCol); po(14, 10, 5, 8, accentCol); }
  else if (art === 'bow' || art === 'spearbow' || art === 'daggerbow') { ctx.strokeStyle = mainCol; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(10, 12, 8, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke(); }
  else if (art === 'magestaff') { po(11, 5, 2, 16, '#7c3aed'); po(9, 2, 6, 5, mainCol); }
  else { po(11, 3, 3, 14, mainCol); p(7, 15, 11, 2, accentCol); po(11, 17, 3, 4, '#451a03'); }
}

function drawChestPixelArt(canvasId, chestArt = 'wood') {
  const cv = document.getElementById(canvasId); if (!cv) return;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  const px = 4, pal = { wood: ['#92400e', '#fbbf24'], steel: ['#64748b', '#38bdf8'], diamond: ['#0284c7', '#e0f2fe'], vault: ['#6d28d9', '#facc15'], monarch: ['#1e1b4b', '#e879f9'], gold: ['#b45309', '#fef08a'] }[chestArt] || ['#92400e', '#fbbf24'];
  const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * px, y * px, w * px, h * px); };
  const po = (x, y, w, h, col) => { p(x - 1, y, 1, h, '#05070c'); p(x + w, y, 1, h, '#05070c'); p(x, y - 1, w, 1, '#05070c'); p(x, y + h, w, 1, '#05070c'); p(x, y, w, h, col); };
  po(4, 6, 16, 13, pal[0]); p(4, 11, 16, 2, pal[1]); po(10, 9, 4, 6, pal[1]);
}

/* ==========================================================================
   9. HAUPT-RENDERING & TAB-NAVIGATION
   ========================================================================== */
function renderCharacter() {
  const lang = getLang(), stats = computeStats();
  setTextIfExists('char-lvl', state.level);
  const needed = xpNeeded(state.level);
  setTextIfExists('xp-text', state.level >= MAX_LEVEL ? 'MAX LEVEL' : `${state.xp} / ${needed} XP`);
  const xpBar = document.getElementById('xp-bar'); if (xpBar) xpBar.style.width = (state.level >= MAX_LEVEL ? 100 : Math.min(100, (state.xp / needed) * 100)) + '%';
  setTextIfExists('char-streak-val', state.streak);
  setTextIfExists('char-streak-boost', stats.streakBoostPct > 0 ? `+${stats.streakBoostPct}% All Stats` : '+0% All Stats');
  setTextIfExists('sub-hp', t('levelGrowth')); setTextIfExists('sub-str', t('dmgStat'));
  setTextIfExists('stat-hp', stats.hp); setTextIfExists('stat-def', stats.def); setTextIfExists('stat-str', stats.str); setTextIfExists('stat-agi', stats.agi);
  setTextIfExists('stat-res-label', `${stats.resistPct}${t('resistSuffix')}`); setTextIfExists('stat-dodge-label', `${stats.dodgePct}${t('dodgeSuffix')}`);
  setTextIfExists('inv-count', state.inventory.length); setTextIfExists('chest-inv-count', (state.chestInventory || []).length);

  const auraEl = document.getElementById('hero-aura');
  if (auraEl) {
    const eqItems = Object.values(state.equipped).map(uid => state.inventory.find(i => i.uid === uid)).filter(Boolean);
    const hasSecret = eqItems.some(i => i.rarity === 99), maxR = eqItems.reduce((m, i) => Math.max(m, i.rarity === 99 ? 13 : i.rarity), 0);
    if (hasSecret || maxR >= 5) { auraEl.classList.add('active'); auraEl.style.background = hasSecret ? 'radial-gradient(circle, rgba(232,121,249,0.75) 0%, rgba(56,189,248,0.35) 55%, transparent 75%)' : `radial-gradient(circle, ${getRarityMeta(maxR).hex}88 0%, transparent 75%)`; }
    else auraEl.classList.remove('active');
  }

  const setBox = document.getElementById('active-set-bonus-box');
  if (setBox) {
    if (stats.setBonus) { const b = stats.setBonus.bonus; setBox.style.display = 'block'; setBox.textContent = `👑 ${stats.setBonus[lang]} (4/4): +${b.hp}% HP, +${b.str}% STR, +${b.def}% DEF, +${b.agi}% AGI`; }
    else setBox.style.display = 'none';
  }
  ['helm', 'chest', 'legs', 'boots', 'weapon', 'accessory'].forEach(sl => {
    const slotEl = document.getElementById('slot-' + sl), it = state.inventory.find(i => i.uid === state.equipped[sl]), cvId = 'slot-ico-' + sl;
    if (!slotEl) return;
    const valEl = slotEl.querySelector('.slot-val');
    if (it) { const rar = getRarityMeta(it.rarity); slotEl.style.borderColor = rar.hex; if (valEl) { valEl.textContent = tplName(it); valEl.style.color = rar.hex; } drawItemPixelArt(cvId, it); }
    else { slotEl.style.borderColor = 'var(--border)'; if (valEl) { valEl.textContent = lang === 'de' ? 'Leer' : 'Empty'; valEl.style.color = 'var(--muted)'; } const cv = document.getElementById(cvId); if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); }
  });
  drawHeroPixelArt('hero-canvas');
}

function applyStaticLabels() {
  setTextIfExists('hdr-sub', t('sub')); setTextIfExists('lbl-shop-btn', t('shopBtn')); setTextIfExists('lbl-daily-chest', t('dailyChest'));
  setTextIfExists('lbl-habits-title', t('habitsTitle')); setTextIfExists('lbl-new-habit', t('newHabit')); setTextIfExists('lbl-rand-quest-title', t('randQuestTitle'));
  setTextIfExists('lbl-rand-quest-sub', t('randQuestSub')); setTextIfExists('lbl-inv-btn', t('invBtn')); setTextIfExists('lbl-chest-inv-btn', t('chestInvBtn'));
  setTextIfExists('lbl-auto-equip', t('autoEquip')); setTextIfExists('lbl-catalog-btn', t('catalogBtn')); setTextIfExists('lbl-forge-btn', t('forgeBtn'));
  setTextIfExists('lbl-bestiary-btn', t('bestiaryBtn')); setTextIfExists('lbl-slot-helm', t('slotHelm')); setTextIfExists('lbl-slot-chest', t('slotChest'));
  setTextIfExists('lbl-slot-legs', t('slotLegs')); setTextIfExists('lbl-slot-boots', t('slotBoots')); setTextIfExists('lbl-slot-weapon', t('slotWeapon'));
  setTextIfExists('lbl-slot-accessory', t('slotAcc')); setTextIfExists('lbl-dungeon-path-title', t('pathTitle')); setTextIfExists('lbl-enter-floor', t('enterFloor'));
  setTextIfExists('nav-lbl-quests', t('quests')); setTextIfExists('nav-lbl-char', t('char')); setTextIfExists('nav-lbl-dungeons', t('dungeons'));
  const godBadge = document.getElementById('god-badge');
  if (godBadge) godBadge.style.display = state.godMode ? 'inline-flex' : 'none';
}
function renderAll() { setTextIfExists('coin-count', state.coins); applyStaticLabels(); renderCharacter(); renderQuests(); renderDungeonPath(); }
function switchTab(tabName) {
  battleState.busy = false;
  battleState.bossIntroCharging = false;
  document.querySelectorAll('.tab-view').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + tabName)?.classList.add('active');
  document.getElementById('nav-' + tabName)?.classList.add('active');
  renderAll();
}
setInterval(() => { if (document.getElementById('tab-habits')?.classList.contains('active')) renderQuests(); }, 30000);
renderAll();
