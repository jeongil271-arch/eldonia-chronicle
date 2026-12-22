/* =========================================================
   마이룸 — 쿼터뷰 영웅의 전당 (시안 베이스) + 서버 유일 장식 10종 + 친구 쪽지/방명록
   시안: downloads/myroom_opt1_isometric.png → assets/ui/myroom_hall.webp (방 영역 크롭)
   슬롯 배치: 진열장 2 · 중앙 단상 1 · 갑옷/트로피 2 · 벽면 1 · 바닥 1
   ========================================================= */
import { h, icon, nf, pick } from '../core/util.js?v=20261222_11';
import { sfx } from '../core/audio.js?v=20261222_11';
import { state, persist, addGold } from '../core/state.js?v=20261222_11';
import { CHARS, charImg, CHAR_BY_ID } from '../data/chars.js?v=20261222_11';
import { GEAR2_BY_ID, gear2Art, gear2RarityClass, gear2RarityLabel } from '../data/gear2.js?v=20261222_11';
import { CLASSES, SKILLS2 } from '../data/skills2.js?v=20261222_11';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261222_11';
import { toast, openModal, confirmModal, rewardCard } from '../core/ui.js?v=20261222_11';
import { applyScene } from './board.js?v=20261222_11';
import { openSettings } from './lobby.js?v=20261222_11';
import { g2, g2lv } from '../core/progress.js?v=20261222_11';
import { api, hashSeed, mulberry, weekKey } from '../net/api.js?v=20261222_11';
import { RARITY2 } from '../data/gear2.js?v=20261222_11';

/* ---------- 서버 유일 장식 10종 ---------- */
export const UNIQUE_DECOR = [
  { id: 'crown', name: '황금 왕관 조각', emoji: '👑', slot: 'stand2', cond: '아레나 마스터 달성', color: '#ffd166' },
  { id: 'blade', name: '창세의 빛검', emoji: '⚔️', slot: 'case1', cond: '초월 장비 획득', color: '#7ef2ff' },
  { id: 'orb', name: '성운의 구슬', emoji: '🔮', slot: 'case2', cond: '3부 51스테이지', color: '#b48cff' },
  { id: 'banner', name: '용의 깃발', emoji: '🚩', slot: 'wall1', cond: '마왕 격파', color: '#ff7a5c' },
  { id: 'throne', name: '심판관의 의자', emoji: '🪑', slot: 'floor1', cond: '빛의 심판관 격파', color: '#fff3b0' },
  { id: 'armor', name: '불멸의 성갑', emoji: '🛡️', slot: 'stand1', cond: '초월 달성', color: '#ffe27a' },
  { id: 'lamp', name: '별빛 등불', emoji: '🏮', slot: 'wall1', cond: '원정 20회', color: '#9be7ff' },
  { id: 'rug', name: '핏빛 융단', emoji: '🧶', slot: 'floor1', cond: '마족 백작 격파', color: '#c07bff' },
  { id: 'clock', name: '멈춘 시계', emoji: '⏳', slot: 'case2', cond: '시간의 감시자 격파', color: '#8fb7ff' },
  { id: 'feather', name: '창세의 깃털', emoji: '🪶', slot: 'stand2', cond: '창세의 대천사 격파', color: '#fff3b0' },
];

const SLOT_DEF = [
  { key: 'center', label: '중앙 단상', type: 'char', x: 44, y: 60, w: 30 },
  { key: 'case1', label: '유리 진열장', type: 'gear', x: 20.6, y: 25, w: 13 },
  { key: 'case2', label: '작은 진열장', type: 'gear', x: 34, y: 26, w: 11 },
  { key: 'stand1', label: '갑옷 거치대', type: 'decor', x: 62, y: 28.6, w: 13 },
  { key: 'stand2', label: '트로피 단', type: 'decor', x: 78, y: 32.6, w: 15 },
  { key: 'wall1', label: '벽면 액자', type: 'decor', x: 56, y: 7, w: 14 },
  { key: 'floor1', label: '바닥 러그', type: 'decor', x: 80, y: 73, w: 14 },
];

