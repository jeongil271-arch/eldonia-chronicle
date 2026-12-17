/* 14종 미니게임 · 4단계 난이도
   각 게임은 (host, tier, api) 를 받아 보드를 그리고, api.win/api.lose 로 끝낸다. */
import { h, icon, pick, ri, shuffle, sleep, clamp } from '../core/util.js?v=20261218_2';
import { openModal } from '../core/ui.js?v=20261218_2';
import { sfx } from '../core/audio.js?v=20261218_2';

export const MG_KEYS = ['mine', 'math', 'pairs', 'seq', 'color', 'mole', 'simon', 'odd', 'arrow', 'luck3', 'beat', 'sudoku', 'shape', 'pipe'];

export const MG_INFO = {
  mine: { emoji: '💣', name: '미니 지뢰찾기', desc: '지뢰를 피해 안전한 칸을 모두 열어요', hints: ['3×3 · 지뢰 2개 · 안전 3칸', '3×3 · 지뢰 3개 · 안전 3칸', '4×4 · 지뢰 4개 · 안전 4칸', '5×5 · 지뢰 7개 · 안전 5칸'], limits: [8, 8, 9, 11] },
  math: { emoji: '➗', name: '사칙연산 퀴즈', desc: '식을 계산해 알맞은 답을 골라요', hints: ['한 자리 덧셈·뺄셈', '두 자리·곱셈', '3항 복합 식·나눗셈', '4항 혼합 식 · ×÷ 먼저'], limits: [7, 7.5, 8, 9] },
  pairs: { emoji: '🃏', name: '카드 짝 맞추기', desc: '같은 그림 카드 두 장을 짝지어요', hints: ['4장 · 2쌍', '6장 · 3쌍', '8장 · 4쌍', '16장 · 8쌍'], limits: [8, 9, 10, 16] },
  seq: { emoji: '🔢', name: '순서대로 누르기', desc: '1부터 순서대로 빠짐없이 눌러요', hints: ['1~4 순서대로', '1~6 순서대로', '1~9 순서대로', '1~12 · 3표기 혼용'], limits: [7, 8, 9.5, 12.5] },
  color: { emoji: '🎨', name: '다른 색 칸 찾기', desc: '미세하게 다른 색 1칸을 찾아요 · 기회 3번', hints: ['2×2 · 다른 색 1칸', '3×3 · 다른 색 1칸', '4×4 · 미세한 차이', '5×5 · 극미세한 차이'], limits: [7, 7.5, 8, 9.5] },
  mole: { emoji: '🔨', name: '몬스터 두더지 잡기', desc: '튀어나온 몬스터를 재빨리 잡아요', hints: ['몬스터 3마리', '몬스터 5마리', '7마리 + 💣 주의', '9마리 + 💣 6개 · 빠른 속도'], limits: [7.5, 8.5, 9.5, 12.5] },
  simon: { emoji: '💡', name: '반짝이 순서 기억', desc: '반짝인 순서를 그대로 따라 눌러요', hints: ['3칸 순서', '4칸 순서', '5칸 순서', '7칸 · 빠른 반짝임'], limits: [8, 9, 10, 12] },
  odd: { emoji: '🔍', name: '숨은 다른 그림 찾기', desc: '비슷한 그림 사이 다른 그림 1개를 찾아요', hints: ['3×3 · 다른 그림 1개', '4×4 · 다른 그림 1개', '5×4 · 다른 그림 1개', '5×5 · 한 획 차이'], limits: [7, 7.5, 8.5, 10] },
  arrow: { emoji: '🧭', name: '화살표 방향 누르기', desc: '표시된 화살표 순서대로 방향키를 눌러요', hints: ['화살표 4개', '화살표 6개', '화살표 8개', '화살표 12개'], limits: [7.5, 8.5, 9.5, 11.5] },
  luck3: { emoji: '🎴', name: '운빨 3카드 뽑기', desc: '카드를 뒤집어 성공/꽝을 확인해요', hints: ['3장 중 성공 2 · 꽝 1', '3장 중 성공 2 · 꽝 1', '4장 중 성공 2 · 꽝 2', '5장 중 성공 2 · 꽝 3'], limits: [5, 5, 5, 5] },
  beat: { emoji: '🥁', name: '리듬 박자 따라 치기', desc: '시범 리듬 패턴을 그대로 따라 쳐요', hints: ['4박 리듬 · 기회 2번', '5박 리듬 · 기회 2번', '6박 리듬 · 기회 2번', '7박 리듬 · 정밀 판정'], limits: [10, 11, 12, 13.5] },
  sudoku: { emoji: '🔳', name: '미니 스도쿠', desc: '4×4 빈칸에 들어갈 숫자를 고르세요', hints: ['숫자 15개 공개', '숫자 11~12개 공개', '숫자 9~10개 공개', '숫자 7~8개 공개'], limits: [8.5, 9, 10, 11] },
  shape: { emoji: '🧩', name: '도형 빈칸 채우기', desc: '빈칸 모양과 똑같은 도형을 골라요', hints: ['쉬운 도형 · 보기 3개', '헷갈리는 도형 · 보기 4개', '미세하게 다른 도형 · 보기 4개', '5×5 판 · 매우 비슷한 도형 5개'], limits: [6, 5, 4, 3] },
  pipe: { emoji: '〰️', name: '파이프 길 잇기', desc: '파이프를 돌려 💧에서 🏁까지 이어요', hints: ['3×3 · 전체 연결', '3×3 · 2~3칸 회전', '4×4 · 3~4칸 회전', '5×5 · 5~7칸 회전'], limits: [8.5, 9.5, 11, 13] },
};

