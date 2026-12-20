/* =========================================================
   2단계 정식 장비 315종
   - 부위 3(무기·갑옷·장신구) × [일반 60 · 희귀 30 · 영웅 10 · 전설 3] = 309종
   - 2부 신화 3종(부위별 1) + 3부 초월 3종(부위별 1) = 6종
   - 합계 315종 · 분해 → 강화석 · 강화 +1 ~ +15
   아이콘은 시안 컷아웃(assets/ui/gear_*.webp · gart_*.webp)을 그대로 쓰고
   등급 테두리(.r-*)를 조합해 315종을 표현한다.
   ========================================================= */

export const SLOTS2 = [
  { key: 'weapon', name: '무기', ico: 'i-sword' },
  { key: 'armor', name: '갑옷', ico: 'i-helm' },
  { key: 'acc', name: '장신구', ico: 'i-clover' },
];

export const RARITY2 = {
  common:    { key: 'common',    name: '일반', color: '#9fb0c4', mult: 1.00, stones: 1,   order: 0, maxLv: 5  },
  rare:      { key: 'rare',      name: '희귀', color: '#5fb8ff', mult: 1.38, stones: 3,   order: 1, maxLv: 8  },
  hero:      { key: 'hero',      name: '영웅', color: '#c88cff', mult: 1.92, stones: 9,   order: 2, maxLv: 11 },
  legend:    { key: 'legend',    name: '전설', color: '#ffc247', mult: 2.70, stones: 24,  order: 3, maxLv: 13 },
  myth:      { key: 'myth',      name: '신화', color: '#ff7ad9', mult: 3.70, stones: 70,  order: 4, maxLv: 14 },
  transcend: { key: 'transcend', name: '초월', color: '#7ef2ff', mult: 5.20, stones: 160, order: 5, maxLv: 15 },
};
export const RARITY2_ORDER = ['common', 'rare', 'hero', 'legend', 'myth', 'transcend'];
export const EQ2_MAX = 15;

/* =========================================================
   v13 장비 일러스트 매핑 — 부위(무기·갑옷·장신구)×종류×속성×등급 95종
   · 일반/희귀: 재질·종류·속성별 / 영웅 이상: 이름별 전용 일러스트
   · 신화(3)·초월(3) 6종은 '유일템'(서버 유일 최상위) — 전용 일러스트 + 유일 오라
   ========================================================= */
