#!/usr/bin/env python3
"""v13 장비 일러스트 95종 생성 · 컷아웃 · 정규화 파이프라인 (《엘도니아 크로니클》)

사용:
  python3 tools/make_v13_gear.py gen [weapon|armor|acc|all] [--force] [--workers 6]
  python3 tools/make_v13_gear.py process
  python3 tools/make_v13_gear.py sheet

- `images` 명령으로 1024×1024 흰 배경 원본을 tmp/v13_gear/raw/<key>.png 에 생성
- 흰 배경 플러드 필 컷아웃 → 256×256 투명 캔버스(6% 여백) 정규화
- assets/art/gear/<key>.webp  (앱 번들, 256 RGBA WebP)
- art-source/gear/<key>.png    (256 RGBA PNG 원본 보관, 배포 제외)
"""
import os, sys, subprocess, json, time
from concurrent.futures import ThreadPoolExecutor, as_completed
import numpy as np
from PIL import Image, ImageFilter
import cv2

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
RAW = os.path.join(ROOT, '..', 'tmp', 'v13_gear', 'raw')
OUT_WEBP = os.path.join(ROOT, 'assets', 'art', 'gear')
OUT_PNG = os.path.join(ROOT, 'art-source', 'gear')
SHEETS = os.path.join(ROOT, '..', 'tmp', 'v13_gear', 'sheets')
for d in (RAW, OUT_WEBP, OUT_PNG, SHEETS):
    os.makedirs(d, exist_ok=True)

STYLE = ('single centered object, diagonal heroic angle, chunky stylized hand-painted 3D mobile RPG game icon, '
         'rich warm gold trim, glossy gemstone accents, soft painterly shading, crisp clean silhouette, '
         'isolated on pure solid white background, no text, no frame, no cast shadow')

