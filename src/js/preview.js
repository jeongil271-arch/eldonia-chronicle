/* =========================================================
   《엘도니아 크로니클》 도감·검수 페이지 (preview.html) 스크립트
   — 본편 코드·세이브는 건드리지 않고, 실제 게임 데이터 모듈을 그대로 불러와 보여 준다.
   · 아이템   src/js/data/items.js
   · 장비     src/js/data/gear.js (→ gear2.js, 315종)
   · 스킬     src/js/data/skills.js (→ skills2.js, 120종)
   · 캐릭터   src/js/data/chars.js (14종 + 전설·초월 5컷 공격 모션)
   · 미니게임 src/js/minigames/index.js (14종 바로 플레이)
   ========================================================= */
import { ITEMS, ITEM_MAX } from './data/items.js?v=20261229_1';
import { ITEM_ICON_ART } from './art.js?v=20261229_1';
import {
  GEAR, RARITY, RARITY_ORDER, SLOTS, GEAR_ELEMENTS,
  gear2Art, gear2RarityLabel, gearStatText, GEAR2_UNIQUE_COUNT,
} from './data/gear.js?v=20261229_1';
import { SKILLS, CLASSES, ELEMENTS } from './data/skills.js?v=20261229_1';
import {
  CHARS, CHAR_BY_ID, CHAR_TIER, CHAR_MAX_LV,
  charImg, charMul, charScale, atkFrames, atkFrameMeta,
} from './data/chars.js?v=20261229_1';
import { MG_KEYS, MG_INFO, playMinigame } from './minigames/index.js?v=20261229_1';
import {
  startSkillPreview, stopSkillPreview, replaySkillPreview, setSkillPreviewChar, resizeSkillPreview,
  skillPreviewInfo, SKILL_PREVIEW_CHARS,
} from './scenes/fieldRpg.js?v=20261229_1';

/* 도감에 쓰는 보조 이름표 */
const SLOT_NAME = Object.fromEntries(SLOTS.map((s) => [s.key, s.name]));
const CLASS_LABEL = (key) => (key === 'all' ? '공통' : (CLASSES[key]?.name || key));
const TIER_COLOR = { normal: '#9fb0c4', legend: '#ffc247', transcendent: '#9be7ff' };
const TIER_NAME = { normal: '일반 신수', legend: '전설 신수', transcendent: '초월 신수' };
const SKILL_PARTS = ['1부 공통', '2부 전직', '3부 초월'];
/* 전설 3종 + 초월 1종 — 5컷 공격 모션 프레임 시트 */
const ATK_CHARS = ['thundertiger', 'goldenphoenix', 'crystaldragon', 'nebuladragon', 'theomecha', 'noctheron'];   /* v26: 테오메카·녹테론 새 5컷도 검수 페이지에 노출 */
const ATK_CUTS = ['준비', '가속', '정점', '팔로우스루', '마무리'];
const ATK_FRAME_MS = 92; // 0.46초 공격 모션 ÷ 5컷
/* 스킬 임팩트 미리보기 — 시전자 선택지(일반 대표 1종 + 전설 3종 + 초월)와 연출 등급 표시 */
const FX_CHARS = SKILL_PREVIEW_CHARS.map((id) => CHAR_BY_ID[id]).filter(Boolean);
const FX_CHAR_TIER = { normal: '일반', legend: '전설', transcendent: '초월' };
const FX_RANK_DESC = { 1: '기본 시전', 2: '영웅 — 이중 충격파', 3: '전설 — 시전 의식', 4: '초월 — 천체 마법진' };
const FX_AUTO_MS = 2300; // 자동 반복 간격
const fxState = { open: false, skillId: null, charId: SKILL_PREVIEW_CHARS[0], auto: false, autoTimer: null, keyHandler: null, resizeHandler: null };
/* 미니게임 종류 분류(카드의 '종류' 표시용) */
const MG_KIND = {
  mine: '탐색', math: '계산', pairs: '기억', seq: '순서', color: '관찰', mole: '순발력',
  simon: '기억', odd: '관찰', arrow: '순서', luck3: '운', beat: '리듬', sudoku: '논리',
  shape: '관찰', pipe: '퍼즐',
};
const MG_KIND_COLOR = {
  탐색: '#9be8c8', 계산: '#7fd3ff', 기억: '#c88cff', 순서: '#ffc247', 관찰: '#5ecb96',
  순발력: '#ff8a3d', 운: '#ff7ad9', 리듬: '#f7c552', 논리: '#7ef2ff', 퍼즐: '#b48cff',
};

/* ---------------- 상태 ---------------- */
const state = {
  tab: 'items',
  q: '',
  gearSlot: 'all',
  gearRar: 'all',
  skCls: 'all',
  skEl: 'all',
  skRar: 'all',
  charTier: 'all',
  mgTier: 1,
  mgBusy: false,
  lastMg: null,
};
const atkTimers = new Map(); // charId → { timer, idx, playing }