const room = () => state.room;

/* 장식 점유자 — 서버에 하나뿐. 내가 조건을 채우면 내가 보유자 */
export function decorOwners() {
  const rnd = mulberry(hashSeed(`decor:${weekKey()}`));
  const rivalNames = ['은빛여우', '성운여행자', '용의숨결', '달빛검객', '붉은서약'];
  return UNIQUE_DECOR.map((d, i) => {
    const mine = state.room.decor.includes(d.id);
    const owner = mine ? state.playerName : rivalNames[(i + Math.floor(rnd() * 3)) % rivalNames.length];
    return { ...d, mine, owner };
  });
}

function checkDecorUnlocks() {
  const st = state;
  const unlocked = [];
  const add = (id, cond) => { if (cond && !st.room.decor.includes(id)) { st.room.decor.push(id); unlocked.push(id); } };
  add('crown', st.arena.rating >= 3900);
  add('blade', Object.keys(st.gear.owned).some((id) => GEAR2_BY_ID[id]?.rarity === 'transcend'));
  add('orb', st.stageMax > 50);
  add('banner', st.cleared.includes(50));
  add('throne', st.cleared.includes(56));
  add('armor', ['swordSaint', 'starSage', 'eternalKnight'].includes(st.cls));
  add('lamp', (st.expedition.done || 0) >= 20);
  add('rug', st.cleared.includes(38));
  add('clock', st.cleared.includes(62));
  add('feather', st.cleared.includes(68));
  if (unlocked.length) persist();
  return unlocked;
}

/* ---------- 슬롯에 놓인 것 ---------- */
function slotContent(key) {
  const v = room().slots[key];
  if (!v) return null;
  if (v.t === 'char') {
    const c = CHAR_BY_ID[v.id];
    return c ? { kind: 'char', img: charImg(v.id), name: c.name, sub: `Lv.${state.ownedChars[v.id] || 1}` } : null;
  }
  if (v.t === 'gear') {
    const g = GEAR2_BY_ID[v.id];
    return g ? { kind: 'gear', img: gear2Art(g), name: g.name, sub: `+${v.lv}`, rarity: g.rarity, unique: g.unique } : null;
  }
  if (v.t === 'decor') {
    const d = UNIQUE_DECOR.find((x) => x.id === v.id);
    return d ? { kind: 'decor', emoji: d.emoji, name: d.name, sub: '서버 유일', color: d.color } : null;
  }
  return null;
}

function hudBar() {
  return `<div class="hud-row">
    <div class="res-pill"><span class="ico">${icon('i-pawcoin')}</span><span>${nf(state.gold)}</span></div>
    <div class="res-pill"><span class="ico">${icon('i-shard')}</span><span>${nf(state.shards)}</span></div>
    <div class="hud-spacer"></div>
    <button class="icon-btn" id="settingBtn">${icon('i-gear')}</button>
  </div>`;
}

