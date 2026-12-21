/* =========================================================
   원정 (13지역 원정 파견) — v14: 월드맵 탭·열쇠 3종 표시 제거, 진입 시 바로 원정 파견 화면
   (1~3부 스테이지 출발은 로비의 `모험 출발` 흐름이 담당)
   ========================================================= */
import { h, icon, nf, clamp } from '../core/util.js?v=20261222_1';
import { sfx } from '../core/audio.js?v=20261222_1';
import { state, persist, addGold, addShards, grantItem, hasKey, grantKey, spendShards } from '../core/state.js?v=20261222_1';
import { PART_INFO, TOTAL_STAGES, partOf } from '../data/world.js?v=20261222_1';
import { REGIONS, DURATIONS, KEYS } from '../data/world.js?v=20261222_1';
import { ITEMS } from '../data/items.js?v=20261222_1';
import { SKILLS2 } from '../data/skills2.js?v=20261222_1';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261222_1';
import { sceneMarkup } from '../art.js?v=20261222_1';
import { toast, openModal, rewardCard } from '../core/ui.js?v=20261222_1';
import { applyScene } from './board.js?v=20261222_1';
import { openSettings } from './lobby.js?v=20261222_1';
import { charImg } from '../data/chars.js?v=20261222_1';
import { startFieldRpg } from './fieldRpg.js?v=20261222_1';

const PART_TABS = [
  { p: 1, label: '1부 대륙', emoji: '🌿' },
  { p: 2, label: '2부 마계', emoji: '😈' },
  { p: 3, label: '3부 신계', emoji: '✨' },
];

function hudBar() {
  return `<div class="hud-row">
    <div class="res-pill"><span class="ico">${icon('i-pawcoin')}</span><span>${nf(state.gold)}</span></div>
    <div class="res-pill"><span class="ico">${icon('i-shard')}</span><span>${nf(state.shards)}</span></div>
    <div class="hud-spacer"></div>
    <button class="icon-btn" id="settingBtn">${icon('i-gear')}</button>
  </div>`;
}

export function renderWorld2(root, hud, backdrop) {
  applyScene(backdrop, SKIN_BY_ID[state.skins.current] || SKINS[0]);
  root.classList.remove('fixed');
  hud.innerHTML = hudBar();
  root.innerHTML = '';
  const page = h('div', { class: 'page world2-page' });

  const head = h('div', { class: 'page-head' });
  const partNow = partOf(Math.min(TOTAL_STAGES, state.stageMax));
  head.innerHTML = `${icon('i-compass')}<div><h2>원정</h2><p>1~3부 ${TOTAL_STAGES}스테이지 · 13지역 · ${PART_INFO[partNow].name}</p></div>
    <div class="right"><span class="tag gold">${state.cleared.length}/${TOTAL_STAGES}</span></div>`;
  page.append(head);

  /* v14: 월드맵 전환 탭 제거 — 원정 탭에 들어오면 바로 13지역 원정 파견 화면 */
  page.append(regionView());
  root.append(page);
  const sb = document.getElementById('settingBtn');
  if (sb) sb.addEventListener('click', () => openSettings());
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === 'expedition'));
}

const rerender = () => renderWorld2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));

/* ============================ 원정 파견 ============================ */
const ITEM_NAME = (id) => (ITEMS.find((i) => i.id === id) || { name: id }).name;
const EXP_ACCEL_COST = 5;
const fmtTime = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

