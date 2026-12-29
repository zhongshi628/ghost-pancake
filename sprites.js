// ============================================================================
// 鬼门关煎饼摊 · 16-Bit Cozy Pixel Sprite Engine (Stardew Night Market Palette)
// Strict uniform pixel grid, zero emojis, zero blurry vectors.
// Palette anchored to Sheet 05:
//   Wheat Gold #E8AD32 | Meadow Green #4D8E34 | Barn Red #9E3E22 | Harbor Blue #2A4E85
// ============================================================================

export const PAL = {
  // Core 4-color Stardew Night Market anchors
  wheatGold:   '#E8AD32',
  wheatLight:  '#FFD86B',
  wheatCream:  '#FFF3C4',
  wheatDark:   '#B8741B',

  meadow:      '#4D8E34',
  meadowLight: '#7CC04B',
  meadowDark:  '#2D5E1E',

  barnRed:     '#9E3E22',
  barnLight:   '#C85A34',
  barnBright:  '#E04F33',
  barnDark:    '#682414',

  harbor:      '#2A4E85',
  harborMid:   '#1D3761',
  harborDeep:  '#12223E',
  harborLight: '#4C79B8',

  // Cozy wood & parchment UI (Stardew signature inventory material)
  ink:         '#24130C',
  woodDark:    '#572614',
  woodMid:     '#8A4322',
  woodLit:     '#B86A36',
  woodHi:      '#D99B58',
  parchment:   '#F4DFB0',
  parchMid:    '#E4C58A',
  parchShadow: '#C79F62',
  parchDeep:   '#A87D45',

  // Griddle cast iron & ghostly teal accent
  ironDark:    '#221E24',
  ironMid:     '#35303A',
  ironLit:     '#4E4754',
  ember:       '#E86A2C',
  teal:        '#38B8A6',
  tealLight:   '#7EE8D8',
  tealDark:    '#1D6E6B',

  // Character tones
  ghostPale:   '#E6EEF2',
  ghostShade:  '#B9CBD6',
  skinWarm:    '#F2C59B',
  skinShade:   '#CC9368',
  hairDark:    '#2B222A',
  white:       '#FFFDF5',
  crimson:     '#D63230',
  coffee:      '#4E2B18',
};

// Shared character-to-color map for ASCII pixel matrices
const C = {
  '.': null,
  'K': PAL.ink,
  'W': PAL.white,
  'G': PAL.wheatGold,
  'Y': PAL.wheatLight,
  'C': PAL.wheatCream,
  'O': PAL.wheatDark,
  'M': PAL.meadow,
  'L': PAL.meadowLight,
  'D': PAL.meadowDark,
  'R': PAL.barnRed,
  'r': PAL.barnLight,
  'X': PAL.barnBright,
  'd': PAL.barnDark,
  'B': PAL.harbor,
  'b': PAL.harborMid,
  'n': PAL.harborDeep,
  'H': PAL.harborLight,
  'P': PAL.parchment,
  'p': PAL.parchMid,
  's': PAL.parchShadow,
  'a': PAL.parchDeep,
  'T': PAL.teal,
  't': PAL.tealLight,
  'u': PAL.tealDark,
  'I': PAL.ironMid,
  'i': PAL.ironDark,
  'E': PAL.ironLit,
  'S': PAL.ghostPale,
  'z': PAL.ghostShade,
  'f': PAL.skinWarm,
  'h': PAL.hairDark,
  'k': PAL.coffee,
  'w': PAL.woodLit,
  'm': PAL.woodMid,
  'v': PAL.woodDark,
  'q': PAL.crimson,
};

function bake(rows, extra = {}) {
  const h = rows.length;
  const w = rows[0].length;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      const col = extra[ch] !== undefined ? extra[ch] : C[ch];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return cv;
}

// ----------------------------------------------------------------------------
// 8 Hand-Pixelated 18x18 Food Sprites (Pancake Chain p1-p4 & Soup Chain s1-s4)
// ----------------------------------------------------------------------------
export const FOOD_SPRITES = {};
export const UI_SPRITES = {};
export const GHOST_SPRITES = {};

