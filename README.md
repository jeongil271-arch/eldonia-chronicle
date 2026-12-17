# 엘도니아 크로니클 (Eldonia Chronicle)

주사위를 굴려 보드를 달리고, 신수를 모아 키우며, 대륙과 사천왕 · 마계 · 신계로 이어지는 1~3부 대장정을 달리는 모바일 캐주얼 RPG입니다.

- 웹(HTML/CSS/JS ES 모듈) + Capacitor 구조 — 같은 코드로 웹 배포와 `.apk` / `.aab` 패키징
- 390×844 모바일 기준 설계, 안전 영역 반영
- 앱 ID `com.eldonia.chronicle` · 앱 이름 `엘도니아 크로니클`

## 실행

```bash
python3 -m http.server 5173
# 브라우저에서 http://localhost:5173
```

## 배포

정적 사이트이므로 루트(`index.html` + `src/` + `assets/`)를 그대로 서빙하면 됩니다.
