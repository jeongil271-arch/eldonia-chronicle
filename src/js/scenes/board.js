import { h, html, icon, sleep, ri, pick, clamp, nf, addStyleVars, tint, popText, shuffle } from '../core/util.js?v=20261222_10';
import { sfx } from '../core/audio.js?v=20261222_10';
import { state, playerStats, addGold, addShards, grantItem, itemCount, useItemCount, clearStage, stageCleared, stageReward, hasKey, grantKey, gearLv } from '../core/state.js?v=20261222_10';
import { STAGES, STAGE_BY_N, zoneOf, tilesFor, TILE_META, PART1_LAPS, lapsOf, isBossStage, GIMMICK_INFO, monName, partOf } from '../data/stages.js?v=20261222_10';
import { SKINS, SKIN_BY_ID, skinLayout, SKIN_GROUPS, DEFAULT_SKIN } from '../data/skins.js?v=20261222_10';
import { CHARS, CHAR_BY_ID, charImg, charScale } from '../data/chars.js?v=20261222_10';
import { ITEMS, ITEM_BY_ID, STATUS_INFO } from '../data/items.js?v=20261222_10';
import { GEAR_BY_ID, RARITY, gearUpgradeCost, gearStatText, gear2Art, gear2RarityClass, gear2RarityLabel } from '../data/gear.js?v=20261222_10';
import { SKILL_BY_ID, skillCd } from '../data/skills.js?v=20261222_10';
import { toast, openModal, confirmModal, rewardCard, bannerFlash } from '../core/ui.js?v=20261222_10';
import { runBattle } from './battle.js?v=20261222_10';
import { sceneMarkup, monArt, BOARD_UI, BAKED_TILES, BAKED_CENTERS, BAKED_MEDALLION, ITEM_MEDAL_ART, plateFor, skinBg, HUD_ICON, particleLayer, heroFacingClass, monFacingClass } from '../art.js?v=20261222_10';
import { enemySlots } from '../ui/arena.js?v=20261222_10';
import { miniBoardHTML } from '../ui/skinpreview.js?v=20261222_10';

const TILE_COLORS = {
  battle: 'sword', treasure: 'chest', forge: 'anvil', heal: 'heart', luck: 'luck', tailwind: 'luck', start: 'start', boss: 'boss',
};

let run = null;
let busy = false;
let boardEls = null;

/* 현재 스테이지의 보스 등장 바퀴 (1부 1 · 2부 2 · 3부 3) */
function lapsOfRun(r = run) {
  const st = STAGE_BY_N[r ? r.stage : state.stageMax];
  return st ? lapsOf(st.n) : 1;
}

export function currentSkin() { return SKIN_BY_ID[state.skins.current] || SKIN_BY_ID[DEFAULT_SKIN]; }
/* 1~20번 스킨 전부 시안 보드판 에셋 + 시안 UI를 쓴다 (2~20번은 같은 구조의 테마 보드판) */
export const isBakedSkin = () => true;
const layoutOf = () => 'baked';

/* 스킨 CSS 변수 */
export function skinVars(skin) {
  const b = skin.board, t = skin.tiles;
  const vars = {
    '--bd': b.base, '--bd2': b.base2, '--frame': b.frame, '--frame2': b.frame2,
    '--med-1': tint(b.base, 0.42), '--med-2': tint(b.base2, 0.04), '--med-ink': b.ink,
    '--bd-hi': tint(b.base, 0.45), '--bd-lo': tint(b.base2, -0.22),
    /* 중앙 왕관 게이지 원판 색 (스킨 테마에 맞춘 한지 톤 · 금테는 공통) */
    '--med-hi': tint(b.base, 0.86), '--med-1': tint(b.base, 0.74), '--med-2': tint(b.base, 0.64), '--med-3': tint(b.base2, 0.55),
    '--tile-r': skin.shape === 'pill' ? '22px' : skin.shape === 'hex' ? '10px' : skin.shape === 'square' ? '8px' : '13px',
  };
  for (const [k, c] of Object.entries(t)) {
    vars[`--t-${k}`] = c;
    vars[`--t-${k}-d`] = tint(c, -0.32);
    vars[`--t-${k}-l`] = tint(c, 0.55);
  }
  return vars;
}

/* 스킨 배경 — 1번 시안 클린 무대(bg_board)와 같은 구도·화풍의 테마 일러스트를
   20종 전부가 쓴다. 예전 bg_wind/bg_earth/bg_ice/bg_fire 배경은 보드에서 쓰지 않는다. */
export function applyScene(backdrop, skin) {
  const s = skin || SKIN_BY_ID[DEFAULT_SKIN];
  backdrop.className = `backdrop scene-${s.scene.archetype}`;
  backdrop.innerHTML = `<img class="bg-art" src="${skinBg(s.id)}" alt="" draggable="false">${particleLayer(s.scene.particle)}`;
}

/* 시안 클린 배경 (파일 지정) */
export function applyPlainScene(backdrop, src, particle = 'leaf') {
  backdrop.className = 'backdrop plain';
  backdrop.innerHTML = `<img class="bg-art" src="${src}" alt="" draggable="false">${particleLayer(particle)}`;
}

