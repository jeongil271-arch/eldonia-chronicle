/* =========================================================
   아레나 (2단계) — 비동기 1:1 / 1:1:1 · 랭크 · 주간 명예의 전당
   18단계: 브론즈3~1 · 실버3~1 · 골드3~1 · 플래티넘3~1 · 다이아3~1 · 마스터30 · 마스터10 · 그랜드마스터
   ========================================================= */
import { h, icon, nf, clamp } from '../core/util.js?v=20261222_13';
import { sfx } from '../core/audio.js?v=20261222_13';
import { state, persist, playerStats, addGold } from '../core/state.js?v=20261222_13';
import { RANKS, rankOf, nextRankOf } from '../data/world.js?v=20261222_13';
import { CLASSES, SKILLS2 } from '../data/skills2.js?v=20261222_13';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261222_13';
import { charImg, charScale, CHAR_BY_ID } from '../data/chars.js?v=20261222_13';
import { toast, openModal, rewardCard, confirmModal } from '../core/ui.js?v=20261222_13';
import { applyScene } from './board.js?v=20261222_13';
import { openSettings } from './lobby.js?v=20261222_13';
import {
  myPower, myRank, myNextRank, rankProgress, rankGapText, fetchOpponents, simulateFight,
  applyResult, arenaReward, settleWeek, claimWeekly, myDeck,
} from '../core/arena.js?v=20261222_13';
import { api, weekKey, weekLabel } from '../net/api.js?v=20261222_13';
import { g2, g2lv } from '../core/progress.js?v=20261222_13';
import { openRoomOf } from './room2.js?v=20261222_13';

let tab = 'fight';        // fight | ladder | hall
let mode = '1v1';
let opponents = [];
let loading = false;
let ladder = null;

function hudBar() {
  return `<div class="hud-row">
    <div class="res-pill"><span class="ico">${icon('i-pawcoin')}</span><span>${nf(state.gold)}</span></div>
    <div class="res-pill"><span class="ico">${icon('i-shard')}</span><span>${nf(state.shards)}</span></div>
    <div class="hud-spacer"></div>
    <button class="icon-btn" id="settingBtn">${icon('i-gear')}</button>
  </div>`;
}

export function renderArena2(root, hud, backdrop) {
  applyScene(backdrop, SKIN_BY_ID[state.skins.current] || SKINS[0]);
  root.classList.remove('fixed');
  hud.innerHTML = hudBar();
  root.innerHTML = '';
  const page = h('div', { class: 'page arena2-page' });

  /* 주간 정산 확인 */
  const settled = settleWeek();
  if (settled.settled) {
    setTimeout(() => toast(`지난 주 정산 완료 · ${settled.label} 기록이 명예의 전당에 보관됐어요`), 400);
  }

  page.append(rankHero());

  const tabs = h('div', { class: 'seg2' });
  [['fight', '대전'], ['ladder', '랭킹'], ['hall', '명예의 전당']].forEach(([k, label]) => {
    const b = h('button', { class: `seg ${tab === k ? 'on' : ''}`, text: label });
    b.addEventListener('click', () => { tab = k; sfx.tap(); rerender(); });
    tabs.append(b);
  });
  page.append(tabs);

  if (tab === 'fight') page.append(fightView());
  else if (tab === 'ladder') page.append(ladderView());
  else page.append(hallView());

  root.append(page);
  const sb = document.getElementById('settingBtn');
  if (sb) sb.addEventListener('click', () => openSettings());
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === 'arena'));

  if (tab === 'ladder' && !ladder) loadLadder();
  if (tab === 'fight' && !opponents.length && !loading) loadOpponents();
}

const rerender = () => renderArena2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));

