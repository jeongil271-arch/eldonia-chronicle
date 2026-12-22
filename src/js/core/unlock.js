/* =========================================================
   테스트용 한시적 올언락 모드
   - URL `?unlock=1` 접속 또는 설정 모달의 [🧪 테스트 올언락 켜기]
   - 골드 9,999,999 · 별 조각 99,999
   - 신수 14종 전원 보유(전설 3 + 초월 《성운 창세룡》) · Lv.5 · 카드 10장
   - 장비 315종 전부 보유 + 강화석 9,999 + 소모품 5종 각 99개
   - 스킬 120종 전부 해금(Lv.10) · 3갈래 전직 자유 선택(74스테이지 개방)
   - 보드 스킨 20종 전부 보유
   - 1~3부 74스테이지 · 원정 13지역 · 분기 열쇠 3종 전부 개방
   - 마이룸 서버 유일 장식 10종 보유(테스트 전시 가능)
   - 설정의 [일반 세이브로 초기화]로 언제든 일반 초기 상태로 복귀
   ========================================================= */
import { state, persist, normalizeFieldSlots } from './state.js?v=20261222_25';
import { CHARS, CHAR_MAX_LV } from '../data/chars.js?v=20261222_25';
import { GEAR2 } from '../data/gear2.js?v=20261222_25';
import { SKILLS2, SK_MAX } from '../data/skills2.js?v=20261222_25';
import { ITEM_IDS } from '../data/items.js?v=20261222_25';
import { SKINS } from '../data/skins.js?v=20261222_25';
import { TOTAL_STAGES, PART_INFO, KEYS } from '../data/world.js?v=20261222_25';
import { UNIQUE_DECOR } from '../scenes/room2.js?v=20261222_25';

export const UNLOCK_GOLD = 9999999;
export const UNLOCK_SHARDS = 99999;
export const UNLOCK_STONES = 9999;
export const UNLOCK_ITEMS = 99;
export const UNLOCK_ADV_LV = 100;

export const isTestUnlocked = () => !!state.testUnlock;

export function applyTestUnlock() {
  state.testUnlock = true;

  /* 재화 */
  state.gold = UNLOCK_GOLD;
  state.shards = UNLOCK_SHARDS;

  /* 신수 14종 전원 보유 — Lv.5(최대) · 카드 10장 */
  state.ownedChars = state.ownedChars || {};
  state.charCards = state.charCards || {};
  state.codex = state.codex || { chars: {}, gear: {}, skills: {} };
  state.codex.chars = state.codex.chars || {};
  CHARS.forEach((c) => {
    state.ownedChars[c.id] = CHAR_MAX_LV;
    state.charCards[c.id] = 10;
    state.codex.chars[c.id] = true;
  });
  if (!CHARS.some((c) => c.id === state.char)) state.char = CHARS[0].id;

  /* 장비 315종 전부 보유 + 강화석 9,999 */
  state.gear = state.gear || {};
  state.gear.owned = {};
  state.codex.gear = {};
  GEAR2.forEach((g) => {
    state.gear.owned[g.id] = { lv: 1 };
    state.codex.gear[g.id] = true;
  });
  state.gear.stones = UNLOCK_STONES;
  state.gear.equipped = state.gear.equipped || { weapon: null, armor: null, acc: null };

  /* 소모품 5종 각 99개 */
  state.items = state.items || {};
  ITEM_IDS.forEach((id) => { state.items[id] = UNLOCK_ITEMS; });

  /* 스킬 120종 전부 해금 */
  state.skills = state.skills || { owned: {}, slots: ['slash', 'heal', null, null] };
  state.skills.owned = {};
  state.codex.skills = {};
  SKILLS2.forEach((s) => {
    state.skills.owned[s.id] = SK_MAX;
    state.codex.skills[s.id] = true;
  });
  if (!Array.isArray(state.skills.slots) || state.skills.slots.length < 4) {
    state.skills.slots = ['slash', 'heal', null, null];
  }
  /* 원정탐험 전용 스킬 슬롯 3칸 — 없으면 기본 3종, 있으면 그대로 유지 */
  normalizeFieldSlots(state.skills);

  /* 보드 스킨 20종 전부 보유 */
  state.skins = state.skins || {};
  state.skins.owned = SKINS.map((s) => s.id);
  if (!state.skins.owned.includes(state.skins.current)) state.skins.current = SKINS[0].id;

  /* 1~3부 74스테이지 · 3부 전부 개방 + 분기 열쇠 3종 */
  state.stageMax = TOTAL_STAGES;
  state.part = state.part || { unlocked: {}, seen: {} };
  state.part.unlocked = {};
  state.part.seen = {};
  for (const p of Object.keys(PART_INFO)) {
    state.part.unlocked[p] = true;
    state.part.seen[p] = true;
  }
  state.keys = {};
  Object.keys(KEYS).forEach((k) => { state.keys[k] = true; });

  /* 모험 레벨 — 3부 상한 100 */
  state.adventure = { lv: UNLOCK_ADV_LV, exp: 0 };

  /* 마이룸 서버 유일 장식 10종 보유 */
  state.room = state.room || {};
  state.room.decor = UNIQUE_DECOR.map((d) => d.id);

  persist(true);
  return state;
}
