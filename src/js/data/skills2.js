/* =========================================================
   2단계 정식 스킬 120종
   - 1부 공통 30종 (전 직업 사용)
   - 2부 전직 60종 (광전사 · 마도사 · 수호자 각 20종)
   - 3부 초월 30종 (각 직업 초월 10종)
   아이콘은 시안 스킬 메달 16종(assets/ui/sk_*.webp)을 속성에 맞춰 돌려 쓰고,
   등급·속성 뱃지를 얹어 120종을 구분한다.
   ========================================================= */

export const SKILL_SLOTS = 4;
export const SK_MAX = 10;
export const SK_DRAW_COST = { 1: 70, 10: 630 };

export const CLASSES = {
  none:      { key: 'none', name: '미전직', ico: 'i-clover', color: '#9fb0c4', cap: 30, desc: '1부 공통 스킬만 사용할 수 있습니다.' },
  berserker: { key: 'berserker', name: '광전사', ico: 'i-sword', color: '#ff7a5c', cap: 60, desc: '공격력·치명타 특화. 연격과 광역 참격으로 적을 밀어붙입니다.' },
  mage:      { key: 'mage', name: '마도사', ico: 'i-fire', color: '#8a7cff', cap: 60, desc: '원소 마법 특화. 화상·빙결·감전으로 전장을 지배합니다.' },
  guardian:  { key: 'guardian', name: '수호자', ico: 'i-helm', color: '#7fd3a8', cap: 60, desc: '방어·회복 특화. 반격과 성광으로 오래 버티며 이깁니다.' },
  // 3부 초월 (전직 후 2차 초월)
  swordSaint: { key: 'swordSaint', name: '파천검성', ico: 'i-sword', color: '#ffd166', cap: 100, parent: 'berserker', desc: '광전사의 초월 — 하늘을 가르는 검의 극의.' },
  starSage:   { key: 'starSage', name: '성운현자', ico: 'i-shard', color: '#9be7ff', cap: 100, parent: 'mage', desc: '마도사의 초월 — 별의 운행을 손에 쥔 현자.' },
  eternalKnight: { key: 'eternalKnight', name: '불멸성기사', ico: 'i-crown', color: '#ffe27a', cap: 100, parent: 'guardian', desc: '수호자의 초월 — 꺼지지 않는 성광의 기사.' },
};

export const ELEMENTS = {
  physical: { key: 'physical', name: '물리', color: '#d8b384' },
  fire:     { key: 'fire', name: '화염', color: '#ff8a3d' },
  ice:      { key: 'ice', name: '빙결', color: '#7fd3ff' },
  bolt:     { key: 'bolt', name: '번개', color: '#ffe066' },
  holy:     { key: 'holy', name: '성광', color: '#fff3b0' },
  dark:     { key: 'dark', name: '암흑', color: '#b48cff' },
  wind:     { key: 'wind', name: '바람', color: '#9be8c8' },
  earth:    { key: 'earth', name: '대지', color: '#d8a15a' },
  star:     { key: 'star', name: '성운', color: '#9be7ff' },
};

/* 아이콘 풀 (assets/ui/sk_*.webp 16종) */
const ICO_POOL = [
  'sk_slash', 'sk_pierce', 'sk_firebolt', 'sk_icelance', 'sk_chain', 'sk_meteor', 'sk_heal', 'sk_shield',
  'sk_haste', 'sk_purify', 'sk_supernova', 'sk_genesis', 'sk_drake', 'sk_thorn', 'sk_void', 'sk_wave',
];
export const SKILL_ICO = Object.fromEntries(ICO_POOL.map((k) => [k, `assets/ui/${k}.webp`]));
const icoFor = (element, seed) => {
  const byElement = {
    fire: ['sk_firebolt', 'sk_meteor', 'sk_supernova'],
    ice: ['sk_icelance', 'sk_wave'],
    bolt: ['sk_chain', 'sk_haste'],
    holy: ['sk_heal', 'sk_purify', 'sk_genesis'],
    dark: ['sk_void', 'sk_drake'],
    physical: ['sk_slash', 'sk_pierce', 'sk_thorn'],
    wind: ['sk_wave', 'sk_haste'],
    earth: ['sk_thorn', 'sk_shield'],
    star: ['sk_supernova', 'sk_genesis', 'sk_void'],
  };
  const pool = byElement[element] || ICO_POOL;
  return pool[seed % pool.length];
};