export const mgTierOfLap = (lap) => (lap <= 1 ? 1 : lap === 2 ? 2 : lap === 3 ? 3 : 4);

/* ---------------- 프레임 ---------------- */
export function playMinigame({ type = null, tier = 1, bonusTime = 0, autoClose = 500 }) {
  return new Promise((resolve) => {
    const key = type && MG_INFO[type] ? type : pick(MG_KEYS);
    const info = MG_INFO[key];
    const limit = info.limits[clamp(tier, 1, 4) - 1] + bonusTime;
    let done = false;
    let started = false;
    let remain = limit;
    let tick = null;

    const bar = h('i');
    const note = h('div', { class: 'mg-note', text: info.hints[tier - 1] });
    const body = h('div', { class: 'mg-body' });
    const panel = h('div', { class: 'mg-panel' });
    panel.replaceChildren(
      h('div', { class: 'mg-head' }, [
        h('span', { text: info.emoji }),
        h('span', { text: info.name }),
        h('span', { class: 'tier', text: `${tier}단계 · 제한 ${limit}초` }),
      ]),
      h('div', { class: 'mg-timer' }, [bar]),
      note,
      body,
    );

    const modal = openModal({
      title: '집중! 미니게임',
      sub: '성공하면 필살기로 한 번에 쓸어버립니다',
      body: panel,
      actions: [{ label: '건너뛰기', kind: 'ghost', onClick: () => finish(false, '건너뛰었어요') }],
      dismissible: false,
      className: 'mg-modal',
      wrapClass: 'mg-wrap',
      onClose: () => { if (!done) finish(false, '닫힘'); },
    });

    const setBar = () => {
      const p = clamp(remain / limit, 0, 1);
      bar.style.width = `${p * 100}%`;
      bar.classList.toggle('low', p < 0.35);
    };
    setBar();

    function finish(win, msg) {
      if (done) return;
      done = true;
      clearInterval(tick);
      const banner = h('div', { class: 'mg-result-banner' }, [
        h('div', { class: `box ${win ? 'win' : 'lose'}` }, [
          h('b', { text: win ? '성공!' : '실패…' }),
          h('p', { text: msg || (win ? '필살기 발동 준비 완료' : '다음 기회에 다시!') }),
        ]),
      ]);
      panel.style.position = 'relative';
      panel.append(banner);
      win ? sfx.win() : sfx.fail();
      setTimeout(() => {
        modal.close();
        resolve({ win, type: key, tier });
      }, autoClose);
    }

    const api = {
      win: (msg) => finish(true, msg),
      lose: (msg) => finish(false, msg),
      note: (text, cls = '') => { note.textContent = text; note.className = `mg-note ${cls}`; },
      get tier() { return tier; },
      get timeLeft() { return remain; },
      onTick: null,
    };

    tick = setInterval(() => {
      remain -= 0.1;
      if (remain <= 0) {
        remain = 0; setBar(); finish(false, '시간 초과!'); return;
      }
      setBar();
      if (api.onTick) api.onTick(remain);
    }, 100);

    // build after the modal is in the DOM so sizes settle
    requestAnimationFrame(() => {
      started = true;
      try {
        build[key](body, clamp(tier, 1, 4), api);
      } catch (err) {
        console.error(err);
        finish(false, '게임을 여는 중 문제가 발생했어요');
      }
    });
  });
}

/* ---------------- 공통 조각 ---------------- */
const grid = (cols, cells, cls = '') => {
  const g = h('div', { class: `mg-grid ${cls}` });
  g.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  cells.forEach((c) => g.append(c));
  return g;
};
const cellBtn = (text, onTap, cls = '') => {
  const b = h('button', { class: `mg-cell ${cls}`, text });
  b.addEventListener('click', () => onTap(b));
  return b;
};