export function renderRoom2(root, hud, backdrop) {
  backdrop.innerHTML = '';
  root.classList.remove('fixed');
  hud.innerHTML = hudBar();
  root.innerHTML = '';
  const page = h('div', { class: 'page room2-page' });

  const news = checkDecorUnlocks();
  if (news.length) setTimeout(() => toast(`서버 유일 장식 <b>${news.length}종</b>을 손에 넣었어요!`), 500);

  /* 상단 타이틀 */
  const top = h('div', { class: 'room2-top' });
  const cls = CLASSES[state.cls];
  top.innerHTML = `
    <div class="r2-profile">
      <img class="avatar" src="${charImg(state.char)}" alt="" draggable="false">
      <div class="pm">
        <div class="nm">${state.playerName}</div>
        <div class="sub">Lv.${state.adventure.lv} · ${cls.name}</div>
      </div>
    </div>
    <div class="r2-title"><b>MY ROOM</b><span>영웅의 전당</span></div>
    <div class="r2-like">
      <button class="like-btn" id="likeBtn">${icon('i-heart')}<b>${nf(room().likes)}</b></button>
      <span class="sub">좋아요</span>
    </div>`;
  page.append(top);

  /* 쿼터뷰 방 */
  const stageEl = h('div', { class: 'room-stage' });
  stageEl.innerHTML = `<img class="hall" src="assets/ui/myroom_hall.webp" alt="영웅의 전당" draggable="false">`;
  SLOT_DEF.forEach((s) => {
    const c = slotContent(s.key);
    const el = h('button', { class: `room-slot ${c ? 'filled' : 'empty'} t-${s.type}`, style: `left:${s.x}%;top:${s.y}%;width:${s.w}%` });
    if (c) {
      el.innerHTML = c.kind === 'char'
        ? `<img class="slot-char" src="${c.img}" alt="" draggable="false"><span class="slot-tag">${c.name}</span>`
        : c.kind === 'gear'
          ? `<span class="slot-case ${c.unique ? 'r-unique' : ''}"><img src="${c.img}" alt="" draggable="false"></span><span class="slot-tag">${c.unique ? '✦ 유일 · ' : ''}${c.sub}</span>`
          : `<span class="slot-decor" style="--c:${c.color}">${c.emoji}</span><span class="slot-tag">${c.name}</span>`;
    } else {
      el.innerHTML = `<span class="plus-ico">+</span><span class="slot-lb">${s.label}</span>`;
    }
    el.addEventListener('click', () => (c ? openSlotMenu(s.key) : openSlotPicker(s.key)));
    stageEl.append(el);
  });
  /* 시안의 TAP TO INTERACT 자리 — 방명록 바로가기 */
  const tap = h('button', { class: 'room-tap', html: `${icon('i-mail')}<span>방명록 ${room().guestbook.length} · TAP</span>` });
  tap.addEventListener('click', () => openGuestbook());
  stageEl.append(tap);
  const corner = h('div', { class: 'room-corner', html: `${icon('i-crown')}<span>LV.${state.adventure.lv} · 방문 ${room().visits}</span>` });
  stageEl.append(corner);
  page.append(stageEl);

  /* 하단 바 (시안 4버튼) */
  const bar = h('div', { class: 'room-bar' });
  const btns = [
    ['edit', 'i-anvil', '방 꾸미기', () => openSlotPicker(null)],
    ['store', 'i-chest', '보관함', () => openStorage()],
    ['book', 'i-mail', '방명록', () => openGuestbook()],
    ['friend', 'i-pawcoin', '친구 방문', () => openFriends()],
  ];
  btns.forEach(([k, ico, label, fn]) => {
    const b = h('button', { class: 'rb', dataset: { k } });
    b.innerHTML = `${icon(ico)}<span>${label}</span>`;
    b.addEventListener('click', () => { sfx.tap(); fn(); });
    bar.append(b);
  });
  page.append(bar);

  /* 서버 유일 장식 10종 */
  const deco = h('div', { class: 'panel' });
  const owners = decorOwners();
  deco.innerHTML = `<div class="panel-head">${icon('i-crown')}<span>서버 유일 장식</span>
    <span class="tag gold" style="margin-left:auto">${owners.filter((o) => o.mine).length}/10 보유</span></div>`;
  const db = h('div', { class: 'panel-body' });
  const grid = h('div', { class: 'decor-grid' });
  owners.forEach((d) => {
    const el = h('div', { class: `decor-card ${d.mine ? 'mine' : ''}` });
    el.innerHTML = `<span class="dc-emoji" style="--c:${d.color}">${d.emoji}</span>
      <span class="dc-nm">${d.name}</span>
      <span class="dc-owner">${d.mine ? '<b>내가 보유</b>' : `보유자 ${d.owner}`}</span>
      <span class="dc-cond">${d.cond}</span>`;
    if (d.mine) el.addEventListener('click', () => openDecorPlace(d));
    grid.append(el);
  });
  db.append(grid);
  deco.append(db);
  page.append(deco);

  page.append(h('div', { class: 'rate-box', html: '중앙 단상·진열장·갑옷 거치대·벽면 슬롯을 눌러 <b>캐릭터·장비·서버 유일 장식</b>을 직접 배치하세요.<br>방문자가 좋아요와 방명록을 남길 수 있고, 친구에게는 1:1 쪽지를 보낼 수 있습니다.' }));

  root.append(page);
  const sb = document.getElementById('settingBtn');
  if (sb) sb.addEventListener('click', () => openSettings());
  const lb = document.getElementById('likeBtn');
  if (lb) lb.addEventListener('click', () => likeRoom());

  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === 'lobby'));
}