/* ---------------- 보드 화면 렌더 ---------------- */
export function renderBoard(root, hud, backdrop, opts = {}) {
  const stage = opts.stage || state.stageMax;
  const skin = currentSkin();
  const st = STAGE_BY_N[stage] || STAGES[0];
  const zone = zoneOf(stage);
  const stats = playerStats();
  /* 1~20번 스킨 전부, 시안과 같은 구도·화풍의 테마 배경 위에 무대를 세운다 */
  applyScene(backdrop, skin);

  if (!run || opts.fresh || run.stage !== stage) {
    run = {
      stage,
      lap: 1,
      pos: 0,
      hp: stats.hp,
      maxHp: stats.hp,
      buff: 1,
      shield: 0,
      status: zone.gimmick === 'chill' ? ['chill'] : zone.gimmick === 'burn' ? ['burn'] : [],
      gold: 0, shards: 0,
      tier: 1,
      turns: 0,
      log: [],
      tiles: BAKED_TILES.slice(),
    };
  }
  if (!run.tiles) run.tiles = BAKED_TILES.slice();

  /* HUD — 구역 리본 + 재화 캡슐 (시안 상단 스타일 · 모든 스킨 공통)
     배경 컷아웃을 겹쳐 쓰지 않고 캡슐을 직접 그려 숫자·아이콘이 뭉개지지 않게 한다. */
  hud.innerHTML = '';
  const stageBar = h('div', { class: 'top-bar' });
  const TRAIL = 8;
  const trailAt = Math.round(((run.pos || 0) / 16) * TRAIL);
  const trail = Array.from({ length: TRAIL }, (_, i) => `<i class="${i < trailAt ? 'done' : ''}${i === trailAt ? ' now' : ''}"></i>`).join('');
  stageBar.innerHTML = `
    <div class="stage-ribbon">
      <span class="rb-badge">${partOf(stage)}장</span>
      <span class="rb-title">${st.name}</span>
      <span class="rb-trail">
        <svg class="rb-flag" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6.4 3.2v17.6" stroke="#7a5423" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <path d="M7.2 4.2h10.6l-2.7 3.9 2.7 3.9H7.2z" fill="#5fc457" stroke="#337a2e" stroke-width="1.1" stroke-linejoin="round"/>
          <circle cx="6.4" cy="3.1" r="1.5" fill="#ffe08a" stroke="#b0801e" stroke-width=".8"/>
        </svg>
        <span class="rb-dots">${trail}</span>
        <svg class="rb-star" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.7l2.85 5.9 6.5.92-4.72 4.6 1.12 6.48L12 17.6l-5.75 3.02 1.12-6.48L2.65 9.52l6.5-.92z"
                fill="#ffd451" stroke="#c8861a" stroke-width="1.2" stroke-linejoin="round"/>
        </svg>
      </span>
    </div>
    <button class="b-pill coin" aria-label="가방 · 상점 열기">
      <img class="pill-ico" src="${HUD_ICON.coin}" alt="" draggable="false">
      <b class="pill-val">${nf(state.gold)}</b>
    </button>
    <div class="b-pill dice">
      <img class="pill-ico" src="${HUD_ICON.dice}" alt="" draggable="false">
      <b class="pill-val">${run.lap}/${lapsOfRun()}</b>
    </div>
  `;
  stageBar.querySelector('.b-pill.coin').addEventListener('click', () => openShop());
  hud.append(stageBar);

  /* 화면 */
  root.classList.add('fixed');
  root.innerHTML = '';
  const screen = h('div', { class: 'board-screen' });
  const field = h('div', { class: 'field' });

  const arena = h('div', { class: 'arena baked-arena' });
  arena.innerHTML = arenaIdle(stage);
  field.append(arena);

  const boardWrap = h('div', { class: 'board-wrap' });
  const board = h('div', { class: 'board' });
  board.dataset.layout = 'baked';
  board.dataset.skin = skin.id;
  addStyleVars(board, skinVars(skin));
  board.style.setProperty('--gap', '0');

  const grid = h('div', { class: 'board-grid' });
  const tiles = run.tiles || BAKED_TILES;
  const geo = tileGeometry('baked');
  const tileEls = [];
  /* 시안 보드판: 칸은 이미 그려져 있다 — 핫스팟과 말만 얹는다 */
  tiles.forEach((type, i) => {
    const g = geo[i];
    const el = h('button', { class: `tile-hot ${type === 'boss' ? 'boss' : ''}`, dataset: { t: type, i }, 'aria-label': `${i + 1}번 칸` });
    /* 보드판 그림이 보스 칸을 따로 표시하지 않으므로 문(보스) 칸에 왕관 표식을 얹는다 */
    if (type === 'boss') el.innerHTML = `<span class="boss-flag">${icon('i-crown')}</span>`;
    el.style.left = `${g.x}%`;
    el.style.top = `${g.y}%`;
    el.addEventListener('click', () => onTileTap(i));
    grid.append(el);
    tileEls.push(el);
  });

  const medallion = h('div', { class: 'medallion' });
  medallion.innerHTML = `
    <span class="med-crown"></span>
    <div class="med-inner">
      <b class="med-lap">1바퀴</b>
      <small class="med-sub">보스까지 16칸</small>
    </div>`;
  medallion.style.left = `${BAKED_MEDALLION.left}%`;
  medallion.style.top = `${BAKED_MEDALLION.top}%`;
  medallion.style.width = `${BAKED_MEDALLION.width}%`;
  medallion.style.height = `${BAKED_MEDALLION.height}%`;
  medallion.style.transform = 'none';
  medallion.style.aspectRatio = 'auto';

  const token = h('div', { class: 'token', style: 'left:0;top:0' }, [h('img', { src: charImg(state.char), alt: '' })]);
  board.innerHTML = `<img class="plate-img" src="${plateFor(skin.id)}" alt="" draggable="false">`;
  board.append(grid, medallion);
  grid.append(token);
  boardWrap.append(board);
  field.append(boardWrap);

  /* 아이템 줄 — 원형 메달 (시안 하단 · 모든 스킨 공통) */
  const strip = h('div', { class: 'item-strip' });
  ITEMS.forEach((it) => {
    const n = itemCount(it.id);
    const b = h('button', { class: 'item-btn baked', 'aria-label': it.name });
    const short = { potion: '생명', dice_pick: '지정', fury: '광폭', feather: '부활', purify: '정화' }[it.id];
    b.innerHTML = `<img class="medal" src="${ITEM_MEDAL_ART[it.id]}" alt=""><span class="cnt">${n}</span><span class="nm">${short}</span>`;
    if (n <= 0) { b.classList.add('empty'); b.disabled = true; }
    b.addEventListener('click', () => useItem(it.id));
    strip.append(b);
  });

  /* 스킬 줄 — 시안 보드 화면에서는 쓰지 않는다 */
  const skillBar = h('div', { class: 'skill-bar hidden' });

  const rollBar = h('div', { class: 'roll-bar' });
  const exitBtn = h('button', { class: 'corner-btn baked-exit' });
  exitBtn.innerHTML = `<img src="${BOARD_UI.exit}" alt="나가기" draggable="false">`;
  exitBtn.addEventListener('click', () => exitBoard());
  const diceBtn = h('button', { class: 'dice-btn baked-dice' });
  diceBtn.innerHTML = `<img class="dice-img" src="${BOARD_UI.diceRoll}" alt="주사위 굴리기" draggable="false">`;
  diceBtn.addEventListener('click', () => onRoll());
  const bagBtn = h('button', { class: 'corner-btn baked-bag' });
  bagBtn.innerHTML = `<img src="${BOARD_UI.bag}" alt="가방" draggable="false">`;
  bagBtn.addEventListener('click', () => openShop());
  rollBar.append(exitBtn, diceBtn, bagBtn);

  screen.append(field, strip, skillBar, rollBar);
  root.append(screen);

  boardEls = { board, grid, tileEls, token, geo, layout: 'baked', arena, medallion, diceBtn, stageBar, strip };
  positionToken(false);
  updateMedallion();
  updateTokenTile();
  if (opts.autoRoll) setTimeout(() => onRoll(), 500);
  return screen;
}