function regionView() {
  const wrap = h('div', { class: 'world-body' });
  const active = state.expedition.active;

  if (active) {
    const left = Math.max(0, active.end - Date.now());
    const total = active.end - active.start;
    const pct = clamp(((total - left) / total) * 100, 0, 100);
    const region = REGIONS.find((r) => r.id === active.region);
    const box = h('div', { class: 'exp-running2' });
    box.innerHTML = `<div class="rr-head">${region?.emoji || '🧭'} ${region?.name || '원정'} 진행 중</div>
      <div class="time" id="expTime">${left > 0 ? fmtTime(left) : '완료!'}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="rr-sub">${left > 0 ? '시간이 지나면 보상을 받을 수 있어요' : '아래 버튼으로 보상을 수령하세요'}</div>`;
    const claim = h('button', { class: 'btn primary block', style: 'margin-top:8px', text: left > 0 ? '아직 돌아오지 않았어요' : '원정 보상 받기' });
    claim.disabled = left > 0;
    claim.addEventListener('click', () => claimExpedition());
    box.append(claim);
    /* 가속 — 남은 시간을 별 조각으로 건너뛴다 */
    if (left > 0) {
      const accel = h('button', { class: 'btn ghost block', style: 'margin-top:6px', html: `⏩ 가속해서 바로 마치기 · 별 조각 ${EXP_ACCEL_COST}` });
      accel.disabled = state.shards < EXP_ACCEL_COST;
      accel.addEventListener('click', () => {
        if (!spendShards(EXP_ACCEL_COST)) { toast('별 조각이 부족해요'); return; }
        active.end = Date.now();
        persist(); sfx.reward();
        toast(`원정을 가속했어요 · 별 조각 <b>-${EXP_ACCEL_COST}</b>`);
        rerender();
      });
      box.append(accel);
    }
    wrap.append(box);
    if (left > 0) {
      const t = setInterval(() => {
        if (!document.body.contains(box)) { clearInterval(t); return; }
        const l2 = Math.max(0, active.end - Date.now());
        box.querySelector('.time').textContent = l2 > 0 ? fmtTime(l2) : '완료!';
        box.querySelector('.bar i').style.width = `${clamp(((total - l2) / total) * 100, 0, 100)}%`;
        if (l2 <= 0) { claim.disabled = false; claim.textContent = '원정 보상 받기'; clearInterval(t); }
      }, 500);
    }
  } else {
    wrap.append(h('div', { class: 'eq2-empty', html: '아래 지역을 골라 원정대를 보내세요 · 길수록 보상이 커져요' }));
  }

  [1, 2, 3].forEach((p) => {
    const info = PART_INFO[p];
    const list = REGIONS.filter((r) => r.part === p);
    const sec = h('div', { class: `part-sec p${p}` });
    sec.innerHTML = `<div class="part-head" style="--c:${info.color}">
      <span class="ph-emoji">${PART_TABS[p - 1].emoji}</span>
      <div class="ph-txt"><b>${p}부 원정 지역</b><span>${p === 1 ? '대륙 5지역' : p === 2 ? '마계 4지역' : '신계 4지역'} · 보상 배율 상승</span></div>
      <span class="ph-prog">${list.length}</span></div>`;
    const grid = h('div', { class: 'region-grid2' });
    list.forEach((r) => {
      const locked = state.stageMax < r.unlock;
      const keyLock = r.key && !hasKey(r.key);
      const card = h('div', { class: `region2 has-field ${locked ? 'locked' : ''}` });
      card.innerHTML = `
        <div class="thumb scene-${r.theme}">${sceneMarkup(r.theme, r.theme === 'fire' ? 'ember' : r.theme === 'ice' ? 'snow' : 'leaf')}</div>
        <div class="veil"></div>
        <div class="inner">
          <div class="nm"><em>${r.emoji}</em>${r.name}</div>
          <div class="focus">${r.focus}</div>
          <div class="state">${locked ? `${r.unlock}스테이지 개방` : keyLock ? `${KEYS[r.key].name} 필요` : '출발 가능'}</div>
          <div class="rw">${nf(r.rewards.gold)}G · ${r.rewards.shards}★ · ${ITEM_NAME(r.rewards.item)}</div>
        </div>`;
      const go = h('button', { class: 'btn xs primary go', text: '출발' });
      go.disabled = locked || keyLock || !!state.expedition.active;
      go.addEventListener('click', () => chooseDuration(r));
      card.append(go);
      /* 평면 액션 RPG 필드 탐험 — 이 지역을 직접 돌아다니며 몬스터를 사냥한다 */
      const fj = h('button', { class: 'field-go', html: `${icon('i-sword')}<span>필드 탐험 시작</span>`, 'aria-label': `${r.name} 필드 탐험 시작` });
      /* 분기 열쇠가 없어도 스테이지가 열려 있으면 필드에는 들어갈 수 있다 — 열쇠는 필드 완료 보상으로 획득 */
      fj.disabled = locked;
      fj.addEventListener('click', () => { sfx.tap(); startFieldRpg(r); });
      card.append(fj);
      grid.append(card);
    });
    sec.append(grid);
    wrap.append(sec);
  });
  wrap.append(h('div', { class: 'rate-box', html: `지역 카드의 <b>필드 탐험 시작</b>을 누르면 평면 필드에서 조이스틱·공격·스킬로 직접 몬스터를 사냥합니다(처치 20마리 목표).<br>원정 파견은 15초 ~ 10분까지 보낼 수 있고 길수록 보상이 커집니다 · 2부 <b>어둠의 옥좌</b>는 마계 균열 봉인석, 3부 <b>신의 옥좌</b>는 신계의 열쇠가 필요합니다.` }));
  return wrap;
}

