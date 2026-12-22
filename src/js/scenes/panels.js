import { h, icon, sleep, nf, ri, pick, clamp, popText } from '../core/util.js?v=20261222_22';
import { sfx } from '../core/audio.js?v=20261222_22';
import {
  state, persist, addGold, addShards, spendGold, spendShards, itemCount, grantItem,
  playerStats, codexCount, CODEX_MAX, CODEX_TIERS, codexBonus, gearHas, gearLv, addGear, equipGear, unequipGear,
  skillHas, addSkill, equipSkill, unequipSkill, hasKey, grantKey, ownSkin, skinOwned,
  charOwned, charLevel, charCards,
} from '../core/state.js?v=20261222_22';
import { GEAR, GEAR_BY_ID, SLOTS, RARITY, RARITY_ORDER, EQ_MAX, EQ_DRAW_COST, randomGear, gearUpgradeCost, gearStatText, gearMul } from '../data/gear.js?v=20261222_22';
import { SKILLS, SKILL_BY_ID, SK_DRAW_COST, SK_MAX, SKILL_SLOTS, skillUpCost, skillCd, skillDmg, randomSkill } from '../data/skills.js?v=20261222_22';
import { CHARS, CHAR_BY_ID, charImg, CHAR_TIER } from '../data/chars.js?v=20261222_22';
import { ITEMS } from '../data/items.js?v=20261222_22';
import { REGIONS, DURATIONS, KEYS, RANKS } from '../data/expedition.js?v=20261222_22';
import { STAGE_BY_N, zoneOf } from '../data/stages.js?v=20261222_22';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261222_22';
import { toast, openModal, confirmModal, rewardCard, sheet } from '../core/ui.js?v=20261222_22';
import { sceneMarkup, UIA, EQ_UI, EXP_UI, SKILL_ART, ITEM_ICON_ART, gearCellArt, gearItemArt } from '../art.js?v=20261222_22';
import { applyScene, openSkinPicker, openShop } from './board.js?v=20261222_22';
import { openSettings } from './lobby.js?v=20261222_22';

const pageHead = (ico, title, sub, right) => {
  const el = h('div', { class: 'page-head' });
  el.innerHTML = `${icon(ico)}<div><h2>${title}</h2><p>${sub}</p></div>`;
  if (right) { const r = h('div', { class: 'right' }); r.append(right); el.append(r); }
  return el;
};

/* =========================================================
   장비 / 스킬
   ========================================================= */
let equipTab = 'gear';
let gearFilter = 'all';
let skillSlotSel = 0;

export function renderEquip(root, hud, backdrop) {
  applyScene(backdrop, SKIN_BY_ID[state.skins.current] || SKINS[0]);
  root.classList.remove('fixed');
  hud.innerHTML = hudSimple();
  root.innerHTML = '';
  const page = h('div', { class: 'page eq-page' });

  /* 시안 목재 탭바 (장비 · 스킬 · 도감) */
  const tabs = h('div', { class: 'eq-tabs' });
  tabs.innerHTML = `
    <img src="${EQ_UI.tabs}" alt="" draggable="false">
    <button class="eq-tab-hot" data-t="gear" style="left:2%;width:30%"></button>
    <button class="eq-tab-hot" data-t="skill" style="left:34%;width:28%"></button>
    <button class="eq-tab-hot" data-t="codex" style="left:64%;width:30%"></button>`;
  tabs.querySelectorAll('.eq-tab-hot').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.t === 'codex') { window.__navigate('codex'); return; }
    equipTab = b.dataset.t;
    renderEquip(root, hud, backdrop);
  }));
  page.append(tabs);

  if (equipTab === 'gear') page.append(gearSection());
  else page.append(skillSection());

  root.append(page);
  wireHud();
  refreshNav('equip');
}

function eqSlotCell(slotKey, slotName) {
  const id = state.gear.equipped[slotKey];
  const g = GEAR_BY_ID[id];
  const cell = h('button', { class: `eq-slot-b ${slotKey} ${g ? `r-${g.rarity}` : ''}` });
  const art = g ? gearItemArt(slotKey, g.rarity) : null;
  const badgeIco = slotKey === 'weapon' ? 'i-sword' : slotKey === 'armor' ? 'i-helm' : 'i-clover';
  cell.innerHTML = `
    <img class="frame" src="${EQ_UI.slots[slotKey]}" alt="" draggable="false">
    <span class="cover"></span>
    <span class="slot-badge">${icon(badgeIco)}<i>${slotName}</i></span>
    ${g ? `<span class="plus">+${gearLv(id)}</span><img class="art" src="${art}" alt="" draggable="false">` : `<span class="empty-nm">비어 있음</span>`}`;
  cell.addEventListener('click', () => {
    if (!g) { toast('아래 목록에서 장비를 골라 장착하세요'); return; }
    unequipGear(slotKey);
    persist();
    toast(`${g.name} 해제`);
    renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
  });
  return cell;
}