/* 현재 스테이지에서 '지금' 맞닥뜨릴 대상 — 무대·전투가 같은 조합을 가리킨다
   · 보스 스테이지: 보스 + 잡몹들 (전부 무대에 세운다)
   · 일반 스테이지: 스테이지 잡몹 2종
   · 바퀴를 다 돌아 보스가 깨어난 뒤: 구역 보스 + 잡몹들 */
function encounterOf(stage, r = run) {
  const st = STAGE_BY_N[stage] || STAGES[0];
  const zone = zoneOf(st.n);
  const minions = (st.enemies || []).map((v) => ({ art: v, name: monName(v), boss: false }));
  if (st.boss) {
    return { units: [{ art: st.bossArt, name: st.bossName, boss: true }, ...minions], boss: true, lv: st.recLevel };
  }
  if (r && r.stage === st.n && r.lap > lapsOf(st.n)) {
    return { units: [{ art: zone.boss.v, name: zone.boss.name, boss: true }, ...minions], boss: true, lv: st.recLevel };
  }
  return { units: minions, boss: false, lv: st.recLevel };
}

/* 무대에 서는 개체 하나 — 마릿수가 많을수록 이름·HP는 미니 표시로 줄어든다.
   자리(slot)에 따라 앞줄·뒷줄 위치와 크기가 잡히고, 시선이 반대인 그림은 좌우 반전한다. */
function unitMarkup(u, i, count, lv, slot) {
  const named = count <= 2;
  const flip = monFacingClass(u.art);
  return `<div class="fighter enemy${u.boss ? ' boss' : ''}" data-i="${i}" data-slot="${slot}">
    <div class="sprite ${u.boss ? 'boss' : ''}">${u.boss ? `<span class="crown-badge">${icon('i-crown')}</span>` : ''}<img class="${flip}" src="${monArt(u.art)}" alt=""></div>
    ${named ? `<div class="nm">${u.name}</div>` : ''}
    <div class="hp-bar"><i style="width:100%"></i>${named ? `<div class="hp-txt">${u.boss ? 'BOSS' : `Lv.${lv}`}</div>` : ''}</div>
  </div>`;
}

function arenaIdle(stage, forced) {
  const target = stage || (run ? run.stage : state.stageMax);
  const st = STAGE_BY_N[target] || STAGES[0];
  const enc = encounterOf(st.n);
  const name = CHAR_BY_ID[state.char]?.name || '용사';
  const stats = playerStats();
  const units = (forced && forced.length ? forced : enc.units.length ? enc.units : [{ art: 'm-slime', name: '슬라임', boss: false }]).slice(0, 4);
  const count = Math.min(4, units.length);
  const named = units.length <= 2;
  const label = named ? '' : `<div class="enemy-group-label">${units[0].name} 외 ${units.length - 1}마리</div>`;
  const hasBoss = units.some((u) => u.boss);
  const slots = enemySlots(units);
  return `<div class="stage-floor"></div>
  <div class="arena-fighters idle n${count}${hasBoss ? ' boss-in' : ''}">
    <div class="fighter hero" style="--cs:${charScale(state.char)}">
      <div class="sprite"><img class="${heroFacingClass(state.char)}" src="${charImg(state.char)}" alt=""></div>
      <div class="nm">${name}</div>
      <div class="hp-bar"><i style="width:100%"></i><div class="hp-txt">${Math.round(stats.hp)} / ${Math.round(stats.hp)}</div></div>
    </div>
    <div class="enemy-group${hasBoss ? ' has-boss' : ''}">${units.map((u, i) => unitMarkup(u, i, units.length, st.recLevel, slots[i])).join('')}</div>
    ${label}
  </div>`;
}

