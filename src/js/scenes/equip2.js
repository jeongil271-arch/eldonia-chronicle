/* =========================================================
   장비실 (2단계) — 장비 315종 · 분해/강화 · 전직/스킬 120종 · 도감
   시안 톤 유지: 나무·금테 패널, 시안 컷아웃 아이콘 + 등급 테두리
   ========================================================= */
import { h, icon, nf, clamp } from '../core/util.js?v=20261222_19';
import { sfx } from '../core/audio.js?v=20261222_19';
import {
  state, persist, addShards, spendShards, playerStats, gearHas, gearLv, addGear, codexCount, CODEX_TIERS,
  charOwned, charLevel, equipFieldSkill, FIELD_SLOT_COUNT,
} from '../core/state.js?v=20261222_19';
import {
  GEAR2, GEAR2_BY_ID, SLOTS2, RARITY2, RARITY2_ORDER, EQ2_MAX, EQ2_DRAW_COST, randomGear2,
  enhanceCost, enhanceRate, gear2StatText, gear2Power, gear2Mul,
  gear2Art, gear2RarityClass, gear2RarityLabel, GEAR2_UNIQUE_COUNT, GEAR2_UNIQUE_LIST, GEAR_ELEMENTS,
} from '../data/gear2.js?v=20261222_19';
import { SKILLS2, CLASSES, ELEMENTS, SK_DRAW_COST, SK_MAX, skillUpCost, randomSkill, canUseSkill, SKILL2_COUNT } from '../data/skills2.js?v=20261222_19';
import { CHARS, charImg, CHAR_TIER } from '../data/chars.js?v=20261222_19';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261222_19';
import { toast, openModal, confirmModal, rewardCard } from '../core/ui.js?v=20261222_19';
import { applyScene } from './board.js?v=20261222_19';
import { openSettings } from './lobby.js?v=20261222_19';
import { stones, addStones, g2, g2lv, g2has, toggleEquip, dismantle, enhance, setClass, resetClass, CLASS_COST, TRANSCEND_COST, canTranscend, classSkills } from '../core/progress.js?v=20261222_19';

let tab = 'gear';         // gear | skill | codex
export const setEquipTab = (t) => { tab = t; };
let slotFilter = 'all';
let rarityFilter = 'all';
let skillSlotSel = 0;
let skillTarget = 'normal';   // normal | field — 스킬 목록에서 누를 때 장착될 대상 슬롯
let skillFilter = 'all';

const RAR = RARITY2;
const gr = (g) => gear2RarityClass(g);            // 등급 테두리 (+ 유일 오라)
const cellArt = (g) => gear2Art(g);               // v13 장비 일러스트(투명 256px, 부위·종류·속성·등급별 104종)
const itemArt = (g) => gear2Art(g);
const uniqFx = (g) => (g.unique ? '<i class="uq-fx" aria-hidden="true"></i>' : '');
const rarLabel = (g) => gear2RarityLabel(g);
const rarClass = (g) => (g.unique ? 'uniq' : '');

function hudBar() {
  return `<div class="hud-row">
    <div class="res-pill"><span class="ico">${icon('i-pawcoin')}</span><span>${nf(state.gold)}</span></div>
    <div class="res-pill"><span class="ico">${icon('i-shard')}</span><span>${nf(state.shards)}</span></div>
    <div class="res-pill"><span class="ico">${icon('i-anvil')}</span><span>${nf(stones())}</span></div>
    <div class="hud-spacer"></div>
    <button class="icon-btn" id="settingBtn">${icon('i-gear')}</button>
  </div>`;
}

export function renderEquip2(root, hud, backdrop) {
  applyScene(backdrop, SKIN_BY_ID[state.skins.current] || SKINS[0]);
  root.classList.remove('fixed');
  hud.innerHTML = hudBar();
  root.innerHTML = '';
  const page = h('div', { class: 'page eq2-page' });

  /* 상단 제목 = 선택한 탭 (탭·제목·아래 내용이 항상 같은 상태를 가리킨다) */
  const ti = TAB_INFO[tab] || TAB_INFO.gear;
  const head = h('div', { class: 'page-head' });
  head.innerHTML = `${icon(ti.ico)}<div><h2>${ti.label}</h2><p>장비실 · ${tabSub(tab)}</p></div>
    <div class="right"><span class="tag gold">강화석 ${nf(stones())}</span></div>`;
  page.append(head);

  /* 하위 탭 — 시안 톤(금테 + 목재) 탭바. 활성 탭은 금색으로 켜진다 */
  const tabs = h('div', { class: 'eq-tabs2', role: 'tablist', 'aria-label': '장비실 하위 탭' });
  Object.entries(TAB_INFO).forEach(([id, info]) => {
    const on = tab === id;
    const b = h('button', {
      class: `eq-tab ${on ? 'on' : ''}`, role: 'tab', 'aria-selected': on ? 'true' : 'false', dataset: { t: id },
    });
    b.innerHTML = `${icon(info.ico)}<span>${info.label}</span>`;
    b.addEventListener('click', () => {
      if (tab === id) return;
      tab = id; sfx.tap();
      document.body.dataset.tab = id === 'codex' ? 'codex' : 'equip';
      rerender();
    });
    tabs.append(b);
  });
  page.append(tabs);

  if (tab === 'gear') page.append(gearTab());
  else if (tab === 'skill') page.append(skillTab());
  else page.append(codexTab());

  root.append(page);
  const sb = document.getElementById('settingBtn');
  if (sb) sb.addEventListener('click', () => openSettings());
  /* 하단 내비도 지금 보고 있는 화면을 가리킨다 (도감 탭 = 도감) */
  const navTab = tab === 'codex' ? 'codex' : 'equip';
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === navTab));
}

