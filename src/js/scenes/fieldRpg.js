/* =========================================================
   평면 액션 RPG 필드 탐험 (원정 13지역) — 확정 시안: downloads/world_rpg_preview.png
   - Canvas 2D 필드(타일맵 · 흙길 · 개울/나무다리 · 나무 · 바위 · 풀/꽃 · 보물상자)
   - 카메라 추적, 좌하 조이스틱(터치/마우스) + WASD/방향키, 우하 공격 · 대시 · 스킬 메달 3개
   - 몬스터 배회/추격/공격, 처치 20마리 목표(+보스), 보물상자, 클리어 보상 팝업
   ========================================================= */
import { nf, clamp, tint } from '../core/util.js?v=20261220_1';
import { sfx } from '../core/audio.js?v=20261220_1';
import { state, addGold, addShards, grantItem, hasKey, grantKey, playerStats } from '../core/state.js?v=20261220_1';
import { REGIONS, KEYS, PART_INFO, monName } from '../data/world.js?v=20261220_1';
import { ITEMS } from '../data/items.js?v=20261220_1';
import { SKILL2_BY_ID } from '../data/skills2.js?v=20261220_1';
import { charImg } from '../data/chars.js?v=20261220_1';
import { charFace, monArt } from '../art.js?v=20261220_1';
import { openModal, toast } from '../core/ui.js?v=20261220_1';

/* ============================ 상수 ============================ */
const TILE = 40;
const MW = 44;
const MH = 44;
const MAP_W = MW * TILE;
const MAP_H = MH * TILE;
const TARGET = 20;
const BOSS_AT = 9;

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

/* ============================ 스킬 메달 3종 ============================ */
const ROLE_INFO = {
  swirl: { ico: 'swirl', cd: 5.0, label: '회오리 베기' },
  leaf: { ico: 'leaf', cd: 9.0, label: '치유의 빛' },
  run: { ico: 'run', cd: 8.0, label: '질풍 가속' },
};

function buildSkills(region) {
  const T = THEMES[region.theme];
  const slotIds = ((state.skills && state.skills.slots) || []).filter((id) => id && SKILL2_BY_ID[id] && ((state.skills.owned || {})[id] || 0) > 0);
  const pick = (fn) => { for (const id of slotIds) { const s = SKILL2_BY_ID[id]; if (s && fn(s)) return s; } return null; };
  const sHeal = pick((s) => s.type === '회복' || (s.dmg === 0 && s.fx === 'heal'));
  const sBuff = pick((s) => s.type === '보조' && s.fx === 'buff');
  const sAtk = pick((s) => s.dmg > 0 && !(s.type === '회복'));

  const themeDefault = {
    forest: { swirl: '회오리 베기', leaf: '치유의 이슬', run: '숲바람 가속' },
    canyon: { swirl: '협곡 회오리', leaf: '대지의 기운', run: '바위산 질풍' },
    sky: { swirl: '구름 소용돌이', leaf: '하늘의 축복', run: '바람길 가속' },
    ice: { swirl: '서리 회오리', leaf: '얼음 이슬', run: '눈보라 질주' },
    fire: { swirl: '불꽃 회오리', leaf: '불씨 재생', run: '화염 질주' },
  }[region.theme] || { swirl: '회오리 베기', leaf: '치유의 빛', run: '질풍 가속' };

  return [
    { role: 'swirl', name: sAtk ? sAtk.name : themeDefault.swirl, mult: sAtk ? clamp(sAtk.dmg * 0.95, 1.0, 3.0) : 1.45, cd: ROLE_INFO.swirl.cd, cdLeft: 0, ico: ROLE_INFO.swirl.ico },
    { role: 'leaf', name: sHeal ? sHeal.name : themeDefault.leaf, mult: 0.30, cd: ROLE_INFO.leaf.cd, cdLeft: 0, ico: ROLE_INFO.leaf.ico },
    { role: 'run', name: sBuff ? sBuff.name : themeDefault.run, mult: 1, cd: ROLE_INFO.run.cd, cdLeft: 0, ico: ROLE_INFO.run.ico },
  ];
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
        <div class="fr-minimap"><canvas id="frMini" width="158" height="158"></canvas></div>
      </div>
      <div class="fr-banner">
        <div class="fr-title"><i class="fr-cap l"></i><span>${region.name} · ${idx + 1}지역</span><i class="fr-cap r"></i></div>
        <div class="fr-kills"><span>처치 <b id="frKills">0</b>/${TARGET}</span></div>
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
      <button class="fr-medal sk0" id="frSk0" aria-label="스킬 1">${IC.swirl}<i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk1" id="frSk1" aria-label="스킬 2">${IC.leaf}<i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk2" id="frSk2" aria-label="스킬 3">${IC.run}<i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-dodge" id="frDodge" aria-label="회피">${IC.dodge}<i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-attack" id="frAttack" aria-label="기본 공격">${IC.sword}</button>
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
  S = {
    region, regionIdx: idx, part: region.part, theme, T, root, canvas, ctx, mini, mctx,
    rnd: mulberry(hashStr(`field:${region.id}`)),
    stats,
    tiles: new Uint8Array(MW * MH),
    obstacles: [], chests: [], spr: { big: [], rock: [], chestClosed: null, chestOpen: null, tree: [] },
    mapCanvas: null, miniBase: null, miniCtx: null,
    shimmers: [], spawnPoints: [], spawnTile: { x: 11, y: 35 },
    player: {
      x: 0, y: 0, vx: 0, vy: 0, hp: stats.hp, maxHp: stats.hp,
      dir: -Math.PI / 2, facing: -Math.PI / 2, flip: false,
      atkCd: 0, attack: null, dashT: 0, dashCd: 0, dashDx: 0, dashDy: 0,
      invuln: 0, hurtT: 0, stepT: 0, downT: 0, hasteT: 0, kbx: 0, kby: 0, comboT: 0,
    },
    monsters: [], boss: null, bossSpawned: false, bossAlive: false,
    respawnQ: [], coins: [], floats: [], fx: [], particles: [], ambient: [],
    kills: 0, cleared: false, paused: false, time: 0, last: now, raf: 0, frame: 0,
    cam: { x: 0, y: 0, shake: 0 },
    skills: buildSkills(region),
    joy: { active: false, id: null, dx: 0, dy: 0 },
    keys: new Set(),
    dpr: 1, vw: 390, vh: 844,
    hpShown: stats.hp, goldShown: state.gold, killsShown: 0,
    dom: {
      hpFill: $('frHpFill'), hpTxt: $('frHpTxt'), kills: $('frKills'), gold: $('frGold'),
      hurt: $('frHurt'), boss: $('frBoss'), bossTxt: $('frBossTxt'), joy: $('frJoy'), knob: $('frKnob'),
      joyZone: $('frJoyZone'), exit: $('frExit'), atk: $('frAttack'), dodge: $('frDodge'),
      skEls: [$('frSk0'), $('frSk1'), $('frSk2')],
    },
    onKeyDown: null, onKeyUp: null, onResize: null,
  };
  S.dom.skEls.forEach((el, i) => { el.title = S.skills[i].name; });

  /* ---- 맵 생성 + 프리렌더 ---- */
  buildWorld();
  buildSprites();
  paintBase();
  buildMiniBase();

  /* ---- 캔버스 크기 ---- */
  resize();
  S.onResize = () => resize();
  window.addEventListener('resize', S.onResize);

  /* ---- 초기 몬스터 ---- */
  const pool = FIELD_POOL[theme] || FIELD_POOL.forest;
  /* 첫 화면(시안 구도)에 몬스터가 보이도록 가까운 스폰 지점부터 배치 */
  const nearPts = [...S.spawnPoints].sort((a, b) => Math.hypot(a.x - S.player.x, a.y - S.player.y) - Math.hypot(b.x - S.player.x, b.y - S.player.y));
  for (let i = 0; i < 10; i++) {
    const sp = i < 6 ? nearPts[i % Math.max(1, Math.min(6, nearPts.length))] : S.spawnPoints[(i * 3 + 2) % S.spawnPoints.length];
    spawnMonster(pool[i % pool.length], sp.x + (Math.random() - 0.5) * 40, sp.y + (Math.random() - 0.5) * 40, false);
  }
  /* ---- 앰비언트 파티클 ---- */
  for (let i = 0; i < 16; i++) {
    S.ambient.push({ x: Math.random() * 390, y: Math.random() * 844, vx: 8 + Math.random() * 16, vy: 10 + Math.random() * 18, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 2, s: 4 + Math.random() * 4, ph: Math.random() * 6 });
  }

  /* ---- 입력 연결 ---- */
  bindControls();
  S.onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    S.keys.add(k);
    if (k === ' ' || k === 'j') playerAttack();
    else if (k === 'shift' || k === 'k') playerDash();
    else if (k === '1') useSkill(0);
    else if (k === '2') useSkill(1);
    else if (k === '3') useSkill(2);
  };
  S.onKeyUp = (e) => { S.keys.delete(e.key.toLowerCase()); };
  window.addEventListener('keydown', S.onKeyDown);
  window.addEventListener('keyup', S.onKeyUp);

  /* ---- 테스트/검수 훅 ---- */
  window.__field = {
    info: () => ({
      region: region.id, theme, kills: S.kills, target: TARGET, cleared: S.cleared, paused: S.paused,
      player: { x: Math.round(S.player.x), y: Math.round(S.player.y), hp: Math.round(S.player.hp), maxHp: S.player.maxHp, atk: S.stats.atk },
      monsters: S.monsters.filter((m) => !m.dead).map((m) => ({ key: m.key, x: Math.round(m.x), y: Math.round(m.y), hp: Math.round(m.hp), dead: m.dead })),
      boss: S.boss ? { name: S.boss.name, hp: Math.round(S.boss.hp), x: Math.round(S.boss.x), y: Math.round(S.boss.y) } : null,
      chests: S.chests.map((c) => ({ x: Math.round(c.x), y: Math.round(c.y), opened: c.opened })),
      skills: S.skills.map((sk) => ({ name: sk.name, cd: sk.cd, cdLeft: +sk.cdLeft.toFixed(2) })),
      gold: state.gold, shards: state.shards, coins: S.coins.length,
      cam: { x: Math.round(S.cam.x), y: Math.round(S.cam.y) },
    }),
    teleport: (x, y) => { S.player.x = x; S.player.y = y; S.cam.x = x; S.cam.y = y; },
    attack: () => playerAttack(),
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
  };

  S.raf = requestAnimationFrame(loop);
}

