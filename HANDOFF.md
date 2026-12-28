# HANDOFF.md — 《엘도니아 크로니클》 AI 협업 인수인계 문서

> 최종 갱신: 2026-12-29 (v26) · 공용 문서 (피클 ↔ 뮤즈)
> 이 파일은 두 AI 비서가 같은 저장소에서 안전하게 함께 작업하기 위한 **규칙 + 현재 상태** 기록이다.
> 작업 전에 항상 최신 `main`을 받은 뒤, 이 문서를 먼저 읽는다.

---

## 1. 프로젝트 개요

- **《엘도니아 크로니클》 (Eldonia Chronicle)** — 모바일 우선 웹(HTML/CSS/JS ES 모듈) 기반 **판타지 보드 RPG + 평면 액션 RPG 원정** 게임.
  같은 코드를 Capacitor로 감싸 Android `.apk` / `.aab`로 패키징할 예정(현재 1·2단계 완료, 3단계 전).
- **라이브**: https://eldonia-chronicle.vercel.app/ · 테스트 올언락 `?unlock=1` · 검수 훅 `?debug` · 도감·검수 페이지 `/preview.html`(스킬 탭 각 스킬 카드 `▶ 이펙트 보기` → 인게임 스킬 임팩트 미리보기)
- **현재 버전**: **v26** · 초월 신수 테오메카·녹테론 새 5컷 풀프레임 공격 모션 + 대기(idle) 발밑 링 색 통일(은·보라) · 초월 신수 3종(성운 창세룡·테오메카·녹테론) · 캐시 버스터 **`?v=20261229_1`**
- **앱 정보**: 앱 ID `com.eldonia.chronicle` · 앱 이름 `엘도니아 크로니클` (`capacitor.config.json`)
- **화면 기준**: 390×844 모바일 기준(360×660까지 검수), 하단 22px 안전 여백.
- **저장소**: https://github.com/jeongil271-arch/eldonia-chronicle (`main`) — 정일님 소유. 뮤즈도 이 저장소를 통해 같은 코드를 본다.
- **배포**: Vercel 정적 배포. 서빙 대상은 `index.html` + `src/` + `assets/`(`.vercelignore`가 나머지를 제외).
  배포할 때마다 모든 CSS/JS·내부 ES import의 `?v=` 캐시 버스터를 새 값으로 올린다.

### 실행 · 빌드

```bash
npm run dev          # python3 -m http.server 5173 → http://localhost:5173
npm run web:build    # index.html·manifest.webmanifest·vercel.json·src/·assets/ → www/ 복사 (node tools/build-web.mjs)
node --check <파일>  # 문법 체크
```

- `www/`는 Capacitor용 빌드 산출물이며 **`.gitignore` 대상** → git에 커밋하지 않는다. 코드를 고친 뒤 Capacitor/APK 빌드 전에 `npm run web:build`로 동기화한다.
- 저장: `localStorage` (`eldonia-chronicle-save-v1`). 테스트 올언락(`?unlock=1` 또는 설정 토글)은 골드 9,999,999 · 별 조각 99,999 · 신수 16종 · 장비 315종 · 스킬 120종 · 스킨 20종을 연다.

---

## 2. 주요 파일 구조

```
eldonia-chronicle/
├─ index.html                 앱 셸 + SVG 스프라이트 + ?v= 캐시 버스터
├─ README.md                  상세 설명·버전별 이력 (v1~v15)
├─ HANDOFF.md                 이 문서 (협업 규칙·현재 상태)
├─ package.json               실행·빌드·Capacitor 스크립트
├─ capacitor.config.json      앱 ID·앱 이름·webDir(www)
├─ vercel.json / .vercelignore
├─ src/
│  ├─ css/                    base(디자인 시스템) · lobby · board · battle · panels · minigames · stage2 · fieldRpg
│  └─ js/
│     ├─ main.js              부트스트랩 · 5탭 라우터(로비/장비실/원정/아레나/도감) · 전역 훅(?unlock=1, ?debug)
│     ├─ art.js               일러스트 에셋 매핑(배경·카드·몬스터·메달·타일) + 입자 레이어
│     ├─ scenes/              lobby(로비) · board(보드·전투 무대) · battle(전투) · equip2(장비실·전직·스킬·도감)
│     │                       world2(원정 13지역 · 필드 탐험) · fieldRpg(평면 RPG 필드 탐험) · arena2(아레나·명예의 전당)
│     │                       room2(마이룸) · panels(공용 패널: 강화·뽑기·도감 등)
│     ├─ data/                chars(신수 16종·확률) · world(1~3부 74스테이지·13지역·열쇠·원정 시간·아레나 등급)
│     │                       stages(world 재수출) · gear/gear2(장비 315종·일러스트 매핑) · skills/skills2(스킬 120종·3갈래 전직)
│     │                       skins(보드 스킨 20종) · items(소모품 5종) · expedition(world 재수출)
│     ├─ core/                state(세이브·재화·성장) · util · ui(모달·토스트) · audio(WebAudio 효과음)
│     │                       progress(강화석·장비 강화·전직) · arena(아레나 로직) · unlock(테스트 올언락)
│     ├─ minigames/index.js   미니게임 14종 × 4단계
│     ├─ net/api.js           서버 어댑터(LocalAdapter — 3단계 Supabase 대비)
│     └─ ui/skinpreview.js    스킨 미리보기 미니 보드
├─ assets/                    chars(신수 PNG) · art(일러스트 WebP, art/gear 포함) · ui(시안 절단 UI 에셋) · fonts
├─ tools/                     build-web.mjs(www 빌드) · make_v*.py(에셋 생성 스크립트)
├─ art-source/                일러스트 PNG 원본(대용량 생성 소스, git 제외)
└─ www/                       빌드 산출물 (.gitignore — 커밋 금지)
```

- 디자인 소스는 "시안 PNG에서 픽셀을 그대로 잘라낸 에셋"이다. CSS·SVG로 비슷하게 흉내 내지 않는다.
- 파일별 상세 설명은 `README.md` 참고.

---

## 3. ⛔ 절대 보존 — 확정된 화면 규칙 (정일님 핵심 원칙)

1. **이미 확정된 화면은 명시적 요청 없이 절대 수정하거나 디자인을 바꾸지 않는다.**
   대상 예: **로비 · 보드판 · 장비실 · 전직·스킬 · 아레나 · 마이룸 · 도감 · 설정** (및 이미 확정된 원정 화면).
2. **요청한 부분만 핀셋 수정한다.** — 정일님 원문(2026-12-19): "하아... 확정된 부분은 건들지 좀 마 제발... 바꿔달라고 요청하면 그 부분만 바꿔줘".
3. **시안을 먼저 확정한 경우 시안과 완전히 동일하게 구현한다.** — "비슷하게 아니라 완전 똑같이". 미리 보여주고 함께 정한 시안은 그대로 나와야 한다.
4. 수정 후에는 **건드리지 않은 화면의 회귀(픽셀 diff 0%)**, **390×844 · 360×660 두 뷰포트**, **콘솔 에러 0**을 확인한다.
5. 새 화면·연출은 사진 시안을 먼저 그려 확인받고 적용한다(글로 장단점을 비교해 고른 2.5D 모션만 예외).
6. 위 규칙의 유일한 예외는 **정일님이 명시적으로 요청한 범위**다. 애매하면 건드리지 말고 먼저 묻는다.

---

## 4. AI 협업 규칙 (피클 ↔ 뮤즈)

1. **작업 시작 전 항상 `git pull`**로 최신 `main`을 받는다. 이 문서(`HANDOFF.md`)를 먼저 읽는다.
2. **`main`에 직접 덮어쓰지 않는다.** 역할별/작업별 브랜치를 만들어 작업하고, 변경 내역을 PR 또는 커밋 메시지에 명확히 기록한다.
   - 브랜치 이름 예: `muse/<작업명>`, `pickle/<작업명>`.
   - `main` 머지는 정일님 확인(또는 피클·뮤즈 합의) 후 한다. **force push 금지.**
3. **같은 파일을 동시에 건드리지 않는다.** 작업 시작 시 이 문서 하단 `진행 중 / 최근 변경 기록` 표 맨 위에
   **담당자 · 브랜치 · 수정 예정 파일**을 한 줄로 적고, 끝나면 상태를 갱신한다.
4. **완료 후 반드시 확인**:
   - [ ] 문법 체크(`node --check`, 브라우저 콘솔 에러 0)
   - [ ] `npm run web:build`로 `www/` 동기화 (git 커밋 대상 아님)
   - [ ] 캐시 버스터(`?v=`) 갱신 여부 — `index.html`·`src/**`(ES import 포함) 일괄
   - [ ] 390×844 · 360×660 검수, 안 건드린 화면 회귀 확인
