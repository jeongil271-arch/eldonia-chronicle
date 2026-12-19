/* =========================================================
   보드 무대 포진 (v6 · 앞뒤 깊이감이 있는 삼각/대각선 대치)
   - 왼쪽: 아군(오른쪽을 바라봄) · 오른쪽: 적(왼쪽을 바라봄)
   - 적 유닛 순서(DOM 순)대로 자리 이름을 돌려준다. CSS 가 자리별
     위치(--fx 좌표 · --fy 높이)와 크기(--sp)를 잡는다.
   ========================================================= */
export function enemySlots(units) {
  const list = (units || []).filter(Boolean);
  const n = Math.min(4, list.length);
  if (n <= 1) return ['n1c'];
  if (n === 2) return ['n2a', 'n2b'];
  if (n === 3) {
    const hasBoss = list.some((u) => u.boss || u.bossUnit);
    /* 보스+부하 2: 보스(첫 유닛)가 가운데 앞, 부하 둘이 양쪽 뒤 */
    return hasBoss ? ['n3boss', 'n3l', 'n3r'] : ['n3l', 'n3c', 'n3r'];
  }
  /* 4마리: 앞줄 2 · 뒷줄 2 대각 포진 */
  return ['n4a', 'n4b', 'n4c', 'n4d'];
}
