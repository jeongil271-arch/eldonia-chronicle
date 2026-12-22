import { h, icon, sleep, rand, clamp, popText } from '../core/util.js?v=20261222_25';
import { sfx } from '../core/audio.js?v=20261222_25';
import { state, playerStats, itemCount, useItemCount } from '../core/state.js?v=20261222_25';
import { SKILL_BY_ID, skillCd, ELEMENTS } from '../data/skills.js?v=20261222_25';
import { monName } from '../data/stages.js?v=20261222_25';
import { charImg, charScale, CHAR_BY_ID } from '../data/chars.js?v=20261222_25';
import { playMinigame } from '../minigames/index.js?v=20261222_25';
import { toast } from '../core/ui.js?v=20261222_25';
import { monArt, heroFacingClass, monFacingClass } from '../art.js?v=20261222_25';
import { enemySlots } from '../ui/arena.js?v=20261222_25';

/* 전투 연출과 턴 진행. run 객체를 직접 갱신한다. */
export async function runBattle({ run, enemies: enemyDefs, boss = false, arenaSlot, stage, gimmick = 'none' }) {
  const stats = playerStats();
  const arena = arenaSlot;
  arena.innerHTML = '';
  const fx = h('div', { class: 'fx-layer' });
  const heroSprite = h('div', { class: 'sprite' }, [h('img', { src: charImg(state.char), alt: '', class: heroFacingClass(state.char) })]);
  const heroHp = h('i', { style: 'width:100%' });
  const heroTxt = h('div', { class: 'hp-txt' });
  const heroFig = h('div', { class: 'fighter hero', style: `--cs:${charScale(state.char)}` }, [
    heroSprite,
    h('div', { class: 'nm', text: (CHAR_BY_ID[state.char] || {}).name || '용사' }),
    h('div', { class: 'hp-bar' }, [heroHp, heroTxt]),
  ]);
  /* 출몰 마릿수만큼 개체를 전부 무대에 세운다 (2마리 · 3마리 · 보스+부하) */
  const fighterRow = h('div', { class: 'arena-fighters' });
  const enemyGroup = h('div', { class: 'enemy-group' });
  const groupLabel = h('div', { class: 'enemy-group-label' });
  const badge = h('div', { class: 'mg-intro-badge', html: `${icon('i-dice')}<span>미니게임으로 필살기 준비!</span>` });
  fighterRow.append(heroFig, enemyGroup, groupLabel);
  arena.append(fx, badge, h('div', { class: 'stage-floor' }), fighterRow);

  const enemies = enemyDefs.map((def, i) => {
    const pf = stage > 50 ? 6.5 : stage > 26 ? 2.6 : 1;   // 2·3부 난이도 계수
    const bossUnit = boss && i === 0;
    const baseHp = (30 + stage * 8) * pf * (bossUnit ? 1.85 : 1) * (i === 0 ? 1 : 0.8);
    return {
      name: monName(def),
      art: def,
      bossUnit,
      hp: Math.round(baseHp),
      maxHp: Math.round(baseHp),
      /* 부하가 둘 이상이면 뒤쪽 부하의 공격력을 낮춰 3마리 전투의 난이도 급등을 막는다 */
      atk: Math.round((4 + stage * 0.95) * pf * (bossUnit ? 1.28 : 1) * (i >= 2 ? 0.7 : 1)),
      def: gimmick === 'armor' ? 0.35 : 0,
      eva: gimmick === 'tailwind' ? 0.15 : 0,
      alive: true,
    };
  });

  if (enemies.some((e) => e.bossUnit)) enemyGroup.classList.add('has-boss');
  const enemyArt = (art) => `<img class="${monFacingClass(art)}" src="${monArt(art)}" alt="" draggable="false">`;

  /* 개체별 DOM — 쓰러지면 그 개체만 기절 연출 후 퇴장한다 */
  const nodes = enemies.map((e, i) => {
    const sprite = h('div', { class: `sprite ${e.bossUnit ? 'boss' : ''}` });
    sprite.innerHTML = enemyArt(e.art);
    if (e.bossUnit) sprite.append(h('span', { class: 'crown-badge', html: icon('i-crown') }));
    const bar = h('i', { style: 'width:100%' });
    const barTxt = h('div', { class: 'hp-txt' });
    const nm = h('div', { class: 'nm', text: e.name });
    const root = h('div', { class: 'fighter enemy', dataset: { i } }, [
      sprite, nm, h('div', { class: 'hp-bar' }, [bar, barTxt]),
    ]);
    enemyGroup.append(root);
    return { root, bar, barTxt, nm, e };
  });

  function layoutEnemies() {
    const alive = enemies.filter((e) => e.alive);
    /* 기절 연출이 끝나기 전(gone)까지는 자리를 지켜, 쓰러지는 순간 나머지가 덜컥 커지지 않게 한다 */
    const visible = nodes.filter((n) => !n.root.classList.contains('gone'));
    const count = Math.max(1, Math.min(4, visible.length));
    fighterRow.classList.remove('n1', 'n2', 'n3', 'n4');
    fighterRow.classList.add(`n${count}`);
    /* 남은 개체 순서대로 삼각/대각 포진 자리를 다시 잡는다 (쓰러지면 뒤·옆이 앞으로) */
    const slots = enemySlots(visible.map((n) => n.e));
    nodes.forEach((n) => { n.root.dataset.slot = ''; });
    visible.forEach((n, i) => { n.root.dataset.slot = slots[i] || ''; });
    /* 3마리 이상은 이름표 대신 통합 이름 + 개별 미니 HP바 */
    const named = visible.length <= 2;
    nodes.forEach((n) => {
      n.nm.style.display = named ? '' : 'none';
      n.barTxt.style.display = named ? '' : 'none';
      n.root.classList.toggle('dead', !n.e.alive);
      n.root.classList.toggle('target', n.e.alive && n.e === alive[0]);
    });
    if (named) {
      groupLabel.textContent = '';
      groupLabel.classList.add('hidden');
    } else {
      const main = alive[0] || enemies[0];
      groupLabel.textContent = `${main.name} 외 ${alive.length - 1}마리`;
      groupLabel.classList.remove('hidden');
    }
  }

  function refresh() {
    nodes.forEach((n) => {
      const pct = Math.max(0, n.e.hp / n.e.maxHp) * 100;
      n.bar.style.width = `${pct}%`;
      n.barTxt.textContent = `${Math.max(0, Math.round(n.e.hp))} / ${n.e.maxHp}`;
    });
    layoutEnemies();
  }
  function syncPlayer() {
    const pct = clamp(run.hp / run.maxHp, 0, 1);
    heroHp.style.width = `${pct * 100}%`;
    heroTxt.textContent = `${Math.max(0, Math.round(run.hp))} / ${Math.round(run.maxHp)}`;
    heroHp.parentElement.style.setProperty('--p', pct);
  }

  let cancelled = false;
  let ultReady = false;
  const cds = state.skills.slots.map(() => 0);
  refresh();
  syncPlayer();

  /* 상태이상 */
  const statuses = new Set(run.status || []);
  if (gimmick === 'chill') statuses.add('chill');
  if (gimmick === 'burn') statuses.add('burn');
  if (gimmick === 'tailwind') statuses.add('tailwind');
  run.status = [...statuses];

  const aliveEnemies = () => enemies.filter((e) => e.alive);

  function damageEnemy(e, dmg, { crit = false, pen = 0, fixed = false } = {}) {
    const defCut = fixed ? 0 : Math.max(0, (e.def || 0) - pen);
    let val = dmg * (1 - defCut);
    if (!fixed && Math.random() < (e.eva || 0)) {
      popText(fx, 'MISS', 'miss');
      return 0;
    }
    if (crit) val *= 1.7;
    val = Math.max(1, Math.round(val));
    e.hp -= val;
    popText(fx, `${crit ? '💥 ' : ''}${val}`, crit ? 'crit' : '');
    if (crit) sfx.crit(); else sfx.hit();
    if (e.hp <= 0) {
      e.hp = 0; e.alive = false;
      const n = nodes[enemies.indexOf(e)];
      if (n) {
        n.root.classList.add('ko');
        setTimeout(() => { n.root.classList.add('gone'); layoutEnemies(); }, 560);
      }
    }
    refresh();
    return val;
  }

  /* v12: 스킬 등급(일반·희귀 1 / 영웅 2 / 전설 3 / 초월 4) 연출 — 보드 전투도 같은 격차를 보여준다 */
  const FX_RANK = { common: 1, rare: 1, hero: 2, legend: 3, myth: 4 };
  function fxFor(kind, rank = 1, elKey = null) {
    const col = elKey ? (ELEMENTS[elKey]?.color || '#ffe58a') : '#ffe58a';
    const el = h('div', { class: `fx fx-${kind} fx-r${rank}`, style: `--c:${col}` });
    fx.append(el);
    setTimeout(() => el.remove(), 900);
    if (rank >= 2) {
      const ring = h('div', { class: 'fx fx-ringwave', style: `--c:${col}` });
      fx.append(ring); setTimeout(() => ring.remove(), 900);
    }
    if (rank >= 3) {
      const mc = h('div', { class: 'fx fx-magic', style: `--c:${col}` });
      const au = h('div', { class: 'fx fx-aura', style: `--c:${col}` });
      fx.append(mc, au);
      setTimeout(() => { mc.remove(); au.remove(); }, 1200);
      arena.classList.add('shake');
      setTimeout(() => arena.classList.remove('shake'), 340);
    }
    if (rank >= 4) {
      const dim = h('div', { class: 'fx fx-cine' });
      const fl = h('div', { class: 'fx fx-flash', style: `--c:${col}` });
      fx.append(dim, fl);
      setTimeout(() => { dim.remove(); fl.remove(); }, 1500);
      arena.classList.remove('shake');
      void arena.offsetWidth;
      arena.classList.add('shake-strong');
      setTimeout(() => arena.classList.remove('shake-strong'), 520);
    }
  }

  async function castSkill(slot) {
    const id = state.skills.slots[slot];
    const s = SKILL_BY_ID[id];
    if (!s) return;
    const lv = state.skills.owned[id] || 1;
    cds[slot] = skillCd(s, lv, statuses.has('chill'));
    const fxRank = FX_RANK[s.rarity] || 1;
    fxFor(s.fx === 'lightning' ? 'bolt' : s.fx === 'meteor' ? 'meteor' : s.fx === 'ice' ? 'ice' : s.type === '회복' || s.fx === 'heal' ? 'heal' : s.type === '보조' ? 'burst' : 'slash', fxRank, s.element);
    if (fxRank >= 4) { setTimeout(() => fxFor('burst', fxRank, s.element), 140); setTimeout(() => fxFor('nova', fxRank, s.element), 300); }
    if (fxRank >= 3) setTimeout(() => fxFor('burst', fxRank, s.element), 160);
    if (s.type === '회복') {
      run.hp = Math.min(run.maxHp, run.hp + run.maxHp * 0.22);
      popText(fx, `+${Math.round(run.maxHp * 0.22)}`, 'heal');
      sfx.heal(); syncPlayer();
      if (s.fx === 'purify') statuses.clear();
      return;
    }
    if (s.type === '보조') {
      run.buff = s.fx === 'haste' ? 1.3 : 1;
      run.shield = s.fx === 'shield' ? 2 : 0;
      if (s.fx === 'purify') statuses.clear();
      sfx.reward();
      return;
    }
    const targets = s.type === '단일' ? aliveEnemies().slice(0, 1) : aliveEnemies();
    for (const e of targets) {
      damageEnemy(e, stats.atk * s.dmg * stats.skillDmg * run.buff, { crit: Math.random() * 100 < stats.crit + 5 });
      await sleep(90);
    }
  }

  async function playerTurn(turn) {
    if (run.shield) run.shield--;
    // 스킬 발동
    for (let i = 0; i < cds.length; i++) {
      if (state.skills.slots[i] && cds[i] <= 0) {
        await castSkill(i);
        await sleep(180);
        break;
      }
    }
    if (!aliveEnemies().length) return;
    // 기본 공격
    const target = aliveEnemies()[0];
    fxFor('burst');
    damageEnemy(target, stats.atk * run.buff, { crit: Math.random() * 100 < stats.crit });
    await sleep(240);
  }

  async function enemyTurn() {
    const alive = aliveEnemies();
    if (!alive.length) return;
    for (const e of alive) {
      let dmg = e.atk * rand(0.88, 1.12);
      if (statuses.has('curse')) dmg *= 1.15;
      if (run.shield) dmg *= 0.65;
      dmg *= 1 - stats.red;
      dmg = Math.max(1, Math.round(dmg));
      run.hp -= dmg;
      popText(fx, `-${dmg}`);
      arena.classList.add('shake');
      setTimeout(() => arena.classList.remove('shake'), 340);
      sfx.hit();
      syncPlayer();
      await sleep(260);
      if (run.hp <= 0) break;
    }
    if (statuses.has('burn')) {
      const burn = Math.max(1, Math.round(run.maxHp * 0.02));
      run.hp -= burn;
      popText(fx, `🔥 ${burn}`);
      syncPlayer();
      await sleep(200);
    }
    for (let i = 0; i < cds.length; i++) cds[i] = Math.max(0, cds[i] - 1);
  }

  /* 미니게임 → 필살기 */
  async function minigamePhase() {
    const info = await playMinigame({ tier: run.tier || 1, bonusTime: stats.mgBonus });
    if (info.win) {
      ultReady = true;
      fxFor('meteor');
      await sleep(220);
      const targets = aliveEnemies();
      for (const e of targets) damageEnemy(e, stats.atk * 3.2, { crit: true, fixed: true });
      toast('⚡ <b>필살기 발동!</b> 전장을 쓸어버렸어요');
      await sleep(420);
    }
  }

  syncPlayer();
  await sleep(320);
  const wantsMinigame = boss || Math.random() < 0.42;
  if (!wantsMinigame || window.__skipMg) badge.remove();
  let turn = 1;
  if (wantsMinigame && !window.__skipMg) await minigamePhase();
  while (!cancelled && run.hp > 0 && aliveEnemies().length) {
    await playerTurn(turn);
    if (!aliveEnemies().length) break;
    await sleep(220);
    await enemyTurn();
    if (run.hp <= 0) break;
    turn++;
    await sleep(140);
    if (turn > 40) break;
  }

  const win = aliveEnemies().length === 0 && run.hp > 0;
  if (!win && run.hp <= 0) {
    // 부활의 깃털 자동 사용
    if (itemCount('feather') > 0) {
      useItemCount('feather');
      run.hp = Math.round(run.maxHp * 0.5);
      syncPlayer();
      popText(fx, '🪶 부활!', 'heal');
      await sleep(600);
      const alive = aliveEnemies();
      for (const e of alive) damageEnemy(e, stats.atk * 2.5, { fixed: true });
      await sleep(400);
      return { win: aliveEnemies().length === 0, reviving: true };
    }
    return { win: false };
  }
  return { win: true };
}

export function arenaIdleHTML(charName) {
  return `<div class="arena-empty"><div>
    <div style="font-size:22px;margin-bottom:2px">🎲</div>
    주사위를 굴려 <b>${charName}</b>의 모험을 시작하세요<br>
    <span style="font-size:11px;opacity:.8">전투 칸에서 몬스터와 맞닥뜨립니다</span>
  </div></div>`;
}