export function initSprites() {
  // === PANCAKE CHAIN ===
  // Lv.1 素面皮 (Warm round batter crepe on griddle)
  FOOD_SPRITES.p1 = bake([
    '..................',
    '......KKKKKK......',
    '....KKPPPPPPKK....',
    '...KPPCCCCPPPPK...',
    '..KPPCCPPPPPPpPK..',
    '..KPCPPPpPPPPPpK..',
    '.KPPPPPpPPPPpPPpK.',
    '.KPPPPPPPPPPPPppK.',
    '.KPPpPPPPPPpPPppK.',
    '.KPPPPPPPPPPPPppK.',
    '.KpPPPPpPPPPPPppK.',
    '..KpPPPPPPPPpppK..',
    '..KppPPPPPPppppK..',
    '...KpppPPpppppK...',
    '....KKppppppKK....',
    '......KKKKKK......',
    '..................',
    '..................',
  ]);

  // Lv.2 加蛋葱油饼 (Golden crispy crepe + sunny egg + Meadow Green scallions)
  FOOD_SPRITES.p2 = bake([
    '..................',
    '......KKKKKK......',
    '....KKGGGGGGKK....',
    '...KGGYYYYGGGGK...',
    '..KGGYGGMGGGGOGK..',
    '..KGGWWWWWWGGOGK..',
    '.KGGWWWWWWWWGOGOK.',
    '.KGLWWGYYGWWGMGOK.',
    '.KGGWWYYYYWWGGGOK.',
    '.KGGWWGYYGWWGOGOK.',
    '.KOGWWWWWWWWGLGOK.',
    '..KOGGWWWWGGGOOK..',
    '..KOOGGGMGGGOOOK..',
    '...KOOOGGGGOOOK...',
    '....KKOOOOOOKK....',
    '......KKKKKK......',
    '..................',
    '..................',
  ]);

  // Lv.3 忘情辣煎饼 (Folded crispy jianbing in Barn Red wrapper + chili + scallions)
  FOOD_SPRITES.p3 = bake([
    '........KK........',
    '......KKXXKK......',
    '....KKGYYGXMK.....',
    '...KGYYGGXXLMK....',
    '..KGYYGGGGGLGGK...',
    '..KGGGGOGGGGGOK...',
    '..KOOOGGGGGGOOK...',
    '...KKRRRRRRRKK....',
    '...KRRRRrRRRRK....',
    '...KRRrRYRrRRK....',
    '...KRRRRYRRRRK....',
    '....KRRRRRRRK.....',
    '....KRdRRRdRK.....',
    '....KddRRRddK.....',
    '.....KdddddK......',
    '......KKKKK.......',
    '..................',
    '..................',
  ]);

  // Lv.4 至尊金箔卷 (Royal golden jianbing wrap + Wheat Gold crown + sparkles)
  FOOD_SPRITES.p4 = bake([
    '..Y...K....K...Y..',
    '......KYKKYK......',
    '.....KYYYYYYK.....',
    '....KKGGGGGGKK....',
    '...KCCYYYYGGGMK...',
    '..KCCYYGGXGGLLMK..',
    '..KYYYYGXXGGGGGK..',
    '..KGGGGGGGGGGOGK..',
    '...KKRRGGGGRRKK...',
    '...KRGGYYYYGGRK...',
    '...KRGYYCCYYGRK...',
    '....KRRGGGGRRK....',
    '....KRRRRRRRRK....',
    '....KddRRRRddK....',
    '.....KddddddK.....',
    '......KKKKKK......',
    '..................',
    '..................',
  ]);

  // Lv.5 满汉鬼王饼 (Legendary triple-tier dragon-gold imperial pancake feast!)
  FOOD_SPRITES.p5 = bake([
    '.C...K..KK..K...C.',
    '....KYYKCCKYYK....',
    '....KYYYYYYYYK....',
    '...KKGGGGGGGGKK...',
    '..KCCYYYYYYYYCCK..',
    '.KYYGXXGLLGXXGYYK.',
    '.KGGYYYYCCYYYYGGK.',
    '.KOOOGGGGGGGGOOOK.',
    '..KKRRRRRRRRRRKK..',
    '..KRGGGYYYYGGGRK..',
    '..KRGYYCCCCYYGRK..',
    '..KRRRRGGGGGRRRK..',
    '.KKGGGGGGGGGGGGKK.',
    '.KGGGGYYYYYYGGGGK.',
    '..KOOOOOGGOOOOOK..',
    '...KKKKKKKKKKKK...',
    '..................',
    '..................',
  ]);

  // === MENGPO BREW CHAIN ===
  // Lv.1 淡忘水 (Rustic stoneware bowl with pale ghostly water)
  FOOD_SPRITES.s1 = bake([
    '..................',
    '..................',
    '..................',
    '..................',
    '....KKKKKKKKKK....',
    '..KKttttttttttKK..',
    '.KttWWtttTTtttTTK.',
    '.KTTTTTTTTTTTTTTK.',
    '.KmmTTTTTTTTTTmmK.',
    '..KmmmmmmmmmmmmK..',
    '..KmmwmmmmmmvmmK..',
    '...KmmwmmmmvmmK...',
    '...KmmmmmmvvmmK...',
    '....KmmvvvvmmK....',
    '.....KvvvvvvK.....',
    '......KKKKKK......',
    '..................',
    '..................',
  ]);

  // Lv.2 孟婆汤 (Glowing jade-teal swirling broth + wooden ladle + steam)
  FOOD_SPRITES.s2 = bake([
    '......t....KKK....',
    '.....t....KwvK....',
    '......t..KwvK.....',
    '........KwvK......',
    '...KKKKKwvKKKK....',
    '..KttttKwKttttK...',
    '.KtWWtTKKTTTtTTK..',
    '.KTTtTTtTTTTtTTK..',
    '.KddTTTTTTTTTTddK.',
    '..KddRRRRRRRRddK..',
    '..KddRRrRRRRdddK..',
    '...KddRRRRRdddK...',
    '...KdddRRRddddK...',
    '....KddddddddK....',
    '.....KddddddK.....',
    '......KKKKKK......',
    '..................',
    '..................',
  ]);

  // Lv.3 断情美式 (Night-market iced coffee with bamboo straw & cream swirl)
  FOOD_SPRITES.s3 = bake([
    '..........KK......',
    '.........KMLK.....',
    '........KMLK......',
    '....KKKKMLKKKK....',
    '...KCCCCCCCCCCK...',
    '...KCCPPPPPPCCK...',
    '...KKKkkkkkkKKK...',
    '....KkkCkkCkkK....',
    '....KkkkkkkkkK....',
    '....KkkPPPPkkK....',
    '....KkkPGGPkkK....',
    '....KkkPPPPkkK....',
    '.....KkkkkkkK.....',
    '.....KkkkkkkK.....',
    '.....KddddddK.....',
    '......KKKKKK......',
    '..................',
    '..................',
  ]);

  // Lv.4 VIP特调 (Ornate jade-and-gold celestial goblet with glowing elixir)
  FOOD_SPRITES.s4 = bake([
    '..C.....Y......C..',
    '......KKKKKK......',
    '....KKttttttKK....',
    '...KttWWttYYttK...',
    '..KttTTYYYYTTttK..',
    '..KGGTTTTTTTTGGK..',
    '...KGGYYYYYYGGK...',
    '...KGGGOOOOGGGK...',
    '....KGGTTTTGGK....',
    '.....KGGGGGGK.....',
    '......KGOOGK......',
    '.......KGGK.......',
    '.......KGOK.......',
    '.....KKGGGGKK.....',
    '....KGGYYYYGGK....',
    '....KKKKKKKKKK....',
    '..................',
    '..................',
  ]);

  // Lv.5 轮回琼浆露 (Celestial lotus jade-gold gourd chalice with glowing souls)
  FOOD_SPRITES.s5 = bake([
    '.t....KKKKKK....Y.',
    '.....KGGYYGGK.....',
    '......KGGGGK......',
    '....KKttWWttKK....',
    '...KttTTCCGGttK...',
    '..KtTTYYYYYYTTtK..',
    '..KGGTTTTTTTTGGK..',
    '...KKGGGGGGGGKK...',
    '..KttTTCCCCGGttK..',
    '.KttTTTTYYYYTTttK.',
    '.KGGTTTTTTTTTTGGK.',
    '.KGGYYYYGGGGYYGGK.',
    '..KGGGGGOOOGGGGK..',
    '...KKGGGGGGGGKK...',
    '..KGGYYYYYYYYGGK..',
    '..KKKKKKKKKKKKKK..',
    '..................',
    '..................',
  ]);

  // === UNDERWORLD BBQ SKEWER CHAIN (k1 - k5) ===
  // Lv.1 素面筋 (Twisted pale gluten skewer on bamboo stick)
  FOOD_SPRITES.k1 = bake([
    '.............KK...',
    '...........KKPPK..',
    '..........KPPCCPK.',
    '.........KPPpPPPK.',
    '........KPPCCPPK..',
    '.......KPPpPPPK...',
    '......KPPCCPPK....',
    '.....KPPpPPPK.....',
    '....KPPCCPPK......',
    '...KPPpPPPK.......',
    '...KppppKK........',
    '....KwwKK.........',
    '...KwwK...........',
    '..KwwK............',
    '.KmmK.............',
    '.KK...............',
    '..................',
    '..................',
  ]);

  // Lv.2 焦香五花串 (Sizzling Barn-Red glazed pork belly skewer with sesame)
  FOOD_SPRITES.k2 = bake([
    '.............KK...',
    '...........KKRRK..',
    '..........KRRrCRK.',
    '.........KRrRRRRK.',
    '........KKRRrRRK..',
    '.......KRrCRRRK...',
    '......KRRRRdRK....',
    '.....KKRRrRRK.....',
    '....KRRrCRRK......',
    '...KRRRRddK.......',
    '...KddddKK........',
    '....KwwKK.........',
    '...KwwK...........',
    '..KwwK............',
    '.KmmK.............',
    '.KK...............',
    '..................',
    '..................',
  ]);

  // Lv.3 秘制大腰子 (Chunky smoky specialty skewer with crimson chili & scallions)
  FOOD_SPRITES.k3 = bake([
    '..........KKKK....',
    '........KKRRRRKK..',
    '.......KRRXXrRRRK.',
    '......KRXXrYMRRRK.',
    '.....KRRrRLMGRRRK.',
    '....KRRrRRGGRRRdK.',
    '...KRRXXRRRRRRddK.',
    '...KRRRRrRRRRddK..',
    '....KRRrRRRRddK...',
    '....KddRRRRddK....',
    '.....KKddddKK.....',
    '......KwwKK.......',
    '.....KwwK.........',
    '....KwwK..........',
    '...KmmK...........',
    '...KK.............',
    '..................',
    '..................',
  ]);

  // Lv.4 鬼火炙龙虾 (Flaming crimson-gold grilled lobster tail on double skewers!)
  FOOD_SPRITES.k4 = bake([
    '..Y.....KKKKK..Y..',
    '......KKXXXXXKK...',
    '.....KXXYYXXXXXK..',
    '....KXXYCCYXXXXXK.',
    '...KKRXXXXXXRRRKK.',
    '..KRRGGGGGGGGGRRK.',
    '..KRXXYYYYYYXXRRK.',
    '...KRRRRRRRRRRRK..',
    '...KXXGGGGGGXXK...',
    '....KRRRRRRRRK....',
    '....KddRRRRddK....',
    '...KwwKddddKwwK...',
    '..KwwK..KK..KwwK..',
    '.KmmK........KmmK.',
    '.KK............KK.',
    '..................',
    '..................',
    '..................',
  ]);

  // Lv.5 地府烤全羊 (Legendary golden sizzling roast feast platter with herbs & flames!)
  FOOD_SPRITES.k5 = bake([
    '..X...Y....Y...X..',
    '.KYK..KK..KK..KYK.',
    '....KKGGGGGGKK....',
    '...KGGYYYYYYGGK...',
    '..KGGYCCGGCCYGGK..',
    '.KRRGGGGXXGGGGRRK.',
    '.KRRRRGGGGGGGRRRK.',
    '.KRRrRYYYYYYRrRRK.',
    '.KddRRRRRRRRRRddK.',
    '.KKLLRRRRRRRRLLKK.',
    'KMMLLddddddddLLMMK',
    'KGGGGGGGGGGGGGGGGK',
    '.KGGYYYYYYYYYYGGK.',
    '..KOOOOOGGOOOOOK..',
    '...KKKKKKKKKKKK...',
    '..................',
    '..................',
    '..................',
  ]);

  // === GHOST CUSTOMERS (20x22 hand-pixelated sprites, 2 frames each!) ===
  // 1. 社恐大学生 (Shy college student ghost: Harbor Blue hoodie, messy hair, round glasses)
  GHOST_SPRITES.student = [
    bake([
      '......KKKKKKKK......',
      '....KKhhhhhhhhKK....',
      '...KhhhhhhhhhhhhK...',
      '..KhhhSShhhhSShhhK..',
      '..KhhSSSSSSSSSShhK..',
      '..KhSSKKSSSSKKSShK..',
      '..KhSKWKSKKKWKSShK..',
      '..KhSSKKSSSSKKSShK..',
      '..KhSSrSSSSSSrSShK..',
      '...KSSSSSKKSSSSSK...',
      '....KKSSSSSSSSKK....',
      '...KKBHHHHHHHHBKK...',
      '..KBBHHBBBBBBHHBBK..',
      '..KBBHBBWBBWBBHBBK..',
      '..KBBBBBWBBWBBBBBK..',
      '..KBBBBBBBBBBBBBBK..',
      '..KbbBBBBBBBBBBbbK..',
      '...KbbBBBBBBBBbbK...',
      '....KKKKKKKKKKKK....',
      '....................',
    ]),
    bake([
      '....................',
      '......KKKKKKKK......',
      '....KKhhhhhhhhKK....',
      '...KhhhhhhhhhhhhK...',
      '..KhhhSShhhhSShhhK..',
      '..KhhSSSSSSSSSShhK..',
      '..KhSSKKSSSSKKSShK..',
      '..KhSKKKSKKKKKSShK..',
      '..KhSSKKSSSSKKSShK..',
      '..KhSSrSSSSSSrSShK..',
      '...KSSSSSKKSSSSSK...',
      '....KKSSSSSSSSKK....',
      '...KKBHHHHHHHHBKK...',
      '..KBBHHBBBBBBHHBBK..',
      '..KBBHBBWBBWBBHBBK..',
      '..KBBBBBWBBWBBBBBK..',
      '..KBBBBBBBBBBBBBBK..',
      '..KbbBBBBBBBBBBbbK..',
      '...KbbBBBBBBBBbbK...',
      '....KKKKKKKKKKKK....',
    ]),
  ];

  // 2. 加班卷王 (Overworked office ghost: dark suit, crooked Barn Red tie, heavy eye bags)
  GHOST_SPRITES.worker = [
    bake([
      '.....KKKKKKKKKK.....',
      '....KhhhhhhhhhhK....',
      '...KhhhhhhhhhhhhK...',
      '...KhhSSSSSSSShhK...',
      '..KhSSSSSSSSSSSShK..',
      '..KhSSKSSSSSSKSShK..',
      '..KhSSzKSSSSKzSShK..',
      '..KhSSzzSSSSzzSShK..',
      '..KhSSSSSSSSSSSShK..',
      '...KSSSSKKKKSSSSK...',
      '....KKSSSSSSSSKK....',
      '...KKiiWWXXWWiiKK...',
      '..KiiiWWXXXXWWiiiK..',
      '..KiiiiWWXXWWiiiiK..',
      '..KiiiiiiXXiiiiiiK..',
      '..KiiiiiiXXiiiiiiK..',
      '..KiiiiiXRRXiiiiiK..',
      '...KiiiiiRRiiiiiK...',
      '....KKKKKKKKKKKK....',
      '....................',
    ]),
    bake([
      '....................',
      '.....KKKKKKKKKK.....',
      '....KhhhhhhhhhhK....',
      '...KhhhhhhhhhhhhK...',
      '...KhhSSSSSSSShhK...',
      '..KhSSSSSSSSSSSShK..',
      '..KhSSKKSSSSKKSShK..',
      '..KhSSzzSSSSzzSShK..',
      '..KhSSSSSSSSSSSShK..',
      '...KSSSSKKKKSSSSK...',
      '....KKSSSSSSSSKK....',
      '...KKiiWWXXWWiiKK...',
      '..KiiiWWXXXXWWiiiK..',
      '..KiiiiWWXXWWiiiiK..',
      '..KiiiiiiXXiiiiiiK..',
      '..KiiiiiiXXiiiiiiK..',
      '..KiiiiiXRRXiiiiiK..',
      '...KiiiiiRRiiiiiK...',
      '....KKKKKKKKKKKK....',
      '....................',
    ]),
  ];

  // 3. 熬夜网瘾鬼 (Night-owl gamer ghost: glowing teal headphones, wide eyes)
  GHOST_SPRITES.gamer = [
    bake([
      '....KKKKKKKKKKKK....',
      '...KTTTTTTTTTTTTK...',
      '..KTTKhhhhhhhhKTTK..',
      '..KThhhhhhhhhhhhTK..',
      '.KTTKSSSSSSSSSSKTTK.',
      '.KttKSSKWSSWKSSKttK.',
      '.KTTKSSKKSSKKSSKTTK.',
      '.KTTKSSzzSSzzSSKTTK.',
      '..KKKSSSSSSSSSSKKK..',
      '...KSSSSKWWKSSSSK...',
      '....KKSSSSSSSSKK....',
      '...KKnnTTTTTTnnKK...',
      '..KnnnTttttttTnnnK..',
      '..KnnnnTTTTTTnnnnK..',
      '..KnnnnnnnnnnnnnnK..',
      '..KnnnTTnnnnTTnnnK..',
      '..KnnnnnnnnnnnnnnK..',
      '...KnnnnnnnnnnnnK...',
      '....KKKKKKKKKKKK....',
      '....................',
    ]),
    bake([
      '....................',
      '....KKKKKKKKKKKK....',
      '...KTTTTTTTTTTTTK...',
      '..KTTKhhhhhhhhKTTK..',
      '..KThhhhhhhhhhhhTK..',
      '.KTTKSSSSSSSSSSKTTK.',
      '.KttKSSWKSSKWSSKttK.',
      '.KTTKSSKKSSKKSSKTTK.',
      '.KTTKSSzzSSzzSSKTTK.',
      '..KKKSSSSSSSSSSKKK..',
      '...KSSSSKWWKSSSSK...',
      '....KKSSSSSSSSKK....',
      '...KKnnTTTTTTnnKK...',
      '..KnnnTttttttTnnnK..',
      '..KnnnnTTTTTTnnnnK..',
      '..KnnnnnnnnnnnnnnK..',
      '..KnnnTTnnnnTTnnnK..',
      '..KnnnnnnnnnnnnnnK..',
      '...KnnnnnnnnnnnnK...',
      '....KKKKKKKKKKKK....',
    ]),
  ];

  // 4. 霸王餐小鬼 (Dine-and-Dash Imp: crimson horns, cheeky grin, tap to bonk!)
  GHOST_SPRITES.imp = [
    bake([
      '...KK..........KK...',
      '..KXXK........KXXK..',
      '..KXXXK.KKKK.KXXXK..',
      '...KXXKKXXXXKKXXK...',
      '...KXXXXXXXXXXXXK...',
      '..KXXWWWWWWWWWWXXK..',
      '..KXXKYYYYYYYYKXXK..',
      '..KXXKKKXXXXKKKXXK..',
      '..KXXKYYKXXKYYKXXK..',
      '..KXXKKKKXXKKKKXXK..',
      '..KXXXXKWWWWKXXXXK..',
      '...KXXXKWKKWKXXXK...',
      '....KKXXXXXXXXKK....',
      '...KKdddYYYYdddKK...',
      '..KdddddddddddddK...',
      '..KdddXXXXXXXXdddK..',
      '..KdddddddddddddK...',
      '...KdddddddddddK....',
      '....KKKKKKKKKKK.....',
      '....................',
    ]),
    bake([
      '....................',
      '...KK..........KK...',
      '..KXXK........KXXK..',
      '..KXXXK.KKKK.KXXXK..',
      '...KXXKKXXXXKKXXK...',
      '...KXXXXXXXXXXXXK...',
      '..KXXWWWWWWWWWWXXK..',
      '..KXXKYYYYYYYYKXXK..',
      '..KXXKKKXXXXKKKXXK..',
      '..KXXKYYKXXKYYKXXK..',
      '..KXXKKKKXXKKKKXXK..',
      '..KXXXXKWWWWKXXXXK..',
      '...KXXXKWWWWKXXXK...',
      '....KKXXXXXXXXKK....',
      '...KKdddYYYYdddKK...',
      '..KdddddddddddddK...',
      '..KdddXXXXXXXXdddK..',
      '..KdddddddddddddK...',
      '...KdddddddddddK....',
      '....KKKKKKKKKKK.....',
    ]),
  ];

  // 5. 大户判官 (VIP Underworld Magistrate: winged black hat, crimson robe, gold trim)
  GHOST_SPRITES.judge = [
    bake([
      '......KKKKKKKK......',
      '.....KiiiiiiiiK.....',
      'KKKKKiiiGGGGiiiKKKKK',
      'KiiiiiiGYYYYGiiiiiiK',
      'KKKKKiiiiiiiiiiKKKKK',
      '....KffffffffffK....',
      '...KffKKffffKKffK...',
      '...KffKWKffKWKffK...',
      '...KffffffffffffK...',
      '...KffhhhKKhhhffK...',
      '....KhhhhhhhhhhK....',
      '...KKRRGGGGGGGRKK...',
      '..KRRRRGYYYYGRRRRK..',
      '..KRRRRGGGGGGGRRRK..',
      '..KRRRRRRRRRRRRRRK..',
      '..KRRGGGGGGGGGGGRK..',
      '..KRRRRRRRRRRRRRRK..',
      '...KddRRRRRRRRddK...',
      '....KKKKKKKKKKKK....',
      '....................',
    ]),
    bake([
      '....................',
      '......KKKKKKKK......',
      '.....KiiiiiiiiK.....',
      'KKKKKiiiGGGGiiiKKKKK',
      'KiiiiiiGYYYYGiiiiiiK',
      'KKKKKiiiiiiiiiiKKKKK',
      '....KffffffffffK....',
      '...KffKKffffKKffK...',
      '...KffKKKffKKKffK...',
      '...KffffffffffffK...',
      '...KffhhhKKhhhffK...',
      '....KhhhhhhhhhhK....',
      '...KKRRGGGGGGGRKK...',
      '..KRRRRGYYYYGRRRRK..',
      '..KRRRRGGGGGGGRRRK..',
      '..KRRRRRRRRRRRRRRK..',
      '..KRRGGGGGGGGGGGRK..',
      '..KRRRRRRRRRRRRRRK..',
      '...KddRRRRRRRRddK...',
      '....KKKKKKKKKKKK....',
    ]),
  ];

  // === UI & WORLD PIXEL ICONS ===
  UI_SPRITES.heartFull = bake([
    '.KK.KK.',
    'KXXKXXK',
    'KXWXXXK',
    'KXXXXXK',
    '.KRRRK.',
    '..KRK..',
    '...K...',
  ]);

  UI_SPRITES.heartEmpty = bake([
    '.KK.KK.',
    'KiiKiiK',
    'KiiiiiK',
    'KiiiiiK',
    '.KiiiK.',
    '..KiK..',
    '...K...',
  ]);

  UI_SPRITES.coin = [
    bake([
      '..KKKK..',
      '.KYYYYK.',
      'KYCCGGYK',
      'KYCGOGYK',
      'KYCGOGYK',
      'KYGGGGYK',
      '.KGOOGK.',
      '..KKKK..',
    ]),
    bake([
      '...KK...',
      '..KYYK..',
      '..KCYK..',
      '..KGYK..',
      '..KGYK..',
      '..KGOK..',
      '..KOOK..',
      '...KK...',
    ]),
  ];

  UI_SPRITES.clock = bake([
    '..KKKK..',
    '.KPPPPK.',
    'KPPKPPPK',
    'KPPKKKPK',
    'KPPPPPPK',
    'KPPpPPPK',
    '.KppppK.',
    '..KKKK..',
  ]);

  UI_SPRITES.soundOn = bake([
    '....KK...',
    '...KWKK..',
    '.KKWWK.Y.',
    'KWWWWK..Y',
    'KWWWWK..Y',
    '.KKWWK.Y.',
    '...KWKK..',
    '....KK...',
  ]);

  UI_SPRITES.soundOff = bake([
    '....KK...',
    '...KpKK..',
    '.KKppK.X.',
    'KppppKXX.',
    'KppppKXX.',
    '.KKppK.X.',
    '...KpKK..',
    '....KK...',
  ]);

  UI_SPRITES.lanternRed = bake([
    '...KK...',
    '..KGGK..',
    '.KXXXXK.',
    'KXYYYYXK',
    'KXXYYXXK',
    'KRRRRRRK',
    'KRRXXRRK',
    '.KRRRRK.',
    '..KGGK..',
    '...KY...',
    '...KX...',
    '...KR...',
  ]);

  UI_SPRITES.ladle = bake([
    '..........KK',
    '.........KwK',
    '........KwK.',
    '.......KwK..',
    '..KKKKKwK...',
    '.KPPPPPK....',
    'KPPCCPPK....',
    'KPPPPPPK....',
    '.KppppK.....',
    '..KKKK......',
  ]);

  UI_SPRITES.soupLadle = bake([
    '..........KK',
    '.........KwK',
    '........KwK.',
    '.......KwK..',
    '..KKKKKwK...',
    '.KttTTTKK...',
    'KtWWTTTTK...',
    'KTTTTTTTK...',
    '.KuuuuuK....',
    '..KKKK......',
  ]);

  UI_SPRITES.skewerIcon = bake([
    '........KK..',
    '.......KXXK.',
    '......KXYYXK',
    '.....KRRRRK.',
    '....KXXrRK..',
    '...KRRRRK...',
    '..KddKK.....',
    '..KwwK......',
    '.KwwK.......',
    '.KK.........',
  ]);

  UI_SPRITES.trash = bake([
    '..KKKKKK..',
    '.KmmmmmmK.',
    'KKKKKKKKKK',
    '.KmvmvmvK.',
    '.KmvmvmvK.',
    '.KmvmvmvK.',
    '.KmvmvmvK.',
    '.KvvvvvvK.',
    '..KKKKKK..',
  ]);

  UI_SPRITES.paddle = bake([
    '......KKKK....',
    '....KKwwwwKK..',
    '...KwwGGGGwwK.',
    '..KwwGYYYYGwwK',
    '..KwwGYXXYGwwK',
    '..KwwGYYYYGwwK',
    '...KwwGGGGwwK.',
    '....KKwwwwKK..',
    '......KmmK....',
    '......KmmK....',
    '......KvvK....',
    '......KvvK....',
    '.......KK.....',
  ]);

  UI_SPRITES.star = bake([
    '..Y..',
    '.YCY.',
    'YCCCY',
    '.YCY.',
    '..Y..',
  ]);

  UI_SPRITES.starBig = bake([
    '....K....',
    '...KYK...',
    'KKKYCYKKK',
    'KYYYYYYYK',
    '.KYYGYYK.',
    '..KGGGK..',
    '.KGK.KGK.',
    '.KK...KK.',
  ]);

  UI_SPRITES.starDim = bake([
    '....K....',
    '...KsK...',
    'KKKsssKKK',
    'KsssssssK',
    '.KssassK.',
    '..KaaaK..',
    '.KaK.KaK.',
    '.KK...KK.',
  ]);

  UI_SPRITES.trophy = bake([
    '.KKKKKKKK.',
    'KGGYYYYGGK',
    'KGYCYYGGGK',
    '.KGGGGGGK.',
    '..KGOOGK..',
    '...KGGK...',
    '..KGGGGK..',
    '.KKKKKKKK.',
  ]);

  UI_SPRITES.swords = bake([
    'KK......KK',
    'KWWK..KWWK',
    '.KWWKKWWK.',
    '..KWWWWK..',
    '..KWWWWK..',
    '.KGGKKGGK.',
    'KGGK..KGGK',
    'KK......KK',
  ]);

  UI_SPRITES.arrowDown = bake([
    '...KKKK...',
    '...KYYK...',
    '...KYYK...',
    'KKKKYYKKKK',
    'KYYYYYYYYK',
    '.KYYYYYYK.',
    '..KYYYYK..',
    '...KYYK...',
    '....KK....',
  ]);

  UI_SPRITES.lock = bake([
    '..KKKK..',
    '.Ki..iK.',
    'KKKKKKKK',
    'KiiGGiiK',
    'KiiGGiiK',
    'KiiiiiiK',
    'KKKKKKKK',
  ]);
}