/* ---------------- 유틸 ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const hit = (q, fields) => !q || fields.some((f) => norm(f).includes(q));
const fmtPct = (v) => `${(v * 100).toFixed(1)}%`;

/* =========================================================
   탭 · 컨트롤
   ========================================================= */
const TABS = ['items', 'gear', 'skills', 'chars', 'minigames'];

function setTab(tab) {
  if (!TABS.includes(tab)) tab = 'items';
  closeSkillFx();
  stopAllAtk();
  state.tab = tab;
  state.q = '';
  $$('.pv-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  try { history.replaceState(null, '', `#${tab}`); } catch {}
  renderControls();
  renderList();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function chipRow(label, items, active, attr) {
  return `<div class="pv-chip-row" data-row="${attr}">
    <span class="pv-chip-label">${label}</span>
    ${items.map((it) => `<button type="button" class="pv-chip ${it.key === active ? 'on' : ''}" data-${attr}="${esc(it.key)}"${it.color ? ` data-color="1" style="--tc:${it.color}"` : ''}>${esc(it.name)}</button>`).join('')}
  </div>`;
}

function renderControls() {
  const box = $('#pvControls');
  const tab = state.tab;
  const searchPh = {
    items: '아이템 이름·설명 검색',
    gear: '장비 이름·부위·속성·능력치 검색',
    skills: '스킬 이름·직업·속성·설명 검색',
    chars: '신수 이름·패시브·설명 검색',
    minigames: '미니게임 이름·설명·종류 검색',
  }[tab];

  const parts = [];
  parts.push(`<div class="pv-search-row">
    <input class="pv-search" id="pvSearch" type="search" inputmode="search" autocomplete="off" placeholder="${searchPh}" value="${esc(state.q)}" aria-label="${searchPh}" />
    <span class="pv-count" id="pvCount"></span>
  </div>`);

  if (tab === 'gear') {
    parts.push(chipRow('부위', [{ key: 'all', name: '전체' }, ...SLOTS.map((s) => ({ key: s.key, name: s.name }))], state.gearSlot, 'slot'));
    parts.push(chipRow('등급', [
      { key: 'all', name: '전체' },
      ...RARITY_ORDER.map((k) => ({ key: k, name: RARITY[k].name, color: RARITY[k].color })),
      { key: 'unq', name: `✦ 유일 ${GEAR2_UNIQUE_COUNT}`, color: '#ffd166' },
    ], state.gearRar, 'rar'));
  } else if (tab === 'skills') {
    const clsKeys = Object.keys(CLASSES).filter((k) => k !== 'none');
    parts.push(chipRow('직업', [{ key: 'all', name: '전체' }, { key: 'common', name: '1부 공통' }, ...clsKeys.map((k) => ({ key: k, name: CLASSES[k].name, color: CLASSES[k].color }))], state.skCls, 'cls'));
    parts.push(chipRow('속성', [{ key: 'all', name: '전체' }, ...Object.keys(ELEMENTS).map((k) => ({ key: k, name: ELEMENTS[k].name, color: ELEMENTS[k].color }))], state.skEl, 'el'));
    parts.push(chipRow('등급', [{ key: 'all', name: '전체' }, ...['common', 'rare', 'hero', 'legend', 'myth'].map((k) => ({ key: k, name: RARITY[k].name, color: RARITY[k].color }))], state.skRar, 'rar'));
    parts.push(`<div class="pv-note">스킬 카드의 <b>▶ 이펙트 보기</b>를 누르면 실제 원정 필드의 스킬 연출(시전 의식·투사체·데미지 숫자)을 허수아비 3마리에게 그대로 재생합니다. 미리보기는 게임 세이브(<b>localStorage</b>)를 읽거나 쓰지 않습니다.</div>`);
  } else if (tab === 'chars') {
    parts.push(chipRow('등급', [
      { key: 'all', name: '전체' },
      { key: 'normal', name: '일반', color: TIER_COLOR.normal },
      { key: 'legend', name: '전설 신수', color: TIER_COLOR.legend },
      { key: 'transcendent', name: '초월 신수', color: TIER_COLOR.transcendent },
    ], state.charTier, 'tier'));
  } else if (tab === 'minigames') {
    parts.push(chipRow('난이도', [1, 2, 3, 4].map((t) => ({ key: String(t), name: `${t}단계` })), String(state.mgTier), 'mgtier'));
    parts.push(`<div class="pv-note">카드를 누르면 <b>본편 미니게임</b>을 그대로 실행합니다. 테스트 플레이는 게임 세이브(<b>localStorage</b>)를 읽거나 쓰지 않습니다.<span id="pvMgLast"></span></div>`);
  }
  box.innerHTML = parts.join('');

  // 검색
  const input = $('#pvSearch');
  if (input) {
    input.addEventListener('input', () => {
      state.q = norm(input.value);
      renderList();
    });
  }
  renderMgLast();
}

function onControlsClick(e) {
  const b = e.target.closest('.pv-chip');
  if (!b) return;
  const d = b.dataset;
  if (state.tab === 'gear') {
    if (d.slot) state.gearSlot = d.slot;
    if (d.rar) state.gearRar = d.rar;
  } else if (state.tab === 'skills') {
    if (d.cls) state.skCls = d.cls;
    if (d.el) state.skEl = d.el;
    if (d.rar) state.skRar = d.rar;
  } else if (state.tab === 'chars') {
    if (d.tier) state.charTier = d.tier;
  } else if (state.tab === 'minigames') {
    if (d.mgtier) state.mgTier = Number(d.mgtier);
  }
  // 칩 활성 표시 갱신
  $$('.pv-chip', $('#pvControls')).forEach((c) => {
    const keys = ['slot', 'rar', 'cls', 'el', 'tier', 'mgtier'];
    const which = keys.find((k) => c.dataset[k] !== undefined);
    if (!which) return;
    const cur = {
      slot: state.gearSlot, rar: state.tab === 'gear' ? state.gearRar : state.skRar,
      cls: state.skCls, el: state.skEl, tier: state.charTier, mgtier: String(state.mgTier),
    }[which];
    c.classList.toggle('on', c.dataset[which] === cur);
  });
  renderList();
}

function renderMgLast() {
  const el = $('#pvMgLast');
  if (!el) return;
  const m = state.lastMg;
  el.textContent = m
    ? ` 최근 테스트: ${MG_INFO[m.key].name} ${m.tier}단계 — ${m.win ? '성공 ✅' : '실패/중단'}.`
    : '';
}

/* =========================================================
   목록 렌더
   ========================================================= */
function renderList() {
  const main = $('#pvMain');
  const q = state.q;
  stopAllAtk();
  if (state.tab === 'items') main.innerHTML = renderItems(q);
  else if (state.tab === 'gear') main.innerHTML = renderGear(q);
  else if (state.tab === 'skills') main.innerHTML = renderSkills(q);
  else if (state.tab === 'chars') main.innerHTML = renderChars(q);
  else if (state.tab === 'minigames') main.innerHTML = renderMinigames(q);
  bindList();
}

/* ---------------- 1. 아이템 ---------------- */
function itemList(q) {
  return ITEMS.filter((it) => hit(q, [it.name, it.desc, it.id, '소모품', it.emoji]));
}
function renderItems(q) {
  const list = itemList(q);
  setCount(list.length, ITEMS.length, '종');
  if (!list.length) return `<div class="pv-empty">‘${esc(state.q)}’ 검색 결과가 없습니다.</div>`;
  return `<div class="pv-grid">${list.map((it) => `
    <div class="pv-card pv-item-card" data-item="${esc(it.id)}">
      <div class="pv-item-ico" style="border-color:${it.color}">
        <img src="${ITEM_ICON_ART[it.id] || ''}" alt="${esc(it.name)}" loading="lazy" decoding="async" />
        <span class="pv-item-emoji">${it.emoji}</span>
      </div>
      <div class="pv-name">${esc(it.name)}</div>
      <div class="pv-meta">
        <span class="pv-tag solid" style="--tc:#9fb0c4">소모품</span>
        <span>가격 ${it.price}G · 상한 ${ITEM_MAX}개</span>
      </div>
      <div class="pv-desc">${esc(it.desc)}</div>
    </div>`).join('')}</div>`;
}

/* ---------------- 2. 장비 ---------------- */
function gearList(q) {
  return GEAR.filter((g) => {
    if (state.gearSlot !== 'all' && g.slot !== state.gearSlot) return false;
    if (state.gearRar === 'unq') { if (!g.unique) return false; }
    else if (state.gearRar !== 'all' && g.rarity !== state.gearRar) return false;
    const elName = g.el ? (GEAR_ELEMENTS[g.el]?.name || '') : '';
    return hit(q, [g.name, g.rarity, gear2RarityLabel(g), SLOT_NAME[g.slot], elName, gearStatText(g, 1), g.id]);
  });
}
function renderGear(q) {
  const list = gearList(q);
  setCount(list.length, GEAR.length, '종');
  if (!list.length) return `<div class="pv-empty">조건에 맞는 장비가 없습니다.</div>`;
  return `<div class="pv-grid">${list.map((g) => {
    const r = RARITY[g.rarity];
    const el = g.el ? GEAR_ELEMENTS[g.el] : null;
    const art = g.art ? gear2Art(g) : '';
    const label = g.unique ? '✦ 유일' : r.name;
    return `
    <div class="pv-card pv-gear-card${g.unique ? ' pv-unique' : ''}" data-gear="${esc(g.id)}" style="--pv-rc:${r.color}">
      ${g.unique ? '<span class="pv-unique-badge">✦ 유일</span>' : ''}
      <div class="pv-gear-art">${art
        ? `<img src="${art}" alt="${esc(g.name)}" loading="lazy" decoding="async" />`
        : `<span style="font-size:36px">⚔️</span>`}</div>
      <div class="pv-name">${esc(g.name)}</div>
      <div class="pv-meta">
        <span class="pv-tag solid" style="--tc:${g.unique ? '#ffd166' : r.color}">${label}</span>
        <span class="pv-tag" style="--tc:#b7a6d6">${SLOT_NAME[g.slot] || g.slot}</span>
        ${el ? `<span class="pv-tag" style="--tc:${el.color}">${el.name}</span>` : ''}
      </div>
      <div class="pv-gear-stat">${esc(gearStatText(g, 1))}</div>
    </div>`;
  }).join('')}</div>`;
}

/* ---------------- 3. 스킬 ---------------- */
const SKILL_RARITIES = ['common', 'rare', 'hero', 'legend', 'myth'];
function skillList(q) {
  return SKILLS.filter((s) => {
    if (state.skCls === 'common') { if (s.cls !== 'all') return false; }
    else if (state.skCls !== 'all' && s.cls !== state.skCls) return false;
    if (state.skEl !== 'all' && s.element !== state.skEl) return false;
    if (state.skRar !== 'all' && s.rarity !== state.skRar) return false;
    const el = ELEMENTS[s.element];
    return hit(q, [s.name, s.desc, s.type, s.id, CLASS_LABEL(s.cls), el?.name || '', RARITY[s.rarity]?.name || '']);
  });
}
function renderSkills(q) {
  const list = skillList(q);
  setCount(list.length, SKILLS.length, '종');
  if (!list.length) return `<div class="pv-empty">조건에 맞는 스킬이 없습니다.</div>`;
  return `<div class="pv-grid">${list.map((s) => {
    const r = RARITY[s.rarity] || { name: s.rarity, color: '#9fb0c4' };
    const el = ELEMENTS[s.element] || { name: s.element, color: '#d8b384' };
    return `
    <div class="pv-card pv-skill-card" data-skill="${esc(s.id)}">
      <div class="pv-skill-head">
        <div class="pv-skill-ico" style="--pv-rc:${r.color}"><img src="${esc(s.icon)}" alt="" loading="lazy" decoding="async" /></div>
        <div class="pv-skill-title">
          <div class="pv-name">${esc(s.name)}</div>
          <div class="pv-meta">
            <span class="pv-tag solid" style="--tc:${r.color}">${esc(r.name)}</span>
            <span class="pv-tag tier">${SKILL_PARTS[s.part - 1] || `${s.part}부`}</span>
          </div>
        </div>
      </div>
      <div class="pv-meta">
        <span class="pv-tag" style="--tc:${el.color}">${esc(el.name)}</span>
        <span class="pv-tag" style="--tc:#b7a6d6">${esc(CLASS_LABEL(s.cls))}</span>
        <span class="pv-tag" style="--tc:#b7a6d6">${esc(s.type)}</span>
      </div>
      <div class="pv-skill-stat">${s.dmg > 0 ? `위력 ×${Number(s.dmg).toFixed(2)} · ` : ''}${s.hits}타 · 쿨 ${s.cd}턴</div>
      <div class="pv-desc">${esc(s.desc)}</div>
      <button type="button" class="pv-fx-open" data-fx="${esc(s.id)}" aria-label="${esc(s.name)} 스킬 이펙트 보기"><i>▶</i> 이펙트 보기</button>
    </div>`;
  }).join('')}</div>`;
}

/* ---------------- 4. 캐릭터 외형 ---------------- */
function charList(q) {
  return CHARS.filter((c) => {
    if (state.charTier !== 'all' && c.tier !== state.charTier) return false;
    return hit(q, [c.name, c.passive, c.desc, c.id, TIER_NAME[c.tier], c.ico]);
  });
}
function charCard(c) {
  const mul1 = charMul(c.id, 1);
  const mulMax = charMul(c.id, CHAR_MAX_LV);
  return `
  <div class="pv-card pv-char-card t-${c.tier}" data-char="${esc(c.id)}">
    <div class="pv-char-art"><img src="${charImg(c.id)}" alt="${esc(c.name)}" loading="lazy" decoding="async" /></div>
    <div class="pv-name">${c.ico} ${esc(c.name)}</div>
    <div class="pv-meta">
      <span class="pv-tag solid" style="--tc:${TIER_COLOR[c.tier]}">${CHAR_TIER[c.tier].label}</span>
      <span class="pv-tag" style="--tc:#b7a6d6">화면 크기 ×${charScale(c.id).toFixed(2)}</span>
    </div>
    <div class="pv-char-passive">${esc(c.passive)}</div>
    <div class="pv-char-mul">능력치 배율 Lv.1 ×${mul1.toFixed(2)} → Lv.${CHAR_MAX_LV} ×${mulMax.toFixed(2)}</div>
    <div class="pv-desc">${esc(c.desc)}</div>
  </div>`;
}
function atkPanel(id) {
  const c = CHAR_BY_ID[id];
  const frames = atkFrames[id];
  if (!c || !frames) return '';
  return `
  <div class="pv-atk t-${c.tier}" data-atk="${esc(id)}">
    <div class="pv-atk-head">
      <div class="pv-name">${c.ico} ${esc(c.name)}</div>
      <span class="pv-tag tier">${CHAR_TIER[c.tier].label}</span>
    </div>
    <div class="pv-atk-stage">
      <img class="pv-atk-img" src="${frames[0]}" alt="${esc(c.name)} 5컷 공격 모션" decoding="async" />
      <span class="pv-atk-cut">컷 1/5 · ${ATK_CUTS[0]}</span>
    </div>
    <div class="pv-atk-bar">
      <button type="button" class="pv-btn pv-atk-toggle" aria-pressed="false">▶ 재생</button>
      <button type="button" class="pv-btn pv-atk-reset">⟲ 처음</button>
      <span class="pv-frame-no">${frames.length}컷 · ${ATK_FRAME_MS}ms/컷 · 캔버스 ${atkFrameMeta.w}×${atkFrameMeta.h}</span>
    </div>
    <div class="pv-atk-strip">
      ${frames.map((f, i) => `
      <button type="button" class="pv-atk-thumb${i === 0 ? ' on' : ''}" data-i="${i}">
        <img src="${f}" alt="컷 ${i + 1}" loading="lazy" decoding="async" />
        <span>${i + 1}. ${ATK_CUTS[i]}</span>
      </button>`).join('')}
    </div>
  </div>`;
}
function renderChars(q) {
  const list = charList(q);
  const atkList = ATK_CHARS.map((id) => CHAR_BY_ID[id])
    .filter((c) => c && (!q || hit(q, [c.name, c.passive, c.desc, c.id, TIER_NAME[c.tier]]))
      && (state.charTier === 'all' || state.charTier === c.tier));
  setCount(list.length, CHARS.length, '종');
  const groups = ['normal', 'legend', 'transcendent'].map((tier) => {
    const rows = list.filter((c) => c.tier === tier);
    if (!rows.length) return '';
    return `
    <section class="pv-char-sec" data-tier="${tier}">
      <div class="pv-sec-head"><h2>${TIER_NAME[tier]}</h2><small>${CHAR_TIER[tier].base.toFixed(2)}배 기본 · 레벨마다 +${CHAR_TIER[tier].per.toFixed(2)}</small><span class="pv-sec-count">${rows.length}종</span></div>
      <div class="pv-grid">${rows.map(charCard).join('')}</div>
    </section>`;
  }).join('');
  const atkSec = atkList.length
    ? `<section class="pv-atk-sec">
        <div class="pv-sec-head"><h2>전설·초월 5컷 공격 모션</h2><small>프레임 시트 · 재생/일시정지 미리보기</small><span class="pv-sec-count">${atkList.length}종</span></div>
        <div class="pv-atk-grid">${atkList.map((c) => atkPanel(c.id)).join('')}</div>
      </section>`
    : '';
  if (!list.length && !atkList.length) return `<div class="pv-empty">‘${esc(state.q)}’ 검색 결과가 없습니다.</div>`;
  return `${groups || (list.length ? '' : `<div class="pv-empty">‘${esc(state.q)}’ 검색 결과가 없습니다.</div>`)}${atkSec}`;
}

/* ---------------- 5. 미니게임 ---------------- */
function mgList(q) {
  return MG_KEYS.filter((k) => {
    const i = MG_INFO[k];
    return hit(q, [i.name, i.desc, MG_KIND[k] || '', i.hints.join(' '), k]);
  });
}
function renderMinigames(q) {
  const list = mgList(q);
  const tier = state.mgTier;
  setCount(list.length, MG_KEYS.length, '종');
  if (!list.length) return `<div class="pv-empty">‘${esc(state.q)}’ 검색 결과가 없습니다.</div>`;
  return `<div class="pv-grid">${list.map((k) => {
    const i = MG_INFO[k];
    const kind = MG_KIND[k] || '미니게임';
    const kc = MG_KIND_COLOR[kind] || '#b7a6d6';
    const limit = i.limits[tier - 1];
    return `
    <button type="button" class="pv-card pv-mg-card" data-mg="${esc(k)}" data-mg-name="${esc(i.name)}" aria-label="${esc(i.name)} ${tier}단계 테스트 플레이">
      <div class="pv-mg-top">
        <span class="pv-mg-emoji">${i.emoji}</span>
        <span class="pv-name">${esc(i.name)}</span>
      </div>
      <div class="pv-meta"><span class="pv-tag" style="--tc:${kc}">${kind}</span><span class="pv-tag tier">${tier}단계</span></div>
      <div class="pv-desc">${esc(i.desc)}</div>
      <div class="pv-mg-limit">힌트: ${esc(i.hints[tier - 1])}</div>
      <div class="pv-mg-foot"><span class="pv-mg-limit">제한 ${limit}초</span><span class="pv-mg-play">▶ 테스트</span></div>
    </button>`;
  }).join('')}</div>`;
}

function setCount(shown, total, unit) {
  const el = $('#pvCount');
  if (el) el.textContent = shown === total ? `총 ${total}${unit}` : `${shown} / ${total}${unit}`;
}

/* =========================================================
   5컷 공격 모션 미리보기 (재생/일시정지)
   ========================================================= */
function atkPanelEl(id) { return $(`.pv-atk[data-atk="${id}"]`); }
function setAtkFrame(id, idx) {
  const panel = atkPanelEl(id);
  const frames = atkFrames[id];
  if (!panel || !frames) return;
  const i = ((idx % frames.length) + frames.length) % frames.length;
  const img = $('.pv-atk-img', panel);
  if (img) {
    const next = frames[i];
    if (img.getAttribute('src') !== next) img.src = next;
  }
  const cut = $('.pv-atk-cut', panel);
  if (cut) cut.textContent = `컷 ${i + 1}/${frames.length} · ${ATK_CUTS[i]}`;
  $$('.pv-atk-thumb', panel).forEach((t, j) => t.classList.toggle('on', j === i));
  const cur = atkTimers.get(id) || { timer: null, idx: 0, playing: false };
  cur.idx = i;
  atkTimers.set(id, cur);
}
function stopAtk(id) {
  const cur = atkTimers.get(id);
  if (!cur) return;
  if (cur.timer) { clearInterval(cur.timer); cur.timer = null; }
  cur.playing = false;
  const panel = atkPanelEl(id);
  const btn = panel && $('.pv-atk-toggle', panel);
  if (btn) { btn.classList.remove('on'); btn.textContent = '▶ 재생'; btn.setAttribute('aria-pressed', 'false'); }
}
function stopAllAtk() {
  for (const id of Array.from(atkTimers.keys())) stopAtk(id);
}
function toggleAtk(id) {
  const cur = atkTimers.get(id) || { timer: null, idx: 0, playing: false };
  atkTimers.set(id, cur);
  const panel = atkPanelEl(id);
  if (!panel) return;
  const btn = $('.pv-atk-toggle', panel);
  if (cur.playing) { stopAtk(id); return; }
  cur.playing = true;
  if (btn) { btn.classList.add('on'); btn.textContent = '⏸ 일시정지'; btn.setAttribute('aria-pressed', 'true'); }
  cur.timer = setInterval(() => {
    const c = atkTimers.get(id);
    if (!c || !c.playing) return;
    setAtkFrame(id, (c.idx + 1) % atkFrames[id].length);
  }, ATK_FRAME_MS);
}

/* =========================================================
   v21: 스킬 임팩트 미리보기 모달
   — 실제 원정 필드(fieldRpg.js)의 스킬 시전 로직·이펙트·잔디 배경을 그대로 캔버스에 재생한다.
   — 모달이 닫히거나 탭이 바뀌면 RAF 루프·자동 반복 타이머·이벤트 리스너를 모두 정리한다.
   ========================================================= */
const FX_RARITY_RANK = { common: 1, rare: 1, hero: 2, legend: 3, myth: 4 };

function fxSkillById(id) { return SKILLS.find((s) => s.id === id) || null; }
function fxSetMsg(text) { const el = $('#pvFxMsg'); if (el) el.textContent = text || ''; }
function fxCharChipHtml(cur) {
  return FX_CHARS.map((c) => `<button type="button" class="pv-fx-char t-${c.tier}${c.id === cur ? ' on' : ''}" data-char="${esc(c.id)}" data-tier="${esc(c.tier)}" aria-pressed="${c.id === cur}">${c.ico} ${esc(c.name)}<small>${FX_CHAR_TIER[c.tier] || ''}</small></button>`).join('');
}

function openSkillFx(skillId) {
  const sk = fxSkillById(skillId);
  if (!sk) return;
  closeSkillFx();
  const r = RARITY[sk.rarity] || { name: sk.rarity, color: '#9fb0c4' };
  const el = ELEMENTS[sk.element] || { name: sk.element, color: '#d8b384' };
  const rank = FX_RARITY_RANK[sk.rarity] || 1;
  const cur = FX_CHARS.some((c) => c.id === fxState.charId) ? fxState.charId : FX_CHARS[0].id;
  const overlay = $('#overlay');
  const wrap = document.createElement('div');
  wrap.className = 'pv-fx-wrap';
  wrap.id = 'pvFxModal';
  wrap.innerHTML = `
    <div class="pv-fx-card" role="dialog" aria-modal="true" aria-label="${esc(sk.name)} 스킬 이펙트 미리보기" data-fx-skill="${esc(sk.id)}" data-fx-rank="${rank}">
      <div class="pv-fx-head">
        <div class="pv-skill-ico" style="--pv-rc:${r.color}"><img src="${esc(sk.icon)}" alt="" draggable="false" /></div>
        <div class="pv-fx-title">
          <div class="pv-fx-name">${esc(sk.name)}</div>
          <div class="pv-meta">
            <span class="pv-tag solid" style="--tc:${r.color}">${esc(r.name)}</span>
            <span class="pv-tag" style="--tc:${el.color}">${esc(el.name)}</span>
            <span class="pv-tag" style="--tc:#b7a6d6">${esc(CLASS_LABEL(sk.cls))}</span>
            <span class="pv-tag" style="--tc:#b7a6d6">${esc(sk.type)}</span>
          </div>
        </div>
        <button type="button" class="pv-fx-x" aria-label="닫기">✕</button>
      </div>
      <div class="pv-fx-rankbar">
        <span class="pv-fx-rankbadge" style="--tc:${r.color}">등급 <b>${esc(r.name)}</b> · 연출 <b>R${rank}</b></span>
        <span class="pv-fx-rankdesc">${FX_RANK_DESC[rank] || ''}</span>
      </div>
      <div class="pv-fx-stage" id="pvFxStage">
        <canvas class="pv-fx-canvas" id="pvFxCanvas" aria-label="${esc(sk.name)} 인게임 스킬 이펙트"></canvas>
        <span class="pv-fx-stage-tag">실제 원정 필드 연출</span>
      </div>
      <div class="pv-fx-chars" role="group" aria-label="시전자 선택">
        <span class="pv-chip-label">시전자</span>
        ${fxCharChipHtml(cur)}
      </div>
      <div class="pv-fx-ctrl">
        <button type="button" class="pv-btn pv-fx-replay">⟲ 다시 재생</button>
        <button type="button" class="pv-btn pv-fx-auto" aria-pressed="false">🔁 자동 반복</button>
        <button type="button" class="pv-btn pv-fx-close">닫기</button>
      </div>
      <div class="pv-fx-info">
        <span class="pv-fx-stat">${sk.dmg > 0 ? `위력 ×${Number(sk.dmg).toFixed(2)} · ` : ''}${sk.hits}타 · 쿨 ${sk.cd}턴</span>
        <span class="pv-fx-msg" id="pvFxMsg">허수아비 3마리 (근접 · 중거리 · 주변)</span>
      </div>
      <div class="pv-desc pv-fx-desc">${esc(sk.desc)}</div>
    </div>`;
  overlay.append(wrap);
  document.body.classList.add('pv-fx-lock');
  fxState.open = true;
  fxState.skillId = skillId;
  fxState.auto = false;
  fxState.charId = cur;

  const canvas = $('#pvFxCanvas', wrap);
  const started = startSkillPreview({ canvas, skillId, charId: cur });
  if (!started) { closeSkillFx(); return; }

  /* 다시 재생 */
  $('.pv-fx-replay', wrap).addEventListener('click', () => { replaySkillPreview(); fxRestartAuto(); });
  /* 자동 반복 (2.3초 간격) */
  $('.pv-fx-auto', wrap).addEventListener('click', () => fxSetAuto(!fxState.auto));
  /* 닫기 */
  $('.pv-fx-x', wrap).addEventListener('click', closeSkillFx);
  $('.pv-fx-close', wrap).addEventListener('click', closeSkillFx);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSkillFx(); });
  /* 시전자 변경 — 즉시 반영 */
  $$('.pv-fx-char', wrap).forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.char;
    if (!id || id === fxState.charId) return;
    fxState.charId = id;
    $$('.pv-fx-char', wrap).forEach((x) => { const on = x.dataset.char === id; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    setSkillPreviewChar(id);
    fxRestartAuto();
  }));
  /* ESC 닫기 */
  fxState.keyHandler = (e) => { if (e.key === 'Escape') { e.preventDefault(); closeSkillFx(); } };
  document.addEventListener('keydown', fxState.keyHandler);
  /* 창 크기 변경 → 캔버스·허수아비 재배치 */
  fxState.resizeHandler = () => { resizeSkillPreview(); };
  window.addEventListener('resize', fxState.resizeHandler);
}

