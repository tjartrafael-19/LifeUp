/* ==========================================================================
   1. SPRACHPAKETE (DEUTSCH STANDARD & ENGLISCH)
   ========================================================================== */
const I18N = {
  de: {
    sub: 'LIFEUP SYSTEM',
    quests: 'Quests',
    char: 'Charakter',
    dungeons: 'Dungeons',
    shopBtn: 'Shop & Glücksrad',
    dailyChest: 'TÄGLICHE TRUHE (5h COOLDOWN)',
    habitsTitle: '📋 Tägliche Gewohnheiten',
    newHabit: 'Neu',
    randQuestTitle: '🎲 Zufalls-Quest',
    randQuestSub: '1 Item (Ungewöhnlich–Legendär)',
    genQuest: '🎲 Zufällige Quest generieren',
    invBtn: 'Inventar',
    chestInvBtn: 'Truhen',
    autoEquip: 'Auto-Equip',
    catalogBtn: 'Katalog',
    forgeBtn: 'Schmiede',
    bestiaryBtn: 'Bestiarium',
    openAll: 'Öffne Alle',
    rewardsTitle: 'Belohnungen:',
    claimRewards: 'Belohnung einsammeln',
    levelGrowth: 'Level + Streak',
    dmgStat: 'Schaden (Damage)',
    resistSuffix: '% Resistenz',
    dodgeSuffix: '% Ausweichen',
    slotHelm: 'Helm',
    slotChest: 'Brustpanzer',
    slotLegs: 'Hose',
    slotBoots: 'Schuhe',
    slotWeapon: 'Waffe',
    slotAcc: 'Zweite Hand',
    pathTitle: '🗺️ Dungeon-Pfad (Ebene 1–120)',
    enterFloor: 'Kampf starten',
    you: 'Du',
    appearanceTitle: '🎨 Charakter-Aussehen',
    settingsTitle: '⚙️ Einstellungen',
    langLabel: 'Sprache / Language',
    resetTitle: 'Fortschritt zurücksetzen',
    resetDesc: 'Setzt Level, XP, Coins, Streak, Items, Truhen & Dungeons zurück. Deine Aufgaben bleiben erhalten.',
    resetBtn: '⚠️ Kompletten Fortschritt zurücksetzen',
    spinCost: '650 🪙 Drehen',
    luckySpinTitle: '🎡 Pixel-Glücksrad',
    chestsTitle: '📦 Truhen im Shop',
    streakLbl: 'Tägliche Streak'
  },
  en: {
    sub: 'LIFEUP SYSTEM',
    quests: 'Quests',
    char: 'Character',
    dungeons: 'Dungeons',
    shopBtn: 'Shop & Lucky Spin',
    dailyChest: 'DAILY CHEST (5h COOLDOWN)',
    habitsTitle: '📋 Daily Habits',
    newHabit: 'New',
    randQuestTitle: '🎲 Random Quest',
    randQuestSub: '1 Item (Uncommon–Legendary)',
    genQuest: '🎲 Generate Random Quest',
    invBtn: 'Inventory',
    chestInvBtn: 'Chests',
    autoEquip: 'Auto-Equip',
    catalogBtn: 'Catalog',
    forgeBtn: 'Blacksmith',
    bestiaryBtn: 'Bestiary',
    openAll: 'Open All',
    rewardsTitle: 'Rewards:',
    claimRewards: 'Claim Rewards',
    levelGrowth: 'Level + Streak',
    dmgStat: 'Damage Output',
    resistSuffix: '% Resistance',
    dodgeSuffix: '% Dodge',
    slotHelm: 'Helmet',
    slotChest: 'Chestplate',
    slotLegs: 'Greaves',
    slotBoots: 'Boots',
    slotWeapon: 'Weapon',
    slotAcc: 'Off-Hand',
    pathTitle: '🗺️ Dungeon Path (Floor 1–120)',
    enterFloor: 'Start Battle',
    you: 'You',
    appearanceTitle: '🎨 Character Appearance',
    settingsTitle: '⚙️ Settings',
    langLabel: 'Language / Sprache',
    resetTitle: 'Reset Progress',
    resetDesc: 'Resets Level, XP, Coins, Streak, Items, Chests & Dungeons. Your habits stay saved.',
    resetBtn: '⚠️ Reset All Progress',
    spinCost: '650 🪙 Spin',
    luckySpinTitle: '🎡 Pixel Lucky Wheel',
    chestsTitle: '📦 Shop Chests',
    streakLbl: 'Daily Streak'
  }
};

