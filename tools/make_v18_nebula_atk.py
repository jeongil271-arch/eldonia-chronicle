#!/usr/bin/env python3
"""v18: 초월 신수 '성운 창세룡' 기본 공격 5컷 — 신규 중간 2컷(컷2 가속·컷4 팔로우스루) 정규화 → assets/chars/nebuladragon-atk2/atk4.webp

기존 v16 확정 3컷(준비·정점 휘두르기·마무리)은 그대로 자리를 옮겨(→ atk1/atk3/atk5) 쓰고,
새로 만든 중간 2컷만 v16과 같은 공통 캔버스 1400×920에 올린다.
- 표시 높이(전체 900px)와 발밑 기준선(y=902), 몸통 중심축(x=700)을 5컷이 공유해
  프레임이 바뀌어도 캐릭터가 위아래로 튀지 않는다.
- fieldRpg.js drawPlayer 의 pathRect: 켄버스 x=700 → 로컬 x=0, y=902 → 로컬 y=+4.
"""
from PIL import Image
import os

SRC = '/workspace/downloads/transcendent_atk_preview'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'chars')

CANVAS_W, CANVAS_H = 1400, 920
FIG_H = 900          # 각 컷의 전체 높이(알파 기준)를 맞추는 표시 높이
BASE_Y = 902         # 발밑 기준선(캔버스 y)
AXIS_X = 700         # 몸통 중심축(캔버스 x)
IMG_TOP = BASE_Y - FIG_H  # 2

# (파일, 몸통 중심축의 원본 x 비율) — 양발 클러스터의 중점 기준
# 컷2(가속): 컷1과 같은 하체 구도라 컷1의 축 비율(423.5/866)을 그대로 써서 컷1→2가 좌우로 튀지 않게.
# 컷4(팔로우스루): 하단 10% 밴드 양발 클러스터 (224~331)·(646~752)의 중점 488.25 / 1041.
CUTS = [
    ('extra_cutA_midswing_key.png', 423.5 / 866.0, 'nebuladragon-atk2.webp'),
    ('extra_cutB_follow_key.png',   488.25 / 1041.0, 'nebuladragon-atk4.webp'),
]

def main():
    for name, axis_frac, out_name in CUTS:
        im = Image.open(os.path.join(SRC, name)).convert('RGBA')
        w, h = im.size
        sc = FIG_H / h
        nw, nh = round(w * sc), FIG_H
        im2 = im.resize((nw, nh), Image.LANCZOS)
        axis_x = axis_frac * nw
        x0 = round(AXIS_X - axis_x)
        canvas = Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
        canvas.paste(im2, (x0, IMG_TOP), im2)
        assert x0 >= 0 and x0 + nw <= CANVAS_W, (name, x0, nw)
        out = os.path.join(OUT, out_name)
        canvas.save(out, 'WEBP', quality=88, method=6)
        bbox = canvas.split()[-1].getbbox()
        print(out_name, (nw, nh), 'x0', x0, 'bbox', bbox, os.path.getsize(out) // 1024, 'KB')

if __name__ == '__main__':
    main()