/* ---------------- 1. 지뢰찾기 ---------------- */
const build = {};
build.mine = (host, tier, api) => {
  const cfg = tier === 1 ? { n: 3, mines: 2, need: 3 } : tier === 2 ? { n: 3, mines: 3, need: 3 }
    : tier === 3 ? { n: 4, mines: 4, need: 4 } : { n: 5, mines: 7, need: 5 };
  const total = cfg.n * cfg.n;
  const mines = new Set(shuffle(Array.from({ length: total }, (_, i) => i)).slice(0, cfg.mines));
  const cells = [];
  let opened = 0;
  const safe = total - cfg.mines;
  const need = Math.min(cfg.need, safe);
  for (let i = 0; i < total; i++) {
    const btn = cellBtn('', () => {
      if (btn.disabled) return;
      if (mines.has(i)) {
        btn.classList.add('mine'); btn.textContent = '💣';
        api.lose('지뢰를 밟았어요!');
        cells.forEach((c) => (c.disabled = true));
        return;
      }
      btn.classList.add('open'); btn.textContent = '✔';
      btn.disabled = true;
      opened++;
      sfx.step();
      api.note(`안전한 칸 ${opened} / ${need}`, 'ok');
      if (opened >= need) api.win(`${need}칸을 모두 열었어요`);
    });
    cellBtn;
    cells.push(btn);
  }
  host.append(h('div', { class: 'mg-sub', text: `안전한 칸 ${need}개를 열면 성공 · 지뢰 ${cfg.mines}개` }), grid(cfg.n, cells));
};

/* ---------------- 2. 사칙연산 ---------------- */
build.math = (host, tier, api) => {
  const make = () => {
    if (tier === 1) {
      const a = ri(1, 9), b = ri(1, 9);
      return Math.random() < 0.5 ? [`${a} + ${b}`, a + b] : [`${Math.max(a, b)} - ${Math.min(a, b)}`, Math.abs(a - b)];
    }
    if (tier === 2) {
      if (Math.random() < 0.5) { const a = ri(11, 49), b = ri(11, 49); return [`${a} + ${b}`, a + b]; }
      const a = ri(3, 12), b = ri(3, 9); return [`${a} × ${b}`, a * b];
    }
    if (tier === 3) {
      const r = Math.random();
      if (r < 0.34) { const a = ri(5, 30), b = ri(2, 9), c = ri(3, 20); return [`${a} × ${b} - ${c}`, a * b - c]; }
      if (r < 0.67) { const b = ri(2, 9), q = ri(2, 12), a = b * q; return [`${a} ÷ ${b} + ${ri(4, 20)}`, q + 0]; }
      const a = ri(10, 40), b = ri(10, 40), c = ri(5, 30);
      return [`${a} + ${b} - ${c}`, a + b - c];
    }
    const a = ri(3, 9), b = ri(3, 9), c = ri(3, 12), d = ri(2, 20);
    return [`${a} × ${b} + ${c} × 2 - ${d}`, a * b + c * 2 - d];
  };
  let [expr, ans] = make();
  const choices = new Set([ans]);
  while (choices.size < 4) choices.add(ans + ri(-9, 9) || ans + 3);
  const list = shuffle(Array.from(choices));
  const qEl = h('div', { class: 'mg-big', text: `${expr} = ?` });
  const row = h('div', { class: 'mg-choice-row' });
  let locked = false;
  list.forEach((v) => {
    const b = h('button', { class: 'mg-choice', text: String(v) });
    b.addEventListener('click', () => {
      if (locked) return;
      if (v === ans) { locked = true; b.classList.add('good'); api.win('정답!'); }
      else { b.classList.add('bad'); locked = true; sfx.fail(); api.lose('계산이 조금 달랐어요'); }
    });
    row.append(b);
  });
  host.append(qEl, row);
  // allow a retry line for early tiers
  if (tier <= 2) {
    api.note('식을 계산해 정답을 고르세요');
  }
};

