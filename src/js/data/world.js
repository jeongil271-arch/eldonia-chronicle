/* =========================================================
   2단계 월드 — 1~3부 74스테이지 · 13지역(대륙 5 · 마계 4 · 신계 4)
   - 1부 1~26  : 엘도니아 대륙 + 사천왕        (성장 상한 Lv.30)
   - 2부 27~50 : 마계 — 발록 · 마족 백작 · 마족 공작 · 마왕 (상한 Lv.60)
   - 3부 51~74 : 신계 — 빛의 심판관 · 시간의 감시자 · 창세의 대천사 · 신 (상한 Lv.100)
   ========================================================= */

export const PART_INFO = {
  1: { part: 1, name: '1부 · 엘도니아 대륙', sub: '사천왕과 대륙의 균열', cap: 30, color: '#7fc86a' },
  2: { part: 2, name: '2부 · 마계', sub: '발록에서 마왕까지', cap: 60, color: '#b48cff' },
  3: { part: 3, name: '3부 · 신계', sub: '심판관에서 신까지', cap: 100, color: '#7fd3ff' },
};

export const ZONES = [
  /* ---------- 1부 · 대륙 5 ---------- */
  { id: 'intro', part: 1, emoji: '🌿', name: '햇살 숲길', from: 1, to: 10, theme: 'forest',
    gimmick: 'none', boss: { name: '숲의 대왕', v: 'm-treeking' }, bossStage: 10,
    note: '기본 보드 · 주사위 감각을 익혀요', color: '#7fc86a', key: null },
  { id: 'earth', part: 1, emoji: '⛰️', name: '어둠의 던전', from: 11, to: 14, theme: 'canyon',
    gimmick: 'armor', boss: { name: '대지천왕', v: 'm-golem' }, bossStage: 14,
    note: '적 방어력 상승 — 관통·고정 피해가 유리', color: '#d8a15a', key: 'compass' },
  { id: 'wind', part: 1, emoji: '🌪️', name: '별빛 탑', from: 15, to: 18, theme: 'sky',
    gimmick: 'tailwind', boss: { name: '바람천왕', v: 'm-wisp' }, bossStage: 18,
    note: '순풍 칸(주사위 2배) · 적 회피율 존재', color: '#7fd3c8', key: null },
  { id: 'ice', part: 1, emoji: '❄️', name: '용의 계곡', from: 19, to: 22, theme: 'ice',
    gimmick: 'chill', boss: { name: '빙결천왕', v: 'm-obknight' }, bossStage: 22,
    note: '한기(스킬 쿨타임 +1턴) · 치명타가 유리', color: '#8fc4e8', key: null },
  { id: 'fire', part: 1, emoji: '🔥', name: '작열 화산', from: 23, to: 26, theme: 'fire',
    gimmick: 'burn', boss: { name: '화염천왕', v: 'm-firedragon' }, bossStage: 26,
    note: '화상(매 턴 지속 피해) · 회복·정화가 유리', color: '#ef8a5c', key: null },

  /* ---------- 2부 · 마계 4 ---------- */
  { id: 'balrog', part: 2, emoji: '😈', name: '발록의 굴', from: 27, to: 32, theme: 'fire',
    gimmick: 'burn', boss: { name: '발록', v: 'm-balrog' }, bossStage: 32,
    note: '마계 입구 · 화상 지대. 회복·정화 필수', color: '#ff7a4d', key: 'seal' },
  { id: 'count', part: 2, emoji: '🦇', name: '마족 백작의 영지', from: 33, to: 38, theme: 'canyon',
    gimmick: 'armor', boss: { name: '마족 백작', v: 'm-count' }, bossStage: 38,
    note: '흡혈 귀족 · 방어력이 높고 반격한다', color: '#c07bff', key: null },
  { id: 'duke', part: 2, emoji: '🐉', name: '마족 공작의 성채', from: 39, to: 44, theme: 'ice',
    gimmick: 'chill', boss: { name: '마족 공작', v: 'm-duke' }, bossStage: 44,
    note: '한기와 봉쇄 · 쿨타임 관리가 관건', color: '#8fb7ff', key: null },
  { id: 'demonking', part: 2, emoji: '👑', name: '마왕성', from: 45, to: 50, theme: 'fire',
    gimmick: 'burn', boss: { name: '마왕', v: 'm-demonking' }, bossStage: 50,
    note: '2부 최종 · 마왕의 심판. 전 스킬 총동원', color: '#ff5c7a', key: null },

  /* ---------- 3부 · 신계 4 ---------- */
  { id: 'judge', part: 3, emoji: '⚖️', name: '빛의 심판관 전당', from: 51, to: 56, theme: 'sky',
    gimmick: 'tailwind', boss: { name: '빛의 심판관', v: 'm-judge' }, bossStage: 56,
    note: '신계 입구 · 순풍과 광휘. 회피를 노려라', color: '#ffe066', key: 'heavenkey' },
  { id: 'timekeeper', part: 3, emoji: '⏳', name: '시간의 회랑', from: 57, to: 62, theme: 'ice',
    gimmick: 'chill', boss: { name: '시간의 감시자', v: 'm-timekeeper' }, bossStage: 62,
    note: '시간 왜곡 · 한기와 쿨타임 압박', color: '#9be7ff', key: null },
  { id: 'archangel', part: 3, emoji: '🪽', name: '창세의 대천사', from: 63, to: 68, theme: 'forest',
    gimmick: 'none', boss: { name: '창세의 대천사', v: 'm-archangel' }, bossStage: 68,
    note: '성광의 정점 · 회복과 광역이 함께 온다', color: '#fff3b0', key: null },
  { id: 'god', part: 3, emoji: '✨', name: '신의 옥좌', from: 69, to: 74, theme: 'sky',
    gimmick: 'tailwind', boss: { name: '신', v: 'm-god' }, bossStage: 74,
    note: '최종 보스 「신」 · 3부의 끝', color: '#ffd166', key: null },
];