/* ============================ 월드 생성 ============================ */
function riverCenter(yPx) {
  return (MW * 0.63 + Math.sin(yPx / TILE * 0.17 + 0.4) * 3.0 + Math.sin(yPx / TILE * 0.06) * 1.2) * TILE;
}
const RIVER_HALF = 1.5 * TILE;

function pathPoints() {
  /* 타일 좌표 제어점 — 좌하단 → 중앙 → 우상단 대각선 (개울을 다리로 건넌다) */
  const ctrl = [[2, 47], [6, 41], [10, 35], [13.5, 30], [17.5, 25.5], [22, 22], [26, 19.5], [30, 16.5], [34, 12.5], [37.5, 8], [40, 3.5], [41.5, -2]];
  const pts = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const [x0, y0] = ctrl[i], [x1, y1] = ctrl[i + 1];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.round(seg / 0.45));
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      pts.push([(x0 + (x1 - x0) * t) * TILE, (y0 + (y1 - y0) * t) * TILE]);
    }
  }
  return pts;
}

function buildWorld() {
  const S_ = S, rnd = S_.rnd, tiles = S_.tiles;
  const setTile = (tx, ty, v) => { if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) tiles[ty * MW + tx] = v; };
  const getTile = (tx, ty) => (tx < 0 || ty < 0 || tx >= MW || ty >= MH ? 255 : tiles[ty * MW + tx]);

  /* 길 중심선 샘플 */
  const pp = pathPoints();
  S_.pathPts = pp;
  /* 시작 지점 — 길 위 2/3 지점(개울·나무다리가 화면에 함께 보이는 곳) */
  {
    const si = Math.floor(pp.length * 0.67);
    S_.spawnTile = { x: Math.floor(pp[si][0] / TILE), y: Math.floor(pp[si][1] / TILE) };
    S_.player.x = (S_.spawnTile.x + 0.5) * TILE;
    S_.player.y = (S_.spawnTile.y + 0.5) * TILE;
  }
  const distToPath = (x, y) => {
    let best = 1e9, bi = 0;
    for (let i = 0; i < pp.length; i += 2) {
      const dx = pp[i][0] - x, dy = pp[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < best) { best = d; bi = i; }
    }
    return { d: Math.sqrt(best), i: bi };
  };
  S_.distToPath = distToPath;

  /* 1) 물 (개울) */
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
      if (Math.abs(cx - riverCenter(cy)) < RIVER_HALF) tiles[ty * MW + tx] = 2;
    }
  }
  /* 2) 길 */
  for (const [px, py] of pp) {
    const r = 1.02 * TILE;
    const t0x = Math.floor((px - r) / TILE), t1x = Math.floor((px + r) / TILE);
    const t0y = Math.floor((py - r) / TILE), t1y = Math.floor((py + r) / TILE);
    for (let ty = t0y; ty <= t1y; ty++) {
      for (let tx = t0x; tx <= t1x; tx++) {
        if (getTile(tx, ty) !== 0) continue;
        const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
        if (Math.hypot(cx - px, cy - py) < r) setTile(tx, ty, 1);
      }
    }
  }
  /* 3) 다리 — 길이 개울을 건너는 타일 */
  S_.bridgePts = [];
  for (const [px, py] of pp) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (getTile(tx, ty) === 2) { S_.bridgePts.push([px, py]); setTile(tx, ty, 3); }
  }
  /* 다리 타일 주변 물 타일을 길 폭만큼 확장 */
  for (const [px, py] of S_.bridgePts) {
    for (let ty = Math.floor(py / TILE) - 1; ty <= Math.floor(py / TILE) + 1; ty++) {
      for (let tx = Math.floor(px / TILE) - 1; tx <= Math.floor(px / TILE) + 1; tx++) {
        if (getTile(tx, ty) === 2) {
          const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
          if (Math.hypot(cx - px, cy - py) < TILE * 1.05) setTile(tx, ty, 3);
        }
      }
    }
  }
  /* 다리 양 끝을 길(1)로 이어 준다 */
  for (const [px, py] of S_.bridgePts) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = tx + ox, ny = ty + oy;
      if (getTile(nx, ny) === 0 && getTile(nx + ox, ny + oy) !== 2) {
        const cx = nx * TILE + TILE / 2, cy = ny * TILE + TILE / 2;
        if (distToPath(cx, cy).d < TILE * 1.35) setTile(nx, ny, 1);
      }
    }
  }

  /* 4) 시작 지점 타일이 물이면 길로 보정 */
  const spTile = S_.spawnTile;
  if (getTile(spTile.x, spTile.y) === 2) setTile(spTile.x, spTile.y, 1);

  /* 5) 도달 가능 영역 BFS */
  const reach = new Uint8Array(MW * MH);
  const q = [[spTile.x, spTile.y]];
  reach[spTile.y * MW + spTile.x] = 1;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + ox, ny = y + oy;
      if (nx < 1 || ny < 1 || nx >= MW - 1 || ny >= MH - 1) continue;
      const idx2 = ny * MW + nx;
      if (reach[idx2]) continue;
      if (tiles[idx2] === 2) continue;
      reach[idx2] = 1; q.push([nx, ny]);
    }
  }
  S_.reach = reach;
  const isReach = (tx, ty) => tx >= 0 && ty >= 0 && tx < MW && ty < MH && !!reach[ty * MW + tx];

  /* 6) 장애물 — 가장자리 숲 벽 + 내부 나무/바위 */
  const obst = S_.obstacles;
  const addTree = (x, y, s) => obst.push({ kind: 'tree', x, y, cx: x, cy: y - 6, r: 9 * s, s, spr: Math.floor(rnd() * 10), pal: Math.floor(rnd() * 2) });
  const addRock = (x, y, s) => obst.push({ kind: 'rock', x, y, cx: x, cy: y - 8 * s, r: 13 * s, s, spr: Math.floor(rnd() * 6) });

  /* 가장자리 나무 벽 (프레임 숲) */
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const edge = tx < 2 || ty < 2 || tx >= MW - 2 || ty >= MH - 2;
      if (!edge) continue;
      if (tiles[ty * MW + tx] === 2) continue; // 개울은 벽 밖까지 흐른다
      const nearInner = tx === 2 && ty >= 2 && ty < MH - 2 || ty === 2 && tx >= 2 && tx < MW - 2 || tx === MW - 3 && ty >= 2 && ty < MH - 2 || ty === MH - 3 && tx >= 2 && tx < MW - 2;
      if (!nearInner && rnd() < 0.45) continue;
      const x = (tx + 0.5 + (rnd() - 0.5) * 0.5) * TILE, y = (ty + 0.5 + (rnd() - 0.5) * 0.5) * TILE;
      if (nearInner) { addTree(x, y, 1.0 + rnd() * 0.28); addTree(x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 26, 0.7 + rnd() * 0.2); }
      else addTree(x, y, 1.05 + rnd() * 0.3);
    }
  }
  /* 내부 나무 */
  let placed = 0;
  for (let i = 0; i < 900 && placed < 34; i++) {
    const tx = 3 + rnd() * (MW - 6), ty = 3 + rnd() * (MH - 6);
    const x = tx * TILE, y = ty * TILE;
    if (!isReach(Math.floor(x / TILE), Math.floor(y / TILE))) continue;
    if (distToPath(x, y).d < TILE * 2.3) continue;
    if (Math.hypot(x - S_.player.x, y - S_.player.y) < TILE * 5) continue;
    if (obst.some((o) => Math.hypot(o.x - x, o.y - y) < TILE * 2.2)) continue;
    addTree(x, y, 0.95 + rnd() * 0.34); placed++;
  }
  /* 바위 */
  placed = 0;
  for (let i = 0; i < 700 && placed < 20; i++) {
    const tx = 3 + rnd() * (MW - 6), ty = 3 + rnd() * (MH - 6);
    const x = tx * TILE, y = ty * TILE;
    if (!isReach(Math.floor(x / TILE), Math.floor(y / TILE))) continue;
    if (distToPath(x, y).d < TILE * 1.6) continue;
    if (Math.hypot(x - S_.player.x, y - S_.player.y) < TILE * 4) continue;
    if (obst.some((o) => Math.hypot(o.x - x, o.y - y) < TILE * 1.8)) continue;
    addRock(x, y, 0.9 + rnd() * 0.5); placed++;
  }

  /* 7) 보물상자 3개 — 길가 풀밭 */
  const chestT = [0.22, 0.64, 0.72];
  for (const f of chestT) {
    const pi = Math.floor(f * (pp.length - 4)) + 2;
    const [px, py] = pp[pi];
    const [qx, qy] = pp[Math.min(pp.length - 1, pi + 4)];
    const tx0 = -(qy - py), ty0 = qx - px; const tl = Math.hypot(tx0, ty0) || 1;
    for (const side of [1, -1]) {
      for (const off of [1.9, 2.4, 3.1]) {
        const x = px + (tx0 / tl) * side * TILE * off, y = py + (ty0 / tl) * side * TILE * off;
        if (!isReach(Math.floor(x / TILE), Math.floor(y / TILE))) continue;
        if (Math.hypot(x - S_.player.x, y - S_.player.y) < TILE * 4) continue;
        if (obst.some((o) => Math.hypot(o.cx - x, o.cy - y) < o.r + 28)) continue;
        if (S_.chests.some((c) => Math.hypot(c.x - x, c.y - y) < TILE * 5)) continue;
        S_.chests.push({ x, y, opened: false, t: 0 });
        break;
      }
      if (S_.chests.some((c) => Math.hypot(c.x - px - (tx0 / tl) * side * TILE * 1.9, c.y - py - (ty0 / tl) * side * TILE * 1.9) < 2)) break;
    }
  }
  while (S_.chests.length < 3) {
    const tx = 5 + rnd() * (MW - 10), ty = 5 + rnd() * (MH - 10);
    const x = tx * TILE, y = ty * TILE;
    if (!isReach(Math.floor(tx), Math.floor(ty))) continue;
    if (obst.some((o) => Math.hypot(o.cx - x, o.cy - y) < o.r + 26)) continue;
    S_.chests.push({ x, y, opened: false, t: 0 });
  }

  /* 8) 몬스터 스폰 지점 */
  for (let i = 0; i < 400 && S_.spawnPoints.length < 22; i++) {
    const tx = 4 + rnd() * (MW - 8), ty = 4 + rnd() * (MH - 8);
    const x = tx * TILE, y = ty * TILE;
    if (!isReach(Math.floor(tx), Math.floor(ty))) continue;
    if (Math.hypot(x - S_.player.x, y - S_.player.y) < TILE * 5.5) continue;
    if (obst.some((o) => Math.hypot(o.cx - x, o.cy - y) < o.r + 22)) continue;
    if (S_.spawnPoints.some((p) => Math.hypot(p.x - x, p.y - y) < TILE * 3)) continue;
    S_.spawnPoints.push({ x, y });
  }

  /* 9) 물결 반짝임 좌표 */
  for (let i = 0; i < 150; i++) {
    const y = rnd() * MAP_H;
    const cx = riverCenter(y) + (rnd() - 0.5) * RIVER_HALF * 1.9;
    S_.shimmers.push({ x: cx, y, o: rnd() });
  }
}

