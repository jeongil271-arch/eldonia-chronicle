/* 배경·몬스터·아이콘 고화질 일러스트 에셋 매핑
   - 배경: assets/art/bg_*.webp (9:16 풀스크린 일러스트 5종)
   - 구역 카드: card_*.png
   - 몬스터/보스: 투명 PNG 컷아웃
   - 아이콘: 금테 원형 메달 8종 */

const A = 'assets/art/';

export const BG_ART = {
  forest: `${A}bg_forest.webp`,
  earth: `${A}bg_earth.webp`,
  wind: `${A}bg_wind.webp`,
  ice: `${A}bg_ice.webp`,
  fire: `${A}bg_fire.webp`,
};

/* 스킨·구역 장면 계열 → 배경 일러스트 */
export const ARCHETYPE_BG = {
  forest: 'forest', canyon: 'earth', sky: 'wind', ice: 'ice', fire: 'fire',
  sea: 'wind', parchment: 'earth', castle: 'earth', colosseum: 'earth',
  rune: 'wind', void: 'fire', lava: 'fire', desert: 'earth', heaven: 'wind', galaxy: 'ice',
  library: 'earth', sakura: 'forest', neon: 'fire', royal: 'forest',
};

/* 계열별 색 보정(같은 원화를 다른 분위기로) */
export const ARCHETYPE_TINT = {
  forest: 'saturate(1.02)',
  canyon: 'sepia(.18) saturate(1.12) hue-rotate(-8deg)',
  sky: 'saturate(1.05)',
  ice: 'saturate(.96)',
  fire: 'saturate(1.1)',
  sea: 'hue-rotate(-12deg) saturate(1.15) brightness(.94)',
  parchment: 'sepia(.55) saturate(.75) brightness(1.06)',
  castle: 'grayscale(.55) brightness(.82)',
  colosseum: 'sepia(.35) saturate(.8) brightness(.92)',
  rune: 'hue-rotate(65deg) saturate(1.25) brightness(.78)',
  void: 'hue-rotate(-40deg) saturate(.7) brightness(.55)',
  lava: 'hue-rotate(-8deg) saturate(1.3) brightness(.72) contrast(1.05)',
  desert: 'sepia(.4) saturate(.9) brightness(1.08)',
  heaven: 'brightness(1.15) saturate(.8)',
  galaxy: 'hue-rotate(200deg) saturate(1.2) brightness(.6)',
  library: 'sepia(.5) brightness(.7)',
  sakura: 'hue-rotate(-25deg) saturate(.85) brightness(1.08)',
  neon: 'hue-rotate(240deg) saturate(1.3) brightness(.65)',
  royal: 'sepia(.3) saturate(1.15) brightness(.92)',
};

/* 구역 카드 일러스트 — 카드 5종 */
export const ZONE_CARD = {
  intro: `${A}card_intro.webp`,
  earth: `${A}card_earth.webp`,
  wind: `${A}card_wind.webp`,
  ice: `${A}card_ice.webp`,
  fire: `${A}card_fire.webp`,
};

/* 몬스터 스프라이트 id → 일러스트 PNG */
export const MONSTER_ART = {
  'm-slime': `${A}mob_slime.webp`,
  'm-mushroom': `${A}mob_mushroom.webp`,
  'm-wolf': `${A}mob_wolf.webp`,
  'm-goblin': `${A}mob_goblin.webp`,
  'm-orc': `${A}mob_goblin.webp`,
  'm-golem': `${A}boss_earth.webp`,
  'm-bat': `${A}mob_mushroom.webp`,
  'm-lizard': `${A}boss_fire.webp`,
  'm-skel': `${A}boss_ice.webp`,
  'm-wisp': `${A}boss_wind.webp`,
  'm-stareye': `${A}boss_wind.webp`,
  'm-imp': `${A}boss_fire.webp`,
  'm-obknight': `${A}boss_ice.webp`,
  'm-lavaslime': `${A}boss_fire.webp`,
  'm-emberbat': `${A}mob_mushroom.webp`,
  'm-firedragon': `${A}boss_fire.webp`,
  'm-treeking': `${A}boss_treeking.webp`,
  'm-mage': `${A}boss_wind.webp`,
  'm-devourer': `${A}boss_wind.webp`,
  'm-boneking': `${A}boss_ice.webp`,
  /* 2·3부 마계·신계 */
  'm-balrogMinion': `${A}mob_slime.webp`,
  'm-balrog': `${A}boss_fire.webp`,
  'm-countGuard': `${A}boss_wind.webp`,
  'm-count': `${A}boss_wind.webp`,
  'm-dukeGuard': `${A}boss_ice.webp`,
  'm-duke': `${A}boss_ice.webp`,
  'm-demonking': `${A}boss_fire.webp`,
  'm-judgeGuard': `${A}boss_wind.webp`,
  'm-judge': `${A}boss_wind.webp`,
  'm-timekeeper': `${A}boss_ice.webp`,
  'm-archangelGuard': `${A}boss_earth.webp`,
  'm-archangel': `${A}boss_earth.webp`,
  'm-god': `${A}boss_wind.webp`,
};