function likeRoom() {
  const today = new Date().toISOString().slice(0, 10);
  if (room().likedToday === today) { toast('오늘은 이미 좋아요를 눌렀어요'); return; }
  room().likedToday = today;
  room().likes += 1;
  persist(); sfx.tap();
  toast('좋아요 <b>+1</b> · 내 방 인기도가 올라갔어요');
  renderRoom2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
}

/* ---------- 슬롯 배치 ---------- */
function candidatesFor(type) {
  const out = [];
  if (type === 'char') {
    Object.keys(state.ownedChars).forEach((id) => {
      const c = CHAR_BY_ID[id];
      if (c) out.push({ t: 'char', id, label: c.name, sub: `Lv.${state.ownedChars[id]}`, img: charImg(id) });
    });
  } else if (type === 'gear') {
    Object.keys(state.gear.owned).filter((id) => GEAR2_BY_ID[id]).forEach((id) => {
      const g = GEAR2_BY_ID[id];
      out.push({
        t: 'gear', id, lv: g2lv(id), label: g.name, sub: `+${g2lv(id)} · ${gear2RarityLabel(g)}`,
        img: gear2Art(g), cls: gear2RarityClass(g), unique: g.unique,
        order: g.order,
      });
    });
    out.sort((a, b) => b.order - a.order);
  } else {
    room().decor.forEach((id) => {
      const d = UNIQUE_DECOR.find((x) => x.id === id);
      if (d) out.push({ t: 'decor', id, label: d.name, sub: d.cond, emoji: d.emoji, color: d.color });
    });
  }
  return out;
}