/* ---------------- 3. 카드 짝 맞추기 ---------------- */
build.pairs = (host, tier, api) => {
  const cfg = tier === 1 ? 2 : tier === 2 ? 3 : tier === 3 ? 4 : 8;
  const faces = ['🐾', '🍄', '⭐', '🔥', '💧', '🌿', '🍬', '🌙'];
  const deck = shuffle(faces.slice(0, cfg).flatMap((f) => [f, f]));
  const cols = deck.length <= 6 ? 2 : 4;
  let first = null, lock = false, found = 0;
  const cells = deck.map((face, i) => {
    const b = cellBtn('', () => {
      if (lock || b.disabled) return;
      b.textContent = face; b.classList.add('sel');
      if (!first) { first = { b, face, i }; return; }
      if (first.i === i) return;
      if (first.face === face) {
        b.disabled = true; first.b.disabled = true;
        b.classList.add('open'); first.b.classList.add('open');
        b.classList.remove('sel'); first.b.classList.remove('sel');
        found++; first = null; sfx.step();
        if (found === cfg) api.win('모든 짝을 찾았어요');
      } else {
        lock = true;
        const f = first; first = null;
        setTimeout(() => {
          if (!b.disabled) { b.textContent = ''; b.classList.remove('sel'); }
          if (!f.b.disabled) { f.b.textContent = ''; f.b.classList.remove('sel'); }
          lock = false;
        }, 420);
      }
    });
    return b;
  });
  host.append(h('div', { class: 'mg-sub', text: `${cfg}쌍을 모두 맞추세요` }), grid(cols, cells));
};

/* ---------------- 4. 순서대로 누르기 ---------------- */
const SEQ_WORDS = {
  en: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  ko: ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열하나', '열둘'],
};
build.seq = (host, tier, api) => {
  const n = [4, 6, 9, 12][tier - 1];
  const types = ['num', 'en', 'ko'];
  const mixed = tier === 4;
  const labels = Array.from({ length: n }, (_, i) => {
    if (!mixed) return String(i + 1);
    const t = types[i % 3];
    return t === 'num' ? String(i + 1) : SEQ_WORDS[t][i];
  });
  const order = shuffle(Array.from({ length: n }, (_, i) => i));
  let next = 1;
  const cells = order.map((idx) => {
    const b = h('button', { class: 'mg-chip', text: labels[idx] });
    b.addEventListener('click', () => {
      if (b.classList.contains('done')) return;
      if (idx + 1 === next) {
        b.classList.add('done'); next++; sfx.step();
        api.note(`${next - 1} / ${n}`, 'ok');
        if (next > n) api.win('순서를 모두 맞췄어요');
      } else {
        sfx.fail(); api.lose(`${next} 다음 차례를 눌러야 해요`);
      }
    });
    return b;
  });
  const wrap = h('div', { class: 'mg-row' });
  cells.forEach((c) => wrap.append(c));
  host.append(
    h('div', { class: 'mg-sub', text: mixed ? '숫자·영어·한글이 섞여 있어요! 1부터 순서대로' : '1부터 순서대로 누르세요' }),
    wrap,
  );
};

/* ---------------- 5. 다른 색 찾기 ---------------- */
build.color = (host, tier, api) => {
  const n = [2, 3, 4, 5][tier - 1];
  const delta = [26, 16, 9, 5][tier - 1];
  const base = { h: ri(0, 360), s: ri(55, 78), l: ri(48, 62) };
  const target = ri(0, n * n - 1);
  let chances = 3;
  const cells = [];
  for (let i = 0; i < n * n; i++) {
    const isT = i === target;
    const l = isT ? clamp(base.l + delta, 8, 92) : base.l;
    const b = h('button', { class: 'mg-cell', style: `background:hsl(${base.h} ${base.s}% ${l}%)` });
    b.addEventListener('click', () => {
      if (b.disabled) return;
      if (isT) { b.classList.add('good'); api.win('다른 색을 찾았어요!'); cells.forEach((c) => (c.disabled = true)); }
      else {
        chances--; b.classList.add('bad'); b.disabled = true; sfx.fail();
        if (chances <= 0) { api.lose('기회를 모두 썼어요'); return; }
        api.note(`❌ 다른 칸! 남은 기회 ${chances}번`, 'bad');
      }
    });
    cells.push(b);
  }
  host.append(h('div', { class: 'mg-sub', text: `미세하게 다른 색 1칸을 찾으세요 · 기회 ${chances}번` }), grid(n, cells));
};

