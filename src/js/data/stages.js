/* 1부 · 엘도니아 대륙과 사천왕 — 26 스테이지
   입문 10 + (대지·바람·빙결·화염) 각 일반 3 + 천왕 1 */
export const PART1_LAPS = 1;   // 보스는 1바퀴를 완주한 뒤 보스 칸에 다시 도착하면 등장

export const ZONES = [
  { id: 'intro', part: 1, emoji: '🌿', name: '모험 입문', from: 1, to: 10, theme: 'forest',
    gimmick: 'none', boss: { name: '숲의 대왕', v: 'm-treeking' }, bossStage: 10,
    note: '기본 보드 · 주사위 감각을 익혀요', color: '#7fc86a' },
  { id: 'earth', part: 1, emoji: '⛰️', name: '대지 구역', from: 11, to: 14, theme: 'canyon',
    gimmick: 'armor', boss: { name: '대지천왕', v: 'm-golem' }, bossStage: 14,
    note: '적 방어력 상승 — 관통·고정 피해가 유리', color: '#d8a15a' },
  { id: 'wind', part: 1, emoji: '🌪️', name: '바람 구역', from: 15, to: 18, theme: 'sky',
    gimmick: 'tailwind', boss: { name: '바람천왕', v: 'm-wisp' }, bossStage: 18,
    note: '순풍 칸(주사위 2배) · 적 회피율 존재', color: '#7fd3c8' },
  { id: 'ice', part: 1, emoji: '❄️', name: '빙결 구역', from: 19, to: 22, theme: 'ice',
    gimmick: 'chill', boss: { name: '빙결천왕', v: 'm-obknight' }, bossStage: 22,
    note: '한기(스킬 쿨타임 +1턴) · 치명타가 유리', color: '#8fc4e8' },
  { id: 'fire', part: 1, emoji: '🔥', name: '화염 구역', from: 23, to: 26, theme: 'fire',
    gimmick: 'burn', boss: { name: '화염천왕', v: 'm-firedragon' }, bossStage: 26,
    note: '화상(매 턴 지속 피해) · 회복·정화가 유리', color: '#ef8a5c' },
];

const POOL = {
  forest: ['m-slime', 'm-mushroom', 'm-wolf', 'm-golem'],
  canyon: ['m-golem', 'm-orc', 'm-lizard', 'm-skel'],
  sky: ['m-wisp', 'm-bat', 'm-stareye', 'm-imp'],
  ice: ['m-obknight', 'm-bat', 'm-skel', 'm-stareye'],
  fire: ['m-lizard', 'm-lavaslime', 'm-emberbat', 'm-firedragon'],
};
const MON_NAME = {
  'm-slime': '이끼 슬라임', 'm-mushroom': '버섯 요정', 'm-wolf': '덩굴 늑대', 'm-golem': '숲 골렘',
  'm-orc': '오크 전사', 'm-lizard': '화염 도마뱀', 'm-skel': '해골 병사', 'm-wisp': '성운 정령',
  'm-bat': '던전 박쥐', 'm-stareye': '별눈알', 'm-imp': '유성 임프', 'm-obknight': '흑요석 기사',
  'm-lavaslime': '용암 슬라임', 'm-emberbat': '불꽃 박쥐', 'm-firedragon': '화염 드래곤',
  'm-treeking': '숲의 대왕', 'm-goblin': '고블린 궁수', 'm-mage': '어둠 마도사',
  'm-devourer': '별을 삼킨 자', 'm-boneking': '뼈의 왕',
};

const NAMES = [
  '모험의 시작', '이끼 숲 오솔길', '버섯 언덕', '졸졸 개울길', '고목나무 터',
  '달빛 풀밭', '숲의 갈림길', '이끼 신전', '대왕의 문턱', '숲의 대왕',
  '대지의 관문', '붉은 협곡', '바위 거인의 길', '대지천왕',
  '바람의 능선', '구름다리', '천공의 유적', '바람천왕',
  '서리 숲', '얼음 호수', '빙결 성채', '빙결천왕',
  '화염 협로', '용암 다리', '불꽃 제단', '화염천왕',
];

