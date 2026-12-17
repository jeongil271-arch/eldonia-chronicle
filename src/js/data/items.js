/* 소모품 5종 · 상태이상 · 상점 */
export const ITEM_MAX = 9;
export const ITEMS = [
  { id: 'potion', ico: 'i-heart',  emoji: '❤️', name: '생명의 물약', price: 35, color: '#ff6b7d', desc: '최대 체력 40% 즉시 회복' },
  { id: 'dice_pick', ico: 'i-dice', emoji: '🎯', name: '주사위 지정권', price: 50, color: '#4bc6ff', desc: '1~6 중 고른 숫자만큼 이동' },
  { id: 'fury', ico: 'i-fire', emoji: '🔥', name: '광폭 물약', price: 45, color: '#ff9a3d', desc: '다음 전투 공격력 +50%' },
  { id: 'feather', ico: 'i-clover', emoji: '🪶', name: '부활의 깃털', price: 80, color: '#c9a0ff', desc: '체력 0 → 최대 체력 50%로 자동 부활' },
  { id: 'purify', ico: 'i-mint', emoji: '💊', name: '정화의 물약', price: 60, color: '#7dffc4', desc: '한기·화상·저주·스킬 봉인 해제 + 1회 면역' },
];
export const ITEM_IDS = ITEMS.map((i) => i.id);
export const ITEM_DEFAULTS = Object.fromEntries(ITEM_IDS.map((id) => [id, 0]));
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const STATUS_INFO = {
  chill: { ico: '❄️', name: '한기', desc: '스킬 쿨타임 +1턴' },
  burn: { ico: '🔥', name: '화상', desc: '매 턴 지속 피해' },
  curse: { ico: '🕸️', name: '저주', desc: '받는 피해 +15%' },
  seal: { ico: '🔒', name: '스킬 봉인', desc: '스킬 1칸 사용 불가' },
};
export const STATUS_KEYS = Object.keys(STATUS_INFO);
