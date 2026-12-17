/* =========================================================
   서버 어댑터 (3단계 Supabase 연동 대비)
   - 지금은 LocalAdapter: 기기 안에서 규칙적으로 생성한 가상 유저로
     랭킹 · 아레나 상대 · 명예의 전당 · 마이룸 방문 · 쪽지를 시뮬레이션한다.
   - 3단계에서 SupabaseAdapter 를 같은 인터페이스로 끼우면 화면 코드는 그대로 쓴다.
     (async 메서드만 노출 · 모든 반환은 Promise)
   ========================================================= */

const NAMES = [
  '은빛여우', '달빛검객', '별을걷는자', '고요한바람', '붉은서약', '하늘의종', '구름사냥꾼', '서리왕관',
  '황금사자', '검은파도', '빛의노래', '잿빛날개', '새벽의별', '무쇠주먹', '달리는돌', '푸른불꽃',
  '밤의지기', '천둥발굽', '은하수비', '고대의수호', '불꽃춤꾼', '얼음송곳니', '폭풍의눈', '백야',
  '물결의검', '성운여행자', '붉은달', '서리엄니', '별빛사냥', '용의숨결', '황혼의종', '창세의그림자',
];

/* 결정적 의사난수 — 같은 주차/같은 방은 언제 봐도 같은 값 */
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const weekKey = (d = new Date()) => {
  // ISO 주차 (월요일 시작)
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};
export const weekLabel = (key) => {
  const [y, w] = key.split('-W');
  return `${y}년 ${Number(w)}주차`;
};

/* ---------- 가상 유저 생성 ---------- */
export function rivals(seedKey, count = 30) {
  const rnd = mulberry(hashSeed(seedKey));
  const list = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const base = NAMES[(i + Math.floor(rnd() * NAMES.length)) % NAMES.length];
    let name = base;
    let suffix = 2;
    while (used.has(name)) { name = `${base} ${suffix}`; suffix += 1; }
    used.add(name);
    const power = Math.round(1200 + rnd() * 9000);
    const rating = Math.round(3600 - i * 68 + rnd() * 90);
    list.push({
      id: `rival-${i}`,
      name,
      power,
      rating,
      rank: i + 1,
      lv: 20 + Math.floor(rnd() * 80),
      cls: ['berserker', 'mage', 'guardian', 'swordSaint', 'starSage', 'eternalKnight'][Math.floor(rnd() * 6)],
      liker: Math.round(20 + rnd() * 480),
    });
  }
  return list;
}

/* ---------- LocalAdapter ---------- */
class LocalAdapter {
  constructor() {
    this.kind = 'local';
  }

  async ladder({ seed = weekKey(), count = 30 } = {}) {
    return rivals(seed, count);
  }

  /* 아레나 상대 — 내 레이팅 ±15% 범위에서 3명 */
  async opponents({ rating, power, seed = weekKey() }) {
    const rnd = mulberry(hashSeed(`${seed}:${rating}:${power}:${Math.floor(Date.now() / 60000)}`));
    const out = [];
    for (let i = 0; i < 3; i++) {
      const swing = 0.85 + rnd() * 0.3;               // ±15%
      const p = Math.max(300, Math.round(power * swing));
      out.push({
        id: `opp-${Date.now()}-${i}`,
        name: NAMES[Math.floor(rnd() * NAMES.length)],
        power: p,
        rating: Math.max(0, Math.round(rating + (rnd() * 180 - 90))),
        lv: Math.max(1, Math.round((18 + rnd() * 80))),
        cls: ['berserker', 'mage', 'guardian', 'swordSaint', 'starSage', 'eternalKnight'][Math.floor(rnd() * 6)],
        deckSkills: [],
      });
    }
    return out;
  }

  /* 명예의 전당 — 주차별 스냅샷 */
  async hallOfFame({ weeks = 6 } = {}) {
    const out = [];
    const now = new Date();
    for (let i = 0; i < weeks; i++) {
      const d = new Date(now.getTime() - i * 7 * 86400000);
      const key = weekKey(d);
      const list = rivals(key, 5);
      out.push({
        week: key,
        label: weekLabel(key),
        top: list.map((r, idx) => ({ ...r, rank: idx + 1 })),
        masters: list.slice(0, 3).map((r) => ({ name: r.name, power: r.power, likes: r.liker })),
      });
    }
    return out;
  }

  async roomOf({ name, seed = weekKey() }) {
    const rnd = mulberry(hashSeed(`${seed}:room:${name}`));
    return {
      owner: name,
      likes: Math.round(60 + rnd() * 900),
      level: 4 + Math.floor(rnd() * 7),
      decor: Math.floor(rnd() * 10),
      guests: Math.round(rnd() * 60),
      note: '마스터 방 · 구경만 가능합니다',
    };
  }

  async postGuestbook({ room, name, text }) {
    return { ok: true, id: `g-${Date.now()}`, room, name, text, at: Date.now() };
  }

  async sendNote({ to, text }) {
    return { ok: true, id: `n-${Date.now()}`, to, text, at: Date.now() };
  }

  async submitResult({ mode, win, ratingAfter }) {
    return { ok: true, mode, win, ratingAfter };
  }
}

/* ---------- SupabaseAdapter (3단계에서 채운다) ---------- */
class SupabaseAdapter {
  constructor(client, tablePrefix = 'eldonia_') {
    this.kind = 'supabase';
    this.client = client;
    this.p = tablePrefix;
  }

  async ladder({ count = 30 } = {}) {
    const { data } = await this.client.from(`${this.p}ladder`).select('*').order('rating', { ascending: false }).limit(count);
    return data || [];
  }

  async opponents({ rating, power }) {
    const lo = Math.round(rating * 0.85), hi = Math.round(rating * 1.15);
    const { data } = await this.client.from(`${this.p}arena_decks`).select('*').gte('rating', lo).lte('rating', hi).limit(3);
    return data || [];
  }

  async hallOfFame({ weeks = 6 } = {}) {
    const { data } = await this.client.from(`${this.p}hall_of_fame`).select('*').order('week', { ascending: false }).limit(weeks);
    return data || [];
  }

  async roomOf({ name }) {
    const { data } = await this.client.from(`${this.p}rooms`).select('*').eq('owner', name).maybeSingle();
    return data || null;
  }

  async postGuestbook({ room, name, text }) {
    const { data, error } = await this.client.from(`${this.p}guestbook`).insert({ room, name, text }).select().maybeSingle();
    if (error) return { ok: false, msg: error.message };
    return { ok: true, ...data };
  }

  async sendNote({ to, text }) {
    const { data, error } = await this.client.from(`${this.p}notes`).insert({ to, text }).select().maybeSingle();
    if (error) return { ok: false, msg: error.message };
    return { ok: true, ...data };
  }

  async submitResult(payload) {
    const { error } = await this.client.from(`${this.p}arena_logs`).insert(payload);
    return { ok: !error, msg: error?.message };
  }
}

/* 현재 어댑터 — 3단계에서 setAdapter(new SupabaseAdapter(client)) 로 교체 */
let adapter = new LocalAdapter();
export const api = () => adapter;
export function setAdapter(next) { adapter = next; }
export { LocalAdapter, SupabaseAdapter };