/* 5×5 고리(loop/solid) · S자(s) 좌표 */
function tileGeometry(layout) {
  if (layout === 'baked') {
    return BAKED_CENTERS.map(([x, y]) => ({ x, y }));
  }
  if (layout === 's') {
    const out = [];
    for (let i = 0; i < 5; i++) out.push({ x: 15 + i * 17.5, y: 13, w: 16, h: 19 });
    for (let i = 5; i < 11; i++) out.push({ x: 87 - (i - 5) * 14.4, y: 50, w: 13.4, h: 18 });
    for (let i = 11; i < 16; i++) out.push({ x: 15 + (i - 11) * 17.5, y: 87, w: 16, h: 19 });
    return out;
  }
  const out = [];
  // top row 1..5 -> idx 0..4
  for (let c = 1; c <= 5; c++) out.push({ r: 1, c });
  // right side idx 5..7 -> rows 2..4 col5
  for (let r = 2; r <= 4; r++) out.push({ r, c: 5 });
  // bottom row idx 8..12 -> row5 col5..1
  for (let c = 5; c >= 1; c--) out.push({ r: 5, c });
  // left side idx 13..15 -> rows 4..2 col1
  for (let r = 4; r >= 2; r--) out.push({ r, c: 1 });
  return out;
}

function sPath(geo) {
  const pts = geo.map((g) => [g.x, g.y]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  return `<svg class="pathline" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="rgba(255,248,220,.85)" stroke-width="2.6" stroke-dasharray="3 3" stroke-linejoin="round"/></svg>`;
}

function updateMedallion() {
  if (!boardEls) return;
  const m = boardEls.medallion.querySelector('.med-inner');
  if (!m) return;
  const need = lapsOfRun();
  const totalToBoss = Math.max(0, (need - run.lap) * 16 + (15 - run.pos));
  if (totalToBoss > 15 * need) return;
  const p = clamp((1 - totalToBoss / 15) * 100, 0, 100);
  const ring = boardEls.medallion.querySelector('.med-ring');
  if (ring) ring.style.setProperty('--p', `${p}%`);
  m.querySelector('.med-lap').textContent = `${Math.min(run.lap, need)}/${need}바퀴`;
  m.querySelector('.med-sub').innerHTML = run.lap > need ? '<b>보스 등장!</b>' : `보스까지 ${totalToBoss}칸`;
}

function updateStageProgress() {
  if (!boardEls?.stageBar || !run) return;
  const TRAIL = 8;
  const trailAt = Math.round(((run.pos || 0) / 16) * TRAIL);
  boardEls.stageBar.querySelectorAll('.rb-dots i').forEach((el, i) => {
    el.classList.toggle('done', i < trailAt);
    el.classList.toggle('now', i === trailAt);
  });
  const lapVal = boardEls.stageBar.querySelector('.b-pill.dice .pill-val');
  if (lapVal) lapVal.textContent = `${run.lap}/${lapsOfRun()}`;
}

function updateTokenTile() {
  if (!boardEls) return;
  boardEls.tileEls.forEach((el, i) => el.classList.toggle('now', i === run.pos));
}

function positionToken(animate = true) {
  if (!boardEls) return;
  const { geo, layout, token, board } = boardEls;
  const g = geo[run.pos];
  if (!g) return;
  if (layout === 's' || layout === 'baked') {
    token.style.left = `${g.x}%`;
    token.style.top = `${g.y}%`;
  } else {
    token.style.left = `${((g.c - 0.5) / 5) * 100}%`;
    token.style.top = `${((g.r - 0.5) / 5) * 100}%`;
  }
  token.style.transition = animate ? '' : 'none';
  if (animate) {
    token.classList.remove('hop');
    void token.offsetWidth;
    token.classList.add('hop');
  }
}

/* ---------------- 주사위 & 이동 ---------------- */
async function onRoll(forced) {
  if (busy || !boardEls || !run) return;
  if (run.hp <= 0) { toast('체력이 없어요. 회복 칸을 노리거나 나가기를 눌러 주세요'); return; }
  busy = true;
  boardEls.diceBtn.classList.add('busy');
  const stats = playerStats();
  let value = forced || ri(1, 6) + (Math.random() * 100 < stats.luck * 0.9 ? 1 : 0);
  value = clamp(value, 1, 6);
  state.stats.rolls++;
  sfx.dice();
  boardEls.diceBtn.classList.add('rolling');
  for (let i = 0; i < 7; i++) {
    boardEls.diceBtn.querySelector('.dice-value')?.remove();
    const v = h('span', { class: 'dice-value', text: `🎲 ${ri(1, 6)}` });
    boardEls.diceBtn.append(v);
    await sleep(70);
  }
  boardEls.diceBtn.querySelectorAll('.dice-value').forEach((e, i, a) => { if (i < a.length - 1) e.remove(); });
  boardEls.diceBtn.querySelector('.dice-value').textContent = value;
  boardEls.diceBtn.classList.remove('rolling');
  await moveSteps(value);
  boardEls.diceBtn.classList.remove('busy');
  busy = false;
  await resolveTile();
}

async function moveSteps(n) {
  for (let s = 0; s < n; s++) {
    run.pos = (run.pos + 1) % 16;
    if (run.pos === 0) {
      const need = lapsOfRun();
      run.lap = Math.min(need + 2, run.lap + 1);
      run.tier = Math.min(4, run.lap);
      addGold(15);
      toast(`한 바퀴 완주! <b>+15 골드</b> · ${run.lap}바퀴째${run.lap > need ? ' · 보스가 깨어났어요!' : ''}`);
      if (run.lap > need) sfx.reward();
      /* 보스가 깨어나면 무대도 보스로 바뀐다 (같은 조우 대상을 계속 가리킨다) */
      if (run.lap > need && boardEls.arena) boardEls.arena.innerHTML = arenaIdle(run.stage);
    }
    positionToken();
    updateTokenTile();
    updateStageProgress();
    updateMedallion();
    sfx.step();
    await sleep(190);
  }
}

/* ---------------- 칸 처리 ---------------- */
async function resolveTile() {
  if (!run) return;
  const tiles = run.tiles || tilesFor(run.stage);
  const type = tiles[run.pos];
  const el = boardEls.tileEls[run.pos];
  el?.classList.add('hit');
  setTimeout(() => el?.classList.remove('hit'), 420);
  const st = STAGE_BY_N[run.stage];
  const zone = zoneOf(run.stage);

  switch (type) {
    case 'battle': {
      /* 무대에 서 있는 몬스터와 정확히 같은 조합으로 싸운다 */
      await startBattle(st.enemies.slice(), false);
      break;
    }
    case 'treasure': {
      const bonus = 1 + playerStats().tileBonus;
      const gold = Math.round((18 + run.stage * 4) * bonus);
      const shards = Math.round((3 + Math.floor(run.stage / 4)) * playerStats().shardGain);
      addGold(gold); addShards(shards);
      run.gold += gold; run.shards += shards;
      let drop = '';
      if (Math.random() < 0.34) {
        const it = pick(ITEMS);
        if (itemCount(it.id) < 9) { grantItem(it.id, 1); drop = ` · ${it.name} +1`; }
      }
      toast(`🎁 보물 상자 · <b>+${gold} 골드</b> · +${shards} 별 조각${drop}`);
      sfx.reward();
      refreshStrip();
      break;
    }
    case 'forge': {
      await openForge();
      break;
    }
    case 'heal': {
      const heal = Math.round(run.maxHp * 0.24);
      run.hp = Math.min(run.maxHp, run.hp + heal);
      toast(`❤️ 모닥불에서 쉬었어요 · <b>+${heal} 체력</b>`);
      sfx.heal();
      break;
    }
    case 'luck': {
      const roll = Math.random();
      if (roll < 0.42) { const g = Math.round(25 + run.stage * 6); addGold(g); toast(`🍀 행운의 클로버 · <b>+${g} 골드</b>`); }
      else if (roll < 0.74) { const s = 5 + Math.floor(run.stage / 3); addShards(s); toast(`✨ 행운의 별가루 · <b>+${s} 별 조각</b>`); }
      else { const it = pick(ITEMS); grantItem(it.id, 1); toast(`🍀 행운! <b>${it.name}</b> +1`); }
      sfx.reward();
      refreshStrip();
      break;
    }
    case 'tailwind': {
      const v = ri(7, 12);
      toast(`🌪️ 순풍을 만났어요! <b>${Math.floor(v / 2)}칸 더 이동</b>`);
      await moveSteps(Math.floor(v / 2));
      await resolveTile();
      break;
    }
    case 'boss': {
      if (run.lap <= lapsOfRun()) {
        toast(`👑 보스의 봉인이 아직 풀리지 않았어요 · <b>${lapsOfRun() - run.lap + 1}바퀴</b> 남음`);
        addGold(10);
      } else {
        const enc = encounterOf(run.stage);
        await startBattle(enc.units.map((u) => u.art), true);
      }
      break;
    }
    default:
      break;
  }
  refreshStrip();
}

function refreshStrip() {
  if (!boardEls) return;
  ITEMS.forEach((it, i) => {
    const b = boardEls.strip.children[i];
    if (!b) return;
    const n = itemCount(it.id);
    b.querySelector('.cnt').textContent = n;
    b.disabled = n <= 0;
    b.classList.toggle('empty', n <= 0);
  });
  /* 시안 필의 골드 값도 함께 갱신 */
  const coinVal = boardEls.stageBar?.querySelector('.b-pill.coin .pill-val');
  if (coinVal) coinVal.textContent = nf(state.gold);
}

/* ---------------- 전투 ---------------- */
async function startBattle(enemyArts, boss) {
  const st = STAGE_BY_N[run.stage];
  const zone = zoneOf(run.stage);
  busy = true;
  const result = await runBattle({
    run,
    enemies: enemyArts,
    boss,
    arenaSlot: boardEls.arena,
    stage: run.stage,
    gimmick: zone.gimmick,
  });
  // 전투 중 상태이상 정리(전투 한정)
  run.hp = Math.max(0, Math.round(run.hp));
  const stats = playerStats();
  if (result.win) {
    const gold = Math.round((16 + run.stage * 5) * stats.goldGain);
    const shards = Math.round((2 + Math.floor(run.stage / 5)) * stats.shardGain);
    addGold(gold); addShards(shards);
    run.gold += gold; run.shards += shards;
    if (stats.healOnWin) run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * stats.healOnWin));
    toast(`⚔️ 전투 승리! <b>+${gold} 골드</b> · +${shards} 별 조각`);
    state.stats.wins++;
  } else {
    sfx.lose();
    run.hp = 0;
    await defeatFlow();
    return;
  }
  boardEls.arena.innerHTML = arenaIdle(run ? run.stage : state.stageMax);
  if (boss) await bossClear();
  busy = false;
}

