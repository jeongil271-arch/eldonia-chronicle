import { h, icon, sleep, ri, pick, clamp, nf, shuffle, popText } from '../core/util.js?v=20261224_4';
import { sfx } from '../core/audio.js?v=20261224_4';
import {
  state, persist, addGold, addShards, spendGold, spendShards, itemCount, grantItem,
  charOwned, charLevel, charCards, cardsNeeded, charCanUpgrade, upgradeChar, openChar, addCharCard,
  addCodexChar, stageCleared, skinOwned, ownSkin,
} from '../core/state.js?v=20261224_4';
import { CHARS, CHAR_BY_ID, charImg, charScale, CHAR_MAX_LV, CHAR_TIER, CHAR_CARD_NEED, CHAR_DRAW_COST, CHAR_RATE_LINE1, CHAR_RATE_LINE2, CHAR_RATE_LEGEND, rollCharId, FUSE_MATERIALS, FUSE_TARGETS, FUSE_SUCCESS_RATE, charMul, NEBULA_FORMS, setNebulaForm } from '../data/chars.js?v=20261224_4';
import { ZONES, STAGES, STAGE_BY_N, zoneOf, isBossStage, GIMMICK_INFO } from '../data/stages.js?v=20261224_4';
import { SKINS, SKIN_BY_ID } from '../data/skins.js?v=20261224_4';
import { ITEMS, ITEM_BY_ID } from '../data/items.js?v=20261224_4';
import { RANKS } from '../data/expedition.js?v=20261224_4';
import { toast, openModal, confirmModal, rewardCard, badge } from '../core/ui.js?v=20261224_4';
import { playerStats } from '../core/state.js?v=20261224_4';
import { sceneMarkup, ZONE_CARD, MEDAL, ART_SWORD, LOBBY_UI, UIA, charFace } from '../art.js?v=20261224_4';
import { applyScene, applySkin, openSkinPicker, openShop } from './board.js?v=20261224_4';
import { applyTestUnlock, isTestUnlocked } from '../core/unlock.js?v=20261224_4';

const ZONE_SCENE = { forest: 'forest', canyon: 'canyon', sky: 'sky', ice: 'ice', fire: 'fire' };
const RIBBON = {
  intro: ['#67a94a', '#3f7d2c'],
  earth: ['#c9853f', '#9a5a22'],
  wind: ['#4fa6c8', '#2f7396'],
  ice: ['#5b93c9', '#33628f'],
  fire: ['#c8543c', '#96301f'],
};

