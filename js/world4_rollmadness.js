// =====================================================================
//  WORLD 4: ROLL MADNESS  (Geometry Dash homage)
//  Auto-scrolling neon rhythm platformer synced to an original 140 BPM
//  chiptune track. Cube & Ship modes, gravity flips, pads, orbs,
//  practice mode checkpoints, 6 collectible rolls + 1 Golden Roll.
// =====================================================================
(function () {
  const BPM = 140;
  const BEAT_DUR = 60 / BPM;
  const BASE_PPB = 160; // pixels per beat at 1.0x speed (~373 px/s)
  const TOTAL_BEATS = 192;

  const GROUND_Y = 420;
  const CEIL_Y = 60;
  const TILE = 40;
  const PLAYER_SIZE = 36;
  const PLAYER_SCREEN_X = 230;

  // Physics constants (tuned so jump arc = 1.20 beats at every gdSpeed)
  const GRAVITY = 2800;
  const JUMP_VY = -720;
  const PAD_VY = -960;
  const ORB_VY = -740;
  const SHIP_GRAV = 1100;
  const SHIP_THRUST = 2300;
  const SHIP_MAX_VY = 380;

  // -------------------------------------------------------------------
  //  ORIGINAL CHIPTUNE MUSIC (140 BPM main + 112 BPM practice loop)
  // -------------------------------------------------------------------
  function rep(str, n) { return Array(n).fill(str).join(' '); }

  const DRUM_MAIN = rep('k h s h k h s h', 3) + ' k h s h k s k s';
  const DRUM_DROP = rep('k h s h k k s h', 3) + ' k h s s k s s s';
  const DRUM_HALF = rep('k . h . s . h .', 3) + ' k . h . s h s h';

  const BASS_A =
    'A2 A3 A2 A3 A2 A3 A2 A3 F2 F3 F2 F3 F2 F3 F2 F3 ' +
    'C3 C4 C3 C4 C3 C4 C3 C4 G2 G3 G2 G3 G2 G3 G2 G3';
  const BASS_B =
    'D2 D3 D2 D3 D2 D3 D2 D3 Bb2 Bb3 Bb2 Bb3 Bb2 Bb3 Bb2 Bb3 ' +
    'F2 F3 F2 F3 F2 F3 F2 F3 C3 C4 C3 C4 G2 G3 G2 G3';
  const BASS_C =
    'E2 E3 E2 E3 E2 E3 E2 E3 C3 C4 C3 C4 C3 C4 C3 C4 ' +
    'G2 G3 G2 G3 G2 G3 G2 G3 D3 D4 D3 D4 B2 B3 B2 B3';

  const LEAD_1 =
    'A4 . C5 . E5 - D5 C5 F4 . A4 . C5 - B4 A4 ' +
    'C5 . E5 . G5 - F5 E5 G4 . B4 . D5 - C5 B4 ' +
    'A4 C5 E5 A5 - G5 E5 C5 F4 A4 C5 F5 - E5 C5 A4 ' +
    'C5 E5 G5 C6 - B5 G5 E5 G4 B4 D5 G5 - E5 D5 B4';
  const LEAD_2 =
    'A5 - E5 C5 A4 C5 E5 G5 F5 - C5 A4 F4 A4 C5 E5 ' +
    'G5 - E5 C5 G4 C5 E5 G5 D5 - B4 G4 B4 D5 G5 B5 ' +
    'A5 E5 C5 E5 A5 E5 C5 E5 F5 C5 A4 C5 F5 C5 A4 C5 ' +
    'G5 E5 C5 E5 G5 E5 C5 E5 G5 D5 B4 D5 G5 F5 E5 D5';
  const LEAD_3 =
    'D5 . F5 . A5 - G5 F5 Bb4 . D5 . F5 - E5 D5 ' +
    'F5 . A5 . C6 - Bb5 A5 C5 . E5 . G5 - F5 E5 ' +
    'D5 F5 A5 D6 - C6 A5 F5 Bb4 D5 F5 Bb5 - A5 F5 D5 ' +
    'F5 A5 C6 F6 - E6 C6 A5 G5 E5 C5 E5 G5 B5 D6 .';
  const LEAD_4 =
    'E5 . G5 . B5 - A5 G5 C5 . E5 . G5 - F#5 E5 ' +
    'G5 . B5 . D6 - C6 B5 D5 . F#5 . A5 - G5 F#5 ' +
    'E5 G5 B5 E6 - D6 B5 G5 C5 E5 G5 C6 - B5 G5 E5 ' +
    'G5 B5 D6 G6 - F#6 D6 B5 A5 F#5 D5 F#5 A5 B5 D6 .';

  const ARP_A =
    'A4 C5 E5 C5 A4 C5 E5 C5 F4 A4 C5 A4 F4 A4 C5 A4 ' +
    'C5 E5 G5 E5 C5 E5 G5 E5 G4 B4 D5 B4 G4 B4 D5 B4';
  const ARP_B =
    'D4 F4 A4 F4 D4 F4 A4 F4 Bb4 D5 F5 D5 Bb4 D5 F5 D5 ' +
    'F4 A4 C5 A4 F4 A4 C5 A4 C5 E5 G5 E5 G4 B4 D5 B4';
  const ARP_C =
    'E4 G4 B4 G4 E4 G4 B4 G4 C5 E5 G5 E5 C5 E5 G5 E5 ' +
    'G4 B4 D5 B4 G4 B4 D5 B4 D4 F#4 A4 F#4 B4 D5 F#5 D5';

  G.music.define('rollmadness', {
    bpm: BPM,
    div: 2,
    loop: true,
    channels: [
      {
        wave: 'noise', vol: 0.055,
        notes: [
          DRUM_HALF, DRUM_MAIN, // Sec 1 (0-32)
          DRUM_MAIN, DRUM_DROP, // Sec 2 (32-64)
          DRUM_MAIN, DRUM_DROP, // Sec 3 (64-96)
          DRUM_DROP, DRUM_DROP, // Sec 4 (96-128)
          DRUM_MAIN, DRUM_DROP, // Sec 5 (128-160)
          DRUM_DROP, DRUM_DROP  // Sec 6 (160-192)
        ].join(' ')
      },
      {
        wave: 'triangle', vol: 0.095,
        notes: [
          rep(BASS_A, 2),
          rep(BASS_A, 2),
          rep(BASS_B, 2),
          rep(BASS_B, 2),
          rep(BASS_C, 2),
          rep(BASS_C, 2)
        ].join(' ')
      },
      {
        wave: 'square', vol: 0.052,
        notes: [LEAD_1, LEAD_2, LEAD_3, LEAD_3, LEAD_4, LEAD_4].join(' ')
      },
      {
        wave: 'sawtooth', vol: 0.025,
        notes: [
          rep(ARP_A, 2),
          rep(ARP_A, 2),
          rep(ARP_B, 2),
          rep(ARP_B, 2),
          rep(ARP_C, 2),
          rep(ARP_C, 2)
        ].join(' ')
      }
    ]
  });

  // Chill Geometry Dash-inspired practice mode loop
  G.music.define('rollmadness_practice', {
    bpm: 112,
    div: 2,
    loop: true,
    channels: [
      { wave: 'noise', vol: 0.03, notes: rep('k . h . s . h .', 4) },
      { wave: 'triangle', vol: 0.075, notes: 'C3 - G2 - A2 - E2 - F2 - C2 - G2 - D2 -' },
      { wave: 'sine', vol: 0.06, notes: 'E4 G4 C5 G4 E4 C4 E4 G4 A4 C5 E5 C5 F4 A4 C5 A4 G4 B4 D5 B4 G4 D4 G4 B4 C5 G4 E4 G4 D5 B4 G4 B4' }
    ]
  });

  // -------------------------------------------------------------------
  //  SECTION PALETTES (smoothly interpolated as player progresses)
  // -------------------------------------------------------------------
  const SECTIONS = [
    { start: 0,   name: 'STEREO ROLLS',      bg1: '#0b1854', bg2: '#1a42a8', ground: '#0a1238', line: '#4df3ff', accent: '#33d6ff', motif: 'rolls' },
    { start: 32,  name: 'CIRCE SECTION',     bg1: '#2e0b4f', bg2: '#7a1682', ground: '#1f0736', line: '#ff5ce6', accent: '#ff7ef2', motif: 'circe' },
    { start: 64,  name: 'ASPEN SECTION',     bg1: '#063338', bg2: '#0f7a68', ground: '#042226', line: '#4dffb8', accent: '#6effc8', motif: 'aspen' },
    { start: 96,  name: 'SIDEPIECE WAS HERE',bg1: '#451208', bg2: '#a83810', ground: '#2e0b05', line: '#ffae33', accent: '#ffd24d', motif: 'rolls' },
    { start: 128, name: 'SLEIGH SHIP',       bg1: '#4a0818', bg2: '#9e1934', ground: '#300510', line: '#ffe066', accent: '#ff6b6b', motif: 'xmas'  },
    { start: 160, name: 'GRAND FINALE',      bg1: '#0a265c', bg2: '#5c18a8', ground: '#07183b', line: '#66ffff', accent: '#ffd23f', motif: 'finale'}
  ];

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function lerpColor(h1, h2, t) {
    const a = hexToRgb(h1), b = hexToRgb(h2);
    const r = Math.round(G.lerp(a[0], b[0], t));
    const g = Math.round(G.lerp(a[1], b[1], t));
    const bl = Math.round(G.lerp(a[2], b[2], t));
    return `rgb(${r},${g},${bl})`;
  }
  function getPalette(beat) {
    let idx = 0;
    for (let i = SECTIONS.length - 1; i >= 0; i--) {
      if (beat >= SECTIONS[i].start) { idx = i; break; }
    }
    const cur = SECTIONS[idx];
    const next = SECTIONS[Math.min(idx + 1, SECTIONS.length - 1)];
    const transStart = next.start - 2.5;
    if (idx < SECTIONS.length - 1 && beat > transStart) {
      const t = G.clamp((beat - transStart) / 2.5, 0, 1);
      return {
        bg1: lerpColor(cur.bg1, next.bg1, t),
        bg2: lerpColor(cur.bg2, next.bg2, t),
        ground: lerpColor(cur.ground, next.ground, t),
        line: lerpColor(cur.line, next.line, t),
        accent: lerpColor(cur.accent, next.accent, t),
        motif: t > 0.5 ? next.motif : cur.motif
      };
    }
    return cur;
  }

  // -------------------------------------------------------------------
  //  LEVEL BUILDER (positions defined in beats, scaled by pixelsPerBeat)
  // -------------------------------------------------------------------
  function buildLevel(gdSpeed, isEasy, isKid = false) {
    const ppb = BASE_PPB * gdSpeed;
    const bx = (b) => b * ppb;
    const rowTop = (r) => GROUND_Y - (r + 1) * TILE;

    const blocks = [];
    const spikes = [];
    const saws = [];
    const pads = [];
    const orbs = [];
    const portals = [];
    const rolls = [];
    const checkpoints = [];
    const banners = [];

    const addBlock = (beat, lenBeats, y, h, opts = {}) => {
      if (isEasy && opts.hardOnly) return;
      blocks.push({
        beat, lenBeats,
        x: bx(beat),
        w: Math.max(TILE, lenBeats * ppb),
        y, h,
        graffiti: opts.graffiti || null,
        color: opts.color || null
      });
    };
    const addFloorBlock = (beat, lenBeats, row, hRows = 1, opts = {}) => {
      const h = hRows * TILE;
      const y = GROUND_Y - (row + hRows) * TILE;
      addBlock(beat, lenBeats, y, h, opts);
    };
    const addCeilBlock = (beat, lenBeats, hRows = 1, opts = {}) => {
      addBlock(beat, lenBeats, CEIL_Y, hRows * TILE, opts);
    };

    const addSpike = (beat, yBase, opts = {}) => {
      if (isEasy && opts.hardOnly) return;
      const dx = opts.dx || 0;
      const flip = !!opts.flip;
      spikes.push({
        beat,
        x: bx(beat) + dx,
        y: yBase, // base y (bottom if upright, top if flipped)
        w: 36, h: 36,
        flip
      });
    };
    const addFloorSpike = (beat, count = 1, opts = {}) => {
      const yBase = opts.yBase != null ? opts.yBase : GROUND_Y;
      for (let i = 0; i < count; i++) {
        const isHard = opts.hardOnly || (count >= 3 && i === 2);
        addSpike(beat, yBase, { dx: i * 34, hardOnly: isHard });
      }
    };
    const addCeilSpike = (beat, count = 1, opts = {}) => {
      const yBase = opts.yBase != null ? opts.yBase : CEIL_Y;
      for (let i = 0; i < count; i++) {
        const isHard = opts.hardOnly || (count >= 3 && i === 2);
        addSpike(beat, yBase, { dx: i * 34, flip: true, hardOnly: isHard });
      }
    };

    const addSaw = (beat, y, r = 24, opts = {}) => {
      if (isEasy && opts.hardOnly) return;
      saws.push({ beat, x: bx(beat), y, r });
    };
    const addPad = (beat, yBase, flip = false) => {
      pads.push({ beat, x: bx(beat), y: yBase, flip, triggered: false });
    };
    const addOrb = (beat, y) => {
      orbs.push({ beat, x: bx(beat), y, r: 22, used: false });
    };
    const addPortal = (beat, kind) => {
      portals.push({ beat, x: bx(beat), kind, triggered: false });
    };
    const addRoll = (id, beat, y, golden = false) => {
      rolls.push({ id, beat, x: bx(beat), y, golden });
    };
    const addCP = (beat, y, mode = 'cube', gravDir = 1) => {
      checkpoints.push({ beat, x: bx(beat), y, mode, gravDir, reached: false });
    };
    const addBanner = (beat, text, sub = '') => {
      banners.push({ beat, x: bx(beat), text, sub });
    };

    // ===============================================================
    //  KID MODE (SUPER EASY): Bright, well-spaced simple jumps & wide ship!
    //  No tight corridors, no gravity flips, lots of shiny Rolls!
    // ===============================================================
    if (isKid) {
      addBanner(5.0, 'STEREO ROLLS', 'PRESS SPACE TO JUMP!');
      addFloorSpike(10.0, 1);
      addRoll(0, 13.5, GROUND_Y - 78, false);
      addFloorSpike(17.0, 1);

      // Gentle staircase with Roll
      addFloorBlock(22.0, 2.2, 0, 1);
      addFloorBlock(25.0, 2.4, 1, 1);
      addRoll(1, 26.2, rowTop(1) - 52, false);

      addFloorSpike(31.5, 1);
      addPad(36.0, GROUND_Y, false);
      addRoll(2, 37.5, GROUND_Y - 130, false);

      // Wide, bright Sleigh Ship section (plenty of room!)
      addPortal(42.0, 'ship');
      addBanner(44.5, 'SLEIGH SHIP', 'HOLD SPACE TO FLY!');
      addFloorBlock(49.0, 1.5, 0, 1);
      addRoll(3, 51.5, 210, false);
      addCeilBlock(55.0, 1.5, 1);
      addRoll(4, 58.0, 250, false);
      addFloorBlock(61.5, 1.5, 0, 1);
      addRoll(99, 64.5, 190, true); // Easy-to-grab Golden Roll!
      addPortal(68.0, 'cube');

      // Fun Finale Cube Run!
      addBanner(70.5, 'GRAND FINALE', 'ALMOST THERE!');
      addFloorSpike(74.5, 1);
      addRoll(5, 78.0, GROUND_Y - 78, false);
      addFloorSpike(81.5, 1);
      addPad(86.0, GROUND_Y, false);

      return {
        ppb,
        scrollSpeed: ppb * (BPM / 60),
        endX: bx(94),
        blocks, spikes, saws, pads, orbs, portals, rolls, checkpoints, banners
      };
    }

    // ===============================================================
    //  SECTION 1 (Beats 0–32): STEREO ROLLS (Cube intro)
    // ===============================================================
    addBanner(5.5, 'STEREO ROLLS', 'PRESS SPACE / UP / CLICK');
    addFloorSpike(8.0, 1);
    addFloorSpike(12.0, 1);
    addFloorSpike(16.0, 2);

    addCP(19.5, GROUND_Y - PLAYER_SIZE, 'cube', 1);

    // Staircase with Roll #1 on top
    addFloorBlock(21.0, 1.5, 0, 1);
    addFloorBlock(23.1, 1.5, 1, 1);
    addFloorBlock(25.2, 2.0, 2, 1);
    addRoll(0, 26.2, rowTop(2) - 52, false);

    addFloorSpike(28.8, 1);
    addPad(30.4, GROUND_Y, false);
    addFloorSpike(30.9, 2);

    // ===============================================================
    //  SECTION 2 (Beats 32–64): CIRCE SECTION (Cube + Orbs + Ship)
    // ===============================================================
    addBanner(33.5, 'CIRCE SECTION', '9 LBS OF PURE CHONK');
    addFloorBlock(35.0, 2.2, 0, 1);
    addFloorSpike(38.4, 1);

    addCP(40.0, GROUND_Y - PLAYER_SIZE, 'cube', 1);

    // Orb gap jump to elevated block (Roll #2 on top)
    addFloorBlock(41.0, 1.5, 0, 1);
    addFloorSpike(42.9, 1);
    addFloorSpike(43.5, 1);
    addFloorSpike(44.1, 1, { hardOnly: true });
    addOrb(43.2, 315);
    addFloorBlock(44.3, 2.2, 1, 1);
    addRoll(1, 45.4, rowTop(1) - 52, false);

    // First Ship section
    addPortal(48.5, 'ship');
    addFloorBlock(51.5, 1.4, 0, 2); // y=340..420
    addCeilBlock(54.8, 1.4, 2);     // y=60..140
    addCeilSpike(55.2, 1, { yBase: CEIL_Y + 80, hardOnly: true });
    addRoll(2, 55.5, 200, false);
    addFloorBlock(58.0, 1.4, 0, 2);
    addBlock(60.2, 1.0, 150, 40, { hardOnly: true });
    addPortal(62.5, 'cube');

    // ===============================================================
    //  SECTION 3 (Beats 64–96): ASPEN SECTION (Gravity Flip)
    // ===============================================================
    addCP(64.5, GROUND_Y - PLAYER_SIZE, 'cube', 1);
    addBanner(65.5, 'ASPEN SECTION', 'SLEEK & SPEEDY');
    addFloorSpike(66.5, 1);
    addFloorSpike(69.2, 3); // 3rd spike is hardOnly

    // Gravity flip up!
    addPortal(72.0, 'grav_up');
    addCeilSpike(76.0, 1);
    addCeilBlock(79.5, 2.0, 1); // y=60..100, run on underside
    addRoll(3, 80.5, 168, false);
    addCeilSpike(83.5, 2);
    addPad(86.4, CEIL_Y, true);
    addCeilSpike(86.9, 2);

    // Back to normal gravity
    addPortal(89.5, 'grav_down');
    addFloorSpike(93.0, 1);

    // ===============================================================
    //  SECTION 4 (Beats 96–128): SIDEPIECE WAS HERE + GOLDEN ROLL
    // ===============================================================
    addCP(95.2, GROUND_Y - PLAYER_SIZE, 'cube', 1);
    addBanner(96.5, 'SIDEPIECE WAS HERE', 'WATCH FOR SAWBLADES');

    // Graffiti block
    addFloorBlock(98.0, 3.0, 0, 1, { graffiti: 'SIDEPIECE WAS HERE' });
    addSaw(102.8, GROUND_Y - 8, 24);

    // High pad launch -> split route (Golden Roll high, safe ground low)
    addFloorBlock(105.2, 1.8, 0, 1);
    addPad(106.7, rowTop(0), false);
    addFloorBlock(107.6, 3.0, 3, 1); // top at y=260

    // Secret Golden Roll upper orb route
    addOrb(111.4, 215);
    addFloorBlock(112.3, 2.5, 4, 1, { color: '#ffd23f' }); // top at y=220
    addRoll(99, 113.5, 182, true); // GOLDEN ROLL!

    // Lower main route spike (plenty of time after dropping at 110.6 -> lands 111.4)
    addFloorSpike(114.2, 1);

    addCP(116.5, GROUND_Y - PLAYER_SIZE, 'cube', 1);

    // Rhythmic orb jump + Roll #5
    addFloorSpike(118.0, 1);
    addFloorBlock(119.5, 1.5, 0, 1);
    addFloorSpike(121.3, 1);
    addFloorSpike(121.9, 1);
    addOrb(121.6, 315);
    addFloorBlock(122.7, 2.0, 1, 1);
    addRoll(4, 123.7, rowTop(1) - 52, false);
    addSaw(126.0, GROUND_Y - 8, 24);

    // ===============================================================
    //  SECTION 5 (Beats 128–160): SLEIGH SHIP (Extended Ship)
    // ===============================================================
    addPortal(128.2, 'ship');
    addBanner(129.5, 'SLEIGH SHIP', 'HOLD TO FLY');
    addCP(130.0, 240, 'ship', 1);

    addFloorBlock(132.2, 1.4, 0, 3); // y=300..420
    addCeilBlock(135.8, 1.4, 3);     // y=60..180
    addCeilSpike(136.2, 1, { yBase: CEIL_Y + 120, hardOnly: true });

    // Sawblade in center with Roll #6 above
    addSaw(139.5, 245, 30);
    addRoll(5, 139.5, 128, false);

    addCP(142.8, 240, 'ship', 1);

    // Wide twin gate (opening y=150..330 = 180px)
    addFloorBlock(144.8, 1.4, 0, 2); // y=340..420
    addCeilBlock(144.8, 1.4, 2);     // y=60..140

    addSaw(148.5, 135, 26, { hardOnly: true });
    addFloorBlock(148.5, 1.4, 0, 2); // y=340..420

    addCeilBlock(152.0, 1.4, 3);     // y=60..180
    addFloorBlock(155.2, 1.4, 0, 2); // y=340..420

    addPortal(158.0, 'cube');

    // ===============================================================
    //  SECTION 6 (Beats 160–192): GRAND FINALE (Cube Climax)
    // ===============================================================
    addCP(160.2, GROUND_Y - PLAYER_SIZE, 'cube', 1);
    addBanner(161.0, 'GRAND FINALE', 'ALMOST THERE!');

    addFloorSpike(162.5, 1);
    addFloorSpike(165.0, 3); // 3rd spike hardOnly

    // Pad launch onto high block -> orb -> high block
    addPad(167.5, GROUND_Y, false);
    addFloorBlock(168.4, 2.6, 2, 1); // top y=300
    addFloorSpike(171.5, 1);
    addFloorSpike(172.1, 1);
    addFloorSpike(172.7, 1, { hardOnly: true });
    addOrb(171.8, 250);
    addFloorBlock(173.0, 2.2, 2, 1); // top y=300

    addCP(176.5, GROUND_Y - PLAYER_SIZE, 'cube', 1);
    addSaw(178.4, GROUND_Y - 8, 24);

    // Victory staircase & launch pad
    addFloorBlock(181.0, 1.4, 0, 1);
    addFloorBlock(183.1, 1.4, 1, 1);
    addFloorBlock(185.2, 2.2, 2, 1);
    addPad(186.9, rowTop(2), false);

    return {
      ppb,
      scrollSpeed: ppb * (BPM / 60),
      endX: bx(TOTAL_BEATS),
      blocks, spikes, saws, pads, orbs, portals, rolls, checkpoints, banners
    };
  }

  // -------------------------------------------------------------------
  //  RYAN CUBE & SHIP RENDERING
  // -------------------------------------------------------------------
  function drawRyanCube(c, cx, cy, size, rot, accent) {
    const C = G.CONFIG.ryan.colors;
    c.save();
    c.translate(Math.round(cx), Math.round(cy));
    c.rotate(rot);
    const half = size / 2;

    // Outer neon glow border
    c.fillStyle = accent;
    c.fillRect(-half - 2, -half - 2, size + 4, size + 4);
    // Dark outline
    c.fillStyle = '#0c1020';
    c.fillRect(-half, -half, size, size);
    // Hoodie-colored inner cube frame
    c.fillStyle = C.hood;
    c.fillRect(-half + 2, -half + 2, size - 4, size - 4);
    c.fillStyle = C.hoodLight;
    c.fillRect(-half + 3, -half + 3, size - 6, 4);

    // Ryan's pixel face inside the cube
    c.fillStyle = C.skin;
    c.fillRect(-half + 7, -half + 10, size - 14, size - 16);
    // Dirty-blonde swept hair across top
    c.fillStyle = C.hair;
    c.fillRect(-half + 5, -half + 4, size - 10, 7);
    c.fillRect(-half + 4, -half + 7, 5, 8);
    c.fillRect(-half + 10, -half + 9, size - 15, 3);
    c.fillStyle = C.hairDark;
    c.fillRect(-half + 4, -half + 11, 4, 6);
    // Eyes (looking forward-right, determined GD expression)
    c.fillStyle = '#1b1b24';
    c.fillRect(-half + 11, -half + 15, 4, 5);
    c.fillRect(-half + 20, -half + 15, 4, 5);
    c.fillStyle = '#ffffff';
    c.fillRect(-half + 13, -half + 15, 2, 2);
    c.fillRect(-half + 22, -half + 15, 2, 2);
    // Confident grin
    c.fillStyle = '#1b1b24';
    c.fillRect(-half + 12, -half + 23, 11, 2);
    c.fillStyle = '#ffffff';
    c.fillRect(-half + 14, -half + 23, 7, 1);

    c.restore();
  }

  function drawRyanShip(c, cx, cy, tilt, gravDir, accent) {
    c.save();
    c.translate(Math.round(cx), Math.round(cy));
    c.rotate(tilt);
    if (gravDir < 0) c.scale(1, -1);

    // Mini Ryan cube riding in cockpit
    drawRyanCube(c, -2, -9, 20, 0, accent);

    // Sleek neon sleigh/ship hull
    c.fillStyle = '#11162a';
    c.beginPath();
    c.moveTo(-22, 0);
    c.lineTo(14, -2);
    c.lineTo(26, 4);
    c.lineTo(14, 12);
    c.lineTo(-18, 12);
    c.lineTo(-24, 6);
    c.closePath();
    c.fill();

    c.strokeStyle = accent;
    c.lineWidth = 2.5;
    c.stroke();

    // Inner festive red/gold stripe
    c.fillStyle = '#e84a5f';
    c.fillRect(-16, 2, 28, 5);
    c.fillStyle = '#ffd23f';
    c.fillRect(10, 2, 8, 5);

    // Thruster nozzle
    c.fillStyle = '#4df3ff';
    c.fillRect(-25, 2, 5, 7);

    c.restore();
  }

  // -------------------------------------------------------------------
  //  BACKGROUND DECORATIONS (Parallax Squares + Roll/Cat/Xmas motifs)
  // -------------------------------------------------------------------
  function drawBackground(c, camX, beat, pal, pulse) {
    // Gradient sky
    const grad = c.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, pal.bg1);
    grad.addColorStop(1, pal.bg2);
    c.fillStyle = grad;
    c.fillRect(0, 0, G.W, GROUND_Y);

    // Beat flash overlay
    if (pulse > 0.02) {
      c.fillStyle = pal.accent;
      c.globalAlpha = pulse * 0.11;
      c.fillRect(0, 0, G.W, GROUND_Y);
      c.globalAlpha = 1;
    }

    // Parallax neon squares (classic GD geometric background)
    c.save();
    const sqStep = 140;
    const ox1 = -((camX * 0.16) % sqStep);
    c.strokeStyle = pal.line;
    c.lineWidth = 2;
    for (let x = ox1 - sqStep; x < G.W + sqStep; x += sqStep) {
      for (let y = 50; y < GROUND_Y - 20; y += 130) {
        const sz = 46 + pulse * 10;
        c.globalAlpha = 0.1 + pulse * 0.07;
        c.strokeRect(Math.round(x - sz / 2), Math.round(y - sz / 2), Math.round(sz), Math.round(sz));
        c.globalAlpha = 0.04;
        c.fillStyle = pal.accent;
        c.fillRect(Math.round(x - sz / 2 + 6), Math.round(y - sz / 2 + 6), Math.round(sz - 12), Math.round(sz - 12));
      }
    }
    c.restore();

    // Mid-layer themed silhouettes (rolls, cat ears, Christmas stars)
    c.save();
    const mStep = 260;
    const ox2 = -((camX * 0.32) % mStep);
    c.strokeStyle = pal.accent;
    c.fillStyle = pal.accent;
    c.lineWidth = 2.5;
    for (let i = -1; i < 6; i++) {
      const mx = ox2 + i * mStep + 100;
      const my = 210 + ((i % 2 === 0) ? -45 : 40);
      const sc = 1 + pulse * 0.08;
      c.save();
      c.translate(mx, my);
      c.scale(sc, sc);
      c.globalAlpha = 0.14 + pulse * 0.08;
      if (pal.motif === 'circe' || pal.motif === 'aspen') {
        // Cat head & ears silhouette (wider for chonky Circe, sleeker for Aspen)
        const w = pal.motif === 'circe' ? 46 : 36;
        const h = pal.motif === 'circe' ? 34 : 30;
        c.beginPath();
        c.moveTo(-w * 0.6, -h * 0.2);
        c.lineTo(-w * 0.55, -h * 1.15);
        c.lineTo(-w * 0.15, -h * 0.55);
        c.lineTo(w * 0.15, -h * 0.55);
        c.lineTo(w * 0.55, -h * 1.15);
        c.lineTo(w * 0.6, -h * 0.2);
        c.quadraticCurveTo(w * 0.7, h * 0.7, 0, h * 0.7);
        c.quadraticCurveTo(-w * 0.7, h * 0.7, -w * 0.6, -h * 0.2);
        c.closePath();
        c.stroke();
      } else if (pal.motif === 'xmas' || pal.motif === 'finale') {
        // 4-point Christmas star + snowflake
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? 34 : 11;
          if (k === 0) c.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        c.closePath();
        c.stroke();
      } else {
        // Silhouette bread roll!
        c.beginPath();
        c.ellipse(0, 0, 42, 24, 0, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(-16, -12); c.lineTo(-4, 8);
        c.moveTo(4, -14); c.lineTo(16, 6);
        c.stroke();
      }
      c.restore();
    }
    c.restore();

    // Equalizer beat bars along the ground horizon
    c.save();
    const barW = 24;
    for (let i = 0; i < Math.ceil(G.W / barW); i++) {
      const wave = 0.4 + 0.6 * Math.abs(Math.sin(beat * 1.5 + i * 0.6));
      const bh = (12 + 34 * pulse) * wave;
      c.fillStyle = pal.line;
      c.globalAlpha = 0.14;
      c.fillRect(i * barW + 2, GROUND_Y - bh, barW - 4, bh);
    }
    c.restore();
  }

  function drawGroundAndCeiling(c, camX, pal, pulse, showCeil) {
    // Ground base
    c.fillStyle = pal.ground;
    c.fillRect(0, GROUND_Y, G.W, G.H - GROUND_Y);

    // Scrolling ground grid squares
    const gStep = 60;
    const gx = -(camX % gStep);
    c.strokeStyle = pal.line;
    c.lineWidth = 1.5;
    c.globalAlpha = 0.22 + pulse * 0.15;
    for (let x = gx; x < G.W + gStep; x += gStep) {
      c.beginPath();
      c.moveTo(x, GROUND_Y);
      c.lineTo(x, G.H);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(0, GROUND_Y + 60);
    c.lineTo(G.W, GROUND_Y + 60);
    c.stroke();
    c.globalAlpha = 1;

    // Glowing neon horizon line
    c.fillStyle = pal.line;
    c.fillRect(0, GROUND_Y - 2, G.W, 4 + Math.round(pulse * 2));
    c.fillStyle = '#ffffff';
    c.globalAlpha = 0.65 + pulse * 0.35;
    c.fillRect(0, GROUND_Y - 1, G.W, 2);
    c.globalAlpha = 1;

    // Ceiling (visible during Ship & Gravity Flip sections)
    if (showCeil > 0.01) {
      c.save();
      c.globalAlpha = showCeil;
      c.fillStyle = pal.ground;
      c.fillRect(0, 0, G.W, CEIL_Y);
      c.strokeStyle = pal.line;
      c.lineWidth = 1.5;
      c.globalAlpha = showCeil * (0.22 + pulse * 0.15);
      for (let x = gx; x < G.W + gStep; x += gStep) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, CEIL_Y);
        c.stroke();
      }
      c.globalAlpha = showCeil;
      c.fillStyle = pal.line;
      c.fillRect(0, CEIL_Y - 2, G.W, 4);
      c.fillStyle = '#ffffff';
      c.fillRect(0, CEIL_Y - 1, G.W, 2);
      c.restore();
    }
  }

  // -------------------------------------------------------------------
  //  SCENE IMPLEMENTATION
  // -------------------------------------------------------------------
  function createScene() {
    const diff = G.diff();
    const isPractice = !!diff.gdPractice;
    const isEasy = diff.id === 'easy' || !!diff.kidMode;
    const level = buildLevel(diff.gdSpeed || 1, isEasy, !!diff.kidMode);

    const particles = new G.Particles();
    const collectedRolls = new Set();

    let attempt = 1;
    let activeCP = null; // { beat, x, y, mode, gravDir }

    // Player state
    let px = 0;
    let py = GROUND_Y - PLAYER_SIZE;
    let vy = 0;
    let mode = 'cube'; // 'cube' | 'ship'
    let gravDir = 1;   // 1 = normal, -1 = upside-down
    let grounded = true;
    let rot = 0;
    let airJumpBuffered = false;
    let ceilVis = 0;

    let dead = false;
    let deadTimer = 0;
    let steelFreeze = false;
    let kidBubble = 0; // 1-second rainbow invincibility bubble in kidMode
    let won = false;
    let winTimer = 0;
    let completedFired = false;
    let trailTimer = 0;
    let screenFlash = 0;
    let pointerHeld = false;
    let pointerJustPressed = false;
    let attemptX = 3.5 * level.ppb; // world x where "Attempt N" is drawn

    // Pointer support (mouse/touch click = jump, classic GD)
    const onPointerDown = (e) => {
      if (e.button != null && e.button !== 0) return;
      G.audio.init();
      pointerHeld = true;
      pointerJustPressed = true;
    };
    const onPointerUp = () => { pointerHeld = false; };

    function resetAttempt(fromStart) {
      dead = false;
      deadTimer = 0;
      vy = 0;
      rot = 0;
      airJumpBuffered = false;
      screenFlash = 0;

      // Reset one-shot triggers
      for (const p of level.pads) p.triggered = false;
      for (const o of level.orbs) o.used = false;
      for (const pt of level.portals) pt.triggered = false;

      if (!fromStart && isPractice && activeCP) {
        px = activeCP.x;
        py = activeCP.y;
        mode = activeCP.mode;
        gravDir = activeCP.gravDir;
        grounded = (mode === 'cube');
        attemptX = px + 2.5 * level.ppb;
        // Mark portals before checkpoint as already triggered
        for (const pt of level.portals) {
          if (pt.x <= px + 10) pt.triggered = true;
        }
        G.music.play('rollmadness_practice');
      } else {
        px = 0;
        py = GROUND_Y - PLAYER_SIZE;
        mode = 'cube';
        gravDir = 1;
        grounded = true;
        attemptX = 3.5 * level.ppb;
        if (isPractice) {
          G.music.play('rollmadness_practice', { restart: fromStart });
        } else {
          G.music.play('rollmadness', { restart: true });
        }
      }
    }

    function killPlayer() {
      if (dead || won || (G.debug && G.debug.god)) return;
      if (diff.kidMode) {
        if (kidBubble > 0) return;
        kidBubble = 1.25;
        if (mode === 'cube') {
          vy = -650 * gravDir;
          grounded = false;
        } else {
          vy = py > 240 ? -240 : 240;
        }
        G.sfx('bounce');
        particles.emit(px + PLAYER_SIZE / 2, py + PLAYER_SIZE / 2, {
          count: 16,
          color: ['#ff8ad8', '#ffd23f', '#4df3ff', '#6fd36f', '#ffffff'],
          speed: 190,
          life: 0.45,
          size: 5,
          gravity: 220
        });
        return;
      }
      dead = true;
      deadTimer = 0;
      G.sfx('explode');
      G.shake(7, 0.28);
      particles.emit(px + PLAYER_SIZE / 2, py + PLAYER_SIZE / 2, {
        count: 30,
        color: ['#4df3ff', '#ffd23f', '#ff5ce6', '#ffffff'],
        speed: 280,
        life: 0.55,
        size: 6,
        gravity: 400
      });
      if (G.die()) {
        steelFreeze = true;
      }
    }

    // ---------------------------------------------------------------
    //  AUTOPLAY BOT (enabled via G.debug.autoplay = true for testing)
    // ---------------------------------------------------------------
    function computeAutoplayInput() {
      const cx = px + PLAYER_SIZE / 2;
      const cy = py + PLAYER_SIZE / 2;

      if (mode === 'ship') {
        // Determine safe vertical corridor ahead
        let safeTop = CEIL_Y + 34;
        let safeBot = GROUND_Y - 34;
        const lookA = 20;
        const lookB = 260 * (diff.gdSpeed || 1);

        for (const b of level.blocks) {
          if (b.x + b.w < px - 10 || b.x > px + lookB) continue;
          const bMid = b.y + b.h / 2;
          if (bMid > 240) safeBot = Math.min(safeBot, b.y - 34);
          else safeTop = Math.max(safeTop, b.y + b.h + 34);
        }
        for (const s of level.saws) {
          if (s.x + s.r < px - 10 || s.x - s.r > px + lookB) continue;
          if (s.y >= 210) safeBot = Math.min(safeBot, s.y - s.r - 34);
          else safeTop = Math.max(safeTop, s.y + s.r + 34);
        }
        const targetY = (safeTop + safeBot) / 2;
        const predY = cy + vy * 0.16;
        const wantUp = predY > targetY;
        const hold = gravDir > 0 ? wantUp : !wantUp;
        return { hold, press: false };
      }

      // Cube mode: check orbs first
      for (const o of level.orbs) {
        if (o.used) continue;
        const d = G.dist(cx, cy, o.x, o.y);
        if (d < o.r + 22) {
          return { hold: true, press: true };
        }
      }

      if (!grounded) return { hold: false, press: false };

      // Look ahead for spikes, sawblades, or front face of blocks
      const reactDist = 0.34 * level.ppb; // jump ~0.34 beats before hazard
      const pBot = py + PLAYER_SIZE;
      const pTop = py;

      for (const sp of level.spikes) {
        const dx = sp.x - (px + PLAYER_SIZE);
        if (dx > -10 && dx < reactDist) {
          if (gravDir > 0 && !sp.flip && Math.abs(sp.y - pBot) < 26) return { hold: true, press: true };
          if (gravDir < 0 && sp.flip && Math.abs(sp.y - pTop) < 26) return { hold: true, press: true };
        }
      }
      for (const s of level.saws) {
        const dx = (s.x - s.r) - (px + PLAYER_SIZE);
        if (dx > -10 && dx < reactDist + 16) {
          if (Math.abs(s.y - cy) < s.r + 36) return { hold: true, press: true };
        }
      }
      for (const b of level.blocks) {
        const dx = b.x - (px + PLAYER_SIZE);
        if (dx > -4 && dx < reactDist + 8) {
          // If block front would hit us horizontally
          if (pBot > b.y + 8 && pTop < b.y + b.h - 8) {
            return { hold: true, press: true };
          }
        }
      }
      // Jump off block edge if there's a spike pit right below!
      for (const b of level.blocks) {
        const onTop = gravDir > 0 ? (Math.abs(pBot - b.y) < 4) : (Math.abs(pTop - (b.y + b.h)) < 4);
        if (onTop && px + PLAYER_SIZE >= b.x + b.w - 28 && px <= b.x + b.w) {
          // Check if there's an orb ahead (jump to reach orb!)
          for (const o of level.orbs) {
            if (!o.used && o.x > px && o.x < px + 1.6 * level.ppb) {
              return { hold: true, press: true };
            }
          }
        }
      }

      return { hold: false, press: false };
    }

    // ---------------------------------------------------------------
    //  DEBUG HOOKS
    // ---------------------------------------------------------------
    G.debug = {
      autoplay: false,
      god: false,
      warp: (beat) => {
        px = beat * level.ppb;
        py = GROUND_Y - PLAYER_SIZE;
        vy = 0;
        if (beat >= 48.5 && beat < 62.5) mode = 'ship';
        else if (beat >= 128.2 && beat < 158) mode = 'ship';
        else mode = 'cube';
        gravDir = (beat >= 72 && beat < 89.5) ? -1 : 1;
        if (mode === 'ship') py = 240;
        else if (gravDir < 0) py = CEIL_Y;
        grounded = (mode === 'cube');
        for (const pt of level.portals) pt.triggered = pt.beat <= beat;
      },
      info: () => ({
        beat: +(px / level.ppb).toFixed(2),
        pct: Math.min(100, Math.floor((px / level.endX) * 100)),
        mode, gravDir, attempt, dead, won,
        rolls: collectedRolls.size,
        golden: G.world.golden,
        diff: diff.id,
        gdSpeed: diff.gdSpeed
      })
    };

    return {
      enter() {
        G.canvas.addEventListener('mousedown', onPointerDown);
        window.addEventListener('mouseup', onPointerUp);
        G.canvas.addEventListener('touchstart', onPointerDown, { passive: true });
        window.addEventListener('touchend', onPointerUp);
        resetAttempt(true);
      },

      exit() {
        G.canvas.removeEventListener('mousedown', onPointerDown);
        window.removeEventListener('mouseup', onPointerUp);
        G.canvas.removeEventListener('touchstart', onPointerDown);
        window.removeEventListener('touchend', onPointerUp);
        G.music.stop();
      },

      update(dt) {
        particles.update(dt);
        if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt * 2.5);
        if (kidBubble > 0) kidBubble = Math.max(0, kidBubble - dt);

        if (won) {
          winTimer += dt;
          // Celebration confetti
          if (winTimer < 1.8 && Math.random() < 0.45) {
            particles.emit(G.rand(120, G.W - 120), G.rand(60, 200), {
              count: 4,
              color: ['#ffd23f', '#4df3ff', '#ff5ce6', '#6fd36f', '#ffffff'],
              speed: 140,
              life: 1.1,
              size: 5,
              gravity: 260
            });
          }
          if (winTimer >= 2.2 && !completedFired) {
            completedFired = true;
            G.completeWorld();
          }
          pointerJustPressed = false;
          return;
        }

        if (dead) {
          if (steelFreeze) { pointerJustPressed = false; return; }
          deadTimer += dt;
          if (deadTimer >= 0.6) {
            attempt++;
            resetAttempt(false);
          }
          pointerJustPressed = false;
          return;
        }

        // Input (human or autoplay bot)
        let holdJump = G.input.down('jump') || G.input.down('up') || pointerHeld;
        let pressJump = G.input.pressed('jump') || G.input.pressed('up') || pointerJustPressed;
        pointerJustPressed = false;

        if (G.debug && G.debug.autoplay) {
          const bot = computeAutoplayInput();
          holdJump = bot.hold;
          pressJump = bot.press;
        }

        // Track mid-air orb jump buffer
        if (pressJump && !grounded) airJumpBuffered = true;
        if (!holdJump) airJumpBuffered = false;

        // Horizontal auto-scroll
        const prevX = px;
        const prevY = py;
        px += level.scrollSpeed * dt;

        // Check level completion (100%)
        if (px >= level.endX) {
          won = true;
          winTimer = 0;
          G.sfx('goal');
          G.sfx('piece');
          G.music.stop();
          particles.emit(PLAYER_SCREEN_X + 60, py, {
            count: 45,
            color: ['#ffd23f', '#4df3ff', '#ff5ce6', '#ffffff'],
            speed: 320,
            life: 1.2,
            size: 6,
            gravity: 300
          });
          return;
        }

        // Vertical physics
        if (mode === 'cube') {
          if (grounded && holdJump) {
            vy = JUMP_VY * gravDir;
            grounded = false;
            airJumpBuffered = false;
            G.sfx('jump');
            particles.emit(px + 8, gravDir > 0 ? py + PLAYER_SIZE : py, {
              count: 6,
              color: ['#ffffff', '#4df3ff'],
              speed: 90,
              life: 0.25,
              size: 4
            });
          }
          vy += GRAVITY * gravDir * dt;
          vy = G.clamp(vy, -1100, 1100);
          py += vy * dt;
        } else {
          // Ship mode
          grounded = false;
          const thrust = holdJump ? -SHIP_THRUST : SHIP_GRAV;
          vy += thrust * gravDir * dt;
          vy = G.clamp(vy, -SHIP_MAX_VY, SHIP_MAX_VY);
          py += vy * dt;
        }

        // Ground & Ceiling bounds
        grounded = false;
        if (py + PLAYER_SIZE >= GROUND_Y) {
          py = GROUND_Y - PLAYER_SIZE;
          if (gravDir > 0) {
            vy = 0;
            if (mode === 'cube') grounded = true;
          } else {
            if (mode === 'ship') vy = Math.min(0, vy);
            else { killPlayer(); return; } // fell to floor while upside-down in cube
          }
        }
        if (py <= CEIL_Y) {
          py = CEIL_Y;
          if (gravDir < 0) {
            vy = 0;
            if (mode === 'cube') grounded = true;
          } else {
            if (mode === 'ship') vy = Math.max(0, vy);
            else if (py < CEIL_Y - 10) { vy = 0; }
          }
        }

        // Block collisions (forgiving top/bottom landing, lethal front side)
        const pBox = { x: px + 4, y: py + 3, w: PLAYER_SIZE - 8, h: PLAYER_SIZE - 6 };
        const snapMargin = 16;

        for (const b of level.blocks) {
          if (b.x > px + PLAYER_SIZE + 20 || b.x + b.w < px - 20) continue;
          if (!G.aabb(pBox, b)) continue;

          const prevBot = prevY + PLAYER_SIZE;
          const prevTop = prevY;
          const landingTop = prevBot <= b.y + snapMargin && vy >= 0;
          const landingBot = prevTop >= b.y + b.h - snapMargin && vy <= 0;

          if (mode === 'cube') {
            if (gravDir > 0 && landingTop) {
              py = b.y - PLAYER_SIZE;
              vy = 0;
              grounded = true;
              pBox.y = py + 3;
            } else if (gravDir < 0 && landingBot) {
              py = b.y + b.h;
              vy = 0;
              grounded = true;
              pBox.y = py + 3;
            } else {
              killPlayer();
              return;
            }
          } else {
            // Ship mode: sliding on top or bottom is safe, hitting front side kills
            if (landingTop) {
              py = b.y - PLAYER_SIZE;
              vy = 0;
              pBox.y = py + 3;
            } else if (landingBot) {
              py = b.y + b.h;
              vy = 0;
              pBox.y = py + 3;
            } else {
              killPlayer();
              return;
            }
          }
        }

        // Cube rotation (90 deg per jump, snaps smoothly when grounded)
        if (mode === 'cube') {
          if (grounded) {
            const target = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
            rot = G.approach(rot, target, 18 * dt);
          } else {
            rot += 3.15 * gravDir * dt;
          }
        }

        // Yellow Jump Pads (trigger near player center for consistent beat timing across speeds)
        const padCenterBox = { x: px + 10, y: py + 2, w: PLAYER_SIZE - 20, h: PLAYER_SIZE - 4 };
        for (const pad of level.pads) {
          if (pad.triggered) continue;
          const padBox = {
            x: pad.x - 16,
            y: pad.flip ? pad.y : pad.y - 12,
            w: 32, h: 12
          };
          if (G.aabb(padCenterBox, padBox)) {
            pad.triggered = true;
            vy = PAD_VY * gravDir;
            grounded = false;
            G.sfx('spring');
            particles.emit(pad.x, pad.y, {
              count: 12, color: ['#ffd23f', '#ffffff'], speed: 160, life: 0.35, size: 4
            });
          }
        }

        // Yellow Jump Orbs (press in air or buffered press)
        const cx = px + PLAYER_SIZE / 2;
        const cy = py + PLAYER_SIZE / 2;
        for (const orb of level.orbs) {
          if (orb.used) continue;
          if (G.dist(cx, cy, orb.x, orb.y) < orb.r + 22) {
            if (pressJump || airJumpBuffered) {
              orb.used = true;
              airJumpBuffered = false;
              vy = ORB_VY * gravDir;
              grounded = false;
              G.sfx('bounce');
              particles.emit(orb.x, orb.y, {
                count: 14, color: ['#ffd23f', '#fff3a6', '#ffffff'], speed: 180, life: 0.35, size: 4
              });
            }
          }
        }

        // Portals
        for (const pt of level.portals) {
          if (pt.triggered) continue;
          if (px + PLAYER_SIZE >= pt.x - 16 && prevX <= pt.x + 20) {
            pt.triggered = true;
            G.sfx('portal');
            screenFlash = 0.35;
            if (pt.kind === 'ship') {
              mode = 'ship';
              vy *= 0.4;
            } else if (pt.kind === 'cube') {
              mode = 'cube';
              gravDir = 1;
            } else if (pt.kind === 'grav_up') {
              gravDir = -1;
              vy = Math.min(vy, -120);
              grounded = false;
            } else if (pt.kind === 'grav_down') {
              gravDir = 1;
              vy = Math.max(vy, 120);
              grounded = false;
            }
            particles.emit(pt.x, cy, {
              count: 18, color: ['#ff5ce6', '#4df3ff', '#ffd23f'], speed: 220, life: 0.45, size: 5
            });
          }
        }

        // Practice mode checkpoints
        if (isPractice) {
          for (const cp of level.checkpoints) {
            if (!cp.reached && px >= cp.x) {
              cp.reached = true;
              activeCP = cp;
              G.checkpoint();
              particles.emit(cp.x, cp.y, {
                count: 14, color: ['#55ff88', '#ffffff'], speed: 150, life: 0.45, size: 4
              });
            }
          }
        }

        // Spikes (forgiving inner hitbox!)
        const pHit = { x: px + 5, y: py + 5, w: PLAYER_SIZE - 10, h: PLAYER_SIZE - 10 };
        for (const sp of level.spikes) {
          if (sp.x > px + 60 || sp.x + sp.w < px - 20) continue;
          const sHit = {
            x: sp.x + 11,
            y: sp.flip ? sp.y : sp.y - 22,
            w: 14,
            h: 22
          };
          if (G.aabb(pHit, sHit)) {
            killPlayer();
            return;
          }
        }

        // Sawblades (forgiving circular hitbox)
        for (const s of level.saws) {
          if (Math.abs(s.x - cx) > s.r + 40) continue;
          if (G.dist(cx, cy, s.x, s.y) < s.r * 0.72 + 12) {
            killPlayer();
            return;
          }
        }

        // Collectible Rolls & Golden Roll
        for (const r of level.rolls) {
          if (collectedRolls.has(r.id)) continue;
          if (G.dist(cx, cy, r.x, r.y) < 30) {
            collectedRolls.add(r.id);
            if (r.golden) G.addGolden();
            else G.addRoll();
            particles.emit(r.x, r.y, {
              count: 16,
              color: r.golden ? ['#ffd23f', '#fff3a6', '#ffffff'] : ['#f0c27a', '#ffd23f', '#ffffff'],
              speed: 170, life: 0.45, size: 4
            });
          }
        }

        // Ceiling visibility fade (visible in ship or inverted gravity)
        const needCeil = (mode === 'ship' || gravDir < 0) ? 1 : 0;
        ceilVis = G.approach(ceilVis, needCeil, dt * 3);

        // Particle trail
        trailTimer += dt;
        if (trailTimer >= 0.03) {
          trailTimer = 0;
          const beat = px / level.ppb;
          const pal = getPalette(beat);
          if (mode === 'ship') {
            particles.emit(px - 10, py + PLAYER_SIZE / 2 + 4, {
              count: 1, color: ['#4df3ff', '#ffd23f', '#ff5ce6'], speed: 40, life: 0.25, size: 5
            });
          } else if (grounded) {
            particles.emit(px + 2, gravDir > 0 ? py + PLAYER_SIZE - 3 : py + 3, {
              count: 1, color: [pal.line, '#ffffff'], speed: 30, life: 0.22, size: 4
            });
          }
        }
      },

      draw(c) {
        const beat = px / level.ppb;
        const pal = getPalette(beat);
        const beatFrac = ((beat % 1) + 1) % 1;
        const pulse = Math.pow(1 - beatFrac, 3);
        const camX = px - PLAYER_SCREEN_X;

        drawBackground(c, camX, beat, pal, pulse);

        // World-space section banners in background
        for (const b of level.banners) {
          const sx = b.x - camX;
          if (sx < -420 || sx > G.W + 420) continue;
          G.text(b.text, sx, 118, { size: 22, align: 'center', color: pal.line, alpha: 0.35 + pulse * 0.2, shadow: false });
          if (b.sub) {
            G.text(b.sub, sx, 148, { size: 10, align: 'center', color: '#ffffff', alpha: 0.45, shadow: false });
          }
        }

        // "Attempt N" drawn inside the world near start (classic GD!)
        const attSx = attemptX - camX;
        if (attSx > -260 && attSx < G.W + 260) {
          G.text('ATTEMPT ' + attempt, attSx, 240, { size: 22, align: 'center', color: '#ffffff', alpha: 0.92 });
        }

        drawGroundAndCeiling(c, camX, pal, pulse, ceilVis);

        // Practice mode green diamond checkpoints
        if (isPractice) {
          for (const cp of level.checkpoints) {
            const sx = cp.x - camX;
            if (sx < -40 || sx > G.W + 40) continue;
            const cy = cp.mode === 'ship' ? cp.y : GROUND_Y - 26;
            c.save();
            c.translate(Math.round(sx), Math.round(cy));
            c.rotate(Math.PI / 4);
            c.fillStyle = cp.reached ? '#55ff88' : 'rgba(85,255,136,0.45)';
            c.fillRect(-10, -10, 20, 20);
            c.strokeStyle = '#ffffff';
            c.lineWidth = 2;
            c.strokeRect(-10, -10, 20, 20);
            c.restore();
          }
        }

        // Blocks
        for (const b of level.blocks) {
          const sx = b.x - camX;
          if (sx + b.w < -40 || sx > G.W + 40) continue;
          const border = b.color || pal.line;
          c.fillStyle = '#0c1226';
          c.fillRect(Math.round(sx), Math.round(b.y), Math.round(b.w), Math.round(b.h));

          // Inner subtle grid bevel
          c.fillStyle = border;
          c.globalAlpha = 0.16 + pulse * 0.08;
          c.fillRect(Math.round(sx + 4), Math.round(b.y + 4), Math.round(b.w - 8), Math.round(b.h - 8));
          c.globalAlpha = 1;

          // Neon outline
          c.strokeStyle = border;
          c.lineWidth = 2.5;
          c.strokeRect(Math.round(sx + 1), Math.round(b.y + 1), Math.round(b.w - 2), Math.round(b.h - 2));

          // Optional graffiti text ("SIDEPIECE WAS HERE")
          if (b.graffiti) {
            G.text(b.graffiti, sx + b.w / 2, b.y + b.h / 2 - 5, {
              size: 10, align: 'center', color: '#ffd23f', shadow: true
            });
          }
        }

        // Spikes
        for (const sp of level.spikes) {
          const sx = sp.x - camX;
          if (sx + sp.w < -40 || sx > G.W + 40) continue;
          c.save();
          c.beginPath();
          if (sp.flip) {
            c.moveTo(sx + 2, sp.y);
            c.lineTo(sx + sp.w - 2, sp.y);
            c.lineTo(sx + sp.w / 2, sp.y + sp.h);
          } else {
            c.moveTo(sx + 2, sp.y);
            c.lineTo(sx + sp.w - 2, sp.y);
            c.lineTo(sx + sp.w / 2, sp.y - sp.h);
          }
          c.closePath();
          c.fillStyle = '#0b0e1c';
          c.fill();
          c.strokeStyle = '#ffffff';
          c.lineWidth = 2;
          c.stroke();

          // Inner neon triangle
          c.beginPath();
          if (sp.flip) {
            c.moveTo(sx + 9, sp.y + 3);
            c.lineTo(sx + sp.w - 9, sp.y + 3);
            c.lineTo(sx + sp.w / 2, sp.y + sp.h - 10);
          } else {
            c.moveTo(sx + 9, sp.y - 3);
            c.lineTo(sx + sp.w - 9, sp.y - 3);
            c.lineTo(sx + sp.w / 2, sp.y - sp.h + 10);
          }
          c.closePath();
          c.fillStyle = pal.accent;
          c.globalAlpha = 0.55;
          c.fill();
          c.restore();
        }

        // Sawblades
        for (const s of level.saws) {
          const sx = s.x - camX;
          if (sx + s.r < -40 || sx - s.r > G.W + 40) continue;
          c.save();
          c.translate(Math.round(sx), Math.round(s.y));
          c.rotate(G.time * 5.5);
          const teeth = 10;
          c.beginPath();
          for (let i = 0; i < teeth * 2; i++) {
            const ang = (i * Math.PI) / teeth;
            const rad = i % 2 === 0 ? s.r : s.r * 0.68;
            if (i === 0) c.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          c.closePath();
          c.fillStyle = '#111424';
          c.fill();
          c.strokeStyle = '#ff5c7a';
          c.lineWidth = 2.5;
          c.stroke();

          c.beginPath();
          c.arc(0, 0, s.r * 0.32, 0, Math.PI * 2);
          c.fillStyle = pal.accent;
          c.fill();
          c.restore();
        }

        // Yellow Jump Pads
        for (const pad of level.pads) {
          const sx = pad.x - camX;
          if (sx < -40 || sx > G.W + 40) continue;
          c.save();
          c.beginPath();
          if (pad.flip) c.arc(sx, pad.y, 18, 0, Math.PI, false);
          else c.arc(sx, pad.y, 18, Math.PI, 0, false);
          c.closePath();
          c.fillStyle = '#ffd23f';
          c.fill();
          c.strokeStyle = '#ffffff';
          c.lineWidth = 2;
          c.stroke();
          c.restore();
        }

        // Yellow Jump Orbs
        for (const orb of level.orbs) {
          const sx = orb.x - camX;
          if (sx < -40 || sx > G.W + 40) continue;
          const r = orb.r + pulse * 4;
          c.save();
          c.globalAlpha = orb.used ? 0.3 : 1;
          c.beginPath();
          c.arc(sx, orb.y, r, 0, Math.PI * 2);
          c.strokeStyle = '#ffffff';
          c.lineWidth = 3;
          c.stroke();
          c.beginPath();
          c.arc(sx, orb.y, r * 0.68, 0, Math.PI * 2);
          c.fillStyle = '#ffd23f';
          c.fill();
          c.restore();
        }

        // Portals
        for (const pt of level.portals) {
          const sx = pt.x - camX;
          if (sx < -60 || sx > G.W + 60) continue;
          const col =
            pt.kind === 'ship' ? '#ff5ce6' :
            pt.kind === 'cube' ? '#55ff88' :
            pt.kind === 'grav_up' ? '#ffd23f' : '#4df3ff';
          const label =
            pt.kind === 'ship' ? 'SHIP' :
            pt.kind === 'cube' ? 'CUBE' :
            pt.kind === 'grav_up' ? 'FLIP' : 'NORM';
          const cy = (GROUND_Y + CEIL_Y) / 2;
          c.save();
          c.strokeStyle = col;
          c.lineWidth = 5;
          c.beginPath();
          c.ellipse(sx, cy, 18, 72, 0, 0, Math.PI * 2);
          c.stroke();
          c.fillStyle = col;
          c.globalAlpha = 0.2 + pulse * 0.15;
          c.fill();
          c.globalAlpha = 1;
          G.text(label, sx, cy - 92, { size: 9, align: 'center', color: col });
          c.restore();
        }

        // Collectible Rolls & Golden Roll
        for (const r of level.rolls) {
          if (collectedRolls.has(r.id)) continue;
          const sx = r.x - camX;
          if (sx < -40 || sx > G.W + 40) continue;
          G.drawRoll(c, sx, r.y, { golden: r.golden, t: G.time, scale: r.golden ? 2.4 : 2.1 });
        }

        // Finish Gate at 100%
        const endSx = level.endX - camX;
        if (endSx < G.W + 80) {
          c.save();
          const g = c.createLinearGradient(endSx - 20, 0, endSx + 60, 0);
          g.addColorStop(0, 'rgba(255,210,63,0)');
          g.addColorStop(0.5, 'rgba(255,210,63,0.85)');
          g.addColorStop(1, 'rgba(255,255,255,0.95)');
          c.fillStyle = g;
          c.fillRect(endSx - 20, CEIL_Y, 80, GROUND_Y - CEIL_Y);
          G.text('FINISH', endSx + 10, 210, { size: 12, align: 'center', color: '#ffffff' });
          c.restore();
        }

        // Particles
        particles.draw(c, camX, 0);

        // Player
        if (!dead && !won) {
          const sx = PLAYER_SCREEN_X + PLAYER_SIZE / 2;
          const sy = py + PLAYER_SIZE / 2;
          if (mode === 'ship') {
            const tilt = G.clamp(Math.atan2(vy, level.scrollSpeed * 0.8), -0.65, 0.65);
            drawRyanShip(c, sx, sy, tilt, gravDir, pal.line);
          } else {
            drawRyanCube(c, sx, sy, PLAYER_SIZE, rot, pal.line);
          }
          if (kidBubble > 0) {
            const hue = Math.floor((G.time * 420) % 360);
            c.save();
            c.strokeStyle = `hsl(${hue}, 95%, 72%)`;
            c.lineWidth = 3.5;
            c.globalAlpha = 0.45 + 0.55 * Math.min(1, kidBubble * 2);
            c.beginPath();
            c.arc(sx, sy, PLAYER_SIZE * 0.78 + Math.sin(G.time * 18) * 2, 0, Math.PI * 2);
            c.stroke();
            c.fillStyle = `hsla(${(hue + 60) % 360}, 95%, 75%, 0.22)`;
            c.fill();
            c.restore();
          }
        }

        // Portal flash
        if (screenFlash > 0) {
          c.fillStyle = '#ffffff';
          c.globalAlpha = screenFlash * 0.4;
          c.fillRect(0, 0, G.W, G.H);
          c.globalAlpha = 1;
        }
      },

      drawUI(c) {
        // GD-style progress bar at top center
        const pct = G.clamp(Math.floor((px / level.endX) * 100), 0, 100);
        const barW = 360, barH = 14;
        const bx = (G.W - barW) / 2, by = 14;

        c.fillStyle = 'rgba(0,0,0,0.6)';
        c.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
        c.fillStyle = isPractice ? '#55ff88' : '#4df3ff';
        c.fillRect(bx, by, Math.round((barW * pct) / 100), barH);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.5;
        c.strokeRect(bx - 1, by - 1, barW + 2, barH + 2);

        G.text(pct + '%', bx + barW + 10, by + 2, { size: 11, color: '#ffffff' });

        // Small Roll counter top-left
        c.fillStyle = 'rgba(0,0,0,0.45)';
        c.fillRect(10, 10, 118, 26);
        G.drawRoll(c, 26, 23, { scale: 1.5 });
        G.text('x' + (G.state.rolls + G.world.rolls), 44, 17, { size: 10, color: '#ffe9b0' });
        if (G.world.golden) G.drawRoll(c, 110, 23, { scale: 1.3, golden: true });

        // Difficulty / Practice badge top-right
        const tag = diff.kidMode ? 'SUPER EASY' : (isPractice ? 'PRACTICE MODE' : diff.label.toUpperCase());
        G.text(tag, G.W - 12, 14, { size: 9, align: 'right', color: diff.kidMode ? diff.color : (isPractice ? '#55ff88' : diff.color) });

        // Kid-Mode big pulsing "PRESS SPACE TO JUMP!" prompt before spikes + bottom guide banner
        if (diff.kidMode && !won) {
          const camX = px - PLAYER_SCREEN_X;
          let upcomingSpike = null;
          if (mode === 'cube') {
            for (const sp of level.spikes) {
              const distAhead = sp.x - (px + PLAYER_SIZE);
              if (distAhead > -12 && distAhead < level.ppb * 2.4) {
                upcomingSpike = sp;
                break;
              }
            }
          }
          if (upcomingSpike) {
            const pulseS = 0.8 + 0.2 * Math.sin(G.time * 16);
            const promptW = 360, promptH = 40;
            const prx = Math.round(G.W / 2 - promptW / 2), pry = 74;
            c.save();
            c.fillStyle = 'rgba(20, 10, 42, 0.92)';
            c.fillRect(prx, pry, promptW, promptH);
            c.strokeStyle = '#ffd23f';
            c.lineWidth = 3;
            c.strokeRect(prx, pry, promptW, promptH);
            G.text('PRESS SPACE TO JUMP!', G.W / 2, pry + 12, {
              size: 15, align: 'center', color: pulseS > 0.88 ? '#ffffff' : '#ffe566', ctx: c
            });
            c.restore();
            G.drawKidGuide(c, 'Press SPACE to jump! Hold SPACE in the ship to fly!', upcomingSpike.x + 18, upcomingSpike.y - 38, camX, 0);
          } else {
            G.drawKidGuide(c, 'Press SPACE to jump! Hold SPACE in the ship to fly!');
          }
        }

        // Level Complete fanfare overlay
        if (won) {
          const a = Math.min(1, winTimer * 2.5);
          c.fillStyle = `rgba(6,10,28,${0.62 * a})`;
          c.fillRect(0, 0, G.W, G.H);

          G.text('LEVEL COMPLETE!', G.W / 2, 150, { size: 32, align: 'center', color: '#ffd23f', alpha: a });
          G.text('ATTEMPTS: ' + attempt + '   ROLLS: ' + G.world.rolls, G.W / 2, 206, { size: 13, align: 'center', color: '#4df3ff', alpha: a });

          // Floating Christmas Card Piece
          const t = G.clamp((winTimer - 0.3) / 1.0, 0, 1);
          const ease = 1 - Math.pow(1 - t, 3);
          const cx = G.lerp(G.W - 120, G.W / 2, ease);
          const cy = G.lerp(80, 310, ease) + Math.sin(G.time * 5) * 6;
          c.save();
          c.globalAlpha = a;
          c.translate(Math.round(cx), Math.round(cy));
          c.fillStyle = '#fff3d6';
          c.fillRect(-34, -24, 68, 48);
          c.strokeStyle = '#ffd23f';
          c.lineWidth = 3;
          c.strokeRect(-34, -24, 68, 48);
          c.fillStyle = '#d93848';
          c.fillRect(-34, -4, 68, 8);
          c.fillRect(-4, -24, 8, 48);
          c.restore();

          G.text('CARD PIECE #4 FOUND!', G.W / 2, 360, { size: 12, align: 'center', color: '#ffffff', alpha: a });
        }
      }
    };
  }

  G.registerWorld({
    index: 3,
    id: 'rollmadness',
    name: 'Roll Madness',
    subtitle: 'One button. Zero mercy.',
    color: '#180d45',
    controls: [
      'Space / Z / Up / Click: Jump (hold to repeat)',
      'Ship Mode: Hold to fly up, release to fall',
      'Yellow Orbs: Press in mid-air to bounce',
      'Easy Mode: Practice checkpoints enabled'
    ],
    hud: false,
    create: createScene
  });
})();
