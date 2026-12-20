/* =========================================================
   평면 액션 RPG 필드 탐험 (원정 13지역) — 확정 시안: downloads/world_rpg_preview.png
   - Canvas 2D 필드(타일맵 · 흙길 · 개울/나무다리 · 나무 · 바위 · 풀/꽃 · 보물상자)
   - 카메라 추적, 좌하 조이스틱(터치/마우스) + WASD/방향키, 우하 공격 · 대시 · 스킬 메달 3개
   - 몬스터 배회/추격/공격, 처치 20마리 목표(+보스), 보물상자, 클리어 보상 팝업
   ========================================================= */
import { nf, clamp, tint } from '../core/util.js?v=20261220_3';
import { sfx } from '../core/audio.js?v=20261220_3';
import { state, addGold, addShards, grantItem, hasKey, grantKey, playerStats } from '../core/state.js?v=20261220_3';
import { REGIONS, KEYS, PART_INFO, monName } from '../data/world.js?v=20261220_3';
import { ITEMS } from '../data/items.js?v=20261220_3';
import { SKILL2_BY_ID, ELEMENTS } from '../data/skills2.js?v=20261220_3';
import { charImg, charScale } from '../data/chars.js?v=20261220_3';
import { charFace, monArt } from '../art.js?v=20261220_3';
import { openModal, toast } from '../core/ui.js?v=20261220_3';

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

/* ============================ 원정탐험 전용 스킬 (fieldSlots 3칸) ============================ */
const FIELD_DEFAULT_IDS = ['slash', 'heal', 'haste'];

