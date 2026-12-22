/* =========================================================
   원정 (13지역 필드 탐험) — v15: 방치형 파견 UI 제거
   - 지역 카드의 `출발` 버튼(15초/2분/10분 파견)·진행 중 타이머(`exp-running2`)·가속·보상 수령 UI 삭제
   - 지역 카드의 `필드 탐험 시작` 버튼으로 평면 액션 RPG 필드를 직접 탐험
   - 내부 데이터(state.expedition · KEYS · hasKey · grantKey)는 다른 코드가 참조하므로 그대로 유지
   (1~3부 스테이지 출발은 로비의 `모험 출발` 흐름이 담당)
   ========================================================= */
import { h, icon, nf } from '../core/util.js?v=20261222_20';
import { sfx } from '../core/audio.js?v=20261222_20';
import { state } from '../core/state.js?v=20261222_20';
import { PART_INFO, TOTAL_STAGES, partOf } from '../data/world.js?v=20261222_20';
import { REGIONS } from '../data/world.js?v=20261222_20';
import { ITEMS } from '../data/items.js?v=20261222_20';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261222_20';
import { sceneMarkup } from '../art.js?v=20261222_20';
import { applyScene } from './board.js?v=20261222_20';
import { openSettings } from './lobby.js?v=20261222_20';
import { startFieldRpg } from './fieldRpg.js?v=20261222_20';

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
  const maxCleared = Math.max(0, ...(state.cleared || []));
  const visibleParts = state.keys && state.keys.heavenkey ? 3 : state.keys && state.keys.seal ? 2 : 1;
  const visibleStages = visibleParts === 3 ? TOTAL_STAGES : visibleParts === 2 ? 50 : 26;
  const visibleRegions = visibleParts === 3 ? 13 : visibleParts === 2 ? 9 : 5;
  head.innerHTML = `${icon('i-compass')}<div><h2>원정</h2><p>${visibleStages}스테이지 · ${visibleRegions}지역 · ${PART_INFO[Math.min(partNow, visibleParts)].name}</p></div>
    <div class="right"><span class="tag gold">${state.cleared.length}/${visibleStages}</span></div>`;
  page.append(head);

  /* v14: 월드맵 전환 탭 제거 — 원정 탭에 들어오면 바로 13지역 필드 탐험 화면 */
  page.append(regionView());
  root.append(page);
  const sb = document.getElementById('settingBtn');
  if (sb) sb.addEventListener('click', () => openSettings());
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === 'expedition'));
}

/* ============================ 원정 지역 (필드 탐험) ============================ */
const ITEM_NAME = (id) => (ITEMS.find((i) => i.id === id) || { name: id }).name;

function regionView() {
  const wrap = h('div', { class: 'world-body' });
  wrap.append(h('div', { class: 'eq2-empty', html: '아래 지역을 골라 직접 필드를 탐험해 보세요' }));

  const maxCleared = Math.max(0, ...(state.cleared || []));
  const visibleParts = state.keys && state.keys.heavenkey ? 3 : state.keys && state.keys.seal ? 2 : 1;
  [1, 2, 3].filter((p) => p <= visibleParts).forEach((p) => {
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
      const card = h('div', { class: `region2 has-field ${locked ? 'locked' : ''}` });
      card.innerHTML = `
        <div class="thumb scene-${r.theme}">${sceneMarkup(r.theme, r.theme === 'fire' ? 'ember' : r.theme === 'ice' ? 'snow' : 'leaf')}</div>
        <div class="veil"></div>
        <div class="inner">
          <div class="nm"><em>${r.emoji}</em>${r.name}</div>
          <div class="focus">${r.focus}</div>
          <div class="state">${locked ? `${r.unlock}스테이지 개방` : '필드 탐험 가능'}</div>
          <div class="rw">${nf(r.rewards.gold)}G · ${r.rewards.shards}★ · ${ITEM_NAME(r.rewards.item)}</div>
        </div>`;
      /* v15: 방치형 `출발` 버튼 제거 — 카드에는 `필드 탐험 시작` 버튼 하나만 남긴다 */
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
  wrap.append(h('div', { class: 'rate-box', html: `지역 카드의 <b>필드 탐험 시작</b>을 누르면 평면 필드에서 조이스틱·공격·스킬로 직접 몬스터를 사냥합니다(처치 20마리 목표).` }));
  return wrap;
}