export const TOTAL_STAGES = 74;
export const zoneOf = (stage) => ZONES.find((z) => stage >= z.from && stage <= z.to) || ZONES[ZONES.length - 1];
export const isBossStage = (stage) => !!ZONES.find((z) => z.bossStage === stage);
export const isZoneStart = (stage) => !!ZONES.find((z) => z.from === stage);
export const partOf = (stage) => zoneOf(stage).part;
export const capOfStage = (stage) => PART_INFO[partOf(stage)].cap;
export const zonesOfPart = (part) => ZONES.filter((z) => z.part === part);

/* ---------- 몬스터 ---------- */
const POOL = {
  forest: ['m-slime', 'm-mushroom', 'm-wolf', 'm-golem'],
  canyon: ['m-golem', 'm-orc', 'm-lizard', 'm-skel'],
  sky: ['m-wisp', 'm-bat', 'm-stareye', 'm-imp'],
  ice: ['m-obknight', 'm-bat', 'm-skel', 'm-stareye'],
  fire: ['m-lizard', 'm-lavaslime', 'm-emberbat', 'm-firedragon'],
};
const PART2_POOL = {
  fire: ['m-imp', 'm-lavaslime', 'm-balrogMinion', 'm-emberbat'],
  canyon: ['m-skel', 'm-countGuard', 'm-bat', 'm-orc'],
  ice: ['m-obknight', 'm-dukeGuard', 'm-stareye', 'm-skel'],
  sky: ['m-judgeGuard', 'm-wisp', 'm-stareye', 'm-bat'],
  forest: ['m-archangelGuard', 'm-wisp', 'm-golem', 'm-slime'],
};
export const MON_NAME = {
  'm-slime': '이끼 슬라임', 'm-mushroom': '버섯 요정', 'm-wolf': '덩굴 늑대', 'm-golem': '숲 골렘',
  'm-orc': '오크 전사', 'm-lizard': '화염 도마뱀', 'm-skel': '해골 병사', 'm-wisp': '성운 정령',
  'm-bat': '던전 박쥐', 'm-stareye': '별눈알', 'm-imp': '유성 임프', 'm-obknight': '흑요석 기사',
  'm-lavaslime': '용암 슬라임', 'm-emberbat': '불꽃 박쥐', 'm-firedragon': '화염 드래곤',
  'm-treeking': '숲의 대왕', 'm-goblin': '고블린 궁수', 'm-mage': '어둠 마도사',
  'm-devourer': '별을 삼킨 자', 'm-boneking': '뼈의 왕',
  'm-balrogMinion': '발록의 화염귀', 'm-balrog': '발록',
  'm-countGuard': '마족 근위병', 'm-count': '마족 백작',
  'm-dukeGuard': '공작의 빙결기사', 'm-duke': '마족 공작',
  'm-demonking': '마왕',
  'm-judgeGuard': '빛의 수호천', 'm-judge': '빛의 심판관',
  'm-timekeeper': '시간의 감시자',
  'm-archangelGuard': '창세의 시종', 'm-archangel': '창세의 대천사',
  'm-god': '신',
};
const NAMES = [
  /* 1부 */
  '모험의 시작', '이끼 숲 오솔길', '버섯 언덕', '졸졸 개울길', '고목나무 터',
  '달빛 풀밭', '숲의 갈림길', '이끼 신전', '대왕의 문턱', '숲의 대왕',
  '대지의 관문', '붉은 협곡', '바위 거인의 길', '대지천왕',
  '바람의 능선', '구름다리', '천공의 유적', '바람천왕',
  '서리 숲', '얼음 호수', '빙결 성채', '빙결천왕',
  '화염 협로', '용암 다리', '불꽃 제단', '화염천왕',
  /* 2부 · 마계 */
  '마계의 균열', '검붉은 들판', '발록의 문', '불탄 회랑', '용암 심연', '발록의 굴',
  '백작의 영지', '핏빛 정원', '흡혈 성당', '그림자 시장', '백작의 접견실', '마족 백작',
  '공작의 성채', '서리 감옥', '룬의 탑', '공작의 무도회', '얼어붙은 왕좌', '마족 공작',
  '마왕성 성문', '심판의 다리', '마왕의 정원', '어둠의 제단', '마왕의 옥좌', '마왕',
  /* 3부 · 신계 */
  '신계의 문', '빛의 회랑', '심판의 광장', '천상의 종탑', '광휘의 계단', '빛의 심판관',
  '시간의 회랑', '멈춘 시계탑', '역행의 다리', '무한의 서고', '감시자의 방', '시간의 감시자',
  '창세의 정원', '대천사의 깃털', '성운의 샘', '창세의 성전', '천사의 찬가', '창세의 대천사',
  '신의 문턱', '별의 바다', '창공의 제단', '운명의 저울', '신의 옥좌', '신',
];