const WEEKDAY_LABELS = {
  de: ['Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.', 'So.'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
};

const WEEK_PALETTE = [
  { bg: '#2563eb', border: '#60a5fa', text: '#ffffff', name: 'Blau' },
  { bg: '#16a34a', border: '#4ade80', text: '#ffffff', name: 'Grün' },
  { bg: '#db2777', border: '#f472b6', text: '#ffffff', name: 'Pink' },
  { bg: '#d97706', border: '#fbbf24', text: '#ffffff', name: 'Gold' },
  { bg: '#0891b2', border: '#22d3ee', text: '#ffffff', name: 'Cyan' },
  { bg: '#7c3aed', border: '#c084fc', text: '#ffffff', name: 'Violett' }
];

/* ==========================================================================
   2. SELTENHEITEN, GEHEIMNIS (0.01%), ITEMS, 4ER-BOSS-SETS & 5 TRUHEN
   ========================================================================== */
const RARITIES = [
  { id: 0, de: 'Gewöhnlich',   en: 'Common',       mult: 1.0,   sell: 15,    cls: 'r-0', hex: '#9ca3af' },
  { id: 1, de: 'Ungewöhnlich', en: 'Uncommon',     mult: 1.35,  sell: 35,    cls: 'r-1', hex: '#22c55e' },
  { id: 2, de: 'Selten',       en: 'Rare',         mult: 1.8,   sell: 80,    cls: 'r-2', hex: '#3b82f6' },
  { id: 3, de: 'Episch',       en: 'Epic',         mult: 2.4,   sell: 180,   cls: 'r-3', hex: '#a855f7' },
  { id: 4, de: 'Mythisch',     en: 'Mythic',       mult: 3.2,   sell: 400,   cls: 'r-4', hex: '#ef4444' },
  { id: 5, de: 'Legendär',     en: 'Legendary',    mult: 4.3,   sell: 900,   cls: 'r-5', hex: '#eab308' },
  { id: 6, de: 'Transzendent', en: 'Transcendent', mult: 5.8,   sell: 1800,  cls: 'r-6', hex: '#ec4899' },
  { id: 7, de: 'Ätherisch',    en: 'Ethereal',     mult: 7.6,   sell: 3200,  cls: 'r-7', hex: '#06b6d4' },
  { id: 8, de: 'Astral',       en: 'Astral',       mult: 9.8,   sell: 5000,  cls: 'r-8', hex: '#f97316' },
  { id: 9, de: 'Monarch',      en: 'Monarch',      mult: 12.8,  sell: 9000,  cls: 'r-9', hex: '#ffffff' }
];

const SECRET_RARITY = {
  id: 99,
  isSecret: true,
  de: 'Geheimnis',
  en: 'Secret',
  mult: 17.5,
  sell: 18000,
  cls: 'r-secret',
  hex: '#e879f9'
};

const ITEM_TEMPLATES = [
  // Helm
  { id: 'h_light',  slot: 'helm', type: 'Light',  de: 'Kapuze der Schatten',   en: 'Shadow Hood',        art: 'hood',   str: 2,  agi: 9 },
  { id: 'h_med',    slot: 'helm', type: 'Medium', de: 'Kettenhaube',           en: 'Chain Coif',         art: 'helm',   str: 5,  agi: 3 },
  { id: 'h_heavy',  slot: 'helm', type: 'Heavy',  de: 'Eisen-Vollhelm',        en: 'Iron Greathelm',     art: 'helm',   str: 10, agi: -4 },
  // Brustpanzer
  { id: 'c_light',  slot: 'chest', type: 'Light',  de: 'Lederwams',            en: 'Leather Tunic',      art: 'armor',  str: 3,  agi: 10 },
  { id: 'c_med',    slot: 'chest', type: 'Medium', de: 'Kettenhemd',           en: 'Mail Hauberk',       art: 'armor',  str: 7,  agi: 3 },
  { id: 'c_heavy',  slot: 'chest', type: 'Heavy',  de: 'Plattenpanzer',        en: 'Plate Cuirass',      art: 'armor',  str: 15, agi: -6 },
  // Hose
  { id: 'l_light',  slot: 'legs', type: 'Light',  de: 'Späherhose',           en: 'Scout Breeches',     art: 'pants',  str: 1,  agi: 9 },
  { id: 'l_med',    slot: 'legs', type: 'Medium', de: 'Kettenbeinschutz',     en: 'Mail Leggings',      art: 'pants',  str: 5,  agi: 2 },
  { id: 'l_heavy',  slot: 'legs', type: 'Heavy',  de: 'Beinpanzer',           en: 'Heavy Greaves',      art: 'pants',  str: 11, agi: -5 },
  // Schuhe
  { id: 'b_light',  slot: 'boots', type: 'Light',  de: 'Leichtstiefel',        en: 'Light Boots',        art: 'boots',  str: 1,  agi: 12 },
  { id: 'b_med',    slot: 'boots', type: 'Medium', de: 'Reiterstiefel',        en: 'Rider Boots',        art: 'boots',  str: 4,  agi: 5 },
  { id: 'b_heavy',  slot: 'boots', type: 'Heavy',  de: 'Eisenstiefel',         en: 'Iron Sabatons',      art: 'boots',  str: 9,  agi: -4 },
  // 10 Waffenarten für Fusionen
  { id: 'w_dagger', slot: 'weapon', type: 'Dolch',       de: 'Giftdolch',        en: 'Dagger',       art: 'dagger',      str: 9,  agi: 16 },
  { id: 'w_sword',  slot: 'weapon', type: 'Schwert',     de: 'Ritterschwert',    en: 'Sword',        art: 'sword',       str: 16, agi: 6 },
  { id: 'w_gsword', slot: 'weapon', type: 'Großschwert', de: 'Großschwert',      en: 'Greatsword',   art: 'gsword',      str: 28, agi: -8 },
  { id: 'w_hammer', slot: 'weapon', type: 'Hammer',      de: 'Kriegshammer',     en: 'Warhammer',    art: 'hammer',      str: 32, agi: -11 },
  { id: 'w_mace',   slot: 'weapon', type: 'Morgenstern', de: 'Morgenstern',      en: 'Morningstar',  art: 'morningstar', str: 24, agi: -5 },
  { id: 'w_bow',    slot: 'weapon', type: 'Bogen',       de: 'Langbogen',        en: 'Bow',          art: 'bow',         str: 15, agi: 11 },
  { id: 'w_xbow',   slot: 'weapon', type: 'Armbrust',    de: 'Schwere Armbrust', en: 'Crossbow',     art: 'crossbow',    str: 22, agi: -4 },
  { id: 'w_spear',  slot: 'weapon', type: 'Speer',       de: 'Sturmspeer',       en: 'Spear',        art: 'spear',       str: 18, agi: 8 },
  { id: 'w_axe',    slot: 'weapon', type: 'Streitaxt',   de: 'Streitaxt',        en: 'Battleaxe',    art: 'axe',         str: 26, agi: -7 },
  { id: 'w_blade',  slot: 'weapon', type: 'Klinge',      de: 'Schattenklinge',   en: 'Blade',        art: 'blade',       str: 14, agi: 12 },
  // Zweite Hand / Accessories
  { id: 'a_ring',     slot: 'accessory', type: 'Ring',     de: 'Siegelring',         en: 'Signet Ring',      art: 'ring',     str: 8,  agi: 8 },
  { id: 'a_rune',     slot: 'accessory', type: 'Rune',     de: 'Runenstein',         en: 'Rune Stone',       art: 'rune',     str: 10, agi: 10 },
  { id: 'a_shield',   slot: 'accessory', type: 'Schild',   de: 'Wächterschild',      en: 'Guard Shield',     art: 'shield',   str: 9,  agi: -4 },
  { id: 'a_potion',   slot: 'accessory', type: 'Trank',    de: 'Krafttrank',         en: 'Strength Vial',    art: 'potion',   str: 14, agi: 3 },
  { id: 'a_amulet',   slot: 'accessory', type: 'Amulett',  de: 'Seelenamulett',      en: 'Soul Amulet',      art: 'amulet',   str: 12, agi: 9 },
  { id: 'a_tome',     slot: 'accessory', type: 'Foliant',  de: 'Kampffoliant',       en: 'War Tome',         art: 'tome',     str: 15, agi: 6 },
  { id: 'a_lantern',  slot: 'accessory', type: 'Laterne',  de: 'Irrlicht-Laterne',   en: 'Wisp Lantern',     art: 'lantern',  str: 7,  agi: 14 },
  { id: 'a_fang',     slot: 'accessory', type: 'Relikt',   de: 'Bestienfangzahn',    en: 'Beast Fang',       art: 'fang',     str: 17, agi: 7 }
];

/* 4er-Boss-Rüstungssets (EXKLUSIV von Bossen, NICHT aus Truhen!) */
const BOSS_ARMOR_SETS = {
  10:  { key: 'set_baruka',   de: 'Baruka-Knochenset',    en: 'Baruka Bone Set',     rarity: 2, bonus: { hp: 6, str: 6, def: 6, agi: 4 },          color: '#e2e8f0', parts: { helm: ['Knochenhelm', 'Bone Helm', 'bonehelm'], chest: ['Knochenbrustplatte', 'Bone Chestplate', 'armor'], legs: ['Knochenhose', 'Bone Greaves', 'pants'], boots: ['Knochenschuhe', 'Bone Boots', 'boots'] } },
  20:  { key: 'set_necros',   de: 'Seuchenkoloss-Set',    en: 'Blight Set',          rarity: 3, bonus: { hp: 8, str: 8, def: 7, agi: 5 },          color: '#4ade80', parts: { helm: ['Seuchenhelm', 'Blight Helm', 'bonehelm'], chest: ['Seuchenbrustplatte', 'Blight Chestplate', 'armor'], legs: ['Seuchenhose', 'Blight Greaves', 'pants'], boots: ['Seuchenschuhe', 'Blight Boots', 'boots'] } },
  30:  { key: 'set_forest',   de: 'Waldwächter-Set',      en: 'Forest Set',          rarity: 3, bonus: { hp: 9, str: 7, def: 8, agi: 9 },          color: '#a3e635', parts: { helm: ['Waldhelm', 'Forest Helm', 'hood'], chest: ['Waldbrustplatte', 'Forest Chestplate', 'armor'], legs: ['Waldhose', 'Forest Greaves', 'pants'], boots: ['Waldschuhe', 'Forest Boots', 'boots'] } },
  40:  { key: 'set_igris',    de: 'Blutritter-Set',       en: 'Blood Knight Set',    rarity: 4, bonus: { hp: 11, str: 12, def: 10, agi: 7 },        color: '#ef4444', parts: { helm: ['Bluthelm', 'Blood Helm', 'helm'], chest: ['Blutbrustplatte', 'Blood Chestplate', 'armor'], legs: ['Bluthose', 'Blood Greaves', 'pants'], boots: ['Blutschuhe', 'Blood Boots', 'boots'] } },
  50:  { key: 'set_sillad',   de: 'Frostmonarch-Set',     en: 'Frost Monarch Set',   rarity: 4, bonus: { hp: 12, str: 11, def: 13, agi: 9 },        color: '#38bdf8', parts: { helm: ['Frosthelm', 'Frost Helm', 'helm'], chest: ['Frostkristall-Brustplatte', 'Frost Plate', 'armor'], legs: ['Frosthose', 'Frost Greaves', 'pants'], boots: ['Frostschuhe', 'Frost Boots', 'boots'] } },
  60:  { key: 'set_beru',     de: 'Chitinkönig-Set',      en: 'Chitin King Set',     rarity: 5, bonus: { hp: 14, str: 14, def: 12, agi: 12 },       color: '#c084fc', parts: { helm: ['Chitinhelm', 'Chitin Helm', 'bonehelm'], chest: ['Chitin-Brustplatte', 'Chitin Plate', 'armor'], legs: ['Chitinhose', 'Chitin Greaves', 'pants'], boots: ['Chitinschuhe', 'Chitin Boots', 'boots'] } },
  70:  { key: 'set_baran',    de: 'Höllenfürst-Set',      en: 'Demon Lord Set',      rarity: 5, bonus: { hp: 15, str: 16, def: 14, agi: 11 },       color: '#f87171', parts: { helm: ['Dämonenhelm', 'Demon Helm', 'bonehelm'], chest: ['Dämonen-Brustplatte', 'Demon Plate', 'armor'], legs: ['Dämonenhose', 'Demon Greaves', 'pants'], boots: ['Dämonenschuhe', 'Demon Boots', 'boots'] } },
  80:  { key: 'set_arch',     de: 'Architekten-Set',      en: 'Architect Set',       rarity: 6, bonus: { hp: 17, str: 16, def: 17, agi: 16 },       color: '#facc15', parts: { helm: ['Architekten-Helm', 'Architect Helm', 'helm'], chest: ['Architekten-Brustplatte', 'Architect Plate', 'armor'], legs: ['Architekten-Hose', 'Architect Greaves', 'pants'], boots: ['Architekten-Schuhe', 'Architect Boots', 'boots'] } },
  90:  { key: 'set_void',     de: 'Leerenfürst-Set',      en: 'Void Lord Set',       rarity: 6, bonus: { hp: 18, str: 19, def: 17, agi: 18 },       color: '#f472b6', parts: { helm: ['Leerenhelm', 'Void Helm', 'hood'], chest: ['Leeren-Brustplatte', 'Void Plate', 'armor'], legs: ['Leerenhose', 'Void Greaves', 'pants'], boots: ['Leerenschuhe', 'Void Boots', 'boots'] } },
  100: { key: 'set_antares',  de: 'Drachenkaiser-Set',    en: 'Dragon Emperor Set',  rarity: 7, bonus: { hp: 21, str: 22, def: 20, agi: 19 },       color: '#06b6d4', parts: { helm: ['Drachenkaiser-Helm', 'Dragon Helm', 'bonehelm'], chest: ['Drachenkaiser-Brustplatte', 'Dragon Plate', 'armor'], legs: ['Drachenkaiser-Hose', 'Dragon Greaves', 'pants'], boots: ['Drachenkaiser-Schuhe', 'Dragon Boots', 'boots'] } },
  110: { key: 'set_abyss',    de: 'Abyss-Set',            en: 'Abyss Set',           rarity: 8, bonus: { hp: 24, str: 25, def: 23, agi: 22 },       color: '#f97316', parts: { helm: ['Abyss-Helm', 'Abyss Helm', 'hood'], chest: ['Abyss-Brustplatte', 'Abyss Plate', 'armor'], legs: ['Abyss-Hose', 'Abyss Greaves', 'pants'], boots: ['Abyss-Schuhe', 'Abyss Boots', 'boots'] } },
  120: { key: 'set_ashborn',  de: 'Monarchen-Set',        en: 'Monarch Set',         rarity: 9, bonus: { hp: 28, str: 30, def: 28, agi: 26 },       color: '#ffffff', parts: { helm: ['Monarchen-Helm', 'Monarch Helm', 'bonehelm'], chest: ['Monarchen-Brustplatte', 'Monarch Plate', 'armor'], legs: ['Monarchen-Hose', 'Monarch Greaves', 'pants'], boots: ['Monarchen-Schuhe', 'Monarch Boots', 'boots'] } }
};

const FUSION_RECIPES = [
  { id: 'f_dual', aArt: 'dagger', bArt: 'sword', slot: 'weapon', type: 'Doppelschwert', art: 'dualsword', de: 'Doppelschwert-Klingen', en: 'Twinblade Set', agiBonus: 14 },
  { id: 'f_daggerbow', aArt: 'bow', bArt: 'dagger', slot: 'weapon', type: 'Dolch-Bogen', art: 'daggerbow', de: 'Dolch-Schleuderbogen', en: 'Dagger-Shot Bow', agiBonus: 16 },
  { id: 'f_chainhammer', aArt: 'hammer', bArt: 'morningstar', slot: 'weapon', type: 'Kettenhammer', art: 'chainhammer', de: 'Ketten-Kriegshammer', en: 'Chained Warhammer', agiBonus: -6 },
  { id: 'f_spearbow', aArt: 'spear', bArt: 'bow', slot: 'weapon', type: 'Wurfspeer-Bogen', art: 'spearbow', de: 'Sturm-Speerbogen', en: 'Storm Lancebow', agiBonus: 11 },
  { id: 'f_twinaxe', aArt: 'axe', bArt: 'gsword', slot: 'weapon', type: 'Henkersklinge', art: 'twinaxe', de: 'Henkers-Doppelaxt', en: 'Executioner Greataxe', agiBonus: -5 },
  { id: 'f_magestaff', aArt: 'blade', bArt: 'rune', slot: 'weapon', type: 'Magiestab', art: 'magestaff', de: 'Magiestab', en: 'Arcane Staff', agiBonus: 10, rangedDefBonus: 5 },
  { id: 'f_assassinsdagger', aArt: 'tome', bArt: 'dagger', slot: 'weapon', type: 'Assassins Dagger', art: 'assassinsdagger', de: 'Assassins Dagger', en: 'Assassins Dagger', agiBonus: 18, enemyDodgeReducePct: 4 }
];

const SHOP_CHESTS = [
  { id: 'c_wood', chestArt: 'wood', de: 'Holz-Truhe', en: 'Wooden Chest', price: 100, softPity: 10, hardPity: 18, pityMinRarity: 3, weights10k: [6199, 2400, 1000, 310, 70, 20, 0, 0, 0, 0, 1] },
  { id: 'c_metal', chestArt: 'steel', de: 'Metallkiste', en: 'Metal Crate', price: 250, softPity: 9, hardPity: 16, pityMinRarity: 4, weights10k: [1500, 4199, 2500, 1200, 420, 140, 30, 10, 0, 0, 1] },
  { id: 'c_diamond', chestArt: 'diamond', de: 'Diamanttruhe', en: 'Diamond Chest', price: 500, softPity: 8, hardPity: 14, pityMinRarity: 5, weights10k: [0, 1800, 3999, 2300, 1150, 500, 160, 60, 20, 0, 1] },
  { id: 'c_vault', chestArt: 'vault', de: 'Legendärer Tresor', en: 'Legendary Vault', price: 1000, softPity: 7, hardPity: 12, pityMinRarity: 6, weights10k: [0, 0, 1499, 3400, 2400, 1400, 750, 360, 140, 50, 1] },
  { id: 'c_monarch', chestArt: 'monarch', de: 'Monarchs Schatz', en: "Monarch's Treasury", price: 1500, softPity: 6, hardPity: 10, pityMinRarity: 7, weights10k: [0, 0, 0, 1699, 2800, 2200, 1500, 950, 550, 300, 1] }
];

const SPIN_REWARDS = [
  { id: 's1', de: '+200 Coins', en: '+200 Coins', type: 'coins', amount: 200, rarity: 1, weight: 32 },
  { id: 's2', de: 'Gewöhnlich', en: 'Common Item', type: 'item', rarity: 0, weight: 25 },
  { id: 's3', de: 'Ungewöhnlich', en: 'Uncommon Item', type: 'item', rarity: 1, weight: 18 },
  { id: 's4', de: '+600 Coins', en: '+600 Coins', type: 'coins', amount: 600, rarity: 2, weight: 10.5 },
  { id: 's5', de: 'Selten', en: 'Rare Item', type: 'item', rarity: 2, weight: 7.2 },
  { id: 's6', de: 'Episch', en: 'Epic Item', type: 'item', rarity: 3, weight: 4.1 },
  { id: 's7', de: 'Mythisch+', en: 'Mythic+', type: 'item', rarity: 4, weight: 2.2 },
  { id: 's8', de: 'Legendär/Weiß', en: 'Leg/Monarch', type: 'item', rarity: 5, weight: 2.0 }
];

/* 12 BIOME MIT SCHWÄCHEN (+30% BASISWAFFE / +50% FUSIONSWAFFE) & SET-EMPFEHLUNG */
const DUNGEON_WORLDS = [
  { min: 1, max: 10, de: 'Die Grabstätte', en: 'The Catacombs', color: '#cbd5e1', weakArt: 'sword', weakName: { de: 'Ritterschwert', en: 'Sword' }, weakBonusPct: 30, setRec: { de: 'Start-Gear / Baruka-Knochenset', en: 'Starter Gear / Baruka Bone Set' }, mobs: [{ de: 'Kleines Magier-Skelett', en: 'Mini Mage Skeleton', kind: 'skeleton' }, { de: 'Riesen-Skelett', en: 'Giant Skeleton', kind: 'gargoyle' }, { de: 'Bogenschützen-Skelett', en: 'Archer Skeleton', kind: 'stalker' }], boss: { de: 'Skelettkönig Baruka', en: 'Skeleton King Baruka', kind: 'boss' } },
  { min: 11, max: 20, de: 'Die Apokalypse', en: 'The Apocalypse', color: '#4ade80', weakArt: 'dagger', weakName: { de: 'Giftdolch', en: 'Dagger' }, weakBonusPct: 30, setRec: { de: 'Baruka-Knochenset (4/4)', en: 'Baruka Bone Set (4/4)' }, mobs: [{ de: 'Großer Zombie-Mutant', en: 'Giant Zombie Mutant', kind: 'mutant' }, { de: 'Sporen-Schleim', en: 'Spore Slime', kind: 'slime' }, { de: 'Seuchen-Schlange', en: 'Blight Serpent', kind: 'serpent' }], boss: { de: 'Seuchen-Koloss Necros', en: 'Plague Behemoth Necros', kind: 'boss' } },
  { min: 21, max: 30, de: 'Verfluchter Wald', en: 'Cursed Forest', color: '#a3e635', weakArt: 'axe', weakName: { de: 'Streitaxt', en: 'Battleaxe' }, weakBonusPct: 30, setRec: { de: 'Seuchenkoloss-Set (4/4)', en: 'Blight Set (4/4)' }, mobs: [{ de: 'Schatten-Spinne', en: 'Shadow Spider', kind: 'spider' }, { de: 'Wilder Kamm-Vogel', en: 'Crested Wyvern-Hen', kind: 'wyvern' }, { de: 'Wald-Bestie', en: 'Forest Brute', kind: 'mutant' }], boss: { de: 'Wächter des Waldes', en: 'Forest Sovereign', kind: 'boss' } },
  { min: 31, max: 40, de: 'Vulkaninsel', en: 'Magma Core', color: '#fb923c', weakArt: 'spear', weakName: { de: 'Sturmspeer', en: 'Spear' }, weakBonusPct: 30, setRec: { de: 'Waldwächter-Set (4/4)', en: 'Forest Set (4/4)' }, mobs: [{ de: 'Glut-Bestie', en: 'Ember Brute', kind: 'mutant' }, { de: 'Magma-Schlange', en: 'Magma Serpent', kind: 'serpent' }, { de: 'Kessel-Konstrukt', en: 'Furnace Construct', kind: 'construct' }], boss: { de: 'Blutroter Ritter Igris', en: 'Blood-Red Knight Igris', kind: 'boss' } },
  { min: 41, max: 50, de: 'Ewiges Eis', en: 'Eternal Frost', color: '#38bdf8', weakArt: 'hammer', weakName: { de: 'Kriegshammer', en: 'Warhammer' }, weakBonusPct: 30, setRec: { de: 'Blutritter-Set (4/4)', en: 'Blood Knight Set (4/4)' }, mobs: [{ de: 'Frost-Spinne', en: 'Frost Spider', kind: 'spider' }, { de: 'Eis-Gargoyle', en: 'Frost Gargoyle', kind: 'gargoyle' }, { de: 'Kristall-Schleim', en: 'Crystal Slime', kind: 'slime' }], boss: { de: 'Frostmonarch Sillad', en: 'Frost Monarch Sillad', kind: 'boss' } },
  { min: 51, max: 60, de: 'Ameisen-Nest', en: 'Ant Nest', color: '#c084fc', weakArt: 'bow', weakName: { de: 'Langbogen', en: 'Bow' }, weakBonusPct: 30, setRec: { de: 'Frostmonarch-Set (4/4)', en: 'Frost Monarch Set (4/4)' }, mobs: [{ de: 'Panzer-Spinne', en: 'Armored Spider', kind: 'spider' }, { de: 'Schwärmer-Bestie', en: 'Swarm Maw', kind: 'maw' }, { de: 'Stalker-Drohne', en: 'Stalker Lurker', kind: 'stalker' }], boss: { de: 'Ameisenkönig Beru', en: 'Ant King Beru', kind: 'boss' } },
  { min: 61, max: 70, de: 'Dämonenturm', en: 'Demon Spire', color: '#f87171', weakArt: 'gsword', weakName: { de: 'Großschwert', en: 'Greatsword' }, weakBonusPct: 30, setRec: { de: 'Chitinkönig-Set (4/4)', en: 'Chitin King Set (4/4)' }, mobs: [{ de: 'Höllen-Gargoyle', en: 'Hell Gargoyle', kind: 'gargoyle' }, { de: 'Abgrund-Schlund', en: 'Abyss Maw', kind: 'maw' }, { de: 'Fluch-Schleim', en: 'Hex Slime', kind: 'slime' }], boss: { de: 'Dämonenfürst Baran', en: 'Demon Lord Baran', kind: 'boss' } },
  { min: 71, max: 80, de: 'Ruinen-Tempel', en: 'Ancient Ruins', color: '#facc15', weakArt: 'morningstar', weakName: { de: 'Morgenstern', en: 'Morningstar' }, weakBonusPct: 30, setRec: { de: 'Höllenfürst-Set (4/4)', en: 'Demon Lord Set (4/4)' }, mobs: [{ de: 'Wächter-Konstrukt', en: 'Sentinel Construct', kind: 'construct' }, { de: 'Ruinen-Schlange', en: 'Ruin Serpent', kind: 'serpent' }, { de: 'Wächter-Pirschläufer', en: 'Ruins Stalker', kind: 'stalker' }], boss: { de: 'System-Architekt', en: 'System Architect', kind: 'boss' } },
  { min: 81, max: 90, de: 'Leeren-Riss', en: 'Void Rift', color: '#f472b6', weakArt: 'magestaff', weakName: { de: 'Magiestab (Fusion)', en: 'Arcane Staff (Fusion)' }, weakBonusPct: 50, setRec: { de: 'Architekten-Set (4/4)', en: 'Architect Set (4/4)' }, mobs: [{ de: 'Leeren-Spinne', en: 'Void Spider', kind: 'spider' }, { de: 'Leeren-Schlund', en: 'Void Maw', kind: 'maw' }, { de: 'Riss-Konstrukt', en: 'Rift Construct', kind: 'construct' }], boss: { de: 'Fürst der Leere', en: 'Lord of the Void', kind: 'boss' } },
  { min: 91, max: 100, de: 'Monarchen-Thron', en: 'Monarch Throne', color: '#ffffff', weakArt: 'assassinsdagger', weakName: { de: 'Assassins Dagger (Fusion)', en: 'Assassins Dagger (Fusion)' }, weakBonusPct: 50, setRec: { de: 'Leerenfürst-Set (4/4)', en: 'Void Lord Set (4/4)' }, mobs: [{ de: 'Garde-Gargoyle', en: 'Royal Gargoyle', kind: 'gargoyle' }, { de: 'Thron-Bestie', en: 'Monarch Brute', kind: 'mutant' }, { de: 'Kaiser-Schlange', en: 'Dragon Serpent', kind: 'serpent' }], boss: { de: 'Drachenkaiser Antares', en: 'Dragon Emperor Antares', kind: 'boss' } },
  { min: 101, max: 110, de: 'Abyssaler Abgrund', en: 'Abyssal Chasm', color: '#f97316', weakArt: 'chainhammer', weakName: { de: 'Kettenhammer (Fusion)', en: 'Chained Warhammer (Fusion)' }, weakBonusPct: 50, setRec: { de: 'Drachenkaiser-Set (4/4)', en: 'Dragon Emperor Set (4/4)' }, mobs: [{ de: 'Abyss-Wächter', en: 'Abyss Warden', kind: 'construct' }, { de: 'Abgrund-Bestie', en: 'Abyss Brute', kind: 'mutant' }, { de: 'Schatten-Schlund', en: 'Shadow Maw', kind: 'maw' }], boss: { de: 'Hüter des Abgrunds', en: 'Abyssal Warden Rex', kind: 'boss' } },
  { min: 111, max: 120, de: 'Gott-Monarchen-Citadelle', en: 'Sovereign Citadel', color: '#e879f9', weakArt: 'dualsword', weakName: { de: 'Doppelschwert (Fusion)', en: 'Twinblade (Fusion)' }, weakBonusPct: 50, setRec: { de: 'Abyss- / Monarchen-Set (4/4)', en: 'Abyss / Monarch Set (4/4)' }, mobs: [{ de: 'Monarchen-Gargoyle', en: 'Sovereign Gargoyle', kind: 'gargoyle' }, { de: 'Astral-Schlange', en: 'Astral Serpent', kind: 'serpent' }, { de: 'Sternen-Pirschläufer', en: 'Astral Stalker', kind: 'stalker' }], boss: { de: 'Ewiger Monarch Ashborn', en: 'Eternal Monarch Ashborn', kind: 'boss' } }
];

const RANDOM_QUESTS = [
  { emoji: '💧', de: 'Trinke jetzt ein großes Glas Wasser', en: 'Drink a full glass of water right now' },
  { emoji: '🧘', de: '5 Minuten dehnen und tief durchatmen', en: 'Stretch and breathe deeply for 5 minutes' },
  { emoji: '🧹', de: 'Räume 10 Dinge an ihren Platz', en: 'Tidy up 10 items around your space' },
  { emoji: '💪', de: 'Mache 25 Kniebeugen oder Liegestütze', en: 'Do 25 squats or push-ups' },
  { emoji: '📖', de: 'Lies 10 Seiten oder einen Artikel', en: 'Read 10 pages or a focused article' },
  { emoji: '🚶', de: 'Gehe 10 Minuten an die frische Luft', en: 'Take a 10-minute walk outside' }
];