function fxSetAuto(on) {
  fxState.auto = !!on;
  const btn = $('#pvFxModal .pv-fx-auto');
  if (btn) { btn.classList.toggle('on', fxState.auto); btn.setAttribute('aria-pressed', String(fxState.auto)); }
  if (fxState.autoTimer) { clearInterval(fxState.autoTimer); fxState.autoTimer = null; }
  if (fxState.auto) {
    fxState.autoTimer = setInterval(() => { if (fxState.open) replaySkillPreview(); }, FX_AUTO_MS);
  }
}
function fxRestartAuto() { if (fxState.auto) fxSetAuto(true); }

function closeSkillFx() {
  if (fxState.autoTimer) { clearInterval(fxState.autoTimer); fxState.autoTimer = null; }
  fxState.auto = false;
  if (fxState.keyHandler) { document.removeEventListener('keydown', fxState.keyHandler); fxState.keyHandler = null; }
  if (fxState.resizeHandler) { window.removeEventListener('resize', fxState.resizeHandler); fxState.resizeHandler = null; }
  stopSkillPreview();
  const wrap = $('#pvFxModal');
  if (wrap) wrap.remove();
  document.body.classList.remove('pv-fx-lock');
  fxState.open = false;
  fxState.skillId = null;
}

/* =========================================================
   이벤트 바인딩
   ========================================================= */