export const monArt = (v) => MONSTER_ART[v] || `${A}mob_slime.webp`;

/* 원형 메달 아이콘 */
export const MEDAL = {
  sword: `${A}icon_sword.webp`,
  chest: `${A}icon_chest.webp`,
  anvil: `${A}icon_anvil.webp`,
  heart: `${A}icon_heart.webp`,
  clover: `${A}icon_clover.webp`,
  crown: `${A}icon_crown.webp`,
  dice: `${A}icon_dice.webp`,
  feather: `${A}icon_feather.webp`,
};

/* 보드 칸 → 3D 오브젝트 아이콘(메달에서 추출) */
export const TILE_ART = {
  start: `${A}tile_crown.webp`,
  battle: `${A}tile_sword.webp`,
  treasure: `${A}tile_chest.webp`,
  forge: `${A}tile_anvil.webp`,
  heal: `${A}tile_heart.webp`,
  luck: `${A}tile_clover.webp`,
  tailwind: `${A}tile_clover.webp`,
  boss: `${A}tile_crown.webp`,
};
export const TILE_MEDAL = {
  start: 'crown', battle: 'sword', treasure: 'chest', forge: 'anvil',
  heal: 'heart', luck: 'clover', tailwind: 'clover', boss: 'crown',
};
export const ART_DICE = `${A}tile_dice.webp`;
export const ART_SWORD = `${A}tile_sword.webp`;

/* 소모품 → 메달 */
export const ITEM_MEDAL = {
  potion: 'heart', dice_pick: 'dice', fury: 'sword', feather: 'feather', purify: 'clover',
};

export const WOOD_TEX = `${A}tex_wood.webp`;

const PARTICLE_CLASS = {
  snow: 'p-snow', ember: 'p-ember', petal: 'p-petal', leaf: 'p-leaf',
  star: 'p-star', spark: 'p-spark', bubble: 'p-bubble', feather: 'p-feather',
  sand: 'p-sand', dust: 'p-dust', firefly: 'p-firefly',
};

/* 배경 일러스트 + 색보정 + 입자 레이어 */
export function sceneMarkup(archetype, particle = 'dust') {
  const key = ARCHETYPE_BG[archetype] || 'forest';
  const src = BG_ART[key];
  const tint = ARCHETYPE_TINT[archetype] || 'none';
  const dots = Array.from({ length: 12 }, (_, i) => {
    const left = (i * 37 + 11) % 100;
    const top = (i * 53 + 9) % 100;
    const delay = (i % 7) * 0.9;
    const dur = 7 + (i % 5) * 2;
    return `<i class="p" style="left:${left}%;top:${top}%;animation-delay:${delay}s;animation-duration:${dur}s"></i>`;
  }).join('');
  return `<img class="bg-art" src="${src}" alt="" draggable="false" style="filter:${tint}">
    <div class="scene-particles ${PARTICLE_CLASS[particle] || 'p-dust'}">${dots}</div>`;
}

/* =========================================================
   시안 절단 UI 에셋 (assets/ui · 시안 PNG에서 직접 분리/정제)
   ========================================================= */