/* ---------------- 6. 두더지 잡기 ---------------- */
build.mole = (host, tier, api) => {
  const need = [3, 5, 7, 9][tier - 1];
  const bombs = tier >= 3 ? (tier === 3 ? 3 : 6) : 0;
  const speed = [780, 680, 560, 460][tier - 1];
  const holes = [];
  let hits = 0, timer = null, active = -1;
  const boardEl = h('div', { class: 'mg-mole-grid' });
  for (let i = 0; i < 9; i++) {
    const span = h('span', { text: '🐹' });
    const hole = h('button', { class: 'mg-hole' }, [span]);
    hole.addEventListener('click', () => {
      if (i !== active) return;
      if (span.textContent === '💣') { api.lose('폭탄을 때렸어요!'); stop(); return; }
      hits++; sfx.step();
      span.textContent = '💥';
      setTimeout(() => { span.textContent = '🐹'; }, 120);
      api.note(`몬스터 ${hits} / ${need}`, 'ok');
      if (hits >= need) { api.win('몬스터를 모두 잡았어요'); stop(); }
    });
    holes.push({ hole, span });
    boardEl.append(hole);
  }
  const stop = () => { clearInterval(timer); timer = null; };
  const pop = () => {
    holes.forEach((hs) => { hs.hole.classList.remove('up'); });
    if (active >= 0 && Math.random() < 0.5) holes[active].span.textContent = '🐹';
    active = ri(0, 8);
    const isBomb = bombs && Math.random() < bombs / 12;
    holes[active].span.textContent = isBomb ? '💣' : '🐹';
    holes[active].hole.classList.add('up');
    setTimeout(() => { if (active >= 0) holes[active] && holes[active].hole.classList.remove('up'); }, speed * 0.72);
  };
  timer = setInterval(pop, speed);
  api.onTick = (t) => { if (t <= 0) stop(); };
  pop();
  host.append(h('div', { class: 'mg-sub', text: `몬스터 ${need}마리를 잡으세요${bombs ? ' · 💣 폭탄은 피하기' : ''}` }), boardEl);
};

/* ---------------- 7. 반짝이 순서 기억 ---------------- */
build.simon = (host, tier, api) => {
  const len = [3, 4, 5, 7][tier - 1];
  const flashMs = [520, 460, 400, 300][tier - 1];
  const symbols = ['🌙', '⭐', '🔥', '💧'];
  const seq = Array.from({ length: len }, () => ri(0, 3));
  let phase = 'show', idx = 0;
  const cells = symbols.map((s, i) => {
    const b = h('button', { class: 'mg-cell', text: s });
    b.addEventListener('click', () => {
      if (phase !== 'input') return;
      if (seq[idx] === i) {
        b.classList.add('good'); setTimeout(() => b.classList.remove('good'), 160);
        idx++; sfx.step();
        if (idx >= seq.length) { phase = 'done'; api.win('순서를 기억했네요!'); }
      } else {
        sfx.fail(); api.lose('순서가 달랐어요');
      }
    });
    return b;
  });
  host.append(h('div', { class: 'mg-sub', text: '반짝이는 순서를 기억하세요' }), grid(2, cells));
  (async () => {
    await sleep(400);
    for (let r = 0; r < seq.length; r++) {
      const b = cells[seq[r]];
      b.classList.add('sel');
      await sleep(flashMs);
      b.classList.remove('sel');
      await sleep(Math.max(90, flashMs * 0.32));
    }
    phase = 'input';
    api.note('이제 순서대로 눌러보세요', 'ok');
  })();
};

/* ---------------- 8. 다른 그림 찾기 ---------------- */
build.odd = (host, tier, api) => {
  const cfg = [[3, 9], [4, 16], [5, 20], [5, 25]][tier - 1];
  const sets = [
    [['🐱', '🐶'], ['🐰', '🐹'], ['🍎', '🍏'], ['🌻', '🌼']],
    [['🐱', '🐶'], ['🐻', '🐨'], ['🍄', '🍄'], ['🦊', '🐺']],
  ];
  const pool = tier <= 2 ? sets[0] : sets[0].concat(sets[1]);
  const [a, b] = pick(pool);
  const total = cfg[1];
  const target = ri(0, total - 1);
  const cells = [];
  for (let i = 0; i < total; i++) {
    const glyph = i === target ? b : a;
    const btn = cellBtn(glyph, () => {
      if (i === target) { btn.classList.add('good'); api.win('다른 그림을 찾았어요'); }
      else { sfx.fail(); btn.classList.add('bad'); api.lose('같은 그림이었어요'); }
    });
    cells.push(btn);
  }
  host.append(h('div', { class: 'mg-sub', text: '다른 그림 1개를 찾으세요' }), grid(cfg[0], cells));
};