const recLevelFor = (n) => {
  const part = partOf(n);
  if (part === 1) return Math.max(1, Math.min(30, 1 + Math.floor((n - 1) * 1.05)));
  if (part === 2) return Math.max(31, Math.min(60, 31 + Math.floor((n - 27) * 1.05)));
  return Math.max(61, Math.min(100, 61 + Math.floor((n - 51) * 1.5)));
};

export const STAGES = NAMES.map((name, i) => {
  const n = i + 1;
  const zone = zoneOf(n);
  const boss = isBossStage(n);
  const part = zone.part;
  const pool = part === 1 ? POOL[zone.theme] : (PART2_POOL[zone.theme] || POOL[zone.theme]);
  const mult = part === 1 ? 1 : part === 2 ? 2.6 : 5.2;
  return {
    n,
    name,
    part,
    zone: zone.id,
    theme: zone.theme,
    gimmick: zone.gimmick,
    boss,
    bossName: boss ? zone.boss.name : null,
    bossArt: boss ? zone.boss.v : null,
    enemies: boss ? [pool[0], pool[1]] : [pool[n % pool.length], pool[(n + 1) % pool.length]],
    recLevel: recLevelFor(n),
    laps: part === 1 ? 1 : part === 2 ? 2 : 3,
    gold: Math.round((60 + n * 14) * mult),
    shards: Math.round((6 + n / 3) * mult),
    firstGold: Math.round((120 + n * 30) * mult),
    firstShards: Math.round((15 + n * 2) * mult),
  };
});

export const STAGE_BY_N = Object.fromEntries(STAGES.map((s) => [s.n, s]));
export const monName = (v) => MON_NAME[v] || '몬스터';

/* ---------- 보드 16칸 ---------- */
const BASE = ['start', 'battle', 'treasure', 'battle', 'forge', 'luck', 'battle', 'heal',
  'treasure', 'battle', 'forge', 'luck', 'battle', 'heal', 'treasure', 'boss'];

export function tilesFor(stage) {
  const zone = zoneOf(stage);
  const tiles = BASE.slice();
  if (zone.gimmick === 'tailwind') { tiles[5] = 'tailwind'; tiles[11] = 'luck'; }
  if (zone.gimmick === 'chill') { tiles[3] = 'treasure'; tiles[8] = 'heal'; }
  if (zone.gimmick === 'burn') { tiles[7] = 'forge'; tiles[13] = 'heal'; }
  if (zone.gimmick === 'armor') { tiles[4] = 'forge'; tiles[12] = 'forge'; }
  return tiles;
}

