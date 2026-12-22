import { $, $$, h, icon, sleep } from './core/util.js?v=20261222_14';
import { state, load, persist, resetState, playerStats } from './core/state.js?v=20261222_14';
import { initAudio, setSfx, resumeAudio } from './core/audio.js?v=20261222_14';
import { renderLobby, openGacha, openSettings } from './scenes/lobby.js?v=20261222_14';
import { renderBoard, openSkinPicker, applySkin, debugBoss, debugFight, debugArena } from './scenes/board.js?v=20261222_14';
import { renderEquip2, setEquipTab } from './scenes/equip2.js?v=20261222_14';
import { renderWorld2 } from './scenes/world2.js?v=20261222_14';
import { renderArena2 } from './scenes/arena2.js?v=20261222_14';
import { renderRoom2 } from './scenes/room2.js?v=20261222_14';
import { MG_INFO, playMinigame } from './minigames/index.js?v=20261222_14';
import { toast } from './core/ui.js?v=20261222_14';
import { applyTestUnlock } from './core/unlock.js?v=20261222_14';
import { SKIN_BY_ID, SKINS } from './data/skins.js?v=20261222_14';
import { LOBBY_UI } from './art.js?v=20261222_14';

const TABS = [
  { id: 'lobby', label: '로비' },
  { id: 'equip', label: '장비실' },
  { id: 'expedition', label: '원정' },
  { id: 'arena', label: '아레나' },
  { id: 'codex', label: '도감' },
];

let current = 'lobby';

/* 시안 하단 바: 입체 크림/우드 5칸 탭바 (시안 추출 아이콘 + Jua 라벨, 활성 칸은 금색 필) */
function navItemHTML(t) {
  return `<img class="nv-ico" src="${LOBBY_UI.navIcons[t.id]}" alt="" draggable="false"><span class="nv-lb">${t.label}</span>`;
}

function buildNav() {
  const nav = $('#nav');
  nav.innerHTML = '';
  TABS.forEach((t) => {
    const b = h('button', { class: 'nav-item', dataset: { tab: t.id }, 'aria-label': t.label });
    b.innerHTML = navItemHTML(t);
    b.addEventListener('click', () => {
      resumeAudio();
      navigate(t.id);
    });
    nav.append(b);
  });
}

function setActiveNav(tab) {
  $$('.nav-item').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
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
  /* ?unlock=1 로 들어온 상태에서 초기화해도 새로고침 시 올언락이 다시 켜지지 않게 주소에서 제거 */
  try {
    const u = new URL(location.href);
    if (u.searchParams.has('unlock')) {
      u.searchParams.delete('unlock');
      history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
    }
  } catch { /* ignore */ }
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
  const q = new URLSearchParams(location.search);
  const unlockParam = q.get('unlock');
  const unlockByUrl = unlockParam === '1' || unlockParam === 'true';
  if (unlockByUrl) applyTestUnlock();
  initAudio();
  setSfx(state.settings.sfx);
  buildNav();
  navigate('lobby');
  if (unlockByUrl) setTimeout(() => toast('🧪 <b>테스트 올언락</b> 모드로 접속했어요 · 설정에서 일반 세이브로 초기화할 수 있어요'), 500);
  document.addEventListener('pointerdown', () => { initAudio(); resumeAudio(); }, { once: true });
  // 첫 방문 안내
  if (!state.mail.read.length) {
    setTimeout(() => {
      /* 우편함 배지로 안내 */
    }, 800);
  }
}

boot();
