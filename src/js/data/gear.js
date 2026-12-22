/* 장비 카탈로그 — 2단계 315종(gear2.js)을 정식 카탈로그로 사용한다.
   기존 1단계 코드와의 호환을 위해 이름을 그대로 다시 내보낸다. */
export * from './gear2.js?v=20261222_11';

import {
  GEAR2, GEAR2_BY_ID, RARITY2, RARITY2_ORDER, SLOTS2,
  gear2Mul, gear2StatText, EQ2_MAX, EQ2_DRAW_COST, randomGear2, enhanceCost,
} from './gear2.js?v=20261222_11';

export const GEAR = GEAR2;
export const GEAR_BY_ID = GEAR2_BY_ID;
export const RARITY = RARITY2;
export const RARITY_ORDER = RARITY2_ORDER;
export const SLOTS = SLOTS2;
export const EQ_MAX = EQ2_MAX;
export const EQ_DRAW_COST = EQ2_DRAW_COST;
export const gearMul = gear2Mul;
export const gearStatText = gear2StatText;
export const randomGear = randomGear2;

/* 1단계 시그니처(등급, 레벨) → 골드만 돌려주는 옛 함수 */
export const gearUpgradeCost = (rarity, lv) => Math.round(40 * (RARITY2[rarity]?.mult || 1) * Math.pow(1.28, lv - 1));
export const gearEnhanceCost = (g, lv) => enhanceCost(g, lv);

/* 1단계 장비 id(weapon-0 …) → 2단계 id 로 옮기는 매핑 */
const legacyMap = (() => {
  const map = {};
  const pool = (slot, rarity) => GEAR2.filter((g) => g.slot === slot && g.rarity === rarity);
  const order = {
    weapon: ['common', 'common', 'common', 'common', 'rare', 'rare', 'rare', 'hero', 'hero', 'legend'],
    armor: ['common', 'common', 'common', 'common', 'rare', 'rare', 'rare', 'hero', 'hero', 'legend'],
    acc: ['common', 'common', 'common', 'common', 'rare', 'rare', 'rare', 'hero', 'hero', 'legend'],
  };
  for (const slot of ['weapon', 'armor', 'acc']) {
    order[slot].forEach((rarity, i) => {
      const list = pool(slot, rarity);
      const pickd = list[Math.min(list.length - 1, i)];
      map[`${slot}-${i}`] = pickd.id;
    });
  }
  return map;
})();
export const migrateGearId = (id) => legacyMap[id] || id;
