/* 1단계 기본 장비 세트 — 3슬롯 × 12종 = 36종
   2단계에서 정식 309종(신화 3·초월 3 포함)으로 확장한다. */
export const SLOTS = [
  { key: 'weapon', name: '무기', ico: 'i-sword' },
  { key: 'armor', name: '갑옷', ico: 'i-helm' },
  { key: 'acc', name: '장신구', ico: 'i-clover' },
];

export const RARITY = {
  common: { key: 'common', name: '일반', color: '#9fb0c4', mult: 1.0 },
  rare: { key: 'rare', name: '희귀', color: '#5fb8ff', mult: 1.35 },
  hero: { key: 'hero', name: '영웅', color: '#c88cff', mult: 1.8 },
  legend: { key: 'legend', name: '전설', color: '#ffc247', mult: 2.5 },
};
export const RARITY_ORDER = ['common', 'rare', 'hero', 'legend'];
export const EQ_MAX = 15;
export const EQ_DRAW_COST = { 1: 60, 10: 540 };

const WORDS = {
  weapon: [
    ['나무 회초리', 'common'], ['견습생의 검', 'common'], ['사냥꾼의 단검', 'common'], ['철제 장검', 'common'],
    ['은빛 창', 'rare'], ['서리 검', 'rare'], ['화염 도끼', 'rare'], ['폭풍의 쌍검', 'hero'],
    ['용의 송곳니', 'hero'], ['천둥 심판자', 'legend'],
  ],
  armor: [
    ['여행자 조끼', 'common'], ['가죽 갑옷', 'common'], ['사슬 조끼', 'common'], ['철제 판금', 'common'],
    ['기사의 갑주', 'rare'], ['서리 비늘갑', 'rare'], ['화염 망토', 'rare'], ['폭풍의 경갑', 'hero'],
    ['용비늘 갑주', 'hero'], ['천상의 성의', 'legend'],
  ],
  acc: [
    ['행운의 동전', 'common'], ['나무 목걸이', 'common'], ['은빛 반지', 'common'], ['여행자의 부적', 'common'],
    ['별빛 펜던트', 'rare'], ['수정 구슬', 'rare'], ['불꽃 인장', 'rare'], ['폭풍의 깃털', 'hero'],
    ['용의 심장', 'hero'], ['창세의 왕관', 'legend'],
  ],
};

function statFor(slot, rarity, i) {
  const m = RARITY[rarity].mult * (1 + i * 0.04);
  if (slot === 'weapon') return { atk: Math.round(10 * m), crit: Math.round(2 * m) };
  if (slot === 'armor') return { hp: Math.round(60 * m), def: Math.round(6 * m) };
  return { atk: Math.round(4 * m), hp: Math.round(25 * m), luck: Math.round(1 * m) };
}

export const GEAR = SLOTS.flatMap((slot) =>
  WORDS[slot.key].map(([name, rarity], i) => ({
    id: `${slot.key}-${i}`,
    slot: slot.key,
    name,
    rarity,
    stats: statFor(slot.key, rarity, i),
    order: RARITY_ORDER.indexOf(rarity),
  })),
);
export const GEAR_BY_ID = Object.fromEntries(GEAR.map((g) => [g.id, g]));

export const gearUpgradeCost = (rarity, lv) => Math.round(40 * RARITY[rarity].mult * Math.pow(1.28, lv - 1));
export const gearMul = (lv) => 1 + 0.1 * (Math.max(1, lv) - 1);
export const gearStatText = (g, lv = 1) => {
  const m = gearMul(lv);
  const out = [];
  if (g.stats.atk) out.push(`공격 +${Math.round(g.stats.atk * m)}`);
  if (g.stats.def) out.push(`방어 +${Math.round(g.stats.def * m)}`);
  if (g.stats.hp) out.push(`체력 +${Math.round(g.stats.hp * m)}`);
  if (g.stats.crit) out.push(`치명타 +${Math.round(g.stats.crit * m)}%`);
  if (g.stats.luck) out.push(`행운 +${Math.round(g.stats.luck * m)}`);
  return out.join(' · ');
};

export function rollGearRarity(bonus = 0) {
  const r = Math.random() * 100 - bonus;
  if (r < 3) return 'legend';
  if (r < 13) return 'hero';
  if (r < 40) return 'rare';
  return 'common';
}
export function randomGear(bonus = 0) {
  const rarity = rollGearRarity(bonus);
  const pool = GEAR.filter((g) => g.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)].id;
}
