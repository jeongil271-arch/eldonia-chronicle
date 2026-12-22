/* =========================================================
   아레나 (비동기 1:1 · 1:1:1) · 랭크 · 주간 명예의 전당
   ========================================================= */
import { state, persist, playerStats, addGold, addShards } from './state.js?v=20261222_11';
import { RANKS, rankOf, nextRankOf } from '../data/world.js?v=20261222_11';
import { api, weekKey, weekLabel } from '../net/api.js?v=20261222_11';
import { CLASSES } from '../data/skills2.js?v=20261222_11';
import { g2, g2lv } from './progress.js?v=20261222_11';

export const myPower = () => {
  const s = playerStats();
  return Math.round(s.atk * 3 + s.hp + s.def * 2 + s.crit * 6 + state.adventure.lv * 40);
};

export const myRank = () => rankOf(state.arena.rating);
export const myNextRank = () => nextRankOf(state.arena.rating);
export const rankProgress = () => {
  const cur = myRank();
  const nxt = myNextRank();
  if (!nxt) return 1;
  return Math.max(0, Math.min(1, (state.arena.rating - cur.min) / (nxt.min - cur.min)));
};
export const rankGapText = () => {
  const nxt = myNextRank();
  if (!nxt) return '최고 등급입니다';
  return `${nxt.name}까지 ${nxt.min - state.arena.rating}점`;
};

/* 주차 정산 — 지난 주 기록을 명예의 전당에 남긴다 */
export function settleWeek() {
  const cur = weekKey();
  if (!state.arena.week) {
    state.arena.week = cur;
    persist();
    return { settled: false };
  }
  if (state.arena.week === cur) return { settled: false };
  const prevWeek = state.arena.week;

  const rank = myRank();
  const reward = {
    gm: { gold: 30000, shards: 900 },
    grandmaster: { gold: 30000, shards: 900 },
    master: { gold: 18000, shards: 600 },
    dia: { gold: 9000, shards: 300 },
    plat: { gold: 5200, shards: 180 },
    gold: { gold: 3000, shards: 110 },
    silver: { gold: 1600, shards: 60 },
    bronze: { gold: 800, shards: 30 },
  }[rank.tier] || { gold: 800, shards: 30 };

  state.arena.weekly.unshift({
    week: state.arena.week,
    label: weekLabel(state.arena.week),
    rank: rank.name,
    rating: state.arena.rating,
    wins: state.arena.wins,
    losses: state.arena.losses,
    reward,
    claimed: false,
  });
  state.arena.weekly = state.arena.weekly.slice(0, 12);
  state.arena.week = cur;
  state.arena.rating = Math.round(state.arena.rating * 0.72); // 주간 소프트 리셋
  state.arena.wins = 0;
  state.arena.losses = 0;
  state.arena.streak = 0;
  persist();
  return { settled: true, reward, label: weekLabel(prevWeek) };
}

export function claimWeekly(index = 0) {
  const rec = state.arena.weekly[index];
  if (!rec || rec.claimed) return { ok: false, msg: '받을 정산이 없습니다' };
  rec.claimed = true;
  addGold(rec.reward.gold);
  addShards(rec.reward.shards);
  persist();
  return { ok: true, reward: rec.reward };
}

/* 상대 목록 */
export async function fetchOpponents(mode = '1v1') {
  const list = await api().opponents({ rating: state.arena.rating || 800, power: myPower() });
  return mode === '1v1:1' ? list.slice(0, 3) : list.slice(0, 1).concat(list.slice(1, 2));
}

/* 전투 시뮬레이션 — 전투력 비율 + 직업 상성 + 약간의 운 */
export function simulateFight(opp, mode = '1v1') {
  const mine = myPower();
  const ratio = mine / Math.max(1, opp.power);
  let p = 1 / (1 + Math.pow(1 / Math.max(0.05, ratio), 2.2)); // 50%에서 시작, 비율에 따라 곡선
  const clsEdge = { berserker: 0.03, mage: 0.02, guardian: 0.02, swordSaint: 0.05, starSage: 0.05, eternalKnight: 0.05 };
  p += clsEdge[state.cls] || 0;
  if (mode === '1v1:1') p = 0.5 + (p - 0.5) * 0.8;           // 삼파전은 변수 큼
  p = Math.max(0.08, Math.min(0.92, p));
  const win = Math.random() < p;
  const rounds = 3 + Math.floor(Math.random() * 6);
  return { win, chance: Math.round(p * 100), rounds, opp };
}

/* 결과 반영 — Elo 변동 + 연승 보너스 */
export function applyResult({ win, oppRating, mode }) {
  const my = state.arena.rating || 800;
  const expected = 1 / (1 + Math.pow(10, (oppRating - my) / 400));
  const k = mode === '1v1:1' ? 26 : 22;
  const base = k * ((win ? 1 : 0) - expected);
  const streakBonus = win ? Math.min(14, state.arena.streak * 3) : 0;
  const delta = Math.round(base + streakBonus);
  state.arena.rating = Math.max(0, state.arena.rating + delta);
  state.arena.best = Math.max(state.arena.best || 0, state.arena.rating);
  if (win) { state.arena.wins += 1; state.arena.streak = Math.max(0, state.arena.streak) + 1; }
  else { state.arena.losses += 1; state.arena.streak = Math.min(0, state.arena.streak) - 1; }
  state.arena.history.unshift({ at: Date.now(), win, delta, mode, opp: null });
  state.arena.history = state.arena.history.slice(0, 20);
  persist();
  api().submitResult({ mode, win, ratingAfter: state.arena.rating });
  return { delta, rating: state.arena.rating, rank: myRank().name };
}

/* 보상 — 대전 1회당 소량, 승리 시 추가 */
export function arenaReward(win, mode) {
  const gold = Math.round((win ? 260 : 70) * (mode === '1v1:1' ? 1.4 : 1) * (1 + state.arena.rating / 4000));
  const shards = win ? Math.round(14 * (mode === '1v1:1' ? 1.4 : 1)) : 3;
  addGold(gold); addShards(shards);
  return { gold, shards };
}

export const myDeck = () => ({
  name: state.playerName,
  char: state.char,
  cls: CLASSES[state.cls]?.name || '미전직',
  lv: state.adventure.lv,
  power: myPower(),
  gear: ['weapon', 'armor', 'acc'].map((s) => {
    const id = state.gear.equipped[s];
    const g = g2(id);
    return g ? { name: g.name, lv: g2lv(id), rarity: g.rarity } : null;
  }).filter(Boolean),
  skills: state.skills.slots.filter(Boolean),
});

export const RANK_LIST = RANKS;