const fxFor = (element) => ({
  fire: 'fire', ice: 'ice', bolt: 'lightning', holy: 'heal', dark: 'void',
  physical: 'slash', wind: 'buff', earth: 'pierce', star: 'supernova',
}[element] || 'slash');

const def = (id, name, part, cls, rarity, element, type, dmg, hits, cd, desc, seed, extra = {}) =>
  ({
    id, name, part, cls, rarity, element, type, dmg, hits, cd, desc,
    ico: icoFor(element, seed),                       // 시안 메달 이름(레거시)
    icon: `assets/ui/${icoFor(element, seed)}.webp`,  // 실제 이미지 경로
    fx: fxFor(element), ...extra,
  });

/* ---------------- 1부 공통 30종 ---------------- */
const PART1 = [
  def('slash', '회전 검기', 1, 'all', 'common', 'physical', '근접 광역', 1.10, 2, 3, '전체 적에게 2회 베기', 0),
  def('pierce', '관통 찌르기', 1, 'all', 'common', 'physical', '단일', 1.60, 1, 3, '방어를 무시하는 일격', 1),
  def('firebolt', '불꽃탄', 1, 'all', 'common', 'fire', '단일', 1.45, 1, 3, '불꽃을 날려 화상 입히기', 0),
  def('icelance', '얼음 창', 1, 'all', 'rare', 'ice', '단일', 1.35, 2, 4, '얼음 창 2연타 · 한기 부여', 0),
  def('chain', '연쇄 번개', 1, 'all', 'rare', 'bolt', '광역', 1.00, 3, 4, '적을 튕기며 3연속 낙뢰', 0),
  def('meteor', '유성 낙하', 1, 'all', 'hero', 'fire', '전체', 2.10, 1, 5, '거대 유성이 전장을 덮친다', 1),
  def('heal', '치유의 빛', 1, 'all', 'common', 'holy', '회복', 0, 1, 4, '최대 체력 22% 회복', 0),
  def('shield', '철벽 방어', 1, 'all', 'rare', 'earth', '보조', 0, 1, 4, '2턴간 받는 피해 35% 감소', 0),
  def('haste', '민첩 강화', 1, 'all', 'common', 'wind', '보조', 0, 1, 5, '2턴간 공격력 +30%', 1),
  def('purify', '정화의 성가', 1, 'all', 'rare', 'holy', '보조', 0, 1, 5, '상태이상 해제 + 1회 면역', 1),
  def('supernova', '초신성 폭발', 1, 'all', 'hero', 'star', '전체', 2.60, 1, 6, '성운의 빛으로 전장을 소거', 0),
  def('genesis', '창세의 일격', 1, 'all', 'legend', 'holy', '전체', 3.40, 2, 7, '태초의 힘으로 2회 강타', 2),
  def('sandstorm', '모래 돌풍', 1, 'all', 'common', 'earth', '광역', 0.95, 2, 3, '모래를 휘날려 2회 공격', 0),
  def('frostwind', '서리 바람', 1, 'all', 'common', 'ice', '광역', 1.00, 1, 4, '차가운 바람으로 적을 늦춘다', 1),
  def('emberburst', '불씨 폭발', 1, 'all', 'rare', 'fire', '단일', 1.55, 2, 4, '불씨가 터져 2연타', 0),
  def('stonethrow', '바위 던지기', 1, 'all', 'common', 'earth', '단일', 1.30, 1, 3, '단단한 바위를 던진다', 0),
  def('gustcut', '돌풍 가르기', 1, 'all', 'rare', 'wind', '단일', 1.42, 2, 4, '바람 칼날 2연격', 0),
  def('moonlight', '달빛 참격', 1, 'all', 'rare', 'holy', '단일', 1.50, 2, 4, '달빛을 담은 2연격', 2),
  def('thunderclap', '천둥 일격', 1, 'all', 'hero', 'bolt', '단일', 2.20, 1, 5, '천둥이 적 하나를 강타', 0),
  def('iceprison', '빙옥 감옥', 1, 'all', 'hero', 'ice', '보조', 0, 1, 5, '적 1명을 1턴 봉쇄', 1),
  def('flamewall', '화염 장벽', 1, 'all', 'rare', 'fire', '광역', 1.20, 1, 4, '장벽을 세워 화상을 입힌다', 1),
  def('blessing', '축복의 손길', 1, 'all', 'rare', 'holy', '회복', 0, 1, 4, '최대 체력 32% 회복', 1),
  def('warhowl', '전투 함성', 1, 'all', 'common', 'physical', '보조', 0, 1, 5, '3턴간 공격력 +20%', 2),
  def('ironskin', '강철 피부', 1, 'all', 'rare', 'earth', '보조', 0, 1, 5, '3턴간 방어력 +50%', 1),
  def('cometrain', '혜성 세례', 1, 'all', 'hero', 'star', '전체', 2.35, 1, 6, '작은 혜성이 여러 번 떨어진다', 1),
  def('lifedrain', '생명 흡수', 1, 'all', 'rare', 'dark', '단일', 1.40, 1, 4, '가한 피해의 40%를 회복', 0),
  def('thornweave', '가시 엮기', 1, 'all', 'common', 'earth', '단일', 1.25, 2, 3, '가시로 2연타', 1),
  def('starlance', '별빛 창', 1, 'all', 'hero', 'star', '단일', 2.05, 2, 5, '별빛 창 2연격', 1),
  def('silentfog', '침묵의 안개', 1, 'all', 'rare', 'dark', '보조', 0, 1, 5, '적 스킬 쿨타임 +1턴', 0),
  def('sacredvow', '성스러운 맹세', 1, 'all', 'legend', 'holy', '보조', 0, 1, 7, '4턴간 공격 +25% · 피해 감소 20%', 0),
];

