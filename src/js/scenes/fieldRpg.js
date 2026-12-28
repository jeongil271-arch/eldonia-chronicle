/* =========================================================
   평면 액션 RPG 필드 탐험 (원정 13지역) — 확정 시안: downloads/world_rpg_preview.png
   - Canvas 2D 필드(타일맵 · 흙길 · 개울/나무다리 · 나무 · 바위 · 풀/꽃 · 보물상자)
   - 카메라 추적, 좌하 조이스틱(터치/마우스) + WASD/방향키, 우하 공격 · 대시 · 원정 스킬 메달 5개(v17)
   - 몬스터 배회/추격/공격, 처치 20마리 목표(+보스), 보물상자, 클리어 보상 팝업
   ========================================================= */
import { nf, clamp, tint } from '../core/util.js?v=20261229_1';
import { sfx } from '../core/audio.js?v=20261229_1';
import { state, addGold, addShards, grantItem, hasKey, grantKey, playerStats } from '../core/state.js?v=20261229_1';
import { REGIONS, KEYS, PART_INFO, monName } from '../data/world.js?v=20261229_1';
import { ITEMS } from '../data/items.js?v=20261229_1';
import { SKILL2_BY_ID, ELEMENTS } from '../data/skills2.js?v=20261229_1';
import { charImg, CHAR_BY_ID, atkFrames, atkFrameMeta } from '../data/chars.js?v=20261229_1';
import { charFace, monArt } from '../art.js?v=20261229_1';
import { openModal, toast } from '../core/ui.js?v=20261229_1';

/* ============================ 상수 ============================ */
const TILE = 40;
const MW = 620;            /* v14: 44 → 440 (면적 100배) */
const MH = 620;
const MAP_W = MW * TILE;   /* 17,600px */
const MAP_H = MH * TILE;   /* 17,600px */
const CHUNK_PX = 640;      /* 640×640px 청크 단위 스트리밍 (16×16 타일) */
const CHUNK_TILES = CHUNK_PX / TILE;
const CHUNKS_X = Math.ceil(MW / CHUNK_TILES);
const CHUNKS_Y = Math.ceil(MH / CHUNK_TILES);
const CHUNK_CANVAS_MAX = 20;
const TARGET = 20;
const BOSS_AT = 9;

/* v14: 구역(바이옴·랜드마크) 8종 — 지역 시드로 위치가 조금씩 달라진다 */
const ZONE_DEFS = [
  { id: 'plaza',   name: '시작 광장',        icon: '🏛️', fx: 0.42, fy: 0.62, r: 10, tier: 0,   tint: '#ffe2a0', mapColor: '#e2cf90' },
  { id: 'forest',  name: '고목 숲',          icon: '🌳', fx: 0.19, fy: 0.43, r: 18, tier: 1,   tint: '#2f8a4a', mapColor: '#3f8f4a' },
  { id: 'river',   name: '굽이치는 강 나루',  icon: '🌉', fx: 0.55, fy: 0.20, r: 13, tier: 2,   tint: '#5ec8e8', mapColor: '#4aa6cc' },
  { id: 'crystal', name: '수정 언덕',         icon: '💠', fx: 0.84, fy: 0.11, r: 14, tier: 2.5, tint: '#9f8fe8', mapColor: '#8f7ad6' },
  { id: 'ruins',   name: '폐허 신전 터',      icon: '🏛', fx: 0.78, fy: 0.34, r: 16, tier: 3,   tint: '#c9bfa4', mapColor: '#9a917c' },
  { id: 'lake',    name: '달빛 호수',         icon: '🌙', fx: 0.62, fy: 0.80, r: 15, tier: 3,   tint: '#4aa8dc', mapColor: '#3f88b8' },
  { id: 'altar',   name: '숨겨진 보물 제단',   icon: '💎', fx: 0.14, fy: 0.80, r: 12, tier: 4,   tint: '#d8b040', mapColor: '#c9a13a' },
  { id: 'nest',    name: '몬스터 둥지',       icon: '💀', fx: 0.87, fy: 0.76, r: 16, tier: 5,   tint: '#8a3a2a', mapColor: '#8a3a2a' },
  { id: 'meadow',  name: '바람 꽃밭',         icon: '🌸', fx: 0.30, fy: 0.18, r: 13, tier: 1.5, tint: '#ffb7d5', mapColor: '#e88bb8' },
  { id: 'cave',    name: '수정 동굴 입구',     icon: '🔮', fx: 0.08, fy: 0.30, r: 12, tier: 2.5, tint: '#9f8fe8', mapColor: '#7a68c8' },
  { id: 'falls',   name: '은빛 폭포',         icon: '💧', fx: 0.45, fy: 0.42, r: 12, tier: 2,   tint: '#5ec8e8', mapColor: '#4aa6cc' },
  { id: 'grove',   name: '달빛 숲',           icon: '🌙', fx: 0.28, fy: 0.88, r: 13, tier: 3.5, tint: '#7fd3ff', mapColor: '#5a8fc8' },
  { id: 'peak',    name: '바람 봉우리',       icon: '⛰️', fx: 0.92, fy: 0.52, r: 13, tier: 4,   tint: '#c9d4e8', mapColor: '#9aa8c8' },
  { id: 'abyss',   name: '심연의 구덩이',     icon: '🕳️', fx: 0.55, fy: 0.94, r: 12, tier: 5,   tint: '#5a4a8a', mapColor: '#4a3a7a' },
  { id: 'orchard', name: '황금 과수원',       icon: '🍎', fx: 0.62, fy: 0.58, r: 11, tier: 2.5, tint: '#ffd166', mapColor: '#e8b84a' },
  { id: 'marsh',   name: '안개 습지',         icon: '🌫️', fx: 0.10, fy: 0.58, r: 11, tier: 3,   tint: '#9fc8b8', mapColor: '#7aa894' },
  { id: 'shrine',  name: '별빛 사당',         icon: '⭐', fx: 0.72, fy: 0.20, r: 11, tier: 3.5, tint: '#ffe9a8', mapColor: '#e8d088' },
  { id: 'cliff',   name: '붉은 절벽',         icon: '🧗', fx: 0.38, fy: 0.72, r: 11, tier: 4,   tint: '#e88a6a', mapColor: '#c86a4a' },
];

/* v14: 전설·초월 신수 발밑 오라·꼬리 색 */
const CHAR_AURA = {
  crystaldragon: ['#8fe8ff', '#e8fbff'],
  thundertiger: ['#ffe27a', '#b9a6ff'],
  goldenphoenix: ['#ffd166', '#ff8a3d'],
  nebuladragon: ['#b9a6ff', '#7dd3fc'],
  /* v26: 대기(idle) 발밑 링 색 통일 — 테오메카 = 은빛 메인(#E2E8F0) + 은은한 청록(#5EEAD4) 포인트 / 녹테론 = 보라 링·광채(#C084FC) + 은빛 코어(#E8EEF8) */
  theomecha: ['#e2e8f0', '#5eead4'],
  noctheron: ['#c084fc', '#e8eef8'],
};

/* v26: 초월 신수 대기(idle) 오라의 별가루·회전 링 팔레트(캐릭터별).
   · noctheron = 은빛 코어(별가루 #FFFFFF·#E8EEF8·#E9D5FF) + 보라색 링(#C084FC·#A855F7·#7C3AED)
   · theomecha = 은빛 메인(별가루 #FFFFFF·#F1F5F9·#E2E8F0) + 은은한 청록 포인트(#99F6E4)
   등록되지 않은 초월(성운 창세룡)은 기존 무지개 오로라(hsla) 경로 그대로(무변경). */
const MYTH_IDLE_AURA = {
  noctheron: {
    stars: ['#ffffff', '#e8eef8', '#e9d5ff', '#c084fc'], rings: ['#c084fc', '#a855f7', '#7c3aed'],
    circle: { outer: '#c084fc', inner: '#e8eef8', glow: '#a855f7' },   /* 발밑 링: 보라 링 + 은빛 코어 */
  },
  theomecha: {
    stars: ['#ffffff', '#f1f5f9', '#e2e8f0', '#99f6e4'], rings: ['#e2e8f0', '#cbd5e1', '#99f6e4'],
    circle: { outer: '#e2e8f0', inner: '#99f6e4', glow: '#cbd5e1' },   /* 발밑 링: 은빛 메인 + 은은한 청록 포인트 */
  },
};

/* v18: 초월 신수(성운 창세룡) 기본 공격 5컷 키프레임 연출 — 준비(1) · 가속(2) · 정점 휘두르기(3) · 팔로우스루(4) · 마무리(5) */
const MYTH_ATK_DUR = 0.50;                     /* 5컷이 매끄럽게 읽히는 기본 공격 길이 */
const MYTH_ATK_DPS_K = MYTH_ATK_DUR / 0.40;    /* 기존 0.40초 주기와 DPS 동일 유지(1.25배 피해) */
const MYTH_CUT1 = 0.18, MYTH_CUT2 = 0.36, MYTH_CUT3 = 0.60, MYTH_CUT4 = 0.80; /* 진행률 구간: 준비 <0.18 · 가속 <0.36 · 정점 휘두르기 <0.60 · 팔로우스루 <0.80 · 마무리 ≥0.80 */
const MYTH_HIT_P = 0.48;                       /* 타격 프레임(정점 휘두르기 중반 — 궤적이 기운 다음 적중) */
const MYTH_SWEEP_P = MYTH_CUT3 - MYTH_CUT1;    /* 초승달 궤적 스윕 구간(컷2 시작 → 컷3 끝) */
const MYTH_SLASH_A0 = -0.98, MYTH_SLASH_A1 = 2.62; /* 초승달 궤적 각도(우측 공격 기준, 시계방향) */
const mythCutOf = (p) => p < MYTH_CUT1 ? 0 : p < MYTH_CUT2 ? 1 : p < MYTH_CUT3 ? 2 : p < MYTH_CUT4 ? 3 : 4;

/* v19: 전설 신수 3종(천둥 백호 · 황금 불사조 · 수정 용) 기본 공격 5컷 키프레임 연출.
   초월과 같은 5컷 구조(준비 → 가속 → 정점 → 팔로우스루 → 마무리)를 쓰고, 궤적 색감·모양은 각 캐릭터 속성에 맞춰 차별화한다.
   - 공격 길이 0.46초 · atkCd 0.46초 · 피해 1.15배(LEG_ATK_DPS_K)로 기존 0.40초 주기 DPS 동일.
   - 크기는 확정된 전설 필드 체급 1.20배(104×1.20 = 124.8px) 기준. */
const LEG_ATK_DUR = 0.46;
const LEG_ATK_DPS_K = LEG_ATK_DUR / 0.40;
const LEG_HIT_P = 0.48;                       /* 타격 프레임(정점 타격 중반) */
const LEG_CUT1 = 0.18, LEG_CUT2 = 0.36, LEG_CUT3 = 0.60, LEG_CUT4 = 0.80; /* 진행률 구간: 준비 <0.18 · 가속 <0.36 · 정점 타격 <0.60 · 팔로우스루 <0.80 · 마무리 ≥0.80 */
const LEG_SWEEP_P = LEG_CUT3 - LEG_CUT1;      /* 속성 궤적 스윕 구간(컷2 시작 → 컷3 끝) */
const legCutOf = (p) => p < LEG_CUT1 ? 0 : p < LEG_CUT2 ? 1 : p < LEG_CUT3 ? 2 : p < LEG_CUT4 ? 3 : 4;

/* 전설 3종 기본 공격 이펙트 설정 — 속성별 색·입자 종류·궤적 각도(우측 공격 기준, 시계방향) */
const LEGEND_ATK = {
  thundertiger: {
    /* 천둥 백호: 청백·황금 번개 할퀴기 — 3줄 발톱 궤적 + 스파크 */
    hot: '#f2fbff', core: '#8fdcff', mid: '#3f9bff', deep: '#2a5fe0', gold: '#ffe066',
    sparkCols: ['#eaf6ff', '#7fd0ff', '#ffe066'],
    slash: { a0: -1.22, a1: 1.52 },
  },
  goldenphoenix: {
    /* 황금 불사조: 황금·주홍 화염 날개 궤적 + 불티/깃털 */
    hot: '#fff6cf', core: '#ffd166', mid: '#ff8a2e', deep: '#e0361f', gold: '#ffe9a0',
    sparkCols: ['#ffd166', '#ff8a2e', '#ff4a2a'],
    slash: { a0: -1.36, a1: 1.86 },
  },
  crystaldragon: {
    /* 수정 용: 하늘·보라 수정 참격 궤적 + 수정 파편 */
    hot: '#f2fbff', core: '#9fd8ff', mid: '#7f8bff', deep: '#8a4cf0', gold: '#d9c2ff',
    sparkCols: ['#9fd8ff', '#b58cff', '#eaf2ff'],
    slash: { a0: -1.06, a1: 1.48 },
  },
};

/* v25: 초월 신수 기본 공격 궤적·이펙트 팔레트 — 캐릭터별 색으로 분기한다.
   · noctheron(녹테론) = 은색 고온 코어(#FFFFFF·#E9D5FF) + 보라 궤적(#C084FC·#A855F7·#7C3AED·#4C1D95) + 은빛(#E8EEF8) 림
   · theomecha(테오메카) = 은색 궤적(#FFFFFF·#E2E8F0·#CBD5E1·#94A3B8) + 아주 옅은 청록(#5EEAD4) 포인트
   · 미등록(성운 창세룡)은 팔레트 없이 기존 v18 붉은·금빛 리터럴 경로를 그대로 쓴다(무변경).
   색은 [r,g,b] 튜플로 두고 rgba(c, a)로 조립한다. */
const MYTH_ATK = {
  noctheron: {
    /* 대형 초승달 궤적(mythSlash) */
    bloom: [[192, 132, 252], [168, 85, 247], [124, 58, 237], [76, 29, 149]],
    hot: [255, 255, 255], hot2: [233, 213, 255], mid: [192, 132, 252], main: [168, 85, 247], deep: [124, 58, 237], dark: [76, 29, 149],
    line1: [168, 85, 247], line2: [192, 132, 252], lineHot: [255, 255, 255], wave: [216, 180, 254], rim: [232, 238, 248],
    echo1: [192, 132, 252], echo2: [233, 213, 255], echo2Step: [0, -10, -4],
    inner: [232, 238, 248], innerStep: [0, 0, 0],
    flow: [216, 180, 254], flowStep: [0, -10, -10],
    fCore: [255, 255, 255], fMid: [216, 180, 254], fOut: [168, 85, 247], fs1: [168, 85, 247], fs2: [255, 255, 255], fs3: [192, 132, 252],
    /* 컷1 점화·컷2~3 파편·피격 */
    ign: [[255, 255, 255], [216, 180, 254], [168, 85, 247], [88, 28, 135]],
    ignLines: ['#7c3aed', '#a855f7', '#ffffff'], ignSparks: ['#ffffff', '#c084fc'],
    igniteP: ['#a855f7', '#e9d5ff'],
    burst: { shard: ['#e8eef8', '#8b5cf6'], star: '#ffffff', ember: ['#a855f7', '#c084fc'], spark: '#c084fc' },
    hitSparks: '#e9d5ff', hitEmber: '#c084fc', hitShard: ['#e8eef8', '#a855f7'],
    hitGlow: [[255, 255, 255], [192, 132, 252], [124, 58, 237]], hitRing: [216, 180, 254], hitCenter: [233, 213, 255],
    /* 발밑 8각 별 마법진 */
    circle: { base: [[48, 18, 96], [52, 20, 104], [96, 44, 180], [168, 85, 247], [192, 132, 252]], glow1: [168, 85, 247], glow2: [192, 132, 252], line: [233, 213, 255], diaGlow: [168, 85, 247], diaFill: [232, 238, 248], dot: [255, 255, 255] },
  },
  theomecha: {
    /* 은색 궤적 — 백색 코어 + 은빛(#E2E8F0·#CBD5E1·#94A3B8) */
    bloom: [[226, 232, 240], [203, 213, 225], [148, 163, 184], [100, 116, 139]],
    hot: [255, 255, 255], hot2: [241, 245, 249], mid: [226, 232, 240], main: [203, 213, 225], deep: [148, 163, 184], dark: [100, 116, 139],
    line1: [203, 213, 225], line2: [226, 232, 240], lineHot: [255, 255, 255], wave: [241, 245, 249], rim: [148, 163, 184],
    echo1: [148, 163, 184], echo2: [226, 232, 240], echo2Step: [0, -8, -10],
    inner: [153, 246, 228], innerStep: [0, -6, -10],       /* 아주 옅은 청록 포인트 */
    flow: [241, 245, 249], flowStep: [0, -6, -6],
    fCore: [255, 255, 255], fMid: [226, 232, 240], fOut: [148, 163, 184], fs1: [148, 163, 184], fs2: [255, 255, 255], fs3: [203, 213, 225],
    ign: [[255, 255, 255], [226, 232, 240], [148, 163, 184], [100, 116, 139]],
    ignLines: ['#94a3b8', '#cbd5e1', '#ffffff'], ignSparks: ['#ffffff', '#cbd5e1'],
    igniteP: ['#cbd5e1', '#ffffff'],
    burst: { shard: ['#e2e8f0', '#94a3b8'], star: '#ffffff', ember: ['#cbd5e1', '#e2e8f0'], spark: '#99f6e4' },
    hitSparks: '#e2e8f0', hitEmber: '#cbd5e1', hitShard: ['#ffffff', '#94a3b8'],
    hitGlow: [[255, 255, 255], [203, 213, 225], [148, 163, 184]], hitRing: [226, 232, 240], hitCenter: [241, 245, 249],
    circle: { base: [[62, 74, 92], [66, 78, 96], [118, 132, 150], [203, 213, 225], [226, 232, 240]], glow1: [148, 163, 184], glow2: [203, 213, 225], line: [248, 250, 252], diaGlow: [148, 163, 184], diaFill: [255, 255, 255], dot: [153, 246, 228] },
  },
};

/* v26: 초월 신수 기본 공격 5컷 키프레임 체급 보정 — 새 풀프레임(1400×920) PNG 기준.
   새 프레임은 대기(idle) 기준 외형을 공통 캔버스에 SAFE_H=860 · 발밑 BASE_Y=898 로 정규화한 풀프레임이다.
   · 대기 스프라이트(384×384)의 내용 높이 = 372/384 = 0.96875 → 화면 표시 높이 0.96875 × size
   · 새 프레임의 내용 높이 = 860 / figH(900) = 0.95556 → s = 0.96875 × 900 / 860 = 1.014
   · feet = 프레임 원본에서 발바닥이 닿는 y(1400×920 좌표, 새 프레임 BASE_Y=898) — 이 점을 기존 발밑 기준선에 고정
   기존 v25의 ×1.40·×1.75는 좁은 세로 띠(구 뮤즈 5컷)의 작은 몸을 억지로 키운 보정값 → 새 풀프레임 기준으로 재조정.
   등록되지 않은 캐릭터(성운 창세룡·전설 3종·일반)는 원본 그대로(1.0). */
const MYTH_FRAME_FIT = {
  theomecha: { s: 1.014, feet: 898 },
  noctheron: { s: 1.014, feet: 898 },
};

/* v18: 원정 필드 전용 체급 — 일반 1.00배(104px) · 전설 신수 1.20배(124.8px) · 초월 신수 1.35배(140.4px).
   로비·장비실·도감 등 다른 화면의 chars.js CHAR_DISPLAY_SCALE(charScale 1.55/1.72)은 그대로 두고,
   원정 필드에서만 이 체급을 쓴다. 몸·그림자·후광·마법진·기본 공격 궤적·잔상·스킬 시전 높이가 모두 이 체급을 따른다. */
const FIELD_TIER_SCALE = { normal: 1.00, legend: 1.20, transcendent: 1.35 };
function fieldCharScale(id) {
  const tier = (CHAR_BY_ID[id] || {}).tier || 'normal';
  return FIELD_TIER_SCALE[tier] || FIELD_TIER_SCALE.normal;
}

const THEMES = {
  forest: {
    grass: ['#a2d872', '#93cf62', '#aade7a'], grassHi: '#d0f096', grassLo: '#6fb247',
    path: ['#f0d8a2', '#e5c888', '#f7e3b6'], pathEdge: '#b99253', pebble: '#cfae76',
    water: ['#aee5f1', '#72c8e2', '#46a6cc'], waterHi: '#ffffff', bank: '#8ec06c', deep: '#3186b2',
    trunk: '#98663b', trunkDark: '#5f3c1e', trunkHi: '#bd8652',
    leafA: ['#bfe97f', '#7bc653', '#59a940', '#3a8534'], leafB: ['#d0f092', '#93d363', '#6fbc4b', '#47943a'],
    leafOutline: '#2f6623',
    rock: ['#d3dabf', '#a7b099', '#7f8a73'], rockOutline: '#606b56', moss: '#93c85c',
    flower: ['#ff9ec0', '#ffe066', '#ffffff', '#c59bff', '#8fd0ff', '#ffb45c'],
    ambient: '#e9f7b8', ambientType: 'leaf',
    bridge: ['#d9a86c', '#b9864c', '#8a5c2e'],
  },
  canyon: {
    grass: ['#d6af78', '#c9a069', '#e0bc88'], grassHi: '#f0d6a0', grassLo: '#a9824a',
    path: ['#ecbc8e', '#dfa674', '#f4cd9f'], pathEdge: '#a86e42', pebble: '#cd9562',
    water: ['#a9e3e0', '#69c8ca', '#3fa4ad'], waterHi: '#ffffff', bank: '#bb8c5c', deep: '#2c838c',
    trunk: '#9a6238', trunkDark: '#5e381c', trunkHi: '#c28a54',
    leafA: ['#d0d680', '#a2b254', '#879c46', '#6c8438'], leafB: ['#dde08c', '#b4bf62', '#97ab50', '#7a9240'],
    leafOutline: '#52672a',
    rock: ['#e4b48e', '#c4865c', '#9a6442'], rockOutline: '#70462b', moss: '#a6b45c',
    flower: ['#ffb14a', '#ffe066', '#ff8a6a', '#ffffff', '#ffd28a'],
    ambient: '#f3d9a8', ambientType: 'leaf',
    bridge: ['#cc9360', '#a96d3e', '#7c4c28'],
  },
  sky: {
    grass: ['#aee3cf', '#9bd8c1', '#bfecdb'], grassHi: '#dbf7ea', grassLo: '#73c2a7',
    path: ['#f7f0de', '#eae1c6', '#fdf8ea'], pathEdge: '#c7b790', pebble: '#dbcfb2',
    water: ['#c3ebfb', '#84d0f3', '#54addf'], waterHi: '#ffffff', bank: '#a8dcc5', deep: '#3a8cc4',
    trunk: '#a48e6e', trunkDark: '#6c583e', trunkHi: '#c6ae8c',
    leafA: ['#d2f3e6', '#97d9c8', '#74c2b3', '#56a69c'], leafB: ['#e0f8ee', '#aae2d2', '#85cdbd', '#62b1a6'],
    leafOutline: '#3d7f7a',
    rock: ['#e4ecf2', '#bccad8', '#92a4b6'], rockOutline: '#6a7c90', moss: '#a6dec6',
    flower: ['#ffffff', '#cfe0ff', '#ffd9ec', '#d9c4ff', '#ffe98a'],
    ambient: '#ffffff', ambientType: 'star',
    bridge: ['#dcb58a', '#bf9464', '#966c40'],
  },
  ice: {
    grass: ['#d8edf2', '#c6e3ec', '#e6f5f8'], grassHi: '#f7fdff', grassLo: '#9dcada',
    path: ['#f5fbff', '#deeff7', '#ffffff'], pathEdge: '#aacdd9', pebble: '#c8dfe8',
    water: ['#bdecfa', '#78ccee', '#419fd7'], waterHi: '#ffffff', bank: '#b9dce6', deep: '#2c82be',
    trunk: '#8e7c6c', trunkDark: '#5c4e42', trunkHi: '#b49f8b',
    leafA: ['#d9f2f8', '#a6d6e5', '#85c2d7', '#67adc4'], leafB: ['#e6f8fc', '#b8e2ee', '#95cee0', '#74b7cc'],
    leafOutline: '#44809a',
    rock: ['#e3eef5', '#b4c4d4', '#8498ac'], rockOutline: '#62758b', moss: '#c6e6ee',
    flower: ['#ffffff', '#bfe6ff', '#d9d0ff', '#a9e2f0'],
    ambient: '#ffffff', ambientType: 'snow',
    bridge: ['#d6b890', '#b8966c', '#8d6c44'],
  },
  fire: {
    grass: ['#cd9b5f', '#c08d52', '#d8a86e'], grassHi: '#f0c88e', grassLo: '#96693a',
    path: ['#94705a', '#84614b', '#a27d64'], pathEdge: '#5c4132', pebble: '#aa886c',
    water: ['#ffc64e', '#ff8c2c', '#ea551c'], waterHi: '#fff3c4', bank: '#6e4838', deep: '#c63c12',
    trunk: '#72503a', trunkDark: '#402a1c', trunkHi: '#9a6c4c',
    leafA: ['#f7c660', '#ea8e40', '#da6c30', '#bc4d24'], leafB: ['#ffd277', '#f49e4e', '#e47a3a', '#c65a2c'],
    leafOutline: '#8c361a',
    rock: ['#a68c80', '#735e56', '#503f39'], rockOutline: '#3c2e29', moss: '#bd7e42',
    flower: ['#ffd166', '#ff8a3d', '#ffe9a8', '#ff6a4a'],
    ambient: '#ffb15c', ambientType: 'ember',
    bridge: ['#aa7d5e', '#875e42', '#5e3e2a'],
  },
};

const FIELD_POOL = {
  forest: ['m-slime', 'm-mushroom', 'm-goblin', 'm-wolf'],
  canyon: ['m-goblin', 'm-skel', 'm-golem', 'm-orc'],
  sky: ['m-wisp', 'm-imp', 'm-stareye', 'm-bat'],
  ice: ['m-obknight', 'm-skel', 'm-bat', 'm-stareye'],
  fire: ['m-lizard', 'm-lavaslime', 'm-emberbat', 'm-firedragon'],
};

const FIELD_BOSS = {
  moss: 'm-treeking', canyon: 'm-golem', skyline: 'm-wisp', frost: 'm-obknight', ember: 'm-firedragon',
  rift: 'm-balrog', bloodgarden: 'm-count', frozenkeep: 'm-duke', darkthrone: 'm-demonking',
  halloflight: 'm-judge', timerift: 'm-timekeeper', genesisgarden: 'm-archangel', throneofgod: 'm-god',
};

const MON_SIZE = {
  'm-slime': 60, 'm-mushroom': 54, 'm-goblin': 68, 'm-wolf': 70, 'm-orc': 68, 'm-skel': 64,
  'm-golem': 82, 'm-wisp': 62, 'm-imp': 60, 'm-stareye': 58, 'm-bat': 58, 'm-obknight': 74,
  'm-lizard': 64, 'm-lavaslime': 62, 'm-emberbat': 60, 'm-firedragon': 80,
  'm-treeking': 116, 'm-balrog': 114, 'm-count': 112, 'm-duke': 112, 'm-demonking': 116,
  'm-judge': 114, 'm-timekeeper': 112, 'm-archangel': 112, 'm-god': 118,
};

/* ============================ 유틸 ============================ */
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hexA(hex, a) {
  const s = hex.replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
/* v25: [r,g,b] 튜플 + 알파 → rgba() 문자열 (초월 캐릭터별 궤적 팔레트 MYTH_ATK용) */
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
const IMG = new Map();
function getImg(url) {
  if (!url) return null;
  let im = IMG.get(url);
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = url; IMG.set(url, im); }
  return im;
}

/* ============================ SVG 아이콘 ============================ */
const IC = {
  swirl: `<svg class="fr-ico" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#f0fdff" stroke-linecap="round"><path d="M20 21c0-5 7-6 8-1 1 7-7 11-14 7-8-4-7-16 3-19 10-4 20 3 20 14" stroke-width="4" opacity=".96"/><path d="M20 21c0-2.4 3.4-3.2 4.2-.4 .7 3.6-3.6 6-7 4.2-4-2.2-3.2-8.4 1.8-9.8" stroke-width="2.6" opacity=".85"/><path d="M8 30c4 3 10 4 15 2" stroke-width="2.6" opacity=".5"/></g></svg>`,
  leaf: `<svg class="fr-ico" viewBox="0 0 40 40" aria-hidden="true"><g stroke="#f4ffe0" stroke-width="1.4" stroke-linecap="round" opacity=".85"><path d="M8 24l4-3M6 30l5-2M10 34l4-3"/></g><path d="M12 29C12 15 21 7 34 5c1 13-6 23-19 24z" fill="#e9ffc4" stroke="#3f8a2e" stroke-width="1.6" stroke-linejoin="round"/><path d="M13 28C17 20 23 13 31 8" stroke="#4f9e38" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M17 22l-4-5M21 17l2-6M23 20l6-1" stroke="#4f9e38" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="11" cy="30" r="3" fill="#ffffff" opacity=".95"/></svg>`,
  run: `<svg class="fr-ico" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#f2ffe8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="23" cy="9" r="3.6" fill="#f2ffe8" stroke="none"/><path d="M22.6 15l-6 4 5 5-4 8"/><path d="M16.4 19l-6.4 6"/><path d="M21.4 24l7 3"/><path d="M6 31c4 4 10 6 17 5" opacity=".65" stroke-width="2.6"/></g></svg>`,
  dodge: `<svg class="fr-ico" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#fff3d8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="19.5" cy="7" r="3" fill="#fff3d8" stroke="none"/><path d="M18.4 12.2l-5 3 4 4.2-3 7"/><path d="M13.4 15.2l-5 5"/><path d="M17.4 19.4l6 2.2"/><path d="M3.6 12h5M2.6 17h4" opacity=".8" stroke-width="2.2"/></g></svg>`,
  sword: `<svg class="fr-ico" viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(-42 24 24)"><path d="M24 2l5 8v18H19V10z" fill="#fff6d0" stroke="#9a7420" stroke-width="1.7" stroke-linejoin="round"/><path d="M24 5v22" stroke="#fff" stroke-width="1.8" opacity=".85"/><rect x="13" y="28" width="22" height="5" rx="2.5" fill="#ffd66a" stroke="#8a5a18" stroke-width="1.7"/><rect x="20.5" y="33" width="7" height="10" rx="2.5" fill="#c98a3a" stroke="#7a4a16" stroke-width="1.7"/><circle cx="24" cy="45" r="3.2" fill="#ffd66a" stroke="#8a5a18" stroke-width="1.4"/></g></svg>`,
  coin: `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="#b97e16" stroke="#6f4510" stroke-width="1.4"/><circle cx="18" cy="17.2" r="13.4" fill="#f2c23e"/><circle cx="18" cy="16.2" r="10.4" fill="#ffd968"/><path d="M18 10.3l2 4.2 4.6.6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z" fill="#c98a1e" opacity=".85"/><path d="M10 12c1.5-2.4 4-4 6.8-4.6" stroke="#fff6c8" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/></svg>`,
  fsword: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M10.5 1.5L5 7.2 4 6.2l5.7-5.6zM3.6 5.6l2.8 2.8-1 1-2.8-2.8zM2.4 9.2l1.4-1.4 1 1-1.4 1.4z" fill="#4a2602" stroke="#4a2602" stroke-width=".5" stroke-linejoin="round"/></svg>`,
};

/* ============================ 원정탐험 전용 스킬 (fieldSlots 5칸) ============================ */
const FIELD_DEFAULT_IDS = ['slash', 'heal', 'haste', 'firebolt', 'shield'];

/* state.skills.fieldSlots(5칸) → SKILLS2 120종 스킬 데이터. 비어 있거나 알 수 없는 id는 기본 5종으로 대체 */
function fieldSkillIds() {
  const arr = state.skills && Array.isArray(state.skills.fieldSlots) ? state.skills.fieldSlots : [];
  return [0, 1, 2, 3, 4].map((i) => {
    const id = arr[i];
    return (id && SKILL2_BY_ID[id]) ? id : FIELD_DEFAULT_IDS[i];
  });
}

function parsePct(text, fb) {
  const m = /(\d+)\s*%/.exec(text || '');
  return m ? clamp(parseInt(m[1], 10) / 100, 0.05, 0.95) : fb;
}

/* 스킬의 종류/속성/역할을 필드에서 실제로 발동할 형태로 분류한다 */
function classifyFieldSkill(s) {
  const el = s.element || 'physical';
  const type = s.type || '단일';
  const desc = s.desc || '';
  const id = s.id;
  const nm = s.name;
  const hits = clamp(s.hits || 1, 1, 5);

  if (type === '회복') return { kind: 'heal', healPct: parsePct(desc, 0.25) };
  if (type === '보조') {
    if (id === 'sacrifice') return { kind: 'buff_atk', atkPct: 0.30, buffDur: 6, speed: true };
    if (id === 'berserk') return { kind: 'buff_atk', atkPct: 0.45, buffDur: 6, speed: false };
    if (/매 턴/.test(desc)) return { kind: 'regen', healPct: parsePct(desc, 0.08), buffDur: 6 };
    if (/회복/.test(desc)) return { kind: 'heal', healPct: parsePct(desc, 0.20) };
    if (/봉쇄|도발|쿨타임|기절/.test(desc)) {
      const all = /전체|시간/.test(desc) || id === 'timestop';
      return { kind: 'control', radius: all ? 280 : 180, stunDur: id === 'timestop' ? 3.2 : 2.2 };
    }
    if (/방어|피해|죽지|부활|면역|해제/.test(desc)) {
      const p = /완전 방어|죽지/.test(desc) ? 0.65 : parsePct(desc, 0.30);
      return { kind: 'shield', shieldPct: clamp(p, 0.15, 0.75), buffDur: 6 };
    }
    if (/공격|치명|위력/.test(desc)) {
      const speed = id === 'haste' || /민첩|질풍|비천|가속|바람/.test(nm + desc);
      return { kind: 'buff_atk', atkPct: parsePct(desc, 0.25), buffDur: 6, speed };
    }
    return { kind: 'buff_atk', atkPct: 0.25, buffDur: 6, speed: false };
  }

  /* 공격 스킬 — 속성 · 형태별로 필드 이펙트와 판정을 나눈다 */
  if (el === 'fire') {
    if (type === '단일') return { kind: 'projectile', proj: 'fire', range: 340, radius: 66, speed: 430, burn: true };
    return { kind: 'meteor', radius: type === '전체' ? 280 : 200, count: type === '전체' ? clamp(2 + hits, 2, 4) : clamp(1 + hits, 2, 3), burn: true };
  }
  if (el === 'ice') {
    if (type === '단일') return { kind: 'projectile', proj: 'ice', range: 350, radius: 56, speed: 470, slowDur: 2.6 };
    return { kind: 'aoe_self', radius: type === '전체' ? 265 : 165, slowDur: type === '전체' ? 3.0 : 2.4, fxStyle: 'frost' };
  }
  if (el === 'bolt') {
    if (type === '단일') return { kind: 'sky_strike', range: 330, radius: 66, targets: 1, chain: 1 };
    if (type === '전체') return { kind: 'sky_strike', range: 340, radius: 84, targets: clamp(2 + hits, 2, 4), chain: 0 };
    return { kind: 'sky_strike', range: 330, radius: 78, targets: clamp(hits, 1, 3), chain: 1 };
  }
  if (el === 'holy') {
    if (type === '전체') return { kind: 'pillar', range: 300, radius: 270, targets: clamp(3 + hits, 3, 5) };
    if (type === '광역') return { kind: 'pillar', range: 280, radius: 230, targets: clamp(2 + hits, 2, 4) };
    if (type === '근접 광역') return { kind: 'arc', range: 140, arc: 1.55 };
    return { kind: 'pillar', range: 330, radius: 0, targets: 1 };
  }
  if (el === 'star') {
    if (type === '단일') return { kind: 'projectile', proj: 'star', range: 370, radius: 70, speed: 560 };
    if (type === '전체') return { kind: 'meteor', radius: 290, count: clamp(2 + hits, 2, 4), star: true };
    return { kind: 'aoe_self', radius: 190, fxStyle: 'star' };
  }
  if (el === 'dark') {
    if (type === '단일') return { kind: 'projectile', proj: 'void', range: 330, radius: 74, speed: 400, drain: id === 'lifedrain' ? 0.40 : 0, pull: id === 'blackhole' };
    return { kind: 'aoe_self', radius: type === '전체' ? 250 : 170, fxStyle: 'void' };
  }
  if (el === 'wind') {
    if (type === '단일') return { kind: 'dash_strike', range: 135, arc: 1.25 };
    return { kind: 'aoe_self', radius: type === '전체' ? 250 : 160, fxStyle: 'storm', spin: true };
  }
  if (el === 'earth') {
    if (id === 'stonethrow') return { kind: 'projectile', proj: 'rock', range: 320, radius: 72, speed: 360 };
    if (type === '단일') return { kind: 'aoe_far', range: 200, radius: 88, fxStyle: 'quake' };
    return { kind: 'aoe_self', radius: type === '전체' ? 255 : 168, fxStyle: 'quake' };
  }
  /* physical */
  if (type === '단일') return { kind: 'dash_strike', range: 128, arc: 1.15 };
  if (type === '근접 광역') return { kind: 'arc', range: 150, arc: 1.85, spin: id === 'slash' };
  if (type === '전체') return { kind: 'aoe_self', radius: 250, fxStyle: 'blade', spin: true };
  return { kind: 'aoe_self', radius: 162, fxStyle: 'blade', spin: true };
}

/* v12: 스킬 등급(희귀도) → 연출 등급. 1 일반·희귀 / 2 영웅 / 3 전설 / 4 초월 */
const SKILL_FX_RANK = { common: 1, rare: 1, hero: 2, legend: 3, myth: 4 };

function makeFieldSkill(s) {
  const el = s.element || 'physical';
  const color = ELEMENTS[el]?.color || '#d8b384';
  const spec = classifyFieldSkill(s);
  return {
    id: s.id, name: s.name, icon: s.icon, element: el, color,
    hot: tint(color, 0.55), dark: tint(color, -0.45),
    type: s.type, rarity: s.rarity, rank: SKILL_FX_RANK[s.rarity] || 1, desc: s.desc || '',
    cd: Math.round(clamp((s.cd || 4) + 0.5, 3, 9) * 10) / 10, cdLeft: 0,
    dmgMult: Math.round(Math.max(0.55, (s.dmg || 0) * 0.95) * 100) / 100,
    hits: clamp(s.hits || 1, 1, 5),
    ...spec,
  };
}

function buildSkills() {
  return fieldSkillIds().map((id) => makeFieldSkill(SKILL2_BY_ID[id]));
}

/* 스킬 메달 버튼 외형 — 스킬 메달 아트 + 속성 컬러 글로우 + 스킬명 */
function setupSkillButtons(skills, skEls) {
  skills.forEach((sk, i) => {
    const el = skEls[i];
    if (!el) return;
    el.classList.add(`el-${sk.element}`);
    el.innerHTML = `<img class="fr-skart" src="${sk.icon}" alt="" draggable="false"><i class="fr-cd"></i><b class="fr-cdt"></b><span class="fr-skname">${sk.name}</span>`;
    el.title = `${sk.name} · ${sk.desc}`;
    el.setAttribute('aria-label', sk.name);
    el.style.setProperty('--gc', sk.color);
    el.style.background = `radial-gradient(circle at 42% 34%, ${tint(sk.color, 0.58)} 0%, ${sk.color} 46%, ${tint(sk.color, -0.28)} 78%, ${tint(sk.color, -0.55)} 100%)`;
    el.dataset.skill = sk.id;
  });
}

/* ============================ 스프라이트 프리렌더 ============================ */
function leafBlob(g, x, y, r, pal, outline) {
  const rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.12, x, y, r);
  rg.addColorStop(0, tint(pal[0], 0.15));
  rg.addColorStop(0.55, pal[1]);
  rg.addColorStop(1, pal[2]);
  g.fillStyle = rg;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = outline; g.lineWidth = 1.5; g.stroke();
}

function makeTreeSprite(T, s, seed, pal) {
  const c = mkCanvas(220, 220), g = c.getContext('2d');
  const rnd = mulberry(seed);
  g.translate(110, 196); g.scale(s, s);
  /* 그림자 */
  g.fillStyle = 'rgba(22,34,14,.22)';
  g.beginPath(); g.ellipse(7, 2, 30, 10, 0, 0, Math.PI * 2); g.fill();
  /* 줄기 */
  const th = 34, tw = 9;
  const tg = g.createLinearGradient(-tw, 0, tw, 0);
  tg.addColorStop(0, T.trunkDark); tg.addColorStop(0.55, T.trunk); tg.addColorStop(1, T.trunkHi);
  g.fillStyle = tg;
  g.beginPath();
  g.moveTo(-tw - 4, 2);
  g.quadraticCurveTo(-tw * 0.8, -th * 0.45, -tw * 0.62, -th);
  g.lineTo(tw * 0.62, -th);
  g.quadraticCurveTo(tw * 0.8, -th * 0.45, tw + 4, 2);
  g.quadraticCurveTo(tw * 0.4, 5, 0, 5);
  g.quadraticCurveTo(-tw * 0.4, 5, -tw - 4, 2);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,36,16,.32)'; g.lineWidth = 1.3; g.stroke();
  g.strokeStyle = 'rgba(60,36,16,.22)'; g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(-2, -4); g.lineTo(-3, -th + 9); g.moveTo(3, -8); g.lineTo(4, -th + 11); g.stroke();
  /* 잎사귀 뭉치 (뒤 → 앞) */
  const cy = -th - 20;
  const back = [
    [-20, cy + 12, 16], [20, cy + 12, 17], [-10, cy - 6, 15], [11, cy - 5, 14], [0, cy - 16, 13],
  ];
  const front = [
    [0, cy + 20, 18], [-9, cy + 2, 18], [9, cy + 2, 17], [0, cy - 2, 17],
  ];
  for (const [bx, by, br] of back) leafBlob(g, bx + (rnd() - 0.5) * 3, by + (rnd() - 0.5) * 3, br + rnd() * 2, pal, hexA(T.leafOutline, 0.55));
  for (const [bx, by, br] of front) leafBlob(g, bx + (rnd() - 0.5) * 3, by + (rnd() - 0.5) * 3, br + rnd() * 2, pal, hexA(T.leafOutline, 0.6));
  /* 잎 결 하이라이트 */
  g.fillStyle = hexA(pal[0], 0.7);
  for (let i = 0; i < 7; i++) {
    const a = rnd() * Math.PI * 2, rr2 = 4 + rnd() * 26;
    g.beginPath(); g.ellipse(-6 + Math.cos(a) * rr2, cy - 4 + Math.sin(a) * rr2 * 0.7, 4.2, 2.6, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = hexA(pal[3], 0.35);
  for (let i = 0; i < 6; i++) {
    const a = 0.2 + rnd() * Math.PI * 0.8, rr2 = 12 + rnd() * 18;
    g.beginPath(); g.ellipse(Math.cos(a) * rr2, cy + 10 + Math.sin(a) * rr2 * 0.5, 4.6, 2.8, -0.5, 0, Math.PI * 2); g.fill();
  }
  return { c, ax: 110, ay: 196 };
}

function makeRockSprite(T, s, seed) {
  const c = mkCanvas(110, 86), g = c.getContext('2d');
  const rnd = mulberry(seed);
  g.translate(55, 72); g.scale(s, s);
  g.fillStyle = 'rgba(22,34,14,.22)';
  g.beginPath(); g.ellipse(5, 1, 24, 8, 0, 0, Math.PI * 2); g.fill();
  /* 바위 본체 (불규칙 다각형) */
  const n = 9, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.3;
    const rad = 16 + rnd() * 7;
    pts.push([Math.cos(a) * rad * 1.2, Math.sin(a) * rad * 0.82 - 12]);
  }
  const path = () => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); };
  const rg = g.createLinearGradient(-20, -42, 14, -4);
  rg.addColorStop(0, T.rock[0]); rg.addColorStop(0.55, T.rock[1]); rg.addColorStop(1, T.rock[2]);
  path(); g.fillStyle = rg; g.fill();
  g.strokeStyle = hexA(T.rockOutline, 0.75); g.lineWidth = 2; g.stroke();
  /* 윗면 하이라이트 */
  g.beginPath();
  g.moveTo(-11, -30); g.lineTo(-2, -37); g.lineTo(9, -34); g.lineTo(12, -26); g.lineTo(0, -23); g.lineTo(-9, -25); g.closePath();
  g.fillStyle = hexA(tint(T.rock[0], 0.4), 0.85); g.fill();
  /* 이끼 */
  g.fillStyle = hexA(T.moss, 0.85);
  g.beginPath(); g.ellipse(-7, -38, 7, 3.4, -0.2, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(8, -33, 5, 2.6, 0.25, 0, Math.PI * 2); g.fill();
  g.strokeStyle = hexA(T.moss, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(-13, -22); g.quadraticCurveTo(-6, -20, 0, -22); g.stroke();
  return { c, ax: 55, ay: 72 };
}

function makeChestSprite(open) {
  const c = mkCanvas(110, 110), g = c.getContext('2d');
  g.translate(55, 96);
  /* 그림자 */
  g.fillStyle = 'rgba(22,34,14,.26)';
  g.beginPath(); g.ellipse(4, 2, 30, 9, 0, 0, Math.PI * 2); g.fill();
  const W = 46, H = 26;
  const wood = (x, y, w, h, r) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#c08a4e'); gr.addColorStop(0.5, '#a06a36'); gr.addColorStop(1, '#7c4e26');
    g.fillStyle = gr; rr(g, x, y, w, h, r); g.fill();
    g.strokeStyle = '#4a2c12'; g.lineWidth = 2; g.stroke();
  };
  const gold = (x, y, w, h, r) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#ffe9a0'); gr.addColorStop(0.5, '#f0c14b'); gr.addColorStop(1, '#b8862a');
    g.fillStyle = gr; rr(g, x, y, w, h, r); g.fill();
    g.strokeStyle = '#7a4e14'; g.lineWidth = 1.6; g.stroke();
  };
  if (open) {
    /* 열린 뚜껑 (뒤로 젖힘) */
    g.save();
    g.translate(-W / 2, -H - 4);
    g.rotate(-0.95);
    wood(0, -16, W, 18, 7);
    gold(0, 1, W, 5, 2);
    gold(W * 0.5 - 4, -16, 8, 17, 2);
    g.restore();
    /* 내부 어둠 + 빛 */
    g.fillStyle = '#2c1a0c';
    rr(g, -W / 2 + 2, -H - 2, W - 4, 8, 3); g.fill();
    const gl = g.createRadialGradient(0, -H, 2, 0, -H, 30);
    gl.addColorStop(0, 'rgba(255,236,150,.95)'); gl.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, -H, 30, 0, Math.PI * 2); g.fill();
  } else {
    /* 닫힌 돔 뚜껑 */
    const lg = g.createLinearGradient(0, -H - 16, 0, -H);
    lg.addColorStop(0, '#c9945a'); lg.addColorStop(0.6, '#a56f3a'); lg.addColorStop(1, '#855428');
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(-W / 2 - 1, -H + 1);
    g.quadraticCurveTo(-W / 2 - 1, -H - 18, 0, -H - 18);
    g.quadraticCurveTo(W / 2 + 1, -H - 18, W / 2 + 1, -H + 1);
    g.closePath(); g.fill();
    g.strokeStyle = '#4a2c12'; g.lineWidth = 2; g.stroke();
    /* 뚜껑 금띠 */
    gold(-W / 2 - 1, -H - 7, W + 2, 5, 1.5);
    gold(-6, -H - 19, 12, 19, 3);
  }
  /* 몸통 */
  wood(-W / 2, -H, W, H, 4);
  /* 나뭇결 */
  g.strokeStyle = 'rgba(60,30,10,.3)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-W / 2 + 8, -H + 4); g.lineTo(-W / 2 + 8, -3); g.moveTo(-W / 2 + 17, -H + 4); g.lineTo(-W / 2 + 17, -3); g.moveTo(W / 2 - 17, -H + 4); g.lineTo(W / 2 - 17, -3); g.moveTo(W / 2 - 8, -H + 4); g.lineTo(W / 2 - 8, -3); g.stroke();
  /* 금띠 */
  gold(-W / 2 - 1, -H, 7, H, 2);
  gold(W / 2 - 6, -H, 7, H, 2);
  gold(-W / 2, -H + 4, W, 5, 1.5);
  /* 잠금쇠 */
  gold(-7, -H - 2, 14, 15, 3);
  g.fillStyle = '#5a3410'; g.beginPath(); g.arc(0, -H + 4, 2.6, 0, Math.PI * 2); g.fill();
  g.fillRect(-1.2, -H + 4, 2.4, 5);
  return { c, ax: 55, ay: 96 };
}

/* ============================ 세션 ============================ */
let S = null;

export function stopFieldRpg(silent = false) {
  if (!S) return;
  const s = S;
  S = null;
  cancelAnimationFrame(s.raf);
  if (s.mapTimer) clearInterval(s.mapTimer);
  window.removeEventListener('keydown', s.onKeyDown);
  window.removeEventListener('keyup', s.onKeyUp);
  window.removeEventListener('resize', s.onResize);
  try { delete window.__field; } catch { window.__field = undefined; }
  if (s.root && s.root.parentNode) s.root.parentNode.removeChild(s.root);
  document.body.classList.remove('field-active');
  if (!silent && window.__navigate) window.__navigate('expedition');
}

export function startFieldRpg(region) {
  stopFieldRpg(true);
  const idx = Math.max(0, REGIONS.findIndex((r) => r.id === region.id));
  const theme = THEMES[region.theme] ? region.theme : 'forest';
  const T = THEMES[theme];
  const stats = playerStats();

  /* ---- DOM ---- */
  const root = document.createElement('div');
  root.className = 'fr-root';
  root.id = 'frRoot';
  root.innerHTML = `
    <canvas class="fr-canvas" id="frCanvas"></canvas>
    <div class="fr-hurt" id="frHurt"></div>
    <div class="fr-hud">
      <div class="fr-tl">
        <div class="fr-status">
          <div class="fr-portrait" id="frPortrait"><img src="${charFace(state.char)}" alt="" draggable="false"></div>
          <div class="fr-hp" id="frHp"><i id="frHpFill"></i><span id="frHpTxt">HP ${nf(stats.hp)} / ${nf(stats.hp)}</span></div>
        </div>
        <div class="fr-minimap" id="frMiniWrap" role="button" tabindex="0" aria-label="전체 지도 열기"><canvas id="frMini" width="158" height="158"></canvas><span class="fr-mini-badge">지도</span></div>
      </div>
      <div class="fr-banner">
        <div class="fr-title"><i class="fr-cap l"></i><span>${region.name} · ${idx + 1}지역</span><i class="fr-cap r"></i></div>
        <div class="fr-kills"><span>처치 <b id="frKills">0</b></span></div>
        <div class="fr-zone" id="frZoneChip"><span id="frZoneIco">🏛️</span><span id="frZoneName">시작 광장</span></div>
      </div>
      <div class="fr-tr">
        <div class="fr-coin"><span class="fr-coin-ico">${IC.coin}</span><span class="fr-coin-val" id="frGold">${nf(state.gold)}</span></div>
        <button class="fr-exit" id="frExit" aria-label="나가기">나가기</button>
      </div>
    </div>
    <div class="fr-boss" id="frBoss"><span>👑</span> <b id="frBossTxt"></b></div>
    <div class="fr-joy-zone" id="frJoyZone"></div>
    <div class="fr-joy" id="frJoy">
      <i class="fr-arrow up"></i><i class="fr-arrow down"></i><i class="fr-arrow left"></i><i class="fr-arrow right"></i>
      <div class="fr-joy-knob" id="frKnob"></div>
    </div>
    <div class="fr-actions">
      <button class="fr-medal sk0" id="frSk0" aria-label="스킬 1"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk1" id="frSk1" aria-label="스킬 2"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk2" id="frSk2" aria-label="스킬 3"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk3" id="frSk3" aria-label="스킬 4"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk4" id="frSk4" aria-label="스킬 5"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-dodge" id="frDodge" aria-label="회피">${IC.dodge}<i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-attack" id="frAttack" aria-label="기본 공격">${IC.sword}</button>
    </div>
    <button class="fr-portal-hint" id="frPortalHint" aria-label="이정표 빠른 이동"><b>✦ 이정표</b><span>탭하여 지도에서 이동</span></button>
    <div class="fr-mapmodal" id="frMapModal" hidden>
      <div class="fr-mapbox" role="dialog" aria-label="월드 지도">
        <div class="fr-maphead"><b>🗺️ 월드 지도</b><span></span><button class="fr-mapx" id="frMapX" aria-label="지도 닫기">✕</button></div>
        <div class="fr-mapcanvas-wrap"><canvas id="frMapCanvas" width="720" height="720"></canvas></div>
        <div class="fr-maplegend">
          <span><i class="lg me"></i>현재 위치</span>
          <span><i class="lg pt on"></i>발견한 이정표</span>
          <span><i class="lg pt"></i>미발견</span>
          <span><i class="lg ch"></i>보물상자</span>
          <span><i class="lg bs"></i>보스 둥지</span>
        </div>
        <div class="fr-mapfoot"><span id="frMapTip">발견한 이정표를 탭하면 즉시 이동해요</span><button class="fr-mapclose" id="frMapClose">닫기</button></div>
      </div>
    </div>`;
  const viewEl = document.getElementById('view');
  document.getElementById('hud').innerHTML = '';
  viewEl.innerHTML = '';
  document.body.classList.add('field-active');
  viewEl.append(root);

  const $ = (id) => root.querySelector(`#${id}`);
  const canvas = $('frCanvas');
  const ctx = canvas.getContext('2d');
  const mini = $('frMini');
  const mctx = mini.getContext('2d');

  /* ---- 상태 ---- */
  const now = performance.now();
  const charTier = (CHAR_BY_ID[state.char] || {}).tier || 'normal'; /* normal | legend | transcendent */
  S = {
    region, regionIdx: idx, part: region.part, theme, T, root, canvas, ctx, mini, mctx,
    rnd: mulberry(hashStr(`field:${region.id}`)),
    stats, charTier,
    tiles: new Uint8Array(MW * MH),
    zones: [], zoneById: {}, palettes: null, lake: null,
    structures: [], keepClear: [], portals: [], portalById: {}, chests: [],
    spr: { tree: [], rock: [], chestClosed: null, chestOpen: null, ghost: null },
    overview: null, miniCtx: mctx,
    chunkCanvas: new Map(), chunkDataMap: new Map(),
    pathPts: [], routes: [], bridgePlanks: [], bridgeSpans: [],
    spawnTile: { x: 0, y: 0 },
    player: {
      x: 0, y: 0, vx: 0, vy: 0, hp: stats.hp, maxHp: stats.hp,
      dir: -Math.PI / 2, facing: -Math.PI / 2, flip: false,
      atkCd: 0, attack: null, dashT: 0, dashCd: 0, dashDx: 0, dashDy: 0,
      invuln: 0, hurtT: 0, stepT: 0, downT: 0, hasteT: 0, kbx: 0, kby: 0, comboT: 0,
      dustT: 0, lunge: null, skillPose: null,
      atkBbT: 0, atkPct: 0, shieldT: 0, shieldPct: 0, regenT: 0, regenRate: 0, regenFxT: 0,
      ghosts: [], ghostT: 0, lean: 0,
    },
    monsters: [], boss: null, bossSpawned: false, bossAlive: false,
    respawnQ: [], coins: [], floats: [], fx: [], particles: [], ambient: [],
    projectiles: [], delayed: [],
    kills: 0, cleared: false, paused: false, time: 0, last: now, raf: 0, frame: 0,
    hitstop: 0, /* v16: 초월 기본 공격 적중 순간의 짧은 히트스톱(초) */
    cam: { x: 0, y: 0, shake: 0 },
    cine: null, flash: null, castRitual: null,
    skills: buildSkills(),
    joy: { active: false, id: null, dx: 0, dy: 0 },
    keys: new Set(),
    dpr: 1, vw: 390, vh: 844,
    hpShown: stats.hp, goldShown: state.gold, killsShown: 0,
    zoneNow: null, zoneT: 0, portalT: 0, portalNearId: null,
    cullT: 0.4, spawnPulseT: 1.2,
    fade: null, mapOpen: false, mapPaused: false, mapTimer: 0,
    dom: {
      hpFill: $('frHpFill'), hpTxt: $('frHpTxt'), kills: $('frKills'), gold: $('frGold'),
      hurt: $('frHurt'), boss: $('frBoss'), bossTxt: $('frBossTxt'), joy: $('frJoy'), knob: $('frKnob'),
      joyZone: $('frJoyZone'), exit: $('frExit'), atk: $('frAttack'), dodge: $('frDodge'),
      skEls: [$('frSk0'), $('frSk1'), $('frSk2'), $('frSk3'), $('frSk4')],
      miniWrap: $('frMiniWrap'), zoneChip: $('frZoneChip'), zoneIco: $('frZoneIco'), zoneName: $('frZoneName'),
      portalHint: $('frPortalHint'),
      mapModal: $('frMapModal'), mapCanvas: $('frMapCanvas'), mapTip: $('frMapTip'), mapClose: $('frMapClose'), mapX: $('frMapX'),
    },
    onKeyDown: null, onKeyUp: null, onResize: null,
  };
  setupSkillButtons(S.skills, S.dom.skEls);

  /* ---- 맵 생성 + 프리렌더 ---- */
  buildWorld();
  buildSprites();
  buildOverview();

  /* ---- 캔버스 크기 ---- */
  resize();
  S.onResize = () => resize();
  window.addEventListener('resize', S.onResize);

  /* ---- 초기 몬스터 — 플레이어 주변(광장 밖)에 배치 ---- */
  /* v19: 전설·초월 신수의 기본 공격 5컷 키프레임 프리로드 (atkFrames에 등록된 캐릭터) */
  if (atkFrames[state.char]) {
    for (const u of atkFrames[state.char]) getImg(u);
  }
  prewarmChunksSync(1);
  spawnNear(18, 260, 620);
  /* 첫 화면에 확실히 보이는 근처 몬스터 2~3마리 */
  for (let i = 0; i < 3; i++) {
    const nx = S.player.x + (i - 1) * 105, ny = S.player.y - 285 - i * 34;
    if (!blocked(nx, ny, 18)) spawnMonster(pickMonsterKey(nx, ny), nx, ny, false, zoneTierAt(nx, ny));
  }
  /* ---- 앰비언트 파티클 ---- */
  for (let i = 0; i < 16; i++) {
    S.ambient.push({ x: Math.random() * 390, y: Math.random() * 844, vx: 8 + Math.random() * 16, vy: 10 + Math.random() * 18, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 2, s: 4 + Math.random() * 4, ph: Math.random() * 6 });
  }

  /* ---- 입력 연결 ---- */
  bindControls();
  bindMapUi();
  S.onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    S.keys.add(k);
    if (k === ' ' || k === 'j') playerAttack();
    else if (k === 'shift' || k === 'k') playerDash();
    else if (k === '1') useSkill(0);
    else if (k === '2') useSkill(1);
    else if (k === '3') useSkill(2);
    else if (k === '4') useSkill(3);
    else if (k === '5') useSkill(4);
    else if (k === 'm') { if (S.mapOpen) closeMap(); else openMap(); }
    else if (k === 'escape' && S.mapOpen) closeMap();
  };
  S.onKeyUp = (e) => { S.keys.delete(e.key.toLowerCase()); };
  window.addEventListener('keydown', S.onKeyDown);
  window.addEventListener('keyup', S.onKeyUp);

  /* ---- 테스트/검수 훅 ---- */
  window.__field = {
    info: () => ({
      region: region.id, theme, kills: S.kills, target: TARGET, cleared: S.cleared, paused: S.paused,
      player: {
        x: Math.round(S.player.x), y: Math.round(S.player.y), hp: Math.round(S.player.hp), maxHp: S.player.maxHp, atk: S.stats.atk,
        moving: Math.hypot(S.player.vx, S.player.vy) > 18, facing: +S.player.facing.toFixed(2),
        buffs: {
          hasteT: +S.player.hasteT.toFixed(2), atkBbT: +S.player.atkBbT.toFixed(2), atkPct: S.player.atkPct,
          shieldT: +S.player.shieldT.toFixed(2), shieldPct: S.player.shieldPct, regenT: +S.player.regenT.toFixed(2),
        },
      },
      monsters: S.monsters.filter((m) => !m.dead).map((m) => ({ key: m.key, x: Math.round(m.x), y: Math.round(m.y), hp: Math.round(m.hp), dead: m.dead, elite: !!m.elite, zt: m.zt || 0, isBoss: !!m.isBoss, slowT: +(m.slowT || 0).toFixed(2), stunT: +(m.stunT || 0).toFixed(2), burnT: +(m.burnT || 0).toFixed(2) })),
      boss: S.boss ? { name: S.boss.name, hp: Math.round(S.boss.hp), x: Math.round(S.boss.x), y: Math.round(S.boss.y) } : null,
      chests: S.chests.map((c) => ({ x: Math.round(c.x), y: Math.round(c.y), opened: c.opened })),
      skills: S.skills.map((sk) => ({
        id: sk.id, name: sk.name, kind: sk.kind, element: sk.element, type: sk.type,
        rarity: sk.rarity, rank: sk.rank,
        cd: sk.cd, cdLeft: +sk.cdLeft.toFixed(2), hits: sk.hits, dmgMult: sk.dmgMult,
        range: sk.range || 0, radius: sk.radius || 0, healPct: sk.healPct || 0,
        atkPct: sk.atkPct || 0, shieldPct: sk.shieldPct || 0, stunDur: sk.stunDur || 0, slowDur: sk.slowDur || 0,
      })),
      attack: S.player.attack ? { p: +clamp(S.player.attack.t / S.player.attack.dur, 0, 1).toFixed(2), t: +S.player.attack.t.toFixed(3), dur: S.player.attack.dur, dir: +S.player.attack.dir.toFixed(2), myth: !!S.player.attack.myth, leg: !!S.player.attack.leg, spin: !!S.player.attack.spin, cast: !!S.player.attack.cast, cut: S.player.attack.myth && !S.player.attack.spin && !S.player.attack.cast ? mythCutOf(S.player.attack.t / S.player.attack.dur) : S.player.attack.leg && !S.player.attack.spin && !S.player.attack.cast ? legCutOf(S.player.attack.t / S.player.attack.dur) : -1 } : null,
      flip: !!S.player.flip, hitstop: +S.hitstop.toFixed(3), time: +S.time.toFixed(3), frame: S.frame,
      mythFramesReady: (atkFrames[state.char] || []).map((u) => { const im = getImg(u); return !!(im && im.complete && im.naturalWidth); }),
      fx: Array.from(new Set(S.fx.map((f) => f.kind))),
      fxDetail: S.fx.map((f) => ({ kind: f.kind, rank: f.rank || 0, el: f.el || '', r: Math.round(f.r || 0) })),
      cine: S.cine ? { t: +S.cine.t.toFixed(2), dur: S.cine.dur } : null,
      flash: S.flash ? { t: +S.flash.t.toFixed(2), dur: S.flash.dur } : null,
      particles: S.particles.length,
      dustParticles: S.particles.filter((p) => p.kind === 'dust').length,
      projectiles: S.projectiles.length,
      delayed: S.delayed.length,
      stunned: S.monsters.filter((m) => !m.dead && m.stunT > 0).length,
      slowed: S.monsters.filter((m) => !m.dead && m.slowT > 0).length,
      burning: S.monsters.filter((m) => !m.dead && m.burnT > 0).length,
      gold: state.gold, shards: state.shards, coins: S.coins.length,
      cam: { x: Math.round(S.cam.x), y: Math.round(S.cam.y) },
      zone: S.zoneNow, zoneName: (zoneAt(S.player.x, S.player.y) || {}).name || '야생 지대',
      zoneTier: zoneTierAt(S.player.x, S.player.y),
      tier: S.charTier, tierName: (CHAR_BY_ID[state.char] || {}).tier || 'normal',
      ghosts: S.player.ghosts.length, lean: +(S.player.lean || 0).toFixed(3),
      portals: S.portals.map((p) => ({ id: p.id, name: p.name, x: Math.round(p.x), y: Math.round(p.y), discovered: p.discovered })),
      mapOpen: S.mapOpen, fade: S.fade ? S.fade.phase : null,
      chunks: { canvas: S.chunkCanvas.size, data: S.chunkDataMap.size, max: CHUNK_CANVAS_MAX },
      world: { w: MAP_W, h: MAP_H, mw: MW, mh: MH, chunkPx: CHUNK_PX },
      elites: S.monsters.filter((m) => !m.dead && m.elite).length,
      chestsDetail: S.chests.map((c) => ({ x: Math.round(c.x), y: Math.round(c.y), opened: c.opened, grade: c.grade, zone: c.zone })),
    }),
    teleport: (x, y) => { S.player.x = x; S.player.y = y; S.cam.x = x; S.cam.y = y; prewarmChunksSync(1); },
    gotoPortal: (id) => { const p = S.portalById[id]; if (!p) return false; p.discovered = true; startTeleport(p); return true; },
    discoverAll: () => { for (const p of S.portals) p.discovered = true; },
    openMap: () => openMap(),
    closeMap: () => closeMap(),
    zones: () => S.zones.map((z) => ({ id: z.id, name: z.name, x: Math.round(z.x), y: Math.round(z.y), r: Math.round(z.rPx), portalX: Math.round(z.portalX), portalY: Math.round(z.portalY), tier: z.tier })),
    zoneAt: (x, y) => { const z = zoneAt(x, y); return z ? { id: z.id, name: z.name, tier: z.tier } : null; },
    chunks: () => ({ canvas: S.chunkCanvas.size, data: S.chunkDataMap.size }),
    tileAt: (tx, ty) => S.tiles[ty * MW + tx],
    overviewURL: () => (S.overview ? S.overview.toDataURL('image/png') : null),
    chunkURL: (cx, cy) => { try { return getChunkCanvas(cx, cy).toDataURL('image/png'); } catch { return null; } },
    attack: () => playerAttack(),
    face: (a) => { const P = S.player; P.facing = a; P.flip = Math.cos(a) < -0.05; P.vx = 0; P.vy = 0; },
    dash: () => playerDash(),
    skill: (i) => useSkill(i),
    nearest: () => {
      let best = null, bd = 1e9;
      for (const m of S.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.x - S.player.x, m.y - S.player.y);
        if (d < bd) { bd = d; best = m; }
      }
      return best ? { x: Math.round(best.x), y: Math.round(best.y), hp: Math.round(best.hp), dist: Math.round(bd) } : null;
    },
    setKills: (n) => { S.kills = clamp(n, 0, TARGET - 1); S.killsShown = -1; },
    crit: (on) => { S.forceCrit = !!on; },
    slow: (k) => { S.timeScale = k; },
    hitAll: (n) => { for (const m of S.monsters) if (!m.dead) damageMonster(m, n, 0, 0, false); },
    dmgScale: (k) => { S.dmgK = k; },
    pause: (v) => { S.paused = !!v; },
    blocked: (x, y, r = 12) => blocked(x, y, r),
  };

  S.raf = requestAnimationFrame(loop);
}

/* ============================ 월드 생성 (v14: 17,600×17,600 타일 월드 · 청크 스트리밍) ============================ */
const ZONE_GROUND = { plaza: 4, ruins: 5, altar: 5, nest: 6, crystal: 7 };
const ZONE_POOL_FRAC = {
  plaza: [0], forest: [0, 1, 1, 2], river: [1, 2, 3], lake: [1, 2, 3], crystal: [1, 2, 3],
  ruins: [2, 3, 3], altar: [2, 3, 3], nest: [3, 3, 2],
};
const CHEST_GRADE_COL = ['#ffe27a', '#ffc94a', '#ff9ad2', '#8ff0ff'];
const CHEST_GRADE_NAME = ['보물상자', '진귀한 보물상자', '희귀 보물상자', '전설 보물상자'];

function riverXT(yTiles) {
  return 215 + Math.sin(yTiles * 0.028) * 22 + Math.sin(yTiles * 0.011 + 1.3) * 12;
}
function riverCenter(yPx) { return riverXT(yPx / TILE) * TILE; }
const RIVER_HALF = 1.5 * TILE;

function hexMix(a, b, t) {
  const pa = parseInt(a.replace('#', ''), 16), pb = parseInt(b.replace('#', ''), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/* Chaikin 코너 커팅 — 꺾인 제어점을 부드러운 곡선으로 */
function chaikin(ctrl, iters = 2) {
  let pts = ctrl;
  for (let k = 0; k < iters; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      out.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25]);
      out.push([x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
}

/* 타일 좌표 제어점 → 0.45타일 간격의 픽셀 샘플 */
function resampleTiles(ctrl) {
  const sm = chaikin(ctrl, 2);
  const pts = [];
  for (let i = 0; i < sm.length - 1; i++) {
    const [x0, y0] = sm[i], [x1, y1] = sm[i + 1];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.round(seg / 0.45));
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      pts.push([(x0 + (x1 - x0) * t) * TILE, (y0 + (y1 - y0) * t) * TILE]);
    }
  }
  return pts;
}

function makePalettes(T) {
  const mk = (g0, g1, g2, hi, lo, fl) => ({ grass: [g0, g1, g2], grassHi: hi, grassLo: lo, flower: fl });
  return {
    default: mk(T.grass[0], T.grass[1], T.grass[2], T.grassHi, T.grassLo, T.flower),
    plaza: mk(tint(T.grass[0], 0.28), tint(T.grass[1], 0.22), tint(T.grass[2], 0.3), tint(T.grassHi, 0.25), tint(T.grassLo, 0.16), ['#ffd166', '#ff9ec0', '#ffffff', '#ffe066', '#8fd0ff']),
    forest: mk(tint(T.grass[0], -0.14), tint(T.grass[1], -0.2), tint(T.grass[2], -0.1), tint(T.grassHi, -0.04), tint(T.grassLo, -0.16), T.flower),
    river: mk(T.grass[0], T.grass[1], T.grass[2], T.grassHi, T.grassLo, ['#8fd0ff', '#ffffff', '#b9f0ff', ...T.flower.slice(0, 2)]),
    ruins: mk(hexMix(T.grass[0], '#9aa08c', 0.62), hexMix(T.grass[1], '#8d9381', 0.66), hexMix(T.grass[2], '#a4aa96', 0.58), '#c9cfb8', '#6f7663', ['#e8e2c8', '#c9c0a0', '#b9b6d8']),
    lake: mk(tint(T.grass[0], 0.12), tint(T.grass[1], 0.08), tint(T.grass[2], 0.14), tint(T.grassHi, 0.18), tint(T.grassLo, 0.1), ['#bfe9ff', '#ffffff', '#e0d0ff', '#9fe0c8']),
    altar: mk(hexMix(T.grass[1], '#1f6f52', 0.35), hexMix(T.grass[1], '#1b6148', 0.42), hexMix(T.grass[2], '#237a58', 0.3), '#8fd89a', '#145040', ['#ffe58a', '#ffd166', '#fff6c8', '#c8ffd0']),
    nest: mk(hexMix(T.grass[1], '#5a4034', 0.6), hexMix(T.grass[1], '#4c3329', 0.66), hexMix(T.grass[2], '#6a4a3c', 0.55), '#8a6a54', '#33201a', ['#ff8a5a', '#ffb066', '#8a3a2a']),
    crystal: mk(hexMix(T.grass[0], '#b9c8f2', 0.5), hexMix(T.grass[1], '#a9b9ec', 0.55), hexMix(T.grass[2], '#c6d2f8', 0.45), '#e6ecff', '#7f8fc4', ['#c9a8ff', '#9fe8ff', '#ffffff', '#ffd9f4']),
  };
}

/* 8개 고유 구역 — 지역 시드로 위치가 조금씩 달라져 매 지역 풍경이 다르다 */
function buildZonePlan() {
  const rnd = mulberry(hashStr(`zones:${S.region.id}`));
  const jit = (amp) => (rnd() - 0.5) * 2 * amp;
  const lakeTx = (0.62 + jit(0.008)) * MW, lakeTy = (0.80 + jit(0.006)) * MH;
  return ZONE_DEFS.map((d) => {
    let tx, ty;
    if (d.id === 'river') { ty = 0.20 * MH + jit(1.2); tx = riverXT(ty) + 3.2; }
    else if (d.id === 'lake') { tx = lakeTx; ty = lakeTy; }
    else { tx = d.fx * MW + jit(2.0); ty = d.fy * MH + jit(2.0); }
    let ptx = tx, pty = ty;
    if (d.id === 'nest') { ptx = tx; pty = ty + 8; }
    return {
      ...d, tx, ty, x: tx * TILE, y: ty * TILE, rPx: d.r * TILE,
      portalTx: ptx, portalTy: pty, portalX: ptx * TILE, portalY: pty * TILE,
    };
  });
}

function zoneAt(x, y) {
  if (!S || !S.zones) return null;
  let best = null, bd = 1e9;
  for (const z of S.zones) {
    const d = Math.hypot(x - z.x, y - z.y);
    if (d < z.rPx && d < bd) { bd = d; best = z; }
  }
  return best;
}
function zoneTierAt(x, y) {
  const pz = S.zoneById && S.zoneById.plaza;
  if (!pz) return 1;
  const d = Math.hypot(x - pz.x, y - pz.y);
  // 시작 광장 기준 동심원 5구역: 멀어질수록 단계적으로 난이도 상승
  if (d < 2600) return 0.5;
  if (d < 5200) return 1.5;
  if (d < 7800) return 2.5;
  if (d < 10400) return 3.5;
  return 5;
}

function buildWorld() {
  const S_ = S, tiles = S_.tiles, rid = S_.region.id;
  const setTile = (tx, ty, v) => { if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) tiles[ty * MW + tx] = v; };
  const getTile = (tx, ty) => (tx < 0 || ty < 0 || tx >= MW || ty >= MH ? 255 : tiles[ty * MW + tx]);

  /* 1) 구역 계획 + 팔레트 */
  const zones = buildZonePlan();
  S_.zones = zones;
  const Z = Object.fromEntries(zones.map((z) => [z.id, z]));
  S_.zoneById = Z;
  S_.palettes = makePalettes(S_.T);
  const lake = { tx: Z.lake.tx, ty: Z.lake.ty, rx: 11, ry: 9.5, ir: 4.6 };
  S_.lake = lake;

  /* 2) 구역 지면 타일 (광장 · 폐허 · 제단 · 둥지 · 수정 언덕) */
  for (const z of zones) {
    const gv = ZONE_GROUND[z.id];
    if (!gv) continue;
    const rad = z.id === 'plaza' ? 8.2 : z.id === 'ruins' ? 10.4 : z.id === 'nest' ? 9.4 : z.id === 'crystal' ? 8.2 : 5.2;
    const t0x = Math.max(0, Math.floor(z.tx - rad - 1)), t1x = Math.min(MW - 1, Math.ceil(z.tx + rad + 1));
    const t0y = Math.max(0, Math.floor(z.ty - rad - 1)), t1y = Math.min(MH - 1, Math.ceil(z.ty + rad + 1));
    for (let ty = t0y; ty <= t1y; ty++) {
      for (let tx = t0x; tx <= t1x; tx++) {
        if (tiles[ty * MW + tx] !== 0) continue;
        const d = Math.hypot(tx + 0.5 - z.tx, ty + 0.5 - z.ty);
        const n = (hashStr(`zg:${rid}:${tx}:${ty}`) % 100) / 100;
        if (d < rad * (0.9 + n * 0.16)) setTile(tx, ty, gv);
      }
    }
  }

  /* 3) 개울 (굽이치는 강) */
  for (let ty = 0; ty < MH; ty++) {
    const cx = riverXT(ty + 0.5) * TILE;
    const t0 = Math.max(0, Math.floor((cx - RIVER_HALF) / TILE));
    const t1 = Math.min(MW - 1, Math.floor((cx + RIVER_HALF) / TILE));
    for (let tx = t0; tx <= t1; tx++) {
      if (Math.abs((tx + 0.5) * TILE - cx) < RIVER_HALF) setTile(tx, ty, 2);
    }
  }
  /* 3b) 달빛 호수 + 중앙 섬 */
  {
    const t0x = Math.max(0, Math.floor(lake.tx - lake.rx - 1)), t1x = Math.min(MW - 1, Math.ceil(lake.tx + lake.rx + 1));
    const t0y = Math.max(0, Math.floor(lake.ty - lake.ry - 1)), t1y = Math.min(MH - 1, Math.ceil(lake.ty + lake.ry + 1));
    for (let ty = t0y; ty <= t1y; ty++) {
      for (let tx = t0x; tx <= t1x; tx++) {
        const dx = (tx + 0.5 - lake.tx) / lake.rx, dy = (ty + 0.5 - lake.ty) / lake.ry;
        if (dx * dx + dy * dy < 1) setTile(tx, ty, 2);
      }
    }
    for (let ty = t0y; ty <= t1y; ty++) {
      for (let tx = t0x; tx <= t1x; tx++) {
        if (Math.hypot(tx + 0.5 - lake.tx, ty + 0.5 - lake.ty) < lake.ir) setTile(tx, ty, 0);
      }
    }
  }

  /* 4) 길 네트워크 — 8개 구역 허브를 잇는 11개 루트 (갈림길 · 순환로) */
  const P = (id) => [Z[id].tx, Z[id].ty];
  const ctrlRoutes = [
    [P('plaza'), [150, 262], [122, 238], [100, 212], P('forest')],
    [P('plaza'), [160, 290], [132, 308], [104, 328], [82, 344], P('altar')],
    [P('plaza'), [205, 293], [226, 313], [246, 330], [262, 337], P('lake')],
    [P('plaza'), [210, 255], [240, 236], [272, 212], [306, 184], [330, 164], P('ruins')],
    [P('plaza'), [192, 246], [198, 218], [212, 188], [226, 155], [234, 120], P('river')],
    [P('forest'), [112, 168], [146, 143], [180, 122], [210, 102], P('river')],
    [P('river'), [262, 76], [292, 70], [322, 62], [348, 55], P('crystal')],
    [P('ruins'), [352, 132], [362, 110], [368, 84], [368, 64], P('crystal')],
    [P('ruins'), [348, 180], [354, 215], [360, 250], [366, 285], [372, 312], P('nest')],
    [P('lake'), [286, 354], [306, 352], [332, 348], [356, 341], P('nest')],
    [P('altar'), [90, 360], [122, 363], [160, 358], [200, 358], [236, 355], [250, 348], [258, 340], [265, 337], P('lake')],
  ];
  const routes = ctrlRoutes.map((c) => resampleTiles(c));
  const pp = [];
  for (const r of routes) for (const p of r) pp.push(p);
  S_.pathPts = pp;
  S_.routes = routes;

  /* 5) 길 타일 — 물을 만나면 나무다리(3) */
  for (const [px, py] of pp) {
    const rad = 1.02 * TILE;
    const t0x = Math.floor((px - rad) / TILE), t1x = Math.floor((px + rad) / TILE);
    const t0y = Math.floor((py - rad) / TILE), t1y = Math.floor((py + rad) / TILE);
    for (let ty = t0y; ty <= t1y; ty++) {
      for (let tx = t0x; tx <= t1x; tx++) {
        const v = getTile(tx, ty);
        if (v === 255) continue;
        const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
        if (Math.hypot(cx - px, cy - py) >= rad) continue;
        if (v === 2) setTile(tx, ty, 3);
        else if (v === 0) setTile(tx, ty, 1);
      }
    }
  }
  /* 6) 다리 폭 확장 */
  for (const [px, py] of pp) {
    const btx = Math.floor(px / TILE), bty = Math.floor(py / TILE);
    if (getTile(btx, bty) !== 3) continue;
    for (let ty = bty - 1; ty <= bty + 1; ty++) {
      for (let tx = btx - 1; tx <= btx + 1; tx++) {
        if (getTile(tx, ty) !== 2) continue;
        const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
        if (Math.hypot(cx - px, cy - py) < TILE * 1.05) setTile(tx, ty, 3);
      }
    }
  }

  /* 7) 시작 지점 — 시작 광장 이정표 앞 */
  const pz = Z.plaza;
  S_.spawnTile = { x: Math.round(pz.tx), y: Math.round(pz.ty) + 1 };
  S_.player.x = (pz.tx + 0.2) * TILE;
  S_.player.y = (pz.ty + 1.9) * TILE;

  /* 8) 이정표(포탈) 8개 — 시작 광장은 처음부터 활성화 */
  S_.portals = zones.map((z) => ({
    id: z.id, name: z.name, icon: z.icon, color: z.color || '#8fe8ff',
    x: z.portalX, y: z.portalY, discovered: z.id === 'plaza' || portalSaved(S.region.id).includes(z.id),
  }));
  S_.portalById = Object.fromEntries(S_.portals.map((p) => [p.id, p]));

  /* 9) 보물상자 12개 — 구역별 등급(0 일반 · 1 진귀 · 2 희귀 · 3 전설) */
  const chestDefs = [
    { zone: 'plaza', dx: 3.4, dy: 2.8, grade: 0 },
    { zone: 'forest', dx: -3.6, dy: 2.6, grade: 0 },
    { zone: 'forest', dx: 3.8, dy: -3.4, grade: 1 },
    { zone: 'river', dx: 3.4, dy: -3.2, grade: 1 },
    { zone: 'ruins', dx: -4.4, dy: 3.6, grade: 2 },
    { zone: 'ruins', dx: 4.6, dy: 3.4, grade: 2 },
    { zone: 'ruins', dx: 0.8, dy: -4.8, grade: 2 },
    { zone: 'lake', dx: 2.2, dy: -1.6, grade: 2 },
    { zone: 'lake', dx: -2.0, dy: -2.4, grade: 2 },
    { zone: 'altar', dx: 0, dy: -2.6, grade: 3 },
    { zone: 'nest', dx: -3.6, dy: -3.8, grade: 2 },
    { zone: 'crystal', dx: 2.8, dy: 2.8, grade: 1 },
  ];
  S_.chests = chestDefs.map((c, i) => {
    const z = Z[c.zone];
    return { id: `c${i}`, x: (z.tx + c.dx) * TILE, y: (z.ty + c.dy) * TILE, opened: false, t: 0, grade: c.grade, zone: c.zone };
  });

  /* 10) 고정 구조물 + 자연물 회피 지점 */
  const keepClear = [];
  const structures = [];
  const addSt = (kind, x, y, opt = {}) => {
    const o = { kind, x, y, s: opt.s || 1, vari: opt.vari || 0, r: opt.r || 0, broken: !!opt.broken, tall: !!opt.tall, pal: opt.pal || 0, spr: opt.spr || 0 };
    structures.push(o);
    keepClear.push({ x, y, r: opt.clear || Math.max(54, (opt.r || 0) * 2.2 + 30) });
    return o;
  };
  const isNearPath = (x, y, dist) => {
    for (let i = 0; i < pp.length; i += 3) {
      const dx = pp[i][0] - x, dy = pp[i][1] - y;
      if (dx * dx + dy * dy < dist * dist) return true;
    }
    return false;
  };
  for (const z of zones) {
    /* 구역 포탈 옆 이정표 팻말 */
    addSt('signpost', z.portalX + 46, z.portalY + 10, { r: 6, clear: 44, s: 1 });
    keepClear.push({ x: z.portalX, y: z.portalY, r: 96 });
  }
  {
    /* 시작 광장 — 등대 6개 */
    const z = Z.plaza;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.35;
      addSt('lamp', z.x + Math.cos(a) * 6.6 * TILE, z.y + Math.sin(a) * 6.6 * TILE, { r: 0, clear: 46, s: 1 });
    }
    /* 고목 숲 — 거대 고목 3그루 */
    const f = Z.forest;
    [[-3.6, -2.2], [3.4, -3.0], [-2.8, 3.4]].forEach(([dx, dy], i) => {
      const x = f.x + dx * TILE, y = f.y + dy * TILE;
      if (isNearPath(x, y, 64)) return;
      addSt('tree', x, y, { s: 2.15 + i * 0.14, pal: i % 2, spr: i, r: 20, clear: 72 });
    });
    /* 수정 언덕 — 거대 수정탑 4기 */
    const c = Z.crystal;
    [[-3.4, -2.6], [3.6, -2.0], [-1.6, 3.6], [3.0, 3.2]].forEach(([dx, dy], i) => {
      const x = c.x + dx * TILE, y = c.y + dy * TILE;
      if (isNearPath(x, y, 56)) return;
      addSt('crystal', x, y, { s: 1.9 + (i % 2) * 0.35, vari: i, r: 17, clear: 56 });
    });
    /* 폐허 신전 터 — 기둥 8기 + 부러진 기둥 + 석판 */
    const r = Z.ruins;
    [[-5.2, -3.2], [5.2, -3.2], [-5.6, 1.6], [5.6, 1.6], [-2.8, 5.4], [2.8, 5.4], [-2.4, -5.8], [2.8, -5.8]].forEach(([dx, dy], i) => {
      const x = r.x + dx * TILE, y = r.y + dy * TILE;
      if (isNearPath(x, y, 70)) return;
      addSt('pillar', x, y, { s: 1 + (i % 2) * 0.12, tall: i % 2 === 0, broken: false, r: 14, clear: 52 });
    });
    [[-1.2, 4.2, 1], [1.4, -3.8, 1], [-6.2, -0.6, 2], [6.4, -0.8, 2], [3.6, 0.4, 2]].forEach(([dx, dy, vari]) => {
      const x = r.x + dx * TILE, y = r.y + dy * TILE;
      if (isNearPath(x, y, 56)) return;
      addSt('pillar', x, y, { s: 0.72, vari, broken: true, r: 12, clear: 44 });
    });
    [[-3.9, 2.6], [3.9, -2.6]].forEach(([dx, dy]) => {
      const x = r.x + dx * TILE, y = r.y + dy * TILE;
      if (!isNearPath(x, y, 60)) addSt('tablet', x, y, { s: 1, r: 12, clear: 48 });
    });
    /* 숨겨진 보물 제단 — 오벨리스크 4기 */
    const a = Z.altar;
    [[0, -4.9], [4.7, 0], [-4.7, 0], [0, 4.7]].forEach(([dx, dy], i) => {
      addSt('obelisk', a.x + dx * TILE, a.y + dy * TILE, { s: 1.05, vari: i, r: 12, clear: 50 });
    });
    /* 달빛 호수 섬 — 신사 + 나무 2그루 */
    const l = Z.lake;
    addSt('shrine', l.x - 2.4 * TILE, l.y + 1.0 * TILE, { s: 1, r: 12, clear: 54 });
    addSt('tree', l.x + 2.6 * TILE, l.y + 2.2 * TILE, { s: 1.25, pal: 1, spr: 2, r: 12, clear: 50 });
    addSt('tree', l.x - 3.0 * TILE, l.y - 1.8 * TILE, { s: 1.1, pal: 0, spr: 1, r: 11, clear: 48 });
    /* 몬스터 둥지 — 아레나 석 10기(남쪽 포탈 입구 비움) + 중앙 토템 */
    const n = Z.nest;
    for (let i = 0; i < 10; i++) {
      const ang = i * Math.PI / 5 + 0.31;
      const deg = ((ang * 180 / Math.PI) % 360 + 360) % 360;
      if (deg > 62 && deg < 118) continue;
      addSt('arenastone', n.x + Math.cos(ang) * 8.4 * TILE, n.y + Math.sin(ang) * 8.4 * TILE, { s: 1 + (i % 3) * 0.12, vari: i, r: 17, clear: 56 });
    }
    addSt('totem', n.x, n.y, { s: 1.1, r: 16, clear: 66 });
    /* 강 나루 — 말뚝 장식 */
    const rv = Z.river;
    addSt('dock', rv.x + 2.6 * TILE, rv.y + 2.2 * TILE, { s: 1, r: 0, clear: 40 });
    addSt('dock', rv.x + 4.6 * TILE, rv.y - 2.4 * TILE, { s: 1, r: 0, clear: 40 });
  }
  S_.structures = structures;
  S_.keepClear = keepClear;

  /* 11) 충돌 타일 마스크 + 객체 배치용 마스크 (팽창 1·2타일) */
  const blockMask = new Uint8Array(MW * MH);
  for (let i = 0; i < MW * MH; i++) blockMask[i] = tiles[i] !== 0 ? 1 : 0;
  const dilate = (src, radius) => {
    const out = new Uint8Array(MW * MH);
    for (let ty = 0; ty < MH; ty++) {
      for (let tx = 0; tx < MW; tx++) {
        if (!src[ty * MW + tx]) continue;
        for (let oy = -radius; oy <= radius; oy++) {
          const ny = ty + oy; if (ny < 0 || ny >= MH) continue;
          for (let ox = -radius; ox <= radius; ox++) {
            const nx = tx + ox; if (nx < 0 || nx >= MW) continue;
            out[ny * MW + nx] = 1;
          }
        }
      }
    }
    return out;
  };
  S_.nearBlock1 = dilate(blockMask, 1);
  S_.nearBlock2 = dilate(blockMask, 2);
  S_.blockMask = blockMask;

  /* 12) 다리 널빤지 · 난간 스팬 (청크 페인트용) */
  const planks = [], spans = [];
  for (const route of routes) {
    let spanPts = null;
    for (let i = 0; i < route.length; i++) {
      const [px, py] = route[i];
      const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
      const isBr = getTile(tx, ty) === 3;
      if (isBr) {
        if (!spanPts) spanPts = [];
        spanPts.push([px, py]);
      } else if (spanPts) {
        if (spanPts.length > 2) addBridgeSpan(spanPts, planks, spans);
        spanPts = null;
      }
    }
    if (spanPts && spanPts.length > 2) addBridgeSpan(spanPts, planks, spans);
  }
  S_.bridgePlanks = planks;
  S_.bridgeSpans = spans;
}

function addBridgeSpan(pts, planks, spans) {
  const a = pts[0], b = pts[pts.length - 1];
  spans.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
  let dist = 0, nextD = 5, alt = planks.length % 2 === 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const seg = Math.hypot(x1 - x0, y1 - y0) || 0.01;
    const ang = Math.atan2(y1 - y0, x1 - x0);
    while (nextD <= dist + seg) {
      const t = (nextD - dist) / seg;
      planks.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, ang, alt });
      alt = !alt;
      nextD += 12;
    }
    dist += seg;
  }
}

/* ============================ 청크 스트리밍 (640×640px · LRU 캐시) ============================ */
function chunkKey(cx, cy) { return cy * CHUNKS_X + cx; }
function chunkCanvasHas(cx, cy) { return S.chunkCanvas.has(chunkKey(cx, cy)); }

function getChunkCanvas(cx, cy) {
  const key = chunkKey(cx, cy);
  let rec = S.chunkCanvas.get(key);
  if (rec) { rec.used = S.frame; S.chunkCanvas.delete(key); S.chunkCanvas.set(key, rec); return rec.canvas; }
  const c = mkCanvas(CHUNK_PX, CHUNK_PX);
  paintChunk(c.getContext('2d'), cx, cy);
  S.chunkCanvas.set(key, { canvas: c, used: S.frame });
  while (S.chunkCanvas.size > CHUNK_CANVAS_MAX) {
    const k0 = S.chunkCanvas.keys().next().value;
    const old = S.chunkCanvas.get(k0);
    try { old.canvas.width = 0; old.canvas.height = 0; } catch { /* ignore */ }
    S.chunkCanvas.delete(k0);
  }
  return c;
}

function prewarmChunksSync(range = 1) {
  const s = S;
  if (!s || !s.vw) return;
  const camL = s.cam.x - s.vw / 2, camT = s.cam.y - s.vh / 2;
  const cx0 = clamp(Math.floor(camL / CHUNK_PX) - range, 0, CHUNKS_X - 1);
  const cx1 = clamp(Math.floor((camL + s.vw) / CHUNK_PX) + range, 0, CHUNKS_X - 1);
  const cy0 = clamp(Math.floor(camT / CHUNK_PX) - range, 0, CHUNKS_Y - 1);
  const cy1 = clamp(Math.floor((camT + s.vh) / CHUNK_PX) + range, 0, CHUNKS_Y - 1);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) getChunkCanvas(cx, cy);
}

function pumpChunks(maxNew = 1) {
  const s = S;
  if (!s || !s.vw) return;
  const camL = s.cam.x - s.vw / 2, camT = s.cam.y - s.vh / 2;
  const cx0 = clamp(Math.floor(camL / CHUNK_PX) - 1, 0, CHUNKS_X - 1);
  const cx1 = clamp(Math.floor((camL + s.vw) / CHUNK_PX) + 1, 0, CHUNKS_X - 1);
  const cy0 = clamp(Math.floor(camT / CHUNK_PX) - 1, 0, CHUNKS_Y - 1);
  const cy1 = clamp(Math.floor((camT + s.vh) / CHUNK_PX) + 1, 0, CHUNKS_Y - 1);
  const need = [];
  for (let cy = cy0; cy <= cy1; cy++) {
    for (let cx = cx0; cx <= cx1; cx++) {
      if (chunkCanvasHas(cx, cy)) continue;
      const d = Math.hypot((cx + 0.5) * CHUNK_PX - s.cam.x, (cy + 0.5) * CHUNK_PX - s.cam.y);
      need.push([d, cx, cy]);
    }
  }
  if (!need.length) return;
  need.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < need.length && i < maxNew; i++) getChunkCanvas(need[i][1], need[i][2]);
}

function drawBridgePlank(g, pl, T) {
  const halfW = TILE * 1.22, plank = 12.6, gap = 1.4;
  const col = pl.alt ? T.bridge[0] : T.bridge[1];
  g.save();
  g.translate(pl.x, pl.y); g.rotate(pl.ang + Math.PI / 2);
  const gr = g.createLinearGradient(0, -halfW, 0, halfW);
  gr.addColorStop(0, tint(col, 0.16)); gr.addColorStop(0.5, col); gr.addColorStop(1, tint(col, -0.16));
  g.fillStyle = gr;
  rr(g, -plank / 2, -halfW, plank - gap, halfW * 2, 3); g.fill();
  g.strokeStyle = 'rgba(60,36,16,.45)'; g.lineWidth = 1.4; g.stroke();
  g.fillStyle = 'rgba(60,36,16,.5)';
  g.beginPath(); g.arc(0, -halfW + 9, 1.4, 0, Math.PI * 2); g.arc(0, halfW - 9, 1.4, 0, Math.PI * 2); g.fill();
  g.restore();
}

function drawBridgeRail(g, sp, T) {
  const dx = sp.x2 - sp.x1, dy = sp.y2 - sp.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, px = -uy, py = ux;
  const halfW = TILE * 1.22 - 6, ext = 10;
  const sx = sp.x1 - ux * ext, sy = sp.y1 - uy * ext, total = len + ext * 2;
  for (const side of [-1, 1]) {
    const ox = px * side * halfW, oy = py * side * halfW;
    g.strokeStyle = tint(T.bridge[2], -0.12); g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx + ox, sy + oy); g.lineTo(sx + ux * total + ox, sy + uy * total + oy); g.stroke();
    g.strokeStyle = tint(T.bridge[0], 0.2); g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(sx + ox, sy + oy - 1.4); g.lineTo(sx + ux * total + ox, sy + uy * total + oy - 1.4); g.stroke();
    const posts = Math.max(2, Math.round(total / 82));
    for (let k = 0; k <= posts; k++) {
      const tt = (k / posts) * total;
      const x = sx + ux * tt + ox, y = sy + uy * tt + oy;
      g.fillStyle = T.bridge[2]; rr(g, x - 5.5, y - 15, 11, 22, 3.4); g.fill();
      g.strokeStyle = 'rgba(50,30,12,.5)'; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = tint(T.bridge[0], 0.25); rr(g, x - 3.6, y - 15, 4.2, 19, 2); g.fill();
      g.fillStyle = T.bridge[1]; g.beginPath(); g.arc(x, y - 17, 6.2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(50,30,12,.5)'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = hexA(tint(T.bridge[0], 0.3), 0.9); g.beginPath(); g.arc(x - 1.4, y - 18.6, 2, 0, Math.PI * 2); g.fill();
    }
  }
}

/* 청크 1장(640×640)을 결정론적으로 그린다 — 전역 셀 격자 + 타일맵 + 구역 팔레트로 경계선이 없다 */
function paintChunk(g, cx, cy) {
  const s = S, T = s.T, tiles = s.tiles, P = s.palettes, rid = s.region.id;
  const x0 = cx * CHUNK_PX, y0 = cy * CHUNK_PX;
  const x1 = Math.min(MAP_W, x0 + CHUNK_PX), y1 = Math.min(MAP_H, y0 + CHUNK_PX);
  const W = CHUNK_PX, H = CHUNK_PX;
  const hr = (tag, a, b) => mulberry(hashStr(`${rid}:${tag}:${a}:${b}`));
  const inBox = (px, py, m) => px > x0 - m && px < x1 + m && py > y0 - m && py < y1 + m;
  const tileAt = (px, py) => {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    return (tx < 0 || ty < 0 || tx >= MW || ty >= MH) ? 255 : tiles[ty * MW + tx];
  };
  g.save();
  g.beginPath(); g.rect(0, 0, W, H); g.clip();
  g.fillStyle = P.default.grass[1]; g.fillRect(0, 0, W, H);
  g.translate(-x0, -y0);

  /* 1) 잔디 얼룩 — 전역 260px 셀 */
  const GC = 260;
  for (let gy = Math.floor((y0 - GC) / GC); gy <= Math.floor((y1 + GC) / GC); gy++) {
    for (let gx = Math.floor((x0 - GC) / GC); gx <= Math.floor((x1 + GC) / GC); gx++) {
      const r = hr('gb', gx, gy);
      for (let k = 0; k < 2; k++) {
        const bx = (gx + r()) * GC, by = (gy + r()) * GC;
        const rad = 30 + r() * 54;
        if (bx + rad < x0 || bx - rad > x1 || by + rad < y0 || by - rad > y1) continue;
        const z = zoneAt(bx, by);
        const pal = (z && P[z.id]) ? P[z.id] : P.default;
        const col = r() < 0.42 ? pal.grass[0] : r() < 0.5 ? pal.grass[2] : pal.grassHi;
        const rg = g.createRadialGradient(bx, by, 0, bx, by, rad);
        rg.addColorStop(0, hexA(col, 0.42)); rg.addColorStop(1, hexA(col, 0));
        g.fillStyle = rg; g.fillRect(bx - rad, by - rad, rad * 2, rad * 2);
      }
    }
  }

  /* 2) 구역 색조 */
  for (const z of s.zones) {
    if (z.x + z.rPx * 1.2 < x0 || z.x - z.rPx * 1.2 > x1 || z.y + z.rPx * 1.2 < y0 || z.y - z.rPx * 1.2 > y1) continue;
    const R = z.rPx * 1.18;
    const rg = g.createRadialGradient(z.x, z.y, z.rPx * 0.1, z.x, z.y, R);
    rg.addColorStop(0, hexA(z.tint, 0.34)); rg.addColorStop(0.7, hexA(z.tint, 0.18)); rg.addColorStop(1, hexA(z.tint, 0));
    g.fillStyle = rg; g.fillRect(z.x - R, z.y - R, R * 2, R * 2);
  }

  /* 3) 구역 지면 타일 (4 광장 · 5 폐허/제단 · 6 둥지 · 7 수정) */
  const tx0 = Math.floor(x0 / TILE), tx1 = Math.min(MW - 1, Math.floor((x1 - 1) / TILE));
  const ty0 = Math.floor(y0 / TILE), ty1 = Math.min(MH - 1, Math.floor((y1 - 1) / TILE));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const v = tiles[ty * MW + tx];
      if (v < 4) continue;
      const px = tx * TILE, py = ty * TILE;
      const r = mulberry(hashStr(`${rid}:t:${tx}:${ty}`));
      if (v === 4) {
        g.fillStyle = ['#eadcaa', '#e4d49c', '#f0e4b8', '#e7d8a2'][Math.floor(r() * 4)];
        rr(g, px + 1, py + 1, TILE - 2, TILE - 2, 7); g.fill();
        g.strokeStyle = 'rgba(150,120,62,.28)'; g.lineWidth = 1.2; g.stroke();
        if (r() < 0.35) { g.fillStyle = 'rgba(255,250,220,.5)'; g.beginPath(); g.ellipse(px + 12 + r() * 16, py + 12 + r() * 16, 3.2, 2, r() * 3, 0, Math.PI * 2); g.fill(); }
      } else if (v === 5) {
        g.fillStyle = ['#bdb69c', '#b3ac92', '#c7c0a6', '#aaa38b'][Math.floor(r() * 4)];
        rr(g, px, py, TILE, TILE, 2); g.fill();
        g.strokeStyle = 'rgba(70,64,48,.30)'; g.lineWidth = 1.1; g.stroke();
        if (r() < 0.4) { g.strokeStyle = 'rgba(60,54,40,.32)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px + 6 + r() * 8, py + 4); g.lineTo(px + 14 + r() * 16, py + 22 + r() * 12); g.stroke(); }
        if (r() < 0.28) { g.fillStyle = 'rgba(120,150,84,.5)'; g.beginPath(); g.ellipse(px + 8 + r() * 24, py + 8 + r() * 24, 6 + r() * 6, 3.4 + r() * 2, r() * 3, 0, Math.PI * 2); g.fill(); }
      } else if (v === 6) {
        g.fillStyle = ['#5c4233', '#523a2c', '#674a38', '#473126'][Math.floor(r() * 4)];
        g.fillRect(px, py, TILE, TILE);
        if (r() < 0.45) { g.fillStyle = 'rgba(30,18,12,.35)'; g.beginPath(); g.ellipse(px + 8 + r() * 24, py + 8 + r() * 24, 4 + r() * 7, 2.4 + r() * 3, r() * 3, 0, Math.PI * 2); g.fill(); }
        if (r() < 0.3) { g.fillStyle = 'rgba(255,130,70,.35)'; g.beginPath(); g.arc(px + 6 + r() * 28, py + 6 + r() * 28, 1.8, 0, Math.PI * 2); g.fill(); }
      } else if (v === 7) {
        g.fillStyle = ['#ccd0ee', '#c2c8ea', '#d6d9f4', '#bcc3e6'][Math.floor(r() * 4)];
        g.fillRect(px, py, TILE, TILE);
        if (r() < 0.4) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(px + 6 + r() * 28, py + 6 + r() * 28, 1.6 + r() * 1.4, 0, Math.PI * 2); g.fill(); }
        if (r() < 0.22) { g.strokeStyle = 'rgba(150,140,220,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px + 8, py + 12 + r() * 16); g.lineTo(px + 28 + r() * 8, py + 16 + r() * 16); g.stroke(); }
      }
    }
  }

  /* 4) 길 — 구역 지면과 다리 사이의 길 구간을 매끄러운 선으로 그린다 (물·다리·지면 위는 건너뜀) */
  for (let ri = 0; ri < s.routes.length; ri++) {
    const route = s.routes[ri];
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        const draw = (w, col, alpha) => {
          g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round';
          g.beginPath(); g.moveTo(run[0][0], run[0][1]);
          for (let i = 1; i < run.length; i++) g.lineTo(run[i][0], run[i][1]);
          g.stroke(); g.globalAlpha = 1;
        };
        draw(2.55 * TILE, T.pathEdge, 1);
        draw(2.15 * TILE, T.path[1], 1);
        draw(1.45 * TILE, T.path[0], 0.55);
      }
      run = [];
    };
    for (let si = 0; si < route.length; si++) {
      const [px, py] = route[si];
      if (tileAt(px, py) === 1) run.push([px, py]);
      else flush();
    }
    flush();
  }
  /* 길 위 조약돌 · 자갈 (결정론) */
  for (let ri = 0; ri < s.routes.length; ri++) {
    const route = s.routes[ri];
    for (let si = 0; si < route.length; si += 3) {
      const [px, py] = route[si];
      if (!inBox(px, py, 40)) continue;
      if (tileAt(px, py) !== 1) continue;
      const r = mulberry(hashStr(`${rid}:pb:${ri}:${si}`));
      const a = r() * Math.PI * 2, d = r() * TILE * 0.92;
      g.fillStyle = hexA(r() < 0.5 ? T.pebble : tint(T.pebble, 0.35), 0.55);
      g.beginPath(); g.ellipse(px + Math.cos(a) * d, py + Math.sin(a) * d, 2.2 + r() * 3, 1.5 + r() * 1.6, r() * 3, 0, Math.PI * 2); g.fill();
      if (r() < 0.5) {
        const a2 = r() * Math.PI * 2, d2 = r() * TILE * 0.8;
        g.fillStyle = hexA(T.path[0], 0.5);
        g.beginPath(); g.ellipse(px + Math.cos(a2) * d2, py + Math.sin(a2) * d2, 3 + r() * 4, 2 + r() * 2, r() * 3, 0, Math.PI * 2); g.fill();
      }
    }
  }

  /* 5) 개울 — 레이어별로 나눠 그린다: 둑 → 물0 → 물1 → 물2 (길 위에 나중 행이 덮어쓰지 않게) */
  const ry0 = Math.max(0, y0 - 90), ry1 = Math.min(MAP_H, y1 + 90);
  const riverRow = (y) => riverCenter(y) + Math.sin(y / TILE * 0.5) * 3;
  const riverInBox = (cxr) => cxr >= x0 - 110 && cxr <= x1 + 110;
  const riverPass = (step, radiusFn, color) => {
    g.fillStyle = color;
    for (let y = Math.max(-20, Math.floor(ry0 / step) * step); y < ry1; y += step) {
      const cxr = riverRow(y);
      if (!riverInBox(cxr)) continue;
      g.beginPath(); g.arc(cxr, y, radiusFn(y), 0, Math.PI * 2); g.fill();
    }
  };
  riverPass(8, (y) => RIVER_HALF + 11 + Math.sin(y / TILE * 0.31) * 2, T.bank);
  riverPass(8, () => RIVER_HALF + 2, T.water[0]);
  riverPass(8, () => RIVER_HALF - 10, T.water[1]);
  riverPass(10, () => RIVER_HALF * 0.55, T.water[2]);
  /* 물결 하이라이트 (행 결정론) */
  for (let y = Math.floor(ry0 / 24) * 24; y < ry1; y += 24) {
    const cxr = riverRow(y);
    if (!riverInBox(cxr)) continue;
    const r = mulberry(hashStr(`${rid}:rv:${y}`));
    const o = r();
    if (o > 0.5) {
      g.strokeStyle = hexA(T.waterHi, 0.45); g.lineWidth = 2; g.lineCap = 'round';
      const hx = cxr + (r() - 0.5) * RIVER_HALF * 1.3, hy = y + r() * 8;
      g.beginPath(); g.moveTo(hx - 8, hy); g.quadraticCurveTo(hx, hy - 4, hx + 8, hy); g.stroke();
    } else if (o < 0.2) {
      g.fillStyle = hexA(T.waterHi, 0.55);
      g.beginPath(); g.arc(cxr + (r() - 0.5) * RIVER_HALF * 1.2, y + r() * 6, 2, 0, Math.PI * 2); g.fill();
    }
  }
  g.strokeStyle = hexA(T.grassLo, 0.4); g.lineWidth = 3;
  for (const side of [-1, 1]) {
    g.beginPath();
    let started = false;
    for (let y = Math.floor(ry0 / 12) * 12; y < ry1; y += 12) {
      const x = riverCenter(y) + side * (RIVER_HALF + 12);
      if (!inBox(x, y, 40)) { started = false; continue; }
      if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
    }
    g.stroke();
  }
  /* 수련잎 (물가) */
  for (let gy = Math.floor((y0 - 60) / 140); gy <= Math.floor((y1 + 60) / 140); gy++) {
    for (let gx = Math.floor((x0 - 60) / 140); gx <= Math.floor((x1 + 60) / 140); gx++) {
      const r = mulberry(hashStr(`${rid}:lp:${gx}:${gy}`));
      if (r() < 0.45) continue;
      const y = (gy + r()) * 140, x = riverCenter(y) + (r() - 0.5) * RIVER_HALF * 1.3;
      if (!inBox(x, y, 14)) continue;
      g.fillStyle = hexA(T.leafB[2], 0.85);
      g.beginPath(); g.ellipse(x, y, 8, 5.4, r() * 3, 0.3, Math.PI * 2 - 0.2); g.lineTo(x, y); g.closePath(); g.fill();
    }
  }

  /* 6) 달빛 호수 + 중앙 섬 */
  const L = s.lake;
  const lcx = L.tx * TILE, lcy = L.ty * TILE, lrx = L.rx * TILE, lry = L.ry * TILE, lir = L.ir * TILE;
  if (x1 > lcx - lrx - 60 && x0 < lcx + lrx + 60 && y1 > lcy - lry - 60 && y0 < lcy + lry + 60) {
    g.save();
    g.translate(lcx, lcy);
    const ell = (rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    ell(lrx + 16, lry + 14, T.bank);
    ell(lrx + 4, lry + 2, T.water[0]);
    ell(lrx - 10, lry - 10, T.water[1]);
    ell(lrx * 0.6, lry * 0.56, T.water[2]);
    const rg = g.createRadialGradient(-lrx * 0.3, -lry * 0.35, 4, 0, 0, lrx);
    rg.addColorStop(0, hexA(T.waterHi, 0.35)); rg.addColorStop(0.55, hexA(T.waterHi, 0.06)); rg.addColorStop(1, hexA(T.deep, 0.32));
    g.fillStyle = rg; g.beginPath(); g.ellipse(0, 0, lrx - 10, lry - 10, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 26; i++) {
      const r = mulberry(hashStr(`${rid}:lk:${i}`));
      const a = r() * Math.PI * 2, d = 0.3 + r() * 0.62;
      const hx = Math.cos(a) * lrx * d, hy = Math.sin(a) * lry * d;
      if (Math.hypot(hx, hy) < lir * 1.3) continue;
      g.strokeStyle = hexA(T.waterHi, 0.42); g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(hx - 7, hy); g.quadraticCurveTo(hx, hy - 3.4, hx + 7, hy); g.stroke();
    }
    ell(lir + 10, lir * 0.92 + 8, '#e8d9a8');
    ell(lir, lir * 0.92, s.palettes.lake.grass[1]);
    ell(lir * 0.82, lir * 0.76, hexA(s.palettes.lake.grass[0], 0.85));
    ell(lir * 0.4, lir * 0.36, hexA(s.palettes.lake.grassHi, 0.5));
    g.restore();
  }

  /* 7) 나무다리 */
  for (const pl of s.bridgePlanks) {
    if (pl.x < x0 - 60 || pl.x > x1 + 60 || pl.y < y0 - 60 || pl.y > y1 + 60) continue;
    drawBridgePlank(g, pl, T);
  }
  for (const sp of s.bridgeSpans) {
    if (Math.max(sp.x1, sp.x2) < x0 - 60 || Math.min(sp.x1, sp.x2) > x1 + 60 || Math.max(sp.y1, sp.y2) < y0 - 60 || Math.min(sp.y1, sp.y2) > y1 + 60) continue;
    drawBridgeRail(g, sp, T);
  }

  /* 8) 잔디 장식 — 전역 170px 셀 (구역 팔레트) */
  const DC = 170;
  for (let gy = Math.floor((y0 - 40) / DC); gy <= Math.floor((y1 + 40) / DC); gy++) {
    for (let gx = Math.floor((x0 - 40) / DC); gx <= Math.floor((x1 + 40) / DC); gx++) {
      const r = mulberry(hashStr(`${rid}:dc:${gx}:${gy}`));
      for (let k = 0; k < 4; k++) {
        const x = (gx + r()) * DC, y = (gy + r()) * DC;
        const kind = r();
        const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
        if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue;
        if (!inBox(x, y, 14)) continue;
        if (tiles[ty * MW + tx] !== 0) continue;
        const z = zoneAt(x, y);
        const pal = (z && P[z.id]) ? P[z.id] : P.default;
        const zid = z ? z.id : '';
        if (zid === 'nest') {
          if (kind < 0.5) { g.fillStyle = 'rgba(30,18,12,.4)'; g.beginPath(); g.ellipse(x, y, 4 + r() * 5, 2 + r() * 2, r() * 3, 0, Math.PI * 2); g.fill(); }
          else if (kind < 0.75) { g.fillStyle = hexA('#ff8a4a', 0.55); g.beginPath(); g.arc(x, y - 2, 1.6 + r() * 1.2, 0, Math.PI * 2); g.fill(); }
          continue;
        }
        if (kind < 0.4) {
          const col = r() < 0.5 ? pal.grassLo : pal.grassHi;
          g.strokeStyle = hexA(col, 0.85); g.lineWidth = 2; g.lineCap = 'round';
          const n = 3 + Math.floor(r() * 3);
          for (let j = 0; j < n; j++) {
            const dx = (j - (n - 1) / 2) * 3.4;
            g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx * 1.3, y - 6, x + dx * 1.8 + (r() - 0.5) * 3, y - 9 - r() * 4); g.stroke();
          }
        } else if (kind < 0.66) {
          const col = pal.flower[Math.floor(r() * pal.flower.length)];
          const n = 1 + Math.floor(r() * 3);
          for (let j = 0; j < n; j++) {
            const fx = x + (r() - 0.5) * 22, fy = y + (r() - 0.5) * 16;
            g.fillStyle = hexA(col, 0.95);
            for (let q = 0; q < 5; q++) {
              const a = (q / 5) * Math.PI * 2 + r();
              g.beginPath(); g.arc(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.2, 2.1, 0, Math.PI * 2); g.fill();
            }
            g.fillStyle = '#ffe066'; g.beginPath(); g.arc(fx, fy, 1.5, 0, Math.PI * 2); g.fill();
          }
        } else if (kind < 0.84) {
          g.fillStyle = hexA(r() < 0.5 ? pal.grassLo : pal.grassHi, 0.7);
          g.beginPath(); g.ellipse(x, y, 4, 2, r() * 3, 0, Math.PI * 2); g.fill();
        } else {
          g.fillStyle = hexA(T.pebble, 0.75);
          g.beginPath(); g.ellipse(x, y, 3 + r() * 2, 2 + r() * 1.4, r() * 3, 0, Math.PI * 2); g.fill();
        }
      }
    }
  }

  /* 9) 기준 일러스트 톤: 짙은 에메랄드 숲, 그늘진 돌길, 따뜻한 햇살 웅덩이 */
  g.fillStyle = 'rgba(8, 42, 34, 0.20)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (s.part === 2) { g.fillStyle = 'rgba(52, 18, 78, 0.12)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
  if (s.part === 3) { g.fillStyle = 'rgba(255, 242, 190, 0.05)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
  const SC = 420;
  for (let gy = Math.floor((y0 - 200) / SC); gy <= Math.floor((y1 + 200) / SC); gy++) {
    for (let gx = Math.floor((x0 - 200) / SC); gx <= Math.floor((x1 + 200) / SC); gx++) {
      const r = mulberry(hashStr(`${rid}:sl:${gx}:${gy}`));
      const x = (gx + r()) * SC, y = (gy + r()) * SC, rad = 90 + r() * 110;
      if (x + rad < x0 || x - rad > x1 || y + rad < y0 || y - rad > y1) continue;
      const rg = g.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, 'rgba(255,238,170,0.18)'); rg.addColorStop(0.55, 'rgba(120,190,90,0.06)'); rg.addColorStop(1, 'rgba(255,250,214,0)');
      g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }
  // 촘촘한 어두운 풀숲·보라 꽃·수정 파편 (결정론, 청크 경계 무관)
  const FC = 92;
  for (let gy = Math.floor((y0 - FC) / FC); gy <= Math.floor((y1 + FC) / FC); gy++) {
    for (let gx = Math.floor((x0 - FC) / FC); gx <= Math.floor((x1 + FC) / FC); gx++) {
      const r = mulberry(hashStr(`${rid}:forest:${gx}:${gy}`));
      const x = (gx + 0.12 + r() * 0.76) * FC, y = (gy + 0.18 + r() * 0.72) * FC;
      if (!inBox(x, y, 24) || tileAt(x, y) !== 0) continue;
      g.lineCap = 'round';
      for (let j = 0; j < 9; j++) {
        const dx = (j - 4) * 3.1, h = 13 + r() * 17;
        g.strokeStyle = j % 3 ? 'rgba(18,74,42,.78)' : 'rgba(74,150,62,.72)';
        g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx * 1.5, y - h * 0.55, x + dx * 2.1 + (r() - .5) * 7, y - h); g.stroke();
      }
      if (r() < 0.38) {
        g.fillStyle = r() < .5 ? 'rgba(196,150,255,.9)' : 'rgba(255,214,235,.9)';
        for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + (r()-.5)*34, y - 3 - r()*13, 1.8 + r()*1.5, 0, Math.PI*2); g.fill(); }
      }
      if (r() < 0.10) {
        g.save(); g.translate(x + 18, y - 5); g.rotate((r()-.5)*.7);
        g.fillStyle = 'rgba(216,92,190,.78)'; g.shadowColor = '#ff5fd2'; g.shadowBlur = 9;
        g.beginPath(); g.moveTo(0,-17); g.lineTo(6,4); g.lineTo(0,10); g.lineTo(-6,4); g.closePath(); g.fill(); g.restore();
      }
    }
  }
  g.restore();
}

/* ============================ 청크 객체(자연물 · 구조물) — 결정론 생성 + LRU ============================ */
const EMPTY_CHUNK = { objs: [], obst: [] };
function getChunkData(cx, cy) {
  if (cx < 0 || cy < 0 || cx >= CHUNKS_X || cy >= CHUNKS_Y) return EMPTY_CHUNK;
  const key = chunkKey(cx, cy);
  let rec = S.chunkDataMap.get(key);
  if (!rec) {
    rec = genChunkData(cx, cy);
    S.chunkDataMap.set(key, rec);
    if (S.chunkDataMap.size > 96) S.chunkDataMap.delete(S.chunkDataMap.keys().next().value);
  }
  return rec;
}

function genChunkData(cx, cy) {
  const s = S, rid = s.region.id, tiles = s.tiles;
  const x0 = cx * CHUNK_PX, y0 = cy * CHUNK_PX;
  const objs = [], obst = [];
  const push = (o) => { objs.push(o); if (o.r > 0) obst.push(o); };
  const tileAt = (x, y) => {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    return (tx < 0 || ty < 0 || tx >= MW || ty >= MH) ? 255 : tiles[ty * MW + tx];
  };
  /* 1) 고정 구조물 — 앵커가 이 청크에 있는 것 */
  for (const st of s.structures) {
    if (st.x >= x0 && st.x < x0 + CHUNK_PX && st.y >= y0 && st.y < y0 + CHUNK_PX) push(st);
  }
  /* 2) 셀 기반 자연물 (128px = 청크 1/5 → 경계에 정확히 정렬) */
  const CELL = CHUNK_PX / 5;
  const gx0 = Math.floor(x0 / CELL), gy0 = Math.floor(y0 / CELL);
  const nearKeep = (x, y) => {
    for (const k of s.keepClear) { const dx = k.x - x, dy = k.y - y; if (dx * dx + dy * dy < k.r * k.r) return true; }
    return false;
  };
  const addTree = (x, y, sc, pal, spr) => push({ kind: 'tree', x, y, s: sc, pal, spr, r: 9.5 * sc, cx: x, cy: y - 6 });
  const addRock = (x, y, sc, pal, spr) => push({ kind: 'rock', x, y, s: sc, pal, spr, r: 13 * sc, cx: x, cy: y - 8 * sc });
  const addCrystal = (x, y, sc, vari) => push({ kind: 'crystal', x, y, s: sc, vari, r: 12 * sc, cx: x, cy: y - 6 });

  for (let gy = gy0; gy < gy0 + 5; gy++) {
    for (let gx = gx0; gx < gx0 + 5; gx++) {
      const r = mulberry(hashStr(`${rid}:ob:${gx}:${gy}`));
      const x = (gx + 0.14 + r() * 0.72) * CELL, y = (gy + 0.14 + r() * 0.72) * CELL;
      if (x < x0 || x >= x0 + CHUNK_PX || y < y0 || y >= y0 + CHUNK_PX) continue;
      if (x < 30 || y < 30 || x > MAP_W - 30 || y > MAP_H - 30) continue;
      const v = tileAt(x, y);
      if (v === 1 || v === 2 || v === 3 || v === 255) continue;
      /* 가장자리 프레임 숲 */
      if (x < 3.2 * TILE || y < 3.2 * TILE || x > MAP_W - 3.2 * TILE || y > MAP_H - 3.2 * TILE) {
        if (v === 0 || v === 6 || v === 7) addTree(x, y, 1.05 + r() * 0.55, r() < 0.5 ? 0 : 1, Math.floor(r() * 5));
        continue;
      }
      if (nearKeep(x, y)) continue;
      const z = zoneAt(x, y);
      const zid = z ? z.id : '';
      if (v === 4 || v === 5) continue; /* 광장·폐허·제단 지면은 고정 구조물만 */
      if ((v === 6 || v === 7) && s.nearBlock1 && s.nearBlock1[Math.floor(y / TILE) * MW + Math.floor(x / TILE)]) continue;
      if (v === 0 && s.nearBlock2 && s.nearBlock2[Math.floor(y / TILE) * MW + Math.floor(x / TILE)]) continue;
      const t = r();
      if (zid === 'altar') {
        /* 제단 숲 고리 — 북동쪽 입구(광장 방향)는 비움 */
        const d = Math.hypot(x - z.x, y - z.y) / z.rPx;
        if (d > 0.72 && d < 1.16) {
          const ang = Math.atan2(y - z.y, x - z.x);
          const gapAng = Math.atan2(S.zoneById.plaza.y - z.y, S.zoneById.plaza.x - z.x);
          if (Math.abs(angDiff(ang, gapAng)) > 0.42 && t < 0.9) addTree(x, y, 1.0 + r() * 0.4, t < 0.45 ? 0 : 1, Math.floor(r() * 5));
          continue;
        }
        if (d <= 0.72) continue;
      }
      if (zid === 'forest') {
        if (t < 0.7) {
          const giant = r() < 0.42;
          addTree(x, y, giant ? 1.45 + r() * 0.7 : 0.95 + r() * 0.45, r() < 0.5 ? 0 : 1, Math.floor(r() * 5));
        } else if (t < 0.86) addRock(x, y, 0.9 + r() * 0.55, 0, Math.floor(r() * 6));
      } else if (zid === 'nest') {
        if (t < 0.34) addTree(x, y, 0.9 + r() * 0.4, 2, Math.floor(r() * 5));
        else if (t < 0.58) addRock(x, y, 0.85 + r() * 0.5, 1, Math.floor(r() * 6));
        else if (t < 0.74) push({ kind: 'bone', x, y, s: 0.8 + r() * 0.5, r: 0 });
        else if (t < 0.86) push({ kind: 'spike', x, y, s: 0.8 + r() * 0.5, r: 7 });
      } else if (zid === 'crystal') {
        if (t < 0.42) addCrystal(x, y, 0.85 + r() * 0.75, Math.floor(r() * 4));
        else if (t < 0.56) addRock(x, y, 0.85 + r() * 0.45, 0, Math.floor(r() * 6));
        else if (t < 0.6) addTree(x, y, 0.9 + r() * 0.3, 3, Math.floor(r() * 5));
      } else if (zid === 'ruins') {
        if (t < 0.16) addTree(x, y, 0.9 + r() * 0.35, 0, Math.floor(r() * 5));
        else if (t < 0.46) addRock(x, y, 0.8 + r() * 0.6, 0, Math.floor(r() * 6));
      } else if (zid === 'lake') {
        if (t < 0.15) addTree(x, y, 0.9 + r() * 0.35, r() < 0.5 ? 1 : 0, Math.floor(r() * 5));
        else if (t < 0.3) addRock(x, y, 0.85 + r() * 0.45, 0, Math.floor(r() * 6));
      } else if (zid === 'river') {
        if (t < 0.32) addTree(x, y, 0.92 + r() * 0.4, r() < 0.5 ? 0 : 1, Math.floor(r() * 5));
        else if (t < 0.5) addRock(x, y, 0.85 + r() * 0.5, 0, Math.floor(r() * 6));
      } else if (zid === 'plaza') {
        if (t < 0.34) addTree(x, y, 0.9 + r() * 0.35, r() < 0.5 ? 0 : 1, Math.floor(r() * 5));
        else if (t < 0.42) addRock(x, y, 0.8 + r() * 0.35, 0, Math.floor(r() * 6));
      } else {
        if (t < 0.4) addTree(x, y, 0.95 + r() * 0.5, r() < 0.5 ? 0 : 1, Math.floor(r() * 5));
        else if (t < 0.55) addRock(x, y, 0.85 + r() * 0.55, 0, Math.floor(r() * 6));
      }
    }
  }
  return { objs, obst };
}

/* ============================ 프리렌더: 스프라이트 / 개요 지도 ============================ */
function buildSprites() {
  const T = S.T;
  S.spr.tree = [];
  const treePals = [
    T.leafA, T.leafB,
    ['#9a8a80', '#6a5a52', '#4a3c36', '#332823'], /* 둥지 — 마른 나무 */
    ['#ece8ff', '#c4baf2', '#9c92e0', '#766cc4'], /* 수정 언덕 — 창백한 나무 */
  ];
  for (let pal = 0; pal < treePals.length; pal++) {
    for (let v = 0; v < 5; v++) S.spr.tree.push(makeTreeSprite(T, 0.82 + v * 0.11, hashStr(`${S.region.id}:tree:${pal}:${v}`), treePals[pal]));
  }
  S.spr.rock = [];
  for (let pal = 0; pal < 2; pal++) {
    const TT = pal === 0 ? T : { ...T, rock: ['#6c5a52', '#4a3c36', '#30261f'], rockOutline: '#221a15', moss: '#8a4a3a' };
    for (let v = 0; v < 6; v++) S.spr.rock.push(makeRockSprite(TT, 0.85 + (v % 3) * 0.14, hashStr(`${S.region.id}:rock:${pal}:${v}`)));
  }
  S.spr.chestClosed = makeChestSprite(false);
  S.spr.chestOpen = makeChestSprite(true);
  S.spr.ghost = null;
}

/* 전체 지도 베이스(440×440px = 1px/타일) — 미니맵 레이더 + 전체 지도 오버레이 공용 */
function buildOverview() {
  const s = S, tiles = s.tiles, T = s.T;
  const c = mkCanvas(MW, MH), g = c.getContext('2d');
  const img = g.createImageData(MW, MH), d = img.data;
  const cache = {};
  const h2 = (hex) => {
    if (!cache[hex]) { const n = parseInt(hex.replace('#', ''), 16); cache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    return cache[hex];
  };
  const grassDef = h2(s.palettes.default.grass[1]);
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const i = ty * MW + tx, v = tiles[i];
      let r, gg, b;
      if (v === 2) { [r, gg, b] = h2(T.water[1]); }
      else if (v === 3) { [r, gg, b] = h2(T.bridge[1]); }
      else if (v === 1) { [r, gg, b] = h2(T.path[0]); }
      else if (v === 4) { [r, gg, b] = h2('#e8d9a6'); }
      else if (v === 5) { [r, gg, b] = h2('#b2ab92'); }
      else if (v === 6) { [r, gg, b] = h2('#6a4b3a'); }
      else if (v === 7) { [r, gg, b] = h2('#c2c8ec'); }
      else {
        const z = zoneAt((tx + 0.5) * TILE, (ty + 0.5) * TILE);
        if (z) {
          const pal = s.palettes[z.id] || s.palettes.default;
          const n = (tx * 7 + ty * 13) & 3;
          const col = n === 0 ? pal.grass[0] : n === 1 ? pal.grass[1] : n === 2 ? pal.grass[2] : pal.grassHi;
          [r, gg, b] = h2(col);
          const m = h2(z.mapColor);
          r = r * 0.72 + m[0] * 0.28; gg = gg * 0.72 + m[1] * 0.28; b = b * 0.72 + m[2] * 0.28;
        } else { r = grassDef[0]; gg = grassDef[1]; b = grassDef[2]; }
      }
      const o = i * 4;
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  for (const z of s.zones) {
    g.fillStyle = hexA(z.tint, 0.14);
    g.beginPath(); g.arc(z.tx, z.ty, z.r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = hexA(z.tint, 0.9); g.lineWidth = 1.6;
    g.beginPath(); g.arc(z.tx, z.ty, z.r, 0, Math.PI * 2); g.stroke();
  }
  S.overview = c;
}

/* ============================ 입력 ============================ */
function resize() {
  const r = S.root.getBoundingClientRect();
  S.vw = Math.max(1, r.width); S.vh = Math.max(1, r.height);
  S.dpr = Math.min(2.5, window.devicePixelRatio || 1);
  S.canvas.width = Math.round(S.vw * S.dpr);
  S.canvas.height = Math.round(S.vh * S.dpr);
  S.cam.x = clamp(S.cam.x || S.player.x, 0, MAP_W);
  S.cam.y = clamp(S.cam.y || S.player.y, 0, MAP_H);
}

function bindControls() {
  const { joyZone, joy, knob, exit, atk, dodge, skEls } = S.dom;
  const R = 30; // 조이스틱 최대 이동 반경
  const center = () => {
    const br = joy.getBoundingClientRect();
    return { x: br.left + br.width / 2, y: br.top + br.height / 2 };
  };
  const setJoy = (cx, cy) => {
    const c0 = center();
    let dx = cx - c0.x, dy = cy - c0.y;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
    knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    const nl = Math.hypot(dx, dy);
    if (nl < 4) { S.joy.dx = 0; S.joy.dy = 0; } else {
      const m = Math.min(1, nl / R);
      S.joy.dx = (dx / nl) * m; S.joy.dy = (dy / nl) * m;
    }
  };
  const startJoy = (e) => {
    if (S.joy.active) return;
    e.preventDefault();
    S.joy.active = true; S.joy.id = e.pointerId;
    joy.classList.add('on');
    try { joyZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    setJoy(e.clientX, e.clientY);
  };
  const moveJoy = (e) => {
    if (!S.joy.active || e.pointerId !== S.joy.id) return;
    e.preventDefault();
    setJoy(e.clientX, e.clientY);
  };
  const endJoy = (e) => {
    if (!S.joy.active || (e && e.pointerId !== S.joy.id)) return;
    S.joy.active = false; S.joy.id = null; S.joy.dx = 0; S.joy.dy = 0;
    joy.classList.remove('on');
    knob.style.transform = 'translate(0px, 0px)';
  };
  joyZone.addEventListener('pointerdown', startJoy);
  joyZone.addEventListener('pointermove', moveJoy);
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);
  joyZone.addEventListener('lostpointercapture', endJoy);
  /* 마우스로 조이스틱 바깥(패드)을 직접 눌러도 잡히게 */
  joy.addEventListener('pointerdown', startJoy);

  const press = (el, fn) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  };
  press(atk, () => playerAttack());
  press(dodge, () => playerDash());
  skEls.forEach((el, i) => press(el, () => useSkill(i)));
  exit.addEventListener('click', (e) => { e.preventDefault(); sfx.tap(); stopFieldRpg(false); });
}

/* ============================ 전투/스킬 ============================ */
function playerAttack() {
  if (!S || S.paused) return;
  const P = S.player;
  if (P.atkCd > 0 || P.dashT > 0 || P.downT > 0) return;
  const speed = P.hasteT > 0 ? 0.78 : 1;
  /* v18: 초월 신수 / v19: 전설 신수 3종 기본 공격은 5컷 키프레임이 매끄럽게 읽히도록 길게(초월 0.50초 · 전설 0.46초)
     피해 보정(MYTH_ATK_DPS_K / LEG_ATK_DPS_K)으로 기존 0.40초 주기 DPS 동일 */
  const myth = S.charTier === 'transcendent' && !!atkFrames[state.char];
  const leg = !myth && S.charTier === 'legend' && !!LEGEND_ATK[state.char];
  const dur = myth ? MYTH_ATK_DUR : leg ? LEG_ATK_DUR : 0.30;
  P.atkCd = (myth ? MYTH_ATK_DUR : leg ? LEG_ATK_DUR : 0.40) * speed;
  P.attack = myth
    ? { t: 0, dur, dir: P.facing, hit: false, myth: true }
    : leg
      ? { t: 0, dur, dir: P.facing, hit: false, leg: true }
      : { t: 0, dur, dir: P.facing, hit: false };
  P.facing = P.attack.dir;
  /* v16: 초월 / v19: 전설 기본 공격은 공격 방향과 그림 좌우 반전을 일치시켜 프레임·궤적이 어색하지 않게 */
  if ((myth || leg) && Math.abs(Math.cos(P.attack.dir)) > 0.05) P.flip = Math.cos(P.attack.dir) < 0;
  sfx.step();
}

function playerDash() {
  if (!S || S.paused) return;
  const P = S.player;
  if (P.dashCd > 0 || P.dashT > 0 || P.downT > 0) return;
  let dx = S.joy.dx, dy = S.joy.dy;
  if (Math.hypot(dx, dy) < 0.15) {
    const { ix, iy } = keyVector();
    dx = ix; dy = iy;
  }
  if (Math.hypot(dx, dy) < 0.15) { dx = Math.cos(P.facing); dy = Math.sin(P.facing); }
  const l = Math.hypot(dx, dy) || 1;
  P.dashDx = dx / l; P.dashDy = dy / l;
  P.dashT = 0.17; P.dashCd = 1.3; P.invuln = Math.max(P.invuln, 0.30);
  P.facing = Math.atan2(P.dashDy, P.dashDx);
  P.flip = P.dashDx < -0.15 ? true : P.dashDx > 0.15 ? false : P.flip;
  addFx({ kind: 'dash', x: P.x, y: P.y, dir: P.facing, t: 0, dur: 0.28 });
  if (S.charTier === 'legend' || S.charTier === 'transcendent') {
    for (let i = 0; i < 6; i++) spawnAuraTrail(P, S.charTier);
    if (S.charTier === 'transcendent') P.ghosts.push({ x: P.x, y: P.y, flip: P.flip, age: 0 });
  } else {
    spawnDust(P.x, P.y, 7, -P.dashDx, -P.dashDy);
  }
  sfx.tap();
}

/* ---------------- 원정 필드 스킬 전투 도우미 ---------------- */
const baseAtk = () => S.stats.atk * 10;
const atkBuffMul = () => (S.player.atkBbT > 0 ? 1 + S.player.atkPct : 1);

function nearestMonster(maxR = 9999, fromX = null, fromY = null, filter = null) {
  let best = null, bd = maxR;
  const ox = fromX ?? S.player.x, oy = fromY ?? S.player.y;
  for (const m of S.monsters) {
    if (m.dead) continue;
    if (filter && !filter(m)) continue;
    const d = Math.hypot(m.x - ox, m.y - oy);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

function monstersInRadius(x, y, r) {
  const out = [];
  for (const m of S.monsters) {
    if (m.dead) continue;
    if (Math.hypot(m.x - x, m.y - y) <= r + (m.r || 0) * 0.5) out.push(m);
  }
  return out;
}

function faceToward(x, y) {
  const P = S.player;
  P.facing = Math.atan2(y - P.y, x - P.x);
  if (Math.abs(x - P.x) > 8) P.flip = x < P.x;
}

function healPlayer(amount, silent = false) {
  const P = S.player;
  const real = Math.min(Math.max(0, P.maxHp - P.hp), Math.max(0, Math.round(amount)));
  if (real <= 0) return 0;
  P.hp += real;
  if (!silent) addFloat(P.x, P.y - 76, `+${nf(real)}`, 'heal');
  return real;
}

function hitMonster(m, sk, mult = 1, opts = {}) {
  if (m.dead) return 0;
  const P = S.player;
  const crit = (S.forceCrit || Math.random() < S.stats.crit / 100);
  let dmg = baseAtk() * sk.dmgMult * mult * atkBuffMul() * (0.95 + Math.random() * 0.12);
  if (crit) dmg *= 1.85;
  const dealt = Math.round(dmg);
  damageMonster(m, dealt, opts.fromX ?? P.x, opts.fromY ?? P.y, crit, true, sk.color);
  return dealt;
}

function applyBurn(m) {
  m.burnT = Math.max(m.burnT || 0, 3.0);
  if (!m.burnDmg) { m.burnDmg = Math.round(baseAtk() * 0.18); m.burnTick = 0; }
}

function makeJag(x, y) {
  const pts = [];
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const yy = -260 + (260) * k;
    const jx = i === 0 ? 0 : (Math.random() - 0.5) * 26 * (i === n ? 0 : 1);
    pts.push([jx, yy]);
  }
  return pts;
}

function spawnDust(x, y, n = 2, bx = 0, by = 0) {
  if (!S) return;
  const T = S.T;
  const cols = [T.pathEdge, T.pebble, T.path[1]];
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: x + (Math.random() - 0.5) * 16, y: y + 1 + Math.random() * 3,
      vx: bx * (20 + Math.random() * 34) + (Math.random() - 0.5) * 26,
      vy: by * (14 + Math.random() * 22) - (8 + Math.random() * 16),
      life: 0.38 + Math.random() * 0.3, age: 0, color: cols[Math.floor(Math.random() * cols.length)],
      kind: 'dust', s: 2.6 + Math.random() * 2.6, rot: 0,
    });
  }
}

function useSkill(i) {
  if (!S || S.paused) return;
  const sk = S.skills[i]; const P = S.player;
  if (!sk || sk.cdLeft > 0 || P.downT > 0) return;
  const rank = sk.rank || 1;
  const cs = fieldCharScale(state.char);
  sk.cdLeft = sk.cd;
  P.skillPose = { t: 0, dur: 0.34, dir: P.facing };
  addFx({ kind: 'castflash', x: P.x, y: P.y - 34 * cs, t: 0, dur: 0.24 + rank * 0.05, r: 38 + rank * 13, color: sk.color, hot: sk.hot, el: sk.element, rank });
  castRitual(sk);
  addFloat(P.x, P.y - 82 * cs, sk.name, 'skill', sk.color);
  castSkill(sk);
}

/* ============ v12: 스킬 등급(등급/초월) 시전 의식 연출 ============
   영웅(2): 이중 충격파 + 파티클 2배 + 글로우 강화
   전설(3): 시전 오라 + 다중 마법진 링 + 화면 미세 흔들림 + 파편·불티 다수
   초월(4): 짧은 화면 암전(비네팅·스포트라이트) + 거대 천체 마법진 + 섬광 + 다단계 연쇄 폭발 + 강한 흔들림 */
function castRitual(sk) {
  const rank = sk.rank || 1;
  if (rank <= 1) return;
  const P = S.player, col = sk.color, hot = sk.hot || '#ffffff', el = sk.element || 'physical';
  const x = P.x, y = P.y;
  S.castRitual = { id: sk.id, rank, t: 0 };
  /* 영웅 이상 — 이중 충격파 + 파티클 2배 + 글로우 강화 */
  addFx({ kind: 'ringwave', x, y: y - 8, t: 0, dur: 0.62, r: 56 + rank * 16, color: col, hot, el, rank });
  spawnParticles(x, y - 36, 10 * rank, col, 'spark');
  spawnParticles(x, y - 30, 6 * rank, hot, el === 'ice' ? 'hex' : el === 'fire' ? 'ember' : el === 'star' || el === 'void' || el === 'holy' ? 'star' : 'shard');
  for (let k = 1; k <= rank; k++) {
    S.delayed.push({ t: k * 0.09, fn: () => {
      addFx({ kind: 'ringwave', x, y: y - 8, t: 0, dur: 0.55, r: (56 + rank * 16) * (0.7 + k * 0.28), color: k % 2 ? col : hot, hot, el, rank, thin: true });
      spawnParticles(x, y - 38, 5 * rank, k % 2 ? hot : col, 'spark');
    } });
  }
  if (rank >= 3) {
    S.cam.shake = Math.max(S.cam.shake, 4 + rank);
    addFx({ kind: 'magic_circle', x, y: y - 4, t: 0, dur: 1.2, r: 84 + (rank - 3) * 36, color: col, hot, dark: sk.dark, el, rank, seed: Math.random() * 10 });
    addFx({ kind: 'aura', x, y, t: 0, dur: 1.05, color: col, hot, el, rank });
    addFx({ kind: 'pillar', x, y, t: 0, dur: 0.9, r: 42 + rank * 10, color: col, hot, el, rank, soft: true });
    addFx({ kind: 'nova', x, y: y - 42, t: 0.05, dur: 0.6, r: 74 + rank * 14, color: col, hot, el, rank });
    spawnParticles(x, y - 40, 10 * rank, hot, 'spark');
    spawnParticles(x, y - 26, 12, el === 'ice' ? '#d9f4ff' : el === 'fire' ? '#ffd166' : el === 'earth' ? '#c9a06a' : col,
      el === 'ice' ? 'hex' : el === 'fire' ? 'ember' : el === 'star' || el === 'void' ? 'star' : 'shard');
  }
  if (rank >= 4) {
    /* 초월 — 화면 암전 + 거대 천체 마법진 + 섬광 + 연쇄 폭발 + 강한 화면 흔들림 */
    S.cine = { t: 0, dur: 1.6, x, y: y - 46, color: col };
    S.flash = { t: 0, dur: 0.34, color: hot };
    S.cam.shake = Math.max(S.cam.shake, 13);
    addFx({ kind: 'celestial_circle', x, y: y - 66, t: 0, dur: 1.85, r: 150, color: col, hot, dark: sk.dark, el, seed: Math.random() * 10 });
    addFx({ kind: 'aura', x, y, t: 0, dur: 1.5, color: col, hot, el, rank: 4, big: true });
    const tgts = S.monsters.filter((m) => !m.dead)
      .map((m) => ({ m, d: Math.hypot(m.x - P.x, m.y - P.y) })).sort((a, b) => a.d - b.d).slice(0, 4);
    tgts.forEach(({ m }, i) => {
      for (let k = 0; k < 2; k++) {
        S.delayed.push({ t: 0.24 + i * 0.11 + k * 0.17, fn: () => {
          const mx = m.x, my = m.y - m.size * 0.4;
          addFx({ kind: 'burst', x: mx, y: my, t: 0, dur: 0.4, r: 46 + k * 22, color: col, hot, el, rank: 4 });
          addFx({ kind: 'nova', x: mx, y: my, t: 0, dur: 0.38, r: 44 + k * 26, color: col, hot, el, rank: 4 });
          spawnParticles(mx, my, 16, hot, 'spark');
          spawnParticles(mx, my, 8, col, el === 'ice' ? 'hex' : el === 'fire' ? 'ember' : 'star');
          if (k === 0) addFx({ kind: 'pillar', x: mx, y: my + 26, t: 0, dur: 0.75, r: 38, color: col, hot, el, rank: 4 });
          if (k === 1) addFx({ kind: 'ringwave', x: mx, y: my + 18, t: 0, dur: 0.6, r: 92, color: hot, hot, el, rank: 4, thin: true });
        } });
      }
    });
  }
}

function baseFx(sk, o) {
  return { ...o, color: sk.color, hot: sk.hot || '#ffffff', dark: sk.dark || sk.color, el: sk.element || 'physical', rank: sk.rank || 1 };
}

function castSkill(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  if (!sk) return;
  if (sk.kind === 'heal') {
    const heal = Math.round(P.maxHp * (sk.healPct || 0.22));
    const real = healPlayer(heal, true);
    if (real > 0) addFloat(P.x, P.y - 70, `+${nf(real)}`, 'heal');
    addFx(baseFx(sk, { kind: 'heal', x: P.x, y: P.y, t: 0, dur: 0.8 + R * 0.12 }));
    spawnParticles(P.x, P.y - 30, 16 + R * 8, sk.color, 'leaf');
    if (R >= 2) addFx(baseFx(sk, { kind: 'holy_rune', x: P.x, y: P.y - 4, t: 0, dur: 0.95, r: 56 + R * 12 }));
    if (R >= 3) {
      addFx(baseFx(sk, { kind: 'pillar', x: P.x, y: P.y, t: 0, dur: 0.8, r: 34 + R * 8, soft: true }));
      spawnParticles(P.x, P.y - 40, 14 + R * 3, sk.hot || '#ffffff', 'star');
    }
    sfx.heal();
  } else if (sk.kind === 'regen') {
    const pct = sk.healPct || 0.08;
    const real = healPlayer(Math.round(P.maxHp * pct * 0.35), true);
    if (real > 0) addFloat(P.x, P.y - 70, `+${nf(real)}`, 'heal');
    P.regenT = sk.buffDur || 6;
    P.regenRate = (P.maxHp * pct * 0.65) / P.regenT;
    P.regenFxT = 0.3;
    addFx(baseFx(sk, { kind: 'heal', x: P.x, y: P.y, t: 0, dur: 0.85 + R * 0.1 }));
    spawnParticles(P.x, P.y - 30, 14 + R * 6, sk.color, 'leaf');
    if (R >= 2) addFx(baseFx(sk, { kind: 'holy_rune', x: P.x, y: P.y - 4, t: 0, dur: 0.95, r: 54 + R * 12 }));
    sfx.heal();
  } else if (sk.kind === 'shield') {
    P.shieldT = sk.buffDur || 6;
    P.shieldPct = clamp(sk.shieldPct || 0.3, 0.1, 0.8);
    addFx(baseFx(sk, { kind: 'shield', x: P.x, y: P.y - 36, t: 0, dur: 0.6 + R * 0.08 }));
    addFx(baseFx(sk, { kind: 'hex_dome', x: P.x, y: P.y - 42, t: 0, dur: 0.85 + R * 0.12, r: 46 + R * 7 }));
    spawnParticles(P.x, P.y - 34, 14 + R * 6, sk.color, 'spark');
    if (R >= 3) spawnParticles(P.x, P.y - 40, 10, sk.hot || '#ffffff', 'star');
    sfx.reward();
  } else if (sk.kind === 'buff_atk') {
    P.atkBbT = sk.buffDur || 6;
    P.atkPct = sk.atkPct || 0.25;
    if (sk.speed) P.hasteT = Math.max(P.hasteT, sk.buffDur || 6);
    addFx(baseFx(sk, { kind: 'buff', x: P.x, y: P.y, t: 0, dur: 0.62 + R * 0.08 }));
    if (R >= 2) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 8, t: 0, dur: 0.6, r: 48 + R * 12, thin: true }));
    if (R >= 3) addFx(baseFx(sk, { kind: 'aura', x: P.x, y: P.y, t: 0, dur: 0.95, r: 46 + R * 6 }));
    spawnParticles(P.x, P.y - 34, 14 + R * 7, sk.color, R >= 3 ? 'ember' : 'spark');
    sfx.reward();
  } else if (sk.kind === 'control') {
    addFx(baseFx(sk, { kind: 'control', x: P.x, y: P.y - 16, t: 0, dur: 0.52 + R * 0.06, r: sk.radius || 180 }));
    if (R >= 2) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 10, t: 0, dur: 0.66, r: (sk.radius || 180) * 0.55, el: 'dark' }));
    if (R >= 3) addFx(baseFx(sk, { kind: 'magic_circle', x: P.x, y: P.y - 4, t: 0.05, dur: 1.15, r: 72 + R * 14, el: sk.element === 'ice' ? 'ice' : 'dark', seed: Math.random() * 10 }));
    const list = monstersInRadius(P.x, P.y, sk.radius || 180);
    for (const m of list) {
      m.stunT = Math.max(m.stunT, sk.stunDur || 2.2);
      m.windup = 0;
      addFloat(m.x, m.y - m.size * 0.95, '봉쇄!', 'info');
      addFx(baseFx(sk, { kind: 'hex_flake', x: m.x, y: m.y - m.size * 0.45, t: 0, dur: 0.7 + R * 0.08, r: 26 + R * 4, seed: Math.random() * 10 }));
    }
    spawnParticles(P.x, P.y - 30, 16 + R * 6, sk.color, 'spark');
    S.cam.shake = Math.max(S.cam.shake, 4 + R);
    sfx.crit();
  } else if (sk.kind === 'arc') castArc(sk);
  else if (sk.kind === 'dash_strike') castDashStrike(sk);
  else if (sk.kind === 'projectile') castProjectile(sk);
  else if (sk.kind === 'sky_strike') castSkyStrike(sk);
  else if (sk.kind === 'aoe_self') castAoeSelf(sk);
  else if (sk.kind === 'aoe_far') castAoeFar(sk);
  else if (sk.kind === 'meteor') castMeteor(sk);
  else if (sk.kind === 'pillar') castPillar(sk);
}

function castArc(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const dir = P.facing;
  const range = sk.range || 140, arc = sk.arc || 1.3;
  const hits = sk.spin ? 2 : Math.min(sk.hits || 1, 3);
  if (sk.spin) {
    P.attack = { t: 0, dur: 0.44, dir, hit: false, spin: true, color: sk.color };
    /* v20(안 B): 스킬 대형 검 궤적(blade)·큰 노바 제거 → 가벼운 작은 충격 링 + 스파크로 대체 (판정·피해는 그대로) */
    addFx(baseFx(sk, { kind: 'shock_ring', x: P.x, y: P.y - 14, t: 0, dur: 0.42, r: range * 0.40, thin: true }));
    spawnParticles(P.x, P.y - 30, 8 + R * 3, sk.color, sk.element === 'ice' ? 'hex' : sk.element === 'fire' ? 'ember' : 'spark');
    if (R >= 2) addFx(baseFx(sk, { kind: sk.element === 'holy' ? 'holy_rune' : 'shock_ring', x: P.x, y: P.y - 10, t: 0.04, dur: 0.5, r: range * 0.32, thin: true }));
  } else {
    P.attack = { t: 0, dur: 0.34, dir, hit: true, swing: true, color: sk.color };
  }
  for (let h = 0; h < hits; h++) {
    S.delayed.push({
      t: 0.06 + h * 0.14,
      fn: () => {
        if (S.player.downT > 0) return;
        /* v20(안 B): 스킬 대형 slash 궤적 제거 → 전방 타격점의 작은 충격 링 + 스파크 (판정·피해는 그대로) */
        const hitX = P.x + Math.cos(dir) * range * 0.42, hitY = P.y - 14 + Math.sin(dir) * range * 0.26;
        if (!sk.spin) {
          addFx(baseFx(sk, { kind: 'shock_ring', x: hitX, y: hitY, t: 0, dur: 0.34 + R * 0.04, r: range * 0.30 * (0.86 + R * 0.05), thin: true }));
          spawnParticles(hitX, hitY - 10, 6 + R * 3, sk.color, sk.element === 'physical' ? 'spark' : sk.element === 'ice' ? 'hex' : sk.element === 'fire' ? 'ember' : 'spark');
        }
        if (!sk.spin && R >= 3) addFx(baseFx(sk, { kind: 'shock_ring', x: hitX + Math.cos(dir + 0.3) * 16, y: hitY + Math.sin(dir + 0.3) * 10, t: 0.03, dur: 0.36, r: range * 0.36 * 0.85, thin: true }));
        if (R >= 2 && h === 0) addFx(baseFx(sk, { kind: 'shock_ring', x: P.x + Math.cos(dir) * range * 0.45, y: P.y + Math.sin(dir) * range * 0.3 - 8, t: 0, dur: 0.46, r: range * 0.5, thin: true }));
        if (sk.element === 'holy' && h === 0) addFx(baseFx(sk, { kind: 'holy_rune', x: P.x, y: P.y - 4, t: 0, dur: 0.8, r: 60 + R * 10 }));
        if (sk.element === 'dark' && h === 0) addFx(baseFx(sk, { kind: 'void_swirl', x: P.x, y: P.y - 6, t: 0, dur: 0.62, r: range * 0.62 }));
        for (const m of S.monsters) {
          if (m.dead) continue;
          const d = Math.hypot(m.x - P.x, m.y - P.y);
          if (d > range + m.r) continue;
          if (!sk.spin) {
            const ang = Math.atan2(m.y - P.y, m.x - P.x);
            if (Math.abs(angDiff(ang, dir)) > arc + 0.25) continue;
          }
          hitMonster(m, sk, 1, { fromX: P.x, fromY: P.y });
        }
        for (const c of S.chests) if (!c.opened && Math.hypot(c.x - P.x, c.y - P.y) < range + 14) openChest(c);
        spawnParticles(P.x + Math.cos(dir) * range * 0.55, P.y - 26 + Math.sin(dir) * range * 0.4, 6 + R * 4, sk.color, sk.element === 'physical' ? 'spark' : sk.element === 'ice' ? 'hex' : sk.element === 'fire' ? 'ember' : 'spark');
        if (h === 0) sfx.crit(); else sfx.hit();
      },
    });
  }
  S.cam.shake = Math.max(S.cam.shake, 3 + R * 0.9);
}

function castDashStrike(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const target = nearestMonster(190);
  let dir = P.facing, dist = 95;
  if (target) {
    dir = Math.atan2(target.y - P.y, target.x - P.x);
    dist = clamp(Math.hypot(target.x - P.x, target.y - P.y) - 24, 24, sk.range || 128);
    faceToward(target.x, target.y);
    P.facing = dir;
  }
  const dx = Math.cos(dir), dy = Math.sin(dir);
  P.lunge = { t: 0, dur: 0.16, dx, dy, dist, prev: 0 };
  P.attack = { t: 0, dur: 0.36, dir, hit: true, lunge: true, color: sk.color };
  addFx(baseFx(sk, { kind: 'dash', x: P.x, y: P.y, dir, t: 0, dur: 0.24 }));
  if (R >= 3) addFx(baseFx(sk, { kind: 'dash', x: P.x, y: P.y, dir, t: 0.05, dur: 0.28 }));
  if (S.charTier === 'legend' || S.charTier === 'transcendent') {
    for (let i = 0; i < 3 + R * 2; i++) spawnAuraTrail(P, S.charTier);
  } else {
    spawnDust(P.x, P.y, 5 + R * 2, -dx, -dy);
  }
  const hits = Math.min(sk.hits || 1, 3);
  S.delayed.push({
    t: 0.15,
    fn: () => {
      const hx = P.x + dx * 28, hy = P.y + dy * 20;
      /* v20(안 B): 돌진 스킬 slash 궤적 제거 → 작은 충격 링 + 스파크 (판정·피해는 그대로) */
      addFx(baseFx(sk, { kind: 'shock_ring', x: hx, y: hy - 6, t: 0, dur: 0.36 + R * 0.04, r: 46 * (0.9 + R * 0.06), thin: true }));
      addFx(baseFx(sk, { kind: 'burst', x: hx, y: hy - 22, t: 0, dur: 0.34 + R * 0.04, r: 62 + R * 10 }));
      addFx(baseFx(sk, { kind: 'impact_el', x: hx, y: hy - 4, dir, t: 0, dur: 0.55 + R * 0.08, r: 54 + R * 12, seed: Math.random() * 10 }));
      if (R >= 3) addFx(baseFx(sk, { kind: 'magic_circle', x: hx, y: hy, t: 0, dur: 0.95, r: 58 + R * 12, seed: Math.random() * 10 }));
      spawnParticles(hx, hy - 20, 12 + R * 6, sk.color, sk.element === 'fire' ? 'ember' : sk.element === 'ice' ? 'hex' : 'spark');
      spawnParticles(hx, hy - 14, 5 + R * 2, sk.hot || '#ffffff', 'spark');
      for (let h = 0; h < hits; h++) {
        S.delayed.push({ t: h * 0.11, fn: () => {
          for (const m of monstersInRadius(hx, hy, 74)) hitMonster(m, sk, 1, { fromX: P.x, fromY: P.y });
          if (h > 0) {
            addFx(baseFx(sk, { kind: 'shock_ring', x: hx, y: hy - 4, t: 0, dur: 0.3, r: 42, thin: true }));
            spawnParticles(hx, hy - 16, 5, sk.color, 'spark');
          }
        } });
      }
      S.cam.shake = Math.max(S.cam.shake, 4.5 + R);
      sfx.crit();
    },
  });
}

function castProjectile(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const target = nearestMonster(380);
  let dir = P.facing;
  if (target) { dir = Math.atan2((target.y - 16) - (P.y - 30), target.x - P.x); faceToward(target.x, target.y); P.facing = dir; }
  const sx = P.x + Math.cos(dir) * 18, sy = P.y - 30 + Math.sin(dir) * 12;
  P.attack = { t: 0, dur: 0.3, dir, hit: true, cast: true, color: sk.color };
  addFx(baseFx(sk, { kind: 'castflash', x: sx, y: sy, t: 0, dur: 0.26 + R * 0.04, r: 40 + R * 8 }));
  S.projectiles.push({
    kind: sk.proj, x: sx, y: sy, vx: Math.cos(dir) * sk.speed, vy: Math.sin(dir) * sk.speed,
    life: (sk.range || 330) / sk.speed, age: 0, r: 16, sk, dir, trailT: 0, seed: Math.random() * 10,
  });
  spawnParticles(sx, sy, 8 + R * 4, sk.color, sk.proj === 'fire' ? 'ember' : sk.proj === 'ice' ? 'hex' : 'spark');
  if (R >= 2) addFx(baseFx(sk, { kind: 'ringwave', x: sx, y: sy, t: 0, dur: 0.42, r: 34 + R * 8, thin: true }));
  sfx.tap();
}

function explodeProjectile(pr, x, y) {
  const sk = pr.sk;
  const R = sk.rank || 1;
  const rad = sk.radius || 64;
  addFx(baseFx(sk, { kind: 'burst', x, y, t: 0, dur: 0.44 + R * 0.05, r: rad }));
  addFx(baseFx(sk, { kind: 'nova', x, y, t: 0, dur: 0.44 + R * 0.05, r: rad }));
  addFx(baseFx(sk, { kind: 'impact_el', x, y: y + 14, t: 0, dur: 0.6 + R * 0.1, r: rad * 1.15, seed: Math.random() * 10 }));
  if (R >= 2) addFx(baseFx(sk, { kind: 'ringwave', x, y, t: 0, dur: 0.55, r: rad * 0.85, thin: R < 3 }));
  if (R >= 3) addFx(baseFx(sk, { kind: 'magic_circle', x, y: y + 12, t: 0, dur: 1.0, r: rad * 0.95, seed: Math.random() * 10 }));
  spawnParticles(x, y, 14 + R * 6, sk.color, sk.proj === 'fire' ? 'ember' : sk.proj === 'ice' ? 'hex' : 'spark');
  if (R >= 3) spawnParticles(x, y, 8, sk.hot || '#ffffff', 'star');
  let total = 0;
  const hits = Math.min(sk.hits || 1, 3);
  for (let h = 0; h < hits; h++) {
    for (const m of monstersInRadius(x, y, rad)) {
      total += hitMonster(m, sk, 1, { fromX: x - pr.vx * 0.05, fromY: y });
      if (sk.burn) applyBurn(m);
      if (sk.slowDur) m.slowT = Math.max(m.slowT, sk.slowDur);
      if (sk.pull) { const a = Math.atan2(y - m.y, x - m.x); m.kbx += Math.cos(a) * 120; m.kby += Math.sin(a) * 120; }
    }
  }
  if (sk.drain && total > 0) healPlayer(Math.round(total * sk.drain));
  S.cam.shake = Math.max(S.cam.shake, 4 + R);
  sfx.crit();
}

function castSkyStrike(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const sorted = S.monsters.filter((m) => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < (sk.range || 320))
    .sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y));
  const targets = sorted.slice(0, sk.targets || 1).map((m) => ({ x: m.x, y: m.y }));
  if (!targets.length) targets.push({ x: P.x + Math.cos(P.facing) * 110, y: P.y + Math.sin(P.facing) * 80 });
  if (sorted[0]) faceToward(sorted[0].x, sorted[0].y);
  targets.forEach((tg, idx) => {
    S.delayed.push({ t: 0.1 + idx * 0.09, fn: () => {
      addFx(baseFx(sk, { kind: 'lightning', x: tg.x, y: tg.y, t: 0, dur: 0.42 + R * 0.05, r: (sk.radius || 70) * (0.85 + R * 0.06), jag: makeJag(tg.x, tg.y), bolts: R >= 2 ? 2 + (R >= 3 ? 1 : 0) : 1 }));
      addFx(baseFx(sk, { kind: 'shock_ring', x: tg.x, y: tg.y, t: 0, dur: 0.55, r: (sk.radius || 70) * 0.95 }));
      if (R >= 3) addFx(baseFx(sk, { kind: 'bolt_arc', x: tg.x, y: tg.y - 4, t: 0, dur: 0.5, r: (sk.radius || 70) * 1.3, seed: Math.random() * 10 }));
      if (R >= 4) addFx(baseFx(sk, { kind: 'shock_ring', x: tg.x, y: tg.y, t: 0.08, dur: 0.6, r: (sk.radius || 70) * 1.45, thin: true }));
      S.cam.shake = Math.max(S.cam.shake, 5 + R);
      for (const m of monstersInRadius(tg.x, tg.y, sk.radius || 70)) {
        hitMonster(m, sk, 1, { fromX: tg.x, fromY: tg.y - 100 });
        addFx(baseFx(sk, { kind: 'burst', x: m.x, y: m.y - m.size * 0.4, t: 0, dur: 0.3 + R * 0.04, r: 36 + R * 6 }));
        if (R >= 2) addFx(baseFx(sk, { kind: 'bolt_arc', x: m.x, y: m.y - m.size * 0.4, t: 0, dur: 0.36, r: 26 + R * 5, seed: Math.random() * 10 }));
      }
      if (sk.chain) {
        const extra = nearestMonster(150, tg.x, tg.y, (m) => Math.hypot(m.x - tg.x, m.y - tg.y) > 40);
        if (extra) {
          addFx(baseFx(sk, { kind: 'chainbolt', x1: tg.x, y1: tg.y - 20, x2: extra.x, y2: extra.y - 20, t: 0, dur: 0.3 + R * 0.04 }));
          if (R >= 3) addFx(baseFx(sk, { kind: 'chainbolt', x1: tg.x + 6, y1: tg.y - 34, x2: extra.x - 6, y2: extra.y - 32, t: 0.04, dur: 0.28 }));
          hitMonster(extra, sk, 0.7, { fromX: tg.x, fromY: tg.y });
        }
      }
      spawnParticles(tg.x, tg.y, 10 + R * 5, sk.color, 'spark');
      if (R >= 3) spawnParticles(tg.x, tg.y - 10, 8, sk.hot || '#ffffff', 'star');
      sfx.crit();
    } });
  });
}

function castAoeSelf(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const r = sk.radius || 160;
  const hits = Math.min(sk.hits || 1, 4);
  const style = sk.fxStyle || 'blade';
  /* v20(안 B): 스킬 대형 검 궤적(blade·storm)은 작은 충격 링 + 스파크/파편으로 대체.
     다른 속성(frost·quake·void·star) 연출은 기존 그대로 둔다. 판정·데미지는 무변경. */
  const trailStyle = style === 'blade' || style === 'storm';
  if (sk.spin) P.attack = { t: 0, dur: 0.46, dir: P.facing, hit: false, spin: true, color: sk.color };
  else P.attack = { t: 0, dur: 0.32, dir: P.facing, hit: true, cast: true, color: sk.color };
  const STYLE_EL = { frost: 'ice', quake: 'earth', void: 'void', star: 'star', storm: 'wind', blade: 'physical' };
  if (trailStyle) {
    const ringR = Math.min(r * 0.42, 78); // 전체(반경 250) 스킬도 화면을 덮지 않는 작은 링
    addFx(baseFx(sk, { kind: 'shock_ring', x: P.x, y: P.y - 8, t: 0, dur: 0.46 + R * 0.04, r: ringR, thin: true }));
    if (R >= 2) addFx(baseFx(sk, { kind: 'shock_ring', x: P.x, y: P.y - 8, t: 0.06, dur: 0.5, r: ringR * 0.8, thin: true }));
    addFx({ ...baseFx(sk, { kind: 'impact_el', x: P.x, y: P.y, t: 0.02, dur: 0.66 + R * 0.1, r: Math.min(r * 0.42, 88), seed: Math.random() * 10 }), el: STYLE_EL[style] || sk.element });
    if (R >= 2) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 8, t: 0.05, dur: 0.56, r: ringR * 0.95, thin: true }));
    if (R >= 4) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 8, t: 0.22, dur: 0.56, r: Math.min(ringR * 1.15, 92), thin: true }));
    spawnParticles(P.x, P.y - 26, 10 + R * 4, sk.hot || '#ffffff', 'spark');
  } else {
    addFx(baseFx(sk, { kind: 'nova', x: P.x, y: P.y - 20, t: 0, dur: 0.5 + R * 0.05, r }));
    addFx(baseFx(sk, { kind: style, x: P.x, y: P.y - 6, t: 0, dur: 0.58 + R * 0.1, r }));
    addFx({ ...baseFx(sk, { kind: 'impact_el', x: P.x, y: P.y, t: 0.02, dur: 0.78 + R * 0.12, r: r * 0.95, seed: Math.random() * 10 }), el: STYLE_EL[style] || sk.element });
    if (R >= 2) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 8, t: 0.05, dur: 0.62, r: r * 0.8, thin: R < 3 }));
    if (R >= 4) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 8, t: 0.22, dur: 0.62, r: r * 1.12, thin: true }));
  }
  spawnParticles(P.x, P.y - 26, 16 + R * 8, sk.color, style === 'frost' ? 'hex' : style === 'quake' ? 'shard' : 'spark');
  if (R >= 3) spawnParticles(P.x, P.y - 30, 10, sk.hot || '#ffffff', style === 'star' || style === 'void' ? 'star' : 'ember');
  S.cam.shake = Math.max(S.cam.shake, 5 + R);
  for (let h = 0; h < hits; h++) {
    S.delayed.push({ t: 0.08 + h * 0.14, fn: () => {
      for (const m of monstersInRadius(P.x, P.y, r)) {
        hitMonster(m, sk, 1, { fromX: P.x, fromY: P.y });
        if (sk.slowDur) m.slowT = Math.max(m.slowT, sk.slowDur);
        if (sk.burn) applyBurn(m);
      }
      for (const c of S.chests) if (!c.opened && Math.hypot(c.x - P.x, c.y - P.y) < r + 12) openChest(c);
    } });
  }
  sfx.crit();
}

function castAoeFar(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const t = nearestMonster(sk.range || 200);
  const tx = t ? t.x : P.x + Math.cos(P.facing) * 120;
  const ty = t ? t.y : P.y + Math.sin(P.facing) * 90;
  if (t) faceToward(t.x, t.y);
  P.attack = { t: 0, dur: 0.32, dir: P.facing, hit: true, cast: true, color: sk.color };
  S.delayed.push({ t: 0.12, fn: () => {
    const rad = sk.radius || 85;
    addFx(baseFx(sk, { kind: 'quake', x: tx, y: ty, t: 0, dur: 0.56 + R * 0.06, r: rad }));
    addFx(baseFx(sk, { kind: 'burst', x: tx, y: ty - 10, t: 0, dur: 0.42 + R * 0.05, r: rad * 0.8 }));
    addFx(baseFx(sk, { kind: 'impact_el', x: tx, y: ty + 4, t: 0, dur: 0.65 + R * 0.1, r: rad * 1.05, seed: Math.random() * 10 }));
    addFx(baseFx(sk, { kind: 'shock_ring', x: tx, y: ty, t: 0, dur: 0.55, r: rad }));
    if (R >= 3) addFx(baseFx(sk, { kind: 'magic_circle', x: tx, y: ty, t: 0, dur: 1.0, r: rad * 1.05, seed: Math.random() * 10 }));
    for (const m of monstersInRadius(tx, ty, rad)) hitMonster(m, sk, 1, { fromX: tx, fromY: ty - 60 });
    spawnParticles(tx, ty - 6, 12 + R * 6, sk.color, 'shard');
    S.cam.shake = Math.max(S.cam.shake, 6 + R);
    sfx.crit();
  } });
}

function castMeteor(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const rad = sk.radius || 250;
  const cand = S.monsters.filter((m) => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < rad)
    .sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y));
  const n = clamp(sk.count || 3, 1, 4);
  const pts = [];
  for (let i = 0; i < Math.min(n, cand.length); i++) pts.push({ x: cand[i].x + (Math.random() - 0.5) * 20, y: cand[i].y + (Math.random() - 0.5) * 12 });
  if (cand[0]) faceToward(cand[0].x, cand[0].y);
  while (pts.length < n) {
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * (rad * 0.55);
    pts.push({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d * 0.7 });
  }
  P.attack = { t: 0, dur: 0.32, dir: P.facing, hit: true, cast: true, color: sk.color };
  pts.forEach((pt, i) => {
    S.delayed.push({ t: 0.16 + i * 0.11, fn: () => {
      addFx(baseFx(sk, { kind: 'meteor', x: pt.x, y: pt.y, t: 0, dur: 0.55 + R * 0.04, r: 78 + R * 12, seed: Math.random() * 10 }));
      S.delayed.push({ t: 0.34, fn: () => {
        const ir = 78 + R * 10;
        addFx(baseFx(sk, { kind: 'burst', x: pt.x, y: pt.y - 8, t: 0, dur: 0.44 + R * 0.05, r: ir }));
        addFx(baseFx(sk, { kind: 'nova', x: pt.x, y: pt.y - 8, t: 0, dur: 0.44 + R * 0.05, r: ir + 2 }));
        addFx(baseFx(sk, { kind: 'impact_el', x: pt.x, y: pt.y + 6, t: 0, dur: 0.7 + R * 0.1, r: ir * 1.05, seed: Math.random() * 10 }));
        if (R >= 2) addFx(baseFx(sk, { kind: 'shock_ring', x: pt.x, y: pt.y, t: 0, dur: 0.6, r: ir * 1.15, thin: R < 3 }));
        if (R >= 3) addFx(baseFx(sk, { kind: 'magic_circle', x: pt.x, y: pt.y, t: 0, dur: 1.0, r: ir * 0.95, seed: Math.random() * 10 }));
        for (const m of monstersInRadius(pt.x, pt.y, 78)) {
          hitMonster(m, sk, 1, { fromX: pt.x, fromY: pt.y - 120 });
          if (sk.burn) applyBurn(m);
        }
        S.cam.shake = Math.max(S.cam.shake, 6 + R);
        spawnParticles(pt.x, pt.y - 10, 12 + R * 6, sk.color, sk.element === 'fire' ? 'ember' : 'star');
        sfx.crit();
      } });
    } });
  });
}

function castPillar(sk) {
  const P = S.player;
  const R = sk.rank || 1;
  const rad = sk.radius || 0;
  let tgts = [];
  if (rad > 0) {
    tgts = S.monsters.filter((m) => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < rad)
      .sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))
      .slice(0, sk.targets || 1).map((m) => ({ x: m.x, y: m.y }));
  } else {
    const t = nearestMonster(sk.range || 330);
    if (t) tgts.push({ x: t.x, y: t.y });
  }
  if (!tgts.length) tgts.push({ x: P.x + Math.cos(P.facing) * 110, y: P.y + Math.sin(P.facing) * 80 });
  faceToward(tgts[0].x, tgts[0].y);
  P.attack = { t: 0, dur: 0.32, dir: P.facing, hit: true, cast: true, color: sk.color };
  tgts.forEach((tg, i) => {
    S.delayed.push({ t: 0.1 + i * 0.08, fn: () => {
      addFx(baseFx(sk, { kind: 'pillar', x: tg.x, y: tg.y, t: 0, dur: 0.6 + R * 0.08, r: 54 + R * 10 }));
      addFx(baseFx(sk, { kind: 'holy_rune', x: tg.x, y: tg.y, t: 0, dur: 0.95 + R * 0.08, r: 44 + R * 12 }));
      if (R >= 3) addFx(baseFx(sk, { kind: 'pillar', x: tg.x, y: tg.y, t: 0.14, dur: 0.6, r: 26 + R * 4, soft: true }));
      if (R >= 4) addFx(baseFx(sk, { kind: 'celestial_circle', x: tg.x, y: tg.y - 40, t: 0.04, dur: 1.35, r: 96, seed: Math.random() * 10 }));
      S.delayed.push({ t: 0.12, fn: () => {
        for (const m of monstersInRadius(tg.x, tg.y, 60)) hitMonster(m, sk, 1, { fromX: tg.x, fromY: tg.y - 80 });
        addFx(baseFx(sk, { kind: 'nova', x: tg.x, y: tg.y - 6, t: 0, dur: 0.4 + R * 0.05, r: 66 + R * 8 }));
        if (R >= 2) addFx(baseFx(sk, { kind: 'shock_ring', x: tg.x, y: tg.y, t: 0, dur: 0.55, r: 60 + R * 12, thin: R < 3 }));
        spawnParticles(tg.x, tg.y - 26, 10 + R * 5, sk.color, 'spark');
        if (R >= 3) spawnParticles(tg.x, tg.y - 34, 12, sk.hot || '#ffffff', 'star');
        S.cam.shake = Math.max(S.cam.shake, 4 + R);
        sfx.crit();
      } });
    } });
  });
}

function doAttackHit() {
  const P = S.player, A = P.attack;
  const baseAtk = S.stats.atk * 10;
  const R = A.spin ? 0 : 96;
  const arc = 1.15;
  const hasteMul = (P.hasteT > 0 ? 1.12 : 1) * atkBuffMul() * (A.myth ? MYTH_ATK_DPS_K : A.leg ? LEG_ATK_DPS_K : 1) * (S.dmgK || 1);
  let hitCount = 0;
  for (const m of S.monsters) {
    if (m.dead) continue;
    const dx = m.x - P.x, dy = (m.y - 14) - (P.y - 20);
    const d = Math.hypot(dx, dy);
    if (A.spin) continue;
    if (d > R + m.r) continue;
    const ang = Math.atan2(m.y - P.y, m.x - P.x);
    if (Math.abs(angDiff(ang, A.dir)) > arc + 0.22) continue;
    const crit = (S.forceCrit || Math.random() < S.stats.crit / 100);
    let dmg = baseAtk * (0.98 + Math.random() * 0.16) * hasteMul;
    if (crit) dmg *= 1.85;
    damageMonster(m, Math.round(dmg), P.x, P.y, crit, false, null, !!A.myth, A.leg ? state.char : null, A.myth ? state.char : null);
    hitCount++;
  }
  /* v16: 초월 기본 공격 적중 순간 — 짧은 히트스톱(60ms) + 미세 화면 흔들림 */
  if (A.myth && hitCount > 0) {
    S.hitstop = Math.max(S.hitstop || 0, 0.06);
    S.cam.shake = Math.max(S.cam.shake, 4.5);
  } else if (A.leg && hitCount > 0) {
    /* v19: 전설 신수 기본 공격 적중 — 초월보다 짧은 히트스톱(40ms) + 미세 화면 흔들림 */
    S.hitstop = Math.max(S.hitstop || 0, 0.04);
    S.cam.shake = Math.max(S.cam.shake, 3.4);
  }
  for (const c of S.chests) {
    if (c.opened) continue;
    const d = Math.hypot(c.x - P.x, c.y - P.y);
    if (d < R + 14) openChest(c);
  }
}

function damageMonster(m, dmg, fromX, fromY, crit, silent, color = null, myth = false, legEl = null, mythEl = null) {
  if (m.dead) return;
  m.hp -= dmg;
  m.hitT = myth ? 0.22 : 0.15;
  if (myth) { m.mythHitT = 0.28; m.mythHitEl = mythEl; } /* v16: 흰색 별 모양 히트 플래시 + 글로우 (v25: 캐릭터별 색) */
  if (legEl) { m.legHitT = 0.24; m.legHitEl = legEl; } /* v19: 전설 기본 공격 피격 — 속성색 별 히트 플래시 */
  const ang = Math.atan2(m.y - fromY, m.x - fromX);
  const kb = m.isBoss ? 26 : 150;
  m.kbx += Math.cos(ang) * kb; m.kby += Math.sin(ang) * kb;
  addFloat(m.x + (Math.random() - 0.5) * 16, m.y - m.size * 0.9, nf(dmg), crit ? (myth ? 'critM' : 'crit') : (myth ? 'dmgM' : 'dmg'));
  if (crit) { S.cam.shake = Math.max(S.cam.shake, 4.5); sfx.crit(); } else if (!silent) sfx.hit();
  const MP = myth ? (MYTH_ATK[mythEl] || null) : null;   /* v25: 초월 캐릭터별 궤적 팔레트(미등록 → 기존 붉은·금빛) */
  spawnParticles(m.x, m.y - m.size * 0.5, myth ? (crit ? 14 : 8) : (crit ? 8 : 4), myth ? (MP ? MP.hitSparks : '#ffd166') : (color || '#fff6c0'), 'spark');
  if (myth) {
    /* 초월 기본 공격 피격 — 불티 + 파편 */
    spawnParticles(m.x, m.y - m.size * 0.52, crit ? 10 : 6, MP ? MP.hitEmber : '#ff4a2e', 'ember');
    for (let i = 0; i < (crit ? 6 : 4); i++) {
      const a = Math.random() * Math.PI * 2, sp = 70 + Math.random() * 150;
      S.particles.push({ x: m.x, y: m.y - m.size * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.42 + Math.random() * 0.25, age: 0, color: i % 2 ? (MP ? MP.hitShard[0] : '#d81e2c') : (MP ? MP.hitShard[1] : '#f2c14a'), kind: 'shard', s: 2.2 + Math.random() * 1.8, rot: Math.random() * 6 });
    }
  } else if (legEl) {
    /* v19: 전설 기본 공격 피격 — 속성 파티클(천둥 스파크 · 불사조 불티/깃털 · 수정 파편) */
    const L = LEGEND_ATK[legEl] || LEGEND_ATK.thundertiger;
    const c0 = L.sparkCols;
    spawnParticles(m.x, m.y - m.size * 0.5, crit ? 11 : 7, c0[1], 'spark');
    spawnParticles(m.x, m.y - m.size * 0.5, crit ? 8 : 5, c0[2], legEl === 'goldenphoenix' ? 'ember' : legEl === 'crystaldragon' ? 'shard' : 'spark');
    spawnParticles(m.x, m.y - m.size * 0.5, crit ? 5 : 3, c0[0], 'star');
    if (legEl === 'crystaldragon') {
      for (let i = 0; i < (crit ? 5 : 3); i++) {
        const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 130;
        S.particles.push({ x: m.x, y: m.y - m.size * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.4 + Math.random() * 0.25, age: 0, color: i % 2 ? '#b58cff' : '#9fd8ff', kind: 'shard', s: 2 + Math.random() * 1.6, rot: Math.random() * 6 });
      }
    }
  }
  if (m.hp <= 0) killMonster(m);
}

function killMonster(m) {
  if (m.dead) return;
  m.dead = true; m.deadT = 0;
  S.kills += 1;
  S.killsShown = -1;
  const region = S.region;
  const tierBonus = 1 + (m.zt || 0) * 0.14;
  const goldTotal = m.isBoss ? Math.round(region.rewards.gold * 1.25) : Math.max(3, Math.round(region.rewards.gold * 0.075 * tierBonus * (m.elite ? 2.2 : 1)));
  const n = m.isBoss ? 9 : 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 70;
    S.coins.push({
      x: m.x + (Math.random() - 0.5) * 16, y: m.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.65,
      z: 10 + Math.random() * 26, vz: 110 + Math.random() * 90,
      amt: Math.max(1, Math.round(goldTotal / n)), age: 0, phase: Math.random() * 6, magnet: false,
    });
  }
  spawnParticles(m.x, m.y - m.size * 0.5, m.isBoss ? 26 : 10, '#ffe17a', 'spark');
  if (m.isBoss) {
    S.bossAlive = false;
    const sh = Math.round(region.rewards.shards * 0.8);
    addShards(sh);
    addFloat(m.x, m.y - m.size - 20, `별 조각 +${sh}`, 'info');
    if (Math.random() < 0.65) {
      const it = ITEMS.find((x) => x.id === region.rewards.item);
      grantItem(region.rewards.item, 1);
      addFloat(m.x, m.y - m.size - 44, `${it ? it.name : '아이템'} +1`, 'info');
    }
    S.cam.shake = 9;
    sfx.win();
    toast(`👑 <b>${m.name}</b> 격파! 보상이 쏟아집니다`);
  }
  /* 재등장 예약 (목표 달성 전까지) */
  if (true) {
    S.respawnQ.push({ t: m.isBoss ? 99 : 1.6 + Math.random() * 1.2, key: m.key });
  }
  if (m.entryBoss) {
    S.entryBossKills = (S.entryBossKills || 0) + 1;
    const need = S.region.id === 'ember' ? 4 : 1;
    if (S.region.key && !hasKey(S.region.key) && S.entryBossKills >= need) {
      grantKey(S.region.key);
      toast(`🧭 <b>${KEYS[S.region.key].name}</b> 획득! 다음 부가 열렸어요`);
      sfx.win();
    }
  }
  if (!m.isBoss && S.kills >= BOSS_AT && !S.bossSpawned) spawnBoss();
  
}

function spawnMonster(key, x, y, isBoss, tier) {
  if (!key) key = 'm-slime';
  /* 지역 고정 난이도: 몬스터 체력은 플레이어 공격력에 맞추지 않는다.
     처음엔 할 만하다가 지역이 뒤로 갈수록 버거워지고, 스펙업하면 초반 지역은 학살 구간이 된다. */
  const hpBase = 850 * Math.pow(1.42, S.regionIdx);
  const zt = tier != null ? tier : zoneTierAt(x, y);
  const elite = !isBoss && zt >= 2 && Math.random() < clamp((zt - 1) * 0.075, 0, 0.32);
  const tierHp = 1 + zt * 0.34;
  const pz = S.zoneById && S.zoneById.plaza;
  const distK = pz ? clamp(Math.hypot(x - pz.x, y - pz.y) / 9000, 0, 1) : 0;
  const hp = Math.round(hpBase * (isBoss ? 6 : elite ? 2.4 : 1) * tierHp * (1 + distK * 0.9) * (0.92 + Math.random() * 0.2));
  const pattern = isBoss ? 'boss' : zt >= 4 ? ['charger','spitter','aoe'][Math.floor(Math.random()*3)]
    : zt >= 3 ? ['charger','spitter'][Math.floor(Math.random()*2)]
    : zt >= 2 && Math.random() < 0.45 ? 'charger' : 'normal';
  const m = {
    key, name: elite ? `엘리트 ${monName(key)}` : monName(key), isBoss: !!isBoss, elite, zt,
    dmgMul: (1 + zt * 0.16) * (1 + distK * 0.55) * (elite ? 1.45 : 1), pattern, distK,
    x, y, homeX: x, homeY: y,
    hp, maxHp: hp,
    size: (MON_SIZE[key] || 58) * (isBoss ? 1.0 : (0.92 + Math.random() * 0.16) * (elite ? 1.18 : 1)),
    r: isBoss ? 34 : (elite ? 23 : 19),
    aggro: isBoss ? 300 : 150 + zt * 14 + distK * 70,
    speed: isBoss ? 74 : 50 + Math.random() * 14 + zt * 2.5 + distK * 16,
    reach: isBoss ? 66 : pattern === 'spitter' ? 230 : pattern === 'aoe' ? 78 : 42,
    state: 'wander', wt: 0, wx: x, wy: y, windup: 0, atkCd: 0.6 + Math.random() * 0.8,
    hitT: 0, kbx: 0, kby: 0, seed: Math.random() * 10, flip: false,
    dead: false, deadT: 0, lunge: 0, shock: 0, shockT: 0,
    slowT: 0, stunT: 0, burnT: 0, burnTick: 0, burnDmg: 0,
  };
  S.monsters.push(m);
  if (isBoss) { S.boss = m; S.bossAlive = true; }
  return m;
}

function spawnBoss() {
  S.bossSpawned = true;
  const maxCleared = Math.max(0, ...(state.cleared || []));
  const fourKings = S.region.id === 'ember' && maxCleared >= 26 && !hasKey('seal');
  const demonKing = S.region.id === 'darkthrone' && maxCleared >= 50 && !hasKey('heavenkey');
  let best = findSpawnSpot(280, 420) || { x: S.player.x + 200, y: S.player.y - 200 };
  let label;
  if (fourKings) {
    ['m-golem','m-wisp','m-obknight','m-firedragon'].forEach((key, i) => {
      const m = spawnMonster(key, best.x + (i % 2) * 130 - 65, best.y + Math.floor(i / 2) * 120 - 60, true, zoneTierAt(best.x, best.y));
      m.hp = m.maxHp = Math.round(m.maxHp * 0.42); m.dmgMul *= 0.55; m.entryBoss = true;
    });
    label = '사천왕 등장!';
  } else {
    const key = demonKing ? 'm-demonking' : (FIELD_BOSS[S.region.id] || 'm-treeking');
    const m = spawnMonster(key, best.x, best.y, true, zoneTierAt(best.x, best.y));
    if (demonKing) { m.hp = m.maxHp = Math.round(m.maxHp * 1.9); m.dmgMul *= 1.55; m.entryBoss = true; }
    label = `${monName(key)} 등장!`;
  }
  const b = S.dom.bossTxt;
  b.textContent = label;
  S.dom.boss.classList.add('on');
  S.bossAlertT = 2.6;
  S.cam.shake = 8;
  sfx.win();
}

function damagePlayer(amount, fromX, fromY) {
  const P = S.player;
  if (P.invuln > 0 || P.dashT > 0 || P.downT > 0) return;
  const red = clamp((S.stats.red || 0) + (P.shieldT > 0 ? P.shieldPct : 0), 0, 0.85);
  const defMul = 100 / (100 + Math.max(0, S.stats.def || 0));
  const dmg = Math.max(1, Math.round(amount * defMul * (1 - red)));
  if (P.shieldT > 0) addFx({ kind: 'shieldHit', x: P.x, y: P.y - 34, t: 0, dur: 0.25, color: '#ffe9a0' });
  P.hp = Math.max(0, P.hp - dmg);
  P.invuln = 0.85; P.hurtT = 0.32;
  const ang = Math.atan2(P.y - fromY, P.x - fromX);
  P.kbx += Math.cos(ang) * 190; P.kby += Math.sin(ang) * 190;
  addFloat(P.x, P.y - 70, `-${nf(dmg)}`, 'hurt');
  addFx({ kind: 'hurt', x: P.x, y: P.y - 30, t: 0, dur: 0.3 });
  S.dom.hurt.classList.add('on');
  setTimeout(() => { if (S) S.dom.hurt.classList.remove('on'); }, 160);
  S.cam.shake = Math.max(S.cam.shake, 5);
  sfx.lose();
  if (P.hp <= 0) {
    P.downT = 1.3;
    addFloat(P.x, P.y - 96, '쓰러졌어요…', 'info');
  }
}

function openChest(c) {
  if (c.opened) return;
  c.opened = true; c.t = 0;
  const region = S.region;
  const grade = c.grade || 0;
  const gold = Math.max(12, Math.round(region.rewards.gold * 0.55 * (1 + grade * 0.5) * (0.85 + Math.random() * 0.3)));
  const shards = Math.max(1, Math.round(region.rewards.shards * 0.35 * (1 + grade * 0.6)));
  addGold(gold); addShards(shards);
  let itemMsg = null;
  if (grade >= 2) {
    const cnt = grade >= 3 ? 2 : 1;
    const it = ITEMS.find((x) => x.id === region.rewards.item);
    grantItem(region.rewards.item, cnt);
    itemMsg = `${it ? it.name : '아이템'} +${cnt}`;
  }
  for (let i = 0; i < 6 + grade * 2; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 60;
    S.coins.push({ x: c.x, y: c.y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, z: 14 + Math.random() * 18, vz: 110 + Math.random() * 80, amt: Math.round(gold / (6 + grade * 2)), age: 0, phase: Math.random() * 6, magnet: false });
  }
  addFloat(c.x, c.y - 54, CHEST_GRADE_NAME[grade], 'info');
  addFloat(c.x, c.y - 76, `+${shards}★`, 'info');
  if (itemMsg) addFloat(c.x, c.y - 98, itemMsg, 'info');
  spawnParticles(c.x, c.y - 20, 16 + grade * 6, CHEST_GRADE_COL[grade], 'star');
  sfx.reward();
  toast(`🎁 <b>${CHEST_GRADE_NAME[grade]}</b> 획득 · 골드 +${nf(gold)} · 별 조각 +${shards}${itemMsg ? ` · ${itemMsg}` : ''}`);
}

function onClear() {
  S.cleared = true;
  S.paused = true;
  const region = S.region, P = S.player;
  const gold = region.rewards.gold;
  const shards = region.rewards.shards;
  const it = ITEMS.find((x) => x.id === region.rewards.item) || { name: region.rewards.item, ico: 'i-chest' };
  addGold(gold); addShards(shards); grantItem(region.rewards.item, 1);
  let keyName = null;
  const needKills = region.id === 'ember' ? 4 : 1;
  if (region.key && !hasKey(region.key) && (S.entryBossKills || 0) >= needKills) { grantKey(region.key); keyName = KEYS[region.key].name; }
  sfx.win();
  spawnParticles(P.x, P.y - 30, 26, '#ffe17a', 'spark');
  addFx({ kind: 'nova', x: P.x, y: P.y, t: 0, dur: 0.8, r: 130, color: '#ffe58a' });

  const rows = [
    { ico: '🪙', name: '골드', amt: `+${nf(gold)}` },
    { ico: '🌟', name: '별 조각', amt: `+${shards}` },
    { ico: '🎁', name: it.name, amt: '+1' },
    ...(keyName ? [{ ico: '🧭', name: keyName, amt: '획득!' }] : []),
  ];
  const body = `<div class="reward-head">${iconSvg('i-compass')}</div>
    <div class="reward-list">${rows.map((r) => `<div class="reward-row"><span class="reward-ico">${r.ico}</span><span class="reward-name">${r.name}</span><span class="reward-amt">${r.amt}</span></div>`).join('')}</div>
    <p class="fr-clear-note">목표 처치 ${TARGET}/${TARGET} 달성! 골드 알약과 재화는 이미 반영되었어요.</p>`;

  const modal = openModal({
    title: `${region.name} 필드 탐험 완료!`,
    sub: `${PART_INFO[S.part].name} · 처치 ${TARGET}/${TARGET}${S.boss ? ` · ${S.boss.name} 격파` : ''}`,
    className: 'reward-modal',
    body,
    actions: [
      { label: '계속 탐험', kind: 'ghost', onClick: () => { resumeAfterClear(); } },
      { label: '원정 목록으로', kind: 'primary', onClick: () => { stopFieldRpg(false); } },
    ],
    onClose: () => { resumeAfterClear(); },
  });
  S.clearModal = modal;
  /* 닫기(X·배경)로 닫혀도 계속 탐험 상태로 전환 */
}

function resumeAfterClear() {
  if (!S) return;
  S.paused = false;
  S.player.hp = Math.min(S.player.maxHp, Math.round(S.player.hp + S.player.maxHp * 0.35));
  /* 다시 몬스터 채우기 */
  if (S.monsters.filter((m) => !m.dead).length < 6) {
    const pool = FIELD_POOL[S.theme] || FIELD_POOL.forest;
    for (let i = 0; i < 5; i++) {
      const sp = pickFarSpawn();
      spawnMonster(pool[Math.floor(Math.random() * pool.length)], sp.x, sp.y, false);
    }
  }
}

function iconSvg(id) {
  return `<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><use href="#${id}"></use></svg>`;
}

/* ============================ 파티클/이펙트 ============================ */
function addFloat(x, y, text, kind = 'dmg', color = null) {
  S.floats.push({ x, y, text, kind, color, age: 0, life: kind === 'critM' ? 1.25 : kind === 'crit' ? 1.05 : kind === 'dmgM' ? 0.95 : kind === 'info' ? 1.15 : kind === 'skill' ? 1.0 : 0.85 });
}
function addFx(f) { S.fx.push(f); }
function spawnParticles(x, y, n, color, kind = 'spark') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 110;
    S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.4 + Math.random() * 0.4, age: 0, color, kind, s: 2 + Math.random() * 3, rot: Math.random() * 6 });
  }
}

/* ============================ 메인 루프 ============================ */
function loop(ts) {
  if (!S) return;
  const s = S;
  if (!s.root.isConnected) { stopFieldRpg(true); return; }
  let dt = (ts - s.last) / 1000;
  s.last = ts;
  if (!(dt > 0)) dt = 0.016;
  const rawDt = Math.min(dt, 0.05);
  dt = rawDt * (s.timeScale ?? 1);
  if (!s.paused) {
    if (s.hitstop > 0) {
      /* v16: 적중 순간 짧은 히트스톱(약 60ms) — 게임 시간만 멈추고 렌더는 계속 */
      s.hitstop = Math.max(0, s.hitstop - rawDt);
    } else {
      s.time += dt;
      update(dt);
    }
  }
  render();
  s.raf = requestAnimationFrame(loop);
}

function keyVector() {
  const k = S.keys;
  let kx = 0, ky = 0;
  if (k.has('a') || k.has('arrowleft')) kx -= 1;
  if (k.has('d') || k.has('arrowright')) kx += 1;
  if (k.has('w') || k.has('arrowup')) ky -= 1;
  if (k.has('s') || k.has('arrowdown')) ky += 1;
  if (kx && ky) { kx *= 0.7071; ky *= 0.7071; }
  return { ix: kx, iy: ky };
}

function blocked(x, y, r) {
  const s = S;
  if (x < TILE * 1.2 || y < TILE * 1.2 || x > MAP_W - TILE * 1.2 || y > MAP_H - TILE * 1.2) return true;
  for (const [ox, oy] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
    const tx = Math.floor((x + ox) / TILE), ty = Math.floor((y + oy) / TILE);
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
    if (s.tiles[ty * MW + tx] === 2) return true;
  }
  /* 청크 객체(나무·바위·수정·구조물)와 원형 충돌 — 주변 청크만 검사 */
  const m = r + 48;
  const cx0 = Math.floor((x - m) / CHUNK_PX), cx1 = Math.floor((x + m) / CHUNK_PX);
  const cy0 = Math.floor((y - m) / CHUNK_PX), cy1 = Math.floor((y + m) / CHUNK_PX);
  for (let cy = cy0; cy <= cy1; cy++) {
    for (let cx = cx0; cx <= cx1; cx++) {
      const cd = getChunkData(cx, cy);
      for (const o of cd.obst) {
        const dx = x - o.cx, dy = y - o.cy, rr2 = o.r + r;
        if (dx * dx + dy * dy < rr2 * rr2) return true;
      }
    }
  }
  return false;
}
function moveEnt(e, dx, dy, r) {
  let ok = false;
  if (dx && !blocked(e.x + dx, e.y, r)) { e.x += dx; ok = true; }
  if (dy && !blocked(e.x, e.y + dy, r)) { e.y += dy; ok = true; }
  return ok;
}

function pickFarSpawn() {
  return findSpawnSpot(300, 640) || { x: S.player.x + 200, y: S.player.y - 200 };
}

function update(dt) {
  const s = S, P = s.player;
  /* --- 보스 알림 타이머 --- */
  if (s.bossAlertT > 0) { s.bossAlertT -= dt; if (s.bossAlertT <= 0) s.dom.boss.classList.remove('on'); }
  /* --- 쿨타임 --- */
  P.atkCd = Math.max(0, P.atkCd - dt);
  P.dashCd = Math.max(0, P.dashCd - dt);
  P.invuln = Math.max(0, P.invuln - dt);
  P.hurtT = Math.max(0, P.hurtT - dt);
  P.hasteT = Math.max(0, P.hasteT - dt);
  P.atkBbT = Math.max(0, P.atkBbT - dt);
  P.shieldT = Math.max(0, P.shieldT - dt);
  if (P.skillPose) { P.skillPose.t += dt; if (P.skillPose.t >= P.skillPose.dur) P.skillPose = null; }
  if (P.regenT > 0) {
    P.regenT = Math.max(0, P.regenT - dt);
    P.hp = Math.min(P.maxHp, P.hp + P.regenRate * dt);
    P.regenFxT -= dt;
    if (P.regenFxT <= 0) {
      P.regenFxT = 0.75;
      addFloat(P.x + (Math.random() - 0.5) * 30, P.y - 56 - Math.random() * 24, `+${nf(Math.round(P.regenRate * 0.75))}`, 'heal');
      spawnParticles(P.x + (Math.random() - 0.5) * 26, P.y - 20, 3, '#c8f78a', 'leaf');
    }
  }
  for (const sk of s.skills) sk.cdLeft = Math.max(0, sk.cdLeft - dt);

  /* --- 플레이어 이동 --- */
  /* 잔상(초월) · 전진 기울기(전설·초월) 파라미터 갱신용 */
  for (let i = P.ghosts.length - 1; i >= 0; i--) { P.ghosts[i].age += dt; if (P.ghosts[i].age > 0.34) P.ghosts.splice(i, 1); }
  if (P.downT > 0) {
    P.downT -= dt;
    P.vx = 0; P.vy = 0;
    if (P.downT <= 0) {
      P.hp = Math.round(P.maxHp * 0.6);
      P.x = (s.spawnTile.x + 0.5) * TILE; P.y = (s.spawnTile.y + 0.5) * TILE;
      P.invuln = 2.0;
      addFloat(P.x, P.y - 80, '다시 일어섰어요!', 'heal');
      s.cam.x = P.x; s.cam.y = P.y;
    }
  } else if (P.dashT > 0) {
    P.dashT -= dt;
    const spd = 640;
    moveEnt(P, P.dashDx * spd * dt, P.dashDy * spd * dt, 11);
    P.vx = P.dashDx * spd; P.vy = P.dashDy * spd;
    if (Math.random() < 0.7) addFx({ kind: 'after', x: P.x, y: P.y, t: 0, dur: 0.22, flip: P.flip });
  } else {
    if (P.lunge) {
      /* 스킬 돌진 — 바라보는 방향으로 짧게 미끄러지듯 전진(감속 이징) */
      P.lunge.t += dt;
      const lp = clamp(P.lunge.t / P.lunge.dur, 0, 1);
      const cur = P.lunge.dist * (1 - Math.pow(1 - lp, 2));
      const step = cur - (P.lunge.prev || 0);
      P.lunge.prev = cur;
      if (step > 0) moveEnt(P, P.lunge.dx * step, P.lunge.dy * step, 11);
      P.vx = 0; P.vy = 0;
      if (P.lunge.t >= P.lunge.dur) P.lunge = null;
    } else {
    const kv = keyVector();
    let ix = s.joy.dx, iy = s.joy.dy;
    if (kv.ix || kv.iy) { ix = kv.ix; iy = kv.iy; }
    const spd = 152 * (P.hasteT > 0 ? 1.38 : 1);
    const tvx = ix * spd, tvy = iy * spd;
    const k = Math.min(1, dt * 14);
    P.vx += (tvx - P.vx) * k; P.vy += (tvy - P.vy) * k;
    /* 넉백 */
    P.kbx *= Math.pow(0.0008, dt); P.kby *= Math.pow(0.0008, dt);
    const mvx = (P.vx + P.kbx) * dt, mvy = (P.vy + P.kby) * dt;
    if (Math.abs(mvx) > 0.01 || Math.abs(mvy) > 0.01) moveEnt(P, mvx, mvy, 11);
    }
    const moving = Math.hypot(P.vx, P.vy) > 18;
    if (moving) {
      P.facing = Math.atan2(P.vy, P.vx);
      if (Math.abs(P.vx) > 26) P.flip = P.vx < 0;
      P.stepT += dt * (P.hasteT > 0 ? 1.35 : 1);
      /* 발밑 꼬리 — 일반~영웅: 흙먼지 / 전설: 잔광·불티 / 초월: 성운 파티클+잔상 */
      P.dustT -= dt;
      if (P.dustT <= 0) {
        if (s.charTier === 'legend' || s.charTier === 'transcendent') {
          spawnAuraTrail(P, s.charTier);
          P.dustT = s.charTier === 'transcendent' ? 0.055 : 0.085;
        } else {
          const sp = Math.hypot(P.vx, P.vy) || 1;
          spawnDust(P.x - (P.vx / sp) * 7, P.y, 1 + (Math.random() < 0.45 ? 1 : 0), -P.vx / sp, -P.vy / sp);
          P.dustT = (0.10 + Math.random() * 0.05) / (P.hasteT > 0 ? 1.3 : 1);
        }
      }
      if (s.charTier === 'transcendent') {
        P.ghostT -= dt;
        if (P.ghostT <= 0) { P.ghosts.push({ x: P.x, y: P.y, flip: P.flip, age: 0 }); if (P.ghosts.length > 5) P.ghosts.shift(); P.ghostT = 0.055; }
      }
    } else {
      P.dustT = 0;
    }
  }
  /* 전설·초월 — 이동 방향으로만 아주 살짝 묵직한 전진 기울기 (뒤뚱거림 없음) */
  {
    const movingNow = Math.hypot(P.vx, P.vy) > 18 && P.dashT <= 0 && P.downT <= 0;
    const leanHigh = s.charTier === 'legend' ? 0.052 : 0.045;
    const leanTarget = (s.charTier !== 'normal' && movingNow) ? Math.cos(P.facing) * leanHigh : 0;
    P.lean += (leanTarget - P.lean) * Math.min(1, dt * 5);
  }

  /* --- 플레이어 공격 진행 --- */
  if (P.attack) {
    const A = P.attack;
    A.t += dt;
    const p = A.t / A.dur;
    if (A.myth) {
      /* v18: 초월 신수 기본 공격 5컷 — 준비(컷1) → 가속(컷2) → 정점 휘두르기(컷3: 대형 초승달 궤적·타격) → 팔로우스루(컷4: 궤적 확산) → 마무리(컷5: 궤적 페이드아웃) */
      const sz = 104 * fieldCharScale(state.char);
      const MP = MYTH_ATK[state.char] || null;   /* v25: 캐릭터별 궤적 팔레트(성운 창세룡 등 미등록 → 기존 붉은·금빛) */
      /* 컷1(준비) — 검날 붉은 기운 점화: 불티가 모여든다 */
      if (p < MYTH_CUT1) {
        A.ignT = (A.ignT ?? 0) - dt;
        if (A.ignT <= 0) {
          A.ignT = 0.024;
          const px0 = P.x + (Math.random() - 0.5) * sz * 0.46, py0 = P.y - sz * (0.42 + Math.random() * 0.46);
          S.particles.push({
            x: px0 + (Math.random() - 0.5) * 14, y: py0 + 12, vx: (P.x - px0) * 0.9, vy: -22 - Math.random() * 34,
            life: 0.22 + Math.random() * 0.14, age: 0, color: Math.random() < 0.55 ? (MP ? MP.igniteP[0] : '#ff3b2f') : (MP ? MP.igniteP[1] : '#ffd166'),
            kind: Math.random() < 0.35 ? 'star' : 'ember', s: 1.8 + Math.random() * 2.2, rot: Math.random() * 6,
          });
        }
      }
      /* 컷2(가속) 진입 — 대형 초승달 검 궤적 FX 시작(컷2~컷3 스윕 → 컷4 확산 → 컷5 페이드아웃) + 미세 잔상 */
      if (!A.slash && p >= MYTH_CUT1) {
        A.slash = true;
        addFx({ kind: 'mythSlash', el: state.char, x: P.x, y: P.y - sz * 0.29, r: sz, dir: A.dir, flip: P.flip, t: 0,
          dur: (1 - MYTH_CUT1) * MYTH_ATK_DUR, sweep: MYTH_SWEEP_P * MYTH_ATK_DUR, spread: (MYTH_CUT4 - MYTH_CUT3) * MYTH_ATK_DUR });
        P.ghosts.push({ x: P.x - Math.cos(A.dir) * 16, y: P.y - Math.sin(A.dir) * 8, flip: P.flip, age: 0 });
        if (P.ghosts.length > 5) P.ghosts.shift();
      }
      /* 컷2~컷3(가속·정점 휘두르기) — 궤적 앞끝에서 불티·홍옥/금속 파편·별가루가 흩뿌려진다 */
      if (p >= MYTH_CUT1 && p < MYTH_CUT3) {
        const s2 = (p - MYTH_CUT1) / MYTH_SWEEP_P;
        A.embT = (A.embT ?? 0) - dt;
        if (A.embT <= 0) {
          A.embT = 0.012;
          const flip = Math.cos(A.dir) < -0.15 ? -1 : 1;
          const rot = flip > 0 ? A.dir : Math.PI - A.dir;
          const ease = 1 - Math.pow(1 - s2, 2.5);
          const aHead = MYTH_SLASH_A0 + (MYTH_SLASH_A1 - MYTH_SLASH_A0) * ease;
          const R0 = sz * 0.62, Tm = sz * 0.245;
          for (let i = 0; i < 4; i++) {
            const aLoc = aHead - Math.random() * 0.5;
            const rr = R0 + Tm * (0.15 + Math.random() * 1.0);
            const lx = Math.cos(aLoc) * rr, ly = Math.sin(aLoc) * rr;
            const rx = Math.cos(rot) * lx - Math.sin(rot) * ly;
            const ry = Math.sin(rot) * lx + Math.cos(rot) * ly;
            const wx = P.x + flip * rx, wy = (P.y - sz * 0.29) + ry * 0.90;
            const spd = 70 + Math.random() * 150;
            const tx = -Math.sin(aLoc), ty = Math.cos(aLoc);
            const tx2 = Math.cos(rot) * tx - Math.sin(rot) * ty;
            const ty2 = Math.sin(rot) * tx + Math.cos(rot) * ty;
            const k2 = Math.random();
            const kind = k2 < 0.18 ? 'shard' : k2 < 0.5 ? 'star' : k2 < 0.8 ? 'ember' : 'spark';
            const bc = MP ? MP.burst : null;   /* v25: 캐릭터별 파편·불티·별가루 색 */
            const col = kind === 'shard' ? (Math.random() < 0.5 ? (bc ? bc.shard[0] : '#d81e2c') : (bc ? bc.shard[1] : '#f2c14a'))
              : kind === 'star' ? (bc ? bc.star : '#fff2c4') : kind === 'ember' ? (Math.random() < 0.5 ? (bc ? bc.ember[0] : '#ff5a2a') : (bc ? bc.ember[1] : '#ffd166')) : (bc ? bc.spark : '#ffb347');
            S.particles.push({
              x: wx, y: wy,
              vx: flip * tx2 * spd * 0.7 + flip * Math.cos(aLoc) * 34, vy: ty2 * spd * 0.7 * 0.9 + Math.sin(aLoc) * 30,
              life: 0.34 + Math.random() * 0.36, age: 0, color: col, kind, s: (kind === 'shard' ? 2.4 : 2.2) + Math.random() * 2.6, rot: Math.random() * 6,
            });
          }
        }
      }
      /* 컷2 중반(가속) · 컷3 중반(타격 직전) — 미세 잔상 한 줄씩 더 */
      if (!A.ghost2 && p >= 0.27) {
        A.ghost2 = true;
        P.ghosts.push({ x: P.x - Math.cos(A.dir) * 12, y: P.y - Math.sin(A.dir) * 6, flip: P.flip, age: 0 });
        if (P.ghosts.length > 5) P.ghosts.shift();
      }
      if (!A.ghost3 && p >= 0.42) {
        A.ghost3 = true;
        P.ghosts.push({ x: P.x - Math.cos(A.dir) * 8, y: P.y - Math.sin(A.dir) * 4, flip: P.flip, age: 0 });
        if (P.ghosts.length > 5) P.ghosts.shift();
      }
      if (!A.hit && p >= MYTH_HIT_P) {
        A.hit = true;
        doAttackHit();
      }
    } else if (A.leg) {
      /* v19: 전설 신수 기본 공격 5컷 — 준비(컷1) → 가속(컷2) → 정점 타격(컷3: 속성 궤적·타격) → 팔로우스루(컷4: 궤적 확산) → 마무리(컷5: 궤적 페이드아웃) */
      const L = LEGEND_ATK[state.char] || LEGEND_ATK.thundertiger;
      const sz = 104 * fieldCharScale(state.char);   /* 전설 1.20배 = 124.8px */
      const flip = Math.cos(A.dir) < -0.15 ? -1 : 1;
      /* 컷1(준비) — 발톱·날개·수정에 속성 기운이 모여든다 */
      if (p < LEG_CUT1) {
        A.ignT = (A.ignT ?? 0) - dt;
        if (A.ignT <= 0) {
          A.ignT = 0.026;
          const c = L.sparkCols;
          const px0 = P.x + (Math.random() - 0.5) * sz * 0.62, py0 = P.y - sz * (0.30 + Math.random() * 0.55);
          const kind = state.char === 'goldenphoenix' ? (Math.random() < 0.45 ? 'star' : 'ember')
            : state.char === 'crystaldragon' ? (Math.random() < 0.5 ? 'star' : 'shard')
              : (Math.random() < 0.3 ? 'star' : 'spark');
          S.particles.push({
            x: px0 + (Math.random() - 0.5) * 22, y: py0 + 14, vx: (P.x - px0) * 1.1, vy: -26 - Math.random() * 38,
            life: 0.20 + Math.random() * 0.14, age: 0, color: c[Math.floor(Math.random() * c.length)],
            kind, s: 1.7 + Math.random() * 2.0, rot: Math.random() * 6,
          });
        }
      }
      /* 컷2(가속) 진입 — 속성 궤적 FX 시작(컷2~컷3 스윕 → 컷4 확산 → 컷5 페이드아웃) */
      if (!A.slash && p >= LEG_CUT1) {
        A.slash = true;
        addFx({ kind: 'legSlash', el: state.char, x: P.x, y: P.y - sz * 0.30, r: sz, dir: A.dir, flip: P.flip, t: 0,
          dur: (1 - LEG_CUT1) * LEG_ATK_DUR, sweep: LEG_SWEEP_P * LEG_ATK_DUR, spread: (LEG_CUT4 - LEG_CUT3) * LEG_ATK_DUR });
      }
      /* 컷2~컷3(가속·정점 타격) — 궤적 앞끝에서 속성 입자가 흩뿌려진다 */
      if (p >= LEG_CUT1 && p < LEG_CUT3) {
        const s2 = (p - LEG_CUT1) / LEG_SWEEP_P;
        A.embT = (A.embT ?? 0) - dt;
        if (A.embT <= 0) {
          A.embT = 0.014;
          const rot = flip > 0 ? A.dir : Math.PI - A.dir;
          const ease = 1 - Math.pow(1 - s2, 2.5);
          const aHead = L.slash.a0 + (L.slash.a1 - L.slash.a0) * ease;
          for (let i = 0; i < 3; i++) {
            const aLoc = aHead - Math.random() * 0.42;
            const rr = sz * (0.42 + Math.random() * 0.52);
            const lx = Math.cos(aLoc) * rr, ly = Math.sin(aLoc) * rr;
            const rx = Math.cos(rot) * lx - Math.sin(rot) * ly;
            const ry = Math.sin(rot) * lx + Math.cos(rot) * ly;
            const wx = P.x + flip * rx, wy = (P.y - sz * 0.30) + ry * 0.90;
            const tx = -Math.sin(aLoc), ty = Math.cos(aLoc);
            const tx2 = Math.cos(rot) * tx - Math.sin(rot) * ty;
            const ty2 = Math.sin(rot) * tx + Math.cos(rot) * ty;
            const spd = 60 + Math.random() * 120;
            const cols = L.sparkCols;
            const k2 = Math.random();
            const kind = state.char === 'goldenphoenix'
              ? (k2 < 0.55 ? 'ember' : k2 < 0.85 ? 'star' : 'shard')
              : state.char === 'crystaldragon'
                ? (k2 < 0.55 ? 'shard' : 'star')
                : (k2 < 0.55 ? 'spark' : k2 < 0.85 ? 'star' : 'ember');
            S.particles.push({
              x: wx, y: wy,
              vx: flip * tx2 * spd * 0.7 + flip * Math.cos(aLoc) * 26, vy: ty2 * spd * 0.7 * 0.9 + Math.sin(aLoc) * 22,
              life: 0.30 + Math.random() * 0.32, age: 0, color: cols[Math.floor(Math.random() * cols.length)],
              kind, s: (kind === 'shard' ? 2.0 : 1.9) + Math.random() * 2.2, rot: Math.random() * 6,
            });
          }
        }
      }
      if (!A.hit && p >= LEG_HIT_P) {
        A.hit = true;
        doAttackHit();
      }
    } else if (!A.hit && A.t >= A.dur * 0.34) {
      A.hit = true;
      if (!A.spin) {
        addFx({ kind: 'slash', x: P.x, y: P.y - 26, dir: A.dir, t: 0, dur: 0.30, r: 76, arc: 1.4 });
        spawnParticles(P.x + Math.cos(A.dir) * 52, P.y - 26 + Math.sin(A.dir) * 52, 5, '#cdeeff', 'spark');
      }
      doAttackHit();
    }
    if (A.t >= A.dur) P.attack = null;
  }

  /* --- 몬스터 --- */
  const list = s.monsters;
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (m.dead) {
      m.deadT += dt;
      if (m.deadT > 0.34) { list.splice(i, 1); if (s.boss === m) s.boss = null; }
      continue;
    }
    m.hitT = Math.max(0, m.hitT - dt);
    if (m.mythHitT > 0) m.mythHitT = Math.max(0, m.mythHitT - dt);
    if (m.legHitT > 0) m.legHitT = Math.max(0, m.legHitT - dt);
    /* 상태이상 — 화상 도트 · 빙결/봉쇄(기절) · 둔화 */
    if (m.burnT > 0) {
      m.burnT -= dt; m.burnTick -= dt;
      if (m.burnTick <= 0) {
        m.burnTick = 0.5;
        damageMonster(m, Math.max(1, m.burnDmg || 1), m.x, m.y - 20, false, true, '#ff8a3d');
        if (m.dead) continue;
      }
    }
    if (m.stunT > 0) m.stunT = Math.max(0, m.stunT - dt);
    if (m.slowT > 0) m.slowT = Math.max(0, m.slowT - dt);
    /* 넉백 */
    m.kbx *= Math.pow(0.0005, dt); m.kby *= Math.pow(0.0005, dt);
    if (Math.abs(m.kbx) > 2 || Math.abs(m.kby) > 2) {
      if (!blocked(m.x + m.kbx * dt, m.y, 10)) m.x += m.kbx * dt;
      if (!blocked(m.x, m.y + m.kby * dt, 10)) m.y += m.kby * dt;
    }
    const dx = P.x - m.x, dy = P.y - m.y;
    const d = Math.hypot(dx, dy) || 1;
    if (P.downT <= 0 && d < m.aggro) m.state = 'chase';
    else if (m.state === 'chase' && d > m.aggro * 1.6) { m.state = 'wander'; m.wt = 0; }
    if (m.stunT > 0) {
      /* 봉쇄 · 기절 — 움직임과 공격 정지 */
      m.windup = 0;
    } else if (m.state === 'chase') {
      if (m.windup > 0) {
        m.windup -= dt;
        if (m.windup <= 0) {
          /* 공격 판정 */
          if (m.isBoss) {
            m.shock = 1; m.shockT = 0.05;
            addFx({ kind: 'nova', x: m.x, y: m.y - 24, t: 0, dur: 0.45, r: 96, color: '#ff8a5a' });
            if (d < m.reach + 40) damagePlayer(Math.round(42 * Math.pow(1.35, s.regionIdx) * (m.dmgMul || 1)), m.x, m.y);
            s.cam.shake = Math.max(s.cam.shake, 4);
          } else if (m.pattern === 'aoe') {
            addFx({ kind: 'nova', x: m.x, y: m.y - 20, t: 0, dur: 0.5, r: 104, color: '#ff8a5a' });
            if (d < 104) damagePlayer(Math.round(30 * Math.pow(1.35, s.regionIdx) * (m.dmgMul || 1)), m.x, m.y);
          } else if (d < m.reach + 16) {
            damagePlayer(Math.round(24 * Math.pow(1.35, s.regionIdx) * (m.dmgMul || 1)), m.x, m.y);
          }
          m.atkCd = m.isBoss ? 1.7 : 1.1 + Math.random() * 0.4;
          addFx({ kind: 'claw', x: m.x + (dx / d) * 26, y: m.y - 18 + (dy / d) * 14, dir: Math.atan2(dy, dx), t: 0, dur: 0.22 });
        }
      } else {
        m.atkCd -= dt;
        if (m.atkCd <= 0 && d < m.reach + 6) {
          m.windup = m.isBoss ? 0.62 : m.pattern === 'spitter' ? 0.7 : m.pattern === 'aoe' ? 0.8 : 0.42;
        } else if (d > m.reach - 4 || (m.pattern === 'spitter' && d < 130)) {
          const charging = m.pattern === 'charger' && d > 130 && d < 300;
          const sp = m.speed * (charging ? 2.6 : 1) * (m.windup > 0 ? 0 : 1) * (m.slowT > 0 ? 0.45 : 1);
          const dirK = (m.pattern === 'spitter' && d < 130) ? -1 : 1;
          const nx = (dx / d) * sp * dt * dirK, ny = (dy / d) * sp * dt * dirK;
          if (!moveEnt(m, nx, ny, 10)) {
            /* 막히면 옆으로 우회 */
            moveEnt(m, -ny * 0.8, nx * 0.8, 10);
          }
          if (Math.abs(dx) > 8) m.flip = dx < 0;
        }
      }
    } else {
      /* 배회 */
      m.wt -= dt;
      if (m.wt <= 0) {
        m.wt = 1.4 + Math.random() * 2.2;
        const a = Math.random() * Math.PI * 2, rr2 = 30 + Math.random() * 80;
        m.wx = m.homeX + Math.cos(a) * rr2; m.wy = m.homeY + Math.sin(a) * rr2;
        if (blocked(m.wx, m.wy, 10)) { m.wx = m.x; m.wy = m.y; }
      }
      const wdx = m.wx - m.x, wdy = m.wy - m.y, wd = Math.hypot(wdx, wdy);
      if (wd > 6) {
        moveEnt(m, (wdx / wd) * 24 * (m.slowT > 0 ? 0.45 : 1) * dt, (wdy / wd) * 24 * (m.slowT > 0 ? 0.45 : 1) * dt, 10);
        if (Math.abs(wdx) > 4) m.flip = wdx < 0;
      }
    }
    /* 몬스터끼리 겹침 방지 */
    for (let j = i - 1; j >= 0; j--) {
      const o = list[j];
      if (o.dead) continue;
      const ox = m.x - o.x, oy = m.y - o.y, od = Math.hypot(ox, oy);
      const min = (m.r + o.r) * 0.85;
      if (od > 0.01 && od < min) {
        const push = (min - od) * 0.5;
        m.x += (ox / od) * push; m.y += (oy / od) * push;
        o.x -= (ox / od) * push; o.y -= (oy / od) * push;
      }
    }
  }

  /* --- 재등장 — 플레이어 주변 구역에서 --- */
  for (let i = s.respawnQ.length - 1; i >= 0; i--) {
    const r = s.respawnQ[i];
    r.t -= dt;
    if (r.t <= 0) {
      s.respawnQ.splice(i, 1);
      const alive = s.monsters.filter((m) => !m.dead && !m.isBoss).length;
      if (alive < 10) {
        const sp = findSpawnSpot(300, 640);
        if (sp) spawnMonster(pickMonsterKey(sp.x, sp.y), sp.x, sp.y, false, zoneTierAt(sp.x, sp.y));
      }
    }
  }
  /* 원거리 몬스터 정리 + 주변 개체수 유지(구간 밀도) */
  s.cullT -= dt;
  if (s.cullT <= 0) {
    s.cullT = 0.5;
    for (let i = s.monsters.length - 1; i >= 0; i--) {
      const m = s.monsters[i];
      if (m.isBoss) continue;
      if (Math.hypot(m.x - P.x, m.y - P.y) > 2400) s.monsters.splice(i, 1);
    }
  }
  s.spawnPulseT -= dt;
  if (s.spawnPulseT <= 0 && P.downT <= 0) {
    s.spawnPulseT = 0.8;
    const alive = s.monsters.filter((m) => !m.dead && !m.isBoss).length;
    if (alive < 18) spawnNear(Math.min(18 - alive, 4), 300, 700);
  }

  /* --- 이정표 자동 발견 · 근처 안내 · 구역 라벨 --- */
  updatePortals(dt);

  /* --- 보물상자: 가까이 가면 열림 --- */
  for (const c of s.chests) {
    if (c.opened) { c.t += dt; continue; }
    if (P.downT <= 0 && Math.hypot(c.x - P.x, c.y - P.y) < 44) openChest(c);
  }

  /* --- 코인 --- */
  for (let i = s.coins.length - 1; i >= 0; i--) {
    const c = s.coins[i];
    c.age += dt;
    if (c.z > 0 || c.vz > 0) {
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt);
      c.vz -= 420 * dt; c.z += c.vz * dt;
      if (c.z <= 0) { c.z = 0; c.vz = 0; }
    }
    const dx = P.x - c.x, dy = (P.y - 8) - c.y, d = Math.hypot(dx, dy);
    if (c.age > 0.45 && d < 120 && P.downT <= 0) {
      c.magnet = true;
      const sp = 240 + (120 - d) * 3.2;
      c.x += (dx / d) * sp * dt; c.y += (dy / d) * sp * dt;
      c.z += 8 * dt;
    }
    if (c.age > 0.45 && d < 20) {
      addGold(c.amt);
      s.goldPop = 0.25;
      spawnParticles(c.x, c.y - 8, 2, '#ffe17a', 'spark');
      s.coins.splice(i, 1);
    }
    if (c.age > 25) s.coins.splice(i, 1);
  }

  /* --- 예약된 스킬 후속 타격 / 날아가는 투사체 --- */
  if (s.delayed.length) {
    const due = [];
    for (let i = s.delayed.length - 1; i >= 0; i--) {
      const d = s.delayed[i]; d.t -= dt;
      if (d.t <= 0) { s.delayed.splice(i, 1); due.push(d); }
    }
    for (let i = due.length - 1; i >= 0; i--) due[i].fn();
  }
  for (let i = s.projectiles.length - 1; i >= 0; i--) {
    const pr = s.projectiles[i];
    pr.age += dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    pr.trailT -= dt;
    if (pr.trailT <= 0) {
      pr.trailT = 0.035;
      s.particles.push({ x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, life: 0.3, age: 0, color: pr.sk.color, kind: 'spark', s: 2.2 + Math.random() * 1.6, rot: Math.random() * 6 });
    }
    let hit = null;
    for (const m of s.monsters) {
      if (m.dead) continue;
      if (Math.hypot(m.x - pr.x, (m.y - m.size * 0.45) - pr.y) < m.r + pr.r) { hit = m; break; }
    }
    if (hit || pr.age >= pr.life) {
      explodeProjectile(pr, pr.x, pr.y);
      s.projectiles.splice(i, 1);
    }
  }

  /* --- 이펙트/플로팅/파티클 --- */
  for (let i = s.fx.length - 1; i >= 0; i--) { s.fx[i].t += dt; if (s.fx[i].t >= s.fx[i].dur) s.fx.splice(i, 1); }
  for (let i = s.floats.length - 1; i >= 0; i--) { s.floats[i].age += dt; if (s.floats[i].age >= s.floats[i].life) s.floats.splice(i, 1); }
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i];
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.vx *= Math.pow(0.1, dt);
    if (p.age >= p.life) s.particles.splice(i, 1);
  }
  for (const a of s.ambient) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt; a.ph += dt;
    if (a.y > s.vh + 20) { a.y = -20; a.x = Math.random() * s.vw; }
    if (a.x > s.vw + 20) { a.x = -20; a.y = Math.random() * s.vh * 0.5; }
  }

  /* --- 카메라 --- */
  const tx = s.vw >= MAP_W ? MAP_W / 2 : clamp(P.x, s.vw / 2, MAP_W - s.vw / 2);
  const ty = s.vh >= MAP_H ? MAP_H / 2 : clamp(P.y - 12, s.vh / 2, MAP_H - s.vh / 2);
  const k = Math.min(1, dt * 6);
  s.cam.x += (tx - s.cam.x) * k;
  s.cam.y += (ty - s.cam.y) * k;
  s.cam.shake *= Math.pow(0.002, dt);
  if (s.cam.shake < 0.2) s.cam.shake = 0;
  if (s.goldPop > 0) s.goldPop -= dt;
  if (s.cine) { s.cine.t += dt; if (s.cine.t >= s.cine.dur) s.cine = null; }
  if (s.flash) { s.flash.t += dt; if (s.flash.t >= s.flash.dur) s.flash = null; }
  if (s.castRitual) { s.castRitual.t += dt; if (s.castRitual.t >= 1.8) s.castRitual = null; }

  /* --- 이정표 빠른 이동 페이드 --- */
  if (s.fade) {
    s.fade.t += dt;
    if (s.fade.phase === 'out' && s.fade.t >= s.fade.dur) { doTeleport(s.fade.target); s.fade.phase = 'in'; s.fade.t = 0; }
    else if (s.fade.phase === 'in' && s.fade.t >= s.fade.dur) s.fade = null;
  }
  /* --- 청크 스트리밍: 다음 청크 1장씩 미리 굽는다(프레임 드랍 방지) --- */
  pumpChunks(1);

  /* --- HUD 갱신 (값이 바뀔 때만 DOM) --- */
  if (P.hp !== s.hpShown || P.maxHp !== s.hpMaxShown) {
    s.hpShown = P.hp; s.hpMaxShown = P.maxHp;
    s.dom.hpFill.style.width = `calc(${clamp((P.hp / P.maxHp) * 100, 0, 100)}% - 3px)`;
    s.dom.hpTxt.textContent = `HP ${nf(Math.ceil(P.hp))} / ${nf(P.maxHp)}`;
  }
  if (state.gold !== s.goldShown) {
    s.goldShown = state.gold;
    s.dom.gold.textContent = nf(state.gold);
    s.dom.gold.classList.remove('pop'); void s.dom.gold.offsetWidth; s.dom.gold.classList.add('pop');
  }
  if (s.kills !== s.killsShown) { s.killsShown = s.kills; s.dom.kills.textContent = String(s.kills); }
  /* 스킬 메달 쿨타임 표시 (v17: 원정 스킬 5칸 전부) */
  for (let i = 0; i < s.skills.length; i++) {
    const el = s.dom.skEls[i], sk = s.skills[i];
    if (!el || !sk) continue;
    const cooling = sk.cdLeft > 0;
    if (cooling !== el._cool) { el._cool = cooling; el.classList.toggle('cooling', cooling); }
    if (cooling) {
      const f = clamp(sk.cdLeft / sk.cd, 0, 1);
      el.querySelector('.fr-cd').style.setProperty('--p', f.toFixed(3));
      const t = sk.cdLeft >= 1 ? Math.ceil(sk.cdLeft) : sk.cdLeft.toFixed(1);
      const b = el.querySelector('.fr-cdt'); if (b.textContent !== String(t)) b.textContent = String(t);
    }
  }
  const dEl = s.dom.dodge, dCool = P.dashCd > 0;
  if (dCool !== dEl._cool) { dEl._cool = dCool; dEl.classList.toggle('cooling', dCool); }
  if (dCool) {
    dEl.querySelector('.fr-cd').style.setProperty('--p', clamp(P.dashCd / 1.3, 0, 1).toFixed(3));
  }
}

/* ============================ 렌더 ============================ */
function render() {
  const s = S, ctx = s.ctx, vw = s.vw, vh = s.vh, T = s.T, P = s.player, time = s.time;
  ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);
  const shx = (Math.random() - 0.5) * s.cam.shake, shy = (Math.random() - 0.5) * s.cam.shake;
  const camL = s.cam.x - vw / 2 + shx, camT = s.cam.y - vh / 2 + shy;

  /* v14: 청크 스트리밍 베이스 맵 — 가시 영역의 청크만 그린다 (전체 맵 오프스크린 캔버스 없음) */
  {
    const ccx0 = clamp(Math.floor(camL / CHUNK_PX), 0, CHUNKS_X - 1), ccx1 = clamp(Math.floor((camL + vw) / CHUNK_PX), 0, CHUNKS_X - 1);
    const ccy0 = clamp(Math.floor(camT / CHUNK_PX), 0, CHUNKS_Y - 1), ccy1 = clamp(Math.floor((camT + vh) / CHUNK_PX), 0, CHUNKS_Y - 1);
    for (let cy = ccy0; cy <= ccy1; cy++) {
      for (let cx = ccx0; cx <= ccx1; cx++) {
        if (cx * CHUNK_PX >= MAP_W || cy * CHUNK_PX >= MAP_H) continue;
        const ch = getChunkCanvas(cx, cy);
        ctx.drawImage(ch, cx * CHUNK_PX - camL, cy * CHUNK_PX - camT);
      }
    }
  }

  // 동심원 구역 바닥 색상 (구역마다 다른 색·경계선)
  {
    const pz = s.zoneById && s.zoneById.plaza;
    if (pz) {
      const rings = [
        { r: 99999, c: 'rgba(70,40,110,0.16)' }, { r: 10400, c: 'rgba(150,60,50,0.14)' },
        { r: 7800, c: 'rgba(60,90,160,0.13)' }, { r: 5200, c: 'rgba(190,150,60,0.11)' },
        { r: 2600, c: 'rgba(80,180,90,0.08)' },
      ];
      for (const rg of rings) {
        ctx.fillStyle = rg.c;
        ctx.beginPath(); ctx.arc(pz.x - camL, pz.y - camT, rg.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,240,200,0.28)'; ctx.lineWidth = 3; ctx.setLineDash([26, 18]);
      for (const rr of [2600, 5200, 7800, 10400]) {
        ctx.beginPath(); ctx.arc(pz.x - camL, pz.y - camT, rr, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }
  {
    const vg = ctx.createRadialGradient(vw/2, vh/2, vh*0.32, vw/2, vh/2, vh*0.78);
    vg.addColorStop(0, 'rgba(8,28,24,0.05)'); vg.addColorStop(0.62, 'rgba(8,24,28,0.12)'); vg.addColorStop(1, 'rgba(5,10,24,0.58)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
  }
  ctx.save();
  ctx.translate(-camL, -camT);
  const l = camL - 90, r = camL + vw + 90, t0 = camT - 180, b0 = camT + vh + 140;

  /* Y 정렬 드로우 리스트 — 가시 청크의 객체만 수집 */
  const dl = [];
  {
    const chx0 = clamp(Math.floor((l - 40) / CHUNK_PX), 0, CHUNKS_X - 1), chx1 = clamp(Math.floor((r + 40) / CHUNK_PX), 0, CHUNKS_X - 1);
    const chy0 = clamp(Math.floor((t0 - 40) / CHUNK_PX), 0, CHUNKS_Y - 1), chy1 = clamp(Math.floor((b0 + 40) / CHUNK_PX), 0, CHUNKS_Y - 1);
    for (let cy = chy0; cy <= chy1; cy++) {
      for (let cx = chx0; cx <= chx1; cx++) {
        const cd = getChunkData(cx, cy);
        for (const o of cd.objs) {
          if (o.x < l || o.x > r || o.y < t0 || o.y > b0) continue;
          dl.push({ y: o.y, o, k: 'obs' });
        }
      }
    }
  }
  for (const p of s.portals) {
    if (p.x < l || p.x > r || p.y < t0 || p.y > b0 + 40) continue;
    dl.push({ y: p.y, o: p, k: 'portal' });
  }
  for (const c of s.chests) {
    if (c.x < l || c.x > r || c.y < t0 || c.y > b0) continue;
    dl.push({ y: c.y, o: c, k: 'chest' });
  }
  for (const c of s.coins) {
    if (c.z <= 1 && (c.x < l || c.x > r || c.y < t0 || c.y > b0)) continue;
    dl.push({ y: c.y, o: c, k: 'coin' });
  }
  for (const m of s.monsters) dl.push({ y: m.y, o: m, k: 'mon' });
  dl.push({ y: P.y, o: P, k: 'player' });
  dl.sort((a, b) => a.y - b.y);

  for (const it of dl) {
    if (it.k === 'obs') drawFieldObj(ctx, it.o, time);
    else if (it.k === 'portal') drawPortal(ctx, it.o, time);
    else if (it.k === 'chest') drawChest(ctx, it.o);
    else if (it.k === 'coin') drawCoin(ctx, it.o, time);
    else if (it.k === 'mon') drawMonster(ctx, it.o, time);
    else if (it.k === 'player') drawPlayer(ctx, P, time);
  }

  /* 이펙트 (전투 연출) */
  for (const pr of s.projectiles) drawProjectile(ctx, pr);
  for (const f of s.fx) drawFx(ctx, f);
  /* 파티클 */
  for (const p of s.particles) drawParticle(ctx, p);
  /* 데미지 플로팅 */
  for (const f of s.floats) drawFloat(ctx, f);
  ctx.restore();

  /* 앰비언트 (스크린 좌표) */
  drawAmbient(ctx, vw, vh, time);
  /* 빛 · 비네트 */
  const lg = ctx.createRadialGradient(vw * 0.22, vh * 0.08, 20, vw * 0.42, vh * 0.34, vh * 0.92);
  lg.addColorStop(0, 'rgba(255,248,206,0.16)'); lg.addColorStop(0.5, 'rgba(255,248,206,0.04)'); lg.addColorStop(1, 'rgba(255,248,206,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, vw, vh);
  const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.42, vw / 2, vh / 2, Math.max(vw, vh) * 0.78);
  vg.addColorStop(0, 'rgba(16,26,12,0)'); vg.addColorStop(1, 'rgba(16,26,12,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
  /* v12: 초월 스킬 암전(비네팅·스포트라이트)·섬광 */
  drawCine(ctx, vw, vh);
  /* v14: 이정표 빠른 이동 페이드 */
  if (s.fade) {
    const f = s.fade;
    const a = f.phase === 'out' ? clamp(f.t / f.dur, 0, 1) : 1 - clamp(f.t / f.dur, 0, 1);
    ctx.fillStyle = `rgba(8,10,16,${a})`;
    ctx.fillRect(0, 0, vw, vh);
  }

  /* 미니맵 — 항상 갱신되는 주변 레이더 (탭하면 전체 지도) */
  if ((s.frame & 1) === 0) drawMini();
  s.frame++;
}

function drawChest(ctx, c) {
  const sp = c.opened ? S.spr.chestOpen : S.spr.chestClosed;
  const bounce = c.opened ? Math.max(0, 1 - c.t * 3) * 3 : Math.sin(S.time * 2.2 + c.x) * 1.2;
  const grade = c.grade || 0;
  /* 등급별 오라 링 (희귀 이상) */
  if (grade >= 2) {
    const gcol = CHEST_GRADE_COL[grade];
    const pulse = 0.5 + 0.5 * Math.sin(S.time * 2.6 + c.x * 0.02);
    ctx.save();
    if (!c.opened) {
      const rg = ctx.createRadialGradient(c.x, c.y - 20, 4, c.x, c.y - 20, 46);
      rg.addColorStop(0, hexA(gcol, 0.26 + pulse * 0.12)); rg.addColorStop(1, hexA(gcol, 0));
      ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(c.x, c.y - 18, 44, 34, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = hexA(gcol, c.opened ? 0.35 : 0.75 + pulse * 0.2); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 2, 30 + pulse * 3, 11 + pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (c.opened) {
    /* 열린 상자 위로 피어오르는 반짝임 */
    const ph = (S.time * 0.8) % 1;
    ctx.fillStyle = hexA(CHEST_GRADE_COL[grade], 0.5 * (1 - ph));
    for (let i = 0; i < 3; i++) {
      const a = S.time * 1.5 + i * 2.1;
      ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * 14, c.y - 44 - ph * 26 - i * 4, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    /* 아직 안 연 상자 — 은은한 반짝이 */
    const tw = 0.5 + 0.5 * Math.sin(S.time * 3 + c.x);
    ctx.fillStyle = hexA(CHEST_GRADE_COL[grade], 0.55 + tw * 0.4);
    ctx.beginPath(); ctx.arc(c.x + 16, c.y - 44, 2.4 + grade * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.drawImage(sp.c, c.x - sp.ax, c.y - sp.ay - bounce, sp.c.width, sp.c.height);
}

function drawCoin(ctx, c, time) {
  const x = c.x, y = c.y - c.z;
  const spin = Math.cos(time * 6 + c.phase);
  const w = Math.max(2.5, 6.6 * Math.abs(spin));
  ctx.save();
  /* 그림자 */
  ctx.fillStyle = 'rgba(20,30,12,.22)';
  ctx.beginPath(); ctx.ellipse(x, c.y + 1, 6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  /* 코인 */
  ctx.fillStyle = '#c98a1e';
  ctx.beginPath(); ctx.ellipse(x, y, w + 1, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = spin > 0 ? '#ffd968' : '#f0b73c';
  ctx.beginPath(); ctx.ellipse(x, y, w, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (w > 3.5) {
    ctx.fillStyle = '#fff3b8';
    ctx.beginPath(); ctx.ellipse(x - w * 0.25, y - 2, w * 0.32, 2, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMonster(ctx, m, time) {
  const img = getImg(monArt(m.key));
  const bob = m.dead ? 0 : Math.sin(time * 3.2 + m.seed) * 1.6;
  const size = m.size;
  const lunge = m.windup > 0 ? Math.sin((1 - m.windup / 0.45) * Math.PI) * 6 : 0;
  const ox = lunge * Math.cos(Math.atan2(S.player.y - m.y, S.player.x - m.x));
  const oy = lunge * Math.sin(Math.atan2(S.player.y - m.y, S.player.x - m.x)) * 0.5;

  /* 그림자 */
  if (!m.dead) {
    ctx.fillStyle = 'rgba(20,32,14,.24)';
    ctx.beginPath(); ctx.ellipse(m.x, m.y + 1, size * 0.30, size * 0.10, 0, 0, Math.PI * 2); ctx.fill();
    /* 엘리트 — 붉은 금빛 오라 링 */
    if (m.elite) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3 + m.seed);
      ctx.save();
      ctx.strokeStyle = `rgba(255,170,70,${0.6 + pulse * 0.3})`; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(m.x, m.y + 2, size * 0.36 + pulse * 2, size * 0.13 + pulse * 0.7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.save();
  ctx.translate(m.x + ox, m.y + oy + bob);
  if (m.dead) {
    const p = Math.min(1, m.deadT / 0.34);
    ctx.globalAlpha = 1 - p;
    ctx.scale(1 + p * 0.25, 1 - p * 0.55);
    ctx.translate(0, 10 * p);
  } else if (m.windup > 0) {
    const w = Math.sin((1 - m.windup / 0.45) * Math.PI);
    const sq = 1 + w * 0.12;
    ctx.scale(1 / sq * 1.04, sq * 0.94);
  } else if (m.hitT > 0) {
    ctx.scale(1.08, 0.94);
  }
  const flip = m.flip ? -1 : 1;
  ctx.scale(flip, 1);
  if (img && img.complete && img.naturalWidth) {
    const w = size * (img.naturalWidth / img.naturalHeight);
    if (m.hitT > 0) ctx.filter = 'brightness(2.1) saturate(.5)';
    ctx.drawImage(img, -w / 2, -size, w, size);
    ctx.filter = 'none';
  } else {
    ctx.fillStyle = '#c85a5a';
    ctx.beginPath(); ctx.arc(0, -size / 2, size * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  /* 피격 흰 섬광 */
  if (!m.dead && m.hitT > 0) {
    const a = (m.hitT / 0.15) * 0.5;
    const rg = ctx.createRadialGradient(m.x, m.y - size * 0.5, 2, m.x, m.y - size * 0.5, size * 0.56);
    rg.addColorStop(0, `rgba(255,255,240,${a})`); rg.addColorStop(1, 'rgba(255,255,240,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(m.x, m.y - size * 0.5, size * 0.56, 0, Math.PI * 2); ctx.fill();
  }
  /* v16: 초월 기본 공격 피격 — 강렬한 흰색 별 모양 히트 플래시 + 글로우 (v25: 캐릭터별 팔레트) */
  if (!m.dead && m.mythHitT > 0) {
    const mt = clamp(m.mythHitT / 0.28, 0, 1);
    const fa = Math.min(1, mt * 1.6);
    const MP = MYTH_ATK[m.mythHitEl] || null;   /* 미등록(성운 창세룡) → 기존 붉은 글로우 그대로 */
    ctx.save();
    ctx.translate(m.x, m.y - size * 0.46);
    ctx.globalCompositeOperation = 'lighter';
    const rg2 = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.98);
    rg2.addColorStop(0, MP ? rgba(MP.hitGlow[0], 0.62 * fa) : `rgba(255,74,42,${0.62 * fa})`);
    rg2.addColorStop(0.5, MP ? rgba(MP.hitGlow[1], 0.34 * fa) : `rgba(220,20,30,${0.34 * fa})`);
    rg2.addColorStop(1, MP ? rgba(MP.hitGlow[2], 0) : 'rgba(180,0,20,0)');
    ctx.fillStyle = rg2; ctx.beginPath(); ctx.arc(0, 0, size * 0.98, 0, Math.PI * 2); ctx.fill();
    const grow = 1 + (1 - mt) * 0.55;
    ctx.rotate((1 - mt) * 0.5);
    const R1 = size * 0.72 * grow, R2 = R1 * 0.30;
    /* 겉의 옅은 테로 글로우 (shadowBlur 없이) */
    ctx.fillStyle = MP ? rgba(MP.hitRing, 0.42 * fa) : `rgba(255,150,90,${0.42 * fa})`;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a2 = (i / 16) * Math.PI * 2; const rr2 = i % 2 ? R2 * 1.5 : R1 * 1.28; ctx.lineTo(Math.cos(a2) * rr2, Math.sin(a2) * rr2); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.95 * fa})`;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a2 = (i / 16) * Math.PI * 2; const rr2 = i % 2 ? R2 : R1; ctx.lineTo(Math.cos(a2) * rr2, Math.sin(a2) * rr2); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = MP ? rgba(MP.hitCenter, 0.9 * fa) : `rgba(255,246,210,${0.9 * fa})`;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.20 * grow, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  /* v19: 전설 신수 기본 공격 피격 — 속성색 별 모양 히트 플래시 (천둥 청백 · 불사조 황금 · 수정 하늘·보라) */
  if (!m.dead && m.legHitT > 0) {
    const L = LEGEND_ATK[m.legHitEl] || LEGEND_ATK.thundertiger;
    const mt = clamp(m.legHitT / 0.24, 0, 1);
    const fa = Math.min(1, mt * 1.6);
    ctx.save();
    ctx.translate(m.x, m.y - size * 0.46);
    ctx.globalCompositeOperation = 'lighter';
    const rg2 = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.86);
    rg2.addColorStop(0, hexA(L.mid, 0.50 * fa));
    rg2.addColorStop(0.5, hexA(L.deep, 0.28 * fa));
    rg2.addColorStop(1, hexA(L.deep, 0));
    ctx.fillStyle = rg2; ctx.beginPath(); ctx.arc(0, 0, size * 0.86, 0, Math.PI * 2); ctx.fill();
    const grow = 1 + (1 - mt) * 0.5;
    ctx.rotate((1 - mt) * 0.55);
    const R1 = size * 0.62 * grow, R2 = R1 * 0.30;
    ctx.fillStyle = hexA(L.core, 0.42 * fa);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a2 = (i / 16) * Math.PI * 2; const rr2 = i % 2 ? R2 * 1.5 : R1 * 1.25; ctx.lineTo(Math.cos(a2) * rr2, Math.sin(a2) * rr2); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.95 * fa})`;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a2 = (i / 16) * Math.PI * 2; const rr2 = i % 2 ? R2 : R1; ctx.lineTo(Math.cos(a2) * rr2, Math.sin(a2) * rr2); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = hexA(L.hot, 0.9 * fa);
    ctx.beginPath(); ctx.arc(0, 0, size * 0.17 * grow, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  /* 상태이상 — 봉쇄(빙결) · 둔화 · 화상 */
  if (!m.dead) {
    if (m.stunT > 0) {
      const cx = m.x, cy = m.y - size * 0.45;
      ctx.save();
      ctx.globalAlpha = 0.42 + 0.12 * Math.sin(time * 8);
      ctx.fillStyle = '#9fe4ff';
      ctx.beginPath(); ctx.ellipse(cx, cy, size * 0.42, size * 0.48, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.4; const px2 = cx + Math.cos(a) * size * 0.34, py2 = cy + Math.sin(a) * size * 0.38;
        ctx.beginPath(); ctx.moveTo(px2, py2 - 9); ctx.lineTo(px2 + 5, py2 + 3); ctx.lineTo(px2 - 5, py2 + 3); ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
    } else if (m.slowT > 0) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#8fd8ff';
      ctx.beginPath(); ctx.ellipse(m.x, m.y - size * 0.45, size * 0.4, size * 0.46, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (m.burnT > 0) {
      ctx.save();
      for (let i = 0; i < 2; i++) {
        const ph = ((time * 2.2 + i * 0.5 + m.seed) % 1);
        ctx.globalAlpha = (1 - ph) * 0.85;
        ctx.fillStyle = i ? '#ffd166' : '#ff8a3d';
        ctx.beginPath(); ctx.arc(m.x + Math.sin(time * 6 + i * 2 + m.seed) * size * 0.25, m.y - size * 0.55 - ph * size * 0.5, 4 - ph * 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* 체력 바 */
  if (!m.dead && (m.hp < m.maxHp || m.isBoss)) {
    const bw = m.isBoss ? 68 : 34, bh = m.isBoss ? 7 : 5;
    const bx = m.x - bw / 2, by = m.y - size - (m.isBoss ? 20 : 12);
    ctx.fillStyle = 'rgba(24,14,8,.72)';
    rr(ctx, bx - 1, by - 1, bw + 2, bh + 2, 3.5); ctx.fill();
    const pct2 = clamp(m.hp / m.maxHp, 0, 1);
    const gr = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (m.isBoss) { gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(1, '#d8361e'); }
    else { gr.addColorStop(0, '#ffd166'); gr.addColorStop(1, '#f0703c'); }
    ctx.fillStyle = gr;
    rr(ctx, bx, by, Math.max(2, bw * pct2), bh, 2.5); ctx.fill();
    if (m.isBoss) {
      ctx.font = '11px "Jua", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,16,8,.9)'; ctx.strokeText(`👑 ${m.name}`, m.x, by - 4);
      ctx.fillStyle = '#ffe6a8'; ctx.fillText(`👑 ${m.name}`, m.x, by - 4);
    }
  }
  /* 공격 예고 표시 */
  if (!m.dead && m.windup > 0) {
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#ffdf6a'; ctx.strokeStyle = '#8a3a12'; ctx.lineWidth = 2;
    ctx.font = '700 20px "Jua", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const yy = m.y - size - 22 + Math.sin(time * 24) * 1.5;
    ctx.strokeText('!', m.x, yy); ctx.fillText('!', m.x, yy);
    ctx.restore();
  }
}

function drawPlayer(ctx, P, time) {
  const img = getImg(charImg(state.char));
  const cs = fieldCharScale(state.char);     // v18: 필드 전용 체급 — 일반 1.00 / 전설 1.20 / 초월 1.35
  const tier = S.charTier || 'normal';       // v14: chars.js tier — normal | legend | transcendent
  const isLegend = tier === 'legend';
  const isMyth = tier === 'transcendent';
  const isHigh = isLegend || isMyth;
  const size = 104 * cs;                     // v18: 104×1.00=104px · 104×1.20=124.8px · 104×1.35=140.4px
  /* v18: 초월 신수 기본 공격 5컷 키프레임 — 준비(1) · 가속(2) · 정점 휘두르기(3) · 팔로우스루(4) · 마무리(5)
     v19: 전설 신수 3종도 같은 5컷 키프레임을 쓴다(속성 궤적은 legSlash FX가 담당) */
  const mythAtk = isMyth && !!(P.attack && P.attack.myth && !P.attack.spin && !P.attack.cast);
  const legAtk = isLegend && !!(P.attack && P.attack.leg && !P.attack.spin && !P.attack.cast && LEGEND_ATK[state.char]);
  const frameAtk = mythAtk || legAtk;
  const atkP = frameAtk ? clamp(P.attack.t / P.attack.dur, 0, 1) : 0;
  const mythCut = !frameAtk ? -1 : (mythAtk ? mythCutOf(atkP) : legCutOf(atkP));
  const mythFrameUrl = mythCut >= 0 ? (atkFrames[state.char] || [])[mythCut] : null;
  const mythFrameImg = mythFrameUrl ? getImg(mythFrameUrl) : null;
  const useMythFrame = !!(mythFrameImg && mythFrameImg.complete && mythFrameImg.naturalWidth);
  const moving = Math.hypot(P.vx, P.vy) > 18 && P.dashT <= 0 && P.downT <= 0;
  const speedK = clamp(Math.hypot(P.vx, P.vy) / 152, 0.55, 1.6);

  /* ---- 2.5D 모션 파라미터
     일반~영웅: 숨쉬기 · 통통 튀는 바운스 · 좌우 뒤뚱거림 · 스쿼시/스트레치 (기존 그대로)
     전설: 느리고 매끄러운 부유 + 이동 방향 전진 기울기(약 0.05rad) — 통통 튐·뒤뚱거림 없음
     초월: 지면에서 더 높이 뜨는 신성한 부유 + 잔상·오라 — 통통 튐·뒤뚱거림 없음 ---- */
  let bob = 0, tilt = 0, sx = 1, sy = 1;
  let shRx = 29 * cs, shRy = 10 * cs, shAlpha = 0.26;
  if (P.downT > 0) {
    bob = 6; tilt = 0.38 * (P.flip ? -1 : 1); sx = 1.06; sy = 0.84; shRx = 33 * cs; shRy = 11 * cs;
  } else if (isHigh) {
    if (isLegend) {
      const ph = time * (moving ? 1.9 : 1.25) + 0.6;
      bob = -5 + Math.sin(ph) * 2.2;             // 작은 진폭의 부드러운 상하 부유
      tilt = P.lean || 0;                         // 이동 방향으로만 아주 살짝 전진 기울기
      shRx = (29 + Math.sin(ph * 0.5) * 1.2) * cs;
      shRy = (10 + Math.sin(ph * 0.5) * 0.4) * cs;
      shAlpha = 0.25;
    } else {
      const ph = time * (moving ? 1.7 : 1.05) + 1.1;
      bob = -19 + Math.sin(ph) * 3.4;            // 지면에서 한 단계 더 높이 떠 있는 신성한 부유
      tilt = P.lean || 0;
      shRx = (26 + Math.sin(ph * 0.5) * 1.6) * cs;
      shRy = (9 + Math.sin(ph * 0.5) * 0.5) * cs;
      shAlpha = 0.2;
    }
  } else if (moving) {
    const w = P.stepT * 11;
    const bounce = Math.abs(Math.sin(w));          // 0(땅) → 1(공중)
    const land = 1 - bounce;
    bob = -bounce * 5.8 * speedK;                   // 통통 튀는 바운스
    tilt = Math.sin(w) * 0.11 * speedK;             // 좌우 뒤뚱거리는 기울기
    sx = 1 + land * 0.075 - 0.03;                   // 착지 순간 눌리는 스쿼시
    sy = 1 - land * 0.06 + 0.04;                    // 공중에서 늘어나는 스트레치
    shRx = (29 - bounce * 6.5 * speedK) * cs;       // 그림자 신축
    shRy = (10 - bounce * 2.2 * speedK) * cs;
    shAlpha = 0.26 - bounce * 0.05;
  } else {
    const br = Math.sin(time * 2.3);                // 부드러운 숨쉬기
    bob = br * 1.5;
    sx = 1 - br * 0.022;
    sy = 1 + br * 0.032;
    tilt = Math.sin(time * 1.15) * 0.012;
    shRx = (29 + br * 1.9) * cs;                    // 그림자 호흡
    shRy = (10 + br * 0.6) * cs;
    shAlpha = 0.25 + br * 0.035;
  }

  /* ---- 기본 공격 / 스킬 사용 시 바라보는 방향으로 살짝 돌진 + 기울어진 반동 (전설·초월은 절제) ---- */
  let lungeX = 0, lungeY = 0, actTilt = 0, actSx = 1, actSy = 1, actRise = 0;
  const reactK = isHigh ? 0.3 : 1;
  if (P.attack) {
    const p = clamp(P.attack.t / P.attack.dur, 0, 1);
    const thrust = Math.sin(p * Math.PI);
    if (!P.attack.spin) {
      const d = P.attack.dir;
      if (false) {
        // 전설·초월: 뒤로 젖혔다가(준비) 날개를 펼치듯 앞으로 쏘는 위엄 있는 공격
        const wind = p < 0.35 ? Math.sin((p / 0.35) * Math.PI * 0.5) : 0;
        const strike = p < 0.35 ? 0 : Math.sin(((p - 0.35) / 0.65) * Math.PI);
        const amp = isMyth ? 30 : 22;
        lungeX = Math.cos(d) * (strike * amp - wind * amp * 0.45);
        lungeY = Math.sin(d) * (strike * amp * 0.55 - wind * amp * 0.25);
        actRise = -(wind * (isMyth ? 14 : 9) + strike * (isMyth ? 8 : 5));
        actTilt = (strike * 0.34 - wind * 0.2) * (Math.cos(d) >= 0 ? 1 : -1);
        actSx = 1 + strike * 0.1 - wind * 0.04;
        actSy = 1 + wind * 0.12 - strike * 0.03;
      } else {
        lungeX = Math.cos(d) * thrust * (P.attack.lunge ? 5 : 17);
        lungeY = Math.sin(d) * thrust * (P.attack.lunge ? 3 : 9);
        actTilt = thrust * 0.22 * (Math.cos(d) >= 0 ? 1 : -1);
        actSx = 1 - thrust * 0.055;
        actSy = 1 + thrust * 0.085;
      }
    } else {
      actSx = 1 + thrust * 0.06 * reactK;
      actSy = 1 - thrust * 0.04 * reactK;
      tilt += Math.sin(p * Math.PI * 2) * 0.12 * reactK;
    }
  } else if (P.skillPose) {
    const p = clamp(P.skillPose.t / P.skillPose.dur, 0, 1);
    const thrust = Math.sin(p * Math.PI);
    const d = P.skillPose.dir;
    if (false) {
      // 전설·초월 스킬: 천천히 떠올랐다가 앞으로 방출
      const rise = Math.sin(Math.min(p * 1.4, 1) * Math.PI * 0.5);
      actRise = -rise * (isMyth ? 26 : 16) * (p > 0.75 ? (1 - p) / 0.25 : 1);
      lungeX = Math.cos(d) * thrust * (isMyth ? 18 : 13);
      lungeY = Math.sin(d) * thrust * (isMyth ? 10 : 7);
      actTilt = thrust * 0.26 * (Math.cos(d) >= 0 ? 1 : -1);
      actSx = 1 + thrust * 0.09;
      actSy = 1 + thrust * 0.13;
    } else {
      lungeX = Math.cos(d) * thrust * 8;
      lungeY = Math.sin(d) * thrust * 4;
      actTilt = thrust * 0.14 * (Math.cos(d) >= 0 ? 1 : -1);
      actSx = 1 - thrust * 0.04;
      actSy = 1 + thrust * 0.07;
    }
  }
  if (isHigh && (P.attack || P.skillPose)) {
    if (legAtk) {
      /* v19: 전설 기본 공격 5컷 포즈 — 키프레임 그림이 동작을 담당하므로 초월(1.0)의 65% 정도의 절제된 전진·기울기만 보탠다 */
      const d = P.attack.dir, sgn = Math.cos(d) >= 0 ? 1 : -1, K = 0.65;
      if (mythCut === 0) {
        const w = Math.sin((atkP / LEG_CUT1) * Math.PI * 0.5);
        lungeX = -Math.cos(d) * 7 * w * K; lungeY = -Math.sin(d) * 4 * w * K;
        actTilt = -0.06 * sgn * w * K; actSx = 1 - 0.02 * w * K; actSy = 1 + 0.028 * w * K;
      } else if (mythCut === 1) {
        const s = (atkP - LEG_CUT1) / (LEG_CUT2 - LEG_CUT1);
        lungeX = Math.cos(d) * (-9 + 15 * s * s) * K; lungeY = Math.sin(d) * (-5 + 9 * s * s) * K;
        actTilt = sgn * (-0.075 + 0.13 * s) * K; actSx = 1 - 0.025 * (1 - s) * K; actSy = 1 + 0.035 * (1 - s) * K;
      } else if (mythCut === 2) {
        const s = (atkP - LEG_CUT2) / (LEG_CUT3 - LEG_CUT2);
        const strike = Math.sin(s * Math.PI);
        const punch = Math.exp(-Math.pow((s - 0.5) / 0.20, 2));
        lungeX = Math.cos(d) * (6 + 10 * strike + 7 * punch) * K; lungeY = Math.sin(d) * (4 + 5 * strike + 3.5 * punch) * K;
        actTilt = sgn * (0.055 + 0.03 * strike + 0.04 * punch) * K;
        actSx = 1 + 0.03 * punch * K - 0.02 * strike * K; actSy = 1 - 0.02 * punch * K + 0.015 * strike * K;
      } else if (mythCut === 3) {
        const s = (atkP - LEG_CUT3) / (LEG_CUT4 - LEG_CUT3);
        lungeX = Math.cos(d) * (6 - 4 * s) * K; lungeY = Math.sin(d) * (4 - 2.5 * s) * K;
        actTilt = sgn * (0.055 * (1 - s) - 0.02 * Math.sin(s * Math.PI)) * K;
        actSx = 1 - 0.018 * s * K; actSy = 1 + 0.018 * s * K;
      } else {
        const r = (atkP - LEG_CUT4) / (1 - LEG_CUT4);
        const settle = Math.pow(1 - r, 1.6);
        lungeX = Math.cos(d) * 2 * settle * K; lungeY = Math.sin(d) * 1.5 * settle * K;
        actTilt = -0.03 * sgn * Math.sin(r * Math.PI) * (1 - r) * K;
        actSx = 1 - 0.018 * settle * K; actSy = 1 + 0.018 * settle * K;
      }
    } else if (!mythAtk) {
      // 전설·초월: 몸을 까딱이지 않고 제자리에서 빛나며 살짝 커지는 방식
      const pp = P.attack ? clamp(P.attack.t / P.attack.dur, 0, 1) : clamp(P.skillPose.t / P.skillPose.dur, 0, 1);
      const pulse = Math.sin(pp * Math.PI);
      lungeX = 0; lungeY = 0; actRise = 0; actTilt = 0; actSx = 1; actSy = 1;
    } else {
      /* v18: 초월 기본 공격 5컷 포즈 — 컷1 살짝 뒤로 젖힘 / 컷2 가속(상체 회전 시작) / 컷3 정점 전진 lunge / 컷4 팔로우스루 / 컷5 잔심 */
      const d = P.attack.dir, sgn = Math.cos(d) >= 0 ? 1 : -1;
      if (mythCut === 0) {
        const w = Math.sin((atkP / MYTH_CUT1) * Math.PI * 0.5);
        lungeX = -Math.cos(d) * 9 * w; lungeY = -Math.sin(d) * 5 * w;
        actRise = -3 * w;
        actTilt = -0.075 * sgn * w;
        actSx = 1 - 0.025 * w; actSy = 1 + 0.035 * w;
      } else if (mythCut === 1) {
        /* 컷2(가속) — 컷1의 젖힘(−9)에서 앞으로 가속하며 상체가 돌기 시작한다 */
        const s = (atkP - MYTH_CUT1) / (MYTH_CUT2 - MYTH_CUT1);
        lungeX = Math.cos(d) * (-9 + 15 * s * s); lungeY = Math.sin(d) * (-5 + 9 * s * s);
        actRise = -3 * (1 - s);
        actTilt = sgn * (-0.075 + 0.13 * s);
        actSx = 1 - 0.025 * (1 - s); actSy = 1 + 0.035 * (1 - s);
      } else if (mythCut === 2) {
        /* 컷3(정점 휘두르기) — 타격 프레임(0.48)에 맞춰 가장 크게 앞으로; 양 끝은 컷2·컷4와 값이 이어진다 */
        const s = (atkP - MYTH_CUT2) / (MYTH_CUT3 - MYTH_CUT2);
        const strike = Math.sin(s * Math.PI);
        const punch = Math.exp(-Math.pow((s - 0.5) / 0.20, 2)); /* 타격 프레임에 살짝 더 앞으로 */
        lungeX = Math.cos(d) * (6 + 10 * strike + 7 * punch);
        lungeY = Math.sin(d) * (4 + 5 * strike + 3.5 * punch);
        actTilt = sgn * (0.055 + 0.03 * strike + 0.04 * punch);
        actSx = 1 + 0.03 * punch - 0.02 * strike; actSy = 1 - 0.02 * punch + 0.015 * strike;
      } else if (mythCut === 3) {
        /* 컷4(팔로우스루) — 회전 관성으로 앞으로 쏠림이 천천히 풀리고 살짝 반동(기울기 −) */
        const s = (atkP - MYTH_CUT3) / (MYTH_CUT4 - MYTH_CUT3);
        lungeX = Math.cos(d) * (6 - 4 * s); lungeY = Math.sin(d) * (4 - 2.5 * s);
        actTilt = sgn * (0.055 * (1 - s) - 0.02 * Math.sin(s * Math.PI));
        actSx = 1 - 0.018 * s; actSy = 1 + 0.018 * s;
      } else {
        /* 컷5(마무리) — 잔심으로 제자리 회복 */
        const r = (atkP - MYTH_CUT4) / (1 - MYTH_CUT4);
        const settle = Math.pow(1 - r, 1.6);
        lungeX = Math.cos(d) * 2 * settle; lungeY = Math.sin(d) * 1.5 * settle;
        actTilt = -0.03 * sgn * Math.sin(r * Math.PI) * (1 - r);
        actSx = 1 - 0.018 * settle; actSy = 1 + 0.018 * settle;
      }
    }
  }
  const px = P.x + lungeX, py = P.y + lungeY + actRise;
  const auraCol = CHAR_AURA[state.char] || ['#ffe27a', '#fff2c0'];

  /* 초월 — 잔상(afterimage): 본체보다 먼저 뒤쪽에 그린다 */
  if (isMyth && img && img.complete && img.naturalWidth) {
    if (!S.spr.ghost) buildGhostSprite(img);
    const ghost = S.spr.ghost;
    for (const gh of P.ghosts) {
      const a = clamp(1 - gh.age / 0.34, 0, 1);
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = a * 0.34;
      ctx.translate(gh.x, gh.y + bob);
      ctx.scale(gh.flip ? -1 : 1, 1);
      if (ghost) ctx.drawImage(ghost, -size / 2, -size + 4, size, size);
      else ctx.drawImage(img, -size / 2, -size + 4, size, size);
      ctx.restore();
    }
  }

  if (isHigh) {
    if (!mythAtk) {
      const haloCol = isMyth ? '#ffb13d' : '#c9a8ff';
      ctx.save();
      ctx.translate(px, py - size * 0.72 + bob); ctx.rotate(Math.sin(time * .7) * .05);
      ctx.shadowColor = haloCol; ctx.shadowBlur = isMyth ? 28 : 18;
      ctx.strokeStyle = hexA(haloCol, .92); ctx.lineWidth = isMyth ? 5 : 3.5;
      ctx.beginPath(); ctx.ellipse(0, 0, size * .30, size * .13, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,244,190,.85)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + time * .25; const r1 = size * .31, r2 = r1 + (i % 2 ? 8 : 15); ctx.beginPath(); ctx.moveTo(Math.cos(a)*r1, Math.sin(a)*r1*.43); ctx.lineTo(Math.cos(a)*r2, Math.sin(a)*r2*.43); ctx.stroke(); }
      ctx.restore();
      // 붉은 균열 마법진 (v26: 녹테론·테오메카는 은·보라 / 은·청록 팔레트로 통일, 성운 창세룡·전설은 기존 그대로)
      const ICA = isMyth ? (MYTH_IDLE_AURA[state.char] ? MYTH_IDLE_AURA[state.char].circle : null) : null;
      ctx.save(); ctx.translate(px, P.y + 3); ctx.scale(1, .34);
      const mc = ICA ? ICA.outer : isMyth ? '#ff2638' : '#9d6bff'; const pulse = 1 + Math.sin(time * 4.2) * .035;
      ctx.shadowColor = ICA ? ICA.glow : mc; ctx.shadowBlur = 18; ctx.strokeStyle = hexA(mc, .82); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, size * .48 * pulse, 0, Math.PI*2); ctx.stroke();
      ctx.strokeStyle = ICA ? hexA(ICA.inner, .9) : hexA(mc, .82);
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, size * .38 * pulse, 0, Math.PI*2); ctx.stroke();
      ctx.strokeStyle = hexA(mc, .82);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + time * .18; ctx.beginPath(); ctx.moveTo(Math.cos(a)*size*.12, Math.sin(a)*size*.12); ctx.lineTo(Math.cos(a+.22)*size*.30, Math.sin(a+.22)*size*.30); ctx.lineTo(Math.cos(a)*size*.46, Math.sin(a)*size*.46); ctx.stroke(); }
      ctx.restore();
    } else {
      /* v18: 초월 기본 공격 — 캐릭터 위쪽 노란 타원 후광은 숨기고, 발밑에 붉은·황금 8각 별 마법진이 점화·확산 */
      const ig = Math.min(1, atkP / MYTH_CUT1);
      const pop = atkP >= MYTH_CUT2 ? Math.exp(-Math.pow((atkP - MYTH_HIT_P) / 0.10, 2)) : 0;
      const env = atkP < MYTH_CUT2 ? 0.92 * ig + (atkP >= MYTH_CUT1 ? 0.08 * ((atkP - MYTH_CUT1) / (MYTH_CUT2 - MYTH_CUT1)) : 0)
        : atkP < MYTH_CUT3 ? 1 : Math.max(0.22, 1 - ((atkP - MYTH_CUT3) / (1 - MYTH_CUT3)) * 0.78);
      const R = size * 0.50 * (0.58 + 0.42 * ig) * (1 + 0.17 * pop);
      const rot = time * 0.22 + (atkP < MYTH_CUT1 ? (atkP / MYTH_CUT1) * 0.25 : 0.25 + (atkP - MYTH_CUT1) * 1.1);
      /* v18: 마법진 반경은 size(필드 초월 1.35배 = 140.4px)를 따르고, 선 두께도 v16 기준 크기(214.7px) 대비 비율로 맞춘다 */
      drawMythMagicCircle(ctx, px, P.y + 2, R, time, env, rot, cs / (1.72 * 1.20), MYTH_ATK[state.char] ? MYTH_ATK[state.char].circle : null);
    }
  }
  /* 전설·초월 — 발밑 은은한(전설)/신성한(초월) 오라 링 (초월 기본 공격 중엔 8각 별 마법진이 대신한다) */
  if (isHigh && !mythAtk) drawPlayerAura(ctx, px, P.y, time, isMyth, cs, auraCol);

  /* 그림자 — 숨쉬기 · 이동 바운스에 맞춰 신축 */
  ctx.fillStyle = `rgba(20,32,14,${clamp(shAlpha, 0.1, 0.4)})`;
  ctx.beginPath(); ctx.ellipse(px, P.y + 2, shRx, shRy, 0, 0, Math.PI * 2); ctx.fill();
  if (isHigh) {
    /* 부유하는 전설·초월 — 넓고 부드러운 이중 그림자 */
    ctx.fillStyle = `rgba(20,32,14,${isMyth ? 0.10 : 0.09})`;
    ctx.beginPath(); ctx.ellipse(px, P.y + 2, shRx * 1.5, shRy * 1.45, 0, 0, Math.PI * 2); ctx.fill();
  }

  /* 버프 바닥 링 */
  if (P.shieldT > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    ctx.save();
    ctx.strokeStyle = `rgba(255,236,170,${0.55 + pulse * 0.3})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(P.x, P.y + 1, 34 * cs, 12.5 * cs, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (P.atkBbT > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,150,90,${0.45 + 0.2 * Math.sin(time * 9)})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(P.x, P.y + 1, (32 + Math.sin(time * 8) * 1.5) * cs, 11.5 * cs, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (P.hasteT > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(150,240,170,${0.35 + 0.2 * Math.sin(time * 10)})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(P.x, P.y - 2, (32 + Math.sin(time * 8) * 2) * cs, 12 * cs, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(px, py + bob);
  if (P.dashT > 0) ctx.rotate((P.dashDx < 0 ? -1 : 1) * (isHigh ? 0.12 : 0.26));
  else ctx.rotate(tilt + actTilt);
  const flip = P.flip ? -1 : 1;
  ctx.scale(flip * sx * actSx, sy * actSy);
  if (P.invuln > 0 && P.hurtT > 0 && Math.floor(time * 26) % 2 === 0) ctx.globalAlpha = 0.55;
  if (useMythFrame) {
    /* v18: 초월 기본 공격 5컷 키프레임 — 공통 캔버스 메타로 발밑 기준선·표시 높이를 기존 신수와 맞춘다 */
    const M = atkFrameMeta, k = size / M.figH;
    const FF = MYTH_FRAME_FIT[state.char];
    if (FF) {
      /* v25: 테오메카·녹테론 5컷은 프레임 안 캐릭터가 대기보다 작게 그려져 있어 — 발바닥(FF.feet)을 기존 발밑 기준선 위치에 고정한 채 FF.s배로 확대해 대기와 체급을 맞춘다 */
      const ks = k * FF.s;
      ctx.drawImage(mythFrameImg, -M.axisX * ks, 4 + (FF.feet - M.baseY) * k - FF.feet * ks, M.w * ks, M.h * ks);
    } else {
      ctx.drawImage(mythFrameImg, -M.axisX * k, 4 - M.baseY * k, M.w * k, M.h * k);
    }
  } else if (img && img.complete && img.naturalWidth) {
    if (isHigh) { ctx.shadowColor = isMyth ? 'rgba(255,48,48,.85)' : 'rgba(170,120,255,.8)'; ctx.shadowBlur = isMyth ? 24 : 16; }
    ctx.drawImage(img, -size / 2, -size + 4, size, size);
  } else {
    ctx.fillStyle = '#7fbf5a';
    ctx.beginPath(); ctx.arc(0, -size * 0.42, size * 0.34, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  /* v16: 컷1(준비) — 검날 점화 (검날을 따라 기운이 모여든다) — v25: 캐릭터별 궤적 팔레트 색 */
  if (mythAtk && mythCut === 0) {
    const w = clamp(atkP / MYTH_CUT1, 0, 1);
    const env = Math.pow(w, 1.1);
    const flick = 0.82 + 0.18 * Math.sin(time * 34);
    const flipK = P.flip ? -1 : 1;
    const gx = px + flipK * size * 0.02, gy = py + bob - size * 0.76;
    const MP = MYTH_ATK[state.char] || null;
    const ig = MP ? MP.ign : null;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = size * (0.20 + 0.20 * env);
    const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    rg.addColorStop(0, ig ? rgba(ig[0], 0.85 * env * flick) : `rgba(255,238,196,${0.85 * env * flick})`);
    rg.addColorStop(0.28, ig ? rgba(ig[1], 0.66 * env * flick) : `rgba(255,92,52,${0.66 * env * flick})`);
    rg.addColorStop(0.65, ig ? rgba(ig[2], 0.38 * env) : `rgba(212,22,38,${0.38 * env})`);
    rg.addColorStop(1, ig ? rgba(ig[3], 0) : 'rgba(150,0,20,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
    /* 검날(손잡이 → 검끝)을 따라 번지는 불길 */
    const ax = px + flipK * size * (-0.22), ay = py + bob - size * 0.62;
    const bx = px + flipK * size * 0.13, by = py + bob - size * 0.96;
    ctx.lineCap = 'round';
    const igL = MP ? MP.ignLines : ['#ff2a2e', '#ff7a3c', '#fff2c4'];
    for (const [lw, col, al] of [[size * 0.075, igL[0], 0.24], [size * 0.034, igL[1], 0.5], [size * 0.012, igL[2], 0.85]]) {
      ctx.strokeStyle = hexA(col, al * env * flick); ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
    /* 점화 스파크 — 검날 위로 떠오르는 4각 별가루 */
    const igS = MP ? MP.ignSparks : ['#fff2c4', '#ff6a3a'];
    for (let i = 0; i < 6; i++) {
      const ph = ((time * 2.7 + i * 0.19) % 1);
      const sx0 = ax + (bx - ax) * (0.15 + 0.16 * i) + Math.sin(time * 9 + i * 2) * 3;
      const sy0 = ay + (by - ay) * (0.15 + 0.16 * i) - ph * size * 0.16;
      ctx.globalAlpha = clamp((1 - ph) * env * 0.95, 0, 1);
      ctx.fillStyle = i % 2 ? igS[0] : igS[1];
      star4(ctx, sx0, sy0, 3.6 - ph * 1.5, time * 3 + i);
    }
    ctx.restore();
  }

  /* 보호막 돔 — 방어 버프 지속 중 */
  if (P.shieldT > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.save();
    ctx.translate(px, py - 40 * cs + bob);
    const domeR = 62 * cs;
    const rg = ctx.createRadialGradient(0, 0, 10 * cs, 0, 0, domeR);
    rg.addColorStop(0, 'rgba(255,242,190,0)');
    rg.addColorStop(0.72, `rgba(255,236,170,${0.10 + pulse * 0.06})`);
    rg.addColorStop(1, `rgba(255,226,140,${0.34 + pulse * 0.12})`);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, domeR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,244,200,${0.55 + pulse * 0.25})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, domeR * 0.97, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  /* 공격 버프 — 피어오르는 불티 */
  if (P.atkBbT > 0) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ph = ((time * 1.4 + i / 3) % 1);
      const fx2 = px + Math.sin(time * 3 + i * 2.1) * 20 * cs, fy2 = py - 14 * cs - ph * 70 * cs;
      ctx.globalAlpha = (1 - ph) * 0.8;
      ctx.fillStyle = '#ffb15c';
      ctx.beginPath(); ctx.arc(fx2, fy2, 2.6 - ph * 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  if (mythAtk || legAtk || (isMyth && P.attack && (P.attack.cast || P.attack.swing || P.attack.lunge))) {
    /* v18: 초월 기본 공격은 5컷 키프레임 + mythSlash 궤적 FX가 담당
       v19: 전설 기본 공격(천둥 백호·황금 불사조·수정 용)은 5컷 키프레임 + legSlash 속성 궤적 FX가 담당 — 기존 검 스윙 이펙트는 그리지 않는다
       v22(안 A): 초월 캐릭터의 스킬 시전(cast/swing/lunge)은 옛날 긴 검·거대 붉은 호를 그리지 않는다 — 스킬 자체 이펙트만 */
  } else if (P.attack && !P.attack.spin) {
    const A = P.attack;
    const ac = A.color || '#96dcff';
    const p = clamp(A.t / A.dur, 0, 1);
    const ease = 1 - Math.pow(1 - p, 1.8);
    const arcHalf = isHigh ? 1.48 : 1.15;
    const ang = A.dir - arcHalf + arcHalf * 2 * ease;
    const hx = px + Math.cos(ang) * 20 * cs, hy = py - 30 * cs + Math.sin(ang) * 12 * cs;
    /* v18: 전설 신수 기본 공격 궤적 — 캐릭터 크기(size = 104×1.20 = 124.8px)에 비례하도록 축소.
       검 0.52×size=64.9px · 호 반경 0.67~0.755×size=83.6~94.2px · 두께 0.30×size=37.4px. 판정(doAttackHit R=96)은 기존 그대로. */
    const swLen = isLegend ? size * 0.52 : (isHigh ? 132 : 50) * cs;
    if (isHigh) {
      for (let gi = 1; gi <= 4; gi++) {
        const ga = ang - gi * 0.22;
        ctx.save(); ctx.globalAlpha = 0.28 - gi * 0.05;
        ctx.shadowColor = hexA(isMyth ? '#ff7a5c' : '#c9a8ff', 0.9); ctx.shadowBlur = isLegend ? 10 : 16;
        drawSword(ctx, px + Math.cos(ga) * 20 * cs, py - 30 * cs + Math.sin(ga) * 12 * cs, ga, swLen, isMyth ? '#ff2438' : '#c9a8ff');
        ctx.restore();
      }
    }
    ctx.save();
    ctx.shadowColor = hexA(ac, 0.9); ctx.shadowBlur = 10;
    drawSword(ctx, hx, hy, ang, swLen, isHigh ? (isMyth ? '#ff2438' : '#c9a8ff') : ac);
    ctx.restore();
    if (p < 0.96) {
      const sweep = isHigh ? 2.05 : 1.15;
      const a0 = Math.max(A.dir - arcHalf, ang - sweep);
      const alpha = Math.sin(Math.min(1, p * 1.12) * Math.PI) * .35 + (1 - p) * .65;
      const mainCol = isMyth ? '#ff1028' : isLegend ? '#a855ff' : ac;
      ctx.save();
      ctx.translate(px, py - 30 * cs); ctx.scale(1, .88); ctx.lineCap = 'round';
      /* 전설: [호 반경, 두께, 색, 투명도, 글로우] 를 캐릭터 크기(size) 배수로 (v17) */
      const legendLayers = [
        [0.72, 0.30, mainCol, .34, 32], [0.69, 0.20, mainCol, .72, 26],
        [0.675, 0.12, '#ff4658', .92, 18], [0.67, 0.06, '#ffffff', .98, 14], [0.755, 0.026, '#ffb13d', .72, 12],
      ];
      const highLayers = [
        [196, 82, mainCol, .34, 42], [188, 58, mainCol, .72, 34],
        [184, 34, '#ff4658', .92, 24], [182, 17, '#ffffff', .98, 18], [205, 7, '#ffb13d', .72, 16],
      ];
      const layers = isLegend ? legendLayers : isHigh ? highLayers : [[70,25,ac,.52,18],[75,9.5,'#ffffff',.95,0]];
      for (const [rad, wid, col, al, blur] of layers) {
        ctx.strokeStyle = hexA(col, al * alpha);
        ctx.lineWidth = isLegend ? wid * (1 - p * .18) : wid * (1 - p * .18) * (0.75 + 0.25 * cs);
        ctx.shadowColor = hexA(mainCol, .98); ctx.shadowBlur = isLegend ? Math.round(blur * 0.7) : blur;
        ctx.beginPath(); ctx.arc(0, 0, isLegend ? rad * size : rad * cs, a0, ang + .10); ctx.stroke();
      }
      if (isHigh) {
        ctx.shadowBlur = 18; ctx.shadowColor = mainCol;
        const shK = isLegend ? (size * 0.10) / 26 : 1;
        for (let i = 0; i < 16; i++) {
          const aa = a0 + (ang - a0) * (i / 15);
          const rr2 = isLegend ? (0.68 + ((i * 37) % 34) / 34 * 0.09) * size : (188 + ((i * 37) % 34)) * cs;
          const x = Math.cos(aa) * rr2, y = Math.sin(aa) * rr2;
          ctx.save(); ctx.translate(x, y); ctx.rotate(aa + .8); ctx.globalAlpha = alpha * (.45 + (i % 4) * .14);
          ctx.fillStyle = i % 3 ? mainCol : '#ffd166';
          ctx.beginPath(); ctx.moveTo(0,-13 * shK); ctx.lineTo(4 * shK, 5 * shK); ctx.lineTo(0, 11 * shK); ctx.lineTo(-4 * shK, 5 * shK); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      }
      ctx.restore();
    }
  } else if (P.attack && P.attack.spin) {
    const ac = P.attack.color || '#96dcff';
    const p = clamp(P.attack.t / P.attack.dur, 0, 1);
    ctx.save();
    ctx.translate(px, py - 24 * cs);
    for (let i = 0; i < 3; i++) {
      const a = p * Math.PI * 4 + i * 2.1;
      ctx.strokeStyle = hexA(tint(ac, 0.6), 0.7 * (1 - p)); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, (52 + i * 16) * cs, a, a + 1.7); ctx.stroke();
    }
    ctx.restore();
    drawSword(ctx, px + Math.cos(p * 16) * 34 * cs, py - 14 * cs + Math.sin(p * 16) * 12 * cs, p * 16, 48 * cs, ac);
  } else if (P.dashT > 0) {
    drawSword(ctx, P.x - P.dashDx * 12 * cs + 10 * cs, P.y - 28 * cs + 6, P.facing, 40 * cs, '#96dcff');
  }
}

function drawSword(ctx, px, py, ang, len, glow = null) {
  ctx.save();
  ctx.translate(px, py); ctx.rotate(ang);
  ctx.lineCap = 'round';
  /* 손잡이 */
  ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(5, 0); ctx.stroke();
  /* 폼멜 */
  ctx.fillStyle = '#ffd76a'; ctx.strokeStyle = '#8a5a18'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(-13, 0, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  /* 검신 — 스킬 속성 색 글로우 */
  const bw = 7;
  const g = ctx.createLinearGradient(0, -bw, 0, bw);
  if (glow && glow !== '#96dcff') {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, tint(glow, 0.45)); g.addColorStop(1, tint(glow, -0.3));
  } else {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#d4e6ff'); g.addColorStop(1, '#92abdc');
  }
  ctx.fillStyle = g; ctx.strokeStyle = '#3d4a6b'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(7, -bw); ctx.lineTo(len - 11, -bw); ctx.lineTo(len, 0); ctx.lineTo(len - 11, bw); ctx.lineTo(7, bw); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(10, -1); ctx.lineTo(len - 13, -1); ctx.stroke();
  /* 가드 */
  const gg = ctx.createLinearGradient(0, -13, 0, 13);
  gg.addColorStop(0, '#ffe9a0'); gg.addColorStop(1, '#c98a2e');
  ctx.fillStyle = gg; ctx.strokeStyle = '#7a4a16'; ctx.lineWidth = 1.5;
  rr(ctx, 2, -13, 7, 26, 3); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/* ============================================================
   v16: 초월 신수(성운 창세룡) 기본 공격 — 발밑 붉은·황금 8각 별 마법진 · 대형 초승달 검 궤적
   ============================================================ */
function drawMythMagicCircle(ctx, x, y, R, time, env, rot, u = 1, pal = null) {
  env = clamp(env, 0, 1);
  if (env <= 0.01 || R <= 0) return;
  /* v25: pal = 캐릭터별 팔레트(MYTH_ATK[char].circle). null(성운 창세룡 등 미등록)이면 기존 붉은·금빛 그대로 */
  const B = pal ? pal.base : null;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.34);
  ctx.rotate(rot);

  /* 바닥 글로우 · 장판 — source-over로 깔아 어두운 바탕 위에 선이 빛난다 */
  const rg = ctx.createRadialGradient(0, 0, R * 0.08, 0, 0, R * 1.16);
  rg.addColorStop(0, B ? rgba(B[0], 0.60 * env) : `rgba(128,12,22,${0.60 * env})`);
  rg.addColorStop(0.55, B ? rgba(B[1], 0.66 * env) : `rgba(122,10,20,${0.66 * env})`);
  rg.addColorStop(0.82, B ? rgba(B[2], 0.56 * env) : `rgba(188,34,26,${0.56 * env})`);
  rg.addColorStop(0.94, B ? rgba(B[3], 0.30 * env) : `rgba(255,120,50,${0.30 * env})`);
  rg.addColorStop(1, B ? rgba(B[4], 0) : 'rgba(255,90,40,0)');
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.arc(0, 0, R * 1.16, 0, Math.PI * 2); ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  /* 선 — 비싼 shadowBlur 대신 넓고 옅은 선을 겹쳐 글로우를 만든다(소프트웨어 렌더에서도 빠름) */
  const glowK = 0.45 + 0.55 * env;
  const strokeGlow = (a, lw, pathFn, gk = glowK) => {
    const A = clamp(a, 0, 1);
    ctx.beginPath(); pathFn();
    ctx.strokeStyle = pal ? rgba(pal.glow1, 0.12 * A * gk) : `rgba(255,120,40,${0.12 * A * gk})`; ctx.lineWidth = lw * 4.2 * u; ctx.stroke();
    ctx.strokeStyle = pal ? rgba(pal.glow2, 0.25 * A * gk) : `rgba(255,150,50,${0.25 * A * gk})`; ctx.lineWidth = lw * 2.2 * u; ctx.stroke();
    ctx.strokeStyle = pal ? rgba(pal.line, A) : `rgba(255,214,118,${A})`; ctx.lineWidth = lw * u; ctx.stroke();
  };

  /* 황금 링 */
  strokeGlow(0.96 * env, 5.2, () => ctx.arc(0, 0, R * 0.98, 0, Math.PI * 2), 1.05);
  strokeGlow(0.85 * env, 2.0, () => ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2));
  strokeGlow(0.70 * env, 1.6, () => ctx.arc(0, 0, R * 0.66, 0, Math.PI * 2));
  strokeGlow(0.82 * env, 1.8, () => ctx.arc(0, 0, R * 0.30, 0, Math.PI * 2));

  /* 8각 별 — 정사각형 2개(0°·45°) + 반전 8각 내별 */
  const square = (rad, off, a, lw) => {
    ctx.save(); ctx.rotate(off);
    strokeGlow(a, lw, () => {
      for (let i = 0; i < 4; i++) {
        const an = i * Math.PI / 2;
        const px2 = Math.cos(an) * rad, py2 = Math.sin(an) * rad;
        if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
      }
      ctx.closePath();
    });
    ctx.restore();
  };
  square(R * 0.72, 0, 0.92 * env, 2.4);
  square(R * 0.72, Math.PI / 4, 0.92 * env, 2.4);
  square(R * 0.44, Math.PI / 8, 0.72 * env, 1.5);
  square(R * 0.44, Math.PI / 8 + Math.PI / 4, 0.72 * env, 1.5);

  /* 별 꼭짓점 다이아몬드 (겉에 옅은 글로우 판 + 속에 진한 판) */
  for (let pass = 0; pass < 2; pass++) {
    const k = pass === 0 ? 1.75 : 1;
    ctx.fillStyle = pass === 0 ? (pal ? rgba(pal.diaGlow, 0.28 * env) : `rgba(255,150,50,${0.28 * env})`) : (pal ? rgba(pal.diaFill, 0.96 * env) : `rgba(255,216,124,${0.96 * env})`);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const px2 = Math.cos(a) * R * 0.72, py2 = Math.sin(a) * R * 0.72;
      const cs = Math.cos(a + Math.PI / 4) * R * 0.05 * k, sn = Math.sin(a + Math.PI / 4) * R * 0.05 * k;
      ctx.moveTo(px2 + cs, py2 + sn); ctx.lineTo(px2 - sn, py2 + cs); ctx.lineTo(px2 - cs, py2 - sn); ctx.lineTo(px2 + sn, py2 - cs); ctx.closePath();
    }
    ctx.fill();
  }

  /* 바깥 링 룬 눈금 — 한 패스에 모아서 3번 스트로크 */
  strokeGlow(0.80 * env, 1.7, () => {
    for (let i = 0; i < 32; i++) {
      const a = i / 32 * Math.PI * 2;
      const long = i % 4 === 0;
      const r1 = R * 0.86, r2 = R * (long ? 0.945 : 0.912);
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    }
  }, 0.7);

  /* 링 위 작은 다이아몬드 점 */
  ctx.fillStyle = pal ? rgba(pal.dot, 0.92 * env) : `rgba(255,240,190,${0.92 * env})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    const px2 = Math.cos(a) * R * 0.90, py2 = Math.sin(a) * R * 0.90;
    const cs = Math.cos(a) * R * 0.026, sn = Math.sin(a) * R * 0.026;
    ctx.moveTo(px2 + cs, py2 + sn); ctx.lineTo(px2 - sn, py2 + cs); ctx.lineTo(px2 - cs, py2 - sn); ctx.lineTo(px2 + sn, py2 - cs); ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

/* 대형 초승달 검 궤적 — 스윕(컷2 가속 → 컷3 정점) 후 컷4에서 확산하며 잔상 여운으로 얇게 페이드아웃.
   v25: f.el(캐릭터 id)이 MYTH_ATK에 있으면 그 팔레트(녹테론=은색 코어+보라 / 테오메카=은색)로,
   없으면(성운 창세룡 등 미등록) 기존 v18 붉은·금빛 그대로. */
function drawMythSlash(ctx, f) {
  const sz = f.r || 140.4;
  const P = MYTH_ATK[f.el] || null;   /* v25: 캐릭터별 궤적 팔레트 */
  /* v18: sz(반경·두께)는 필드 초월 체급(1.35배)을 따르고, 절대 픽셀 선 두께·플레어·오프셋도 v16 기준 크기(104×1.72×1.20) 대비 비율 U로 축소 */
  const U = sz / (104 * 1.72 * 1.20);
  const SWEEP = f.sweep || 0.21;       /* 스윕 지속: 컷2 시작 → 컷3 끝 ≈ 0.42 × 0.50s (기본값) */
  const t = f.t;
  const s = clamp(t / SWEEP, 0, 1);    /* 스윕 진행 0→1 */
  const fade = t <= SWEEP ? 1 : clamp(1 - (t - SWEEP) / Math.max(0.01, f.dur - SWEEP), 0, 1);
  if (fade <= 0.001) return;
  /* v18: 컷4(팔로우스루)에서 궤적이 바깥으로 확산(+10% 반경)하며 두께가 빠진다 → 컷5에서 붉게 페이드아웃 */
  const spread = t <= SWEEP ? 0 : clamp((t - SWEEP) / Math.max(0.01, f.spread || 0.10), 0, 1);
  const flipK = f.flip ? -1 : 1;
  const rot = flipK > 0 ? f.dir : Math.PI - f.dir;
  const R0 = sz * 0.62 * (1 + 0.10 * spread);   /* 내경 고온선 */
  const Tm = sz * 0.245 * (1 - 0.55 * spread);  /* 초승달 최대 두께 (컷4 확산 중 얇아진다) */
  const A0 = MYTH_SLASH_A0, A1 = MYTH_SLASH_A1;
  const aHead = A0 + (A1 - A0) * (1 - Math.pow(1 - s, 2.5));
  const hot = Math.pow(fade, 2.2);      /* 페이드 구간엔 백색·금빛 고온선이 먼저 사라져 붉은 잔상만 남는다 */

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(flipK, 0.90);
  ctx.rotate(rot);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const N = 40;
  const ptsOut = [], ptsIn = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const a = A0 + (aHead - A0) * k;
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, k)), 0.62);
    const th = Tm * taper * (0.40 + 0.60 * fade);
    ptsIn.push([Math.cos(a) * (R0 - 2 * U), Math.sin(a) * (R0 - 2 * U)]);
    ptsOut.push([Math.cos(a) * (R0 + th), Math.sin(a) * (R0 + th)]);
  }

  /* 1) 바깥 블룸 */
  {
    const rb = R0 + Tm * 1.35 + 16 * U;
    const g = ctx.createRadialGradient(0, 0, R0 * 0.9, 0, 0, rb);
    g.addColorStop(0, P ? rgba(P.bloom[0], 0) : 'rgba(255,60,40,0)');
    g.addColorStop(0.45, P ? rgba(P.bloom[1], 0.16 * fade) : `rgba(255,50,36,${0.16 * fade})`);
    g.addColorStop(0.75, P ? rgba(P.bloom[2], 0.13 * fade) : `rgba(220,20,30,${0.13 * fade})`);
    g.addColorStop(1, P ? rgba(P.bloom[3], 0) : 'rgba(180,0,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rb, A0, aHead); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  }

  /* 2) 초승달 본체 — 안쪽 고온선 → 중간 → 바깥 어두운 색 그라데이션 */
  {
    const grad = ctx.createRadialGradient(0, 0, R0 - 4 * U, 0, 0, R0 + Tm + 2 * U);
    grad.addColorStop(0, P ? rgba(P.hot, 0.95 * hot) : `rgba(255,252,232,${0.95 * hot})`);
    grad.addColorStop(0.09, P ? rgba(P.hot2, 0.90 * hot) : `rgba(255,232,166,${0.90 * hot})`);
    grad.addColorStop(0.22, P ? rgba(P.mid, 0.32 * hot + 0.52 * fade) : `rgba(255,112,58,${0.32 * hot + 0.52 * fade})`);
    grad.addColorStop(0.50, P ? rgba(P.main, 0.80 * fade) : `rgba(244,32,40,${0.80 * fade})`);
    grad.addColorStop(0.80, P ? rgba(P.deep, 0.52 * fade) : `rgba(190,14,30,${0.52 * fade})`);
    grad.addColorStop(1, P ? rgba(P.dark, 0.16 * fade) : `rgba(118,4,20,${0.16 * fade})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ptsOut.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = ptsIn.length - 1; i >= 0; i--) ctx.lineTo(ptsIn[i][0], ptsIn[i][1]);
    ctx.closePath(); ctx.fill();
  }

  /* 3) 안쪽 고온 선 (넓고 옅은 두 겹 + 진한 속선으로 글로우) */
  {
    const pathIn = (n) => (i, c) => { const p = ptsIn[i]; const k = n; if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); };
    const trace = () => { ctx.beginPath(); ptsIn.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
    ctx.strokeStyle = P ? rgba(P.line1, 0.24 * hot) : `rgba(255,120,50,${0.24 * hot})`; ctx.lineWidth = 15 * U; trace(); ctx.stroke();
    ctx.strokeStyle = P ? rgba(P.line2, 0.5 * hot) : `rgba(255,190,90,${0.5 * hot})`; ctx.lineWidth = 8 * U; trace(); ctx.stroke();
    ctx.strokeStyle = P ? rgba(P.lineHot, 0.95 * hot) : `rgba(255,250,228,${0.95 * hot})`; ctx.lineWidth = 4.0 * U * (0.65 + 0.35 * fade); trace(); ctx.stroke();
    /* 불꽃 물결선 */
    ctx.strokeStyle = P ? rgba(P.wave, 0.85 * hot) : `rgba(255,196,86,${0.85 * hot})`;
    ctx.lineWidth = 1.8 * U;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = A0 + (aHead - A0) * (i / N);
      const rr2 = R0 + 5 * U + Math.sin(i * 0.9 + t * 30) * 0.8 * U;
      const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    /* 바깥 림 라인 */
    ctx.strokeStyle = P ? rgba(P.rim, 0.78 * fade) : `rgba(150,8,24,${0.78 * fade})`;
    ctx.lineWidth = 2.4 * U;
    ctx.beginPath();
    ptsOut.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }

  /* 4) 바깥 echo arc 2~3줄 + 안쪽 엷은 동심 스트라이크 2줄 */
  for (let e = 0; e < 3; e++) {
    const rr2 = R0 + Tm * (1.06 + e * 0.16) + e * 4 * U;
    const aS = A0 + (aHead - A0) * (0.10 + e * 0.05);
    const aE = aHead - e * 0.05;
    if (aE <= aS) continue;
    const A = (0.55 - e * 0.14) * fade;
    ctx.strokeStyle = P ? rgba(P.echo1, 0.26 * A) : `rgba(255,70,44,${0.26 * A})`; ctx.lineWidth = (7.5 - e * 1.2) * U;
    ctx.beginPath(); ctx.arc(0, 0, rr2, aS, aE); ctx.stroke();
    ctx.strokeStyle = P ? rgba([P.echo2[0] + P.echo2Step[0] * e, P.echo2[1] + P.echo2Step[1] * e, P.echo2[2] + P.echo2Step[2] * e], A) : `rgba(255,${96 - e * 16},${64 - e * 8},${A})`; ctx.lineWidth = (2.4 - e * 0.5) * U;
    ctx.beginPath(); ctx.arc(0, 0, rr2, aS, aE); ctx.stroke();
  }
  for (let e = 0; e < 2; e++) {
    const rr2 = R0 - (10 + e * 9) * U;
    const aS = A0 + (aHead - A0) * 0.22, aE = aHead - 0.08;
    if (aE <= aS) continue;
    ctx.strokeStyle = P ? rgba([P.inner[0] + P.innerStep[0] * e, P.inner[1] + P.innerStep[1] * e, P.inner[2] + P.innerStep[2] * e], (0.42 - e * 0.14) * hot) : `rgba(255,${205 + e * 20},${130 + e * 40},${(0.42 - e * 0.14) * hot})`;
    ctx.lineWidth = 1.6 * U;
    ctx.beginPath(); ctx.arc(0, 0, rr2, aS, aE); ctx.stroke();
  }

  /* 5) 궤적을 따라 흐르는 불꽃 줄기 */
  for (let j = 0; j < 4; j++) {
    const base = 0.3 + j * 0.16;
    const aS = A0 + (aHead - A0) * clamp(base - 0.12, 0, 1);
    const aE = A0 + (aHead - A0) * clamp(base + 0.16, 0, 1);
    if (aE <= aS) continue;
    const rr2 = R0 + Tm * (0.28 + (j % 2) * 0.3) + Math.sin(t * 46 + j * 1.7) * 2.2 * U;
    ctx.strokeStyle = P ? rgba([P.flow[0] + P.flowStep[0] * j, P.flow[1] + P.flowStep[1] * j, P.flow[2] + P.flowStep[2] * j], (0.5 + 0.2 * Math.sin(t * 52 + j)) * hot) : `rgba(255,${215 - j * 10},${140 - j * 12},${(0.5 + 0.2 * Math.sin(t * 52 + j)) * hot})`;
    ctx.lineWidth = (2.2 - j * 0.25) * U;
    ctx.beginPath(); ctx.arc(0, 0, rr2, aS, aE); ctx.stroke();
  }

  /* 6) 검끝 시작점·현재 앞끝 십자 플레어 */
  const flare = (a, rr2, sizeK) => {
    const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + 0.35);
    const R1 = 22 * sizeK * U;
    const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, R1);
    g2.addColorStop(0, P ? rgba(P.fCore, 0.98 * fade) : `rgba(255,255,246,${0.98 * fade})`);
    g2.addColorStop(0.3, P ? rgba(P.fMid, 0.85 * hot) : `rgba(255,220,120,${0.85 * hot})`);
    g2.addColorStop(1, P ? rgba(P.fOut, 0) : 'rgba(255,120,40,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, R1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P ? rgba(P.fs1, 0.45 * hot) : `rgba(255,160,70,${0.45 * hot})`;
    star4(ctx, 0, 0, 30 * sizeK * U, 0.2);
    ctx.fillStyle = P ? rgba(P.fs2, 0.98 * hot) : `rgba(255,255,248,${0.98 * hot})`;
    star4(ctx, 0, 0, 26 * sizeK * U, 0.2);
    ctx.fillStyle = P ? rgba(P.fs3, 0.9 * hot) : `rgba(255,224,130,${0.9 * hot})`;
    star4(ctx, 0, 0, 15 * sizeK * U, Math.PI / 4);
    ctx.restore();
  };
  flare(A0 + 0.03, R0 + Tm * 0.42 + 4 * U, 0.9 + (1 - s) * 0.4);
  if (s < 0.999) flare(aHead, R0 + Tm * 0.2, 1.15);
  ctx.restore();
}

/* ============================================================
   v19: 전설 신수 3종 기본 공격 5컷 — 속성별 참격 궤적 FX (크기 기준: 전설 필드 체급 1.20배 = 124.8px)
   · 천둥 백호 = 청백·황금 번개 발톱 3줄 + 스파크
   · 황금 불사조 = 황금·주홍 화염 날개 궤적 + 불티·깃털
   · 수정 용 = 하늘·보라 수정 참격 + 수정 파편
   컷2(가속) 진입에 생성되어 컷2~컷3 스윕 → 컷4 팔로우스루 확산 → 컷5 페이드아웃 한다.
   ============================================================ */
function drawLegSlash(ctx, f) {
  const sz = f.r || 124.8;
  const U = sz / 124.8;                 /* 전설 체급(104×1.20) 기준 비율 */
  const SWEEP = f.sweep || 0.19;
  const t = f.t;
  const s = clamp(t / SWEEP, 0, 1);     /* 스윕 진행 0→1 */
  const fade = t <= SWEEP ? 1 : clamp(1 - (t - SWEEP) / Math.max(0.01, f.dur - SWEEP), 0, 1);
  if (fade <= 0.001) return;
  /* 컷4(팔로우스루)에서 궤적이 바깥으로 확산(+10% 반경)하며 두께가 빠진다 → 컷5에서 페이드아웃 */
  const spread = t <= SWEEP ? 0 : clamp((t - SWEEP) / Math.max(0.01, f.spread || 0.09), 0, 1);
  const flipK = f.flip ? -1 : 1;
  const rot = flipK > 0 ? f.dir : Math.PI - f.dir;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(flipK, 0.90);
  ctx.rotate(rot);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (f.el === 'goldenphoenix') drawFlameWingSlash(ctx, sz, U, s, fade, spread, t);
  else if (f.el === 'crystaldragon') drawCrystalSlashFx(ctx, sz, U, s, fade, spread, t);
  else drawBoltClawSlash(ctx, sz, U, s, fade, spread, t);
  ctx.restore();
}

/* 천둥 백호 — 번개 발톱 할퀴기: 청백·황금 3줄 발톱 궤적 + 지그재그 번개 줄기 + 스파크 */
function drawBoltClawSlash(ctx, sz, U, s, fade, spread, t) {
  const A0 = -1.22, A1 = 1.52;
  const aHead = A0 + (A1 - A0) * (1 - Math.pow(1 - s, 2.5));
  const hot = Math.pow(fade, 2.0);
  const lanes = [0.52, 0.68, 0.84];      /* 3줄 발톱 반경(×sz) */
  const N = 28;
  for (let li = 0; li < lanes.length; li++) {
    const R = sz * lanes[li] * (1 + 0.10 * spread) + li * 3 * U;
    const th = sz * 0.105 * (1 - 0.5 * spread) * (0.55 + 0.45 * fade);
    if (aHead <= A0 + 0.02) continue;
    const ptsIn = [], ptsOut = [], ptsMid = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      const a = A0 + (aHead - A0) * k;
      const taper = Math.pow(Math.sin(Math.PI * Math.min(1, k)), 0.70);
      const thk = th * taper;
      /* 발톱 줄기 안쪽이 톱니처럼 지그재그 — 번개가 흐르는 느낌 */
      const jag = (i % 2 ? 1 : -1) * thk * 0.22 * (0.6 + 0.4 * Math.sin(i * 2.3 + li * 1.7 + t * 38));
      ptsIn.push([Math.cos(a) * R, Math.sin(a) * R]);
      ptsOut.push([Math.cos(a) * (R + thk), Math.sin(a) * (R + thk)]);
      ptsMid.push([Math.cos(a) * (R + thk * 0.5 + jag), Math.sin(a) * (R + thk * 0.5 + jag)]);
    }
    /* 1) 하늘·파랑 번개 블룸 */
    {
      const rb = R + th * 2.2;
      const g = ctx.createRadialGradient(0, 0, Math.max(0.01, R - 4 * U), 0, 0, rb);
      g.addColorStop(0, 'rgba(80,170,255,0)');
      g.addColorStop(0.55, `rgba(64,150,255,${0.17 * fade})`);
      g.addColorStop(0.85, `rgba(130,210,255,${0.11 * fade})`);
      g.addColorStop(1, 'rgba(130,210,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, rb, A0, aHead); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    }
    /* 2) 발톱 본체 — 안쪽 백색→청백→하늘→파랑 그라데이션 */
    {
      const grad = ctx.createRadialGradient(0, 0, Math.max(0.01, R - 2 * U), 0, 0, R + th + 2 * U);
      grad.addColorStop(0, `rgba(255,255,255,${0.96 * hot})`);
      grad.addColorStop(0.30, `rgba(196,240,255,${0.92 * hot})`);
      grad.addColorStop(0.62, `rgba(96,190,255,${0.72 * fade})`);
      grad.addColorStop(0.88, `rgba(46,110,255,${0.42 * fade})`);
      grad.addColorStop(1, 'rgba(30,70,220,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ptsOut.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (let i = ptsIn.length - 1; i >= 0; i--) ctx.lineTo(ptsIn[i][0], ptsIn[i][1]);
      ctx.closePath(); ctx.fill();
    }
    /* 3) 번개 지그재그 줄기 — 하늘 글로우 + 흰색 속선 */
    ctx.strokeStyle = `rgba(120,205,255,${0.55 * hot})`; ctx.lineWidth = 4.4 * U;
    ctx.beginPath(); ptsMid.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.95 * hot})`; ctx.lineWidth = 1.9 * U;
    ctx.beginPath(); ptsMid.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    /* 4) 안쪽 금빛 테 */
    ctx.strokeStyle = `rgba(255,224,102,${0.78 * hot})`; ctx.lineWidth = 1.4 * U;
    ctx.beginPath(); ptsIn.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    /* 5) 발톱 앞끝에서 바깥으로 튀는 번개 가지 2줄 */
    if (s < 0.999) {
      for (let b = 0; b < 2; b++) {
        const ab = aHead - b * 0.12;
        const rb0 = R + th * 0.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ab) * rb0, Math.sin(ab) * rb0);
        for (let q = 1; q <= 4; q++) {
          const rr = rb0 + q * 5.5 * U;
          const aa = ab + (q % 2 ? 0.07 : -0.05) + b * 0.03;
          ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        }
        ctx.strokeStyle = `rgba(180,230,255,${0.85 * hot})`; ctx.lineWidth = 1.7 * U; ctx.stroke();
        ctx.strokeStyle = `rgba(255,240,170,${0.6 * hot})`; ctx.lineWidth = 0.8 * U; ctx.stroke();
      }
    }
  }
  /* 6) 앞끝 스파크 플레어 — 청백 십자 + 금빛 점 */
  if (s < 0.999) {
    const rr = sz * 0.68 * (1 + 0.10 * spread);
    const hx = Math.cos(aHead) * rr, hy = Math.sin(aHead) * rr;
    const R1 = 16 * U;
    const g2 = ctx.createRadialGradient(hx, hy, 0, hx, hy, R1);
    g2.addColorStop(0, `rgba(255,255,255,${0.98 * hot})`);
    g2.addColorStop(0.4, `rgba(150,220,255,${0.8 * hot})`);
    g2.addColorStop(1, 'rgba(80,150,255,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(hx, hy, R1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.98 * hot})`;
    star4(ctx, hx, hy, 16 * U, aHead + 0.3);
    ctx.fillStyle = `rgba(255,224,102,${0.9 * hot})`;
    star4(ctx, hx, hy, 9 * U, aHead + Math.PI / 4);
  }
}

/* 황금 불사조 — 불꽃 날개 베기: 황금·주홍 화염 날개 궤적 + 불꽃 혀·깃털 줄기 */
function drawFlameWingSlash(ctx, sz, U, s, fade, spread, t) {
  const A0 = -1.36, A1 = 1.86;
  const aHead = A0 + (A1 - A0) * (1 - Math.pow(1 - s, 2.4));
  const hot = Math.pow(fade, 2.0);
  if (aHead <= A0 + 0.02) return;
  const R0 = sz * 0.50 * (1 + 0.10 * spread);
  const Tm = sz * 0.32 * (1 - 0.5 * spread) * (0.55 + 0.45 * fade);
  const N = 40;
  const ptsIn = [], ptsOut = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const a = A0 + (aHead - A0) * k;
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, k)), 0.62);
    /* 바깥 가장자리 불꽃 혀 — 물결처럼 일렁인다 */
    const lick = 0.70 + 0.30 * Math.pow(Math.abs(Math.sin(k * Math.PI * 4.5 + t * 10 + 0.6)), 0.8);
    const thk = Tm * taper * lick;
    ptsIn.push([Math.cos(a) * R0, Math.sin(a) * R0]);
    ptsOut.push([Math.cos(a) * (R0 + thk), Math.sin(a) * (R0 + thk)]);
  }
  /* 1) 바깥 주홍 블룸 */
  {
    const rb = R0 + Tm * 1.6 + 10 * U;
    const g = ctx.createRadialGradient(0, 0, R0 * 0.9, 0, 0, rb);
    g.addColorStop(0, 'rgba(255,150,60,0)');
    g.addColorStop(0.5, `rgba(255,110,40,${0.19 * fade})`);
    g.addColorStop(0.8, `rgba(230,60,26,${0.13 * fade})`);
    g.addColorStop(1, 'rgba(200,30,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rb, A0, aHead); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  }
  /* 2) 불꽃 날개 본체 그라데이션 — 안쪽 백→금→황금→주홍→짙은 적색 */
  {
    const grad = ctx.createRadialGradient(0, 0, R0 - 3 * U, 0, 0, R0 + Tm + 3 * U);
    grad.addColorStop(0, `rgba(255,253,236,${0.96 * hot})`);
    grad.addColorStop(0.12, `rgba(255,238,170,${0.92 * hot})`);
    grad.addColorStop(0.30, `rgba(255,196,80,${0.78 * hot + 0.20 * fade})`);
    grad.addColorStop(0.55, `rgba(255,124,40,${0.82 * fade})`);
    grad.addColorStop(0.80, `rgba(226,58,26,${0.60 * fade})`);
    grad.addColorStop(1, `rgba(150,16,14,${0.14 * fade})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ptsOut.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = ptsIn.length - 1; i >= 0; i--) ctx.lineTo(ptsIn[i][0], ptsIn[i][1]);
    ctx.closePath(); ctx.fill();
  }
  /* 3) 안쪽 고온 백→금 선 */
  {
    ctx.beginPath(); ptsIn.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = `rgba(255,140,50,${0.24 * hot})`; ctx.lineWidth = 13 * U; ctx.stroke();
    ctx.strokeStyle = `rgba(255,206,100,${0.52 * hot})`; ctx.lineWidth = 7 * U; ctx.stroke();
    ctx.strokeStyle = `rgba(255,250,228,${0.95 * hot})`; ctx.lineWidth = 3.4 * U * (0.65 + 0.35 * fade); ctx.stroke();
  }
  /* 4) 깃털 줄기 — 안쪽에서 바깥으로 비스듬히 흐르는 금빛 획 5줄 */
  for (let j = 0; j < 5; j++) {
    const base = 0.12 + j * 0.17;
    const k0 = clamp(base - 0.10, 0, 1), k1 = clamp(base + 0.13, 0, 1);
    if (k1 <= k0) continue;
    ctx.beginPath();
    for (let q = 0; q <= 8; q++) {
      const k = k0 + (k1 - k0) * (q / 8);
      if (k > s + 0.02) break;
      const a = A0 + (aHead - A0) * k;
      const rr = R0 + Tm * (0.18 + 0.62 * (q / 8)) * Math.sin(Math.PI * clamp(k, 0.02, 0.98));
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (q === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(255,${226 - j * 10},${140 - j * 14},${(0.55 + 0.2 * Math.sin(t * 44 + j)) * hot})`;
    ctx.lineWidth = (2.4 - j * 0.25) * U; ctx.stroke();
  }
  /* 5) 바깥 주홍 림 */
  ctx.beginPath(); ptsOut.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = `rgba(210,50,22,${0.72 * fade})`; ctx.lineWidth = 2.0 * U; ctx.stroke();
  /* 6) 앞끝 불꽃 플레어 — 금빛 4각 별 + 백열 코어 */
  if (s < 0.999) {
    const rr = R0 + Tm * 0.34;
    const hx = Math.cos(aHead) * rr, hy = Math.sin(aHead) * rr;
    const R1 = 20 * U;
    const g2 = ctx.createRadialGradient(hx, hy, 0, hx, hy, R1);
    g2.addColorStop(0, `rgba(255,255,240,${0.98 * fade})`);
    g2.addColorStop(0.35, `rgba(255,206,90,${0.85 * hot})`);
    g2.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(hx, hy, R1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,150,60,${0.5 * hot})`; star4(ctx, hx, hy, 26 * U, 0.2);
    ctx.fillStyle = `rgba(255,255,246,${0.98 * hot})`; star4(ctx, hx, hy, 20 * U, 0.2);
    ctx.fillStyle = `rgba(255,224,130,${0.9 * hot})`; star4(ctx, hx, hy, 12 * U, Math.PI / 4);
  }
}

/* 수정 용 — 수정 참격: 하늘·보라 수정 참격 궤적 + 각진 수정면 + 수정 파편 */
function drawCrystalSlashFx(ctx, sz, U, s, fade, spread, t) {
  const A0 = -1.06, A1 = 1.48;
  const aHead = A0 + (A1 - A0) * (1 - Math.pow(1 - s, 2.5));
  const hot = Math.pow(fade, 2.0);
  if (aHead <= A0 + 0.02) return;
  const R0 = sz * 0.56 * (1 + 0.08 * spread);
  const Tm = sz * 0.26 * (1 - 0.5 * spread) * (0.55 + 0.45 * fade);
  const N = 32;
  const ptsIn = [], ptsOut = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const a = A0 + (aHead - A0) * k;
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, k)), 0.62);
    /* 수정 결정면 — 바깥 가장자리가 톱니처럼 각진 면 */
    const facet = i % 2 ? 1.0 : 0.58;
    const thk = Tm * taper * facet;
    ptsIn.push([Math.cos(a) * R0, Math.sin(a) * R0]);
    ptsOut.push([Math.cos(a) * (R0 + thk), Math.sin(a) * (R0 + thk)]);
  }
  /* 1) 보라 블룸 */
  {
    const rb = R0 + Tm * 1.8 + 12 * U;
    const g = ctx.createRadialGradient(0, 0, R0 * 0.9, 0, 0, rb);
    g.addColorStop(0, 'rgba(140,170,255,0)');
    g.addColorStop(0.5, `rgba(130,140,255,${0.16 * fade})`);
    g.addColorStop(0.8, `rgba(150,80,255,${0.12 * fade})`);
    g.addColorStop(1, 'rgba(120,60,230,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rb, A0, aHead); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  }
  /* 2) 수정 참격 본체 — 안쪽 청백→하늘→보라 그라데이션 */
  {
    const grad = ctx.createRadialGradient(0, 0, R0 - 2 * U, 0, 0, R0 + Tm + 2 * U);
    grad.addColorStop(0, `rgba(246,252,255,${0.96 * hot})`);
    grad.addColorStop(0.16, `rgba(176,230,255,${0.92 * hot})`);
    grad.addColorStop(0.42, `rgba(120,180,255,${0.76 * hot + 0.16 * fade})`);
    grad.addColorStop(0.68, `rgba(140,110,255,${0.66 * fade})`);
    grad.addColorStop(0.90, `rgba(150,70,235,${0.40 * fade})`);
    grad.addColorStop(1, 'rgba(90,30,180,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ptsOut.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = ptsIn.length - 1; i >= 0; i--) ctx.lineTo(ptsIn[i][0], ptsIn[i][1]);
    ctx.closePath(); ctx.fill();
  }
  /* 3) 안쪽 고온 청백 선 */
  {
    ctx.beginPath(); ptsIn.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = `rgba(120,170,255,${0.26 * hot})`; ctx.lineWidth = 11 * U; ctx.stroke();
    ctx.strokeStyle = `rgba(190,225,255,${0.5 * hot})`; ctx.lineWidth = 6 * U; ctx.stroke();
    ctx.strokeStyle = `rgba(250,255,255,${0.95 * hot})`; ctx.lineWidth = 3.0 * U * (0.65 + 0.35 * fade); ctx.stroke();
  }
  /* 4) 바깥 에코 아크 2줄 */
  for (let e = 0; e < 2; e++) {
    const rr = R0 + Tm * (1.12 + e * 0.22) + e * 4 * U;
    const aS = A0 + (aHead - A0) * (0.12 + e * 0.06), aE = aHead - e * 0.05;
    if (aE <= aS) continue;
    const A = (0.55 - e * 0.18) * fade;
    ctx.strokeStyle = `rgba(150,130,255,${0.26 * A})`; ctx.lineWidth = (6.5 - e * 1.4) * U;
    ctx.beginPath(); ctx.arc(0, 0, rr, aS, aE); ctx.stroke();
    ctx.strokeStyle = `rgba(170,220,255,${A})`; ctx.lineWidth = (2.0 - e * 0.5) * U;
    ctx.beginPath(); ctx.arc(0, 0, rr, aS, aE); ctx.stroke();
  }
  /* 5) 궤적 위 수정 파편 — 작은 다이아몬드 결정이 궤적을 따라 반짝인다 */
  for (let j = 0; j < 6; j++) {
    const k = (j + 0.5) / 6;
    if (k > s + 0.02) continue;
    const a = A0 + (aHead - A0) * k;
    const rr = R0 + Tm * (0.55 + 0.18 * Math.sin(j * 2.1 + t * 8));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + 0.6 + j);
    const ds = (4.5 + (j % 3) * 1.6) * U;
    ctx.fillStyle = `rgba(190,235,255,${0.85 * hot})`;
    ctx.beginPath(); ctx.moveTo(0, -ds); ctx.lineTo(ds * 0.62, 0); ctx.lineTo(0, ds); ctx.lineTo(-ds * 0.62, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(240,250,255,${0.9 * hot})`;
    ctx.beginPath(); ctx.moveTo(0, -ds); ctx.lineTo(ds * 0.28, 0); ctx.lineTo(0, ds * 0.25); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  /* 6) 앞끝 수정 플레어 — 청백 4각 별 + 보라 점 */
  if (s < 0.999) {
    const rr = R0 + Tm * 0.30;
    const hx = Math.cos(aHead) * rr, hy = Math.sin(aHead) * rr;
    const R1 = 18 * U;
    const g2 = ctx.createRadialGradient(hx, hy, 0, hx, hy, R1);
    g2.addColorStop(0, `rgba(255,255,255,${0.98 * fade})`);
    g2.addColorStop(0.4, `rgba(160,210,255,${0.8 * hot})`);
    g2.addColorStop(1, 'rgba(150,100,255,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(hx, hy, R1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(230,245,255,${0.98 * hot})`;
    star4(ctx, hx, hy, 17 * U, aHead + 0.25);
    ctx.fillStyle = `rgba(180,150,255,${0.9 * hot})`;
    star4(ctx, hx, hy, 11 * U, aHead + Math.PI / 4);
  }
}

/* ============================================================
   v12: 스킬 등급(일반·희귀 / 영웅 / 전설 / 초월) · 속성별 이펙트 프리미티브
   ============================================================ */
function star4(ctx, x, y, s, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const rr2 = i % 2 ? s * 0.32 : s; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* 속성 시길(문양) — 마법진 중앙·링에 그리는 원형 부호 (호출자가 원근 스케일을 적용) */
function drawSigil(ctx, el, r, col, hot, alpha, phase, lw) {
  ctx.save();
  ctx.strokeStyle = hexA(hot, alpha); ctx.fillStyle = hexA(hot, alpha);
  ctx.lineWidth = lw || 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.shadowColor = col; ctx.shadowBlur = 8;
  const rot = phase || 0;
  const poly = (n, rr2, rt = 0) => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) { const a = rt + (i % n) / n * Math.PI * 2; const px2 = Math.cos(a) * rr2, py2 = Math.sin(a) * rr2; if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2); }
    ctx.closePath(); ctx.stroke();
  };
  if (el === 'fire') {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = rot + (i / 16) * Math.PI * 2; const rr2 = i % 2 ? r * 0.46 : r * 0.98; const px2 = Math.cos(a) * rr2, py2 = Math.sin(a) * rr2; if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2); }
    ctx.closePath(); ctx.stroke();
    poly(3, r * 0.42, rot + Math.PI / 2);
  } else if (el === 'ice') {
    poly(6, r * 0.92, rot);
    poly(6, r * 0.6, rot + Math.PI / 6);
    for (let i = 0; i < 6; i++) {
      const a = rot + (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
      const bx = Math.cos(a) * r * 0.62, by = Math.sin(a) * r * 0.62;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.9) * r * 0.2, by + Math.sin(a + 0.9) * r * 0.2);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.9) * r * 0.2, by + Math.sin(a - 0.9) * r * 0.2); ctx.stroke();
    }
  } else if (el === 'bolt') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * Math.PI * 2; const rr2 = i % 2 ? r * 0.42 : r * 0.95; const px2 = Math.cos(a) * rr2, py2 = Math.sin(a) * rr2; if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2); }
    ctx.closePath(); ctx.stroke();
    poly(4, r * 0.5, rot + Math.PI / 4);
    for (let i = 0; i < 4; i++) { const a = rot + (i / 4) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); ctx.lineTo(Math.cos(a + 0.2) * r * 0.78, Math.sin(a + 0.2) * r * 0.78); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
  } else if (el === 'holy') {
    ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { const a = rot + Math.PI / 4 + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); ctx.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); ctx.stroke(); }
  } else if (el === 'dark') {
    ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0.6, Math.PI * 2 - 0.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.34, 0, r * 0.72, Math.PI * 0.55, Math.PI * 1.45, true); ctx.stroke();
    for (let i = 0; i < 3; i++) { const a = rot + i * (Math.PI * 2 / 3); ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.26, a, a + Math.PI * 1.3); ctx.stroke(); }
  } else if (el === 'star') {
    for (let i = 0; i < 5; i++) { const a = rot + (i * 2 / 5) * Math.PI * 2 - Math.PI / 2; const px2 = Math.cos(a) * r * 0.95, py2 = Math.sin(a) * r * 0.95; if (i === 0) ctx.beginPath(), ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2); }
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 5; i++) { const a = rot + (i / 5) * Math.PI * 2; star4(ctx, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, r * 0.14, a); }
  } else if (el === 'earth') {
    poly(4, r * 0.92, rot + Math.PI / 4);
    poly(4, r * 0.6, rot);
    for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); ctx.stroke(); }
  } else if (el === 'wind') {
    for (let i = 0; i < 3; i++) { const a0 = rot + i * (Math.PI * 2 / 3); ctx.beginPath(); for (let k = 0; k <= 20; k++) { const kk = k / 20; const ang = a0 + kk * 3.2; const rr2 = r * (0.2 + kk * 0.78); const px2 = Math.cos(ang) * rr2, py2 = Math.sin(ang) * rr2; if (k === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2); } ctx.stroke(); }
  } else {
    for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25); ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); ctx.stroke(); }
    poly(8, r * 0.9, rot);
  }
  ctx.restore();
}

/* 속성 충돌 섬광 — 화염 불꽃·빙결 결정·낙뢰 아크·성광·공허·성운·대지 균열·바람·참격 */
function drawImpactEl(ctx, f, p) {
  const el = f.el || 'physical';
  const col = f.color || '#d8b384', hot = f.hot || '#ffffff', dark = f.dark || col;
  const R = f.r || 70;
  const alpha = p < 0.15 ? p / 0.15 : 1 - Math.pow(Math.max(0, (p - 0.55) / 0.45), 1.5);
  const seedR = (k) => { const x = Math.sin(k * 12.9898 + (f.seed || 0)) * 43758.5453; return x - Math.floor(x); };
  ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = clamp(alpha, 0, 1);
  const grow = Math.min(1, p / 0.25);
  if (el === 'fire') {
    /* 불꽃 혀 + 용암 균열 */
    for (let i = 0; i < 9; i++) {
      const a2 = (i / 9) * Math.PI * 2 + seedR(i);
      const d = R * (0.25 + seedR(i + 30) * 0.55);
      const bx = Math.cos(a2) * d, by = Math.sin(a2) * d * 0.5;
      const hgt = (30 + seedR(i + 60) * 34) * grow * (1 - 0.55 * p);
      const w = 8 + (i % 3) * 3;
      const g = ctx.createLinearGradient(bx, by, bx, by - hgt);
      g.addColorStop(0, hexA(col, 0.9)); g.addColorStop(0.55, hexA(hot || '#ffe066', 0.85)); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(bx - w, by); ctx.quadraticCurveTo(bx - w * 0.4, by - hgt * 0.6, bx + (seedR(i + 9) - 0.5) * 8, by - hgt); ctx.quadraticCurveTo(bx + w * 0.6, by - hgt * 0.5, bx + w, by); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = hexA(hot || '#ffd166', 0.9); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 10;
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2 + seedR(i + 12) * 0.5;
      let px2 = 0, py2 = 0, a2 = a0;
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (let k = 1; k <= 4; k++) { a2 += (seedR(i * 7 + k) - 0.5) * 0.8; px2 += Math.cos(a2) * R * 0.2 * grow; py2 += Math.sin(a2) * R * 0.2 * grow * 0.5; ctx.lineTo(px2, py2); }
      ctx.stroke();
    }
  } else if (el === 'ice') {
    /* 솟구치는 얼음 가시 + 육각 눈꽃 */
    for (let i = 0; i < 7; i++) {
      const a2 = (i / 7) * Math.PI * 2 + seedR(i);
      const d = R * (0.22 + seedR(i + 20) * 0.5);
      const bx = Math.cos(a2) * d, by = Math.sin(a2) * d * 0.5;
      const hgt = (26 + seedR(i + 40) * 34) * grow * (1 - 0.6 * Math.max(0, (p - 0.7) / 0.3));
      const w = 6 + (i % 3) * 3;
      const g = ctx.createLinearGradient(0, by - hgt, 0, by);
      g.addColorStop(0, 'rgba(244,253,255,.98)'); g.addColorStop(0.5, hexA(col, 0.92)); g.addColorStop(1, hexA(dark, 0.8));
      ctx.fillStyle = g; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(bx - w, by + 2); ctx.lineTo(bx - w * 0.3, by - hgt * 0.7); ctx.lineTo(bx, by - hgt); ctx.lineTo(bx + w * 0.5, by - hgt * 0.66); ctx.lineTo(bx + w, by + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.save(); ctx.translate(0, -R * 0.32); ctx.scale(1, 0.55);
    drawSigil(ctx, 'ice', R * 0.42 * grow, col, hot, 0.95, p * 1.2, 2);
    ctx.restore();
  } else if (el === 'bolt') {
    /* 전류 스파크 아크 + 지그재그 */
    ctx.strokeStyle = hexA(hot || '#fffbe0', 0.95); ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 12;
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2 + seedR(i) * 0.8;
      let px2 = 0, py2 = 0; ctx.beginPath(); ctx.moveTo(0, 0);
      for (let k = 1; k <= 5; k++) {
        const rr2 = R * (0.2 + k * 0.16) * grow; const a2 = a0 + (seedR(i * 9 + k) - 0.5) * 0.7;
        px2 = Math.cos(a2) * rr2; py2 = Math.sin(a2) * rr2 * 0.55;
        ctx.lineTo(px2, py2);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = hexA(col, 0.85); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.66 * grow, R * 0.66 * grow * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (el === 'holy') {
    /* 천사 빛기둥 + 회전 룬 링 + 상승 빛 입자 */
    const g = ctx.createLinearGradient(0, -R * 2.4, 0, 0);
    g.addColorStop(0, hexA(col, 0)); g.addColorStop(0.6, hexA(col, 0.35)); g.addColorStop(1, hexA(hot || '#ffffff', 0.6));
    ctx.fillStyle = g;
    const bw = R * 0.42 * grow;
    ctx.beginPath(); ctx.moveTo(-bw * 0.5, 0); ctx.lineTo(-bw, -R * 2.4); ctx.lineTo(bw, -R * 2.4); ctx.lineTo(bw * 0.5, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = hexA(hot || '#ffffff', 0.9); ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 14;
    for (let i = 0; i < 4; i++) { const xx = (i - 1.5) * bw * 0.42; ctx.beginPath(); ctx.moveTo(xx * 0.7, 0); ctx.lineTo(xx * 1.25, -R * 2.2); ctx.stroke(); }
    ctx.shadowBlur = 0;
    ctx.save(); ctx.scale(1, 0.45);
    drawSigil(ctx, 'holy', R * 0.62 * grow, col, hot, 0.95, p * 2.2, 2.4);
    ctx.restore();
  } else if (el === 'dark') {
    ctx.save(); ctx.scale(1, 0.62);
    const g = ctx.createRadialGradient(0, 0, R * 0.06, 0, 0, R * 0.9 * grow);
    g.addColorStop(0, 'rgba(10,4,24,.95)'); g.addColorStop(0.45, 'rgba(34,10,64,.62)'); g.addColorStop(0.78, hexA(col, 0.4)); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.9 * grow, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexA(hot || '#e8dcff', 0.85); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let i = 0; i <= 18; i++) { const k2 = i / 18; const ang = arm * (Math.PI * 2 / 3) - p * 6 + k2 * 3.2; const dd = R * 0.9 * grow * (1.02 - k2 * 0.9); if (i === 0) ctx.moveTo(Math.cos(ang) * dd, Math.sin(ang) * dd); else ctx.lineTo(Math.cos(ang) * dd, Math.sin(ang) * dd); }
      ctx.stroke();
    }
    ctx.restore();
  } else if (el === 'star') {
    ctx.save(); ctx.scale(1, 0.62);
    ctx.strokeStyle = hexA(col, 0.8); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.72 * grow, R * 0.72 * grow, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(hot || '#ffffff', 0.95);
    for (let i = 0; i < 12; i++) { const a2 = seedR(i) * Math.PI * 2 + p * 1.4; const dd = R * (0.2 + seedR(i + 15) * 0.72) * grow; star4(ctx, Math.cos(a2) * dd, Math.sin(a2) * dd, 4 + seedR(i + 30) * 5, a2); }
    ctx.restore();
  } else if (el === 'earth') {
    /* 지면 균열선 + 암석 파편 */
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 7; i++) {
      const a0 = (i / 7) * Math.PI * 2 + seedR(i) * 0.6;
      let px2 = 0, py2 = 0, a2 = a0; const len = R * (0.5 + seedR(i + 12) * 0.5) * grow;
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (let k = 1; k <= 4; k++) { a2 += (seedR(i * 5 + k) - 0.5) * 0.7; px2 += Math.cos(a2) * len / 4; py2 += Math.sin(a2) * len / 4 * 0.5; ctx.lineTo(px2, py2); }
      ctx.strokeStyle = hexA(dark, 0.9); ctx.lineWidth = 5.5; ctx.stroke();
      ctx.strokeStyle = hexA(hot || '#ffd166', 0.95); ctx.lineWidth = 2.2; ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.fillStyle = hexA(hot || '#e2b88a', 0.95);
    for (let i = 0; i < 8; i++) {
      const a2 = seedR(i + 5) * Math.PI * 2; const d = R * (0.25 + seedR(i + 9) * 0.6) * grow;
      const bx = Math.cos(a2) * d, by = -Math.sin(a2) * d * 0.4 - p * 46 * (0.4 + seedR(i + 3));
      ctx.save(); ctx.translate(bx, by); ctx.rotate(p * 6 + i); ctx.fillRect(-4, -3.5, 8, 7); ctx.restore();
    }
  } else if (el === 'wind') {
    /* 바람 칼날 소용돌이 */
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a0 = p * Math.PI * 4 + i * 1.57;
      ctx.strokeStyle = hexA(i % 2 ? hot || '#ffffff' : col, 0.85 * (1 - p * 0.4)); ctx.lineWidth = 7 * (1 - p * 0.4); ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(0, -6, R * (0.4 + p * 0.5), R * (0.4 + p * 0.5) * 0.58, 0, a0, a0 + 1.1); ctx.stroke();
    }
  } else {
    /* 물리 — 참격 자국 + 비산 파편 */
    ctx.lineCap = 'round'; ctx.strokeStyle = hexA(hot || '#ffffff', 0.95); ctx.lineWidth = 4; ctx.shadowColor = col; ctx.shadowBlur = 10;
    const dir = f.dir || 0;
    for (let i = -1; i <= 1; i++) {
      const a2 = dir + i * 0.5;
      ctx.beginPath(); ctx.moveTo(Math.cos(a2) * R * 0.25 * grow, Math.sin(a2) * R * 0.25 * grow - 10);
      ctx.lineTo(Math.cos(a2 + 0.25) * R * 0.75 * grow, Math.sin(a2 + 0.25) * R * 0.75 * grow - 14); ctx.stroke();
    }
    ctx.fillStyle = hexA(hot || '#ffffff', 0.95);
    for (let i = 0; i < 7; i++) { const a2 = seedR(i) * Math.PI * 2; const dd = R * (0.3 + seedR(i + 10) * 0.55) * grow; ctx.beginPath(); ctx.arc(Math.cos(a2) * dd, Math.sin(a2) * dd * 0.6 - p * 20, 2.6, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

function drawFx(ctx, f) {
  const p = clamp(f.t / f.dur, 0, 1);
  if (f.kind === 'mythSlash') {
    drawMythSlash(ctx, f);
  } else if (f.kind === 'legSlash') {
    drawLegSlash(ctx, f);
  } else if (f.kind === 'slash') {
    const alpha = 1 - p;
    const col = f.color || '#96dcff';
    ctx.save();
    ctx.translate(f.x, f.y); ctx.lineCap = 'round';
    const a0 = f.dir - f.arc * (1 - p * 0.35), a1 = f.dir + 0.12;
    ctx.strokeStyle = hexA(col, 0.5 * alpha); ctx.lineWidth = 24 * (1 - p * 0.35);
    ctx.shadowColor = hexA(col, 0.95); ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(0, 0, f.r, a0, a1); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255,255,255,${0.92 * alpha})`; ctx.lineWidth = 9 * (1 - p * 0.3);
    ctx.beginPath(); ctx.arc(0, 0, f.r + 3, Math.min(a1 - 0.1, a0 + 0.95), a1); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'nova') {
    ctx.save();
    ctx.translate(f.x, f.y);
    const rr2 = f.r * (0.35 + p * 0.75);
    const nAl = 1 - p;
    const nRank = f.rank || 1;
    ctx.strokeStyle = hexA(f.color, nAl * 0.9); ctx.lineWidth = 10 * (1 - p * 0.5);
    ctx.beginPath(); ctx.arc(0, 0, rr2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${nAl * 0.7})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, rr2 * 0.82, 0, Math.PI * 2); ctx.stroke();
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rr2);
    rg.addColorStop(0, hexA(f.color, nAl * 0.24)); rg.addColorStop(1, hexA(f.color, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, rr2, 0, Math.PI * 2); ctx.fill();
    /* v12: 영웅 이상 — 이중 충격파 + 속성 문양 파편 */
    if (f.el && nRank >= 2) {
      ctx.strokeStyle = hexA(f.hot || '#ffffff', nAl * 0.8); ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, rr2 * 0.58, 0, Math.PI * 2); ctx.stroke();
      if (nRank >= 3) { ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.arc(0, 0, rr2 * 1.12, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
      const nCount = 8 + nRank * 4;
      ctx.fillStyle = hexA(f.hot || '#ffffff', nAl * 0.92);
      for (let i = 0; i < nCount; i++) {
        const a2 = (i / nCount) * Math.PI * 2 + p * 1.5;
        const x2 = Math.cos(a2) * rr2 * 0.95, y2 = Math.sin(a2) * rr2 * 0.95;
        if (f.el === 'ice') { ctx.save(); ctx.translate(x2, y2); ctx.rotate(a2 + 1.57); ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(4.5, 0); ctx.lineTo(0, 8); ctx.lineTo(-4.5, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
        else if (f.el === 'star' || f.el === 'void' || f.el === 'dark' || f.el === 'holy') { star4(ctx, x2, y2, 5 + (i % 2) * 2.5, a2); }
        else if (f.el === 'earth' || f.el === 'physical') { ctx.save(); ctx.translate(x2, y2); ctx.rotate(a2); ctx.fillRect(-2.5, -5, 5, 10); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(x2, y2, 2.4 + (i % 2) * 1.8, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.restore();
  } else if (f.kind === 'claw') {
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.dir); ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = '#ffe0c0'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(10, i * 9); ctx.quadraticCurveTo(26, i * 11, 38, i * 13); ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'heal') {
    ctx.save();
    ctx.translate(f.x, f.y);
    const ry = 18 + p * 54;
    ctx.strokeStyle = `rgba(180,245,140,${(1 - p) * 0.85})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 34 + p * 10, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.6})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 26 + p * 12, ry * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'haste') {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.strokeStyle = `rgba(160,245,170,${(1 - p) * 0.8})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const y = -8 - i * 11 - p * 24, w = 22 + i * 5;
      ctx.beginPath(); ctx.moveTo(-w, y + 5); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'hurt') {
    ctx.save();
    ctx.translate(f.x, f.y); ctx.globalAlpha = (1 - p) * 0.8;
    ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.arc(0, 0, 30 + p * 14, a, a + 0.7); ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'dash') {
    ctx.save();
    const cs = fieldCharScale(state.char);
    ctx.translate(f.x, f.y - 26 * cs); ctx.rotate(f.dir); ctx.globalAlpha = (1 - p) * 0.6;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      rr(ctx, -20 - i * 16 - p * 20, -16 + i * 9, 26, 5, 2.5); ctx.fill();
    }
    ctx.restore();
  } else if (f.kind === 'after') {
    const img = getImg(charImg(state.char));
    if (img && img.complete && img.naturalWidth) {
      const cs = fieldCharScale(state.char);
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.28;
      ctx.translate(f.x, f.y); ctx.scale(f.flip ? -1 : 1, 1);
      ctx.drawImage(img, -52 * cs, -98 * cs, 104 * cs, 104 * cs);
      ctx.restore();
    }
  } else if (f.kind === 'burst') {
    const col = f.color || '#ffe58a';
    const rr2 = (f.r || 60) * (0.4 + p * 0.7);
    const alpha = 1 - p;
    ctx.save(); ctx.translate(f.x, f.y);
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rr2);
    rg.addColorStop(0, hexA(col, alpha * 0.85));
    rg.addColorStop(0.55, hexA(col, alpha * 0.35));
    rg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, rr2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.85})`; ctx.lineWidth = 3.5 * alpha + 1;
    ctx.beginPath(); ctx.arc(0, 0, rr2 * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'castflash') {
    const col = f.color || '#ffffff';
    const rr2 = (f.r || 36) * (0.5 + p * 0.8);
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.strokeStyle = hexA(col, (1 - p) * 0.9); ctx.lineWidth = 4 * (1 - p);
    ctx.beginPath(); ctx.arc(0, 0, rr2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(col, (1 - p) * 0.35);
    ctx.beginPath(); ctx.arc(0, 0, rr2 * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (f.kind === 'lightning') {
    const col = f.color || '#ffe066';
    ctx.save(); ctx.translate(f.x, f.y);
    const alpha = p < 0.25 ? 1 : 1 - (p - 0.25) / 0.75;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const jag = f.jag || [[0, -260], [0, 0]];
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = col; ctx.lineWidth = 16 * (1 - p * 0.6); ctx.globalAlpha = clamp(alpha, 0, 1) * 0.35;
    ctx.shadowColor = col; ctx.shadowBlur = 22;
    ctx.beginPath();
    jag.forEach(([jx, jy], i) => {
      const wob = (i === 0 || i === jag.length - 1) ? 0 : Math.sin(S.time * 40 + i) * 3;
      if (i === 0) ctx.moveTo(jx + wob, jy); else ctx.lineTo(jx + wob, jy);
    });
    ctx.stroke();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 8 * (1 - p * 0.5);
    ctx.beginPath();
    jag.forEach(([jx, jy], i) => {
      const wob = (i === 0 || i === jag.length - 1) ? 0 : Math.sin(S.time * 40 + i) * 3;
      if (i === 0) ctx.moveTo(jx + wob, jy); else ctx.lineTo(jx + wob, jy);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;
    /* v12: 영웅 이상 — 다단 지그재그 낙뢰 (여러 줄기) */
    if ((f.bolts || 1) > 1) {
      for (let b = 1; b < f.bolts; b++) {
        const ox2 = (b - (f.bolts - 1) / 2) * 44;
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.shadowColor = col; ctx.shadowBlur = 18;
        ctx.strokeStyle = hexA(col, 0.5 * clamp(alpha, 0, 1)); ctx.lineWidth = 12 * (1 - p * 0.5);
        ctx.beginPath();
        jag.forEach(([jx, jy], i) => {
          const k2 = 0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + b * 2.3));
          const xw = jx * k2 + ox2 + (i === 0 || i === jag.length - 1 ? 0 : Math.sin(S.time * 46 + i * 2 + b) * 6);
          if (i === 0) ctx.moveTo(xw, jy); else ctx.lineTo(xw, jy);
        });
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 4.6 * (1 - p * 0.4);
        ctx.beginPath();
        jag.forEach(([jx, jy], i) => {
          const k2 = 0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + b * 2.3));
          const xw = jx * k2 + ox2 + (i === 0 || i === jag.length - 1 ? 0 : Math.sin(S.time * 46 + i * 2 + b) * 6);
          if (i === 0) ctx.moveTo(xw, jy); else ctx.lineTo(xw, jy);
        });
        ctx.stroke();
      }
    }
    /* 가지 번개 */
    const mid = jag[Math.floor(jag.length * 0.6)] || [0, -100];
    ctx.strokeStyle = hexA(col, 0.8); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(mid[0], mid[1]); ctx.lineTo(mid[0] + 34, mid[1] + 26); ctx.lineTo(mid[0] + 40, mid[1] + 58); ctx.stroke();
    /* 지면 섬광 */
    const gr = (f.r || 64) * (0.5 + p * 0.6);
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
    rg.addColorStop(0, hexA(col, 0.7 * alpha)); rg.addColorStop(0.5, hexA(col, 0.25 * alpha)); rg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(0, 0, gr, gr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (f.kind === 'chainbolt') {
    ctx.save(); ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = f.color || '#ffe066'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = f.color; ctx.shadowBlur = 10;
    const segs = 5;
    ctx.beginPath(); ctx.moveTo(f.x1, f.y1);
    for (let i = 1; i < segs; i++) {
      const k = i / segs;
      ctx.lineTo(f.x1 + (f.x2 - f.x1) * k + Math.sin(i * 7.1 + f.x1) * 10, f.y1 + (f.y2 - f.y1) * k + Math.cos(i * 5.3) * 8);
    }
    ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.restore();
  } else if (f.kind === 'meteor') {
    const col = f.color || '#ff8a3d', hot = f.hot || '#fff3b0';
    const fallEnd = 0.62;
    const mS = 0.82 + (f.rank || 1) * 0.14;           // v12: 등급이 높을수록 거대해지는 유성
    ctx.save();
    if (p < fallEnd) {
      const k = p / fallEnd;
      const sx = f.x - 86 * (1 - k), sy = f.y - 300 * (1 - k);
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(300, 86));
      const tg = ctx.createLinearGradient(-78 * mS, 0, 0, 0);
      tg.addColorStop(0, hexA(col, 0)); tg.addColorStop(1, hexA(hot, 0.85));
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.moveTo(0, -16 * mS); ctx.lineTo(-78 * mS, 0); ctx.lineTo(0, 16 * mS); ctx.closePath(); ctx.fill();
      ctx.shadowColor = col; ctx.shadowBlur = 20;
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, 20 * mS);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.4, hot); rg.addColorStop(1, col);
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 20 * mS, 0, Math.PI * 2); ctx.fill();
      if ((f.rank || 1) >= 3) {
        /* 전설 이상 — 뒤따르는 불티 꼬리 */
        ctx.shadowBlur = 0; ctx.fillStyle = hexA(hot, 0.8);
        for (let i = 0; i < 5; i++) { const tx2 = -30 * mS - i * 22 * mS - Math.sin(p * 40 + i) * 6, ty2 = (i % 2 ? 1 : -1) * (5 + i * 2); ctx.beginPath(); ctx.arc(tx2, ty2, 5 - i * 0.7, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.shadowBlur = 0;
    } else {
      const q = (p - fallEnd) / (1 - fallEnd);
      ctx.translate(f.x, f.y);
      ctx.strokeStyle = hexA(col, 1 - q); ctx.lineWidth = 6 * (1 - q) + 1;
      ctx.beginPath(); ctx.ellipse(0, 0, (30 + q * 54) * mS, (12 + q * 24) * mS, 0, 0, Math.PI * 2); ctx.stroke();
      if ((f.rank || 1) >= 3) { ctx.strokeStyle = hexA(hot, (1 - q) * 0.8); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(0, 0, (44 + q * 66) * mS, (18 + q * 30) * mS, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
    ctx.restore();
  } else if (f.kind === 'pillar') {
    const col = f.color || '#fff3b0', hot = f.hot || '#ffffff';
    const alpha = (p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75) * (f.soft ? 0.72 : 1);
    const pR = f.rank || 1;
    ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
    const w = 28 * (0.6 + Math.min(1, p * 2.4) * 0.4) * (0.78 + pR * 0.16);
    const lg = ctx.createLinearGradient(f.x - w, 0, f.x + w, 0);
    lg.addColorStop(0, hexA(col, 0)); lg.addColorStop(0.5, hexA(hot, 0.92)); lg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = lg;
    ctx.fillRect(f.x - w, f.y - 320, w * 2, 320);
    ctx.shadowColor = col; ctx.shadowBlur = 20;
    ctx.strokeStyle = hexA(hot, 0.9); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(f.x - w * 0.45, f.y - 320); ctx.lineTo(f.x - w * 0.45, f.y); ctx.moveTo(f.x + w * 0.45, f.y - 320); ctx.lineTo(f.x + w * 0.45, f.y); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = hexA(hot, 0.95); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(f.x, f.y, 20 + p * 36, 8 + p * 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(col, 0.35);
    ctx.beginPath(); ctx.ellipse(f.x, f.y, 24 + p * 28, 9 + p * 11, 0, 0, Math.PI * 2); ctx.fill();
    if (pR >= 3) {
      /* 전설 이상 — 천사 빛기둥 확장 광선 + 상승 빛 입자 */
      ctx.strokeStyle = hexA(hot, 0.65 * (1 - p)); ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) { const a2 = (i / 6) * Math.PI * 2 + p * 1.5; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a2) * (w * 0.5), f.y - 6); ctx.lineTo(f.x + Math.cos(a2) * (w * 0.5 + 26), f.y - 6 + Math.sin(a2) * 10); ctx.stroke(); }
      ctx.fillStyle = hexA(hot, 0.9);
      for (let i = 0; i < 12; i++) { const fx2 = f.x + Math.sin(i * 2.3 + p * 5) * w * 0.85, fy2 = f.y - 20 - ((p * 240 + i * 27) % 240); ctx.beginPath(); ctx.arc(fx2, fy2, 2.4 + (i % 2) * 1.4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  } else if (f.kind === 'frost') {
    const r = f.r || 160;
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.strokeStyle = hexA(f.color || '#7fd3ff', 1 - p); ctx.lineWidth = 6 * (1 - p) + 1;
    ctx.beginPath(); ctx.ellipse(0, 0, r * (0.3 + p * 0.7), r * (0.3 + p * 0.7) * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(f.hot || '#eafaff', (1 - p) * 0.8);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + p * 0.6; const d = (0.25 + p * 0.75) * r;
      const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.42 - p * 16;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + 1.57);
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(5, 4); ctx.lineTo(0, 10); ctx.lineTo(-5, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (f.kind === 'quake') {
    const r = f.r || 85;
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.strokeStyle = hexA(f.color || '#d8a15a', 1 - p); ctx.lineWidth = 5 * (1 - p) + 1;
    ctx.beginPath(); ctx.ellipse(0, 0, r * (0.25 + p * 0.8), r * (0.25 + p * 0.8) * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hexA(f.dark || '#7a4a1e', (1 - p) * 0.85); ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3; const r0 = r * 0.18 * (1 - p * 0.2), r1 = r * (0.4 + p * 0.6);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.5);
      ctx.lineTo(Math.cos(a + 0.12) * (r0 + r1) * 0.5, Math.sin(a + 0.12) * (r0 + r1) * 0.25);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.5); ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'blade' || f.kind === 'storm') {
    const r = f.r || 160; const alpha = 1 - p;
    const col = f.color || '#96dcff';
    const arms = f.kind === 'storm' ? 4 : 3;
    ctx.save(); ctx.translate(f.x, f.y - 18); ctx.lineCap = 'round';
    for (let i = 0; i < arms; i++) {
      const a = p * Math.PI * 4 + (i / arms) * Math.PI * 2;
      ctx.strokeStyle = hexA(col, 0.75 * alpha); ctx.lineWidth = 9 * (1 - p * 0.4);
      ctx.shadowColor = col; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.ellipse(0, 0, r * (0.55 + p * 0.42), r * (0.55 + p * 0.42) * 0.62, 0, a, a + 0.9); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(255,255,255,${0.85 * alpha})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, r * (0.62 + p * 0.4), r * (0.62 + p * 0.4) * 0.62, 0, a + 0.1, a + 0.55); ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'void') {
    const r = f.r || 170; const alpha = 1 - p;
    const col = f.color || '#b48cff';
    ctx.save(); ctx.translate(f.x, f.y);
    const rg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * (0.4 + p * 0.65));
    rg.addColorStop(0, hexA('#2a1050', 0.75 * alpha)); rg.addColorStop(0.6, hexA(col, 0.35 * alpha)); rg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(0, 0, r * (0.4 + p * 0.65), r * (0.4 + p * 0.65) * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexA(col, alpha); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 0, r * (0.35 + p * 0.7), r * (0.35 + p * 0.7) * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'star') {
    const r = f.r || 190; const alpha = 1 - p;
    ctx.save(); ctx.translate(f.x, f.y);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + p * 1.2; const d = r * (0.25 + p * 0.72);
      const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.62;
      ctx.fillStyle = hexA(f.hot || '#ffffff', alpha);
      ctx.shadowColor = f.color; ctx.shadowBlur = 12;
      const s = 8 * (1 - p * 0.4);
      ctx.beginPath(); ctx.moveTo(x, y - s * 2); ctx.lineTo(x + s * 0.5, y); ctx.lineTo(x, y + s * 2); ctx.lineTo(x - s * 0.5, y); ctx.closePath(); ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = hexA(f.color || '#9be7ff', alpha); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, r * (0.3 + p * 0.72), r * (0.3 + p * 0.72) * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'buff') {
    const alpha = 1 - p;
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.strokeStyle = hexA(f.color || '#ffb15c', alpha * 0.9); ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = -30 + i * 12, y0 = -6 - p * 40 - (i % 2) * 14;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 - 22); ctx.moveTo(x - 6, y0 - 16); ctx.lineTo(x, y0 - 22); ctx.lineTo(x + 6, y0 - 16); ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'shield') {
    const alpha = 1 - p * 0.9;
    ctx.save(); ctx.translate(f.x, f.y);
    const r = 46 + p * 14;
    ctx.strokeStyle = hexA(f.color || '#ffe9a0', alpha); ctx.lineWidth = 5; ctx.shadowColor = f.color || '#ffe9a0'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.12, Math.PI * 0.88, false); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.8})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r + 6, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'shieldHit') {
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 40 + p * 12, -1.2, 1.0); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'control') {
    const r = (f.r || 180) * (0.25 + p * 0.75); const alpha = 1 - p * 0.85;
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.strokeStyle = hexA(f.color || '#b48cff', alpha); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(f.color || '#b48cff', alpha * 0.45);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2; const x = Math.cos(a) * r * 0.82, y = Math.sin(a) * r * 0.45;
      ctx.fillRect(x - 5, y - 10, 10, 20);
    }
    ctx.restore();
  } else if (f.kind === 'ringwave') {
    /* 영웅 이상 시전 이중·삼중 충격파 */
    const alpha = (1 - p) * (1 - p * 0.2);
    const rr2 = (f.r || 60) * (0.3 + p * 0.95);
    ctx.save(); ctx.translate(f.x, f.y);
    const rings = f.thin ? 1 : 1 + Math.max(0, (f.rank || 1) - 1);
    for (let i = 0; i < rings; i++) {
      const q = rr2 * (1 - i * 0.27);
      ctx.strokeStyle = hexA(i === 0 ? (f.hot || '#ffffff') : f.color, alpha * (i === 0 ? 0.95 : 0.6));
      ctx.lineWidth = (i === 0 ? 4.4 : 2.6) * (1 - p * 0.5);
      ctx.shadowColor = f.color; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(0, 0, q, q * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'magic_circle') {
    /* 전설 이상 — 속성 다중 마법진 (회전 룬 링 + 속성 문양) */
    const el = f.el || 'physical', col = f.color || '#d8b384', hot = f.hot || '#ffffff';
    const rank = f.rank || 3;
    const env = p < 0.16 ? p / 0.16 : 1 - Math.pow(Math.max(0, (p - 0.55) / 0.45), 1.6);
    const alpha = clamp(env, 0, 1);
    const R = f.r || 90;
    const grow = 0.72 + 0.28 * (1 - Math.pow(1 - Math.min(1, p / 0.3), 2));
    const rot = p * (el === 'wind' || el === 'void' || el === 'star' ? 3.2 : 1.9) + (f.seed || 0);
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = alpha;
    ctx.scale(1, 0.55);
    const rg = ctx.createRadialGradient(0, 0, R * 0.06, 0, 0, R * grow);
    rg.addColorStop(0, hexA(hot, 0.26)); rg.addColorStop(0.55, hexA(col, 0.18)); rg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, R * grow, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = col; ctx.shadowBlur = 16;
    const rings = rank + 1;
    for (let i = 0; i < rings; i++) {
      const q = R * grow * (1 - i * 0.16);
      ctx.strokeStyle = hexA(i % 2 ? hot : col, 0.9 - i * 0.12);
      ctx.lineWidth = (i === 0 ? 4.4 : 2.6);
      ctx.setLineDash(i === 0 ? [] : i % 2 ? [11, 8] : [3, 7]);
      ctx.lineDashOffset = rot * 30 * (i % 2 ? -1 : 1);
      ctx.beginPath(); ctx.arc(0, 0, q, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (rank >= 3) {
      const ticks = 24;
      ctx.strokeStyle = hexA(hot, 0.9); ctx.lineWidth = 2.4;
      for (let i = 0; i < ticks; i++) {
        const a2 = (i / ticks) * Math.PI * 2 - rot * 0.6; const big = i % 3 === 0;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a2) * R * grow * 0.9, Math.sin(a2) * R * grow * 0.9);
        ctx.lineTo(Math.cos(a2) * R * grow * (big ? 0.79 : 0.845), Math.sin(a2) * R * grow * (big ? 0.79 : 0.845));
        ctx.stroke();
      }
    }
    for (let k = 0; k < (rank >= 4 ? 3 : rank >= 3 ? 2 : 1); k++) {
      ctx.save(); ctx.rotate(rot * (k % 2 ? -1 : 1) + k * 2.1);
      drawSigil(ctx, el, R * grow * (0.6 - k * 0.14), col, hot, 0.95, 0, 2.8);
      ctx.restore();
    }
    ctx.restore();
  } else if (f.kind === 'celestial_circle') {
    /* 초월 — 거대 천체·성운 마법진 회전 */
    const col = f.color || '#9be7ff', hot = f.hot || '#ffffff', el = f.el || 'star';
    const env = p < 0.12 ? p / 0.12 : 1 - Math.pow(Math.max(0, (p - 0.62) / 0.38), 1.5);
    const alpha = clamp(env, 0, 1);
    const R = (f.r || 150) * (0.55 + 0.45 * Math.min(1, p / 0.25));
    const rot = p * 2.8 + (f.seed || 0);
    const seedR = (k) => { const x = Math.sin(k * 12.9898 + (f.seed || 0)) * 43758.5453; return x - Math.floor(x); };
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = alpha;
    const halo = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.55);
    halo.addColorStop(0, hexA(hot, 0.4)); halo.addColorStop(0.35, hexA(col, 0.3)); halo.addColorStop(0.75, hexA(col, 0.1)); halo.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, R * 1.55, 0, Math.PI * 2); ctx.fill();
    ctx.scale(1, 0.86);
    ctx.save(); ctx.rotate(rot * 0.55);
    ctx.shadowColor = col; ctx.shadowBlur = 14;
    for (let arm = 0; arm < 4; arm++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = hexA(arm % 2 ? hot : col, 0.55); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const k = i / 24, ang = k * 4.4, rr2 = R * (0.1 + k * 0.82);
        const px2 = Math.cos(ang) * rr2, py2 = Math.sin(ang) * rr2;
        if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.shadowBlur = 0;
    ctx.fillStyle = hexA(hot, 0.95);
    for (let i = 0; i < 46; i++) {
      const a2 = seedR(i) * Math.PI * 2 + rot * 0.3, d = R * (0.12 + seedR(i + 40) * 0.92);
      const tw = 0.5 + 0.5 * Math.sin(S.time * 6 + i * 1.7);
      ctx.globalAlpha = alpha * (0.35 + tw * 0.65);
      const sz = 1.4 + seedR(i + 80) * 2.6;
      ctx.beginPath(); ctx.arc(Math.cos(a2) * d, Math.sin(a2) * d, sz, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = hexA(hot, 0.85); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 2; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -rot * 40;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const a2 = rot * (1.1 + i * 0.5) + i * 2.1;
      ctx.fillStyle = hexA(i ? col : hot, 0.95); ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(Math.cos(a2) * R * 0.84, Math.sin(a2) * R * 0.84, 7 - i * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    for (let k = 0; k < 3; k++) {
      ctx.save(); ctx.rotate(rot * (k % 2 ? -0.8 : 0.8) + k * 2.09);
      drawSigil(ctx, el, R * (0.62 - k * 0.15), col, hot, 0.92, 0, 3);
      ctx.restore();
    }
    ctx.strokeStyle = hexA(hot, 0.9); ctx.lineWidth = 3;
    for (let i = 0; i < 36; i++) {
      const a2 = (i / 36) * Math.PI * 2 - rot * 0.5; const big = i % 3 === 0;
      ctx.beginPath(); ctx.moveTo(Math.cos(a2) * R * 1.02, Math.sin(a2) * R * 1.02); ctx.lineTo(Math.cos(a2) * R * (big ? 1.11 : 1.075), Math.sin(a2) * R * (big ? 1.11 : 1.075)); ctx.stroke();
    }
    ctx.restore();
    /* 천체 중앙에서 내리쬐는 빛줄기 */
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = alpha;
    const lg = ctx.createLinearGradient(0, -R * 0.9, 0, R * 1.35);
    lg.addColorStop(0, hexA(hot, 0.5)); lg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.moveTo(-R * 0.12, -R * 0.75); ctx.lineTo(-R * 0.42, R * 1.4); ctx.lineTo(R * 0.42, R * 1.4); ctx.lineTo(R * 0.12, -R * 0.75); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (f.kind === 'aura') {
    /* 전설 이상 시전 오라 — 상승 빛기둥 */
    const alpha = p < 0.15 ? p / 0.15 : 1 - Math.pow((p - 0.15) / 0.85, 1.6);
    const col = f.color || '#ffe58a', hot = f.hot || '#ffffff';
    const R = f.r || (f.rank >= 4 ? 70 : 54);
    const hh = (f.big ? 300 : 210) * (0.6 + 0.4 * Math.min(1, p * 2.5));
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = clamp(alpha, 0, 1);
    const lg = ctx.createLinearGradient(0, -hh, 0, 0);
    lg.addColorStop(0, hexA(col, 0)); lg.addColorStop(0.55, hexA(col, 0.2)); lg.addColorStop(1, hexA(hot, 0.46));
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.moveTo(-R * 0.35, 0); ctx.lineTo(-R, -hh); ctx.lineTo(R, -hh); ctx.lineTo(R * 0.35, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = hexA(hot, 0.55); ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) { const xx = i * R * 0.28; ctx.beginPath(); ctx.moveTo(xx, 0); ctx.lineTo(xx + i * 5, -hh); ctx.stroke(); }
    ctx.strokeStyle = hexA(hot, 0.85); ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(hot, 0.9);
    for (let i = 0; i < 10; i++) { const xx = Math.sin(i * 2.7 + p * 9) * R * 0.8, yy = -((p * 260 + i * 41) % 260); ctx.beginPath(); ctx.arc(xx, yy, 2.2 + (i % 2) * 1.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } else if (f.kind === 'holy_rune') {
    /* 성광 회전 룬 링 (치유·보호막·성광 공통) */
    const env = p < 0.15 ? p / 0.15 : 1 - Math.pow(Math.max(0, (p - 0.5) / 0.5), 1.6);
    const R = (f.r || 60) * (0.6 + 0.4 * Math.min(1, p / 0.25));
    const rot = p * 2.2 + (f.seed || 0);
    const col = f.color || '#fff3b0', hot = f.hot || '#ffffff';
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = clamp(env, 0, 1);
    ctx.strokeStyle = hexA(col, 0.95); ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hexA(hot, 0.9); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.72, R * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([6, 8]); ctx.lineDashOffset = -rot * 22;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.88, R * 0.37, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.scale(1, 0.42); ctx.rotate(rot * 0.6);
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -R * 0.32); ctx.lineTo(0, -R * 0.7); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.arc(0, 0, R * 0.52, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = hexA(hot, 0.9);
    for (let i = 0; i < 8; i++) { const xx = Math.sin(i * 1.9 + rot) * R * 0.7, yy = -((p * 120 + i * 23) % 120); ctx.beginPath(); ctx.arc(xx, yy, 2 + (i % 2) * 1.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } else if (f.kind === 'hex_dome') {
    /* 육각 성광 쉴드 돔 */
    const env = p < 0.12 ? p / 0.12 : 1 - Math.pow((p - 0.55) / 0.45, 1.5);
    const R = (f.r || 56) * (0.75 + 0.25 * Math.min(1, p / 0.22));
    const col = f.color || '#ffe9a0', hot = f.hot || '#ffffff';
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = clamp(env, 0, 1);
    ctx.shadowColor = col; ctx.shadowBlur = 16;
    for (let k = 0; k < 2; k++) {
      const rr2 = R * (1 - k * 0.16), rt = k * 0.52 + p * (k ? -0.8 : 0.5);
      ctx.strokeStyle = hexA(k ? hot : col, k ? 0.85 : 1); ctx.lineWidth = k ? 2 : 4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a2 = (i / 6) * Math.PI * 2 + rt; const x2 = Math.cos(a2) * rr2, y2 = Math.sin(a2) * rr2 * 0.92; if (i === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2); }
      ctx.closePath(); ctx.stroke();
    }
    ctx.shadowBlur = 0; ctx.strokeStyle = hexA(hot, 0.35); ctx.lineWidth = 1.4;
    const g = R * 0.42;
    for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) {
      ctx.save(); ctx.translate(q * g * 1.5, w * g * 1.5 + (q % 2 ? g * 0.75 : 0));
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a2 = (i / 6) * Math.PI * 2; ctx.lineTo(Math.cos(a2) * g * 0.5, Math.sin(a2) * g * 0.5); } ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = hexA(hot, (1 - p) * 0.8); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, R * (1.04 + p * 0.24), R * (1.04 + p * 0.24) * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'hex_flake') {
    /* 육각 눈꽃 결정 (빙옥 감옥·빙결 봉쇄) */
    const env = p < 0.2 ? p / 0.2 : 1 - Math.pow((p - 0.56) / 0.44, 1.6);
    const R = (f.r || 30) * (0.5 + 0.5 * Math.min(1, p / 0.3));
    const rot = (f.seed || 0) + p * 0.9;
    const col = f.color || '#7fd3ff', hot = f.hot || '#eafaff';
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = clamp(env, 0, 1);
    ctx.strokeStyle = hexA(hot, 0.95); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 10;
    for (let i = 0; i < 6; i++) {
      const a2 = rot + (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a2) * R, Math.sin(a2) * R); ctx.stroke();
      for (const k of [0.55, 0.8]) {
        const bx = Math.cos(a2) * R * k, by = Math.sin(a2) * R * k;
        for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a2 + s2 * 1.0) * R * 0.24, by + Math.sin(a2 + s2 * 1.0) * R * 0.24); ctx.stroke(); }
      }
    }
    ctx.fillStyle = hexA(hot, 0.5);
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const a2 = rot + 1.05 + (i / 6) * Math.PI * 2; ctx.lineTo(Math.cos(a2) * R * 0.24, Math.sin(a2) * R * 0.24); } ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (f.kind === 'shock_ring') {
    /* 지면 충격파 링 (물리·대지·번개) */
    const alpha = 1 - p;
    const rr2 = (f.r || 70) * (0.25 + p * 0.95);
    const rings = f.thin ? 1 : 1 + Math.max(0, (f.rank || 1) - 1);
    ctx.save(); ctx.translate(f.x, f.y);
    for (let i = 0; i < rings; i++) {
      const q = rr2 * (1 - i * 0.24);
      ctx.strokeStyle = hexA(i ? f.color : (f.hot || '#ffffff'), alpha * (i ? 0.55 : 0.95));
      ctx.lineWidth = (i ? 2.4 : 4.4) * (1 - p * 0.5);
      ctx.beginPath(); ctx.ellipse(0, 0, q, q * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (f.el === 'earth' || f.el === 'physical') {
      ctx.strokeStyle = hexA(f.hot || '#ffe6b0', alpha * 0.85); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a2 = (i / 8) * Math.PI * 2 + (f.seed || 0);
        const r0 = rr2 * 0.4, r1 = rr2 * (0.9 + (i % 2) * 0.16);
        ctx.beginPath(); ctx.moveTo(Math.cos(a2) * r0, Math.sin(a2) * r0 * 0.5); ctx.lineTo(Math.cos(a2 + 0.1) * r1, Math.sin(a2 + 0.1) * r1 * 0.5); ctx.lineTo(Math.cos(a2 - 0.06) * (r1 + 10), Math.sin(a2 - 0.06) * (r1 + 10) * 0.5); ctx.stroke();
      }
    } else if (f.el === 'bolt') {
      ctx.strokeStyle = hexA(f.hot || '#fffbe0', alpha * 0.95); ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
      for (let i = 0; i < 10; i++) {
        const a2 = (i / 10) * Math.PI * 2; const q = rr2 * (0.92 + (i % 2) * 0.14);
        ctx.beginPath(); ctx.moveTo(Math.cos(a2) * q, Math.sin(a2) * q * 0.5); ctx.lineTo(Math.cos(a2 + 0.09) * q * 1.06, Math.sin(a2 + 0.09) * q * 0.5 * 1.06); ctx.stroke();
      }
    }
    ctx.restore();
  } else if (f.kind === 'void_swirl') {
    /* 공허·성운 — 보라 블랙홀 소용돌이 (흡인 링) */
    const env = p < 0.15 ? p / 0.15 : 1 - Math.pow((p - 0.5) / 0.5, 1.5);
    const R = (f.r || 150) * (0.4 + p * 0.6);
    const col = f.color || '#b48cff', hot = f.hot || '#e8dcff';
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 0.62); ctx.globalAlpha = clamp(env, 0, 1);
    const g = ctx.createRadialGradient(0, 0, R * 0.05, 0, 0, R);
    g.addColorStop(0, 'rgba(12,4,28,.92)'); g.addColorStop(0.42, 'rgba(30,10,60,.56)'); g.addColorStop(0.7, hexA(col, 0.45)); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexA(hot, 0.85); ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let i = 0; i <= 26; i++) {
        const k = i / 26; const ang = arm * (Math.PI * 2 / 3) - p * 7 + k * 3.4; const d = R * (1.02 - k * 0.9);
        if (i === 0) ctx.moveTo(Math.cos(ang) * d, Math.sin(ang) * d); else ctx.lineTo(Math.cos(ang) * d, Math.sin(ang) * d);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'star_shower') {
    /* 성운 — 별똥별 낙하 */
    const alpha = 1 - Math.pow(p, 2);
    const R = f.r || 180;
    const col = f.color || '#9be7ff', hot = f.hot || '#ffffff';
    const seedR = (k) => { const x = Math.sin(k * 12.9898 + (f.seed || 0)) * 43758.5453; return x - Math.floor(x); };
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = hexA(hot, 0.95);
    for (let i = 0; i < 14; i++) {
      const a2 = seedR(i) * Math.PI * 2, d = R * (0.2 + seedR(i + 20) * 0.8);
      const dst = p * (0.7 + seedR(i + 50) * 0.35);
      const tx = Math.cos(a2) * d, ty = Math.sin(a2) * d * 0.6;
      const sx2 = tx - Math.cos(a2) * 90 * (1 - dst), sy2 = ty - 130 * (1 - dst);
      ctx.strokeStyle = hexA(col, 0.85); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx2, sy2); ctx.lineTo(tx, ty); ctx.stroke();
      star4(ctx, tx, ty, 5 + seedR(i + 90) * 4, p * 3 + i);
    }
    ctx.restore();
  } else if (f.kind === 'bolt_arc') {
    /* 번개 — 지면 감전 파동 (짧은 전류 아크 다수) */
    const alpha = 1 - p;
    const R = f.r || 70;
    ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = hexA(f.hot || '#fffbe0', 0.95); ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.shadowColor = f.color; ctx.shadowBlur = 10;
    const seedR = (k) => { const x = Math.sin(k * 78.233 + (f.seed || 0)) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 4; i++) {
      const a0 = seedR(i) * Math.PI * 2 + p * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * R * 0.5, Math.sin(a0) * R * 0.5 * 0.55);
      for (let k = 1; k <= 5; k++) {
        const a2 = a0 + k * 0.16; const rr2 = R * (0.5 + k * 0.1 + (seedR(i * 9 + k) - 0.5) * 0.16);
        ctx.lineTo(Math.cos(a2) * rr2 + (seedR(i + k + 3) - 0.5) * 14, Math.sin(a2) * rr2 * 0.55 + (seedR(i + k + 7) - 0.5) * 10);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (f.kind === 'impact_el') {
    drawImpactEl(ctx, f, p);
  }
}

function drawProjectile(ctx, pr) {
  const t = S.time, sk = pr.sk;
  const col = sk.color, hot = sk.hot || '#ffffff';
  const pR = sk.rank || 1;
  const pS = 0.85 + pR * 0.14;                 // v12: 등급이 높을수록 커지는 투사체
  ctx.save();
  ctx.translate(pr.x, pr.y);
  ctx.rotate(pr.dir);
  ctx.shadowColor = col; ctx.shadowBlur = 16 + pR * 4;
  if (pR >= 2) {
    /* 영웅 이상 — 뒤따르는 속성 꼬리 링 */
    ctx.save(); ctx.rotate(-pr.dir);
    ctx.strokeStyle = hexA(col, 0.55); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 17 * pS + 5 + Math.sin(t * 22) * 1.6, 0, Math.PI * 2); ctx.stroke();
    if (pR >= 3) { ctx.setLineDash([5, 5]); ctx.strokeStyle = hexA(hot, 0.6); ctx.beginPath(); ctx.arc(0, 0, 17 * pS + 11 + Math.sin(t * 16) * 2, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  }
  ctx.scale(pS, pS);
  if (pr.kind === 'fire') {
    const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, 17);
    rg.addColorStop(0, '#fff8d8'); rg.addColorStop(0.4, '#ffd166'); rg.addColorStop(0.8, '#ff7a2a'); rg.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,150,60,.55)';
    ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(-34 - Math.sin(t * 30) * 4, 0); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill();
  } else if (pr.kind === 'ice') {
    ctx.fillStyle = hot; ctx.strokeStyle = col; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-2, -7); ctx.lineTo(-10, 0); ctx.lineTo(-2, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(160,225,255,.5)'; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-30, 0); ctx.lineTo(-8, 3); ctx.closePath(); ctx.fill();
  } else if (pr.kind === 'rock') {
    ctx.rotate(t * 10);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#b98a56'; ctx.strokeStyle = '#6a4520'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-13, -9); ctx.lineTo(6, -14); ctx.lineTo(15, -2); ctx.lineTo(8, 12); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(240,210,160,.6)'; ctx.beginPath(); ctx.ellipse(-3, -5, 5, 3, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (pr.kind === 'void') {
    ctx.fillStyle = '#1c0f33'; ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(210,180,255,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 7, t * 4, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = hot;
    const sp = 10 + Math.sin(t * 20 + pr.seed) * 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const rr2 = i % 2 ? sp * 0.42 : sp * 1.25; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(160,235,255,.45)'; ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-32, 0); ctx.lineTo(-9, 4); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawParticle(ctx, p) {
  const a = 1 - p.age / p.life;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(p.x, p.y);
  if (p.kind === 'leaf') {
    ctx.rotate(p.rot + p.age * 6);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.ellipse(0, 0, p.s * 1.6, p.s * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'dust') {
    /* 발밑 흙먼지 — 부드럽게 피어오르며 사라지는 먼지 구름 */
    ctx.rotate(0);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(0, 0, p.s * (1.4 + (1 - a) * 1.8), 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'ember') {
    /* 불티 — 깜빡이며 피어오르는 불꽃 알갱이 */
    ctx.rotate(0);
    const fl = 0.65 + 0.35 * Math.sin(p.age * 34 + p.rot * 3);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(0, 0, p.s * 0.8 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * 0.35;
    ctx.beginPath(); ctx.arc(0, 0, p.s * 1.9 * fl, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'hex') {
    /* 육각 눈꽃 결정 */
    ctx.rotate(p.rot + p.age * 3);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const ang = i * Math.PI / 3; ctx.lineTo(Math.cos(ang) * p.s * 1.55, Math.sin(ang) * p.s * 1.55); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); for (let i = 0; i < 3; i++) { const ang = i * Math.PI / 3; ctx.moveTo(-Math.cos(ang) * p.s * 1.4, -Math.sin(ang) * p.s * 1.4); ctx.lineTo(Math.cos(ang) * p.s * 1.4, Math.sin(ang) * p.s * 1.4); } ctx.stroke();
  } else if (p.kind === 'shard') {
    /* 암석·파편 조각 */
    ctx.rotate(p.rot + p.age * 4);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.moveTo(-p.s * 1.4, -p.s * 0.7); ctx.lineTo(p.s * 1.5, -p.s * 1.0); ctx.lineTo(p.s * 1.1, p.s * 1.1); ctx.lineTo(-p.s * 1.2, p.s * 0.8); ctx.closePath(); ctx.fill();
  } else if (p.kind === 'star') {
    /* 별가루 — 반짝이는 4각 스파클 */
    ctx.rotate(p.rot + p.age * 2.4);
    ctx.fillStyle = p.color;
    const s2 = p.s * (0.7 + a * 0.8);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2; const rr2 = i % 2 ? s2 * 0.36 : s2 * 1.9; ctx.lineTo(Math.cos(ang) * rr2, Math.sin(ang) * rr2); }
    ctx.closePath(); ctx.fill();
  } else {
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    const s = p.s * (0.6 + a * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, -s * 2); ctx.quadraticCurveTo(0, 0, s * 2, 0); ctx.quadraticCurveTo(0, 0, 0, s * 2); ctx.quadraticCurveTo(0, 0, -s * 2, 0); ctx.quadraticCurveTo(0, 0, 0, -s * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloat(ctx, f) {
  const p = f.age / f.life;
  const alpha = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
  const rise = (f.kind === 'info' || f.kind === 'skill' ? 30 : f.kind === 'critM' || f.kind === 'dmgM' ? 42 : 54) * (1 - Math.pow(1 - p, 2.2));
  const pop = p < 0.16 ? 0.62 + (p / 0.16) * 0.5 : 1.12 - Math.min(0.12, (p - 0.16) * 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(f.x, f.y - rise);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (f.kind === 'critM') {
    /* v16: 초월 기본 공격 치명타 — 골드 그라데이션 CRITICAL 라벨 + 큰 데미지 숫자 */
    ctx.scale(pop * 1.08, pop * 1.08);
    ctx.rotate(-0.05);
    ctx.font = '400 18px "Jua", sans-serif';
    ctx.lineWidth = 6.5; ctx.strokeStyle = '#3a0c0c';
    ctx.strokeText('CRITICAL', -3, -17);
    const g0 = ctx.createLinearGradient(0, -31, 0, -6);
    g0.addColorStop(0, '#fff7c2'); g0.addColorStop(0.45, '#ffc24a'); g0.addColorStop(1, '#d9861e');
    ctx.fillStyle = g0; ctx.fillText('CRITICAL', -3, -17);
    ctx.font = '400 30px "Jua", sans-serif';
    ctx.lineWidth = 8; ctx.strokeStyle = '#3a0c0c'; ctx.strokeText(f.text, 0, 12);
    ctx.lineWidth = 2.6; ctx.strokeStyle = '#fff3e0'; ctx.strokeText(f.text, 0, 12);
    ctx.fillStyle = '#ffffff'; ctx.fillText(f.text, 0, 12);
  } else if (f.kind === 'dmgM') {
    /* v16: 초월 기본 공격 일반타 — 또렷한 큰 숫자 */
    ctx.scale(pop * 1.04, pop * 1.04);
    ctx.font = '400 24px "Jua", sans-serif';
    ctx.lineWidth = 5.6; ctx.strokeStyle = '#3a0c0c'; ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = '#fffdf2'; ctx.fillText(f.text, 0, 0);
  } else if (f.kind === 'crit') {
    ctx.scale(pop, pop);
    ctx.rotate(-0.06);
    ctx.font = '400 19px "Jua", sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = '#5a2a0a';
    ctx.strokeText('CRIT!', -9, -15);
    const g = ctx.createLinearGradient(0, -28, 0, -2);
    g.addColorStop(0, '#fff6a8'); g.addColorStop(0.5, '#ffc24a'); g.addColorStop(1, '#e8651e');
    ctx.fillStyle = g; ctx.fillText('CRIT!', -9, -15);
    ctx.font = '400 27px "Jua", sans-serif';
    ctx.lineWidth = 6.5; ctx.strokeStyle = '#203a66'; ctx.strokeText(f.text, 0, 10);
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.strokeText(f.text, 0, 10);
    ctx.fillStyle = '#ffffff'; ctx.fillText(f.text, 0, 10);
  } else if (f.kind === 'dmg') {
    ctx.scale(pop, pop);
    ctx.font = '400 20px "Jua", sans-serif';
    ctx.lineWidth = 4.6; ctx.strokeStyle = '#3a2616'; ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = '#fffdf2'; ctx.fillText(f.text, 0, 0);
  } else if (f.kind === 'hurt') {
    ctx.scale(pop, pop);
    ctx.font = '400 20px "Jua", sans-serif';
    ctx.lineWidth = 4.6; ctx.strokeStyle = '#531410'; ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = '#ff8672'; ctx.fillText(f.text, 0, 0);
  } else if (f.kind === 'heal') {
    ctx.scale(pop, pop);
    ctx.font = '400 20px "Jua", sans-serif';
    ctx.lineWidth = 4.6; ctx.strokeStyle = '#1e5a22'; ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = '#c4ff8c'; ctx.fillText(f.text, 0, 0);
  } else if (f.kind === 'skill') {
    ctx.font = '400 15px "Jua", sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(24,40,20,.85)'; ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color || '#ffffff'; ctx.fillText(f.text, 0, 0);
  } else {
    ctx.scale(pop, pop);
    ctx.font = '400 16px "Jua", sans-serif';
    ctx.lineWidth = 4.4; ctx.strokeStyle = '#3a2616'; ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = '#ffe27a'; ctx.fillText(f.text, 0, 0);
  }
  ctx.restore();
}

/* v12: 초월 스킬 시전 연출 — 짧은 화면 암전(비네팅) + 스포트라이트 + 섬광 (스크린 좌표) */
function drawCine(ctx, vw, vh) {
  const s = S;
  if (s.cine) {
    const c = s.cine;
    const p = clamp(c.t / c.dur, 0, 1);
    const env = p < 0.14 ? p / 0.14 : p < 0.62 ? 1 : Math.max(0, 1 - (p - 0.62) / 0.38);
    const sx = c.x - s.cam.x + vw / 2, sy = c.y - s.cam.y + vh / 2;
    const g = ctx.createRadialGradient(sx, sy, 12, sx, sy, Math.max(vw, vh) * 0.95);
    g.addColorStop(0, `rgba(8,5,18,${0.02 * env})`);
    g.addColorStop(0.2, `rgba(8,5,18,${0.3 * env})`);
    g.addColorStop(0.5, `rgba(8,5,18,${0.62 * env})`);
    g.addColorStop(1, `rgba(8,5,18,${0.82 * env})`);
    ctx.save();
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    /* 스포트라이트 링 + 위에서 내리쬐는 빛줄기 */
    const col = c.color || '#ffe58a';
    const spot = ctx.createRadialGradient(sx, sy, 4, sx, sy, 78 + env * 20);
    spot.addColorStop(0, hexA(col, 0.32 * env)); spot.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = spot; ctx.beginPath(); ctx.arc(sx, sy, 78 + env * 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexA(col, 0.55 * env); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(sx, sy, 72 + env * 12, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(col, 0.1 * env);
    ctx.beginPath(); ctx.moveTo(sx - 22, sy - 50); ctx.lineTo(sx - 96, 0); ctx.lineTo(sx + 96, 0); ctx.lineTo(sx + 22, sy - 50); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (s.flash) {
    const fl = s.flash;
    const p = clamp(fl.t / fl.dur, 0, 1);
    ctx.save();
    ctx.fillStyle = hexA(fl.color || '#ffffff', Math.pow(1 - p, 1.6) * 0.6);
    ctx.fillRect(0, 0, vw, vh);
    ctx.restore();
  }
}

function drawAmbient(ctx, vw, vh, time) {
  const T = S.T;
  const type = T.ambientType;
  ctx.save();
  for (const a of S.ambient) {
    const tw = 0.6 + 0.4 * Math.sin(a.ph * 2.4);
    if (type === 'leaf') {
      ctx.save();
      ctx.translate(a.x, a.y + Math.sin(a.ph) * 6); ctx.rotate(a.rot);
      ctx.globalAlpha = 0.55 * tw;
      ctx.fillStyle = T.ambient;
      ctx.beginPath(); ctx.ellipse(0, 0, a.s * 1.5, a.s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (type === 'snow') {
      ctx.globalAlpha = 0.8 * tw;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(a.x, a.y, a.s * 0.45, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'ember') {
      ctx.globalAlpha = 0.8 * tw;
      ctx.fillStyle = '#ffb15c';
      ctx.shadowColor = '#ff7a2a'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(a.x, a.y - Math.sin(a.ph) * 8, a.s * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.globalAlpha = 0.7 * tw;
      ctx.fillStyle = '#ffffff';
      ctx.translate(a.x, a.y); ctx.rotate(a.rot);
      const s = a.s * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -s * 2); ctx.quadraticCurveTo(0, 0, s * 2, 0); ctx.quadraticCurveTo(0, 0, 0, s * 2); ctx.quadraticCurveTo(0, 0, -s * 2, 0); ctx.quadraticCurveTo(0, 0, 0, -s * 2);
      ctx.fill();
      ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    }
  }
  ctx.restore();
}

/* ============================ v14: 필드 객체 드로잉 (청크 자연물 · 랜드마크 구조물) ============================ */
function drawFieldObj(ctx, o, time) {
  const s = S;
  if (o.kind === 'tree') {
    const sp = s.spr.tree[(o.pal * 5 + (o.spr % 5)) % s.spr.tree.length];
    if (!sp) return;
    const sway = Math.sin(time * 1.05 + o.x * 0.021) * 0.014;
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(sway);
    ctx.drawImage(sp.c, -sp.ax * (o.s / 1.04), -sp.ay * (o.s / 1.04), sp.c.width * (o.s / 1.04), sp.c.height * (o.s / 1.04));
    ctx.restore();
  } else if (o.kind === 'rock') {
    const sp = s.spr.rock[(o.pal ? 6 : 0) + (o.spr % 6)];
    if (!sp) return;
    const k2 = o.s / 0.9;
    ctx.drawImage(sp.c, o.x - sp.ax * k2, o.y - sp.ay * k2, sp.c.width * k2, sp.c.height * k2);
  } else if (o.kind === 'crystal') drawCrystalObj(ctx, o, time);
  else if (o.kind === 'pillar') drawPillarObj(ctx, o);
  else if (o.kind === 'obelisk') drawObeliskObj(ctx, o, time);
  else if (o.kind === 'signpost') drawSignpostObj(ctx, o);
  else if (o.kind === 'lamp') drawLampObj(ctx, o, time);
  else if (o.kind === 'bone') drawBoneObj(ctx, o);
  else if (o.kind === 'spike') drawSpikeObj(ctx, o);
  else if (o.kind === 'arenastone') drawArenaStoneObj(ctx, o, time);
  else if (o.kind === 'totem') drawTotemObj(ctx, o, time);
  else if (o.kind === 'tablet') drawTabletObj(ctx, o, time);
  else if (o.kind === 'shrine') drawShrineObj(ctx, o, time);
  else if (o.kind === 'dock') drawDockObj(ctx, o);
}

function drawCrystalObj(ctx, o, time) {
  const s = o.s, x = o.x, y = o.y;
  const hues = [[165, 235, 255], [255, 165, 235], [195, 165, 255], [255, 232, 160]];
  const [r0, g0, b0] = hues[(o.vari || 0) % hues.length];
  const col = (a) => `rgba(${r0},${g0},${b0},${a})`;
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.8 + o.x * 0.02);
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,26,.22)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  const rg = ctx.createRadialGradient(x, y - 20 * s, 2, x, y - 20 * s, 52 * s);
  rg.addColorStop(0, col(0.28 + pulse * 0.1)); rg.addColorStop(1, col(0));
  ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(x, y - 20 * s, 46 * s, 52 * s, 0, 0, Math.PI * 2); ctx.fill();
  const spikes = [[-10, 0.62, -0.16], [9, 0.55, 0.2], [0, 1, 0]];
  for (const [dx, hk, lean] of spikes) {
    const bx = x + dx * s, h = 64 * s * hk, w = 9 * s * hk;
    ctx.save(); ctx.translate(bx, y); ctx.rotate(lean);
    const gr = ctx.createLinearGradient(-w, 0, w, 0);
    gr.addColorStop(0, `rgba(${Math.round(r0 * 0.55)},${Math.round(g0 * 0.55)},${Math.round(b0 * 0.6)},0.95)`);
    gr.addColorStop(0.5, col(0.95));
    gr.addColorStop(1, `rgba(${Math.round(r0 * 0.7)},${Math.round(g0 * 0.7)},${Math.round(b0 * 0.75)},0.95)`);
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w * 0.85, -h * 0.86); ctx.lineTo(0, -h); ctx.lineTo(w * 0.85, -h * 0.86); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.moveTo(-w * 0.4, -h * 0.1); ctx.lineTo(-w * 0.2, -h * 0.82); ctx.lineTo(w * 0.05, -h * 0.5); ctx.lineTo(-w * 0.15, -h * 0.1); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawPillarObj(ctx, o) {
  const s = o.s, x = o.x, y = o.y;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.24)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 1, 24 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a8a189'; rr(ctx, x - 21 * s, y - 13 * s, 42 * s, 15 * s, 4 * s); ctx.fill();
  ctx.strokeStyle = '#655f4c'; ctx.lineWidth = 1.6; ctx.stroke();
  const hgt = (o.tall ? 92 : 64) * s;
  const gr = ctx.createLinearGradient(x - 14 * s, 0, x + 14 * s, 0);
  gr.addColorStop(0, '#8f8871'); gr.addColorStop(0.35, '#d8d1b8'); gr.addColorStop(0.7, '#bdb69c'); gr.addColorStop(1, '#7a745f');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y - 11 * s);
  ctx.lineTo(x - 13 * s, y - 11 * s - hgt);
  if (o.broken) { ctx.lineTo(x - 5 * s, y - 18 * s - hgt); ctx.lineTo(x + 2 * s, y - 8 * s - hgt); ctx.lineTo(x + 9 * s, y - 16 * s - hgt); ctx.lineTo(x + 13 * s, y - 9 * s - hgt); }
  else ctx.lineTo(x + 13 * s, y - 11 * s - hgt);
  ctx.lineTo(x + 13 * s, y - 11 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,54,40,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(70,64,48,.32)'; ctx.lineWidth = 1.3;
  for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - 14 * s); ctx.lineTo(x + dx * s, y - 7 * s - hgt); ctx.stroke(); }
  if (!o.broken) {
    ctx.fillStyle = '#cfc8ae'; rr(ctx, x - 19 * s, y - 24 * s - hgt, 38 * s, 13 * s, 3 * s); ctx.fill();
    ctx.strokeStyle = '#655f4c'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,230,.4)'; rr(ctx, x - 16 * s, y - 23 * s - hgt, 32 * s, 3 * s, 1.5 * s); ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,160,84,.6)';
  ctx.beginPath(); ctx.ellipse(x - 9 * s, y - 22 * s, 6 * s, 3 * s, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y - 9 * s, 5 * s, 2.6 * s, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawObeliskObj(ctx, o, time) {
  const s = o.s, x = o.x, y = o.y;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.26)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 1, 22 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  const h = 96 * s, w = 13 * s;
  const gr = ctx.createLinearGradient(x - w, 0, x + w, 0);
  gr.addColorStop(0, '#3c4658'); gr.addColorStop(0.5, '#6f7d96'); gr.addColorStop(1, '#2f3747');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.72, y - h); ctx.lineTo(x, y - h - 16 * s); ctx.lineTo(x + w * 0.72, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1e2532'; ctx.lineWidth = 1.6; ctx.stroke();
  const glow = 0.55 + 0.45 * Math.sin(time * 2.2 + (o.vari || 0) + o.x * 0.01);
  ctx.strokeStyle = `rgba(255,214,110,${0.55 + glow * 0.4})`; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 30 * s); ctx.lineTo(x, y - 62 * s);
  ctx.moveTo(x - 5 * s, y - 42 * s); ctx.lineTo(x, y - 50 * s); ctx.lineTo(x + 5 * s, y - 42 * s);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,220,120,${0.12 + glow * 0.12})`;
  ctx.beginPath(); ctx.ellipse(x, y - 46 * s, 22 * s, 30 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSignpostObj(ctx, o) {
  const s = o.s, x = o.x, y = o.y;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.24)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 14 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7c4e26'; rr(ctx, x - 4.5 * s, y - 62 * s, 9 * s, 63 * s, 3 * s); ctx.fill();
  ctx.strokeStyle = '#42260f'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#a06a36';
  ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 58 * s); ctx.lineTo(x + 22 * s, y - 58 * s); ctx.lineTo(x + 33 * s, y - 47 * s); ctx.lineTo(x + 22 * s, y - 36 * s); ctx.lineTo(x - 30 * s, y - 36 * s); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe27a'; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr2 = i % 2 ? 3.2 : 7.2; ctx.lineTo(x + 2 * s + Math.cos(a) * rr2 * s, y - 47 * s + Math.sin(a) * rr2 * s); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a5a18'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.strokeStyle = '#5a3410'; ctx.lineWidth = 2; ctx.beginPath();
  ctx.moveTo(x + 15 * s, y - 52 * s); ctx.lineTo(x + 20 * s, y - 47 * s); ctx.lineTo(x + 15 * s, y - 42 * s);
  ctx.moveTo(x - 24 * s, y - 47 * s); ctx.lineTo(x - 10 * s, y - 47 * s);
  ctx.stroke();
  ctx.restore();
}

function drawLampObj(ctx, o, time) {
  const s = o.s, x = o.x, y = o.y;
  const pulse = 0.72 + 0.28 * Math.sin(time * 2.4 + o.x * 0.03);
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.22)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 12 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a4632'; rr(ctx, x - 3.4 * s, y - 70 * s, 6.8 * s, 71 * s, 3 * s); ctx.fill();
  ctx.strokeStyle = '#32261a'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#7a6044'; rr(ctx, x - 13 * s, y - 78 * s, 26 * s, 5 * s, 2 * s); ctx.fill();
  ctx.strokeStyle = '#32261a'; ctx.lineWidth = 1.2; ctx.stroke();
  const rg = ctx.createRadialGradient(x, y - 64 * s, 2, x, y - 64 * s, 46 * s);
  rg.addColorStop(0, `rgba(255,232,150,${0.34 * pulse})`); rg.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y - 64 * s, 46 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; rr(ctx, x - 6.5 * s, y - 76 * s, 13 * s, 15 * s, 4 * s); ctx.fill();
  ctx.strokeStyle = '#8a5a18'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = `rgba(255,250,220,${0.7 * pulse})`;
  ctx.beginPath(); ctx.arc(x, y - 69 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBoneObj(ctx, o) {
  const s = o.s, x = o.x, y = o.y;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.2)';
  ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 13 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e0c8'; ctx.strokeStyle = '#8a8068'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(x, y - 7 * s, 8 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a4132';
  ctx.beginPath(); ctx.arc(x - 3 * s, y - 8 * s, 1.8 * s, 0, Math.PI * 2); ctx.arc(x + 3 * s, y - 8 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8e0c8'; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 2 * s); ctx.quadraticCurveTo(x, y - 5 * s, x + 13 * s, y - 3 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 5 * s); ctx.quadraticCurveTo(x - 2 * s, y - 10 * s, x + 6 * s, y - 5 * s); ctx.stroke();
  ctx.restore();
}

function drawSpikeObj(ctx, o) {
  const s = o.s, x = o.x, y = o.y;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.24)';
  ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 12 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3c2a24'; ctx.strokeStyle = '#1e1410'; ctx.lineWidth = 1.2;
  for (const [dx, hh, lean] of [[-6, 20, -0.2], [2, 30, 0.05], [8, 18, 0.24]]) {
    ctx.beginPath();
    ctx.moveTo(x + (dx - 4) * s, y);
    ctx.lineTo(x + (dx + lean * 10) * s, y - hh * s);
    ctx.lineTo(x + (dx + 4) * s, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawArenaStoneObj(ctx, o, time) {
  const s = o.s, x = o.x, y = o.y;
  const pulse = 0.55 + 0.45 * Math.sin(time * 2 + (o.vari || 0) * 0.8);
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.28)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 2, 27 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  const gr = ctx.createLinearGradient(x - 20, y - 70 * s, x + 20, y);
  gr.addColorStop(0, '#5a4a46'); gr.addColorStop(0.55, '#3e3230'); gr.addColorStop(1, '#241c1b');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y); ctx.lineTo(x - 18 * s, y - 46 * s); ctx.lineTo(x - 6 * s, y - 62 * s);
  ctx.lineTo(x + 10 * s, y - 60 * s); ctx.lineTo(x + 20 * s, y - 40 * s); ctx.lineTo(x + 23 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1a1211'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = `rgba(255,110,70,${0.55 + pulse * 0.4})`; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 22 * s); ctx.lineTo(x, y - 36 * s); ctx.lineTo(x + 9 * s, y - 22 * s);
  ctx.moveTo(x - 6 * s, y - 30 * s); ctx.lineTo(x + 6 * s, y - 30 * s);
  ctx.stroke();
  ctx.restore();
}

function drawTotemObj(ctx, o, time) {
  const s = o.s, x = o.x, y = o.y;
  const glow = 0.55 + 0.45 * Math.sin(time * 3.2);
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.3)';
  ctx.beginPath(); ctx.ellipse(x + 4, y + 2, 30 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3226'; rr(ctx, x - 6 * s, y - 86 * s, 12 * s, 87 * s, 3 * s); ctx.fill();
  ctx.strokeStyle = '#241710'; ctx.lineWidth = 1.6; ctx.stroke();
  /* 뿔 */
  ctx.strokeStyle = '#e0d4b8'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 106 * s); ctx.quadraticCurveTo(x - 26 * s, y - 120 * s, x - 22 * s, y - 134 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10 * s, y - 106 * s); ctx.quadraticCurveTo(x + 26 * s, y - 120 * s, x + 22 * s, y - 134 * s); ctx.stroke();
  /* 해골 */
  const gr = ctx.createLinearGradient(x - 16 * s, y - 116 * s, x + 16 * s, y - 82 * s);
  gr.addColorStop(0, '#f2ead2'); gr.addColorStop(1, '#b9ae92');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.ellipse(x, y - 98 * s, 17 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a4e3a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#2a1e18';
  ctx.beginPath(); ctx.ellipse(x - 6 * s, y - 100 * s, 4 * s, 4.6 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 6 * s, y - 100 * s, 4 * s, 4.6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,90,50,${0.5 + glow * 0.5})`;
  ctx.beginPath(); ctx.arc(x - 6 * s, y - 100 * s, 1.8 * s, 0, Math.PI * 2); ctx.arc(x + 6 * s, y - 100 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 87 * s); ctx.lineTo(x, y - 92 * s); ctx.lineTo(x + 5 * s, y - 87 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(255,90,50,${0.10 + glow * 0.10})`;
  ctx.beginPath(); ctx.arc(x, y - 98 * s, 36 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawTabletObj(ctx, o, time) {
  const s = o.s, x = o.x, y = o.y;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.24)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 18 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a9a288'; ctx.strokeStyle = '#5e5846'; ctx.lineWidth = 1.8;
  rr(ctx, x - 13 * s, y - 42 * s, 26 * s, 43 * s, 5 * s); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,250,230,.35)'; rr(ctx, x - 10 * s, y - 40 * s, 20 * s, 4 * s, 2 * s); ctx.fill();
  ctx.strokeStyle = `rgba(110,220,255,${0.55 + 0.35 * Math.sin(time * 2 + o.x * 0.01)})`; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y - 30 * s); ctx.lineTo(x + 6 * s, y - 30 * s);
  ctx.moveTo(x, y - 34 * s); ctx.lineTo(x, y - 18 * s);
  ctx.moveTo(x - 5 * s, y - 22 * s); ctx.lineTo(x, y - 16 * s); ctx.lineTo(x + 5 * s, y - 22 * s);
  ctx.stroke();
  ctx.restore();
}

function drawShrineObj(ctx, o, time) {
  const s = o.s, x = o.x, y = o.y;
  const glow = 0.55 + 0.45 * Math.sin(time * 2.1 + 0.6);
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.26)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b9b29a'; ctx.strokeStyle = '#655f4c'; ctx.lineWidth = 1.6;
  rr(ctx, x - 15 * s, y - 10 * s, 30 * s, 12 * s, 3 * s); ctx.fill(); ctx.stroke();
  rr(ctx, x - 10 * s, y - 44 * s, 20 * s, 35 * s, 4 * s); ctx.fill(); ctx.stroke();
  rr(ctx, x - 15 * s, y - 52 * s, 30 * s, 9 * s, 3 * s); ctx.fill(); ctx.stroke();
  const rg = ctx.createRadialGradient(x, y - 66 * s, 2, x, y - 66 * s, 36 * s);
  rg.addColorStop(0, `rgba(150,225,255,${0.42 + glow * 0.2})`); rg.addColorStop(1, 'rgba(150,225,255,0)');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y - 66 * s, 36 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(190,240,255,${0.85 + glow * 0.15})`;
  ctx.beginPath(); ctx.arc(x, y - 66 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
}

function drawDockObj(ctx, o) {
  const s = o.s, x = o.x, y = o.y;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,14,.22)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 14 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  for (const dx of [-8, 8]) {
    ctx.fillStyle = '#7c4e26'; rr(ctx, x + dx * s - 4 * s, y - 26 * s, 8 * s, 27 * s, 3 * s); ctx.fill();
    ctx.strokeStyle = '#42260f'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#a06a36'; ctx.beginPath(); ctx.arc(x + dx * s, y - 27 * s, 5 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.strokeStyle = '#d9c08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 18 * s); ctx.quadraticCurveTo(x, y - 12 * s, x + 8 * s, y - 18 * s); ctx.stroke();
  ctx.restore();
}

/* 이정표 포탈 — 발견 시 빛나는 소용돌이 + 빛기둥, 미발견 시 흐린 석조 링 */
function drawPortal(ctx, p, time) {
  const x = p.x, y = p.y;
  ctx.save();
  if (p.discovered) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + x * 0.01);
    const rg = ctx.createRadialGradient(x, y, 4, x, y, 64);
    rg.addColorStop(0, hexA(p.color, 0.34)); rg.addColorStop(1, hexA(p.color, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(x, y, 64, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexA(p.color, 0.85); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, 36, 15, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.3})`; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(x, y, 27 + pulse * 2, 11 + pulse * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = time * 1.3 + i * Math.PI / 3;
      ctx.fillStyle = hexA(p.color, 0.85);
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 36, y + Math.sin(a) * 15, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    const bg = ctx.createLinearGradient(0, y - 130, 0, y);
    bg.addColorStop(0, hexA(p.color, 0)); bg.addColorStop(0.65, hexA(p.color, 0.16)); bg.addColorStop(1, hexA(p.color, 0.34));
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x - 14, y - 130); ctx.lineTo(x + 14, y - 130); ctx.lineTo(x + 22, y); ctx.closePath(); ctx.fill();
    /* 떠오르는 빛 입자 */
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.5 + i / 3 + p.x * 0.001) % 1;
      ctx.fillStyle = hexA(p.color, (1 - ph) * 0.7);
      ctx.beginPath(); ctx.arc(x + Math.sin(time * 2 + i * 2.1) * 16, y - ph * 90, 2.4 - ph, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(220,220,205,.55)'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.ellipse(x, y, 36, 15, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(230,230,215,.28)'; ctx.beginPath(); ctx.ellipse(x, y, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* 전설·초월 발밑 오라 링 — 전설: 은은한 속성·금빛 링 / 초월: 신성한 무지개 오로라 링 + 별가루 */
function drawPlayerAura(ctx, x, y, time, isMyth, cs, auraCol) {
  const c1 = auraCol[0], c2 = auraCol[1];
  const IA = isMyth ? MYTH_IDLE_AURA[state.char] : null;   /* v26: 캐릭터별 대기 오라 팔레트(녹테론·테오메카만, 성운 창세룡은 null → 기존 무지개) */
  ctx.save();
  const rg = ctx.createRadialGradient(x, y + 2, 4, x, y + 2, 48 * cs);
  rg.addColorStop(0, hexA(c1, 0.24)); rg.addColorStop(0.66, hexA(c1, 0.10)); rg.addColorStop(1, hexA(c1, 0));
  ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(x, y + 2, 48 * cs, 20 * cs, 0, 0, Math.PI * 2); ctx.fill();
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  ctx.strokeStyle = hexA(c1, 0.75); ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(x, y + 2, (34 + pulse * 2.5) * cs, (12.5 + pulse * 0.9) * cs, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = hexA(c2, 0.6); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(x, y + 2, (28 + pulse * 1.2) * cs, (10 + pulse * 0.4) * cs, 0, 0, Math.PI * 2); ctx.stroke();
  if (isMyth) {
    const rot = time * 0.9;
    for (let i = 0; i < 8; i++) {
      const a = rot + i * Math.PI / 4;
      const px = x + Math.cos(a) * 36 * cs, py = y + 2 + Math.sin(a) * 13 * cs;
      if (IA) {
        ctx.fillStyle = hexA(IA.stars[i % IA.stars.length], 0.65 + 0.3 * Math.sin(time * 3 + i));
      } else {
        const hh = (i * 47) % 360;
        ctx.fillStyle = `hsla(${hh}, 95%, 78%, ${0.65 + 0.3 * Math.sin(time * 3 + i)})`;
      }
      star4(ctx, px, py, 3.2, time + i);
    }
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = IA ? hexA(IA.rings[k % IA.rings.length], 0.42) : `hsla(${(time * 70 + k * 120) % 360}, 95%, 72%, 0.42)`;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(x, y + 2, (40 + k * 3.5) * cs, (14.5 + k * 1.3) * cs, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const a = time * 1.1 + i * Math.PI / 3;
      const px = x + Math.cos(a) * 33 * cs, py = y + 2 + Math.sin(a) * 12 * cs;
      ctx.fillStyle = hexA(c2, 0.5 + 0.4 * Math.sin(time * 3 + i * 1.7));
      ctx.beginPath(); ctx.arc(px, py - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/* 초월 잔상용 — 신수의 실루엣을 성운 그라디언트로 물들인 캔버스 */
function buildGhostSprite(img) {
  try {
    const size = 160;
    const c = mkCanvas(size, size), g = c.getContext('2d');
    g.drawImage(img, 0, 0, size, size);
    g.globalCompositeOperation = 'source-in';
    const gr = g.createLinearGradient(0, 0, size, size);
    gr.addColorStop(0, '#b9a6ff'); gr.addColorStop(0.5, '#7dd3fc'); gr.addColorStop(1, '#f0abfc');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    S.spr.ghost = c;
  } catch { S.spr.ghost = null; }
}

/* 이동 꼬리 — 전설: 속성/황금빛 잔광·불티 / 초월: 성운·무지개 빛 입자 */
function spawnAuraTrail(P, tier) {
  const s = S;
  if (!s) return;
  const aura = CHAR_AURA[state.char] || ['#ffe27a', '#fff2c0'];
  if (tier === 'transcendent') {
    const cols = ['#a78bfa', '#7dd3fc', '#f0abfc', '#fde68a'];
    for (let i = 0; i < 2; i++) {
      s.particles.push({
        x: P.x + (Math.random() - 0.5) * 30, y: P.y - 8 - Math.random() * 26,
        vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 24,
        life: 0.5 + Math.random() * 0.35, age: 0,
        color: cols[Math.floor(Math.random() * cols.length)],
        kind: Math.random() < 0.5 ? 'star' : 'ember', s: 2 + Math.random() * 2.4, rot: Math.random() * 6,
      });
    }
  } else {
    s.particles.push({
      x: P.x + (Math.random() - 0.5) * 22, y: P.y - 6 - Math.random() * 16,
      vx: (Math.random() - 0.5) * 26, vy: -14 - Math.random() * 18,
      life: 0.42 + Math.random() * 0.3, age: 0,
      color: Math.random() < 0.5 ? aura[0] : aura[1], kind: 'ember', s: 2 + Math.random() * 2, rot: Math.random() * 6,
    });
  }
}

/* ============================ v14: 몬스터 스폰(플레이어 주변 구역별) ============================ */
function findSpawnSpot(minD = 300, maxD = 640) {
  const s = S, P = s.player, pz = s.zoneById.plaza;
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = minD + Math.random() * (maxD - minD);
    const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (x < TILE * 2 || y < TILE * 2 || x > MAP_W - TILE * 2 || y > MAP_H - TILE * 2) continue;
    if (blocked(x, y, 18)) continue;
    if (pz && Math.hypot(x - pz.x, y - pz.y) < 230) continue; /* 광장 포탈 주변 안전지대 */
    return { x, y };
  }
  for (let r = 160; r <= 720; r += 60) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + Math.random();
      const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
      if (x < TILE * 2 || y < TILE * 2 || x > MAP_W - TILE * 2 || y > MAP_H - TILE * 2) continue;
      if (!blocked(x, y, 18)) return { x, y };
    }
  }
  return null;
}

function pickMonsterKey(x, y) {
  const pool = FIELD_POOL[S.theme] || FIELD_POOL.forest;
  const z = zoneAt(x, y);
  const zid = z ? z.id : null;
  const fracs = (zid && ZONE_POOL_FRAC[zid]) ? ZONE_POOL_FRAC[zid] : [0, 1, 2, 3];
  const idx = fracs[Math.floor(Math.random() * fracs.length)] % pool.length;
  return pool[idx];
}

function spawnNear(n, minD = 300, maxD = 640) {
  for (let i = 0; i < n; i++) {
    const sp = findSpawnSpot(minD, maxD);
    if (!sp) break;
    spawnMonster(pickMonsterKey(sp.x, sp.y), sp.x, sp.y, false, zoneTierAt(sp.x, sp.y));
  }
}

/* ============================ v14: 이정표 자동 발견 · 근처 안내 · 구역 라벨 ============================ */
function portalSaved(regionId) {
  if (PV_MODE) return []; /* v21: 스킬 미리보기에서는 본편 localStorage를 읽지 않는다 */
  try { return JSON.parse(localStorage.getItem(`eldonia-portals-${regionId}`) || '[]'); } catch { return []; }
}
function portalSave() {
  if (PV_MODE) return; /* v21: 스킬 미리보기에서는 본편 localStorage를 쓰지 않는다 */
  try { localStorage.setItem(`eldonia-portals-${S.region.id}`, JSON.stringify(S.portals.filter((p) => p.discovered).map((p) => p.id))); } catch {}
}
function updatePortals(dt) {
  const s = S, P = s.player;
  s.portalT -= dt;
  if (s.portalT > 0) return;
  s.portalT = 0.12;
  let near = null, nd = 1e9;
  for (const p of s.portals) {
    const d = Math.hypot(p.x - P.x, p.y - P.y);
    if (!p.discovered && d < 88) {
      p.discovered = true; portalSave();
      toast(`✦ <b>이정표 발견</b> · ${p.name}`);
      sfx.reward();
      spawnParticles(p.x, p.y - 10, 18, p.color, 'star');
      addFx({ kind: 'nova', x: p.x, y: p.y - 6, t: 0, dur: 0.6, r: 70, color: p.color });
      addFloat(p.x, p.y - 70, '이정표 활성화!', 'info');
    }
    if (p.discovered && d < 125 && d < nd) { near = p; nd = d; }
  }
  const nearId = near ? near.id : null;
  if (nearId !== s.portalNearId) {
    s.portalNearId = nearId;
    const hEl = s.dom.portalHint;
    if (hEl) {
      hEl.classList.toggle('on', !!near);
      if (near) hEl.innerHTML = `<b>${near.icon} ${near.name}</b><span>탭하여 지도에서 빠른 이동</span>`;
    }
  }
  /* HUD 구역 라벨 (바뀔 때만 DOM 갱신) */
  const z = zoneAt(P.x, P.y);
  const zid = z ? z.id : null;
  if (zid !== s.zoneNow) {
    s.zoneNow = zid;
    s.dom.zoneIco.textContent = z ? z.icon : '🌿';
    s.dom.zoneName.textContent = z ? z.name : `야생 지대 · 위험도 ${zoneTierAt(P.x, P.y)}`;
    s.dom.zoneChip.classList.remove('pop'); void s.dom.zoneChip.offsetWidth; s.dom.zoneChip.classList.add('pop');
  }
}

/* ============================ v14: 미니맵 탭 → 전체 지도 오버레이 · 포탈 빠른 이동 ============================ */
function bindMapUi() {
  const s = S, d = s.dom;
  if (d.miniWrap) d.miniWrap.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openMap(); });
  if (d.portalHint) d.portalHint.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openMap(); });
  if (d.mapClose) d.mapClose.addEventListener('click', (e) => { e.preventDefault(); sfx.tap(); closeMap(); });
  if (d.mapX) d.mapX.addEventListener('click', (e) => { e.preventDefault(); sfx.tap(); closeMap(); });
  if (d.mapModal) d.mapModal.addEventListener('click', (e) => { if (e.target === d.mapModal) closeMap(); });
  if (d.mapCanvas) d.mapCanvas.addEventListener('click', handleMapTap);
}

function openMap() {
  const s = S;
  if (!s || s.mapOpen) return;
  s.mapOpen = true;
  s.mapPaused = s.paused;
  s.paused = true;
  s.dom.mapModal.hidden = false;
  if (s.dom.mapTip) s.dom.mapTip.textContent = '발견한 이정표를 탭하면 즉시 이동해요';
  drawFullMap();
  if (s.mapTimer) clearInterval(s.mapTimer);
  s.mapTimer = setInterval(() => { if (S && S.mapOpen) drawFullMap(); }, 250);
  sfx.tap();
}

function closeMap(keepPause = false) {
  const s = S;
  if (!s || !s.mapOpen) return;
  s.mapOpen = false;
  if (s.mapTimer) { clearInterval(s.mapTimer); s.mapTimer = 0; }
  s.dom.mapModal.hidden = true;
  if (!keepPause) s.paused = s.mapPaused;
}

function handleMapTap(e) {
  const s = S, cv = s.dom.mapCanvas;
  const rect = cv.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const mx = ((e.clientX - rect.left) / rect.width) * cv.width;
  const my = ((e.clientY - rect.top) / rect.height) * cv.height;
  const wx = (mx / cv.width) * MAP_W, wy = (my / cv.height) * MAP_H;
  let best = null, bd = 1e9;
  for (const p of s.portals) {
    const d = Math.hypot(p.x - wx, p.y - wy);
    if (d < 760 && d < bd) { bd = d; best = p; }
  }
  if (best) {
    if (!best.discovered) {
      s.dom.mapTip.textContent = `❓ ${best.name} — 아직 발견하지 못한 이정표예요. 가까이 가면 활성화돼요.`;
      sfx.lose();
      return;
    }
    if (Math.hypot(best.x - s.player.x, best.y - s.player.y) < 140) {
      s.dom.mapTip.textContent = `이미 ${best.name} 이정표 앞에 있어요.`;
      sfx.tap();
      return;
    }
    s.dom.mapTip.textContent = `✦ ${best.name}(으)로 빠른 이동!`;
    startTeleport(best);
    return;
  }
  const z = zoneAt(wx, wy);
  s.dom.mapTip.textContent = z ? `${z.icon} ${z.name} · 위험도 ${z.tier}` : '길 없는 야생 지대 — 지도를 따라 탐험해 보세요';
  sfx.tap();
}

function drawFullMap() {
  const s = S;
  if (!s || !s.overview) return;
  const cv = s.dom.mapCanvas, g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const kx = W / MAP_W, ky = H / MAP_H;
  const k = Math.min(kx, ky);
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#1c2f18'; g.fillRect(0, 0, W, H);
  g.imageSmoothingEnabled = true;
  g.drawImage(s.overview, 0, 0, W, H);

  /* 구역 원 + 이름 라벨 */
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const z of s.zones) {
    const zx = z.x * kx, zy = z.y * ky, zr = z.rPx * k;
    g.beginPath(); g.arc(zx, zy, zr, 0, Math.PI * 2);
    g.fillStyle = hexA(z.mapColor, 0.16); g.fill();
    g.strokeStyle = hexA(z.tint, 0.95); g.lineWidth = 4; g.stroke();
    g.font = '900 21px "Jua", "Noto Sans KR", sans-serif';
    g.lineWidth = 8; g.strokeStyle = 'rgba(18,12,6,.9)';
    let ly = zy - zr - 22;
    if (ly < 24) ly = zy + zr + 24;
    const label = `${z.icon} ${z.name}`;
    g.strokeText(label, zx, ly);
    g.fillStyle = '#fff6dc'; g.fillText(label, zx, ly);
  }
  /* 보스 둥지 표시 */
  {
    const nz = s.zoneById.nest;
    if (nz) {
      g.font = '36px sans-serif';
      g.fillText('💀', nz.x * kx, nz.y * ky + 4);
    }
  }
  /* 보물상자 (등급 색 — 이정표 링 안에 놓이므로 먼저 그린다) */
  for (const c of s.chests) {
    const cx = c.x * kx, cy = c.y * ky;
    g.save();
    g.globalAlpha = c.opened ? 0.4 : 1;
    g.fillStyle = CHEST_GRADE_COL[c.grade || 0];
    g.strokeStyle = '#3a260e'; g.lineWidth = 2.2;
    rr(g, cx - 7, cy - 7, 14, 14, 3); g.fill(); g.stroke();
    if (c.grade >= 2) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; rr(g, cx - 3.5, cy - 3.5, 7, 7, 1.5); g.stroke(); }
    g.restore();
  }
  /* 이정표 포탈 — 발견(빛나는 링) / 미발견(회색 점선) — 상자 위에 링만 두기 */
  const tNow = performance.now() / 1000;
  for (const p of s.portals) {
    const px = p.x * kx, py = p.y * ky;
    g.save();
    if (p.discovered) {
      const pulse = 0.5 + 0.5 * Math.sin(tNow * 3.4 + p.x * 0.001);
      const rg = g.createRadialGradient(px, py, 2, px, py, 30);
      rg.addColorStop(0, hexA(p.color, 0.35)); rg.addColorStop(1, hexA(p.color, 0));
      g.fillStyle = rg; g.beginPath(); g.arc(px, py, 30, 0, Math.PI * 2); g.fill();
      g.strokeStyle = hexA(p.color, 0.95); g.lineWidth = 4;
      g.beginPath(); g.arc(px, py, 16 + pulse * 2.2, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(px, py, 11.5, 0, Math.PI * 2); g.stroke();
    } else {
      g.strokeStyle = 'rgba(215,215,205,.75)'; g.lineWidth = 4; g.setLineDash([5, 5]);
      g.beginPath(); g.arc(px, py, 16, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.fillStyle = 'rgba(225,225,215,.85)'; g.font = '900 20px "Jua", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('?', px, py + 1);
    }
    g.restore();
  }
  /* 현재 플레이어 위치 (펄스 링 + 화살표) */
  const P = s.player;
  const ppx = P.x * kx, ppy = P.y * ky;
  g.save();
  const pu = (tNow * 1.4) % 1;
  g.strokeStyle = `rgba(255,255,255,${(1 - pu) * 0.9})`; g.lineWidth = 3;
  g.beginPath(); g.arc(ppx, ppy, 12 + pu * 26, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#8fd8ee'; g.strokeStyle = '#ffffff'; g.lineWidth = 4;
  g.beginPath(); g.arc(ppx, ppy, 12, 0, Math.PI * 2); g.fill(); g.stroke();
  g.translate(ppx, ppy); g.rotate(P.facing);
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(22, 0); g.lineTo(8, -7); g.lineTo(8, 7); g.closePath(); g.fill();
  g.restore();
}

/* 이정표 빠른 이동 — 페이드 아웃 → 순간이동 → 페이드 인 */
function startTeleport(portal) {
  const s = S;
  if (!s || s.fade || !portal) return;
  if (s.mapOpen) closeMap();
  s.fade = { t: 0, dur: 0.34, phase: 'out', target: portal };
  sfx.reward();
  toast(`✦ <b>${portal.name}</b>(으)로 빠른 이동`);
}

function doTeleport(portal) {
  const s = S, P = s.player;
  if (!portal) return;
  portal.discovered = true; portalSave();
  let tx = portal.x, ty = portal.y + 58;
  if (blocked(tx, ty, 11)) {
    const cand = [[portal.x + 50, portal.y + 24], [portal.x - 50, portal.y + 24], [portal.x, portal.y - 54], [portal.x + 58, portal.y], [portal.x - 58, portal.y]];
    for (const [cx, cy] of cand) { if (!blocked(cx, cy, 11)) { tx = cx; ty = cy; break; } }
  }
  const boss = s.boss && !s.boss.dead ? s.boss : null;
  P.x = tx; P.y = ty; P.vx = 0; P.vy = 0; P.kbx = 0; P.kby = 0;
  P.dashT = 0; P.attack = null; P.lunge = null; P.ghosts = []; P.lean = 0;
  P.invuln = Math.max(P.invuln, 1.2);
  s.cam.x = P.x; s.cam.y = P.y; s.cam.shake = 0;
  s.monsters = []; s.respawnQ = []; s.coins = []; s.projectiles = []; s.delayed = []; s.fx = [];
  s.boss = null; s.bossAlive = false;
  /* 먼 곳 청크 캔버스 해제(LRU 메모리 회수) 후 새 위치 주변을 즉시 굽는다 */
  for (const rec of s.chunkCanvas.values()) { try { rec.canvas.width = 0; rec.canvas.height = 0; } catch { /* ignore */ } }
  s.chunkCanvas.clear();
  s.portalT = 0; s.portalNearId = null; s.zoneNow = null; s.zoneT = 0;
  if (s.dom.portalHint) s.dom.portalHint.classList.remove('on');
  s.paused = false;
  prewarmChunksSync(1);
  spawnNear(16, 320, 720);
  if (boss) {
    const sp = findSpawnSpot(260, 400);
    if (sp) { boss.x = sp.x; boss.y = sp.y; boss.homeX = sp.x; boss.homeY = sp.y; boss.state = 'wander'; s.monsters.push(boss); s.boss = boss; s.bossAlive = true; }
  }
  addFloat(P.x, P.y - 84, '이정표 이동!', 'info');
  spawnParticles(portal.x, portal.y - 10, 18, portal.color, 'star');
  updatePortals(0.2);
}

/* ============================ v14: 미니맵 = 주변 레이더 (탭 → 전체 지도) ============================ */
function drawMini() {
  const s = S, g = s.miniCtx;
  if (!g || !s.overview) return;
  const W = 158;
  const spanTiles = 64;                       /* 64타일 = 2,560px 반경 레이더 */
  const spanPx = spanTiles * TILE;
  const P = s.player;
  const px = P.x, py = P.y;
  const k = W / spanPx;
  g.clearRect(0, 0, W, W);
  g.fillStyle = '#6f9a54'; g.fillRect(0, 0, W, W);
  g.imageSmoothingEnabled = true;
  const sxT = px / TILE - spanTiles / 2, syT = py / TILE - spanTiles / 2;
  g.drawImage(s.overview, sxT, syT, spanTiles, spanTiles, 0, 0, W, W);
  const toMini = (x, y) => [(x - (px - spanPx / 2)) * k, (y - (py - spanPx / 2)) * k];
  /* 보물상자 */
  for (const c of s.chests) {
    if (c.opened) continue;
    const [mx, my] = toMini(c.x, c.y);
    if (mx < -8 || mx > W + 8 || my < -8 || my > W + 8) continue;
    g.fillStyle = CHEST_GRADE_COL[c.grade || 0]; g.strokeStyle = '#7a4e14'; g.lineWidth = 1.2;
    rr(g, mx - 3.4, my - 3.4, 6.8, 6.8, 1.6); g.fill(); g.stroke();
  }
  /* 이정표 */
  for (const p of s.portals) {
    const [mx, my] = toMini(p.x, p.y);
    if (mx < -10 || mx > W + 10 || my < -10 || my > W + 10) continue;
    g.beginPath(); g.arc(mx, my, 5.2, 0, Math.PI * 2);
    if (p.discovered) {
      g.fillStyle = hexA(p.color, 0.9); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; g.stroke();
    } else {
      g.strokeStyle = 'rgba(230,230,220,.8)'; g.lineWidth = 1.6; g.setLineDash([2, 2]); g.stroke(); g.setLineDash([]);
    }
  }
  /* 몬스터 */
  for (const m of s.monsters) {
    if (m.dead || m.isBoss) continue;
    const [mx, my] = toMini(m.x, m.y);
    if (mx < -4 || mx > W + 4 || my < -4 || my > W + 4) continue;
    g.fillStyle = m.elite ? '#ffb84a' : '#e8553c';
    g.beginPath(); g.arc(mx, my, m.elite ? 3 : 2.4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.8; g.stroke();
  }
  if (s.boss && !s.boss.dead) {
    const b = s.boss;
    const [mx, my] = toMini(b.x, b.y);
    g.fillStyle = '#ff3b2a';
    g.beginPath(); g.arc(mx, my, 4.6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffe27a'; g.lineWidth = 1.4; g.stroke();
  }
  /* 현재 위치 — 레이더 중심 */
  const [cx, cy] = toMini(px, py);
  g.fillStyle = 'rgba(255,255,255,.28)';
  g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8fd8ee'; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 4.6, 0, Math.PI * 2); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(40,70,90,.55)'; g.lineWidth = 0.8; g.stroke();
}

/* ============================ v21: 스킬 임팩트 미리보기 (preview.html 전용) ============================
   - preview.html 스킬 탭의 '▶ 이펙트 보기' 모달에서만 쓰는 진입 API.
   - 본편 원정 필드(startFieldRpg · update · render · 스킬·FX 함수)의 동작과 화면은 바꾸지 않는다.
   - 프리뷰 세션은 S를 따로 세팅하고, 실제 스킬 시전(useSkill → castRitual → castSkill),
     허수아비 타격(hitMonster → damageMonster → addFloat), 이펙트·파티클·데미지 숫자·흔들림,
     캐릭터·몬스터·청크 배경 렌더(drawFx · drawProjectile · drawParticle · drawFloat · drawPlayer ·
     drawMonster · render)를 본편 코드 그대로 재사용한다.
   - 본편 세이브(localStorage)는 읽지도 쓰지도 않는다(PV_MODE가 portalSaved/portalSave를 막는다). */
let PV_MODE = false;          /* 프리뷰 중 localStorage 접근 차단 */
let PV_SAVED_CHAR = null;     /* 프리뷰가 바꾼 state.char 원복용 */
const PV_STATS = { atk: 56, hp: 1480, def: 8, crit: 15, red: 0, luck: 0, shardGain: 1, goldGain: 1, skillDmg: 1 };
/* 시전자 선택지 — 일반 대표 1종 + 전설 신수 3종 + 초월 신수 */
export const SKILL_PREVIEW_CHARS = ['cloudpup', 'thundertiger', 'goldenphoenix', 'crystaldragon', 'nebuladragon'];
/* 스킬 등급 → 연출 등급(원정 필드 SKILL_FX_RANK와 동일) */
export const SKILL_PREVIEW_RANK = { ...SKILL_FX_RANK };
const PV_DUMMY_KEYS = ['m-slime', 'm-goblin', 'm-mushroom'];   /* 근접 · 중거리 · 주변 */
const PV_DUMMY_HP = [1500, 1750, 1650];

/* 더미 배치 — 화면 폭에 맞춰 간격을 줄이고, 카메라를 오른쪽(더미 쪽)으로 살짝 편향한다 */
function pvLayout(vw) {
  return {
    near: { dx: Math.round(Math.min(96, vw * 0.27)), dy: -8 },
    mid: { dx: Math.round(Math.min(200, vw * 0.50)), dy: 18 },
    back: { dx: -Math.round(Math.min(92, vw * 0.24)), dy: 12 },
    camOff: clamp(Math.round(vw * 0.12), 40, 72),
  };
}

/* 시전자·더미 3마리 자리가 비어 있는 잔디/바닥 자리를 시작 광장 주변에서 찾는다 */
function pvFindStageSpot() {
  const s = S, baseX = s.player.x, baseY = s.player.y, L = pvLayout(s.vw);
  const pts = [[0, 0], [L.near.dx, L.near.dy], [L.mid.dx, L.mid.dy], [L.back.dx, L.back.dy]];
  const okAt = (ox, oy) => pts.every(([dx, dy]) => {
    const x = baseX + ox + dx, y = baseY + oy + dy;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 1 || ty < 1 || tx >= MW - 1 || ty >= MH - 1) return false;
    const v = s.tiles[ty * MW + tx];
    if (v === 2 || v === 3) return false; /* 물·다리 위는 피한다 */
    return !blocked(x, y, 14);
  });
  for (let r = 0; r <= 7; r++) {
    const n = r === 0 ? 1 : 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ox = Math.round(Math.cos(a) * r * TILE * 0.5), oy = Math.round(Math.sin(a) * r * TILE * 0.5);
      if (okAt(ox, oy)) return { x: baseX + ox, y: baseY + oy };
    }
  }
  return { x: baseX, y: baseY };
}

function pvMakeDummy(slot, key, x, y, hp, i) {
  const rnd = mulberry(hashStr(`pv:${key}:${i}`));
  const m = {
    key, name: monName(key), isBoss: false, elite: false, zt: 0,
    dmgMul: 1, pattern: 'normal', distK: 0,
    x, y, homeX: x, homeY: y, pvHomeX: x, pvHomeY: y, pvSlot: slot,
    hp, maxHp: hp,
    size: (MON_SIZE[key] || 58) * 1.08,
    r: 19, aggro: 0, speed: 0, reach: 0,
    state: 'dummy', wt: 0, wx: x, wy: y, windup: 0, atkCd: 99,
    hitT: 0, kbx: 0, kby: 0, seed: rnd() * 10, flip: false,
    dead: false, deadT: 0, lunge: 0, shock: 0, shockT: 0,
    slowT: 0, stunT: 0, burnT: 0, burnTick: 0, burnDmg: 0,
  };
  S.monsters.push(m);
  getImg(monArt(key));
  return m;
}

function pvSpawnDummies(L) {
  const s = S, P = s.player;
  s.monsters.length = 0;
  const defs = [
    ['near', PV_DUMMY_KEYS[0], P.x + L.near.dx, P.y + L.near.dy, PV_DUMMY_HP[0]],
    ['mid', PV_DUMMY_KEYS[1], P.x + L.mid.dx, P.y + L.mid.dy, PV_DUMMY_HP[1]],
    ['back', PV_DUMMY_KEYS[2], P.x + L.back.dx, P.y + L.back.dy, PV_DUMMY_HP[2]],
  ];
  defs.forEach(([slot, key, x, y, hp], i) => pvMakeDummy(slot, key, x, y, hp, i));
}

function pvPlaceDummies(L) {
  const s = S, P = s.player;
  for (const m of s.monsters) {
    const o = L[m.pvSlot];
    if (!o) continue;
    m.pvHomeX = Math.round(P.x + o.dx); m.pvHomeY = Math.round(P.y + o.dy);
    m.x = m.pvHomeX; m.y = m.pvHomeY; m.homeX = m.x; m.homeY = m.y;
    m.kbx = 0; m.kby = 0;
  }
}

/* 체력 0 → 잠깐 쓰러진 뒤 자동 리셋 */
function pvReviveDummy(m) {
  m.dead = false; m.deadT = 0;
  m.hp = m.maxHp;
  m.hitT = 0; m.mythHitT = 0; m.legHitT = 0;
  m.stunT = 0; m.slowT = 0; m.burnT = 0; m.burnTick = 0; m.burnDmg = 0;
  m.kbx = 0; m.kby = 0; m.windup = 0;
  m.x = m.pvHomeX; m.y = m.pvHomeY;
  spawnParticles(m.x, m.y - m.size * 0.45, 10, '#c8f7a0', 'spark');
}

function pvUpdate(dt) {
  const s = S, P = s.player;
  s.time += dt;
  /* --- 시전자 타이머 (본편 update와 같은 규칙) --- */
  P.invuln = Math.max(0, P.invuln - dt);
  P.hurtT = Math.max(0, P.hurtT - dt);
  P.hasteT = Math.max(0, P.hasteT - dt);
  P.atkBbT = Math.max(0, P.atkBbT - dt);
  P.shieldT = Math.max(0, P.shieldT - dt);
  if (P.skillPose) { P.skillPose.t += dt; if (P.skillPose.t >= P.skillPose.dur) P.skillPose = null; }
  if (P.regenT > 0) {
    P.regenT = Math.max(0, P.regenT - dt);
    P.hp = Math.min(P.maxHp, P.hp + P.regenRate * dt);
    P.regenFxT -= dt;
    if (P.regenFxT <= 0) {
      P.regenFxT = 0.75;
      addFloat(P.x + (Math.random() - 0.5) * 30, P.y - 56 - Math.random() * 24, `+${nf(Math.round(P.regenRate * 0.75))}`, 'heal');
      spawnParticles(P.x + (Math.random() - 0.5) * 26, P.y - 20, 3, '#c8f78a', 'leaf');
    }
  }
  for (const sk of s.skills) sk.cdLeft = Math.max(0, sk.cdLeft - dt);
  for (let i = P.ghosts.length - 1; i >= 0; i--) { P.ghosts[i].age += dt; if (P.ghosts[i].age > 0.34) P.ghosts.splice(i, 1); }
  /* --- 돌진 스킬(lunge) 전진 --- */
  if (P.lunge) {
    P.lunge.t += dt;
    const lp = clamp(P.lunge.t / P.lunge.dur, 0, 1);
    const cur = P.lunge.dist * (1 - Math.pow(1 - lp, 2));
    const step = cur - (P.lunge.prev || 0);
    P.lunge.prev = cur;
    if (step > 0) { P.x += P.lunge.dx * step; P.y += P.lunge.dy * step; }
    if (P.lunge.t >= P.lunge.dur) P.lunge = null;
  }
  /* --- 스킬 시전 자세(attack) 진행 --- */
  if (P.attack) { P.attack.t += dt; if (P.attack.t >= P.attack.dur) P.attack = null; }
  /* --- 허수아비 3마리 --- */
  for (const m of s.monsters) {
    m.hitT = Math.max(0, m.hitT - dt);
    if (m.mythHitT > 0) m.mythHitT = Math.max(0, m.mythHitT - dt);
    if (m.legHitT > 0) m.legHitT = Math.max(0, m.legHitT - dt);
    if (m.dead) {
      m.deadT += dt;
      if (m.deadT >= 0.55) pvReviveDummy(m);
      continue;
    }
    if (m.burnT > 0) {
      m.burnT -= dt; m.burnTick -= dt;
      if (m.burnTick <= 0) {
        m.burnTick = 0.5;
        damageMonster(m, Math.max(1, m.burnDmg || 1), m.x, m.y - 20, false, true, '#ff8a3d');
        if (m.dead) continue;
      }
    }
    if (m.stunT > 0) m.stunT = Math.max(0, m.stunT - dt);
    if (m.slowT > 0) m.slowT = Math.max(0, m.slowT - dt);
    /* 넉백 감쇠 + 제자리 복귀 (허수아비) */
    m.kbx *= Math.pow(0.0005, dt); m.kby *= Math.pow(0.0005, dt);
    let mx = m.kbx, my = m.kby;
    const hx = m.pvHomeX - m.x, hy = m.pvHomeY - m.y, hd = Math.hypot(hx, hy);
    if (hd > 1.2) {
      const back = Math.min(hd, (110 + hd * 3) * dt);
      mx += (hx / hd) * back; my += (hy / hd) * back;
    }
    m.x += mx * dt; m.y += my * dt;
    m.flip = P.x < m.x;
  }
  if (s.respawnQ.length > 24) s.respawnQ.length = 0;
  /* --- 코인: 물리만 (획득·골드 반영 없음 — 본편 세이브 무오염) --- */
  for (let i = s.coins.length - 1; i >= 0; i--) {
    const c = s.coins[i]; c.age += dt;
    if (c.z > 0 || c.vz > 0) {
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt);
      c.vz -= 420 * dt; c.z += c.vz * dt;
      if (c.z <= 0) { c.z = 0; c.vz = 0; }
    }
    if (c.age > 3.2) s.coins.splice(i, 1);
  }
  /* --- 예약된 스킬 후속 타격 (본편 update와 동일) --- */
  if (s.delayed.length) {
    const due = [];
    for (let i = s.delayed.length - 1; i >= 0; i--) {
      const d = s.delayed[i]; d.t -= dt;
      if (d.t <= 0) { s.delayed.splice(i, 1); due.push(d); }
    }
    for (let i = due.length - 1; i >= 0; i--) due[i].fn();
  }
  /* --- 날아가는 투사체 (본편 update와 동일) --- */
  for (let i = s.projectiles.length - 1; i >= 0; i--) {
    const pr = s.projectiles[i];
    pr.age += dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    pr.trailT -= dt;
    if (pr.trailT <= 0) {
      pr.trailT = 0.035;
      s.particles.push({ x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, life: 0.3, age: 0, color: pr.sk.color, kind: 'spark', s: 2.2 + Math.random() * 1.6, rot: Math.random() * 6 });
    }
    let hit = null;
    for (const m of s.monsters) {
      if (m.dead) continue;
      if (Math.hypot(m.x - pr.x, (m.y - m.size * 0.45) - pr.y) < m.r + pr.r) { hit = m; break; }
    }
    if (hit || pr.age >= pr.life) { explodeProjectile(pr, pr.x, pr.y); s.projectiles.splice(i, 1); }
  }
  /* --- 이펙트/플로팅/파티클/앰비언트 (본편 update와 동일) --- */
  for (let i = s.fx.length - 1; i >= 0; i--) { s.fx[i].t += dt; if (s.fx[i].t >= s.fx[i].dur) s.fx.splice(i, 1); }
  for (let i = s.floats.length - 1; i >= 0; i--) { s.floats[i].age += dt; if (s.floats[i].age >= s.floats[i].life) s.floats.splice(i, 1); }
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i];
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.vx *= Math.pow(0.1, dt);
    if (p.age >= p.life) s.particles.splice(i, 1);
  }
  for (const a of s.ambient) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt; a.ph += dt;
    if (a.y > s.vh + 20) { a.y = -20; a.x = Math.random() * s.vw; }
    if (a.x > s.vw + 20) { a.x = -20; a.y = Math.random() * s.vh * 0.5; }
  }
  /* --- 카메라: 시전자 고정 + 더미 쪽(오른쪽) 약간 편향 --- */
  s.cam.x = P.x + s.pvCamOff;
  s.cam.y = P.y - s.vh * 0.13;
  s.cam.shake *= Math.pow(0.002, dt);
  if (s.cam.shake < 0.2) s.cam.shake = 0;
  if (s.cine) { s.cine.t += dt; if (s.cine.t >= s.cine.dur) s.cine = null; }
  if (s.flash) { s.flash.t += dt; if (s.flash.t >= s.flash.dur) s.flash = null; }
  if (s.castRitual) { s.castRitual.t += dt; if (s.castRitual.t >= 1.8) s.castRitual = null; }
}

function pvLoop(ts) {
  if (!S || !S.preview) return;
  const s = S;
  let dt = (ts - s.last) / 1000;
  s.last = ts;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(dt, 0.05); /* 탭 전환 등으로 프레임이 밀렸을 때 폭주 방지 */
  if (s.hitstop > 0) s.hitstop = Math.max(0, s.hitstop - dt);
  else pvUpdate(dt);
  render();
  s.raf = requestAnimationFrame(pvLoop);
}

/* ---- 진입 API (preview.js 전용) ---- */
export function startSkillPreview(opts = {}) {
  const canvas = opts.canvas;
  if (!canvas) return false;
  if (S) stopSkillPreview();
  const skillId = SKILL2_BY_ID[opts.skillId] ? opts.skillId : 'slash';
  const charId = SKILL_PREVIEW_CHARS.includes(opts.charId) ? opts.charId : SKILL_PREVIEW_CHARS[0];
  const theme = 'forest';
  const T = THEMES[theme];
  const region = { id: 'preview', name: '스킬 미리보기', theme, part: 1, key: null, rewards: { gold: 120, shards: 8, item: 'potion' } };
  PV_SAVED_CHAR = state.char;
  state.char = charId;
  PV_MODE = true;
  const rect = canvas.getBoundingClientRect();
  const vw = Math.max(1, Math.round(rect.width) || 350);
  const vh = Math.max(1, Math.round(rect.height) || 320);
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  const charTier = (CHAR_BY_ID[charId] || {}).tier || 'normal';
  S = {
    preview: true, pvSkillId: skillId, pvCharId: charId,
    region, regionIdx: 0, part: 1, theme, T, root: canvas, canvas, ctx: canvas.getContext('2d'),
    mini: null, mctx: null, miniCtx: null, overview: null,
    rnd: mulberry(hashStr('field:preview')),
    stats: { ...PV_STATS }, charTier,
    tiles: new Uint8Array(MW * MH),
    zones: [], zoneById: {}, palettes: null, lake: null,
    structures: [], keepClear: [], portals: [], portalById: {}, chests: [],
    spr: { tree: [], rock: [], chestClosed: null, chestOpen: null, ghost: null },
    chunkCanvas: new Map(), chunkDataMap: new Map(),
    pathPts: [], routes: [], bridgePlanks: [], bridgeSpans: [],
    spawnTile: { x: 0, y: 0 },
    player: {
      x: 0, y: 0, vx: 0, vy: 0, hp: PV_STATS.hp, maxHp: PV_STATS.hp,
      dir: 0, facing: 0, flip: false,
      atkCd: 0, attack: null, dashT: 0, dashCd: 0, dashDx: 0, dashDy: 0,
      invuln: 0, hurtT: 0, stepT: 0, downT: 0, hasteT: 0, kbx: 0, kby: 0, comboT: 0,
      dustT: 0, lunge: null, skillPose: null,
      atkBbT: 0, atkPct: 0, shieldT: 0, shieldPct: 0, regenT: 0, regenRate: 0, regenFxT: 0,
      ghosts: [], ghostT: 0, lean: 0,
    },
    /* bossSpawned: true — 프리뷰에서는 killMonster가 보스 등장(spawnBoss → HUD DOM)을 부르지 않게 막는다 */
    monsters: [], boss: null, bossSpawned: true, bossAlive: false,
    respawnQ: [], coins: [], floats: [], fx: [], particles: [], ambient: [],
    projectiles: [], delayed: [],
    kills: 0, killsShown: 0, cleared: false, paused: false, time: 0, last: performance.now(), raf: 0, frame: 0,
    hitstop: 0, timeScale: 1, forceCrit: false, dmgK: 1,
    cam: { x: 0, y: 0, shake: 0 },
    cine: null, flash: null, castRitual: null,
    skills: [makeFieldSkill(SKILL2_BY_ID[skillId])],
    joy: { active: false, id: null, dx: 0, dy: 0 }, keys: new Set(),
    dpr, vw, vh, dom: {},
    pvCamOff: 44, pvHome: { x: 0, y: 0 },
  };
  buildWorld();
  buildSprites();
  /* 미리보기 무대: 이정표·보물상자는 숨기고, 시작 광장 주변의 빈 잔디/바닥 자리에 선다 */
  S.portals = []; S.portalById = {}; S.chests = [];
  const spot = pvFindStageSpot();
  const P = S.player;
  P.x = spot.x; P.y = spot.y;
  S.pvHome.x = spot.x; S.pvHome.y = spot.y;
  const L = pvLayout(vw);
  S.pvCamOff = L.camOff;
  pvSpawnDummies(L);
  /* 배경 앰비언트(나뭇잎) — 원정 필드와 같은 16개 */
  for (let i = 0; i < 16; i++) S.ambient.push({ x: Math.random() * vw, y: Math.random() * vh, vx: 8 + Math.random() * 16, vy: 10 + Math.random() * 18, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 2, s: 4 + Math.random() * 4, ph: Math.random() * 6 });
  /* 캐릭터·5컷 공격 프레임 이미지 프리로드 */
  getImg(charImg(charId));
  if (atkFrames[charId]) for (const u of atkFrames[charId]) getImg(u);
  S.cam.x = P.x + S.pvCamOff; S.cam.y = P.y - vh * 0.13;
  prewarmChunksSync(0);
  S.raf = requestAnimationFrame(pvLoop);
  return replaySkillPreview();
}

export function stopSkillPreview() {
  if (!S || !S.preview) return false;
  const s = S;
  S = null;
  if (s.raf) cancelAnimationFrame(s.raf);
  for (const rec of s.chunkCanvas.values()) { try { rec.canvas.width = 0; rec.canvas.height = 0; } catch { /* ignore */ } }
  s.chunkCanvas.clear(); s.chunkDataMap.clear();
  PV_MODE = false;
  if (PV_SAVED_CHAR != null) { state.char = PV_SAVED_CHAR; PV_SAVED_CHAR = null; }
  return true;
}

export function replaySkillPreview() {
  if (!S || !S.preview) return false;
  const s = S, P = s.player, sk = s.skills[0];
  if (!sk) return false;
  /* 잔여 연출 정리 → 같은 자리에서 처음부터 다시 시전 */
  s.fx.length = 0; s.floats.length = 0; s.particles.length = 0; s.projectiles.length = 0; s.delayed.length = 0;
  s.coins.length = 0; s.respawnQ.length = 0; s.kills = 0; s.killsShown = 0;
  s.cine = null; s.flash = null; s.castRitual = null; s.cam.shake = 0; s.hitstop = 0;
  P.x = s.pvHome.x; P.y = s.pvHome.y;
  P.vx = 0; P.vy = 0; P.lunge = null; P.attack = null; P.skillPose = null; P.ghosts.length = 0; P.lean = 0;
  P.hasteT = 0; P.atkBbT = 0; P.shieldT = 0; P.regenT = 0; P.atkPct = 0; P.shieldPct = 0;
  /* 회복 계열은 시전자 체력을 낮춰 둬야 회복 숫자·이펙트가 보인다 */
  P.hp = (sk.kind === 'heal' || sk.kind === 'regen') ? Math.round(P.maxHp * 0.42) : P.maxHp;
  /* 가장 가까운 허수아비(근접) 쪽을 바라본다 */
  const tgt = s.monsters.find((m) => m.pvSlot === 'near') || s.monsters[0];
  P.facing = tgt ? Math.atan2((tgt.y - 12) - (P.y - 20), tgt.x - P.x) : 0;
  P.dir = P.facing;
  P.flip = Math.cos(P.facing) < -0.05;
  sk.cdLeft = 0;
  s.pvCasts = (s.pvCasts || 0) + 1;
  useSkill(0);
  return true;
}

export function setSkillPreviewChar(charId) {
  if (!S || !S.preview || !CHAR_BY_ID[charId]) return false;
  state.char = charId;
  S.pvCharId = charId;
  S.charTier = CHAR_BY_ID[charId].tier || 'normal';
  S.spr.ghost = null;
  getImg(charImg(charId));
  if (atkFrames[charId]) for (const u of atkFrames[charId]) getImg(u);
  return replaySkillPreview();
}

export function resizeSkillPreview() {
  if (!S || !S.preview) return false;
  const s = S, c = s.canvas, r = c.getBoundingClientRect();
  s.vw = Math.max(1, Math.round(r.width) || s.vw);
  s.vh = Math.max(1, Math.round(r.height) || s.vh);
  s.dpr = Math.min(2.5, window.devicePixelRatio || 1);
  c.width = Math.round(s.vw * s.dpr);
  c.height = Math.round(s.vh * s.dpr);
  const L = pvLayout(s.vw);
  s.pvCamOff = L.camOff;
  pvPlaceDummies(L);
  for (const rec of s.chunkCanvas.values()) { try { rec.canvas.width = 0; rec.canvas.height = 0; } catch { /* ignore */ } }
  s.chunkCanvas.clear();
  s.cam.x = s.player.x + s.pvCamOff; s.cam.y = s.player.y - s.vh * 0.13;
  prewarmChunksSync(0);
  return replaySkillPreview();
}

/* 검증용 읽기 전용 스냅샷 */
export function skillPreviewInfo() {
  if (!S || !S.preview) return null;
  const s = S, P = s.player, sk = s.skills[0];
  return {
    skillId: s.pvSkillId, skillName: sk ? sk.name : '', kind: sk ? sk.kind : '', rank: sk ? sk.rank : 0, rarity: sk ? sk.rarity : '',
    charId: s.pvCharId, tier: s.charTier, time: +s.time.toFixed(2), frames: s.frame, casts: s.pvCasts || 0,
    fx: Array.from(new Set(s.fx.map((f) => f.kind))), fxCount: s.fx.length,
    floats: s.floats.map((f) => ({ text: f.text, kind: f.kind })),
    particles: s.particles.length, projectiles: s.projectiles.length, delayed: s.delayed.length,
    castRitual: s.castRitual ? { id: s.castRitual.id, rank: s.castRitual.rank, t: +s.castRitual.t.toFixed(2) } : null,
    cine: !!s.cine, flash: !!s.flash, shake: +s.cam.shake.toFixed(2),
    player: {
      x: Math.round(P.x), y: Math.round(P.y), facing: +P.facing.toFixed(2), hp: Math.round(P.hp), maxHp: P.maxHp,
      buffs: { hasteT: +P.hasteT.toFixed(2), atkBbT: +P.atkBbT.toFixed(2), shieldT: +P.shieldT.toFixed(2), regenT: +P.regenT.toFixed(2) },
      attack: P.attack ? { spin: !!P.attack.spin, cast: !!P.attack.cast, dir: +P.attack.dir.toFixed(2) } : null,
    },
    monsters: s.monsters.map((m) => ({
      slot: m.pvSlot, key: m.key, hp: Math.round(m.hp), maxHp: m.maxHp, dead: !!m.dead,
      x: Math.round(m.x), y: Math.round(m.y), stunT: +(m.stunT || 0).toFixed(2), slowT: +(m.slowT || 0).toFixed(2), burnT: +(m.burnT || 0).toFixed(2),
    })),
    cam: { x: Math.round(s.cam.x), y: Math.round(s.cam.y) },
    vw: s.vw, vh: s.vh, dpr: s.dpr,
  };
}