// ============================================================================
// Stardew-Style Pixel Box & Button Helpers (Strictly integer pixel coords!)
// ============================================================================
export function drawWoodBox(ctx, x, y, w, h, fill = PAL.parchment) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  // Outer dark ink outline
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x, y, w, h);
  // Outer wood frame
  ctx.fillStyle = PAL.barnRed;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  // Top & Left warm wood bevel highlight
  ctx.fillStyle = PAL.woodHi;
  ctx.fillRect(x + 1, y + 1, w - 3, 1);
  ctx.fillRect(x + 1, y + 1, 1, h - 3);
  // Bottom & Right dark oak shadow
  ctx.fillStyle = PAL.woodDark;
  ctx.fillRect(x + 2, y + h - 2, w - 3, 1);
  ctx.fillRect(x + w - 2, y + 2, 1, h - 3);
  // Inner ink trim
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  // Parchment interior
  ctx.fillStyle = fill;
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  // Subtle inner parchment shadow on top/left
  ctx.fillStyle = PAL.parchMid;
  ctx.fillRect(x + 4, y + 4, w - 8, 1);
  ctx.fillRect(x + 4, y + h - 5, w - 8, 1);
  // Gold corner nails
  ctx.fillStyle = PAL.wheatGold;
  ctx.fillRect(x + 2, y + 2, 1, 1);
  ctx.fillRect(x + w - 3, y + 2, 1, 1);
  ctx.fillRect(x + 2, y + h - 3, 1, 1);
  ctx.fillRect(x + w - 3, y + h - 3, 1, 1);
}