export const UIA = 'assets/ui/';

export const LOBBY_UI = {
  bg: `${UIA}bg_lobby.webp`,              /* v6: 시안 배경에서 좌우 화살표를 제거한 배경 */
  pillGold: `${UIA}pill_gold.webp`,
  pillStar: `${UIA}pill_star.webp`,
  /* v9: 알약·이름표를 깨끗한 CSS 박스로 새로 그리며 쓰는 선명한 아이콘 (기존 절단 에셋에서 아이콘만 오림) */
  icoGold: `${UIA}hud_ico_gold.webp`,
  icoStar: `${UIA}hud_ico_star.webp`,
  npPaw: `${UIA}np_ico_paw.webp`,
  npSword: `${UIA}np_ico_sword.webp`,
  npShield: `${UIA}np_ico_shield.webp`,
  gear: `${UIA}btn_gear.webp`,
  profile: `${UIA}profile_card_v6.webp`,  /* v6: 모서리 정리본 */
  attend: `${UIA}quick_attend.webp`,
  event: `${UIA}quick_event.webp`,
  mail: `${UIA}quick_mail.webp`,
  room: `${UIA}quick_room.webp`,          /* v6: 확정 시안의 동그란 마이룸 아이콘 */
  nameplate: `${UIA}nameplate_v6.webp`,   /* v6: 플레이트만 오려 정중앙 정렬 가능하게 */
  cta: `${UIA}cta_main.webp`,
  /* v6: 5칸 입체 크림/우드 탭바 아이콘 (확정 시안에서 추출) */
  navIcons: {
    lobby: `${UIA}nav_ico_lobby.webp`,
    equip: `${UIA}nav_ico_equip.webp`,
    expedition: `${UIA}nav_ico_expedition.webp`,
    arena: `${UIA}nav_ico_arena.webp`,
    codex: `${UIA}nav_ico_codex.webp`,
  },
  cardFire: `${A}card_fire.webp`,
};

/* 프로필 아바타용 얼굴 클로즈업 크롭 (assets/chars/face_<id>.webp · tools/make_v6_assets.py) */
export const charFace = (id) => (id === 'theomecha' || id === 'noctheron') ? `assets/chars/face_${id}.svg` : `assets/chars/face_${id || 'dumplingcat'}.webp`;

/* 대치 구도용 시선 방향 — 왼쪽 아군은 오른쪽을, 오른쪽 적은 왼쪽을 바라본다.
   기본 그림의 시선이 반대인 것만 좌우 반전(scaleX(-1))한다. */
export const HERO_FACING_FLIP = new Set(['cactusdino', 'dumplingcat', 'goldenphoenix']);
export const MON_FACING_FLIP = new Set(['m-mushroom', 'm-bat', 'm-emberbat']);
export const heroFacingClass = (charId) => (HERO_FACING_FLIP.has(charId) ? ' face-right' : '');
export const monFacingClass = (artId) => (MON_FACING_FLIP.has(artId) ? ' face-left' : '');

export const BOARD_UI = {
  bg: `${UIA}bg_board.webp`,
  ribbon: `${UIA}ribbon.webp`,
  pillCoin: `${UIA}pill_coin_b.webp`,
  pillDice: `${UIA}pill_dice_b.webp`,
  plate: `${UIA}board_plate.webp`,
  medals: [1, 2, 3, 4, 5].map((i) => `${UIA}item_medal_${i}.webp`),
  diceRoll: `${UIA}btn_dice_roll.webp`,
  exit: `${UIA}btn_exit_b.webp`,
  bag: `${UIA}btn_bag_b.webp`,
};

