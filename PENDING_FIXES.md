# 《엘도니아 크로니클》 수정 메모 — v20 적용 완료 (2026-12-24)

> 아래 2건은 2026-12-24 **v20**(캐시 버스터 `?v=20261224_1`)으로 모두 반영·배포했다. 보류 중인 수정 메모 없음.

## 1. 원정 스킬 검 궤적 이펙트 크기/제거 — ✅ 적용 완료 (안 B)
- 정일님 의견(2026-12-24 07:13): 스킬 모션 중 검 궤적처럼 휘두르는 이펙트가 화면 반을 채울 만큼 큼 → 확정 방향: **안 B** (큰 검 궤적 제거 + 가벼운 작은 충격 링/스파크).
- 적용(`src/js/scenes/fieldRpg.js`):
  - `castArc` — spin의 큰 `nova`·`blade` 제거 → `shock_ring`(r=range×0.40 / 0.32, thin) + 스파크. 비spin의 대형 `slash` 제거 → 전방 타격점 `shock_ring`(r=range×0.30×(0.86+R×0.05)) + 스파크.
  - `castDashStrike` — `slash` 2곳 제거 → `shock_ring`(r=44~52, thin) + 스파크 추가.
  - `castAoeSelf` — style `blade`·`storm`일 때 `nova`·`blade`/`storm`·대형 `ringwave`/`impact_el` 제거 → `ringR = Math.min(r×0.42, 78)`의 `shock_ring` 1~2개 + `impact_el`(r≤88) + `ringwave`(≤92) + 스파크.
  - 판정(`range`/`radius`)·데미지·쿨타임·등급 시전 의식(`castRitual`)·다른 속성(서리·대지·공허·성운·화염·번개·신성) 연출·**`mythSlash`/`legSlash` 기본 공격 5컷**·일반 기본 공격 `slash`는 무변경.

## 2. 별도 도감/검수 링크 페이지 제작 (`/preview.html`) — ✅ 적용 완료
- 정일님 요청(2026-12-24 07:17): 본편은 건드리지 않고 별도 링크로 아래 5개 항목을 한눈에 확인·테스트.
- 적용: `preview.html` + `src/js/preview.js` + `src/css/preview.css` 신규(본편 `index.html`·기존 씬 코드 무수정). 실제 데이터 모듈(`items.js`·`gear.js`/`gear2.js`·`skills.js`/`skills2.js`·`chars.js`·`art.js`·`minigames/index.js`)을 그대로 import.
  - 아이템 5종(아이콘·이름·분류·가격·설명)
  - 장비 315종(일러스트·부위·등급·유일 6종·능력치 + 부위/등급/유일 필터·검색)
  - 스킬 120종(아이콘·직업·속성·타입·등급·부·위력/타수/쿨·설명 + 직업/속성/등급 필터·검색)
  - 캐릭터 외형 14종(일반 10·전설 3·초월 1, 외형·등급·표시 크기·능력치 배율) + 전설 3종·초월 **5컷 공격 모션 프레임 시트 & 재생/일시정지 미리보기**
  - 미니게임 14종 카드(이름·설명·종류·난이도별 힌트) + 카드 탭으로 모달에서 바로 플레이(본편 `localStorage` 세이브 무오염)
- 라이브: https://eldonia-chronicle.vercel.app/preview.html
