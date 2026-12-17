import { CHARS, CHAR_BY_ID, CHAR_MAX_LV, CHAR_CARD_NEED, CHAR_TIER, charMul } from '../data/chars.js';
import { GEAR_BY_ID, gearMul, RARITY } from '../data/gear.js';
import { SKILL_BY_ID, skillMul } from '../data/skills.js';
import { ITEM_DEFAULTS, ITEM_IDS, ITEM_MAX } from '../data/items.js';
import { DEFAULT_SKIN } from '../data/skins.js';
import { STAGES } from '../data/stages.js';

const KEY = 'eldonia-chronicle-save-v1';

const defaultState = () => ({
  v: 1,
  playerName: '모험가',
  gold: 3200,
  shards: 140,
  char: 'dumplingcat',
  ownedChars: { cloudpup: 1, dumplingcat: 1 },
  charCards: {},
  stageMax: 1,
  cleared: [],
  items: { ...ITEM_DEFAULTS, potion: 2, dice_pick: 1 },
  gear: {
    owned: {},          // id -> {lv}
    equipped: { weapon: null, armor: null, acc: null },
  },
  skills: { owned: { slash: 1, heal: 1 }, slots: ['slash', 'heal', null, null] },
  codex: { chars: {}, gear: {}, skills: {} },
  skins: { owned: [DEFAULT_SKIN], current: DEFAULT_SKIN, seen: {} },
  keys: {},
  expedition: { active: null, done: 0 },
  attendance: { last: null, streak: 0, claimed: 0 },
  mail: { read: [], claimed: [] },
  stats: { runs: 0, wins: 0, minigames: 0, minigameWins: 0, rolls: 0, bosses: 0 },
  settings: { sfx: true, autoBattle: true, reduceMotion: false },
  ebooks: {},
  createdAt: Date.now(),
});

export let state = defaultState();

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return state;
    const parsed = JSON.parse(raw);
    state = merge(defaultState(), parsed);
  } catch {
    state = defaultState();
  }
  return state;
}

function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const [k, v] of Object.entries(saved)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      out[k] = merge(base[k], v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

let saveTimer = null;
export function persist(now = false) {
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* full storage */ }
  };
  if (now) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 220);
}

export function resetState() {
  state = defaultState();
  persist(true);
}

/* ---------------- 재화 ---------------- */
export function addGold(n) { state.gold = Math.max(0, state.gold + Math.round(n)); persist(); return state.gold; }
export function addShards(n) { state.shards = Math.max(0, state.shards + Math.round(n)); persist(); return state.shards; }
export function spendGold(n) {
  if (state.gold < n) return false;
  state.gold -= n; persist(); return true;
}
export function spendShards(n) {
  if (state.shards < n) return false;
  state.shards -= n; persist(); return true;
}

export const itemCount = (id) => state.items[id] || 0;
export function grantItem(id, n = 1) {
  state.items[id] = Math.min(ITEM_MAX, (state.items[id] || 0) + n);
  persist();
  return state.items[id];
}
export function useItemCount(id) {
  if ((state.items[id] || 0) <= 0) return false;
  state.items[id] -= 1; persist(); return true;
}

/* ---------------- 캐릭터 ---------------- */
export const charLevel = (id) => state.ownedChars[id] || 0;
export const charOwned = (id) => !!state.ownedChars[id];
export const charCards = (id) => state.charCards[id] || 0;
export const cardsNeeded = (id) => CHAR_CARD_NEED[charLevel(id)] || 0;
export const charCanUpgrade = (id) => charLevel(id) > 0 && charLevel(id) < CHAR_MAX_LV && charCards(id) >= cardsNeeded(id);

export function addCharCard(id, n = 1) {
  state.charCards[id] = (state.charCards[id] || 0) + n;
  persist();
}

export function openChar(id) {
  if (!state.ownedChars[id]) {
    state.ownedChars[id] = 1;
    persist();
    return true;
  }
  addCharCard(id, 1);
  return false;
}

export function upgradeChar(id) {
  if (!charCanUpgrade(id)) return false;
  state.charCards[id] -= cardsNeeded(id);
  state.ownedChars[id] = Math.min(CHAR_MAX_LV, charLevel(id) + 1);
  persist();
  return true;
}

export function removeChar(id) {
  delete state.ownedChars[id];
  persist();
}

export const charPowerMul = (id) => charMul(id, charLevel(id) || 1);

/* ---------------- 장비 · 스킬 ---------------- */
export const gearHas = (id) => !!state.gear.owned[id];
export const gearLv = (id) => (state.gear.owned[id] ? state.gear.owned[id].lv : 0);

export function addGear(id) {
  if (!state.gear.owned[id]) state.gear.owned[id] = { lv: 1 };
  else state.gear.owned[id].lv = Math.min(15, state.gear.owned[id].lv + 1);
  state.codex.gear[id] = true;
  persist();
}

export function equipGear(id) {
  const g = GEAR_BY_ID[id];
  if (!g || !gearHas(id)) return false;
  state.gear.equipped[g.slot] = id;
  persist();
  return true;
}
export function unequipGear(slot) {
  state.gear.equipped[slot] = null;
  persist();
}

