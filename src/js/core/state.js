import { CHARS, CHAR_BY_ID, CHAR_MAX_LV, CHAR_CARD_NEED, CHAR_TIER, charMul } from '../data/chars.js?v=20261222_23';
import { GEAR_BY_ID, gearMul, RARITY, migrateGearId } from '../data/gear.js?v=20261222_23';
import { SKILL_BY_ID, skillMul } from '../data/skills.js?v=20261222_23';
import { CLASSES } from '../data/skills2.js?v=20261222_23';
import { ITEM_DEFAULTS, ITEM_IDS, ITEM_MAX } from '../data/items.js?v=20261222_23';
import { DEFAULT_SKIN } from '../data/skins.js?v=20261222_23';
import { STAGES, lapsOf, zoneOf, partOf } from '../data/stages.js?v=20261222_23';
import { PART_INFO } from '../data/world.js?v=20261222_23';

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
    stones: 12,         // 강화석 (2단계 · 장비 분해로 획득)
    seen: {},           // 도감 열람 기록
  },
  /* ---- 2단계 ---- */
  cls: 'none',          // none · berserker · mage · guardian · swordSaint · starSage · eternalKnight
  clsHistory: [],       // 전직 이력
  adventure: { lv: 1, exp: 0 },   // 모험 레벨 (상한 30/60/100)
  part: { unlocked: { 1: true, 2: false, 3: false }, seen: { 1: true, 2: false, 3: false } },
  arena: {
    rating: 0, wins: 0, losses: 0, streak: 0, best: 0, mode: '1v1',
    weekly: [],          // [{ week, rank, rating, reward }]
    week: null,          // 현재 주차 키
    claimedWeek: null,
    history: [],         // 최근 대전 기록
  },
  room: {
    slots: { center: null, case1: null, case2: null, stand1: null, stand2: null, wall1: null, wall2: null, floor1: null },
    decor: [],           // 서버 유일 장식 보유 목록
    likes: 0, likedToday: null,
    guestbook: [],       // [{ id, name, text, at }]
    visits: 0,
    notes: [],           // 친구 쪽지 [{ id, to, from, text, at, read }]
    friends: [],
  },
  skills: { owned: { slash: 1, heal: 1 }, slots: ['slash', 'heal', null, null], fieldSlots: ['slash', 'heal', 'haste', 'firebolt', 'shield'] },
  codex: { chars: {}, gear: {}, skills: {} },
  skins: { owned: [DEFAULT_SKIN], current: DEFAULT_SKIN, seen: {} },
  keys: {},
  expedition: { active: null, done: 0 },
  attendance: { last: null, streak: 0, claimed: 0 },
  mail: { read: [], claimed: [] },
  stats: { runs: 0, wins: 0, minigames: 0, minigameWins: 0, rolls: 0, bosses: 0 },
  settings: { sfx: true, autoBattle: true, reduceMotion: false },
  testUnlock: false,    // 테스트용 올언락 모드 적용 여부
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
    migrateSave(state);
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

/* 1단계 세이브 → 2단계 세이브 (장비 id 이전 · 파트 개방 동기화) */
function migrateSave(s) {
  if (!s.gear) return;
  const owned = s.gear.owned || {};
  const next = {};
  let moved = 0;
  for (const [id, v] of Object.entries(owned)) {
    const nid = migrateGearId(id);
    if (nid !== id) moved += 1;
    if (!GEAR_BY_ID[nid]) { continue; }
    next[nid] = next[nid] && next[nid].lv > (v.lv || 1) ? next[nid] : { lv: v.lv || 1 };
  }
  s.gear.owned = next;
  for (const slot of ['weapon', 'armor', 'acc']) {
    const eq = s.gear.equipped?.[slot];
    if (eq) {
      const nid = migrateGearId(eq);
      s.gear.equipped[slot] = GEAR_BY_ID[nid] ? nid : null;
    }
  }
  if (moved) s.gear.stones = (s.gear.stones || 0) + moved * 2;
  if (s.stageMax > 26) s.part.unlocked[2] = true;
  if (s.stageMax > 50) s.part.unlocked[3] = true;
  if (!s.skills.slots) s.skills.slots = ['slash', 'heal', null, null];
  normalizeFieldSlots(s.skills);
}

/* ---------------- 원정탐험 전용 스킬 슬롯 (3칸) ---------------- */
export const FIELD_SLOT_COUNT = 5;
export const FIELD_SLOT_DEFAULT = ['slash', 'heal', 'haste', 'firebolt', 'shield'];
/* 기존 세이브에 fieldSlots가 없거나 깨져 있으면 기본 3개 스킬로 안전하게 채운다 */
export function normalizeFieldSlots(skills = state.skills) {
  if (!skills) return;
  const arr = Array.isArray(skills.fieldSlots) ? skills.fieldSlots.slice(0, FIELD_SLOT_COUNT) : [];
  const out = [];
  for (let i = 0; i < FIELD_SLOT_COUNT; i++) {
    const id = arr[i];
    out.push(id && SKILL_BY_ID[id] ? id : null);
  }
  /* 비어 있는 칸은 기본 3개 스킬로 채운다 (이미 쓰고 있으면 건너뜀) */
  for (let i = 0; i < FIELD_SLOT_COUNT; i++) {
    if (!out[i]) out[i] = FIELD_SLOT_DEFAULT[i];
  }
  skills.fieldSlots = out;
  return skills.fieldSlots;
}