function gearSection() {
  const wrap = h('div', { class: 'eq-body' });
  const stats = playerStats();

  const heroRow = h('div', { class: 'eq-hero-row' });
  const colL = h('div', { class: 'eq-col' });
  colL.append(eqSlotCell('weapon', '무기'), eqSlotCell('armor', '갑옷'));
  const center = h('div', { class: 'eq-hero' });
  center.innerHTML = `<img src="${charImg(state.char)}" alt="" draggable="false">
    <div class="eq-power"><i class="ico">${icon('i-sword')}</i>${nf(stats.atk * 3 + stats.hp)}</div>`;
  const colR = h('div', { class: 'eq-col' });
  colR.append(eqSlotCell('acc', '장신구'));
  heroRow.append(colL, center, colR);
  wrap.append(heroRow);

  const head = h('div', { class: 'eq-head' });
  head.innerHTML = `
    <img src="${EQ_UI.panelHead}" alt="" draggable="false">
    <span class="head-txt">보유 장비 <b>${GEAR.filter((g) => gearHas(g.id)).length}/${GEAR.length}</b></span>`;
  wrap.append(head);

  const grid = h('div', { class: 'gear-grid' });
  const owned = GEAR.filter((g) => gearHas(g.id)).sort((a, b) => b.order - a.order);
  if (!owned.length) {
    wrap.append(h('div', { class: 'eq-empty', html: '보유한 장비가 아직 없어요.<br>아래 <b>장비 뽑기</b>에서 장비를 모아 보세요.' }));
  }
  owned.forEach((g) => {
    const eq = state.gear.equipped[g.slot] === g.id;
    const row = h('div', { class: `gear-row ${eq ? 'on' : ''}` });
    row.innerHTML = `
      <img class="cell" src="${gearCellArt(g.slot, g.rarity)}" alt="" draggable="false">
      <div class="meta">
        <div class="nm">${g.name} <span class="tag" style="background:${RARITY[g.rarity].color}33;color:${RARITY[g.rarity].color}">+${gearLv(g.id)}</span></div>
        <div class="ds">${gearStatText(g, gearLv(g.id))}</div>
      </div>
      <button class="btn xs ${eq ? 'ghost' : 'primary'}">${eq ? '해제' : '장착'}</button>`;
    row.querySelector('button').addEventListener('click', () => {
      if (eq) { unequipGear(g.slot); toast(`${g.name} 해제`); }
      else { equipGear(g.id); toast(`${g.name} 장착`); sfx.tap(); }
      persist();
      renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
    });
    grid.append(row);
  });
  wrap.append(grid);

  const drawBar = h('div', { class: 'eq-btn-row' });
  const drawBtn = h('button', { class: 'eq-img-btn blue' });
  drawBtn.innerHTML = `<img src="${EQ_UI.btnDraw}" alt="장비 뽑기" draggable="false">`;
  drawBtn.addEventListener('click', () => drawGear(1));
  const upBtn = h('button', { class: 'eq-img-btn gold' });
  upBtn.innerHTML = `<img src="${EQ_UI.btnUpgrade}" alt="강화" draggable="false">`;
  upBtn.addEventListener('click', () => gearUpgradeFlow());
  drawBar.append(drawBtn, upBtn);
  wrap.append(drawBar);
  return wrap;
}