5. **절대 개인정보 · 비밀값 · 토큰을 커밋하지 않는다.** (API 키, 세이브 데이터, keystore, `.vercel/`, 개인 메모·스크린샷 등)
6. **Vercel 배포는 이력·도메인 규칙을 지킨다**: 새 임시 배포 → claim → 기존 프로젝트는 `eldonia-chronicle-prevN`으로 보존 → 새 프로젝트를 `eldonia-chronicle`로 개명해 `eldonia-chronicle.vercel.app` 도메인 이전. 배포는 정일님 확인 후.
7. **커밋 메시지 형식**: `v15: <변경 요약> · 캐시버스터 ?v=YYYYMMDD_N` (버전 접두어 + 핵심 변경 + 캐시버스터 값).

---

## 5. 현재 최신 상태 — v26 (2026-12-29)

- **v26: 초월 신수 테오메카·녹테론 새 5컷 풀프레임 PNG 적용 + 대기(idle) 링 색 통일(정일님 선택 카드 답변 "둘 다 이대로 본편에 적용 (대기 링 색도 은·보라로 통일)")** — 수정 파일: `assets/chars/{theomecha,noctheron}-atk{1..5}.svg`, `src/js/scenes/fieldRpg.js`, `src/js/preview.js`, `index.html` · `preview.html` · `src/**`(캐시 버스터만) · `HANDOFF.md` · `README.md`.
  1. **새 5컷 에셋** — 시안 `downloads/eldonia_new_atk_draft/frames/`의 1400×920 투명 RGBA PNG 10장을 WebP 품질 90(method 4)으로 변환해 기존과 같은 `1400×920` SVG 래퍼(`<image href="data:image/webp;base64,…">`)로 교체. 파일명(`-atk1..5.svg`)·`chars.js` `atkFrames`는 그대로. 좌우·상하 잘림 0, 배경 사각형 없음(모서리 알파 0).
  2. **체급 재조정 `MYTH_FRAME_FIT`** — 새 프레임은 공통 캔버스에 `SAFE_H=860`·발밑 `BASE_Y=898`로 정규화되어 있어 대기 스프라이트(384×384, 내용 높이 372 = 0.96875×size)와 맞추면 `s = 0.96875 × 900 / 860 = 1.014` · `feet = 898`(녹테론·테오메카 동일). 기존 v25의 ×1.40·×1.75(좁은 세로 띠 보정)는 제거.
  3. **대기(idle) 발밑 링 색 통일** — `CHAR_AURA`: 녹테론 `['#c084fc','#e8eef8']`(보라 링·광채 + 은빛 코어) · 테오메카 `['#e2e8f0','#5eead4']`(은빛 메인 + 청록 포인트). `MYTH_IDLE_AURA` 신규 상수로 `drawPlayerAura`의 별가루·회전 링과 `drawPlayer` `!mythAtk`의 '붉은 균열 마법진'을 캐릭터별 팔레트(녹테론 `outer #c084fc·inner #e8eef8·glow #a855f7` / 테오메카 `outer #e2e8f0·inner #99f6e4·glow #cbd5e1`)로 분기. 미등록 초월(성운 창세룡)·전설·일반은 기존 경로 그대로(무변경).
  4. **검수 페이지** — `preview.js` `ATK_CHARS`에 `theomecha`·`noctheron` 추가(`/preview.html` 캐릭터 탭 5컷 공격 모션 패널 6종).
  5. **캐시 버스터** `?v=20261227_2` → `?v=20261229_1`(35개 파일 178곳). `node --check` 전 JS 통과 · `npm run web:build` 완료.
  6. **커밋·배포** — 구현 커밋 `de6f347`(origin/main) → 익명 임시 배포 `zippy-cerulean-twtykam.tmp.now` → claim → 기존 `eldonia-chronicle`를 **`eldonia-chronicle-prev26`**으로 보존·개명 → 새 프로젝트를 **`eldonia-chronicle`**로 개명하고 `eldonia-chronicle.vercel.app` 도메인을 Production으로 이전(Valid Configuration). 라이브 `https://eldonia-chronicle.vercel.app/?v=20261229_1` · `/preview.html` 확인(라이브 스모크: 두 캐릭터 컷 0~4 도달·프레임 5/5 로드·콘솔/4xx 0).
  7. **검증** — 결정론적 A/B `tmp/v26_probe.py` **41/41**(390×844, v25 `173fe2c` vs v26, 가상 rAF 시계·같은 시드): 녹테론·테오메카 컷 0~4 도달·`mythSlash` `el` 일치, 대기 링 diff 녹테론 18,792px·테오메카 22,533px, 컷1~5 diff 36,497~61,862px. 회귀: 성운 창세룡·천둥 백호·황금 불사조·수정 용·구름멍 대기·컷1~5 **전부 diff 0**(30/30). `tmp/v26_preview_check.py` — `/preview.html` 캐릭터 탭 6패널·새 10컷 1400×920 로드·컷 전환 정상, 콘솔/페이지 에러 0. 스크린샷 `downloads/eldonia_v26_apply/`(`noctheron_idle_and_5cut.png`, `theomecha_idle_and_5cut.png`, `regression_others_check.png`, `idle_ring_color_before_after.png`, `preview_chars_5cut.png`).

- **v25: 초월 신수 테오메카·녹테론 기본 공격 궤적 색(은색·보라) + 5컷 프레임 체급 보정 (정일님 요청 — 뮤즈 v24 5컷을 마저 손봄)**

- **v25: 초월 신수 테오메카·녹테론 기본 공격 궤적 색(은색·보라) + 5컷 프레임 체급 보정 (정일님 요청 — 뮤즈 v24 5컷을 마저 손봄)** — 수정 파일: `src/js/scenes/fieldRpg.js`, `assets/chars/{theomecha,noctheron}-atk{1..5}.svg`(베일 제거), `index.html` · `preview.html` · `src/**`(캐시 버스터만) · `HANDOFF.md` · `README.md`.
  1. **궤적 색상 — `MYTH_ATK` 팔레트(신규 상수, `fieldRpg.js` 상단)** — 캐릭터 id별 색. **녹테론(noctheron)** = 은색 고온 코어(`#FFFFFF`·`#E9D5FF`) + 보라 궤적(`#C084FC`·`#A855F7`·`#7C3AED`·`#4C1D95`) + 은빛 림(`#E8EEF8`) · **테오메카(theomecha)** = 은색 궤적(`#FFFFFF`·`#E2E8F0`·`#CBD5E1`·`#94A3B8`·`#64748B`) + 아주 옅은 청록(`#5EEAD4`) 포인트. 적용: `drawMythSlash`(초승달 궤적 — `mythSlash` FX에 `el` 추가) · `drawMythMagicCircle`(발밑 8각 별 마법진) · `drawPlayer` 컷1 점화 · 컷2~3 파편/불티/별가루(`update`) · 피격 히트 플래시·파편(`damageMonster`/`mythHitT`, `m.mythHitEl`). **미등록 캐릭터(성운 창세룡·전설 3종·일반)는 기존 붉은·금빛 리터럴 경로 그대로 → 픽셀 diff 0**. (`rgba(c,a)` 헬퍼 추가)
  2. **5컷 프레임 체급 보정 — `MYTH_FRAME_FIT`** — 뮤즈 v24의 5컷은 프레임(1400×920) 안에 낫/망치 궤적까지 포함해 알파 높이 900을 맞춰, 캐릭터 몸높이가 대기의 약 50~75%로 작고 컷마다 들쭉날쭉했다(녹테론 몸높이 458~587px/900 · 테오메카 380~566px/900). `drawPlayer` `useMythFrame`에서 캐릭터별 배율 `s`(녹테론 1.40 · 테오메카 1.75)로 발바닥(`feet`: 녹테론 858 · 테오메카 838)을 기존 발밑 기준선 위치에 고정한 채 확대 → 대기 대비 몸높이: 녹테론 89~114%(컷1·3·5 = 104·108·114%, 중앙값 108%) · 테오메카 77~115%(정점 컷3 = 92%, 기립 컷1·5 = 108·115%). 컷별 개별 배율은 쓰지 않는다 — 5컷의 보석·머리 크기(녹테론 눈 간격 · 테오메카 흉갑 보석)가 컷 간 일정해 포즈(점프·허리 굽힘)에 따른 높이 차이를 그대로 살린다. 등록 외 캐릭터는 원본 그대로(1.0).
  3. **자산 정리** — `assets/chars/{theomecha,noctheron}-atk{1..5}.svg` 내장 WebP에서 프레임 뒤 반투명 흰 사각 베일(알파 9~/255) 제거(알파 ≤16 & RGB ≥230만 0으로). 같은 1400×920 SVG 래퍼 형식 유지.
  4. **캐시 버스터** `?v=20261227_1` → `?v=20261227_2` 일괄(24개 파일 178곳). `node --check` 전 JS 통과 · `npm run web:build` 완료.
  5. **커밋·배포** — 구현 커밋 `b73d8ed`(origin/main) → 익명 임시 배포 `flying-crater-2qatqac.tmp.now` → claim → 기존 `eldonia-chronicle`를 **`eldonia-chronicle-prev25`**로 보존·개명 → 새 프로젝트를 **`eldonia-chronicle`**로 개명하고 `eldonia-chronicle.vercel.app` 도메인을 Production으로 이전(Valid Configuration). 라이브 `https://eldonia-chronicle.vercel.app/?v=20261227_2` · `/preview.html` 확인.
  6. **검증** — 결정론적 A/B 헤드리스 `tmp/v25_probe.py` **41/41**(390×844, v24 `ee216b8` vs v25, 가상 rAF 시계·같은 시드): 녹테론·테오메카 컷 0~4 도달 · `mythSlash` `el` = 캐릭터 · 컷1~5 픽셀 diff 50,543~118,908px(녹테론 50,543~115,198 · 테오메카 54,162~118,908) · 대기(idle) diff 0(체급 보정은 공격 중에만). 회귀: 성운 창세룡·전설 3종·일반(구름멍) 대기·컷1~5 **전부 diff 0**(무변경). 콘솔/페이지 에러 0. 스크린샷 `downloads/eldonia_transcend_fix/`.