/* ---------------- 9. 화살표 방향 ---------------- */
build.arrow = (host, tier, api) => {
  const len = [4, 6, 8, 12][tier - 1];
  const dirs = ['up', 'down', 'left', 'right'];
  const seq = Array.from({ length: len }, () => pick(dirs));
  const arrowIco = { up: '↑', down: '↓', left: '←', right: '→' };
  let idx = 0, phase = 'show';
  const showRow = h('div', { class: 'mg-seq' });
  seq.forEach(() => showRow.append(h('div', { class: 'spot', text: '·' })));
  const pad = h('div', { class: 'mg-arrow-pad' });
  const mk = (d, cls = '') => {
    const b = h('button', { class: cls, text: d ? arrowIco[d] : '' });
    if (!d) b.classList.add('blank');
    if (d) b.addEventListener('click', () => {
      if (phase !== 'input') return;
      if (seq[idx] === d) {
        idx++; sfx.step();
        if (idx >= len) { phase = 'done'; api.win('모든 방향을 맞췄어요'); }
        else api.note(`${idx} / ${len}`, 'ok');
      } else { sfx.fail(); api.lose('방향이 달랐어요'); }
    });
    return b;
  };
  pad.append(mk(null), mk('up'), mk(null), mk('left'), mk(null), mk('right'), mk(null), mk('down'), mk(null));
  host.append(h('div', { class: 'mg-sub', text: '화살표가 사라진 뒤 순서대로 누르세요' }), showRow, pad);
  (async () => {
    await sleep(350);
    for (let i = 0; i < seq.length; i++) {
      const spot = showRow.children[i];
      spot.textContent = arrowIco[seq[i]]; spot.classList.add('on');
      await sleep([420, 380, 330, 260][tier - 1]);
      spot.classList.remove('on');
      await sleep(70);
    }
    showRow.querySelectorAll('.spot').forEach((s, i) => { s.textContent = '·'; });
    phase = 'input';
    api.note('이제 순서대로 눌러보세요', 'ok');
  })();
};

/* ---------------- 10. 운빨 카드 ---------------- */
build.luck3 = (host, tier, api) => {
  const n = [3, 3, 4, 5][tier - 1];
  const good = 2;
  const cards = shuffle(Array.from({ length: n }, (_, i) => i < good));
  let picks = 0;
  const cells = cards.map((isGood) => {
    const b = cellBtn('❔', () => {
      if (b.disabled) return;
      b.textContent = isGood ? '🌟' : '💀';
      b.classList.add(isGood ? 'good' : 'bad');
      picks++;
      if (isGood) api.win('성공 카드를 뽑았어요!');
      else if (picks >= 1) setTimeout(() => api.lose('꽝이었어요…'), 220);
    });
    return b;
  });
  host.append(h('div', { class: 'mg-sub', text: `${n}장 중 성공 ${good}장 · 한 장을 뽑으세요` }), grid(n <= 3 ? 3 : n, cells));
};

/* ---------------- 11. 리듬 ---------------- */
build.beat = (host, tier, api) => {
  const beats = [4, 5, 6, 7][tier - 1];
  const bpm = [104, 112, 122, 132][tier - 1];
  const beatMs = 60000 / bpm;
  const pattern = Array.from({ length: beats }, () => Math.random() < 0.62);
  pattern[0] = true; pattern[pattern.length - 1] = true;
  const tolerance = [220, 180, 150, 110][tier - 1];
  let phase = 'demo', idx = 0, nextAt = 0, misses = 0;
  const pad = h('div', { class: 'mg-beat-pad', text: '🥁' });
  const prog = h('div', { class: 'mg-bar-wrap' }, [h('i')]);
  const flash = () => {
    pad.classList.add('flash');
    setTimeout(() => pad.classList.remove('flash'), 90);
  };
  pad.addEventListener('click', () => {
    if (phase !== 'input') return;
    const now = performance.now();
    const t = pattern.findIndex((on, i) => on && Math.abs(now - (nextAt + i * beatMs)) <= tolerance && i >= idx - 0);
    if (t >= 0 && t === idx) {
      idx++; flash(); sfx.step();
      prog.firstChild.style.width = `${(idx / pattern.filter(Boolean).length) * 100}%`;
      if (idx >= pattern.length) api.win('리듬을 정확히 따라쳤어요');
    } else {
      misses++;
      if (misses >= 2) api.lose('박자가 어긋났어요');
      else api.note(`박자가 조금 어긋났어요 · 남은 기회 ${2 - misses}`, 'bad');
    }
  });
  host.append(h('div', { class: 'mg-sub', text: `${beats}박 리듬을 시범대로 따라 치세요 (기회 2번)` }), prog, pad);
  (async () => {
    await sleep(500);
    api.note('시범 리듬… 잘 들어보세요', '');
    nextAt = performance.now() + beatMs;
    pattern.forEach((on, i) => {
      if (on) setTimeout(flash, beatMs * (i + 1));
    });
    await sleep(beatMs * (beats + 1));
    phase = 'input';
    nextAt = performance.now() + beatMs;
    api.note('지금부터! 첫 박자에 맞춰 치세요', 'ok');
    // keep timing window open; the first input is compared to the running clock
    const start = nextAt;
    const shift = () => { nextAt = start; };
    shift();
    api.onTick = () => { };
  })();
};