/* 강화: 강화할 장비를 고르는 목록 (시안 강화 버튼 진입) */
function gearUpgradeFlow() {
  const ownedIds = Object.keys(state.gear.owned);
  if (!ownedIds.length) { toast('강화할 장비가 없어요 · 장비 뽑기부터!'); return; }
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:7px' });
  ownedIds.sort((a, b) => (gearLv(b) - gearLv(a)) || (GEAR_BY_ID[b].order - GEAR_BY_ID[a].order)).forEach((id) => {
    const g = GEAR_BY_ID[id];
    const lv = gearLv(id);
    const cost = gearUpgradeCost(g.rarity, lv);
    const row = h('div', { class: 'shop-row' });
    row.innerHTML = `
      <img src="${gearCellArt(g.slot, g.rarity)}" alt="" style="width:44px;height:44px;object-fit:contain;border-radius:8px">
      <div class="meta"><div class="nm">${g.name} <span class="tag">+${lv}</span></div>
      <div class="ds">${gearStatText(g, lv)} · 강화 비용 ${nf(cost)}G</div></div>
      <button class="btn xs ${lv >= EQ_MAX ? 'ghost' : 'primary'}" ${lv >= EQ_MAX ? 'disabled' : ''}>${lv >= EQ_MAX ? '최대' : '강화'}</button>`;
    row.querySelector('button').addEventListener('click', () => {
      if (lv >= EQ_MAX) return;
      if (state.gold < cost) { toast('골드가 부족해요'); return; }
      state.gold -= cost;
      state.gear.owned[id].lv = lv + 1;
      toast(`${g.name} <b>+${lv + 1}</b> 강화!`);
      sfx.reward();
      persist();
      window.__refreshHud && window.__refreshHud();
      modal.close();
    });
    body.append(row);
  });
  const modal = openModal({ title: '🔨 장비 강화', sub: `보유 골드 ${nf(state.gold)}`, body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function skillSection() {
  const wrap = h('div', { class: 'eq-body' });
  const slots = h('div', { class: 'sk-slots' });
  state.skills.slots.forEach((id, i) => {
    const sk = id ? SKILL_BY_ID[id] : null;
    const slot = h('button', { class: `sk-slot ${sk ? '' : 'empty'}` });
    slot.innerHTML = sk
      ? `<img src="${SKILL_ART[sk.id] || ''}" alt="" draggable="false"><span class="nm">${sk.name}</span>`
      : `<span class="nm">빈 슬롯 ${i + 1}</span>`;
    slot.addEventListener('click', () => {
      if (!sk) { skillSlotSel = i; renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop')); toast('아래 보유 스킬을 눌러 이 슬롯에 놓아요'); return; }
      unequipSkill(i);
      persist();
      renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
    });
    slots.append(slot);
  });
  wrap.append(slots);

  const grid = h('div', { class: 'sk-grid' });
  SKILLS.forEach((sk) => {
    const has = skillHas(sk.id);
    const cell = h('button', { class: `sk-cell ${skillSlotSel !== null && state.skills.slots[skillSlotSel] === sk.id ? 'on' : ''} ${has ? '' : 'locked'}` });
    const lv = state.skills.owned[sk.id] || 0;
    cell.innerHTML = `
      <img src="${SKILL_ART[sk.id]}" alt="" draggable="false">
      <span class="nm">${sk.name}</span>
      <span class="ds">${has ? `Lv.${lv} · ${sk.cd}턴` : '미보유'}</span>`;
    cell.addEventListener('click', () => {
      if (!has) { toast('스킬 뽑기에서 획득할 수 있어요'); return; }
      if (skillSlotSel === null) { toast('위의 빈 슬롯을 먼저 눌러 주세요'); return; }
      equipSkill(skillSlotSel, sk.id);
      sfx.tap();
      persist();
      renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
    });
    grid.append(cell);
  });
  wrap.append(grid);

  const drawBar = h('div', { class: 'eq-btn-row' });
  const drawBtn = h('button', { class: 'eq-img-btn blue' });
  drawBtn.innerHTML = `<img src="${EQ_UI.btnDraw}" alt="스킬 뽑기" draggable="false">`;
  drawBtn.addEventListener('click', () => drawSkill(1));
  const upBtn = h('button', { class: 'eq-img-btn gold' });
  upBtn.innerHTML = `<img src="${EQ_UI.btnUpgrade}" alt="스킬 강화" draggable="false">`;
  upBtn.addEventListener('click', () => skillUpgradeFlow());
  drawBar.append(drawBtn, upBtn);
  wrap.append(drawBar);
  return wrap;
}

function skillUpgradeFlow() {
  const ids = Object.keys(state.skills.owned);
  if (!ids.length) { toast('강화할 스킬이 없어요 · 스킬 뽑기부터!'); return; }
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:7px' });
  ids.forEach((id) => {
    const sk = SKILL_BY_ID[id];
    if (!sk) return;
    const lv = state.skills.owned[id];
    const cost = skillUpCost(sk.rarity, lv);
    const row = h('div', { class: 'shop-row' });
    row.innerHTML = `
      <img src="${SKILL_ART[id]}" alt="" style="width:44px;height:44px;object-fit:contain">
      <div class="meta"><div class="nm">${sk.name} <span class="tag">Lv.${lv}</span></div>
      <div class="ds">${sk.desc} · ${nf(cost)} 별 조각</div></div>
      <button class="btn xs ${lv >= SK_MAX ? 'ghost' : 'primary'}" ${lv >= SK_MAX ? 'disabled' : ''}>${lv >= SK_MAX ? '최대' : '강화'}</button>`;
    row.querySelector('button').addEventListener('click', () => {
      if (lv >= SK_MAX) return;
      if (state.shards < cost) { toast('별 조각이 부족해요'); return; }
      state.shards -= cost;
      state.skills.owned[id] = lv + 1;
      toast(`${sk.name} <b>Lv.${lv + 1}</b> 달성!`);
      sfx.reward();
      persist();
      window.__refreshHud && window.__refreshHud();
      modal.close();
    });
    body.append(row);
  });
  const modal = openModal({ title: '✨ 스킬 강화', sub: `보유 별 조각 ${nf(state.shards)}`, body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function hudSimple() {
  return `<div class="hud-row">
    <div class="res-pill"><span class="ico">${icon('i-pawcoin')}</span><span>${nf(state.gold)}</span></div>
    <div class="res-pill"><span class="ico">${icon('i-shard')}</span><span>${nf(state.shards)}</span></div>
    <div class="hud-spacer"></div>
    <button class="icon-btn" id="settingBtn">${icon('i-gear')}</button>
  </div>`;
}

function openGearSheet(g) {
  const lv = gearLv(g.id);
  const cost = gearUpgradeCost(g.rarity, lv);
  const body = h('div');
  body.innerHTML = `<div class="row" style="gap:10px;margin-bottom:8px">
      <span style="width:52px">${icon(g.slot === 'weapon' ? 'i-sword' : g.slot === 'armor' ? 'i-helm' : 'i-clover')}</span>
      <div><div style="font-family:var(--font-title);font-size:18px;color:#4a2b0e">${g.name} <span style="color:#a2701a">+${lv}</span></div>
      <div class="sub">${RARITY[g.rarity].name} · ${SLOTS.find((s) => s.key === g.slot).name}</div></div>
    </div>
    <div class="stat-box"><div class="row2"><span>현재</span><span>${gearStatText(g, lv)}</span></div>
    <div class="row2"><span>강화 후</span><span style="color:#2f8e4c">${gearStatText(g, Math.min(EQ_MAX, lv + 1))}</span></div></div>`;
  openModal({
    title: '장비 상세',
    body,
    actions: [
      { label: '장착', kind: 'ghost', onClick: () => { equipGear(g.id); toast(`${g.name} 장착`); renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop')); } },
      {
        label: lv >= EQ_MAX ? '최대 강화' : `강화 · ${nf(cost)}G`, kind: 'primary', disabled: lv >= EQ_MAX,
        onClick: () => {
          if (state.gold < cost) { toast('골드가 부족해요'); return false; }
          state.gold -= cost; state.gear.owned[g.id].lv = lv + 1; persist();
          sfx.reward(); toast(`${g.name} +${lv + 1} 강화!`);
          renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
        },
      },
    ],
  });
}

function drawGear(times) {
  const cost = EQ_DRAW_COST[times === 10 ? 10 : 1];
  if (!spendShards(cost)) { toast('별 조각이 부족해요'); return; }
  const got = [];
  for (let i = 0; i < times; i++) {
    const id = randomGear();
    addGear(id);
    got.push(id);
  }
  sfx.reward();
  const best = got.map((id) => GEAR_BY_ID[id]).sort((a, b) => b.order - a.order)[0];
  const counts = {};
  got.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  rewardCard({
    ico: 'i-chest',
    title: '장비 획득',
    sub: best ? `최고 등급 · ${RARITY[best.rarity].name}` : '',
    rows: Object.entries(counts).map(([id, n]) => ({
      ico: GEAR_BY_ID[id].slot === 'weapon' ? 'i-sword' : GEAR_BY_ID[id].slot === 'armor' ? 'i-helm' : 'i-clover',
      name: GEAR_BY_ID[id].name, amt: `×${n}`,
    })),
    button: '확인',
  });
  renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
}

function drawSkill(times) {
  const cost = SK_DRAW_COST[times === 10 ? 10 : 1];
  if (!spendShards(cost)) { toast('별 조각이 부족해요'); return; }
  const got = [];
  for (let i = 0; i < times; i++) { const id = randomSkill(); addSkill(id); got.push(id); }
  sfx.reward();
  const counts = {};
  got.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  rewardCard({
    ico: 'i-shard',
    title: '스킬 획득',
    rows: Object.entries(counts).map(([id, n]) => ({ ico: SKILL_BY_ID[id].ico, name: SKILL_BY_ID[id].name, amt: `×${n}` })),
    button: '확인',
  });
  renderEquip(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
}

/* =========================================================
   원정
   ========================================================= */
export function renderExpedition(root, hud, backdrop) {
  applyScene(backdrop, SKIN_BY_ID[state.skins.current] || SKINS[0]);
  root.classList.remove('fixed');
  hud.innerHTML = hudSimple();
  root.innerHTML = '';
  const page = h('div', { class: 'page exp-page' });

  /* 시안 배너 + 우측 재화 필 */
  const topRow = h('div', { class: 'exp-top' });
  const banner = h('div', { class: 'exp-banner' });
  banner.innerHTML = `
    <img src="${EXP_UI.banner}" alt="" draggable="false">
    <span class="eb-title">원정</span>
    <span class="eb-sub">엘도니아 대륙 탐사</span>
    <span class="eb-timer" id="expTimer"></span>`;
  const pills = h('div', { class: 'exp-pills' });
  const itemTotal = ITEMS.reduce((a, it) => a + itemCount(it.id), 0);
  pills.innerHTML = `
    <span class="exp-pill"><img src="${EXP_UI.icoCoin}" alt="" draggable="false"><b>${nf(state.gold)}</b></span>
    <span class="exp-pill"><img src="${EXP_UI.icoDice}" alt="" draggable="false"><b>${state.stats.rolls}</b></span>
    <span class="exp-pill"><img src="${EXP_UI.icoChest}" alt="" draggable="false"><b>${itemTotal}</b></span>`;
  topRow.append(banner, pills);
  page.append(topRow);

  /* 원정 진행 바 (러너 + 상자) */
  const active = state.expedition.active;
  const now = Date.now();
  const track = h('div', { class: 'exp-track' });
  track.innerHTML = `
    <div class="track"><i id="expFill"></i></div>
    <img class="runner" id="expRunner" src="${charImg(state.char)}" alt="" draggable="false">
    <img class="chest" src="${EXP_UI.chest}" alt="" draggable="false">`;
  page.append(track);

  if (active) {
    const left = Math.max(0, active.end - now);
    const box = h('div', { class: 'exp-running' });
    const total = active.end - active.start;
    const pct = clamp(((total - left) / total) * 100, 0, 100);
    box.innerHTML = `<div class="rr-head">${REGIONS.find((r) => r.id === active.region)?.name || '원정'} 진행 중</div>
      <div class="time" id="expTime">${left > 0 ? fmtTime(left) : '완료!'}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="rr-sub">${left > 0 ? '시간이 지나면 보상을 받을 수 있어요' : '아래 버튼으로 보상을 수령하세요'}</div>`;
    const claim = h('button', { class: 'btn primary block', style: 'margin-top:8px', text: left > 0 ? '아직 돌아오지 않았어요' : '원정 보상 받기' });
    claim.disabled = left > 0;
    claim.addEventListener('click', claimExpedition);
    box.append(claim);
    page.append(box);
    if (left > 0) {
      const t = setInterval(() => {
        if (!document.body.contains(box)) { clearInterval(t); return; }
        const l2 = Math.max(0, active.end - Date.now());
        box.querySelector('.time').textContent = l2 > 0 ? fmtTime(l2) : '완료!';
        box.querySelector('.bar i').style.width = `${clamp(((total - l2) / total) * 100, 0, 100)}%`;
        const p2 = clamp(((total - l2) / total) * 100, 0, 100);
        track.querySelector('#expFill').style.width = `${p2}%`;
        track.style.setProperty('--run', String(p2 / 100));
        if (l2 <= 0) { claim.disabled = false; claim.textContent = '원정 보상 받기'; clearInterval(t); }
      }, 500);
    }
  } else {
    page.append(h('div', { class: 'exp-idle-tip', html: '아래 지역을 골라 원정대를 보내세요 · 길수록 보상이 커져요' }));
  }
  const fillPct = active
    ? clamp(((active.end - active.start - Math.max(0, active.end - now)) / (active.end - active.start)) * 100, 0, 100)
    : 0;
  track.querySelector('#expFill').style.width = `${fillPct}%`;
  track.style.setProperty('--run', String(fillPct / 100));

  /* 스킬 메달 (원정 자동 발동) */
  const medalRow = h('div', { class: 'exp-medals' });
  const slotIds = state.skills.slots.filter(Boolean).slice(0, 4);
  const medalImgs = ['', '', '', ''];
  medalImgs.forEach((_, i) => {
    const sk = slotIds[i] ? SKILL_BY_ID[slotIds[i]] : null;
    const m = h('div', { class: `exp-medal ${sk ? '' : 'empty'}` });
    m.innerHTML = `<img src="${sk && SKILL_ART[sk.id] ? SKILL_ART[sk.id] : EXP_UI.medals[i]}" alt="" draggable="false">
      <span class="mnm">${sk ? sk.name.slice(0, 4) : '준비'}</span>
      ${sk ? `<span class="mlv">Lv.${state.skills.owned[sk.id] || 1}</span>` : ''}`;
    medalRow.append(m);
  });
  page.append(medalRow);

  const grid = h('div', { class: 'region-grid' });
  REGIONS.forEach((r) => {
    const locked = state.stageMax < r.unlock;
    const card = h('div', { class: `region-card ${locked ? 'locked' : ''}` });
    card.innerHTML = `<div class="thumb scene-${r.theme}">${sceneMarkup(r.theme, r.theme === 'fire' ? 'ember' : r.theme === 'ice' ? 'snow' : 'leaf')}</div>
      <div class="veil"></div>
      <div class="inner">
        <div class="nm"><em>${r.emoji}</em>${r.name}</div>
        <div class="focus">${r.focus}</div>
        <div class="state">${locked ? `${r.unlock}스테이지 개방` : r.key && !hasKey(r.key) ? '🧭 분기 열쇠를 얻을 수 있어요' : '출발 가능'}</div>
      </div>`;
    const go = h('button', { class: 'btn xs primary go', text: '출발' });
    go.disabled = locked || !!state.expedition.active;
    go.addEventListener('click', () => chooseDuration(r));
    card.append(go);
    grid.append(card);
  });
  page.append(grid);

  if (hasKey('compass')) {
    const keyBox = h('div', { class: 'panel' });
    keyBox.innerHTML = `<div class="panel-head">${icon('i-compass')}<span>분기 열쇠</span></div>
      <div class="panel-body"><div class="row between"><span>정령의 나침반</span><span class="tag mint">보유</span></div>
      <div class="sub" style="margin-top:4px">11스테이지 어둠의 던전 진입이 열렸습니다.</div></div>`;
    page.append(keyBox);
  }
  page.append(h('div', { class: 'rate-box', html: '원정은 짧게는 15초부터 길게는 10분까지 보낼 수 있고, 길수록 보상이 커집니다.<br>붉은 협곡 원정은 <b>정령의 나침반</b>을 가져옵니다(1회).' }));
  root.append(page);
  wireHud();
  refreshNav('expedition');
}

const fmtTime = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

function chooseDuration(region) {
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:7px' });
  DURATIONS.forEach((d) => {
    const row = h('div', { class: 'shop-row' });
    const gold = Math.round(region.rewards.gold * d.mult);
    const shards = Math.round(region.rewards.shards * d.mult);
    row.innerHTML = `${icon('i-compass')}<div class="meta"><div class="nm">${d.label} · ${d.sec >= 60 ? `${Math.round(d.sec / 60)}분` : `${d.sec}초`}</div>
      <div class="ds">${nf(gold)} 골드 · ${shards} 별 조각 · ${ITEM_BY_ID(region.rewards.item).name} 1개</div></div>`;
    const b = h('button', { class: 'btn xs primary', text: '출발' });
    b.addEventListener('click', () => startExpedition(region, d));
    row.append(b);
    body.append(row);
  });
  openModal({ title: `${region.emoji} ${region.name} 원정`, sub: '보낼 시간을 고르세요', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

const ITEM_BY_ID = (id) => ({ name: id === 'potion' ? '생명의 물약' : id === 'fury' ? '광폭 물약' : id === 'dice_pick' ? '주사위 지정권' : id === 'purify' ? '정화의 물약' : '부활의 깃털' });

function startExpedition(region, d) {
  const now = Date.now();
  state.expedition.active = { region: region.id, start: now, end: now + d.sec * 1000, mult: d.mult };
  persist();
  sfx.tap();
  document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
  toast(`${region.name} 원정을 시작했어요 · ${d.sec >= 60 ? `${Math.round(d.sec / 60)}분` : `${d.sec}초`}`);
  renderExpedition(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
}

async function claimExpedition() {
  const a = state.expedition.active;
  if (!a) return;
  if (Date.now() < a.end) { toast('아직 원정 중이에요'); return; }
  const region = REGIONS.find((r) => r.id === a.region);
  const gold = Math.round(region.rewards.gold * a.mult);
  const shards = Math.round(region.rewards.shards * a.mult);
  addGold(gold); addShards(shards); grantItem(region.rewards.item, 1);
  let keyMsg = null;
  if (region.key && !hasKey(region.key)) {
    grantKey(region.key);
    keyMsg = KEYS[region.key].name;
  }
  state.expedition.active = null;
  state.expedition.done++;
  persist();
  sfx.win();
  await rewardCard({
    ico: 'i-compass',
    title: `${region.name} 원정 완료`,
    sub: `${a.mult >= 9 ? '긴' : a.mult >= 3 ? '보통' : '짧은'} 원정 보상`,
    rows: [
      { ico: 'i-pawcoin', name: '골드', amt: `+${nf(gold)}` },
      { ico: 'i-shard', name: '별 조각', amt: `+${shards}` },
      { ico: (ITEMS.find((i) => i.id === region.rewards.item) || {}).ico || 'i-chest', name: ITEM_BY_ID(region.rewards.item).name, amt: '+1' },
      ...(keyMsg ? [{ ico: 'i-compass', name: keyMsg, amt: '획득!' }] : []),
    ],
    button: '확인',
  });
  renderExpedition(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
}

/* =========================================================
   아레나
   ========================================================= */
export function renderArena(root, hud, backdrop) {
  applyScene(backdrop, SKIN_BY_ID[state.skins.current] || SKINS[0]);
  root.classList.remove('fixed');
  hud.innerHTML = hudSimple();
  root.innerHTML = '';
  const page = h('div', { class: 'page' });
  page.append(pageHead('i-arena', '아레나', '비동기 1:1 · 1:1:1 PVP · 2단계에서 오픈 예정'));

  const hero = h('div', { class: 'rank-hero' });
  hero.innerHTML = `<div class="emblem">${icon('i-arena')}</div>
    <h3>브론즈 3</h3>
    <p>아직 순위가 없어요 · 2단계에서 첫 대전이 열립니다</p>
    <div class="row" style="justify-content:center;gap:6px;margin-top:8px">
      <span class="tag violet">전투력 ${nf(playerStats().atk * 3 + playerStats().hp)}</span>
      <span class="tag sky">1:1 · 1:1:1</span>
    </div>`;
  page.append(hero);

  const ladder = h('div', { class: 'panel' });
  ladder.innerHTML = `<div class="panel-head">${icon('i-crown')}<span>랭크 단계</span></div>`;
  const lb = h('div', { class: 'panel-body', style: 'display:flex;flex-direction:column;gap:5px' });
  RANKS.forEach((r, i) => {
    const row = h('div', { class: `rank-row ${r.key === 'grandmaster' ? 'top' : i > 5 ? 'dim' : ''}` });
    row.innerHTML = `${icon(r.ico)}<span class="dotcol" style="background:${r.color}"></span><span class="rname">${r.name}</span>
      <span class="req">${r.key.startsWith('master') || r.key === 'grandmaster' ? '주간 정산' : '실시간 반영'}</span>`;
    lb.append(row);
  });
  ladder.append(lb);
  page.append(ladder);

  const info = h('div', { class: 'panel' });
  info.innerHTML = `<div class="panel-head">${icon('i-mail')}<span>아레나 준비 상황</span></div>
    <div class="panel-body">
      <div class="row between"><span>비동기 대전 매칭</span><span class="tag">2단계</span></div>
      <div class="row between" style="margin-top:5px"><span>1:1:1 삼파전</span><span class="tag">2단계</span></div>
      <div class="row between" style="margin-top:5px"><span>명예의 전당 (주간)</span><span class="tag">2단계</span></div>
      <div class="sub" style="margin-top:7px">1단계에서는 전투력·덱이 저장되고, 2단계에서 서버에 덱을 올려 ±15% 전투력 상대와 바로 붙는 비동기 대전이 열립니다.</div>
    </div>`;
  page.append(info);
  root.append(page);
  wireHud();
  refreshNav('arena');
}

/* =========================================================
   도감
   ========================================================= */
export function renderCodex(root, hud, backdrop) {
  applyScene(backdrop, SKIN_BY_ID[state.skins.current] || SKINS[0]);
  root.classList.remove('fixed');
  hud.innerHTML = hudSimple();
  root.innerHTML = '';
  const page = h('div', { class: 'page' });
  page.append(pageHead('i-book', '도감', `신수 ${CHARS.length} · 장비 ${GEAR.length} · 스킬 ${SKILLS.length}종 수집`));

  const n = codexCount();
  const prog = h('div', { class: 'codex-progress' });
  prog.innerHTML = `<div class="row between"><b style="color:#5b3a17">수집률 ${n} / ${CODEX_MAX}</b><span class="tag gold">${Math.round((n / CODEX_MAX) * 100)}%</span></div>
    <div class="bar"><i style="width:${(n / CODEX_MAX) * 100}%"></i></div>
    <div class="codex-tierlist">${CODEX_TIERS.map((t) => `<span class="t ${n >= t.n ? 'on' : ''}">${t.n} ${t.txt}</span>`).join('')}</div>`;
  page.append(prog);

  const secChar = h('div', { class: 'panel' });
  secChar.innerHTML = `<div class="panel-head">${icon('i-pawcoin')}<span>신수 도감</span><span class="tag gold" style="margin-left:auto">${CHARS.filter((c) => charOwned(c.id)).length}/${CHARS.length}</span></div>`;
  const g1 = h('div', { class: 'panel-body' });
  const grid1 = h('div', { class: 'codex-grid' });
  CHARS.forEach((c) => {
    const owned = charOwned(c.id);
    const cell = h('div', { class: `codex-cell ${owned ? '' : 'locked'} ${c.tier}` });
    cell.innerHTML = `<img src="${charImg(c.id)}" alt=""><div class="nm">${owned ? c.name : '???'}</div><div class="cnt">${owned ? `Lv.${charLevel(c.id)}` : `${CHAR_TIER[c.tier].label}`}</div>`;
    cell.addEventListener('click', () => {
      openModal({
        title: owned ? c.name : '???',
        sub: CHAR_TIER[c.tier].label,
        body: `<div style="text-align:center"><img src="${charImg(c.id)}" alt="" style="width:150px;height:150px;object-fit:contain;filter:${owned ? 'drop-shadow(0 8px 14px rgba(0,0,0,.3))' : 'grayscale(1) brightness(.6)'}"></div>
          <div class="stat-box" style="margin-top:8px"><div class="row2"><span>패시브</span><span>${owned ? c.passive : '미보유'}</span></div>
          <div class="row2"><span>효과</span><span>${owned ? c.desc : '뽑기로 만날 수 있어요'}</span></div>
          <div class="row2"><span>현재 배율</span><span>${owned ? `×${charMul(c.id, charLevel(c.id))}` : '-'}</span></div></div>`,
        actions: [{ label: '닫기', kind: 'ghost' }],
      });
    });
    grid1.append(cell);
  });
  g1.append(grid1);
  secChar.append(g1);
  page.append(secChar);

  const secGear = h('div', { class: 'panel' });
  secGear.innerHTML = `<div class="panel-head">${icon('i-sword')}<span>장비 도감</span><span class="tag" style="margin-left:auto">${GEAR.filter((g) => gearHas(g.id)).length}/${GEAR.length}</span></div>`;
  const grid2 = h('div', { class: 'codex-grid' });
  GEAR.forEach((g) => {
    const owned = gearHas(g.id);
    const cell = h('div', { class: `codex-cell ${owned ? '' : 'locked'}` });
    cell.innerHTML = `${icon(g.slot === 'weapon' ? 'i-sword' : g.slot === 'armor' ? 'i-helm' : 'i-clover')}<div class="nm">${owned ? g.name : '???'}</div><div class="cnt">${owned ? `+${gearLv(g.id)}` : RARITY[g.rarity].name}</div>`;
    grid2.append(cell);
  });
  const bodyG = h('div', { class: 'panel-body' });
  bodyG.append(grid2);
  secGear.append(bodyG);
  page.append(secGear);

  const secSkill = h('div', { class: 'panel' });
  secSkill.innerHTML = `<div class="panel-head">${icon('i-shard')}<span>스킬 도감</span><span class="tag" style="margin-left:auto">${SKILLS.filter((s) => skillHas(s.id)).length}/${SKILLS.length}</span></div>`;
  const grid3 = h('div', { class: 'codex-grid' });
  SKILLS.forEach((s) => {
    const owned = skillHas(s.id);
    const cell = h('div', { class: `codex-cell ${owned ? '' : 'locked'}` });
    cell.innerHTML = `${icon(s.ico)}<div class="nm">${owned ? s.name : '???'}</div><div class="cnt">${owned ? `Lv.${state.skills.owned[s.id]}` : RARITY[s.rarity].name}</div>`;
    grid3.append(cell);
  });
  const bodyS = h('div', { class: 'panel-body' });
  bodyS.append(grid3);
  secSkill.append(bodyS);
  page.append(secSkill);

  page.append(h('div', { class: 'rate-box', html: '도감을 채울수록 영구 보너스가 열립니다(공격력·체력·별 조각).<br>2단계에서 장비 309종 · 스킬 120종으로 확장됩니다.' }));
  root.append(page);
  wireHud();
  refreshNav('codex');
}

function refreshNav(key) {
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === key));
}

function wireHud() {
  const b = document.getElementById('settingBtn');
  if (b) b.addEventListener('click', () => openSettings());
}