/* 20종 보드 스킨별 시안 보드판 (726×490 · 1번은 원본 시안 절단판, 2~20번은 같은 구조로 만든 테마판) */
export const SKIN_PLATE = {
  classic: `${UIA}board_plate.webp`,
  walnut: `${UIA}skin_plate_walnut.webp`,
  smooth: `${UIA}skin_plate_smooth.webp`,
  table25: `${UIA}skin_plate_table25.webp`,
  stepping: `${UIA}skin_plate_stepping.webp`,
  treasuremap: `${UIA}skin_plate_treasuremap.webp`,
  castle: `${UIA}skin_plate_castle.webp`,
  arena: `${UIA}skin_plate_arena.webp`,
  rune: `${UIA}skin_plate_rune.webp`,
  obsidian: `${UIA}skin_plate_obsidian.webp`,
  icecrystal: `${UIA}skin_plate_icecrystal.webp`,
  lava: `${UIA}skin_plate_lava.webp`,
  desert: `${UIA}skin_plate_desert.webp`,
  abyss: `${UIA}skin_plate_abyss.webp`,
  heaven: `${UIA}skin_plate_heaven.webp`,
  galaxy: `${UIA}skin_plate_galaxy.webp`,
  library: `${UIA}skin_plate_library.webp`,
  sakura: `${UIA}skin_plate_sakura.webp`,
  neon: `${UIA}skin_plate_neon.webp`,
  royal: `${UIA}skin_plate_royal.webp`,
};
export const plateFor = (id) => SKIN_PLATE[id] || SKIN_PLATE.classic;

/* 20종 스킨 배경 — 전부 시안 클린 배경(bg_board)의 구도·화풍을 그대로 이어받은
   테마 일러스트(756×1344). 어떤 스킨을 골라도 "예전 배경"이 섞이지 않는다. */
export const SKIN_BG = {
  classic: `${UIA}bg_board.webp`,
  walnut: `${UIA}bg_theme_walnut.webp`,
  smooth: `${UIA}bg_theme_smooth.webp`,
  table25: `${UIA}bg_theme_table25.webp`,
  stepping: `${UIA}bg_theme_stepping.webp`,
  treasuremap: `${UIA}bg_theme_treasuremap.webp`,
  castle: `${UIA}bg_theme_castle.webp`,
  arena: `${UIA}bg_theme_arena.webp`,
  rune: `${UIA}bg_theme_rune.webp`,
  obsidian: `${UIA}bg_theme_obsidian.webp`,
  icecrystal: `${UIA}bg_theme_icecrystal.webp`,
  lava: `${UIA}bg_theme_lava.webp`,
  desert: `${UIA}bg_theme_desert.webp`,
  abyss: `${UIA}bg_theme_abyss.webp`,
  heaven: `${UIA}bg_theme_heaven.webp`,
  galaxy: `${UIA}bg_theme_galaxy.webp`,
  library: `${UIA}bg_theme_library.webp`,
  sakura: `${UIA}bg_theme_sakura.webp`,
  neon: `${UIA}bg_theme_neon.webp`,
  royal: `${UIA}bg_theme_royal.webp`,
};
export const skinBg = (id) => SKIN_BG[id] || SKIN_BG.classic;

/* 상단 HUD 부품 (시안에서 다시 딴 코인·주사위) */
export const HUD_ICON = {
  coin: `${UIA}hud_coin.webp`,
  dice: `${UIA}hud_dice.webp`,
};

/* 입자 레이어 (배경 장면별) */
export const PARTICLE_OF = {
  snow: 'p-snow', ember: 'p-ember', petal: 'p-petal', leaf: 'p-leaf',
  star: 'p-star', spark: 'p-spark', bubble: 'p-bubble', feather: 'p-feather',
  sand: 'p-sand', dust: 'p-dust', firefly: 'p-firefly',
};
export function particleLayer(particle = 'dust') {
  const dots = Array.from({ length: 12 }, (_, i) => {
    const left = (i * 37 + 11) % 100;
    const top = (i * 53 + 9) % 100;
    return `<i class="p" style="left:${left}%;top:${top}%;animation-delay:${(i % 7) * 0.9}s;animation-duration:${7 + (i % 5) * 2}s"></i>`;
  }).join('');
  return `<div class="scene-particles ${PARTICLE_OF[particle] || 'p-dust'}">${dots}</div>`;
}