/* state.skills.fieldSlots(3칸) → SKILLS2 120종 스킬 데이터. 비어 있거나 알 수 없는 id는 기본 3종으로 대체 */
function fieldSkillIds() {
  const arr = state.skills && Array.isArray(state.skills.fieldSlots) ? state.skills.fieldSlots : [];
  return [0, 1, 2].map((i) => {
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
      <button class="fr-medal sk0" id="frSk0" aria-label="스킬 1"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk1" id="frSk1" aria-label="스킬 2"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
      <button class="fr-medal sk2" id="frSk2" aria-label="스킬 3"><i class="fr-cd"></i><b class="fr-cdt"></b></button>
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
      dustT: 0, lunge: null, skillPose: null,
      atkBbT: 0, atkPct: 0, shieldT: 0, shieldPct: 0, regenT: 0, regenRate: 0, regenFxT: 0,
    },
    monsters: [], boss: null, bossSpawned: false, bossAlive: false,
    respawnQ: [], coins: [], floats: [], fx: [], particles: [], ambient: [],
    projectiles: [], delayed: [],
    kills: 0, cleared: false, paused: false, time: 0, last: now, raf: 0, frame: 0,
    cam: { x: 0, y: 0, shake: 0 },
    cine: null, flash: null, castRitual: null,
    skills: buildSkills(),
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
  setupSkillButtons(S.skills, S.dom.skEls);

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
      player: {
        x: Math.round(S.player.x), y: Math.round(S.player.y), hp: Math.round(S.player.hp), maxHp: S.player.maxHp, atk: S.stats.atk,
        moving: Math.hypot(S.player.vx, S.player.vy) > 18, facing: +S.player.facing.toFixed(2),
        buffs: {
          hasteT: +S.player.hasteT.toFixed(2), atkBbT: +S.player.atkBbT.toFixed(2), atkPct: S.player.atkPct,
          shieldT: +S.player.shieldT.toFixed(2), shieldPct: S.player.shieldPct, regenT: +S.player.regenT.toFixed(2),
        },
      },
      monsters: S.monsters.filter((m) => !m.dead).map((m) => ({ key: m.key, x: Math.round(m.x), y: Math.round(m.y), hp: Math.round(m.hp), dead: m.dead, slowT: +(m.slowT || 0).toFixed(2), stunT: +(m.stunT || 0).toFixed(2), burnT: +(m.burnT || 0).toFixed(2) })),
      boss: S.boss ? { name: S.boss.name, hp: Math.round(S.boss.hp), x: Math.round(S.boss.x), y: Math.round(S.boss.y) } : null,
      chests: S.chests.map((c) => ({ x: Math.round(c.x), y: Math.round(c.y), opened: c.opened })),
      skills: S.skills.map((sk) => ({
        id: sk.id, name: sk.name, kind: sk.kind, element: sk.element, type: sk.type,
        rarity: sk.rarity, rank: sk.rank,
        cd: sk.cd, cdLeft: +sk.cdLeft.toFixed(2), hits: sk.hits, dmgMult: sk.dmgMult,
        range: sk.range || 0, radius: sk.radius || 0, healPct: sk.healPct || 0,
        atkPct: sk.atkPct || 0, shieldPct: sk.shieldPct || 0, stunDur: sk.stunDur || 0, slowDur: sk.slowDur || 0,
      })),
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
  spawnDust(P.x, P.y, 7, -P.dashDx, -P.dashDy);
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
  const cs = charScale(state.char);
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
  spawnParticles(x, y - 36, 6 * rank, col, 'spark');
  if (rank >= 3) {
    S.cam.shake = Math.max(S.cam.shake, 4 + rank);
    addFx({ kind: 'magic_circle', x, y: y - 4, t: 0, dur: 1.2, r: 84 + (rank - 3) * 36, color: col, hot, dark: sk.dark, el, rank, seed: Math.random() * 10 });
    addFx({ kind: 'aura', x, y, t: 0, dur: 1.05, color: col, hot, el, rank });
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
          spawnParticles(mx, my, 9, hot, 'spark');
          spawnParticles(mx, my, 4, col, el === 'ice' ? 'hex' : el === 'fire' ? 'ember' : 'star');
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
    addFx(baseFx(sk, { kind: 'nova', x: P.x, y: P.y - 24, t: 0, dur: 0.5, r: range }));
    if (R >= 2) addFx(baseFx(sk, { kind: sk.element === 'holy' ? 'holy_rune' : 'blade', x: P.x, y: P.y - 6, t: 0.04, dur: 0.62, r: range * 0.86 }));
  } else {
    P.attack = { t: 0, dur: 0.34, dir, hit: true, swing: true, color: sk.color };
  }
  for (let h = 0; h < hits; h++) {
    S.delayed.push({
      t: 0.06 + h * 0.14,
      fn: () => {
        if (S.player.downT > 0) return;
        if (!sk.spin) addFx(baseFx(sk, { kind: 'slash', x: P.x, y: P.y - 26, dir, t: 0, dur: 0.3 + R * 0.04, r: range * 0.8 * (0.86 + R * 0.05), arc }));
        if (!sk.spin && R >= 3) addFx(baseFx(sk, { kind: 'slash', x: P.x, y: P.y - 26, dir: dir + 0.16, t: 0.03, dur: 0.32, r: range * 0.92, arc: arc * 0.85 }));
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
  spawnDust(P.x, P.y, 5 + R * 2, -dx, -dy);
  const hits = Math.min(sk.hits || 1, 3);
  S.delayed.push({
    t: 0.15,
    fn: () => {
      const hx = P.x + dx * 28, hy = P.y + dy * 20;
      addFx(baseFx(sk, { kind: 'slash', x: P.x, y: P.y - 26, dir, t: 0, dur: 0.28 + R * 0.04, r: 72 * (0.85 + R * 0.06) }));
      addFx(baseFx(sk, { kind: 'burst', x: hx, y: hy - 22, t: 0, dur: 0.34 + R * 0.04, r: 62 + R * 10 }));
      addFx(baseFx(sk, { kind: 'impact_el', x: hx, y: hy - 4, dir, t: 0, dur: 0.55 + R * 0.08, r: 54 + R * 12, seed: Math.random() * 10 }));
      if (R >= 3) addFx(baseFx(sk, { kind: 'magic_circle', x: hx, y: hy, t: 0, dur: 0.95, r: 58 + R * 12, seed: Math.random() * 10 }));
      spawnParticles(hx, hy - 20, 10 + R * 5, sk.color, sk.element === 'fire' ? 'ember' : sk.element === 'ice' ? 'hex' : 'spark');
      for (let h = 0; h < hits; h++) {
        S.delayed.push({ t: h * 0.11, fn: () => {
          for (const m of monstersInRadius(hx, hy, 74)) hitMonster(m, sk, 1, { fromX: P.x, fromY: P.y });
          if (h > 0) addFx(baseFx(sk, { kind: 'slash', x: P.x, y: P.y - 26, dir, t: 0, dur: 0.26, r: 70 }));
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
  if (sk.spin) P.attack = { t: 0, dur: 0.46, dir: P.facing, hit: false, spin: true, color: sk.color };
  else P.attack = { t: 0, dur: 0.32, dir: P.facing, hit: true, cast: true, color: sk.color };
  addFx(baseFx(sk, { kind: 'nova', x: P.x, y: P.y - 20, t: 0, dur: 0.5 + R * 0.05, r }));
  addFx(baseFx(sk, { kind: style, x: P.x, y: P.y - 6, t: 0, dur: 0.58 + R * 0.1, r }));
  const STYLE_EL = { frost: 'ice', quake: 'earth', void: 'void', star: 'star', storm: 'wind', blade: 'physical' };
  addFx({ ...baseFx(sk, { kind: 'impact_el', x: P.x, y: P.y, t: 0.02, dur: 0.78 + R * 0.12, r: r * 0.95, seed: Math.random() * 10 }), el: STYLE_EL[style] || sk.element });
  if (R >= 2) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 8, t: 0.05, dur: 0.62, r: r * 0.8, thin: R < 3 }));
  if (R >= 4) addFx(baseFx(sk, { kind: 'ringwave', x: P.x, y: P.y - 8, t: 0.22, dur: 0.62, r: r * 1.12, thin: true }));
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
  const hasteMul = (P.hasteT > 0 ? 1.12 : 1) * atkBuffMul();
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

function damageMonster(m, dmg, fromX, fromY, crit, silent, color = null) {
  if (m.dead) return;
  m.hp -= dmg;
  m.hitT = 0.15;
  const ang = Math.atan2(m.y - fromY, m.x - fromX);
  const kb = m.isBoss ? 26 : 150;
  m.kbx += Math.cos(ang) * kb; m.kby += Math.sin(ang) * kb;
  addFloat(m.x + (Math.random() - 0.5) * 16, m.y - m.size * 0.9, nf(dmg), crit ? 'crit' : 'dmg');
  if (crit) { S.cam.shake = Math.max(S.cam.shake, 4.5); sfx.crit(); } else if (!silent) sfx.hit();
  spawnParticles(m.x, m.y - m.size * 0.5, crit ? 8 : 4, color || '#fff6c0', 'spark');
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
    slowT: 0, stunT: 0, burnT: 0, burnTick: 0, burnDmg: 0,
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
  const red = clamp((S.stats.red || 0) + (P.shieldT > 0 ? P.shieldPct : 0), 0, 0.85);
  const dmg = Math.max(1, Math.round(amount * (1 - red)));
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
      /* 발밑 흙먼지 — 달릴 때 뒤로 잔물결처럼 피어오른다 */
      P.dustT -= dt;
      if (P.dustT <= 0) {
        const sp = Math.hypot(P.vx, P.vy) || 1;
        spawnDust(P.x - (P.vx / sp) * 7, P.y, 1 + (Math.random() < 0.45 ? 1 : 0), -P.vx / sp, -P.vy / sp);
        P.dustT = (0.10 + Math.random() * 0.05) / (P.hasteT > 0 ? 1.3 : 1);
      }
    } else {
      P.dustT = 0;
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
          const sp = m.speed * (m.windup > 0 ? 0 : 1) * (m.slowT > 0 ? 0.45 : 1);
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
  const cs = charScale(state.char);          // v12: 전설·초월 신수 체급(1.0 / 1.32~1.35 / 1.48)
  const size = 104 * cs;
  const moving = Math.hypot(P.vx, P.vy) > 18 && P.dashT <= 0 && P.downT <= 0;
  const speedK = clamp(Math.hypot(P.vx, P.vy) / 152, 0.55, 1.6);

  /* ---- 2.5D 생동감 모션 파라미터 (숨쉬기 · 뒤뚱거림 · 바운스 · 스쿼시/스트레치) ---- */
  let bob = 0, tilt = 0, sx = 1, sy = 1;
  let shRx = 29 * cs, shRy = 10 * cs, shAlpha = 0.26;
  if (P.downT > 0) {
    bob = 6; tilt = 0.38 * (P.flip ? -1 : 1); sx = 1.06; sy = 0.84; shRx = 33 * cs; shRy = 11 * cs;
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

  /* ---- 기본 공격 / 스킬 사용 시 바라보는 방향으로 살짝 돌진 + 기울어진 반동 ---- */
  let lungeX = 0, lungeY = 0, actTilt = 0, actSx = 1, actSy = 1;
  if (P.attack) {
    const p = clamp(P.attack.t / P.attack.dur, 0, 1);
    const thrust = Math.sin(p * Math.PI);
    if (!P.attack.spin) {
      const d = P.attack.dir;
      lungeX = Math.cos(d) * thrust * (P.attack.lunge ? 5 : 17);
      lungeY = Math.sin(d) * thrust * (P.attack.lunge ? 3 : 9);
      actTilt = thrust * 0.22 * (Math.cos(d) >= 0 ? 1 : -1);
      actSx = 1 - thrust * 0.055;
      actSy = 1 + thrust * 0.085;
    } else {
      actSx = 1 + thrust * 0.06;
      actSy = 1 - thrust * 0.04;
      tilt = Math.sin(p * Math.PI * 2) * 0.12;
    }
  } else if (P.skillPose) {
    const p = clamp(P.skillPose.t / P.skillPose.dur, 0, 1);
    const thrust = Math.sin(p * Math.PI);
    const d = P.skillPose.dir;
    lungeX = Math.cos(d) * thrust * 8;
    lungeY = Math.sin(d) * thrust * 4;
    actTilt = thrust * 0.14 * (Math.cos(d) >= 0 ? 1 : -1);
    actSx = 1 - thrust * 0.04;
    actSy = 1 + thrust * 0.07;
  }
  const px = P.x + lungeX, py = P.y + lungeY;

  /* 그림자 — 숨쉬기 · 이동 바운스에 맞춰 신축 */
  ctx.fillStyle = `rgba(20,32,14,${clamp(shAlpha, 0.1, 0.4)})`;
  ctx.beginPath(); ctx.ellipse(px, P.y + 2, shRx, shRy, 0, 0, Math.PI * 2); ctx.fill();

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
  if (P.dashT > 0) ctx.rotate(P.dashDx < 0 ? -0.26 : 0.26);
  else ctx.rotate(tilt + actTilt);
  const flip = P.flip ? -1 : 1;
  ctx.scale(flip * sx * actSx, sy * actSy);
  if (P.invuln > 0 && P.hurtT > 0 && Math.floor(time * 26) % 2 === 0) ctx.globalAlpha = 0.55;
  if (img && img.complete && img.naturalWidth) {
    ctx.drawImage(img, -size / 2, -size + 4, size, size);
  } else {
    ctx.fillStyle = '#7fbf5a';
    ctx.beginPath(); ctx.arc(0, -size * 0.42, size * 0.34, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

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

  /* 무기 + 검기 — 공격 중에만 (스킬 속성 색을 입힌다) */
  if (P.attack && !P.attack.spin) {
    const A = P.attack;
    const ac = A.color || '#96dcff';
    const p = clamp(A.t / A.dur, 0, 1);
    const ease = 1 - Math.pow(1 - p, 1.8);
    const arcHalf = 1.15;
    const ang = A.dir - arcHalf + arcHalf * 2 * ease;
    const hx = px + Math.cos(ang) * 20 * cs, hy = py - 30 * cs + Math.sin(ang) * 12 * cs;
    ctx.save();
    ctx.shadowColor = hexA(ac, 0.9); ctx.shadowBlur = 10;
    drawSword(ctx, hx, hy, ang, 50 * cs, ac);
    ctx.restore();
    if (p < 0.9) {
      const a0 = Math.max(A.dir - arcHalf, ang - 1.15);
      const alpha = 1 - p * 0.85;
      ctx.save();
      ctx.translate(px, py - 24 * cs);
      ctx.lineCap = 'round';
      ctx.strokeStyle = hexA(ac, 0.52 * alpha); ctx.lineWidth = 25 * (1 - p * 0.3) * (0.75 + 0.25 * cs);
      ctx.shadowColor = hexA(ac, 0.95); ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(0, 0, 70 * cs, a0, ang + 0.08); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(255,255,255,${0.95 * alpha})`; ctx.lineWidth = 9.5 * (1 - p * 0.25) * (0.75 + 0.25 * cs);
      ctx.beginPath(); ctx.arc(0, 0, 75 * cs, Math.min(ang, a0 + 0.95), ang + 0.12); ctx.stroke();
      ctx.strokeStyle = hexA(tint(ac, -0.25), 0.6 * alpha); ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, 57 * cs, a0, ang - 0.12); ctx.stroke();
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
  if (f.kind === 'slash') {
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
    const cs = charScale(state.char);
    ctx.translate(f.x, f.y - 26 * cs); ctx.rotate(f.dir); ctx.globalAlpha = (1 - p) * 0.6;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      rr(ctx, -20 - i * 16 - p * 20, -16 + i * 9, 26, 5, 2.5); ctx.fill();
    }
    ctx.restore();
  } else if (f.kind === 'after') {
    const img = getImg(charImg(state.char));
    if (img && img.complete && img.naturalWidth) {
      const cs = charScale(state.char);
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