export const TILE_META = {
  start:   { ico: 'i-flag',    label: '출발', cls: 'start' },
  battle:  { ico: 'i-sword',   label: '전투', cls: 'battle' },
  treasure:{ ico: 'i-chest',   label: '보물', cls: 'treasure' },
  forge:   { ico: 'i-anvil',   label: '대장간', cls: 'forge' },
  heal:    { ico: 'i-heart',   label: '회복', cls: 'heal' },
  luck:    { ico: 'i-clover',  label: '행운', cls: 'luck' },
  tailwind:{ ico: 'i-clover',  label: '순풍', cls: 'tailwind' },
  boss:    { ico: 'i-crown',   label: 'BOSS', cls: 'boss' },
};

export const GIMMICK_INFO = {
  none: { name: '평온', desc: '특별한 기믹이 없는 기본 구역입니다.' },
  armor: { name: '대지의 방벽', desc: '적 방어력이 35% 오릅니다. 관통·고정 피해가 유리합니다.' },
  tailwind: { name: '순풍', desc: '순풍 칸에서 주사위가 2배로 굴러갑니다. 적 회피율 15%.' },
  chill: { name: '한기', desc: '전투 시작 시 한기(스킬 쿨타임 +1턴)에 걸립니다.' },
  burn: { name: '화상', desc: '매 턴 최대 체력 2%의 지속 피해를 입습니다. 정화로 해제.' },
};

/* ---------- 분기 열쇠 3종 ---------- */
export const KEYS = {
  compass:   { id: 'compass', name: '정령의 나침반', ico: 'i-compass', stage: 11, desc: '1부 어둠의 던전 진입 열쇠', color: '#7dd3ff' },
  seal:      { id: 'seal', name: '마계 균열 봉인석', ico: 'i-shard', stage: 27, desc: '2부 마계 진입 열쇠', color: '#b48cff' },
  heavenkey: { id: 'heavenkey', name: '신계의 열쇠', ico: 'i-crown', stage: 51, desc: '3부 신계 진입 열쇠', color: '#ffe27a' },
};

/* ---------- 원정 13지역 ---------- */
export const DURATIONS = [
  { sec: 15, label: '짧은 원정', mult: 1 },
  { sec: 120, label: '보통 원정', mult: 3.4 },
  { sec: 600, label: '긴 원정', mult: 9 },
];

export const REGIONS = [
  /* 대륙 5 */
  { id: 'moss', part: 1, name: '햇살 숲길', emoji: '🌿', theme: 'forest', unlock: 1, focus: '골드 · 생명의 물약', rewards: { gold: 90, shards: 8, item: 'potion' }, key: null },
  { id: 'canyon', part: 1, name: '붉은 협곡', emoji: '⛰️', theme: 'canyon', unlock: 11, focus: '강화 골드 · 정령의 나침반', rewards: { gold: 150, shards: 12, item: 'fury' }, key: 'compass' },
  { id: 'skyline', part: 1, name: '구름 능선', emoji: '🌪️', theme: 'sky', unlock: 15, focus: '별 조각 · 주사위 지정권', rewards: { gold: 130, shards: 22, item: 'dice_pick' }, key: null },
  { id: 'frost', part: 1, name: '서리 호수', emoji: '❄️', theme: 'ice', unlock: 19, focus: '별 조각 · 정화의 물약', rewards: { gold: 160, shards: 26, item: 'purify' }, key: null },
  { id: 'ember', part: 1, name: '불꽃 제단', emoji: '🔥', theme: 'fire', unlock: 23, focus: '골드 · 부활의 깃털', rewards: { gold: 220, shards: 30, item: 'feather' }, key: null },
  /* 마계 4 */
  { id: 'rift', part: 2, name: '마계 균열', emoji: '😈', theme: 'fire', unlock: 27, focus: '마계 골드 · 봉인석 파편', rewards: { gold: 420, shards: 60, item: 'fury' }, key: null },
  { id: 'bloodgarden', part: 2, name: '핏빛 정원', emoji: '🦇', theme: 'canyon', unlock: 33, focus: '별 조각 · 흡혈 결정', rewards: { gold: 480, shards: 78, item: 'purify' }, key: null },
  { id: 'frozenkeep', part: 2, name: '서리 성채', emoji: '🏰', theme: 'ice', unlock: 39, focus: '강화석 · 빙결 룬', rewards: { gold: 540, shards: 92, item: 'feather' }, key: null },
  { id: 'darkthrone', part: 2, name: '어둠의 옥좌', emoji: '👑', theme: 'fire', unlock: 45, focus: '대량 골드 · 마왕의 파편', rewards: { gold: 680, shards: 120, item: 'fury' }, key: 'seal' },
  /* 신계 4 */
  { id: 'halloflight', part: 3, name: '빛의 전당', emoji: '⚖️', theme: 'sky', unlock: 51, focus: '신계 골드 · 성광 조각', rewards: { gold: 900, shards: 160, item: 'purify' }, key: null },
  { id: 'timerift', part: 3, name: '시간의 틈', emoji: '⏳', theme: 'ice', unlock: 57, focus: '별 조각 · 시간의 모래', rewards: { gold: 1000, shards: 190, item: 'dice_pick' }, key: null },
  { id: 'genesisgarden', part: 3, name: '창세의 정원', emoji: '🪽', theme: 'forest', unlock: 63, focus: '강화석 · 창세의 깃털', rewards: { gold: 1150, shards: 220, item: 'feather' }, key: null },
  { id: 'throneofgod', part: 3, name: '신의 옥좌', emoji: '✨', theme: 'sky', unlock: 69, focus: '최대 보상 · 신의 파편', rewards: { gold: 1500, shards: 300, item: 'feather' }, key: 'heavenkey' },
];

