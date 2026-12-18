import { h, icon, sleep, ri, rand, clamp, popText } from '../core/util.js?v=20261218_3';
import { sfx } from '../core/audio.js?v=20261218_3';
import { state, playerStats, itemCount, useItemCount } from '../core/state.js?v=20261218_3';
import { SKILL_BY_ID, skillCd } from '../data/skills.js?v=20261218_3';
import { monName } from '../data/stages.js?v=20261218_3';
import { charImg, CHAR_BY_ID } from '../data/chars.js?v=20261218_3';
import { playMinigame } from '../minigames/index.js?v=20261218_3';
import { toast } from '../core/ui.js?v=20261218_3';
import { monArt } from '../art.js?v=20261218_3';

/* 전투 연출과 턴 진행. run 객체를 직접 갱신한다. */
export async function runBattle({ run, enemies: enemyDefs, boss = false, arenaSlot, stage, gimmick = 'none' }) {
  const stats = playerStats();
  const arena = arenaSlot;
  arena.innerHTML = '';
  const fx = h('div', { class: 'fx-layer' });
  const heroSprite = h('div', { class: 'sprite' }, [h('img', { src: charImg(state.char), alt: '' })]);
  const heroHp = h('i', { style: 'width:100%' });
  const heroTxt = h('div', { class: 'hp-txt' });
  const heroFig = h('div', { class: 'fighter hero' }, [
    heroSprite,
    h('div', { class: 'nm', text: (CHAR_BY_ID[state.char] || {}).name || '용사' }),
    h('div', { class: 'hp-bar' }, [heroHp, heroTxt]),
  ]);
  const enemyBox = h('div', { class: 'fighter enemy' });
  const badge = h('div', { class: 'mg-intro-badge', html: `${icon('i-dice')}<span>미니게임으로 필살기 준비!</span>` });
  arena.append(fx, badge, h('div', { class: 'stage-floor' }), h('div', { class: 'arena-fighters' }, [heroFig, enemyBox]));

  const enemies = enemyDefs.map((def, i) => {
    const lv = stage + ri(0, 2);
    const pf = stage > 50 ? 6.5 : stage > 26 ? 2.6 : 1;   // 2·3부 난이도 계수
    const baseHp = (30 + stage * 8) * pf * (boss ? 1.85 : 1) * (i === 0 ? 1 : 0.8);
    return {
      name: boss && i === 0 ? monName(def) : monName(def),
      art: def,
      hp: Math.round(baseHp),
      maxHp: Math.round(baseHp),
      atk: Math.round((4 + stage * 0.95) * pf * (boss ? 1.28 : 1)),
      def: gimmick === 'armor' ? 0.35 : 0,
      eva: gimmick === 'tailwind' ? 0.15 : 0,
      alive: true,
    };
  });

  const enemyArt = (art) => `<img src="${monArt(art)}" alt="" draggable="false">`;
  function renderEnemies() {
    enemyBox.innerHTML = '';
    const alive = enemies.filter((e) => e.alive);
    const main = alive[0] || enemies[enemies.length - 1];
    if (!main) return;
    const sprite = h('div', { class: `sprite ${boss ? 'boss' : ''} ${main.alive === false ? 'down' : ''}` });
    sprite.innerHTML = enemyArt(main.art);
    if (boss) sprite.append(h('span', { class: 'crown-badge', html: icon('i-crown') }));
    const bar = h('div', { class: 'hp-bar' }, [
      h('i', { style: `width:${(main.hp / main.maxHp) * 100}%` }),
      h('div', { class: 'hp-txt', text: `${Math.max(0, main.hp)} / ${main.maxHp}` }),
    ]);
    enemyBox.append(...[
      sprite,
      h('div', { class: 'nm', text: main.name || monName(main.art) }),
      alive.length > 1 ? h('div', { class: 'lvchip', text: `외 ${alive.length - 1}마리` }) : null,
      bar,
    ].filter(Boolean));
    enemyBox.classList.toggle('down', !main.alive);
    enemyBox.dataset.hp = String(main.hp);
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
  renderEnemies();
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
    if (e.hp <= 0) { e.hp = 0; e.alive = false; }
    renderEnemies();
    return val;
  }

  function fxFor(kind) {
    const el = h('div', { class: `fx fx-${kind}` });
    fx.append(el);
    setTimeout(() => el.remove(), 700);
  }

  async function castSkill(slot) {
    const id = state.skills.slots[slot];
    const s = SKILL_BY_ID[id];
    if (!s) return;
    const lv = state.skills.owned[id] || 1;
    cds[slot] = skillCd(s, lv, statuses.has('chill'));
    fxFor(s.fx === 'lightning' ? 'bolt' : s.fx === 'meteor' ? 'meteor' : s.fx === 'ice' ? 'ice' : s.type === '회복' || s.fx === 'heal' ? 'heal' : s.type === '보조' ? 'burst' : 'slash');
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