/* ---------------- 2부 전직 20종 × 3 ---------------- */
const CLASS20 = {
  berserker: [
    ['rage', '분노의 일격', 'physical', '단일', 1.70, 1, 3, '분노를 실은 강타'],
    ['cleave', '광폭 참격', 'physical', '광역', 1.25, 2, 3, '휘두른 검으로 2회 광역 참격'],
    ['charge', '돌진', 'physical', '단일', 1.85, 1, 4, '들이받아 방어를 부순다'],
    ['whirl', '회오리 베기', 'wind', '광역', 1.15, 3, 4, '3회 회전 참격'],
    ['bloodlust', '피의 갈망', 'dark', '보조', 0, 1, 5, '3턴간 치명타 +25%'],
    ['execute', '처형', 'physical', '단일', 2.40, 1, 5, '체력 30% 이하 적에게 2배'],
    ['earthsplit', '대지 가르기', 'earth', '전체', 1.80, 1, 5, '땅을 갈라 전장을 뒤흔든다'],
    ['warcry', '전장의 함성', 'physical', '보조', 0, 1, 5, '4턴간 공격력 +28%'],
    ['bladerain', '칼날비', 'physical', '광역', 1.05, 4, 5, '칼날이 4번 쏟아진다'],
    ['berserk', '광폭화', 'dark', '보조', 0, 1, 6, '3턴간 공격 +45% · 방어 -10%'],
    ['skullsplit', '해골 쪼개기', 'physical', '단일', 2.10, 1, 4, '정통을 노린 내려치기'],
    ['twinfang', '쌍아 송곳니', 'physical', '단일', 1.60, 2, 4, '두 번 물어뜯는다'],
    ['ironwill', '강철 의지', 'earth', '보조', 0, 1, 5, '받는 피해 30% 감소'],
    ['fieryheart', '불꽃 심장', 'fire', '단일', 1.90, 1, 5, '심장의 열을 폭발시킨다'],
    ['quake', '대지 강타', 'earth', '전체', 1.70, 1, 6, '지진으로 전체 강타'],
    ['frenzy', '연속 참격', 'physical', '단일', 1.30, 3, 4, '3연속 빠른 참격'],
    ['skycleave', '하늘 가르기', 'wind', '단일', 2.25, 1, 5, '하늘을 가르는 일섬'],
    ['bloodstorm', '혈풍', 'dark', '광역', 1.45, 2, 5, '피의 폭풍 2연타'],
    ['titanfist', '거인의 주먹', 'earth', '단일', 2.00, 1, 5, '거인의 힘으로 내리친다'],
    ['berserkerRage', '광전사의 진노', 'physical', '전체', 2.60, 2, 7, '전장을 뒤엎는 2연 전체 강타'],
  ],
  mage: [
    ['fireball', '화염구', 'fire', '단일', 1.75, 1, 3, '응축된 화염구를 발사'],
    ['frostnova', '서리 회오리', 'ice', '광역', 1.20, 2, 4, '얼음 회오리 2회'],
    ['lightning', '낙뢰', 'bolt', '단일', 1.90, 1, 4, '하늘에서 번개를 부른다'],
    ['arcanebarrier', '비전 방벽', 'holy', '보조', 0, 1, 5, '2턴간 피해 30% 감소'],
    ['meteorswarm', '유성군', 'fire', '전체', 1.95, 1, 6, '여러 유성이 떨어진다'],
    ['frostbind', '빙결 속박', 'ice', '보조', 0, 1, 5, '2턴간 적 1명 봉쇄'],
    ['thunderstorm', '뇌우', 'bolt', '광역', 1.30, 3, 5, '번개가 3번 내리친다'],
    ['voidbolt', '공허탄', 'dark', '단일', 2.05, 1, 5, '공허의 힘을 응축'],
    ['manaburn', '마나 연소', 'star', '단일', 1.65, 2, 4, '마나를 태워 2연타'],
    ['blizzard', '눈보라', 'ice', '전체', 1.85, 1, 6, '전장을 얼려버린다'],
    ['sacrifice', '생명 전환', 'dark', '보조', 0, 1, 6, '체력 12%를 써서 별 조각 +'],
    ['starbrand', '별의 낙인', 'star', '단일', 2.20, 1, 5, '별의 표식을 새긴다'],
    ['flameteor', '염류성', 'fire', '광역', 1.40, 2, 5, '불덩이 2개 투하'],
    ['icewall', '빙벽', 'ice', '보조', 0, 1, 5, '3턴간 방어력 +60%'],
    ['arcaneeye', '비전의 눈', 'holy', '보조', 0, 1, 5, '3턴간 치명타 +20%'],
    ['gravity', '중력 붕괴', 'star', '전체', 2.10, 1, 7, '중력으로 전체를 짓누른다'],
    ['darkpact', '어둠의 계약', 'dark', '단일', 2.35, 1, 6, '어둠과 계약해 강타'],
    ['prism', '프리즘 광선', 'holy', '단일', 1.95, 2, 5, '빛을 굴절시켜 2연사'],
    ['elemental', '원소 융합', 'star', '광역', 1.55, 3, 6, '여러 원소가 3연타'],
    ['mageBurst', '마도사의 폭발', 'fire', '전체', 2.75, 2, 7, '전장을 태우는 2연 폭발'],
  ],
  guardian: [
    ['bulwark', '방벽', 'earth', '보조', 0, 1, 4, '3턴간 방어력 +50%'],
    ['counter', '반격', 'physical', '단일', 1.50, 1, 4, '받은 피해의 일부를 되돌린다'],
    ['holystrike', '성광 강타', 'holy', '단일', 1.65, 1, 4, '성광을 담아 내리친다'],
    ['sanctuary', '성역', 'holy', '보조', 0, 1, 5, '3턴간 매 턴 체력 회복'],
    ['shieldbash', '방패 치기', 'physical', '단일', 1.45, 2, 4, '방패로 2회 가격'],
    ['taunt', '도발', 'physical', '보조', 0, 1, 5, '적의 공격을 자신에게 돌린다'],
    ['guardianOath', '수호의 맹세', 'holy', '보조', 0, 1, 6, '4턴간 피해 35% 감소'],
    ['earthguard', '대지 수호', 'earth', '보조', 0, 1, 5, '2턴간 완전 방어 1회'],
    ['radiance', '광휘', 'holy', '광역', 1.25, 2, 5, '빛이 2번 퍼진다'],
    ['judgement', '심판의 빛', 'holy', '단일', 1.95, 1, 5, '빛의 기둥을 내린다'],
    ['ironwall', '철벽 진형', 'earth', '보조', 0, 1, 6, '4턴간 방어력 +70%'],
    ['hammerfall', '망치 강타', 'earth', '단일', 1.80, 1, 5, '묵직한 망치 일격'],
    ['retribution', '응징', 'physical', '단일', 2.05, 1, 5, '분노를 담은 응징'],
    ['holyfield', '성역의 장', 'holy', '전체', 1.60, 1, 6, '성스러운 장으로 전체를 덮는다'],
    ['stoic', '불굴', 'earth', '보조', 0, 1, 6, '이번 전투 1회 부활 준비'],
    ['cleansing', '정화의 빛', 'holy', '보조', 0, 1, 5, '상태이상 해제 + 회복'],
    ['justice', '정의의 일격', 'physical', '단일', 1.75, 2, 5, '2연 정의의 강타'],
    ['aegis', '이지스', 'holy', '보조', 0, 1, 7, '3턴간 피해 50% 감소'],
    ['pillar', '빛의 기둥', 'holy', '광역', 1.45, 3, 6, '빛기둥이 3번 솟는다'],
    ['guardianWrath', '수호자의 분노', 'holy', '전체', 2.55, 2, 7, '성광으로 전장을 정화한다'],
  ],
};

