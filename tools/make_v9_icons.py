#!/usr/bin/env python3
"""v9 자산 생성 — 시안의 3D 아이콘만 깨끗하게 오려 새 CSS 알약/이름표용 아이콘 에셋으로 저장.

입력(기존 절단 에셋에서 아이콘 부분만 추출 — 인페인팅 얼룩이 없는 부분):
  assets/ui/pill_gold.webp   → hud_ico_gold.webp   (골드 발바닥 동전)
  assets/ui/pill_star.webp   → hud_ico_star.webp   (무지개 별)
  assets/ui/nameplate_v6.webp→ np_ico_paw.webp · np_ico_sword.webp · np_ico_shield.webp
출력: assets/ui/hud_ico_gold.webp · hud_ico_star.webp · np_ico_paw.webp · np_ico_sword.webp · np_ico_shield.webp
"""
import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
UI = os.path.join(ROOT, 'assets', 'ui')


def load(name):
    return np.array(Image.open(os.path.join(UI, name)).convert('RGBA')).astype(np.float32)


def save(arr, name, size=None):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(os.path.join(UI, name), 'WEBP', lossless=True, method=6)
    print(name, im.size)


def flood_bg(rgb, tol=26.0, seed_boxes=None):
    """가장자리(또는 seed_boxes)에서 시작해 이웃과 색이 비슷한 픽셀로 번지는 배경 마스크."""
    h, w, _ = rgb.shape
    bg = np.zeros((h, w), bool)
    q = deque()
    # 항상 가장자리 전체를 시드로 + 필요하면 추가 시드
    for x in range(w):
        q.append((0, x)); q.append((h - 1, x))
    for y in range(h):
        q.append((y, 0)); q.append((y, w - 1))
    if seed_boxes is not None:
        for sd in seed_boxes:
            if len(sd) == 2:
                x0, y0 = sd; x1, y1 = x0 + 1, y0 + 1
            else:
                x0, y0, x1, y1 = sd
            for y in range(y0, y1):
                for x in range(x0, x1):
                    q.append((y, x))
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or bg[y, x]:
            continue
        # 현재 픽셀과 인접 배경 픽셀 평균 색의 차이로 판정
        c = rgb[y, x]
        nbrs = []
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and bg[yy, xx]:
                nbrs.append(rgb[yy, xx])
        if not nbrs:
            # 첫 시드: 그 자체로 무조건 배경
            ref = c
        else:
            ref = np.mean(nbrs, axis=0)
        if np.linalg.norm(c - ref) <= tol:
            bg[y, x] = True
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q.append((y + dy, x + dx))
    return bg