const TAB_INFO = {
  gear: { label: '장비', ico: 'i-sword' },
  skill: { label: '전직·스킬', ico: 'i-bolt' },
  codex: { label: '도감', ico: 'i-book' },
};

function tabSub(t) {
  if (t === 'skill') return `3갈래 전직 · 초월 3종 · 스킬 ${SKILL2_COUNT}종`;
  if (t === 'codex') {
    const max = CHARS.length + GEAR2.length + SKILL2_COUNT;
    return `수집 ${codexCount()} / ${max} · ${Math.round((codexCount() / max) * 100)}%`;
  }
  return `장비 ${GEAR2.length}종(유일 ${GEAR2_UNIQUE_COUNT}) · 강화 +1~+${EQ2_MAX}`;
}

const rerender = () => renderEquip2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));

/* ============================ 장비 탭 ============================ */
function slotCell(slot) {
  const id = state.gear.equipped[slot.key];
  const g = GEAR2_BY_ID[id];
  const el = h('button', {
    class: `eq2-slot ${g ? `filled ${gr(g)}` : 'empty'}`,
    'aria-label': `${slot.name} · ${g ? `${g.name} +${g2lv(id)}` : '비어 있음'}`,
  });
  /* 프레임은 안쪽 장비 그림을 지운 빈 슬롯 프레임을 쓴다 — 미장착 상태에서 장비가 비쳐 보이지 않게 */
  el.innerHTML = `
    <img class="frame" src="assets/ui/eq_slot_${slot.key}_empty.webp" alt="" draggable="false">
    <span class="slot-badge">${icon(slot.ico)}<i>${slot.name}</i></span>
    ${g
      ? `<span class="art-wrap"><img class="art" src="${itemArt(g)}" alt="" draggable="false"></span><span class="plus">+${g2lv(id)}</span>${g.unique ? '<span class="uniq-tag">유일</span>' : ''}${uniqFx(g)}`
      : `<span class="empty-plus" aria-hidden="true">+</span><span class="empty-nm">비어 있음</span>`}`;
  el.addEventListener('click', () => {
    if (!g) {
      slotFilter = slot.key; rarityFilter = 'all';
      toast(`${slot.name} 목록에서 장비를 골라 장착하세요`);
      rerender();
      return;
    }
    toggleEquip(id); sfx.tap(); rerender();
  });
  return el;
}

