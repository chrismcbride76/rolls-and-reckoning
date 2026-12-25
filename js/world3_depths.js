// =====================================================================
//  WORLD 3: HOLLOW DEPTHS — Hollow Knight homage
//  "No cost too great."
//  Interconnected moody cavern, nail combat & pogo, Mothwing dash,
//  Soul + Focus heal, sleeping cat benches, Mom's Shop, breakable walls,
//  and "The Frost Weaver" Hornet-style boss duel.
// =====================================================================
(function () {
  const W = G.W, H = G.H;
  const I = G.input;

  // ------------------------------------------------------------ custom SFX
  G.SFX.pogo = () => {
    G.audio.tone({ type: 'triangle', f: 1100, f2: 1650, dur: 0.09, vol: 0.14 });
    G.audio.noise({ dur: 0.05, vol: 0.14, f: 4200, filter: 'highpass' });
  };
  G.SFX.clink = () => {
    G.audio.tone({ type: 'square', f: 1480, f2: 1920, dur: 0.07, vol: 0.11 });
    G.audio.noise({ dur: 0.04, vol: 0.16, f: 5000, filter: 'highpass' });
  };
  G.SFX.weaver_dash = () => {
    G.audio.noise({ dur: 0.18, vol: 0.2, f: 2800, filter: 'bandpass' });
    G.audio.tone({ type: 'sawtooth', f: 620, f2: 240, dur: 0.16, vol: 0.09 });
  };
  G.SFX.weaver_silk = () => {
    G.audio.noise({ dur: 0.35, vol: 0.22, f: 3400, f2: 900, filter: 'bandpass' });
    G.audio.tone({ type: 'triangle', f: 880, f2: 440, dur: 0.3, vol: 0.1 });
  };
  G.SFX.gate = () => {
    G.audio.tone({ type: 'sawtooth', f: 110, f2: 55, dur: 0.35, vol: 0.2 });
    G.audio.noise({ dur: 0.3, vol: 0.22, f: 600, f2: 140 });
  };

  // ------------------------------------------------------------ music
  // Moody minor-key slow arpeggios (D minor) for Hallownest exploration
  G.music.define('depths_explore', {
    bpm: 74, div: 2,
    channels: [
      {
        wave: 'triangle', vol: 0.065,
        notes: 'D4 . F4 . A4 . G4 . F4 . E4 . D4 - . . C4 . E4 . G4 . F4 . E4 . D4 . A3 - . . ' +
               'Bb3 . D4 . F4 . A4 . G4 . F4 . E4 - . . A3 . C#4 . E4 . G4 . F4 . E4 . D4 - . .'
      },
      {
        wave: 'sine', vol: 0.055,
        notes: 'D2 - - - - - - - A2 - - - - - - - C2 - - - - - - - G2 - - - - - - - ' +
               'Bb1 - - - - - - - F2 - - - - - - - A1 - - - - - - - D2 - - - - - - -'
      },
      {
        wave: 'sine', vol: 0.032,
        notes: '. . . . A5 . . . . . . . F5 . . . . . . . G5 . . . . . . . E5 . . . ' +
               '. . . . F5 . . . . . . . D5 . . . . . . . E5 . . . . . . . D5 . . .'
      }
    ]
  });

  // Tense Hornet-style minor-key boss theme (E minor)
  G.music.define('depths_boss', {
    bpm: 138, div: 2,
    channels: [
      {
        wave: 'square', vol: 0.048,
        notes: 'E4 . G4 B4 E5 . D5 B4 C5 . B4 A4 B4 - . . E4 . G4 B4 E5 . F#5 G5 F#5 . D5 B4 B4 - . . ' +
               'G5 . F#5 E5 D5 . B4 G4 A4 . B4 C5 B4 . G4 E4 F#4 . A4 C5 B4 . A4 F#4 E4 - - - . . . .'
      },
      {
        wave: 'sawtooth', vol: 0.035,
        notes: 'E2 E2 . E2 G2 G2 . G2 C2 C2 . C2 B1 B1 . B1 E2 E2 . E2 G2 G2 . G2 D2 D2 . D2 B1 B1 . B1 ' +
               'C2 C2 . C2 G2 G2 . G2 A1 A1 . A1 E2 E2 . E2 F#2 F#2 . F#2 B1 B1 . B1 E2 E2 . E2 E2 . . .'
      },
      {
        wave: 'noise', vol: 0.04,
        notes: 'k . h . s . h k k . h . s . h . k . h . s . h k k . h k s . h .'
      }
    ]
  });

  // ------------------------------------------------------------ cached vignette
  let vignetteCanvas = null;
  function getVignette() {
    if (vignetteCanvas) return vignetteCanvas;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, W * 0.64);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.7, 'rgba(3,8,18,0.28)');
    g.addColorStop(1, 'rgba(2,5,12,0.78)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    vignetteCanvas = cv;
    return cv;
  }

  // ------------------------------------------------------------ world constants
  const WORLD_W = 5280;
  const WORLD_H = 820;
  const GRAV = 1280;
  const MAX_FALL = 640;
  const MOVE_SPEED = 235;
  const JUMP_VEL = -495;
  const POGO_VEL = -465;
  const DASH_SPEED = 560;
  const DASH_DUR = 0.15;
  const DASH_CD = 0.45;
  const SLASH_DUR = 0.12;
  const SLASH_CD = 0.25;
  const FOCUS_TIME = 0.95;
  const FOCUS_COST = 33;

  // ------------------------------------------------------------ level definition
  function buildLevel(diff) {
    // Solid stone geometry: {x, y, w, h, kind?: 'stone'|'plat'|'pillar'}
    const solids = [
      // Outer boundaries
      { x: 0, y: 0, w: 48, h: WORLD_H },
      { x: 5180, y: 0, w: 100, h: WORLD_H },
      // Ceilings
      { x: 48, y: 0, w: 1000, h: 120 },
      { x: 1048, y: 0, w: 1020, h: 100 },
      { x: 2068, y: 0, w: 1080, h: 130 },
      { x: 3148, y: 0, w: 1080, h: 120 },
      { x: 4228, y: 0, w: 960, h: 200 },

      // --- Zone 1: Forgotten Entrance & Mom's Shop (0 .. 1000)
      { x: 48, y: 620, w: 1060, h: 200 },
      { x: 640, y: 550, w: 110, h: 20, kind: 'plat' },
      { x: 500, y: 480, w: 140, h: 20, kind: 'plat' },
      // Breakable wall alcove (Roll #2)
      { x: 760, y: 550, w: 80, h: 20, kind: 'plat' },
      { x: 830, y: 480, w: 155, h: 22 },
      { x: 830, y: 375, w: 155, h: 25 },
      { x: 962, y: 375, w: 23, h: 127 },

      // --- Zone 2: Spike Chasm / Pogo Trial (1000 .. 2040)
      { x: 1040, y: 740, w: 1040, h: 80 }, // pit floor
      { x: 1230, y: 620, w: 130, h: 120 }, // Pillar 1
      { x: 1360, y: 690, w: 300, h: 50 },  // raised spike bed base for smoother pogo
      { x: 1455, y: 515, w: 110, h: 20, kind: 'plat' }, // high roll ledge
      { x: 1660, y: 600, w: 140, h: 140 }, // Pillar 2
      { x: 1785, y: 465, w: 110, h: 20, kind: 'plat' }, // high roll #4 ledge
      { x: 1960, y: 580, w: 200, h: 240 }, // Exit ledge into Zone 3

      // --- Zone 3: Lantern Hollow & Vertical Shaft (2040 .. 3140)
      { x: 2160, y: 720, w: 980, h: 100 }, // lower floor
      { x: 2140, y: 580, w: 220, h: 24, kind: 'plat' }, // Mid bench platform
      { x: 2420, y: 640, w: 140, h: 20, kind: 'plat' },
      { x: 2180, y: 495, w: 150, h: 20, kind: 'plat' },
      { x: 2400, y: 420, w: 155, h: 20, kind: 'plat' },
      { x: 2160, y: 345, w: 160, h: 20, kind: 'plat' },
      // Secret Golden Roll chamber (top right of Zone 3)
      { x: 2410, y: 270, w: 660, h: 26 },
      { x: 3045, y: 130, w: 35, h: 166 },
      // Right-side platform & easy exit staircase
      { x: 2850, y: 642, w: 155, h: 20, kind: 'plat' },
      { x: 2945, y: 690, w: 68, h: 30 },
      { x: 3010, y: 660, w: 130, h: 160 },

      // --- Zone 4: The Shattered Bridge (3140 .. 4220)
      { x: 3140, y: 620, w: 315, h: 28 },  // Bridge seg 1 (open underneath!)
      { x: 3140, y: 740, w: 460, h: 80 },  // Under-bridge floor
      { x: 3140, y: 648, w: 30, h: 92 },   // Left wall of under-bridge secret
      { x: 3405, y: 684, w: 50, h: 16, kind: 'plat' }, // Step back up from under-bridge
      { x: 3580, y: 620, w: 680, h: 200 }, // Bridge seg 2 -> Pre-Boss bench
      { x: 3560, y: 525, w: 170, h: 20, kind: 'plat' },
      { x: 3810, y: 480, w: 130, h: 20, kind: 'plat' },

      // --- Zone 5: Boss Arena (4220 .. 5280)
      { x: 4220, y: 620, w: 1060, h: 200 },
      // Boss entrance lintel (leaves 180px tall doorway for gate)
      { x: 4232, y: 200, w: 32, h: 240 }
    ];

    // Kid-Mode: solid wooden bridges over all spike pits so Ryan can walk right across!
    if (diff.kidMode) {
      solids.push(
        { x: 1100, y: 620, w: 138, h: 18, kind: 'bridge' },
        { x: 1352, y: 616, w: 316, h: 18, kind: 'bridge' },
        { x: 1794, y: 596, w: 174, h: 18, kind: 'bridge' },
        { x: 3448, y: 620, w: 140, h: 18, kind: 'bridge' }
      );
    }

    // Spikes: {x, y, w, h} — lethal/damage on touch, pogo-able with down-slash!
    const spikes = [
      { x: 1110, y: 722, w: 118, h: 18 },
      { x: 1364, y: 672, w: 292, h: 18 },
      { x: 1802, y: 722, w: 156, h: 18 },
      // Secret Golden Roll chamber mini spike bed
      { x: 2720, y: 252, w: 148, h: 18 },
      // Shattered Bridge gap spikes
      { x: 3462, y: 722, w: 116, h: 18 }
    ];

    // Breakable cracked walls: 3 nail hits to shatter
    const breakables = [
      { id: 'w1', x: 846, y: 400, w: 28, h: 80, hp: 3, maxHp: 3, shake: 0 },
      { id: 'w_gold', x: 2616, y: 130, w: 30, h: 140, hp: 3, maxHp: 3, shake: 0 },
      { id: 'w_bridge', x: 3336, y: 648, w: 28, h: 92, hp: 3, maxHp: 3, shake: 0 }
    ];

    // Benches by checkpointDensity: high: 3, normal: 2, low: 1, none: just start
    const allBenches = [
      { id: 'start', x: 180, y: 620, cat: 'circe' },
      { id: 'mid',   x: 2250, y: 580, cat: 'aspen' },
      { id: 'boss',  x: 4020, y: 620, cat: 'circe' }
    ];
    let benches;
    if (diff.checkpointDensity === 'high') benches = [allBenches[0], allBenches[1], allBenches[2]];
    else if (diff.checkpointDensity === 'normal') benches = [allBenches[0], allBenches[2]];
    else if (diff.checkpointDensity === 'low') benches = [allBenches[1]]; // 1 bench (mid-cavern)
    else benches = [allBenches[0]]; // Steel Soul: just the start

    // Rolls: 10 regular rolls + 1 Golden Roll
    const rolls = [
      { x: 570,  y: 452, golden: false, got: false }, // #1 above Mom's shop
      { x: 922,  y: 452, golden: false, got: false }, // #2 behind cracked wall 1
      { x: 1510, y: 486, golden: false, got: false }, // #3 above pogo chasm
      { x: 1840, y: 436, golden: false, got: false }, // #4 high pogo ledge
      { x: 2500, y: 692, golden: false, got: false }, // #5 lower Lantern Hollow
      { x: 2475, y: 392, golden: false, got: false }, // #6 mid shaft
      { x: 2930, y: 582, golden: false, got: false }, // #7 east Lantern Hollow
      { x: 3240, y: 712, golden: false, got: false }, // #8 behind under-bridge wall
      { x: 3645, y: 496, golden: false, got: false }, // #9 bridge high plat 1
      { x: 3875, y: 452, golden: false, got: false }, // #10 bridge high plat 2
      { x: 2955, y: 236, golden: true,  got: false }  // GOLDEN ROLL behind secret wall!
    ];

    // Lumafly lanterns (ambient glowing props)
    const lanterns = [
      { x: 130, y: 560 }, { x: 405, y: 552 }, { x: 515, y: 552 },
      { x: 1015, y: 560 }, { x: 1295, y: 560 }, { x: 1730, y: 540 },
      { x: 2190, y: 520 }, { x: 2310, y: 520 }, { x: 2475, y: 360 },
      { x: 2985, y: 210 }, { x: 3200, y: 560 }, { x: 3960, y: 560 },
      { x: 4080, y: 560 }, { x: 4350, y: 550 }, { x: 5090, y: 550 }
    ];

    // Ceiling snow cracks (Christmas touch!)
    const snowCracks = [
      { x: 270, y: 120, w: 90 },
      { x: 1500, y: 100, w: 120 },
      { x: 2700, y: 130, w: 80 },
      { x: 3620, y: 120, w: 110 },
      { x: 4720, y: 200, w: 130 }
    ];

    // Enemies scaled by enemyMult
    const m = diff.enemyMult;
    const baseEnemies = [
      // Zone 1 warm-up crawler
      { type: 'crawler', x: 700, y: 620, minX: 600, maxX: 980 },
      // Zone 2 chasm
      { type: 'vengefly', x: 1510, y: 575 },
      { type: 'crawler', x: 1710, y: 600, minX: 1666, maxX: 1794 },
      { type: 'vengefly', x: 1850, y: 535 },
      // Zone 3 Lantern Hollow
      { type: 'husk', x: 2610, y: 720, minX: 2400, maxX: 2820 },
      { type: 'crawler', x: 2890, y: 720, minX: 2760, maxX: 3000 },
      { type: 'vengefly', x: 2720, y: 470 },
      // Zone 4 Shattered Bridge
      { type: 'crawler', x: 3260, y: 620, minX: 3155, maxX: 3440 },
      { type: 'vengefly', x: 3520, y: 520 },
      { type: 'husk', x: 3740, y: 620, minX: 3595, maxX: 3920 }
    ];
    // On Easy (m <= 0.7), trim a couple of extra enemies so it's breezier
    const enemyDefs = m <= 0.7 ? baseEnemies.filter((_, idx) => idx !== 3 && idx !== 8) : baseEnemies;

    const enemies = enemyDefs.map((d) => {
      if (d.type === 'crawler') {
        const hp = diff.kidMode ? 1 : Math.max(1, Math.round(2 * m));
        return { ...d, spawnX: d.x, spawnY: d.y, w: 28, h: 18, vx: 58 * m, vy: 0, facing: 1, hp, maxHp: hp, hurtT: 0, dead: false, kbX: 0 };
      } else if (d.type === 'vengefly') {
        const hp = diff.kidMode ? 1 : Math.max(1, Math.round(2 * m));
        return { ...d, spawnX: d.x, spawnY: d.y, w: 26, h: 22, vx: 0, vy: 0, facing: -1, hp, maxHp: hp, speed: 112 * m, aggro: false, hurtT: 0, dead: false, bobT: G.rand(0, 6) };
      } else {
        // Shielded Husk
        const hp = diff.kidMode ? 1 : Math.max(2, Math.round(4 * m));
        return { ...d, spawnX: d.x, spawnY: d.y, w: 26, h: 42, vx: 0, vy: 0, facing: -1, hp, maxHp: hp, speed: 68 * m, hurtT: 0, dead: false, state: 'patrol', stateT: 0, kbX: 0 };
      }
    });

    return { solids, spikes, breakables, benches, rolls, lanterns, snowCracks, enemies };
  }

  // ------------------------------------------------------------ Scene factory
  function createScene() {
    const diff = G.diff();
    const lv = buildLevel(diff);
    const parts = new G.Particles();

    // Ambient motes & Christmas snow
    const motes = Array.from({ length: 55 }, () => ({
      x: G.rand(0, WORLD_W), y: G.rand(120, WORLD_H - 80),
      r: G.rand(1, 2.4), sp: G.rand(8, 22), ph: G.rand(0, 6.28)
    }));
    const snow = [];
    for (const cr of lv.snowCracks) {
      for (let i = 0; i < 14; i++) {
        snow.push({
          cx: cr.x, cy: cr.y, cw: cr.w,
          x: cr.x + G.rand(0, cr.w), y: cr.y + G.rand(0, 480),
          vy: G.rand(26, 52), ph: G.rand(0, 6.28), s: G.rand(1.5, 2.8)
        });
      }
    }

    // Player state
    const P = {
      x: 180, y: 620, w: 16, h: 40,
      vx: 0, vy: 0, facing: 1,
      grounded: false, coyote: 0, jumpBuf: 0,
      masks: diff.hkMasks, maxMasks: diff.hkMasks,
      soul: 0, // 0..100
      invuln: 0, hurtLock: 0,
      dashT: 0, dashCd: 0, canAirDash: true, dashDir: 1,
      slashT: 0, slashCd: 0, slashDir: 'fwd', slashHitIds: new Set(),
      focusHold: 0, focusing: false, focusT: 0,
      safeX: 180, safeY: 620,
      respawnX: 180, respawnY: 620,
      sitT: 0, dead: false, god: false,
      afterimages: []
    };

    // Mom's shop state
    const mom = { x: 460, y: 620, bought: false, talkT: 0, msg: '' };

    // Boss: The Frost Weaver
    const bossMaxHp = diff.kidMode ? 5 : Math.max(10, Math.round(30 * diff.bossHpMult));
    const boss = {
      active: false, triggered: false, defeated: false,
      gateY: 200, gateClosed: false,
      x: 4960, y: 620, w: 30, h: 52,
      vx: 0, vy: 0, facing: -1,
      hp: bossMaxHp, maxHp: bossMaxHp,
      phase2: false,
      state: 'idle', stateT: 0,
      hitsSinceStagger: 0, hurtT: 0,
      // Needle boomerang projectile
      needle: null, // {x, y, startX, dir, t, maxDist, returning}
      // Silk burst aura
      silkR: 0, silkActive: false,
      // Aim target for aerial dive
      diveVx: 0, diveVy: 0, aimX: 0, aimY: 0,
      titleT: 0, deathT: 0, lastMove: ''
    };

    // Card piece drop
    let cardPiece = null; // {x, y, vy, t, picked}
    let completed = false;

    // Camera & juice
    let camX = 0, camY = 180;
    let hitstop = 0;
    let flashA = 0, flashCol = '#ffffff';
    let t = 0;

    // ------------------------------------------------------------ helpers
    function playerRect(px = P.x, py = P.y) {
      return { x: px - P.w / 2, y: py - P.h, w: P.w, h: P.h };
    }
    function solidColliders() {
      // Combine static solids + unbroken breakables + closed boss gate
      return lv.solids;
    }
    function overlapsAnySolid(r) {
      for (const s of lv.solids) {
        if (G.aabb(r, s)) return s;
      }
      for (const b of lv.breakables) {
        if (b.hp > 0 && G.aabb(r, b)) return b;
      }
      if (boss.gateClosed) {
        const g = { x: 4234, y: 440, w: 28, h: 180 };
        if (G.aabb(r, g)) return g;
      }
      return null;
    }

    function flash(col = '#ffffff', a = 0.55) {
      flashCol = col; flashA = Math.max(flashA, a);
    }

    function hurtPlayer(dmg, srcX, fromSpike = false) {
      if (P.invuln > 0 || P.dead || P.god) return;
      if (diff.kidMode) {
        // 0 damage playful bounce in Super Easy — Ryan cannot die!
        P.invuln = 0.85;
        const dir = P.x < srcX ? -1 : 1;
        P.vx = dir * 165;
        P.vy = -210;
        G.sfx('bounce');
        parts.emit(P.x, P.y - 20, { count: 12, color: ['#ff8ad8', '#ffd23f', '#ffffff'], speed: 140, life: 0.4, size: 4, gravity: 180 });
        return;
      }
      P.masks = Math.max(0, P.masks - dmg);
      P.focusing = false; P.focusT = 0; P.focusHold = 0;
      P.dashT = 0;
      hitstop = 0.085;
      flash('#ffffff', 0.65);
      G.shake(6, 0.25);
      G.sfx('hurt');
      parts.emit(P.x, P.y - 20, { count: 16, color: ['#ffffff', '#a8d8ff', '#1b263b'], speed: 180, life: 0.45, size: 4, gravity: 240 });

      if (P.masks <= 0) {
        if (G.die()) {
          P.dead = true;
          P.vx = 0; P.vy = 0;
          return;
        }
        // Respawn at last bench
        respawnAtBench();
        return;
      }

      P.invuln = 1.15;
      if (fromSpike) {
        // Hollow Knight style: brief pop back to last safe grounded spot
        P.x = P.safeX; P.y = P.safeY;
        P.vx = 0; P.vy = -120;
        P.hurtLock = 0.16;
      } else {
        const dir = P.x < srcX ? -1 : 1;
        P.vx = dir * 240;
        P.vy = -260;
        P.hurtLock = 0.22;
      }
    }

    function respawnAtBench() {
      P.x = P.respawnX; P.y = P.respawnY;
      P.vx = 0; P.vy = 0;
      P.masks = P.maxMasks;
      P.invuln = 1.0;
      P.dashT = 0; P.focusing = false; P.focusT = 0;
      flash('#050a14', 0.9);
      // Reset boss if fight was active
      if (boss.active && !boss.defeated) {
        resetBoss();
        G.music.play('depths_explore');
      }
      // Respawn non-dead or all regular enemies on bench respawn
      for (const e of lv.enemies) {
        e.dead = false; e.hp = e.maxHp; e.x = e.spawnX; e.y = e.spawnY;
        e.vx = e.type === 'crawler' ? 58 * diff.enemyMult : 0; e.vy = 0;
        e.aggro = false; e.hurtT = 0;
      }
    }

    function resetBoss() {
      boss.active = false; boss.triggered = false; boss.gateClosed = false; boss.gateY = 200;
      boss.x = 4960; boss.y = 620; boss.vx = 0; boss.vy = 0; boss.facing = -1;
      boss.hp = boss.maxHp; boss.phase2 = false; boss.state = 'idle'; boss.stateT = 0;
      boss.hitsSinceStagger = 0; boss.needle = null; boss.silkActive = false; boss.silkR = 0;
      boss.titleT = 0;
    }

    function getSlashBox() {
      const cx = P.x, cy = P.y - 22;
      if (P.slashDir === 'up') return { x: cx - 26, y: cy - 52, w: 52, h: 42 };
      if (P.slashDir === 'down') return { x: cx - 26, y: cy + 8, w: 52, h: 44 };
      return P.facing > 0
        ? { x: cx + 6, y: cy - 22, w: 52, h: 40 }
        : { x: cx - 58, y: cy - 22, w: 52, h: 40 };
    }

    function gainSoul(amt) {
      P.soul = Math.min(100, P.soul + amt);
    }

    // ------------------------------------------------------------ boss AI
    function startBoss() {
      boss.triggered = true;
      boss.active = true;
      boss.gateClosed = true;
      boss.state = 'intro';
      boss.stateT = 1.1;
      boss.titleT = 3.2;
      G.sfx('gate');
      G.shake(7, 0.35);
      G.music.play('depths_boss');
    }

    function chooseBossMove() {
      const distX = Math.abs(P.x - boss.x);
      boss.facing = P.x < boss.x ? -1 : 1;
      const moves = ['lunge', 'needle', 'dive', 'silk'];
      // Bias slightly by distance and avoid repeating same move twice
      let pool = moves.filter((m) => m !== boss.lastMove);
      if (distX < 140 && Math.random() < 0.45 && boss.lastMove !== 'silk') pool = ['silk'];
      else if (distX > 360 && Math.random() < 0.45 && boss.lastMove !== 'lunge') pool = ['lunge', 'needle'];
      const pick = G.choice(pool);
      boss.lastMove = pick;
      const spd = (boss.phase2 ? 0.78 : 1.0) * (diff.kidMode ? 1.95 : 1.0);

      if (pick === 'lunge') {
        boss.state = 'lunge_tell';
        boss.stateT = 0.42 * spd;
        boss.vx = 0; boss.vy = 0;
      } else if (pick === 'needle') {
        boss.state = 'needle_tell';
        boss.stateT = 0.44 * spd;
        boss.vx = 0; boss.vy = 0;
      } else if (pick === 'dive') {
        boss.state = 'dive_jump';
        boss.stateT = 0.36 * spd;
        boss.vy = -560;
        boss.vx = -boss.facing * 90;
        G.sfx('jump');
      } else if (pick === 'silk') {
        boss.state = 'silk_tell';
        boss.stateT = 0.52 * spd;
        boss.vy = -260;
        boss.vx = 0;
        G.sfx('jump');
      }
    }

    function updateBoss(dt) {
      if (boss.titleT > 0) boss.titleT = Math.max(0, boss.titleT - dt);
      if (boss.hurtT > 0) boss.hurtT -= dt;

      if (!boss.triggered && !boss.defeated && P.x > 4350) {
        startBoss();
      }
      if (!boss.active) return;

      if (boss.defeated) {
        boss.deathT += dt;
        if (boss.deathT < 1.2 && Math.random() < 0.65) {
          parts.emit(boss.x + G.rand(-18, 18), boss.y - G.rand(8, 48), {
            count: 3, color: ['#ffffff', '#a8e6ff', '#d0f4ff'], speed: 120, life: 0.6, size: 4, gravity: -40
          });
        }
        return;
      }

      // Phase 2 transition at 50% HP
      if (!boss.phase2 && boss.hp <= boss.maxHp * 0.5) {
        boss.phase2 = true;
        flash('#b8eaff', 0.55);
        G.shake(8, 0.35);
        G.sfx('weaver_silk');
        G.toast('FROST WEAVER ENRAGED!', 1.8, '#8be4ff');
        parts.emit(boss.x, boss.y - 26, { count: 28, color: ['#ffffff', '#8be4ff', '#e84a5f'], speed: 240, life: 0.6, size: 4 });
      }

      const spdMult = (boss.phase2 ? 1.24 : 1.0) * (diff.kidMode ? 0.45 : 1.0);
      boss.stateT -= dt;

      // Update thrown needle boomerang if active
      if (boss.needle) {
        const nd = boss.needle;
        const speed = 640 * spdMult;
        if (!nd.returning) {
          nd.x += nd.dir * speed * dt;
          if (Math.abs(nd.x - nd.startX) >= nd.maxDist || nd.x < 4280 || nd.x > 5160) {
            nd.returning = true;
            nd.pause = 0.16;
          }
        } else if (nd.pause > 0) {
          nd.pause -= dt;
        } else {
          const dx = boss.x - nd.x;
          if (Math.abs(dx) < 28) {
            boss.needle = null;
          } else {
            nd.x += Math.sign(dx) * speed * 1.15 * dt;
          }
        }
        // Needle hits player
        if (boss.needle) {
          const nr = { x: nd.x - 18, y: nd.y - 6, w: 36, h: 12 };
          if (G.aabb(playerRect(), nr)) hurtPlayer(diff.bossDamage, nd.x);
        }
      }

      switch (boss.state) {
        case 'intro':
          boss.facing = P.x < boss.x ? -1 : 1;
          if (boss.stateT <= 0) {
            boss.state = 'idle';
            boss.stateT = 0.45;
          }
          break;

        case 'idle':
          boss.vx = G.approach(boss.vx, 0, 900 * dt);
          boss.vy += GRAV * dt;
          boss.facing = P.x < boss.x ? -1 : 1;
          if (boss.stateT <= 0) chooseBossMove();
          break;

        case 'hop':
          boss.vy += GRAV * dt;
          if (boss.y >= 620 && boss.vy > 0) {
            boss.y = 620; boss.vy = 0; boss.vx = 0;
            boss.state = 'idle';
            boss.stateT = (boss.phase2 ? 0.25 : 0.42);
          }
          break;

        case 'lunge_tell':
          boss.facing = P.x < boss.x ? -1 : 1;
          boss.vx = 0; boss.vy = 0;
          if (boss.stateT <= 0) {
            boss.state = 'lunge';
            boss.stateT = 0.36;
            boss.vx = boss.facing * 590 * spdMult;
            G.sfx('weaver_dash');
            parts.emit(boss.x, boss.y - 24, { count: 12, color: ['#ffffff', '#8be4ff'], speed: 150, life: 0.3, size: 3 });
          }
          break;

        case 'lunge':
          if (Math.random() < 0.6) {
            parts.emit(boss.x, boss.y - 22, { count: 1, color: '#9ee8ff', speed: 40, life: 0.25, size: 3 });
          }
          if (boss.stateT <= 0 || boss.x < 4300 || boss.x > 5140) {
            boss.vx = 0;
            boss.state = 'recover';
            boss.stateT = boss.phase2 ? 0.32 : 0.48;
          }
          break;

        case 'needle_tell':
          boss.facing = P.x < boss.x ? -1 : 1;
          if (boss.stateT <= 0) {
            boss.state = 'needle_throw';
            boss.stateT = 1.05 / spdMult;
            boss.needle = {
              x: boss.x + boss.facing * 20, y: boss.y - 24,
              startX: boss.x, dir: boss.facing, maxDist: 390, returning: false, pause: 0
            };
            G.sfx('slash');
          }
          break;

        case 'needle_throw':
          if (!boss.needle || boss.stateT <= 0) {
            boss.needle = null;
            boss.state = 'recover';
            boss.stateT = boss.phase2 ? 0.28 : 0.42;
          }
          break;

        case 'dive_jump':
          boss.vy += GRAV * 0.85 * dt;
          if (boss.stateT <= 0 || boss.vy >= -40) {
            boss.state = 'dive_tell';
            boss.stateT = boss.phase2 ? 0.30 : 0.42;
            boss.vx = 0; boss.vy = 0;
            boss.aimX = G.clamp(P.x, 4310, 5130);
            boss.aimY = 620;
            boss.facing = boss.aimX < boss.x ? -1 : 1;
          }
          break;

        case 'dive_tell':
          boss.vx = 0; boss.vy = 0;
          if (boss.stateT <= 0) {
            const dx = boss.aimX - boss.x, dy = boss.aimY - boss.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            const sp = 680 * spdMult;
            boss.diveVx = (dx / len) * sp;
            boss.diveVy = (dy / len) * sp;
            boss.vx = boss.diveVx; boss.vy = boss.diveVy;
            boss.state = 'dive';
            boss.stateT = 0.7;
            G.sfx('weaver_dash');
          }
          break;

        case 'dive':
          if (Math.random() < 0.6) {
            parts.emit(boss.x, boss.y - 24, { count: 1, color: '#ffffff', speed: 40, life: 0.25, size: 3 });
          }
          if (boss.y >= 620) {
            boss.y = 620; boss.vx = 0; boss.vy = 0;
            G.shake(5, 0.2);
            G.sfx('land');
            parts.emit(boss.x, 616, { count: 14, color: ['#ffffff', '#8be4ff'], speed: 170, angle: -Math.PI / 2, spread: Math.PI * 0.8, life: 0.35, size: 4, gravity: 240 });
            boss.state = 'recover';
            boss.stateT = boss.phase2 ? 0.30 : 0.46;
          }
          break;

        case 'silk_tell':
          boss.vy += GRAV * 0.45 * dt;
          if (boss.vy > 0) boss.vy = 0;
          if (boss.stateT <= 0) {
            boss.state = 'silk_burst';
            boss.stateT = 0.56;
            boss.silkActive = true;
            boss.silkR = 20;
            G.sfx('weaver_silk');
            G.shake(4, 0.2);
          }
          break;

        case 'silk_burst': {
          const maxR = boss.phase2 ? 112 : 95;
          boss.silkR = G.lerp(boss.silkR, maxR, 14 * dt);
          // Damage player inside silk circle
          if (G.dist(P.x, P.y - 20, boss.x, boss.y - 26) < boss.silkR + 10) {
            hurtPlayer(diff.bossDamage, boss.x);
          }
          if (boss.stateT <= 0) {
            boss.silkActive = false;
            boss.silkR = 0;
            boss.state = 'hop';
            boss.vy = 60;
          }
          break;
        }

        case 'stagger':
          boss.vx = G.approach(boss.vx, 0, 700 * dt);
          boss.vy += GRAV * dt;
          if (Math.random() < 0.25) {
            parts.emit(boss.x, boss.y - 28, { count: 1, color: '#a8e6ff', speed: 35, life: 0.4, size: 3, gravity: -30 });
          }
          if (boss.stateT <= 0) {
            boss.state = 'hop';
            boss.vy = -340;
            boss.vx = (P.x < boss.x ? 1 : -1) * 180;
            G.sfx('jump');
          }
          break;

        case 'recover':
          boss.vx = G.approach(boss.vx, 0, 900 * dt);
          boss.vy += GRAV * dt;
          if (boss.stateT <= 0) {
            // Quick agile hop away or straight to idle
            if (Math.random() < 0.45) {
              boss.state = 'hop';
              boss.vy = -360;
              boss.vx = (boss.x > 4720 ? -1 : 1) * 210;
              G.sfx('jump');
            } else {
              boss.state = 'idle';
              boss.stateT = boss.phase2 ? 0.22 : 0.36;
            }
          }
          break;
      }

      // Integrate boss position within arena
      boss.x = G.clamp(boss.x + boss.vx * dt, 4290, 5150);
      boss.y += boss.vy * dt;
      if (boss.y > 620) { boss.y = 620; boss.vy = 0; }
      if (boss.y < 260) { boss.y = 260; boss.vy = 0; }

      // Contact damage (not while staggered)
      if (boss.state !== 'stagger' && boss.state !== 'intro') {
        const br = { x: boss.x - boss.w / 2, y: boss.y - boss.h, w: boss.w, h: boss.h };
        if (G.aabb(playerRect(), br)) hurtPlayer(diff.bossDamage, boss.x);
      }
    }

    function damageBoss(amt, slashDir) {
      if (!boss.active || boss.defeated || boss.state === 'intro') return;
      boss.hp = Math.max(0, boss.hp - amt);
      boss.hurtT = 0.14;
      boss.hitsSinceStagger++;
      gainSoul(12);
      G.sfx('hit');
      G.shake(3, 0.1);
      parts.emit(boss.x, boss.y - 26, { count: 10, color: ['#ffffff', '#a8e6ff', '#e84a5f'], speed: 180, life: 0.35, size: 3 });

      if (boss.hp <= 0) {
        defeatBoss();
        return;
      }

      // Stagger every ~10 hits (or ~6 on Easy)
      const staggerEvery = Math.max(5, Math.round(boss.maxHp / 3));
      if (boss.hitsSinceStagger >= staggerEvery && boss.state !== 'stagger') {
        boss.hitsSinceStagger = 0;
        boss.state = 'stagger';
        boss.stateT = 1.65;
        boss.needle = null;
        boss.silkActive = false;
        boss.vx = (P.x < boss.x ? 1 : -1) * 140;
        boss.vy = -120;
        hitstop = 0.08;
        G.sfx('crumble');
        G.shake(5, 0.25);
      }
    }

    function defeatBoss() {
      boss.defeated = true;
      boss.deathT = 0;
      boss.needle = null;
      boss.silkActive = false;
      boss.gateClosed = false;
      hitstop = 0.32;
      flash('#ffffff', 0.95);
      G.shake(12, 0.6);
      G.sfx('explode');
      G.sfx('crumble');
      G.music.stop();
      parts.emit(boss.x, boss.y - 26, { count: 48, color: ['#ffffff', '#a8e6ff', '#e84a5f', '#4a7fb5'], speed: 260, life: 1.0, size: 5, gravity: 120 });
      // Drop the Card Piece!
      cardPiece = { x: G.clamp(boss.x, 4420, 5020), y: boss.y - 40, vy: -240, t: 0, picked: false };
      G.toast('FROST WEAVER VANQUISHED!', 2.5, '#ffd23f');
    }

    // ------------------------------------------------------------ enemies AI
    function updateEnemies(dt) {
      for (const e of lv.enemies) {
        if (e.dead) continue;
        if (e.hurtT > 0) e.hurtT -= dt;

        if (e.type === 'crawler') {
          e.x += (e.vx + e.kbX) * dt;
          e.kbX = G.approach(e.kbX, 0, 600 * dt);
          if (e.x <= e.minX) { e.x = e.minX; e.vx = Math.abs(e.vx); e.facing = 1; }
          if (e.x >= e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.vx); e.facing = -1; }
        } else if (e.type === 'vengefly') {
          e.bobT += dt;
          const d = G.dist(P.x, P.y - 20, e.x, e.y);
          if (d < 290) e.aggro = true;
          if (d > 520) e.aggro = false;
          if (e.aggro) {
            const dx = P.x - e.x, dy = (P.y - 24) - e.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            e.vx = G.lerp(e.vx, (dx / len) * e.speed, 3.5 * dt);
            e.vy = G.lerp(e.vy, (dy / len) * e.speed, 3.5 * dt);
            e.facing = dx < 0 ? -1 : 1;
          } else {
            const dx = e.spawnX - e.x, dy = (e.spawnY + Math.sin(e.bobT * 2.5) * 14) - e.y;
            e.vx = G.lerp(e.vx, G.clamp(dx * 2, -60, 60), 4 * dt);
            e.vy = G.lerp(e.vy, G.clamp(dy * 2, -60, 60), 4 * dt);
          }
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        } else if (e.type === 'husk') {
          e.kbX = G.approach(e.kbX, 0, 500 * dt);
          const dx = P.x - e.x, adx = Math.abs(dx), ady = Math.abs(P.y - e.y);
          e.stateT -= dt;
          if (e.state === 'patrol') {
            if (adx < 240 && ady < 80) {
              e.facing = dx < 0 ? -1 : 1;
              if (adx < 105 && e.stateT <= 0) {
                e.state = 'windup'; e.stateT = 0.42; e.vx = 0;
              } else {
                e.vx = e.facing * e.speed;
              }
            } else {
              if (e.vx === 0) e.vx = e.facing * e.speed * 0.6;
              if (e.x <= e.minX) { e.facing = 1; e.vx = e.speed * 0.6; }
              if (e.x >= e.maxX) { e.facing = -1; e.vx = -e.speed * 0.6; }
            }
          } else if (e.state === 'windup') {
            e.vx = 0;
            if (e.stateT <= 0) {
              e.state = 'lunge'; e.stateT = 0.24;
              e.vx = e.facing * e.speed * 3.1;
              G.sfx('slash');
            }
          } else if (e.state === 'lunge') {
            if (e.stateT <= 0) { e.state = 'recover'; e.stateT = 0.65; e.vx = 0; }
          } else if (e.state === 'recover') {
            e.vx = 0;
            if (e.stateT <= 0) { e.state = 'patrol'; e.stateT = 0.35; }
          }
          e.x = G.clamp(e.x + (e.vx + e.kbX) * dt, e.minX, e.maxX);
        }

        // Contact damage with Ryan
        const er = e.type === 'vengefly'
          ? { x: e.x - e.w / 2, y: e.y - e.h / 2, w: e.w, h: e.h }
          : { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
        if (G.aabb(playerRect(), er)) {
          hurtPlayer(1, e.x);
        }
      }
    }

    // ------------------------------------------------------------ nail slash resolution
    function resolveSlash() {
      const box = getSlashBox();
      let pogoed = false;

      // 1. Pogo on spikes
      if (P.slashDir === 'down') {
        for (const sp of lv.spikes) {
          if (G.aabb(box, sp)) {
            if (!P.slashHitIds.has(sp)) {
              P.slashHitIds.add(sp);
              pogoed = true;
              G.sfx('pogo');
              parts.emit(P.x, sp.y, { count: 9, color: ['#ffffff', '#a8e6ff'], speed: 150, angle: -Math.PI / 2, spread: 1.4, life: 0.26, size: 3 });
            }
          }
        }
      }

      // 2. Breakable walls
      for (const b of lv.breakables) {
        if (b.hp > 0 && G.aabb(box, b) && !P.slashHitIds.has(b)) {
          P.slashHitIds.add(b);
          b.hp--;
          b.shake = 0.16;
          if (P.slashDir === 'fwd') P.vx = -P.facing * 120;
          if (b.hp <= 0) {
            G.sfx('break');
            G.shake(5, 0.2);
            parts.emit(b.x + b.w / 2, b.y + b.h / 2, { count: 22, color: ['#4a6278', '#243547', '#9bb8cf'], speed: 190, life: 0.55, size: 5, gravity: 380 });
          } else {
            G.sfx('mine');
            parts.emit(b.x + b.w / 2, b.y + b.h / 2, { count: 8, color: ['#6a849c', '#2b3e52'], speed: 130, life: 0.3, size: 3, gravity: 300 });
          }
        }
      }

      // 3. Regular enemies
      for (const e of lv.enemies) {
        if (e.dead || P.slashHitIds.has(e)) continue;
        const er = e.type === 'vengefly'
          ? { x: e.x - e.w / 2, y: e.y - e.h / 2, w: e.w, h: e.h }
          : { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
        if (G.aabb(box, er)) {
          P.slashHitIds.add(e);
          // Shielded husk blocks frontal slashes while patrolling (never blocks in kidMode!)
          const blocked = !diff.kidMode && e.type === 'husk' && e.state === 'patrol' && P.slashDir === 'fwd' &&
            ((P.x < e.x && e.facing < 0) || (P.x > e.x && e.facing > 0));
          if (blocked) {
            G.sfx('clink');
            P.vx = -P.facing * 190;
            e.kbX = P.facing * 90;
            parts.emit(e.x + e.facing * 12, e.y - 22, { count: 8, color: ['#ffffff', '#ffd23f'], speed: 160, life: 0.25, size: 3 });
          } else {
            e.hp--;
            e.hurtT = 0.16;
            gainSoul(12);
            G.sfx('hit');
            if (e.type === 'vengefly') {
              const dx = e.x - P.x, dy = e.y - (P.y - 20);
              const l = Math.max(1, Math.hypot(dx, dy));
              e.vx = (dx / l) * 210; e.vy = (dy / l) * 210;
            } else {
              e.kbX = (P.x < e.x ? 1 : -1) * 180;
            }
            if (P.slashDir === 'down') pogoed = true;
            else if (P.slashDir === 'fwd') P.vx = -P.facing * 145;
            parts.emit(e.x, e.y - (e.type === 'vengefly' ? 0 : e.h / 2), { count: 10, color: ['#ffffff', '#9be4ff', '#3a4a5e'], speed: 160, life: 0.35, size: 3 });
            if (e.hp <= 0) {
              e.dead = true;
              G.sfx('crumble');
              parts.emit(e.x, e.y - 14, { count: 16, color: ['#ffffff', '#7bb8d9', '#1b2838'], speed: 190, life: 0.5, size: 4, gravity: 220 });
            }
          }
        }
      }

      // 4. Boss
      if (boss.active && !boss.defeated && !P.slashHitIds.has(boss)) {
        const br = { x: boss.x - boss.w / 2, y: boss.y - boss.h, w: boss.w, h: boss.h };
        if (G.aabb(box, br)) {
          P.slashHitIds.add(boss);
          damageBoss(1, P.slashDir);
          if (P.slashDir === 'down') pogoed = true;
          else if (P.slashDir === 'fwd') P.vx = -P.facing * 155;
        }
      }

      if (pogoed) {
        P.vy = POGO_VEL;
        P.canAirDash = true;
        P.coyote = 0;
      }
    }

    // ------------------------------------------------------------ player update
    function updatePlayer(dt) {
      if (P.dead) return;
      if (P.invuln > 0) P.invuln = Math.max(0, P.invuln - dt);
      if (P.hurtLock > 0) P.hurtLock = Math.max(0, P.hurtLock - dt);
      if (P.dashCd > 0) P.dashCd = Math.max(0, P.dashCd - dt);
      if (P.slashCd > 0) P.slashCd = Math.max(0, P.slashCd - dt);
      if (P.sitT > 0) P.sitT = Math.max(0, P.sitT - dt);
      if (diff.kidMode && P.soul < 100) P.soul = Math.min(100, P.soul + 8 * dt);

      // Update dash afterimages
      for (const a of P.afterimages) a.life -= dt;
      P.afterimages = P.afterimages.filter((a) => a.life > 0);

      const ax = P.hurtLock > 0 ? 0 : I.axisX();

      // --- Interact with Bench or Mom's Shop (Up pressed while grounded)
      if (P.grounded && I.pressed('up') && P.dashT <= 0 && !P.focusing) {
        // Check Mom's shop
        if (Math.abs(P.x - mom.x) < 52 && Math.abs(P.y - mom.y) < 30) {
          interactMom();
        } else {
          // Check benches
          for (const b of lv.benches) {
            if (Math.abs(P.x - b.x) < 48 && Math.abs(P.y - b.y) < 28) {
              P.masks = P.maxMasks;
              P.respawnX = b.x; P.respawnY = b.y;
              P.sitT = 0.65;
              P.vx = 0;
              G.checkpoint();
              G.sfx('meow');
              parts.emit(b.x, b.y - 20, { count: 16, color: ['#ffffff', '#a8e6ff'], speed: 90, life: 0.65, size: 3, gravity: -40 });
              break;
            }
          }
        }
      }

      // --- Focus Heal (hold action while grounded & still with >= 33 soul)
      const canFocus = P.grounded && ax === 0 && P.dashT <= 0 && P.hurtLock <= 0 && P.soul >= FOCUS_COST && P.masks < P.maxMasks;
      if (I.down('action') && canFocus) {
        P.focusHold += dt;
        if (P.focusHold >= 0.22) {
          P.focusing = true;
          P.focusT += dt;
          if (Math.random() < 0.55) {
            const ang = G.rand(0, Math.PI * 2);
            const r = G.rand(26, 44);
            parts.emit(P.x + Math.cos(ang) * r, P.y - 20 + Math.sin(ang) * r, {
              count: 1, color: ['#ffffff', '#bfeaff'], speed: 75, angle: ang + Math.PI, spread: 0.25, life: 0.35, size: 3
            });
          }
          if (P.focusT >= FOCUS_TIME) {
            P.soul = Math.max(0, P.soul - FOCUS_COST);
            P.masks = Math.min(P.maxMasks, P.masks + 1);
            P.focusT = 0;
            P.focusHold = 0;
            P.focusing = false;
            flash('#dff4ff', 0.45);
            G.sfx('heal');
            parts.emit(P.x, P.y - 20, { count: 22, color: ['#ffffff', '#a8e6ff'], speed: 150, life: 0.5, size: 4 });
          }
        }
      } else {
        P.focusHold = 0;
        P.focusing = false;
        P.focusT = 0;
      }

      // --- Nail Slash (tap action)
      if (I.pressed('action') && P.slashCd <= 0 && P.dashT <= 0 && P.hurtLock <= 0) {
        P.slashT = SLASH_DUR;
        P.slashCd = SLASH_CD;
        P.slashHitIds = new Set();
        if (I.down('down') && !P.grounded) P.slashDir = 'down';
        else if (I.down('up')) P.slashDir = 'up';
        else P.slashDir = 'fwd';
        G.sfx('slash');
      }
      if (P.slashT > 0) {
        P.slashT -= dt;
        resolveSlash();
      }

      // --- Mothwing Cloak Dash
      if (I.pressed('dash') && P.dashCd <= 0 && (P.grounded || P.canAirDash) && P.hurtLock <= 0) {
        P.dashT = DASH_DUR;
        P.dashCd = DASH_CD;
        if (!P.grounded) P.canAirDash = false;
        P.dashDir = ax !== 0 ? ax : P.facing;
        P.facing = P.dashDir;
        P.vy = 0;
        P.focusing = false; P.focusT = 0;
        G.sfx('dash');
        parts.emit(P.x, P.y - 20, { count: 10, color: ['#ffffff', '#8ab8d8'], speed: 120, life: 0.3, size: 3 });
      }

      // --- Horizontal & Vertical Movement
      if (P.dashT > 0) {
        P.dashT -= dt;
        P.vx = P.dashDir * DASH_SPEED;
        P.vy = 0;
        if (Math.floor(t * 60) % 2 === 0) {
          P.afterimages.push({ x: P.x, y: P.y, facing: P.facing, life: 0.16, max: 0.16 });
        }
      } else {
        if (P.hurtLock <= 0 && !P.focusing) {
          if (ax !== 0) P.facing = ax;
          const accel = P.grounded ? 2200 : 1600;
          P.vx = G.approach(P.vx, ax * MOVE_SPEED, accel * dt);
        } else if (P.focusing) {
          P.vx = G.approach(P.vx, 0, 2200 * dt);
        }

        // Coyote & jump buffer
        if (P.grounded) { P.coyote = 0.09; P.canAirDash = true; }
        else P.coyote = Math.max(0, P.coyote - dt);

        if (I.pressed('jump')) P.jumpBuf = 0.1;
        else P.jumpBuf = Math.max(0, P.jumpBuf - dt);

        if (P.jumpBuf > 0 && P.coyote > 0 && P.hurtLock <= 0) {
          P.vy = JUMP_VEL;
          P.grounded = false;
          P.coyote = 0;
          P.jumpBuf = 0;
          P.focusing = false; P.focusT = 0;
          G.sfx('jump');
          parts.emit(P.x, P.y, { count: 6, color: '#9bb8cf', speed: 70, angle: -Math.PI / 2, spread: 1.8, life: 0.25, size: 2 });
        }
        // Variable jump height: release early cuts upward velocity
        if (I.released('jump') && P.vy < -160) {
          P.vy *= 0.48;
        }

        P.vy = Math.min(MAX_FALL, P.vy + GRAV * dt);
      }

      // --- Integrate X with collision
      P.x += P.vx * dt;
      let hitX = overlapsAnySolid(playerRect());
      if (hitX) {
        if (P.vx > 0) P.x = hitX.x - P.w / 2;
        else if (P.vx < 0) P.x = hitX.x + hitX.w + P.w / 2;
        P.vx = 0;
      }

      // --- Integrate Y with collision
      const wasGrounded = P.grounded;
      P.grounded = false;
      P.y += P.vy * dt;
      let hitY = overlapsAnySolid(playerRect());
      if (hitY) {
        if (P.vy > 0) {
          P.y = hitY.y;
          P.vy = 0;
          P.grounded = true;
          if (!wasGrounded) G.sfx('land');
        } else if (P.vy < 0) {
          P.y = hitY.y + hitY.h + P.h;
          P.vy = 0;
        }
      }

      // Save safe grounded position (away from edges/spikes) for spike respawn
      if (P.grounded && P.invuln <= 0) {
        // Verify feet aren't right next to spikes
        const testL = { x: P.x - 10, y: P.y + 1, w: 4, h: 4 };
        const testR = { x: P.x + 6, y: P.y + 1, w: 4, h: 4 };
        if (overlapsAnySolid(testL) && overlapsAnySolid(testR)) {
          P.safeX = P.x; P.safeY = P.y;
        }
      }

      // Spikes collision (forgiving 0-damage bounce in kidMode!)
      const pr = playerRect();
      for (const sp of lv.spikes) {
        if (G.aabb(pr, sp)) {
          if (diff.kidMode) {
            P.vy = -440;
            P.grounded = false;
            P.canAirDash = true;
            if (P.invuln <= 0) {
              P.invuln = 0.35;
              G.sfx('bounce');
              parts.emit(P.x, sp.y, { count: 10, color: ['#ff8ad8', '#ffffff', '#a8e6ff'], speed: 140, angle: -Math.PI / 2, spread: 1.4, life: 0.35, size: 3 });
            }
          } else {
            hurtPlayer(1, sp.x + sp.w / 2, true);
          }
          break;
        }
      }

      // Collect rolls
      for (const r of lv.rolls) {
        if (r.got) continue;
        if (G.dist(P.x, P.y - 20, r.x, r.y) < 26) {
          r.got = true;
          if (r.golden) {
            G.addGolden();
            parts.emit(r.x, r.y, { count: 24, color: ['#ffd23f', '#fff3a6', '#ffffff'], speed: 180, life: 0.7, size: 4 });
          } else {
            G.addRoll(1);
            parts.emit(r.x, r.y, { count: 10, color: ['#f0c27a', '#ffffff'], speed: 110, life: 0.4, size: 3 });
          }
        }
      }

      // Collect Card Piece after boss defeat
      if (cardPiece && !cardPiece.picked) {
        cardPiece.t += dt;
        cardPiece.vy = Math.min(400, cardPiece.vy + 700 * dt);
        cardPiece.y += cardPiece.vy * dt;
        if (cardPiece.y > 596) { cardPiece.y = 596; cardPiece.vy = 0; }
        if (cardPiece.t > 0.5 && G.dist(P.x, P.y - 20, cardPiece.x, cardPiece.y) < 34) {
          cardPiece.picked = true;
          if (!completed) {
            completed = true;
            G.completeWorld();
          }
        }
      }
    }

    function interactMom() {
      G.sfx('talk');
      if (mom.bought) {
        mom.msg = "Stay safe down there, Ryan! And don't forget to pogo!";
        mom.talkT = 4.0;
        return;
      }
      const cost = diff.kidMode ? 2 : 5;
      const totalRolls = G.state.rolls + G.world.rolls;
      if (mom.talkT > 0 && totalRolls >= cost) {
        // Deduct rolls: G.world.rolls first, negative-proof
        let rem = cost;
        const fromWorld = Math.min(Math.max(0, G.world.rolls), rem);
        G.world.rolls -= fromWorld;
        rem -= fromWorld;
        if (rem > 0) G.state.rolls = Math.max(0, G.state.rolls - rem);
        mom.bought = true;
        P.maxMasks++;
        P.masks = Math.min(P.maxMasks, P.masks + 1);
        G.sfx('heal');
        G.toast('+1 MAX MASK!', 2.2, '#a8e6ff');
        mom.msg = 'There you go! One fresh mask. Love you, sweetie!';
        mom.talkT = 4.2;
        parts.emit(P.x, P.y - 24, { count: 20, color: ['#ffffff', '#a8e6ff', '#ffd23f'], speed: 140, life: 0.6, size: 4 });
      } else if (totalRolls >= cost) {
        mom.msg = `Rolls for a mask? Fair trade, sweetie. (Press UP again: ${cost} rolls -> +1 Max Mask)`;
        mom.talkT = 5.5;
      } else {
        mom.msg = `Rolls for a mask? Fair trade, sweetie. Bring me ${cost} rolls (check cracked walls!).`;
        mom.talkT = 4.8;
      }
    }

    // ------------------------------------------------------------ camera
    function updateCamera(dt) {
      let targetX, targetY;
      if (boss.active && !boss.defeated) {
        targetX = 4240;
        targetY = 175;
      } else {
        targetX = G.clamp(P.x - W * 0.44, 0, WORLD_W - W);
        targetY = G.clamp(P.y - H * 0.62, 0, WORLD_H - H);
      }
      camX = G.lerp(camX, targetX, Math.min(1, 7.5 * dt));
      camY = G.lerp(camY, targetY, Math.min(1, 6.5 * dt));
    }

    // ------------------------------------------------------------ drawing helpers
    function drawBackground(c) {
      // Deep Hallownest blue-teal gradient
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#050b14');
      g.addColorStop(0.5, '#0b1829');
      g.addColorStop(1, '#102236');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      // Far parallax: distant gothic arches & cavern spires (0.2x)
      const p1 = -(camX * 0.2) % 320;
      c.fillStyle = '#081220';
      for (let x = p1 - 320; x < W + 320; x += 320) {
        c.fillRect(Math.round(x + 20), 60, 46, H);
        c.fillRect(Math.round(x + 210), 90, 34, H);
        // Pointed arch silhouette
        c.beginPath();
        c.moveTo(x + 66, 220);
        c.quadraticCurveTo(x + 138, 95, x + 210, 220);
        c.lineTo(x + 210, 140);
        c.lineTo(x + 66, 140);
        c.closePath();
        c.fill();
      }

      // Mid parallax: hanging chains, stalactites, dark columns (0.45x)
      const p2 = -(camX * 0.45) % 240;
      c.fillStyle = '#0d1d30';
      for (let x = p2 - 240; x < W + 240; x += 240) {
        c.fillRect(Math.round(x + 80), 0, 28, H);
        // Stalactite
        c.beginPath();
        c.moveTo(x + 150, 0); c.lineTo(x + 178, 0); c.lineTo(x + 164, 115); c.closePath(); c.fill();
        // Hanging chain
        c.fillStyle = '#152b42';
        for (let cy = 0; cy < 210; cy += 12) c.fillRect(Math.round(x + 204), cy, 3, 7);
        c.fillStyle = '#0d1d30';
      }
    }

    function drawStoneBlock(c, s) {
      const sx = Math.round(s.x - camX), sy = Math.round(s.y - camY);
      if (sx + s.w < -20 || sx > W + 20 || sy + s.h < -20 || sy > H + 20) return;

      if (s.kind === 'bridge') {
        // Warm wooden bridge planks (kidMode over spike pits)
        c.fillStyle = '#6b4226';
        c.fillRect(sx, sy, s.w, s.h);
        c.fillStyle = '#a66e38';
        c.fillRect(sx, sy, s.w, 5);
        c.fillStyle = '#3d2414';
        for (let bx = sx + 14; bx < sx + s.w - 6; bx += 18) {
          c.fillRect(bx, sy, 2, s.h);
        }
        c.fillStyle = '#4a2e1a';
        c.fillRect(sx, sy + s.h - 4, s.w, 4);
      } else if (s.kind === 'plat') {
        c.fillStyle = '#172b40';
        c.fillRect(sx, sy, s.w, s.h);
        c.fillStyle = '#2d4e6e';
        c.fillRect(sx, sy, s.w, 4);
        c.fillStyle = '#0a1421';
        c.fillRect(sx, sy + s.h - 4, s.w, 4);
        // Subtle carved notches
        c.fillStyle = '#223c57';
        for (let bx = sx + 12; bx < sx + s.w - 12; bx += 28) c.fillRect(bx, sy + 6, 10, 6);
      } else {
        c.fillStyle = '#101f30';
        c.fillRect(sx, sy, s.w, s.h);
        // Top frost/stone trim
        c.fillStyle = '#2b4a68';
        c.fillRect(sx, sy, s.w, 5);
        c.fillStyle = '#5c8ab0';
        c.fillRect(sx, sy, s.w, 2);
        // Subtle brick/stone seams
        c.fillStyle = '#172c42';
        for (let by = sy + 14; by < sy + Math.min(s.h, 120); by += 24) {
          c.fillRect(sx + 4, by, s.w - 8, 2);
        }
      }
    }

    function drawSpikes(c) {
      for (const sp of lv.spikes) {
        const sx = sp.x - camX, sy = sp.y - camY;
        if (sx + sp.w < -20 || sx > W + 20) continue;
        const step = 12;
        for (let x = sx; x < sx + sp.w - 4; x += step) {
          c.fillStyle = '#243a52';
          c.beginPath();
          c.moveTo(x, sy + sp.h);
          c.lineTo(x + step / 2, sy);
          c.lineTo(x + step, sy + sp.h);
          c.closePath();
          c.fill();
          // Pale metallic/crystal edge highlight
          c.fillStyle = '#b9e2ff';
          c.beginPath();
          c.moveTo(x + step / 2, sy);
          c.lineTo(x + step / 2 + 2, sy + 8);
          c.lineTo(x + step / 2 - 1, sy + 9);
          c.closePath();
          c.fill();
        }
      }
    }

    function drawBreakables(c) {
      for (const b of lv.breakables) {
        if (b.hp <= 0) continue;
        const jx = b.shake > 0 ? G.rand(-3, 3) : 0;
        const sx = Math.round(b.x - camX + jx), sy = Math.round(b.y - camY);
        if (sx + b.w < -20 || sx > W + 20) continue;
        c.fillStyle = '#1b3147';
        c.fillRect(sx, sy, b.w, b.h);
        c.fillStyle = '#365878';
        c.fillRect(sx, sy, 4, b.h);
        // Glowing/dark cracks signaling breakability
        c.strokeStyle = b.hp < 3 ? '#9fe4ff' : '#060c14';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(sx + 4, sy + 14); c.lineTo(sx + 16, sy + 28); c.lineTo(sx + 10, sy + 46);
        c.moveTo(sx + 22, sy + 30); c.lineTo(sx + 14, sy + 52); c.lineTo(sx + 20, sy + b.h - 10);
        c.stroke();
      }
    }

    function drawLanterns(c) {
      for (const l of lv.lanterns) {
        const lx = Math.round(l.x - camX), ly = Math.round(l.y - camY);
        if (lx < -80 || lx > W + 80 || ly < -80 || ly > H + 80) continue;
        // Post
        c.fillStyle = '#1b2d40';
        c.fillRect(lx - 2, ly, 4, 60);
        c.fillRect(lx - 6, ly, 12, 3);
        // Soft lumafly halo
        const pulse = 0.22 + 0.06 * Math.sin(t * 3 + l.x);
        const rad = 46 + Math.sin(t * 2 + l.x) * 4;
        const grd = c.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, rad);
        grd.addColorStop(0, `rgba(190, 240, 255, ${pulse + 0.25})`);
        grd.addColorStop(0.5, `rgba(110, 200, 240, ${pulse})`);
        grd.addColorStop(1, 'rgba(110, 200, 240, 0)');
        c.fillStyle = grd;
        c.beginPath(); c.arc(lx, ly - 6, rad, 0, Math.PI * 2); c.fill();
        // Lantern glass
        c.fillStyle = '#d8f6ff';
        c.fillRect(lx - 4, ly - 12, 8, 11);
        c.fillStyle = '#0d1926';
        c.fillRect(lx - 6, ly - 14, 12, 3);
        // Tiny fluttering lumafly speck
        const fx = lx + Math.sin(t * 5 + l.x) * 6;
        const fy = ly - 7 + Math.cos(t * 6.5 + l.y) * 4;
        c.fillStyle = '#ffffff';
        c.fillRect(Math.round(fx), Math.round(fy), 2, 2);
      }
    }

    function drawBenches(c) {
      for (const b of lv.benches) {
        const bx = Math.round(b.x - camX), by = Math.round(b.y - camY);
        if (bx < -80 || bx > W + 80) continue;
        // Ornate wrought-iron Hallownest bench
        c.fillStyle = '#25394f';
        c.fillRect(bx - 30, by - 14, 60, 5); // seat
        c.fillRect(bx - 26, by - 26, 52, 4); // backrest bar
        c.fillStyle = '#3b5875';
        c.fillRect(bx - 30, by - 14, 60, 2);
        // Curved legs / armrests
        c.fillStyle = '#182738';
        c.fillRect(bx - 28, by - 26, 4, 26);
        c.fillRect(bx + 24, by - 26, 4, 26);
        c.fillRect(bx - 8, by - 26, 3, 12);
        c.fillRect(bx + 5, by - 26, 3, 12);
        // Sleeping cat on the bench!
        G.drawCat(c, bx + 14, by - 14, { who: b.cat, pose: 'sleep', scale: 2, t });
        // Prompt when Ryan is close
        if (Math.abs(P.x - b.x) < 48 && Math.abs(P.y - b.y) < 30 && P.sitT <= 0) {
          G.text('[UP] REST', bx, by - 58, { size: 8, align: 'center', color: '#bfeaff' });
        }
      }
    }

    function drawMomShop(c) {
      const mx = Math.round(mom.x - camX), my = Math.round(mom.y - camY);
      if (mx < -160 || mx > W + 160) return;
      // Warm shop alcove background
      const grd = c.createRadialGradient(mx, my - 38, 12, mx, my - 38, 110);
      grd.addColorStop(0, 'rgba(255, 210, 125, 0.28)');
      grd.addColorStop(1, 'rgba(255, 190, 90, 0)');
      c.fillStyle = grd;
      c.beginPath(); c.arc(mx, my - 38, 110, 0, Math.PI * 2); c.fill();

      // Wooden frame & awning
      c.fillStyle = '#2d1e17';
      c.fillRect(mx - 58, my - 88, 116, 88);
      c.fillStyle = '#4a2e20';
      c.fillRect(mx - 54, my - 84, 108, 84);
      // Striped Christmas awning
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 === 0 ? '#9c2d35' : '#e6dcc8';
        c.fillRect(mx - 62 + i * 21, my - 94, 21, 12);
      }
      // Counter & display roll + mask
      c.fillStyle = '#382218';
      c.fillRect(mx - 50, my - 20, 100, 20);
      c.fillStyle = '#5c3a28';
      c.fillRect(mx - 52, my - 22, 104, 4);
      G.drawRoll(c, mx - 30, my - 28, { scale: 1.5, t });
      if (!mom.bought) {
        drawMaskIcon(c, mx + 28, my - 31, true, 0.75);
      }
      G.text("MOM'S SHOP", mx, my - 108, { size: 8, align: 'center', color: '#ffe3a8' });

      // Mom behind counter
      const near = Math.abs(P.x - mom.x) < 58 && Math.abs(P.y - mom.y) < 32;
      G.drawPerson(c, mx, my - 4, { who: 'mom', facing: P.x < mom.x ? -1 : 1, t, scale: 2, wave: near });

      if (near && mom.talkT <= 0) {
        G.text('[UP] TALK', mx, my - 72, { size: 8, align: 'center', color: '#ffe9b0' });
      }
      if (mom.talkT > 0) {
        G.drawSpeech(c, mx, my - 62, mom.msg, { size: 9, maxWidth: 250 });
      }
    }

    function drawEnemies(c) {
      for (const e of lv.enemies) {
        if (e.dead) continue;
        const ex = Math.round(e.x - camX), ey = Math.round(e.y - camY);
        if (ex < -60 || ex > W + 60) continue;
        const fl = e.hurtT > 0;

        if (e.type === 'crawler') {
          // Tiktik-like spiky beetle
          c.fillStyle = fl ? '#ffffff' : '#1b2533';
          c.fillRect(ex - 13, ey - 14, 26, 12);
          c.fillStyle = fl ? '#ffffff' : '#4a627a';
          c.fillRect(ex - 10, ey - 17, 20, 5);
          // Pale shell spikes
          c.fillStyle = fl ? '#ffffff' : '#d6e8f5';
          for (let sx = -9; sx <= 9; sx += 6) {
            c.beginPath(); c.moveTo(ex + sx - 2, ey - 16); c.lineTo(ex + sx, ey - 22); c.lineTo(ex + sx + 2, ey - 16); c.fill();
          }
          // Glowing eye
          c.fillStyle = '#ff9d5c';
          c.fillRect(ex + (e.facing > 0 ? 7 : -10), ey - 11, 3, 3);
          // Little legs
          const step = Math.floor(t * 10) % 2;
          c.fillStyle = '#0d141d';
          c.fillRect(ex - 10 + step * 2, ey - 2, 3, 2);
          c.fillRect(ex - 2 - step * 2, ey - 2, 3, 2);
          c.fillRect(ex + 6 + step * 2, ey - 2, 3, 2);
        } else if (e.type === 'vengefly') {
          const wing = Math.sin(t * 28 + e.bobT) * 7;
          // Wings
          c.fillStyle = 'rgba(210, 238, 255, 0.72)';
          c.beginPath(); c.ellipse(ex - 6, ey - 10 + wing * 0.4, 9, 4, -0.4, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(ex + 6, ey - 10 - wing * 0.4, 9, 4, 0.4, 0, Math.PI * 2); c.fill();
          // Body
          c.fillStyle = fl ? '#ffffff' : '#1f2c3d';
          c.beginPath(); c.ellipse(ex, ey, 12, 9, 0, 0, Math.PI * 2); c.fill();
          // Pale mask face
          c.fillStyle = fl ? '#ffffff' : '#e6f0f8';
          c.beginPath(); c.arc(ex + e.facing * 5, ey - 1, 7, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#0b1018';
          c.fillRect(ex + e.facing * 7 - 1, ey - 3, 3, 4);
        } else if (e.type === 'husk') {
          // Shielded Husk
          const wind = e.state === 'windup' ? -4 * e.facing : 0;
          // Cloak/body
          c.fillStyle = fl ? '#ffffff' : '#223042';
          c.fillRect(ex - 11 + wind, ey - 30, 22, 26);
          c.fillStyle = '#0f1824';
          c.fillRect(ex - 8 + wind, ey - 4, 5, 4);
          c.fillRect(ex + 3 + wind, ey - 4, 5, 4);
          // Pale horned mask head
          c.fillStyle = fl ? '#ffffff' : '#dce8f2';
          c.fillRect(ex - 8 + wind, ey - 42, 16, 13);
          c.fillRect(ex - 8 + wind, ey - 47, 4, 5);
          c.fillRect(ex + 4 + wind, ey - 47, 4, 5);
          // Eyes (orange glow when winding up!)
          c.fillStyle = e.state === 'windup' ? '#ff9d5c' : '#0b1018';
          c.fillRect(ex + (e.facing > 0 ? 1 : -5) + wind, ey - 37, 4, 4);
          // Front metallic shield (raised when patrolling)
          const shX = ex + (e.facing > 0 ? 10 : -16) + wind;
          const shY = e.state === 'patrol' ? ey - 34 : ey - 22;
          c.fillStyle = fl ? '#ffffff' : '#6f8ea8';
          c.fillRect(shX, shY, 6, 26);
          c.fillStyle = '#d4ebff';
          c.fillRect(shX + (e.facing > 0 ? 4 : 0), shY + 2, 2, 22);
        }
      }
    }

    function drawBoss(c) {
      // Arena Gate
      if (boss.gateClosed) {
        const gx = Math.round(4234 - camX), gy = Math.round(440 - camY);
        c.fillStyle = '#1d2d40';
        c.fillRect(gx, gy, 28, 180);
        c.fillStyle = '#476a8a';
        for (let b = 0; b < 3; b++) c.fillRect(gx + 4 + b * 8, gy, 4, 180);
        c.fillStyle = '#8ab8d8';
        c.fillRect(gx, gy + 40, 28, 4);
        c.fillRect(gx, gy + 136, 28, 4);
      }

      if (boss.defeated && boss.deathT > 1.2) return;

      const bx = Math.round(boss.x - camX), by = Math.round(boss.y - camY);
      if (bx < -120 || bx > W + 120) return;

      // Silk burst aura
      if (boss.silkActive && boss.silkR > 4) {
        c.save();
        c.translate(bx, by - 26);
        c.strokeStyle = 'rgba(220, 248, 255, 0.85)';
        c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, boss.silkR, 0, Math.PI * 2); c.stroke();
        // Spiky silk threads
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + t * 8;
          c.beginPath();
          c.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
          c.lineTo(Math.cos(a) * (boss.silkR + 8), Math.sin(a) * (boss.silkR + 8));
          c.stroke();
        }
        c.fillStyle = 'rgba(150, 228, 255, 0.16)';
        c.beginPath(); c.arc(0, 0, boss.silkR, 0, Math.PI * 2); c.fill();
        c.restore();
      }

      // Dive telegraph aim line
      if (boss.state === 'dive_tell') {
        c.save();
        c.strokeStyle = 'rgba(190, 240, 255, 0.45)';
        c.setLineDash([6, 6]);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(bx, by - 24);
        c.lineTo(boss.aimX - camX, boss.aimY - camY);
        c.stroke();
        c.restore();
      }

      // Silk tell glow
      if (boss.state === 'silk_tell') {
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(bx, by - 26, 22 + Math.sin(t * 30) * 6, 0, Math.PI * 2);
        c.stroke();
      }

      // Thrown needle & silk thread
      if (boss.needle) {
        const nx = Math.round(boss.needle.x - camX), ny = Math.round(boss.needle.y - camY);
        c.strokeStyle = 'rgba(220, 246, 255, 0.7)';
        c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(bx, by - 24); c.lineTo(nx, ny); c.stroke();
        c.fillStyle = '#e8f8ff';
        c.beginPath();
        c.moveTo(nx + boss.needle.dir * 22, ny);
        c.lineTo(nx - boss.needle.dir * 14, ny - 5);
        c.lineTo(nx - boss.needle.dir * 14, ny + 5);
        c.closePath();
        c.fill();
      }

      // Frost Weaver body (Hornet-inspired sleek silhouette)
      c.save();
      if (boss.defeated) c.globalAlpha = Math.max(0, 1 - boss.deathT / 1.2);
      const fl = boss.hurtT > 0;
      const crouch = (boss.state === 'lunge_tell' || boss.state === 'stagger') ? 8 : 0;

      // Flowing crimson-frost cloak
      c.fillStyle = fl ? '#ffffff' : (boss.phase2 ? '#b82948' : '#8f243e');
      c.beginPath();
      c.moveTo(bx, by - 36 + crouch);
      c.lineTo(bx - 18, by - 4);
      c.lineTo(bx + 18, by - 4);
      c.closePath();
      c.fill();
      // Frost trim on cloak
      c.fillStyle = fl ? '#ffffff' : '#bfeaff';
      c.fillRect(bx - 16, by - 6, 32, 3);

      // Sleek dark legs
      c.fillStyle = '#0c131d';
      c.fillRect(bx - 5, by - 6, 3, 6);
      c.fillRect(bx + 2, by - 6, 3, 6);

      // Iconic pale horned mask head
      c.fillStyle = fl ? '#ffffff' : '#f0f7ff';
      c.beginPath();
      c.ellipse(bx, by - 42 + crouch, 10, 12, 0, 0, Math.PI * 2);
      c.fill();
      // Twin crescent horns
      c.beginPath();
      c.moveTo(bx - 8, by - 48 + crouch); c.lineTo(bx - 13, by - 64 + crouch); c.lineTo(bx - 3, by - 52 + crouch);
      c.moveTo(bx + 8, by - 48 + crouch); c.lineTo(bx + 13, by - 64 + crouch); c.lineTo(bx + 3, by - 52 + crouch);
      c.fill();
      // Dark expressive eyes
      c.fillStyle = '#080e17';
      const exOff = boss.facing * 3;
      c.fillRect(bx - 5 + exOff, by - 44 + crouch, 3, 6);
      c.fillRect(bx + 2 + exOff, by - 44 + crouch, 3, 6);

      // Crystalline Needle in hand (when not thrown)
      if (!boss.needle) {
        const f = boss.facing;
        const glow = boss.state === 'lunge_tell' || boss.state === 'needle_tell';
        c.strokeStyle = glow ? '#ffffff' : '#a8e2ff';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(bx - f * 12, by - 22 + crouch);
        c.lineTo(bx + f * 34, by - 26 + crouch);
        c.stroke();
        if (glow) {
          c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(bx + f * 34, by - 26 + crouch, 5 + Math.sin(t * 35) * 2, 0, Math.PI * 2); c.fill();
        }
      }
      c.restore();
    }

    function drawPlayer(c) {
      if (P.dead) return;
      const px = Math.round(P.x - camX), py = Math.round(P.y - camY);

      // Dash afterimages
      for (const a of P.afterimages) {
        G.drawRyan(c, a.x - camX, a.y - camY, { facing: a.facing, state: 'dash', t, scale: 2, alpha: (a.life / a.max) * 0.45, flash: true });
      }

      // Focus aura
      if (P.focusing) {
        const prog = P.focusT / FOCUS_TIME;
        c.save();
        c.strokeStyle = `rgba(220, 245, 255, ${0.4 + prog * 0.6})`;
        c.lineWidth = 2 + prog * 2;
        c.beginPath();
        c.arc(px, py - 22, 26 - prog * 8, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      // Subtle Mothwing Cloak flowing behind Ryan
      const blink = P.invuln > 0 && Math.floor(t * 20) % 2 === 0;
      c.save();
      c.globalAlpha = blink ? 0.45 : 0.92;
      c.fillStyle = '#1b2a3d';
      const capeWag = Math.sin(t * 10) * 2;
      c.beginPath();
      c.moveTo(px - P.facing * 4, py - 28);
      c.lineTo(px - P.facing * (14 + (P.dashT > 0 ? 10 : 0)), py - 6 + capeWag);
      c.lineTo(px - P.facing * 2, py - 8);
      c.closePath();
      c.fill();
      c.restore();

      let st = 'idle';
      if (P.dashT > 0) st = 'dash';
      else if (P.slashT > 0) st = 'attack';
      else if (P.focusing || P.sitT > 0) st = 'crouch';
      else if (!P.grounded) st = P.vy < 0 ? 'jump' : 'fall';
      else if (Math.abs(P.vx) > 15) st = 'run';

      G.drawRyan(c, px, py, { facing: P.facing, state: st, t, scale: 2, alpha: blink ? 0.5 : 1, flash: P.hurtLock > 0.12 });

      // Nail Slash Arc
      if (P.slashT > 0) {
        const k = P.slashT / SLASH_DUR;
        c.save();
        c.translate(px, py - 22);
        if (P.slashDir === 'up') c.rotate(-Math.PI / 2);
        else if (P.slashDir === 'down') c.rotate(Math.PI / 2);
        else if (P.facing < 0) c.scale(-1, 1);

        c.globalAlpha = Math.min(1, k * 1.4);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 7 * k + 2;
        c.beginPath();
        c.arc(6, 0, 34, -0.95, 0.95);
        c.stroke();

        c.strokeStyle = '#8ad8ff';
        c.lineWidth = 3 * k + 1;
        c.beginPath();
        c.arc(10, 0, 40, -0.85, 0.85);
        c.stroke();
        c.restore();
      }
    }

    function drawCardPiece(c) {
      if (!cardPiece || cardPiece.picked) return;
      const cx = Math.round(cardPiece.x - camX), cy = Math.round(cardPiece.y - camY + Math.sin(t * 4) * 5);
      // Radiant glow
      const grd = c.createRadialGradient(cx, cy, 4, cx, cy, 46);
      grd.addColorStop(0, 'rgba(255, 224, 120, 0.85)');
      grd.addColorStop(1, 'rgba(255, 210, 80, 0)');
      c.fillStyle = grd;
      c.beginPath(); c.arc(cx, cy, 46, 0, Math.PI * 2); c.fill();
      // Card piece rectangle
      c.fillStyle = '#c0392b';
      c.fillRect(cx - 12, cy - 16, 24, 32);
      c.fillStyle = '#ffd23f';
      c.fillRect(cx - 12, cy - 2, 24, 5);
      c.fillRect(cx - 2, cy - 16, 4, 32);
      G.text('CARD PIECE', cx, cy - 34, { size: 8, align: 'center', color: '#ffe066' });
    }

    function drawForegroundSilhouettes(c) {
      // Black Hallownest foreground silhouettes scrolling at 1.25x parallax
      const pf = -(camX * 1.25) % 420;
      c.fillStyle = '#03060c';
      for (let x = pf - 420; x < W + 420; x += 420) {
        // Bottom jagged rock silhouette
        c.beginPath();
        c.moveTo(x, H);
        c.lineTo(x + 28, H - 36);
        c.lineTo(x + 62, H - 14);
        c.lineTo(x + 95, H);
        c.closePath();
        c.fill();
        // Top hanging stalactite silhouette
        c.beginPath();
        c.moveTo(x + 220, 0);
        c.lineTo(x + 252, 0);
        c.lineTo(x + 236, 42);
        c.closePath();
        c.fill();
      }
    }

    // ------------------------------------------------------------ Hollow Knight HUD
    function drawMaskIcon(c, cx, cy, filled, scale = 1) {
      c.save();
      c.translate(cx, cy);
      c.scale(scale, scale);
      // Mask outline / body
      c.fillStyle = filled ? '#f2f7ff' : '#141e2b';
      c.strokeStyle = filled ? '#a8c6df' : '#3a5068';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -11);
      c.quadraticCurveTo(10, -10, 9, 1);
      c.quadraticCurveTo(8, 10, 0, 12);
      c.quadraticCurveTo(-8, 10, -9, 1);
      c.quadraticCurveTo(-10, -10, 0, -11);
      c.fill();
      c.stroke();
      // Little horns
      c.fillRect(-7, -13, 3, 4);
      c.fillRect(4, -13, 3, 4);
      // Hollow dark eyes
      c.fillStyle = filled ? '#09101a' : '#26384d';
      c.fillRect(-5, -3, 3, 5);
      c.fillRect(2, -3, 3, 5);
      c.restore();
    }

    function drawUI(c) {
      // --- Top-left: Ornate Soul Vessel
      const vx = 44, vy = 42, vr = 24;
      const ready = P.soul >= FOCUS_COST;

      // Subtle glow behind vessel when Focus is ready
      if (ready) {
        c.save();
        c.globalAlpha = 0.28 + 0.14 * Math.sin(t * 5);
        c.fillStyle = '#c8f0ff';
        c.beginPath(); c.arc(vx, vy, vr + 7, 0, Math.PI * 2); c.fill();
        c.restore();
      }

      // Vessel dark interior
      c.save();
      c.beginPath(); c.arc(vx, vy, vr, 0, Math.PI * 2); c.clip();
      c.fillStyle = '#09111c';
      c.fillRect(vx - vr, vy - vr, vr * 2, vr * 2);
      // Soul liquid level
      const fillH = (P.soul / 100) * (vr * 2);
      if (fillH > 0.5) {
        const topY = vy + vr - fillH;
        c.fillStyle = ready ? '#eef9ff' : '#9ccae6';
        c.beginPath();
        c.moveTo(vx - vr, vy + vr);
        for (let sx = -vr; sx <= vr; sx += 4) {
          c.lineTo(vx + sx, topY + Math.sin(t * 5 + sx * 0.2) * 2);
        }
        c.lineTo(vx + vr, vy + vr);
        c.closePath();
        c.fill();
      }
      c.restore();

      // Vessel pale silver rim
      c.strokeStyle = ready ? '#ffffff' : '#8aa8c4';
      c.lineWidth = 3;
      c.beginPath(); c.arc(vx, vy, vr, 0, Math.PI * 2); c.stroke();
      // Decorative frame bar extending under masks
      c.fillStyle = '#8aa8c4';
      c.fillRect(vx + vr - 2, vy - 2, Math.max(120, P.maxMasks * 24 + 12), 3);

      // --- Health Masks to the right of Soul Vessel
      for (let i = 0; i < P.maxMasks; i++) {
        drawMaskIcon(c, vx + vr + 18 + i * 24, vy - 12, i < P.masks, 0.92);
      }

      // --- Geo-style Roll counter under the masks
      const totalRolls = G.state.rolls + G.world.rolls;
      G.drawRoll(c, vx + vr + 16, vy + 18, { scale: 1.5, t });
      G.text(String(totalRolls), vx + vr + 32, vy + 12, { size: 12, color: '#f5e4bc' });
      if (G.world.golden) {
        G.drawRoll(c, vx + vr + 86, vy + 18, { scale: 1.35, golden: true, t });
      }

      // Focus hint when wounded and soul ready
      if (ready && P.masks < P.maxMasks && !P.focusing) {
        G.text('Hold X/J: Focus', vx + vr + 108, vy + 14, { size: 8, color: '#bfeaff', alpha: 0.7 + 0.3 * Math.sin(t * 4) });
      }

      // --- Top-right: Small Difficulty label
      G.text(diff.label.toUpperCase(), W - 14, 14, { size: 9, color: diff.color, align: 'right' });

      // --- Boss Title Card (Hollow Knight style)
      if (boss.titleT > 0) {
        const a = Math.min(1, boss.titleT * 1.4, (3.2 - boss.titleT) * 2.5);
        c.save();
        c.globalAlpha = G.clamp(a, 0, 1);
        G.text('THE FROST WEAVER', W / 2, H * 0.28, { size: 28, align: 'center', color: '#ffffff', shadowColor: '#040a14' });
        c.fillStyle = '#bfeaff';
        c.fillRect(W / 2 - 190, H * 0.28 + 38, 380, 2);
        G.text('Sentinel of the Depths', W / 2, H * 0.28 + 48, { size: 10, align: 'center', color: '#b5d8f0' });
        c.restore();
      }

      // --- Boss HP bar at bottom during fight (raised slightly in kidMode above guide banner)
      if (boss.active && !boss.defeated) {
        const bw = 380, bh = 8, bx = W / 2 - bw / 2, by = diff.kidMode ? H - 74 : H - 28;
        c.fillStyle = 'rgba(4, 10, 20, 0.75)';
        c.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
        c.fillStyle = '#1b2d42';
        c.fillRect(bx, by, bw, bh);
        const pct = G.clamp(boss.hp / boss.maxHp, 0, 1);
        c.fillStyle = boss.phase2 ? '#e84a5f' : '#bfeaff';
        c.fillRect(bx, by, Math.round(bw * pct), bh);
        G.text('FROST WEAVER', W / 2, by - 16, { size: 8, align: 'center', color: '#d8eefc' });
      }

      // --- Kid-Mode Guidance Banner & Arrow
      if (diff.kidMode && !completed) {
        if (cardPiece && !cardPiece.picked) {
          G.drawKidGuide(c, 'Yay!! Walk over to grab the red Card Piece!', cardPiece.x, cardPiece.y, camX, camY);
        } else if (boss.active && !boss.defeated) {
          const hitsWord = boss.hp === 1 ? '1 hit left!' : boss.hp + ' hits left!';
          G.drawKidGuide(c, 'Press X near the boss to hit her! (' + hitsWord + ')', boss.x, boss.y - boss.h - 6, camX, camY);
        } else if (!boss.defeated) {
          G.drawKidGuide(c, 'Walk RIGHT -> and press X to swing your sword! (SPACE to jump)', 4480, 560, camX, camY);
        }
      }

      // Screen flash overlay
      if (flashA > 0.01) {
        c.save();
        c.globalAlpha = G.clamp(flashA, 0, 1);
        c.fillStyle = flashCol;
        c.fillRect(0, 0, W, H);
        c.restore();
      }
    }

    // ------------------------------------------------------------ debug hook
    G.debug = {
      teleportBoss: () => {
        P.x = 4140; P.y = 620; P.vx = 0; P.vy = 0; P.respawnX = 4020; P.respawnY = 620;
        camX = 3700; camY = 180;
      },
      teleportMid: () => { P.x = 2250; P.y = 580; P.vx = 0; P.vy = 0; },
      teleportGolden: () => { P.x = 2560; P.y = 270; P.vx = 0; P.vy = 0; },
      godMode: (on = true) => { P.god = !!on; return P.god; },
      giveRolls: (n = 5) => { G.world.rolls += n; return G.state.rolls + G.world.rolls; },
      killBoss: () => {
        if (!boss.triggered) startBoss();
        damageBoss(boss.hp, 'fwd');
      },
      state: () => ({
        x: Math.round(P.x), y: Math.round(P.y), masks: P.masks, maxMasks: P.maxMasks, soul: P.soul,
        rolls: G.state.rolls + G.world.rolls, golden: G.world.golden,
        bossActive: boss.active, bossHp: boss.hp, bossMaxHp: boss.maxHp, bossDefeated: boss.defeated,
        completed, benches: lv.benches.length, enemiesAlive: lv.enemies.filter((e) => !e.dead).length
      })
    };

    // ------------------------------------------------------------ scene interface
    return {
      enter() {
        G.music.play('depths_explore');
        camX = G.clamp(P.x - W * 0.4, 0, WORLD_W - W);
        camY = G.clamp(P.y - H * 0.62, 0, WORLD_H - H);
      },
      exit() {
        G.music.stop();
      },
      update(dt) {
        t += dt;
        if (flashA > 0) flashA = Math.max(0, flashA - dt * 2.4);
        if (mom.talkT > 0) mom.talkT = Math.max(0, mom.talkT - dt);
        for (const b of lv.breakables) if (b.shake > 0) b.shake -= dt;

        if (hitstop > 0) {
          hitstop -= dt;
          parts.update(dt * 0.25);
          return;
        }

        updatePlayer(dt);
        updateEnemies(dt);
        updateBoss(dt);
        updateCamera(dt);
        parts.update(dt);

        // Update drifting light motes & Christmas snow
        for (const m of motes) {
          m.y -= m.sp * 0.35 * dt;
          m.x += Math.sin(t + m.ph) * 10 * dt;
          if (m.y < 100) m.y = WORLD_H - 90;
        }
        for (const s of snow) {
          s.y += s.vy * dt;
          s.x += Math.sin(t * 1.6 + s.ph) * 12 * dt;
          if (s.y > s.cy + 520) {
            s.y = s.cy;
            s.x = s.cx + G.rand(0, s.cw);
          }
        }
      },
      draw(c) {
        drawBackground(c);

        // Snow cracks & gentle falling snow
        c.fillStyle = 'rgba(220, 240, 255, 0.25)';
        for (const cr of lv.snowCracks) {
          const sx = cr.x - camX, sy = cr.y - camY;
          if (sx + cr.w < 0 || sx > W) continue;
          c.fillRect(Math.round(sx), Math.round(sy - 14), cr.w, 16);
        }
        c.fillStyle = 'rgba(235, 248, 255, 0.72)';
        for (const s of snow) {
          const sx = s.x - camX, sy = s.y - camY;
          if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
          c.fillRect(Math.round(sx), Math.round(sy), Math.ceil(s.s), Math.ceil(s.s));
        }

        // Drifting Hallownest light motes
        for (const m of motes) {
          const mx = m.x - camX, my = m.y - camY;
          if (mx < -10 || mx > W + 10 || my < -10 || my > H + 10) continue;
          c.fillStyle = 'rgba(180, 232, 255, 0.38)';
          c.beginPath(); c.arc(mx, my, m.r, 0, Math.PI * 2); c.fill();
        }

        // World geometry & props
        for (const s of lv.solids) drawStoneBlock(c, s);
        drawSpikes(c);
        drawBreakables(c);
        drawLanterns(c);
        drawMomShop(c);
        drawBenches(c);

        // Rolls
        for (const r of lv.rolls) {
          if (r.got) continue;
          const rx = r.x - camX, ry = r.y - camY;
          if (rx < -30 || rx > W + 30) continue;
          G.drawRoll(c, rx, ry, { golden: r.golden, t, scale: r.golden ? 2.2 : 1.9 });
        }

        drawEnemies(c);
        drawBoss(c);
        drawCardPiece(c);
        drawPlayer(c);
        parts.draw(c, camX, camY);

        drawForegroundSilhouettes(c);
        // Cached radial vignette
        c.drawImage(getVignette(), 0, 0);
      },
      drawUI
    };
  }

  G.registerWorld({
    index: 2,
    id: 'depths',
    name: 'Hollow Depths',
    subtitle: 'No cost too great.',
    color: '#0e1a2b',
    hud: false,
    controls: [
      'Arrows / WASD: move & aim nail (Up/Down)',
      'Space / Z: jump (hold for higher)',
      'X / J: nail slash  |  Hold still: Focus heal',
      'C / K / Shift: Mothwing Cloak dash',
      'Down + X in air: pogo bounce off spikes/foes',
      'Up: rest at bench / talk to Mom'
    ],
    create: createScene
  });
})();
