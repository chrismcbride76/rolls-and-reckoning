// =====================================================================
//  WORLD 2: THE SUMMIT — Celeste homage
//  Screen-by-screen mountain climb with tight 8-way air dash, wall-jump,
//  stamina climb, crumbling blocks, dash crystals, springs, zip-movers,
//  wind, trailing Rolls, Golden Roll side room, Aspen & Ellen.
// =====================================================================
(function () {
  const T = 20;           // 48 x 27 tiles = 960 x 540 exact
  const COLS = 48;
  const ROWS = 27;

  // ------------------------------------------------------------ music
  // Original gentle-but-driving climbing theme (A minor / F / C / G)
  G.music.define('summit', {
    bpm: 132,
    div: 2,
    channels: [
      {
        wave: 'triangle', vol: 0.075,
        notes:
          'E5 . C5 . A4 . B4 C5  D5 . B4 . G4 . A4 B4  ' +
          'C5 . A4 . F4 . G4 A4  B4 - - . G4 . A4 B4  ' +
          'E5 . G5 . E5 . D5 C5  D5 . F5 . D5 . C5 B4  ' +
          'C5 . E5 . A5 . G5 E5  B4 - - . E5 . D5 B4'
      },
      {
        wave: 'sine', vol: 0.05,
        notes:
          'A3 - - - E4 - - -  G3 - - - D4 - - -  ' +
          'F3 - - - C4 - - -  E3 - - - B3 - - -  ' +
          'A3 - - - E4 - - -  D3 - - - A3 - - -  ' +
          'F3 - - - C4 - - -  E3 - - - G#3 - - -'
      },
      {
        wave: 'triangle', vol: 0.065,
        notes:
          'A2 . A2 . E3 . A2 .  G2 . G2 . D3 . G2 .  ' +
          'F2 . F2 . C3 . F2 .  E2 . E2 . B2 . E2 .  ' +
          'A2 . A2 . E3 . A2 .  D2 . D2 . A2 . D2 .  ' +
          'F2 . F2 . C3 . F2 .  E2 . E2 . B2 . E2 .'
      },
      {
        wave: 'noise', vol: 0.022,
        notes:
          'k . h . s . h .  k . h k s . h .  ' +
          'k . h . s . h .  k . h . s h h .'
      }
    ]
  });

  // Extra subtle SFX for Summit
  G.SFX.crystal = () => {
    G.audio.tone({ type: 'triangle', f: 740, f2: 1180, dur: 0.14, vol: 0.11 });
    G.audio.tone({ type: 'sine', f: 1480, dur: 0.12, vol: 0.08, delay: 0.04 });
  };
  G.SFX.zip = () => {
    G.audio.noise({ dur: 0.14, vol: 0.12, f: 1400, filter: 'bandpass' });
    G.audio.tone({ type: 'sawtooth', f: 180, f2: 340, dur: 0.12, vol: 0.07 });
  };
  G.SFX.rollTouch = () => {
    G.audio.tone({ type: 'triangle', f: 660, f2: 990, dur: 0.1, vol: 0.09 });
  };

  // ------------------------------------------------------------ room builder helper
  function blankGrid() {
    const g = [];
    for (let r = 0; r < ROWS; r++) g.push(new Array(COLS).fill('.'));
    return g;
  }
  function fillRect(g, x, y, w, h, ch) {
    for (let r = y; r < y + h; r++) {
      if (r < 0 || r >= ROWS) continue;
      for (let c = x; c < x + w; c++) {
        if (c < 0 || c >= COLS) continue;
        g[r][c] = ch;
      }
    }
  }
  function put(g, x, y, ch) {
    if (y >= 0 && y < ROWS && x >= 0 && x < COLS) g[y][x] = ch;
  }
  function borderRoom(g) {
    fillRect(g, 0, 0, COLS, 2, '#');
    fillRect(g, 0, ROWS - 2, COLS, 2, '#');
    fillRect(g, 0, 0, 2, ROWS, '#');
    fillRect(g, COLS - 2, 0, 2, ROWS, '#');
  }
  function openLeft(g, rTop, rBot) { fillRect(g, 0, rTop, 2, rBot - rTop + 1, '.'); }
  function openRight(g, rTop, rBot) { fillRect(g, COLS - 2, rTop, 2, rBot - rTop + 1, '.'); }
  function openTop(g, cLeft, cRight) { fillRect(g, cLeft, 0, cRight - cLeft + 1, 2, '.'); }
  function openBottom(g, cLeft, cRight) {
    fillRect(g, cLeft, ROWS - 2, cRight - cLeft + 1, 2, '.');
    // One-way bridge across bottom entry so Ryan lands safely after rising in
    fillRect(g, cLeft, ROWS - 2, cRight - cLeft + 1, 1, '-');
  }

  // Build all rooms for the current difficulty
  function buildWorldRooms(diffId) {
    const isHard = diffId === 'hard' || diffId === 'steel';
    const isEasy = diffId === 'easy' || diffId === 'supereasy';
    const rooms = [];

    const addRoom = (def) => {
      const g = blankGrid();
      borderRoom(g);
      def.build(g, { isHard, isEasy });
      // Convert Easy-removable spikes 'e' -> '.' on Easy, '^' otherwise
      if (isEasy) {
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++)
            if (g[r][c] === 'e') g[r][c] = '.';
      } else {
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++)
            if (g[r][c] === 'e') g[r][c] = '^';
      }
      rooms.push({
        id: def.id,
        num: def.num,
        title: def.title,
        gx: def.gx,
        gy: def.gy,
        grid: g,
        spawn: def.spawn || { tx: 4, ty: 23 },
        movers: def.movers || [],
        wind: def.wind || null,
        npcs: def.npcs || [],
        isSummit: !!def.isSummit,
        isGolden: !!def.isGolden
      });
    };

    // =================================================================
    // SUPER EASY (KID MODE) — 4 super friendly horizontal rooms!
    // Base Camp -> First Steps -> Aspen's Ledge -> The Summit
    // =================================================================
    if (diffId === 'supereasy') {
      // Room 1: Base Camp — gentle hops right
      addRoom({
        id: 'base_camp', num: '01', title: 'BASE CAMP', gx: 0, gy: 0,
        spawn: { tx: 5, ty: 22 },
        build(g) {
          openRight(g, 18, 22);
          fillRect(g, 0, 23, 16, 4, '#');          // starting ground
          fillRect(g, 19, 21, 8, 6, '#');          // gentle step up (3-tile gap)
          put(g, 22, 18, 'R');                     // fun easy Roll!
          fillRect(g, 30, 20, 7, 7, '#');          // next wide ledge
          fillRect(g, 40, 23, 8, 4, '#');          // exit floor
        }
      });

      // Room 2: First Steps — bouncy springs & dash crystal!
      addRoom({
        id: 'first_steps', num: '02', title: 'FIRST STEPS', gx: 1, gy: 0,
        spawn: { tx: 3, ty: 22 },
        build(g) {
          openLeft(g, 18, 22);
          openRight(g, 16, 20);
          fillRect(g, 0, 23, 12, 4, '#');
          put(g, 9, 22, 'S');                      // bouncy spring!
          fillRect(g, 15, 17, 9, 10, '#');         // high safe island
          put(g, 19, 14, 'R');
          put(g, 27, 16, 'D');                     // dash crystal!
          fillRect(g, 30, 19, 7, 8, '#');          // landing island
          fillRect(g, 40, 21, 8, 6, '#');          // exit floor
        }
      });

      // Room 3: Aspen's Ledge — cozy cat stop!
      addRoom({
        id: 'aspens_ledge', num: '03', title: "ASPEN'S LEDGE", gx: 2, gy: 0,
        spawn: { tx: 3, ty: 20 },
        npcs: [
          { type: 'aspen', tx: 22, ty: 19, text: 'mrrp! Go right!' },
          { type: 'lantern', tx: 19, ty: 19 }
        ],
        build(g) {
          openLeft(g, 16, 20);
          openRight(g, 16, 20);
          fillRect(g, 0, 21, 48, 6, '#');          // continuous cozy safe floor!
          fillRect(g, 17, 19, 10, 2, '#');         // Aspen's little platform
          put(g, 34, 17, 'R');
        }
      });

      // Room 4: The Summit — Ellen & the red Card Piece!
      addRoom({
        id: 'the_summit', num: '04', title: 'THE SUMMIT', gx: 3, gy: 0,
        spawn: { tx: 4, ty: 20 },
        isSummit: true,
        npcs: [
          { type: 'campfire', tx: 31, ty: 19 },
          { type: 'ellen', tx: 35, ty: 19, text: 'RYAN! You made it!!' },
          { type: 'card', tx: 28, ty: 17 }
        ],
        build(g) {
          fillRect(g, 0, 0, COLS, ROWS, '.');
          fillRect(g, 0, 21, 20, 6, '#');
          fillRect(g, 20, 20, 8, 7, '#');
          fillRect(g, 28, 19, 20, 8, '#');
        }
      });

      return rooms;
    }

    // =================================================================
    // ROOM 0 (0, 0) — BASE CAMP
    // Teaches: run, jump, grab/climb, air dash. Optional Roll #1 high-mid.
    // Right exit: rows 19..23 (floor 24)
    // =================================================================
    addRoom({
      id: 'base_camp', num: '01', title: 'BASE CAMP', gx: 0, gy: 0,
      spawn: { tx: 5, ty: 23 },
      npcs: [
        { type: 'sign', tx: 8, ty: 24, text: 'Arrows/WASD move  Space jump  C/Shift dash  Hold X climb' }
      ],
      build(g) {
        openRight(g, 19, 23);
        fillRect(g, 0, 24, 15, 3, '#');          // starting ground
        // Small gap (4 tiles, easy jump)
        fillRect(g, 19, 22, 7, 5, '#');          // step 1
        // Wall to climb or dash up (6 tiles high -> easy climb/wall-jump/dash)
        fillRect(g, 29, 17, 6, 10, '#');         // mid pillar
        // Optional Roll #1 on high-left floating ledge (reachable by jumping + up-left dash from pillar)
        fillRect(g, 16, 11, 5, 2, '#');
        put(g, 18, 9, 'R');
        // Bridge / gap to exit
        fillRect(g, 38, 20, 4, 2, '#');
        fillRect(g, 42, 24, 6, 3, '#');          // exit floor
        // Decorative snow-covered stone arch on left
        fillRect(g, 2, 16, 4, 2, '#');
      }
    });

    // =================================================================
    // ROOM 1 (1, 0) — FIRST STEPS
    // Introduces: spikes + crumbling blocks. Optional Roll #2 in upper alcove.
    // Left: 19..23 (floor 24) | Right: 18..22 (floor 23)
    // =================================================================
    addRoom({
      id: 'first_steps', num: '02', title: 'FIRST STEPS', gx: 1, gy: 0,
      spawn: { tx: 3, ty: 23 },
      build(g) {
        openLeft(g, 19, 23);
        openRight(g, 18, 22);
        fillRect(g, 0, 24, 9, 3, '#');
        // Spike pit floor
        fillRect(g, 9, 25, 31, 2, '#');
        fillRect(g, 9, 24, 31, 1, 'e');          // spikes on Normal+
        // Crumbling stepping stones (gaps of 4 tiles — easy jump!)
        fillRect(g, 12, 21, 3, 1, 'C');
        fillRect(g, 19, 19, 3, 1, 'C');
        // Safe mid island
        fillRect(g, 26, 19, 5, 6, '#');
        put(g, 28, 18, 'e');
        // Optional Roll #2 high above mid island (jump + up dash to upper ledge)
        fillRect(g, 21, 10, 6, 2, '#');
        put(g, 23, 8, 'R');
        fillRect(g, 31, 13, 3, 1, '-');          // helper landing shelf
        // Final crumble bridge to exit
        fillRect(g, 35, 20, 3, 1, 'C');
        fillRect(g, 40, 23, 8, 4, '#');
      }
    });

    // =================================================================
    // ROOM 2 (2, 0) — CRYSTAL ASCENT
    // Introduces: Dash Refill Crystals + vertical climb. Roll #3 on left shelf.
    // Left: 18..22 (floor 23) | Top: cols 37..42
    // =================================================================
    addRoom({
      id: 'crystal_ascent', num: '03', title: 'CRYSTAL ASCENT', gx: 2, gy: 0,
      spawn: { tx: 3, ty: 22 },
      build(g) {
        openLeft(g, 18, 22);
        openTop(g, 37, 42);
        fillRect(g, 0, 23, 11, 4, '#');
        // Spiky floor across pit
        fillRect(g, 11, 24, 35, 1, '^');
        // First dash crystal across pit to mid pillar
        put(g, 15, 19, 'D');
        fillRect(g, 20, 19, 6, 6, '#');
        // Vertical climb section on the right
        fillRect(g, 30, 15, 5, 2, '#');
        put(g, 28, 14, 'D');
        // Wall-jump / crystal chimney up to top exit (cols 37..42)
        fillRect(g, 33, 6, 2, 9, '#');           // left wall of chimney
        fillRect(g, 44, 2, 2, 18, '#');          // right wall
        put(g, 39, 17, 'D');
        fillRect(g, 36, 12, 4, 1, '-');          // mid rest bridge
        put(g, 40, 8, 'D');
        fillRect(g, 36, 5, 3, 1, '-');           // top launch bridge (5 tiles from top!)
        // Optional Roll #3 on high-left pocket (dash left from (30,15) via crystal)
        fillRect(g, 8, 9, 6, 2, '#');
        put(g, 19, 10, 'D');
        put(g, 11, 7, 'R');
        fillRect(g, 8, 11, 6, 1, 'v');
      }
    });

    // =================================================================
    // ROOM 3 (2, -1) — SPRING HOLLOW
    // Introduces: Springs + mid-mountain postcard sign. Roll #4 high center.
    // Bottom: cols 37..42 | Right: rows 15..19 (floor 20)
    // =================================================================
    addRoom({
      id: 'spring_hollow', num: '04', title: 'SPRING HOLLOW', gx: 2, gy: -1,
      spawn: { tx: 39, ty: 24 },
      npcs: [
        { type: 'sign', tx: 32, ty: 22, text: 'Mountain air. Rolls taste better up here.' }
      ],
      build(g) {
        openBottom(g, 37, 42);
        openRight(g, 15, 19);
        // Entry ledge on right-bottom
        fillRect(g, 29, 22, 8, 5, '#');
        fillRect(g, 43, 22, 3, 5, '#');
        // Left-going lower path to first spring
        fillRect(g, 17, 22, 8, 5, '#');
        fillRect(g, 25, 24, 4, 1, 'e');
        put(g, 19, 21, 'S');                     // spring launches up to row 14 ledge
        // Upper-left platform
        fillRect(g, 6, 15, 9, 2, '#');
        put(g, 8, 14, 'S');                      // spring launches up to row 8
        // High catwalk going right
        fillRect(g, 13, 9, 10, 2, '#');
        // Optional Roll #4 above a tricky spring/crystal gap
        put(g, 27, 8, 'D');
        put(g, 27, 5, 'R');
        fillRect(g, 24, 13, 6, 1, 'C');
        // Right descent / spring hop to exit (row 20)
        fillRect(g, 33, 14, 5, 2, '#');
        put(g, 35, 13, 'e');
        fillRect(g, 43, 20, 5, 7, '#');
        put(g, 35, 19, 'S');                     // backup spring from below!
        fillRect(g, 34, 20, 3, 2, '#');
      }
    });

    // =================================================================
    // ROOM 4 (3, -1) — ZIP CROSSING
    // Introduces: Zip-Mover Traffic Blocks! Roll #5 high over track.
    // Left: rows 15..19 (floor 20) | Top: cols 38..43
    // =================================================================
    addRoom({
      id: 'zip_crossing', num: '05', title: 'ZIP CROSSING', gx: 3, gy: -1,
      spawn: { tx: 3, ty: 19 },
      movers: [
        { x: 10, y: 19, w: 4, h: 2, tx: 22, ty: 19, speed: 340 },
        { x: 32, y: 18, w: 4, h: 2, tx: 32, ty: 7, speed: 300 }
      ],
      build(g) {
        openLeft(g, 15, 19);
        openTop(g, 38, 43);
        fillRect(g, 0, 20, 8, 7, '#');
        // Spiky floor across the whole chasm
        fillRect(g, 8, 24, 38, 1, '^');
        // Mid landing pillar between the two zip-movers
        fillRect(g, 27, 20, 4, 5, '#');
        // Optional Roll #5 floating high above first zip-mover
        put(g, 18, 11, 'R');
        put(g, 18, 14, 'D');
        // Top exit ledge (reached from second zip-mover going up to row 7)
        fillRect(g, 38, 6, 6, 1, '-');
        fillRect(g, 44, 6, 2, 19, '#');
        // Spike hazard on ceiling to watch out for
        fillRect(g, 14, 2, 12, 1, 'v');
      }
    });

    // =================================================================
    // ROOM 5 (3, -2) — ASPEN'S LEDGE (Mid-Mountain Rest + Golden Branch)
    // Aspen the cat ("mrrp.") + Golden Challenge exit LEFT + Main exit RIGHT.
    // Bottom: cols 38..43 | Left: rows 17..21 (floor 22) | Right: rows 17..21 (floor 22)
    // =================================================================
    addRoom({
      id: 'aspens_ledge', num: '06', title: "ASPEN'S LEDGE", gx: 3, gy: -2,
      spawn: { tx: 40, ty: 24 },
      npcs: [
        { type: 'aspen', tx: 22, ty: 19, text: 'mrrp.' },
        { type: 'lantern', tx: 19, ty: 19 },
        { type: 'sign', tx: 8, ty: 22, text: '<- GOLDEN ROLL CHALLENGE (Optional!)' }
      ],
      build(g) {
        openBottom(g, 38, 43);
        openLeft(g, 17, 21);
        openRight(g, 17, 21);
        // Safe cozy floor across the room
        fillRect(g, 0, 22, 38, 5, '#');
        fillRect(g, 44, 22, 4, 5, '#');
        // Raised stone ruins ledge for Aspen (open doorways on both sides!)
        fillRect(g, 17, 19, 10, 3, '#');
        fillRect(g, 16, 10, 2, 6, '#');          // ruined stone pillar top
        fillRect(g, 27, 12, 2, 4, '#');
        fillRect(g, 16, 10, 13, 1, '-');         // awning
      }
    });

    // =================================================================
    // ROOM G (2, -2) — THE BAKER'S GAUNTLET (Optional Golden Roll Side Room!)
    // Right: rows 17..21 (floor 22) — enter & exit right back to Aspen's Ledge.
    // Hard optional challenge: crumble + crystals + spikes -> Golden Roll!
    // =================================================================
    addRoom({
      id: 'golden_gauntlet', num: '★', title: "THE BAKER'S GAUNTLET", gx: 2, gy: -2,
      spawn: { tx: 44, ty: 21 },
      isGolden: true,
      build(g) {
        openRight(g, 17, 21);
        // Entry safe ledge on right
        fillRect(g, 41, 22, 7, 5, '#');
        // Spiky floor
        fillRect(g, 2, 24, 39, 1, '^');
        // Sequence going LEFT:
        // 1. Crumble step
        fillRect(g, 35, 20, 3, 1, 'C');
        // 2. Dash crystal over spike pillar
        fillRect(g, 29, 17, 2, 7, '#');
        put(g, 29, 16, '^'); put(g, 30, 16, '^');
        put(g, 30, 12, 'D');
        // 3. Mid crumble + crystal
        fillRect(g, 22, 16, 3, 1, 'C');
        put(g, 16, 14, 'D');
        // 4. Spike-lined vertical squeeze to Golden pedestal
        fillRect(g, 12, 17, 2, 7, '#');
        put(g, 12, 16, '^'); put(g, 13, 16, '^');
        fillRect(g, 3, 15, 6, 3, '#');           // Golden Roll safe platform!
        put(g, 5, 13, 'G');                      // THE GOLDEN ROLL!
        // Safe high return path back to Aspen's Ledge!
        put(g, 7, 14, 'S');                      // spring up to return catwalk
        fillRect(g, 10, 8, 28, 1, '-');          // one-way return catwalk
        fillRect(g, 39, 12, 5, 1, '-');          // drop down to exit
      }
    });

    // =================================================================
    // ROOM 6 (4, -2) — CRUMBLE SPIRE
    // Vertical ascent with crumbling ledges, springs, crystals. Roll #6 left alcove.
    // Left: rows 17..21 (floor 22) | Top: cols 38..43
    // =================================================================
    addRoom({
      id: 'crumble_spire', num: '07', title: 'CRUMBLE SPIRE', gx: 4, gy: -2,
      spawn: { tx: 3, ty: 21 },
      build(g) {
        openLeft(g, 17, 21);
        openTop(g, 38, 43);
        fillRect(g, 0, 22, 10, 5, '#');
        fillRect(g, 10, 24, 36, 1, '^');
        // Crumbling zigzag going up-right
        fillRect(g, 14, 20, 4, 1, 'C');
        fillRect(g, 22, 18, 4, 1, 'C');
        fillRect(g, 30, 19, 6, 6, '#');          // safe mid platform
        put(g, 33, 18, 'S');                     // spring up!
        // Upper shaft
        fillRect(g, 20, 12, 6, 2, '#');
        fillRect(g, 29, 11, 3, 1, 'C');
        put(g, 36, 10, 'D');
        fillRect(g, 39, 12, 5, 2, '#');
        put(g, 41, 11, 'S');                     // spring up to top exit!
        fillRect(g, 37, 6, 5, 1, '-');
        // Optional Roll #6 high-left alcove (dash left from (20,12))
        fillRect(g, 5, 10, 5, 2, '#');
        put(g, 13, 10, 'D');
        put(g, 7, 8, 'R');
        fillRect(g, 5, 12, 5, 1, 'v');
      }
    });

    // =================================================================
    // ROOM 7 (4, -3) — RIDGE OF GALE (Wind Room!)
    // Strong tailwind blowing RIGHT across wide snowy gaps! Roll #7 high center.
    // Bottom: cols 38..43 -> wait: let's have player enter bottom-left or bottom-right?
    // Room 6 exited UP at cols 38..43. So Room 7 enters at bottom cols 38..43,
    // wait: if Room 7 exits RIGHT at rows 14..18, entering at 38..43 is near right!
    // Let's make Room 7 loop LEFT then ride the tailwind RIGHT across the upper sky!
    // =================================================================
    addRoom({
      id: 'ridge_of_gale', num: '08', title: 'RIDGE OF GALE', gx: 4, gy: -3,
      spawn: { tx: 40, ty: 24 },
      wind: { fx: 135 },
      build(g) {
        openBottom(g, 38, 43);
        openRight(g, 14, 18);
        // Bottom arrival & safe walk left (sheltered lower path)
        fillRect(g, 28, 23, 10, 4, '#');
        fillRect(g, 44, 23, 2, 4, '#');
        fillRect(g, 15, 22, 9, 5, '#');
        fillRect(g, 24, 24, 4, 1, 'e');
        fillRect(g, 4, 21, 7, 6, '#');
        fillRect(g, 11, 24, 4, 1, 'e');
        put(g, 6, 20, 'S');                      // spring up into the wind stream!
        // High wind-swept platforms heading RIGHT
        fillRect(g, 5, 13, 7, 2, '#');
        // Wide wind-boosted gap 1 (10 tiles — super fun with tailwind + dash!)
        put(g, 16, 11, 'D');
        fillRect(g, 21, 13, 5, 2, '#');
        // Optional Roll #7 high above the wind gap
        put(g, 29, 7, 'R');
        put(g, 29, 10, 'D');
        // Wide wind-boosted gap 2 to exit (keep bottom shaft 38..43 open!)
        fillRect(g, 33, 15, 4, 1, 'C');
        fillRect(g, 40, 19, 8, 2, '#');
        // Ceiling barrier over bottom entry so you must loop left & ride the gale
        fillRect(g, 36, 19, 4, 2, '#');
      }
    });

    // =================================================================
    // ROOM 8 (5, -3) — TRAFFIC TOWER
    // Zip-movers + wall jumps + dash crystals going up. Roll #8 upper-right.
    // Left: rows 14..18 (floor 19) | Top: cols 38..43
    // =================================================================
    addRoom({
      id: 'traffic_tower', num: '09', title: 'TRAFFIC TOWER', gx: 5, gy: -3,
      spawn: { tx: 3, ty: 18 },
      movers: [
        { x: 10, y: 18, w: 4, h: 2, tx: 22, ty: 14, speed: 320 },
        { x: 28, y: 13, w: 4, h: 2, tx: 14, ty: 8, speed: 300 }
      ],
      build(g) {
        openLeft(g, 14, 18);
        openTop(g, 38, 43);
        fillRect(g, 0, 19, 8, 8, '#');
        fillRect(g, 8, 24, 38, 1, '^');
        // Mid landing platform
        fillRect(g, 23, 15, 4, 2, '#');
        // Upper-left landing from second zip-mover
        fillRect(g, 7, 9, 5, 2, '#');
        put(g, 9, 8, 'S');
        // High catwalk / crystal chain to top-right exit
        fillRect(g, 15, 5, 5, 1, '-');
        put(g, 24, 6, 'D');
        fillRect(g, 28, 7, 4, 1, 'C');
        put(g, 35, 6, 'D');
        fillRect(g, 38, 6, 6, 1, '-');
        // Optional Roll #8 in lower-right pocket (spring back up!)
        fillRect(g, 39, 17, 6, 2, '#');
        put(g, 42, 15, 'R');
        put(g, 40, 16, 'S');
        put(g, 36, 12, 'D');
      }
    });

    // =================================================================
    // ROOM 9 (5, -4) — FINAL ASCENT
    // Penultimate room combining springs, crumbles, crystals.
    // Bottom: cols 38..43
    // Easy/Normal -> Top exit cols 20..25 (to Summit)
    // Hard/Steel  -> Right exit rows 7..11 (to Room 9H Reckoning Ridge)
    // =================================================================
    addRoom({
      id: 'final_ascent', num: '10', title: 'FINAL ASCENT', gx: 5, gy: -4,
      spawn: { tx: 40, ty: 24 },
      build(g, { isHard }) {
        openBottom(g, 38, 43);
        if (isHard) {
          openRight(g, 7, 11);
        } else {
          openTop(g, 20, 25);
        }
        fillRect(g, 32, 22, 6, 5, '#');
        fillRect(g, 44, 22, 2, 5, '#');
        fillRect(g, 2, 24, 30, 1, '^');
        // Leftward climb
        fillRect(g, 23, 20, 4, 1, 'C');
        put(g, 17, 18, 'D');
        fillRect(g, 9, 18, 6, 2, '#');
        put(g, 11, 17, 'S');                     // spring up to upper-left
        fillRect(g, 4, 11, 6, 2, '#');
        // Rightward sprint to exit
        fillRect(g, 13, 10, 4, 1, 'C');
        put(g, 20, 8, 'D');
        fillRect(g, 19, 6, 7, 1, '-');           // launch bridge to Summit (Easy/Normal)
        if (isHard) {
          // Continue right to Room 9H
          put(g, 29, 9, 'D');
          fillRect(g, 33, 11, 4, 1, 'C');
          fillRect(g, 40, 12, 8, 3, '#');
        }
      }
    });

    // =================================================================
    // ROOM 9H (6, -4) — RECKONING RIDGE (Hard & Steel Soul extra room!)
    // Dash-crystal chain over spikes + zip-mover to Summit.
    // Left: rows 7..11 (floor 12) | Top: cols 20..25
    // =================================================================
    if (isHard) {
      addRoom({
        id: 'reckoning_ridge', num: '11', title: 'RECKONING RIDGE', gx: 6, gy: -4,
        spawn: { tx: 3, ty: 11 },
        movers: [
          { x: 35, y: 17, w: 4, h: 2, tx: 22, ty: 8, speed: 340 }
        ],
        build(g) {
          openLeft(g, 7, 11);
          openTop(g, 20, 25);
          fillRect(g, 0, 12, 6, 15, '#');
          fillRect(g, 6, 24, 40, 1, '^');
          // 3-crystal dash chain going right-down
          put(g, 11, 11, 'D');
          fillRect(g, 15, 14, 2, 10, '#'); put(g, 15, 13, '^'); put(g, 16, 13, '^');
          put(g, 20, 11, 'D');
          fillRect(g, 24, 15, 2, 9, '#'); put(g, 24, 14, '^'); put(g, 25, 14, '^');
          put(g, 29, 13, 'D');
          // Landing pad before zip-mover
          fillRect(g, 31, 18, 3, 1, 'C');
          // Top exit bridge
          fillRect(g, 19, 6, 7, 1, '-');
        }
      });
    }

    // =================================================================
    // ROOM 10 (5,-5 or 6,-5) — THE SUMMIT
    // Peaceful snowy peak, pink sunrise, campfire, Ellen cheering, Card Piece!
    // Bottom: cols 20..25
    // =================================================================
    addRoom({
      id: 'the_summit', num: isHard ? '12' : '11', title: 'THE SUMMIT',
      gx: isHard ? 6 : 5, gy: -5,
      spawn: { tx: 22, ty: 24 },
      isSummit: true,
      npcs: [
        { type: 'campfire', tx: 31, ty: 19 },
        { type: 'ellen', tx: 35, ty: 19, text: 'RYAN! You made it!!' },
        { type: 'card', tx: 28, ty: 17 }
      ],
      build(g) {
        // Open sky at the summit! Remove top border and side upper walls
        fillRect(g, 0, 0, COLS, ROWS, '.');
        // Bottom entrance shaft at cols 20..25
        fillRect(g, 0, 22, 20, 5, '#');
        fillRect(g, 26, 22, 22, 5, '#');
        fillRect(g, 20, 25, 6, 1, '-');          // landing bridge
        // Snowy mountain peak steps rising gently to the campfire plateau
        fillRect(g, 14, 21, 6, 2, '#');
        fillRect(g, 26, 20, 16, 3, '#');
        fillRect(g, 28, 19, 12, 2, '#');         // summit plateau (y = 19)
        // Left scenic ridge
        fillRect(g, 4, 20, 10, 3, '#');
      }
    });

    return rooms;
  }

  // ------------------------------------------------------------ cached sky + parallax mountains
  const bgCache = {};
  function getBgCanvas(gy, isSummit) {
    const key = isSummit ? 'summit' : 'alt_' + gy;
    if (bgCache[key]) return bgCache[key];
    const cv = document.createElement('canvas');
    cv.width = G.W; cv.height = G.H;
    const c = cv.getContext('2d');

    // Altitude-based Celeste palette
    const grad = c.createLinearGradient(0, 0, 0, G.H);
    if (isSummit) {
      grad.addColorStop(0, '#18143a');
      grad.addColorStop(0.42, '#6d3568');
      grad.addColorStop(0.75, '#d66e85');
      grad.addColorStop(1, '#f7c188');
    } else if (gy <= -3) {
      grad.addColorStop(0, '#181130');
      grad.addColorStop(0.5, '#4c2659');
      grad.addColorStop(1, '#a95172');
    } else if (gy <= -1) {
      grad.addColorStop(0, '#13112b');
      grad.addColorStop(0.55, '#2b2250');
      grad.addColorStop(1, '#5d3866');
    } else {
      grad.addColorStop(0, '#0f1024');
      grad.addColorStop(0.55, '#1d2244');
      grad.addColorStop(1, '#343a68');
    }
    c.fillStyle = grad;
    c.fillRect(0, 0, G.W, G.H);

    // Stars (deterministic pseudo-random)
    let seed = (gy * 97 + 1337) & 0xffff;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let i = 0; i < 65; i++) {
      const sx = Math.floor(rnd() * G.W);
      const sy = Math.floor(rnd() * G.H * (isSummit ? 0.55 : 0.72));
      const sz = rnd() > 0.82 ? 2 : 1;
      c.fillStyle = rnd() > 0.6 ? 'rgba(255,235,255,0.8)' : 'rgba(180,210,255,0.55)';
      c.fillRect(sx, sy, sz, sz);
    }

    // Distant glowing sunrise/moon orb on summit or high altitude
    if (isSummit) {
      const sg = c.createRadialGradient(G.W * 0.72, G.H * 0.62, 10, G.W * 0.72, G.H * 0.62, 160);
      sg.addColorStop(0, 'rgba(255,244,210,0.85)');
      sg.addColorStop(0.35, 'rgba(255,180,140,0.35)');
      sg.addColorStop(1, 'rgba(255,150,150,0)');
      c.fillStyle = sg;
      c.fillRect(0, 0, G.W, G.H);
    }

    // Far mountain silhouettes
    const drawMtn = (baseY, peaks, col, snowCol) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, G.H);
      peaks.forEach(([px, py]) => c.lineTo(px, baseY - py));
      c.lineTo(G.W, G.H);
      c.closePath();
      c.fill();
      if (snowCol) {
        c.fillStyle = snowCol;
        for (let i = 1; i < peaks.length - 1; i++) {
          const [px, py] = peaks[i];
          if (py > 85) {
            c.beginPath();
            c.moveTo(px, baseY - py);
            c.lineTo(px - 22, baseY - py + 32);
            c.lineTo(px - 6, baseY - py + 24);
            c.lineTo(px + 8, baseY - py + 34);
            c.lineTo(px + 24, baseY - py + 30);
            c.closePath();
            c.fill();
          }
        }
      }
    };

    drawMtn(
      G.H,
      [[0, 120], [110, 230], [210, 155], [340, 290], [470, 180], [600, 310], [740, 200], [860, 260], [960, 160]],
      isSummit ? 'rgba(65,36,78,0.65)' : 'rgba(22,20,48,0.75)',
      isSummit ? 'rgba(255,220,230,0.35)' : 'rgba(180,200,240,0.18)'
    );
    drawMtn(
      G.H,
      [[0, 70], [140, 160], [260, 95], [410, 195], [540, 110], [690, 210], [820, 120], [960, 175]],
      isSummit ? 'rgba(42,24,62,0.82)' : 'rgba(16,16,38,0.88)',
      null
    );

    bgCache[key] = cv;
    return cv;
  }

  // ------------------------------------------------------------ tile & object rendering helpers
  function renderRoomStaticCanvas(room) {
    const cv = document.createElement('canvas');
    cv.width = G.W; cv.height = G.H;
    const c = cv.getContext('2d');
    const g = room.grid;
    const isSolid = (col, row) => {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
      return g[row][col] === '#';
    };

    for (let r = 0; r < ROWS; r++) {
      for (let col = 0; col < COLS; col++) {
        const ch = g[r][col];
        const x = col * T, y = r * T;
        if (ch === '#') {
          // Base mountain stone
          c.fillStyle = '#252842';
          c.fillRect(x, y, T, T);
          // Subtle chunky brick/rock pattern
          c.fillStyle = ((col + r) % 2 === 0) ? '#2d3152' : '#1e2138';
          c.fillRect(x + 2, y + 2, T - 4, T - 4);
          if ((col * 7 + r * 13) % 5 === 0) {
            c.fillStyle = '#383d63';
            c.fillRect(x + 4, y + 5, 6, 4);
          }
          // Exposed edges
          const up = !isSolid(col, r - 1);
          const dn = !isSolid(col, r + 1);
          const lf = !isSolid(col - 1, r);
          const rt = !isSolid(col + 1, r);
          if (up) {
            // Crisp Celeste snow cap
            c.fillStyle = '#eaf4ff';
            c.fillRect(x, y, T, 5);
            c.fillStyle = '#a8c8f0';
            c.fillRect(x, y + 5, T, 2);
            // Snow overhang pixels
            if ((col * 3) % 2 === 0) {
              c.fillStyle = '#eaf4ff';
              c.fillRect(x + 3, y + 5, 4, 2);
              c.fillRect(x + 12, y + 5, 5, 2);
            }
          }
          if (dn) { c.fillStyle = '#121324'; c.fillRect(x, y + T - 3, T, 3); }
          if (lf) { c.fillStyle = '#17192e'; c.fillRect(x, y, 2, T); }
          if (rt) { c.fillStyle = '#17192e'; c.fillRect(x + T - 2, y, 2, T); }
        } else if (ch === '-') {
          // One-way snowy timber bridge
          c.fillStyle = '#6b4735';
          c.fillRect(x, y + 2, T, 6);
          c.fillStyle = '#4a2f22';
          c.fillRect(x, y + 7, T, 2);
          c.fillStyle = '#e6f2ff';
          c.fillRect(x, y, T, 3);
          c.fillStyle = '#3a241a';
          c.fillRect(x + 2, y + 3, 2, 4);
          c.fillRect(x + T - 4, y + 3, 2, 4);
        } else if (ch === '^' || ch === 'v' || ch === '<' || ch === '>') {
          drawSpike(c, x, y, ch);
        }
      }
    }
    return cv;
  }

  function drawSpike(c, x, y, dir) {
    // 3 crisp metallic/icy Celeste spikes per tile
    const teeth = 3;
    const step = T / teeth;
    for (let i = 0; i < teeth; i++) {
      c.beginPath();
      if (dir === '^') {
        const bx = x + i * step;
        c.moveTo(bx + 1, y + T);
        c.lineTo(bx + step / 2, y + T - 11);
        c.lineTo(bx + step - 1, y + T);
      } else if (dir === 'v') {
        const bx = x + i * step;
        c.moveTo(bx + 1, y);
        c.lineTo(bx + step / 2, y + 11);
        c.lineTo(bx + step - 1, y);
      } else if (dir === '<') {
        const by = y + i * step;
        c.moveTo(x + T, by + 1);
        c.lineTo(x + T - 11, by + step / 2);
        c.lineTo(x + T, by + step - 1);
      } else if (dir === '>') {
        const by = y + i * step;
        c.moveTo(x, by + 1);
        c.lineTo(x + 11, by + step / 2);
        c.lineTo(x, by + step - 1);
      }
      c.closePath();
      c.fillStyle = '#dce8ff';
      c.fill();
      c.strokeStyle = '#4e5b82';
      c.lineWidth = 1;
      c.stroke();
      // Subtle crimson/rose tip glint
      c.fillStyle = '#ff6b8b';
      if (dir === '^') c.fillRect(Math.round(x + i * step + step / 2 - 1), y + T - 11, 2, 3);
      else if (dir === 'v') c.fillRect(Math.round(x + i * step + step / 2 - 1), y + 8, 2, 3);
    }
  }

  // ------------------------------------------------------------ Scene factory
  function createSummitScene() {
    const diff = G.diff();
    const rooms = buildWorldRooms(diff.id);
    const roomByCoord = {};
    const roomById = {};
    rooms.forEach((rm, idx) => {
      rm.index = idx;
      rm.staticCanvas = renderRoomStaticCanvas(rm);
      roomByCoord[rm.gx + ',' + rm.gy] = rm;
      roomById[rm.id] = rm;
    });

    // Collected rolls persisted across respawns within this world run
    const collectedRolls = new Set();
    let goldenCollected = false;

    // Active room state
    let curRoom = rooms[0];
    let spawnPt = { x: (curRoom.spawn.tx + 0.5) * T, y: (curRoom.spawn.ty + 1) * T };

    // Dynamic entities in current room
    let crumbles = [];
    let crystals = [];
    let springs = [];
    let movers = [];
    let roomRolls = [];
    let trailingRolls = []; // rolls currently following Ryan

    // Snow particles (screen-space, 3 depth layers)
    const snow = [];
    for (let i = 0; i < 85; i++) {
      snow.push({
        x: Math.random() * G.W,
        y: Math.random() * G.H,
        z: 0.5 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2
      });
    }

    const particles = new G.Particles();

    // Player physics constants
    const PW = 16, PH = 38;
    const GRAV = 1650;
    const MAX_FALL = 460;
    const FAST_FALL = 580;
    const MAX_RUN = 240;
    const JUMP_VEL = -500;
    const WALL_SLIDE_MAX = 110;
    const DASH_SPEED = 620;
    const DASH_TIME = 0.17;
    const MAX_DASHES = diff.celesteDashes;
    const MAX_STAMINA = 110 * diff.celesteStamina;

    const P = {
      x: spawnPt.x, y: spawnPt.y,
      vx: 0, vy: 0,
      facing: 1,
      onGround: false,
      onSolidGround: false, // non-crumbling ground for collecting trailing rolls
      safeGroundTimer: 0,
      coyote: 0,
      jumpBuf: 0,
      dashes: MAX_DASHES,
      dashTimer: 0,
      dashDx: 0, dashDy: 0,
      dashTrailTimer: 0,
      wallDir: 0,
      wallJumpLock: 0,
      climbing: false,
      stamina: MAX_STAMINA,
      animT: 0,
      dead: false,
      deathTimer: 0,
      deathRings: [],
      spikeBounceCd: 0,
      godMode: false
    };

    let afterimages = []; // {x, y, facing, state, hairColor, life, max}
    let hitstop = 0;
    let roomBanner = { text: '', t: 0 };
    let transition = null; // {fromRoom, toRoom, dirX, dirY, t, dur, targetX, targetY, entryBoostY}
    let aspenMeowed = false;
    let celebration = null; // {t, done}
    let worldTime = 0;
    let steelDead = false;

    // ------------------------------------------------------------ Load room entities
    function populateRoom(rm) {
      crumbles = [];
      crystals = [];
      springs = [];
      movers = [];
      roomRolls = [];
      aspenMeowed = false;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const ch = rm.grid[r][c];
          if (ch === 'C') {
            crumbles.push({ col: c, row: r, x: c * T, y: r * T, state: 'idle', t: 0 });
          } else if (ch === 'D') {
            crystals.push({ x: (c + 0.5) * T, y: (r + 0.5) * T, active: true, t: 0 });
          } else if (ch === 'S') {
            springs.push({ x: c * T, y: r * T, bounceT: 0 });
          } else if (ch === 'R') {
            const key = rm.id + '_' + c + '_' + r;
            if (!collectedRolls.has(key)) {
              roomRolls.push({
                key, golden: false,
                homeX: (c + 0.5) * T, homeY: (r + 0.5) * T,
                x: (c + 0.5) * T, y: (r + 0.5) * T,
                following: false
              });
            }
          } else if (ch === 'G') {
            if (!goldenCollected) {
              roomRolls.push({
                key: 'golden_' + rm.id, golden: true,
                homeX: (c + 0.5) * T, homeY: (r + 0.5) * T,
                x: (c + 0.5) * T, y: (r + 0.5) * T,
                following: false
              });
            }
          }
        }
      }

      for (const m of rm.movers) {
        movers.push({
          sx: m.x * T, sy: m.y * T,
          tx: m.tx * T, ty: m.ty * T,
          x: m.x * T, y: m.y * T,
          w: m.w * T, h: m.h * T,
          vx: 0, vy: 0,
          speed: m.speed || 320,
          state: 'idle', // idle | zip | pause | return
          t: 0
        });
      }

      roomBanner = { text: rm.num + ' \u00B7 ' + rm.title, t: 2.6 };
    }

    function resetRoomEntitiesOnRespawn() {
      // Reset crumbles, crystals, movers, and return any uncollected trailing rolls
      for (const cb of crumbles) { cb.state = 'idle'; cb.t = 0; }
      for (const cr of crystals) { cr.active = true; cr.t = 0; }
      for (const sp of springs) { sp.bounceT = 0; }
      for (const mv of movers) { mv.x = mv.sx; mv.y = mv.sy; mv.vx = 0; mv.vy = 0; mv.state = 'idle'; mv.t = 0; }
      for (const rl of trailingRolls) {
        rl.following = false;
        rl.x = rl.homeX;
        rl.y = rl.homeY;
      }
      trailingRolls = [];
    }

    // ------------------------------------------------------------ Collision helpers
    function playerBox(px = P.x, py = P.y) {
      return { x: px - PW / 2, y: py - PH, w: PW, h: PH };
    }

    function isTileSolid(col, row) {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
      return curRoom.grid[row][col] === '#';
    }

    function isOneWay(col, row) {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
      return curRoom.grid[row][col] === '-';
    }

    // Check if rect overlaps any solid tile, active crumble, or mover
    function overlapsSolid(bx, by, bw, bh, outInfo) {
      const c0 = Math.floor(bx / T), c1 = Math.floor((bx + bw - 0.01) / T);
      const r0 = Math.floor(by / T), r1 = Math.floor((by + bh - 0.01) / T);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (isTileSolid(c, r)) {
            if (outInfo) outInfo.solidTile = true;
            return true;
          }
        }
      }
      for (const cb of crumbles) {
        if (cb.state === 'gone') continue;
        if (bx < cb.x + T && bx + bw > cb.x && by < cb.y + T && by + bh > cb.y) {
          if (outInfo) outInfo.crumble = cb;
          return true;
        }
      }
      for (const mv of movers) {
        if (bx < mv.x + mv.w && bx + bw > mv.x && by < mv.y + mv.h && by + bh > mv.y) {
          if (outInfo) outInfo.mover = mv;
          return true;
        }
      }
      return false;
    }

    function checkOneWaySupport(px, oldY, newY) {
      if (newY < oldY) return null;
      const bx = px - PW / 2;
      const c0 = Math.floor(bx / T), c1 = Math.floor((bx + PW - 0.01) / T);
      const rOld = Math.floor((oldY - 0.01) / T);
      const rNew = Math.floor((newY - 0.01) / T);
      for (let r = rOld; r <= rNew; r++) {
        const platY = r * T;
        if (oldY <= platY + 4 && newY >= platY) {
          for (let c = c0; c <= c1; c++) {
            if (isOneWay(c, r)) return platY;
          }
        }
      }
      return null;
    }

    function checkWall(dir) {
      // Check 3px to left (-1) or right (+1) of Ryan's torso
      const bx = dir > 0 ? P.x + PW / 2 : P.x - PW / 2 - 3;
      const by = P.y - PH + 4;
      const info = {};
      if (overlapsSolid(bx, by, 3, PH - 8, info)) return info;
      return null;
    }

    function checkSpikeCollision() {
      if (P.godMode) return false;
      // Forgiving inner hurtbox (smaller than visual Ryan)
      const hx = P.x - 5, hy = P.y - PH + 6, hw = 10, hh = PH - 10;
      const c0 = Math.floor(hx / T), c1 = Math.floor((hx + hw) / T);
      const r0 = Math.floor(hy / T), r1 = Math.floor((hy + hh) / T);
      for (let r = r0; r <= r1; r++) {
        if (r < 0 || r >= ROWS) continue;
        for (let c = c0; c <= c1; c++) {
          if (c < 0 || c >= COLS) continue;
          const ch = curRoom.grid[r][c];
          if (ch !== '^' && ch !== 'v' && ch !== '<' && ch !== '>') continue;
          let sx = c * T, sy = r * T, sw = T, sh = T;
          if (ch === '^') { sx += 3; sy += T - 8; sw = T - 6; sh = 8; }
          else if (ch === 'v') { sx += 3; sy += 0; sw = T - 6; sh = 8; }
          else if (ch === '<') { sx += T - 8; sy += 3; sw = 8; sh = T - 6; }
          else if (ch === '>') { sx += 0; sy += 3; sw = 8; sh = T - 6; }
          if (hx < sx + sw && hx + hw > sx && hy < sy + sh && hy + hh > sy) return ch;
        }
      }
      return false;
    }

    // ------------------------------------------------------------ Hair color & effects
    function getHairColor() {
      if (P.dashes >= 3) return { hair: '#ff8ad8', hairDark: '#c74b9e' };
      if (P.dashes >= 2) return { hair: '#ff66cc', hairDark: '#b8308a' };
      if (P.dashes === 1) return { hair: G.CONFIG.ryan.colors.hair, hairDark: G.CONFIG.ryan.colors.hairDark };
      return { hair: '#5ec8ff', hairDark: '#2a7fb8' };
    }

    function getRyanState() {
      if (P.dashTimer > 0) return 'dash';
      if (P.climbing) return 'climb';
      if (!P.onGround) return P.vy < 0 ? 'jump' : 'fall';
      if (Math.abs(P.vx) > 25) return 'run';
      return 'idle';
    }

    // ------------------------------------------------------------ Death & Respawn
    function killPlayer() {
      if (P.dead || P.godMode || celebration) return;
      P.dead = true;
      P.deathTimer = 0.52;
      P.vx = 0; P.vy = 0; P.dashTimer = 0; P.climbing = false;

      // Celeste-style burst of 8 expanding circles
      const hc = getHairColor().hair;
      P.deathRings = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        P.deathRings.push({ x: P.x, y: P.y - PH / 2, vx: Math.cos(a) * 145, vy: Math.sin(a) * 145, r: 9, color: i % 2 ? '#ffffff' : hc });
      }
      particles.emit(P.x, P.y - PH / 2, { count: 16, color: [hc, '#ffffff', '#8ed6ff'], speed: 180, life: 0.45, size: 4 });

      if (G.die()) {
        steelDead = true;
      }
    }

    function respawnPlayer() {
      P.dead = false;
      P.x = spawnPt.x;
      P.y = spawnPt.y;
      P.vx = 0; P.vy = 0;
      P.dashes = MAX_DASHES;
      P.dashTimer = 0;
      P.stamina = MAX_STAMINA;
      P.climbing = false;
      P.coyote = 0;
      P.jumpBuf = 0;
      P.onGround = false;
      P.safeGroundTimer = 0;
      afterimages = [];
      resetRoomEntitiesOnRespawn();
      particles.emit(P.x, P.y - PH / 2, { count: 14, color: ['#ffffff', '#a8d8ff'], speed: 110, life: 0.35, size: 4 });
    }

    // ------------------------------------------------------------ Room Transitions
    function startTransition(dx, dy) {
      const next = roomByCoord[(curRoom.gx + dx) + ',' + (curRoom.gy + dy)];
      if (!next) return false;

      // Collect any trailing rolls safely if entering a new room? Wait — keep them trailing so you can carry or collect on landing!
      // Actually in Celeste, entering a new room while holding a berry collects it if you land safely; let's collect them immediately if on solid ground, or keep trailing!
      let targetX = P.x, targetY = P.y, boostY = 0;
      if (dx > 0) { targetX = T * 1.6; }
      else if (dx < 0) { targetX = G.W - T * 1.6; }
      else if (dy < 0) { targetY = G.H - T * 1.6; boostY = -430; }
      else if (dy > 0) { targetY = T * 2.5; }

      transition = {
        fromRoom: curRoom,
        toRoom: next,
        dirX: dx, dirY: dy,
        t: 0, dur: 0.38,
        startX: P.x, startY: P.y,
        targetX, targetY,
        boostY
      };
      // Refill dashes & stamina on room entry
      P.dashes = MAX_DASHES;
      P.stamina = MAX_STAMINA;
      P.dashTimer = 0;
      return true;
    }

    function finishTransition() {
      const tr = transition;
      curRoom = tr.toRoom;
      P.x = tr.targetX;
      P.y = tr.targetY;
      if (tr.boostY) { P.vy = tr.boostY; P.vx *= 0.6; }
      // Find safe respawn point near entry
      spawnPt = findSafeSpawn(curRoom, P.x, P.y, tr.dirX, tr.dirY);
      // Save any trailing rolls from previous room as collected on room clear!
      if (trailingRolls.length > 0) collectTrailingRolls();
      populateRoom(curRoom);
      transition = null;
    }

    function findSafeSpawn(rm, px, py, dx, dy) {
      // Snap spawn to the nearest floor/one-way below entry
      let sx = G.clamp(px, T * 2, G.W - T * 2);
      if (dx > 0) sx = T * 2.5;
      else if (dx < 0) sx = G.W - T * 2.5;
      let col = G.clamp(Math.floor(sx / T), 2, COLS - 3);
      let startRow = G.clamp(Math.floor(py / T), 2, ROWS - 2);
      if (dy < 0) {
        // Came from below -> spawn right on the bottom one-way bridge
        return { x: sx, y: (ROWS - 2) * T };
      }
      for (let r = startRow; r < ROWS; r++) {
        const ch = rm.grid[r][col];
        if (ch === '#' || ch === '-') {
          return { x: (col + 0.5) * T, y: r * T };
        }
      }
      return { x: (rm.spawn.tx + 0.5) * T, y: (rm.spawn.ty + 1) * T };
    }

    function collectTrailingRolls() {
      for (const rl of trailingRolls) {
        if (rl.golden) {
          if (!goldenCollected) {
            goldenCollected = true;
            G.addGolden();
            particles.emit(rl.x, rl.y, { count: 24, color: ['#ffd23f', '#fff3a6', '#ffffff'], speed: 180, life: 0.7, size: 4 });
          }
        } else {
          if (!collectedRolls.has(rl.key)) {
            collectedRolls.add(rl.key);
            G.addRoll(1);
            particles.emit(rl.x, rl.y, { count: 14, color: ['#f0c27a', '#fff3a6', '#ffffff'], speed: 130, life: 0.5, size: 3 });
          }
        }
        // Remove from roomRolls
        const idx = roomRolls.indexOf(rl);
        if (idx >= 0) roomRolls.splice(idx, 1);
      }
      trailingRolls = [];
    }

    // ------------------------------------------------------------ Update
    function update(rawDt) {
      worldTime += rawDt;
      const dt = rawDt * diff.gameSpeed;

      // Update snow
      const windVx = curRoom.wind ? curRoom.wind.fx * 1.9 : -28;
      for (const s of snow) {
        s.x += (windVx * s.z + Math.sin(worldTime * 1.5 + s.phase) * 14) * dt;
        s.y += (38 * s.z) * dt;
        if (s.x < -8) s.x = G.W + 8;
        if (s.x > G.W + 8) s.x = -8;
        if (s.y > G.H + 8) { s.y = -8; s.x = Math.random() * G.W; }
      }

      particles.update(dt);

      if (roomBanner.t > 0) roomBanner.t -= rawDt;

      // Fade afterimages
      for (const a of afterimages) a.life -= dt;
      afterimages = afterimages.filter((a) => a.life > 0);

      // Room slide transition
      if (transition) {
        transition.t += rawDt;
        if (transition.t >= transition.dur) finishTransition();
        return;
      }

      // Summit celebration
      if (celebration) {
        celebration.t += rawDt;
        P.animT += rawDt;
        if (Math.random() < 0.35) {
          particles.emit(G.rand(240, 740), G.rand(120, 340), {
            count: 3, color: ['#ffd23f', '#ff66cc', '#5ec8ff', '#ffffff', '#6fd36f'], speed: 120, life: 0.9, size: 4, gravity: 180
          });
        }
        if (celebration.t >= 1.6 && !celebration.done) {
          celebration.done = true;
          G.completeWorld();
        }
        return;
      }

      // Hitstop freeze frame (Celeste dash / crystal punch!)
      if (hitstop > 0) {
        hitstop -= rawDt;
        return;
      }

      // Death animation & respawn
      if (P.dead) {
        for (const rg of P.deathRings) {
          rg.x += rg.vx * rawDt;
          rg.y += rg.vy * rawDt;
          rg.vx *= 0.92; rg.vy *= 0.92;
          rg.r = Math.max(0, rg.r - rawDt * 18);
        }
        if (!steelDead) {
          P.deathTimer -= rawDt;
          if (P.deathTimer <= 0) respawnPlayer();
        }
        return;
      }

      P.animT += dt;
      if (P.spikeBounceCd > 0) P.spikeBounceCd = Math.max(0, P.spikeBounceCd - dt);
      // Auto-refill dashes in air in kidMode so she never gets stuck!
      if (diff.kidMode && P.dashTimer <= 0 && P.dashes < MAX_DASHES) {
        P.kidDashRefill = (P.kidDashRefill || 0) + dt;
        if (P.kidDashRefill >= 0.45) {
          P.kidDashRefill = 0;
          P.dashes = MAX_DASHES;
        }
      } else {
        P.kidDashRefill = 0;
      }

      // Update dynamic room objects (crumbles, crystals, springs, movers)
      updateRoomEntities(dt);

      // Input
      const ax = G.input.axisX();
      const ay = G.input.axisY();
      const jumpPressed = G.input.pressed('jump');
      const jumpDown = G.input.down('jump');
      const dashPressed = G.input.pressed('dash');
      const grabDown = G.input.down('action');

      if (ax !== 0 && P.dashTimer <= 0 && P.wallJumpLock <= 0) P.facing = ax;
      if (jumpPressed) P.jumpBuf = 0.11; else P.jumpBuf = Math.max(0, P.jumpBuf - dt);
      if (P.wallJumpLock > 0) P.wallJumpLock = Math.max(0, P.wallJumpLock - dt);

      // Wall detection
      const wallR = checkWall(1);
      const wallL = checkWall(-1);
      P.wallDir = wallR ? 1 : (wallL ? -1 : 0);
      const wallInfo = wallR || wallL;

      // Trigger dash!
      if (dashPressed && P.dashes > 0 && P.dashTimer <= 0) {
        P.dashes--;
        P.dashTimer = DASH_TIME;
        P.climbing = false;
        let dx = ax, dy = ay;
        if (dx === 0 && dy === 0) dx = P.facing;
        const len = Math.hypot(dx, dy) || 1;
        P.dashDx = dx / len;
        P.dashDy = dy / len;
        P.vx = P.dashDx * DASH_SPEED;
        P.vy = P.dashDy * DASH_SPEED;
        if (dx !== 0) P.facing = dx > 0 ? 1 : -1;
        hitstop = 0.045;
        G.shake(4, 0.14);
        G.sfx('dash');
        const hc = getHairColor().hair;
        particles.emit(P.x, P.y - PH / 2, { count: 14, color: [hc, '#ffffff'], speed: 170, life: 0.3, size: 4 });
        return;
      }

      // Active dash movement
      if (P.dashTimer > 0) {
        P.dashTimer -= dt;
        P.vx = P.dashDx * DASH_SPEED;
        P.vy = P.dashDy * DASH_SPEED;
        P.dashTrailTimer -= dt;
        if (P.dashTrailTimer <= 0) {
          P.dashTrailTimer = 0.025;
          afterimages.push({
            x: P.x, y: P.y, facing: P.facing, state: 'dash',
            hairColor: getHairColor().hair, life: 0.2, max: 0.2
          });
        }
        // Allow wave-dash / dash-jump off ground!
        if (P.jumpBuf > 0 && (P.onGround || P.coyote > 0)) {
          P.dashTimer = 0;
          P.jumpBuf = 0;
          P.coyote = 0;
          P.vy = JUMP_VEL * 0.96;
          P.vx = P.facing * MAX_RUN * 1.25;
          P.onGround = false;
          G.sfx('jump');
          particles.emit(P.x, P.y, { count: 8, color: '#e8f4ff', speed: 100, angle: -Math.PI / 2, spread: Math.PI * 0.8, life: 0.3, size: 3 });
        } else if (P.dashTimer <= 0) {
          // End of dash momentum retention
          if (P.vy < 0) P.vy *= 0.45;
          P.vx = G.clamp(P.vx, -MAX_RUN * 1.05, MAX_RUN * 1.05);
        }
      } else {
        // Normal / Climb / Air movement
        // Grab & Climb
        const wantClimb = grabDown && P.wallDir !== 0 && P.stamina > 0 && P.wallJumpLock <= 0;
        if (wantClimb) {
          P.climbing = true;
          P.facing = P.wallDir;
          P.vx = 0;
          if (wallInfo && wallInfo.crumble && wallInfo.crumble.state === 'idle') {
            wallInfo.crumble.state = 'shaking'; wallInfo.crumble.t = 0.55;
          }
          if (wallInfo && wallInfo.mover && wallInfo.mover.state === 'idle') {
            triggerMover(wallInfo.mover);
          }
          if (ay < 0) {
            P.vy = -125;
            P.stamina = Math.max(0, P.stamina - 42 * dt);
            // Auto ledge-hop if top of wall clears
            const topCheck = overlapsSolid(P.wallDir > 0 ? P.x + PW / 2 : P.x - PW / 2 - 4, P.y - PH - 4, 4, 10);
            if (!topCheck) {
              P.vy = -240;
              P.vx = P.wallDir * 120;
              P.climbing = false;
            }
          } else if (ay > 0) {
            P.vy = 160;
          } else {
            P.vy = 0;
            P.stamina = Math.max(0, P.stamina - 10 * dt);
          }
        } else {
          P.climbing = false;
          // Horizontal acceleration
          const accel = P.onGround ? 2200 : 1550;
          const decel = P.onGround ? 2600 : 1100;
          if (P.wallJumpLock <= 0) {
            if (ax !== 0) {
              const target = ax * MAX_RUN;
              // Don't abruptly slow down if moving faster in same direction (e.g. from wind or mover)
              if (Math.sign(P.vx) === ax && Math.abs(P.vx) > MAX_RUN) {
                P.vx = G.approach(P.vx, target, 400 * dt);
              } else {
                P.vx = G.approach(P.vx, target, accel * dt);
              }
            } else {
              P.vx = G.approach(P.vx, 0, decel * dt);
            }
          }

          // Wind push
          if (curRoom.wind) {
            const wf = P.onGround ? curRoom.wind.fx * 0.25 : curRoom.wind.fx;
            P.vx += wf * dt;
            P.vx = G.clamp(P.vx, -MAX_RUN * 1.45, MAX_RUN * 1.45);
          }

          // Gravity + Celeste apex hang + variable jump cut
          let g = GRAV;
          if (!P.onGround && Math.abs(P.vy) < 90 && jumpDown) g = GRAV * 0.55;
          else if (P.vy < 0 && !jumpDown) g = GRAV * 2.35;
          P.vy += g * dt;

          // Wall slide
          const pushingWall = P.wallDir !== 0 && ax === P.wallDir && P.vy > 0 && !P.onGround;
          if (pushingWall) {
            P.vy = Math.min(P.vy, WALL_SLIDE_MAX);
            if (Math.random() < 0.25) {
              particles.emit(P.x + P.wallDir * (PW / 2), P.y - PH * 0.5, { count: 1, color: '#dcecff', speed: 30, life: 0.25, size: 2 });
            }
          } else {
            const maxF = (ay > 0) ? FAST_FALL : MAX_FALL;
            if (P.vy > maxF) P.vy = maxF;
          }
        }

        // Jump / Wall-Jump / Climb-Jump
        if (P.jumpBuf > 0) {
          if (P.onGround || P.coyote > 0) {
            // Normal ground jump
            P.vy = JUMP_VEL;
            P.onGround = false;
            P.coyote = 0;
            P.jumpBuf = 0;
            P.climbing = false;
            G.sfx('jump');
            particles.emit(P.x, P.y, { count: 7, color: '#eaf4ff', speed: 85, angle: -Math.PI / 2, spread: Math.PI * 0.7, life: 0.28, size: 3 });
          } else if (P.wallDir !== 0) {
            // Wall jump or Climb jump
            P.jumpBuf = 0;
            if (P.climbing && ax !== -P.wallDir && P.stamina > 0) {
              // Climb jump straight up (costs stamina)
              P.vy = JUMP_VEL * 0.94;
              P.stamina = Math.max(0, P.stamina - 27.5);
              P.climbing = false;
            } else {
              // Kick off wall (free!)
              P.vx = -P.wallDir * 270;
              P.vy = JUMP_VEL * 0.95;
              P.facing = -P.wallDir;
              P.wallJumpLock = 0.11;
              P.climbing = false;
            }
            G.sfx('jump');
            particles.emit(P.x + P.wallDir * (PW / 2), P.y - PH / 2, { count: 7, color: '#eaf4ff', speed: 90, life: 0.26, size: 3 });
          }
        }
      }

      // Move & collide X
      const stepX = P.vx * dt;
      moveX(stepX);

      // Move & collide Y
      const wasOnGround = P.onGround;
      const stepY = P.vy * dt;
      moveY(stepY);

      if (P.onGround) {
        if (!wasOnGround) {
          G.sfx('land');
          particles.emit(P.x, P.y, { count: 6, color: '#eaf4ff', speed: 70, angle: -Math.PI / 2, spread: Math.PI * 0.85, life: 0.25, size: 3 });
        }
        P.coyote = 0.10;
        if (P.dashTimer <= 0 || P.dashDy >= 0) {
          P.dashes = MAX_DASHES;
          P.stamina = MAX_STAMINA;
        }
        if (P.onSolidGround) {
          P.safeGroundTimer += dt;
          if (P.safeGroundTimer >= 0.22 && trailingRolls.length > 0) {
            collectTrailingRolls();
          }
        } else {
          P.safeGroundTimer = 0;
        }
      } else {
        P.coyote = Math.max(0, P.coyote - dt);
        P.safeGroundTimer = 0;
      }

      // Interact with crystals, springs, rolls, NPCs, spikes
      checkInteractions(dt);

      // Room edge transitions / pit death (safety bounce clouds at bottom in kidMode!)
      if (P.x > G.W - 4) {
        if (!startTransition(1, 0)) P.x = G.W - 4;
      } else if (P.x < 4) {
        if (!startTransition(-1, 0)) P.x = 4;
      } else if (P.y - PH < 2 && P.vy <= 0) {
        if (!startTransition(0, -1)) {
          if (!curRoom.isSummit) P.y = PH + 2;
        }
      } else if (diff.kidMode && P.y > G.H - 18) {
        // Invisible safety bounce cloud — never fall into a pit!
        P.y = G.H - 18;
        P.vy = -650;
        P.dashTimer = 0;
        P.climbing = false;
        P.onGround = false;
        P.dashes = MAX_DASHES;
        P.stamina = MAX_STAMINA;
        G.sfx('spring');
        particles.emit(P.x, G.H - 14, {
          count: 16, color: ['#ffffff', '#ff8ad8', '#cfe8ff'], speed: 150, angle: -Math.PI / 2, spread: Math.PI * 0.9, life: 0.45, size: 5
        });
      } else if (P.y > G.H + 14) {
        if (!startTransition(0, 1)) killPlayer();
      }
    }

    function moveX(dx) {
      if (dx === 0) return;
      const sign = Math.sign(dx);
      let rem = Math.abs(dx);
      while (rem > 0) {
        const s = Math.min(rem, 4);
        const nx = P.x + sign * s;
        if (!overlapsSolid(nx - PW / 2, P.y - PH, PW, PH)) {
          P.x = nx;
        } else {
          // Corner correction (Celeste forgiveness: nudge up/down up to 5px during horizontal dash)
          let nudged = false;
          if (P.dashTimer > 0 && Math.abs(P.dashDy) < 0.2) {
            for (const oy of [-4, 4, -6, 6]) {
              if (!overlapsSolid(nx - PW / 2, P.y - PH + oy, PW, PH)) {
                P.x = nx; P.y += oy; nudged = true; break;
              }
            }
          }
          if (!nudged) { P.vx = 0; break; }
        }
        rem -= s;
      }
    }

    function moveY(dy) {
      P.onGround = false;
      P.onSolidGround = false;
      if (dy === 0) {
        // Still check ground contact 1px below
        const info = {};
        if (overlapsSolid(P.x - PW / 2, P.y - PH + 1, PW, PH, info)) {
          P.onGround = true;
          P.onSolidGround = !!info.solidTile;
          handleStandingOn(info);
        } else if (checkOneWaySupport(P.x, P.y, P.y + 1) != null) {
          P.onGround = true;
          P.onSolidGround = true;
        }
        return;
      }
      const sign = Math.sign(dy);
      let rem = Math.abs(dy);
      while (rem > 0) {
        const s = Math.min(rem, 4);
        const oldY = P.y;
        const ny = P.y + sign * s;
        // One-way platform check when falling
        if (sign > 0) {
          const platY = checkOneWaySupport(P.x, oldY, ny);
          if (platY != null) {
            P.y = platY;
            P.vy = 0;
            P.onGround = true;
            P.onSolidGround = true;
            return;
          }
        }
        const info = {};
        if (!overlapsSolid(P.x - PW / 2, ny - PH, PW, PH, info)) {
          P.y = ny;
        } else {
          // Upward corner correction (Celeste bonk forgiveness!)
          if (sign < 0) {
            let nudged = false;
            for (const ox of [-4, 4, -7, 7]) {
              if (!overlapsSolid(P.x + ox - PW / 2, ny - PH, PW, PH)) {
                P.x += ox; P.y = ny; nudged = true; break;
              }
            }
            if (!nudged) { P.vy = 0; break; }
          } else {
            P.vy = 0;
            P.onGround = true;
            P.onSolidGround = !!info.solidTile;
            handleStandingOn(info);
            break;
          }
        }
        rem -= s;
      }
    }

    function handleStandingOn(info) {
      if (info.crumble && info.crumble.state === 'idle') {
        info.crumble.state = 'shaking';
        info.crumble.t = 0.55;
      }
      if (info.mover && info.mover.state === 'idle') {
        triggerMover(info.mover);
      }
    }

    function triggerMover(mv) {
      mv.state = 'zip';
      mv.t = 0;
      G.sfx('zip');
      G.shake(2.5, 0.1);
    }

    function updateRoomEntities(dt) {
      // Crumbling blocks
      for (const cb of crumbles) {
        if (cb.state === 'shaking') {
          cb.t -= dt;
          if (Math.random() < 0.3) {
            particles.emit(cb.x + G.rand(2, T - 2), cb.y + T, { count: 1, color: '#9c7a65', speed: 30, gravity: 300, life: 0.35, size: 3 });
          }
          if (cb.t <= 0) {
            cb.state = 'gone';
            cb.t = 2.4;
            G.sfx('crumble');
            particles.emit(cb.x + T / 2, cb.y + T / 2, { count: 8, color: ['#8a6a58', '#d4e2f4', '#5c463c'], speed: 100, gravity: 420, life: 0.45, size: 4 });
          }
        } else if (cb.state === 'gone') {
          cb.t -= dt;
          if (cb.t <= 0) {
            // Don't respawn inside Ryan
            const pb = playerBox();
            if (!G.aabb(pb, { x: cb.x, y: cb.y, w: T, h: T })) {
              cb.state = 'idle';
            }
          }
        }
      }

      // Dash crystals
      for (const cr of crystals) {
        if (!cr.active) {
          cr.t -= dt;
          if (cr.t <= 0) {
            cr.active = true;
            particles.emit(cr.x, cr.y, { count: 6, color: '#6ff7b0', speed: 60, life: 0.3, size: 3 });
          }
        }
      }

      // Springs
      for (const sp of springs) {
        if (sp.bounceT > 0) sp.bounceT = Math.max(0, sp.bounceT - dt);
      }

      // Zip-mover blocks
      for (const mv of movers) {
        const oldX = mv.x, oldY = mv.y;
        if (mv.state === 'zip') {
          const dx = mv.tx - mv.x, dy = mv.ty - mv.y;
          const d = Math.hypot(dx, dy);
          const step = mv.speed * dt;
          if (d <= step) {
            mv.x = mv.tx; mv.y = mv.ty;
            mv.state = 'pause'; mv.t = 0.55;
            G.shake(3, 0.1);
            particles.emit(mv.x + mv.w / 2, mv.y + mv.h / 2, { count: 8, color: '#ffd23f', speed: 90, life: 0.25, size: 3 });
          } else {
            mv.x += (dx / d) * step;
            mv.y += (dy / d) * step;
          }
        } else if (mv.state === 'pause') {
          mv.t -= dt;
          if (mv.t <= 0) mv.state = 'return';
        } else if (mv.state === 'return') {
          const dx = mv.sx - mv.x, dy = mv.sy - mv.y;
          const d = Math.hypot(dx, dy);
          const step = 95 * dt;
          if (d <= step) {
            mv.x = mv.sx; mv.y = mv.sy;
            mv.state = 'idle';
          } else {
            mv.x += (dx / d) * step;
            mv.y += (dy / d) * step;
          }
        }
        const mdx = mv.x - oldX, mdy = mv.y - oldY;
        mv.vx = dt > 0 ? mdx / dt : 0;
        mv.vy = dt > 0 ? mdy / dt : 0;

        // Carry Ryan if standing on top or clinging to side of this mover
        if (mdx !== 0 || mdy !== 0) {
          const standing = P.y <= oldY + 3 && P.y >= oldY - 3 && P.x + PW / 2 > oldX && P.x - PW / 2 < oldX + mv.w;
          const clinging = P.climbing && Math.abs((P.y - PH / 2) - (oldY + mv.h / 2)) < (PH + mv.h) / 2 &&
                           (Math.abs((P.x + PW / 2) - oldX) < 5 || Math.abs((P.x - PW / 2) - (oldX + mv.w)) < 5);
          if (standing || clinging) {
            P.x += mdx;
            P.y += mdy;
          }
        }
      }

      // Trailing rolls smoothly follow Ryan in a chain
      for (let i = 0; i < trailingRolls.length; i++) {
        const rl = trailingRolls[i];
        const tx = i === 0 ? P.x - P.facing * 24 : trailingRolls[i - 1].x - P.facing * 18;
        const ty = (i === 0 ? P.y - PH * 0.72 : trailingRolls[i - 1].y) + Math.sin(worldTime * 4 + i) * 3;
        rl.x = G.lerp(rl.x, tx, Math.min(1, dt * 8));
        rl.y = G.lerp(rl.y, ty, Math.min(1, dt * 8));
      }
    }

    function checkInteractions() {
      const pb = playerBox();

      // Dash crystals
      for (const cr of crystals) {
        if (!cr.active) continue;
        if (G.dist(P.x, P.y - PH / 2, cr.x, cr.y) < 22) {
          cr.active = false;
          cr.t = 2.2;
          P.dashes = MAX_DASHES;
          P.stamina = MAX_STAMINA;
          hitstop = 0.03;
          G.sfx('crystal');
          particles.emit(cr.x, cr.y, { count: 14, color: ['#6ff7b0', '#c8ffdf', '#ffffff'], speed: 150, life: 0.4, size: 3 });
        }
      }

      // Springs
      for (const sp of springs) {
        const sb = { x: sp.x + 2, y: sp.y + 8, w: T - 4, h: T - 8 };
        if (G.aabb(pb, sb) && P.vy >= -80) {
          P.vy = -660;
          P.dashTimer = 0;
          P.climbing = false;
          P.onGround = false;
          P.dashes = MAX_DASHES;
          P.stamina = MAX_STAMINA;
          sp.bounceT = 0.25;
          G.sfx('spring');
          particles.emit(sp.x + T / 2, sp.y + 8, { count: 10, color: ['#ffd23f', '#ffffff'], speed: 130, angle: -Math.PI / 2, spread: Math.PI * 0.6, life: 0.3, size: 3 });
        }
      }

      // Rolls (Celeste strawberries!)
      for (const rl of roomRolls) {
        if (rl.following) continue;
        if (G.dist(P.x, P.y - PH / 2, rl.x, rl.y) < 24) {
          rl.following = true;
          trailingRolls.push(rl);
          G.sfx('rollTouch');
          particles.emit(rl.x, rl.y, { count: 8, color: rl.golden ? ['#ffd23f', '#ffffff'] : ['#f0c27a', '#ffffff'], speed: 90, life: 0.35, size: 3 });
        }
      }

      // NPCs (Aspen meow, Summit card piece)
      for (const npc of curRoom.npcs) {
        const nx = (npc.tx + 0.5) * T, ny = npc.ty * T;
        if (npc.type === 'aspen') {
          if (!aspenMeowed && G.dist(P.x, P.y, nx, ny) < 120) {
            aspenMeowed = true;
            G.sfx('meow');
          }
        } else if (npc.type === 'card' && !celebration) {
          if (G.dist(P.x, P.y - PH / 2, nx, ny) < 30) {
            // Collect any trailing rolls too!
            if (trailingRolls.length > 0) collectTrailingRolls();
            celebration = { t: 0, done: false };
            P.vx = 0; P.vy = 0; P.dashTimer = 0;
            G.sfx('piece');
            G.toast('CARD PIECE RECOVERED!', 2.2, '#ffd23f');
            particles.emit(nx, ny, { count: 32, color: ['#ffd23f', '#ff66cc', '#5ec8ff', '#ffffff'], speed: 220, life: 0.9, size: 5 });
          }
        }
      }

      // Spikes (forgiving upward safety bounce with sparkle in kidMode!)
      const spikeHit = checkSpikeCollision();
      if (spikeHit) {
        if (diff.kidMode) {
          P.vy = spikeHit === 'v' ? 240 : -520;
          P.dashTimer = 0;
          P.climbing = false;
          P.onGround = false;
          P.dashes = MAX_DASHES;
          P.stamina = MAX_STAMINA;
          if (P.spikeBounceCd <= 0) {
            P.spikeBounceCd = 0.28;
            G.sfx('spring');
            particles.emit(P.x, P.y - PH / 2, {
              count: 14, color: ['#ff8ad8', '#ffd23f', '#ffffff'], speed: 150, angle: -Math.PI / 2, spread: Math.PI, life: 0.4, size: 4
            });
          }
        } else {
          killPlayer();
        }
      }
    }

    // ------------------------------------------------------------ Draw
    function drawRoomContents(c, rm, isCurrent) {
      // Static tiles & spikes
      c.drawImage(rm.staticCanvas, 0, 0);

      // Wind streaks in wind rooms
      if (rm.wind) {
        c.save();
        c.strokeStyle = 'rgba(220,235,255,0.22)';
        c.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const wx = ((worldTime * 420 + i * 113) % (G.W + 140)) - 70;
          const wy = 40 + (i * 41) % (G.H - 80);
          c.beginPath();
          c.moveTo(wx, wy);
          c.lineTo(wx + 55, wy + 4);
          c.stroke();
        }
        c.restore();
      }

      // Summit pine trees backdrop
      if (rm.isSummit) {
        drawPine(c, 130, 20 * T, 1.1);
        drawPine(c, 175, 20 * T, 0.85);
        drawPine(c, 810, 20 * T, 1.0);
        drawPine(c, 860, 22 * T, 1.25);
      }

      if (!isCurrent) return;

      // Movers (tracks + blocks)
      for (const mv of movers) {
        // Track rail
        const cx1 = mv.sx + mv.w / 2, cy1 = mv.sy + mv.h / 2;
        const cx2 = mv.tx + mv.w / 2, cy2 = mv.ty + mv.h / 2;
        c.save();
        c.strokeStyle = '#141626'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(cx1, cy1); c.lineTo(cx2, cy2); c.stroke();
        c.strokeStyle = '#535a80'; c.lineWidth = 2; c.setLineDash([6, 6]);
        c.beginPath(); c.moveTo(cx1, cy1); c.lineTo(cx2, cy2); c.stroke();
        c.restore();
        // End pulley
        c.fillStyle = '#3b4063';
        c.beginPath(); c.arc(cx2, cy2, 7, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#8b93bd';
        c.beginPath(); c.arc(cx2, cy2, 3, 0, Math.PI * 2); c.fill();

        // Mover body
        const mx = Math.round(mv.x), my = Math.round(mv.y);
        c.fillStyle = '#1b1f33';
        c.fillRect(mx, my, mv.w, mv.h);
        c.fillStyle = '#343b5c';
        c.fillRect(mx + 2, my + 2, mv.w - 4, mv.h - 4);
        c.fillStyle = '#e8f4ff';
        c.fillRect(mx, my, mv.w, 3);
        // Rivets
        c.fillStyle = '#6c75a1';
        c.fillRect(mx + 4, my + 5, 2, 2); c.fillRect(mx + mv.w - 6, my + 5, 2, 2);
        c.fillRect(mx + 4, my + mv.h - 6, 2, 2); c.fillRect(mx + mv.w - 6, my + mv.h - 6, 2, 2);
        // Traffic light jewel
        const lightCol = mv.state === 'zip' ? '#5cff8d' : (mv.state === 'pause' ? '#ffd23f' : '#ff4d6d');
        c.fillStyle = '#111';
        c.fillRect(mx + mv.w / 2 - 5, my + mv.h / 2 - 5, 10, 10);
        c.fillStyle = lightCol;
        c.fillRect(mx + mv.w / 2 - 3, my + mv.h / 2 - 3, 6, 6);
      }

      // Crumbling blocks
      for (const cb of crumbles) {
        if (cb.state === 'gone') {
          c.strokeStyle = 'rgba(200,215,240,0.28)';
          c.setLineDash([3, 3]);
          c.strokeRect(cb.x + 1, cb.y + 1, T - 2, T - 2);
          c.setLineDash([]);
          continue;
        }
        const ox = cb.state === 'shaking' ? G.rand(-2, 2) : 0;
        const oy = cb.state === 'shaking' ? G.rand(-1, 1) : 0;
        const x = Math.round(cb.x + ox), y = Math.round(cb.y + oy);
        c.fillStyle = '#6e5245';
        c.fillRect(x, y, T, T);
        c.fillStyle = '#8c6b5a';
        c.fillRect(x + 2, y + 2, T - 4, T - 4);
        c.fillStyle = '#e6f2ff';
        c.fillRect(x, y, T, 3);
        // Cracks
        c.fillStyle = '#33221c';
        c.fillRect(x + 6, y + 4, 2, 6);
        c.fillRect(x + 8, y + 10, 5, 2);
        c.fillRect(x + 12, y + 12, 2, 5);
      }

      // Springs
      for (const sp of springs) {
        const stretch = sp.bounceT > 0 ? Math.sin((sp.bounceT / 0.25) * Math.PI) * 6 : 0;
        const topY = sp.y + T - 8 - stretch;
        // Coil
        c.fillStyle = '#d8d8e8';
        c.fillRect(sp.x + 6, topY + 3, 8, (sp.y + T) - (topY + 3));
        c.fillStyle = '#40405a';
        c.fillRect(sp.x + 8, topY + 5, 4, (sp.y + T) - (topY + 5));
        // Red/gold spring cap
        c.fillStyle = '#e84a5f';
        c.fillRect(sp.x + 2, topY, T - 4, 4);
        c.fillStyle = '#ffd23f';
        c.fillRect(sp.x + 4, topY, T - 8, 2);
      }

      // Dash crystals
      for (const cr of crystals) {
        const bob = Math.sin(worldTime * 4 + cr.x * 0.05) * 3;
        const cx = cr.x, cy = cr.y + bob;
        if (!cr.active) {
          c.strokeStyle = 'rgba(111,247,176,0.35)';
          c.beginPath();
          c.moveTo(cx, cy - 9); c.lineTo(cx + 8, cy); c.lineTo(cx, cy + 9); c.lineTo(cx - 8, cy);
          c.closePath(); c.stroke();
          continue;
        }
        // Glow
        c.save();
        c.globalAlpha = 0.25 + 0.12 * Math.sin(worldTime * 6);
        c.fillStyle = '#6ff7b0';
        c.beginPath(); c.arc(cx, cy, 14, 0, Math.PI * 2); c.fill();
        c.restore();
        // Emerald diamond
        c.fillStyle = '#2ad984';
        c.beginPath();
        c.moveTo(cx, cy - 10); c.lineTo(cx + 9, cy); c.lineTo(cx, cy + 10); c.lineTo(cx - 9, cy);
        c.closePath(); c.fill();
        c.fillStyle = '#b8ffda';
        c.beginPath();
        c.moveTo(cx, cy - 7); c.lineTo(cx + 4, cy - 1); c.lineTo(cx, cy + 2); c.lineTo(cx - 4, cy - 1);
        c.closePath(); c.fill();
      }

      // NPCs (Signposts, Lantern, Campfire, Aspen, Ellen, Card Piece)
      for (const npc of rm.npcs) {
        const nx = (npc.tx + 0.5) * T, ny = npc.ty * T;
        if (npc.type === 'sign') {
          c.fillStyle = '#5c3c28'; c.fillRect(nx - 2, ny - 20, 4, 20);
          c.fillStyle = '#8c6142'; c.fillRect(nx - 12, ny - 26, 24, 14);
          c.fillStyle = '#e6f2ff'; c.fillRect(nx - 12, ny - 27, 24, 3);
          c.fillStyle = '#3b2416'; c.fillRect(nx - 8, ny - 21, 16, 2); c.fillRect(nx - 8, ny - 17, 12, 2);
          if (G.dist(P.x, P.y, nx, ny) < 88) {
            G.drawSpeech(c, nx, ny - 32, npc.text, { size: 9, maxWidth: 260 });
          }
        } else if (npc.type === 'lantern') {
          c.fillStyle = '#3c3e52'; c.fillRect(nx - 2, ny - 26, 4, 26);
          c.fillStyle = '#3c3e52'; c.fillRect(nx - 5, ny - 26, 10, 3);
          const fl = 0.7 + 0.3 * Math.sin(worldTime * 9);
          c.save(); c.globalAlpha = 0.25 * fl; c.fillStyle = '#ffb84d';
          c.beginPath(); c.arc(nx, ny - 20, 30, 0, Math.PI * 2); c.fill(); c.restore();
          c.fillStyle = '#ffe28a'; c.fillRect(nx - 3, ny - 23, 6, 7);
        } else if (npc.type === 'campfire') {
          // Logs
          c.fillStyle = '#5a3520'; c.fillRect(nx - 12, ny - 5, 24, 5);
          c.fillStyle = '#3d2214'; c.fillRect(nx - 8, ny - 7, 16, 4);
          // Warm glow
          c.save(); c.globalAlpha = 0.22 + 0.08 * Math.sin(worldTime * 8);
          c.fillStyle = '#ff944d';
          c.beginPath(); c.arc(nx, ny - 14, 52, 0, Math.PI * 2); c.fill(); c.restore();
          // Animated flames
          const f1 = Math.sin(worldTime * 14) * 3;
          c.fillStyle = '#ff5e3a';
          c.beginPath(); c.moveTo(nx - 9, ny - 5); c.lineTo(nx + f1 * 0.5, ny - 24 - f1); c.lineTo(nx + 9, ny - 5); c.fill();
          c.fillStyle = '#ffd23f';
          c.beginPath(); c.moveTo(nx - 5, ny - 5); c.lineTo(nx - f1 * 0.4, ny - 16 + f1 * 0.5); c.lineTo(nx + 5, ny - 5); c.fill();
        } else if (npc.type === 'aspen') {
          G.drawCat(c, nx, ny, { who: 'aspen', pose: 'sit', facing: P.x < nx ? -1 : 1, t: worldTime, scale: 2 });
          G.text('Aspen', nx, ny - 34, { size: 8, align: 'center', color: '#f5e2c4' });
          if (G.dist(P.x, P.y, nx, ny) < 120) {
            G.drawSpeech(c, nx, ny - 38, npc.text, { size: 10 });
          }
        } else if (npc.type === 'ellen') {
          G.drawPerson(c, nx, ny, { who: 'ellen', facing: -1, cheer: true, t: worldTime, scale: 2, label: true });
          G.drawSpeech(c, nx, ny - 46, npc.text, { size: 10 });
        } else if (npc.type === 'card' && !celebration) {
          const bob = Math.sin(worldTime * 3.5) * 5;
          const cy = ny + bob;
          c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(worldTime * 5);
          c.fillStyle = '#ffe999';
          c.beginPath(); c.arc(nx, cy, 24, 0, Math.PI * 2); c.fill(); c.restore();
          // Glowing Christmas Card Piece
          c.fillStyle = '#fff9e6'; c.fillRect(nx - 11, cy - 14, 22, 28);
          c.fillStyle = '#d93848'; c.fillRect(nx - 9, cy - 12, 18, 24);
          c.fillStyle = '#ffd23f'; c.fillRect(nx - 2, cy - 12, 4, 24); c.fillRect(nx - 9, cy - 2, 18, 4);
          c.fillStyle = '#ffffff'; c.fillRect(nx - 1, cy - 1, 2, 2);
        }
      }

      // Rolls (uncollected & trailing)
      for (const rl of roomRolls) {
        G.drawRoll(c, rl.x, rl.y, { golden: rl.golden, t: worldTime, scale: rl.golden ? 2.4 : 2 });
      }
    }

    function drawPine(c, x, y, s) {
      c.fillStyle = '#3b2418';
      c.fillRect(x - 4 * s, y - 14 * s, 8 * s, 14 * s);
      const layers = [[30, 12, 24], [24, 26, 22], [18, 40, 20]];
      for (const [w, oy, h] of layers) {
        c.fillStyle = '#1e3c47';
        c.beginPath();
        c.moveTo(x - w * s, y - oy * s);
        c.lineTo(x, y - (oy + h) * s);
        c.lineTo(x + w * s, y - oy * s);
        c.closePath();
        c.fill();
        // Snow tips
        c.fillStyle = '#dcecff';
        c.beginPath();
        c.moveTo(x - w * 0.45 * s, y - (oy + h * 0.55) * s);
        c.lineTo(x, y - (oy + h) * s);
        c.lineTo(x + w * 0.45 * s, y - (oy + h * 0.55) * s);
        c.closePath();
        c.fill();
      }
    }

    function draw(c) {
      if (transition) {
        // Celeste smooth camera slide between rooms
        const k = 1 - Math.pow(1 - Math.min(1, transition.t / transition.dur), 3);
        const ox = -transition.dirX * G.W * k;
        const oy = -transition.dirY * G.H * k;

        c.drawImage(getBgCanvas(transition.toRoom.gy, transition.toRoom.isSummit), 0, 0);

        c.save();
        c.translate(Math.round(ox), Math.round(oy));
        drawRoomContents(c, transition.fromRoom, false);
        c.restore();

        c.save();
        c.translate(Math.round(ox + transition.dirX * G.W), Math.round(oy + transition.dirY * G.H));
        drawRoomContents(c, transition.toRoom, false);
        c.restore();

        // Draw Ryan sliding smoothly
        const rx = G.lerp(transition.startX, transition.targetX + transition.dirX * G.W, k) + ox;
        const ry = G.lerp(transition.startY, transition.targetY + transition.dirY * G.H, k) + oy;
        const hc = getHairColor();
        G.drawRyan(c, rx, ry, { facing: P.facing, state: 'jump', t: P.animT, hairColor: hc.hair, hairDark: hc.hairDark });
        return;
      }

      // Sky & parallax mountain backdrop
      c.drawImage(getBgCanvas(curRoom.gy, curRoom.isSummit), 0, 0);

      // Room tiles & dynamic objects
      drawRoomContents(c, curRoom, true);

      // Dash afterimages
      for (const a of afterimages) {
        const alpha = (a.life / a.max) * 0.48;
        G.drawRyan(c, a.x, a.y, { facing: a.facing, state: a.state, t: P.animT, hairColor: a.hairColor, alpha });
      }

      // Ryan (or death burst rings)
      if (P.dead) {
        for (const rg of P.deathRings) {
          if (rg.r <= 0.5) continue;
          c.fillStyle = rg.color;
          c.beginPath(); c.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); c.fill();
        }
      } else {
        const hc = getHairColor();
        const lowStam = P.stamina < Math.min(28, MAX_STAMINA * 0.28);
        const redFlash = lowStam && Math.floor(worldTime * 16) % 2 === 0;
        const st = celebration ? (Math.floor(worldTime * 6) % 2 ? 'jump' : 'idle') : getRyanState();
        G.drawRyan(c, P.x, P.y, {
          facing: P.facing, state: st, t: P.animT,
          hairColor: redFlash ? '#ff4a5f' : hc.hair,
          hairDark: redFlash ? '#a82035' : hc.hairDark
        });
        if (redFlash) {
          // Subtle red fatigue outline/sweat indicator
          c.save();
          c.globalAlpha = 0.35;
          c.fillStyle = '#ff3850';
          c.fillRect(Math.round(P.x - PW / 2), Math.round(P.y - PH), PW, PH);
          c.restore();
        }
        // Subtle stamina bar when climbing or regenerating
        if (P.climbing || P.stamina < MAX_STAMINA - 1) {
          const bw = 28, bh = 4;
          const bx = Math.round(P.x - bw / 2), by = Math.round(P.y - PH - 10);
          const frac = G.clamp(P.stamina / MAX_STAMINA, 0, 1);
          c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
          c.fillStyle = frac < 0.28 ? '#ff4a5f' : '#6ff7b0';
          c.fillRect(bx, by, Math.round(bw * frac), bh);
        }
      }

      // Particles & foreground snow
      particles.draw(c, 0, 0);
      c.fillStyle = 'rgba(240,248,255,0.72)';
      for (const s of snow) {
        const sz = s.z > 1.2 ? 3 : 2;
        c.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
      }
    }

    function drawUI(c) {
      // Room title banner (moves to top-left under HUD in kidMode so it never overlaps bottom banner)
      if (roomBanner.t > 0) {
        const a = Math.min(1, roomBanner.t * 1.5, (2.6 - roomBanner.t) * 4);
        const by = diff.kidMode ? 44 : G.H - 34;
        c.save();
        c.globalAlpha = a * 0.6;
        const w = G.measure(roomBanner.text, 10) + 20;
        c.fillStyle = '#0d0c1d';
        c.fillRect(12, by, w, 24);
        c.restore();
        G.text(roomBanner.text, 22, by + 7, { size: 10, color: '#e6d8ff', alpha: a });
      }
      // Subtle dash pip indicator top-center
      const pipW = 10, gap = 6;
      const totalW = MAX_DASHES * pipW + (MAX_DASHES - 1) * gap;
      const sx = G.W / 2 - totalW / 2;
      for (let i = 0; i < MAX_DASHES; i++) {
        const avail = i < P.dashes;
        c.fillStyle = 'rgba(0,0,0,0.5)';
        c.fillRect(sx + i * (pipW + gap) - 1, 13, pipW + 2, 10);
        c.fillStyle = avail ? (MAX_DASHES >= 2 && P.dashes >= 2 ? '#ff66cc' : '#c4a465') : '#324863';
        c.fillRect(sx + i * (pipW + gap), 14, pipW, 8);
      }

      // Kid-Mode guidance arrows & instructions
      if (diff.kidMode && !celebration && !transition) {
        if (curRoom.id === 'base_camp') {
          G.drawKidGuide(c, 'Hold RIGHT -> and press SPACE to jump!', G.W - 24, 20 * T);
        } else if (curRoom.id === 'first_steps') {
          G.drawKidGuide(c, 'Press C to dash through the air! Bounce on the spring ->', G.W - 24, 18 * T);
        } else if (curRoom.id === 'aspens_ledge') {
          if (!aspenMeowed) {
            G.drawKidGuide(c, 'Walk RIGHT -> say hi to Aspen, then keep going right!', 22.5 * T, 18 * T);
          } else {
            G.drawKidGuide(c, 'Walk RIGHT -> to reach The Summit!', G.W - 24, 18 * T);
          }
        } else if (curRoom.isSummit) {
          G.drawKidGuide(c, 'Jump to the red card by Ellen!', 28.5 * T, 17 * T);
        } else {
          G.drawKidGuide(c, 'Hold RIGHT -> and press SPACE to jump, C to dash!', G.W - 24, G.H / 2);
        }
      }
    }

    // ------------------------------------------------------------ Debug hook
    function warpTo(roomIdOrIndex) {
      let rm = typeof roomIdOrIndex === 'number' ? rooms[roomIdOrIndex] : roomById[roomIdOrIndex];
      if (!rm) return 'Room not found. Available: ' + rooms.map((r, i) => i + ':' + r.id).join(', ');
      transition = null;
      celebration = null;
      curRoom = rm;
      spawnPt = { x: (rm.spawn.tx + 0.5) * T, y: (rm.spawn.ty + 1) * T };
      populateRoom(rm);
      respawnPlayer();
      return 'Warped to ' + rm.index + ':' + rm.id + ' (' + rm.title + ')';
    }

    const scene = {
      enter() {
        populateRoom(curRoom);
        G.music.play('summit');
        G.debug = {
          warp: warpTo,
          listRooms: () => rooms.map((r, i) => ({ index: i, id: r.id, title: r.title, gx: r.gx, gy: r.gy })),
          godMode: (on = true) => { P.godMode = !!on; return P.godMode; },
          pos: () => ({ room: curRoom.id, x: Math.round(P.x), y: Math.round(P.y), dashes: P.dashes, stamina: Math.round(P.stamina), onGround: P.onGround }),
          setPos: (x, y) => { P.x = x; P.y = y; P.vx = 0; P.vy = 0; },
          complete: () => { warpTo('the_summit'); P.x = 28.5 * T; P.y = 17.5 * T; }
        };
      },
      update,
      draw,
      drawUI,
      exit() {
        G.music.stop();
      }
    };

    return scene;
  }

  G.registerWorld({
    index: 1,
    id: 'summit',
    name: 'The Summit',
    subtitle: 'Just breathe. You can do this.',
    color: '#2b1e4a',
    controls: [
      'Arrows / WASD: move & aim dash',
      'Space / Z: jump & wall-jump',
      'C / K / Shift: 8-way air dash',
      'Hold X / J: grab & climb walls'
    ],
    hud: true,
    create: createSummitScene
  });
})();