/* 세이브 호환 — 스킬 데이터 SKILL_BY_ID는 skills.js(→skills2 재수출)에서 가져온다 */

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
  const cur = state.items[id] || 0;
  /* 일반 플레이는 ITEM_MAX(9) 상한 — 테스트 올언락으로 상한을 넘긴 수량은 깎지 않는다 */
  state.items[id] = Math.min(Math.max(ITEM_MAX, cur), cur + n);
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

/* 원정탐험 전용 슬롯 (3칸) — 보드/일반 전투 슬롯과 완전히 분리 저장 */
export function equipFieldSkill(id, slot) {
  if (!skillHas(id)) return false;
  if (slot < 0 || slot >= FIELD_SLOT_COUNT) return false;
  if (!Array.isArray(state.skills.fieldSlots) || state.skills.fieldSlots.length !== FIELD_SLOT_COUNT) {
    normalizeFieldSlots(state.skills);
  }
  const cur = state.skills.fieldSlots.indexOf(id);
  if (cur >= 0) state.skills.fieldSlots[cur] = null;
  state.skills.fieldSlots[slot] = id;
  normalizeFieldSlots(state.skills);
  persist();
  return true;
}
export function unequipFieldSkill(slot) {
  if (!Array.isArray(state.skills.fieldSlots)) normalizeFieldSlots(state.skills);
  if (slot < 0 || slot >= FIELD_SLOT_COUNT) return;
  /* 직접 비운 칸은 null로 두지 않고 기본 스킬로 되돌리지 않기 위해 "비어 있음"을 유지한다 */
  state.skills.fieldSlots[slot] = null;
  persist();
}
/* 필드 슬롯 표시용 — null 칸은 기본 스킬로 대체 표시(필드에서는 기본 3종으로 동작) */
export function fieldSlotSkillId(slot) {
  const arr = Array.isArray(state.skills.fieldSlots) ? state.skills.fieldSlots : [];
  return arr[slot] || FIELD_SLOT_DEFAULT[slot] || null;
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

/* ---------------- 스테이지 (1~3부 74) ---------------- */
export const stageMax = () => state.stageMax;
export const TOTAL_STAGE = 74;

export function clearStage(n) {
  const wasFirst = !state.cleared.includes(n);
  if (wasFirst) state.cleared.push(n);
  state.stageMax = Math.max(state.stageMax, Math.min(TOTAL_STAGE, n + 1));
  if (wasFirst) {
    gainExp(Math.round(12 + n * 2.6));
    const stage = STAGES[n - 1];
    if (stage && stage.boss) {
      const part = stage.part;
      if (part === 1 && n === 26) unlockPart(2);
      if (part === 2 && n === 50) unlockPart(3);
    }
  }
  persist();
}
export const stageCleared = (n) => state.cleared.includes(n);

/* ---------------- 모험 레벨 · 파트 개방 ---------------- */
export const levelCap = () => PART_INFO[partOf(Math.min(TOTAL_STAGE, state.stageMax))]?.cap || 30;
export function expToNext(lv = state.adventure.lv) {
  return Math.round(60 + lv * 46 * (1 + lv / 40));
}
export function gainExp(n) {
  state.adventure.exp += n;
  while (state.adventure.lv < levelCap() && state.adventure.exp >= expToNext()) {
    state.adventure.exp -= expToNext();
    state.adventure.lv += 1;
  }
  if (state.adventure.lv >= levelCap()) state.adventure.exp = Math.min(state.adventure.exp, expToNext());
  persist();
}
export function unlockPart(p) {
  if (state.part.unlocked[p]) return false;
  state.part.unlocked[p] = true;
  state.part.seen[p] = true;
  persist();
  return true;
}
export const partUnlocked = (p) => !!state.part.unlocked[p];
export const advLevel = () => state.adventure.lv;
export const advMul = () => 1 + (state.adventure.lv - 1) * 0.045;
export const enemyMul = (stage) => {
  const st = STAGES[stage - 1];
  if (!st) return 1;
  return 1 + (st.recLevel - 1) * 0.055 + (st.part - 1) * 0.35;
};
export const lapsOfStage = (stage) => lapsOf(stage);
export const zoneOfStage = (stage) => zoneOf(stage);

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

  /* 2단계 — 모험 레벨 + 직업 보정 */
  const am = advMul();
  atk *= am; hp *= am; def *= 1 + (am - 1) * 0.6;
  const clsBonus = { berserker: { atk: .14, crit: 5 }, mage: { atk: .1, hp: -.04 }, guardian: { hp: .16, def: .2 } };
  const cb2 = clsBonus[state.cls]
    || (CLASSES[state.cls]?.parent === 'berserker' ? { atk: .26, crit: 9 }
      : CLASSES[state.cls]?.parent === 'mage' ? { atk: .2, hp: -.02 }
        : CLASSES[state.cls]?.parent === 'guardian' ? { hp: .26, def: .32 }
          : null);
  if (cb2) {
    atk *= 1 + (cb2.atk || 0); hp *= 1 + (cb2.hp || 0);
    def *= 1 + (cb2.def || 0); crit += cb2.crit || 0;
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