async function defeatFlow() {
  busy = true;
  const canFeather = itemCount('feather') > 0;
  const ok = await confirmModal({
    title: '쓰러졌어요…',
    ico: 'i-heart',
    body: canFeather
      ? '부활의 깃털이 남아 있다면 다시 일어설 수 있어요.<br>이번 모험을 포기하고 <b>로비로 돌아갈까요?</b>'
      : '체력이 모두 소진됐어요.<br>이번 모험을 포기하고 <b>로비로 돌아갈까요?</b>',
    ok: '로비로 돌아가기',
    cancel: '계속하기',
  });
  if (ok) {
    boardEls.arena.innerHTML = arenaIdle(run ? run.stage : state.stageMax);
    return goLobby();
  }
  if (canFeather) {
    useItemCount('feather');
    run.hp = Math.round(run.maxHp * 0.5);
    refreshStrip();
    toast('🪶 부활의 깃털로 다시 일어섰어요!');
  } else {
    run.hp = Math.round(run.maxHp * 0.35);
    toast('간신히 숨을 골랐어요 · 체력 35%로 재개');
  }
  boardEls.arena.innerHTML = arenaIdle(run ? run.stage : state.stageMax);
  busy = false;
}

async function bossClear() {
  const stage = run.stage;
  const wasFirst = !stageCleared(stage);
  const rw = stageReward(stage);
  clearStage(stage);
  state.stats.bosses++;
  addGold(rw.gold); addShards(rw.shards);
  sfx.win();
  await bannerFlash('보스 격파!');
  const next = stage + 1;
  const nextZone = STAGE_BY_N[next] ? zoneOf(next) : null;
  await rewardCard({
    ico: 'i-crown',
    title: `스테이지 ${stage} 클리어`,
    sub: `${STAGE_BY_N[stage].name} · ${wasFirst ? '첫 클리어 보너스 포함' : '재도전 보상'}`,
    rows: [
      { ico: 'i-pawcoin', name: '골드', amt: `+${nf(rw.gold)}` },
      { ico: 'i-shard', name: '별 조각', amt: `+${nf(rw.shards)}` },
      ...(wasFirst && stage === 10 ? [{ ico: 'i-check', name: '1부 사천왕의 첫 관문 돌파', amt: '어둠의 던전 개방 준비' }] : []),
    ],
    button: next <= 26 ? '다음 스테이지로' : '로비로',
  });
  if (next > 26) { goLobby(); return; }
  // 어둠의 던전 진입 열쇠 체크
  if (next === 11 && !hasKey('compass')) {
    const go = await confirmModal({
      title: '어둠의 던전은 봉인되어 있어요',
      ico: 'i-compass',
      body: '11스테이지로 가려면 <b>정령의 나침반</b>이 필요합니다.<br>원정 탭의 <b>붉은 협곡</b>에서 얻을 수 있어요.<br><br>지금 원정으로 이동할까요?',
      ok: '원정으로 가기',
      cancel: '로비로',
    });
    if (go) { window.__navigate && window.__navigate('expedition'); } else goLobby();
    return;
  }
  startStage(next);
}