function rankHero() {
  const r = myRank();
  const nx = myNextRank();
  const pct = Math.round(rankProgress() * 100);
  const hero = h('div', { class: 'rank2-hero' });
  hero.innerHTML = `
    <div class="r2-emblem" style="--c:${r.color}">${icon(r.ico)}<span class="r2-tier">${r.tier === 'gm' ? 'GM' : r.tier.toUpperCase()}</span></div>
    <div class="r2-meta">
      <div class="r2-name" style="color:${r.color}">${r.name}</div>
      <div class="r2-rating">${nf(state.arena.rating)}점 · 전투력 ${nf(myPower())}</div>
      <div class="r2-bar"><i style="width:${pct}%;background:${r.color}"></i></div>
      <div class="r2-next">${rankGapText()}</div>
    </div>
    <div class="r2-record">
      <span class="w">${state.arena.wins}승</span><span class="l">${state.arena.losses}패</span>
      <span class="s">${state.arena.streak > 0 ? `${state.arena.streak}연승` : state.arena.streak < 0 ? `${-state.arena.streak}연패` : '-'}</span>
    </div>`;
  return hero;
}

function fightView() {
  const wrap = h('div', { class: 'arena2-body' });

  const modeRow = h('div', { class: 'mode-row' });
  [['1v1', '1 : 1 결투'], ['1v1:1', '1 : 1 : 1 삼파전']].forEach(([k, label]) => {
    const b = h('button', { class: `mode-btn ${mode === k ? 'on' : ''}`, text: label });
    b.addEventListener('click', () => { mode = k; opponents = []; sfx.tap(); loadOpponents(); rerender(); });
    modeRow.append(b);
  });
  wrap.append(modeRow);

  /* 내 덱 */
  const deck = myDeck();
  const deckEl = h('div', { class: 'deck-card' });
  deckEl.innerHTML = `
    <img class="pc" style="--cs:${charScale(state.char)}" src="${charImg(state.char)}" alt="" draggable="false">
    <div class="dm">
      <div class="nm">${deck.name} · ${deck.cls}</div>
      <div class="sub">Lv.${deck.lv} · 전투력 ${nf(deck.power)}</div>
      <div class="gear">${['weapon', 'armor', 'acc'].map((s) => {
        const id = state.gear.equipped[s]; const g = g2(id);
        return g ? `<span class="gi r-${g.rarity}">${g.name} +${g2lv(id)}</span>` : `<span class="gi empty">${s === 'weapon' ? '무기' : s === 'armor' ? '갑옷' : '장신구'} 없음</span>`;
      }).join('')}</div>
      <div class="sk">${state.skills.slots.filter(Boolean).map((id) => {
        const sk = SKILLS2.find((s) => s.id === id);
        return sk ? `<img src="${sk.icon}" alt="${sk.name}" title="${sk.name}" draggable="false">` : '';
      }).join('')}</div>
    </div>`;
  wrap.append(deckEl);

  /* 상대 */
  const listEl = h('div', { class: 'opp-list' });
  if (loading) listEl.append(h('div', { class: 'eq2-empty', html: '상대를 찾는 중…' }));
  else if (!opponents.length) listEl.append(h('div', { class: 'eq2-empty', html: '대전 상대를 불러오지 못했어요.<br>아래 <b>상대 새로 찾기</b>를 눌러 주세요.' }));
  else {
    const show = mode === '1v1' ? opponents.slice(0, 1) : opponents.slice(0, 3);
    show.forEach((o) => {
      const row = h('div', { class: 'opp-card' });
      const diff = Math.round(((o.power - myPower()) / Math.max(1, myPower())) * 100);
      row.innerHTML = `
        <div class="opp-av">${icon(CLASSES[o.cls]?.ico || 'i-arena')}</div>
        <div class="opp-meta">
          <div class="nm">${o.name}</div>
          <div class="sub">${CLASSES[o.cls]?.name || '모험가'} · Lv.${o.lv} · ${nf(o.rating)}점</div>
          <div class="pw">전투력 ${nf(o.power)} <em class="${diff >= 0 ? 'up' : 'down'}">${diff > 0 ? '+' : ''}${diff}%</em></div>
        </div>
        <button class="btn xs primary">대전</button>`;
      row.querySelector('button').addEventListener('click', () => doFight(o, mode === '1v1:1' ? '1v1:1' : '1v1'));
      listEl.append(row);
    });
  }
  wrap.append(listEl);

  const bar = h('div', { class: 'eq2-btnrow' });
  const re = h('button', { class: 'btn ghost block', html: `${icon('i-compass')}<span>상대 새로 찾기</span>` });
  re.addEventListener('click', () => { opponents = []; loadOpponents(); });
  bar.append(re);
  wrap.append(bar);

  /* 최근 전적 */
  if (state.arena.history.length) {
    const hist = h('div', { class: 'panel' });
    hist.innerHTML = `<div class="panel-head">${icon('i-arena')}<span>최근 전적</span></div>
      <div class="panel-body"><div class="hist-row">${state.arena.history.slice(0, 10).map((r) => `
        <span class="hr ${r.win ? 'w' : 'l'}">${r.win ? '승' : '패'} <em>${r.delta > 0 ? '+' : ''}${r.delta}</em></span>`).join('')}</div></div>`;
    wrap.append(hist);
  }
  wrap.append(h('div', { class: 'rate-box', html: '비동기 대전 — 상대의 저장된 덱과 겨룹니다(내 전투력 ±15% 매칭).<br>마스터·그랜드마스터는 매주 월요일 정산되어 명예의 전당에 남습니다.' }));
  return wrap;
}