function gearTab() {
  const wrap = h('div', { class: 'eq2-body' });

  const hero = h('div', { class: 'eq2-hero' });
  const left = h('div', { class: 'eq2-col' });
  left.append(slotCell(SLOTS2[0]), slotCell(SLOTS2[1]));
  const mid = h('div', { class: 'eq2-center' });
  const stats = playerStats();
  const owned = Object.keys(state.gear.owned).filter((id) => GEAR2_BY_ID[id]);
  mid.innerHTML = `<img src="${charImg(state.char)}" alt="" draggable="false">
    <div class="eq2-power"><i class="ico">${icon('i-sword')}</i>${nf(gearPowerTotal())}</div>
    <div class="eq2-cls">${CLASSES[state.cls].name} · Lv.${state.adventure.lv}</div>`;
  const right = h('div', { class: 'eq2-col' });
  right.append(slotCell(SLOTS2[2]));
  hero.append(left, mid, right);
  wrap.append(hero);

  /* 요약 */
  const sum = h('div', { class: 'stat-box eq2-sum' });
  sum.innerHTML = `<div class="row2"><span>공격력</span><span>${nf(stats.atk)}</span></div>
    <div class="row2"><span>체력</span><span>${nf(stats.hp)}</span></div>
    <div class="row2"><span>방어력</span><span>${nf(stats.def)}</span></div>
    <div class="row2"><span>치명타</span><span>${stats.crit}%</span></div>`;
  wrap.append(sum);

  /* 필터 */
  const fRow = h('div', { class: 'eq2-filters' });
  const slotChips = [['all', '전체'], ...SLOTS2.map((s) => [s.key, s.name])];
  slotChips.forEach(([k, label]) => {
    const b = h('button', { class: `chip ${slotFilter === k ? 'on' : ''}`, text: label });
    b.addEventListener('click', () => { slotFilter = k; rerender(); });
    fRow.append(b);
  });
  wrap.append(fRow);
  const rRow = h('div', { class: 'eq2-filters' });
  [['all', '전체 등급'], ...RARITY2_ORDER.map((r) => [r, RAR[r].name]), ['unique', '✦ 유일']].forEach(([k, label]) => {
    const b = h('button', { class: `chip r ${rarityFilter === k ? 'on' : ''}`, text: label, style: `--c:${k === 'all' ? '#f0ae35' : k === 'unique' ? '#ffd166' : RAR[k].color}` });
    b.addEventListener('click', () => { rarityFilter = k; rerender(); });
    rRow.append(b);
  });
  wrap.append(rRow);

  /* 보유 목록 */
  const headBar = h('div', { class: 'eq2-listhead' });
  const list = owned
    .map((id) => GEAR2_BY_ID[id])
    .filter((g) => (slotFilter === 'all' || g.slot === slotFilter) && (rarityFilter === 'all' || (rarityFilter === 'unique' ? g.unique : g.rarity === rarityFilter)))
    .sort((a, b) => (b.order - a.order) || (g2lv(b.id) - g2lv(a.id)));
  headBar.innerHTML = `<span>보유 장비 <b>${owned.length}</b> / ${GEAR2.length}</span>
    <span class="tag">${list.length}종 표시</span>`;
  wrap.append(headBar);

  if (!list.length) {
    wrap.append(h('div', { class: 'eq2-empty', html: `조건에 맞는 장비가 없어요.<br>아래 <b>장비 뽑기</b>로 315종을 모아 보세요.` }));
  }
  const grid = h('div', { class: 'eq2-grid' });
  list.forEach((g) => {
    const eq = state.gear.equipped[g.slot] === g.id;
    const card = h('button', { class: `eq2-card ${gr(g)} ${eq ? 'on' : ''}` });
    card.innerHTML = `
      <span class="eq2-cell"><img src="${cellArt(g)}" alt="" draggable="false"></span>
      <span class="eq2-art"><img src="${itemArt(g)}" alt="" draggable="false"></span>
      ${eq ? '<span class="eq2-on">장착</span>' : ''}
      <span class="eq2-plus">+${g2lv(g.id)}</span>
      <span class="eq2-nm">${g.name}</span>
      <span class="eq2-rt ${rarClass(g)}" ${g.unique ? '' : `style="color:${RAR[g.rarity].color}"`}>${g.unique ? '✦ ' : ''}${rarLabel(g)}</span>${uniqFx(g)}`;
    card.addEventListener('click', () => openGearSheet(g.id));
    grid.append(card);
  });
  wrap.append(grid);

  /* 뽑기 바 */
  const bar = h('div', { class: 'eq2-btnrow' });
  const d1 = h('button', { class: 'btn primary', html: `${icon('i-chest')}<span>장비 뽑기</span><span class="sub">${EQ2_DRAW_COST[1]}★</span>` });
  d1.addEventListener('click', () => drawGear(1));
  const d10 = h('button', { class: 'btn gold-btn', html: `${icon('i-chest')}<span>10연 뽑기</span><span class="sub">${EQ2_DRAW_COST[10]}★</span>` });
  d10.addEventListener('click', () => drawGear(10));
  bar.append(d1, d10);
  wrap.append(bar);
  return wrap;
}

function gearPowerTotal() {
  const s = playerStats();
  return Math.round(s.atk * 3 + s.hp + s.def * 2 + s.crit * 6);
}

