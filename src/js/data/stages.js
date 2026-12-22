/* 1~3부 74스테이지 — 실제 데이터는 data/world.js 에 있다.
   1단계 코드가 쓰던 이름(STAGES · STAGE_BY_N · zoneOf …)은 그대로 유지된다. */
export {
  STAGES, STAGE_BY_N, ZONES, PART_INFO, TOTAL_STAGES, zoneOf, zonesOfPart,
  isBossStage, isZoneStart, partOf, capOfStage, tilesFor, TILE_META, GIMMICK_INFO,
  monName, MON_NAME, KEYS, REGIONS, DURATIONS, RANKS, rankOf, nextRankOf,
} from './world.js?v=20261222_21';

import { STAGE_BY_N } from './world.js?v=20261222_21';

/* 보스 등장까지 필요한 바퀴 수 (1부 1 · 2부 2 · 3부 3) */
export const lapsOf = (stage) => (STAGE_BY_N[stage] ? STAGE_BY_N[stage].laps : 1);
/* 하위 호환: 1부 기준값 */
export const PART1_LAPS = 1;