async function loadOpponents() {
  loading = true; rerender();
  const list = await fetchOpponents(mode);   // LocalAdapter → 3명 생성
  opponents = list;
  loading = false; rerender();
}

function doFight(opp, m) {
  const sim = simulateFight(opp, m);
  const res = applyResult({ win: sim.win, oppRating: opp.rating, mode: m });
  const rw = arenaReward(sim.win, m);
  sfx[sim.win ? 'win' : 'tap'] ? sfx[sim.win ? 'win' : 'tap']() : sfx.tap();
  const body = h('div');
  body.innerHTML = `
    <div class="fight-result ${sim.win ? 'win' : 'lose'}">
      <div class="fr-title">${sim.win ? '승리!' : '패배'}</div>
      <div class="fr-sub">${opp.name} · ${m === '1v1:1' ? '1:1:1 삼파전' : '1:1 결투'} · 승률 ${sim.chance}%</div>
      <div class="fr-rows">
        <div class="row2"><span>레이팅</span><span>${res.delta > 0 ? '+' : ''}${res.delta} → ${nf(res.rating)}</span></div>
        <div class="row2"><span>등급</span><span>${res.rank}</span></div>
        <div class="row2"><span>보상</span><span>${nf(rw.gold)}G · ${rw.shards}★</span></div>
      </div>
    </div>`;
  openModal({
    title: sim.win ? '아레나 승리' : '아레나 패배',
    sub: `${sim.rounds}턴 접전`,
    className: 'fight-modal',
    body,
    actions: [{ label: '확인', kind: 'primary', onClick: () => { opponents = []; } }],
    onClose: () => { opponents = []; rerender(); },
  });
  persist();
}

async function loadLadder() {
  ladder = await api().ladder({ seed: weekKey(), count: 30 });
  rerender();
}

function ladderView() {
  const wrap = h('div', { class: 'arena2-body' });
  if (!ladder) {
    wrap.append(h('div', { class: 'eq2-empty', html: '랭킹을 불러오는 중…' }));
    return wrap;
  }
  const me = { name: `${state.playerName} (나)`, power: myPower(), rating: state.arena.rating, rank: myRank().name, me: true };
  const rows = [...ladder].map((r) => ({ ...r, rankName: rankOf(r.rating).name }));
  // 내 위치 삽입 (레이팅 순)
  const idx = rows.findIndex((r) => r.rating < me.rating);
  const mineRank = idx < 0 ? rows.length + 1 : idx + 1;
  const merged = [...rows];
  merged.splice(idx < 0 ? rows.length : idx, 0, { ...me, rankName: me.rank, rank: mineRank });

  const panel = h('div', { class: 'panel' });
  panel.innerHTML = `<div class="panel-head">${icon('i-crown')}<span>주간 랭킹 30</span>
    <span class="tag" style="margin-left:auto">${weekLabel(weekKey())}</span></div>`;
  const body = h('div', { class: 'panel-body ladder2' });
  merged.slice(0, 31).forEach((r, i) => {
    const rank = i + 1;
    const rr = rankOf(r.rating);
    const el = h('div', { class: `lad-row ${r.me ? 'me' : ''} ${rank <= 3 ? 'top' : ''}` });
    el.innerHTML = `<span class="rk">${rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : rank}</span>
      <span class="nm">${r.name}</span>
      <span class="rg" style="color:${rr.color}">${rr.name}</span>
      <span class="pw">${nf(r.power)}</span>
      <span class="pt">${nf(r.rating)}</span>`;
    if (r.name && !r.me) {
      el.addEventListener('click', () => openRoomOf(r.name));
    }
    body.append(el);
  });
  panel.append(body);
  wrap.append(panel);
  wrap.append(h('div', { class: 'rate-box', html: '상대 이름을 누르면 그 사람의 <b>마이룸(쿼터뷰 영웅의 전당)</b>을 구경할 수 있어요.<br>랭킹은 주간 단위로 정산됩니다.' }));
  return wrap;
}