/* ---------- 아레나 등급 15단계 ---------- */
export const RANKS = [
  { key: 'bronze3', name: '브론즈 3', tier: 'bronze', step: 3, min: 0, color: '#c98a5a', ico: 'i-helm' },
  { key: 'bronze2', name: '브론즈 2', tier: 'bronze', step: 2, min: 120, color: '#c98a5a', ico: 'i-helm' },
  { key: 'bronze1', name: '브론즈 1', tier: 'bronze', step: 1, min: 260, color: '#c98a5a', ico: 'i-helm' },
  { key: 'silver3', name: '실버 3', tier: 'silver', step: 3, min: 420, color: '#c3ccd8', ico: 'i-helm' },
  { key: 'silver2', name: '실버 2', tier: 'silver', step: 2, min: 600, color: '#c3ccd8', ico: 'i-helm' },
  { key: 'silver1', name: '실버 1', tier: 'silver', step: 1, min: 800, color: '#c3ccd8', ico: 'i-helm' },
  { key: 'gold3', name: '골드 3', tier: 'gold', step: 3, min: 1020, color: '#f0c04c', ico: 'i-arena' },
  { key: 'gold2', name: '골드 2', tier: 'gold', step: 2, min: 1260, color: '#f0c04c', ico: 'i-arena' },
  { key: 'gold1', name: '골드 1', tier: 'gold', step: 1, min: 1520, color: '#f0c04c', ico: 'i-arena' },
  { key: 'plat3', name: '플래티넘 3', tier: 'plat', step: 3, min: 1800, color: '#7fe4c0', ico: 'i-arena' },
  { key: 'plat2', name: '플래티넘 2', tier: 'plat', step: 2, min: 2100, color: '#7fe4c0', ico: 'i-arena' },
  { key: 'plat1', name: '플래티넘 1', tier: 'plat', step: 1, min: 2420, color: '#7fe4c0', ico: 'i-arena' },
  { key: 'dia3', name: '다이아 3', tier: 'dia', step: 3, min: 2760, color: '#7fe4ff', ico: 'i-arena' },
  { key: 'dia2', name: '다이아 2', tier: 'dia', step: 2, min: 3120, color: '#7fe4ff', ico: 'i-arena' },
  { key: 'dia1', name: '다이아 1', tier: 'dia', step: 1, min: 3500, color: '#7fe4ff', ico: 'i-arena' },
  { key: 'master30', name: '마스터 30', tier: 'master', step: 30, min: 3900, color: '#ff9ad5', ico: 'i-crown', weekly: true },
  { key: 'master10', name: '마스터 10', tier: 'master', step: 10, min: 5000, color: '#ff9ad5', ico: 'i-crown', weekly: true },
  { key: 'grandmaster', name: '그랜드마스터', tier: 'gm', step: 1, min: 6400, color: '#ffe27a', ico: 'i-crown', weekly: true },
];

export const rankOf = (rating) => {
  let out = RANKS[0];
  for (const r of RANKS) if (rating >= r.min) out = r;
  return out;
};
export const nextRankOf = (rating) => RANKS.find((r) => r.min > rating) || null;