function openGearSheet(id) {
  const g = GEAR2_BY_ID[id];
  if (!g) return;
  const lv = g2lv(id);
  const cost = enhanceCost(g, lv);
  const rate = Math.round(enhanceRate(lv) * 100);
  const eq = state.gear.equipped[g.slot] === id;
  const r = RAR[g.rarity];
  const nextText = lv < EQ2_MAX ? gear2StatText(g, lv + 1) : '-';

  const body = h('div');
  const slotName = SLOTS2.find((s) => s.key === g.slot).name;
  const elTxt = g.el && GEAR_ELEMENTS[g.el] ? ` · ${GEAR_ELEMENTS[g.el].name}` : '';
  const rtxt = g.unique ? `유일 · ${r.name}` : r.name;
  body.innerHTML = `
    <div class="eq2-sheet ${gr(g)}">
      <div class="eq2-sheet-art ${gr(g)}">
        <img src="${cellArt(g)}" alt="" draggable="false">
        <img class="art" src="${itemArt(g)}" alt="" draggable="false">
        <span class="eq2-plus">+${lv}</span>${uniqFx(g)}
      </div>
      <div class="eq2-sheet-meta">
        <div class="nm ${rarClass(g)}" ${g.unique ? '' : 'style="color:#4a2b0e"'}>${g.name}</div>
        ${g.unique ? '<div class="eq2-uniq-note">✦ 유일템 · 서버에 단 하나뿐인 최상위 장비 ✦</div>' : ''}
        <div class="sub">${rtxt}${elTxt} · ${slotName} · 전투력 ${nf(gear2Power(g, lv))}</div>
        <div class="eq2-bar"><i style="width:${(lv / EQ2_MAX) * 100}%"></i></div>
        <div class="sub">+${lv} / +${EQ2_MAX}</div>
      </div>
    </div>
    <div class="stat-box" style="margin-top:8px">
      <div class="row2"><span>현재</span><span>${gear2StatText(g, lv)}</span></div>
      <div class="row2"><span>강화 후</span><span style="color:#2f8e4c">${nextText}</span></div>
      <div class="row2"><span>강화 비용</span><span>강화석 ${cost.stones} · ${nf(cost.gold)}G</span></div>
      <div class="row2"><span>성공률</span><span>${rate}%</span></div>
    </div>`;

  const acts = [
    {
      label: eq ? '해제' : '장착', kind: 'ghost', keepOpen: true,
      onClick: () => { toggleEquip(id); sfx.tap(); rerender(); modal.close(); openGearSheet(id); },
    },
    {
      label: lv >= EQ2_MAX ? '최대 강화' : `강화 (${rate}%)`, kind: 'primary', disabled: lv >= EQ2_MAX, keepOpen: true,
      onClick: () => {
        const res = enhance(id);
        if (!res.ok) { toast(res.msg); return; }
        if (res.success) { sfx.reward(); toast(`${g.name} <b>+${res.after}</b> 강화 성공!`); }
        else { sfx.fail ? sfx.fail() : sfx.tap(); toast(`강화 실패… <b>+${lv}</b> 유지 (강화석만 소모)`); }
        rerender();
        modal.close();
        openGearSheet(id);
      },
    },
    {
      label: '분해', kind: 'danger',
      onClick: async () => {
        const gain = Math.round(r.stones * (1 + (lv - 1) * 0.35));
        const yes = await confirmModal({
          title: '장비 분해', ico: 'i-anvil',
          body: `<b>${g.name} +${lv}</b> 을(를) 분해하면 <b>강화석 ${gain}개</b>를 얻습니다.<br>분해한 장비는 되돌릴 수 없어요.`,
          ok: '분해', cancel: '취소', danger: true,
        });
        if (!yes) return false;
        const res = dismantle(id);
        if (!res.ok) { toast(res.msg); return false; }
        toast(`${res.name} 분해 · 강화석 <b>+${res.gained}</b>`);
        rerender();
      },
    },
  ];
  const modal = openModal({ title: '장비 상세', sub: `${g.unique ? '유일 · ' : ''}${r.name} · ${slotName}`, body, actions: acts });
}

function drawGear(times) {
  const cost = EQ2_DRAW_COST[times === 10 ? 10 : 1];
  if (!spendShards(cost)) { toast('별 조각이 부족해요'); return; }
  const got = [];
  for (let i = 0; i < times; i++) { const id = randomGear2(); addGear(id); got.push(id); }
  sfx.reward();
  const counts = {};
  got.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  const best = got.map((id) => GEAR2_BY_ID[id]).sort((a, b) => b.order - a.order)[0];
  rewardCard({
    ico: 'i-chest',
    title: '장비 획득',
    sub: best ? `최고 등급 · ${RAR[best.rarity].name}` : '',
    rows: Object.entries(counts).slice(0, 10).map(([id, n]) => {
      const g = GEAR2_BY_ID[id];
      return { ico: `<span class="rw-gear ${gr(g)}"><img src="${itemArt(g)}" alt="" draggable="false"></span>`, name: g.name, amt: `×${n}` };
    }),
    button: '확인',
  });
  rerender();
}