const classRarity = (i) => (i < 8 ? 'common' : i < 15 ? 'rare' : 'hero');
const classDmgBoost = (i) => (i >= 18 ? 0.15 : 0);

const PART2 = Object.entries(CLASS20).flatMap(([cls, rows]) =>
  rows.map(([id, name, element, type, dmg, hits, cd, desc], i) =>
    def(id, name, 2, cls, classRarity(i), element, type,
      dmg ? Math.round((dmg + classDmgBoost(i)) * 100) / 100 : 0, hits, cd, desc, i + cls.length)));

/* ---------------- 3부 초월 10종 × 3 ---------------- */
const TRANS10 = {
  swordSaint: [
    ['skyrend', '천열참', 'physical', '단일', 2.90, 1, 5, '하늘을 가르는 한 검'],
    ['lightspeed', '광속 연격', 'wind', '단일', 1.75, 4, 5, '빛의 속도로 4연격'],
    ['swordstorm', '검의 폭풍', 'wind', '전체', 2.20, 2, 7, '검풍이 전장을 덮는다'],
    ['perfection', '검의 극의', 'physical', '단일', 3.20, 1, 6, '완성된 한 수'],
    ['soulcut', '혼 절단', 'dark', '단일', 2.70, 1, 6, '혼을 베는 참격'],
    ['infinislash', '무한 참격', 'physical', '광역', 1.40, 5, 6, '끝없는 참격 5연타'],
    ['skysoar', '비천', 'wind', '보조', 0, 1, 6, '4턴간 공격 +60% · 치명 +30%'],
    ['bladecage', '검의 우리', 'physical', '전체', 2.45, 1, 7, '검으로 가둬 전체를 벤다'],
    ['finalcut', '종언의 일도', 'dark', '단일', 3.60, 1, 8, '모든 것을 끝내는 일도'],
    ['swordSaintOath', '검성의 맹세', 'holy', '전체', 3.10, 2, 8, '검성의 이름으로 2연 전체 참격'],
  ],
  starSage: [
    ['galaxy', '은하수', 'star', '전체', 2.30, 1, 6, '은하수가 전장을 쏟아진다'],
    ['blackhole', '블랙홀', 'dark', '단일', 3.00, 1, 7, '모든 것을 삼킨다'],
    ['superflare', '초신성 플레어', 'star', '전체', 2.60, 1, 7, '별의 폭발'],
    ['timestop', '시간 정지', 'star', '보조', 0, 1, 8, '1턴간 적 전체 봉쇄'],
    ['cometcall', '혜성 소환', 'ice', '전체', 2.40, 2, 7, '혜성 2개를 부른다'],
    ['voidgate', '공허의 문', 'dark', '광역', 1.75, 3, 6, '공허에서 3연 쏟아진다'],
    ['prismrain', '프리즘 레인', 'holy', '전체', 2.50, 1, 7, '빛의 비가 내린다'],
    ['starburst', '성운 폭발', 'star', '단일', 3.30, 1, 8, '성운이 터진다'],
    ['wisdom', '현자의 지혜', 'star', '보조', 0, 1, 7, '4턴간 스킬 위력 +50%'],
    ['starSageEnd', '현자의 종말', 'star', '전체', 3.40, 2, 8, '별의 종말을 부른다'],
  ],
  eternalKnight: [
    ['eternalAegis', '영원의 방패', 'holy', '보조', 0, 1, 8, '4턴간 피해 60% 감소'],
    ['holyJudge', '성광 심판', 'holy', '전체', 2.35, 1, 7, '성광으로 전체 심판'],
    ['resurrect', '부활의 성광', 'holy', '회복', 0, 1, 8, '체력 50% 회복 + 상태 해제'],
    ['spearLight', '빛의 창', 'holy', '단일', 2.85, 1, 6, '빛으로 만든 창'],
    ['eternalFlame', '불멸의 화염', 'fire', '광역', 1.65, 3, 6, '꺼지지 않는 불꽃 3연타'],
    ['shieldStorm', '방패 폭풍', 'earth', '전체', 2.10, 2, 7, '방패가 폭풍처럼 휩쓴다'],
    ['crusade', '성전', 'physical', '단일', 2.95, 1, 7, '성전의 돌격'],
    ['grace', '은총', 'holy', '보조', 0, 1, 6, '3턴간 매 턴 8% 회복'],
    ['lastStand', '최후의 수호', 'earth', '보조', 0, 1, 8, '3턴간 죽지 않는다(1회)'],
    ['eternalEnd', '불멸의 종언', 'holy', '전체', 3.30, 2, 8, '성광과 함께 2연 심판'],
  ],
};

