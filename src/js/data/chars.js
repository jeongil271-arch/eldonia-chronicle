/* 신수(캐릭터) 16종 — 일반 10 + 전설 신수 3 + 초월 신수 3
   eff 비율값(atk/hp/gold/red/tileBonus/healOnWin/skillDmg/shardGain)과
   수치값(crit/luck/mgBonus/startGold)으로 패시브를 표현한다. */
export const CHARS = [
  { id: 'cloudpup',    name: '구름멍',     tier: 'normal', ico: '☁️', passive: '구름발걸음', desc: '행운 +4 · 시작 골드 +20', eff: { luck: 4, startGold: 20 } },
  { id: 'dumplingcat', name: '만두냥',     tier: 'normal', ico: '🥟', passive: '든든한 한 끼', desc: '최대 체력 +15% · 승리 시 체력 8% 회복', eff: { hp: 0.15, healOnWin: 0.08 } },
  { id: 'acornsquirrel', name: '토리봇',   tier: 'normal', ico: '🐿️', passive: '태엽 과부하', desc: '공격력 +12%', eff: { atk: 0.12 } },
  { id: 'cactusdino',  name: '뾰족콩',     tier: 'normal', ico: '🌵', passive: '다정한 방패', desc: '받는 피해 15% 감소', eff: { red: 0.15 } },
  { id: 'cookiepup',   name: '쿠키멍',     tier: 'normal', ico: '🍪', passive: '바삭 달콤 간식', desc: '치명타 +8% · 보물·회복 칸 보너스 +25%', eff: { crit: 8, tileBonus: 0.25 } },
  { id: 'puddingpeng', name: '푸딩펭',     tier: 'normal', ico: '🍮', passive: '느긋한 오뚝이', desc: '최대 체력 +18% · 받는 피해 12% 감소', eff: { hp: 0.18, red: 0.12 } },
  { id: 'mochibunny',  name: '모찌토끼',   tier: 'normal', ico: '🍡', passive: '반짝 수집가', desc: '행운 +6 · 보물 칸 보상 +30%', eff: { luck: 6, tileBonus: 0.30 } },
  { id: 'honeybear',   name: '꿀벌곰',     tier: 'normal', ico: '🍯', passive: '달콤한 힘', desc: '공격력 +10% · 최대 체력 +12%', eff: { atk: 0.10, hp: 0.12 } },
  { id: 'starfox',     name: '별사탕여우', tier: 'normal', ico: '🦊', passive: '별빛 마법', desc: '치명타 +10% · 스킬 피해 +15%', eff: { crit: 10, skillDmg: 0.15 } },
  { id: 'matchafrog',  name: '말차개굴',   tier: 'normal', ico: '🐸', passive: '엉뚱한 천재', desc: '별 조각 +20% · 미니게임 제한시간 +1.5초', eff: { shardGain: 0.20, mgBonus: 1.5 } },
  { id: 'crystaldragon', name: '수정 용',  tier: 'legend', ico: '💠', passive: '수정 비늘의 위엄', desc: '기본 능력치 1.45배 · 공격력 +28% · 치명타 +12% · 체력 +20%', eff: { atk: 0.28, crit: 12, hp: 0.20 } },
  { id: 'thundertiger',  name: '천둥 백호', tier: 'legend', ico: '⚡', passive: '벽력일섬', desc: '기본 능력치 1.45배 · 공격력 +32% · 치명타 +15% · 피해 감소 18%', eff: { atk: 0.32, crit: 15, red: 0.18 } },
  { id: 'goldenphoenix', name: '황금 불사조', tier: 'legend', ico: '🔥', passive: '불멸의 성염', desc: '기본 능력치 1.45배 · 체력 +30% · 공격력 +25% · 승리 시 15% 회복', eff: { hp: 0.30, atk: 0.25, healOnWin: 0.15, gold: 0.30 } },
  { id: 'nebuladragon',  name: '성운 창세룡', tier: 'transcendent', ico: '🌌', passive: '성운 창세', desc: '기본 능력치 2.20배 · 공격력 +25% · 치명타 +15% · 스킬 피해 +25%', eff: { atk: 0.25, crit: 15, skillDmg: 0.25 }, mul: 2.20 },
  { id: 'theomecha',     name: '테오메카',   tier: 'transcendent', ico: '⚙️', passive: '천공 기계신의 장갑', desc: '기본 능력치 2.30배 · 체력 +45% · 받는 피해 30% 감소 · 공격력 +18%', eff: { hp: 0.45, red: 0.30, atk: 0.18 }, mul: 2.30 },
  { id: 'noctheron',     name: '녹테론',     tier: 'transcendent', ico: '💀', passive: '영혼 수확', desc: '기본 능력치 2.10배 · 공격력 +42% · 치명타 +22% · 스킬 피해 +18%', eff: { atk: 0.42, crit: 22, skillDmg: 0.18 }, mul: 2.10 },
];

