/* 원정 · 분기 열쇠 · 아레나 등급 데이터 */
export const KEYS = {
  compass: { id: 'compass', name: '정령의 나침반', ico: 'i-compass', stage: 11, desc: '1부 대지 구역(11스테이지) 진입 열쇠', color: '#7dd3ff' },
};

export const DURATIONS = [
  { sec: 15, label: '짧은 원정', mult: 1 },
  { sec: 120, label: '보통 원정', mult: 3.4 },
  { sec: 600, label: '긴 원정', mult: 9 },
];

export const REGIONS = [
  { id: 'moss', name: '이끼 숲', emoji: '🌿', theme: 'forest', unlock: 1, focus: '골드 · 생명의 물약',
    rewards: { gold: 90, shards: 8, item: 'potion' }, key: null },
  { id: 'canyon', name: '붉은 협곡', emoji: '⛰️', theme: 'canyon', unlock: 11, focus: '강화 골드 · 정령의 나침반',
    rewards: { gold: 150, shards: 12, item: 'fury' }, key: 'compass' },
  { id: 'skyline', name: '구름 능선', emoji: '🌪️', theme: 'sky', unlock: 15, focus: '별 조각 · 주사위 지정권',
    rewards: { gold: 130, shards: 22, item: 'dice_pick' }, key: null },
  { id: 'frost', name: '서리 호수', emoji: '❄️', theme: 'ice', unlock: 19, focus: '별 조각 · 정화의 물약',
    rewards: { gold: 160, shards: 26, item: 'purify' }, key: null },
  { id: 'ember', name: '불꽃 제단', emoji: '🔥', theme: 'fire', unlock: 23, focus: '골드 · 부활의 깃털',
    rewards: { gold: 220, shards: 30, item: 'feather' }, key: null },
];

export const RANKS = [
  { key: 'bronze3', name: '브론즈 3', color: '#c98a5a', ico: 'i-helm' },
  { key: 'bronze2', name: '브론즈 2', color: '#c98a5a', ico: 'i-helm' },
  { key: 'bronze1', name: '브론즈 1', color: '#c98a5a', ico: 'i-helm' },
  { key: 'silver3', name: '실버 3', color: '#c3ccd8', ico: 'i-helm' },
  { key: 'silver2', name: '실버 2', color: '#c3ccd8', ico: 'i-helm' },
  { key: 'silver1', name: '실버 1', color: '#c3ccd8', ico: 'i-helm' },
  { key: 'gold3', name: '골드 3', color: '#f0c04c', ico: 'i-arena' },
  { key: 'gold2', name: '골드 2', color: '#f0c04c', ico: 'i-arena' },
  { key: 'gold1', name: '골드 1', color: '#f0c04c', ico: 'i-arena' },
  { key: 'dia3', name: '다이아 3', color: '#7fe4ff', ico: 'i-arena' },
  { key: 'dia2', name: '다이아 2', color: '#7fe4ff', ico: 'i-arena' },
  { key: 'dia1', name: '다이아 1', color: '#7fe4ff', ico: 'i-arena' },
  { key: 'master30', name: '마스터 30', color: '#ff9ad5', ico: 'i-crown' },
  { key: 'master10', name: '마스터 10', color: '#ff9ad5', ico: 'i-crown' },
  { key: 'grandmaster', name: '그랜드마스터', color: '#ffe27a', ico: 'i-crown' },
];