/* ============================ 프리렌더: 스프라이트/베이스/미니맵 ============================ */
function buildSprites() {
  const T = S.T;
  S.spr.tree = [];
  for (let pal = 0; pal < 2; pal++) {
    const colors = pal === 0 ? T.leafA : T.leafB;
    for (let v = 0; v < 5; v++) {
      S.spr.tree.push(makeTreeSprite(T, 0.82 + v * 0.11, hashStr(`${S.region.id}:tree:${pal}:${v}`), colors));
    }
  }
  S.spr.rock = [];
  for (let v = 0; v < 6; v++) S.spr.rock.push(makeRockSprite(T, 0.85 + (v % 3) * 0.14, hashStr(`${S.region.id}:rock:${v}`)));
  S.spr.chestClosed = makeChestSprite(false);
  S.spr.chestOpen = makeChestSprite(true);
}

function paintBase() {
  const T = S.T, rnd = S.rnd;
  const c = mkCanvas(MAP_W, MAP_H), g = c.getContext('2d');
  const tiles = S.tiles;
  const tileAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= MW || ty >= MH ? 0 : tiles[ty * MW + tx]);

  /* 1) 잔디 바탕 — 넓은 파스텔 얼룩 */
  g.fillStyle = T.grass[1]; g.fillRect(0, 0, MAP_W, MAP_H);
  for (let i = 0; i < 1100; i++) {
    const x = rnd() * MAP_W, y = rnd() * MAP_H, r = 26 + rnd() * 70;
    const col = rnd() < 0.5 ? T.grass[0] : (rnd() < 0.5 ? T.grass[2] : T.grassHi);
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, hexA(col, 0.42)); rg.addColorStop(1, hexA(col, 0));
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 260; i++) {
    const x = rnd() * MAP_W, y = rnd() * MAP_H, r = 18 + rnd() * 40;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, hexA(T.grassLo, 0.25)); rg.addColorStop(1, hexA(T.grassLo, 0));
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* 2) 흙길 — 길 중심선을 따라 둥근 붓질 (가장자리 → 본선 → 하이라이트) */
  const pp = S.pathPts;
  const brush = (r, color, step = 2, alpha = 1) => {
    g.fillStyle = color;
    for (let i = 0; i < pp.length; i += step) {
      if (g.globalAlpha !== alpha) g.globalAlpha = alpha;
      g.beginPath(); g.arc(pp[i][0] + (rnd() - 0.5) * 5, pp[i][1] + (rnd() - 0.5) * 5, r * (0.94 + rnd() * 0.12), 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  };
  brush(1.26 * TILE, T.pathEdge);
  brush(1.06 * TILE, T.path[1]);
  brush(0.86 * TILE, T.path[0], 2, 0.7);
  for (let i = 0; i < 420; i++) {
    const [px, py] = pp[Math.floor(rnd() * pp.length)];
    const a = rnd() * Math.PI * 2, d = rnd() * TILE * 0.92;
    const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d;
    const r = 8 + rnd() * 22;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const col = rnd() < 0.5 ? T.path[2] : T.path[1];
    rg.addColorStop(0, hexA(col, 0.5)); rg.addColorStop(1, hexA(col, 0));
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* 길 위 조약돌·자갈 */
  for (let i = 0; i < 260; i++) {
    const [px, py] = pp[Math.floor(rnd() * pp.length)];
    const a = rnd() * Math.PI * 2, d = rnd() * TILE * 0.95;
    g.fillStyle = hexA(rnd() < 0.5 ? T.pebble : tint(T.pebble, 0.35), 0.7);
    g.beginPath(); g.ellipse(px + Math.cos(a) * d, py + Math.sin(a) * d, 2 + rnd() * 3, 1.4 + rnd() * 1.6, rnd() * 3, 0, Math.PI * 2); g.fill();
  }

  /* 3) 개울 — 흘러내리는 띠 + 둑 */
  const strip = (radiusFn, color, step = 8) => {
    g.fillStyle = color;
    for (let y = -20; y < MAP_H + 20; y += step) {
      g.beginPath(); g.arc(riverCenter(y) + Math.sin(y / TILE * 0.5) * 3, y, radiusFn(y), 0, Math.PI * 2); g.fill();
    }
  };
  strip((y) => RIVER_HALF + 11 + Math.sin(y / TILE * 0.31) * 2, T.bank);
  strip((y) => RIVER_HALF + 2, T.water[0]);
  strip((y) => RIVER_HALF - 10, T.water[1]);
  strip((y) => RIVER_HALF * 0.55, T.water[2], 10);
  /* 둑 안쪽 어두운 림 */
  g.strokeStyle = hexA(T.grassLo, 0.4); g.lineWidth = 3;
  for (const side of [-1, 1]) {
    g.beginPath();
    for (let y = -20; y < MAP_H + 20; y += 12) {
      const x = riverCenter(y) + side * (RIVER_HALF + 12);
      if (y === -20) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  /* 물결 하이라이트 (정적) */
  g.lineCap = 'round';
  for (const s of S.shimmers) {
    if (s.o > 0.72) {
      g.strokeStyle = hexA(T.waterHi, 0.42); g.lineWidth = 2;
      g.beginPath(); g.moveTo(s.x - 8, s.y); g.quadraticCurveTo(s.x, s.y - 4, s.x + 8, s.y); g.stroke();
    } else if (s.o < 0.1) {
      g.fillStyle = hexA(T.waterHi, 0.55); g.beginPath(); g.arc(s.x, s.y, 2, 0, Math.PI * 2); g.fill();
    }
  }

  /* 4) 나무다리 — 길이 개울을 건너는 구간에 널빤지 + 난간 */
  if (S.bridgePts && S.bridgePts.length) drawBridgeBase(g);

  /* 4b) 둥근 덤불 (통과 가능한 장식) */
  for (let i = 0; i < 120; i++) {
    const x = rnd() * MAP_W, y = rnd() * MAP_H;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tileAt(tx, ty) !== 0) continue;
    if (S.distToPath(x, y).d < TILE * 1.45) continue;
    if (S.obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < 44)) continue;
    if (S.chests.some((c) => Math.hypot(c.x - x, c.y - y) < 52)) continue;
    const bz = 0.72 + rnd() * 0.5;
    const pal = rnd() < 0.5 ? T.leafA : T.leafB;
    g.fillStyle = 'rgba(22,34,14,.16)';
    g.beginPath(); g.ellipse(x + 3, y + 1, 22 * bz, 7 * bz, 0, 0, Math.PI * 2); g.fill();
    leafBlob(g, x - 12 * bz, y - 8 * bz, 12 * bz, pal, hexA(T.leafOutline, 0.5));
    leafBlob(g, x + 12 * bz, y - 7 * bz, 12 * bz, pal, hexA(T.leafOutline, 0.5));
    leafBlob(g, x, y - 14 * bz, 14 * bz, pal, hexA(T.leafOutline, 0.55));
    if (rnd() < 0.55) {
      g.fillStyle = T.flower[Math.floor(rnd() * T.flower.length)];
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * 26 * bz, y - 11 * bz + (rnd() - 0.5) * 13 * bz, 2.2, 0, Math.PI * 2); g.fill(); }
    }
  }

  /* 5) 잔디 장식 — 풀숲, 꽃, 클로버 */
  for (let i = 0; i < 2900; i++) {
    const x = rnd() * MAP_W, y = rnd() * MAP_H;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tileAt(tx, ty) !== 0) continue;
    const kind = rnd();
    if (kind < 0.42) {
      /* 풀숲 */
      const col = rnd() < 0.5 ? T.grassLo : T.grassHi;
      g.strokeStyle = hexA(col, 0.85); g.lineWidth = 2; g.lineCap = 'round';
      const n = 3 + Math.floor(rnd() * 3);
      for (let j = 0; j < n; j++) {
        const dx = (j - (n - 1) / 2) * 3.4;
        g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx * 1.3, y - 6, x + dx * 1.8 + (rnd() - 0.5) * 3, y - 9 - rnd() * 4); g.stroke();
      }
    } else if (kind < 0.72) {
      /* 꽃 송이 */
      const col = T.flower[Math.floor(rnd() * T.flower.length)];
      const n = 1 + Math.floor(rnd() * 3);
      for (let j = 0; j < n; j++) {
        const fx = x + (rnd() - 0.5) * 22, fy = y + (rnd() - 0.5) * 16;
        g.fillStyle = hexA(col, 0.95);
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + rnd();
          g.beginPath(); g.arc(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.2, 2.1, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#ffe066'; g.beginPath(); g.arc(fx, fy, 1.5, 0, Math.PI * 2); g.fill();
      }
    } else if (kind < 0.86) {
      /* 잎사귀 점 */
      g.fillStyle = hexA(rnd() < 0.5 ? T.grassLo : T.grassHi, 0.7);
      g.beginPath(); g.ellipse(x, y, 4, 2, rnd() * 3, 0, Math.PI * 2); g.fill();
    } else {
      /* 작은 자갈 */
      g.fillStyle = hexA(T.pebble, 0.75);
      g.beginPath(); g.ellipse(x, y, 3 + rnd() * 2, 2 + rnd() * 1.4, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  }
  /* 수련잎 (물가) */
  for (let i = 0; i < 40; i++) {
    const y = rnd() * MAP_H, x = riverCenter(y) + (rnd() - 0.5) * RIVER_HALF * 1.3;
    if (rnd() < 0.5) continue;
    g.fillStyle = hexA(T.leafB[2], 0.85);
    g.beginPath(); g.ellipse(x, y, 8, 5.4, rnd() * 3, 0.3, Math.PI * 2 - 0.2); g.lineTo(x, y); g.closePath(); g.fill();
  }

  /* 6) 부(部)별 분위기 색조 */
  if (S.part === 2) { g.fillStyle = 'rgba(52, 18, 78, 0.12)'; g.fillRect(0, 0, MAP_W, MAP_H); }
  if (S.part === 3) { g.fillStyle = 'rgba(255, 242, 190, 0.10)'; g.fillRect(0, 0, MAP_W, MAP_H); }
  /* 7) 햇살 얼룩 (밝은 파스텔 빛무리) */
  for (let i = 0; i < 26; i++) {
    const x = rnd() * MAP_W, y = rnd() * MAP_H, r = 90 + rnd() * 120;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(255,250,214,0.16)'); rg.addColorStop(1, 'rgba(255,250,214,0)');
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  S.mapCanvas = c;
}

function drawBridgeBase(g) {
  const T = S.T;
  const pts = S.bridgePts;
  /* 다리 방향(접선)과 중심 계산 */
  const a = pts[0], b = pts[pts.length - 1];
  const dirx = b[0] - a[0], diry = b[1] - a[1];
  const len = Math.hypot(dirx, diry) || 1;
  const ux = dirx / len, uy = diry / len;       // 진행 방향
  const px = -uy, py = ux;                     // 수직(폭) 방향
  const halfW = TILE * 1.22;
  const ext = 26;
  const cxm = (a[0] + b[0]) / 2, cym = (a[1] + b[1]) / 2;
  const startX = a[0] - ux * ext, startY = a[1] - uy * ext;
  const total = len + ext * 2;

  /* 다리 그림자 */
  g.save();
  g.translate(6, 8);
  g.strokeStyle = 'rgba(30,20,10,.22)'; g.lineWidth = halfW * 2; g.lineCap = 'butt';
  g.beginPath(); g.moveTo(startX, startY); g.lineTo(startX + ux * total, startY + uy * total); g.stroke();
  g.restore();

  /* 널빤지 */
  const plank = 11, gap = 2.2;
  let d = 0, i = 0;
  while (d < total) {
    const bx = startX + ux * d, by = startY + uy * d;
    g.save();
    g.translate(bx, by); g.rotate(Math.atan2(uy, ux));
    const col = i % 2 === 0 ? T.bridge[0] : T.bridge[1];
    const gr = g.createLinearGradient(0, -halfW, 0, halfW);
    gr.addColorStop(0, tint(col, 0.16)); gr.addColorStop(0.5, col); gr.addColorStop(1, tint(col, -0.16));
    g.fillStyle = gr;
    rr(g, -plank / 2, -halfW, plank - gap, halfW * 2, 3); g.fill();
    g.strokeStyle = 'rgba(60,36,16,.45)'; g.lineWidth = 1.4; g.stroke();
    /* 못 */
    g.fillStyle = 'rgba(60,36,16,.5)';
    g.beginPath(); g.arc(0, -halfW + 9, 1.4, 0, Math.PI * 2); g.arc(0, halfW - 9, 1.4, 0, Math.PI * 2); g.fill();
    g.restore();
    d += plank; i++;
  }
  /* 난간 기둥 + 밧줄 */
  const posts = 5;
  for (const side of [-1, 1]) {
    const ox = px * side * (halfW - 6), oy = py * side * (halfW - 6);
    /* 밧줄 */
    g.strokeStyle = tint(T.bridge[2], -0.12); g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(startX + ox, startY + oy); g.lineTo(startX + ux * total + ox, startY + uy * total + oy); g.stroke();
    g.strokeStyle = tint(T.bridge[0], 0.2); g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(startX + ox, startY + oy - 1.4); g.lineTo(startX + ux * total + ox, startY + uy * total + oy - 1.4); g.stroke();
    for (let k = 0; k <= posts; k++) {
      const t = (k / posts) * total;
      const x = startX + ux * t + ox, y = startY + uy * t + oy;
      /* 기둥 */
      g.fillStyle = T.bridge[2];
      rr(g, x - 5.5, y - 15, 11, 22, 3.4); g.fill();
      g.strokeStyle = 'rgba(50,30,12,.5)'; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = tint(T.bridge[0], 0.25);
      rr(g, x - 3.6, y - 15, 4.2, 19, 2); g.fill();
      g.fillStyle = T.bridge[1];
      g.beginPath(); g.arc(x, y - 17, 6.2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(50,30,12,.5)'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = hexA(tint(T.bridge[0], 0.3), 0.9);
      g.beginPath(); g.arc(x - 1.4, y - 18.6, 2, 0, Math.PI * 2); g.fill();
    }
  }
  /* 다리 양 끝 단면 */
  for (const t of [0, total]) {
    const bx = startX + ux * t, by = startY + uy * t;
    g.save(); g.translate(bx, by); g.rotate(Math.atan2(uy, ux));
    g.fillStyle = T.bridge[2]; rr(g, -4, -halfW, 8, halfW * 2, 3); g.fill();
    g.restore();
  }
}

function buildMiniBase() {
  const size = 158;
  const c = mkCanvas(size, size), g = c.getContext('2d');
  const T = S.T, tiles = S.tiles, k = size / MAP_W;
  g.fillStyle = T.grass[0]; g.fillRect(0, 0, size, size);
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const v = tiles[ty * MW + tx];
      if (v === 1) { g.fillStyle = T.path[0]; g.fillRect(tx * TILE * k, ty * TILE * k, TILE * k + 0.6, TILE * k + 0.6); }
      else if (v === 2) { g.fillStyle = T.water[1]; g.fillRect(tx * TILE * k, ty * TILE * k, TILE * k + 0.6, TILE * k + 0.6); }
      else if (v === 3) { g.fillStyle = T.bridge[1]; g.fillRect(tx * TILE * k, ty * TILE * k, TILE * k + 0.6, TILE * k + 0.6); }
    }
  }
  /* 나무·바위 점 */
  for (const o of S.obstacles) {
    if (o.kind === 'tree') {
      g.fillStyle = hexA(T.leafA[3], 0.85);
      g.beginPath(); g.arc(o.x * k, (o.y - 26) * k, 7.5 * k * (o.s + 0.4), 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = hexA(T.rock[1], 0.9);
      g.beginPath(); g.arc(o.x * k, o.y * k, 4 * k * (o.s + 0.5), 0, Math.PI * 2); g.fill();
    }
  }
  S.miniBase = c;
  S.miniCtx = S.mini.getContext('2d');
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
  P.atkCd = 0.40 * speed;
  P.attack = { t: 0, dur: 0.30, dir: P.facing, hit: false };
  P.facing = P.attack.dir;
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
  sfx.tap();
}

function useSkill(i) {
  if (!S || S.paused) return;
  const sk = S.skills[i]; const P = S.player;
  if (!sk || sk.cdLeft > 0 || P.downT > 0) return;
  sk.cdLeft = sk.cd;
  const baseAtk = S.stats.atk * 10;
  if (sk.role === 'swirl') {
    /* 회오리 베기 — 주변 광역 */
    const R = 150;
    addFx({ kind: 'nova', x: P.x, y: P.y - 24, t: 0, dur: 0.5, r: R, color: '#8fe0ff' });
    P.attack = { t: 0, dur: 0.36, dir: P.facing, hit: false, spin: true };
    for (const m of S.monsters) {
      if (m.dead) continue;
      if (Math.hypot(m.x - P.x, m.y - P.y) < R + 16) {
        const crit = (S.forceCrit || Math.random() < S.stats.crit / 100);
        let dmg = baseAtk * 1.35 * sk.mult * (0.95 + Math.random() * 0.12);
        if (crit) dmg *= 1.85;
        damageMonster(m, Math.round(dmg), P.x, P.y, crit, true);
      }
    }
    for (const c of S.chests) if (!c.opened && Math.hypot(c.x - P.x, c.y - P.y) < R + 16) openChest(c);
    addFloat(P.x, P.y - 78, sk.name, 'skill', '#bff0ff');
    sfx.crit();
  } else if (sk.role === 'leaf') {
    /* 치유 — 최대 체력 30% 회복 */
    const heal = Math.round(P.maxHp * sk.mult);
    const real = Math.min(P.maxHp - P.hp, heal);
    P.hp += real;
    addFloat(P.x, P.y - 76, `+${nf(real)}`, 'heal');
    addFx({ kind: 'heal', x: P.x, y: P.y, t: 0, dur: 0.8 });
    spawnParticles(P.x, P.y - 30, 14, '#c8f78a', 'leaf');
    addFloat(P.x, P.y - 100, sk.name, 'skill', '#d8ffb0');
    sfx.heal();
  } else {
    /* 질풍 가속 — 5초간 이동/공격 속도 상승 + 둔화 면역 느낌 */
    P.hasteT = 5.0;
    addFloat(P.x, P.y - 78, sk.name, 'skill', '#c4ffd0');
    addFx({ kind: 'haste', x: P.x, y: P.y, t: 0, dur: 0.6 });
    spawnParticles(P.x, P.y - 30, 12, '#b8f5c0', 'spark');
    sfx.reward();
  }
}

function doAttackHit() {
  const P = S.player, A = P.attack;
  const baseAtk = S.stats.atk * 10;
  const R = A.spin ? 0 : 96;
  const arc = 1.15;
  const hasteMul = P.hasteT > 0 ? 1.12 : 1;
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
    damageMonster(m, Math.round(dmg), P.x, P.y, crit, false);
  }
  for (const c of S.chests) {
    if (c.opened) continue;
    const d = Math.hypot(c.x - P.x, c.y - P.y);
    if (d < R + 14) openChest(c);
  }
}

function damageMonster(m, dmg, fromX, fromY, crit, silent) {
  if (m.dead) return;
  m.hp -= dmg;
  m.hitT = 0.15;
  const ang = Math.atan2(m.y - fromY, m.x - fromX);
  const kb = m.isBoss ? 26 : 150;
  m.kbx += Math.cos(ang) * kb; m.kby += Math.sin(ang) * kb;
  addFloat(m.x + (Math.random() - 0.5) * 16, m.y - m.size * 0.9, nf(dmg), crit ? 'crit' : 'dmg');
  if (crit) { S.cam.shake = Math.max(S.cam.shake, 4.5); sfx.crit(); } else if (!silent) sfx.hit();
  spawnParticles(m.x, m.y - m.size * 0.5, crit ? 8 : 4, '#fff6c0', 'spark');
  if (m.hp <= 0) killMonster(m);
}

function killMonster(m) {
  if (m.dead) return;
  m.dead = true; m.deadT = 0;
  S.kills = Math.min(TARGET, S.kills + 1);
  S.killsShown = -1;
  const region = S.region;
  const goldTotal = m.isBoss ? Math.round(region.rewards.gold * 1.25) : Math.max(3, Math.round(region.rewards.gold * 0.075));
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
  if (S.kills < TARGET || S.cleared) {
    S.respawnQ.push({ t: m.isBoss ? 99 : 1.6 + Math.random() * 1.2, key: m.key });
  }
  if (!m.isBoss && S.kills >= BOSS_AT && !S.bossSpawned) spawnBoss();
  if (S.kills >= TARGET && !S.cleared) onClear();
}

function spawnMonster(key, x, y, isBoss) {
  if (!key) key = 'm-slime';
  const hpBase = S.stats.atk * 10;
  const scale = 1 + S.regionIdx * 0.14 + (S.part - 1) * 0.3;
  const hp = Math.round(hpBase * (isBoss ? 11 : 2.2 * scale) * (0.92 + Math.random() * 0.2));
  const m = {
    key, name: monName(key), isBoss: !!isBoss,
    x, y, homeX: x, homeY: y,
    hp, maxHp: hp,
    size: (MON_SIZE[key] || 58) * (isBoss ? 1.0 : 0.92 + Math.random() * 0.16),
    r: isBoss ? 34 : 19,
    aggro: isBoss ? 300 : 160,
    speed: isBoss ? 74 : 52 + Math.random() * 14,
    reach: isBoss ? 66 : 42,
    state: 'wander', wt: 0, wx: x, wy: y, windup: 0, atkCd: 0.6 + Math.random() * 0.8,
    hitT: 0, kbx: 0, kby: 0, seed: Math.random() * 10, flip: false,
    dead: false, deadT: 0, lunge: 0, shock: 0, shockT: 0,
  };
  S.monsters.push(m);
  if (isBoss) { S.boss = m; S.bossAlive = true; }
  return m;
}

function spawnBoss() {
  S.bossSpawned = true;
  const key = FIELD_BOSS[S.region.id] || 'm-treeking';
  let best = S.spawnPoints[0], bd = -1;
  for (const p of S.spawnPoints) {
    const d = Math.hypot(p.x - S.player.x, p.y - S.player.y);
    if (d > bd) { bd = d; best = p; }
  }
  if (!best) best = { x: S.player.x + 200, y: S.player.y - 200 };
  spawnMonster(key, best.x, best.y, true);
  const b = S.dom.bossTxt;
  b.textContent = `${monName(key)} 등장!`;
  S.dom.boss.classList.add('on');
  S.bossAlertT = 2.6;
  S.cam.shake = 8;
  sfx.win();
}

function damagePlayer(amount, fromX, fromY) {
  const P = S.player;
  if (P.invuln > 0 || P.dashT > 0 || P.downT > 0) return;
  const red = S.stats.red || 0;
  const dmg = Math.max(1, Math.round(amount * (1 - red)));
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
  const gold = Math.max(12, Math.round(region.rewards.gold * 0.55 * (0.85 + Math.random() * 0.3)));
  const shards = Math.max(1, Math.round(region.rewards.shards * 0.35));
  addGold(gold); addShards(shards);
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 60;
    S.coins.push({ x: c.x, y: c.y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, z: 14 + Math.random() * 18, vz: 110 + Math.random() * 80, amt: Math.round(gold / 6), age: 0, phase: Math.random() * 6, magnet: false });
  }
  addFloat(c.x, c.y - 54, '보물상자!', 'info');
  addFloat(c.x, c.y - 76, `+${shards}★`, 'info');
  spawnParticles(c.x, c.y - 20, 16, '#ffe17a', 'spark');
  sfx.reward();
  toast(`🎁 <b>보물상자</b> 획득 · 골드 +${nf(gold)} · 별 조각 +${shards}`);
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
  if (region.key && !hasKey(region.key)) { grantKey(region.key); keyName = KEYS[region.key].name; }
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
  S.floats.push({ x, y, text, kind, color, age: 0, life: kind === 'crit' ? 1.05 : kind === 'info' ? 1.15 : kind === 'skill' ? 1.0 : 0.85 });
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
  dt = Math.min(dt, 0.05) * (s.timeScale ?? 1);
  if (!s.paused) {
    s.time += dt;
    update(dt);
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
  for (const o of s.obstacles) {
    const dx = x - o.cx, dy = y - o.cy, rr2 = o.r + r;
    if (dx * dx + dy * dy < rr2 * rr2) return true;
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
  let best = S.spawnPoints[0], bd = -1;
  for (const p of S.spawnPoints) {
    if (Math.hypot(p.x - S.player.x, p.y - S.player.y) < TILE * 4.5) continue;
    const d = Math.random() * 1000 + Math.hypot(p.x - S.player.x, p.y - S.player.y) * 0.2;
    if (d > bd) { bd = d; best = p; }
  }
  return best || { x: S.player.x + 200, y: S.player.y - 200 };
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
  for (const sk of s.skills) sk.cdLeft = Math.max(0, sk.cdLeft - dt);

  /* --- 플레이어 이동 --- */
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
    const moving = Math.hypot(P.vx, P.vy) > 18;
    if (moving) {
      P.facing = Math.atan2(P.vy, P.vx);
      if (Math.abs(P.vx) > 26) P.flip = P.vx < 0;
      P.stepT += dt * (P.hasteT > 0 ? 1.35 : 1);
    }
  }

  /* --- 플레이어 공격 진행 --- */
  if (P.attack) {
    P.attack.t += dt;
    if (!P.attack.hit && P.attack.t >= P.attack.dur * 0.34) {
      P.attack.hit = true;
      if (!P.attack.spin) {
        addFx({ kind: 'slash', x: P.x, y: P.y - 26, dir: P.attack.dir, t: 0, dur: 0.30, r: 76, arc: 1.4 });
        spawnParticles(P.x + Math.cos(P.attack.dir) * 52, P.y - 26 + Math.sin(P.attack.dir) * 52, 5, '#cdeeff', 'spark');
      }
      doAttackHit();
    }
    if (P.attack.t >= P.attack.dur) P.attack = null;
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
    if (m.state === 'chase') {
      if (m.windup > 0) {
        m.windup -= dt;
        if (m.windup <= 0) {
          /* 공격 판정 */
          if (m.isBoss) {
            m.shock = 1; m.shockT = 0.05;
            addFx({ kind: 'nova', x: m.x, y: m.y - 24, t: 0, dur: 0.45, r: 96, color: '#ff8a5a' });
            if (d < m.reach + 40) damagePlayer(Math.round(P.maxHp * (0.085 + s.regionIdx * 0.006)), m.x, m.y);
            s.cam.shake = Math.max(s.cam.shake, 4);
          } else if (d < m.reach + 16) {
            damagePlayer(Math.round(P.maxHp * (0.052 + s.regionIdx * 0.007)), m.x, m.y);
          }
          m.atkCd = m.isBoss ? 1.7 : 1.1 + Math.random() * 0.4;
          addFx({ kind: 'claw', x: m.x + (dx / d) * 26, y: m.y - 18 + (dy / d) * 14, dir: Math.atan2(dy, dx), t: 0, dur: 0.22 });
        }
      } else {
        m.atkCd -= dt;
        if (m.atkCd <= 0 && d < m.reach + 6) {
          m.windup = m.isBoss ? 0.62 : 0.42;
        } else if (d > m.reach - 4) {
          const sp = m.speed * (m.windup > 0 ? 0 : 1);
          const nx = (dx / d) * sp * dt, ny = (dy / d) * sp * dt;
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
        moveEnt(m, (wdx / wd) * 24 * dt, (wdy / wd) * 24 * dt, 10);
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

  /* --- 재등장 --- */
  for (let i = s.respawnQ.length - 1; i >= 0; i--) {
    const r = s.respawnQ[i];
    r.t -= dt;
    if (r.t <= 0) {
      s.respawnQ.splice(i, 1);
      const alive = s.monsters.filter((m) => !m.dead && !m.isBoss).length;
      if (alive < 11) {
        const sp = pickFarSpawn();
        spawnMonster(r.key, sp.x + (Math.random() - 0.5) * 30, sp.y + (Math.random() - 0.5) * 30, false);
      }
    }
  }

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
  /* 스킬 메달 쿨타임 표시 */
  for (let i = 0; i < 3; i++) {
    const el = s.dom.skEls[i], sk = s.skills[i];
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

  /* 베이스 맵 (가시 영역만) */
  const sx = clamp(camL, 0, MAP_W), sy = clamp(camT, 0, MAP_H);
  const ex = clamp(camL + vw, 0, MAP_W), ey = clamp(camT + vh, 0, MAP_H);
  if (ex > sx && ey > sy) {
    ctx.drawImage(s.mapCanvas, sx, sy, ex - sx, ey - sy, sx - camL, sy - camT, ex - sx, ey - sy);
  }

  ctx.save();
  ctx.translate(-camL, -camT);
  const l = camL - 90, r = camL + vw + 90, t0 = camT - 140, b0 = camT + vh + 120;

  /* 물결 반짝임 (살아있는 개울) */
  ctx.lineCap = 'round';
  for (const p of s.shimmers) {
    if (p.x < camL - 30 || p.x > camL + vw + 30 || p.y < camT - 30 || p.y > camT + vh + 30) continue;
    const ph = (time * 0.45 + p.o) % 1;
    const yy = p.y + ph * 22;
    const a = Math.sin(ph * Math.PI) * 0.55;
    ctx.strokeStyle = hexA(T.waterHi, a); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x - 7, yy); ctx.quadraticCurveTo(p.x, yy - 3.4, p.x + 7, yy); ctx.stroke();
  }

  /* Y 정렬 드로우 리스트 */
  const dl = [];
  for (const o of s.obstacles) {
    if (o.x < l || o.x > r || o.y < t0 || o.y > b0) continue;
    dl.push({ y: o.y, o, k: 'obs' });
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
    if (it.k === 'obs') {
      const o = it.o;
      if (o.kind === 'tree') {
        const sp = s.spr.tree[(o.pal * 5 + (o.spr % 5)) % s.spr.tree.length];
        const sway = Math.sin(time * 1.1 + o.x * 0.02) * 0.012;
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(sway);
        ctx.drawImage(sp.c, -sp.ax * (o.s / 1.04), -sp.ay * (o.s / 1.04), sp.c.width * (o.s / 1.04), sp.c.height * (o.s / 1.04));
        ctx.restore();
      } else {
        const sp = s.spr.rock[o.spr % s.spr.rock.length];
        const k2 = o.s / 0.9;
        ctx.drawImage(sp.c, o.x - sp.ax * k2, o.y - sp.ay * k2, sp.c.width * k2, sp.c.height * k2);
      }
    } else if (it.k === 'chest') {
      drawChest(ctx, it.o);
    } else if (it.k === 'coin') {
      drawCoin(ctx, it.o, time);
    } else if (it.k === 'mon') {
      drawMonster(ctx, it.o, time);
    } else if (it.k === 'player') {
      drawPlayer(ctx, P, time);
    }
  }

  /* 이펙트 (전투 연출) */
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

  /* 미니맵 */
  if ((s.frame & 1) === 0) drawMini();
  s.frame++;
}

function drawChest(ctx, c) {
  const sp = c.opened ? S.spr.chestOpen : S.spr.chestClosed;
  const bounce = c.opened ? Math.max(0, 1 - c.t * 3) * 3 : Math.sin(S.time * 2.2 + c.x) * 1.2;
  if (c.opened) {
    /* 열린 상자 위로 피어오르는 반짝임 */
    const ph = (S.time * 0.8) % 1;
    ctx.fillStyle = `rgba(255,236,150,${0.5 * (1 - ph)})`;
    for (let i = 0; i < 3; i++) {
      const a = S.time * 1.5 + i * 2.1;
      ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * 14, c.y - 44 - ph * 26 - i * 4, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    /* 아직 안 연 상자 — 은은한 반짝이 */
    const tw = 0.5 + 0.5 * Math.sin(S.time * 3 + c.x);
    ctx.fillStyle = `rgba(255,244,190,${0.5 + tw * 0.4})`;
    ctx.beginPath(); ctx.arc(c.x + 16, c.y - 44, 2.4, 0, Math.PI * 2); ctx.fill();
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
  const size = 104;
  const moving = Math.hypot(P.vx, P.vy) > 18 && P.dashT <= 0 && P.downT <= 0;
  const walkBob = moving ? -Math.abs(Math.sin(P.stepT * 11)) * 3.2 : Math.sin(time * 2.2) * 1.2;
  const breathe = 1 + Math.sin(time * 2.2) * 0.012;

  /* 그림자 */
  ctx.fillStyle = 'rgba(20,32,14,.26)';
  ctx.beginPath(); ctx.ellipse(P.x, P.y + 2, 29, 10, 0, 0, Math.PI * 2); ctx.fill();
  /* 가속 오라 */
  if (P.hasteT > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(150,240,170,${0.35 + 0.2 * Math.sin(time * 10)})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(P.x, P.y - 2, 32 + Math.sin(time * 8) * 2, 12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /* 공격 중이면 몸을 살짝 기울인다 */
  const atkP = P.attack ? P.attack.t / P.attack.dur : 0;
  let lean = 0;
  if (P.attack && !P.attack.spin) lean = Math.sin(atkP * Math.PI) * 0.14 * (P.flip ? -1 : 1);

  ctx.save();
  ctx.translate(P.x, P.y + walkBob);
  if (P.dashT > 0) ctx.rotate(P.dashDx < 0 ? -0.22 : 0.22);
  else ctx.rotate(lean);
  const flip = P.flip ? -1 : 1;
  ctx.scale(flip, breathe);
  if (P.invuln > 0 && P.hurtT > 0 && Math.floor(time * 26) % 2 === 0) ctx.globalAlpha = 0.55;
  if (img && img.complete && img.naturalWidth) {
    ctx.drawImage(img, -size / 2, -size + 4, size, size);
  } else {
    ctx.fillStyle = '#7fbf5a';
    ctx.beginPath(); ctx.arc(0, -size * 0.42, size * 0.34, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  /* 무기 + 검기 — 공격 중에만 */
  if (P.attack && !P.attack.spin) {
    const A = P.attack;
    const p = clamp(A.t / A.dur, 0, 1);
    const ease = 1 - Math.pow(1 - p, 1.8);
    const arcHalf = 1.15;
    const ang = A.dir - arcHalf + arcHalf * 2 * ease;
    const hx = P.x + Math.cos(ang) * 20, hy = P.y - 30 + Math.sin(ang) * 12;
    ctx.save();
    ctx.shadowColor = 'rgba(150,220,255,.9)'; ctx.shadowBlur = 10;
    drawSword(ctx, hx, hy, ang, 50);
    ctx.restore();
    if (p < 0.9) {
      const a0 = Math.max(A.dir - arcHalf, ang - 1.15);
      const alpha = 1 - p * 0.85;
      ctx.save();
      ctx.translate(P.x, P.y - 24);
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(150,220,255,${0.52 * alpha})`; ctx.lineWidth = 25 * (1 - p * 0.3);
      ctx.shadowColor = 'rgba(150,225,255,.95)'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(0, 0, 70, a0, ang + 0.08); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(255,255,255,${0.95 * alpha})`; ctx.lineWidth = 9.5 * (1 - p * 0.25);
      ctx.beginPath(); ctx.arc(0, 0, 75, Math.min(ang, a0 + 0.95), ang + 0.12); ctx.stroke();
      ctx.strokeStyle = `rgba(110,195,255,${0.6 * alpha})`; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, 57, a0, ang - 0.12); ctx.stroke();
      ctx.restore();
    }
  } else if (P.attack && P.attack.spin) {
    const p = clamp(P.attack.t / P.attack.dur, 0, 1);
    ctx.save();
    ctx.translate(P.x, P.y - 24);
    for (let i = 0; i < 3; i++) {
      const a = p * Math.PI * 4 + i * 2.1;
      ctx.strokeStyle = `rgba(200,240,255,${0.7 * (1 - p)})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, 52 + i * 16, a, a + 1.7); ctx.stroke();
    }
    ctx.restore();
    drawSword(ctx, P.x + Math.cos(p * 16) * 34, P.y - 14 + Math.sin(p * 16) * 12, p * 16, 48);
  } else if (P.dashT > 0) {
    drawSword(ctx, P.x - P.dashDx * 12 + 10, P.y - 28 + 6, P.facing, 40);
  }
}

function drawSword(ctx, px, py, ang, len) {
  ctx.save();
  ctx.translate(px, py); ctx.rotate(ang);
  ctx.lineCap = 'round';
  /* 손잡이 */
  ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(5, 0); ctx.stroke();
  /* 폼멜 */
  ctx.fillStyle = '#ffd76a'; ctx.strokeStyle = '#8a5a18'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(-13, 0, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  /* 검신 */
  const bw = 7;
  const g = ctx.createLinearGradient(0, -bw, 0, bw);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#d4e6ff'); g.addColorStop(1, '#92abdc');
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

function drawFx(ctx, f) {
  const p = clamp(f.t / f.dur, 0, 1);
  if (f.kind === 'slash') {
    const alpha = 1 - p;
    ctx.save();
    ctx.translate(f.x, f.y); ctx.lineCap = 'round';
    const a0 = f.dir - f.arc * (1 - p * 0.35), a1 = f.dir + 0.12;
    ctx.strokeStyle = `rgba(150,220,255,${0.5 * alpha})`; ctx.lineWidth = 24 * (1 - p * 0.35);
    ctx.shadowColor = 'rgba(150,225,255,.95)'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(0, 0, f.r, a0, a1); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255,255,255,${0.92 * alpha})`; ctx.lineWidth = 9 * (1 - p * 0.3);
    ctx.beginPath(); ctx.arc(0, 0, f.r + 3, Math.min(a1 - 0.1, a0 + 0.95), a1); ctx.stroke();
    ctx.restore();
  } else if (f.kind === 'nova') {
    ctx.save();
    ctx.translate(f.x, f.y);
    const rr2 = f.r * (0.35 + p * 0.75);
    ctx.strokeStyle = hexA(f.color, (1 - p) * 0.9); ctx.lineWidth = 10 * (1 - p * 0.5);
    ctx.beginPath(); ctx.arc(0, 0, rr2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.7})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, rr2 * 0.82, 0, Math.PI * 2); ctx.stroke();
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rr2);
    rg.addColorStop(0, hexA(f.color, (1 - p) * 0.24)); rg.addColorStop(1, hexA(f.color, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, rr2, 0, Math.PI * 2); ctx.fill();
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
    ctx.translate(f.x, f.y - 26); ctx.rotate(f.dir); ctx.globalAlpha = (1 - p) * 0.6;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      rr(ctx, -20 - i * 16 - p * 20, -16 + i * 9, 26, 5, 2.5); ctx.fill();
    }
    ctx.restore();
  } else if (f.kind === 'after') {
    const img = getImg(charImg(state.char));
    if (img && img.complete && img.naturalWidth) {
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.28;
      ctx.translate(f.x, f.y); ctx.scale(f.flip ? -1 : 1, 1);
      ctx.drawImage(img, -52, -98, 104, 104);
      ctx.restore();
    }
  }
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
  const rise = (f.kind === 'info' || f.kind === 'skill' ? 30 : 54) * (1 - Math.pow(1 - p, 2.2));
  const pop = p < 0.16 ? 0.62 + (p / 0.16) * 0.5 : 1.12 - Math.min(0.12, (p - 0.16) * 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(f.x, f.y - rise);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (f.kind === 'crit') {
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

function drawMini() {
  const s = S, g = s.miniCtx;
  if (!g || !s.miniBase) return;
  const W = 158, k = W / MAP_W;
  g.clearRect(0, 0, W, W);
  g.drawImage(s.miniBase, 0, 0);
  /* 보물상자 */
  for (const c of s.chests) {
    if (c.opened) continue;
    const x = c.x * k, y = c.y * k;
    g.fillStyle = '#ffe27a'; g.strokeStyle = '#7a4e14'; g.lineWidth = 1.2;
    rr(g, x - 3.4, y - 3.4, 6.8, 6.8, 1.6); g.fill(); g.stroke();
  }
  /* 몬스터 */
  for (const m of s.monsters) {
    if (m.dead || m.isBoss) continue;
    g.fillStyle = '#e8553c';
    g.beginPath(); g.arc(m.x * k, m.y * k, 2.6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.8; g.stroke();
  }
  if (s.boss && !s.boss.dead) {
    const b = s.boss;
    g.fillStyle = '#ff3b2a';
    g.beginPath(); g.arc(b.x * k, b.y * k, 4.4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffe27a'; g.lineWidth = 1.4; g.stroke();
  }
  /* 내 위치 (시안과 같은 하늘색 점 + 흰 테두리) */
  const P = s.player;
  g.fillStyle = '#8fd8ee'; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
  g.beginPath(); g.arc(P.x * k, P.y * k, 5.2, 0, Math.PI * 2); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(40,70,90,.55)'; g.lineWidth = 0.8; g.stroke();
}