function bindList() {
  const main = $('#pvMain');
  // 스킬 카드 → 이펙트 미리보기 모달
  $$('.pv-fx-open', main).forEach((b) => {
    b.addEventListener('click', (e) => { e.stopPropagation(); openSkillFx(b.dataset.fx); });
  });
  // 5컷 공격 모션
  $$('.pv-atk', main).forEach((panel) => {
    const id = panel.dataset.atk;
    const cur = atkTimers.get(id) || { timer: null, idx: 0, playing: false };
    atkTimers.set(id, cur);
    const toggle = $('.pv-atk-toggle', panel);
    if (toggle) toggle.addEventListener('click', () => toggleAtk(id));
    const reset = $('.pv-atk-reset', panel);
    if (reset) reset.addEventListener('click', () => { stopAtk(id); setAtkFrame(id, 0); });
    $$('.pv-atk-thumb', panel).forEach((t) => {
      t.addEventListener('click', () => { stopAtk(id); setAtkFrame(id, Number(t.dataset.i) || 0); });
    });
  });
  // 미니게임 카드 → 바로 플레이
  $$('.pv-mg-card', main).forEach((card) => {
    card.addEventListener('click', () => startMinigame(card.dataset.mg));
  });
}

async function startMinigame(key) {
  if (state.mgBusy || !MG_INFO[key]) return;
  state.mgBusy = true;
  state.lastMg = null;
  renderMgLast();
  try {
    const res = await playMinigame({ type: key, tier: state.mgTier, bonusTime: 0, autoClose: 500 });
    state.lastMg = { key: res.type || key, tier: res.tier || state.mgTier, win: !!res.win };
  } catch (err) {
    console.error(err);
    state.lastMg = { key, tier: state.mgTier, win: false };
  } finally {
    state.mgBusy = false;
    renderMgLast();
  }
}