function startStage(n) {
  const stats = playerStats();
  run = {
    stage: n, lap: 1, pos: 0, hp: stats.hp, maxHp: stats.hp,
    buff: 1, shield: 0,
    status: zoneOf(n).gimmick === 'chill' ? ['chill'] : zoneOf(n).gimmick === 'burn' ? ['burn'] : [],
    gold: 0, shards: 0, tier: 1, turns: 0, log: [],
  };
  if (window.__renderBoard) window.__renderBoard(n);
}

/* ---------------- 칸 탭 ---------------- */
function onTileTap(i) {
  if (!boardEls) return;
  const type = (run.tiles || tilesFor(run.stage))[i];
  const meta = TILE_META[type] || TILE_META.battle;
  const names = { battle: '전투', treasure: '보물', forge: '대장간', heal: '회복', luck: '행운', start: '출발', boss: 'BOSS', tailwind: '순풍' };
  toast(`${i + 1}번 칸 · ${names[type] || meta.label}`);
}

/* ---------------- 아이템 사용 ---------------- */
async function useItem(id) {
  if (busy) return;
  if (itemCount(id) <= 0) { toast('보유 수량이 없어요'); return; }
  if (id === 'dice_pick') {
    const ok = await pickNumber();
    if (!ok) return;
    return;
  }
  if (id === 'potion') {
    if (run.hp >= run.maxHp) { toast('체력이 이미 가득해요'); return; }
    useItemCount('potion');
    const heal = Math.round(run.maxHp * 0.4);
    run.hp = Math.min(run.maxHp, run.hp + heal);
    toast(`❤️ 생명의 물약 · <b>+${heal} 체력</b>`);
    sfx.heal();
    refreshStrip();
    return;
  }
  if (id === 'fury') {
    useItemCount('fury');
    run.buff = 1.5;
    toast('🔥 광폭 물약 · 다음 전투 공격력 <b>+50%</b>');
    refreshStrip();
    return;
  }
  if (id === 'purify') {
    useItemCount('purify');
    run.status = [];
    toast('💊 정화의 물약 · 상태이상을 모두 해제했어요');
    refreshStrip();
    return;
  }
  if (id === 'feather') {
    toast('🪶 부활의 깃털은 쓰러지는 순간 자동으로 쓰여요');
  }
}

