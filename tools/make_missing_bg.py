#!/usr/bin/env python3
"""이미지 생성 크레딧이 소진되어 만들지 못한 2종(19 네온 · 20 황금 왕실) 배경을
이미 생성된 테마 배경을 색보정·합성해 만든다.

  19 neon  : obsidian(흑요석 석판) → 어둡게 + 핑크/시안 네온 원근 그리드 합성
  20 royal : heaven(신계 대리석)  → 따뜻한 금빛·크림 대리석 + 진홍 장막 기운
"""
import os

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UI = os.path.join(ROOT, 'assets/ui')


def read(name):
    return cv2.imread(os.path.join(UI, name), cv2.IMREAD_COLOR)


def write(img, name):
    p = os.path.join(UI, name)
    cv2.imwrite(p, img, [cv2.IMWRITE_WEBP_QUALITY, 84])
    print(name, img.shape[1], 'x', img.shape[0], os.path.getsize(p) // 1024, 'KB')


def grade(img, mul, add, gamma=1.0, sat=1.0):
    f = img.astype(np.float32) / 255.0
    if sat != 1.0:
        gray = cv2.cvtColor((f * 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
        gray = gray[..., None]
        f = gray + (f - gray) * sat
    f = np.clip(f * np.array(mul, np.float32), 0, 1) ** gamma
    f = np.clip(f + np.array(add, np.float32), 0, 1)
    return (f * 255).astype(np.uint8)


def vignette(img, strength=0.45, tint=(0, 0, 40)):
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w / 2, h * 0.55
    d = np.sqrt(((xx - cx) / (w * 0.62)) ** 2 + ((yy - cy) / (h * 0.62)) ** 2)
    m = np.clip((d - 0.55) / 0.75, 0, 1)[..., None] * strength
    out = img.astype(np.float32) * (1 - m) + np.array(tint, np.float32) * m
    return np.clip(out, 0, 255).astype(np.uint8)


def glow_add(img, layer, blur=9, gain=1.0):
    g = cv2.GaussianBlur(layer, (0, 0), blur).astype(np.float32) * gain
    out = img.astype(np.float32) + g
    return np.clip(out, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- 19 네온
def make_neon():
    base = read('bg_theme_obsidian.webp')
    h, w = base.shape[:2]
    img = grade(base, (0.80, 0.55, 0.86), (0.01, 0.0, 0.04), gamma=1.10, sat=1.25)
    img = vignette(img, 0.40, (34, 0, 20))

    vp = (int(w * 0.5), int(h * 0.30))
    lines = np.zeros((h, w, 3), np.uint8)
    # 천장·지평선 글로우
    cv2.line(lines, (0, vp[1]), (w, vp[1]), (255, 90, 120), 3)
    # 원근 격자 (아래로 갈수록 벌어지는 세로선)
    for i in range(-9, 10):
        xb = int(w * 0.5 + i * w * 0.135)
        cv2.line(lines, vp, (xb, h + 40), (255, 40, 220) if i % 2 else (255, 235, 80), 3)
    # 가로선 (지평선에서 멀수록 촘촘)
    for k in range(1, 10):
        y = int(vp[1] + (h - vp[1]) * (k / 9.0) ** 2.2)
        cv2.line(lines, (0, y), (w, y), (255, 150, 70), 3)
    img = glow_add(img, lines, blur=6, gain=1.15)

    # 좌우 네온 사인 기운
    side = np.zeros_like(img)
    cv2.circle(side, (int(w * 0.04), int(h * 0.28)), int(w * 0.26), (255, 60, 190), -1)
    cv2.circle(side, (int(w * 0.97), int(h * 0.34)), int(w * 0.26), (255, 240, 90), -1)
    img = glow_add(img, side, blur=55, gain=0.34)
    write(img, 'bg_theme_neon.webp')


# ---------------------------------------------------------------- 20 황금 왕실
def make_royal():
    """성곽(castle) 배경을 금빛 왕실 성채로 재조정 — 붉은 장막과 금빛 광선."""
    base = read('bg_theme_castle.webp')
    h, w = base.shape[:2]
    f = base.astype(np.float32) / 255.0
    f = np.clip((f - 0.5) * 1.14 + 0.52, 0, 1)
    f = np.clip(f * np.array([0.82, 0.94, 1.14], np.float32), 0, 1)
    img = (f ** 0.96 * 255).astype(np.uint8)
    img = grade(img, (1, 1, 1), (0.01, 0.005, 0), sat=1.12)
    ray = np.zeros_like(img)
    cv2.ellipse(ray, (int(w * 0.5), int(h * 0.02)), (int(w * 0.34), int(h * 0.17)),
                0, 0, 360, (105, 200, 255), -1)
    img = glow_add(img, ray, blur=50, gain=0.34)
    side = np.zeros_like(img)
    cv2.circle(side, (0, int(h * 0.38)), int(w * 0.24), (48, 18, 150), -1)
    cv2.circle(side, (w, int(h * 0.38)), int(w * 0.24), (48, 18, 150), -1)
    img = glow_add(img, side, blur=55, gain=0.42)
    img = vignette(img, 0.30, (14, 26, 48))
    write(img, 'bg_theme_royal.webp')


if __name__ == '__main__':
    make_neon()
    make_royal()
