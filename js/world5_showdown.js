// =====================================================================
//  WORLD 5: SIDEPIECE SHOWDOWN — 2D Rocket League x Football Finale
//  Ryan (Blue Octane) vs. Jacob "Sidepiece" (Orange Octane)
// =====================================================================
(function () {
  const W = G.W, H = G.H;

  // Arena geometry (fits 960x540 cleanly for crisp 2D RL readability)
  const ARENA = {
    left: 68,
    right: 892,
    top: 72,
    floor: 476,
    goalTop: 342,     // goal mouth height = 134px
    cornerR: 54,      // curved upper corners
    midX: 480
  };

  // ------------------------------------------------------------ music
  G.music.define('showdown', {
    bpm: 148,
    div: 4,
    loop: true,
    channels: [
      {
        // Pumped-up stadium synth lead
        wave: 'square',
        vol: 0.055,
        notes:
          'E5 . E5 . G5 - A5 . B5 . A5 G5 E5 - . . ' +
          'D5 . D5 . F#5 - G5 . A5 . G5 F#5 D5 - . . ' +
          'C5 . C5 . E5 - G5 . A5 . G5 E5 C5 - . . ' +
          'B4 . D5 . F#5 - A5 . B5 - - . . . . . ' +
          'E5 . G5 . B5 - A5 . G5 . E5 G5 A5 - . . ' +
          'D5 . F#5 . A5 - G5 . F#5 . D5 F#5 G5 - . . ' +
          'C5 . E5 . G5 - B5 . A5 . G5 E5 D5 . E5 . ' +
          'F#5 - G5 - A5 - B5 - E6 - - . . . . .'
      },
      {
        // Driving stadium bass
        wave: 'sawtooth',
        vol: 0.045,
        notes:
          'E2 . E2 E3 E2 . E2 E3 E2 . E2 E3 E2 . G2 . ' +
          'D2 . D2 D3 D2 . D2 D3 D2 . D2 D3 D2 . F#2 . ' +
          'C2 . C2 C3 C2 . C2 C3 C2 . C2 C3 C2 . E2 . ' +
          'B1 . B1 B2 B1 . B1 B2 B1 . B2 . F#2 . B2 .'
      },
      {
        // Arpeggio / stadium organ chords
        wave: 'triangle',
        vol: 0.04,
        notes:
          'E4 G4 B4 G4 E4 G4 B4 G4 E4 G4 B4 G4 E4 G4 B4 G4 ' +
          'D4 F#4 A4 F#4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 ' +
          'C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 ' +
          'B3 D4 F#4 D4 B3 D4 F#4 D4 B3 D4 F#4 B4 F#4 D4 B3 .'
      },
      {
        // Driving rock/electro drums
        wave: 'noise',
        vol: 0.055,
        notes:
          'k . h . s . h . k k h . s . h h ' +
          'k . h . s . h . k . h k s . s .'
      }
    ]
  });

  // Extra sound effects for World 5
  G.SFX.shell = () => {
    G.audio.tone({ type: 'sawtooth', f: 520, f2: 880, dur: 0.14, vol: 0.11 });
    G.audio.tone({ type: 'square', f: 880, f2: 640, dur: 0.18, vol: 0.09, delay: 0.12 });
  };
  G.SFX.itembox = () => {
    [523, 659, 784, 1047].forEach((f, i) =>
      G.audio.tone({ type: 'square', f, dur: 0.06, vol: 0.09, delay: i * 0.045 })
    );
  };
  G.SFX.pad = () => {
    G.audio.tone({ type: 'triangle', f: 440, f2: 880, dur: 0.09, vol: 0.09 });
  };
  G.SFX.crossbar = () => {
    G.audio.tone({ type: 'triangle', f: 920, f2: 520, dur: 0.14, vol: 0.13 });
    G.audio.noise({ dur: 0.05, vol: 0.1, f: 2200, filter: 'bandpass' });
  };

  // ------------------------------------------------------------ static stadium background cache
  function buildStadiumBg() {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;

    // 1. Night winter sky gradient
    const sky = c.createLinearGradient(0, 0, 0, ARENA.floor);
    sky.addColorStop(0, '#070d1e');
    sky.addColorStop(0.5, '#10203b');
    sky.addColorStop(1, '#1a304d');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    // Stars
    for (let i = 0; i < 55; i++) {
      const sx = (i * 173 + 29) % W;
      const sy = (i * 67 + 11) % 210;
      c.fillStyle = i % 3 === 0 ? '#cfe8ff' : '#ffffff';
      c.globalAlpha = 0.35 + (i % 4) * 0.15;
      c.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    c.globalAlpha = 1;

    // 2. Stadium light towers (left & right)
    function drawTower(tx) {
      c.fillStyle = '#1e2a3d';
      c.fillRect(tx - 6, 42, 12, 230);
      c.fillStyle = '#2d3f5a';
      c.fillRect(tx - 24, 24, 48, 22);
      // Light bulbs
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 5; col++) {
          c.fillStyle = '#fff9d6';
          c.fillRect(tx - 20 + col * 9, 28 + r * 8, 6, 5);
        }
      }
      // Volumetric light cone onto the field
      const grad = c.createRadialGradient(tx, 36, 8, tx, 220, 320);
      grad.addColorStop(0, 'rgba(255, 250, 210, 0.20)');
      grad.addColorStop(0.5, 'rgba(200, 230, 255, 0.06)');
      grad.addColorStop(1, 'rgba(200, 230, 255, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(tx - 24, 42);
      c.lineTo(tx + 24, 42);
      c.lineTo(tx + (tx < W / 2 ? 320 : 120), ARENA.floor);
      c.lineTo(tx - (tx < W / 2 ? 120 : 320), ARENA.floor);
      c.closePath();
      c.fill();
    }
    drawTower(160);
    drawTower(800);

    // 3. Stadium upper deck & roof truss
    c.fillStyle = '#121c2e';
    c.fillRect(0, 226, W, 250);
    c.fillStyle = '#1d2b42';
    c.fillRect(0, 222, W, 6);
    // Bleacher tiers
    for (let row = 0; row < 5; row++) {
      const ry = 244 + row * 28;
      c.fillStyle = row % 2 === 0 ? '#182438' : '#1e2d44';
      c.fillRect(68, ry, W - 136, 26);
      c.fillStyle = '#2a3c59';
      c.fillRect(68, ry, W - 136, 2);
    }

    // Distant crowd silhouettes in upper tiers (static base; front row family drawn live)
    const crowdCols = ['#3c6ea8', '#c45b30', '#4a8f5c', '#9c4e7c', '#d1a843', '#56789c'];
    for (let row = 0; row < 4; row++) {
      const ry = 250 + row * 28;
      for (let x = 86; x < W - 86; x += 18) {
        if ((x + row * 7) % 5 === 0) continue;
        const col = crowdCols[(x * 3 + row * 11) % crowdCols.length];
        c.fillStyle = col;
        c.globalAlpha = 0.42;
        c.fillRect(x, ry + 6, 10, 12);
        c.fillStyle = '#d9b596';
        c.fillRect(x + 2, ry, 6, 6);
      }
    }
    c.globalAlpha = 1;

    // Front row VIP family terrace wall + railing
    c.fillStyle = '#24354f';
    c.fillRect(68, 396, W - 136, 80);
    c.fillStyle = '#385073';
    c.fillRect(68, 394, W - 136, 4);
    // VIP deck floor ledge where family & cats sit
    c.fillStyle = '#182438';
    c.fillRect(260, 446, 440, 30);
    c.fillStyle = '#4a6894';
    c.fillRect(260, 445, 440, 3);
    // Subtle stadium glass barrier overlay above stands
    c.fillStyle = 'rgba(90, 150, 210, 0.05)';
    c.fillRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.floor - ARENA.top);

    // 4. American Football Field (turf + end zones + yard lines)
    // Lower turf apron (side-view football field strip)
    const turfTop = ARENA.floor;
    const turfH = H - turfTop;
    c.fillStyle = '#1b5e2e';
    c.fillRect(0, turfTop, W, turfH);

    // Alternating mowed turf stripes
    const playLeft = ARENA.left + 84;
    const playRight = ARENA.right - 84;
    const playW = playRight - playLeft; // 656px (10 yard segments)
    const stripeW = playW / 10;
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 === 0 ? '#237338' : '#1d6330';
      c.fillRect(playLeft + i * stripeW, turfTop, Math.ceil(stripeW) + 1, 42);
      c.fillStyle = i % 2 === 0 ? '#164a24' : '#123e1e';
      c.fillRect(playLeft + i * stripeW, turfTop + 42, Math.ceil(stripeW) + 1, turfH - 42);
    }

    // Painted End Zones! (Clearly visible inside the field margins, unobstructed by UI)
    // Left End Zone (RYAN - Blue)
    c.fillStyle = '#1b4a94';
    c.fillRect(0, turfTop, playLeft, 42);
    c.fillStyle = '#12346b';
    c.fillRect(0, turfTop + 42, playLeft, turfH - 42);
    // Right End Zone (SIDEPIECE - Orange)
    c.fillStyle = '#b84a10';
    c.fillRect(playRight, turfTop, W - playRight, 42);
    c.fillStyle = '#853308';
    c.fillRect(playRight, turfTop + 42, W - playRight, turfH - 42);

    // White boundary & goal lines
    c.fillStyle = '#e8f5e9';
    c.fillRect(0, turfTop, W, 3);
    c.fillRect(0, turfTop + 40, W, 2);
    c.fillRect(playLeft - 2, turfTop, 3, 42);
    c.fillRect(playRight, turfTop, 3, 42);

    // Yard lines + crisp unobstructed numbers (10, 20, 30, 40, 50, 40, 30, 20, 10)
    const yardNums = ['10', '20', '30', '40', '50', '40', '30', '20', '10'];
    for (let i = 1; i <= 9; i++) {
      const lx = Math.round(playLeft + (playW * i) / 10);
      c.fillStyle = i === 5 ? '#ffffff' : 'rgba(255,255,255,0.75)';
      // Split yard line around the yard number so the digits read cleanly
      c.fillRect(lx, turfTop + 3, i === 5 ? 3 : 2, 13);
      c.fillRect(lx, turfTop + 31, i === 5 ? 3 : 2, 9);
      // Hash marks
      c.fillStyle = 'rgba(255,255,255,0.55)';
      for (let h = -2; h <= 2; h += 2) {
        if (h === 0) continue;
        c.fillRect(lx + h * 7, turfTop + 8, 2, 3);
      }
      G.text(yardNums[i - 1], lx + 1, turfTop + 19, {
        size: 8, align: 'center', color: '#f2fff5', shadow: false, ctx: c
      });
    }

    // End zone labels (centered nicely in the painted end zones, clear of boost wheel)
    G.text('RYAN', ARENA.left + 42, turfTop + 16, { size: 10, align: 'center', color: '#d9eeff', shadow: true, ctx: c });
    G.text('SIDEPIECE', ARENA.right - 44, turfTop + 17, { size: 7, align: 'center', color: '#ffe4c4', shadow: true, ctx: c });

    // 5. Football Goal Posts (Yellow uprights rising above both goals!)
    function drawGoalPost(gx, dir) {
      // Base pole behind goal
      c.fillStyle = '#d4a017';
      c.fillRect(gx - 3, ARENA.goalTop - 78, 6, 78);
      // Crossbar of football upright
      c.fillStyle = '#ffd23f';
      c.fillRect(gx - 14, ARENA.goalTop - 78, 28, 5);
      // Left & right upright forks
      c.fillRect(gx - 14, ARENA.goalTop - 132, 4, 58);
      c.fillRect(gx + 10, ARENA.goalTop - 132, 4, 58);
      // Little red wind ribbons at top
      c.fillStyle = '#e84a5f';
      c.fillRect(gx - 14 + (dir > 0 ? 4 : -6), ARENA.goalTop - 132, 6, 3);
      c.fillRect(gx + 10 + (dir > 0 ? 4 : -6), ARENA.goalTop - 132, 6, 3);
    }
    drawGoalPost(34, 1);
    drawGoalPost(W - 34, -1);

    // 6. Rocket League Goal Nets (left = Blue Ryan's goal, right = Orange Sidepiece's goal)
    function drawGoalNet(x0, x1, teamColor, darkColor) {
      const gw = x1 - x0;
      const gh = ARENA.floor - ARENA.goalTop;
      c.fillStyle = darkColor;
      c.fillRect(x0, ARENA.goalTop, gw, gh);
      // Hex / grid net mesh
      c.strokeStyle = teamColor;
      c.globalAlpha = 0.45;
      c.lineWidth = 1;
      for (let gx = x0 + 8; gx < x1; gx += 12) {
        c.beginPath(); c.moveTo(gx, ARENA.goalTop); c.lineTo(gx, ARENA.floor); c.stroke();
      }
      for (let gy = ARENA.goalTop + 10; gy < ARENA.floor; gy += 12) {
        c.beginPath(); c.moveTo(x0, gy); c.lineTo(x1, gy); c.stroke();
      }
      c.globalAlpha = 1;
      // Glowing frame
      c.fillStyle = teamColor;
      c.fillRect(x0, ARENA.goalTop - 4, gw, 5);
      c.fillRect(x0 === 0 ? x1 - 4 : x0, ARENA.goalTop - 4, 4, 10);
    }
    drawGoalNet(0, ARENA.left, '#3b9cff', 'rgba(20, 50, 110, 0.72)');
    drawGoalNet(ARENA.right, W, '#ff8524', 'rgba(110, 45, 12, 0.72)');

    // 7. Arena Glass Wall & Curved Upper Corner Frame
    c.strokeStyle = 'rgba(140, 210, 255, 0.42)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(ARENA.left, ARENA.goalTop);
    c.lineTo(ARENA.left, ARENA.top + ARENA.cornerR);
    c.arcTo(ARENA.left, ARENA.top, ARENA.left + ARENA.cornerR, ARENA.top, ARENA.cornerR);
    c.lineTo(ARENA.right - ARENA.cornerR, ARENA.top);
    c.arcTo(ARENA.right, ARENA.top, ARENA.right, ARENA.top + ARENA.cornerR, ARENA.cornerR);
    c.lineTo(ARENA.right, ARENA.goalTop);
    c.stroke();

    // Crossbar glowing bumpers
    c.fillStyle = '#e0f2ff';
    c.fillRect(ARENA.left - 3, ARENA.goalTop - 4, 7, 8);
    c.fillRect(ARENA.right - 4, ARENA.goalTop - 4, 7, 8);

    return cv;
  }

  // ------------------------------------------------------------ Octane-style pixel car drawing
  function drawCar(c, car, t) {
    c.save();
    c.translate(Math.round(car.x), Math.round(car.y));
    c.rotate(car.angle);
    if (car.facing < 0) c.scale(-1, 1);

    const isRyan = car.id === 'ryan';
    const body = isRyan ? '#2979ff' : '#ff7b1c';
    const bodyDark = isRyan ? '#1547a3' : '#b84708';
    const bodyLight = isRyan ? '#76baff' : '#ffbd66';
    const stripe = isRyan ? '#eef6ff' : '#261a12';

    // Boost flame out the exhaust!
    if (car.boosting && car.boost > 0 && car.stunTimer <= 0) {
      const fl = 14 + Math.sin(t * 50) * 6;
      c.fillStyle = isRyan ? '#4cf0ff' : '#ffae22';
      c.beginPath();
      c.moveTo(-26, -3);
      c.lineTo(-26 - fl, 1);
      c.lineTo(-26, 5);
      c.closePath();
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(-26, -1);
      c.lineTo(-26 - fl * 0.55, 1);
      c.lineTo(-26, 3);
      c.closePath();
      c.fill();
    }

    // Flash white briefly when stunned
    const flash = car.stunTimer > 0 && Math.floor(t * 16) % 2 === 0;

    // Rear Octane Spoiler / Wing
    c.fillStyle = flash ? '#fff' : bodyDark;
    c.fillRect(-27, -14, 4, 10);
    c.fillStyle = flash ? '#fff' : body;
    c.fillRect(-30, -16, 10, 4);

    // Main lower chassis
    c.fillStyle = flash ? '#fff' : bodyDark;
    c.fillRect(-24, -4, 48, 12);
    c.fillStyle = flash ? '#fff' : body;
    c.fillRect(-23, -7, 45, 11);

    // Sloped Octane nose
    c.fillStyle = flash ? '#fff' : body;
    c.fillRect(14, -5, 12, 9);
    c.fillRect(22, -2, 5, 6);
    // Racing stripe along hood
    c.fillStyle = flash ? '#fff' : stripe;
    c.fillRect(8, -5, 14, 2);

    // Cabin / Roll cage
    c.fillStyle = flash ? '#fff' : body;
    c.fillRect(-13, -15, 22, 9);
    c.fillStyle = flash ? '#fff' : bodyLight;
    c.fillRect(-11, -15, 18, 2);

    // Cockpit window
    c.fillStyle = '#182436';
    c.fillRect(-9, -13, 16, 7);
    // Driver inside window!
    if (isRyan) {
      // Ryan's tiny dirty-blonde head + R1 hoodie collar
      c.fillStyle = G.CONFIG.ryan.colors.hood;
      c.fillRect(-4, -8, 6, 3);
      c.fillStyle = G.CONFIG.ryan.colors.skin;
      c.fillRect(-3, -12, 5, 4);
      c.fillStyle = G.CONFIG.ryan.colors.hair;
      c.fillRect(-4, -13, 7, 2);
      c.fillRect(-4, -12, 2, 3);
      c.fillStyle = '#222';
      c.fillRect(1, -11, 1, 1);
    } else {
      // Jacob "Sidepiece" head
      c.fillStyle = '#d35400';
      c.fillRect(-4, -8, 6, 3);
      c.fillStyle = G.CONFIG.people.jacob.skin;
      c.fillRect(-3, -12, 5, 4);
      c.fillStyle = G.CONFIG.people.jacob.hair;
      c.fillRect(-4, -13, 7, 2);
      c.fillStyle = '#222';
      c.fillRect(1, -11, 1, 1);
    }
    // Window glare
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.fillRect(3, -13, 3, 6);

    // Headlight & exhaust pipe
    c.fillStyle = '#fff9c4';
    c.fillRect(24, -1, 3, 3);
    c.fillStyle = '#556070';
    c.fillRect(-26, -1, 4, 4);

    // Chunky Octane Wheels (with spinning spokes)
    const wheelSpin = car.wheelAngle || 0;
    function drawWheel(wx, wy, r) {
      c.fillStyle = '#181a20';
      c.beginPath(); c.arc(wx, wy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#8b99ad';
      c.beginPath(); c.arc(wx, wy, r * 0.55, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#2a303b';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(wx + Math.cos(wheelSpin) * r * 0.5, wy + Math.sin(wheelSpin) * r * 0.5);
      c.lineTo(wx - Math.cos(wheelSpin) * r * 0.5, wy - Math.sin(wheelSpin) * r * 0.5);
      c.stroke();
    }
    drawWheel(-14, 9, 7.5);
    drawWheel(15, 9, 7);

    // Flip glow ring when power-flipping
    if (car.flipAnim > 0) {
      c.strokeStyle = isRyan ? '#80e5ff' : '#ffd566';
      c.lineWidth = 2;
      c.globalAlpha = 0.65;
      c.beginPath();
      c.arc(0, 0, 29, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
    }

    c.restore();

    // Stun stars above car when hit by Blue Shell / Banana
    if (car.stunTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + (i * Math.PI * 2) / 3;
        const sx = car.x + Math.cos(a) * 18;
        const sy = car.y - 26 + Math.sin(a) * 5;
        c.fillStyle = '#ffd23f';
        c.fillRect(Math.round(sx - 2), Math.round(sy - 2), 4, 4);
      }
    }
  }

  // ------------------------------------------------------------ Ball drawing
  function drawBall(c, ball) {
    c.save();
    c.translate(Math.round(ball.x), Math.round(ball.y));
    c.rotate(ball.rot);

    const r = ball.r;
    // Outer metallic RL ball
    const grad = c.createRadialGradient(-r * 0.3, -r * 0.3, 3, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#cfd8e3');
    grad.addColorStop(1, '#6f7e91');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();

    // Glowing team-reactive core bands
    const glowCol = ball.lastTouch === 'ryan' ? '#38a6ff' : ball.lastTouch === 'sidepiece' ? '#ff8b2b' : '#ffe066';
    c.strokeStyle = glowCol;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    c.stroke();

    // Panel lines
    c.strokeStyle = '#384454';
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      c.beginPath();
      c.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
      c.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      c.stroke();
    }
    // Center pentagon
    c.fillStyle = glowCol;
    c.beginPath();
    c.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    c.fill();

    // Rim outline
    c.strokeStyle = '#1f2836';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();

    c.restore();
  }

  // ------------------------------------------------------------ Mario Kart Item Box & Projectiles
  function drawItemBox(c, x, y, t) {
    c.save();
    c.translate(Math.round(x), Math.round(y + Math.sin(t * 4) * 4));
    c.rotate(Math.sin(t * 2.5) * 0.14);
    const hue = Math.floor((t * 140) % 360);
    c.fillStyle = `hsla(${hue}, 85%, 60%, 0.78)`;
    c.fillRect(-14, -14, 28, 28);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.strokeRect(-14, -14, 28, 28);
    G.text('?', 0, -7, { size: 14, align: 'center', color: '#fff', ctx: c });
    c.restore();
  }

  function drawBlueShell(c, x, y, t, scale = 1) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(scale, scale);
    // Flapping white wings
    const wingY = Math.sin(t * 24) * 3;
    c.fillStyle = '#ffffff';
    c.fillRect(-15, -6 + wingY, 7, 5);
    c.fillRect(8, -6 + wingY, 7, 5);
    // Blue shell dome
    c.fillStyle = '#1464f6';
    c.beginPath(); c.arc(0, 1, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6ec2ff';
    c.beginPath(); c.arc(-2, -2, 4, 0, Math.PI * 2); c.fill();
    // White spikes
    c.fillStyle = '#ffffff';
    c.fillRect(-2, -11, 4, 4);
    c.fillRect(-9, -4, 3, 3);
    c.fillRect(6, -4, 3, 3);
    // Rim
    c.fillStyle = '#eef6ff';
    c.fillRect(-8, 6, 16, 3);
    c.restore();
  }

  function drawBanana(c, x, y, scale = 1) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(scale, scale);
    c.fillStyle = '#ffe033';
    c.fillRect(-8, 2, 16, 5);
    c.fillRect(-5, -4, 10, 7);
    c.fillRect(-2, -9, 4, 6);
    c.fillStyle = '#8a5a18';
    c.fillRect(-2, -11, 4, 3);
    // Cute eyes
    c.fillStyle = '#1b1b24';
    c.fillRect(-3, -2, 2, 2);
    c.fillRect(2, -2, 2, 2);
    c.restore();
  }

  // ------------------------------------------------------------ Scene factory
  function createShowdownScene() {
    let bgCanvas = null;
    const parts = new G.Particles();

    // Ambient snowflakes
    const snow = [];
    for (let i = 0; i < 42; i++) {
      snow.push({ x: G.rand(0, W), y: G.rand(0, ARENA.floor), sp: G.rand(18, 48), sz: G.rand(1.5, 3), ph: G.rand(0, 6.28) });
    }

    // State
    let diff = G.diff();
    let goalTarget = diff.rlGoals || 3;
    let timeLeft = diff.rlTime || 180;
    let overtime = false;
    let ryanScore = 0;
    let aiScore = 0;
    let t = 0;
    let phase = 'countdown'; // 'countdown' | 'play' | 'goal' | 'victory' | 'steel_dead'
    let phaseTimer = 2.1;
    let lastCountdownNum = 4;
    let lastScorer = null;
    let completed = false;
    let firstKickoff = true;
    let goalsScoredByRyan = 0;

    // Speech bubble above Sidepiece
    let aiSpeech = { text: '', timer: 0 };
    let banterTimer = 16;
    function sayAI(text, dur = 3.2) {
      aiSpeech.text = text;
      aiSpeech.timer = dur;
    }

    // Shockwave rings
    let rings = [];
    function addRing(x, y, color, maxR = 140) {
      rings.push({ x, y, r: 8, maxR, color, life: 0.45, max: 0.45 });
    }

    // Cars
    function makeCar(id, x, facing) {
      return {
        id, x, y: ARENA.floor - 16, vx: 0, vy: 0,
        angle: 0, facing,
        onGround: true, onSurface: 'floor', // 'floor' | 'left' | 'right' | 'ceiling' | 'air'
        canFlip: false, flipTimer: 0, flipAnim: 0, flipDir: 1,
        boost: 33, boosting: false, boostSfxCd: 0,
        item: null, // 'shell' | 'banana' | null
        stunTimer: 0,
        wheelAngle: 0
      };
    }
    let ryan = makeCar('ryan', 220, 1);
    let ai = makeCar('sidepiece', 740, -1);

    // Ball
    let ball = { x: ARENA.midX, y: ARENA.floor - 24, vx: 0, vy: 0, r: 24, rot: 0, lastTouch: null, visible: true };

    // Boost pads
    const pads = [
      { x: 126, big: true, cd: 0 },
      { x: 260, big: false, cd: 0 },
      { x: 392, big: false, cd: 0 },
      { x: 568, big: false, cd: 0 },
      { x: 700, big: false, cd: 0 },
      { x: 834, big: true, cd: 0 }
    ];

    // Mario Kart item box & active hazards
    let itemBox = { active: false, x: ARENA.midX, y: ARENA.floor - 30, timer: diff.kidMode ? 4 : 11, firstPickup: true };
    let shells = [];  // { x, y, vx, vy, owner, target, life }
    let bananas = []; // { x, y, owner, grace }

    // Floating aerial rolls + Golden Roll
    const rolls = [
      { x: 265, y: 248, got: false },
      { x: 480, y: 192, got: false },
      { x: 695, y: 248, got: false },
      { x: 355, y: 312, got: false },
      { x: 605, y: 312, got: false }
    ];
    let goldenRoll = { active: false, spawned: false, got: false, x: ARENA.midX, y: 118, timer: 0 };

    // Victory Card Piece
    let cardPiece = { active: false, x: ARENA.midX, y: 80, targetY: ARENA.floor - 34, landedTimer: 0 };

    // AI brain state
    const aiBrain = {
      thinkCd: 0,
      moveX: 0,
      wantJump: false,
      wantBoost: false,
      wantItem: false,
      targetX: ARENA.midX,
      targetY: ARENA.floor - 24
    };

    // ------------------------------------------------------------ Reset kickoff
    function resetKickoff(keepClock = true) {
      ryan = makeCar('ryan', 220, 1);
      ai = makeCar('sidepiece', 740, -1);
      ball = { x: ARENA.midX, y: ARENA.floor - 24, vx: 0, vy: 0, r: 24, rot: 0, lastTouch: null, visible: true };
      shells = [];
      bananas = [];
      for (const p of pads) p.cd = 0;
      phase = 'countdown';
      phaseTimer = 2.1;
      lastCountdownNum = 4;
      if (!keepClock) {
        timeLeft = diff.rlTime || 180;
        overtime = false;
      }
      if (firstKickoff) {
        sayAI(diff.kidMode ? 'Have fun! Kick the ball into my goal!' : 'Ready to lose, Ryan?', 3.4);
        firstKickoff = false;
      } else if (overtime) {
        sayAI('OVERTIME! Next goal wins!', 3.2);
      } else if (Math.random() < 0.45) {
        sayAI(diff.kidMode ? 'You are doing awesome!' : "Bet you can't score without eating a roll first.", 3.2);
      }
    }

    // ------------------------------------------------------------ Car physics update
    function updateCar(car, ctrl, dt) {
      // Stun spinout (Blue Shell / Banana)
      if (car.stunTimer > 0) {
        car.stunTimer -= dt;
        car.boosting = false;
        car.angle += 15 * dt;
        car.vy += 680 * dt;
        car.vx *= Math.pow(0.25, dt);
        car.x += car.vx * dt;
        car.y += car.vy * dt;
        constrainCar(car);
        return;
      }

      const maxDrive = car.id === 'ryan' ? 395 : (395 * G.lerp(0.62, 1.0, diff.rlAI));
      const accel = 1550;
      const brake = 2500;
      const gravity = 680;
      const boostAccel = 1020;
      const maxBoostSpeed = car.id === 'ryan' ? 590 : (590 * G.lerp(0.75, 1.0, diff.rlAI));

      // Flip animation countdown
      if (car.flipAnim > 0) {
        car.flipAnim -= dt;
        car.angle += car.flipDir * (Math.PI * 2 / 0.30) * dt;
        if (car.flipAnim <= 0) {
          car.flipAnim = 0;
          car.angle = 0;
        }
      }

      // Ground / Wall / Ceiling vs Air movement
      if (car.onGround) {
        car.canFlip = true;
        car.flipTimer = 1.45;
        if (car.onSurface === 'floor') {
          // Level car smoothly
          car.angle = G.approach(car.angle, 0, 12 * dt);
          if (ctrl.axisX !== 0) {
            car.facing = ctrl.axisX > 0 ? 1 : -1;
            const sameDir = Math.sign(car.vx) === ctrl.axisX || Math.abs(car.vx) < 10;
            car.vx += ctrl.axisX * (sameDir ? accel : brake) * dt;
            if (!ctrl.boost && Math.abs(car.vx) > maxDrive) {
              car.vx = G.approach(car.vx, ctrl.axisX * maxDrive, 900 * dt);
            }
          } else {
            car.vx = G.approach(car.vx, 0, 1200 * dt);
          }
          car.wheelAngle += (car.vx * dt) / 7;
        } else if (car.onSurface === 'left' || car.onSurface === 'right') {
          // Driving on vertical walls above goal
          const wallSign = car.onSurface === 'left' ? 1 : -1;
          car.angle = wallSign * -Math.PI / 2 * car.facing;
          // Push up/down using up/down or boost
          const vInput = ctrl.axisY !== 0 ? ctrl.axisY : (ctrl.axisX * -wallSign);
          if (vInput !== 0) {
            car.vy += vInput * 1100 * dt;
            car.vy = G.clamp(car.vy, -380, 380);
          } else {
            car.vy += gravity * 0.45 * dt;
          }
          car.vx = 0;
          // Detach if drops below goal crossbar or too slow without boost
          if (car.y > ARENA.goalTop - 16) {
            car.onGround = false;
            car.onSurface = 'air';
          }
        } else if (car.onSurface === 'ceiling') {
          car.angle = Math.PI;
          if (ctrl.axisX !== 0) {
            car.facing = ctrl.axisX > 0 ? 1 : -1;
            car.vx += ctrl.axisX * 1200 * dt;
            car.vx = G.clamp(car.vx, -maxDrive, maxDrive);
          } else {
            car.vx = G.approach(car.vx, 0, 900 * dt);
          }
          car.vy = 0;
          // Fall off ceiling if slow and not boosting
          if (Math.abs(car.vx) < 130 && !ctrl.boost) {
            car.onGround = false;
            car.onSurface = 'air';
            car.vy = 60;
          }
        }

        // Jump off surface
        if (ctrl.jumpPressed) {
          if (car.onSurface === 'floor') {
            car.vy = -425;
          } else if (car.onSurface === 'left') {
            car.vx = 320; car.vy = Math.min(car.vy, -140);
          } else if (car.onSurface === 'right') {
            car.vx = -320; car.vy = Math.min(car.vy, -140);
          } else if (car.onSurface === 'ceiling') {
            car.vy = 260; car.angle = 0;
          }
          car.onGround = false;
          car.onSurface = 'air';
          car.canFlip = true;
          car.flipTimer = 1.45;
          G.sfx('jump');
          parts.emit(car.x, car.y + 12, { count: 6, color: '#cfe8ff', speed: 80, life: 0.25, size: 3 });
        }
      } else {
        // IN AIR
        car.vy += gravity * dt;
        if (car.flipTimer > 0) car.flipTimer -= dt;

        // Air pitch rotation + subtle horizontal air drift
        if (car.flipAnim <= 0) {
          if (ctrl.axisX !== 0) {
            car.angle += ctrl.axisX * 4.9 * dt;
            car.vx += ctrl.axisX * 175 * dt;
          }
          // Wrap angle to [-PI, PI]
          while (car.angle > Math.PI) car.angle -= Math.PI * 2;
          while (car.angle < -Math.PI) car.angle += Math.PI * 2;
        }

        // Double jump / Directional Flip!
        if (ctrl.jumpPressed && car.canFlip && car.flipTimer > 0) {
          car.canFlip = false;
          if (ctrl.axisX !== 0 || ctrl.axisY < 0) {
            // Directional Power Flip
            const dx = ctrl.axisX;
            const dy = ctrl.axisY;
            car.vx += dx * 275;
            car.vy = Math.min(car.vy * 0.35, -110) + dy * 120;
            car.flipAnim = 0.30;
            car.flipDir = dx !== 0 ? Math.sign(dx) : car.facing;
            if (dx !== 0) car.facing = dx > 0 ? 1 : -1;
            G.sfx('doublejump');
            parts.emit(car.x, car.y, {
              count: 10,
              color: car.id === 'ryan' ? ['#4cf0ff', '#ffffff'] : ['#ffae22', '#ffffff'],
              speed: 140, life: 0.32, size: 4
            });
          } else {
            // Neutral Double Jump (extra height for aerials)
            car.vy = Math.min(car.vy - 250, -350);
            G.sfx('doublejump');
            parts.emit(car.x, car.y + 12, { count: 8, color: '#ffffff', speed: 100, life: 0.25, size: 3 });
          }
        }
      }

      // BOOST (works on ground AND in air in nose direction!)
      car.boosting = !!(ctrl.boost && car.boost > 0.5);
      if (car.boosting) {
        car.boost = Math.max(0, car.boost - 33 * dt);
        const nx = Math.cos(car.angle) * car.facing;
        const ny = Math.sin(car.angle) * car.facing;
        car.vx += nx * boostAccel * dt;
        car.vy += ny * boostAccel * dt;
        const spd = Math.hypot(car.vx, car.vy);
        if (spd > maxBoostSpeed) {
          car.vx = (car.vx / spd) * maxBoostSpeed;
          car.vy = (car.vy / spd) * maxBoostSpeed;
        }
        if (car.boostSfxCd <= 0) {
          if (car.id === 'ryan') G.sfx('boost');
          car.boostSfxCd = 0.24;
        }
        // Exhaust particles
        if (Math.random() < 0.85) {
          parts.emit(car.x - nx * 24, car.y - ny * 24, {
            count: 2,
            color: car.id === 'ryan' ? ['#38c4ff', '#ffffff', '#2979ff'] : ['#ff9d2e', '#fff3a6', '#ff5722'],
            angle: Math.atan2(-ny, -nx),
            spread: 0.45,
            speed: 140,
            life: 0.24,
            size: 4
          });
        }
      }
      if (car.boostSfxCd > 0) car.boostSfxCd -= dt;

      // Integrate position
      car.x += car.vx * dt;
      car.y += car.vy * dt;

      constrainCar(car);

      // Fire item (Blue Shell / Banana)
      if (ctrl.actionPressed && car.item) {
        fireItem(car);
      }
    }

    function constrainCar(car) {
      const halfW = 24, halfH = 16;
      // Floor
      if (car.y >= ARENA.floor - halfH) {
        if (!car.onGround && car.vy > 180) G.sfx('land');
        car.y = ARENA.floor - halfH;
        car.vy = 0;
        car.onGround = true;
        car.onSurface = 'floor';
        car.angle = 0;
      }

      // Ceiling
      if (car.y <= ARENA.top + halfH) {
        car.y = ARENA.top + halfH;
        if (Math.abs(car.vx) > 150 && car.stunTimer <= 0) {
          car.onGround = true;
          car.onSurface = 'ceiling';
          car.vy = 0;
        } else if (car.vy < 0) {
          car.vy *= -0.35;
        }
      }

      // Curved upper corners (left & right)
      const cr = ARENA.cornerR;
      const tlx = ARENA.left + cr, tly = ARENA.top + cr;
      if (car.x < tlx && car.y < tly) {
        const dx = car.x - tlx, dy = car.y - tly;
        const d = Math.hypot(dx, dy);
        const maxD = cr - halfH;
        if (d > maxD && d > 0.01) {
          const nx = dx / d, ny = dy / d;
          car.x = tlx + nx * maxD;
          car.y = tly + ny * maxD;
          const vn = car.vx * nx + car.vy * ny;
          if (vn > 0) { car.vx -= 1.2 * vn * nx; car.vy -= 1.2 * vn * ny; }
        }
      }
      const trx = ARENA.right - cr, try_ = ARENA.top + cr;
      if (car.x > trx && car.y < try_) {
        const dx = car.x - trx, dy = car.y - try_;
        const d = Math.hypot(dx, dy);
        const maxD = cr - halfH;
        if (d > maxD && d > 0.01) {
          const nx = dx / d, ny = dy / d;
          car.x = trx + nx * maxD;
          car.y = try_ + ny * maxD;
          const vn = car.vx * nx + car.vy * ny;
          if (vn > 0) { car.vx -= 1.2 * vn * nx; car.vy -= 1.2 * vn * ny; }
        }
      }

      // Left wall (above goal mouth: solid wall; inside goal mouth: allow car partway in)
      if (car.y < ARENA.goalTop + 4) {
        if (car.x < ARENA.left + halfW) {
          car.x = ARENA.left + halfW;
          if (car.vy < -120 && car.stunTimer <= 0) {
            car.onGround = true; car.onSurface = 'left'; car.vx = 0;
          } else if (car.vx < 0) {
            car.vx *= -0.35;
          }
        }
      } else {
        if (car.x < 18) { car.x = 18; if (car.vx < 0) car.vx = 0; }
      }

      // Right wall
      if (car.y < ARENA.goalTop + 4) {
        if (car.x > ARENA.right - halfW) {
          car.x = ARENA.right - halfW;
          if (car.vy < -120 && car.stunTimer <= 0) {
            car.onGround = true; car.onSurface = 'right'; car.vx = 0;
          } else if (car.vx > 0) {
            car.vx *= -0.35;
          }
        }
      } else {
        if (car.x > W - 18) { car.x = W - 18; if (car.vx > 0) car.vx = 0; }
      }
    }

    // ------------------------------------------------------------ Items (Mario Kart nod)
    function fireItem(car) {
      const item = car.item;
      car.item = null;
      const opp = car.id === 'ryan' ? ai : ryan;
      if (item === 'shell') {
        G.sfx('shell');
        shells.push({
          x: car.x + car.facing * 26,
          y: car.y - 10,
          vx: car.facing * 240,
          vy: -220,
          owner: car.id,
          target: opp,
          life: 6.0
        });
      } else if (item === 'banana') {
        G.sfx('bounce');
        bananas.push({
          x: car.x - car.facing * 28,
          y: ARENA.floor - 9,
          owner: car.id,
          grace: 0.45
        });
      }
    }

    // ------------------------------------------------------------ Ball & Collisions
    function updateBall(dt) {
      if (!ball.visible) return;
      ball.vy += 490 * dt;
      ball.vx *= Math.pow(0.86, dt); // mild air drag
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.rot += (ball.vx * dt) / ball.r;

      const r = ball.r;
      // Floor bounce
      if (ball.y > ARENA.floor - r) {
        ball.y = ARENA.floor - r;
        if (Math.abs(ball.vy) > 55) {
          ball.vy = -ball.vy * 0.77;
          if (Math.abs(ball.vy) > 130) G.sfx('bounce');
        } else {
          ball.vy = 0;
        }
        ball.vx *= Math.pow(0.82, dt);
      }
      // Ceiling bounce
      if (ball.y < ARENA.top + r) {
        ball.y = ARENA.top + r;
        ball.vy = Math.abs(ball.vy) * 0.78;
        G.sfx('bounce');
      }

      // Curved upper corners (smoothly roll ball around top corners!)
      const cr = ARENA.cornerR;
      const corners = [
        { cx: ARENA.left + cr, cy: ARENA.top + cr, check: () => ball.x < ARENA.left + cr && ball.y < ARENA.top + cr },
        { cx: ARENA.right - cr, cy: ARENA.top + cr, check: () => ball.x > ARENA.right - cr && ball.y < ARENA.top + cr }
      ];
      for (const co of corners) {
        if (co.check()) {
          const dx = ball.x - co.cx, dy = ball.y - co.cy;
          const d = Math.hypot(dx, dy);
          const maxD = cr - r;
          if (d > maxD && d > 0.01) {
            const nx = dx / d, ny = dy / d;
            ball.x = co.cx + nx * maxD;
            ball.y = co.cy + ny * maxD;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn > 0) {
              ball.vx -= 1.75 * vn * nx;
              ball.vy -= 1.75 * vn * ny;
            }
          }
        }
      }

      // Crossbar circle bumpers (realistic ping!)
      const posts = [
        { px: ARENA.left, py: ARENA.goalTop },
        { px: ARENA.right, py: ARENA.goalTop }
      ];
      for (const post of posts) {
        const dx = ball.x - post.px, dy = ball.y - post.py;
        const d = Math.hypot(dx, dy);
        const minD = r + 6;
        if (d < minD && d > 0.01) {
          const nx = dx / d, ny = dy / d;
          ball.x = post.px + nx * minD;
          ball.y = post.py + ny * minD;
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) {
            ball.vx -= 1.85 * vn * nx;
            ball.vy -= 1.85 * vn * ny;
            G.sfx('crossbar');
            G.shake(3, 0.12);
            parts.emit(post.px, post.py, { count: 8, color: '#ffe066', speed: 150, life: 0.3, size: 3 });
          }
        }
      }

      // Left wall above goal
      if (ball.y < ARENA.goalTop && ball.x < ARENA.left + r) {
        ball.x = ARENA.left + r;
        ball.vx = Math.abs(ball.vx) * 0.80;
        if (Math.abs(ball.vx) > 90) G.sfx('bounce');
      }
      // Right wall above goal
      if (ball.y < ARENA.goalTop && ball.x > ARENA.right - r) {
        ball.x = ARENA.right - r;
        ball.vx = -Math.abs(ball.vx) * 0.80;
        if (Math.abs(ball.vx) > 90) G.sfx('bounce');
      }

      // Goal check!
      if (phase === 'play') {
        if (ball.x > ARENA.right + r * 0.35 && ball.y > ARENA.goalTop) {
          scoreGoal('ryan');
          return;
        }
        if (ball.x < ARENA.left - r * 0.35 && ball.y > ARENA.goalTop) {
          if (diff.kidMode) {
            // Kid-mode safety shield: Sidepiece NEVER scores on her!
            ball.x = ARENA.left + r + 4;
            ball.vx = Math.max(220, Math.abs(ball.vx) * 0.9);
            ball.vy = -120;
            G.sfx('bounce');
            parts.emit(ARENA.left + 8, ball.y, { count: 10, color: ['#ff8ad8', '#5cc8ff', '#ffffff'], speed: 140, life: 0.35, size: 4 });
          } else {
            scoreGoal('sidepiece');
            return;
          }
        }
      }

      // Car vs Ball collisions
      collideCarBall(ryan);
      collideCarBall(ai);

      // Car vs Car bump
      const cdx = ai.x - ryan.x, cdy = ai.y - ryan.y;
      const cd = Math.hypot(cdx, cdy);
      if (cd < 42 && cd > 0.1) {
        const nx = cdx / cd, ny = cdy / cd;
        const overlap = (42 - cd) * 0.5;
        ryan.x -= nx * overlap; ryan.y -= ny * overlap;
        ai.x += nx * overlap; ai.y += ny * overlap;
        const rvx = ai.vx - ryan.vx, rvy = ai.vy - ryan.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          const imp = -vn * 0.75;
          ryan.vx -= nx * imp; ryan.vy -= ny * imp;
          ai.vx += nx * imp; ai.vy += ny * imp;
          if (Math.abs(vn) > 180) {
            G.sfx('hit');
            parts.emit((ryan.x + ai.x) / 2, (ryan.y + ai.y) / 2, { count: 8, color: '#fff', speed: 140, life: 0.25, size: 3 });
          }
        }
      }
    }

    function collideCarBall(car) {
      // 3-circle capsule along car's local X axis for super crisp, predictable shots
      const ca = Math.cos(car.angle) * car.facing;
      const sa = Math.sin(car.angle) * car.facing;
      const offsets = [-14, 0, 15];
      let hit = false, bestNx = 0, bestNy = 0, bestPen = 0, hitX = ball.x, hitY = ball.y;

      for (const off of offsets) {
        const cx = car.x + ca * off;
        const cy = car.y + sa * off;
        const dx = ball.x - cx, dy = ball.y - cy;
        const d = Math.hypot(dx, dy);
        const minD = ball.r + 16;
        if (d < minD && d > 0.01) {
          const pen = minD - d;
          if (pen > bestPen) {
            bestPen = pen;
            bestNx = dx / d;
            bestNy = dy / d;
            hitX = cx + bestNx * 16;
            hitY = cy + bestNy * 16;
            hit = true;
          }
        }
      }

      if (!hit) return;

      // Separate ball cleanly
      ball.x += bestNx * (bestPen + 1);
      ball.y += bestNy * (bestPen + 1);

      // Compute responsive RL shot impulse
      const isFlip = car.flipAnim > 0;
      const relVx = ball.vx - car.vx;
      const relVy = ball.vy - car.vy;
      const relNormal = relVx * bestNx + relVy * bestNy;

      // Slight upward lift on ground hits so the ball pops nicely for shots!
      let popNy = bestNy;
      if (car.onGround && Math.abs(bestNx) > 0.45 && popNy > -0.25) {
        popNy = -0.32;
        const len = Math.hypot(bestNx, popNy);
        bestNx /= len;
        popNy /= len;
      }

      const basePower = isFlip ? 330 : 185;
      const carTransfer = isFlip ? 1.38 : 1.15;

      if (relNormal < 0) {
        ball.vx = car.vx * carTransfer + bestNx * (basePower + Math.abs(relNormal) * 0.52);
        ball.vy = car.vy * carTransfer + popNy * (basePower + Math.abs(relNormal) * 0.52);
      } else {
        ball.vx += bestNx * (isFlip ? 280 : 110);
        ball.vy += popNy * (isFlip ? 280 : 110);
      }

      // Kid-Mode helpful aim assist: gently push the ball toward the orange goal on the right!
      if (diff.kidMode && car.id === 'ryan') {
        const gx = ARENA.right + 20, gy = ARENA.goalTop + 72;
        const gdx = gx - ball.x, gdy = gy - ball.y;
        const gd = Math.max(1, Math.hypot(gdx, gdy));
        ball.vx = Math.max(ball.vx, 220) + (gdx / gd) * 140;
        ball.vy += (gdy / gd) * 70;
      }

      // Clamp max ball speed for playability
      const bspd = Math.hypot(ball.vx, ball.vy);
      if (bspd > 760) {
        ball.vx = (ball.vx / bspd) * 760;
        ball.vy = (ball.vy / bspd) * 760;
      }

      ball.lastTouch = car.id;

      // Feedback!
      if (isFlip || bspd > 420) {
        G.sfx('hit');
        G.shake(isFlip ? 5 : 2.5, 0.14);
        parts.emit(hitX, hitY, {
          count: isFlip ? 16 : 9,
          color: car.id === 'ryan' ? ['#5cc8ff', '#ffffff'] : ['#ff9d2e', '#ffffff'],
          speed: isFlip ? 220 : 150, life: 0.35, size: isFlip ? 4 : 3
        });
      } else {
        G.sfx('bounce');
        parts.emit(hitX, hitY, { count: 5, color: '#ffffff', speed: 95, life: 0.22, size: 2.5 });
      }
    }

    // ------------------------------------------------------------ Goal Scored!
    function scoreGoal(who) {
      if (phase !== 'play') return;
      lastScorer = who;
      ball.visible = false;

      // Explosion at goal mouth
      const gx = who === 'ryan' ? ARENA.right : ARENA.left;
      const gy = ball.y;
      const col = who === 'ryan' ? ['#2979ff', '#76d8ff', '#ffffff'] : ['#ff7b1c', '#ffd23f', '#ffffff'];
      parts.emit(gx, gy, { count: 55, color: col, speed: 340, life: 0.9, size: 6, gravity: 240 });
      addRing(gx, gy, who === 'ryan' ? '#5cc8ff' : '#ff9d2e', 240);
      G.sfx('goal');
      G.sfx('explode');
      G.shake(9, 0.4);

      // Push cars away from goal explosion (classic RL!)
      for (const car of [ryan, ai]) {
        const dx = car.x - gx, dy = car.y - gy - 40;
        const d = Math.max(40, Math.hypot(dx, dy));
        car.vx += (dx / d) * 440;
        car.vy += (dy / d) * 320 - 160;
        car.onGround = false;
        car.onSurface = 'air';
      }

      if (who === 'ryan') {
        ryanScore++;
        goalsScoredByRyan++;
        const lines = diff.kidMode
          ? ['YAY! Amazing goal!!', 'Whoa, you beat me! Great job!']
          : ['Okay okay, lucky.', 'My controller lagged!', 'No way that went in...'];
        sayAI(lines[(ryanScore - 1) % lines.length], 3.0);

        // Spawn Golden Roll cue after Ryan's first goal (if not yet spawned)
        if (goalsScoredByRyan === 1 && !goldenRoll.spawned) {
          goldenRoll.spawned = true;
          goldenRoll.active = true;
          goldenRoll.timer = 20;
        }

        // Check win!
        if (overtime || ryanScore >= goalTarget) {
          triggerVictory();
          return;
        }
      } else {
        aiScore++;
        const lines = diff.kidMode
          ? ['Oops, my bad! You got the next one!', 'Good try! Go get it!']
          : ['What a save! What a save!', 'Calculated.', 'Too easy, bro!'];
        sayAI(lines[(aiScore - 1) % lines.length], 3.0);

        // Check Sidepiece win!
        if (overtime || aiScore >= goalTarget) {
          phase = 'goal';
          phaseTimer = 1.9;
          return;
        }
      }

      phase = 'goal';
      phaseTimer = 2.0;
    }

    function triggerVictory() {
      phase = 'victory';
      phaseTimer = 0;
      ball.visible = false;
      G.sfx('horn');
      G.toast('TOUCHDOWN! RYAN WINS!', 3.2, '#ffd23f');
      // Confetti burst!
      for (let i = 0; i < 4; i++) {
        parts.emit(160 + i * 210, 120, {
          count: 26,
          color: ['#ffd23f', '#2979ff', '#ff595e', '#6fd36f', '#ffffff'],
          speed: 220, life: 2.2, size: 5, gravity: 140
        });
      }
      // Drop final card piece onto midfield
      cardPiece.active = true;
      cardPiece.x = ARENA.midX;
      cardPiece.y = 85;
      cardPiece.landedTimer = 0;
      // On Easy (1 goal wins), also ensure Golden Roll is up if they want a victory aerial!
      if (!goldenRoll.spawned) {
        goldenRoll.spawned = true;
        goldenRoll.active = true;
        goldenRoll.timer = 15;
      }
    }

    // ------------------------------------------------------------ Sidepiece AI
    function computeAI(dt) {
      const skill = diff.rlAI; // 0.3 Easy, 0.6 Normal, 0.85 Hard, 1.0 Steel
      const ctrl = { axisX: 0, axisY: 0, jumpPressed: false, boost: false, actionPressed: false };
      if (ai.stunTimer > 0) return ctrl;

      // Kid-Mode: Sidepiece mostly sits back and cheers ("You got this!!"), never scores on her!
      if (diff.kidMode) {
        const restX = ARENA.right - 95;
        if (Math.abs(ai.x - restX) > 28) {
          ctrl.axisX = Math.sign(restX - ai.x);
        }
        ai.facing = -1;
        aiBrain.thinkCd -= dt;
        if (aiBrain.thinkCd <= 0) {
          aiBrain.thinkCd = 2.4;
          if (ai.onGround && Math.random() < 0.45) ctrl.jumpPressed = true; // cheerful little hop!
        }
        return ctrl;
      }

      aiBrain.thinkCd -= dt;
      if (aiBrain.thinkCd <= 0) {
        // Reaction cadence: slow on Easy, razor-sharp on Steel
        aiBrain.thinkCd = G.lerp(0.36, 0.05, skill);

        // Predict ball slightly ahead
        const lookAhead = G.lerp(0.05, 0.38, skill);
        const predX = G.clamp(ball.x + ball.vx * lookAhead, ARENA.left + 20, ARENA.right - 20);
        const predY = G.clamp(ball.y + ball.vy * lookAhead, ARENA.top + 20, ARENA.floor - 24);

        // Should AI grab the item box? (Normal+ only)
        const wantItemBox = skill >= 0.55 && itemBox.active && !ai.item &&
          Math.abs(ai.x - itemBox.x) < 160 && ball.x < ARENA.right - 220;

        if (wantItemBox) {
          aiBrain.targetX = itemBox.x;
          aiBrain.targetY = itemBox.y;
        } else {
          // Positioning: Sidepiece defends RIGHT goal and attacks LEFT goal
          // To shoot left, Sidepiece wants to be to the RIGHT of the ball!
          const offsetRight = G.lerp(10, 42, skill);
          if (ai.x < predX - 18 && skill >= 0.45) {
            // Wrong side of the ball! Retreat right so we don't own-goal
            aiBrain.targetX = Math.min(ARENA.right - 36, predX + 95);
            aiBrain.targetY = ARENA.floor - 16;
          } else if (ball.x > 560 && ball.vx > 80 && skill >= 0.5) {
            // Defend right goal urgently
            aiBrain.targetX = Math.min(ARENA.right - 28, predX + 24);
            aiBrain.targetY = predY;
          } else {
            aiBrain.targetX = predX + offsetRight;
            aiBrain.targetY = predY;
          }
        }

        // Easy / Super Easy AI occasionally hesitates or drifts
        const hesitateChance = skill <= 0.2 ? 0.48 : (skill <= 0.35 ? 0.28 : 0);
        if (hesitateChance > 0 && Math.random() < hesitateChance) {
          aiBrain.moveX = 0;
        } else {
          const dx = aiBrain.targetX - ai.x;
          aiBrain.moveX = Math.abs(dx) < 14 ? 0 : Math.sign(dx);
        }

        // Jump / Flip / Aerial decisions
        const distBall = G.dist(ai.x, ai.y, ball.x, ball.y);
        aiBrain.wantJump = false;
        aiBrain.wantBoost = false;

        if (ai.onGround) {
          // Jump to strike ball or block high shot
          if (distBall < 120 && ball.y < ARENA.floor - 55 && Math.random() < G.lerp(0.18, 0.88, skill)) {
            aiBrain.wantJump = true;
          }
          // Jump over ball if stuck on wrong side
          if (ai.x < ball.x - 10 && distBall < 75 && skill >= 0.55) {
            aiBrain.wantJump = true;
          }
        } else {
          // Flip into the ball when close in midair!
          if (ai.canFlip && distBall < 82 && ai.x > ball.x - 12 && Math.random() < G.lerp(0.08, 0.78, skill)) {
            aiBrain.wantJump = true;
          }
        }

        // Boost usage
        if (ai.boost > 12) {
          const chasing = Math.abs(aiBrain.targetX - ai.x) > 150 && Math.sign(aiBrain.targetX - ai.x) === ai.facing;
          const aerial = !ai.onGround && ball.y < ai.y - 25 && distBall < 220 && skill >= 0.75;
          if ((chasing && Math.random() < skill * 0.75) || aerial) {
            aiBrain.wantBoost = true;
          }
        }

        // Fire item when held
        aiBrain.wantItem = !!(ai.item && Math.random() < 0.35);
      }

      ctrl.axisX = aiBrain.moveX;
      ctrl.boost = aiBrain.wantBoost;
      if (aiBrain.wantJump) {
        ctrl.jumpPressed = true;
        aiBrain.wantJump = false;
      }
      if (aiBrain.wantItem) {
        ctrl.actionPressed = true;
        aiBrain.wantItem = false;
      }
      return ctrl;
    }

    // ------------------------------------------------------------ Update loop
    function update(dt) {
      t += dt;
      if (aiSpeech.timer > 0) aiSpeech.timer -= dt;

      // Snowflakes
      for (const s of snow) {
        s.y += s.sp * dt;
        s.x += Math.sin(t * 1.4 + s.ph) * 14 * dt;
        if (s.y > ARENA.floor) { s.y = 0; s.x = G.rand(0, W); }
      }

      // Shockwaves & particles
      for (const r of rings) { r.life -= dt; r.r = G.lerp(r.maxR, 8, Math.max(0, r.life / r.max)); }
      rings = rings.filter((r) => r.life > 0);
      parts.update(dt);

      if (phase === 'steel_dead') return;

      // Countdown phase
      if (phase === 'countdown') {
        phaseTimer -= dt;
        const num = Math.ceil(phaseTimer / 0.65);
        if (num !== lastCountdownNum && num > 0 && num <= 3) {
          lastCountdownNum = num;
          G.sfx('select');
        }
        if (phaseTimer <= 0) {
          phase = 'play';
          G.sfx('whistle');
        }
        return;
      }

      // Goal slow-mo celebration phase
      if (phase === 'goal') {
        const slowDt = dt * 0.28;
        updateCar(ryan, { axisX: 0, axisY: 0, jumpPressed: false, boost: false, actionPressed: false }, slowDt);
        updateCar(ai, { axisX: 0, axisY: 0, jumpPressed: false, boost: false, actionPressed: false }, slowDt);
        phaseTimer -= dt;
        if (phaseTimer <= 0) {
          // Did Sidepiece win the match?
          if (lastScorer === 'sidepiece' && (overtime || aiScore >= goalTarget)) {
            const steelReset = G.die();
            if (steelReset) {
              phase = 'steel_dead';
              return;
            }
            // Forgiving rematch!
            G.toast('REMATCH! You got this, Ryan!', 2.6, '#6fd36f');
            ryanScore = 0;
            aiScore = 0;
            resetKickoff(false);
          } else {
            resetKickoff(true);
          }
        }
        return;
      }

      // Victory phase: Ryan can drive around, grab Golden Roll or touch descending Card Piece
      if (phase === 'victory') {
        phaseTimer += dt;
        // Occasional stadium confetti
        if (Math.random() < 0.14) {
          parts.emit(G.rand(100, W - 100), 65, {
            count: 3, color: ['#ffd23f', '#2979ff', '#ff595e', '#6fd36f', '#ffffff'],
            speed: 90, life: 2.0, size: 4, gravity: 95
          });
        }
        const pCtrl = {
          axisX: G.input.axisX(),
          axisY: G.input.axisY(),
          jumpPressed: G.input.pressed('jump'),
          boost: G.input.down('dash'),
          actionPressed: G.input.pressed('action')
        };
        ryan.boost = 100; // Victory infinite boost!
        updateCar(ryan, pCtrl, dt);
        updateCollectibles(dt);

        if (cardPiece.active) {
          if (cardPiece.y < cardPiece.targetY) {
            cardPiece.y = G.approach(cardPiece.y, cardPiece.targetY, 175 * dt);
          } else {
            cardPiece.landedTimer += dt;
            const touched = G.dist(ryan.x, ryan.y, cardPiece.x, cardPiece.y) < 42;
            if ((touched || cardPiece.landedTimer >= 2.5) && !completed) {
              completed = true;
              G.sfx('piece');
              G.completeWorld();
            }
          }
        }
        return;
      }

      // ---- ACTIVE PLAY PHASE ----
      // Match timer
      if (!overtime) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          if (ryanScore > aiScore) {
            triggerVictory();
            return;
          } else {
            // Tied OR Sidepiece leads -> OVERTIME (Golden Goal)
            overtime = true;
            G.sfx('horn');
            G.toast('OVERTIME — NEXT GOAL WINS!', 2.8, '#ffd23f');
            resetKickoff(true);
            return;
          }
        }
      }

      // Banter timer
      banterTimer -= dt;
      if (banterTimer <= 0 && aiSpeech.timer <= 0) {
        banterTimer = diff.kidMode ? 7.5 : 18;
        sayAI(G.choice(diff.kidMode ? [
          'You got this!!',
          'Push the ball right -> into my orange goal!',
          'Awesome driving!!',
          'You got this!! Go Ryan!'
        ] : [
          "Bet you can't score without eating a roll first.",
          'Nice wheels, Ryan. Still losing tho.',
          'Watch the aerial, bro!'
        ]), 3.0);
      }

      // Passive fast boost regeneration for Ryan in kidMode!
      if (diff.kidMode) {
        ryan.boost = Math.min(100, ryan.boost + 24 * dt);
      }

      // Player input
      const pCtrl = {
        axisX: G.input.axisX(),
        axisY: G.input.axisY(),
        jumpPressed: G.input.pressed('jump'),
        boost: G.input.down('dash'),
        actionPressed: G.input.pressed('action')
      };
      const aCtrl = computeAI(dt);

      updateCar(ryan, pCtrl, dt);
      updateCar(ai, aCtrl, dt);
      updateBall(dt);
      updateBoostPads(dt);
      updateItems(dt);
      updateCollectibles(dt);
    }

    function updateBoostPads(dt) {
      for (const pad of pads) {
        if (pad.cd > 0) {
          pad.cd = Math.max(0, pad.cd - dt);
          continue;
        }
        for (const car of [ryan, ai]) {
          if (car.boost < 99.5 && Math.abs(car.x - pad.x) < (pad.big ? 28 : 22) && car.y > ARENA.floor - 46) {
            car.boost = Math.min(100, car.boost + (pad.big ? 100 : 15));
            pad.cd = (pad.big ? 10 : 4) * (diff.kidMode ? 0.4 : 1);
            if (car.id === 'ryan') G.sfx('pad');
            parts.emit(pad.x, ARENA.floor - 10, {
              count: pad.big ? 14 : 6,
              color: ['#ffd23f', '#fff3a6'],
              speed: 120, life: 0.35, size: 3.5
            });
            break;
          }
        }
      }
    }

    function updateItems(dt) {
      // Spawn Mario Kart item box at midfield every ~20s
      if (!itemBox.active) {
        itemBox.timer -= dt;
        if (itemBox.timer <= 0) {
          itemBox.active = true;
          parts.emit(itemBox.x, itemBox.y, { count: 14, color: ['#ff595e', '#ffd23f', '#4cf0ff', '#6fd36f'], speed: 120, life: 0.45, size: 4 });
        }
      } else {
        for (const car of [ryan, ai]) {
          if (car.id === 'sidepiece' && diff.rlAI <= 0.35) continue; // Easy AI ignores items
          if (!car.item && G.dist(car.x, car.y, itemBox.x, itemBox.y) < 34) {
            itemBox.active = false;
            itemBox.timer = diff.kidMode ? 7 : 20;
            // First pickup (and all pickups in kidMode) is guaranteed Blue Shell!
            if (diff.kidMode && car.id === 'ryan') {
              car.item = 'shell';
              itemBox.firstPickup = false;
            } else if (itemBox.firstPickup && car.id === 'ryan') {
              car.item = 'shell';
              itemBox.firstPickup = false;
            } else {
              car.item = Math.random() < 0.78 ? 'shell' : 'banana';
            }
            G.sfx('itembox');
            if (car.id === 'ryan') {
              G.toast(car.item === 'shell' ? 'BLUE SHELL! Press X to fire!' : 'BANANA PEEL! Press X to drop!', 2.2, '#5cc8ff');
            }
            break;
          }
        }
      }

      // Homing Blue Shells
      for (const sh of shells) {
        sh.life -= dt;
        const dx = sh.target.x - sh.x;
        const dy = sh.target.y - sh.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const speed = 510;
        sh.vx = G.lerp(sh.vx, (dx / d) * speed, 7 * dt);
        sh.vy = G.lerp(sh.vy, (dy / d) * speed, 7 * dt);
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;

        if (Math.random() < 0.8) {
          parts.emit(sh.x, sh.y, { count: 2, color: ['#2979ff', '#80e5ff', '#ffffff'], speed: 45, life: 0.25, size: 3 });
        }

        if (d < 30) {
          sh.life = 0;
          G.sfx('explode');
          G.shake(7, 0.3);
          addRing(sh.x, sh.y, '#4cf0ff', 130);
          parts.emit(sh.x, sh.y, { count: 32, color: ['#1464f6', '#76d8ff', '#ffffff'], speed: 240, life: 0.65, size: 5 });
          sh.target.stunTimer = 1.5;
          sh.target.vy = -240;
          sh.target.onGround = false;
          sh.target.onSurface = 'air';
          if (sh.target.id === 'sidepiece') {
            sayAI(diff.kidMode ? 'Whoa! Awesome Blue Shell!' : 'BRO. Not the shell.', 3.2);
          }
        }
      }
      shells = shells.filter((s) => s.life > 0);

      // Banana Peels
      for (const b of bananas) {
        if (b.grace > 0) { b.grace -= dt; continue; }
        for (const car of [ryan, ai]) {
          if (car.stunTimer <= 0 && G.dist(car.x, car.y, b.x, b.y) < 28) {
            b.hit = true;
            car.stunTimer = 1.2;
            car.vy = -190;
            car.onGround = false;
            G.sfx('hurt');
            parts.emit(b.x, b.y, { count: 12, color: '#ffe033', speed: 120, life: 0.4, size: 4 });
            if (car.id === 'sidepiece') sayAI('WHO PUT A BANANA ON THE FIELD?!', 3.0);
            break;
          }
        }
      }
      bananas = bananas.filter((b) => !b.hit);
    }

    function updateCollectibles(dt) {
      for (const r of rolls) {
        if (r.got) continue;
        if (G.dist(ryan.x, ryan.y, r.x, r.y) < 32) {
          r.got = true;
          G.addRoll(1);
          parts.emit(r.x, r.y, { count: 12, color: ['#f0c27a', '#ffffff'], speed: 110, life: 0.4, size: 3 });
        }
      }
      if (goldenRoll.active && !goldenRoll.got) {
        goldenRoll.timer -= dt;
        if (G.dist(ryan.x, ryan.y, goldenRoll.x, goldenRoll.y) < 36) {
          goldenRoll.got = true;
          goldenRoll.active = false;
          G.addGolden();
          parts.emit(goldenRoll.x, goldenRoll.y, { count: 24, color: ['#ffd23f', '#fff3a6', '#ffffff'], speed: 170, life: 0.7, size: 4 });
        } else if (goldenRoll.timer <= 0) {
          goldenRoll.active = false;
        }
      }
    }

    // ------------------------------------------------------------ Draw World
    function draw(c) {
      if (!bgCanvas) bgCanvas = buildStadiumBg();
      c.drawImage(bgCanvas, 0, 0);

      // Cheering family & cats in the front row stands!
      const cheerSpeed = (phase === 'victory' || (phase === 'goal' && lastScorer === 'ryan')) ? 2.2 : 1.0;
      const famY = 446;
      const fam = [
        { who: 'mom', x: 300, sign: 'GO RYAN!' },
        { who: 'dad', x: 356, sign: 'TOUCHDOWN!' },
        { who: 'lillian', x: 422, sign: 'ROLLS!' },
        { who: 'ellen', x: 536, sign: 'GO RYAN!' },
        { who: 'ashlynn', x: 604, sign: '#1!' }
      ];
      for (let i = 0; i < fam.length; i++) {
        const f = fam[i];
        G.drawPerson(c, f.x, famY, {
          who: f.who, facing: f.x < ARENA.midX ? 1 : -1, t: t * cheerSpeed + i * 0.5, scale: 1.7, cheer: true
        });
        // Little cheering sign above every other family member
        if (i % 2 === 0 || phase === 'victory') {
          const sy = famY - 56 - Math.abs(Math.sin(t * 5 * cheerSpeed + i)) * 5;
          const sw = G.measure(f.sign, 6) + 10;
          c.fillStyle = '#fff9e6';
          c.fillRect(Math.round(f.x - sw / 2), Math.round(sy), sw, 12);
          c.strokeStyle = '#1b263b';
          c.lineWidth = 1;
          c.strokeRect(Math.round(f.x - sw / 2), Math.round(sy), sw, 12);
          G.text(f.sign, f.x, sy + 3, { size: 6, align: 'center', color: '#1b263b', shadow: false, ctx: c });
        }
      }
      // Circe & Aspen sitting in the front row!
      G.drawCat(c, 466, famY - 2, { who: 'circe', pose: 'sit', facing: 1, t, scale: 1.6 });
      G.drawCat(c, 496, famY - 2, { who: 'aspen', pose: 'sit', facing: -1, t: t + 1.2, scale: 1.6 });

      // Falling winter snow
      c.fillStyle = 'rgba(235, 248, 255, 0.55)';
      for (const s of snow) {
        c.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.sz), Math.ceil(s.sz));
      }

      // Boost pads on the floor
      for (const pad of pads) {
        const py = ARENA.floor - 4;
        c.fillStyle = '#2a3444';
        c.fillRect(pad.x - (pad.big ? 14 : 9), py, pad.big ? 28 : 18, 5);
        if (pad.cd <= 0) {
          const pulse = 0.7 + 0.3 * Math.sin(t * 6 + pad.x);
          c.fillStyle = pad.big ? '#ffd23f' : '#ffae22';
          c.globalAlpha = pulse;
          if (pad.big) {
            c.beginPath(); c.arc(pad.x, py - 10, 9, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(pad.x - 2, py - 12, 3, 0, Math.PI * 2); c.fill();
          } else {
            c.fillRect(pad.x - 6, py - 5, 12, 5);
          }
          c.globalAlpha = 1;
        } else {
          // Respawn fill bar
          const pct = 1 - pad.cd / (pad.big ? 10 : 4);
          c.fillStyle = 'rgba(255, 210, 63, 0.45)';
          c.fillRect(pad.x - 8, py - 2, Math.round(16 * pct), 2);
        }
      }

      // Aerial Rolls
      for (const r of rolls) {
        if (!r.got) G.drawRoll(c, r.x, r.y, { t, scale: 1.8 });
      }
      // Golden Roll
      if (goldenRoll.active && !goldenRoll.got) {
        G.drawRoll(c, goldenRoll.x, goldenRoll.y, { golden: true, t, scale: 2.2 });
        if (Math.floor(t * 4) % 2 === 0) {
          G.text('GOLDEN!', goldenRoll.x, goldenRoll.y - 26, { size: 7, align: 'center', color: '#ffd23f', ctx: c });
        }
      }

      // Mario Kart Item Box
      if (itemBox.active) {
        drawItemBox(c, itemBox.x, itemBox.y, t);
      }
      // Bananas
      for (const b of bananas) drawBanana(c, b.x, b.y, 1);

      // Cars
      drawCar(c, ryan, t);
      drawCar(c, ai, t);

      // Ball (with subtle floor shadow so aerial height is super easy to judge!)
      if (ball.visible) {
        const shScale = G.clamp(1 - (ARENA.floor - ball.y) / 420, 0.25, 1);
        c.fillStyle = 'rgba(0,0,0,0.35)';
        c.beginPath();
        c.ellipse(ball.x, ARENA.floor + 2, ball.r * shScale, 5 * shScale, 0, 0, Math.PI * 2);
        c.fill();
        drawBall(c, ball);
      }

      // Blue Shells
      for (const sh of shells) drawBlueShell(c, sh.x, sh.y, t, 1.15);

      // Victory Card Piece
      if (cardPiece.active) {
        const cy = cardPiece.y + Math.sin(t * 5) * 4;
        c.save();
        c.globalAlpha = 0.35 + 0.2 * Math.sin(t * 6);
        c.fillStyle = '#ffd23f';
        c.beginPath(); c.arc(cardPiece.x, cy, 26, 0, Math.PI * 2); c.fill();
        c.restore();
        c.fillStyle = '#fff9e6';
        c.fillRect(Math.round(cardPiece.x - 13), Math.round(cy - 16), 26, 32);
        c.strokeStyle = '#ffd23f';
        c.lineWidth = 3;
        c.strokeRect(Math.round(cardPiece.x - 13), Math.round(cy - 16), 26, 32);
        c.fillStyle = '#c0392b';
        c.fillRect(Math.round(cardPiece.x - 9), Math.round(cy - 10), 18, 5);
        c.fillStyle = '#27ae60';
        c.fillRect(Math.round(cardPiece.x - 9), Math.round(cy), 18, 4);
        G.text('FINAL CARD PIECE', cardPiece.x, cy - 34, { size: 8, align: 'center', color: '#ffd23f', ctx: c });
      }

      // Shockwaves & Particles
      for (const r of rings) {
        c.save();
        c.globalAlpha = Math.max(0, r.life / r.max);
        c.strokeStyle = r.color;
        c.lineWidth = 4;
        c.beginPath(); c.arc(r.x, r.y, r.r, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      parts.draw(c, 0, 0);

      // Sidepiece trash talk speech bubble
      if (aiSpeech.timer > 0) {
        G.drawSpeech(c, ai.x, Math.max(92, ai.y - 24), aiSpeech.text, { size: 9, maxWidth: 230 });
      }
    }

    // ------------------------------------------------------------ Draw Rocket League UI
    function drawUI(c) {
      // 1. Top-Center Rocket League Scoreboard
      const sbW = 340, sbH = 44;
      const sbX = W / 2 - sbW / 2, sbY = 6;

      // Blue team box (Ryan)
      c.fillStyle = '#1854b8';
      c.fillRect(sbX, sbY, 118, sbH);
      c.fillStyle = '#3898ff';
      c.fillRect(sbX, sbY, 118, 4);
      G.text('RYAN', sbX + 10, sbY + 14, { size: 10, color: '#d9eeff', ctx: c });
      G.text(String(ryanScore), sbX + 106, sbY + 11, { size: 22, align: 'right', color: '#ffffff', ctx: c });

      // Orange team box (Sidepiece)
      c.fillStyle = '#b8490b';
      c.fillRect(sbX + sbW - 118, sbY, 118, sbH);
      c.fillStyle = '#ff8b2b';
      c.fillRect(sbX + sbW - 118, sbY, 118, 4);
      G.text(String(aiScore), sbX + sbW - 106, sbY + 11, { size: 22, align: 'left', color: '#ffffff', ctx: c });
      G.text('SIDEPIECE', sbX + sbW - 6, sbY + 16, { size: 7, align: 'right', color: '#ffe0bd', ctx: c });

      // Center Clock / Overtime box
      c.fillStyle = '#141c2b';
      c.fillRect(sbX + 118, sbY, 104, sbH);
      c.strokeStyle = overtime ? '#ffd23f' : '#3a4f70';
      c.lineWidth = 2;
      c.strokeRect(sbX + 118, sbY, 104, sbH);
      if (overtime) {
        G.text('OVERTIME', W / 2, sbY + 10, { size: 9, align: 'center', color: '#ffd23f', ctx: c });
        G.text('NEXT GOAL', W / 2, sbY + 26, { size: 7, align: 'center', color: '#fff3a6', ctx: c });
      } else {
        const mins = Math.floor(timeLeft / 60);
        const secs = Math.floor(timeLeft % 60);
        const clk = `${mins}:${String(secs).padStart(2, '0')}`;
        G.text(clk, W / 2, sbY + 10, { size: 15, align: 'center', color: timeLeft < 15 ? '#ff6b6b' : '#ffffff', ctx: c });
        G.text(`FIRST TO ${goalTarget}`, W / 2, sbY + 30, { size: 6, align: 'center', color: '#9ab4d4', ctx: c });
      }

      // 2. Top-Left compact Roll Counter
      c.fillStyle = 'rgba(0,0,0,0.48)';
      c.fillRect(8, 8, 128, 28);
      G.drawRoll(c, 24, 22, { scale: 1.7 });
      G.text('x' + (G.state.rolls + G.world.rolls), 40, 16, { size: 11, color: '#ffe9b0', ctx: c });
      if (G.world.golden) G.drawRoll(c, 118, 22, { scale: 1.3, golden: true });

      // 3. Top-Right small Difficulty Label
      G.text(diff.label.toUpperCase(), W - 12, 12, { size: 9, align: 'right', color: diff.color, ctx: c });

      // 4. Bottom-Right Rocket League Circular Boost Meter!
      const bx = W - 46, by = H - 44, br = 32;
      c.save();
      c.fillStyle = 'rgba(10, 16, 28, 0.88)';
      c.beginPath(); c.arc(bx, by, br + 4, 0, Math.PI * 2); c.fill();
      // Background track
      c.strokeStyle = '#25334a';
      c.lineWidth = 6;
      c.beginPath(); c.arc(bx, by, br - 3, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
      // Active boost arc
      const pct = G.clamp(ryan.boost / 100, 0, 1);
      if (pct > 0.01) {
        c.strokeStyle = ryan.boosting ? '#fff3a6' : (pct > 0.3 ? '#ff9d1c' : '#ff4d4d');
        c.lineWidth = 6;
        c.beginPath();
        c.arc(bx, by, br - 3, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * pct);
        c.stroke();
      }
      G.text(String(Math.round(ryan.boost)), bx, by - 10, { size: 14, align: 'center', color: '#ffd23f', ctx: c });
      G.text('BOOST', bx, by + 9, { size: 6, align: 'center', color: '#cfe0f5', ctx: c });
      c.restore();

      // 5. Top-Left Mario Kart Item Box Slot (below roll counter, unobstructed!)
      const ix = 34, iy = 68;
      c.fillStyle = 'rgba(10, 16, 28, 0.86)';
      c.fillRect(ix - 22, iy - 22, 44, 44);
      c.strokeStyle = ryan.item ? '#5cc8ff' : '#3a4f70';
      c.lineWidth = 2;
      c.strokeRect(ix - 22, iy - 22, 44, 44);
      if (ryan.item === 'shell') {
        drawBlueShell(c, ix, iy - 1, t, 1.2);
        G.text('[X] FIRE', ix, iy + 26, { size: 7, align: 'center', color: '#80e5ff', ctx: c });
      } else if (ryan.item === 'banana') {
        drawBanana(c, ix, iy, 1.3);
        G.text('[X] DROP', ix, iy + 26, { size: 7, align: 'center', color: '#ffe033', ctx: c });
      } else {
        G.text('ITEM', ix, iy - 4, { size: 6, align: 'center', color: '#5c7291', ctx: c });
      }

      // 6. Center Banners (Countdown / Goal / Touchdown)
      if (phase === 'countdown') {
        const num = Math.ceil(phaseTimer / 0.65);
        const txt = num > 0 ? String(num) : 'GO!';
        G.text(txt, W / 2, H / 2 - 42, { size: 46, align: 'center', color: num > 0 ? '#ffd23f' : '#6fd36f', ctx: c });
      } else if (phase === 'goal') {
        const isR = lastScorer === 'ryan';
        G.text('GOAL!', W / 2, H / 2 - 58, { size: 44, align: 'center', color: isR ? '#5cc8ff' : '#ff9d2e', ctx: c });
        G.text(isR ? 'RYAN SCORES!' : 'SIDEPIECE SCORES!', W / 2, H / 2, { size: 16, align: 'center', color: '#ffffff', ctx: c });
      } else if (phase === 'victory') {
        G.text('TOUCHDOWN!', W / 2, 118, { size: 40, align: 'center', color: '#ffd23f', ctx: c });
        G.text('RYAN WINS THE SHOWDOWN!', W / 2, 168, { size: 14, align: 'center', color: '#ffffff', ctx: c });
      }

      // 7. Kid-Mode Guidance Arrow & Instruction Banner
      if (diff.kidMode && !completed) {
        if (phase === 'victory' && cardPiece.active) {
          G.drawKidGuide(c, 'YOU WON!! Drive into the golden Card Piece!', cardPiece.x, cardPiece.y);
        } else if (phase === 'play' || phase === 'countdown') {
          const distToBall = G.dist(ryan.x, ryan.y, ball.x, ball.y);
          const tx = distToBall > 95 ? ball.x : ARENA.right - 10;
          const ty = distToBall > 95 ? ball.y - 16 : ARENA.goalTop + 55;
          G.drawKidGuide(c, 'Drive into the ball -> push it into the ORANGE goal on the right! (SPACE jump, C boost)', tx, ty);
        }
      }
    }

    // ------------------------------------------------------------ Lifecycle & Debug Hooks
    return {
      enter() {
        diff = G.diff();
        goalTarget = diff.rlGoals || 3;
        timeLeft = diff.rlTime || 180;
        G.music.play('showdown');
        resetKickoff(false);

        // Expose debug helpers for testing
        G.debug = {
          forceGoal: (who = 'ryan') => {
            if (phase === 'countdown') phase = 'play';
            scoreGoal(who);
          },
          setScore: (r, a) => { ryanScore = r; aiScore = a; },
          setTime: (s) => { timeLeft = s; },
          spawnItem: () => { itemBox.active = true; itemBox.timer = 20; },
          giveShell: () => { ryan.item = 'shell'; },
          spawnGolden: () => { goldenRoll.spawned = true; goldenRoll.active = true; goldenRoll.timer = 25; },
          state: () => ({
            phase, ryanScore, aiScore, goalTarget, timeLeft: Math.round(timeLeft),
            overtime, completed, ryan: { x: Math.round(ryan.x), y: Math.round(ryan.y), boost: Math.round(ryan.boost), item: ryan.item },
            ai: { x: Math.round(ai.x), y: Math.round(ai.y), stun: ai.stunTimer },
            ball: { x: Math.round(ball.x), y: Math.round(ball.y) },
            goldenActive: goldenRoll.active, goldenGot: goldenRoll.got
          })
        };
      },
      update,
      draw,
      drawUI,
      exit() {
        G.music.stop();
        if (G.debug && G.debug.forceGoal) delete G.debug;
      }
    };
  }

  G.registerWorld({
    index: 4,
    id: 'showdown',
    name: 'Sidepiece Showdown',
    subtitle: "Ryan vs. Jacob 'Sidepiece'. Winner takes the card.",
    color: '#163b2b',
    controls: [
      'Arrows/WASD: Drive & Air Pitch',
      'Space/Z: Jump / Double-Jump Flip',
      'C/K/Shift: Boost (works in air!)',
      'X/J: Fire Item (Blue Shell / Banana)'
    ],
    hud: false,
    create: createShowdownScene
  });
})();