export const GEAR_ART_DIR = 'assets/art/gear/';
export const GEAR_ELEMENTS = {
  fire: { key: 'fire', name: '화염', color: '#ff8a3d' },
  ice: { key: 'ice', name: '빙결', color: '#7fd3ff' },
  bolt: { key: 'bolt', name: '번개', color: '#ffe066' },
  holy: { key: 'holy', name: '성광', color: '#fff3b0' },
  dark: { key: 'dark', name: '암흑', color: '#b48cff' },
  earth: { key: 'earth', name: '대지', color: '#d8a15a' },
  wind: { key: 'wind', name: '바람', color: '#9be8c8' },
  star: { key: 'star', name: '별', color: '#9be7ff' },
};
const ART_WORN_PRE = new Set(['낡은', '나무', '청동', '무딘', '녹슨', '빛바랜']);
const ART_IRON_PRE = new Set(['철제', '단단한', '긴', '수련생의', '경비병의', '튼튼한', '묵직한']);
const ART_RARE_EL = {
  '은빛': 'star', '서리': 'ice', '화염': 'fire', '폭풍': 'bolt', '달빛': 'star',
  '심연': 'dark', '비취': 'earth', '황금': 'holy', '룬': 'star', '성수': 'holy',
};
const ART_RARE = {
  weapon: {
    '검':   { '은빛': 'wp_sword_moon', '서리': 'wp_sword_frost', '화염': 'wp_sword_flame', '폭풍': 'wp_sword_storm', '달빛': 'wp_sword_moon', '심연': 'wp_sword_abyss', '비취': 'wp_sword_jade', '황금': 'wp_sword_radiant', '룬': 'wp_sword_radiant', '성수': 'wp_sword_radiant' },
    '도끼': { '은빛': 'wp_axe_frost', '서리': 'wp_axe_frost', '화염': 'wp_axe_flame', '폭풍': 'wp_axe_storm', '달빛': 'wp_axe_frost', '심연': 'wp_axe_storm', '비취': 'wp_axe_frost', '황금': 'wp_axe_flame', '룬': 'wp_axe_storm', '성수': 'wp_axe_flame' },
    '쌍검': { '은빛': 'wp_twin_frost', '서리': 'wp_twin_frost', '화염': 'wp_twin_flame', '폭풍': 'wp_twin_storm', '달빛': 'wp_twin_frost', '심연': 'wp_twin_abyss', '비취': 'wp_twin_frost', '황금': 'wp_twin_flame', '룬': 'wp_twin_storm', '성수': 'wp_twin_flame' },
  },
  armor: {
    '갑주':   { '은빛': 'ar_armor_silver', '서리': 'ar_armor_silver', '화염': 'ar_armor_flame', '폭풍': 'ar_armor_storm', '달빛': 'ar_armor_silver', '심연': 'ar_armor_storm', '비취': 'ar_armor_jade', '황금': 'ar_armor_flame', '룬': 'ar_armor_storm', '성수': 'ar_armor_flame' },
    '비늘갑': { '은빛': 'ar_scale_silver', '서리': 'ar_scale_silver', '화염': 'ar_scale_flame', '폭풍': 'ar_scale_shadow', '달빛': 'ar_scale_silver', '심연': 'ar_scale_shadow', '비취': 'ar_scale_jade', '황금': 'ar_scale_flame', '룬': 'ar_scale_shadow', '성수': 'ar_scale_flame' },
    '망토':   { '은빛': 'ar_cloak_moon', '서리': 'ar_cloak_moon', '화염': 'ar_cloak_ember', '폭풍': 'ar_cloak_shadow', '달빛': 'ar_cloak_moon', '심연': 'ar_cloak_shadow', '비취': 'ar_cloak_moon', '황금': 'ar_cloak_ember', '룬': 'ar_cloak_shadow', '성수': 'ar_cloak_ember' },
  },
  acc: {
    '펜던트': { '은빛': 'ac_pendant_frost', '서리': 'ac_pendant_frost', '화염': 'ac_pendant_flame', '폭풍': 'ac_pendant_storm', '달빛': 'ac_pendant_frost', '심연': 'ac_pendant_storm', '비취': 'ac_pendant_jade', '황금': 'ac_pendant_flame', '룬': 'ac_pendant_storm', '성수': 'ac_pendant_flame' },
    '구슬':   { '은빛': 'ac_orb_frost', '서리': 'ac_orb_frost', '화염': 'ac_orb_flame', '폭풍': 'ac_orb_shadow', '달빛': 'ac_orb_frost', '심연': 'ac_orb_shadow', '비취': 'ac_orb_frost', '황금': 'ac_orb_flame', '룬': 'ac_orb_shadow', '성수': 'ac_orb_flame' },
    '인장':   { '은빛': 'ac_seal_frost', '서리': 'ac_seal_frost', '화염': 'ac_seal_holy', '폭풍': 'ac_seal_storm', '달빛': 'ac_seal_frost', '심연': 'ac_seal_storm', '비취': 'ac_seal_frost', '황금': 'ac_seal_holy', '룬': 'ac_seal_storm', '성수': 'ac_seal_holy' },
  },
};
const ART_COMMON = {
  weapon: { '단검': ['wp_dagger_bronze', 'wp_dagger_iron', 'wp_dagger_steel'], '장검': ['wp_sword_bronze', 'wp_sword_iron', 'wp_sword_steel'], '창': ['wp_spear_wood', 'wp_spear_iron', 'wp_spear_steel'] },
  armor:  { '조끼': ['ar_vest_worn', 'ar_vest_iron', 'ar_vest_steel'], '갑옷': ['ar_plate_worn', 'ar_plate_iron', 'ar_plate_steel'], '로브': ['ar_robe_worn', 'ar_robe_iron', 'ar_robe_steel'] },
  acc:    { '반지': ['ac_ring_bronze', 'ac_ring_iron', 'ac_ring_silver'], '목걸이': ['ac_necklace_bronze', 'ac_necklace_iron', 'ac_necklace_silver'], '부적': ['ac_charm_wood', 'ac_charm_iron', 'ac_charm_steel'] },
};
/* 영웅·전설 전용 + 유일템(신화·초월 6종): 이름 → [아트 키, 속성, 유일 여부] */
const ART_SPECIAL = {
  '폭풍의 쌍검': ['wp_twin_storm', 'bolt'], '용의 송곳니': ['wp_gauntlet_fang', 'fire'], '심판의 대검': ['wp_greatsword_holy', 'holy'],
  '성화의 창': ['wp_spear_flame', 'fire'], '서릿발 절단자': ['wp_sword_frost', 'ice'], '천둥 망치': ['wp_hammer_bolt', 'bolt'],
  '월광 쌍단검': ['wp_twin_moon', 'star'], '흑철 대부': ['wp_greataxe_dark', 'dark'], '정령의 장궁': ['wp_bow_wind', 'wind'], '별빛 지팡이': ['wp_staff_star', 'star'],
  '천둥 심판자': ['wp_thunder_judge', 'bolt'], '용왕의 이빨': ['wp_dragonfang', 'fire'], '세계수의 가지': ['wp_worldbranch', 'earth'],
  '마왕의 파멸검': ['wp_demon_sword', 'dark', 1], '창세의 빛검': ['wp_genesis_sword', 'holy', 1],
  '폭풍의 경갑': ['ar_light_storm', 'bolt'], '용비늘 갑주': ['ar_scale_dragon', 'fire'], '심판의 성의': ['ar_vestment_holy', 'holy'],
  '불꽃 판금': ['ar_armor_flame', 'fire'], '서리 수의': ['ar_shroud_frost', 'ice'], '천둥 사슬': ['ar_chain_storm', 'bolt'],
  '월광 로브': ['ar_robe_moon', 'star'], '정령의 가죽갑': ['ar_leather_wind', 'wind'], '성화의 예복': ['ar_royal_flame', 'fire'], '별빛 망토': ['ar_cloak_star', 'star'],
  '천상의 성의': ['ar_vestment_celestial', 'holy'], '용왕의 비늘': ['ar_scale_dragonking', 'fire'], '세계수의 수피': ['ar_bark_worldtree', 'earth'],
  '마왕의 흑갑': ['ar_armor_demon', 'dark', 1], '창세의 성갑': ['ar_armor_genesis', 'holy', 1],
  '폭풍의 깃털': ['ac_feather_storm', 'bolt'], '용의 심장': ['ac_heart_dragon', 'fire'], '심판의 성표': ['ac_sigil_judgment', 'holy'],
  '불꽃 인장': ['ac_seal_flame', 'fire'], '서리 눈물': ['ac_earring_tear', 'ice'], '천둥 방울': ['ac_earring_bell', 'bolt'],
  '월광 반지': ['ac_ring_moon', 'star'], '정령의 잎': ['ac_charm_leaf', 'wind'], '성화의 성배': ['ac_chalice_flame', 'fire'], '별빛 나침반': ['ac_compass_star', 'star'],
  '창세의 왕관': ['ac_crown_genesis', 'star'], '용왕의 눈': ['ac_eye_dragon', 'fire'], '세계수의 씨앗': ['ac_seed_worldtree', 'earth'],
  '마왕의 뿔피리': ['ac_horn_demon', 'dark', 1], '창세의 성배': ['ac_chalice_genesis', 'holy', 1],
};
function artOf(slot, rarity, name) {
  if (rarity === 'common') {
    const [pre, ...rest] = name.split(' ');
    const pair = ART_COMMON[slot]?.[rest.join(' ')];
    const tier = ART_WORN_PRE.has(pre) ? 0 : ART_IRON_PRE.has(pre) ? 1 : 2;
    return { art: pair ? pair[tier] : null, el: null, unique: false };
  }
  if (rarity === 'rare') {
    const [pre, noun] = name.split(' ');
    return { art: ART_RARE[slot]?.[noun]?.[pre] || null, el: ART_RARE_EL[pre] || null, unique: false };
  }
  const sp = ART_SPECIAL[name];
  return { art: sp ? sp[0] : null, el: sp ? sp[1] : null, unique: !!(sp && sp[2]) };
}