- **v22: 초월 신수 스킬 시전 시 옛날 긴 검·거대 붉은 호 제거(안 A — 정일님 확정)** — 수정 파일: `src/js/scenes/fieldRpg.js`(1줄 + 주석) · `index.html` · `preview.html` · `src/**`(캐시 버스터만) · `HANDOFF.md` · `README.md`.
  1. **`drawPlayer` 검 스윙 분기(약 4047번 줄)** — `if (mythAtk || legAtk)` → `if (mythAtk || legAtk || (isMyth && P.attack && (P.attack.cast || P.attack.swing || P.attack.lunge)))`. 초월(`성운 창세룡`)이 스킬을 시전(`cast`=투사체·기둥·자기중심 광역 등 / `swing`=참격 / `lunge`=돌진)할 때 옛 `drawSword`(132×cs 긴 검)와 `highLayers` 거대 붉은 호(반경 196×cs)를 그리지 않고 스킬 자체 이펙트(`castflash`·투사체·`shock_ring`·`impact_el`·`pillar` 등)만 남긴다.
  2. **무변경(절대 보존)** — 초월·전설 기본 공격 5컷(`mythAtk`/`legAtk` + `mythSlash`/`legSlash`), 전설·일반 캐릭터 기본 공격·스킬, 회전(`spin`) 스킬(`회전 검기`·`광폭 참격`·`회오리 베기` 등)의 스윕 연출, v20 스킬 `shock_ring`+스파크, v21 `preview.html` 스킬 임팩트 미리보기, 로비·보드판·장비실·전직·스킬·아레나·마이룸·도감·설정.
  3. **캐시 버스터** `?v=20261224_2` → `?v=20261227_1` 일괄(24개 파일 178곳 — `index.html`·`preview.html`·`src/**`). `node --check` 전 JS 통과 · `npm run web:build` 완료.
  4. **검증** — 결정론적 A/B 헤드리스 `tmp/v22_myth_skill_probe.py` **27/27**(같은 시드·가상 rAF 시계로 v21 `f7474a4` vs v22 프레임 픽셀 비교, 390×844): 초월 `성운 창세룡` × `firebolt`(projectile·cast)·`pierce`(dash_strike·lunge)·`quake`·`frostnova`(aoe_self·cast)·`genesis`(pillar·cast) 시전 중 before/after diff 13,875~79,679px(= 제거된 긴 검·붉은 호), after 프레임 바깥 반경(≥150 CSS px) 선명한 빨강 픽셀 0~69(before 118~12,069), `slash`·`cleave`(spin) diff 0(무변경). `tmp/v22_skill_probe.py` **40/40**(v20 `shock_ring`+스파크 유지·basic `slash`), `tmp/v22_regress_probe.py` **92/92**(390×844·360×660 초월 5컷 `mythSlash`·전설 3종 5컷 `legSlash`·일반 `slash` 유지), 콘솔/페이지 에러 0·실패 요청 0·구버전 `?v=20261224_2` 요청 0. 스크린샷 `downloads/eldonia_v22_myth_skill_clean/`(before/after/diff + 5스킬 비교 시트 `00_sheet_before_after_diff.png`).

