#!/usr/bin/env python3
"""v6 자산 생성 — 로비 배경 화살표 제거 · 이름표/프로필 프레임 정리 · 마이룸 아이콘 · 5칸 탭바 아이콘 · 캐릭터 얼굴 크롭.

입력: assets/ui/*.webp(원본) · art-source/lobby_arrow*_edit.png(화살표 제거 생성본) ·
      downloads/lobby_fix_preview.png(확정 시안, /workspace 기준)
출력: assets/ui/bg_lobby.webp · nameplate_v6.webp · profile_card_v6.webp · quick_room.webp ·
      nav_ico_*.webp · assets/chars/face_*.webp
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WS = os.path.dirname(ROOT)
UI = os.path.join(ROOT, 'assets', 'ui')
SRC = os.path.join(ROOT, 'art-source')
CHARS = os.path.join(ROOT, 'assets', 'chars')
PREVIEW = os.path.join(WS, 'downloads', 'lobby_fix_preview.png')
FONT = os.path.join(ROOT, 'assets', 'fonts', 'Jua-Regular.ttf')


def rounded_mask(size, box, radius, ss=4):
    """초고해상도 마스크를 축소해 계단 없는 둥근 사각 알파."""
    w, h = size
    m = Image.new('L', (w * ss, h * ss), 0)
    d = ImageDraw.Draw(m)
    x0, y0, x1, y1 = [v * ss for v in box]
    d.rounded_rectangle((x0, y0, x1, y1), radius=radius * ss, fill=255)
    return m.resize((w, h), Image.LANCZOS)


def circle_mask(size, cx, cy, r, ss=4):
    w, h = size
    m = Image.new('L', (w * ss, h * ss), 0)
    d = ImageDraw.Draw(m)
    d.ellipse(((cx - r) * ss, (cy - r) * ss, (cx + r) * ss, (cy + r) * ss), fill=255)
    return m.resize((w, h), Image.LANCZOS)


# ---------------------------------------------------------------- 1) bg_lobby 화살표 제거
def make_bg_lobby():
    bg = Image.open(os.path.join(UI, 'bg_lobby.webp')).convert('RGB')
    for edit, box, core in [
        ('lobby_arrowL_edit.png', (40, 380, 300, 600), (104, 446, 168, 532)),
        ('lobby_arrowR_edit.png', (540, 380, 740, 600), (596, 436, 668, 532)),
    ]:
        ed = Image.open(os.path.join(SRC, edit)).convert('RGB').resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS)
        # 화살표 + 테두리 + 발광만 부드럽게 덮는다 (나머지는 원본 그대로)
        m = Image.new('L', ed.size, 0)
        d = ImageDraw.Draw(m)
        d.rounded_rectangle((core[0] - box[0], core[1] - box[1], core[2] - box[0], core[3] - box[1]), radius=26, fill=255)
        m = m.filter(ImageFilter.GaussianBlur(7))
        bg.paste(ed, (box[0], box[1]), m)
    bg.save(os.path.join(UI, 'bg_lobby.webp'), 'WEBP', quality=92, method=6)
    print('bg_lobby.webp ok')


# ---------------------------------------------------------------- 2) 이름표 프레임 정리
def make_nameplate():
    """원본 절단본(512x154)에서 플레이트만 정확히 오려 둥근 모서리 알파를 입힌다.
    오른쪽 바위/꽃·왼쪽 나뭇잎 잔여물을 잘라내 프레임이 화면 정중앙에 오게 한다."""
    src = Image.open(os.path.join(WS, 'tmp', 'v6_backup', 'nameplate.webp')).convert('RGBA')
    box = (6, 8, 409, 148)          # 플레이트 외곽 (x0,y0,x1,y1)
    crop = src.crop(box)
    mask = rounded_mask(crop.size, (0, 0, crop.width - 1, crop.height - 1), 15)
    crop.putalpha(mask)
    crop.save(os.path.join(UI, 'nameplate_v6.webp'), 'WEBP', lossless=False, quality=94, method=6)
    print('nameplate_v6.webp', crop.size)


# ---------------------------------------------------------------- 3) 프로필 카드 모서리 정리
def make_profile_card():
    src = Image.open(os.path.join(WS, 'tmp', 'v6_backup', 'profile_card.webp')).convert('RGBA')
    mask = rounded_mask(src.size, (3, 4, 382, 151), 23)
    src.putalpha(mask)
    src.save(os.path.join(UI, 'profile_card_v6.webp'), 'WEBP', lossless=False, quality=94, method=6)
    print('profile_card_v6.webp', src.size)


# ---------------------------------------------------------------- 4) 마이룸 아이콘 (시안에서 추출)
def make_quick_room():
    pv = Image.open(PREVIEW).convert('RGBA')
    # 시안 좌표: 배지 원 중심 (689.5, 153.8) r 36.8 · 알림 점 (715.8, 127.6) r 10.6 · 라벨 마이룸 (666..714, 184..208)
    box = (646, 112, 730, 216)      # 84 x 104
    crop = pv.crop(box)
    W, H = crop.size
    cx, cy, r = 689.5 - box[0], 153.8 - box[1], 36.8
    dx, dy, dr = 715.8 - box[0], 127.6 - box[1], 10.8
    mask = Image.fromarray(np.maximum(np.array(circle_mask(crop.size, cx, cy, r)), np.array(circle_mask(crop.size, dx, dy, dr))))
    # 배지 뒤 그림자를 살짝 : 원 바깥으로 1.5px 블러 확장
    glow = mask.filter(ImageFilter.GaussianBlur(1.2))
    crop.putalpha(glow)
    # 라벨 — 시안과 같은 Jua 서체로 흰 테두리 + 갈색 글씨
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(crop)
    d = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(FONT, 24)
    label = '마이룸'
    # 라벨 위치: 시안 라벨 상자가 (666..714, 184..208) → crop 기준 (20..68, 72..96)
    text = label
    tw = d.textlength(text, font=font)
    tx = (W - tw) / 2
    ty = 71
    d.text((tx, ty), text, font=font, fill=(112, 62, 22, 255), stroke_width=4, stroke_fill=(255, 250, 235, 255))
    out = canvas.resize((112, 139), Image.LANCZOS)
    out.save(os.path.join(UI, 'quick_room.webp'), 'WEBP', lossless=False, quality=95, method=6)
    print('quick_room.webp', out.size)


# ---------------------------------------------------------------- 5) 5칸 탭바 아이콘 (시안에서 추출)
def make_nav_icons():
    pv = np.array(Image.open(PREVIEW).convert('RGB')).astype(float)
    y0, y1 = 1256, 1304            # 아이콘 줄만 (라벨은 1306~1322)
    # 크림 막대 배경색: 행별 중앙값 (아이콘·글자 제외한 밝은 픽셀)
    bg = {}
    for y in range(y0, y1):
        line = pv[y, 170:740]
        light = line[line.sum(axis=1) > 620]
        bg[y] = np.median(light, axis=0) if len(light) else np.array([250, 228, 188.0])
    # 활성(로비) 칸은 금색 필 배경이라 좌우 여백에서 행별 금색 그라데이션을 추정
    gold = {}
    for y in range(y0, y1):
        line = np.vstack([pv[y, 20:42], pv[y, 132:154]])
        gold[y] = np.median(line, axis=0)
    cells = [('nav_ico_lobby', 86.8, gold), ('nav_ico_equip', 232.4, bg), ('nav_ico_expedition', 378.0, bg),
             ('nav_ico_arena', 523.6, bg), ('nav_ico_codex', 669.2, bg)]
    for name, cx, table in cells:
        x0, x1 = int(cx - 48), int(cx + 48)
        sub = pv[y0:y1, x0:x1]
        bgs = np.array([table[y] for y in range(y0, y1)])[:, None, :]
        diff = np.sqrt(((sub - bgs) ** 2).sum(axis=2))
        alpha = np.clip((diff - 10.0) / 26.0, 0, 1)
        alpha[alpha < 0.08] = 0
        rgba = np.dstack([sub, alpha * 255]).astype(np.uint8)
        im = Image.fromarray(rgba, 'RGBA')
        bb = im.getbbox()
        im = im.crop(bb)
        im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
        im.save(os.path.join(UI, f'{name}.webp'), 'WEBP', lossless=False, quality=95, method=6)
        print(name, im.size)


# ---------------------------------------------------------------- 6) 캐릭터 얼굴 크롭 (프로필 아바타)
FACE = {
    'acornsquirrel': (165, 110, 185), 'cactusdino': (170, 120, 175), 'cloudpup': (165, 120, 175),
    'cookiepup': (165, 100, 180), 'crystaldragon': (225, 110, 120), 'dumplingcat': (162, 112, 185),
    'goldenphoenix': (150, 82, 95), 'honeybear': (125, 125, 165), 'matchafrog': (165, 115, 180),
    'mochibunny': (160, 110, 185), 'nebuladragon': (163, 115, 105), 'puddingpeng': (155, 120, 190),
    'starfox': (170, 125, 175), 'thundertiger': (150, 65, 110),
}


def make_faces():
    for cid, (cx, cy, s) in FACE.items():
        im = Image.open(os.path.join(CHARS, f'{cid}.png')).convert('RGBA')
        x0, y0 = max(0, cx - s // 2), max(0, cy - s // 2)
        c = im.crop((x0, y0, x0 + s, y0 + s)).resize((176, 176), Image.LANCZOS)
        c.save(os.path.join(CHARS, f'face_{cid}.webp'), 'WEBP', lossless=False, quality=95, method=6)
    print('faces', len(FACE))


if __name__ == '__main__':
    make_bg_lobby()
    make_nameplate()
    make_profile_card()
    make_quick_room()
    make_nav_icons()
    make_faces()
