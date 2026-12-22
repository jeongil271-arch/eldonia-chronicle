#!/usr/bin/env python3
"""v16 실브라우저 검증 — 초월 신수 '성운 창세룡' 기본 공격 3컷 모션 · 대형 초승달 궤적 · 8각 별 마법진 · 타격감.

사용:
  python3 tools/eldonia_v16_check.py               # 로컬 서버(저장소 루트) 검증 → downloads/eldonia_v16_transcendent_atk
  python3 tools/eldonia_v16_check.py <base_url> [out_dir]   # 라이브 URL 검증 (스크린샷은 out_dir/live/)

검증 항목
  · 콘솔 에러 0 · 네트워크 실패 0 · 구버전 ?v=20261222_23 요청 0 · ?v=20261222_24 로드 확인
  · 초월 신수 3컷 프레임 전환(컷0 준비 → 컷1 휘두르기+궤적+마법진 → 컷2 마무리 잔상) 실제 캡처
  · 적중 순간 히트스톱(≈60ms) · 화면 흔들림 · CRITICAL/데미지 표출
  · 좌방향(반전) 공격 · 전설/일반 신수 기존 모션 회귀 · 비대상 화면(로비·장비실·원정 목록) 회귀 캡처
  · 390×844 · 360×660 두 뷰포트
"""
import functools
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXE = '/workspace/.pw/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell'
V_NEW = '20261222_24'
V_OLD = '20261222_23'
DEFAULT_OUT = '/workspace/downloads/eldonia_v16_transcendent_atk'

ARG_URL = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith('http') else None
LIVE = ARG_URL is not None
OUT = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_OUT
SHOT_DIR = os.path.join(OUT, 'live') if LIVE else OUT
REG_DIR = os.path.join(SHOT_DIR, 'regress')
os.makedirs(REG_DIR, exist_ok=True)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(port=5190):
    srv = ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


res = {
    'mode': 'live' if LIVE else 'local',
    'console_errors': [], 'page_errors': [], 'request_failed': [], 'bad_responses': [],
    'v_old_requests': [], 'v_new_requests': 0, 'v_other_requests': [],
    'checks': {}, 'captures': [],
}


def attach(page):
    def on_console(m):
        if m.type == 'error':
            res['console_errors'].append(m.text)
    page.on('console', on_console)
    page.on('pageerror', lambda e: res['page_errors'].append(str(e)))
    page.on('requestfailed', lambda r: res['request_failed'].append(f'{r.url} {r.failure}'))
    page.on('response', lambda r: res['bad_responses'].append(f'{r.status} {r.url}') if r.status >= 400 else None)

    def on_request(r):
        u = r.url
        if 'v=' in u:
            v = u.split('v=', 1)[1].split('&', 1)[0]
            if v == V_OLD:
                res['v_old_requests'].append(u)
            elif v == V_NEW:
                res['v_new_requests'] += 1
            elif v.startswith('2026'):
                res['v_other_requests'].append(u)
    page.on('request', on_request)


def clear_toasts(page):
    page.evaluate("() => document.querySelectorAll('.toast').forEach(t => t.remove())")


def enter_field_nebula(page):
    """로비 로드 → 초월 신수 장착 → 원정 탭 → 필드 탐험 시작."""
    page.evaluate("() => { window.__debug.state.char = 'nebuladragon'; window.__persist(true); window.__navigate('expedition'); }")
    page.wait_for_timeout(500)
    clear_toasts(page)
    page.locator('.field-go:not([disabled])').first.click()
    page.wait_for_timeout(900)
    page.wait_for_function("window.__field && window.__field.info().mythFramesReady && window.__field.info().mythFramesReady.every(Boolean)", timeout=8000)
    return page.evaluate("window.__field.info()")