export function renderLobby(root, hud, backdrop) {
  /* 배경: 로비 시안의 클린 배경(캐릭터 제거본)을 항상 사용 — 시안 픽셀 그대로 */
  backdrop.className = 'backdrop plain';
  const dots = Array.from({ length: 12 }, (_, i) => {
    const left = (i * 37 + 11) % 100;
    const top = (i * 53 + 9) % 100;
    return `<i class="p" style="left:${left}%;top:${top}%;animation-delay:${(i % 7) * 0.9}s;animation-duration:${7 + (i % 5) * 2}s"></i>`;
  }).join('');
  backdrop.innerHTML = `<img class="bg-art" src="${LOBBY_UI.bg}" alt="" draggable="false">
    <div class="scene-particles p-leaf">${dots}</div>`;
  root.classList.remove('fixed');
  const stats = playerStats();
  const ch = CHAR_BY_ID[state.char] || CHAR_BY_ID.dumplingcat;
  const lv = charLevel(state.char) || 1;
  const tier = CHAR_TIER[ch.tier];

  /* ---------- 상단 재화 바 · 설정 (시안 절단) ---------- */
  hud.innerHTML = '';
  const top = h('div', { class: 'lob-top' });
  top.innerHTML = `
    <button class="lob-pill pill-gold" id="goldPill" aria-label="골드"><img class="pill-ico" src="${LOBBY_UI.icoGold}" alt="" draggable="false"><b class="pill-val">${nf(state.gold)}</b><i class="pill-plus" aria-hidden="true"></i></button>
    <button class="lob-pill pill-star" id="shardPill" aria-label="별 조각"><img class="pill-ico" src="${LOBBY_UI.icoStar}" alt="" draggable="false"><b class="pill-val">${nf(state.shards)}</b><i class="pill-plus" aria-hidden="true"></i></button>
    <span class="hud-spacer"></span>
    <button class="lob-gear" id="settingBtn" aria-label="설정"><img src="${LOBBY_UI.gear}" alt="" draggable="false"></button>
  `;
  const prof = h('div', { class: 'lob-profile' });
  prof.innerHTML = `
    <button class="prof-card" id="profCard" aria-label="신수 선택">
      <img class="prof-frame" src="${LOBBY_UI.profile}" alt="" draggable="false">
      <span class="prof-ava"><img src="${charFace(state.char)}" alt="" draggable="false"></span>
      <span class="prof-over">
        <span class="prof-name">${ch.name}<i class="lv">Lv.${lv}</i></span>
        <span class="prof-bar"><i style="width:${Math.min(100, ((charCards(state.char) || 0) / Math.max(1, cardsNeeded(state.char))) * 100)}%"></i></span>
        <span class="prof-pct">${charLevel(state.char) >= CHAR_MAX_LV ? '최대 레벨' : `카드 ${charCards(state.char)} / ${cardsNeeded(state.char)}`}</span>
      </span>
    </button>
    <div class="quick-row">
      <button class="quick" data-open="attend" aria-label="출석체크"><img src="${LOBBY_UI.attend}" alt="출석체크" draggable="false">${badge(attendReady() ? 1 : 0)}</button>
      <button class="quick" data-open="event" aria-label="이벤트"><img src="${LOBBY_UI.event}" alt="이벤트" draggable="false"></button>
      <button class="quick" data-open="mail" aria-label="우편함"><img src="${LOBBY_UI.mail}" alt="우편함" draggable="false">${badge(unreadMail())}</button>
      <button class="quick room-quick" data-open="room" aria-label="마이룸"><img src="${LOBBY_UI.room}" alt="마이룸" draggable="false"></button>
    </div>
  `;
  hud.append(top, prof);
  hud.querySelector('#settingBtn').addEventListener('click', openSettings);
  hud.querySelector('#profCard').addEventListener('click', () => openCharSelect(root, hud, backdrop));
  hud.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.open === 'attend') openAttendance();
    if (b.dataset.open === 'event') openEvent();
    if (b.dataset.open === 'mail') openMail();
    if (b.dataset.open === 'room') window.__navigate && window.__navigate('room');
  }));
  hud.querySelector('#goldPill').addEventListener('click', () => openShop());
  hud.querySelector('#shardPill').addEventListener('click', () => openGacha());

  /* ---------- 히어로 (시안 배경 위에 현재 신수만) ---------- */
  root.innerHTML = '';
  const lobby = h('div', { class: 'lobby' });
  const hero = h('div', { class: 'hero' });
  const heroCs = charScale(state.char);
  hero.innerHTML = `
    <div class="hero-glow"></div>
    <img class="hero-char${heroCs > 1 ? ' scaled' : ''}" style="--cs:${heroCs}" src="${charImg(state.char)}" alt="${ch.name}">
    <div class="np-wrap">
      <div class="np-plate">
        <div class="np-top">
          <img class="np-ico np-ico-paw" src="${LOBBY_UI.npPaw}" alt="" draggable="false">
          <b class="np-name">${ch.name}</b>
          <span class="np-stars">${Array.from({ length: 6 }, (_, i) => `<span class="st ${i < tier.stars ? '' : 'off'}">★</span>`).join('')}</span>
        </div>
        <div class="np-bot">
          <img class="np-ico np-ico-sword" src="${LOBBY_UI.npSword}" alt="" draggable="false">
          <b class="np-num np-atk">${nf(stats.atk)}</b>
          <img class="np-ico np-ico-shield" src="${LOBBY_UI.npShield}" alt="" draggable="false">
          <b class="np-num np-def">${nf(stats.hp)}</b>
        </div>
      </div>
    </div>
    <div class="action-rail">
      <button class="rail-btn" data-rail="gacha" aria-label="뽑기"><img src="${MEDAL.dice}" alt=""></button>
      <button class="rail-btn" data-rail="upgrade" aria-label="강화"><img src="${MEDAL.clover}" alt=""></button>
      <button class="rail-btn" data-rail="fuse" aria-label="합성"><img src="${MEDAL.crown}" alt=""></button>
    </div>
  `;
  lobby.append(hero);

  /* ---------- 구역 카드 (시안 절단 4장 + 5번화염 조립) ---------- */
  const zoneRow = h('div', { class: 'zone-row' });
  const RIBBON_CSS = ['#67a94a,#3f7d2c', '#7a52b8,#4a2b7d', '#3f7db8,#24507d', '#b8433f,#7d2422', '#c8643c,#7d3a22'];
  const CARD_LABEL = ['1. 햇살 숲길', '2. 어둠의 던전', '3. 별빛 탑', '4. 용의 계곡', '5. 작열 화산'];
  ZONES.filter((z) => z.part === 1).forEach((z, zi) => {
    const zonesStages = STAGES.filter((st) => st.n >= z.from && st.n <= z.to);
    const done = zonesStages.filter((st) => stageCleared(st.n)).length;
    const locked = state.stageMax < z.from;
    const card = h('button', { class: `zone-card ${locked ? 'locked' : ''}`, dataset: { zone: z.id } });
    const [c1, c2] = RIBBON_CSS[zi].split(',');
    /* 카드 그림에 박힌 제목 대신 실제 구역명을 리본으로 덮는다 (월드맵·스테이지 목록과 같은 이름) */
    const ribbonHTML = `<span class="z-ribbon" style="--rc1:${c1};--rc2:${c2}">${zi + 1}. ${z.name}</span>`;
    if (zi < 4) {
      card.innerHTML = `
        <img class="zc-art" src="${UIA}zone_card_${zi + 1}.webp" alt="" draggable="false">
        ${ribbonHTML}
        ${locked ? `<span class="lock-ico">${icon('i-lock')}</span><span class="locked-tip">${z.from}에서 개방</span>` : ''}
        <span class="z-prog">${icon('i-arena', 'z-ico')}${locked ? `${z.from}~${z.to}` : `${done}/${zonesStages.length}`}</span>`;
    } else {
      card.innerHTML = `
        <img class="zc-art flat" src="${LOBBY_UI.cardFire}" alt="" draggable="false">
        ${ribbonHTML}
        ${locked ? `<span class="lock-ico">${icon('i-lock')}</span><span class="locked-tip">${z.from}에서 개방</span>` : ''}
        <span class="z-prog">${icon('i-arena', 'z-ico')}${locked ? `${z.from}~${z.to}` : `${done}/${zonesStages.length}`}</span>`;
    }
    card.addEventListener('click', () => {
      if (locked) { toast(`${z.from}스테이지에 진입하면 열려요`); return; }
      openStageList(z, CARD_LABEL[zi] || `${zi + 1}. ${z.name}`);
    });
    zoneRow.append(card);
  });
  lobby.append(zoneRow);

  /* ---------- 모험 출발 (시안 버튼) ---------- */
  const cta = h('div', { class: 'cta-wrap' });
  const go = h('button', { class: 'cta-main', 'aria-label': '모험 출발' });
  go.innerHTML = `<img src="${LOBBY_UI.cta}" alt="모험 출발" draggable="false">`;
  go.addEventListener('click', () => startStage(state.stageMax));
  const skinBtn = h('button', { class: 'cta-side', 'aria-label': '보드 스킨' });
  skinBtn.innerHTML = icon('i-book');
  skinBtn.addEventListener('click', () => openSkinPicker());
  cta.append(go, skinBtn);
  lobby.append(cta);

  root.append(lobby);

  hero.querySelectorAll('[data-rail]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.rail;
      if (k === 'gacha') openGacha();
      if (k === 'upgrade') openUpgrade();
      if (k === 'fuse') openFuse();
    });
  });
  hero.querySelector('.hero-char').addEventListener('click', () => openCharSelect(root, hud, backdrop));

  window.__persist = persist;
  window.__setActiveNav ? window.__setActiveNav('lobby') : refreshActiveNav('lobby');
}