export function drawWoodBtn(ctx, x, y, w, h, scheme = 'gold', pressed = false) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const dy = pressed ? 1 : 0;
  const map = {
    gold: { top: PAL.wheatLight, body: PAL.wheatGold, bot: PAL.wheatDark, rim: PAL.woodDark },
    teal: { top: PAL.tealLight, body: PAL.teal, bot: PAL.tealDark, rim: PAL.harborDeep },
    red:  { top: PAL.barnLight, body: PAL.barnRed, bot: PAL.barnDark, rim: PAL.ink },
    wood: { top: PAL.woodHi, body: PAL.woodLit, bot: PAL.woodDark, rim: PAL.ink },
  }[scheme];

  // Drop shadow underneath when unpressed
  if (!pressed) {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(x + 1, y + h - 1, w - 2, 2);
  }
  const by = y + dy;
  const bh = h - (pressed ? 1 : 1);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x, by, w, bh);
  ctx.fillStyle = map.body;
  ctx.fillRect(x + 1, by + 1, w - 2, bh - 2);
  // Top highlight
  ctx.fillStyle = map.top;
  ctx.fillRect(x + 1, by + 1, w - 2, 2);
  // Bottom bevel
  ctx.fillStyle = map.bot;
  ctx.fillRect(x + 1, by + bh - 3, w - 2, 2);
  // Pixel corner rounding cutout feel via subtle dark corners
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x + 1, by + 1, 1, 1);
  ctx.fillRect(x + w - 2, by + 1, 1, 1);
  ctx.fillRect(x + 1, by + bh - 2, 1, 1);
  ctx.fillRect(x + w - 2, by + bh - 2, 1, 1);
}

