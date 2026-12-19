/* =========================================================
   원정 (13지역) + 월드맵 (1~3부 74스테이지)
   ========================================================= */
import { h, icon, nf, clamp } from '../core/util.js?v=20261220_2';
import { sfx } from '../core/audio.js?v=20261220_2';
import { state, persist, addGold, addShards, grantItem, hasKey, grantKey, spendShards } from '../core/state.js?v=20261220_2';
import { ZONES, STAGES, STAGE_BY_N, PART_INFO, TOTAL_STAGES, zoneOf, isBossStage, partOf, capOfStage } from '../data/world.js?v=20261220_2';
import { REGIONS, DURATIONS, KEYS } from '../data/world.js?v=20261220_2';
import { ITEMS } from '../data/items.js?v=20261220_2';
import { SKILLS2 } from '../data/skills2.js?v=20261220_2';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261220_2';
import { sceneMarkup } from '../art.js?v=20261220_2';
import { toast, openModal, rewardCard } from '../core/ui.js?v=20261220_2';
import { applyScene } from './board.js?v=20261220_2';
import { openSettings } from './lobby.js?v=20261220_2';
import { charImg } from '../data/chars.js?v=20261220_2';
import { startFieldRpg } from './fieldRpg.js?v=20261220_2';

let view = 'map';       // map | region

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

  const tabs = h('div', { class: 'seg2' });
  [['map', '월드맵'], ['region', '원정 파견']].forEach(([k, label]) => {
    const b = h('button', { class: `seg ${view === k ? 'on' : ''}`, text: label });
    b.addEventListener('click', () => { view = k; sfx.tap(); rerender(); });
    tabs.append(b);
  });
  page.append(tabs);

  page.append(view === 'map' ? mapView() : regionView());
  root.append(page);
  const sb = document.getElementById('settingBtn');
  if (sb) sb.addEventListener('click', () => openSettings());
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === 'expedition'));
}

const rerender = () => renderWorld2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));

/* ============================ 월드맵 ============================ */
function mapView() {
  const wrap = h('div', { class: 'world-body' });

  /* 진행 요약 */
  const sum = h('div', { class: 'world-sum' });
  sum.innerHTML = `
    <div class="ws-item"><span class="k">모험 레벨</span><span class="v">Lv.${state.adventure.lv} <em>/ ${capOfStage(Math.min(TOTAL_STAGES, state.stageMax))}</em></span></div>
    <div class="ws-item"><span class="k">진행</span><span class="v">${state.cleared.length} / ${TOTAL_STAGES}</span></div>
    <div class="ws-item"><span class="k">현재</span><span class="v">${Math.min(TOTAL_STAGES, state.stageMax)}스테이지</span></div>`;
  wrap.append(sum);

  /* 열쇠 3종 */
  const keyRow = h('div', { class: 'key-row' });
  Object.values(KEYS).forEach((k) => {
    const own = hasKey(k.id);
    const el = h('div', { class: `key-chip ${own ? 'on' : ''}`, style: `--c:${k.color}` });
    el.innerHTML = `${icon(k.ico)}<span>${k.name}</span><b>${own ? '보유' : `${k.stage}스테이지`}</b>`;
    keyRow.append(el);
  });
  wrap.append(keyRow);

  PARTS_LOOP(wrap);
  return wrap;
}

function PARTS_LOOP(wrap) {
  [1, 2, 3].forEach((p) => {
    const info = PART_INFO[p];
    const unlocked = state.part.unlocked[p] || state.stageMax >= info.part * 1 + (p === 2 ? 26 : p === 3 ? 50 : 0);
    const zones = ZONES.filter((z) => z.part === p);
    const sec = h('div', { class: `part-sec ${unlocked ? '' : 'locked'} p${p}` });
    const done = STAGES.filter((s) => s.part === p && state.cleared.includes(s.n)).length;
    const total = STAGES.filter((s) => s.part === p).length;
    sec.innerHTML = `
      <div class="part-head" style="--c:${info.color}">
        <span class="ph-emoji">${PART_TABS[p - 1].emoji}</span>
        <div class="ph-txt"><b>${info.name}</b><span>${info.sub} · 상한 Lv.${info.cap}</span></div>
        <span class="ph-prog">${done}/${total}</span>
      </div>`;
    zones.forEach((z) => {
      const zs = STAGES.filter((s) => s.n >= z.from && s.n <= z.to);
      const zDone = zs.filter((s) => state.cleared.includes(s.n)).length;
      const zOpen = state.stageMax >= z.from;
      const zoneEl = h('div', { class: `zone2 ${zOpen ? '' : 'locked'} ${zDone === zs.length ? 'clear' : ''}` });
      zoneEl.innerHTML = `
        <div class="z2-head">
          <span class="z2-emoji">${z.emoji}</span>
          <div class="z2-txt"><b>${z.name}</b><span>${z.from}~${z.to} · ${z.note}</span></div>
          <span class="z2-badge">${zDone}/${zs.length}</span>
        </div>
        ${z.key ? `<div class="z2-key">${icon(KEYS[z.key].ico)} ${KEYS[z.key].name} ${hasKey(z.key) ? '<b class="ok">보유</b>' : `<b>${KEYS[z.key].stage}스테이지 보상</b>`}</div>` : ''}
        <div class="stage-row">
          ${zs.map((s) => {
            const cleared = state.cleared.includes(s.n);
            const cur = s.n === state.stageMax;
            const lock = s.n > state.stageMax;
            return `<button class="stage-node ${cleared ? 'clear' : ''} ${cur ? 'cur' : ''} ${lock ? 'lock' : ''} ${s.boss ? 'boss' : ''}"
              data-stage="${s.n}" ${lock ? 'disabled' : ''} aria-label="${s.name}">
              ${s.boss ? icon('i-crown') : `<i>${s.n}</i>`}
              <span class="sn">${s.name.length > 6 ? `${s.name.slice(0, 6)}…` : s.name}</span>
            </button>`;
          }).join('')}
        </div>`;
      sec.append(zoneEl);
    });
    if (!unlocked) sec.insertAdjacentHTML('beforeend', `<div class="part-lock">${icon('i-crown')} ${p === 2 ? '마왕성(50) 또는 2부 개방 조건을 먼저 완료' : '2부 마왕(50) 격파 후 신계가 열립니다'}</div>`);
    wrap.append(sec);
  });

  /* 클릭 연결 */
  wrap.querySelectorAll('.stage-node').forEach((b) => {
    b.addEventListener('click', () => {
      const n = Number(b.dataset.stage);
      const st = STAGE_BY_N[n];
      if (!st || b.disabled) return;
      openModal({
        title: `${st.n}. ${st.name}`,
        sub: `${PART_INFO[st.part].name} · ${zoneOf(n).name} · 권장 Lv.${st.recLevel}${st.boss ? ' · BOSS' : ''}`,
        body: `<div class="stat-box">
          <div class="row2"><span>기믹</span><span>${zoneOf(n).note}</span></div>
          <div class="row2"><span>보스 등장</span><span>${st.laps}바퀴 완주 후 보스 칸</span></div>
          <div class="row2"><span>보상</span><span>${nf(st.gold)}G · ${st.shards}★</span></div>
          <div class="row2"><span>첫 클리어</span><span>+${nf(st.firstGold)}G · +${st.firstShards}★</span></div>
        </div>`,
        actions: [
          { label: '닫기', kind: 'ghost' },
          { label: '출발', kind: 'primary', onClick: () => { window.__startStage(n); } },
        ],
      });
    });
  });
}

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
      fj.addEventListener('click', () => { sfx.tap(); view = 'region'; startFieldRpg(r); });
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