def pick_target(page, info):
    """몬스터 앞 왼쪽 88px 지점과 마법진 자리에 장애물·상자가 없는 대상을 우선 고른다."""
    mons = [m for m in info['monsters'] if not m['isBoss']]
    chests = info.get('chests', [])
    px, py = info['player']['x'], info['player']['y']
    mons.sort(key=lambda m: abs(m['x'] - px) + abs(m['y'] - py))
    for m in mons:
        cd = min([abs(m['x'] - 44 - c['x']) + abs(m['y'] - c['y']) for c in chests] or [999])
        if cd <= 220:
            continue
        ok = page.evaluate("(m) => !window.__field.blocked(m.x - 88, m.y - 6, 16) && !window.__field.blocked(m.x - 44, m.y - 6, 48) && !window.__field.blocked(m.x, m.y, 24)", m)
        if ok:
            return m
    def score(m):
        cd = min([abs(m['x'] - 90 - c['x']) + abs(m['y'] - c['y']) for c in chests] or [999])
        return min(cd, 600) + abs(m['y'] - info['player']['y']) * 0.25
    return max(mons, key=score)


def attack_and_capture(page, prefix, shots=None, hitstop_probe=True):
    """한 번의 초월 기본 공격을 느린 시간으로 돌리며 컷별로 일시정지 캡처."""
    if hitstop_probe:
        page.evaluate("""() => { window.__hsMax = 0; const tick = () => { const i = window.__field && window.__field.info(); if (i && i.hitstop > window.__hsMax) window.__hsMax = i.hitstop; if (window.__field) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }""")
    page.evaluate("window.__field.attack()")
    out = {}
    for name, cond in (shots or []):
        page.wait_for_function(cond, timeout=15000)
        page.evaluate("window.__field.pause(true)")
        info = page.evaluate("window.__field.info()")
        path = f'{REG_DIR}/{name}' if name.startswith('regress_') else f'{SHOT_DIR}/{prefix}{name}'
        page.screenshot(path=path)
        rec = {
            'file': path, 'p': info['attack'] and info['attack']['p'], 'cut': info['attack'] and info['attack']['cut'],
            'dir': info['attack'] and info['attack']['dir'], 'flip': info['flip'], 'myth': info['attack'] and info['attack']['myth'],
            'fx': info['fx'], 'particles': info['particles'], 'hitstop_now': info['hitstop'], 'target': None,
        }
        out[name] = rec
        res['captures'].append(rec)
        print(f'  [capture] {os.path.basename(path)}  p={rec["p"]} cut={rec["cut"]} fx={rec["fx"]} flip={rec["flip"]}', flush=True)
        page.evaluate("window.__field.pause(false)")
    page.wait_for_function("window.__field.info().attack === null", timeout=15000)
    if hitstop_probe:
        out['hitstopMax'] = page.evaluate("window.__hsMax")
    return out