/* =========================================================
   부트스트랩
   ========================================================= */
function boot() {
  const buttons = $$('.pv-tab');
  buttons.forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  $('#pvControls').addEventListener('click', onControlsClick);
  const initial = (location.hash || '').replace('#', '');
  const tab = TABS.includes(initial) ? initial : 'items';
  stopAllAtk();
  state.tab = tab;
  state.q = '';
  buttons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  renderControls();
  renderList();

  // 검증용 읽기 전용 훅 (쓰기·저장 없음)
  window.__pv = {
    state,
    tabs: TABS,
    setTab,
    counts: () => ({
      items: ITEMS.length, gear: GEAR.length, skills: SKILLS.length, chars: CHARS.length,
      atkChars: Object.keys(atkFrames).length, minigames: MG_KEYS.length,
      gearUnique: GEAR.filter((g) => g.unique).length, skillsListed: SKILLS.length,
    }),
    atk: (id) => atkTimers.get(id) ? { idx: atkTimers.get(id).idx, playing: atkTimers.get(id).playing } : null,
    fx: () => skillPreviewInfo(),
    fxState: () => ({ open: fxState.open, skillId: fxState.skillId, charId: fxState.charId, auto: fxState.auto }),
    openFx: (id) => openSkillFx(id),
    closeFx: () => closeSkillFx(),
  };
  document.documentElement.dataset.pvReady = '1';
  console.info(`[preview] ready · items ${ITEMS.length} · gear ${GEAR.length} · skills ${SKILLS.length} · chars ${CHARS.length} · minigames ${MG_KEYS.length}`);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