export const CHAR_BY_ID = Object.fromEntries(CHARS.map((c) => [c.id, c]));
export const NEBULA_FORMS = [
  { id: 'd', name: '황금 성운형', img: 'assets/chars/nebuladragon-d.svg' },
];
export const nebulaForm = () => {
  try { return 'd'; } catch { return 'd'; }
};
export const setNebulaForm = (form) => {
  try { localStorage.setItem('eldonia-nebula-form', form); } catch {}
};
export const charImg = (id) => id === 'nebuladragon'
  ? (NEBULA_FORMS.find((f) => f.id === nebulaForm()) || NEBULA_FORMS[0]).img
  : (id === 'theomecha' || id === 'noctheron')
    ? `assets/chars/${id}.svg`
    : `assets/chars/${id}.png`;

/* v18: 초월 신수 기본 공격 5컷 키프레임 — 준비(1) · 가속(2) · 정점 휘두르기(3) · 팔로우스루(4) · 마무리(5)
   1·3·5는 v16 확정 3컷 그대로, 2·4는 그 중간 자세를 새로 그려 같은 캔버스로 정규화했다.
   공통 캔버스 1400×920 · 몸통 중심축 x=700(axisX) · 발밑 기준선 y=902(baseY) · 표시 높이 900(figH)
   → 프레임이 바뀌어도 발밑·표시 높이가 같아 캐릭터가 위아래로 튀지 않는다.
   v19: 전설 신수 3종(천둥 백호 · 황금 불사조 · 수정 용)도 같은 공통 캔버스·표시 높이로 5컷 키프레임을 등록
   (tools/make_v19_legend_atk.py · 준비 → 가속 → 정점 타격 → 팔로우스루 → 마무리). */
export const atkFrames = {
  nebuladragon: [
    'assets/chars/nebuladragon-atk1.webp',
    'assets/chars/nebuladragon-atk2.webp',
    'assets/chars/nebuladragon-atk3.webp',
    'assets/chars/nebuladragon-atk4.webp',
    'assets/chars/nebuladragon-atk5.webp',
  ],
  thundertiger: [
    'assets/chars/thundertiger-atk1.webp',
    'assets/chars/thundertiger-atk2.webp',
    'assets/chars/thundertiger-atk3.webp',
    'assets/chars/thundertiger-atk4.webp',
    'assets/chars/thundertiger-atk5.webp',
  ],
  goldenphoenix: [
    'assets/chars/goldenphoenix-atk1.webp',
    'assets/chars/goldenphoenix-atk2.webp',
    'assets/chars/goldenphoenix-atk3.webp',
    'assets/chars/goldenphoenix-atk4.webp',
    'assets/chars/goldenphoenix-atk5.webp',
  ],
  crystaldragon: [
    'assets/chars/crystaldragon-atk1.webp',
    'assets/chars/crystaldragon-atk2.webp',
    'assets/chars/crystaldragon-atk3.webp',
    'assets/chars/crystaldragon-atk4.webp',
    'assets/chars/crystaldragon-atk5.webp',
  ],
  theomecha: [
    'assets/chars/theomecha-atk1.svg',
    'assets/chars/theomecha-atk2.svg',
    'assets/chars/theomecha-atk3.svg',
    'assets/chars/theomecha-atk4.svg',
    'assets/chars/theomecha-atk5.svg',
  ],
  noctheron: [
    'assets/chars/noctheron-atk1.svg',
    'assets/chars/noctheron-atk2.svg',
    'assets/chars/noctheron-atk3.svg',
    'assets/chars/noctheron-atk4.svg',
    'assets/chars/noctheron-atk5.svg',
  ],
};
export const atkFrameMeta = { w: 1400, h: 920, axisX: 700, baseY: 902, figH: 900 };