const PART3 = Object.entries(TRANS10).flatMap(([cls, rows]) =>
  rows.map(([id, name, element, type, dmg, hits, cd, desc], i) =>
    def(id, name, 3, cls, i < 5 ? 'legend' : 'myth', element, type, dmg, hits, cd, desc, i + 5)));

export const SKILLS2 = [...PART1, ...PART2, ...PART3];
export const SKILL2_BY_ID = Object.fromEntries(SKILLS2.map((s) => [s.id, s]));
export const SKILL2_COUNT = SKILLS2.length; // 120

/* 하위 호환 — 기존 이름 그대로 */
export const SKILLS = SKILLS2;
export const SKILL_BY_ID = SKILL2_BY_ID;

export const SKILL_COST = { common: 10, rare: 16, hero: 24, legend: 36, myth: 56 };
export const skillUpCost = (rarity, lv) => Math.round((SKILL_COST[rarity] || 12) * Math.pow(1.3, lv - 1));
export const skillMul = (lv) => 1 + 0.12 * (Math.max(1, lv) - 1);
export const skillDmg = (s, lv) => Math.round(s.dmg * skillMul(lv) * 100) / 100;
export const skillCd = (s, lv, chill = false) => Math.max(2, s.cd - Math.floor((lv - 1) / 3) + (chill ? 1 : 0));

/* 직업 · 파트별 사용 가능 스킬 */
export function skillsForClass(cls) {
  const parent = CLASSES[cls]?.parent;
  return SKILLS2.filter((s) =>
    s.cls === 'all'
    || s.cls === cls
    || (s.part === 2 && s.cls === parent)
    || (s.cls === 'all'));
}

export function canUseSkill(sk, cls) {
  if (!sk) return false;
  if (sk.cls === 'all') return true;
  if (sk.cls === cls) return true;
  const parent = CLASSES[cls]?.parent;
  return !!parent && sk.cls === parent;
}

export function randomSkill(cls = 'none', partMax = 3) {
  const pool = SKILLS2.filter((s) => canUseSkill(s, cls) && s.part <= partMax);
  const weight = (s) => (s.rarity === 'myth' ? 1 : s.rarity === 'legend' ? 4 : s.rarity === 'hero' ? 10 : s.rarity === 'rare' ? 26 : 60);
  const total = pool.reduce((a, s) => a + weight(s), 0);
  let r = Math.random() * total;
  for (const s of pool) { r -= weight(s); if (r <= 0) return s.id; }
  return pool[pool.length - 1].id;
}