function openSlotPicker(slotKey) {
  const slots = slotKey ? SLOT_DEF.filter((s) => s.key === slotKey) : SLOT_DEF;
  const body = h('div');
  body.innerHTML = `<div class="sub" style="margin-bottom:6px">배치할 슬롯을 고르면 보유 목록이 나옵니다.</div>`;
  const list = h('div', { class: 'slot-picker' });
  slots.forEach((s) => {
    const c = slotContent(s.key);
    const row = h('button', { class: 'sp-row' });
    row.innerHTML = `<span class="sp-lb">${s.label}</span><span class="sp-cur">${c ? c.name : '비어 있음'}</span><span class="sp-go">›</span>`;
    row.addEventListener('click', () => { modal.close(); openSlotList(s); });
    list.append(row);
  });
  body.append(list);
  const modal = openModal({ title: '방 꾸미기', sub: '슬롯을 골라 전시물을 배치하세요', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function openSlotList(slot) {
  const cands = candidatesFor(slot.type);
  const body = h('div');
  if (!cands.length) {
    body.innerHTML = `<div class="eq2-empty">${slot.type === 'decor' ? '아직 서버 유일 장식을 보유하지 않았어요.<br>조건을 달성하면 자동으로 획득합니다.' : '전시할 수 있는 항목이 없습니다.'}</div>`;
    openModal({ title: `${slot.label} 배치`, body, actions: [{ label: '닫기', kind: 'ghost' }] });
    return;
  }
  const grid = h('div', { class: 'sp-grid' });
  const cur = room().slots[slot.key];
  cands.forEach((c) => {
    const on = cur && cur.id === c.id;
    const el = h('button', { class: `sp-cell ${on ? 'on' : ''} ${c.t === 'gear' ? c.cls : ''}` });
    el.innerHTML = c.t === 'decor'
      ? `<span class="sp-emoji" style="--c:${c.color}">${c.emoji}</span><span class="nm">${c.label}</span><span class="sub">${c.sub}</span>`
      : `<img src="${c.img}" alt="" draggable="false"><span class="nm">${c.label}</span><span class="sub">${c.sub}</span>`;
    el.addEventListener('click', () => {
      room().slots[slot.key] = { t: c.t, id: c.id, lv: c.lv || 0 };
      persist(); sfx.tap();
      toast(`${slot.label}에 <b>${c.label}</b> 배치`);
      modal.close();
      renderRoom2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
    });
    grid.append(el);
  });
  body.append(grid);
  const modal = openModal({ title: `${slot.label} 배치`, sub: '전시할 항목을 고르세요', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function openSlotMenu(slotKey) {
  const c = slotContent(slotKey);
  const slot = SLOT_DEF.find((s) => s.key === slotKey);
  const body = h('div');
  body.innerHTML = `<div class="stat-box"><div class="row2"><span>슬롯</span><span>${slot.label}</span></div>
    <div class="row2"><span>전시물</span><span>${c?.name || '-'}</span></div>
    <div class="row2"><span>정보</span><span>${c?.sub || '-'}</span></div></div>`;
  openModal({
    title: '전시물 관리',
    body,
    actions: [
      { label: '교체', kind: 'ghost', onClick: () => openSlotList(slot) },
      {
        label: '내리기', kind: 'danger',
        onClick: () => {
          room().slots[slotKey] = null; persist();
          toast('전시물을 내렸어요');
          renderRoom2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
        },
      },
    ],
  });
}

function openDecorPlace(d) {
  const slot = SLOT_DEF.find((s) => s.type === 'decor') || SLOT_DEF[3];
  const body = h('div');
  body.innerHTML = `<div class="stat-box"><div class="row2"><span>장식</span><span>${d.emoji} ${d.name}</span></div>
    <div class="row2"><span>획득 조건</span><span>${d.cond}</span></div>
    <div class="row2"><span>서버 보유</span><span>나 (유일)</span></div></div>
    <div class="sub" style="margin-top:8px">아래 슬롯에 배치하면 방문자에게 전시됩니다.</div>`;
  const row = h('div', { class: 'slot-picker' });
  SLOT_DEF.filter((s) => s.type === 'decor').forEach((s) => {
    const b = h('button', { class: 'sp-row' });
    b.innerHTML = `<span class="sp-lb">${s.label}</span><span class="sp-go">›</span>`;
    b.addEventListener('click', () => {
      room().slots[s.key] = { t: 'decor', id: d.id };
      persist(); sfx.tap(); modal.close();
      toast(`${s.label}에 <b>${d.name}</b> 전시`);
      renderRoom2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
    });
    row.append(b);
  });
  body.append(row);
  const modal = openModal({ title: `${d.emoji} ${d.name}`, sub: '서버 유일 장식', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------- 보관함 ---------- */
function openStorage() {
  const body = h('div');
  body.innerHTML = `
    <div class="stat-box">
      <div class="row2"><span>보유 캐릭터</span><span>${Object.keys(state.ownedChars).length}종</span></div>
      <div class="row2"><span>보유 장비</span><span>${Object.keys(state.gear.owned).filter((id) => GEAR2_BY_ID[id]).length}종</span></div>
      <div class="row2"><span>서버 유일 장식</span><span>${room().decor.length}/10</span></div>
      <div class="row2"><span>방문자</span><span>${room().visits}명</span></div>
    </div>`;
  openModal({ title: '보관함', sub: '전시할 수 있는 항목 요약', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------- 방명록 ---------- */
export function openGuestbook(target = null) {
  const isMine = !target;
  const body = h('div');
  const list = isMine ? room().guestbook : (target.guestbook || []);
  const input = h('input', { class: 'gb-input', placeholder: '방명록을 남겨 주세요 (최대 60자)', maxlength: '60' });
  const send = h('button', { class: 'btn primary sm', text: '남기기' });
  send.addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) { toast('내용을 입력해 주세요'); return; }
    const entry = { id: `g-${Date.now()}`, name: state.playerName, text, at: Date.now() };
    if (isMine) { room().guestbook.unshift(entry); persist(); }
    else { (target.guestbook = target.guestbook || []).unshift({ ...entry, name: state.playerName }); }
    sfx.tap();
    toast('방명록을 남겼어요');
    modal.close();
    if (isMine) renderRoom2(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
  });
  const write = h('div', { class: 'gb-write' });
  write.append(input, send);
  body.append(write);
  const listEl = h('div', { class: 'gb-list' });
  if (!list.length) listEl.innerHTML = '<div class="eq2-empty">아직 방명록이 비어 있어요.<br>첫 글을 남겨 보세요.</div>';
  list.slice(0, 20).forEach((g) => {
    const el = h('div', { class: 'gb-item' });
    el.innerHTML = `<div class="gb-top"><b>${g.name}</b><span>${new Date(g.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</span></div>
      <div class="gb-txt">${g.text.replace(/</g, '&lt;')}</div>`;
    listEl.append(el);
  });
  body.append(listEl);
  const modal = openModal({ title: `방명록 ${isMine ? '(내 방)' : `(${target.name})`}`, sub: `${list.length}개의 글`, body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------- 친구 · 1:1 쪽지 ---------- */
export function openFriends() {
  const body = h('div');

  /* 친구 추가 */
  const addRow = h('div', { class: 'gb-write' });
  const input = h('input', { class: 'gb-input', placeholder: '친구 이름(모험가 닉네임)', maxlength: '16' });
  const add = h('button', { class: 'btn primary sm', text: '친구 추가' });
  add.addEventListener('click', () => {
    const name = input.value.trim();
    if (!name) { toast('이름을 입력해 주세요'); return; }
    if (room().friends.some((f) => f.name === name)) { toast('이미 친구입니다'); return; }
    room().friends.unshift({ name, at: Date.now(), likes: 0 });
    persist(); sfx.tap();
    toast(`<b>${name}</b> 님을 친구로 추가했어요`);
    modal.close(); openFriends();
  });
  addRow.append(input, add);
  body.append(addRow);

  /* 친구 목록 */
  const listEl = h('div', { class: 'friend-list' });
  const demo = ['은빛여우', '달빛검객', '성운여행자'];
  const friends = [...room().friends];
  if (!friends.length) demo.forEach((n) => friends.push({ name: n, demo: true }));
  friends.forEach((f) => {
    const el = h('div', { class: 'fr-row' });
    el.innerHTML = `<span class="fr-av">${icon('i-pawcoin')}</span>
      <div class="fr-meta"><b>${f.name}</b><span>${f.demo ? '추천 친구' : '친구'}</span></div>
      <button class="btn xs ghost" data-a="note">쪽지</button>
      <button class="btn xs ghost" data-a="room">방</button>`;
    el.querySelector('[data-a=note]').addEventListener('click', () => { modal.close(); openNote(f.name); });
    el.querySelector('[data-a=room]').addEventListener('click', () => { modal.close(); openRoomOf(f.name); });
    listEl.append(el);
  });
  body.append(listEl);

  /* 받은 쪽지 */
  const notes = room().notes;
  const noteBox = h('div', { class: 'note-box' });
  noteBox.innerHTML = `<div class="nb-head">${icon('i-mail')} 받은 쪽지 <span class="tag">${notes.filter((n) => !n.read).length} 미확인</span></div>`;
  const nl = h('div', {});
  if (!notes.length) nl.innerHTML = '<div class="eq2-empty">아직 받은 쪽지가 없어요.</div>';
  notes.slice(0, 10).forEach((n) => {
    const el = h('div', { class: `note-item ${n.read ? '' : 'unread'}` });
    el.innerHTML = `<div class="ni-top"><b>${n.from}</b><span>${new Date(n.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</span></div>
      <div class="ni-txt">${n.text.replace(/</g, '&lt;')}</div>`;
    el.addEventListener('click', () => { n.read = true; persist(); });
    nl.append(el);
  });
  noteBox.append(nl);
  body.append(noteBox);

  const modal = openModal({ title: '친구', sub: '1:1 쪽지 · 방 방문', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

let noteTarget = null;
export function openNote(name) {
  noteTarget = name;
  const body = h('div');
  const area = h('textarea', { class: 'note-input', maxlength: '120', placeholder: `${name} 님에게 보낼 쪽지 (최대 120자)` });
  const send = h('button', { class: 'btn primary block', style: 'margin-top:8px', text: '쪽지 보내기' });
  send.addEventListener('click', async () => {
    const text = area.value.trim();
    if (!text) { toast('내용을 입력해 주세요'); return; }
    room().notes.unshift({ id: `n-${Date.now()}`, to: name, from: `나 → ${name}`, text, at: Date.now(), read: true, outgoing: true });
    persist();
    await api().sendNote({ to: name, text });
    sfx.tap();
    toast(`<b>${name}</b> 님에게 쪽지를 보냈어요`);
    modal.close();
    /* 상대에게서 오는 답장 시뮬레이션 (3단계에서 서버 실시간) */
    setTimeout(() => {
      const replies = ['방 문 앞에서 기다릴게요!', '이번 주 아레나에서 봐요 ⚔️', '장식 자랑하러 갈게요 ㅎㅎ', '좋아요 눌렀어요 👍'];
      room().notes.unshift({ id: `n-${Date.now()}r`, to: state.playerName, from: name, text: pick(replies), at: Date.now(), read: false });
      persist();
      toast(`<b>${name}</b> 님의 답장이 도착했어요`);
    }, 1400);
  });
  body.append(area, send);
  const modal = openModal({ title: `${name} 님에게 쪽지`, sub: '가벼운 1:1 쪽지 — 방문 · 전투 · 장식 자랑', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------- 남의 방 구경 (마스터 방) ---------- */
export async function openRoomOf(name) {
  const info = await api().roomOf({ name, seed: weekKey() });
  const rnd = mulberry(hashSeed(`roomview:${name}:${weekKey()}`));
  const owners = decorOwners();
  const theirs = owners.filter((o) => !o.mine).slice(0, 3 + Math.floor(rnd() * 3));
  const chars = CHARS.filter((c) => ['crystaldragon', 'nebuladragon', 'goldenphoenix', 'thundettiger', 'thundertiger'].includes(c.id));
  const host = chars[Math.floor(rnd() * chars.length)] || CHARS[0];
  const body = h('div');
  body.innerHTML = `
    <div class="room-stage guest">
      <img class="hall" src="assets/ui/myroom_hall.webp" alt="" draggable="false">
      <div class="guest-char"><img src="${charImg(host.id)}" alt=""><span>${host.name}</span></div>
      <div class="guest-badge">${icon('i-crown')} ${info?.level || 10}레벨 방 · 좋아요 ${nf(info?.likes || 0)}</div>
    </div>
    <div class="stat-box" style="margin-top:8px">
      <div class="row2"><span>방 주인</span><span>${name}</span></div>
      <div class="row2"><span>전시 장식</span><span>${theirs.map((d) => d.emoji).join(' ') || '-'}</span></div>
      <div class="row2"><span>오늘 방문</span><span>${info?.guests || 0}명</span></div>
    </div>`;
  const guestBook = { name, guestbook: [] };
  openModal({
    title: `${name} 의 마이룸`,
    sub: '마스터 방 · 구경 전용',
    className: 'wide',
    body,
    actions: [
      { label: '방명록', kind: 'ghost', onClick: () => openGuestbook(guestBook) },
      { label: '쪽지 보내기', kind: 'primary', onClick: () => openNote(name) },
    ],
  });
}