export function drawIronSlot(ctx, x, y, w, h, state = 'normal', tick = 0) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  // Recessed well inside Stardew wooden craft board
  ctx.fillStyle = PAL.woodDark;
  ctx.fillRect(x, y, w, h);
  // Cast-iron pan surface
  ctx.fillStyle = state === 'selected' ? '#3B2F36' : PAL.ironMid;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  // Inner top shadow (recessed depth)
  ctx.fillStyle = PAL.ironDark;
  ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillRect(x + 1, y + 1, 1, h - 2);
  // Bottom inner warm metallic rim
  ctx.fillStyle = PAL.ironLit;
  ctx.fillRect(x + 2, y + h - 2, w - 3, 1);
  // Subtle cast-iron circular griddle ring inside slot
  ctx.fillStyle = '#2B262F';
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
  ctx.fillStyle = PAL.ironMid;
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);

  // Highlight brackets for selected / merge-hint / ready-to-serve
  if (state === 'selected' || state === 'merge' || state === 'serve') {
    const blink = Math.floor(tick / 12) % 2 === 0;
    const col = state === 'serve'
      ? (blink ? PAL.meadowLight : PAL.meadow)
      : state === 'merge'
        ? (blink ? PAL.wheatCream : PAL.wheatGold)
        : PAL.wheatLight;
    ctx.fillStyle = col;
    // 4 Stardew corner brackets
    const b = 6;
    ctx.fillRect(x, y, b, 2); ctx.fillRect(x, y, 2, b);
    ctx.fillRect(x + w - b, y, b, 2); ctx.fillRect(x + w - 2, y, 2, b);
    ctx.fillRect(x, y + h - 2, b, 2); ctx.fillRect(x, y + h - b, 2, b);
    ctx.fillRect(x + w - b, y + h - 2, b, 2); ctx.fillRect(x + w - 2, y + h - b, 2, b);
  }
}