export const CHAR_TIER = {
  normal: { base: 1.00, per: 0.06, label: '일반', stars: 3 },
  legend: { base: 1.45, per: 0.10, label: '전설 신수', stars: 5 },
  transcendent: { base: 2.20, per: 0.20, label: '초월 신수', stars: 6 },
};

/* v12: 표시 배율 — 로비·보드 전투·원정 필드·아레나 공통 (발바닥 기준선 고정).
   일반 1.0 · 전설 신수 1.55 · 초월 신수 1.72 — 같은 화면에서 체급 차이가 확실히 보이도록. */
export const CHAR_DISPLAY_SCALE = {
  crystaldragon: 1.55, thundertiger: 1.55, goldenphoenix: 1.55,
  nebuladragon: 1.72, theomecha: 1.72, noctheron: 1.72,
};
export const charScale = (id) => {
  const v = CHAR_DISPLAY_SCALE[id];
  if (v) return v;
  const tier = (CHAR_BY_ID[id] || {}).tier;
  return tier === 'legend' ? 1.55 : tier === 'transcendent' ? 1.72 : 1;
};

export const CHAR_MAX_LV = 5;
export const CHAR_CARD_NEED = { 1: 2, 2: 4, 3: 6, 4: 10 };

/* 뽑기 확률 — 1줄 5종 : 2줄 5종 = 5 : 1, 전설 신수 3종 각 0.05% (합계 100%) */
export const CHAR_RATE_LEGEND = 0.05;
const REST = 100 - CHAR_RATE_LEGEND * 3;
export const CHAR_LINE1 = ['cloudpup', 'dumplingcat', 'acornsquirrel', 'cactusdino', 'cookiepup'];
export const CHAR_LINE2 = ['puddingpeng', 'mochibunny', 'honeybear', 'starfox', 'matchafrog'];
export const CHAR_LEGEND = ['crystaldragon', 'thundertiger', 'goldenphoenix'];
export const CHAR_RATE_LINE1 = (REST * (5 / 6)) / 5;   // 16.6416…%
export const CHAR_RATE_LINE2 = (REST * (1 / 6)) / 5;   //  3.3283…%

export const CHAR_GACHA_TABLE = [
  ...CHAR_LINE1.map((id) => ({ id, rate: CHAR_RATE_LINE1, line: 1 })),
  ...CHAR_LINE2.map((id) => ({ id, rate: CHAR_RATE_LINE2, line: 2 })),
  ...CHAR_LEGEND.map((id) => ({ id, rate: CHAR_RATE_LEGEND, line: 3 })),
];

export const CHAR_DRAW_COST = { 1: 25, 10: 230 };
export const FUSE_MATERIALS = ['crystaldragon', 'thundertiger', 'goldenphoenix'];
export const FUSE_TARGETS = ['nebuladragon', 'theomecha', 'noctheron'];
export const FUSE_TARGET = FUSE_TARGETS[0]; /* 하위 호환 */
export const FUSE_SUCCESS_RATE = 0.30;

export function rollCharId(rng = Math.random) {
  let r = rng() * 100;
  for (const row of CHAR_GACHA_TABLE) {
    if (r < row.rate) return row.id;
    r -= row.rate;
  }
  return CHAR_LINE1[0];
}

export const charMul = (id, lv) => {
  const c = CHAR_BY_ID[id] || {};
  const t = CHAR_TIER[c.tier || 'normal'];
  const l = Math.max(1, Math.min(CHAR_MAX_LV, lv || 1));
  return (c.mul || t.base) + t.per * (l - 1);
};