- **v21: `preview.html` 스킬 탭 인게임 스킬 임팩트 미리보기** — 수정 파일: `src/js/scenes/fieldRpg.js`(프리뷰 전용 export API만 추가, 본편 동작·화면·로직 무변경) · `src/js/preview.js` · `src/css/preview.css` · `HANDOFF.md` · `README.md` (그 외 21개 파일은 `?v=20261224_2` 치환만; `preview.html`은 캐시 버스터 갱신만).
  1. **스킬 카드 120종 전체에 `▶ 이펙트 보기` 버튼**(`.pv-fx-open`) → 모달(`#pvFxModal`, 모바일 390×844·데스크톱 반응형·360×660에서도 열림)에서 **실제 원정 필드(forest 테마 · 시작 광장 주변 잔디/바닥) 청크 배경 캔버스** 위에 허수아비 몬스터 3마리(근접 `m-slime` 1,500 · 중거리 `m-goblin` 1,750 · 주변 `m-mushroom` 1,650 HP — 체력 0이면 0.55초 뒤 자동 리셋, 넉백 후 제자리 복귀)와 시전자를 배치하고 **인게임과 같은 스킬 연출**을 재생한다.
  2. **`fieldRpg.js` 최소 export/프리뷰 진입 API** — `startSkillPreview({canvas, skillId, charId})` · `stopSkillPreview()` · `replaySkillPreview()` · `setSkillPreviewChar(charId)` · `resizeSkillPreview()` · `skillPreviewInfo()` · `SKILL_PREVIEW_CHARS` · `SKILL_PREVIEW_RANK`. 프리뷰는 별도 `S` 세션을 세우고 본편 함수를 그대로 호출한다: `buildWorld()`·`buildSprites()`·`makeFieldSkill()`(→ `classifyFieldSkill`·`SKILL_FX_RANK`) · `useSkill(0)` → `castRitual`·`castSkill`(arc·dash_strike·projectile·sky_strike·aoe_self·aoe_far·meteor·pillar·heal·regen·shield·buff_atk·control 그대로) · `hitMonster`→`damageMonster`→`addFloat` · `render()`(drawFx·drawProjectile·drawParticle·drawFloat·drawPlayer·drawMonster·drawCine 등) · `pvUpdate(dt)`(FX/파티클/데미지 숫자/투사체/예약 타격/흔들림/암전·섬광/카메라). `PV_MODE` 가드로 `portalSaved`/`portalSave`(localStorage)를 막고, `bossSpawned:true`로 `killMonster`의 `spawnBoss()`(HUD DOM)를 막으며 코인은 획득·골드 반영 없이 물리만 — **본편 localStorage는 읽지도 쓰지도 않음**(검증: 전후 `localStorage.length === 0`). `state.char`는 프리뷰 중에만 임시로 바뀌고 `stopSkillPreview()`에서 원복.
  3. **모달 UI·컨트롤** — 스킬 이름·등급 태그·속성·직업·타입 + **연출 등급 표시**(`등급 <등급> · 연출 R1~R4`: 일반/희귀 R1 기본 시전 · 영웅 R2 이중 충격파 · 전설 R3 시전 의식 · 초월 R4 천체 마법진) · **시전자 칩 5종**(구름멍[기본·일반] · 천둥 백호 · 황금 불사조 · 수정 용 · 성운 창세룡 — 누르면 즉시 체급·외형과 함께 재시전) · `⟲ 다시 재생`(잔여 연출 정리 후 같은 자리에서 재시전) · `🔁 자동 반복`(2.3초 간격 토글) · `닫기`/`X`/바깥 탭/`ESC` · 창 크기 변경 시 캔버스·허수아비 재배치. 닫기·탭 전환 시 RAF 루프·자동 반복 타이머·keydown/resize 리스너 정리.
  4. **보조/버프/회복/보호막** — 회복(`heal`)·재생(`regen`)은 시전자 체력을 42%로 낮춰 `+숫자` 회복 플로팅이 보이게 하고, 보호막(`shield`·`hex_dome`)·공격/가속 버프(`buff`·오라)·봉쇄(`control`·`hex_flake`·기절 표시)도 그대로 동작.
  - 캐시 버스터 `?v=20261224_1` → `?v=20261224_2` 일괄(24개 파일 177곳 — index.html·preview.html·src/**.js). `node --check` 전 JS 통과 · `npm run web:build`. 헤드리스: `tmp/v21_preview_probe.py` 390×844 **243/243** · 1280×900 **185/185**(스킬 12종·8종: 회전 검기·불꽃탄·화염구·천둥 일격·연쇄 번개·유성 낙하·창세의 일격·검의 우리(R4)·치유·민첩 강화·철벽 방어·빙옥 감옥 — 캔버스 픽셀 변화 diff·데미지 숫자·몬스터 HP 감소·시전자 변경(전설 3종·초월)·다시 재생·자동 반복 2회·닫기 4방식·탭 전환 정리·RAF 정지·resize·`localStorage.length === 0`·콘솔/페이지 에러 0·4xx 0·구버전 요청 0), `tmp/v21_extra_shots.py` 14/14(시전자 체급 비교·360×660 모달), 본편 회귀 `tmp/v21_skill_probe.py` 40/40(v20 스킬 `shock_ring`+스파크 유지) · `tmp/v21_regress_probe.py` 92/92(전설 3종·초월 5컷·일반 `slash` 유지). 스크린샷 `downloads/eldonia_v21_skill_preview/`.

- **v20: 원정 스킬 검 궤적 정리(안 B) + 별도 도감·검수 페이지 `preview.html`** — 수정/신규 파일: `src/js/scenes/fieldRpg.js` · `preview.html`(신규) · `src/js/preview.js`(신규) · `src/css/preview.css`(신규) · `tools/build-web.mjs`(www에 preview.html 포함) · `HANDOFF.md` · `README.md` (그 외 21개 파일은 `?v=20261224_1` 치환만).
  1. **스킬 대형 검 궤적 제거 → 작은 충격 링 + 스파크** — `fieldRpg.js`의 `castArc`(spin의 큰 `nova` r=range·`blade` 제거 → `shock_ring` r=range×0.40/0.32 · 스파크), `castArc` 비spin(대형 `slash` 제거 → 전방 타격점 `shock_ring` r=range×0.30×(0.86+R×0.05) · 스파크), `castDashStrike`(`slash` 2곳 제거 → `shock_ring` r=44~52 · 스파크 추가; `burst`·`impact_el`은 유지), `castAoeSelf`(style `blade`·`storm`일 때 `nova`·`blade`/`storm`·대형 `ringwave`/`impact_el` 제거 → `ringR = min(r×0.42, 78)`인 `shock_ring` 1~2개 + `impact_el` r≤88 + `ringwave` ≤92 + 스파크. frost·quake·void·star 등 다른 속성 연출은 기존 그대로). 판정 범위(`range`/`radius`)·데미지·쿨타임·등급 시전 의식(`castRitual`)은 무변경. **`mythSlash`·`legSlash` 기본 공격 5컷과 일반 기본 공격 `slash`는 절대 무수정**.
  2. **`/preview.html` 도감·검수 페이지** — 본편 `index.html`·기존 씬 코드 무수정, 독립 파일 3개로 제작. 실제 모듈(`items.js`·`gear.js`→`gear2.js`·`skills.js`→`skills2.js`·`chars.js`·`art.js`·`minigames/index.js`)을 `?v=20261224_1`로 직접 import해 데이터가 바뀌면 자동 반영. 다크 판타지 톤·모바일(390×844)·데스크톱 반응형, 상단 5탭 sticky 고정.
     - **아이템**(5종): 아이콘(`ITEM_ICON_ART`)+이모지·이름·분류(소모품)·가격/상한·설명·검색.
     - **장비**(315종): `gear2Art` 일러스트·이름·부위·등급·`✦ 유일`(6종 무지개 테두리)·속성·`gearStatText` 능력치 + 부위/등급/유일 필터·검색.
     - **스킬**(120종): 아이콘(`s.icon`)·이름·직업(`CLASSES`)·속성(`ELEMENTS`)·타입·등급·부(`1부 공통/2부 전직/3부 초월`)·`위력 ×dmg · hits타 · 쿨 cd턴`·설명 + 직업/속성/등급 필터·검색.
     - **캐릭터 외형**(14종): 일반 10·전설 3·초월 3 그룹, `charImg`·등급·표시 크기(`charScale`)·능력치 배율(`charMul` Lv.1→Lv.5)·패시브·설명 + 전설 3종·초월 **5컷 공격 모션 프레임 시트**(`atkFrames`, 92ms/컷)와 재생/일시정지·컷 선택 미리보기.
     - **미니게임**(14종): `MG_INFO` 카드(이모지·이름·종류·설명·단계별 힌트·제한 시간) + 난이도 1~4단계 선택, 카드 탭 → `playMinigame({type, tier})` 모달에서 바로 플레이. 본편 세이브(localStorage) 무오염(검증: 실행 전후 `localStorage.length === 0`).
  - 캐시 버스터 `?v=20261222_27` → `?v=20261224_1` 일괄(22개 파일 167곳 + 신규 preview 3파일). `node --check` 전 JS 통과 · `npm run web:build`. 헤드리스: `tmp/v20_preview_probe.py` 96/96(390×844·1280×900, 탭 5·필터·검색·이미지 깨짐 0·모션 재생/정지·미니게임 2종·sticky·가로 넘침 0·콘솔/에러 0), `tmp/v20_skill_probe.py` 40/40(스킬 5종 slash/blade/storm/nova 미사용·shock_ring·적중·기본 공격 slash 유지), `tmp/v20_regress_probe.py`(v19 회귀) 92/92. 스크린샷 `downloads/eldonia_v20_preview/`.

- **v19: 전설 신수 3종(천둥 백호 · 황금 불사조 · 수정 용) 전용 기본 공격 5컷** — 수정 파일: `src/js/scenes/fieldRpg.js` · `src/js/data/chars.js` · `assets/chars/{thundertiger,goldenphoenix,crystaldragon}-atk{1..5}.webp` · `tools/make_v19_legend_atk.py` · `HANDOFF.md` · `README.md` (그 외 21개 파일은 `?v=20261222_27` 치환만).
  1. **5컷 키프레임 생성·정규화(15장)** — 각 캐릭터 원본(`assets/chars/{id}.png`) 기준 편집 → 크로마 배경(천둥 백호·수정 용 그린 `#00FF00`, 황금 불사조 블루 `#0000FC`) 제거·디스필 → `tools/make_v19_legend_atk.py`로 공통 캔버스 **1400×920 · axisX 700 · baseY 902 · figH 900**(v16/v18과 동일)에 정규화 → `assets/chars/{id}-atk{1..5}.webp`(103~165KB). 원본 생성키 `downloads/legend_atk_v19/*_raw*.png` · 육안 검수 시트 `sheet_{thundertiger,goldenphoenix,crystaldragon}_norm.png`.
     - 천둥 백호: ① 낮게 웅크려 앞발 뒤로 당기고 번개 응축 ② 우뚝 일어나 앞발을 높이 드는 도약 초입 ③ 오른 앞발 정면 대각 할퀴기 정점(번개 발톱 궤적) ④ 발톱 궤적이 아래로 지나가며 갈기·꼬리 휘날림 ⑤ 착지 잔심
     - 황금 불사조: ① 양 날개를 뒤로 젖혀 화염 응축 ② 상체를 숙여 날개를 앞으로 모아 돌진 초입 ③ 거대한 날개를 앞으로 휘둘러 불꽃 베기 정점 ④ 불꽃 깃털·꼬리가 휘날리는 회전 관성 ⑤ 날개를 접으며 복귀
     - 수정 용: ① 상체를 젖히며 뿔·발톱·가슴에 수정 기운 응축 ② 목·상체를 앞으로 뻗으며 앞발을 드는 초입 ③ 수정 발톱 강타 정점(날개·꼬리 비틂·수정 파편) ④ 관성으로 몸이 앞쏠리고 수정 파편 흩날림 ⑤ 상체를 일으켜 균형 회복
  2. **전설 기본 공격 5컷 경로** — `playerAttack`에서 `S.charTier === 'legend' && LEGEND_ATK[state.char]`면 `A.leg = true` · `LEG_ATK_DUR = 0.46s` · `atkCd 0.46s` · 피해 `LEG_ATK_DPS_K = 0.46/0.40 = 1.15배`(0.40초 주기 DPS 동일). 컷 경계 `LEG_CUT1~4 = 0.18 / 0.36 / 0.60 / 0.80` · 타격 `LEG_HIT_P = 0.48` · `legCutOf(p)`. 프리로드 `if (atkFrames[state.char])`. `drawPlayer`는 `legAtk`일 때도 `atkFrames[state.char]` 5장을 같은 `atkFrameMeta`로 그린다(포즈는 초월의 65% `K=0.65` 절제). `info().attack`에 `leg` 추가·`cut`이 전설에서도 계산됨.
  3. **속성별 `legSlash` 궤적 FX**(`drawLegSlash` · `drawBoltClawSlash` · `drawFlameWingSlash` · `drawCrystalSlashFx`, 크기 `sz = 124.8px` = 전설 1.20배): 컷2 진입(0.18)에 `addFx` — `dur (1-0.18)×0.46 = 0.377s` · `sweep (0.60-0.18)×0.46 = 0.193s` · `spread (0.80-0.60)×0.46 = 0.092s` → 컷4에서 반경 +10% 확산·두께 감소 → 컷5 페이드아웃.
     - 천둥 백호 `boltClaw`: 청백·하늘·파랑 3줄 발톱(반경 0.52/0.68/0.84×sz) + 지그재그 번개 줄기·금빛 테·번개 가지·청백 십자 스파크
     - 황금 불사조 `flameWing`: 황금→주홍 화염 날개 초승달(내경 0.50×sz·두께 0.32×sz) + 일렁이는 불꽃 혀·금빛 깃털 줄기 5줄·불꽃 플레어
     - 수정 용 `crystalSlash`: 청백→하늘→보라 수정 참격(내경 0.56×sz·두께 0.26×sz) + 각진 결정면·에코 아크 2줄·다이아몬드 파편 6개·수정 플레어
  4. **타격감** — 적중 시 `damageMonster(..., legEl)`로 몬스터 `legHitT 0.24s` 속성색 별 모양 히트 플래시 + 속성 파티클(천둥 스파크 · 불사조 불티 · 수정 파편/스타), 히트스톱 40ms · 화면 흔들림 3.4px(초월 60ms·4.5px보다 약하게).
  - 보존: 초월 `nebuladragon` 5컷·`mythSlash`·8각 별 마법진·`MYTH_*` 상수와 일반~영웅 모션(`slash` 경로)·다른 화면은 무수정(v18 코드 그대로). 전설 스킬(cast)의 기존 검 스윙 연출도 그대로.
  - 검증(스크린샷·픽셀 diff 생략): `node --check` 통과 · `npm run web:build` · 캐시 버스터 `?v=20261222_26` → `?v=20261222_27`(22개 파일 167곳) · 헤드리스(390×844·360×660) 92개 체크 전부 통과 — 콘솔/페이지 에러 0·실패 0·4xx 0·구버전 요청 0, 전설 3종 각각 `mythFramesReady` 5장 true · 컷 `[0,1,2,3,4]` · `legSlash`(el=각 캐릭터) · `slash`/`mythSlash` 미사용 · 적중·히트스톱 0.04 확인, 초월(`mythSlash`·5컷)·일반(`slash`) 회귀 정상.

- **v18 (`4cee4eb`): 원정 필드 체급 통일(일반 1.00 · 전설 1.20 · 초월 1.35) + 초월 신수(성운 창세룡) 기본 공격 3컷 → 5컷 확장** — 수정 파일: `src/js/scenes/fieldRpg.js` · `src/js/data/chars.js` · `assets/chars/nebuladragon-atk{1..5}.webp` · `tools/make_v18_nebula_atk.py` · `HANDOFF.md` · `README.md` (그 외 21개 파일은 `?v=20261222_26` 치환만).
  1. **원정 필드 체급 통일** — `fieldRpg.js`의 v17 `FIELD_TRANSCENDENT_SCALE = 0.70` · `charScale(id)` 곱셈을 제거하고 필드 전용 `FIELD_TIER_SCALE = { normal: 1.00, legend: 1.20, transcendent: 1.35 }` · `fieldCharScale(id)`로 교체. `drawPlayer` `size = 104 × cs` → 일반 **104px** · 전설 **124.8px** · 초월 **140.4px** (v17: 전설 180.5px · 초월 150.3px). 그림자(`29×cs` 등)·후광·오라·마법진(R = `0.50×size` = 70.2px · 선 두께 `u = cs/(1.72×1.20)` = 0.654)·전설 기본 공격 궤적(검 `0.52×size` = 64.9px · 호 `0.67~0.755×size` = 83.6~94.2px · 두께 `0.30×size` = 37.4px)·초월 초승달 궤적(`sz = 104×cs` = 140.4px · 내경 `0.62×sz` = 87.0px · 두께 `0.245×sz` = 34.4px · `U = sz/(104×1.72×1.20)` = 0.654)·잔상·스킬 시전 높이가 모두 새 체급에 비례. **`chars.js` `CHAR_DISPLAY_SCALE`(1.55/1.72)은 무변경** → 로비·장비실·도감 등 다른 화면 크기 불변. 판정(`doAttackHit` R=96)은 기존 그대로.
  2. **초월 기본 공격 3컷 → 5컷** — 기존 확정 3컷 재활용(준비 → `atk1`, 정점 휘두르기 `atk2` → `atk3`, 마무리 `atk3` → `atk5`), 중간 2컷만 신규 생성(`downloads/transcendent_atk_preview/extra_cutA_midswing_key.png` ← 컷1 기준 편집 = 가속·내려치기 초입, `extra_cutB_follow_key.png` ← 정점 휘두르기 기준 편집 = 팔로우스루, 크로마 블루 #0000FC 배경 제거) → `tools/make_v18_nebula_atk.py`로 공통 캔버스 1400×920(axisX 700 · baseY 902 · figH 900) 정규화 → `nebuladragon-atk2.webp` · `atk4.webp`. `chars.js` `atkFrames.nebuladragon` 5장 배열.
  3. **5컷 진행률 매핑**(`MYTH_CUT1~4 = 0.18 / 0.36 / 0.60 / 0.80`, `mythCutOf(p)`) — `<0.18` 컷1 준비(살짝 뒤로 젖힘 + 검날 붉은 기운 점화) / `<0.36` 컷2 가속(상체 회전 시작 + 초승달 궤적 스윕 시작 + 불티) / `<0.60` 컷3 정점 휘두르기(전진 lunge 최대 · 타격 `MYTH_HIT_P = 0.48` · 잔상 2줄) / `<0.80` 컷4 팔로우스루(움직임 완화 + 궤적 바깥 +10% 확산하며 두께 감소) / `≥0.80` 컷5 마무리(잔심 회복 + 궤적 붉게 페이드아웃). 기본 공격 **dur 0.44 → 0.50초**, `atkCd` 0.50초(가속 0.78배 동일), `MYTH_ATK_DPS_K = 0.50/0.40 = 1.25`로 피해 1.25배 보정 → 기존 0.40초 주기 DPS 동일. `mythSlash` FX는 컷2 진입(0.18)에 생성(`dur` 0.41s · `sweep` 0.21s · `spread` 0.10s).
  - 캐시 버스터 `?v=20261222_25` → `?v=20261222_26` 일괄 갱신(22개 파일: `index.html` + `src/**`). 정일님 지시("캡처는 할 필요없어")에 따라 스크린샷 캡처·픽셀 diff는 생략하고 `node --check` + `npm run web:build` + 헤드리스 로드 확인.
- **v17: 정일님 실플레이 피드백 3건 핀셋 수정** — `src/js/scenes/fieldRpg.js` · `src/css/fieldRpg.css`만 수정(다른 화면·다른 모듈 무변경, 변경은 `?v=20261222_25` 치환뿐).
  1. **초월 신수(성운 창세룡) 원정 필드 체급 ×0.70(30% 축소)** — `fieldRpg.js`에 필드 전용 `FIELD_TRANSCENDENT_SCALE = 0.70` · `fieldCharScale(id)`를 추가하고 `drawPlayer`의 `size`(214.7→**150.3px**)·그림자·후광·오라·마법진(`drawMythMagicCircle` R 107.3→**75.1px**, 선 두께 ×0.70)·기본 공격 궤적(`mythSlash` sz 214.7→**150.3px** · 내경 R0 133.1→**93.2px** · 최대 두께 Tm 52.6→**36.8px** · 선 두께/플레어/오프셋 ×0.70)·3컷 프레임·잔상·스킬 시전 높이가 모두 함께 축소. `chars.js` `charScale`(1.72)은 그대로 → 로비·장비실 등 다른 화면의 초월 크기 불변.
  2. **전설 신수(수정 용·천둥 백호·황금 불사조) 기본 공격 궤적만 축소, 캐릭터 크기 유지** — 캐릭터 `size = 104×cs×1.12 = 180.5px` 그대로. `drawPlayer` 전설 스윙(`isLegend`)을 `size` 비례로: 검 길이 132×cs(204.6px)→**0.52×size(93.9px)**(잔상 검 4줄 동일), 호 반경 196·188·184·182·205×cs(303.8·291.4·285.2·282.1·317.8px)→**0.72·0.69·0.675·0.67·0.755×size(130.0·124.6·121.9·121.0·136.3px)**, 두께 82·58·34·17·7×cs·1.1375→**0.30·0.20·0.12·0.06·0.026×size(54.2·36.1·21.7·10.8·4.7px)**, 궤적 파편 반경 291~344→**123~139px**·크기 26→**18px**. 판정(`doAttackHit` R=96+몬스터 반경 ≈110~116px)과 시각 내경(121~136px) 정합.
  3. **원정 스킬 버튼 3개→5개** — 원인은 필드 DOM에 `frSk0~2` 3개만 있고 `S.dom.skEls`·쿨타임 루프(`i<3`)·키 바인딩(1~3)이 3칸 고정이었음(데이터 `fieldSlots`·`buildSkills()`는 이미 5칸). `frSk3`·`frSk4` 버튼 추가, `skEls` 5개, 쿨타임 루프 `s.skills.length`, 키 `4`·`5` 추가. `fieldRpg.css`에서 메달 5개를 공격 버튼 중심(우 66·아래 63) 반경 110px 부채꼴(78°→185°)로 배치(`right/bottom`: sk0 22/150 · sk1 73/148 · sk2 119/125 · sk3 147/83 · sk4 157/32, 간격 ≈52px) → 390×844·360×660 모두 버튼·이름표 박스 겹침 0 · 잘림 0 · 우측 여백 22px↑ · 조이스틱과 22px↑ 이격. 이름표는 sk0~2는 메달 위 3px, 왼쪽 아래 sk3·sk4는 부채꼴 안쪽(메달 오른쪽 4px)에 배치.
  - 캐시 버스터 `?v=20261222_24` → `?v=20261222_25` 일괄 갱신(24개 파일). 정일님 지시("캡처는 할 필요없어")에 따라 스크린샷 캡처·픽셀 diff는 생략하고 `node --check` + `npm run web:build` + 헤드리스 로드(Console/DOM) 확인.
- **v16: 초월 신수 '성운 창세룡' 기본 공격 3컷 키프레임 모션 + 대형 초승달 검 궤적 + 붉은·황금 8각 별 마법진 + 타격감** — 정일님이 확정 시안(`downloads/transcendent_atk_preview/01~03`)을 보고 "🔥 이대로 게임(v16)에 바로 적용하기"로 확정한 범위만 핀셋 적용(원정 필드 `fieldRpg.js` + `data/chars.js` + `assets/chars/nebuladragon-atk{1,2,3}.webp`).
  - **확정 에셋**: `extra_cut{1,2,3}_*_key.png`를 `tools/make_v16_nebula_atk.py`로 공통 캔버스 1400×920(몸통 중심축 x=700 `axisX` · 발밑 기준선 y=902 `baseY` · 표시 높이 900 `figH`)에 정규화해 WebP(약 200~250KB)로 저장 → `chars.js` `atkFrames.nebuladragon`·`atkFrameMeta` 등록, `fieldRpg.js`가 초월 신수 필드 진입 시 프리로드. `drawPlayer`는 `k = size/figH`로 기존 신수와 같은 발밑 앵커·표시 높이에 그린다(프레임 전환 시 위아래 튐 없음).
  - **3컷 전환**(`P.attack.myth === true` 기본 공격만, `spin`/`cast` 스킬 제외): 진행률 `p<0.24` **컷1 준비**(살짝 뒤로 젖힘 + 검날 붉은 기운 점화·불티·별가루) → `0.24≤p<0.64` **컷2 휘두르기**(전진 lunge + 미세 잔상 2줄 + 대형 초승달 궤적) → `p≥0.64` **컷3 마무리**(잔심 + 궤적 여운 페이드아웃). 공격 방향에 맞춰 `P.flip` 동기화(좌방향 반전 일관).
  - **밸런스**: 기본 공격 `dur` 0.30→**0.44초**, `atkCd` 0.40→0.44초(가속 시 0.78배 동일), 피해 ×1.10 보정(`MYTH_ATK_DPS_K`)으로 기존 주기 DPS 동일. 타격 프레임 `p=0.42`.
  - **대형 초승달 궤적**(FX `mythSlash`·`drawMythSlash`, `lighter` 블렌딩): 내경 `0.62×size`·최대 두께 `0.245×size`, 각도 `-0.98~+2.62rad`(우측 기준 시계방향, 좌우 반전·상하 회전 대응). 안쪽 백색→금빛 고온선·중간 진홍·바깥 짙은 적색 그라데이션 + 동심 스트라이크 + echo arc 3줄 + 검끝 시작점/앞끝 십자 플레어 + 바깥 블룸. 휘두르기 중 궤적 앞끝에서 접선 방향 불티·별가루·홍옥/금속 파편 방출. 마무리 구간엔 `hot=fade^2.2`·두께 감소로 얇고 붉은 잔상만 남김. `shadowBlur` 대신 겹친 반투명 스트로크로 글로우를 만들어 소프트웨어 렌더에서도 프레임 저하 없음(헤드리스 실측 idle 41fps → 공격 36.5fps).
  - **발밑 마법진** `drawMythMagicCircle`: `ctx.scale(1,0.34)` 원근 타원의 **붉은·황금 8각 별 마법진**(정사각형 2개 8각 별 + 반전 8각 내별 + 룬 눈금 32개 + 링 위 다이아몬드 + 황금 링, 진홍 장판·붉은 글로우)이 컷1에서 점화(`0.58→1.0R`)되고 휘두르기에서 팝(`+17%`)·확산 후 컷3에서 fade. 공격 중엔 기존 **노란 타원 후광 링**과 `drawPlayerAura` 오라 링을 숨겨 겹침 제거(평소/이동/스킬땐 기존 그대로).
  - **타격감**: `damageMonster(..., myth)` — 피격 몬스터 `mythHitT` 0.28초 **흰색 별 모양 히트 플래시 + 붉은 글로우**, 붉은 불티·홍옥/금속 파편, 치명타 시 골드 그라데이션 **`CRITICAL`** 라벨 + 30px 큰 데미지 숫자(신규 float `critM`/`dmgM`, 기존 `CRIT!`·`dmg`는 그대로), 적중 순간 **히트스톱 0.06초**(`S.hitstop`, loop에서 게임 시간만 정지·렌더 유지) + 화면 흔들림 4.5px.
  - **보존 확인**: 일반·영웅·전설 신수의 기본 공격·이동 모션은 기존 경로 그대로(`A.myth`는 초월 기본 공격에만 설정; 전설/일반 공격 시 `slash` FX 유지 확인). 다른 씬(`lobby.js`·`board.js`·`equip2.js`·`arena2.js`·`room2.js`·`world2.js`)은 무수정, v15 대비 픽셀 diff 로비 0.21%(배경 반짝임 애니메이션)·장비실 0.000%·원정 목록 0.000%·아레나 0.000%·도감 0.000%.
  - **검증**: `tools/eldonia_v16_check.py`(390×844·360×660, 로컬/라이브 겸용) — 콘솔·페이지 에러 0, 네트워크 실패 0, 구버전 `?v=20261222_23` 요청 0, 컷 0/1/2 전환·`mythSlash`·히트스톱 0.06s·좌방향 반전·전설/일반 회귀 모두 통과. 캡처 `downloads/eldonia_v16_transcendent_atk/`(01~04 + regress/). `tools/compose_v16_seq.py`로 3컷 묶음 `04_attack_sequence_3up.png` 생성.
  - 캐시 버스터 `?v=20261222_23` → `?v=20261222_24` 일괄 갱신(21개 `src/**` + `index.html`, 167곳).
### v15 요약 (`67ec161`)

- **원정 방치형 파견 제거** (`world2.js`): 정일님 결정("방치형은 아예 빼면 좋겠어. 1번으로 하자")에 따라
  - 지역 카드 우측 상단 **`출발` 버튼(15초/2분/10분 파견)**, 상단 진행 중 박스(`exp-running2` 타이머·`가속해서 바로 마치기`·`원정 보상 받기`),
    `chooseDuration()`(15초/2분/10분 선택 모달), `startExpedition()`, `claimExpedition()` UI를 완전히 제거.
  - 지역 카드에는 **`필드 탐험 시작` 버튼 하나만** 남기고, 카드 상태 문구는 `필드 탐험 가능` / `${unlock}스테이지 개방`으로 정돈.
  - 상단 안내 문구 → `아래 지역을 골라 직접 필드를 탐험해 보세요`.
  - 하단 각주(`.rate-box`) → `지역 카드의 필드 탐험 시작을 누르면 평면 필드에서 조이스틱·공격·스킬로 직접 몬스터를 사냥합니다(처치 20마리 목표).` 한 줄만 유지(방치형·열쇠/봉인석 안내 제거).
  - 내부 데이터·로직(`state.expedition`, `KEYS`, `hasKey`, `grantKey`, `DURATIONS`)은 다른 코드가 참조하므로 그대로 유지(UI에서만 미사용).
  - `stage2.css`·`fieldRpg.css`·`fieldRpg.js`·다른 화면은 무변경. 캐시 버스터 `?v=20261222_1` → `?v=20261222_2` 일괄 갱신.
### v14 요약 (`9e1a885`)

- **원정 탭 정리**: `월드맵 / 원정 파견` 전환 탭과 열쇠 3종 보유 표시 제거 → 진입 시 바로 13지역 원정 파견 화면.
  내부 열쇠 데이터·해금 로직·보상 드랍은 유지. 1~3부 스테이지 출발은 로비 `모험 출발` 담당.
- **평면 RPG 필드 100배 월드** (`fieldRpg.js`): 440×440 타일 = **17,600×17,600px(면적 100배)**, 640px 청크 스트리밍(LRU 최대 20장)·시드 기반 절차 생성.
  - 8개 구역: 시작 광장 · 고목 숲 · 굽이치는 강 나루 · 수정 언덕 · 폐허 신전 터 · 달빛 호수 · 숨겨진 보물 제단 · 몬스터 둥지. 구역별 몬스터·엘리트·보스·보물상자(일반/진귀/희귀/전설).
  - 미니맵 레이더 → 탭하면 **전체 지도 오버레이**(구역·현재 위치·발견/미발견 이정표·상자·보스 둥지). 이정표 포탈 8개 자동 발견·빠른 이동(페이드).
  - 처치 20마리 목표 · 9마리에서 보스 등장 흐름 유지.
- **전설·초월 신수 이동 모션 분리**: 일반~영웅은 기존 바운스·뒤뚱거림·흙먼지 유지.
  전설(수정 용·천둥 백호·황금 불사조)은 느린 부유+전진 기울기+속성 오라/불티 꼬리. 초월(성운 창세룡)은 잔상+무지개 오로라 링+성운 꼬리.
- **이전 버전 요약**: v13 장비 315종 일러스트 104종 다양화·유일템 6종 전용 일러스트/오라 · v12 불사조·창세룡 교체·전설/초월 체급·스킬 등급별 이펙트 · v11 2.5D 모션·원정 전용 스킬 슬롯 3칸 · v10 평면 RPG 필드 첫 구현.

---

## 6. 열려 있는 논의 · 다음 단계

- **v21 적용 완료 — preview.html 스킬 임팩트 미리보기**: 미리보기 세션은 `fieldRpg.js` 하단 `startSkillPreview`/`pvUpdate`/`pvLoop` 블록에 모여 있다. 허수아비 배치는 `pvLayout(vw)`(화면 폭에 따라 간격·카메라 편향 조절), 허수아비 키·HP는 `PV_DUMMY_KEYS`·`PV_DUMMY_HP`, 시전자 선택지는 `SKILL_PREVIEW_CHARS` 한 곳에서 조절. 스킬별 연출 차이를 바꾸려면 본편 `castSkill`/`castRitual`/`drawFx`를 고치면 미리보기에도 자동 반영된다.

- **v20 적용 완료 — 스킬 궤적 정리 + preview.html**: 스킬 충격 링 크기는 `fieldRpg.js` `castArc`/`castDashStrike`/`castAoeSelf`의 `shock_ring` 반경 상수(`range×0.30~0.40`, `ringR = Math.min(r×0.42, 78)`)로 조절. 도감 페이지는 `preview.html`·`src/js/preview.js`·`src/css/preview.css`(본편과 분리 — 데이터 모듈만 공유).
- **v19 적용 완료 — 전설 3종 5컷 기본 공격**: 컷 경계·길이·타격 프레임은 `fieldRpg.js` 상단 `LEG_CUT1~4` · `LEG_ATK_DUR` · `LEG_HIT_P`, 속성별 색·궤적 각도는 `LEGEND_ATK` 한 곳에서 조절. 재현 스크립트 `tools/make_v19_legend_atk.py`.
- **v18 적용 완료 — 원정 필드 체급 통일 + 초월 5컷 공격**: 필드 체급은 `fieldRpg.js` 상단 `FIELD_TIER_SCALE`(normal 1.00 · legend 1.20 · transcendent 1.35) 한 곳에서 조절, 초월 기본 공격 컷 경계·길이·타격 프레임은 같은 파일 `MYTH_CUT1~4` · `MYTH_ATK_DUR` · `MYTH_HIT_P` 상수에서 조절. 새 중간 2컷 재현 스크립트 `tools/make_v18_nebula_atk.py`.
- **v17 적용 완료 — 초월 체급 30% 축소·전설 궤적 축소·원정 스킬 5칸**: 정일님 실플레이 피드백 3건을 원정 필드(`fieldRpg.js`·`fieldRpg.css`)에만 핀셋 반영. 초월 체급은 `FIELD_TRANSCENDENT_SCALE = 0.70` 한 곳에서 조절(v18에서 `FIELD_TIER_SCALE`로 대체), 전설 궤적은 `legendLayers`(size 배수)·`swLen`(0.52×size)에서 조절, 스킬 버튼은 `frSk0~4`/`.fr-medal.sk0~4` 5칸 부채꼴.
- **v16 적용 완료 — 초월 신수(성운 창세룡) 기본 공격 3컷 모션·궤적·마법진·타격감**: 확정 시안(`downloads/transcendent_atk_preview/02_ingame_swing_390x844.png`)과 같은 느낌으로 원정 필드 초월 기본 공격에만 적용. 3컷 키프레임은 `assets/chars/nebuladragon-atk{1,2,3}.webp`(공통 1400×920 캔버스), 연출 상수는 `fieldRpg.js` 상단 `MYTH_*`(진행률 컷 경계 0.24/0.64 · 타격 0.42 · 공격 길이 0.44s). 검증 캡처 `downloads/eldonia_v16_transcendent_atk/`.
- **v15에서 결정·적용 완료 — 원정 카드 버튼 통합/단순화**: 정일님 질문(2026-12-22) "탐험 시작과 출발 버튼 두 가지잖아? 굳이 15초 2분 10분 따로 둘 필요 있니?" → 정일님 결정 "방치형은 아예 빼면 좋겠어. 1번으로 하자"에 따라 방치형 `출발`(15초/2분/10분)을 제거하고 `필드 탐험 시작` 하나로 통일. 남은 참고: `world2.js`·`data/world.js`의 `DURATIONS`·`state.expedition` 데이터는 다른 코드 호환을 위해 남겨 두었음(재활성화 요청 시 UI만 복구 가능).
- **보드 진행도 버그**: `muse/board-progress` 브랜치에서 수정 완료, 머지 대기(2026-12-22 뮤즈).
- **남은 큰 단계: 3단계** — 사운드(효과음·배경음) 완성, 보상형 광고(AdMob), Android `.apk`/`.aab` 패키징 + 스토어 등록.
- 2단계의 서버 기능(아레나 랭킹·명예의 전당·마이룸 방문·쪽지)은 현재 `LocalAdapter` 시뮬레이션 — 3단계에서 Supabase 연동 예정.

---

## 7. 진행 중 / 최근 변경 기록

작업을 시작할 때 표 맨 위에 한 줄 추가 → 끝나면 `완료`로 바꾼다.
예: `| 2026-12-23 | 뮤즈 | muse/field-opt | 진행 중 | src/js/scenes/fieldRpg.js | 필드 최적화 |`

| 날짜 | 담당 | 브랜치 | 상태 | 수정 파일 | 내용 |
|---|---|---|---|---|---|
| 2026-12-29 | 피클 | main | 완료 | `assets/chars/{theomecha,noctheron}-atk{1..5}.svg`, `src/js/scenes/fieldRpg.js`, `src/js/preview.js`, `index.html`, `preview.html`, `src/**`, `HANDOFF.md`, `README.md` | v26: 녹테론·테오메카 새 5컷 풀프레임 PNG(1400×920) 적용 · `MYTH_FRAME_FIT` ×1.014·feet 898 재조정 · 대기 링 통일(녹테론 은빛 코어+보라 / 테오메카 은빛+옅은 청록) · preview.js 5컷 패널 6종 · 성운 창세룡·전설 3종·일반 무변경(diff 0) · `?v=20261229_1` (`de6f347` + 문서 커밋) |
| 2026-12-27 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`, `assets/chars/{theomecha,noctheron}-atk{1..5}.svg`, `index.html`, `preview.html`, `src/**`, `HANDOFF.md`, `README.md` | v25: 초월 신수 테오메카·녹테론 기본 공격 궤적 색(녹테론=은색 코어+보라, 테오메카=은색+옅은 청록 포인트) · 5컷 프레임 체급 보정(녹테론 ×1.40 · 테오메카 ×1.75, 발바닥 고정) · 프레임 뒤 반투명 흰 베일 제거 · 성운 창세룡·전설 3종·일반 무변경(diff 0) · `?v=20261227_2` (`b73d8ed` + 문서 커밋) |
| 2026-12-24 | 뮤즈 | main | 완료 | `src/js/data/chars.js`, `src/js/scenes/lobby.js`, `src/js/scenes/fieldRpg.js`, `src/js/art.js`, `src/css/lobby.css`, `assets/chars/{theomecha,noctheron,face_theomecha,face_noctheron}.svg`, `HANDOFF.md`, 캐시버스터 | v23: 초월 신수 테오메카(방어/체력형 2.30배)·녹테론(공격/치명형 2.10배) 추가, 성운 창세룡(2.20배) 유지 · 전설 3종 합성 30% 성공 시 초월 3종 중 1종 선택 UI(닫기 불가) · 신규 2종은 5컷 프레임 없이 본인 이미지 기본 공격, 오라 색상 분리 · `?v=20261227_1` |
| 2026-12-24 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`(1줄), `index.html`, `preview.html`, `src/**`, `HANDOFF.md`, `README.md` | v22(안 A): 초월 스킬 시전(`cast`/`swing`/`lunge`) 시 옛 긴 검·거대 붉은 호 제거 — `drawPlayer` 분기 1줄 · 기본 공격 5컷·전설/일반·spin 스킬·v20/v21 기능 무변경 · `?v=20261227_1` |
| 2026-12-24 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`, `src/js/preview.js`, `src/css/preview.css`, `preview.html`, `HANDOFF.md`, `README.md`, 캐시버스터(`src/**`, `index.html`) | v21: `preview.html` 스킬 탭 스킬 120종 `▶ 이펙트 보기` → 인게임 스킬 임팩트 미리보기 모달(실제 원정 필드 청크 배경 · 허수아비 3마리 자동 리셋 · 시전자 5종 즉시 변경 · 다시 재생/2.3초 자동 반복/R1~R4 연출 등급 · ESC·바깥·닫기·탭 전환 시 RAF 정리 · localStorage 무오염). `fieldRpg.js`는 프리뷰 전용 export API만 추가(본편 동작 무변경) · `?v=20261224_2` |
| 2026-12-24 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`, `preview.html`, `src/js/preview.js`, `src/css/preview.css`, `tools/build-web.mjs`, `HANDOFF.md`, `README.md`, 캐시버스터(`src/**`, `index.html`) | v20: 원정 스킬 대형 검 궤적(slash/blade/storm·spin nova) 제거 → 작은 shock_ring+스파크(안 B, 판정·데미지 무변경) · `/preview.html` 5탭 도감·검수(아이템·장비 315·스킬 120·캐릭터 14+5컷 모션·미니게임 14 바로 플레이) · `?v=20261224_1` (`e0e47df` + 이 문서 커밋) |
| 2026-12-22 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`, `src/js/data/chars.js`, `assets/chars/{thundertiger,goldenphoenix,crystaldragon}-atk{1..5}.webp`, `tools/make_v19_legend_atk.py`, `HANDOFF.md`, `README.md`, 캐시버스터(`src/**`, `index.html`) | v19: 전설 신수 3종 전용 기본 공격 5컷(키프레임 15장 정규화 · `A.leg` 5컷 경로 0.46s · `LEG_ATK_DPS_K` 1.15 · 속성별 `legSlash` 궤적 3종 · 속성 히트 플래시) · `?v=20261222_27` (`191db7d` + 이 문서 커밋) |
| 2026-12-22 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`, `src/js/data/chars.js`, `assets/chars/nebuladragon-atk{1..5}.webp`, `tools/make_v18_nebula_atk.py`, `HANDOFF.md`, `README.md`, 캐시버스터(`src/**`, `index.html`) | v18: 원정 필드 체급 통일(일반 1.00 · 전설 1.20 · 초월 1.35 = 104 / 124.8 / 140.4px, `FIELD_TIER_SCALE`) · 초월 신수 기본 공격 3컷→5컷(컷 경계 0.18/0.36/0.60/0.80 · dur 0.50s · `MYTH_ATK_DPS_K` 1.25 · 신규 중간 2컷 생성·정규화) · `?v=20261222_26` (`4cee4eb` + 이 문서 커밋) |
| 2026-12-22 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`, `src/css/fieldRpg.css`, `HANDOFF.md`, `README.md`, 캐시버스터(`src/**`, `index.html`) | v17: 초월 신수 원정 필드 체급 ×0.70(30% 축소)+마법진·초승달 궤적 비례 축소 · 전설 신수 기본 공격 궤적 size 비례 축소(캐릭터 크기 유지) · 원정 스킬 버튼 3→5칸(표시·쿨타임·키 4/5·부채꼴 배치) · `?v=20261222_25` (`b2d260d` + 이 문서 커밋) |
| 2026-12-22 | 피클 | main | 완료 | `src/js/scenes/fieldRpg.js`, `src/js/data/chars.js`, `assets/chars/nebuladragon-atk{1,2,3}.webp`, `tools/make_v16_nebula_atk.py`, `tools/eldonia_v16_check.py`, `tools/compose_v16_seq.py`, `HANDOFF.md`, `README.md`, 캐시버스터(`src/**`, `index.html`) | v16: 초월 신수(성운 창세룡) 기본 공격 3컷 키프레임 + 대형 초승달 검 궤적 + 붉은·황금 8각 별 마법진 + 타격감(흰색 별 히트 플래시·CRITICAL·히트스톱 60ms·흔들림 4.5px) · `?v=20261222_24` (`8dea32a` + 이 문서 커밋) |
| 2026-12-22 | 뮤즈 | muse/field-difficulty | 완료(머지 대기) | `src/js/scenes/fieldRpg.js`, `HANDOFF.md`, 캐시버스터(`src/**`, `index.html`) | 원정 필드 지역 고정 난이도: 일반 몬스터 체력 850×1.42^지역순번, 엘리트 2.4배·보스 6배, 몬스터 피해 지역 고정값+방어력 반영 · `?v=20261222_4` |
| 2026-12-22 | 뮤즈 | muse/board-progress | 완료(머지 대기) | `src/js/scenes/board.js`, `HANDOFF.md`, 캐시버스터(`src/**`, `index.html`) | 보드 상단 진행도 점·바퀴 수(`1/3`)가 이동 시 갱신되지 않던 버그 수정: `updateStageProgress()` 추가해 매 이동마다 갱신 · `?v=20261222_3` |
| 2026-12-22 | 피클 | main | 완료 | `world2.js`, `HANDOFF.md`, `README.md`, 캐시버스터(`src/**`, `index.html`) | v15: 원정 방치형 `출발` 버튼·진행 중 타이머·15초/2분/10분 모달·열쇠/방치형 각주 제거, `필드 탐험 시작` 하나로 통일 · `?v=20261222_2` (`67ec161` + 이 커밋) |
| 2026-12-22 | 피클 | main | 완료 | `HANDOFF.md` | 협업 문서 추가 + v1~v14 소스 최초 푸시 (`9e1a885` + 이 커밋) |
| 2026-12-22 | 피클 | main | 완료 | `world2.js`, `fieldRpg.js`, `fieldRpg.css`, `README.md` | v14: 원정 탭 정리 · 100배 평면 필드 월드 · 전설/초월 모션 분리 (`9e1a885`) |
| 2026-12-21 | 피클 | main | 완료 | `gear2.js`, `equip2.js`, `assets/art/gear/*` | v13: 장비 315종 일러스트 다양화 · 유일템 6종 (`c2fa7e4`) |
| 2026-12-20 | 피클 | main | 완료 | `chars.js`, `chars`, `skills2.js`, `battle.css` 등 | v12: 불사조·창세룡 교체 · 체급 스케일 업 · 스킬 등급별 이펙트 (`132deb7`) |
| 2026-12-20 | 피클 | main | 완료 | `fieldRpg.js`, `fieldRpg.css`, `stage2.css` | v11: 원정 필드 2.5D 모션 · 원정 전용 스킬 슬롯 3칸 (`c2e852b`) |

## 무료 운영 기준 (2026-12-22 사용자 결정)
- 게임은 무료로 운영한다. 유료 전환 가능성이 생기면 먼저 사용자에게 알리고 승인받는다.
- 수익이 나기 시작하면 그때 유료 전환을 검토한다.
- Vercel Hobby(무료)는 개인·비상업용 전용이라 AdMob 등 수익화 시 약관 확인 필요.
- Google Play 개발자 등록비 $25는 1회 비용.
