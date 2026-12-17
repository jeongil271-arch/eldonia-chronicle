/* 스킨 미리보기 — 실제 보드와 같은 배치 규칙으로 작은 보드를 그린다. */
import { icon, tint } from '../core/util.js?v=20261218_2';
import { skinLayout } from '../data/skins.js?v=20261218_2';

const RING_TYPES = [
  'start', 'battle', 'treasure', 'battle', 'forge',
  'luck', 'heal', 'battle', 'treasure', 'battle',
  'forge', 'luck', 'battle', 'heal', 'treasure', 'boss',
];

/* 5×5 고리 좌표 (행, 열) */
const RING = [
  [1, 1], [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 5], [3, 5], [4, 5],
  [5, 5], [5, 4], [5, 3], [5, 2], [5, 1],
  [4, 1], [3, 1], [2, 1],
];

/* S자 좌표 (%) */
const S_POS = [
  ...Array.from({ length: 5 }, (_, i) => ({ x: 16 + i * 17, y: 16 })),
  ...Array.from({ length: 6 }, (_, i) => ({ x: 84 - i * 13.6, y: 50 })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 22 + i * 14, y: 84 })),
];

export function miniBoardHTML(skin, opts = {}) {
  const layout = skinLayout(skin.id);
  const vars = [
    `--bd:${skin.board.base}`, `--bd2:${skin.board.base2}`, `--frame:${skin.board.frame}`,
  ].join(';');
  const radius = skin.shape === 'pill' ? '40%' : skin.shape === 'hex' ? '22%' : skin.shape === 'square' ? '16%' : '28%';
  const COLOR_KEY = { battle: 'sword', treasure: 'chest', forge: 'anvil', heal: 'heart', luck: 'luck', start: 'start', boss: 'boss' };
  const cell = (type, extra = '') => {
    const c = skin.tiles[COLOR_KEY[type] || 'sword'];
    return `<i style="background:linear-gradient(180deg,${tint(c, 0.55)},${c} 60%,${tint(c, -0.25)});border-radius:${radius};${extra}"></i>`;
  };

  let tiles = '';
  if (layout === 's') {
    S_POS.forEach((p, i) => {
      tiles += cell(RING_TYPES[i], `position:absolute;left:${p.x}%;top:${p.y}%;width:11.5%;height:15%;transform:translate(-50%,-50%);box-shadow:0 1px 2px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.7)`);
    });
    tiles += `<span class="mini-track" style="position:absolute;left:8%;right:8%;top:16%;height:1.5px;background:repeating-linear-gradient(90deg,${skin.board.frame} 0 4px,transparent 4px 8px)"></span>`;
  } else {
    RING.forEach(([r, c], i) => {
      tiles += cell(RING_TYPES[i], `grid-row:${r};grid-column:${c};box-shadow:0 1px 2px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.7)`);
    });
  }
  return `<div class="mini-board" data-layout="${layout}" style="${vars};background:linear-gradient(170deg,${skin.board.base},${skin.board.base2});border-color:${skin.board.frame}">
    <div class="mini-grid" style="position:absolute;inset:${layout === 's' ? '6px 8px' : '9px 11px'};display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(5,1fr);gap:2px">${tiles}</div>
    <div class="mini-med" style="border-color:${skin.board.frame};background:radial-gradient(circle,#fffaf0,${tint(skin.board.base, 0.2)})">${icon('i-crown')}</div>
  </div>`;
}

export function skinPreviewStyles() {
  return `
  .mini-board { position: relative; border-radius: 10px; border: 1.5px solid; overflow: hidden; }
  .mini-board .mini-grid i { display: block; }
  .mini-board .mini-med {
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: 26%; aspect-ratio: 1; border-radius: 50%;
    border: 1.5px solid; display: grid; place-items: center;
    box-shadow: inset 0 1px 2px rgba(255,255,255,.7), 0 1px 3px rgba(0,0,0,.2);
  }
  .mini-board .mini-med .ico { width: 60%; height: 60%; }
  `;
}
