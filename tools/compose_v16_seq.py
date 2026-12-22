#!/usr/bin/env python3
"""v16 검증 캡처 3장(준비·휘두르기·마무리)을 한 장의 3단 비교 이미지로 묶는다."""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = '/workspace/downloads/eldonia_v16_transcendent_atk'
FONT = '/workspace/eldonia-chronicle/assets/fonts/Jua-Regular.ttf'
ITEMS = [
    ('01_attack_windup_390x844.png', '1  준비  WIND-UP', '컷1 - 살짝 뒤로 젖힘 + 검날 붉은 기운 점화 + 마법진'),
    ('02_attack_swing_live_390x844.png', '2  휘두르기  SWING', '컷2 - 전진 돌진 + 대형 초승달 궤적 + 8각 별 마법진'),
    ('03_attack_recovery_390x844.png', '3  마무리  RECOVERY', '컷3 - 잔심 + 궤적 여운이 얇고 붉게 페이드아웃'),
]
SCALE = 0.5
W = 390 * 3 + 16 * 4
TOP = 86
BOTTOM = 74
H = int(844 * SCALE * 2) + TOP + BOTTOM  # 원본이 2x(780×1688) → SCALE 0.5로 390x844

canvas = Image.new('RGB', (W, H), (18, 13, 34))
d = ImageDraw.Draw(canvas)
try:
    f_title = ImageFont.truetype(FONT, 30)
    f_sub = ImageFont.truetype(FONT, 16)
except Exception:
    f_title = f_sub = ImageFont.load_default()

d.text((16, 10), '초월 신수 성운 창세룡 — 기본 공격 3컷 (게임 실캡처 390x844)', font=f_title, fill=(255, 226, 150))
for i, (fn, label, desc) in enumerate(ITEMS):
    im = Image.open(os.path.join(OUT, fn)).convert('RGB')
    im = im.resize((390, 844), Image.LANCZOS)
    x = 16 + i * (390 + 16)
    y = TOP
    canvas.paste(im, (x, y))
    d.rectangle([x - 1, y - 1, x + 390, y + 844], outline=(120, 96, 200), width=2)
    d.text((x + 4, 48), label, font=f_title, fill=(255, 226, 150))
    d.text((x + 4, H - BOTTOM + 14), desc, font=f_sub, fill=(225, 218, 255))
    # 하단 캡션 폭이 390을 넘지 않게 대충 잘라 표시
canvas.save(os.path.join(OUT, '04_attack_sequence_3up.png'))
print('saved', os.path.join(OUT, '04_attack_sequence_3up.png'), canvas.size)