ART = {
    # ============================ 무기 (33) ============================
    'wp_dagger_bronze': 'a worn old bronze dagger with a chipped blade and simple wooden grip, ancient green patina, humble starter weapon',
    'wp_dagger_iron': 'a sturdy plain iron dagger with a simple leather grip and no gem, practical soldier weapon',
    'wp_dagger_steel': 'a sharp polished steel dagger with a leather-wrapped grip and a small blue gem pommel',
    'wp_sword_bronze': 'a worn old iron long sword with a dull chipped edge and plain crossguard, humble starter weapon',
    'wp_sword_iron': 'a sturdy plain iron long sword with a simple round pommel and plain iron crossguard, practical soldier weapon',
    'wp_sword_steel': 'a sturdy polished steel long sword with a simple golden crossguard and a blue gem in the hilt',
    'wp_spear_wood': 'a simple wooden spear with a crude bronze spearhead and leather binding',
    'wp_spear_iron': 'a sturdy plain iron war spear with a simple socket head and wooden shaft, practical soldier weapon',
    'wp_spear_steel': 'a polished steel war spear with a leaf-shaped blade, golden collar and a small red gem',
    'wp_sword_frost': 'an icy frost-enchanted long sword with a jagged crystal ice blade, snowflake motif, pale cyan gems and frost shards',
    'wp_sword_flame': 'a blazing flame-enchanted sword with a molten orange blade, curved fire-shaped crossguard and glowing ember gems',
    'wp_sword_storm': 'a storm thunder sword with crackling purple lightning arcs curling around a silver blade, gold hilt with a violet gem',
    'wp_sword_abyss': 'a sinister abyss dark sword with a black obsidian blade, purple void runes, jagged dark gold guard and a violet crystal',
    'wp_sword_moon': 'an elegant silver moonlit sword with a crescent-moon shaped guard, pearl white blade, sapphire blue gem and tiny silver star accents',
    'wp_sword_radiant': 'a radiant golden holy sword with a shining gold blade, winged crossguard and white-gold light gems, majestic',
    'wp_sword_jade': 'an emerald jade sword with a translucent green crystal blade, golden vine guard and a green gem',
    'wp_axe_frost': 'a frost ice battle axe with crystal icy blades, silver frost ornament and a cyan gem set in the head',
    'wp_axe_flame': 'a fiery flame battle axe with glowing magma-orange blades, golden dragon ornament and a red gem',
    'wp_axe_storm': 'a storm thunder battle axe with dark steel blades crackling with purple lightning and rune engravings',
    'wp_twin_frost': 'a pair of crossed frost twin swords, slender icy silver blades with frost crystals and blue gems',
    'wp_twin_flame': 'a pair of crossed flame twin swords, glowing orange fiery blades with gold hilts and flame-shaped guards',
    'wp_twin_storm': 'a pair of crossed storm twin swords with purple lightning crackling along the blades and dark gold hilts',
    'wp_twin_abyss': 'a pair of crossed abyss twin swords, black-purple obsidian blades with violet void glow and jagged guards',
    'wp_gauntlet_fang': 'a fierce dragon fang claw gauntlet weapon, sharp white-and-red dragon fang blades mounted on a red-gold armored gauntlet with dragon scale texture',
    'wp_greatsword_holy': 'a massive holy judgment greatsword, wide golden blade with white light engravings, winged golden crossguard and a divine gem',
    'wp_spear_flame': 'a sacred flame war spear with a burning golden-orange tip, winged spearhead and red-gold shaft',
    'wp_hammer_bolt': 'a thunder war hammer with glowing violet lightning around the heavy silver head, gold rune band and crackling sparks',
    'wp_twin_moon': 'a pair of crossed moonlit twin daggers, curved crescent silver blades, moonstone blue gems and elegant gold hilts',
    'wp_greataxe_dark': 'a brutal dark iron great axe with a blackened jagged blade, crimson glowing edge and gold-trimmed dark metal',
    'wp_bow_wind': 'a spirit wind longbow of pale green-white wood with wing feathers, an emerald gem and swirling green wind ribbons',
    'wp_staff_star': 'a starlight mage staff topped with a glowing blue star sapphire crystal, golden crescent holder and tiny star sparkles',
    'wp_thunder_judge': 'a legendary thunder judge greatsword, huge blade wrapped in golden purple lightning, ornate double-wing crossguard and a giant violet gem',
    'wp_dragonfang': 'a legendary dragon king fang sword, curved ivory-red blade like a giant dragon tooth, golden dragon jaw hilt with a fire gem',
    'wp_worldbranch': 'a legendary world tree branch staff, twisting golden wooden branch with green leaves and small glowing emerald buds',
    'wp_demon_sword': 'a unique demon lord destruction sword, massive black-crimson blade with glowing red cracks, demonic horned guard and dark purple gem, sinister and menacing',
    'wp_genesis_sword': 'a unique genesis sword of light, radiant golden-white greatsword with a galaxy nebula blue blade, golden wing guard and celestial star gems',

    # ============================ 방어구 (31) ============================
    'ar_vest_worn': 'a worn old brown leather vest with patched cloth, humble starter armor',
    'ar_vest_iron': 'a sturdy plain iron reinforced leather vest with simple metal plates, practical soldier armor',
    'ar_vest_steel': 'a sturdy studded leather vest with steel rivets and a shoulder pad, brown and steel',
    'ar_plate_worn': 'a worn rusty iron chest armor plate with dull dented metal, humble starter armor',
    'ar_plate_iron': 'a sturdy plain iron chest armor plate with riveted steel trim, practical soldier armor',
    'ar_plate_steel': 'a polished steel knight chest plate armor with gold trim and a blue gem on the chest',
    'ar_robe_worn': 'a worn simple grey-brown cloth robe with a hood, beginner mage garment',
    'ar_robe_iron': 'a sturdy plain dark green-grey travel robe with a leather belt and a simple clasp',
    'ar_robe_steel': 'a neat blue apprentice mage robe with gold embroidered sash and a silver clasp',
    'ar_armor_silver': 'a silver knight plate armor set with a matching helmet and a round silver shield behind, engraved silver metal, sapphire blue gem',
    'ar_armor_flame': 'a fiery crimson-gold knight armor with flame motifs, glowing orange gem and burning shoulder plates',
    'ar_armor_storm': 'a dark steel storm knight armor with purple lightning runes, violet gem and crackling electric accents',
    'ar_armor_jade': 'a jade green knight plate armor with golden vine ornaments and emerald gems, nature themed',
    'ar_scale_silver': 'a silver-blue dragon scale armor with shiny overlapping scales, ice crystal shoulder guard and a sapphire gem',
    'ar_scale_flame': 'a crimson red-gold dragon scale armor with shiny fire scales, horned shoulder plates and a ruby gem',
    'ar_scale_shadow': 'a dark purple-black shadow dragon scale armor with void gems and jagged scales',
    'ar_scale_jade': 'a green jade dragon scale armor with golden scale trim and an emerald gem',
    'ar_cloak_moon': 'a flowing silver moonlit cloak with a crescent moon clasp, star embroidery and deep blue lining',
    'ar_cloak_ember': 'a flowing royal crimson-gold cloak with a sun flame clasp, gold embroidery and warm fire gems',
    'ar_cloak_shadow': 'a flowing dark violet shadow cloak with silver rune edging and an eerie purple gem clasp',
    'ar_light_storm': 'a light storm ranger armor set with silver-purple leather and scale, lightning rune shoulder guard, winged boots and a violet gem',
    'ar_scale_dragon': 'a fiery dragon scale cuirass with dragon horns on the shoulder plates, glowing red-orange scales and golden rivets',
    'ar_vestment_holy': 'a holy judgment vestment robe in white and gold with a winged golden stole, radiant cross emblem and a sapphire gem',
    'ar_shroud_frost': 'a frost pale-blue shroud robe with icy crystal trim, snowflake embroidery and a silver clasp',
    'ar_chain_storm': 'a thunder chainmail armor of silver interlocking rings with a golden lightning pattern and a violet glowing gem on the chest',
    'ar_robe_moon': 'a moonlit royal blue-purple mage robe with crescent moon embroidery, silver stars and gold trim',
    'ar_leather_wind': 'a spirit wind green leather armor with a leaf-shaped shoulder guard, wing feather ornament and an emerald gem',
    'ar_royal_flame': 'a sacred flame royal ceremonial robe, crimson and gold with flame patterns, a burning sun clasp and a ruby brooch',
    'ar_cloak_star': 'a starlight deep blue cloak with constellation embroidery and tiny glowing stars, a golden clasp with a star sapphire',
    'ar_vestment_celestial': 'a legendary celestial high vestment, flowing white-gold godly robe with six golden wing ornaments, halo ring collar and a radiant sapphire gem',
    'ar_scale_dragonking': 'a legendary dragon king golden scale armor, huge golden dragon scales with a red dragon crest on the chest and a blazing ruby core',
    'ar_bark_worldtree': 'a legendary world tree bark armor, huge wooden bark chest plate with living green leaves, a glowing emerald seed in the center and golden roots',
    'ar_armor_demon': 'a unique demon lord black armor, obsidian black plate with glowing crimson cracks, horned pauldrons and a demonic purple core, menacing',
    'ar_armor_genesis': 'a unique genesis sacred armor, brilliant golden-white plate with a starry nebula blue core, golden wings and a halo-like collar, godly',

    # ============================ 장신구 (31) ============================
    'ac_ring_bronze': 'a worn simple bronze ring with a small dull stone',
    'ac_ring_iron': 'a sturdy plain iron ring with a small dark red stone and simple engraving',
    'ac_ring_silver': 'a polished silver ring with a small blue gem and simple engraving',
    'ac_necklace_bronze': 'a simple old bronze necklace with a small wooden bead pendant',
    'ac_necklace_iron': 'a plain iron chain necklace with a small round iron pendant',
    'ac_necklace_silver': 'a silver chain necklace with a small blue gem pendant',
    'ac_charm_wood': 'a small wooden talisman charm with a rope and a carved simple rune',
    'ac_charm_iron': 'a plain iron talisman charm with a carved protective rune and a leather cord',
    'ac_charm_steel': 'a steel talisman charm plate with a gold border and tiny blue gem, hanging from a cord',
    'ac_pendant_frost': 'a frost icy crystal pendant necklace, snowflake shaped cyan gem in a silver setting',
    'ac_pendant_flame': 'a fiery orange-red flame gem pendant necklace in a gold setting with a flame-shaped frame',
    'ac_pendant_storm': 'a storm purple lightning gem pendant necklace in a dark silver setting with a small electric spark motif',
    'ac_pendant_jade': 'a jade green gem pendant necklace in a golden leaf-shaped setting',
    'ac_orb_frost': 'a frost crystal orb crystal ball with a snowflake inside on a silver stand',
    'ac_orb_flame': 'a glowing flame amber crystal orb with a fire swirl inside on a gold stand',
    'ac_orb_shadow': 'a dark purple abyss orb with swirling void inside on a dark gold stand',
    'ac_seal_frost': 'a frost silver emblem signet seal with snowflake engraving and a cyan gem',
    'ac_seal_holy': 'a golden holy emblem signet seal with a sun cross engraving and a white gem',
    'ac_seal_storm': 'a storm dark metal emblem signet seal with lightning engraving and a violet gem',
    'ac_feather_storm': 'a glowing purple-blue storm spirit feather charm with tiny crackling lightning and a golden tip',
    'ac_heart_dragon': 'a dragon heart gem relic, red-orange glowing heart-shaped fiery gemstone held in golden dragon claws',
    'ac_sigil_judgment': 'a holy judgment sigil emblem, golden winged shield medallion with a white cross and a sapphire gem',
    'ac_seal_flame': 'a flaming signet seal emblem, gold-bronze seal with a glowing orange flame emblem and a ruby gem',
    'ac_earring_tear': 'a frost tear earring, an icy teardrop crystal gem dangling from an elegant silver hook',
    'ac_earring_bell': 'a thunder bell earring, a small silver-gold wind bell with a crackling violet lightning spark and a purple gem',
    'ac_ring_moon': 'a moonlit ring with a crescent moon-shaped moonstone and tiny silver stars on a silver band',
    'ac_charm_leaf': 'a spirit leaf charm, bright green leaf-shaped jade talisman with golden veins and a dewdrop gem',
    'ac_chalice_flame': 'a sacred flame chalice, golden goblet with a burning orange flame gem and a flame-engraved bowl',
    'ac_compass_star': 'a starlight compass, golden pocket compass with a starry blue sapphire face and a glowing star needle',
    'ac_crown_genesis': 'a legendary genesis crown, golden crown with blue-white star gems and constellation engravings, regal',
    'ac_eye_dragon': 'a legendary dragon king eye orb, a golden dragon-eye shaped gem with a fiery red-amber iris and a gold dragon-pattern frame',
    'ac_seed_worldtree': 'a legendary world tree seed, glowing emerald-green seed with golden roots and tiny sprouting leaves',
    'ac_horn_demon': 'a unique demon lord war horn, curved dark obsidian horn with glowing red bands and gold demonic ornaments, purple-black gem',
    'ac_chalice_genesis': 'a unique genesis holy chalice, radiant golden-white goblet with a galaxy blue nebula gem and golden star engravings, godly',
}

