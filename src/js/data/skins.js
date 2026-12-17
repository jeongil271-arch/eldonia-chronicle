/* 보드 스킨 20종 — 배치 3계열(상하 분리 순환 루프 4 · 상하 분리 S자 2 · 일체형 4) + 테마 스페셜 10
   각 스킨은 색 팔레트 · 타일 모양 · 중앙 문장 · 배경 장면을 함께 바꾼다. */
export const SKIN_GROUPS = [
  { id: 'loop', label: '상하 분리 순환형', desc: '위아래로 나뉜 고리 트랙 · 중앙 진행 게이지' },
  { id: 's', label: '상하 분리 S자형', desc: 'S자로 굽이치는 모험길 트랙' },
  { id: 'solid', label: '일체형', desc: '중앙 무대를 감싸는 한 덩어리 보드' },
  { id: 'theme', label: '테마 스페셜', desc: '1~3부 세계관을 담은 특별 스킨' },
];

export const SKINS = [
  /* ---- 1~4 · 상하 분리 순환형 ---- */
  {
    id: 'classic', no: 1, name: '클래식 파스텔 우드', group: 'loop', price: 0, default: true,
    note: '정식 기본 보드 · 따뜻한 목재와 파스텔 3D 발판',
    board: { base: '#f6e3bd', base2: '#e7c894', frame: '#c8924a', frame2: '#8a5a2a', ink: '#5b3a1c' },
    tiles: { sword: '#ff9d9d', chest: '#ffd383', anvil: '#a9c9e9', heart: '#a8e0a2', luck: '#cbb4f0', start: '#f7b56b', boss: '#ffd35c' },
    shape: 'round', scene: { archetype: 'forest', tint: 'warm', particle: 'leaf' }, medallion: 'crown',
  },
  {
    id: 'walnut', no: 2, name: '월넛 · 골드 루프', group: 'loop', price: 2400,
    note: '진한 월넛 원목 + 금장 프레임 · 파스텔 칸 시인성 극대화',
    board: { base: '#58371d', base2: '#3b2312', frame: '#e8bb5c', frame2: '#8a5a1c', ink: '#ffe6ad' },
    tiles: { sword: '#ffb0a2', chest: '#ffcf7a', anvil: '#b8c9de', heart: '#a9dfb4', luck: '#d4bcf5', start: '#f7c07a', boss: '#ffd35c' },
    shape: 'square', scene: { archetype: 'forest', tint: 'dusk', particle: 'firefly' }, medallion: 'crown',
  },
  {
    id: 'smooth', no: 3, name: '스무스 타원 고리', group: 'loop', price: 3200,
    note: '모서리 없이 부드럽게 이어지는 곡선 타일 트랙',
    board: { base: '#f3eee1', base2: '#ded5c1', frame: '#b7c3a4', frame2: '#6f7d5c', ink: '#4a5540' },
    tiles: { sword: '#f6b4a4', chest: '#f3d99a', anvil: '#b6cbd6', heart: '#bfe0b0', luck: '#d7c9ee', start: '#f3c79a', boss: '#f2d478' },
    shape: 'pill', scene: { archetype: 'forest', tint: 'mist', particle: 'dust' }, medallion: 'leaf',
  },
  {
    id: 'table25', no: 4, name: '2.5D 입체 테이블', group: 'loop', price: 3600,
    note: '아래가 넓고 위가 좁은 원근감 · 두꺼운 타일 그림자',
    board: { base: '#dfe9e4', base2: '#b9ccc6', frame: '#7f9d94', frame2: '#45605a', ink: '#31504a' },
    tiles: { sword: '#ffb3a7', chest: '#f7d79b', anvil: '#a9c3d8', heart: '#a9dfc0', luck: '#c9d3f7', start: '#f6c58f', boss: '#f5d269' },
    shape: 'round', scene: { archetype: 'sky', tint: 'teal', particle: 'dust' }, medallion: 'compass',
  },
  /* ---- 5~6 · 상하 분리 S자형 ---- */
  {
    id: 'stepping', no: 5, name: '개울 징검다리 S트랙', group: 's', price: 4200,
    note: '물길 위 3D 육각 발판을 밟고 보스까지 전진',
    board: { base: '#cfe9ef', base2: '#9fc9d8', frame: '#7fa8b8', frame2: '#3d6472', ink: '#2c4a56' },
    tiles: { sword: '#ffc0b0', chest: '#ffe0a0', anvil: '#b8cdd8', heart: '#aee4c2', luck: '#c7d6f2', start: '#f9d09a', boss: '#ffdd7a' },
    shape: 'hex', scene: { archetype: 'sea', tint: 'aqua', particle: 'bubble' }, medallion: 'wave',
  },
  {
    id: 'treasuremap', no: 6, name: '양피지 보물지도 S트랙', group: 's', price: 4800,
    note: '두루마리 지도 · 나침반 · 점선 경로를 따라가는 모험',
    board: { base: '#f0dfb6', base2: '#d9bf8c', frame: '#a87c43', frame2: '#6d4a1f', ink: '#583a15' },
    tiles: { sword: '#f3b58a', chest: '#f7dc9a', anvil: '#c6c0a0', heart: '#d7c78c', luck: '#dfc78f', start: '#f3c98c', boss: '#ecc25c' },
    shape: 'square', scene: { archetype: 'parchment', tint: 'sepia', particle: 'dust' }, medallion: 'compass',
  },
  /* ---- 7~10 · 일체형 ---- */
  {
    id: 'castle', no: 7, name: '클래식 성곽 일체형', group: 'solid', price: 5200,
    note: '16칸 사각 보드 테두리 중앙 무대에서 바로 전투',
    board: { base: '#dfe2e6', base2: '#b6bcc6', frame: '#8d949f', frame2: '#4f5661', ink: '#333944' },
    tiles: { sword: '#f0a4a4', chest: '#f5d08c', anvil: '#b4c2d4', heart: '#a8cfae', luck: '#c2b6e0', start: '#eab984', boss: '#f2ca62' },
    shape: 'square', scene: { archetype: 'castle', tint: 'stone', particle: 'dust' }, medallion: 'shield',
  },
  {
    id: 'arena', no: 8, name: '2.5D 타원 아레나', group: 'solid', price: 5600,
    note: '비스듬한 입체 돌판 타원 루프 한가운데에서 보스와 대치',
    board: { base: '#e8d6b4', base2: '#c6ad86', frame: '#a8825c', frame2: '#6d4c2c', ink: '#4a3218' },
    tiles: { sword: '#f6b39c', chest: '#f7d795', anvil: '#bcc6cf', heart: '#b0d9ac', luck: '#d3c1ea', start: '#f4c08a', boss: '#f6cd63' },
    shape: 'pill', scene: { archetype: 'colosseum', tint: 'sand', particle: 'dust' }, medallion: 'swords',
  },
  {
    id: 'rune', no: 9, name: '빛의 마법진 서클', group: 'solid', price: 6200,
    note: '둥근 고대 마법진 고리 위 16칸 · 중앙에서 스킬이 터지는 룬 서클',
    board: { base: '#20315e', base2: '#101a36', frame: '#7ad7ff', frame2: '#2b6d9e', ink: '#dff4ff' },
    tiles: { sword: '#7fb0ff', chest: '#ffd98a', anvil: '#8fd0e8', heart: '#8ef2c0', luck: '#c3a6ff', start: '#8ee0ff', boss: '#ffe27a' },
    shape: 'round', scene: { archetype: 'rune', tint: 'arcane', particle: 'spark' }, medallion: 'runecircle',
  },
  {
    id: 'obsidian', no: 10, name: '다크 옵시디언 석판', group: 'solid', price: 6800,
    note: '짙은 흑요석 석판에 속성별 네온 룬이 빛나는 마계 감성',
    board: { base: '#1b1726', base2: '#0c0a14', frame: '#a678ff', frame2: '#4b2a86', ink: '#e6d8ff' },
    tiles: { sword: '#ff6f9a', chest: '#ffc25c', anvil: '#7fd8ff', heart: '#6ff2b0', luck: '#b48cff', start: '#ff9ad5', boss: '#ffe066' },
    shape: 'square', scene: { archetype: 'void', tint: 'abyss', particle: 'ember' }, medallion: 'skull',
  },
  /* ---- 11~20 · 테마 스페셜 ---- */
  {
    id: 'icecrystal', no: 11, name: '빙결 수정', group: 'theme', price: 7200,
    note: '서리 결정 발판 · 눈보라 배경의 빙결 구역 스킨',
    board: { base: '#e6f6ff', base2: '#b9dcf2', frame: '#8fc9ec', frame2: '#3f7fae', ink: '#2e5f84' },
    tiles: { sword: '#ffb8c6', chest: '#ffe1a6', anvil: '#a8d4ec', heart: '#b8f0e0', luck: '#c8dcff', start: '#a6e4ff', boss: '#ffe9a0' },
    shape: 'hex', scene: { archetype: 'ice', tint: 'frost', particle: 'snow' }, medallion: 'crystal',
  },
  {
    id: 'lava', no: 12, name: '용암 화염', group: 'theme', price: 7200,
    note: '검붉은 용암 발판 · 불티가 흩날리는 화염 구역 스킨',
    board: { base: '#3a1a14', base2: '#200c08', frame: '#ff8a3d', frame2: '#8c2a0c', ink: '#ffe0c2' },
    tiles: { sword: '#ff9a6a', chest: '#ffcc6a', anvil: '#b8a89a', heart: '#ffb0a0', luck: '#e8a86a', start: '#ff9a4d', boss: '#ffd15c' },
    shape: 'square', scene: { archetype: 'lava', tint: 'ember', particle: 'ember' }, medallion: 'flame',
  },
  {
    id: 'desert', no: 13, name: '사막 피라미드', group: 'theme', price: 7200,
    note: '모래빛 석판 · 청록 장식의 고대 유적 스킨',
    board: { base: '#f0dfae', base2: '#d9bf83', frame: '#c99a4e', frame2: '#8a6320', ink: '#5c4114' },
    tiles: { sword: '#e8b48a', chest: '#f5d98c', anvil: '#c2c0a4', heart: '#bfd6a0', luck: '#a9d8cc', start: '#f0c070', boss: '#f5cf5c' },
    shape: 'square', scene: { archetype: 'desert', tint: 'sun', particle: 'sand' }, medallion: 'ankh',
  },
  {
    id: 'abyss', no: 14, name: '마계 심연', group: 'theme', price: 7800,
    note: '보랏빛 심연 · 마계 군주의 룬이 새겨진 석판',
    board: { base: '#2a1a34', base2: '#140b1c', frame: '#c86bff', frame2: '#5f2680', ink: '#f0dcff' },
    tiles: { sword: '#ff7f9f', chest: '#ffc46a', anvil: '#9f9fdc', heart: '#c48ce0', luck: '#b98cff', start: '#e08cff', boss: '#ffd75e' },
    shape: 'square', scene: { archetype: 'void', tint: 'demon', particle: 'ember' }, medallion: 'eye',
  },
  {
    id: 'heaven', no: 15, name: '신계 대리석', group: 'theme', price: 7800,
    note: '빛나는 대리석 · 구름 위 신전의 신성한 보드',
    board: { base: '#f7f4ea', base2: '#e2dbc9', frame: '#e8c96a', frame2: '#a8852c', ink: '#5a4a20' },
    tiles: { sword: '#e8c0a0', chest: '#f7e0a8', anvil: '#cfd8e2', heart: '#c8e8c0', luck: '#dcd0f0', start: '#f5dfa0', boss: '#ffe27a' },
    shape: 'pill', scene: { archetype: 'heaven', tint: 'holy', particle: 'feather' }, medallion: 'sun',
  },
  {
    id: 'galaxy', no: 16, name: '성운 은하수', group: 'theme', price: 8400,
    note: '별가루가 흐르는 성운 · 성운 창세룡의 무대',
    board: { base: '#1b1b3c', base2: '#0a0a1c', frame: '#9fc4ff', frame2: '#3f4f9e', ink: '#e4ecff' },
    tiles: { sword: '#ff9ad0', chest: '#ffe08a', anvil: '#9fd8ff', heart: '#9ff0d8', luck: '#b8a8ff', start: '#8fdcff', boss: '#ffe98a' },
    shape: 'round', scene: { archetype: 'galaxy', tint: 'nebula', particle: 'star' }, medallion: 'moon',
  },
  {
    id: 'library', no: 17, name: '마법도서관', group: 'theme', price: 8400,
    note: '오래된 책장과 마법서 · 지식의 대륙 보드',
    board: { base: '#e5d7b4', base2: '#c9b489', frame: '#8f6a3c', frame2: '#54381a', ink: '#4a3217' },
    tiles: { sword: '#e0b090', chest: '#f0d494', anvil: '#b0bcc0', heart: '#b8d4a4', luck: '#c8bce4', start: '#e8c58c', boss: '#e8c96a' },
    shape: 'square', scene: { archetype: 'library', tint: 'candle', particle: 'dust' }, medallion: 'book',
  },
  {
    id: 'sakura', no: 18, name: '벚꽃 정원', group: 'theme', price: 8400,
    note: '흩날리는 벚꽃잎 · 봄 정원의 부드러운 보드',
    board: { base: '#fdf0f2', base2: '#efd6dd', frame: '#e8a8b8', frame2: '#b06a7a', ink: '#7a4652' },
    tiles: { sword: '#f7b0b0', chest: '#f7dca8', anvil: '#c8d4e0', heart: '#c0e8c8', luck: '#e8c4e0', start: '#f7c4c4', boss: '#f5d48a' },
    shape: 'round', scene: { archetype: 'sakura', tint: 'blossom', particle: 'petal' }, medallion: 'flower',
  },
  {
    id: 'neon', no: 19, name: '네온 아케이드', group: 'theme', price: 9000,
    note: '네온 그리드 · 아케이드 감성의 반짝이는 보드',
    board: { base: '#141428', base2: '#08080f', frame: '#ff5fd2', frame2: '#7a1f7a', ink: '#d9f6ff' },
    tiles: { sword: '#ff5fa8', chest: '#ffe35f', anvil: '#5fd8ff', heart: '#5fffc0', luck: '#b68cff', start: '#5fd8ff', boss: '#ffe35f' },
    shape: 'square', scene: { archetype: 'neon', tint: 'arcade', particle: 'spark' }, medallion: 'joystick',
  },
  {
    id: 'royal', no: 20, name: '황금 왕실', group: 'theme', price: 9600,
    note: '금장 왕관 · 대리석 홀의 최고급 보드',
    board: { base: '#f5e9c8', base2: '#dcc48c', frame: '#f0c352', frame2: '#a8761c', ink: '#5b3f10' },
    tiles: { sword: '#f0b8a0', chest: '#f7dc94', anvil: '#c8d4dc', heart: '#c8e0b0', luck: '#e0c8f0', start: '#f7d78c', boss: '#ffe07a' },
    shape: 'square', scene: { archetype: 'royal', tint: 'gold', particle: 'spark' }, medallion: 'crown',
  },
];

export const SKIN_BY_ID = Object.fromEntries(SKINS.map((s) => [s.id, s]));
export const DEFAULT_SKIN = 'classic';
export const skinGroupOf = (id) => (SKIN_BY_ID[id] || SKIN_BY_ID[DEFAULT_SKIN]).group;
export const skinLayout = (id) => (skinGroupOf(id) === 's' ? 's' : skinGroupOf(id) === 'solid' ? 'solid' : 'loop');