function pickNumber() {
  return new Promise((resolve) => {
    const wrap = h('div', { class: 'mg-choice-row', style: 'grid-template-columns:repeat(3,1fr)' });
    let chosen = false;
    const modal = openModal({
      title: '주사위 지정권',
      sub: '이동할 숫자를 고르세요',
      body: wrap,
      actions: [{ label: '취소', kind: 'ghost' }],
      onClose: () => { if (!chosen) resolve(false); },
    });
    for (let i = 1; i <= 6; i++) {
      const b = h('button', { class: 'mg-choice', text: `🎲 ${i}` });
      b.addEventListener('click', async () => {
        chosen = true;
        useItemCount('dice_pick');
        refreshStrip();
        modal.close();
        resolve(true);
        busy = true;
        sfx.dice();
        await moveSteps(i);
        busy = false;
        await resolveTile();
      });
      wrap.append(b);
    }
  });
}

/* ---------------- 대장간 ---------------- */
async function openForge() {
  const body = h('div');
  const eq = state.gear.equipped;
  const ids = ['weapon', 'armor', 'acc'].map((k) => eq[k]).filter(Boolean);
  if (!ids.length) {
    body.innerHTML = `<div class="confirm-body">장착한 장비가 없습니다.<br>장비 탭에서 장비를 장착하면 대장간에서 강화할 수 있어요.</div>`;
  } else {
    ids.forEach((id) => {
      const g = GEAR_BY_ID[id];
      const lv = gearLv(id);
      const cost = gearUpgradeCost(g.rarity, lv);
      const row = h('div', { class: 'shop-row' });
      row.innerHTML = `
        <span class="rw-gear ${gear2RarityClass(g)}"><img src="${gear2Art(g)}" alt="" draggable="false"></span>
        <div class="meta"><div class="nm">${g.name} <span class="tag" style="background:${RARITY[g.rarity].color}33;color:${RARITY[g.rarity].color}">+${lv}</span>${g.unique ? ' <span class="uniq-inline">✦ 유일</span>' : ''}</div>
        <div class="ds">${gearStatText(g, lv)}</div></div>
        <button class="btn xs ${lv >= 15 ? 'ghost' : 'primary'}" ${lv >= 15 ? 'disabled' : ''}>${lv >= 15 ? '최대' : `${nf(cost)}G`}</button>`;
      row.querySelector('button').addEventListener('click', () => {
        if (state.gold < cost) { toast('골드가 부족해요'); return; }
        if (lv >= 15) return;
        state.gold -= cost;
        state.gear.owned[id].lv = lv + 1;
        toast(`${g.name} <b>+${lv + 1}</b> 강화 완료!`);
        sfx.reward();
        modal.close();
        openForge();
      });
      body.append(row);
    });
  }
  const modal = openModal({ title: '⚒️ 대장간', sub: '대장간 칸에 도착했어요 · 장비를 강화합니다', body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------------- 상점 ---------------- */
export function openShop() {
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:7px' });
  ITEMS.forEach((it) => {
    const row = h('div', { class: 'shop-row' });
    row.innerHTML = `
      <span>${icon(it.ico)}</span>
      <div class="meta"><div class="nm">${it.name} <span class="tag">${itemCount(it.id)}/9</span></div>
      <div class="ds">${it.desc}</div></div>
      <div class="price">${icon('i-pawcoin')} ${nf(it.price)}</div>`;
    const buy = h('button', { class: 'btn xs primary', text: '구매' });
    buy.addEventListener('click', () => {
      if (itemCount(it.id) >= 9) { toast('최대 9개까지 보유할 수 있어요'); return; }
      if (state.gold < it.price) { toast('골드가 부족해요'); return; }
      state.gold -= it.price;
      grantItem(it.id, 1);
      row.querySelector('.tag').textContent = `${itemCount(it.id)}/9`;
      toast(`${it.name} 구매 완료`);
      sfx.reward();
      refreshStrip();
      window.__refreshHud && window.__refreshHud();
    });
    row.append(buy);
    body.append(row);
  });
  body.append(h('div', { class: 'rate-box', html: '가방은 모험 중 언제든 열 수 있어요.<br>별 조각은 캐릭터 뽑기·합성에, 골드는 장비 강화와 스킨 구매에 쓰입니다.' }));
  openModal({ title: '🎒 가방 · 상점', sub: `보유 골드 ${nf(state.gold)}`, body, actions: [{ label: '닫기', kind: 'ghost' }] });
}

/* ---------------- 나가기 ---------------- */
async function exitBoard() {
  const ok = await confirmModal({
    title: '모험을 나갈까요?',
    ico: 'i-flag',
    body: '이번 모험의 진행 상황은 사라지고 로비로 돌아갑니다.',
    ok: '나가기',
    cancel: '계속하기',
  });
  if (ok) goLobby();
}

function goLobby() {
  run = null;
  window.__navigate && window.__navigate('lobby');
}

/* ---------------- 스킨 모달 (20종) ---------------- */
/* 분류 표기는 화면에 내보내지 않는다 — 이름 뒤의 'S트랙 · 일체형 · 테마' 문구만 걷어낸다 */
const cleanSkinName = (n) => n.replace(/\s*(S트랙|일체형|테마|순환 루프)$/, '');
export function openSkinPicker() {
  const body = h('div');
  const stageBox = h('div', { class: 'skin-stage' });
  const stagePreview = h('div', { class: 'preview-slot' });
  const cap = h('div', { class: 'cap' });
  stageBox.append(stagePreview, cap);

  const paint = (skin) => {
    stagePreview.innerHTML = miniBoardHTML(skin);
    cap.innerHTML = `<b>${skin.no}. ${cleanSkinName(skin.name)}</b>`;
  };

  const groups = [(() => {
    const wrap = h('div', { class: 'skin-flat' });
    const gridEl = h('div', { class: 'skin-grid' });
    SKINS.forEach((skin) => {
      const owned = state.skins.owned.includes(skin.id);
      const active = state.skins.current === skin.id;
      const card = h('button', { class: `skin-card ${owned ? '' : 'locked'} ${active ? 'on' : ''}` });
      card.innerHTML = `
        <div class="skin-prev">${miniBoardHTML(skin)}</div>
        <div class="skin-meta">
          <div class="skin-name">${skin.no}. ${cleanSkinName(skin.name)}</div>
          <div class="price">${owned
            ? '<span style="color:#2f9e50;font-weight:900">보유 중</span>'
            : `${icon('i-pawcoin')} ${nf(skin.price)}`}
            ${active ? '<span class="equipped">사용중</span>' : ''}
          </div>
        </div>`;
      card.addEventListener('click', async () => {
        paint(skin);
        document.querySelectorAll('.skin-card').forEach((c) => c.classList.remove('on'));
        card.classList.add('on');
        if (owned) {
          applySkin(skin.id);
          toast(`<b>${skin.name}</b> 스킨을 적용했어요`);
          card.querySelector('.price').innerHTML = '<span style="color:#2f9e50;font-weight:900">보유 중</span><span class="equipped" style="margin-left:auto">사용중</span>';
        } else if (state.gold >= skin.price) {
          const ok = await confirmModal({
            title: '스킨 구매',
            ico: 'i-crown',
            body: `<b>${skin.name}</b> 스킨을 ${nf(skin.price)} 골드에 구매할까요?`,
            ok: '구매하기',
          });
          if (ok) {
            state.gold -= skin.price;
            state.skins.owned.push(skin.id);
            applySkin(skin.id);
            card.classList.remove('locked');
            card.querySelector('.price').innerHTML = '<span style="color:#2f9e50;font-weight:900">보유 중</span><span class="equipped" style="margin-left:auto">사용중</span>';
            toast(`<b>${skin.name}</b> 스킨을 구매하고 적용했어요!`);
            sfx.win();
            window.__refreshHud && window.__refreshHud();
          }
        } else {
          toast('골드가 부족해요 · 스테이지를 클리어해 골드를 모아 보세요');
        }
      });
      gridEl.append(card);
    });
    wrap.append(gridEl);
    return wrap;
  })()];

  groups.forEach((g) => body.append(g));
  body.prepend(stageBox);
  paint(SKIN_BY_ID[state.skins.current] || SKIN_BY_ID[DEFAULT_SKIN]);

  openModal({
    title: '🎨 보드 스킨 20종',
    sub: '스킨을 눌러 바로 전환해 볼 수 있어요 · 보유 중인 스킨은 즉시 적용됩니다',
    body,
    wide: true,
    actions: [
      { label: '보드에서 보기', kind: 'ghost', onClick: () => { if (window.__startStage) window.__startStage(state.stageMax); } },
      { label: '닫기', kind: 'primary' },
    ],
  });
}

export function applySkin(id) {
  if (!state.skins.owned.includes(id)) return false;
  state.skins.current = id;
  const skin = SKIN_BY_ID[id];
  if (!skin) return false;
  const onBoard = document.body.dataset.tab === 'board' && !!boardEls;
  if (onBoard && boardEls && boardEls.board) {
    /* 보드 화면이면 배경·보드판·게이지 색을 즉시 갈아끼운다 */
    const backdrop = document.getElementById('backdrop');
    applyScene(backdrop, skin);
    boardEls.board.dataset.skin = id;
    boardEls.board.dataset.layout = 'baked';
    addStyleVars(boardEls.board, skinVars(skin));
    const plate = boardEls.board.querySelector('.plate-img');
    if (plate) plate.src = plateFor(id);
    updateMedallion();
  }
  window.__persist && window.__persist();
  return true;
}

export const getRun = () => run;

/* 검수용(주소에 ?debug 가 있을 때만 노출) — 일반 전투를 바로 시작한다 */
export async function debugFight(arts) {
  if (!run || !boardEls) return;
  const st = STAGE_BY_N[run.stage];
  const list = Array.isArray(arts) && arts.length ? arts : (st ? st.enemies.slice() : ['m-slime']);
  window.__skipMg = true;
  try {
    await startBattle(list, false);
  } finally {
    window.__skipMg = false;
  }
}

/* 검수용(주소에 ?debug 가 있을 때만 노출) — 보스전을 바로 시작한다 */
export async function debugBoss() {
  if (!run || !boardEls) return;
  run.lap = lapsOfRun() + 1;
  positionToken(false); updateMedallion();
  boardEls.arena.innerHTML = arenaIdle(run.stage);
  window.__skipMg = true;
  try {
    const enc = encounterOf(run.stage);
    await startBattle(enc.units.map((u) => u.art), true);
  } finally {
    window.__skipMg = false;
  }
}

/* 검수용(주소에 ?debug 가 있을 때만 노출) — 무대 몬스터 마릿수별 배치를 확인한다 */
export function debugArena(n) {
  if (!boardEls) return;
  const pool = ['m-mushroom', 'm-wolf', 'm-slime', 'm-goblin'];
  const units = pool.slice(0, Math.max(1, Math.min(4, n || 2)))
    .map((v) => ({ art: v, name: monName(v), boss: false }));
  boardEls.arena.innerHTML = arenaIdle(run ? run.stage : state.stageMax, units);
}