/* ---------- 이름 재료 ---------- */
const COMMON_PRE = [
  '낡은', '나무', '청동', '철제', '견습생의', '여행자의', '단단한', '무딘', '작은', '긴',
  '녹슨', '은도금', '사냥꾼의', '수련생의', '경비병의', '초심자의', '튼튼한', '가벼운', '묵직한', '빛바랜',
];
const RARE_PRE = ['은빛', '서리', '화염', '폭풍', '달빛', '심연', '비취', '황금', '룬', '성수'];
const NOUNS = {
  weapon: { common: ['단검', '장검', '창'], rare: ['검', '도끼', '쌍검'] },
  armor:  { common: ['조끼', '갑옷', '로브'], rare: ['갑주', '비늘갑', '망토'] },
  acc:    { common: ['반지', '목걸이', '부적'], rare: ['펜던트', '구슬', '인장'] },
};
const HERO = {
  weapon: ['폭풍의 쌍검', '용의 송곳니', '심판의 대검', '성화의 창', '서릿발 절단자', '천둥 망치', '월광 쌍단검', '흑철 대부', '정령의 장궁', '별빛 지팡이'],
  armor:  ['폭풍의 경갑', '용비늘 갑주', '심판의 성의', '불꽃 판금', '서리 수의', '천둥 사슬', '월광 로브', '정령의 가죽갑', '성화의 예복', '별빛 망토'],
  acc:    ['폭풍의 깃털', '용의 심장', '심판의 성표', '불꽃 인장', '서리 눈물', '천둥 방울', '월광 반지', '정령의 잎', '성화의 성배', '별빛 나침반'],
};
const LEGEND = {
  weapon: ['천둥 심판자', '용왕의 이빨', '세계수의 가지'],
  armor:  ['천상의 성의', '용왕의 비늘', '세계수의 수피'],
  acc:    ['창세의 왕관', '용왕의 눈', '세계수의 씨앗'],
};
const MYTH = { weapon: '마왕의 파멸검', armor: '마왕의 흑갑', acc: '마왕의 뿔피리' };
const TRANSCEND = { weapon: '창세의 빛검', armor: '창세의 성갑', acc: '창세의 성배' };