/* ---------------- 12. 미니 스도쿠 ---------------- */
build.sudoku = (host, tier, api) => {
  const base = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ];
  const shift = ri(0, 3);
  const sol = base.map((row) => row.map((v) => ((v + shift - 1) % 4) + 1));
  const givens = [15, 12, 10, 8][tier - 1];
  const cellsList = [];
  const holes = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) cellsList.push([r, c]);
  const blank = pick(shuffle(cellsList));
  // blank one cell, then hide extra givens only visually at higher tiers (they stay as hints)
  const hideSet = new Set(shuffle(cellsList.filter(([r, c]) => r !== blank[0] || c !== blank[1])).slice(0, 16 - givens));
  const boardEl = h('div', { class: 'mg-grid' });
  boardEl.style.gridTemplateColumns = 'repeat(4, 1fr)';
  boardEl.style.maxWidth = '260px';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const isBlank = r === blank[0] && c === blank[1];
      const hidden = hideSet.has(`${r},${c}`);
      const cell = h('div', { class: `mg-cell ${isBlank ? 'sel' : ''} ${hidden ? 'dim' : ''}`, text: isBlank ? '?' : String(sol[r][c]) });
      if (!isBlank) cell.style.background = hidden ? '#e0cba6' : '';
      boardEl.append(cell);
    }
  }
  const answer = sol[blank[0]][blank[1]];
  const opts = shuffle([1, 2, 3, 4]);
  const row = h('div', { class: 'mg-choice-row', style: 'grid-template-columns:repeat(4,1fr)' });
  opts.forEach((v) => {
    const b = h('button', { class: 'mg-choice', text: String(v) });
    b.addEventListener('click', () => {
      if (v === answer) { b.classList.add('good'); api.win('정답입니다!'); }
      else { b.classList.add('bad'); sfx.fail(); api.lose(`정답은 ${answer}였어요`); }
    });
    row.append(b);
  });
  host.append(h('div', { class: 'mg-sub', text: '가로·세로·2×2 칸에 1~4가 한 번씩 · ?에 들어갈 숫자' }), boardEl, row);
};

/* ---------------- 13. 도형 빈칸 채우기 ---------------- */
const SHAPES = [
  (c) => `<circle cx="50" cy="50" r="34" fill="${c}"/>`,
  (c) => `<rect x="18" y="18" width="64" height="64" rx="10" fill="${c}"/>`,
  (c) => `<path d="M50 14l36 62H14z" fill="${c}"/>`,
  (c) => `<path d="M50 12l34 20v36L50 88 16 68V32z" fill="${c}"/>`,
  (c) => `<path d="M50 12l38 38-38 38L12 50z" fill="${c}"/>`,
  (c) => `<path d="M50 14c20 0 36 16 36 36S70 86 50 86 14 70 14 50 30 14 50 14z" fill="none" stroke="${c}" stroke-width="12"/>`,
];
build.shape = (host, tier, api) => {
  const count = [3, 4, 4, 5][tier - 1];
  const n = [2, 2, 3, 3][tier - 1];
  const baseColor = ['#f0a828', '#5ecb96', '#6fa8ff', '#c08cff'][ri(0, 3)];
  const sameIdx = ri(0, count - 1);
  const shapeIdx = ri(0, SHAPES.length - 1);
  const make = (fill, idx) => `<svg viewBox="0 0 100 100">${SHAPES[idx](fill)}</svg>`;
  const q = h('div', { class: 'mg-cell sel', style: 'width:64px;height:64px;margin:0 auto 8px' });
  q.innerHTML = `<svg viewBox="0 0 100 100" style="width:80%;height:80%"><path d="M50 12l38 38-38 38L12 50z" fill="#fff8e0" stroke="#b98a44" stroke-width="4" stroke-dasharray="7 6"/></svg>`;
  const options = h('div', { class: 'mg-shape-grid' });
  for (let i = 0; i < count; i++) {
    const isAnswer = i === sameIdx;
    const alt = (shapeIdx + (i % (SHAPES.length - 1)) + 1) % SHAPES.length;
    const color = isAnswer ? baseColor : (tier >= 3 ? ['#f0a828', '#5ecb96', '#6fa8ff', '#c08cff', '#ef6f8a'][(i + 1) % 5] : baseColor);
    const box = h('button', { class: 'mg-shape' });
    box.innerHTML = make(tier >= 2 && !isAnswer ? (SHAPES[alt], color) : color, isAnswer ? shapeIdx : alt);
    box.addEventListener('click', () => {
      if (isAnswer) { box.classList.add('good'); api.win('빈칸 도형과 똑같아요!'); }
      else { box.classList.add('bad'); sfx.fail(); api.lose('모양이 달랐어요'); }
    });
    options.append(box);
  }
  options.style.gridTemplateColumns = `repeat(${count <= 3 ? 3 : count === 4 ? 2 : 3}, 1fr)`;
  host.append(h('div', { class: 'mg-sub', text: '빈칸(점선)과 똑같은 도형을 고르세요' }), q, options);
};