export const zoneOf = (stage) => ZONES.find((z) => stage >= z.from && stage <= z.to) || ZONES[0];
export const isBossStage = (stage) => !!ZONES.find((z) => z.bossStage === stage);
export const isZoneStart = (stage) => !!ZONES.find((z) => z.from === stage);

export const STAGES = NAMES.map((name, i) => {
  const n = i + 1;
  const zone = zoneOf(n);
  const boss = isBossStage(n);
  const pool = POOL[zone.theme];
  const recLevel = Math.max(1, Math.min(30, 1 + Math.floor((n - 1) * 1.05)));
  return {
    n,
    name,
    zone: zone.id,
    theme: zone.theme,
    gimmick: zone.gimmick,
    boss,
    bossName: boss ? zone.boss.name : null,
    bossArt: boss ? zone.boss.v : null,
    enemies: boss ? [pool[0], pool[1]] : [pool[(n) % pool.length], pool[(n + 1) % pool.length]],
    recLevel,
    laps: PART1_LAPS,
    gold: 60 + n * 14,
    shards: 6 + Math.floor(n / 3),
    firstGold: 120 + n * 30,
    firstShards: 15 + n * 2,
  };
});

export const STAGE_BY_N = Object.fromEntries(STAGES.map((s) => [s.n, s]));
export const monName = (v) => MON_NAME[v] || '몬스터';

/* 보드 16칸 — 구역별 특수 칸이 섞인다 */
const BASE = ['start', 'battle', 'treasure', 'battle', 'forge', 'luck', 'battle', 'heal',
  'treasure', 'battle', 'forge', 'luck', 'battle', 'heal', 'treasure', 'boss'];

export function tilesFor(stage) {
  const zone = zoneOf(stage);
  const tiles = BASE.slice();
  if (zone.gimmick === 'tailwind') {
    tiles[5] = 'tailwind';
    tiles[11] = 'luck';
  }
  if (zone.gimmick === 'chill') {
    tiles[3] = 'treasure';
    tiles[8] = 'heal';
  }
  if (zone.gimmick === 'burn') {
    tiles[7] = 'forge';
    tiles[13] = 'heal';
  }
  if (zone.gimmick === 'armor') {
    tiles[4] = 'forge';
    tiles[12] = 'forge';
  }
  return tiles;
}

export const TILE_META = {
  start:   { ico: 'i-flag',   label: '출발', cls: 'start' },
  battle:  { ico: 'i-sword',  label: '전투', cls: 'battle' },
  treasure:{ ico: 'i-chest',  label: '보물', cls: 'treasure' },
  forge:   { ico: 'i-anvil',  label: '대장간', cls: 'forge' },
  heal:    { ico: 'i-heart',  label: '회복', cls: 'heal' },
  luck:    { ico: 'i-clover', label: '행운', cls: 'luck' },
  tailwind:{ ico: 'i-clover', label: '순풍', cls: 'tailwind' },
  boss:    { ico: 'i-crown',  label: 'BOSS', cls: 'boss' },
};

export const GIMMICK_INFO = {
  none: { name: '평온', desc: '특별한 기믹이 없는 기본 구역입니다.' },
  armor: { name: '대지의 방벽', desc: '적 방어력이 35% 오릅니다. 관통·고정 피해가 유리합니다.' },
  tailwind: { name: '순풍', desc: '순풍 칸에서 주사위가 2배로 굴러갑니다. 적 회피율 15%.' },
  chill: { name: '한기', desc: '전투 시작 시 한기(스킬 쿨타임 +1턴)에 걸립니다.' },
  burn: { name: '화상', desc: '매 턴 최대 체력 2%의 지속 피해를 입습니다. 정화로 해제.' },
};