/* ---------- 능력치 ---------- */
function statsFor(slot, rarity, i, total) {
  const r = RARITY2[rarity];
  // 같은 등급 안에서도 뒤쪽(상위)일수록 조금 더 강하다
  const step = 1 + (total > 1 ? (i / (total - 1)) * 0.22 : 0.22);
  const m = r.mult * step;
  const round = (v) => Math.max(1, Math.round(v));
  if (slot === 'weapon') return { atk: round(10 * m), crit: round(1.6 * m) };
  if (slot === 'armor') return { hp: round(58 * m), def: round(5.6 * m) };
  return { atk: round(4 * m), hp: round(24 * m), luck: round(1 * m) };
}

function build() {
  const out = [];
  for (const slot of SLOTS2) {
    const s = slot.key;
    let seq = 0;
    const push = (name, rarity, i, total) => {
      seq += 1;
      const a = artOf(s, rarity, name);
      out.push({
        id: `${s}-${rarity}-${String(seq).padStart(3, '0')}`,
        slot: s,
        name,
        rarity,
        stats: statsFor(s, rarity, i, total),
        order: RARITY2[rarity].order,
        ...a,
      });
    };
    // 일반 60
    COMMON_PRE.forEach((pre, pi) => {
      NOUNS[s].common.forEach((noun, ni) => push(`${pre} ${noun}`, 'common', pi * 3 + ni, 60));
    });
    // 희귀 30
    RARE_PRE.forEach((pre, pi) => {
      NOUNS[s].rare.forEach((noun, ni) => push(`${pre} ${noun}`, 'rare', pi * 3 + ni, 30));
    });
    // 영웅 10 · 전설 3 · 신화 1 · 초월 1
    HERO[s].forEach((nm, i) => push(nm, 'hero', i, HERO[s].length));
    LEGEND[s].forEach((nm, i) => push(nm, 'legend', i, LEGEND[s].length));
    push(MYTH[s], 'myth', 0, 1);
    push(TRANSCEND[s], 'transcend', 0, 1);
  }
  return out;
}