/* ============================ 전직 · 스킬 탭 ============================ */
function skillTab() {
  const wrap = h('div', { class: 'eq2-body' });

  /* 전직 카드 */
  const cur = CLASSES[state.cls];
  const cls = h('div', { class: 'cls-card' });
  cls.innerHTML = `
    <div class="cls-head">
      <span class="cls-ico">${icon(cur.ico)}</span>
      <div><div class="cls-nm">${cur.name}</div><div class="sub">${cur.desc}</div></div>
      <span class="tag ${cur.key === 'none' ? '' : 'violet'}">${cur.key === 'none' ? 'Lv.30 상한' : `Lv.${cur.cap} 상한`}</span>
    </div>`;
  const clsRow = h('div', { class: 'cls-row' });
  ['berserker', 'mage', 'guardian'].forEach((k) => {
    const c = CLASSES[k];
    const on = state.cls === k;
    const b = h('button', { class: `cls-btn ${on ? 'on' : ''}`, style: `--c:${c.color}` });
    b.innerHTML = `<span class="ico-wrap">${icon(c.ico)}</span><span class="nm">${c.name}</span>
      <span class="cost">${on ? '전직 중' : `${nf(CLASS_COST[k])}G`}</span>`;
    b.disabled = on;
    b.addEventListener('click', () => doClass(k));
    clsRow.append(b);
  });
  cls.append(clsRow);

  /* 초월 */
  const trRow = h('div', { class: 'cls-row transcend' });
  Object.values(CLASSES).filter((c) => c.parent).forEach((c) => {
    const on = state.cls === c.key;
    const b = h('button', { class: `cls-btn tr ${on ? 'on' : ''}`, style: `--c:${c.color}` });
    b.innerHTML = `<span class="ico-wrap">${icon(c.ico)}</span><span class="nm">${c.name}</span>
      <span class="cost">${on ? '초월 완료' : `${nf(TRANSCEND_COST[c.key])}G`}</span>
      <span class="lock">${canTranscend() ? '' : '3부 개방 필요'}</span>`;
    b.disabled = on;
    b.addEventListener('click', () => doClass(c.key));
    trRow.append(b);
  });
  cls.append(trRow);
  const rst = h('button', { class: 'btn ghost sm block', style: 'margin-top:6px', text: state.cls === 'none' ? '전직 초기화 (미전직)' : '전직 초기화 · 비용 60% 환급' });
  rst.disabled = state.cls === 'none';
  rst.addEventListener('click', async () => {
    const yes = await confirmModal({ title: '전직 초기화', ico: 'i-clover', body: '직업을 이전 단계로 되돌리고 결제한 골드의 60%를 돌려받습니다.<br>사용할 수 없는 스킬은 슬롯에서 내려집니다.', ok: '초기화', cancel: '취소' });
    if (!yes) return;
    const res = resetClass();
    toast(res.ok ? `${CLASSES[res.cls].name} (으)로 돌아갔어요 · ${nf(res.refund)}G 환급` : res.msg);
    rerender();
  });
  cls.append(rst);
  wrap.append(cls);

  /* 스킬 슬롯 (일반 4칸) */
  const slotsHead = h('div', { class: 'sk-sec-head' });
  slotsHead.innerHTML = `<b>일반 스킬 슬롯</b><span class="tag">보드 · 일반 전투 4칸</span>`;
  wrap.append(slotsHead);
  const slots = h('div', { class: 'sk-slots' });
  const fieldIds = (Array.isArray(state.skills.fieldSlots) && state.skills.fieldSlots.length === FIELD_SLOT_COUNT)
    ? state.skills.fieldSlots
    : ['slash', 'heal', 'haste', 'firebolt', 'shield'];
  state.skills.slots.forEach((id, i) => {
    const sk = id ? SKILLS2.find((s) => s.id === id) : null;
    const on = skillTarget === 'normal' && skillSlotSel === i;
    const el = h('button', { class: `sk-slot ${sk ? '' : 'empty'} ${on ? 'sel' : ''}`, 'aria-label': `일반 ${i + 1}번 슬롯 ${sk ? sk.name : '비어 있음'}` });
    el.innerHTML = sk
      ? `<img src="${sk.icon}" alt="" draggable="false"><span class="nm">${sk.name}</span><span class="lv">Lv.${state.skills.owned[id] || 1}</span>`
      : `<span class="nm">빈 슬롯 ${i + 1}</span>`;
    el.addEventListener('click', () => {
      skillTarget = 'normal'; skillSlotSel = i;
      if (sk) { state.skills.slots[i] = null; persist(); }
      rerender();
    });
    slots.append(el);
  });
  wrap.append(slots);

  /* 원정탐험용 스킬 슬롯 5칸 (필드 전용 — 일반 슬롯과 별개) */
  const fskHead = h('div', { class: 'sk-sec-head fsk' });
  fskHead.innerHTML = `<b>⚔️ 원정탐험용 스킬 슬롯 (5칸)</b><span class="tag violet">원정 필드 전용</span>`;
  wrap.append(fskHead);
  const fslots = h('div', { class: 'sk-slots fsk-slots' });
  fieldIds.forEach((id, i) => {
    const sk = id ? SKILLS2.find((s) => s.id === id) : null;
    const on = skillTarget === 'field' && skillSlotSel === i;
    const el = h('button', { class: `sk-slot fsk-slot ${sk ? '' : 'empty'} ${on ? 'sel' : ''}`, 'aria-label': `원정탐험 ${i + 1}번 슬롯 ${sk ? sk.name : '비어 있음'}` });
    el.innerHTML = sk
      ? `<span class="fsk-badge">${i + 1}</span><img src="${sk.icon}" alt="" draggable="false"><span class="nm">${sk.name}</span><span class="lv">${ELEMENTS[sk.element]?.name || ''} · Lv.${state.skills.owned[id] || 1}</span>`
      : `<span class="fsk-badge">${i + 1}</span><span class="nm">빈 슬롯 ${i + 1}</span>`;
    el.addEventListener('click', () => {
      skillTarget = 'field'; skillSlotSel = i; sfx.tap();
      rerender();
    });
    fslots.append(el);
  });
  wrap.append(fslots);
  const tgtBar = h('div', { class: `fsk-target ${skillTarget === 'field' ? 'f' : 'n'}` });
  tgtBar.innerHTML = skillTarget === 'field'
    ? `<span class="dot"></span>장착 대상: <b>원정탐험 ${skillSlotSel + 1}번 슬롯</b> — 아래 스킬을 누르면 여기에 장착됩니다`
    : `<span class="dot"></span>장착 대상: <b>일반 ${skillSlotSel + 1}번 슬롯</b> — 원정탐험 칸을 누르면 대상을 바꿀 수 있어요`;
  wrap.append(tgtBar);

  /* 필터 */
  const fr = h('div', { class: 'eq2-filters' });
  [['all', '전체'], ['usable', '사용 가능'], ['owned', '보유'], ['part1', '1부'], ['part2', '2부'], ['part3', '3부']].forEach(([k, label]) => {
    const b = h('button', { class: `chip ${skillFilter === k ? 'on' : ''}`, text: label });
    b.addEventListener('click', () => { skillFilter = k; rerender(); });
    fr.append(b);
  });
  wrap.append(fr);

  const usable = classSkills(state.cls, 3);
  const list = SKILLS2.filter((s) => {
    if (skillFilter === 'usable') return canUseSkill(s, state.cls);
    if (skillFilter === 'owned') return !!state.skills.owned[s.id];
    if (skillFilter === 'part1') return s.part === 1;
    if (skillFilter === 'part2') return s.part === 2;
    if (skillFilter === 'part3') return s.part === 3;
    return true;
  });
  const grid = h('div', { class: 'sk-grid sk-grid2' });
  list.forEach((sk) => {
    const owned = !!state.skills.owned[sk.id];
    const ok = canUseSkill(sk, state.cls);
    const lv = state.skills.owned[sk.id] || 0;
    const nIdx = state.skills.slots.indexOf(sk.id);
    const fIdx = fieldIds.indexOf(sk.id);
    const cell = h('button', { class: `sk-cell ${owned ? '' : 'locked'} ${ok ? '' : 'banned'}` });
    cell.innerHTML = `
      <img src="${sk.icon}" alt="" draggable="false">
      <span class="el" style="background:${ELEMENTS[sk.element].color}">${ELEMENTS[sk.element].name}</span>
      <span class="rar" style="background:${RAR[sk.rarity].color}"></span>
      <span class="nm">${sk.name}</span>
      <span class="ds">${owned ? `Lv.${lv}` : (ok ? '미보유' : '직업 전용')}</span>
      ${nIdx >= 0 ? `<span class="sk-eq n" title="일반 ${nIdx + 1}번 슬롯">일${nIdx + 1}</span>` : ''}
      ${fIdx >= 0 ? `<span class="sk-eq f" title="원정탐험 ${fIdx + 1}번 슬롯">원${fIdx + 1}</span>` : ''}
      <span class="sk-info" title="스킬 설명">ⓘ</span>`;
    cell.addEventListener('click', (e) => {
      if (e.target.closest('.sk-info')) {
        openModal({
          title: sk.name,
          sub: `${RAR[sk.rarity].name} · ${ELEMENTS[sk.element].name} 속성${owned ? ` · Lv.${lv}` : ' · 미보유'}`,
          body: h('div', { class: 'confirm-body', html: `${sk.desc}<br><br>피해 배율 <b>${sk.dmg}배</b> · 타격 <b>${sk.hits}회</b> · 쿨타임 <b>${sk.cd}초</b>` }),
          actions: [{ label: '닫기', kind: 'ghost' }],
        });
        return;
      }
      if (!owned) { toast(ok ? '스킬 뽑기에서 획득할 수 있어요' : `${sk.cls === 'all' ? '' : CLASSES[sk.cls]?.name + ' 전용 스킬입니다'}`); return; }
      if (!ok) { toast('이 직업은 사용할 수 없는 스킬입니다'); return; }
      if (skillTarget === 'field') {
        equipFieldSkill(sk.id, skillSlotSel);
        sfx.tap(); rerender();
        toast(`<b>${sk.name}</b> 을(를) 원정탐험 ${skillSlotSel + 1}번 슬롯에 장착`);
        return;
      }
      state.skills.slots[skillSlotSel] = sk.id;
      // 같은 스킬이 다른 슬롯에 있으면 비운다
      state.skills.slots = state.skills.slots.map((v, i) => (i !== skillSlotSel && v === sk.id ? null : v));
      persist(); sfx.tap(); rerender();
      toast(`${sk.name} 을(를) ${skillSlotSel + 1}번 슬롯에 장착`);
    });
    grid.append(cell);
  });
  wrap.append(grid);

  const bar = h('div', { class: 'eq2-btnrow' });
  const d1 = h('button', { class: 'btn primary', html: `${icon('i-shard')}<span>스킬 뽑기</span><span class="sub">${SK_DRAW_COST[1]}★</span>` });
  d1.addEventListener('click', () => drawSkill(1));
  const up = h('button', { class: 'btn gold-btn', html: `${icon('i-bolt')}<span>스킬 강화</span>` });
  up.addEventListener('click', () => skillUpgradeFlow());
  bar.append(d1, up);
  wrap.append(bar);
  wrap.append(h('div', { class: 'rate-box', html: `전직하면 2부 직업 전용 20종이 열리고, 3부에서 초월하면 각 10종이 추가됩니다.<br>총 ${SKILL2_COUNT}종 · 현재 사용 가능 <b>${usable.length}종</b>` }));
  return wrap;
}