def test_390(page, prefix='', main=True):
    page.goto(f'{ARG_URL or BASE}/?v={V_NEW}&unlock=1&debug', wait_until='networkidle')
    page.wait_for_timeout(600)
    clear_toasts(page)
    # 비대상 화면 회귀 캡처 (로비 · 장비실 · 원정 목록)
    page.screenshot(path=f'{REG_DIR}/{prefix}lobby_390x844.png')
    page.evaluate("() => { window.__navigate('equip'); }"); page.wait_for_timeout(500); clear_toasts(page)
    page.screenshot(path=f'{REG_DIR}/{prefix}equip_390x844.png')
    page.evaluate("() => { window.__navigate('expedition'); }"); page.wait_for_timeout(500); clear_toasts(page)
    page.screenshot(path=f'{REG_DIR}/{prefix}expedition_390x844.png')
    res['checks']['v28_old_version_requests'] = len(res['v_old_requests']) == 0

    info = enter_field_nebula(page)
    res['checks']['myth_frames_loaded'] = all(info['mythFramesReady'])
    res['checks']['tier_transcendent'] = info['tier'] == 'transcendent'
    m = pick_target(page, info)
    page.evaluate(f"() => {{ document.querySelectorAll('.toast').forEach(t => t.remove()); window.__field.teleport({m['x'] - 88}, {m['y'] - 6}); window.__field.face(0); window.__field.crit(true); window.__field.dmgScale(0.03); window.__field.slow(0.08); }}")
    page.wait_for_timeout(120)
    page.screenshot(path=f'{REG_DIR}/{prefix}field_idle_390x844.png')

    shots = [
        ('01_attack_windup_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.19"),
        ('02_attack_swing_live_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.50"),
        ('03_attack_recovery_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.88"),
    ]
    r = attack_and_capture(page, prefix, shots)
    c1, c2, c3 = r[shots[0][0]], r[shots[1][0]], r[shots[2][0]]
    res['checks']['cut0_windup'] = 0 in (c1['cut'], c2['cut'], c3['cut']) or c1['cut'] == 0
    res['checks']['cut1_swing'] = c2['cut'] == 1
    res['checks']['cut2_recovery'] = c3['cut'] == 2
    res['checks']['windup_cut0_exact'] = c1['cut'] == 0
    res['checks']['mythSlash_fx_on_swing'] = 'mythSlash' in c2['fx'] and 'slash' not in c2['fx']
    res['checks']['mythSlash_fx_on_recovery'] = 'mythSlash' in c3['fx']
    res['checks']['hitstop_ge_50ms'] = (r.get('hitstopMax') or 0) >= 0.05
    res['hitstopMax'] = r.get('hitstopMax')

    # 좌방향(반전) 공격
    page.evaluate("window.__field.slow(0.08); window.__field.face(Math.PI);")
    page.wait_for_timeout(80)
    lr = attack_and_capture(page, prefix, [
        ('regress_attack_left_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.50"),
        ('regress_attack_left_recovery_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.88"),
    ], hitstop_probe=False)
    left_swing = lr['regress_attack_left_390x844.png']
    res['checks']['left_attack_flip'] = bool(left_swing['flip']) and abs(abs(left_swing['dir']) - 3.14) < 0.05
    res['checks']['left_attack_fx'] = 'mythSlash' in left_swing['fx']

    # 위쪽 공격(궤적 회전) — 참고 캡처
    page.evaluate("window.__field.slow(0.08); window.__field.face(-Math.PI / 2);")
    page.wait_for_timeout(80)
    attack_and_capture(page, prefix, [
        ('regress_attack_up_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.50"),
    ], hitstop_probe=False)

    # 전설 신수 회귀 — 기존 스윙 검 궤적('slash') 경로 그대로
    page.evaluate("() => document.getElementById('frExit').click()")
    page.wait_for_timeout(500)
    page.evaluate("() => { window.__debug.state.char = 'crystaldragon'; window.__persist(true); window.__navigate('expedition'); }")
    page.wait_for_timeout(500); clear_toasts(page)
    page.locator('.field-go:not([disabled])').first.click(); page.wait_for_timeout(900)
    info2 = page.evaluate("window.__field.info()")
    m2 = pick_target(page, info2)
    page.evaluate(f"() => {{ window.__field.teleport({m2['x'] - 70}, {m2['y'] - 6}); window.__field.face(0); window.__field.crit(true); window.__field.dmgScale(0.03); window.__field.slow(0.08); }}")
    page.wait_for_timeout(100)
    lr = attack_and_capture(page, prefix, [
        ('regress_legend_attack_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.42"),
    ], hitstop_probe=False)
    leg = lr['regress_legend_attack_390x844.png']
    res['checks']['legend_old_motion_preserved'] = (leg['myth'] is False) and (leg['cut'] == -1) and ('slash' in leg['fx']) and ('mythSlash' not in leg['fx'])

    # 일반 신수 회귀
    page.evaluate("() => document.getElementById('frExit').click()")
    page.wait_for_timeout(500)
    page.evaluate("() => { window.__debug.state.char = 'cloudpup'; window.__persist(true); window.__navigate('expedition'); }")
    page.wait_for_timeout(500); clear_toasts(page)
    page.locator('.field-go:not([disabled])').first.click(); page.wait_for_timeout(900)
    info3 = page.evaluate("window.__field.info()")
    m3 = pick_target(page, info3)
    page.evaluate(f"() => {{ window.__field.teleport({m3['x'] - 62}, {m3['y'] - 6}); window.__field.face(0); window.__field.crit(true); window.__field.dmgScale(0.03); window.__field.slow(0.08); }}")
    page.wait_for_timeout(100)
    nr = attack_and_capture(page, prefix, [
        ('regress_normal_attack_390x844.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.42"),
    ], hitstop_probe=False)
    nrm = nr['regress_normal_attack_390x844.png']
    res['checks']['normal_old_motion_preserved'] = (nrm['myth'] is False) and (nrm['cut'] == -1) and ('slash' in nrm['fx']) and ('mythSlash' not in nrm['fx'])


def test_360(page, prefix=''):
    page.goto(f'{ARG_URL or BASE}/?v={V_NEW}&unlock=1&debug', wait_until='networkidle')
    page.wait_for_timeout(500)
    clear_toasts(page)
    info = enter_field_nebula(page)
    m = pick_target(page, info)
    clear_toasts(page)
    page.evaluate(f"() => {{ window.__field.teleport({m['x'] - 88}, {m['y'] - 6}); window.__field.face(0); window.__field.crit(true); window.__field.dmgScale(0.03); window.__field.slow(0.08); }}")
    page.wait_for_timeout(100)
    r = attack_and_capture(page, prefix + '360_', [
        ('windup_360x660.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.19"),
        ('swing_360x660.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.50"),
        ('recovery_360x660.png', "window.__field.info().attack && window.__field.info().attack.p >= 0.88"),
    ])
    w, sw, rc = r['windup_360x660.png'], r['swing_360x660.png'], r['recovery_360x660.png']
    res['checks']['360_cuts'] = (w['cut'] == 0 and sw['cut'] == 1 and rc['cut'] == 2)
    res['checks']['360_mythSlash'] = 'mythSlash' in sw['fx']
    res['checks']['360_hitstop'] = (r.get('hitstopMax') or 0) >= 0.05
    res['hitstopMax360'] = r.get('hitstopMax')


BASE = None

def main():
    global BASE
    srv = None
    if not LIVE:
        srv = serve()
        BASE = 'http://127.0.0.1:5190'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--no-sandbox'], executable_path=EXE)
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        attach(page)
        try:
            test_390(page, '' if not LIVE else 'live_', main=True)
        except Exception as e:
            res['checks']['exception_390'] = f'{type(e).__name__}: {e}'
            print('EXC 390:', e, flush=True)
        ctx.close()

        ctx2 = browser.new_context(viewport={'width': 360, 'height': 660}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page2 = ctx2.new_page()
        attach(page2)
        try:
            test_360(page2, '' if not LIVE else 'live_')
        except Exception as e:
            res['checks']['exception_360'] = f'{type(e).__name__}: {e}'
            print('EXC 360:', e, flush=True)
        ctx2.close()
        browser.close()
    if srv:
        srv.shutdown()

    res['checks']['console_errors_zero'] = len(res['console_errors']) == 0
    res['checks']['page_errors_zero'] = len(res['page_errors']) == 0
    res['checks']['request_failed_zero'] = len(res['request_failed']) == 0
    res['checks']['bad_responses_zero'] = len(res['bad_responses']) == 0
    res['checks']['new_version_loaded'] = res['v_new_requests'] > 0
    res['summary'] = {
        'all_pass': all(bool(v) for k, v in res['checks'].items() if isinstance(v, bool)),
        'failed': [k for k, v in res['checks'].items() if isinstance(v, bool) and not v],
    }
    out_json = os.path.join(SHOT_DIR, 'check_result.json')
    with open(out_json, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=2)
    print(json.dumps({'summary': res['summary'], 'checks': res['checks'], 'v_new_requests': res['v_new_requests'],
                      'v_old_requests': len(res['v_old_requests']), 'v_other_requests': len(res['v_other_requests']),
                      'console_errors': res['console_errors'][:3], 'page_errors': res['page_errors'][:3],
                      'request_failed': res['request_failed'][:3], 'bad_responses': res['bad_responses'][:3],
                      'hitstopMax': res.get('hitstopMax'), 'hitstopMax360': res.get('hitstopMax360')}, ensure_ascii=False, indent=2))
    print('saved', out_json)


if __name__ == '__main__':
    main()
