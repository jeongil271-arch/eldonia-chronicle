/* 스킨 미리보기 — 1~20번 모두 실제 보드와 같은 시안 보드판 에셋을 축소해 보여준다. */
import { plateFor } from '../art.js?v=20261222_19';

export function miniBoardHTML(skin) {
  return `<div class="mini-board" data-skin="${skin.id}">
    <img class="mini-plate" src="${plateFor(skin.id)}" alt="${skin.name}" draggable="false">
  </div>`;
}

export function skinPreviewStyles() {
  return '';
}