export const GEAR2 = build();
export const GEAR2_BY_ID = Object.fromEntries(GEAR2.map((g) => [g.id, g]));
export const GEAR2_COUNT = GEAR2.length; // 315

export const gear2OfSlot = (slot) => GEAR2.filter((g) => g.slot === slot);
export const gear2OfRarity = (rarity) => GEAR2.filter((g) => g.rarity === rarity);

/* ---------- v13 일러스트 · 등급/유일 오라 헬퍼 ---------- */
export const gear2Art = (g) => `${GEAR_ART_DIR}${g.art}.webp`;
export const gear2RarityClass = (g) => `r-${g.rarity}${g.unique ? ' r-unique' : ''}`;
export const gear2RarityLabel = (g) => (g.unique ? '유일' : RARITY2[g.rarity].name);
export const GEAR2_UNIQUE_LIST = GEAR2.filter((g) => g.unique);
export const GEAR2_UNIQUE_COUNT = GEAR2_UNIQUE_LIST.length; // 6

/* ---------- 강화 · 분해 ---------- */
export const gear2Mul = (lv) => 1 + 0.1 * (Math.max(1, lv) - 1);

/* 강화 성공률 — +1~+5 100%, 이후 단계적으로 하락 (실패해도 하락 없음) */
export function enhanceRate(lv) {
  if (lv <= 5) return 1;
  if (lv <= 9) return 0.92;
  if (lv <= 12) return 0.78;
  return 0.62;
}
/* 강화 비용 — 강화석 + 골드 */
export function enhanceCost(g, lv) {
  const r = RARITY2[g.rarity];
  const stones = Math.max(1, Math.round(1 + lv * 0.9 * (0.6 + r.mult * 0.5)));
  const gold = Math.round(60 * r.mult * Math.pow(1.22, lv - 1));
  return { stones, gold };
}

export function gear2StatText(g, lv = 1) {
  const m = gear2Mul(lv);
  const out = [];
  if (g.stats.atk) out.push(`공격 +${Math.round(g.stats.atk * m)}`);
  if (g.stats.def) out.push(`방어 +${Math.round(g.stats.def * m)}`);
  if (g.stats.hp) out.push(`체력 +${Math.round(g.stats.hp * m)}`);
  if (g.stats.crit) out.push(`치명타 +${Math.round(g.stats.crit * m)}%`);
  if (g.stats.luck) out.push(`행운 +${Math.round(g.stats.luck * m)}`);
  return out.join(' · ');
}

export function gear2Power(g, lv = 1) {
  const m = gear2Mul(lv);
  const s = g.stats;
  return Math.round((s.atk || 0) * 3 * m + (s.hp || 0) * m + (s.def || 0) * 2 * m + (s.crit || 0) * 4 * m + (s.luck || 0) * 2 * m);
}

/* 뽑기 — 등급 확률: 일반 62 · 희귀 26 · 영웅 8.6 · 전설 3 · 신화 0.35 · 초월 0.05 */
export function rollRarity2(bonus = 0) {
  const r = Math.random() * 100 - bonus;
  if (r < 0.05) return 'transcend';
  if (r < 0.40) return 'myth';
  if (r < 3.40) return 'legend';
  if (r < 12.0) return 'hero';
  if (r < 38.0) return 'rare';
  return 'common';
}
export function randomGear2(bonus = 0) {
  const rarity = rollRarity2(bonus);
  const pool = gear2OfRarity(rarity);
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export const EQ2_DRAW_COST = { 1: 60, 10: 540 };
