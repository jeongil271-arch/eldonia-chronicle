#!/usr/bin/env python3
"""v12 캐릭터 에셋 재생성 — 황금 불사조 · 성운 창세룡 (검정 배경 → RGBA 알파 매팅/디스필).

입력(사용자 확정 원본):
  /workspace/downloads/eldonia_char_scale_sample/goldenphoenix_v2.png
  /workspace/downloads/eldonia_char_scale_sample/nebula_v2_dragon_king.png
출력:
  assets/chars/goldenphoenix.png · nebuladragon.png           (320×320 RGBA · 발바닥 기준선 통일)
  assets/chars/face_goldenphoenix.webp · face_nebuladragon.webp (176×176 프로필 얼굴 클로즈업)

방식:
  1) 검정 위에 합성된 그림을 'C = F·α' 모델로 보고 color-to-alpha(α = maxc / T, F = C / α)로
     외곽 발광을 반투명·디스필 — 검은 테두리/프린지가 남지 않는다.
  2) 실루엣 안쪽(밝은 픽셀 + 둘러싸인 어두운 내부)은 불투명 코어로 승격하고,
     경계는 침식 + 가우시안 페더로 부드럽게 전환(전환 구간은 디스필 색).
  3) 리사이즈는 반드시 프리멀티플라이드 알파로 처리(투명 검정 픽셀이 섞이며 생기는 검은 테두리 방지).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WS = os.path.dirname(ROOT)
SRC_DIR = os.path.join(WS, 'downloads', 'eldonia_char_scale_sample')
CHARS = os.path.join(ROOT, 'assets', 'chars')


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-9), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def cutout_black(src_path, T=0.58, lo_thr=0.12, close_r=2, erode_r=4, feather=2.5,
                 boost=1.2, hole_min_area=60, hole_min_mean=0.04):
    """순수 검정 배경 이미지를 RGBA로 매팅한다. 반환: float RGBA(0..1)"""
    rgb = np.asarray(Image.open(src_path).convert('RGB')).astype(np.float32) / 255.0
    maxc = rgb.max(axis=2)

    # 1) color-to-alpha (검정 배경 모델) — 어두운 발광 픽셀은 밝은 색으로 디스필
    a_cta = np.clip(maxc / T, 0.0, 1.0)
    F_cta = np.zeros_like(rgb)
    nz = maxc > 1e-4
    F_cta[nz] = np.clip(rgb[nz] / a_cta[nz, None], 0.0, 1.0)

    # 2) 실루엣(불투명 코어): 밝은 픽셀 + 바깥과 연결되지 않은 어두운 내부(구멍) 채움
    lit = maxc > lo_thr
    if close_r > 0:
        lit = ndi.binary_closing(lit, structure=ndi.generate_binary_structure(2, 1), iterations=close_r)
    lbl, n = ndi.label(~lit, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]]))
    border = set(np.unique(np.concatenate([lbl[0], lbl[-1], lbl[:, 0], lbl[:, -1]])))
    border.discard(0)
    fill = np.zeros_like(lit)
    for lab in range(1, n + 1):
        if lab in border:
            continue
        reg = (lbl == lab)
        if reg.sum() >= hole_min_area and float(maxc[reg].mean()) >= hole_min_mean:
            fill |= reg
    solid = lit | fill
    if erode_r > 0:
        solid = ndi.binary_erosion(solid, iterations=erode_r)
    soft = ndi.gaussian_filter(solid.astype(np.float32), sigma=feather)
    soft = np.clip(soft * boost, 0.0, 1.0)

    alpha = np.maximum(a_cta, soft)
    alpha[alpha < 0.012] = 0.0
    w = smoothstep(0.10, 0.80, soft)                      # 코어 안쪽은 원본 색, 경계/발광은 디스필 색
    F = F_cta * (1.0 - w[..., None]) + rgb * w[..., None]
    return np.dstack([np.clip(F, 0, 1), np.clip(alpha, 0, 1)]).astype(np.float32)


def alpha_bbox(a, thr=0.02):
    ys, xs = np.where(a > thr)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def resize_premult(rgba, size):
    """프리멀티플라이드 알파로 리사이즈 — 투명 검정이 가장자리 색을 더럽히지 않는다."""
    rgb, a = rgba[..., :3], rgba[..., 3]
    pm = np.dstack([rgb * a[..., None], a])
    chans = []
    for c in range(4):
        ch = Image.fromarray(pm[..., c], mode='F').resize(size, Image.LANCZOS)
        chans.append(np.asarray(ch, dtype=np.float32))
    a2 = np.clip(chans[3], 0, 1)
    rgb2 = np.zeros((size[1], size[0], 3), np.float32)
    nz = a2 > 1e-4
    for c in range(3):
        rgb2[..., c][nz] = np.clip(chans[c][nz] / a2[nz], 0, 1)
    return np.dstack([rgb2, a2])


def fit_to_canvas(rgba, canvas=320, top=12, bottom=308, max_w=308, fit_thr=0.08):
    """알파 bbox(가시 실루엣 기준)를 320×320 캔버스에 맞춘다 — 세로 top..bottom(타 캐릭터와 동일), 가로 중앙, 좌우 여유 유지."""
    a = rgba[..., 3]
    x0, y0, x1, y1 = alpha_bbox(a, fit_thr)
    crop = rgba[y0:y1, x0:x1]
    ch, cw = crop.shape[:2]
    target_h = bottom - top
    s = min(target_h / ch, max_w / cw)
    nw, nh = max(1, int(round(cw * s))), max(1, int(round(ch * s)))
    resized = resize_premult(crop, (nw, nh))
    out = np.zeros((canvas, canvas, 4), np.float32)
    ox = (canvas - nw) // 2
    oy = bottom - nh
    out[oy:oy + nh, ox:ox + nw] = resized
    return out


def to_image(rgba):
    return Image.fromarray((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')


def save_png(rgba, path):
    to_image(rgba).save(path, optimize=True)


def make_face(rgba, cx, cy, s, out_path, size=176):
    """320 자산에서 정사각 얼굴 크롭 → 176×176 WebP (v6 얼굴 크롭과 동일 방식)."""
    h, w = rgba.shape[:2]
    x0 = int(max(0, min(w - s, cx - s // 2)))
    y0 = int(max(0, min(h - s, cy - s // 2)))
    crop = rgba[y0:y0 + s, x0:x0 + s]
    # 정사각 크롭 내부에서 얼굴을 살짝 확대(얼굴이 176의 대부분을 채우던 기존 크롭과 질감 통일)
    res = resize_premult(crop, (size, size))
    to_image(res).save(out_path, 'WEBP', quality=95, method=6)


def build():
    os.makedirs(CHARS, exist_ok=True)
    log = {}

    # ---- 황금 불사조: 불꽃 외곽선이 얇으므로 침식을 약하게, 페더를 부드럽게 ----
    phx = cutout_black(os.path.join(SRC_DIR, 'goldenphoenix_v2.png'),
                       T=0.58, lo_thr=0.12, close_r=2, erode_r=3, feather=2.2, boost=1.2)
    phx320 = fit_to_canvas(phx)
    save_png(phx320, os.path.join(CHARS, 'goldenphoenix.png'))
    a = phx320[..., 3]
    x0, y0, x1, y1 = alpha_bbox(a, 0.05)
    log['goldenphoenix'] = dict(bbox=[int(x0), int(y0), int(x1), int(y1)], opaque=float((a > 0.95).mean()))

    # ---- 성운 창세룡: 어두운 갑주 내부가 불투명하도록 여유 있게, 성운 외곽은 넓게 페더 ----
    neb = cutout_black(os.path.join(SRC_DIR, 'nebula_v2_dragon_king.png'),
                       T=0.58, lo_thr=0.14, close_r=3, erode_r=8, feather=5.0, boost=1.25)
    neb320 = fit_to_canvas(neb)
    save_png(neb320, os.path.join(CHARS, 'nebuladragon.png'))
    a = neb320[..., 3]
    x0, y0, x1, y1 = alpha_bbox(a, 0.05)
    log['nebuladragon'] = dict(bbox=[int(x0), int(y0), int(x1), int(y1)], opaque=float((a > 0.95).mean()))

    # ---- 얼굴 클로즈업(프로필 아바타) — 새 320 자산 기준 ----
    # 좌표는 320 캔버스에서의 머리 중심. (build 시 --face 옵션으로 미세 조정)
    FACE = {
        'goldenphoenix': (140, 100, 100),
        'nebuladragon': (156, 98, 100),
    }
    for cid, (cx, cy, s) in FACE.items():
        src = phx320 if cid == 'goldenphoenix' else neb320
        make_face(src, cx, cy, s, os.path.join(CHARS, f'face_{cid}.webp'))
    print('v12 chars ->', log)


if __name__ == '__main__':
    build()