function attendReady() {
  const today = new Date().toDateString();
  return state.attendance.last !== today;
}
function unreadMail() {
  return state.mail.read.length ? 0 : 1;
}

function openStageList(z, label) {
  const body = h('div');
  const list = h('div', { style: 'display:flex;flex-direction:column;gap:6px' });
  STAGES.filter((s) => s.n >= z.from && s.n <= z.to).forEach((s) => {
    const cleared = stageCleared(s.n);
    const locked = s.n > state.stageMax;
    const row = h('button', { class: 'shop-row', style: locked ? 'opacity:.55' : '' });
    row.innerHTML = `
      <span style="font-family:var(--font-title);font-size:16px;color:#6a4318;width:26px;text-align:center">${s.n}</span>
      <div class="meta">
        <div class="nm">${s.name} ${s.boss ? '<span class="tag rose">BOSS</span>' : ''}</div>
        <div class="ds">${s.boss ? s.bossName + ' · ' : ''}권장 Lv.${s.recLevel} · ${GIMMICK_INFO[s.gimmick].name}</div>
      </div>
      <span class="tag ${cleared ? 'mint' : locked ? '' : 'gold'}">${cleared ? '클리어' : locked ? '잠김' : '도전'}</span>`;
    if (!locked) row.addEventListener('click', () => startStage(s.n));
    list.append(row);
  });
  body.append(list);
  openModal({ title: `${z.emoji} ${z.name}`, sub: z.note, body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function startStage(n) {
  if (n > state.stageMax) { toast('아직 열리지 않은 스테이지예요'); return; }
  sfx.tap();
  document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
  window.__startStage ? window.__startStage(n) : null;
}

function openCharSelect(root, hud, backdrop) {
  const body = h('div', { class: 'char-sections' });
  const TIER_SECTIONS = [
    { tier: 'normal', label: '일반 신수', desc: '뽑기 기본 풀 · 10종' },
    { tier: 'legend', label: '전설 신수', desc: '각 0.05% · 3종' },
    { tier: 'transcendent', label: '초월 신수', desc: '전설 3종 합성 · 3종' },
  ];
  const tiles = [];
  TIER_SECTIONS.forEach((sec) => {
    const list = CHARS.filter((c) => c.tier === sec.tier);
    if (!list.length) return;
    const ownCount = list.filter((c) => charOwned(c.id)).length;
    const head = h('div', { class: `char-sec ${sec.tier}` });
    head.innerHTML = `<b>${sec.label}</b><span>${sec.desc}</span><i>${ownCount}/${list.length}</i>`;
    const grid = h('div', { class: 'char-grid' });
    list.forEach((c) => {
      const owned = charOwned(c.id);
      const lv = charLevel(c.id);
      const tile = h('button', { class: `char-tile ${owned ? '' : 'locked'} ${state.char === c.id ? 'on' : ''}` });
      tile.innerHTML = `
        <img class="${owned ? '' : 'silhouette'}" src="${charImg(c.id)}" alt="">
        <div class="nm">${owned ? c.name : '???'}</div>
        <div class="lv">${owned ? `Lv.${lv}` : '미보유'}</div>`;
      tile.addEventListener('click', () => {
        if (!owned) { toast('아직 보유하지 않은 신수예요 · 뽑기로 만나보세요'); return; }
        state.char = c.id;
        persist();
        sfx.tap();
        document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
        renderLobby(root, hud, backdrop);
      });
      grid.append(tile);
      tiles.push(tile);
    });
    body.append(head, grid);
  });
  openModal({
    title: '신수 선택',
    sub: `보유 ${CHARS.filter((c) => charOwned(c.id)).length} / ${CHARS.length}종 · 미보유 신수는 실루엣으로 표시`,
    body,
    actions: [{ label: '뽑기 가기', kind: 'primary', onClick: () => openGacha() }, { label: '닫기', kind: 'ghost' }],
  });
}

/* ---------------- 캐릭터 뽑기 ---------------- */
export function openGacha() {
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:9px' });
  const preview = h('div', { class: 'gacha-grid' });
  const draw = async (times) => {
    const cost = CHAR_DRAW_COST[times === 10 ? 10 : 1];
    if (!spendShards(cost)) { toast('별 조각이 부족해요'); return; }
    preview.innerHTML = '';
    const results = [];
    for (let i = 0; i < times; i++) {
      const id = rollCharId();
      const isNew = !charOwned(id);
      openChar(id);
      addCodexChar(id);
      results.push({ id, isNew });
      const c = CHAR_BY_ID[id];
      const card = h('div', { class: `gacha-card ${c.tier}` });
      card.style.animationDelay = `${i * 60}ms`;
      card.innerHTML = `${isNew ? '<span class="new">NEW</span>' : ''}<img src="${charImg(id)}" alt=""><div class="nm">${c.name}</div><div class="nm" style="color:#8a6b46">${isNew ? '신수 획득!' : '카드 +1'}</div>`;
      preview.append(card);
      await sleep(80);
    }
    const best = results.filter((r) => ['legend', 'transcendent'].includes(CHAR_BY_ID[r.id].tier));
    if (best.length) { sfx.win(); toast(`🌟 <b>${CHAR_BY_ID[best[0].id].name}</b> 등장!`); } else sfx.reward();
    window.__refreshHud && window.__refreshHud();
    document.querySelector('.modal .modal-sub').textContent = `보유 별 조각 ${nf(state.shards)}`;
    updatePreviewMeta();
  };
  const rates = h('div', { class: 'rate-box' });
  rates.innerHTML = `1줄 5종 <b>${CHAR_RATE_LINE1.toFixed(2)}%</b> · 2줄 5종 <b>${CHAR_RATE_LINE2.toFixed(2)}%</b> · 전설 신수 3종 각 <b>${CHAR_RATE_LEGEND.toFixed(2)}%</b><br>
    <span style="color:#a2701a">전설 신수는 합성으로 《성운 창세룡》이 될 수 있어요</span>`;
  const updatePreviewMeta = () => {
    const sub = document.querySelector('.modal .modal-sub');
    if (sub) sub.textContent = `보유 별 조각 ${nf(state.shards)}`;
  };
  body.append(
    h('div', { class: 'row between' }, [
      h('b', { text: '신수 소환', style: 'font-size:15px;color:#5b3a17' }),
      h('span', { class: 'tag gold', text: `${CHARS.filter((c) => charOwned(c.id)).length} / ${CHARS.length} 보유` }),
    ]),
    preview,
    rates,
  );
  openModal({
    title: '🎲 신수 뽑기',
    sub: `보유 별 조각 ${nf(state.shards)}`,
    body,
    actions: [
      { label: `1회 · ${CHAR_DRAW_COST[1]}`, kind: 'ghost', keepOpen: true, onClick: () => draw(1) },
      { label: `10회 · ${CHAR_DRAW_COST[10]}`, kind: 'primary', keepOpen: true, onClick: () => draw(10) },
    ],
  });
}

/* ---------------- 강화 (카드) ---------------- */
export function openUpgrade() {
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
  const render = () => {
    body.innerHTML = '';
    CHARS.filter((c) => charOwned(c.id)).forEach((c) => {
      const lv = charLevel(c.id);
      const need = cardsNeeded(c.id);
      const can = charCanUpgrade(c.id);
      const row = h('div', { class: 'shop-row' });
      row.innerHTML = `
        <img src="${charImg(c.id)}" alt="" style="width:40px;height:40px;object-fit:contain">
        <div class="meta">
          <div class="nm">${c.name} <span class="tag ${c.tier === 'normal' ? '' : 'gold'}">Lv.${lv}${lv >= CHAR_MAX_LV ? ' · 최대' : ''}</span></div>
          <div class="ds">${c.desc}</div>
          <div class="ds" style="color:#a2701a">${lv >= CHAR_MAX_LV ? '최대 레벨 달성' : `카드 ${charCards(c.id)} / ${need}`}</div>
        </div>
        <button class="btn xs ${can ? 'primary' : 'ghost'}" ${can ? '' : 'disabled'}>강화</button>`;
      row.querySelector('button').addEventListener('click', () => {
        if (upgradeChar(c.id)) {
          toast(`${c.name} <b>Lv.${charLevel(c.id)}</b> 달성!`);
          sfx.win();
          render();
          window.__refreshHud && window.__refreshHud();
        }
      });
      body.append(row);
    });
    body.append(h('div', { class: 'rate-box', html: '같은 신수를 다시 뽑으면 <b>카드</b>가 쌓이고, 카드 2·4·6·10장으로 Lv.2~5까지 강화됩니다.<br>레벨이 오르면 능력치 배율이 커집니다.' }));
  };
  render();
  openModal({ title: '✨ 신수 강화', sub: '카드로 신수를 성장시켜요', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------------- 초월 합성 ---------------- */
/* 합성 성공 시 초월 3종 중 1종 선택 (닫을 수 없음 — 반드시 고른다) */
function chooseTranscendent() {
  return new Promise((resolve) => {
    const body = h('div');
    const grid = h('div', { class: 'fuse-slot' });
    FUSE_TARGETS.forEach((id) => {
      const c = CHAR_BY_ID[id];
      const card = h('button', { class: 'fuse-card fuse-pick' });
      card.innerHTML = `<img src="${charImg(id)}" alt=""><div class="nm">${c.name}</div><div class="fuse-desc">${c.desc}</div>${charOwned(id) ? '<div class="fuse-desc">보유 중 · 카드 +1</div>' : ''}`;
      card.addEventListener('click', () => { modal.close(); resolve(id); });
      grid.append(card);
    });
    body.append(h('div', { class: 'confirm-body', style: 'margin-bottom:8px', html: '초월 합성에 성공했어요!<br>함께할 <b>초월 신수 1종</b>을 골라주세요.' }), grid);
    const modal = openModal({ title: '🌌 초월 신수 선택', sub: '성운 창세룡 · 테오메카 · 녹테론', body, actions: [], dismissible: false });
  });
}


export function openFuse() {
  const body = h('div');
  const has = FUSE_MATERIALS.map((id) => charOwned(id));
  const ownedCount = has.filter(Boolean).length;
  const ownedTargets = FUSE_TARGETS.filter((id) => charOwned(id));
  const slots = h('div', { class: 'fuse-slot' });
  FUSE_MATERIALS.forEach((id) => {
    const c = CHAR_BY_ID[id];
    const card = h('div', { class: `fuse-card ${charOwned(id) ? '' : 'missing'}` });
    card.innerHTML = `<img class="${charOwned(id) ? '' : 'silhouette'}" src="${charImg(id)}" alt=""><div class="nm">${charOwned(id) ? c.name : '???'}</div>`;
    slots.append(card);
  });
  const targetGrid = h('div', { class: 'fuse-slot' });
  FUSE_TARGETS.forEach((id) => {
    const c = CHAR_BY_ID[id];
    const card = h('div', { class: 'fuse-card' });
    card.innerHTML = `<img class="${charOwned(id) ? '' : 'silhouette'}" src="${charImg(id)}" alt=""><div class="nm">${charOwned(id) ? c.name : '???'}</div><div class="fuse-desc">${c.desc}</div>`;
    targetGrid.append(card);
  });
  const resultRow = h('div', { class: 'fuse-result' }, [h('span', { class: 'fuse-plus', text: '↓ 성공 시 3종 중 1종 선택' }), targetGrid]);

  body.append(
    h('div', { class: 'confirm-body', style: 'margin-bottom:8px', html: `전설 신수 <b>3종을 모두 모아</b> 초월 신수 3종(성운 창세룡 · 테오메카 · 녹테론)에 도전합니다.<br>성공 확률 <b>30%</b> · 실패하면 재료 3종이 <b>모두 소멸</b>합니다.` }),
    slots,
    resultRow,
    h('div', { class: 'rate-box', style: 'margin-top:9px', html: `현재 재료 보유 <b>${ownedCount} / 3</b>${ownedTargets.length ? `<br>보유 중인 초월 신수: <b>${ownedTargets.map((id) => CHAR_BY_ID[id].name).join(' · ')}</b> (다시 고르면 카드 +1)` : ''}` }),
  );

  openModal({
    title: '⚗️ 초월 합성',
    sub: '전설 신수 3종 → 초월 신수 3종 중 선택',
    body,
    actions: [
      { label: '닫기', kind: 'ghost' },
      {
        label: ownedCount === 3 ? '합성하기 (30%)' : '재료 부족',
        kind: 'danger',
        disabled: ownedCount !== 3,
        onClick: async () => {
          const ok = await confirmModal({
            title: '정말 합성할까요?',
            ico: 'i-crown',
            body: `성공 확률은 <b>30%</b>입니다.<br>실패하면 <b>수정 용 · 천둥 백호 · 황금 불사조</b>가 모두 사라집니다.`,
            ok: '합성한다',
            cancel: '취소',
            danger: true,
          });
          if (!ok) return false;
          for (const id of FUSE_MATERIALS) { delete state.ownedChars[id]; }
          const success = Math.random() < FUSE_SUCCESS_RATE;
          persist();
          await sleep(300);
          if (success) {
            sfx.win();
            const picked = await chooseTranscendent();
            const isNew = !charOwned(picked);
            openChar(picked);
            addCodexChar(picked);
            await rewardCard({ ico: 'i-crown', title: '합성 성공!', sub: '초월의 힘이 깨어났습니다', rows: [{ ico: 'i-shard', name: CHAR_BY_ID[picked].name, amt: isNew ? '신수 획득' : '카드 +1' }], button: '확인' });
            state.char = picked;
            persist();
          } else {
            sfx.fail();
            await rewardCard({ ico: 'i-lock', title: '합성 실패…', sub: '재료 신수 3종이 소멸했습니다', rows: [], button: '확인' });
          }
          window.__refreshHud && window.__refreshHud();
          window.__navigate && window.__navigate('lobby');
        },
      },
    ],
  });
}

/* ---------------- 출석 · 이벤트 · 우편 ---------------- */
function openAttendance() {
  const body = h('div');
  const claimed = state.attendance.claimed || 0;
  const grid = h('div', { class: 'attend-grid' });
  const rewards = [
    { ico: 'i-pawcoin', name: '500G' }, { ico: 'i-shard', name: '20별' }, { ico: 'i-heart', name: '물약' },
    { ico: 'i-pawcoin', name: '800G' }, { ico: 'i-shard', name: '30별' }, { ico: 'i-dice', name: '지정권' }, { ico: 'i-crown', name: '1500G' },
  ];
  rewards.forEach((r, i) => {
    const done = i < claimed;
    const today = i === claimed;
    const cell = h('div', { class: `attend-cell ${done ? 'done' : ''} ${today ? 'today' : ''}` });
    cell.innerHTML = `<div class="d">${i + 1}일차</div>${icon(r.ico)}<div>${r.name}</div>`;
    grid.append(cell);
  });
  body.append(grid);
  const ready = attendReady();
  openModal({
    title: '7일 출석체크',
    sub: ready ? '오늘의 출석 보상을 받을 수 있어요' : '오늘은 이미 출석했어요',
    body,
    actions: [{
      label: ready ? '오늘 출석하기' : '내일 다시', kind: 'primary', disabled: !ready,
      onClick: () => {
        state.attendance.last = new Date().toDateString();
        const day = (claimed % 7) + 1;
        state.attendance.claimed = claimed + 1;
        if (day === 1) addGold(500);
        if (day === 2) addShards(20);
        if (day === 3) grantItem('potion', 1);
        if (day === 4) addGold(800);
        if (day === 5) addShards(30);
        if (day === 6) grantItem('dice_pick', 1);
        if (day === 7) addGold(1500);
        persist();
        sfx.reward();
        toast(`${day}일차 출석 보상을 받았어요!`);
        window.__refreshHud && window.__refreshHud();
        renderLobby(document.getElementById('view'), document.getElementById('hud'), document.getElementById('backdrop'));
      },
    }, { label: '닫기', kind: 'ghost' }],
  });
}

function openEvent() {
  openModal({
    title: '🎁 이벤트',
    sub: '엘도니아 크로니클 1단계 오픈 기념',
    body: `<div class="panel"><div class="panel-body">
      <div style="font-family:var(--font-title);font-size:17px;color:#4a2b0e">정식 1단계 오픈 기념</div>
      <p class="sub" style="margin-top:4px">1부 대륙의 사천왕을 향한 첫 걸음! 스테이지 10을 클리어하면 특별 보상을 드립니다.</p>
      <div class="hr"></div>
      <div class="row between"><span>스테이지 10 클리어</span><span class="tag ${stageCleared(10) ? 'mint' : ''}">${stageCleared(10) ? '달성' : '진행 중'}</span></div>
      <div class="row between" style="margin-top:6px"><span>보상</span><b style="color:#a2701a">1,200 골드 · 40 별 조각</b></div>
    </div></div>`,
    actions: [{
      label: '보상 받기', kind: 'primary', disabled: !stageCleared(10) || state.mail.claimed.includes('event10'),
      onClick: () => {
        if (state.mail.claimed.includes('event10')) return false;
        state.mail.claimed.push('event10');
        addGold(1200); addShards(40);
        persist();
        sfx.reward();
        toast('이벤트 보상 <b>1,200 골드 · 40 별 조각</b> 지급!');
        window.__refreshHud && window.__refreshHud();
      },
    }, { label: '닫기', kind: 'ghost' }],
  });
}

function openMail() {
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:7px' });
  const mails = [
    { id: 'welcome', ico: 'i-mail', name: '엘도니아에 오신 것을 환영합니다', ds: '모험 지원금 800 골드 · 20 별 조각', gold: 800, shards: 20 },
    { id: 'guide', ico: 'i-book', name: '보드 스킨 20종 안내', ds: '로비 오른쪽 스킨 버튼에서 미리 볼 수 있어요', gold: 0, shards: 0 },
  ];
  mails.forEach((m) => {
    const claimed = state.mail.claimed.includes(m.id);
    const row = h('div', { class: `mail-row ${claimed ? 'read' : ''}` });
    row.innerHTML = `${icon(m.ico)}<div class="meta"><div class="nm">${m.name}</div><div class="ds">${m.ds}</div></div>
      <button class="btn xs ${claimed ? 'ghost' : 'primary'}" ${claimed ? 'disabled' : ''}>${claimed ? '수령됨' : '받기'}</button>`;
    row.querySelector('button').addEventListener('click', () => {
      state.mail.claimed.push(m.id);
      if (m.gold) addGold(m.gold);
      if (m.shards) addShards(m.shards);
      persist();
      sfx.reward();
      toast(`${m.name} 수령 완료`);
      window.__refreshHud && window.__refreshHud();
      row.classList.add('read');
      row.querySelector('button').textContent = '수령됨';
      row.querySelector('button').disabled = true;
    });
    body.append(row);
  });
  state.mail.read.push('all');
  persist();
  openModal({ title: '📬 우편함', sub: '시스템 우편이 도착했어요', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------------- 설정 ---------------- */
export function openSettings() {
  const body = h('div');
  const mkSwitch = (key, label, sub) => {
    const row = h('div', { class: 'setting-row' });
    const sw = h('button', { class: `switch ${state.settings[key] ? 'on' : ''}` }, [h('i')]);
    sw.addEventListener('click', () => {
      state.settings[key] = !state.settings[key];
      sw.classList.toggle('on', state.settings[key]);
      persist();
      window.__applySettings && window.__applySettings();
    });
    row.append(h('div', { class: 'meta', html: `${label}<small>${sub}</small>` }), sw);
    return row;
  };
  body.append(
    mkSwitch('sfx', '효과음', '버튼·전투·보상 효과음을 켭니다'),
    (() => {
      const row = h('div', { class: 'setting-row' });
      row.innerHTML = `<div class="meta">보드 스킨<small>현재 ${SKIN_BY_ID[state.skins.current].name}</small></div>`;
      const b = h('button', { class: 'btn xs ghost', text: '20종 보기' });
      b.addEventListener('click', () => openSkinPicker());
      row.append(b);
      return row;
    })(),
    (() => {
      const row = h('div', { class: 'setting-row' });
      row.innerHTML = `<div class="meta">미니게임 연습<small>14종을 4단계 난이도로 연습해 볼 수 있어요</small></div>`;
      const b = h('button', { class: 'btn xs ghost', text: '연습장' });
      b.addEventListener('click', openPractice);
      row.append(b);
      return row;
    })(),
    (() => {
      const row = h('div', { class: 'setting-row' });
      row.innerHTML = `<div class="meta">가방 · 상점<small>소모품을 구매합니다</small></div>`;
      const b = h('button', { class: 'btn xs ghost', text: '열기' });
      b.addEventListener('click', () => openShop());
      row.append(b);
      return row;
    })(),
    (() => {
      const row = h('div', { class: 'setting-row', style: 'border-bottom:0' });
      row.innerHTML = `<div class="meta">모험 기록<small>주사위 ${state.stats.rolls}회 · 전투 ${state.stats.wins}승 · 보스 ${state.stats.bosses}격파</small></div>`;
      return row;
    })(),
    (() => {
      const on = isTestUnlocked();
      const row = h('div', { class: 'setting-row' });
      row.innerHTML = `<div class="meta">🧪 테스트 올언락<small>${on
        ? '현재 올언락 켜짐 · 골드 9,999,999 · 별 조각 99,999'
        : '골드·신수 16종·장비 315종·스킬 120종·스킨 20종·74스테이지·열쇠·장식 10종 전부 개방'}</small></div>`;
      const b = h('button', { class: 'btn xs gold-btn', text: '🧪 테스트 올언락 켜기' });
      b.addEventListener('click', () => {
        applyTestUnlock();
        sfx.win();
        toast('🧪 <b>테스트 올언락</b> 적용! 모든 기능이 열렸어요');
        document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
        window.__refreshHud && window.__refreshHud();
      });
      row.append(b);
      return row;
    })(),
    (() => {
      const row = h('div', { class: 'setting-row', style: 'border-bottom:0' });
      row.innerHTML = `<div class="meta">일반 세이브로 초기화<small>올언락·진행을 모두 지우고 일반 초기 상태로 돌아갑니다</small></div>`;
      const b = h('button', { class: 'btn xs danger', text: '일반 세이브로 초기화' });
      b.addEventListener('click', async () => {
        const ok = await confirmModal({
          title: '일반 세이브로 초기화할까요?', ico: 'i-lock',
          body: '테스트 올언락과 모든 진행·재화·보유 신수가 사라지고,<br>처음 시작 상태(골드 3,200 · 별 조각 140 · 만두냥·구름멍)로 돌아갑니다.',
          ok: '초기화', cancel: '취소', danger: true,
        });
        if (ok) {
          document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
          window.__resetGame && window.__resetGame();
          toast('일반 세이브로 초기화했어요');
        }
      });
      row.append(b);
      return row;
    })(),
  );
  body.append(h('div', { class: 'rate-box', style: 'margin-top:10px', html: `《엘도니아 크로니클》 2단계 빌드 · 웹+Capacitor<br>장비 315종 · 스킬 120종 · 74스테이지 13지역 · 아레나 · 마이룸이 모두 열려 있습니다.<br>다음 단계에서 실시간 원정 · 서버 연동 PVP · 마이룸 방문이 추가됩니다.` }));
  openModal({ title: '⚙️ 설정', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

export function openPractice() {
  const MG = window.__MG_INFO;
  const body = h('div');
  const grid = h('div', { class: 'mini-mg-grid' });
  Object.entries(MG).forEach(([key, info]) => {
    const b = h('button', { class: 'mini-mg' });
    b.innerHTML = `<span class="em">${info.emoji}</span><div><div class="nm">${info.name}</div><div class="ds">${info.desc}</div></div>`;
    b.addEventListener('click', async () => {
      document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
      await window.__playMinigame({ type: key, tier: 1 });
    });
    grid.append(b);
  });
  body.append(grid);
  openModal({ title: '🎮 미니게임 연습장', sub: '14종 · 전투에서는 바퀴 수에 따라 1~4단계로 나옵니다', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

function refreshActiveNav(key) {
  window.__setActiveNav ? window.__setActiveNav(key) : document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === key));
}
