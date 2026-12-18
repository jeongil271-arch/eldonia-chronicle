#!/usr/bin/env python3
"""시안 클린 배경(bg_board.webp)을 기준으로 20종 스킨용 테마 배경을 생성한다.

사용: python3 tools/gen_bg_themes.py <theme_id> [<theme_id> ...]
  - art-source/bg_theme_<id>.png 가 없을 때만 생성 (이어서 실행 가능)
  - 3개씩 병렬로 `images --edit` 호출
"""
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, 'assets/ui/bg_board.webp')
OUT_DIR = os.path.join(ROOT, 'art-source')

COMMON = ("Repaint this exact scene as {theme_name}: keep the identical composition, camera angle and "
          "layout — a winding stone path running from the bottom center up to a sunlit gap between two big "
          "tree trunks in the distance, banks and rocks at both sides, same soft painterly 3D cartoon "
          "mobile-game art style, same bright light coming from the top gap. Change only the environment "
          "theme: {theme}. No characters, no text, no UI, no creatures, no watermark.")

THEMES = {
    'walnut': ('a warm walnut dusk forest',
               'deep amber dusk light, golden fireflies, rich warm brown shadows, honey-toned leaves, '
               'the path lit by low golden sun'),
    'smooth': ('a soft misty morning forest',
               'silvery pale fog between the trunks, pastel desaturated greens and cream stone, gentle '
               'diffused light, calm and airy'),
    'table25': ('a bright sky shrine above the clouds',
                'turquoise and teal light, pale blue mist and soft clouds instead of grass at the sides, '
                'the path floating on a stone walkway, cool airy glow'),
    'stepping': ('a sparkling shallow creek with stepping stones',
                 'the path becomes flat pale river stones crossing turquoise water, water reflections and '
                 'light ripples, aquatic plants and lotus leaves at the sides, watery aqua light'),
    'treasuremap': ('an aged parchment adventure map scene',
                    'sepia ochre tones, dusty warm light, old paper texture on the ground and faded '
                    'ink-like outlines, treasure-map feel'),
    'castle': ('a weathered castle courtyard',
               'grey stone-slab path, mossy stone walls and hanging banners at the sides, cool overcast '
               'light, iron and stone details'),
    'arena': ('a sunbaked colosseum arena',
              'sandy arena ground, bronze ornaments, low stone arena walls behind the trees, warm dusty '
              'sunlight, gladiator arena mood'),
    'rune': ('a blue arcane rune glade at night',
             'deep navy night, glowing cyan rune circles on the ground and blue magic light on the trunks, '
             'arcane sparkles, moonlit blue rim light'),
    'obsidian': ('a dark obsidian plate hall',
                 'black glass ground with violet rune glow, near-dark purple ambient, floating ember '
                 'sparks, sinister purple light'),
    'icecrystal': ('a frozen ice-crystal clearing',
                   'frost-covered ground, pale blue ice crystals, snow on the branches and rocks, cold '
                   'blue-white rim light, gentle snowfall sparkles'),
    'lava': ('a volcanic lava field',
             'dark basalt ground, glowing orange lava cracks and rivers at the sides, ember sparks, hot '
             'red-orange rim light, ash in the air'),
    'desert': ('ancient desert ruins',
               'golden sand dunes and sun-bleached stone slabs, turquoise ornament accents, bright hot '
               'sunlight, dry dusty air'),
    'abyss': ('a demonic abyss',
              'deep violet-black gloom, purple crystal growths, magenta glow, floating dark motes, '
              'sinister demonic atmosphere'),
    'heaven': ('a holy heaven above the clouds',
               'white marble path, golden light rays, soft clouds instead of grass, sacred serene glow, '
               'feathers drifting'),
    'galaxy': ('a cosmic nebula',
               'starry night sky, the path becomes a floating crystal walkway over nebula clouds, '
               'purple-blue cosmic glow, star particles, dreamy space light'),
    'library': ('an enchanted old library',
                'warm candlelight, tall bookshelves and stacked books at the sides, dusty golden light, '
                'cosy magical study mood'),
    'sakura': ('a cherry blossom garden',
               'pale pink blossom trees, petals falling, soft pastel dawn light, fallen petals on the '
               'stone path, gentle pink glow'),
    'neon': ('a neon arcade night street',
             'dark purple-black ground with glowing pink and cyan grid lines, neon sign glow, synthwave '
             'rim lighting, electric reflections'),
    'royal': ('a royal golden hall',
              'cream marble path with gold ornament, warm golden light, velvet banners and palace '
              'columns at the sides, luxurious royal mood'),
}


def one(tid):
    name, desc = THEMES[tid]
    out = os.path.join(OUT_DIR, f'bg_theme_{tid}.png')
    if os.path.exists(out):
        print('skip', tid)
        return
    prompt = COMMON.format(theme_name=name, theme=desc)
    r = subprocess.run(['images', prompt, '--edit', BASE, '--out', out],
                       capture_output=True, text=True)
    print(tid, 'ok' if r.returncode == 0 else 'FAIL', r.stdout.strip()[-160:], r.stderr.strip()[-200:])


if __name__ == '__main__':
    ids = sys.argv[1:] or list(THEMES)
    with ThreadPoolExecutor(max_workers=3) as ex:
        list(ex.map(one, ids))
