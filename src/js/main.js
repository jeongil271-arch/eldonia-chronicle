import { $, $$, h, icon, sleep } from './core/util.js?v=20261218_5';
import { state, load, persist, resetState, playerStats } from './core/state.js?v=20261218_5';
import { initAudio, setSfx, resumeAudio } from './core/audio.js?v=20261218_5';
import { renderLobby, openGacha, openSettings } from './scenes/lobby.js?v=20261218_5';
import { renderBoard, openSkinPicker, applySkin, debugBoss, debugFight, debugArena } from './scenes/board.js?v=20261218_5';
import { renderEquip2, setEquipTab } from './scenes/equip2.js?v=20261218_5';
import { renderWorld2 } from './scenes/world2.js?v=20261218_5';
import { renderArena2 } from './scenes/arena2.js?v=20261218_5';
import { renderRoom2 } from './scenes/room2.js?v=20261218_5';
import { MG_INFO, playMinigame } from './minigames/index.js?v=20261218_5';
import { SKIN_BY_ID, SKINS } from './data/skins.js?v=20261218_5';
import { LOBBY_UI } from './art.js?v=20261218_5';

const TABS = [
  { id: 'lobby', label: '로비', ico: 'i-home' },
  { id: 'equip', label: '장비실', ico: 'i-helm', sprite: () => LOBBY_UI.navEquip },
  { id: 'expedition', label: '원정', ico: 'i-compass' },
  { id: 'arena', label: '아레나', ico: 'i-arena' },
  { id: 'codex', label: '도감', ico: 'i-book', sprite: () => LOBBY_UI.navCodex },
];

let current = 'lobby';

/* 시안 하단 바: 바탕 이미지 + 항목 스프라이트 (로비 활성 = 시안 골드 필) */
function navItemHTML(t, on) {
  if (t.id === 'lobby' && on) return `<img class="pill-img" src="${LOBBY_UI.navPill}" alt="로비" draggable="false">`;
  if (t.sprite) return `<img class="sprite" src="${t.sprite()}" alt="${t.label}" draggable="false">`;
  return `${icon(t.ico)}<span>${t.label}</span>`;
}

function buildNav() {
  const nav = $('#nav');
  nav.innerHTML = `<img class="nav-bg" src="${LOBBY_UI.navBar}" alt="" draggable="false">`;
  TABS.forEach((t) => {
    const b = h('button', { class: 'nav-item', dataset: { tab: t.id }, 'aria-label': t.label });
    b.innerHTML = navItemHTML(t, false);
    b.addEventListener('click', () => {
      resumeAudio();
      if (t.id === 'lobby') navigate('lobby');
      else navigate(t.id);
    });
    nav.append(b);
  });
}

function setActiveNav(tab) {
  $$('.nav-item').forEach((b) => {
    const t = TABS.find((x) => x.id === b.dataset.tab);
    const on = b.dataset.tab === tab;
    b.classList.toggle('on', on);
    b.innerHTML = navItemHTML(t, on);
  });
}

export function navigate(tab, opts = {}) {
  current = tab;
  const view = $('#view');
  const hud = $('#hud');
  const backdrop = $('#backdrop');
  view.innerHTML = '';
  hud.innerHTML = '';
  setActiveNav(tab);
  document.body.dataset.tab = tab;
  if (tab === 'lobby') renderLobby(view, hud, backdrop);
  else if (tab === 'equip') renderEquip2(view, hud, backdrop);
  else if (tab === 'expedition') renderWorld2(view, hud, backdrop);
  else if (tab === 'arena') renderArena2(view, hud, backdrop);
  else if (tab === 'codex') { setEquipTab('codex'); renderEquip2(view, hud, backdrop); }
  else if (tab === 'room') renderRoom2(view, hud, backdrop);
  else if (tab === 'board') {
    renderBoard(view, hud, backdrop, { stage: opts.stage || state.stageMax, fresh: true });
    setActiveNav('lobby');
  }
  view.scrollTop = 0;
}

function startStage(n) {
  navigate('board', { stage: n });
}

function refreshHud() {
  if (current === 'board') return;
  navigate(current);
}

/* 전역 훅 (화면 모듈이 라우터를 부를 수 있게) */
window.__navigate = (tab) => navigate(tab);
window.__startStage = startStage;
window.__renderBoard = (stage) => {
  current = 'board';
  renderBoard($('#view'), $('#hud'), $('#backdrop'), { stage, fresh: true });
  setActiveNav('lobby');
};
window.__refreshHud = refreshHud;
window.__setActiveNav = setActiveNav;
window.__persist = persist;
window.__setSkin = (id) => applySkin(id);
window.__applySettings = () => {
  setSfx(state.settings.sfx);
  document.body.classList.toggle('reduce-motion', !!state.settings.reduceMotion);
};
window.__resetGame = () => {
  resetState();
  navigate('lobby');
};
window.__MG_INFO = MG_INFO;
if (new URLSearchParams(location.search).has('debug')) {
  window.__debug = {
    boss: () => debugBoss(),
    fight: (arts) => debugFight(arts),
    stage: (n) => startStage(n),
    mg: (type, tier = 1) => playMinigame({ type, tier }),
    arena: (n = 3) => debugArena(n),
    skin: (id) => { if (!state.skins.owned.includes(id)) state.skins.owned.push(id); return applySkin(id); },
    state,
  };
}
window.__playMinigame = playMinigame;

function boot() {
  load();
  initAudio();
  setSfx(state.settings.sfx);
  buildNav();
  navigate('lobby');
  document.addEventListener('pointerdown', () => { initAudio(); resumeAudio(); }, { once: true });
  // 첫 방문 안내
  if (!state.mail.read.length) {
    setTimeout(() => {
      /* 우편함 배지로 안내 */
    }, 800);
  }
}

boot();
