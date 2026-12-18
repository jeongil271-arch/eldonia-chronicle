#!/usr/bin/env python3
"""시안(official_board_v2_opt1_progress.png) 상단 HUD 부품 재절단.

기존 pill_coin_b / ribbon 절단본은 초록 잎·통나무 조각이 알파에 남아
UI 위에 겹쳐 보였다(사용자 지적: 상단 그래픽 깨짐). 여기서는
  1) 초록 잎/어두운 배경을 색 기준으로 걸러 실루엣을 얻고(가장 큰 덩어리만)
  2) 박혀 있는 배지·제목·숫자·진행 점은 같은 행의 깨끗한 화소 중앙값으로 메운다
  3) 원본 해상도 그대로 WebP 저장.
"""
import os
import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ui')


def load_ref():
    for p in (os.path.join(ROOT, 'art-source', 'official_board_v2_opt1_progress.png'),
              os.path.join(os.path.dirname(ROOT), 'attachments/2026-12-17/official_board_v2_opt1_progress.png')):
        if os.path.exists(p):
            return cv2.imread(p, cv2.IMREAD_COLOR)
    raise SystemExit('reference image not found')


def silhouette(crop):
    """초록 잎·어두운 배경을 배경으로 보고, 가운데를 포함한 가장 큰 덩어리를 남긴다."""
    b, g, r = [crop[:, :, i].astype(np.int16) for i in range(3)]
    bright = (b + g + r) / 3
    # 잎(초록) 또는 아주 어두운 배경 → 배경
    greenish = (g > r + 8) & (g > b + 4)
    dark = bright < 55
    bg = greenish | dark
    fg = (~bg).astype(np.uint8)
    n, lab, stats, cent = cv2.connectedComponentsWithStats(fg, 8)
    h, w = fg.shape
    pick = 0
    best = 0
    for i in range(1, n):
        area = stats[i, cv2.CC_STAT_AREA]
        if area > best:
            best, pick = area, i
    m = (lab == pick).astype(np.uint8)
    # 닫힌 구멍 메우기
    inv = (m == 0).astype(np.uint8)
    nn, li, st, _ = cv2.connectedComponentsWithStats(inv, 8)
    for i in range(1, nn):
        x, y, ww, hh, area = st[i]
        if x > 0 and y > 0 and x + ww < w and y + hh < h:
            m[li == i] = 1
    # 살짝 부풀려 테두리 1px 잘림 방지 후 1px 페더
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    m = cv2.dilate(m, np.ones((2, 2), np.uint8), iterations=1)
    a = cv2.GaussianBlur(m * 255, (3, 3), 0.7)
    return a


def fill_regions(crop, regions):
    """지정 영역을 같은 행의 깨끗한 화소 중앙값으로 채운다(양피지·크림 단색 면)."""
    out = crop.copy()
    h, w = out.shape[:2]
    mask = np.zeros((h, w), np.uint8)
    for x0, y0, x1, y1 in regions:
        mask[max(0, y0):min(h, y1), max(0, x0):min(w, x1)] = 1
    ys, xs = np.where(mask == 0)
    for y in range(h):
        cols = xs[ys == y]
        if not len(cols):
            continue
        med = np.median(out[y, cols], axis=0)
        row = np.where(mask[y] == 1)[0]
        if len(row):
            out[y, row] = med
    # 경계 페더
    blur = cv2.GaussianBlur(out, (5, 5), 0)
    edge = cv2.dilate(mask, np.ones((5, 5), np.uint8)) - mask
    out[edge == 1] = blur[edge == 1]
    return out


def save(img, alpha, name):
    bgra = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
    bgra[:, :, 3] = alpha
    p = os.path.join(OUT, name)
    cv2.imwrite(p, bgra, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(name, f'{bgra.shape[1]}x{bgra.shape[0]}', os.path.getsize(p) // 1024, 'KB')


def main():
    ref = load_ref()
    # 리본 (원본 좌표 10,14 → 402,140)
    x0, y0 = 10, 14
    ribbon = ref[y0:140, x0:402].copy()
    a = silhouette(ribbon)
    ribbon = fill_regions(ribbon, [
        (30, 22, 86, 74),     # '1장' 배지
        (84, 26, 318, 74),    # 제목
        (78, 76, 330, 112),   # 진행 점 줄 (깃발 x<74 · 별 x>330 은 보존)
    ])
    save(ribbon, a, 'hud_ribbon.webp')

    # 골드 필 (392,44 → 574,122)
    coin = ref[44:122, 392:574].copy()
    a = silhouette(coin)
    coin = fill_regions(coin, [(64, 20, 132, 64)])
    save(coin, a, 'hud_pill_coin.webp')

    # 주사위 필 (576,44 → 750,122)
    dice = ref[44:122, 576:750].copy()
    a = silhouette(dice)
    dice = fill_regions(dice, [(72, 20, 132, 64)])
    save(dice, a, 'hud_pill_dice.webp')


if __name__ == '__main__':
    main()