export const EXP_UI = {
  banner: `${UIA}exp_banner.webp`,
  icoCoin: `${UIA}exp_ico_coin.webp`,
  icoDice: `${UIA}exp_ico_dice.webp`,
  icoChest: `${UIA}exp_ico_chest.webp`,
  chest: `${UIA}exp_chest.webp`,
  returnBtn: `${UIA}exp_return.webp`,
  expbar: `${UIA}exp_expbar.webp`,
  medals: [1, 2, 3, 4].map((i) => `${UIA}exp_medal_${i}.webp`),
};

export const EQ_UI = {
  tabs: `${UIA}eq_tabs.webp`,
  slots: { weapon: `${UIA}eq_slot_weapon.webp`, armor: `${UIA}eq_slot_armor.webp`, acc: `${UIA}eq_slot_acc.webp` },
  panelHead: `${UIA}eq_panel_head.webp`,
  btnDraw: `${UIA}eq_btn_draw.webp`,
  btnUpgrade: `${UIA}eq_btn_upgrade.webp`,
};

/* 스킬 12종 → 시안 스킬 메달 */
export const SKILL_ART = {
  slash: `${UIA}sk_slash.webp`,
  pierce: `${UIA}sk_pierce.webp`,
  firebolt: `${UIA}sk_firebolt.webp`,
  icelance: `${UIA}sk_icelance.webp`,
  chain: `${UIA}sk_chain.webp`,
  meteor: `${UIA}sk_meteor.webp`,
  heal: `${UIA}sk_heal.webp`,
  shield: `${UIA}sk_shield.webp`,
  haste: `${UIA}sk_haste.webp`,
  purify: `${UIA}sk_purify.webp`,
  supernova: `${UIA}sk_supernova.webp`,
  genesis: `${UIA}sk_genesis.webp`,
};

/* 소모품 5종 → 보드 메달(시안 하단 5개) */
export const ITEM_MEDAL_ART = {
  purify: `${UIA}item_medal_1.webp`,
  potion: `${UIA}item_medal_2.webp`,
  fury: `${UIA}item_medal_3.webp`,
  dice_pick: `${UIA}item_medal_4.webp`,
  feather: `${UIA}item_medal_5.webp`,
};

/* 소모품 5종 → 가방용 사각 아이콘 */
export const ITEM_ICON_ART = {
  potion: `${UIA}it_potion.webp`,
  dice_pick: `${UIA}it_dice_pick.webp`,
  fury: `${UIA}it_fury.webp`,
  feather: `${UIA}it_feather.webp`,
  purify: `${UIA}it_purify.webp`,
};

/* 장비 (슬롯×등급) 12종 카드 셀 + 내부 아트 */
export const gearCellArt = (slot, rarity) => `${UIA}gear_${slot}_${rarity}.webp`;
export const gearItemArt = (slot, rarity) => `${UIA}gart_${slot}_${rarity}.webp`;

/* 시안 기본 보드(1번 스킨) — 굽지 않은 절단 보드판 위 칸 배치
   보드판에 그려진 아이콘(검=전투·상자=보물·모루=대장간·하트=회복)과 1:1로 맞는 게임플레이 타입 배열 */
export const BAKED_TILES = ['start', 'treasure', 'forge', 'heal', 'treasure', 'battle', 'forge', 'heal', 'treasure', 'forge', 'battle', 'heal', 'treasure', 'heal', 'battle', 'boss'];
/* 보드판 에셋(726x490) 기준 칸 중심 (%) — 1~5 위, 6~8 오른쪽, 9~13 아래, 14~16 왼쪽 */
export const BAKED_CENTERS = [
  [20.0, 20.5], [34.3, 20.5], [49.0, 19.3], [63.6, 19.2], [79.0, 20.0],
  [85.6, 32.3], [86.3, 50.8], [86.7, 68.0],
  [85.5, 87.5], [71.5, 82.7], [56.4, 83.6], [41.5, 82.7], [25.7, 83.6],
  [12.7, 78.6], [11.7, 59.4], [12.4, 39.6],
];
/* 중앙 문장(왕관 원판) 덮개 — 보드판 에셋 기준 (%) */
export const BAKED_MEDALLION = { left: 37.8, top: 38.5, width: 22.8, height: 32.5 };