function chooseDuration(region) {
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:7px' });
  DURATIONS.forEach((d) => {
    const row = h('div', { class: 'shop-row' });
    const gold = Math.round(region.rewards.gold * d.mult);
    const shards = Math.round(region.rewards.shards * d.mult);
    row.innerHTML = `${icon('i-compass')}<div class="meta"><div class="nm">${d.label} · ${d.sec >= 60 ? `${Math.round(d.sec / 60)}분` : `${d.sec}초`}</div>
      <div class="ds">${nf(gold)} 골드 · ${shards} 별 조각 · ${ITEM_NAME(region.rewards.item)} 1개</div></div>`;
    const b = h('button', { class: 'btn xs primary', text: '출발' });
    b.addEventListener('click', () => startExpedition(region, d));
    row.append(b);
    body.append(row);
  });
  openModal({ title: `${region.emoji} ${region.name} 원정`, sub: '보낼 시간을 고르세요', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function startExpedition(region, d) {
  const now = Date.now();
  state.expedition.active = { region: region.id, start: now, end: now + d.sec * 1000, mult: d.mult };
  persist(); sfx.tap();
  document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
  toast(`${region.name} 원정을 시작했어요 · ${d.sec >= 60 ? `${Math.round(d.sec / 60)}분` : `${d.sec}초`}`);
  rerender();
}

async function claimExpedition() {
  const a = state.expedition.active;
  if (!a || Date.now() < a.end) return;
  const region = REGIONS.find((r) => r.id === a.region);
  const gold = Math.round(region.rewards.gold * a.mult);
  const shards = Math.round(region.rewards.shards * a.mult);
  addGold(gold); addShards(shards); grantItem(region.rewards.item, 1);
  let keyMsg = null;
  if (region.key && !hasKey(region.key)) { grantKey(region.key); keyMsg = KEYS[region.key].name; }
  state.expedition.active = null;
  state.expedition.done = (state.expedition.done || 0) + 1;
  persist(); sfx.win();
  rewardCard({
    ico: 'i-compass',
    title: `${region.name} 원정 완료`,
    sub: `${a.mult >= 9 ? '긴' : a.mult >= 3 ? '보통' : '짧은'} 원정 보상`,
    rows: [
      { ico: 'i-pawcoin', name: '골드', amt: `+${nf(gold)}` },
      { ico: 'i-shard', name: '별 조각', amt: `+${shards}` },
      { ico: (ITEMS.find((i) => i.id === region.rewards.item) || {}).ico || 'i-chest', name: ITEM_NAME(region.rewards.item), amt: '+1' },
      ...(keyMsg ? [{ ico: 'i-compass', name: keyMsg, amt: '획득!' }] : []),
    ],
    button: '확인',
  });
  rerender();
}