GROUPS = {
    'weapon': [k for k in ART if k.startswith('wp_')],
    'armor': [k for k in ART if k.startswith('ar_')],
    'acc': [k for k in ART if k.startswith('ac_')],
}


def gen_one(key, force=False):
    raw = os.path.join(RAW, key + '.png')
    if os.path.exists(raw) and not force and os.path.getsize(raw) > 10000:
        return key, 'skip'
    prompt = 'Fantasy RPG game item icon of ' + ART[key] + ', ' + STYLE
    out = os.path.join(RAW, key + '.png')
    t0 = time.time()
    p = subprocess.run(['images', prompt, '--out', out], capture_output=True, text=True)
    ok = p.returncode == 0 and os.path.exists(out)
    return key, ('ok %.1fs' % (time.time() - t0)) if ok else ('FAIL ' + (p.stderr or p.stdout)[:200])


def cut_icon(key, thr=236, sat=14, feather=1.3, size=256, margin=0.06):
    src = os.path.join(RAW, key + '.png')
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(np.int16)
    mn = a.min(axis=2)
    mx = a.max(axis=2)
    white = ((mn >= thr) & ((mx - mn) <= sat)).astype(np.uint8)
    h, w = white.shape
    flood = white.copy()
    mask = np.zeros((h + 2, w + 2), np.uint8)
    for x in range(w):
        for y in (0, h - 1):
            if flood[y, x]:
                cv2.floodFill(flood, mask, (x, y), 2)
    for y in range(h):
        for x in (0, w - 1):
            if flood[y, x]:
                cv2.floodFill(flood, mask, (x, y), 2)
    bg = (flood == 2).astype(np.uint8)
    # 사슬 고리·반지 안쪽처럼 테두리에 둘러싸인 큰 순백 영역(>=0.7%)도 배경으로 정리
    wn, wlab, wstats, _ = cv2.connectedComponentsWithStats(white, 4)
    for i in range(1, wn):
        if wstats[i, cv2.CC_STAT_AREA] > h * w * 0.007:
            comp = (wlab == i)
            if mn[comp].mean() >= 250 and (mx[comp] - mn[comp]).mean() <= 6:
                bg[comp] = 1
    # 배경에 둘러싸인 아주 작은 흰 틈은 배경으로 정리
    n, lab, stats, _ = cv2.connectedComponentsWithStats(1 - bg, 8)
    total = (1 - bg).sum()
    fg = (1 - bg).astype(np.uint8)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < total * 0.0015:
            fg[lab == i] = 0
    alpha = (fg * 255).astype(np.uint8)
    alpha = cv2.GaussianBlur(alpha, (0, 0), feather)
    # 흰 배경 가장자리 페더: 경계 부근 밝은 흰 픽셀은 알파를 줄여 흰 테두리 제거
    near = cv2.dilate((1 - fg).astype(np.uint8), np.ones((5, 5), np.uint8))
    whiteness = np.clip((mn.astype(np.float32) - 200) / 48.0, 0, 1) * (1 - np.clip((mx - mn).astype(np.float32) - 12, 0, 1) / 30.0)
    alpha = (alpha.astype(np.float32) * (1 - 0.85 * whiteness * near)).astype(np.uint8)

    rgba = np.dstack([np.asarray(im), alpha])
    out = Image.fromarray(rgba, 'RGBA')
    bbox = out.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bbox:
        raise RuntimeError('empty cutout ' + key)
    out = out.crop(bbox)
    box = int(round(size * (1 - margin * 2)))
    s = min(box / out.width, box / out.height)
    nw, nh = max(1, int(round(out.width * s))), max(1, int(round(out.height * s)))
    out = out.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(out, ((size - nw) // 2, (size - nh) // 2))
    canvas.save(os.path.join(OUT_PNG, key + '.png'))
    canvas.save(os.path.join(OUT_WEBP, key + '.webp'), 'WEBP', quality=88, method=6)
    return canvas.size


def process_all():
    ok = 0
    for key in ART:
        if os.path.exists(os.path.join(RAW, key + '.png')):
            cut_icon(key)
            ok += 1
    print('processed', ok, '/', len(ART))


def make_sheets():
    keys = list(ART)
    per = 24
    cols = 6
    cell = 128
    for i in range(0, len(keys), per):
        chunk = keys[i:i + per]
        rows = (len(chunk) + cols - 1) // cols
        sheet = Image.new('RGBA', (cols * cell, rows * (cell + 14)), (38, 28, 18, 255))
        from PIL import ImageDraw
        dr = ImageDraw.Draw(sheet)
        for j, k in enumerate(chunk):
            wp = os.path.join(OUT_WEBP, k + '.webp')
            if not os.path.exists(wp):
                continue
            im = Image.open(wp).convert('RGBA').resize((cell - 8, cell - 8))
            x = (j % cols) * cell + 4
            y = (j // cols) * (cell + 14)
            sheet.alpha_composite(im, (x, y + 2))
            dr.text((x + 2, y + cell - 2), k, fill=(255, 225, 160, 255))
        p = os.path.join(SHEETS, 'sheet_%02d.png' % (i // per + 1))
        sheet.convert('RGB').save(p)
        print('sheet', p)


def main():
    args = sys.argv[1:]
    cmd = args[0] if args else 'process'
    if cmd == 'gen':
        grp = args[1] if len(args) > 1 and not args[1].startswith('--') else 'all'
        keys = list(ART) if grp == 'all' else GROUPS[grp]
        force = '--force' in args
        workers = 6
        if '--workers' in args:
            workers = int(args[args.index('--workers') + 1])
        t0 = time.time()
        with ThreadPoolExecutor(max_workers=workers) as ex:
            futs = {ex.submit(gen_one, k, force): k for k in keys}
            for f in as_completed(futs):
                k, st = f.result()
                print(k, st, flush=True)
        print('gen done %.1fs' % (time.time() - t0))
    elif cmd == 'process':
        process_all()
    elif cmd == 'sheet':
        make_sheets()
    else:
        print(__doc__)


if __name__ == '__main__':
    main()