function hallView() {
  const wrap = h('div', { class: 'arena2-body' });
  const pending = state.arena.weekly.findIndex((w) => !w.claimed);
  if (pending >= 0) {
    const rec = state.arena.weekly[pending];
    const claim = h('div', { class: 'hall-claim' });
    claim.innerHTML = `<div class="hc-txt"><b>${rec.label} 정산 보상</b><span>${rec.rank} · ${nf(rec.reward.gold)}G · ${rec.reward.shards}★</span></div>`;
    const b = h('button', { class: 'btn primary sm', text: '수령' });
    b.addEventListener('click', () => {
      const res = claimWeekly(pending);
      if (res.ok) { sfx.reward(); toast(`정산 보상 수령 · ${nf(res.reward.gold)}G · ${res.reward.shards}★`); rerender(); }
    });
    claim.append(b);
    wrap.append(claim);
  }

  const panel = h('div', { class: 'panel' });
  panel.innerHTML = `<div class="panel-head">${icon('i-crown')}<span>명예의 전당</span><span class="tag gold" style="margin-left:auto">주간 이력</span></div>`;
  const body = h('div', { class: 'panel-body' });
  if (!state.arena.weekly.length) {
    body.append(h('div', { class: 'eq2-empty', html: '아직 정산 기록이 없어요.<br>이번 주에 아레나에서 겨루면 다음 주에 기록이 남습니다.' }));
  }
  state.arena.weekly.forEach((w) => {
    const card = h('div', { class: 'hall-card' });
    card.innerHTML = `<div class="hc-head"><b>${w.label}</b><span class="tag">${w.rank}</span></div>
      <div class="hc-body"><span>레이팅 ${nf(w.rating)}</span><span>${w.wins}승 ${w.losses}패</span>
      <span>${w.claimed ? '수령 완료' : '보상 대기'}</span></div>`;
    body.append(card);
  });
  panel.append(body);
  wrap.append(panel);

  /* 역대 마스터 방 구경 */
  const masters = h('div', { class: 'panel' });
  masters.innerHTML = `<div class="panel-head">${icon('i-pawcoin')}<span>마스터 방 구경하기</span></div>`;
  const mb = h('div', { class: 'panel-body master-rooms' });
  ['은빛여우', '성운여행자', '용의숨결'].forEach((nm) => {
    const el = h('button', { class: 'mr-card' });
    el.innerHTML = `<span class="mr-ico">${icon('i-crown')}</span><span class="mr-nm">${nm}</span><span class="mr-sub">마스터 방</span>`;
    el.addEventListener('click', () => openRoomOf(nm));
    mb.append(el);
  });
  masters.append(mb);
  wrap.append(masters);
  wrap.append(h('div', { class: 'rate-box', html: '명예의 전당은 주차별 이력으로 남고, 등급별 문장·프레임·칭호 보상이 지급됩니다.<br>마스터 방은 실제 유저 방(3단계 서버 연동)으로 이어집니다.' }));
  return wrap;
}
