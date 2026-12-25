// =====================================================================
//  WORLD 1: THE DIG — Terraria homage
//  Side-view 16px tile world (200x64), mining, ore crafting, day/night,
//  underground lighting, grappling hook, sky island, slimes/zombies/eyes.
// =====================================================================
(function () {
  const T = 16;
  const MW = 200;
  const MH = 64;

  // Tile IDs
  const AIR = 0;
  const DIRT = 1;
  const GRASS = 2;
  const STONE = 3;
  const COPPER = 4;
  const IRON = 5;
  const GOLD = 6;
  const WOOD = 7;
  const CLOUD = 8;
  const SKY_GRASS = 9;
  const LAVA = 10;
  const BEDROCK = 11;
  const PLATFORM = 12;

  const SOLID = new Set([DIRT, GRASS, STONE, COPPER, IRON, GOLD, WOOD, CLOUD, SKY_GRASS, BEDROCK]);
  const MINABLE = new Set([DIRT, GRASS, STONE, COPPER, IRON, GOLD, CLOUD, SKY_GRASS]);

  const HARDNESS = {
    [DIRT]: 0.22,
    [GRASS]: 0.25,
    [STONE]: 0.48,
    [COPPER]: 0.45,
    [IRON]: 0.60,
    [GOLD]: 0.74,
    [CLOUD]: 0.35,
    [SKY_GRASS]: 0.35
  };

  const TILE_COLORS = {
    [DIRT]: ['#7a5132', '#644025', '#8c603e'],
    [GRASS]: ['#3fa34d', '#2d823b', '#7a5132'],
    [STONE]: ['#6d747e', '#585e68', '#838b96'],
    [COPPER]: ['#6d747e', '#d97b34', '#f2a457'],
    [IRON]: ['#6d747e', '#b8c4d0', '#dde6ef'],
    [GOLD]: ['#6d747e', '#e8b923', '#ffe570'],
    [WOOD]: ['#8b5a2b', '#6e4520', '#a66e38'],
    [CLOUD]: ['#eef5ff', '#cfe0f5', '#ffffff'],
    [SKY_GRASS]: ['#42c8a8', '#2ba388', '#eef5ff'],
    [LAVA]: ['#ff5511', '#ff9922', '#ffdd44'],
    [BEDROCK]: ['#232630', '#181a22', '#343846'],
    [PLATFORM]: ['#9e6936', '#754b24', '#bd8248']
  };

  // Recipes & hearts by difficulty
  const DIFF_CFG = {
    supereasy: { copper: 1, iron: 1, gold: 1, hearts: 15, mineSpeed: 2.0 },
    easy:   { copper: 3, iron: 2, gold: 1, hearts: 10, mineSpeed: 1.35 },
    normal: { copper: 6, iron: 4, gold: 2, hearts: 5,  mineSpeed: 1.0  },
    hard:   { copper: 8, iron: 6, gold: 3, hearts: 4,  mineSpeed: 0.92 },
    steel:  { copper: 8, iron: 6, gold: 4, hearts: 3,  mineSpeed: 0.92 }
  };

  // Seeded PRNG (mulberry32)
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Original chiptune music
  G.music.define('dig_day', {
    bpm: 122, div: 2,
    channels: [
      {
        wave: 'square', vol: 0.048,
        notes: 'E5 . G5 A5 B5 - A5 G5 E5 . D5 E5 G5 - . . ' +
               'A5 . G5 E5 D5 - E5 G5 E5 - . . D5 - . . ' +
               'E5 . G5 A5 C6 - B5 A5 G5 . E5 G5 A5 - . . ' +
               'B5 . A5 G5 E5 - D5 E5 C5 - - - . . . .'
      },
      {
        wave: 'triangle', vol: 0.075,
        notes: 'C3 . G3 . C3 . G3 . A2 . E3 . A2 . E3 . ' +
               'F2 . C3 . G2 . D3 . C3 . G3 . G2 . D3 . ' +
               'C3 . G3 . A2 . E3 . F2 . C3 . F2 . C3 . ' +
               'G2 . D3 . G2 . D3 . C3 . G3 . C3 - . .'
      },
      {
        wave: 'noise', vol: 0.025,
        notes: 'k . h . s . h . k . h . s . h h'
      }
    ]
  });

  G.music.define('dig_night', {
    bpm: 94, div: 2,
    channels: [
      {
        wave: 'triangle', vol: 0.06,
        notes: 'A4 . C5 . E5 - D5 C5 B4 . G4 . E4 - . . ' +
               'F4 . A4 . C5 - B4 A4 E4 - - - . . . . ' +
               'A4 . E5 . D5 - C5 B4 C5 . A4 . G4 - . . ' +
               'F4 . G4 . E4 - D4 E4 A4 - - - . . . .'
      },
      {
        wave: 'sine', vol: 0.055,
        notes: 'A2 - - - E2 - - - F2 - - - C2 - - - ' +
               'D2 - - - F2 - - - E2 - - - E2 - . .'
      }
    ]
  });

  // Pixel sprites for enemies & icons
  const SLIME_SPR = [
    '....BBBB....',
    '..BBLBBBDB..',
    '.BLLBBBBBBB.',
    '.BLBEBBBEBB.',
    'BBBBBBBBBBBB',
    'BBBBBBBBBBDB',
    'BDBBBBBBBBDB',
    '.DDDDDDDDDD.'
  ];
  const ZOMBIE_SPR = [
    '..GGGG..',
    '.GGEGGG.',
    '.GGGGGG.',
    '..GGGG..',
    '.TTTTTT.',
    'GTTTTTTG',
    'G.TTTT.G',
    '..PPPP..',
    '..P..P..',
    '..P..P..',
    '.DD..DD.'
  ];
  const EYE_SPR = [
    '...RRRR...',
    '.RRWWWWRR.',
    'RWWBBBBWWR',
    'RWBBKKBBWR',
    'RWWBBBBWWR',
    '.RRWWWWRR.',
    '...RRRR...'
  ];
  const HEART_SPR = [
    '.RR.RR.',
    'RLLRRBR',
    'RLRRRRR',
    'RRRRRDR',
    '.RRRRD.',
    '..RRD..',
    '...D...'
  ];
  const HEART_EMPTY_SPR = [
    '.DD.DD.',
    'D..D..D',
    'D.....D',
    'D.....D',
    '.D...D.',
    '..D.D..',
    '...D...'
  ];

  function createWorld1() {
    const diff = G.diff();
    const dcfg = DIFF_CFG[diff.id] || DIFF_CFG.normal;
    const rng = makeRng(20251225);

    // World grid
    const grid = new Uint8Array(MW * MH);
    const bgWall = new Uint8Array(MW * MH); // 1 = dirt wall, 2 = stone wall, 3 = wood house wall
    const surfaceY = new Int16Array(MW);
    const tileVar = new Uint8Array(MW * MH);

    const idx = (x, y) => y * MW + x;
    const inBounds = (x, y) => x >= 0 && x < MW && y >= 0 && y < MH;
    const getTile = (x, y) => (inBounds(x, y) ? grid[idx(x, y)] : BEDROCK);
    const setTile = (x, y, t) => { if (inBounds(x, y)) grid[idx(x, y)] = t; };
    const isSolid = (x, y) => SOLID.has(getTile(x, y));

    // Entities & world features
    const torches = [];
    const trees = [];
    const flowers = [];
    const rolls = [];
    let goldenRoll = null;
    let cardPiece = null;

    // House coordinates
    const HOUSE_X1 = 93;
    const HOUSE_X2 = 107;
    const HOUSE_Y = 24; // ground level at house
    const WORKBENCH_TX = 98;
    const LILLIAN_TX = 102;
    const CIRCE_TX = 95.5;

    // Sky Island coordinates
    const ISLAND_X1 = 132;
    const ISLAND_X2 = 152;
    const ISLAND_Y = 9;

    // --------------------------------------------------------- generate world
    for (let i = 0; i < MW * MH; i++) tileVar[i] = Math.floor(rng() * 16);

    // 1. Surface height profile (gentle hills, flat around house)
    for (let x = 0; x < MW; x++) {
      let h = 24 + Math.round(Math.sin(x * 0.08) * 2 + Math.cos(x * 0.19) * 1.2);
      const flatRight = diff.kidMode ? HOUSE_X2 + 18 : HOUSE_X2 + 4;
      if (x >= HOUSE_X1 - 4 && x <= flatRight) h = HOUSE_Y;
      else if (x >= HOUSE_X1 - 8 && x < HOUSE_X1 - 4) h = Math.round(G.lerp(h, HOUSE_Y, (x - (HOUSE_X1 - 8)) / 4));
      else if (x > flatRight && x <= flatRight + 4) h = Math.round(G.lerp(HOUSE_Y, h, (x - flatRight) / 4));
      surfaceY[x] = G.clamp(h, 21, 27);
    }

    // 2. Fill layers (grass, dirt, stone, bedrock)
    for (let x = 0; x < MW; x++) {
      const sy = surfaceY[x];
      for (let y = sy; y < MH; y++) {
        if (y === MH - 1) {
          setTile(x, y, BEDROCK);
        } else if (y === sy) {
          setTile(x, y, GRASS);
          bgWall[idx(x, y)] = 1;
        } else if (y < sy + 8 + ((x * 7) % 3)) {
          setTile(x, y, DIRT);
          bgWall[idx(x, y)] = 1;
        } else {
          setTile(x, y, STONE);
          bgWall[idx(x, y)] = 2;
        }
      }
    }

    // Helper: carve circular/elliptical pocket
    function carveEllipse(cx, cy, rx, ry) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          if (!inBounds(x, y) || y >= MH - 2 || y <= 1) continue;
          if (x >= HOUSE_X1 - 1 && x <= HOUSE_X2 + 1 && y <= HOUSE_Y + 3) continue;
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1) setTile(x, y, AIR);
        }
      }
    }

    // Helper: carve winding tunnel
    function carveTunnel(x0, y0, steps, dxBias, dyBias, radius) {
      let cx = x0, cy = y0;
      for (let i = 0; i < steps; i++) {
        carveEllipse(cx, cy, radius, radius * 0.85);
        cx += dxBias + (rng() - 0.5) * 2.2;
        cy += dyBias + (rng() - 0.5) * 1.4;
        cx = G.clamp(cx, 6, MW - 7);
        cy = G.clamp(cy, 25, MH - 7);
        if (i % 9 === 4) {
          const tx = Math.round(cx), ty = Math.round(cy);
          if (inBounds(tx, ty) && getTile(tx, ty) === AIR) torches.push({ tx, ty });
        }
      }
    }

    // 3. Natural starter cave entrances left & right of house
    carveTunnel(83, surfaceY[83], 24, -0.5, 0.9, 2.3);
    if (!diff.kidMode) carveTunnel(116, surfaceY[116], 26, 0.55, 0.85, 2.3);
    // Connecting horizontal cavern tunnels
    carveTunnel(72, 39, 34, 1.3, 0.08, 2.5);
    carveTunnel(125, 44, 30, -1.2, 0.12, 2.4);
    carveTunnel(56, 48, 40, 1.4, 0.05, 2.6);
    carveTunnel(140, 36, 22, 0.8, 0.7, 2.2);
    carveTunnel(45, surfaceY[45], 22, 0.2, 1.0, 2.1);

    // Extra scattered cave chambers
    for (let i = 0; i < 24; i++) {
      const cx = Math.floor(14 + rng() * (MW - 28));
      const cy = Math.floor(31 + rng() * 24);
      carveEllipse(cx, cy, 2.5 + rng() * 3.5, 2 + rng() * 2.4);
      if (rng() < 0.45 && getTile(cx, cy) === AIR) torches.push({ tx: cx, ty: cy });
    }

    // 4. Lava pools deep underground (y = 59..62)
    const lavaPools = [
      { x1: 32, x2: 44 },
      { x1: 78, x2: 94 },
      { x1: 118, x2: 132 },
      { x1: 156, x2: 170 }
    ];
    for (const lp of lavaPools) {
      for (let x = lp.x1; x <= lp.x2; x++) {
        for (let y = 55; y <= 62; y++) {
          if (y <= 58) setTile(x, y, AIR);
          else setTile(x, y, LAVA);
        }
      }
      // Stone ledges at edges + wooden platforms over part of pool
      for (let x = lp.x1 + 2; x <= lp.x2 - 2; x += 2) {
        if (x % 4 === 0) setTile(x, 57, PLATFORM);
      }
    }

    // 5. Place ore veins
    function placeVein(tx, ty, tile, size) {
      let cx = tx, cy = ty;
      for (let i = 0; i < size; i++) {
        if (inBounds(cx, cy) && (getTile(cx, cy) === DIRT || getTile(cx, cy) === STONE)) {
          setTile(cx, cy, tile);
        }
        cx += Math.floor(rng() * 3) - 1;
        cy += Math.floor(rng() * 3) - 1;
      }
    }

    // Copper veins (shallow & mid: y = 26..42)
    for (let i = 0; i < 42; i++) {
      placeVein(Math.floor(10 + rng() * (MW - 20)), Math.floor(26 + rng() * 17), COPPER, 4 + Math.floor(rng() * 4));
    }
    // Iron veins (mid: y = 33..50)
    for (let i = 0; i < 34; i++) {
      placeVein(Math.floor(10 + rng() * (MW - 20)), Math.floor(33 + rng() * 18), IRON, 3 + Math.floor(rng() * 4));
    }
    // Gold veins (deep: y = 43..57)
    for (let i = 0; i < 24; i++) {
      placeVein(Math.floor(12 + rng() * (MW - 24)), Math.floor(43 + rng() * 14), GOLD, 3 + Math.floor(rng() * 3));
    }

    // GUARANTEED reachable starter veins near both starter caves (right on the surface in kidMode!)
    const guaranteedCopper = diff.kidMode
      ? [[111, HOUSE_Y - 1], [111, HOUSE_Y], [89, 25], [90, 25]]
      : [[81, 28], [82, 28], [81, 29], [118, 28], [119, 28], [118, 29], [90, 30], [91, 30], [110, 30], [111, 30]];
    const guaranteedIron = diff.kidMode
      ? [[114, HOUSE_Y - 1], [114, HOUSE_Y], [88, 26], [89, 26]]
      : diff.id === 'easy'
      ? [[80, 32], [81, 32], [118, 32], [119, 32], [95, 34], [96, 34]]
      : [[77, 36], [78, 36], [77, 37], [120, 37], [121, 37], [120, 38], [98, 40], [99, 40]];
    const guaranteedGold = diff.kidMode
      ? [[117, HOUSE_Y - 1], [117, HOUSE_Y], [87, 27], [88, 27]]
      : diff.id === 'easy'
      ? [[82, 35], [83, 35], [117, 35], [118, 35]]
      : [[75, 45], [76, 45], [122, 46], [123, 46], [102, 48], [103, 48], [66, 49], [67, 49]];

    for (const [gx, gy] of guaranteedCopper) setTile(gx, gy, COPPER);
    for (const [gx, gy] of guaranteedIron) setTile(gx, gy, IRON);
    for (const [gx, gy] of guaranteedGold) setTile(gx, gy, GOLD);

    // 6. Build Starter House (x = 93..107, floor at y = 24, roof at y = 18)
    for (let x = HOUSE_X1; x <= HOUSE_X2; x++) {
      setTile(x, HOUSE_Y, WOOD);
      setTile(x, HOUSE_Y + 1, DIRT);
      // Interior air + wooden background wall
      for (let y = HOUSE_Y - 5; y < HOUSE_Y; y++) {
        setTile(x, y, AIR);
        bgWall[idx(x, y)] = 3;
      }
      // Roof
      setTile(x, HOUSE_Y - 6, WOOD);
    }
    // Roof peak overhang
    for (let x = HOUSE_X1 - 1; x <= HOUSE_X2 + 1; x++) setTile(x, HOUSE_Y - 6, WOOD);
    for (let x = HOUSE_X1 + 1; x <= HOUSE_X2 - 1; x++) setTile(x, HOUSE_Y - 7, WOOD);
    // Side walls with doorways (leave 3 tiles open at bottom so Ryan walks in/out freely)
    for (let y = HOUSE_Y - 5; y <= HOUSE_Y - 4; y++) {
      setTile(HOUSE_X1, y, WOOD);
      setTile(HOUSE_X2, y, WOOD);
    }
    // House torches
    torches.push({ tx: HOUSE_X1 + 2, ty: HOUSE_Y - 4 });
    torches.push({ tx: HOUSE_X2 - 2, ty: HOUSE_Y - 4 });
    // Platforms right outside cave entrances for easy climbing
    setTile(83, surfaceY[83] + 1, PLATFORM);
    setTile(84, surfaceY[84] + 1, PLATFORM);
    setTile(116, surfaceY[116] + 1, PLATFORM);
    setTile(117, surfaceY[117] + 1, PLATFORM);

    // 7. Build Floating Sky Island + Stepping Cloud (plus gentle cloud staircase in kidMode!)
    if (diff.kidMode) {
      const cloudSteps = [
        [119, 121, 22], [121, 123, 20], [123, 125, 18], [125, 127, 16],
        [127, 129, 14], [129, 131, 12], [130, 133, 10]
      ];
      for (const [cx1, cx2, cy] of cloudSteps) {
        for (let x = cx1; x <= cx2; x++) setTile(x, cy, CLOUD);
      }
    } else {
      // Stepping cloud (x = 119..125, y = 16) — helps grappling up in 2 crisp jumps/hooks
      for (let x = 119; x <= 125; x++) {
        setTile(x, 16, CLOUD);
        if (x >= 120 && x <= 124) setTile(x, 17, CLOUD);
      }
    }
    // Main Sky Island (x = 132..152, top at y = 9)
    for (let x = ISLAND_X1; x <= ISLAND_X2; x++) {
      const distEdge = Math.min(x - ISLAND_X1, ISLAND_X2 - x);
      setTile(x, ISLAND_Y, SKY_GRASS);
      setTile(x, ISLAND_Y + 1, DIRT);
      if (distEdge >= 1) setTile(x, ISLAND_Y + 2, CLOUD);
      if (distEdge >= 3) setTile(x, ISLAND_Y + 3, CLOUD);
      if (distEdge >= 6) setTile(x, ISLAND_Y + 4, CLOUD);
    }
    // Little shrine pillars on sky island
    for (let y = ISLAND_Y - 3; y < ISLAND_Y; y++) {
      setTile(ISLAND_X1 + 4, y, CLOUD);
      setTile(ISLAND_X2 - 4, y, CLOUD);
    }
    torches.push({ tx: ISLAND_X1 + 5, ty: ISLAND_Y - 2 });
    torches.push({ tx: ISLAND_X2 - 5, ty: ISLAND_Y - 2 });

    // Card piece on Sky Island center
    cardPiece = {
      x: Math.floor((ISLAND_X1 + ISLAND_X2) / 2) * T + T / 2,
      y: (ISLAND_Y - 2) * T,
      collected: false
    };

    // 8. Secret Golden Roll alcove (deep left cave behind thin stone wall, above lava)
    const GR_X = 38, GR_Y = 51;
    carveEllipse(GR_X, GR_Y, 2.6, 2.2);
    // Put a thin stone wall on its right edge so you mine through to claim it
    for (let y = GR_Y - 2; y <= GR_Y + 2; y++) setTile(GR_X + 3, y, STONE);
    setTile(GR_X - 1, GR_Y + 2, WOOD);
    setTile(GR_X, GR_Y + 2, WOOD);
    setTile(GR_X + 1, GR_Y + 2, WOOD);
    torches.push({ tx: GR_X - 2, ty: GR_Y - 1 });
    goldenRoll = { x: GR_X * T + T / 2, y: GR_Y * T + 4, collected: false };

    // 9. Surface Trees & Flowers
    for (let x = 6; x < MW - 6; x += 4 + Math.floor(rng() * 5)) {
      if (x >= HOUSE_X1 - 3 && x <= HOUSE_X2 + 3) continue;
      if (diff.kidMode && x >= HOUSE_X2 && x <= ISLAND_X1 + 2) continue; // keep surface ore & cloud stairs clear
      if (x >= 117 && x <= 127) continue; // keep stepping cloud clear
      if (Math.abs(x - 83) < 4 || Math.abs(x - 116) < 4 || Math.abs(x - 45) < 4) continue;
      const sy = surfaceY[x];
      if (getTile(x, sy) === GRASS) {
        trees.push({ tx: x, ty: sy, h: 4 + Math.floor(rng() * 4), hue: rng() < 0.5 ? '#2c7a38' : '#358f43' });
      }
    }
    for (let x = 4; x < MW - 4; x++) {
      if (x >= HOUSE_X1 - 1 && x <= HOUSE_X2 + 1) continue;
      const sy = surfaceY[x];
      if (getTile(x, sy) === GRASS && rng() < 0.22) {
        flowers.push({ tx: x, ty: sy, color: rng() < 0.33 ? '#ff6b8b' : rng() < 0.66 ? '#ffe066' : '#7ec8ff' });
      }
    }

    // 10. Place ~15 Rolls (some on surface, some in caves, some buried inside dirt/stone pockets!)
    const rollSpots = [
      // Surface rolls
      { tx: 65, ty: surfaceY[65] - 1, buried: false },
      { tx: 129, ty: surfaceY[129] - 1, buried: false },
      { tx: 162, ty: surfaceY[162] - 1, buried: false },
      // Sky Island bonus rolls
      { tx: 122, ty: 15, buried: false },
      { tx: ISLAND_X1 + 2, ty: ISLAND_Y - 1, buried: false },
      { tx: ISLAND_X2 - 2, ty: ISLAND_Y - 1, buried: false },
      // Buried in dirt pockets near starter area (revealed when mined!)
      { tx: 88, ty: 27, buried: true },
      { tx: 112, ty: 28, buried: true },
      { tx: 96, ty: 31, buried: true },
      { tx: 105, ty: 33, buried: true },
      // Underground cave rolls
      { tx: 78, ty: 35, buried: false },
      { tx: 121, ty: 38, buried: false },
      { tx: 62, ty: 44, buried: false },
      { tx: 104, ty: 46, buried: false },
      { tx: 142, ty: 48, buried: false }
    ];
    for (const rs of rollSpots) {
      if (rs.buried) {
        if (getTile(rs.tx, rs.ty) === AIR) setTile(rs.tx, rs.ty, DIRT);
      } else {
        // Ensure open air around surface/cave rolls
        if (rs.ty > 24 && getTile(rs.tx, rs.ty) !== AIR) {
          carveEllipse(rs.tx, rs.ty, 1.5, 1.5);
        }
      }
      rolls.push({
        tx: rs.tx, ty: rs.ty,
        x: rs.tx * T + T / 2, y: rs.ty * T + T / 2,
        collected: false, buried: rs.buried
      });
    }

    // --------------------------------------------------------- player & state
    const spawnX = 100 * T + T / 2;
    const spawnY = HOUSE_Y * T;

    const player = {
      x: spawnX, y: spawnY,
      vx: 0, vy: 0,
      w: 14, h: 38,
      facing: 1,
      onGround: false,
      coyote: 0,
      hp: dcfg.hearts,
      maxHp: dcfg.hearts,
      invuln: 0,
      healTimer: 0,
      swingT: 0,
      swingCooldown: 0,
      hitEnemiesThisSwing: new Set(),
      dead: false,
      god: false
    };

    const inv = {
      copper: 0,
      iron: 0,
      gold: 0,
      dirt: 10,
      hasHook: false
    };

    // Mining state
    const mine = {
      tx: -1, ty: -1,
      progress: 0,
      soundT: 0
    };

    // Grappling hook state
    const hook = {
      state: 'idle', // 'idle' | 'flying' | 'latched'
      x: 0, y: 0,
      vx: 0, vy: 0,
      maxDist: 265
    };

    // World timers & camera
    let camX = spawnX - G.W / 2;
    let camY = spawnY - G.H / 2 - 40;
    let timeOfDay = 0.14; // 0..1 (90s full cycle; 0.0-0.55 day, 0.55-0.65 dusk, 0.65-0.90 night, 0.90-1.0 dawn)
    const DAY_CYCLE = 90;
    let elapsed = 0;
    let completed = false;
    let catMeowCooldown = 0;
    let catBubbleT = 0;
    let spawnTimer = 2.0;

    // Floating popups & particles
    const popups = [];
    const particles = new G.Particles();
    const enemies = [];

    function addPopup(x, y, text, color = '#fff') {
      popups.push({ x, y, text, color, t: 1.2, max: 1.2 });
    }

    // Lighting offscreen buffer (tile resolution for visible viewport)
    const VW = Math.ceil(G.W / T) + 2;
    const VH = Math.ceil(G.H / T) + 2;
    const lightCv = document.createElement('canvas');
    lightCv.width = VW;
    lightCv.height = VH;
    const lightCtx = lightCv.getContext('2d');
    const lightImg = lightCtx.createImageData(VW, VH);

    // Pre-generate star field for night sky
    const stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({ x: rng() * G.W, y: rng() * (G.H * 0.65), s: rng() < 0.25 ? 2 : 1, ph: rng() * 6.28 });
    }
    const clouds = [];
    for (let i = 0; i < 10; i++) {
      clouds.push({ x: rng() * (G.W + 200), y: 24 + rng() * 140, w: 50 + rng() * 70, sp: 5 + rng() * 7 });
    }

    // --------------------------------------------------------- helpers
    function isNight() {
      return timeOfDay >= 0.60 && timeOfDay <= 0.93;
    }

    function skyBrightness() {
      // 1.0 in day, smoothly drops to 0.30 at night
      if (timeOfDay < 0.53) return 1.0;
      if (timeOfDay < 0.65) return G.lerp(1.0, 0.30, (timeOfDay - 0.53) / 0.12);
      if (timeOfDay < 0.88) return 0.30;
      if (timeOfDay < 0.98) return G.lerp(0.30, 1.0, (timeOfDay - 0.88) / 0.10);
      return 1.0;
    }

    function canCraftHook() {
      return !inv.hasHook && inv.copper >= dcfg.copper && inv.iron >= dcfg.iron && inv.gold >= dcfg.gold;
    }

    function nearWorkbench() {
      const wx = WORKBENCH_TX * T + T / 2;
      const wy = HOUSE_Y * T;
      return Math.abs(player.x - wx) < 42 && Math.abs(player.y - wy) < 48;
    }

    function nearLillian() {
      const lx = LILLIAN_TX * T + T / 2;
      const ly = HOUSE_Y * T;
      return Math.abs(player.x - lx) < 76 && Math.abs(player.y - ly) < 60;
    }

    function inHouse() {
      return player.x >= HOUSE_X1 * T && player.x <= (HOUSE_X2 + 1) * T &&
             player.y >= (HOUSE_Y - 6) * T && player.y <= (HOUSE_Y + 1) * T;
    }

    function getLillianDialogue() {
      if (inv.hasHook) {
        return 'Nice Grappling Hook! Head right and press C or Shift to grapple up to the Sky Island!';
      }
      if (canCraftHook()) {
        return 'You have all the ore! Stand by the workbench and press UP + X to craft the Grappling Hook!';
      }
      const needC = Math.max(0, dcfg.copper - inv.copper);
      const needI = Math.max(0, dcfg.iron - inv.iron);
      const needG = Math.max(0, dcfg.gold - inv.gold);
      const parts = [];
      if (needC > 0) parts.push(needC + ' Copper');
      if (needI > 0) parts.push(needI + ' Iron');
      if (needG > 0) parts.push(needG + ' Gold');
      if (inv.copper + inv.iron + inv.gold === 0) {
        if (diff.kidMode) {
          return 'Hey Ryan! Walk RIGHT outside to dig ' + parts.join(', ') + ', then come craft a Grappling Hook!';
        }
        return 'Hey Ryan! Dig into the caves for ' + parts.join(', ') + ' to craft a Grappling Hook for the Sky Island!';
      }
      return 'Keep digging! Still need ' + parts.join(', ') + ' for the Grappling Hook.';
    }

    function craftHook() {
      if (!canCraftHook()) return false;
      inv.copper -= dcfg.copper;
      inv.iron -= dcfg.iron;
      inv.gold -= dcfg.gold;
      inv.hasHook = true;
      G.sfx('craft');
      G.toast('CRAFTED GRAPPLING HOOK! Press C / Shift', 3.5, '#7ef0ff');
      particles.emit(WORKBENCH_TX * T + 8, HOUSE_Y * T - 12, {
        count: 24, color: ['#7ef0ff', '#ffe570', '#ffffff'], speed: 150, life: 0.7, gravity: 180, size: 4
      });
      return true;
    }

    // Pickaxe target tile (smart cursor-less aiming)
    function findMineTarget() {
      const ax = G.input.axisX();
      const ay = G.input.axisY();
      const ptx = Math.floor(player.x / T);
      const ptyFeet = Math.floor((player.y - 2) / T);
      const ptyMid = Math.floor((player.y - player.h * 0.5) / T);
      const ptyHead = Math.floor((player.y - player.h + 2) / T);

      const candidates = [];
      if (ay < 0 && ax === 0) {
        candidates.push([ptx, ptyHead - 1], [ptx + player.facing, ptyHead - 1], [ptx, ptyHead - 2]);
      } else if (ay > 0 && ax === 0) {
        candidates.push([ptx, ptyFeet + 1], [ptx + player.facing, ptyFeet + 1], [ptx - player.facing, ptyFeet + 1]);
      } else if (ay < 0 && ax !== 0) {
        candidates.push([ptx + ax, ptyHead - 1], [ptx + ax, ptyHead], [ptx, ptyHead - 1], [ptx + ax, ptyMid]);
      } else if (ay > 0 && ax !== 0) {
        candidates.push([ptx + ax, ptyFeet + 1], [ptx + ax, ptyFeet], [ptx, ptyFeet + 1], [ptx + ax, ptyMid]);
      } else {
        const dir = ax !== 0 ? ax : player.facing;
        // Horizontal tunnel priority: chest -> head -> feet -> reach 1 further
        candidates.push([ptx + dir, ptyMid], [ptx + dir, ptyHead], [ptx + dir, ptyFeet], [ptx + dir * 2, ptyMid]);
      }

      for (const [cx, cy] of candidates) {
        if (!inBounds(cx, cy)) continue;
        // Don't let player mine under the house floor
        if (cx >= HOUSE_X1 && cx <= HOUSE_X2 && cy <= HOUSE_Y && cy >= HOUSE_Y - 7) continue;
        if (MINABLE.has(getTile(cx, cy))) return { tx: cx, ty: cy };
      }
      return null;
    }

    function breakTile(tx, ty) {
      const t = getTile(tx, ty);
      setTile(tx, ty, AIR);
      G.sfx('break');
      const cols = TILE_COLORS[t] || ['#aaa'];
      particles.emit(tx * T + 8, ty * T + 8, {
        count: 10, color: cols, speed: 110, life: 0.45, gravity: 280, size: 3
      });

      if (t === COPPER) {
        inv.copper++;
        addPopup(tx * T + 8, ty * T, '+1 Copper', '#f2a457');
      } else if (t === IRON) {
        inv.iron++;
        addPopup(tx * T + 8, ty * T, '+1 Iron', '#dde6ef');
      } else if (t === GOLD) {
        inv.gold++;
        addPopup(tx * T + 8, ty * T, '+1 Gold', '#ffe570');
      } else if (t === DIRT || t === GRASS) {
        inv.dirt = Math.min(99, inv.dirt + 1);
      }

      // Check if a buried roll was inside this tile
      for (const r of rolls) {
        if (!r.collected && r.buried && r.tx === tx && r.ty === ty) {
          r.buried = false;
          addPopup(tx * T + 8, ty * T - 10, 'ROLL FOUND!', '#ffe9b0');
        }
      }

      if (canCraftHook() && (t === COPPER || t === IRON || t === GOLD)) {
        G.toast('Enough ore! Return to Workbench to craft Hook!', 3.2, '#7ef0ff');
      }
    }

    function placeDirtBlock() {
      if (inv.dirt <= 0) return;
      const ptx = Math.floor(player.x / T);
      const ptyFeet = Math.floor((player.y - 1) / T);
      // Allow pillaring under feet when jumping, or placing in front if grounded
      let tx = ptx, ty = ptyFeet + 1;
      if (player.onGround) {
        tx = ptx + player.facing;
        ty = ptyFeet;
      }
      if (!inBounds(tx, ty) || getTile(tx, ty) !== AIR) return;
      if (ty < 21) {
        G.toast('Craft the Grappling Hook to reach the Sky Island!', 2.2, '#ffe570');
        return;
      }
      // Make sure we don't overlap player hitbox
      const bx = tx * T, by = ty * T;
      const pbox = { x: player.x - player.w / 2, y: player.y - player.h, w: player.w, h: player.h };
      if (G.aabb(pbox, { x: bx, y: by, w: T, h: T })) return;

      setTile(tx, ty, DIRT);
      inv.dirt--;
      G.sfx('land');
      particles.emit(bx + 8, by + 8, { count: 5, color: TILE_COLORS[DIRT], speed: 50, life: 0.25, gravity: 180, size: 2 });
    }

    function fireHook() {
      const ax = G.input.axisX();
      const ay = G.input.axisY();
      let angle;
      if (ay < 0 && ax === 0) {
        angle = -Math.PI / 2 + player.facing * 0.14; // nearly straight up
      } else {
        const dir = ax !== 0 ? ax : player.facing;
        angle = dir > 0 ? -0.78 : -Math.PI + 0.78; // ~45 deg diagonally up
      }
      hook.state = 'flying';
      hook.x = player.x;
      hook.y = player.y - player.h * 0.6;
      const sp = 740;
      hook.vx = Math.cos(angle) * sp;
      hook.vy = Math.sin(angle) * sp;
      G.sfx('dash');
    }

    function hurtPlayer(dmg, fromX) {
      if (player.invuln > 0 || player.dead || player.god || completed) return;
      if (diff.kidMode) {
        // Friendly playful bounce with 0 damage in Super Easy!
        player.invuln = 0.9;
        const dir = player.x >= fromX ? 1 : -1;
        player.vx = dir * 150;
        player.vy = -210;
        G.sfx('bounce');
        particles.emit(player.x, player.y - 20, { count: 10, color: ['#ff8ad8', '#ffd23f', '#ffffff'], speed: 120, life: 0.4, gravity: 180, size: 3 });
        addPopup(player.x, player.y - 44, 'BOING!', '#ff8ad8');
        return;
      }
      player.hp -= dmg;
      player.invuln = 1.1;
      const dir = player.x >= fromX ? 1 : -1;
      player.vx = dir * 210;
      player.vy = -210;
      hook.state = 'idle';
      G.sfx('hurt');
      G.shake(5, 0.22);
      particles.emit(player.x, player.y - 20, { count: 10, color: ['#ff4455', '#ff99aa'], speed: 120, life: 0.4, gravity: 250, size: 3 });

      if (player.hp <= 0) {
        killPlayer();
      }
    }

    function killPlayer() {
      if (player.dead) return;
      player.hp = 0;
      hook.state = 'idle';
      const steelReset = G.die();
      if (steelReset) {
        player.dead = true;
      } else {
        // Respawn at house checkpoint, keeping inventory!
        player.x = spawnX;
        player.y = spawnY;
        player.vx = 0;
        player.vy = 0;
        player.hp = player.maxHp;
        player.invuln = 1.8;
        G.toast('Respawned at home (kept ore!)', 2.0, '#ffe9b0');
      }
    }

    // --------------------------------------------------------- collision physics
    function moveEntity(e, dt, dropThrough) {
      // Horizontal
      e.x += e.vx * dt;
      e.x = G.clamp(e.x, e.w / 2 + T, (MW - 1) * T - e.w / 2);

      const left = Math.floor((e.x - e.w / 2) / T);
      const right = Math.floor((e.x + e.w / 2 - 0.01) / T);
      const top = Math.floor((e.y - e.h) / T);
      const bot = Math.floor((e.y - 0.01) / T);

      if (e.vx > 0) {
        for (let ty = top; ty <= bot; ty++) {
          if (isSolid(right, ty)) {
            e.x = right * T - e.w / 2;
            e.vx = 0;
            break;
          }
        }
      } else if (e.vx < 0) {
        for (let ty = top; ty <= bot; ty++) {
          if (isSolid(left, ty)) {
            e.x = (left + 1) * T + e.w / 2;
            e.vx = 0;
            break;
          }
        }
      }

      // Vertical
      const prevY = e.y;
      e.y += e.vy * dt;
      e.onGround = false;

      const l2 = Math.floor((e.x - e.w / 2 + 0.5) / T);
      const r2 = Math.floor((e.x + e.w / 2 - 0.5) / T);
      const t2 = Math.floor((e.y - e.h) / T);
      const b2 = Math.floor((e.y - 0.01) / T);

      if (e.vy >= 0) {
        for (let tx = l2; tx <= r2; tx++) {
          const tile = getTile(tx, b2);
          if (SOLID.has(tile) || (tile === PLATFORM && !dropThrough && prevY <= b2 * T + 4)) {
            e.y = b2 * T;
            e.vy = 0;
            e.onGround = true;
            break;
          }
        }
      } else if (e.vy < 0) {
        for (let tx = l2; tx <= r2; tx++) {
          if (isSolid(tx, t2)) {
            e.y = (t2 + 1) * T + e.h;
            e.vy = 0;
            break;
          }
        }
      }
    }

    // --------------------------------------------------------- enemies
    function spawnEnemies(dt) {
      spawnTimer -= dt;
      if (spawnTimer > 0) return;

      const night = isNight();
      const maxEn = night
        ? Math.round(11 * diff.terrariaNightMult)
        : Math.round(6 * diff.enemyMult);
      spawnTimer = night ? Math.max(1.2, 3.2 / diff.terrariaNightMult) : 3.8;

      if (enemies.length >= maxEn) return;

      const side = Math.random() < 0.5 ? -1 : 1;
      const sx = player.x + side * G.rand(260, 440);
      const stx = Math.floor(sx / T);
      if (stx < 4 || stx > MW - 5) return;
      // Never spawn inside house safe zone
      if (stx >= HOUSE_X1 - 3 && stx <= HOUSE_X2 + 3) return;

      const sy = surfaceY[stx] * T;
      if (night && Math.random() < 0.45) {
        // Demon Eye
        enemies.push({
          type: 'eye', x: sx, y: Math.min(player.y - 60, sy - G.rand(40, 120)),
          vx: 0, vy: 0, w: 20, h: 16, hp: 2, flash: 0, t: G.rand(0, 6), facing: -side
        });
      } else if (night && Math.random() < 0.72) {
        // Zombie
        enemies.push({
          type: 'zombie', x: sx, y: sy,
          vx: 0, vy: 0, w: 16, h: 32, hp: 3, flash: 0, t: G.rand(0, 6), facing: -side, onGround: false
        });
      } else {
        // Slime (blue or green)
        enemies.push({
          type: 'slime', x: sx, y: sy,
          vx: 0, vy: 0, w: 22, h: 16, hp: 2, flash: 0, t: G.rand(0, 6),
          hopT: G.rand(0.4, 1.5), color: Math.random() < 0.5 ? 'blue' : 'green', onGround: false
        });
      }
    }

    function updateEnemies(dt) {
      const pbox = { x: player.x - player.w / 2, y: player.y - player.h, w: player.w, h: player.h };
      const night = isNight();

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.t += dt;
        if (e.flash > 0) e.flash -= dt;

        // Despawn if very far from player
        if (Math.abs(e.x - player.x) > 760 || Math.abs(e.y - player.y) > 520) {
          enemies.splice(i, 1);
          continue;
        }
        // Night monsters retreat at dawn
        if (!night && (e.type === 'zombie' || e.type === 'eye') && e.y < 27 * T) {
          e.vx = (e.x < player.x ? -1 : 1) * 90;
          if (e.type === 'eye') e.vy = -80;
        } else if (e.type === 'slime') {
          e.vy += 680 * dt;
          if (e.onGround) {
            e.vx *= 0.8;
            e.hopT -= dt;
            if (e.hopT <= 0) {
              const dir = player.x > e.x ? 1 : -1;
              e.vx = dir * G.rand(75, 115);
              e.vy = -G.rand(220, 290);
              e.hopT = G.rand(1.1, 2.0);
            }
          }
          // Keep slimes out of the starter house safe zone
          if (e.x > (HOUSE_X1 - 1) * T && e.x < (HOUSE_X2 + 2) * T && e.y <= (HOUSE_Y + 1) * T) {
            e.vx = (e.x < 100 * T ? -1 : 1) * 95;
            if (e.onGround) e.vy = -180;
          }
          moveEntity(e, dt, false);
        } else if (e.type === 'zombie') {
          e.vy += 760 * dt;
          const dir = player.x > e.x ? 1 : -1;
          e.facing = dir;
          const targetVx = dir * (58 * (0.85 + 0.15 * diff.enemyMult));
          e.vx = G.approach(e.vx, targetVx, 240 * dt);
          // Hop over obstacles
          const frontTx = Math.floor((e.x + dir * (e.w / 2 + 4)) / T);
          const feetTy = Math.floor((e.y - 4) / T);
          if (e.onGround && isSolid(frontTx, feetTy)) e.vy = -270;
          // Stay out of house safe interior
          if (e.x > (HOUSE_X1 - 0.5) * T && e.x < (HOUSE_X2 + 1.5) * T && e.y <= (HOUSE_Y + 1) * T) {
            e.vx = (e.x < 100 * T ? -1 : 1) * 80;
          }
          // Keep slimes out of the starter house safe zone
          if (e.x > (HOUSE_X1 - 1) * T && e.x < (HOUSE_X2 + 2) * T && e.y <= (HOUSE_Y + 1) * T) {
            e.vx = (e.x < 100 * T ? -1 : 1) * 95;
            if (e.onGround) e.vy = -180;
          }
          moveEntity(e, dt, false);
        } else if (e.type === 'eye') {
          const ang = Math.atan2((player.y - 22) - e.y, player.x - e.x);
          const sp = 85 * (0.85 + 0.15 * diff.enemyMult);
          e.vx = G.lerp(e.vx, Math.cos(ang) * sp, dt * 2.2);
          e.vy = G.lerp(e.vy, Math.sin(ang) * sp + Math.sin(e.t * 4) * 35, dt * 2.2);
          e.facing = e.vx >= 0 ? 1 : -1;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          // Bounce gently off house roof/walls
          if (e.x > HOUSE_X1 * T && e.x < (HOUSE_X2 + 1) * T && e.y > (HOUSE_Y - 6) * T && e.y < HOUSE_Y * T) {
            e.vy = -100;
          }
        }

        // Contact damage with Ryan
        const ebox = { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
        if (G.aabb(pbox, ebox)) {
          hurtPlayer(1, e.x);
        }
      }
    }

    // --------------------------------------------------------- music sync
    function updateMusic() {
      const underground = player.y > 32 * T;
      const want = (isNight() || underground) ? 'dig_night' : 'dig_day';
      if (G.music.name !== want) G.music.play(want);
    }

    // --------------------------------------------------------- update
    function update(dt) {
      elapsed += dt;
      if (completed) {
        particles.update(dt);
        return;
      }

      // Day/night progression
      timeOfDay = (timeOfDay + dt / DAY_CYCLE) % 1;
      for (const cl of clouds) {
        cl.x += cl.sp * dt;
        if (cl.x > G.W + 120) cl.x = -cl.w - 40;
      }

      updateMusic();

      if (player.dead) {
        particles.update(dt);
        return;
      }

      if (player.invuln > 0) player.invuln -= dt;
      if (player.swingT > 0) player.swingT -= dt;
      if (player.swingCooldown > 0) player.swingCooldown -= dt;
      if (catMeowCooldown > 0) catMeowCooldown -= dt;
      if (catBubbleT > 0) catBubbleT -= dt;

      // Gentle home healing when standing inside house (or anywhere in kidMode!)
      if ((inHouse() || diff.kidMode) && player.hp < player.maxHp) {
        player.healTimer += dt;
        if (player.healTimer >= (diff.kidMode ? 1.8 : 2.2)) {
          player.healTimer = 0;
          player.hp++;
          G.sfx('heal');
          addPopup(player.x, player.y - 44, '+1 ♥', '#ff6b8b');
        }
      } else {
        player.healTimer = 0;
      }

      // Cat cameo (Circe sleeping in house)
      const cx = CIRCE_TX * T, cy = HOUSE_Y * T;
      if (catMeowCooldown <= 0 && Math.abs(player.x - cx) < 26 && Math.abs(player.y - cy) < 26) {
        G.sfx('meow');
        catMeowCooldown = 4.0;
        catBubbleT = 2.0;
        particles.emit(cx, cy - 14, { count: 5, color: ['#ff85a2', '#ffc2d1'], speed: 45, life: 0.6, gravity: -30, size: 3 });
      }

      // Horizontal input
      const ax = G.input.axisX();
      const ay = G.input.axisY();
      if (ax !== 0) player.facing = ax;

      // Workbench crafting: Up + Action near workbench (or any Action/Confirm in kidMode)
      if (nearWorkbench() && canCraftHook() && (
        (G.input.down('up') && G.input.pressed('action')) ||
        (G.input.pressed('up') && G.input.down('action')) ||
        G.input.pressed('confirm') ||
        (diff.kidMode && G.input.pressed('action'))
      )) {
        craftHook();
      }

      // Grappling Hook or Dirt Placement on Dash (C / Shift / K)
      if (G.input.pressed('dash')) {
        if (inv.hasHook) {
          if (hook.state === 'latched') hook.state = 'idle';
          else fireHook();
        } else {
          placeDirtBlock();
        }
      }

      // Update Grappling Hook
      if (hook.state === 'flying') {
        hook.x += hook.vx * dt;
        hook.y += hook.vy * dt;
        const htx = Math.floor(hook.x / T);
        const hty = Math.floor(hook.y / T);
        if (isSolid(htx, hty)) {
          hook.state = 'latched';
          G.sfx('hit');
          particles.emit(hook.x, hook.y, { count: 7, color: ['#fff', '#7ef0ff'], speed: 90, life: 0.3, gravity: 150, size: 2 });
        } else if (G.dist(player.x, player.y - 22, hook.x, hook.y) > hook.maxDist || !inBounds(htx, hty)) {
          hook.state = 'idle';
        }
      }

      if (hook.state === 'latched') {
        const dx = hook.x - player.x;
        const dy = hook.y - (player.y - player.h * 0.5);
        const d = Math.hypot(dx, dy);
        if (G.input.pressed('jump')) {
          hook.state = 'idle';
          player.vy = -335;
          G.sfx('jump');
        } else if (d < 22) {
          player.vx *= 0.5;
          player.vy = -60;
          hook.state = 'idle';
        } else {
          const pull = 470;
          player.vx = (dx / d) * pull;
          player.vy = (dy / d) * pull;
        }
        moveEntity(player, dt, true);
      } else {
        // Normal Terraria-ish floaty movement & jump
        const maxSpeed = 168;
        const accel = player.onGround ? 1200 : 760;
        if (ax !== 0) {
          player.vx = G.approach(player.vx, ax * maxSpeed, accel * dt);
        } else {
          player.vx = G.approach(player.vx, 0, (player.onGround ? 1100 : 280) * dt);
        }

        // Coyote time
        if (player.onGround) player.coyote = 0.1;
        else if (player.coyote > 0) player.coyote -= dt;

        const dropThrough = G.input.down('down') && G.input.down('jump');
        if (G.input.pressed('jump') && player.coyote > 0 && !G.input.down('down')) {
          player.vy = -318;
          player.onGround = false;
          player.coyote = 0;
          G.sfx('jump');
        }
        // Variable jump height (release jump early for shorter hop)
        if (G.input.released('jump') && player.vy < -140) {
          player.vy *= 0.6;
        }

        // Floaty gravity
        player.vy = Math.min(player.vy + 740 * dt, 460);
        moveEntity(player, dt, dropThrough);
      }

      // Lava check (bounces upward safely in kidMode, instant death otherwise)
      const ptxC = Math.floor(player.x / T);
      const ptyBot = Math.floor((player.y - 4) / T);
      if (!player.god && (getTile(ptxC, ptyBot) === LAVA || getTile(ptxC, ptyBot - 1) === LAVA)) {
        if (diff.kidMode) {
          player.vy = -420;
          player.onGround = false;
          player.invuln = Math.max(player.invuln, 0.8);
          G.sfx('spring');
          particles.emit(player.x, player.y - 8, { count: 14, color: ['#ff8ad8', '#ffdd44', '#ffffff'], speed: 150, life: 0.45, gravity: 180, size: 4 });
          addPopup(player.x, player.y - 44, 'BOING!', '#ff8ad8');
        } else {
          particles.emit(player.x, player.y - 8, { count: 18, color: ['#ff5511', '#ffdd44'], speed: 150, life: 0.5, gravity: 200, size: 4 });
          killPlayer();
          return;
        }
      }

      // Pickaxe swing (combat + mining)
      if (G.input.down('action')) {
        if (player.swingCooldown <= 0) {
          player.swingT = 0.22;
          player.swingCooldown = 0.26;
          player.hitEnemiesThisSwing.clear();
          G.sfx('slash');
        }

        // Mining target
        const tgt = findMineTarget();
        if (tgt) {
          if (mine.tx !== tgt.tx || mine.ty !== tgt.ty) {
            mine.tx = tgt.tx;
            mine.ty = tgt.ty;
            mine.progress = 0;
            mine.soundT = 0;
          }
          const t = getTile(tgt.tx, tgt.ty);
          const hard = diff.kidMode ? 0.12 : ((HARDNESS[t] || 0.4) / dcfg.mineSpeed);
          mine.progress += dt / hard;
          mine.soundT -= dt;
          if (mine.soundT <= 0) {
            mine.soundT = 0.17;
            G.sfx('mine');
            particles.emit(tgt.tx * T + 8, tgt.ty * T + 8, {
              count: 3, color: TILE_COLORS[t] || ['#aaa'], speed: 65, life: 0.25, gravity: 240, size: 2
            });
          }
          if (mine.progress >= 1) {
            breakTile(tgt.tx, tgt.ty);
            mine.tx = -1;
            mine.ty = -1;
            mine.progress = 0;
          }
        } else {
          mine.tx = -1; mine.ty = -1; mine.progress = 0;
        }
      } else {
        mine.tx = -1; mine.ty = -1; mine.progress = 0;
      }

      // Active pickaxe hit detection vs enemies
      if (player.swingT > 0.04) {
        const reach = {
          x: player.facing > 0 ? player.x : player.x - 36,
          y: player.y - player.h - 4,
          w: 36, h: player.h + 6
        };
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (player.hitEnemiesThisSwing.has(e)) continue;
          const ebox = { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
          if (G.aabb(reach, ebox)) {
            player.hitEnemiesThisSwing.add(e);
            const dmg = (diff.id === 'easy' || diff.kidMode) ? 2 : 1;
            e.hp -= dmg;
            e.flash = 0.16;
            e.vx = player.facing * 190;
            e.vy = -140;
            G.sfx('hit');
            particles.emit(e.x, e.y - e.h / 2, { count: 7, color: ['#fff', '#ffdd88'], speed: 110, life: 0.3, gravity: 180, size: 3 });
            if (e.hp <= 0) {
              enemies.splice(i, 1);
              G.sfx('break');
              particles.emit(e.x, e.y - e.h / 2, { count: 14, color: ['#7ef0ff', '#aaffaa', '#fff'], speed: 140, life: 0.45, gravity: 200, size: 3 });
            }
          }
        }
      }

      // Collect Rolls
      for (const r of rolls) {
        if (r.collected || r.buried) continue;
        if (G.dist(player.x, player.y - 18, r.x, r.y) < 24) {
          r.collected = true;
          G.addRoll();
          particles.emit(r.x, r.y, { count: 8, color: ['#f0c27a', '#fff3a6'], speed: 90, life: 0.4, gravity: 120, size: 3 });
        }
      }

      // Collect Golden Roll
      if (goldenRoll && !goldenRoll.collected) {
        if (G.dist(player.x, player.y - 18, goldenRoll.x, goldenRoll.y) < 26) {
          goldenRoll.collected = true;
          G.addGolden();
          particles.emit(goldenRoll.x, goldenRoll.y, { count: 22, color: ['#ffd23f', '#fff3a6', '#ffffff'], speed: 140, life: 0.7, gravity: 100, size: 4 });
        }
      }

      // Collect Card Piece → Complete World!
      if (cardPiece && !cardPiece.collected) {
        if (G.dist(player.x, player.y - 20, cardPiece.x, cardPiece.y) < 28) {
          cardPiece.collected = true;
          completed = true;
          G.sfx('piece');
          particles.emit(cardPiece.x, cardPiece.y, { count: 32, color: ['#ff4455', '#ffd23f', '#ffffff'], speed: 180, life: 0.9, gravity: 80, size: 4 });
          G.completeWorld();
          return;
        }
      }

      // Enemies & particles
      spawnEnemies(dt);
      updateEnemies(dt);
      particles.update(dt);

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].y -= 26 * dt;
        popups[i].t -= dt;
        if (popups[i].t <= 0) popups.splice(i, 1);
      }

      // Smooth camera follow
      const targetCamX = G.clamp(player.x - G.W / 2, 0, MW * T - G.W);
      const targetCamY = G.clamp(player.y - G.H / 2 - 24, 0, MH * T - G.H);
      camX = G.lerp(camX, targetCamX, Math.min(1, dt * 8));
      camY = G.lerp(camY, targetCamY, Math.min(1, dt * 8));
    }

    // --------------------------------------------------------- drawing helpers
    function lerpColor(hex1, hex2, t) {
      const n1 = parseInt(hex1.slice(1), 16), n2 = parseInt(hex2.slice(1), 16);
      const r = Math.round(G.lerp((n1 >> 16) & 255, (n2 >> 16) & 255, t));
      const g = Math.round(G.lerp((n1 >> 8) & 255, (n2 >> 8) & 255, t));
      const b = Math.round(G.lerp(n1 & 255, n2 & 255, t));
      return `rgb(${r},${g},${b})`;
    }

    function drawSkyAndParallax(ctx) {
      let topCol, botCol;
      if (timeOfDay < 0.52) {
        topCol = '#4a98f0'; botCol = '#b5e3ff';
      } else if (timeOfDay < 0.62) {
        const k = (timeOfDay - 0.52) / 0.10;
        topCol = lerpColor('#4a98f0', '#b84c4c', k);
        botCol = lerpColor('#b5e3ff', '#f5a65b', k);
      } else if (timeOfDay < 0.70) {
        const k = (timeOfDay - 0.62) / 0.08;
        topCol = lerpColor('#b84c4c', '#0b1026', k);
        botCol = lerpColor('#f5a65b', '#1c2852', k);
      } else if (timeOfDay < 0.88) {
        topCol = '#0b1026'; botCol = '#1c2852';
      } else {
        const k = (timeOfDay - 0.88) / 0.12;
        topCol = lerpColor('#0b1026', '#4a98f0', k);
        botCol = lerpColor('#1c2852', '#b5e3ff', k);
      }

      const grad = ctx.createLinearGradient(0, 0, 0, G.H);
      grad.addColorStop(0, topCol);
      grad.addColorStop(1, botCol);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, G.W, G.H);

      // Stars at night
      const bright = skyBrightness();
      if (bright < 0.75) {
        const starA = G.clamp((0.75 - bright) / 0.45, 0, 1);
        for (const st of stars) {
          const tw = 0.55 + 0.45 * Math.sin(elapsed * 2.5 + st.ph);
          ctx.fillStyle = `rgba(255,255,240,${(starA * tw).toFixed(2)})`;
          ctx.fillRect(Math.round(st.x), Math.round(st.y), st.s, st.s);
        }
      }

      // Sun (day) & Moon (night)
      if (timeOfDay < 0.62 || timeOfDay > 0.90) {
        const p = timeOfDay < 0.62 ? (timeOfDay + 0.10) / 0.72 : (timeOfDay - 0.90) / 0.72;
        const sx = G.lerp(80, G.W - 80, p);
        const sy = 150 - Math.sin(p * Math.PI) * 110;
        ctx.fillStyle = 'rgba(255,240,140,0.28)';
        ctx.beginPath(); ctx.arc(sx, sy, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe96b';
        ctx.fillRect(Math.round(sx - 14), Math.round(sy - 14), 28, 28);
      } else {
        const p = (timeOfDay - 0.62) / 0.28;
        const mx = Math.round(G.lerp(100, G.W - 100, p));
        const my = Math.round(140 - Math.sin(p * Math.PI) * 95);
        // Clean pixel crescent moon
        ctx.fillStyle = 'rgba(220,235,255,0.22)';
        ctx.beginPath(); ctx.arc(mx, my, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8f0ff';
        ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = topCol;
        ctx.beginPath(); ctx.arc(mx + 6, my - 3, 10, 0, Math.PI * 2); ctx.fill();
      }

      // Clouds
      ctx.fillStyle = bright > 0.6 ? 'rgba(255,255,255,0.75)' : 'rgba(130,150,200,0.28)';
      for (const cl of clouds) {
        const cx = Math.round(cl.x - camX * 0.12) % (G.W + 240);
        const rx = cx < -120 ? cx + G.W + 240 : cx;
        ctx.fillRect(rx, Math.round(cl.y - camY * 0.08), cl.w, 14);
        ctx.fillRect(rx + 10, Math.round(cl.y - 8 - camY * 0.08), cl.w - 20, 10);
      }

      // Parallax distant mountains & hills (only visible near surface)
      const horizonY = 25 * T - camY;
      if (horizonY > -80) {
        // Far mountains
        ctx.fillStyle = lerpColor('#1d2b48', '#5c8fb8', bright);
        for (let i = -1; i < 9; i++) {
          const mx = i * 160 - ((camX * 0.18) % 160);
          ctx.beginPath();
          ctx.moveTo(mx, horizonY + 80);
          ctx.lineTo(mx + 80, horizonY - 95);
          ctx.lineTo(mx + 160, horizonY + 80);
          ctx.fill();
        }
        // Mid green hills
        ctx.fillStyle = lerpColor('#172e28', '#3e8c4c', bright);
        for (let i = -1; i < 11; i++) {
          const hx = i * 130 - ((camX * 0.35) % 130);
          ctx.beginPath();
          ctx.arc(hx + 65, horizonY + 35, 85, Math.PI, 0);
          ctx.fill();
        }
      }

      // Underground rock backdrop when camera goes deep
      if (horizonY < G.H) {
        ctx.fillStyle = '#2a1f1a';
        ctx.fillRect(0, Math.max(0, Math.round(horizonY + 20)), G.W, G.H);
        const deepY = 34 * T - camY;
        if (deepY < G.H) {
          ctx.fillStyle = '#1d2028';
          ctx.fillRect(0, Math.max(0, Math.round(deepY)), G.W, G.H);
        }
      }
    }

    function drawTile(ctx, tx, ty, sx, sy) {
      const t = grid[idx(tx, ty)];
      if (t === AIR) return;
      const v = tileVar[idx(tx, ty)];
      const cols = TILE_COLORS[t];

      if (t === LAVA) {
        const wave = Math.sin(elapsed * 4 + tx * 0.8) * 2;
        ctx.fillStyle = cols[0];
        ctx.fillRect(sx, sy + (getTile(tx, ty - 1) === AIR ? Math.max(0, Math.round(wave)) : 0), T, T);
        ctx.fillStyle = cols[1];
        ctx.fillRect(sx + ((v * 3) % 10), sy + 3, 6, 4);
        if (getTile(tx, ty - 1) === AIR) {
          ctx.fillStyle = cols[2];
          ctx.fillRect(sx, sy + Math.max(0, Math.round(wave)), T, 3);
        }
        return;
      }

      if (t === PLATFORM) {
        ctx.fillStyle = cols[0];
        ctx.fillRect(sx, sy, T, 5);
        ctx.fillStyle = cols[1];
        ctx.fillRect(sx, sy + 4, T, 2);
        ctx.fillStyle = cols[2];
        ctx.fillRect(sx + 2, sy + 1, 5, 2);
        return;
      }

      // Base block
      ctx.fillStyle = cols[0];
      ctx.fillRect(sx, sy, T, T);

      if (t === GRASS || t === SKY_GRASS) {
        ctx.fillStyle = t === GRASS ? '#7a5132' : '#eef5ff';
        ctx.fillRect(sx, sy + 5, T, T - 5);
        ctx.fillStyle = cols[1];
        ctx.fillRect(sx, sy + 4, T, 2);
        ctx.fillStyle = cols[0];
        ctx.fillRect(sx + (v % 8), sy + 5, 4, 2);
      } else if (t === COPPER || t === IRON || t === GOLD) {
        // Stone base + metallic ore nuggets
        ctx.fillStyle = '#585e68';
        ctx.fillRect(sx + (v % 5), sy + ((v * 3) % 8), 5, 4);
        ctx.fillStyle = cols[1];
        ctx.fillRect(sx + 2 + (v % 4), sy + 2, 5, 5);
        ctx.fillRect(sx + 8, sy + 8 + (v % 3), 5, 4);
        ctx.fillStyle = cols[2];
        ctx.fillRect(sx + 3 + (v % 4), sy + 3, 2, 2);
        ctx.fillRect(sx + 9, sy + 9 + (v % 3), 2, 2);
      } else if (t === WOOD) {
        ctx.fillStyle = cols[1];
        ctx.fillRect(sx, sy + 5, T, 1);
        ctx.fillRect(sx, sy + 11, T, 1);
        ctx.fillStyle = cols[2];
        ctx.fillRect(sx + 2, sy + 2, 6, 2);
      } else if (t === CLOUD) {
        ctx.fillStyle = cols[1];
        ctx.fillRect(sx, sy + 12, T, 4);
        ctx.fillStyle = cols[2];
        ctx.fillRect(sx + 2, sy + 2, 8, 4);
      } else {
        // Dirt / Stone / Bedrock subtle pixel texture
        ctx.fillStyle = cols[1];
        ctx.fillRect(sx + (v % 9), sy + ((v * 5) % 9), 4, 4);
        ctx.fillStyle = cols[2];
        ctx.fillRect(sx + ((v * 7) % 10), sy + ((v * 3) % 10), 3, 2);
      }
    }

    function drawLighting(ctx, x0, y0) {
      const bright = skyBrightness();
      const data = lightImg.data;

      // Gather visible point lights
      const lights = [
        { tx: player.x / T, ty: (player.y - 20) / T, r: 7.2, power: 1.0 }
      ];
      for (const tc of torches) {
        if (tc.tx >= x0 - 9 && tc.tx <= x0 + VW + 9 && tc.ty >= y0 - 9 && tc.ty <= y0 + VH + 9) {
          const flick = Math.sin(elapsed * 9 + tc.tx * 1.7) * 0.25;
          lights.push({ tx: tc.tx + 0.5, ty: tc.ty + 0.5, r: 7.5 + flick, power: 0.95 });
        }
      }
      if (goldenRoll && !goldenRoll.collected) {
        lights.push({ tx: goldenRoll.x / T, ty: goldenRoll.y / T, r: 4.5, power: 0.75 });
      }
      if (cardPiece && !cardPiece.collected) {
        lights.push({ tx: cardPiece.x / T, ty: cardPiece.y / T, r: 6.0, power: 0.9 });
      }

      let p = 0;
      for (let j = 0; j < VH; j++) {
        const ty = y0 + j;
        for (let i = 0; i < VW; i++) {
          const tx = x0 + i;
          let lum = 0.05;

          if (inBounds(tx, ty)) {
            const sy = surfaceY[tx];
            if (ty < sy) {
              lum = bright;
            } else if (ty < sy + 4) {
              lum = Math.max(lum, bright * (1 - (ty - sy) / 4));
            }
            if (grid[idx(tx, ty)] === LAVA) lum = 1.0;
            else if (ty >= 56 && ty <= 61) {
              // Subtle lava glow nearby
              if (getTile(tx, Math.min(MH - 1, ty + 2)) === LAVA || getTile(tx, Math.min(MH - 1, ty + 3)) === LAVA) {
                lum = Math.max(lum, 0.55);
              }
            }
          } else {
            lum = bright;
          }

          // Point light contributions
          if (lum < 0.99) {
            for (let k = 0; k < lights.length; k++) {
              const l = lights[k];
              const dx = tx + 0.5 - l.tx;
              const dy = ty + 0.5 - l.ty;
              const d2 = dx * dx + dy * dy;
              const r2 = l.r * l.r;
              if (d2 < r2) {
                const c = (1 - Math.sqrt(d2) / l.r) * l.power;
                if (c > lum) lum = c;
              }
            }
          }

          const dark = G.clamp(1 - lum, 0, 0.90);
          data[p++] = 7;
          data[p++] = 10;
          data[p++] = 22;
          data[p++] = Math.round(dark * 255);
        }
      }

      lightCtx.putImageData(lightImg, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      const offX = -(camX - x0 * T);
      const offY = -(camY - y0 * T);
      ctx.drawImage(lightCv, offX, offY, VW * T, VH * T);
      ctx.restore();
    }

    // --------------------------------------------------------- main draw
    function draw(ctx) {
      drawSkyAndParallax(ctx);

      const x0 = Math.max(0, Math.floor(camX / T));
      const y0 = Math.max(0, Math.floor(camY / T));
      const x1 = Math.min(MW - 1, x0 + VW - 1);
      const y1 = Math.min(MH - 1, y0 + VH - 1);

      // Background walls (house & caves)
      for (let ty = y0; ty <= y1; ty++) {
        const sy = Math.round(ty * T - camY);
        for (let tx = x0; tx <= x1; tx++) {
          const w = bgWall[idx(tx, ty)];
          if (!w) continue;
          const sx = Math.round(tx * T - camX);
          if (w === 3) {
            ctx.fillStyle = (tx + ty) % 2 ? '#593a1e' : '#4f331a';
            ctx.fillRect(sx, sy, T, T);
            // House window
            if (tx >= HOUSE_X1 + 6 && tx <= HOUSE_X1 + 8 && ty >= HOUSE_Y - 4 && ty <= HOUSE_Y - 3) {
              ctx.fillStyle = isNight() ? '#1e2c54' : '#8ad4ff';
              ctx.fillRect(sx + 2, sy + 2, T - 4, T - 4);
              ctx.fillStyle = '#3d2612';
              ctx.fillRect(sx + 7, sy, 2, T);
              ctx.fillRect(sx, sy + 7, T, 2);
            }
          } else if (grid[idx(tx, ty)] === AIR) {
            ctx.fillStyle = w === 1 ? '#3b281c' : '#2d313c';
            ctx.fillRect(sx, sy, T, T);
          }
        }
      }

      // Surface trees (behind player)
      for (const tr of trees) {
        const sx = Math.round(tr.tx * T - camX);
        if (sx < -40 || sx > G.W + 40) continue;
        const baseY = Math.round(tr.ty * T - camY);
        const th = tr.h * T;
        ctx.fillStyle = '#6b4226';
        ctx.fillRect(sx + 4, baseY - th, 8, th);
        ctx.fillStyle = '#52321b';
        ctx.fillRect(sx + 9, baseY - th, 3, th);
        ctx.fillStyle = tr.hue;
        ctx.fillRect(sx - 10, baseY - th - 16, 36, 20);
        ctx.fillRect(sx - 4, baseY - th - 26, 24, 14);
        ctx.fillStyle = G.shade(tr.hue, 22);
        ctx.fillRect(sx - 6, baseY - th - 14, 14, 6);
      }

      // Flowers
      for (const fl of flowers) {
        const sx = Math.round(fl.tx * T - camX);
        if (sx < -16 || sx > G.W + 16) continue;
        const sy = Math.round(fl.ty * T - camY);
        ctx.fillStyle = '#2d823b';
        ctx.fillRect(sx + 7, sy - 6, 2, 6);
        ctx.fillStyle = fl.color;
        ctx.fillRect(sx + 5, sy - 9, 6, 4);
      }

      // Solid & liquid tiles
      for (let ty = y0; ty <= y1; ty++) {
        const sy = Math.round(ty * T - camY);
        for (let tx = x0; tx <= x1; tx++) {
          drawTile(ctx, tx, ty, Math.round(tx * T - camX), sy);
        }
      }

      // Subtle sparkle on buried rolls so attentive players spot dirt secrets
      for (const r of rolls) {
        if (!r.collected && r.buried) {
          const sx = r.x - camX, sy = r.y - camY;
          if (sx > -20 && sx < G.W + 20 && sy > -20 && sy < G.H + 20) {
            const a = 0.25 + 0.3 * Math.sin(elapsed * 4 + r.tx);
            ctx.fillStyle = `rgba(255,235,160,${a.toFixed(2)})`;
            ctx.fillRect(Math.round(sx - 2), Math.round(sy - 2), 4, 4);
          }
        }
      }

      // Torches
      for (const tc of torches) {
        const sx = Math.round(tc.tx * T - camX);
        const sy = Math.round(tc.ty * T - camY);
        if (sx < -20 || sx > G.W + 20 || sy < -20 || sy > G.H + 20) continue;
        ctx.fillStyle = '#6e4520';
        ctx.fillRect(sx + 6, sy + 6, 4, 10);
        const f = Math.sin(elapsed * 14 + tc.tx) > 0 ? 1 : 0;
        ctx.fillStyle = '#ff8811';
        ctx.fillRect(sx + 5, sy + 1 - f, 6, 6);
        ctx.fillStyle = '#ffee66';
        ctx.fillRect(sx + 6, sy + 3 - f, 4, 3);
      }

      // Wooden direction sign outside house pointing up-right to Sky Island
      {
        const sx = Math.round((HOUSE_X2 + 3) * T - camX);
        const sy = Math.round(HOUSE_Y * T - camY);
        ctx.fillStyle = '#6e4520';
        ctx.fillRect(sx + 6, sy - 18, 4, 18);
        ctx.fillStyle = '#a66e38';
        ctx.fillRect(sx - 4, sy - 24, 24, 10);
        G.text('SKY↗', sx + 8, sy - 22, { size: 6, align: 'center', color: '#fff3c4', shadow: false, ctx });
      }

      // Workbench inside house
      {
        const wx = Math.round(WORKBENCH_TX * T - camX);
        const wy = Math.round(HOUSE_Y * T - camY);
        ctx.fillStyle = '#a66e38';
        ctx.fillRect(wx - 6, wy - 14, 28, 5);
        ctx.fillStyle = '#6e4520';
        ctx.fillRect(wx - 4, wy - 9, 4, 9);
        ctx.fillRect(wx + 16, wy - 9, 4, 9);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(wx - 2, wy - 7, 20, 3);
        // Little anvil/hammer detail
        ctx.fillStyle = '#cfd8e3';
        ctx.fillRect(wx + 2, wy - 17, 6, 3);
        ctx.fillStyle = '#d97b34';
        ctx.fillRect(wx + 11, wy - 16, 4, 2);

        if (canCraftHook()) {
          const bob = Math.sin(elapsed * 6) * 3;
          G.text('[UP+X] CRAFT!', wx + 8, wy - 36 + bob, { size: 8, align: 'center', color: '#7ef0ff', ctx });
        } else if (nearWorkbench() && !inv.hasHook) {
          G.text('WORKBENCH', wx + 8, wy - 30, { size: 7, align: 'center', color: '#ffe9b0', ctx });
        }
      }

      // Circe sleeping on a cozy rug inside the house
      {
        const cx = Math.round(CIRCE_TX * T - camX);
        const cy = Math.round(HOUSE_Y * T - camY);
        ctx.fillStyle = '#9e3b47';
        ctx.fillRect(cx - 18, cy - 3, 36, 3);
        G.drawCat(ctx, cx, cy - 2, { who: 'circe', pose: 'sleep', facing: 1, t: elapsed, scale: 1.6 });
        if (catBubbleT > 0) {
          G.text('mrrp! ♥', cx, cy - 26, { size: 8, align: 'center', color: '#ffb3c6', ctx });
        }
      }

      // Lillian ("The Guide") inside house
      {
        const lx = Math.round(LILLIAN_TX * T + 8 - camX);
        const ly = Math.round(HOUSE_Y * T - camY);
        G.drawPerson(ctx, lx, ly, {
          who: 'lillian',
          facing: player.x < LILLIAN_TX * T ? -1 : 1,
          t: elapsed,
          scale: 2,
          wave: nearLillian(),
          label: 'Lillian'
        });
      }

      // Rolls (unburied)
      for (const r of rolls) {
        if (r.collected || r.buried) continue;
        const sx = r.x - camX, sy = r.y - camY;
        if (sx < -24 || sx > G.W + 24 || sy < -24 || sy > G.H + 24) continue;
        G.drawRoll(ctx, sx, sy, { golden: false, t: elapsed + r.tx, scale: 1.8 });
      }

      // Golden Roll
      if (goldenRoll && !goldenRoll.collected) {
        const gx = goldenRoll.x - camX, gy = goldenRoll.y - camY;
        if (gx > -40 && gx < G.W + 40 && gy > -40 && gy < G.H + 40) {
          G.drawRoll(ctx, gx, gy, { golden: true, t: elapsed, scale: 2.2 });
        }
      }

      // Glowing Red Card Piece on Sky Island
      if (cardPiece && !cardPiece.collected) {
        const px = Math.round(cardPiece.x - camX);
        const py = Math.round(cardPiece.y - camY + Math.sin(elapsed * 3.5) * 5);
        // Radiant aura
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.18 * Math.sin(elapsed * 5);
        ctx.fillStyle = '#ff4455';
        ctx.beginPath(); ctx.arc(px, py, 24, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // Torn red Christmas card fragment
        ctx.fillStyle = '#d92638';
        ctx.fillRect(px - 10, py - 13, 20, 26);
        ctx.fillStyle = '#ff6b78';
        ctx.fillRect(px - 8, py - 11, 16, 22);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(px - 2, py - 11, 4, 22);
        ctx.fillRect(px - 8, py - 2, 16, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 4, py - 8, 3, 3);
        G.text('CARD PIECE', px, py - 28, { size: 8, align: 'center', color: '#ffe570', ctx });
      }

      // Mining cursor highlight & crack overlay
      const aimTgt = G.input.down('action') ? (mine.tx >= 0 ? mine : findMineTarget()) : findMineTarget();
      if (aimTgt && aimTgt.tx >= 0) {
        const mx = Math.round(aimTgt.tx * T - camX);
        const my = Math.round(aimTgt.ty * T - camY);
        ctx.strokeStyle = G.input.down('action') ? '#ffe570' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = G.input.down('action') ? 2 : 1;
        ctx.strokeRect(mx + 0.5, my + 0.5, T - 1, T - 1);

        if (mine.tx === aimTgt.tx && mine.ty === aimTgt.ty && mine.progress > 0.05) {
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          const stage = Math.min(3, Math.ceil(mine.progress * 3));
          ctx.fillRect(mx + 4, my + 6, 4, 2);
          ctx.fillRect(mx + 7, my + 8, 2, 4);
          if (stage >= 2) {
            ctx.fillRect(mx + 2, my + 10, 5, 2);
            ctx.fillRect(mx + 10, my + 3, 3, 4);
          }
          if (stage >= 3) {
            ctx.fillRect(mx + 3, my + 3, 4, 3);
            ctx.fillRect(mx + 9, my + 10, 5, 3);
          }
        }
      }

      // Enemies
      for (const e of enemies) {
        const ex = Math.round(e.x - camX), ey = Math.round(e.y - camY);
        if (ex < -40 || ex > G.W + 40 || ey < -40 || ey > G.H + 40) continue;
        if (e.type === 'slime') {
          const pal = e.flash > 0
            ? { B: '#fff', L: '#fff', D: '#fff', E: '#fff' }
            : (e.color === 'blue'
              ? { B: '#3498db', L: '#85c1e9', D: '#1b4f72', E: '#111' }
              : { B: '#2ecc71', L: '#82e0aa', D: '#196f3d', E: '#111' });
          const key = e.flash > 0 ? 'slime_w' : 'slime_' + e.color;
          G.drawSprite(ctx, G.makeSprite(key, SLIME_SPR, pal), ex, ey, 2, false);
        } else if (e.type === 'zombie') {
          const pal = e.flash > 0
            ? { G: '#fff', E: '#fff', T: '#fff', P: '#fff', D: '#fff' }
            : { G: '#6b9e56', E: '#cc2222', T: '#4a5c78', P: '#3b3228', D: '#222' };
          G.drawSprite(ctx, G.makeSprite(e.flash > 0 ? 'zomb_w' : 'zomb', ZOMBIE_SPR, pal), ex, ey, 2.8, e.facing < 0);
        } else if (e.type === 'eye') {
          const pal = e.flash > 0
            ? { R: '#fff', W: '#fff', B: '#fff', K: '#fff' }
            : { R: '#c0392b', W: '#f4f6f7', B: '#e74c3c', K: '#111' };
          G.drawSprite(ctx, G.makeSprite(e.flash > 0 ? 'eye_w' : 'eye', EYE_SPR, pal), ex, ey, 2.2, e.facing < 0);
        }
      }

      // Grappling Hook chain & claw
      if (hook.state !== 'idle') {
        const px = player.x - camX;
        const py = player.y - player.h * 0.55 - camY;
        const hx = hook.x - camX;
        const hy = hook.y - camY;
        ctx.strokeStyle = '#9db4cc';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.fillStyle = '#e8f4ff';
        ctx.fillRect(Math.round(hx - 4), Math.round(hy - 4), 8, 8);
      }

      // Ryan
      const rx = Math.round(player.x - camX);
      const ry = Math.round(player.y - camY);
      const st = player.swingT > 0 ? 'attack'
        : hook.state === 'latched' ? 'dash'
        : !player.onGround ? (player.vy < 0 ? 'jump' : 'fall')
        : Math.abs(player.vx) > 15 ? 'run' : 'idle';
      const blink = player.invuln > 0 && Math.floor(elapsed * 18) % 2 === 0;
      G.drawRyan(ctx, rx, ry, { facing: player.facing, state: st, t: elapsed, scale: 2, alpha: blink ? 0.45 : 1 });

      // Pickaxe swing visual
      if (player.swingT > 0) {
        const k = 1 - player.swingT / 0.22; // 0..1
        const ang = (-1.2 + k * 2.1) * player.facing;
        ctx.save();
        ctx.translate(rx + player.facing * 4, ry - 22);
        ctx.rotate(ang);
        // Handle
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(-2, -20, 4, 20);
        // Pickaxe head
        ctx.fillStyle = '#c8d6e5';
        ctx.fillRect(-10, -23, 20, 4);
        ctx.fillStyle = '#eef5ff';
        ctx.fillRect(-8, -24, 16, 2);
        ctx.restore();
      }

      // Particles
      particles.draw(ctx, camX, camY);

      // Underground & night lighting overlay
      drawLighting(ctx, x0, y0);

      // Floating popups (drawn above lighting so always readable)
      for (const pop of popups) {
        const a = G.clamp(pop.t / 0.4, 0, 1);
        G.text(pop.text, pop.x - camX, pop.y - camY, { size: 9, align: 'center', color: pop.color, alpha: a, ctx });
      }
    }

    // --------------------------------------------------------- UI (unshaken)
    function drawUI(ctx) {
      // Lillian speech bubble (when Ryan is near her)
      if (nearLillian() && !completed) {
        const lx = LILLIAN_TX * T + 8 - camX;
        const ly = (HOUSE_Y - 2.6) * T - camY;
        G.drawSpeech(ctx, lx, ly, getLillianDialogue(), { size: 9, maxWidth: 270 });
      }

      // Terraria-style 5-slot Hotbar (top-center)
      const slotW = 82, slotH = 38, gap = 6;
      const totalW = 5 * slotW + 4 * gap;
      const hx0 = Math.round((G.W - totalW) / 2);
      const hy0 = 6;

      const slots = [
        { label: 'PICK', val: 'X/J', col: '#c8d6e5', done: false, type: 'pick' },
        { label: 'COPPER', val: `${inv.copper}/${dcfg.copper}`, col: '#f2a457', done: inv.hasHook || inv.copper >= dcfg.copper, type: 'ore' },
        { label: 'IRON', val: `${inv.iron}/${dcfg.iron}`, col: '#dde6ef', done: inv.hasHook || inv.iron >= dcfg.iron, type: 'ore' },
        { label: 'GOLD', val: `${inv.gold}/${dcfg.gold}`, col: '#ffe570', done: inv.hasHook || inv.gold >= dcfg.gold, type: 'ore' },
        inv.hasHook
          ? { label: 'HOOK', val: 'C/SHFT', col: '#7ef0ff', done: true, type: 'hook' }
          : { label: 'DIRT', val: `x${inv.dirt}`, col: '#a66e38', done: false, type: 'dirt' }
      ];

      slots.forEach((s, i) => {
        const sx = hx0 + i * (slotW + gap);
        ctx.fillStyle = s.done ? 'rgba(35, 92, 68, 0.82)' : 'rgba(32, 48, 96, 0.80)';
        ctx.fillRect(sx, hy0, slotW, slotH);
        ctx.strokeStyle = i === 0 || (s.type === 'hook') ? '#ffe570' : (s.done ? '#6fd36f' : '#6e8ce0');
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, hy0 + 1, slotW - 2, slotH - 2);

        // Mini icon
        if (s.type === 'pick') {
          ctx.fillStyle = '#8b5a2b'; ctx.fillRect(sx + 10, hy0 + 16, 3, 12);
          ctx.fillStyle = '#c8d6e5'; ctx.fillRect(sx + 5, hy0 + 13, 13, 4);
        } else if (s.type === 'hook') {
          ctx.fillStyle = '#7ef0ff'; ctx.fillRect(sx + 7, hy0 + 13, 10, 4);
          ctx.fillRect(sx + 10, hy0 + 17, 4, 10);
        } else {
          ctx.fillStyle = s.col; ctx.fillRect(sx + 7, hy0 + 14, 11, 11);
          ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(sx + 8, hy0 + 15, 4, 4);
        }

        G.text(s.label, sx + 22, hy0 + 6, { size: 7, color: '#cfe0ff', ctx });
        G.text(s.val, sx + 22, hy0 + 19, { size: 8, color: s.done ? '#8dff9b' : '#ffffff', ctx });
      });

      // Terraria Red Hearts (top-right, under difficulty label; wraps at 10 per row)
      const hSpr = G.makeSprite('t_heart', HEART_SPR, { R: '#e63946', L: '#ff99a8', B: '#ff5c6c', D: '#8c1d28' });
      const eSpr = G.makeSprite('t_heart_e', HEART_EMPTY_SPR, { D: '#3a2228' });
      const heartStep = 18;
      for (let i = 0; i < player.maxHp; i++) {
        const row = Math.floor(i / 10);
        const col = i % 10;
        const hx = G.W - 18 - col * heartStep;
        const hy = 46 + row * 18;
        G.drawSprite(ctx, i < player.hp ? hSpr : eSpr, hx, hy, 2, false);
      }

      // Day/Night status indicator under hearts
      const phaseTxt = isNight() ? '☾ NIGHT' : '☀ DAY';
      const phaseCol = isNight() ? '#9bb8ff' : '#ffe570';
      G.text(phaseTxt, G.W - 12, player.maxHp > 10 ? 72 : 54, { size: 8, align: 'right', color: phaseCol, ctx });

      // Kid-Mode Step-by-Step Guide (replaces small bottom-left hint in Super Easy)
      if (diff.kidMode && !completed) {
        if (inv.hasHook) {
          G.drawKidGuide(
            ctx,
            'Step 3: Climb the clouds (SPACE to jump, C to grapple) to grab the red card!',
            cardPiece.x, cardPiece.y, camX, camY
          );
        } else if (canCraftHook()) {
          G.drawKidGuide(
            ctx,
            'Step 2: Walk back to Lillian and press UP + X to craft!',
            WORKBENCH_TX * T + 8, (HOUSE_Y - 1) * T, camX, camY
          );
        } else {
          // Point directly at the surface ore right of the house (fallback to nearest scan if already mined)
          let wantTile = COPPER, oreName = 'Copper', surfTx = 111;
          if (inv.copper >= dcfg.copper) {
            if (inv.iron < dcfg.iron) { wantTile = IRON; oreName = 'Iron'; surfTx = 114; }
            else { wantTile = GOLD; oreName = 'Gold'; surfTx = 117; }
          }
          let bestX = surfTx * T + 8;
          let bestY = (HOUSE_Y - 1) * T + 8;
          if (grid[idx(surfTx, HOUSE_Y - 1)] !== wantTile && grid[idx(surfTx, HOUSE_Y)] !== wantTile) {
            let bestD = Infinity;
            const ptx = Math.floor(player.x / T), pty = Math.floor(player.y / T);
            for (let ty = Math.max(0, pty - 16); ty <= Math.min(MH - 1, pty + 16); ty++) {
              for (let tx = Math.max(0, ptx - 32); tx <= Math.min(MW - 1, ptx + 32); tx++) {
                if (grid[idx(tx, ty)] === wantTile) {
                  const wx = tx * T + 8, wy = ty * T + 8;
                  const d = G.dist(player.x, player.y - 16, wx, wy);
                  if (d < bestD) { bestD = d; bestX = wx; bestY = wy; }
                }
              }
            }
          }
          G.drawKidGuide(
            ctx,
            'Step 1: Walk RIGHT -> and hold X to dig the shiny ' + oreName + ' ore!',
            bestX, bestY, camX, camY
          );
        }
      } else {
        // Bottom-left objective hint
        let hint = 'Dig caves for Copper, Iron & Gold!';
        if (inv.hasHook) hint = 'Head right & press C / Shift to grapple up to the Sky Island!';
        else if (canCraftHook()) hint = 'Return to the Workbench & press UP + X to craft Grappling Hook!';
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(8, G.H - 26, Math.min(G.W - 16, G.measure(hint, 9) + 18), 20);
        G.text(hint, 16, G.H - 20, { size: 9, color: '#ffe9b0', ctx });
      }
    }

    // --------------------------------------------------------- scene lifecycle
    return {
      enter() {
        G.music.play('dig_day');
        // Debug hooks for testing
        G.debug = {
          giveOre: () => {
            inv.copper = Math.max(inv.copper, dcfg.copper);
            inv.iron = Math.max(inv.iron, dcfg.iron);
            inv.gold = Math.max(inv.gold, dcfg.gold);
            inv.dirt = 30;
            return { ...inv };
          },
          giveHook: () => { inv.hasHook = true; return true; },
          teleport: (tx, ty) => { player.x = tx * T + 8; player.y = ty * T; player.vx = 0; player.vy = 0; },
          toHouse: () => { player.x = WORKBENCH_TX * T + 8; player.y = HOUSE_Y * T; player.vx = 0; player.vy = 0; },
          toIsland: () => { player.x = (ISLAND_X1 + 6) * T; player.y = ISLAND_Y * T; player.vx = 0; player.vy = 0; },
          toGolden: () => { player.x = GR_X * T + 8; player.y = GR_Y * T; player.vx = 0; player.vy = 0; },
          setNight: () => { timeOfDay = 0.72; },
          setDay: () => { timeOfDay = 0.15; },
          god: (v = true) => { player.god = !!v; return player.god; },
          craft: () => craftHook(),
          info: () => ({
            tx: Math.floor(player.x / T), ty: Math.floor(player.y / T),
            hp: player.hp, maxHp: player.maxHp, inv: { ...inv },
            enemies: enemies.length, night: isNight(), completed,
            rollsCollected: rolls.filter((r) => r.collected).length,
            goldenCollected: goldenRoll.collected
          })
        };
      },
      update,
      draw,
      drawUI,
      exit() {
        G.music.stop();
      }
    };
  }

  G.registerWorld({
    index: 0,
    id: 'dig',
    name: 'The Dig',
    subtitle: 'Dig deep. Craft smart. Survive the night.',
    color: '#2b5a2b',
    controls: [
      'Arrows / WASD: Move & aim pickaxe',
      'Space / Z: Jump',
      'Hold X / J: Mine tiles & swing pickaxe',
      'Up + X / J at Workbench: Craft Grappling Hook',
      'C / Shift / K: Place Dirt (or Grappling Hook once crafted!)'
    ],
    hud: true,
    create: createWorld1
  });
})();
