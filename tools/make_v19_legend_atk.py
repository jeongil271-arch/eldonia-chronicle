#!/usr/bin/env python3
"""v19: 전설 신수 3종(천둥 백호 · 황금 불사조 · 수정 용) 기본 공격 5컷 키프레임 정규화
→ assets/chars/{thundertiger,goldenphoenix,crystaldragon}-atk{1..5}.webp

v16/v18의 초월 신수 키프레임과 같은 방식으로 정규화한다.
- 크로마 배경(천둥 백호·수정 용 = 그린 #00FF00 · 황금 불사조 = 블루 #0000FC)을 제거(디스필 포함)하고
  알파 바운딩 박스로 잘라 표시 높이 900px(FIG_H)에 맞춘다.
- 공통 캔버스 1400×920 · 발밑 기준선 y=902(baseY) · 몸통 중심축 x=700(axisX)을 5컷이 공유해
  프레임이 바뀌어도 캐릭터가 위아래·좌우로 튀지 않는다.
- fieldRpg.js drawPlayer 의 pathRect: 캔버스 x=700 → 로컬 x=0, y=902 → 로컬 y=+4.
"""
from PIL import Image
import numpy as np
import os

SRC = '/workspace/downloads/legend_atk_v19'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'chars')

CANVAS_W, CANVAS_H = 1400, 920
FIG_H = 900          # 각 컷의 전체 높이(알파 기준)를 맞추는 표시 높이
BASE_Y = 902         # 발밑 기준선(캔버스 y)
AXIS_X = 700         # 몸통 중심축(캔버스 x)
IMG_TOP = BASE_Y - FIG_H  # 2
MAX_W = 1360         # 가로 잘림 방지 상한(1400 − 좌우 여백 20)

# (원본 파일, 몸통 중심축의 원본 x 비율 — 알파 30~75% 높이 밴드의 무게중심)
CUTS = {
    'thundertiger': ('g', [
        ('tt_raw1.png', 0.527, 'thundertiger-atk1.webp'),
        ('tt_raw2.png', 0.554, 'thundertiger-atk2.webp'),
        ('tt_raw3.png', 0.530, 'thundertiger-atk3.webp'),
        ('tt_raw4.png', 0.448, 'thundertiger-atk4.webp'),
        ('tt_raw5.png', 0.573, 'thundertiger-atk5.webp'),
    ]),
    'goldenphoenix': ('b', [
        ('gp_raw1b.png', 0.518, 'goldenphoenix-atk1.webp'),
        ('gp_raw2.png', 0.442, 'goldenphoenix-atk2.webp'),
        ('gp_raw3.png', 0.460, 'goldenphoenix-atk3.webp'),
        ('gp_raw4.png', 0.542, 'goldenphoenix-atk4.webp'),
        ('gp_raw5.png', 0.541, 'goldenphoenix-atk5.webp'),
    ]),
    'crystaldragon': ('g', [
        ('cd_raw1.png', 0.534, 'crystaldragon-atk1.webp'),
        ('cd_raw2.png', 0.560, 'crystaldragon-atk2.webp'),
        ('cd_raw3.png', 0.569, 'crystaldragon-atk3.webp'),
        ('cd_raw4.png', 0.549, 'crystaldragon-atk4.webp'),
        ('cd_raw5.png', 0.565, 'crystaldragon-atk5.webp'),
    ]),
}


def key_image(path, bg):
    """크로마 배경 제거 + 스필 디스필 → RGBA numpy array"""
    im = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    if bg == 'g':                       # 그린 스크린
        m = g - np.maximum(r, b)
        alpha = np.clip(1.0 - m / 255.0 * 1.18, 0, 1)
        alpha[m < 12] = 1.0
        a = np.maximum(alpha, 0.15)
        r2 = np.clip(r / a, 0, 255); b2 = np.clip(b / a, 0, 255)
        g2 = np.clip((g - (1 - alpha) * 255.0) / a, 0, 255)
        hard = m > 210
        out = np.stack([r2, g2, b2, alpha * 255], -1)
    else:                               # 블루 스크린
        m = b - np.maximum(r, g)
        alpha = np.clip(1.0 - m / 255.0 * 1.18, 0, 1)
        alpha[m < 12] = 1.0
        a = np.maximum(alpha, 0.15)
        r2 = np.clip(r / a, 0, 255); g2 = np.clip(g / a, 0, 255)
        b2 = np.clip((b - (1 - alpha) * 255.0) / a, 0, 255)
        hard = m > 210
        out = np.stack([r2, g2, b2, alpha * 255], -1)
    out[hard] = 0
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def main():
    for cid, (bg, cuts) in CUTS.items():
        for raw_name, axis_frac, out_name in cuts:
            im = key_image(os.path.join(SRC, raw_name), bg)
            arr = np.array(im)
            ys, xs = np.where(arr[..., 3] > 24)
            x0b, x1b, y0b, y1b = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            im = im.crop((x0b, y0b, x1b, y1b))
            w, h = im.size
            sc = min(FIG_H / h, MAX_W / w)
            nw, nh = round(w * sc), round(h * sc)
            im2 = im.resize((nw, nh), Image.LANCZOS)
            axis_x = axis_frac * nw
            px0 = round(AXIS_X - axis_x)
            py0 = BASE_Y - nh
            canvas = Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
            canvas.paste(im2, (px0, py0), im2)
            assert px0 >= 0 and px0 + nw <= CANVAS_W and py0 >= 0, (out_name, px0, nw, py0)
            out = os.path.join(OUT, out_name)
            q = 86
            while True:
                canvas.save(out, 'WEBP', quality=q, method=6)
                kb = os.path.getsize(out) / 1024
                if kb <= 250 or q <= 70:
                    break
                q -= 2
            bbox = canvas.split()[-1].getbbox()
            print(f'{out_name}: {nw}x{nh} at ({px0},{py0}) bbox {bbox} q{q} {kb:.0f}KB')


if __name__ == '__main__':
    main()