async function doClass(k) {
  const c = CLASSES[k];
  const cost = c.parent ? TRANSCEND_COST[k] : CLASS_COST[k];
  const yes = await confirmModal({
    title: `${c.name} ${c.parent ? '초월' : '전직'}`, ico: c.ico,
    body: `${c.desc}<br><br>비용 <b>${nf(cost)}G</b> · 보유 ${nf(state.gold)}G<br>전직하면 사용할 수 없는 스킬은 슬롯에서 내려갑니다.`,
    ok: c.parent ? '초월' : '전직', cancel: '취소',
  });
  if (!yes) return;
  const res = setClass(k);
  if (!res.ok) { toast(res.msg); return; }
  sfx.win();
  toast(`<b>${c.name}</b> ${c.parent ? '초월' : '전직'} 완료!`);
  rerender();
}

function skillUpgradeFlow() {
  const ids = Object.keys(state.skills.owned);
  if (!ids.length) { toast('강화할 스킬이 없어요 · 스킬 뽑기부터!'); return; }
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:7px' });
  ids.sort((a, b) => (state.skills.owned[b] - state.skills.owned[a])).forEach((id) => {
    const sk = SKILLS2.find((s) => s.id === id);
    if (!sk) return;
    const lv = state.skills.owned[id];
    const cost = skillUpCost(sk.rarity, lv);
    const row = h('div', { class: 'shop-row' });
    row.innerHTML = `<img src="${sk.icon}" alt="" style="width:44px;height:44px;object-fit:contain">
      <div class="meta"><div class="nm">${sk.name} <span class="tag">Lv.${lv}</span></div>
      <div class="ds">${sk.desc} · ${nf(cost)} 별 조각</div></div>
      <button class="btn xs ${lv >= SK_MAX ? 'ghost' : 'primary'}" ${lv >= SK_MAX ? 'disabled' : ''}>${lv >= SK_MAX ? '최대': '강화'}</button>`;
    row.querySelector('button').addEventListener('click', () => {
      if (state.shards < cost) { toast('별 조각이 부족해요'); return; }
      state.shards -= cost; state.skills.owned[id] = lv + 1; persist();
      sfx.reward(); toast(`${sk.name} <b>Lv.${lv + 1}</b> 달성!`);
      modal.close(); rerender();
    });
    body.append(row);
  });
  const modal = openModal({ title: '✨ 스킬 강화', sub: `보유 별 조각 ${nf(state.shards)}`, body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function drawSkill(times) {
  const cost = SK_DRAW_COST[times === 10 ? 10 : 1];
  if (!spendShards(cost)) { toast('별 조각이 부족해요'); return; }
  const got = [];
  for (let i = 0; i < times; i++) {
    const id = randomSkill(state.cls, state.stageMax > 50 ? 3 : state.stageMax > 26 ? 2 : 1);
    const owned = !!state.skills.owned[id];
    state.skills.owned[id] = owned ? Math.min(SK_MAX, state.skills.owned[id] + 1) : 1;
    if (owned) { const e = state.skills.slots.indexOf(null); if (e >= 0) state.skills.slots[e] = id; }
    state.codex.skills[id] = true;
    got.push(id);
  }
  persist(); sfx.reward();
  const counts = {};
  got.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  rewardCard({
    ico: 'i-shard', title: '스킬 획득',
    rows: Object.entries(counts).slice(0, 10).map(([id, n]) => {
      const sk = SKILLS2.find((s) => s.id === id);
      return { ico: `<img src="${sk.icon}" alt="" style="width:26px;height:26px;object-fit:contain">`, name: sk.name, amt: `×${n}` };
    }),
    button: '확인',
  });
  rerender();
}

/* ============================ 도감 탭 ============================ */
function codexTab() {
  const wrap = h('div', { class: 'eq2-body' });
  const n = codexCount();
  const max = CHARS.length + GEAR2.length + SKILL2_COUNT;
  const prog = h('div', { class: 'codex-progress' });
  prog.innerHTML = `<div class="row between"><b style="color:#5b3a17">수집률 ${n} / ${max}</b><span class="tag gold">${Math.round((n / max) * 100)}%</span></div>
    <div class="bar"><i style="width:${clamp((n / max) * 100, 0, 100)}%"></i></div>
    <div class="codex-tierlist">${CODEX_TIERS.map((t) => `<span class="t ${n >= t.n ? 'on' : ''}">${t.n} ${t.txt}</span>`).join('')}</div>`;
  wrap.append(prog);

  /* 등급별 장비 수집 현황 */
  const byR = h('div', { class: 'panel' });
  const counts = RARITY2_ORDER.map((r) => {
    const all = GEAR2.filter((g) => g.rarity === r);
    const own = all.filter((g) => g2has(g.id)).length;
    return { r, all: all.length, own };
  });
  const uOwn = GEAR2_UNIQUE_LIST.filter((g) => g2has(g.id)).length;
  byR.innerHTML = `<div class="panel-head">${icon('i-sword')}<span>장비 315종 수집</span>
    <span class="tag" style="margin-left:auto">${GEAR2.filter((g) => g2has(g.id)).length}/${GEAR2.length}</span></div>
    <div class="panel-body"><div class="codex-rarity">${counts.map((c) => `
      <div class="cr-row"><span class="dot" style="background:${RAR[c.r].color}"></span>
      <span class="nm">${RAR[c.r].name}</span><span class="num">${c.own}/${c.all}</span>
      <span class="bar"><i style="width:${(c.own / c.all) * 100}%;background:${RAR[c.r].color}"></i></span></div>`).join('')}
      <div class="cr-row uniq"><span class="dot uniq"></span>
      <span class="nm">✦ 유일</span><span class="num">${uOwn}/${GEAR2_UNIQUE_COUNT}</span>
      <span class="bar"><i style="width:${(uOwn / GEAR2_UNIQUE_COUNT) * 100}%;background:linear-gradient(90deg,#ffd166,#ff8ad8,#7ef2ff)"></i></span></div></div></div>`;
  wrap.append(byR);

  /* 스킬 수집 */
  const byS = h('div', { class: 'panel' });
  const ownS = SKILLS2.filter((s) => state.skills.owned[s.id]).length;
  byS.innerHTML = `<div class="panel-head">${icon('i-shard')}<span>스킬 120종 수집</span><span class="tag" style="margin-left:auto">${ownS}/${SKILL2_COUNT}</span></div>
    <div class="panel-body"><div class="codex-grid">${SKILLS2.map((s) => {
      const owned = !!state.skills.owned[s.id];
      return `<div class="codex-cell ${owned ? '' : 'locked'}">${owned
        ? `<img src="${s.icon}" alt="" style="width:30px;height:30px;object-fit:contain">`
        : icon('i-shard')}<div class="nm">${owned ? s.name : '???'}</div>
        <div class="cnt">${owned ? `Lv.${state.skills.owned[s.id]}` : RAR[s.rarity].name}</div></div>`;
    }).join('')}</div></div>`;
  wrap.append(byS);

  /* 신수 (일반 / 전설 / 초월 섹션 분리) */
  const SEC = [
    { tier: 'normal', label: '일반 신수', desc: '뽑기 기본 풀' },
    { tier: 'legend', label: '전설 신수', desc: '각 0.05%' },
    { tier: 'transcendent', label: '초월 신수', desc: '전설 3종 합성' },
  ];
  const byC = h('div', { class: 'panel' });
  byC.innerHTML = `<div class="panel-head">${icon('i-pawcoin')}<span>신수 도감</span>
    <span class="tag gold" style="margin-left:auto">${CHARS.filter((c) => charOwned(c.id)).length}/${CHARS.length}</span></div>`;
  const cb = h('div', { class: 'panel-body' });
  SEC.forEach((sec) => {
    const list = CHARS.filter((s) => s.tier === sec.tier);
    if (!list.length) return;
    const head = h('div', { class: `char-sec ${sec.tier}` });
    head.innerHTML = `<b>${sec.label}</b><span>${sec.desc}</span><i>${list.filter((s) => charOwned(s.id)).length}/${list.length}</i>`;
    const grid = h('div', { class: 'codex-grid' });
    list.forEach((c) => {
      const owned = charOwned(c.id);
      grid.insertAdjacentHTML('beforeend', `<div class="codex-cell ${owned ? '' : 'locked'} ${c.tier}">
        <img class="${owned ? '' : 'silhouette'}" src="${charImg(c.id)}" alt="">
        <div class="nm">${owned ? c.name : '???'}</div>
        <div class="cnt">${owned ? `Lv.${charLevel(c.id)}` : CHAR_TIER[c.tier].label}</div></div>`);
    });
    cb.append(head, grid);
  });
  byC.append(cb);
  wrap.append(byC);

  /* 장비 전체 목록 (등급 필터) */
  const all = h('div', { class: 'panel' });
  all.innerHTML = `<div class="panel-head">${icon('i-chest')}<span>장비 도감 · 315종</span></div>`;
  const body = h('div', { class: 'panel-body' });
  const gf = h('div', { class: 'eq2-filters' });
  [['all', '전체'], ...RARITY2_ORDER.map((r) => [r, RAR[r].name]), ['unique', '✦ 유일']].forEach(([k, label]) => {
    const b = h('button', { class: `chip r ${rarityFilter === k ? 'on' : ''}`, text: label, style: `--c:${k === 'all' ? '#f0ae35' : k === 'unique' ? '#ffd166' : RAR[k].color}` });
    b.addEventListener('click', () => { rarityFilter = k; rerender(); });
    gf.append(b);
  });
  body.append(gf);
  const listWrap = h('div', { class: 'codex-gear' });
  GEAR2.filter((g) => rarityFilter === 'all' || (rarityFilter === 'unique' ? g.unique : g.rarity === rarityFilter)).forEach((g) => {
    const owned = g2has(g.id);
    const c = h('div', { class: `codex-gcell ${gr(g)} ${owned ? '' : 'locked'}` });
    c.innerHTML = `<img src="${cellArt(g)}" alt="" draggable="false">${g.unique ? '<span class="uniq-tag">유일</span>' : ''}<span class="nm">${owned ? g.name : '???'}</span>${uniqFx(g)}`;
    listWrap.append(c);
  });
  body.append(listWrap);
  all.append(body);
  wrap.append(all);
  wrap.append(h('div', { class: 'rate-box', html: '도감을 채울수록 영구 보너스가 열립니다(공격력·체력·별 조각).<br>2단계에서 장비 <b>315종</b> · 스킬 <b>120종</b>으로 확장되었습니다.' }));
  return wrap;
}
