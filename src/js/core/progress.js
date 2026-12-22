/* =========================================================
   2단계 성장 시스템 — 강화석 · 장비 분해/강화 · 전직
   ========================================================= */
import { state, persist, addGold } from './state.js?v=20261222_23';
import {
  GEAR2_BY_ID, RARITY2, EQ2_MAX, enhanceCost, enhanceRate, gear2StatText, gear2Power,
} from '../data/gear2.js?v=20261222_23';
import { CLASSES, SKILLS2, canUseSkill } from '../data/skills2.js?v=20261222_23';

/* ---------------- 강화석 ---------------- */
export const stones = () => state.gear.stones || 0;
export function addStones(n) {
  state.gear.stones = Math.max(0, (state.gear.stones || 0) + Math.round(n));
  persist();
  return state.gear.stones;
}
export function spendStones(n) {
  if ((state.gear.stones || 0) < n) return false;
  state.gear.stones -= n;
  persist();
  return true;
}

/* ---------------- 장비 보유 현황 ---------------- */
export const g2 = (id) => GEAR2_BY_ID[id] || null;
export const g2lv = (id) => (state.gear.owned[id]?.lv || 0);
export const g2has = (id) => !!state.gear.owned[id];
export const g2equippedIn = (id) => Object.values(state.gear.equipped).includes(id);
export const g2ownedList = () => Object.keys(state.gear.owned).filter((id) => GEAR2_BY_ID[id]);

export function toggleEquip(id) {
  const g = g2(id);
  if (!g || !g2has(id)) return { ok: false, msg: '보유하지 않은 장비입니다' };
  if (state.gear.equipped[g.slot] === id) {
    state.gear.equipped[g.slot] = null;
    persist();
    return { ok: true, equipped: false };
  }
  state.gear.equipped[g.slot] = id;
  state.gear.seen[id] = true;
  persist();
  return { ok: true, equipped: true };
}

/* ---------------- 분해 ---------------- */
export function dismantle(id) {
  const g = g2(id);
  if (!g || !g2has(id)) return { ok: false, msg: '보유하지 않은 장비입니다' };
  if (g2equippedIn(id)) return { ok: false, msg: '장착 중인 장비는 분해할 수 없습니다' };
  const lv = g2lv(id);
  const r = RARITY2[g.rarity];
  const gain = Math.round(r.stones * (1 + (lv - 1) * 0.35));
  delete state.gear.owned[id];
  addStones(gain);
  persist();
  return { ok: true, gained: gain, name: g.name };
}

/* ---------------- 강화 (+1 ~ +15) ---------------- */
export function enhance(id) {
  const g = g2(id);
  if (!g || !g2has(id)) return { ok: false, msg: '보유하지 않은 장비입니다' };
  const lv = g2lv(id);
  const cap = Math.min(EQ2_MAX, RARITY2[g.rarity].maxLv + 0);
  if (lv >= EQ2_MAX) return { ok: false, msg: '이미 최대 강화입니다' };
  if (lv >= cap) return { ok: false, msg: `${RARITY2[g.rarity].name} 등급은 +${cap}까지 강화할 수 있습니다` };
  const cost = enhanceCost(g, lv);
  if ((state.gear.stones || 0) < cost.stones) return { ok: false, msg: `강화석이 ${cost.stones - stones()}개 부족합니다` };
  if (state.gold < cost.gold) return { ok: false, msg: '골드가 부족합니다' };
  state.gear.stones -= cost.stones;
  state.gold -= cost.gold;
  const rate = enhanceRate(lv);
  const success = Math.random() < rate;
  if (success) state.gear.owned[id].lv = lv + 1;
  persist();
  return { ok: true, success, rate, before: lv, after: g2lv(id), cost };
}

/* ---------------- 전직 ---------------- */
export const CLASS_COST = { berserker: 8000, mage: 8000, guardian: 8000 };
export const TRANSCEND_COST = { swordSaint: 60000, starSage: 60000, eternalKnight: 60000 };

export const canTranscend = () => state.stageMax > 50;

export function setClass(cls) {
  const info = CLASSES[cls];
  if (!info) return { ok: false, msg: '알 수 없는 직업입니다' };
  if (state.cls === cls) return { ok: false, msg: '이미 그 직업입니다' };
  // 2부 전직 → 3부 초월
  if (info.parent) {
    if (!canTranscend()) return { ok: false, msg: '3부(51스테이지)를 열어야 초월할 수 있습니다' };
    if (state.cls !== info.parent) return { ok: false, msg: `${CLASSES[info.parent].name} 상태에서만 초월할 수 있습니다` };
    const cost = TRANSCEND_COST[cls];
    if (state.gold < cost) return { ok: false, msg: '골드가 부족합니다' };
    state.gold -= cost;
  } else {
    if (state.stageMax <= 26) return { ok: false, msg: '2부(27스테이지)를 열어야 전직할 수 있습니다' };
    const cost = CLASS_COST[cls] || 8000;
    if (state.gold < cost) return { ok: false, msg: '골드가 부족합니다' };
    state.gold -= cost;
  }
  state.clsHistory.push({ cls, at: Date.now() });
  state.cls = cls;
  // 직업이 바뀌면 사용할 수 없는 스킬은 슬롯에서 내린다
  state.skills.slots = state.skills.slots.map((id) => (id && canUseSkill(SKILLS2.find((s) => s.id === id), cls) ? id : null));
  if (Array.isArray(state.skills.fieldSlots)) {
    state.skills.fieldSlots = state.skills.fieldSlots.map((id) => (id && canUseSkill(SKILLS2.find((s) => s.id === id), cls) ? id : null));
  }
  persist();
  return { ok: true, cls };
}

/* 전직 초기화 — 미전직으로 되돌리고 비용의 60% 환급 */
export function resetClass() {
  if (state.cls === 'none') return { ok: false, msg: '이미 미전직 상태입니다' };
  const cur = state.cls;
  const parent = CLASSES[cur]?.parent;
  const paid = parent ? TRANSCEND_COST[cur] : (CLASS_COST[cur] || 0);
  const refund = Math.round(paid * 0.6);
  state.cls = parent || 'none';
  addGold(refund);
  state.skills.slots = state.skills.slots.map((id) => (id && canUseSkill(SKILLS2.find((s) => s.id === id), state.cls) ? id : null));
  if (Array.isArray(state.skills.fieldSlots)) {
    state.skills.fieldSlots = state.skills.fieldSlots.map((id) => (id && canUseSkill(SKILLS2.find((s) => s.id === id), state.cls) ? id : null));
  }
  persist();
  return { ok: true, refund, cls: state.cls };
}

/* 직업별 사용 가능 스킬 묶음 */
export function classSkills(cls = state.cls, part = 2) {
  return SKILLS2.filter((s) => s.part <= part && canUseSkill(s, cls));
}

/* 장비 요약 — 마이룸/아레나 표시용 */
export function equippedSummary() {
  return ['weapon', 'armor', 'acc'].map((slot) => {
    const id = state.gear.equipped[slot];
    const g = g2(id);
    return g ? { slot, id, name: g.name, lv: g2lv(id), rarity: g.rarity, power: gear2Power(g, g2lv(id)), text: gear2StatText(g, g2lv(id)) } : { slot, id: null };
  });
}
