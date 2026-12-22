import { $, h, icon, sleep } from './util.js?v=20261222_19';

const overlay = () => $('#overlay');

export function toast(msg, ms = 1900) {
  const root = $('#toast');
  const el = h('div', { class: 'toast', html: msg });
  root.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 260);
  }, ms);
}

let stack = 0;

export function openModal({ title = '', sub = '', body = '', actions = [], wide = false, dismissible = true, className = '', wrapClass = '', onClose = null }) {
  const id = `modal-${++stack}`;
  const wrap = h('div', { class: `modal-wrap ${wrapClass}`, id });
  const card = h('div', { class: `modal ${wide ? 'wide' : ''} ${className}` });
  const head = h('div', { class: 'modal-head' }, [
    h('div', { class: 'modal-titles' }, [
      h('h3', { class: 'modal-title', text: title }),
      sub ? h('p', { class: 'modal-sub', html: sub }) : null,
    ]),
    dismissible ? h('button', { class: 'modal-x', 'aria-label': '닫기', html: '<span style="font-size:17px;line-height:1">✕</span>', onclick: () => close() }) : null,
  ]);
  const bodyEl = h('div', { class: 'modal-body' });
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body) bodyEl.append(body);

  const foot = h('div', { class: 'modal-foot' });
  const close = () => {
    if (!wrap.isConnected) return;
    wrap.classList.add('out');
    setTimeout(() => wrap.remove(), 180);
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
  };
  const onKey = (e) => { if (e.key === 'Escape' && dismissible) close(); };
  document.addEventListener('keydown', onKey);

  for (const a of actions) {
    const btn = h('button', {
      class: `btn ${a.kind || 'ghost'} ${a.className || ''}`,
      html: `${a.icon ? icon(a.icon) : ''}<span>${a.label}</span>`,
      onclick: async () => {
        if (a.before) a.before();
        if (a.keepOpen) { if (a.onClick) await a.onClick(); return; }
        if (a.onClick) {
          const r = await a.onClick();
          if (r === false) return;
        }
        close();
      },
    });
    if (a.disabled) btn.disabled = true;
    foot.append(btn);
  }
  if (!actions.length) foot.remove();

  card.append(head, bodyEl, actions.length ? foot : null);
  wrap.append(card);
  wrap.addEventListener('click', (e) => { if (e.target === wrap && dismissible) close(); });
  overlay().append(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  return { close, el: card, body: bodyEl, foot };
}

export function confirmModal({ title, body, ok = '확인', cancel = '취소', danger = false, ico = '' }) {
  return new Promise((resolve) => {
    let decided = false;
    openModal({
      title,
      body: `${ico ? `<div class="confirm-ico">${ico.startsWith('<') ? ico : icon(ico)}</div>` : ''}<div class="confirm-body">${body}</div>`,
      actions: [
        { label: cancel, kind: 'ghost', onClick: () => { decided = true; resolve(false); } },
        { label: ok, kind: danger ? 'danger' : 'primary', onClick: () => { decided = true; resolve(true); } },
      ],
      onClose: () => { if (!decided) resolve(false); },
    });
  });
}

export function sheet({ title, body, actions = [] }) {
  return openModal({ title, body, actions, className: 'sheet' });
}

/* 결과 카드 (보상·전리품) */
export function rewardCard({ ico = 'i-gift', title, sub = '', rows = [], button = '확인', onDone = null }) {
  const grid = rows.map((r) => `
    <div class="reward-row">
      <span class="reward-ico">${r.ico && r.ico.startsWith('<') ? r.ico : icon(r.ico || 'i-shard')}</span>
      <span class="reward-name">${r.name}</span>
      <span class="reward-amt">${r.amt}</span>
    </div>`).join('');
  return openModal({
    title,
    sub,
    className: 'reward-modal',
    body: `<div class="reward-head">${icon(ico)}</div><div class="reward-list">${grid || '<div class="reward-empty">보상 없음</div>'}</div>`,
    actions: [{ label: button, kind: 'primary', onClick: onDone || undefined }],
  });
}

export function bannerFlash(text, cls = '') {
  const el = h('div', { class: `banner-flash ${cls}`, html: text });
  $('#overlay').append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 260); }, 1400);
  return sleep(700);
}

export function badge(n) {
  return n > 0 ? `<span class="badge-dot">${n > 99 ? '99+' : n}</span>` : '';
}
