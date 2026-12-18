#!/usr/bin/env python3
"""390×844 실브라우저 검수 — 보드 배경(스킨)·상단 HUD·다중 몬스터 무대.

사용: python3 tools/eldonia_v5_check.py [http://...] [out_dir]
"""
import functools
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(port=5173):
    handler = functools.partial(Quiet, directory=ROOT)
    srv = ThreadingHTTPServer(('127.0.0.1', port), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


BASE = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith('http') else 'http://127.0.0.1:5173'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/downloads/eldonia_v5'
os.makedirs(OUT, exist_ok=True)

errors = []
requests_failed = []


def shot(page, name):
    page.screenshot(path=os.path.join(OUT, f'{name}.png'))
    print('shot', name)


def main():
    serve()
    probe = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('requestfailed', lambda r: requests_failed.append(f'{r.url} {r.failure}'))

        page.goto(f'{BASE}/?debug', wait_until='networkidle')
        page.wait_for_timeout(600)
        page.evaluate("window.__navigate('board')")
        page.wait_for_timeout(900)
        shot(page, '01_board_skin1')

        # 스킨별 배경 (1번 시안과 같은 구도·화풍인지)
        for sid, label in [('icecrystal', '11_icecrystal'), ('lava', '12_lava'),
                           ('galaxy', '16_galaxy'), ('sakura', '18_sakura'),
                           ('royal', '20_royal'), ('neon', '19_neon'),
                           ('stepping', '05_stepping'), ('arena', '08_arena')]:
            page.evaluate(f"window.__debug.skin('{sid}')")
            page.wait_for_timeout(650)
            shot(page, f'02_board_skin_{label}')

        page.evaluate("window.__debug.skin('classic')")
        page.wait_for_timeout(500)

        # 무대 몬스터 마릿수별 배치
        for n in (1, 2, 3, 4):
            page.evaluate(f'window.__debug.arena({n})')
            page.wait_for_timeout(350)
            shot(page, f'03_arena_{n}')

        # 전투: 3마리 동시 (적 HP가 넉넉한 스테이지에서 전투 중 화면을 잡는다)
        page.evaluate("window.__debug.state.adventure.lv = 30")
        page.evaluate("window.__debug.stage(20)")
        page.wait_for_timeout(800)
        page.evaluate("void window.__debug.fight(['m-mushroom','m-wolf','m-slime'])")
        page.wait_for_timeout(600)
        shot(page, '04_battle_3')
        # 쓰러짐 연출 순간
        ko = 0
        for _ in range(200):
            page.wait_for_timeout(120)
            ko = page.evaluate("document.querySelectorAll('.fighter.enemy.ko').length")
            if ko:
                break
        shot(page, '05_battle_ko')
        page.wait_for_timeout(900)
        shot(page, '06_battle_after_ko')
        probe['ko'] = ko
        probe['after_ko'] = page.evaluate("""(() => ({
          units: document.querySelectorAll('.fighter.enemy').length,
          gone: document.querySelectorAll('.fighter.enemy.gone').length,
          cls: document.querySelector('.arena-fighters')?.className,
          names: [...document.querySelectorAll('.fighter.enemy:not(.gone) .nm')].map(e => e.textContent),
          bars: [...document.querySelectorAll('.fighter.enemy:not(.gone) .hp-txt')].map(e => e.textContent),
        }))()""")

        # 보스 스테이지: 보스 + 부하 2 = 3마리 무대
        page.evaluate("window.__debug.stage(10)")
        page.wait_for_timeout(900)
        shot(page, '07_stage10_boss_arena')
        page.evaluate('void window.__debug.boss()')
        page.wait_for_timeout(1100)
        shot(page, '08_battle_boss_3')

        info = page.evaluate("""(() => {
          const r = (sel) => { const e = document.querySelector(sel); if (!e) return null;
            const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height)}; };
          return {
            viewport: {w: innerWidth, h: innerHeight},
            topbar: r('.top-bar'), ribbon: r('.stage-ribbon'), coin: r('.b-pill.coin'), dice: r('.b-pill.dice'),
            coinVal: document.querySelector('.b-pill.coin .pill-val')?.textContent,
            diceVal: document.querySelector('.b-pill.dice .pill-val')?.textContent,
            title: document.querySelector('.rb-title')?.textContent,
            scroll: {w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight},
            bg: document.querySelector('#backdrop .bg-art')?.getAttribute('src'),
          };
        })()""")
        probe['layout'] = info
        browser.close()

    print('probe:', json.dumps(probe, ensure_ascii=False, indent=1))
    print('console errors:', len(errors))
    for e in errors[:20]:
        print(' -', e)
    print('failed requests:', len(requests_failed))
    for r in requests_failed[:10]:
        print(' -', r)
    with open(os.path.join(OUT, 'report.json'), 'w') as f:
        json.dump({'probe': probe, 'console_errors': errors, 'failed_requests': requests_failed},
                  f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