/* ---------------- 14. 파이프 잇기 ---------------- */
build.pipe = (host, tier, api) => {
  const n = [3, 3, 4, 5][tier - 1];
  const cells = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells.push({ r, c, sides: new Set(), rot: 0 });
  const at = (r, c) => cells[r * n + c];
  // DFS spanning tree
  const visited = new Set(['0,0']);
  const stack = [[0, 0]];
  const link = (a, b, dir) => {
    at(a[0], a[1]).sides.add(dir);
    at(b[0], b[1]).sides.add({ N: 'S', S: 'N', E: 'W', W: 'E' }[dir]);
  };
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const nb = shuffle([['N', r - 1, c], ['S', r + 1, c], ['E', r, c + 1], ['W', r, c - 1]])
      .filter(([, rr, cc]) => rr >= 0 && rr < n && cc >= 0 && cc < n && !visited.has(`${rr},${cc}`));
    if (!nb.length) { stack.pop(); continue; }
    const [dir, rr, cc] = nb[0];
    link([r, c], [rr, cc], dir);
    visited.add(`${rr},${cc}`);
    stack.push([rr, cc]);
  }
  const rots = [1, 3, 3, 5];
  cells.forEach((cell) => {
    cell.rot = ri(0, rots[tier - 1] - 1);
  });
  const rotate = (set, k) => {
    const arr = [...set];
    const map = { N: 'E', E: 'S', S: 'W', W: 'N' };
    let out = arr;
    for (let i = 0; i < k; i++) out = out.map((d) => map[d]);
    return new Set(out);
  };
  const pipeSVG = (set) => {
    const line = { N: 'M50 50V0', S: 'M50 50V100', E: 'M50 50H100', W: 'M50 50H0' };
    const s = [...set].map((d) => `<path d="${line[d]}" stroke="#5ab0e8" stroke-width="26" stroke-linecap="round"/>`).join('');
    const inner = [...set].map((d) => `<path d="${line[d]}" stroke="#bfe8ff" stroke-width="10" stroke-linecap="round"/>`).join('');
    return `<svg viewBox="0 0 100 100">${s}${inner}<circle cx="50" cy="50" r="15" fill="#8fd0f0"/><circle cx="50" cy="50" r="7" fill="#e8faff"/></svg>`;
  };
  const boardEl = h('div', { class: 'mg-pipe-grid' });
  boardEl.style.gridTemplateColumns = `repeat(${n}, ${Math.min(52, Math.floor(280 / n))}px)`;
  const redraw = () => {
    cells.forEach((cell, i) => {
      const el = boardEl.children[i];
      el.innerHTML = pipeSVG(rotate(cell.sides, cell.rot));
      el.querySelector('.pipe-shape');
    });
    // check connectivity from start
    const seen = new Set(['0,0']);
    const q = [[0, 0]];
    while (q.length) {
      const [r, c] = q.shift();
      const set = rotate(at(r, c).sides, at(r, c).rot);
      for (const d of set) {
        const nr = r + (d === 'S' ? 1 : d === 'N' ? -1 : 0);
        const nc = c + (d === 'E' ? 1 : d === 'W' ? -1 : 0);
        if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
        const back = { N: 'S', S: 'N', E: 'W', W: 'E' }[d];
        if (!rotate(at(nr, nc).sides, at(nr, nc).rot).has(back)) continue;
        const key = `${nr},${nc}`;
        if (seen.has(key)) continue;
        seen.add(key); q.push([nr, nc]);
      }
    }
    if (seen.size === n * n) api.win('모든 파이프가 이어졌어요!');
    else api.note(`연결된 칸 ${seen.size} / ${n * n}`, '');
  };
  cells.forEach((cell, i) => {
    const el = h('button', { class: 'mg-pipe' });
    if (i === 0) el.style.boxShadow = 'inset 0 0 0 2px #5ab0e8';
    if (i === cells.length - 1) el.style.boxShadow = 'inset 0 0 0 2px #f0a828';
    el.addEventListener('click', () => {
      cell.rot = (cell.rot + 1) % 4;
      sfx.step();
      redraw();
    });
    boardEl.append(el);
  });
  host.append(
    h('div', { class: 'mg-sub', text: '파이프를 눌러 돌리고 💧(왼쪽 위)에서 🏁(오른쪽 아래)까지 모두 연결하세요' }),
    boardEl,
  );
  redraw();
};