def feather(alpha, r=0.6):
    im = Image.fromarray((alpha * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(r))
    return np.array(im).astype(np.float32) / 255.0


def seamless_mask(src, box, tol=26.0, grow=0.0, seeds=None, opening=0):
    """box 영역을 잘라 배경을 투명 처리한 RGBA 배열 반환(가장자리 페더 0.5px)."""
    x0, y0, x1, y1 = box
    crop = src[y0:y1, x0:x1].copy()
    rgb = crop[:, :, :3]
    bg = flood_bg(rgb, tol=tol, seed_boxes=seeds)
    keep = (~bg).astype(np.uint8) * 255
    if opening:
        # 얇은 1~2px 배경 잔여선 제거 (열림 연산)
        er = np.array(Image.fromarray(keep).filter(ImageFilter.MinFilter(opening)))
        keep = np.array(Image.fromarray(er).filter(ImageFilter.MaxFilter(opening)))
    alpha = (keep > 127).astype(np.float32)
    alpha = feather(alpha, 0.5)
    # 파편(작은 점) 제거: 가장 큰 덩어리만 남긴다
    h, w = alpha.shape
    seen = np.zeros((h, w), bool)
    best = []
    for y in range(h):
        for x in range(w):
            if alpha[y, x] > 0.15 and not seen[y, x]:
                comp = []
                dq = deque([(y, x)]); seen[y, x] = True
                while dq:
                    yy, xx = dq.popleft(); comp.append((yy, xx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = yy + dy, xx + dx
                            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and alpha[ny, nx] > 0.15:
                                seen[ny, nx] = True; dq.append((ny, nx))
                if len(comp) > len(best):
                    best = comp
    keep = np.zeros((h, w), bool)
    for (y, x) in best:
        keep[y, x] = True
    keep = np.array(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    alpha = np.where(keep, alpha, 0.0)
    if grow:
        g = Image.fromarray((alpha * 255).astype(np.uint8), 'L').filter(ImageFilter.MaxFilter(3))
        alpha = np.maximum(alpha, np.array(g).astype(np.float32) / 255.0 * 0.0)
    out = crop.copy()
    out[:, :, 3] = alpha * crop[:, :, 3]   # 원본 투명도와 곱한다(원래 투명한 잔여 픽셀 제거)
    return out


def trim_alpha(rgba, pad=1):
    ys, xs = np.where(rgba[:, :, 3] > 8)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    y0 = max(0, y0 - pad); x0 = max(0, x0 - pad)
    y1 = min(rgba.shape[0], y1 + pad); x1 = min(rgba.shape[1], x1 + pad)
    return rgba[y0:y1, x0:x1]


def square_pad(rgba, size):
    h, w, _ = rgba.shape
    canvas = np.zeros((size, size, 4), np.float32)
    oy = (size - h) // 2; ox = (size - w) // 2
    canvas[oy:oy + h, ox:ox + w] = rgba
    return canvas


def make_gold():
    src = load('pill_gold.webp')
    # 동전: 원형 — 금색이 가장 넓게 퍼진 행/열의 범위로 원을 맞춘다 (알약 테두리 선 제외)
    sub = src[:96, :96]
    gold = (sub[:, :, 0] > 150) & (sub[:, :, 1] > 95) & (sub[:, :, 2] < 130)
    ry = int(gold.sum(axis=1).argmax())
    xs = np.where(gold[ry])[0]
    x0, x1 = xs.min(), xs.max() + 1
    cx_ = int(gold.sum(axis=0).argmax())
    ys = np.where(gold[:, cx_])[0]
    y0, y1 = ys.min(), ys.max() + 1
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = ((x1 - x0) + (y1 - y0)) / 4 + 0.2
    print('gold coin bbox', x0, y0, x1, y1, 'c', cx, cy, 'r', r)
    box = (int(x0) - 2, int(y0) - 2, int(x1) + 2, int(y1) + 2)
    crop = src[box[1]:box[3], box[0]:box[2]].copy()
    h, w, _ = crop.shape
    ss = 4
    m = Image.new('L', (w * ss, h * ss), 0)
    d = ImageDraw.Draw(m)
    ccx, ccy = cx - box[0], cy - box[1]
    d.ellipse(((ccx - r) * ss, (ccy - r) * ss, (ccx + r) * ss, (ccy + r) * ss), fill=255)
    alpha = np.array(m.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255.0
    crop[:, :, 3] = alpha * crop[:, :, 3]
    crop = trim_alpha(crop, 0)
    out = square_pad(crop, max(crop.shape[:2]) + 2)
    save(out, 'hud_ico_gold.webp', (80, 80))


def make_star():
    src = load('pill_star.webp')
    box = (0, 0, 86, 85)
    crop = seamless_mask(src, box, tol=30.0, seeds=[(2, 70), (80, 40)], opening=3)
    crop = trim_alpha(crop, 0)
    out = square_pad(crop, max(crop.shape[:2]) + 2)
    save(out, 'hud_ico_star.webp', (86, 86))


def make_paw():
    src = load('nameplate_v6.webp')
    box = (16, 12, 74, 66)
    crop = seamless_mask(src, box, tol=20.0)
    crop = trim_alpha(crop, 0)
    out = square_pad(crop, max(crop.shape[:2]) + 2)
    save(out, 'np_ico_paw.webp', (64, 64))


def make_sword():
    src = load('nameplate_v6.webp')
    box = (36, 80, 82, 126)
    crop = seamless_mask(src, box, tol=20.0)
    crop = trim_alpha(crop, 0)
    out = square_pad(crop, max(crop.shape[:2]) + 2)
    save(out, 'np_ico_sword.webp', (56, 56))


def make_shield():
    src = load('nameplate_v6.webp')
    box = (228, 78, 278, 124)
    crop = seamless_mask(src, box, tol=20.0)
    crop = trim_alpha(crop, 0)
    out = square_pad(crop, max(crop.shape[:2]) + 2)
    save(out, 'np_ico_shield.webp', (56, 56))


if __name__ == '__main__':
    make_gold()
    make_star()
    make_paw()
    make_sword()
    make_shield()