export const skillHas = (id) => !!state.skills.owned[id];
export function addSkill(id) {
  if (!state.skills.owned[id]) {
    state.skills.owned[id] = 1;
    const empty = state.skills.slots.indexOf(null);
    if (empty >= 0) state.skills.slots[empty] = id;
  } else {
    state.skills.owned[id] = Math.min(10, state.skills.owned[id] + 1);
  }
  state.codex.skills[id] = true;
  persist();
}
export function equipSkill(id, slot) {
  if (!skillHas(id)) return false;
  const cur = state.skills.slots.indexOf(id);
  if (cur >= 0) state.skills.slots[cur] = null;
  state.skills.slots[slot] = id;
  persist();
  return true;
}
export function unequipSkill(slot) {
  state.skills.slots[slot] = null;
  persist();
}

/* ---------------- 도감 ---------------- */
export function codexCount() {
  return CHARS.filter((c) => state.ownedChars[c.id]).length
    + Object.keys(state.gear.owned).length
    + Object.keys(state.skills.owned).length;
}
export const CODEX_MAX = CHARS.length + 30 + 12;

export const CODEX_TIERS = [
  { n: 6, txt: '공격력 +2%', atk: 0.02 },
  { n: 12, txt: '최대 체력 +3%', hp: 0.03 },
  { n: 20, txt: '별 조각 +5%', shard: 0.05 },
  { n: 28, txt: '공격력 +3% · 치명타 +2%', atk: 0.03, crit: 2 },
  { n: 36, txt: '최대 체력 +4%', hp: 0.04 },
  { n: 44, txt: '공격력 +4% · 체력 +3%', atk: 0.04, hp: 0.03 },
  { n: 52, txt: '전 능력치 +6% · 별 조각 +8%', atk: 0.06, hp: 0.06, shard: 0.08 },
];

export function codexBonus() {
  const n = codexCount();
  const b = { atk: 0, hp: 0, crit: 0, shard: 0, pen: 0 };
  for (const t of CODEX_TIERS) {
    if (n >= t.n) {
      b.atk += t.atk || 0; b.hp += t.hp || 0; b.crit += t.crit || 0; b.shard += t.shard || 0;
    }
  }
  return b;
}

/* ---------------- 스테이지 ---------------- */
export const stageMax = () => state.stageMax;
export function clearStage(n) {
  if (!state.cleared.includes(n)) state.cleared.push(n);
  state.stageMax = Math.max(state.stageMax, Math.min(26, n + 1));
  persist();
}
export const stageCleared = (n) => state.cleared.includes(n);

/* ---------------- 키 · 스킨 ---------------- */
export const hasKey = (id) => !!state.keys[id];
export function grantKey(id) {
  if (state.keys[id]) return false;
  state.keys[id] = true; persist(); return true;
}

export const skinOwned = (id) => state.skins.owned.includes(id);
export function ownSkin(id) {
  if (!state.skins.owned.includes(id)) { state.skins.owned.push(id); persist(); }
}
export function setSkin(id) {
  if (!state.skins.owned.includes(id)) return false;
  state.skins.current = id;
  persist();
  return true;
}

/* ---------------- 전투 능력치 ---------------- */
export function playerStats() {
  const id = state.char;
  const c = CHAR_BY_ID[id] || CHAR_BY_ID.dumplingcat;
  const mul = charPowerMul(id);
  const eff = c.eff || {};
  let atk = 40 * mul;
  let hp = 250 * mul;
  let def = 5 * mul;
  let crit = 8;
  let luck = 0;

  atk *= 1 + (eff.atk || 0);
  hp *= 1 + (eff.hp || 0);
  crit += eff.crit || 0;
  luck += eff.luck || 0;

  for (const slot of ['weapon', 'armor', 'acc']) {
    const gid = state.gear.equipped[slot];
    const g = GEAR_BY_ID[gid];
    if (!g) continue;
    const m = gearMul(gearLv(gid));
    atk += (g.stats.atk || 0) * m;
    hp += (g.stats.hp || 0) * m;
    def += (g.stats.def || 0) * m;
    crit += (g.stats.crit || 0) * m;
    luck += (g.stats.luck || 0) * m;
  }

  const cb = codexBonus();
  atk *= 1 + cb.atk; hp *= 1 + cb.hp; crit += cb.crit;

  return {
    atk: Math.round(atk), hp: Math.round(hp), def: Math.round(def), crit: Math.round(crit), luck: Math.round(luck),
    red: eff.red || 0, lifesteal: 0, shardGain: 1 + (eff.shardGain || 0) + cb.shard,
    goldGain: 1 + (eff.gold || 0), healOnWin: eff.healOnWin || 0, skillDmg: 1 + (eff.skillDmg || 0),
    mgBonus: eff.mgBonus || 0, tileBonus: eff.tileBonus || 0, startGold: eff.startGold || 0,
  };
}

export function addCodexChar(id) { state.codex.chars[id] = true; persist(); }

export function stageReward(n) {
  const st = STAGES[n - 1];
  const first = !stageCleared(n);
  return {
    gold: st.gold + (first ? st.firstGold : 0),
    shards: Math.round((st.shards + (first ? st.firstShards : 0))),
    first,
  };
}
