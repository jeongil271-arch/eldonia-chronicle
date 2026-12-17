/* 1단계 기본 스킬 세트 — 12종 자동 발동 스킬
   2단계에서 120종(1부 공통 30 · 2부 직업별 60 · 3부 초월 30)으로 확장한다. */
export const SKILL_SLOTS = 4;
export const SK_MAX = 10;
export const SK_DRAW_COST = { 1: 70, 10: 630 };

const def = (id, name, ico, rarity, type, dmg, hits, cd, desc, fx) =>
  ({ id, name, ico, rarity, type, dmg, hits, cd, desc, fx });

export const SKILLS = [
  def('slash', '회전 검기', 'i-sword', 'common', '근접 광역', 1.10, 2, 3, '전체 적에게 2회 베기', 'slash'),
  def('pierce', '관통 찌르기', 'i-sword', 'common', '단일', 1.60, 1, 3, '방어를 무시하는 일격', 'pierce'),
  def('firebolt', '불꽃탄', 'i-fire', 'common', '단일', 1.45, 1, 3, '불꽃을 날려 화상 입히기', 'fire'),
  def('icelance', '얼음 창', 'i-snow', 'rare', '단일', 1.35, 2, 4, '얼음 창 2연타 · 한기 부여', 'ice'),
  def('chain', '연쇄 번개', 'i-bolt', 'rare', '광역', 1.00, 3, 4, '적을 튕기며 3연속 낙뢰', 'lightning'),
  def('meteor', '유성 낙하', 'i-fire', 'hero', '전체', 2.10, 1, 5, '거대 유성이 전장을 덮친다', 'meteor'),
  def('heal', '치유의 빛', 'i-heart', 'common', '회복', 0, 1, 4, '최대 체력 22% 회복', 'heal'),
  def('shield', '철벽 방어', 'i-helm', 'rare', '보조', 0, 1, 4, '2턴간 받는 피해 35% 감소', 'shield'),
  def('haste', '민첩 강화', 'i-clover', 'common', '보조', 0, 1, 5, '2턴간 공격력 +30%', 'buff'),
  def('purify', '정화의 성가', 'i-mint', 'rare', '보조', 0, 1, 5, '상태이상 해제 + 1회 면역', 'purify'),
  def('supernova', '초신성 폭발', 'i-shard', 'hero', '전체', 2.60, 1, 6, '성운의 빛으로 전장을 소거', 'supernova'),
  def('genesis', '창세의 일격', 'i-crown', 'legend', '전체', 3.40, 2, 7, '태초의 힘으로 2회 강타', 'genesis'),
];
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const SKILL_COST = { common: 10, rare: 16, hero: 24, legend: 36 };
export const skillUpCost = (rarity, lv) => Math.round((SKILL_COST[rarity] || 12) * Math.pow(1.3, lv - 1));
export const skillMul = (lv) => 1 + 0.12 * (Math.max(1, lv) - 1);
export const skillDmg = (s, lv) => Math.round(s.dmg * skillMul(lv) * 100) / 100;
export const skillCd = (s, lv, chill = false) => Math.max(2, s.cd - (Math.floor((lv - 1) / 3)) + (chill ? 1 : 0));

export function randomSkill() {
  const r = Math.random() * 100;
  const rarity = r < 8 ? 'legend' : r < 28 ? 'hero' : r < 62 ? 'rare' : 'common';
  const pool = SKILLS.filter((s) => s.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)].id;
}
