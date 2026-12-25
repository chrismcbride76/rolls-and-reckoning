// =====================================================================
//  ROLLS & RECKONING — Finale Christmas Card
//  Registers via G.registerCard(() => scene).
//  Stages:
//    1. assemble -> closed (5 red card pieces fly in & snap together)
//    2. opening            (card cover folds open to reveal cream inside)
//    3. reading            (heading, typewriter paragraphs, handwritten signoff)
//    4. photos             (optional Polaroid slideshow, skipped if empty/broken)
//    5. final              (Merry Christmas, stats, whole family in the snow)
// =====================================================================
(function () {
  const W = G.W, H = G.H;
  const I = G.input;

  // ------------------------------------------------------------ audio
  // Soft custom SFX for the card finale
  const A = G.audio;
  const snapPitches = [523.25, 587.33, 659.25, 783.99, 1046.5];
  function sfxSnap(idx) {
    const f = snapPitches[idx % snapPitches.length];
    A.tone({ type: 'triangle', f, dur: 0.22, vol: 0.11, attack: 0.008 });
    A.tone({ type: 'sine', f: f * 2, dur: 0.18, vol: 0.05, delay: 0.02 });
  }
  function sfxAssembleComplete() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      A.tone({ type: 'sine', f, dur: 0.45, vol: 0.08, delay: i * 0.055, attack: 0.015 });
    });
  }
  function sfxCardOpen() {
    A.noise({ dur: 0.28, vol: 0.05, f: 900, f2: 2200, filter: 'bandpass' });
    A.tone({ type: 'sine', f: 440, f2: 659.25, dur: 0.26, vol: 0.07, delay: 0.06, attack: 0.02 });
  }
  function sfxSoftType() {
    A.tone({ type: 'sine', f: G.rand(520, 640), dur: 0.032, vol: 0.026, attack: 0.004 });
  }
  function sfxSoftChime() {
    A.tone({ type: 'sine', f: 659.25, dur: 0.18, vol: 0.055, attack: 0.01 });
    A.tone({ type: 'sine', f: 880, dur: 0.25, vol: 0.05, delay: 0.06, attack: 0.01 });
  }
  function sfxFirework() {
    A.noise({ dur: 0.22, vol: 0.035, f: 2400, f2: 700, filter: 'bandpass' });
    A.tone({ type: 'sine', f: G.rand(880, 1320), f2: G.rand(440, 660), dur: 0.18, vol: 0.03 });
  }

  // Gentle original arrangement of "O Christmas Tree" (public domain, C major, 3/4)
  // 17 measures * 12 steps (div=4) = 204 steps per channel
  G.music.define('card_carol', {
    bpm: 76,
    div: 4,
    loop: true,
    channels: [
      {
        wave: 'triangle',
        vol: 0.065,
        notes: [
          '.  .  .  .  .  .  .  .  G4 -  -  -',
          'C5 -  -  C5 C5 -  -  -  D5 -  -  -',
          'E5 -  -  E5 E5 -  -  -  -  -  E5 -',
          'D5 -  E5 -  F5 -  -  -  B4 -  -  -',
          'D5 -  -  -  C5 -  -  -  G4 -  -  -',
          'C5 -  -  C5 C5 -  -  -  D5 -  -  -',
          'E5 -  -  E5 E5 -  -  -  -  -  E5 -',
          'D5 -  E5 -  F5 -  -  -  B4 -  -  -',
          'D5 -  -  -  C5 -  -  -  .  .  G5 -',
          'G5 -  E5 -  A5 -  -  -  -  -  G5 -',
          'G5 -  F5 -  F5 -  -  -  -  -  F5 -',
          'F5 -  D5 -  G5 -  -  -  -  -  F5 -',
          'F5 -  E5 -  E5 -  -  -  G4 -  -  -',
          'C5 -  -  C5 C5 -  -  -  D5 -  -  -',
          'E5 -  -  E5 E5 -  -  -  -  -  E5 -',
          'D5 -  E5 -  F5 -  -  -  B4 -  -  -',
          'D5 -  -  -  C5 -  -  -  -  -  -  -'
        ].join(' ')
      },
      {
        wave: 'sine',
        vol: 0.032,
        notes: [
          'E4 -  -  -  G4 -  -  -  .  .  .  .',
          'G4 -  -  -  E4 -  -  -  G4 -  -  -',
          'C5 -  -  -  G4 -  -  -  C5 -  -  -',
          'A4 -  -  -  A4 -  -  -  G4 -  -  -',
          'F4 -  -  -  E4 -  -  -  .  .  .  .',
          'G4 -  -  -  E4 -  -  -  G4 -  -  -',
          'C5 -  -  -  G4 -  -  -  C5 -  -  -',
          'A4 -  -  -  A4 -  -  -  G4 -  -  -',
          'F4 -  -  -  E4 -  -  -  G4 -  -  -',
          'C5 -  -  -  C5 -  -  -  C5 -  -  -',
          'A4 -  -  -  A4 -  -  -  A4 -  -  -',
          'B4 -  -  -  B4 -  -  -  B4 -  -  -',
          'C5 -  -  -  G4 -  -  -  .  .  .  .',
          'G4 -  -  -  E4 -  -  -  G4 -  -  -',
          'C5 -  -  -  G4 -  -  -  C5 -  -  -',
          'A4 -  -  -  A4 -  -  -  G4 -  -  -',
          'F4 -  -  -  E4 -  -  -  -  -  -  -'
        ].join(' ')
      },
      {
        wave: 'sine',
        vol: 0.048,
        notes: [
          'C3 -  -  -  G3 -  -  -  .  .  .  .',
          'C3 -  -  -  -  -  -  -  G2 -  -  -',
          'C3 -  -  -  G3 -  -  -  E3 -  -  -',
          'D3 -  -  -  F3 -  -  -  G2 -  -  -',
          'G2 -  -  -  C3 -  -  -  G2 -  -  -',
          'C3 -  -  -  -  -  -  -  G2 -  -  -',
          'C3 -  -  -  G3 -  -  -  E3 -  -  -',
          'D3 -  -  -  F3 -  -  -  G2 -  -  -',
          'G2 -  -  -  C3 -  -  -  E3 -  -  -',
          'C3 -  -  -  A2 -  -  -  C3 -  -  -',
          'F2 -  -  -  A2 -  -  -  D3 -  -  -',
          'G2 -  -  -  B2 -  -  -  D3 -  -  -',
          'C3 -  -  -  G2 -  -  -  C3 -  -  -',
          'C3 -  -  -  -  -  -  -  G2 -  -  -',
          'C3 -  -  -  G3 -  -  -  E3 -  -  -',
          'D3 -  -  -  F3 -  -  -  G2 -  -  -',
          'G2 -  -  -  C3 -  -  -  -  -  -  -'
        ].join(' ')
      }
    ]
  });

  // ------------------------------------------------------------ easing & helpers
  const easeOutCubic = (x) => 1 - Math.pow(1 - G.clamp(x, 0, 1), 3);
  const easeInOutCubic = (x) => {
    x = G.clamp(x, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };

  function wrapCanvasText(c, text, maxWidth, font) {
    c.save();
    c.font = font;
    const words = String(text).split(/\s+/);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!w) continue;
      const test = cur ? cur + ' ' + w : w;
      if (c.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    c.restore();
    return lines;
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // ------------------------------------------------------------ cached snowy night backdrop
  let bgCache = null;
  function buildBackdropCache() {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');

    // Deep starry winter night sky
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#070b1e');
    sky.addColorStop(0.55, '#131d42');
    sky.addColorStop(0.82, '#222b58');
    sky.addColorStop(1, '#2b3360');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    // Subtle warm horizon glow
    const glow = c.createRadialGradient(480, 440, 40, 480, 440, 440);
    glow.addColorStop(0, 'rgba(255, 196, 110, 0.14)');
    glow.addColorStop(1, 'rgba(255, 196, 110, 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);

    // Crescent moon + soft halo (transparent cutout on offscreen canvas so halo glows cleanly)
    const mh = c.createRadialGradient(828, 78, 12, 828, 78, 95);
    mh.addColorStop(0, 'rgba(255, 248, 210, 0.28)');
    mh.addColorStop(1, 'rgba(255, 248, 210, 0)');
    c.fillStyle = mh;
    c.fillRect(720, 0, 220, 190);
    const mc = document.createElement('canvas');
    mc.width = 72; mc.height = 72;
    const mctx = mc.getContext('2d');
    mctx.fillStyle = '#fff9db';
    mctx.beginPath(); mctx.arc(36, 36, 28, 0, Math.PI * 2); mctx.fill();
    mctx.globalCompositeOperation = 'destination-out';
    mctx.beginPath(); mctx.arc(48, 29, 25, 0, Math.PI * 2); mctx.fill();
    c.drawImage(mc, 828 - 36, 78 - 36);

    // Distant snowy mountains / hills
    c.fillStyle = '#1b264e';
    c.beginPath();
    c.moveTo(0, 420);
    c.quadraticCurveTo(150, 325, 310, 385);
    c.quadraticCurveTo(490, 330, 670, 380);
    c.quadraticCurveTo(830, 325, 960, 375);
    c.lineTo(960, 540); c.lineTo(0, 540);
    c.closePath();
    c.fill();

    // Distant pine silhouettes along hill ridge
    c.fillStyle = '#121b3a';
    const bgTrees = [35, 68, 102, 220, 252, 276, 688, 718, 745, 895, 928];
    for (const tx of bgTrees) {
      const th = 28 + ((tx * 17) % 24);
      const ty = 376 + ((tx * 13) % 16);
      c.beginPath();
      c.moveTo(tx, ty - th);
      c.lineTo(tx - th * 0.42, ty);
      c.lineTo(tx + th * 0.42, ty);
      c.closePath();
      c.fill();
    }

    // Cozy cottage silhouette on the right with snowy roof
    const hx = 776, hy = 352;
    c.fillStyle = '#1d1c33';
    c.fillRect(hx, hy, 118, 66);
    // chimney
    c.fillRect(hx + 86, hy - 34, 16, 30);
    // roof
    c.fillStyle = '#2a223b';
    c.beginPath();
    c.moveTo(hx - 12, hy + 4);
    c.lineTo(hx + 59, hy - 42);
    c.lineTo(hx + 130, hy + 4);
    c.closePath();
    c.fill();
    // snow cap on roof
    c.fillStyle = '#dbe6ff';
    c.beginPath();
    c.moveTo(hx - 13, hy + 2);
    c.lineTo(hx + 59, hy - 44);
    c.lineTo(hx + 131, hy + 2);
    c.lineTo(hx + 123, hy + 7);
    c.lineTo(hx + 59, hy - 34);
    c.lineTo(hx - 5, hy + 7);
    c.closePath();
    c.fill();

    // Second smaller cozy house silhouette on far left
    const lx = 26, ly = 366;
    c.fillStyle = '#1a1b34';
    c.fillRect(lx, ly, 76, 52);
    c.fillStyle = '#25213a';
    c.beginPath();
    c.moveTo(lx - 8, ly + 3);
    c.lineTo(lx + 38, ly - 28);
    c.lineTo(lx + 84, ly + 3);
    c.closePath();
    c.fill();
    c.fillStyle = '#d4e1ff';
    c.beginPath();
    c.moveTo(lx - 9, ly + 2);
    c.lineTo(lx + 38, ly - 30);
    c.lineTo(lx + 85, ly + 2);
    c.lineTo(lx + 79, ly + 6);
    c.lineTo(lx + 38, ly - 22);
    c.lineTo(lx - 3, ly + 6);
    c.closePath();
    c.fill();

    // Foreground snowy ground
    const snowG = c.createLinearGradient(0, 410, 0, H);
    snowG.addColorStop(0, '#dce7ff');
    snowG.addColorStop(0.25, '#c6d6fa');
    snowG.addColorStop(1, '#9fb4e5');
    c.fillStyle = snowG;
    c.beginPath();
    c.moveTo(0, 424);
    c.quadraticCurveTo(240, 404, 480, 416);
    c.quadraticCurveTo(720, 428, 960, 408);
    c.lineTo(960, H);
    c.lineTo(0, H);
    c.closePath();
    c.fill();

    // Subtle snow crest highlight
    c.strokeStyle = 'rgba(255,255,255,0.65)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 424);
    c.quadraticCurveTo(240, 404, 480, 416);
    c.quadraticCurveTo(720, 428, 960, 408);
    c.stroke();

    return cv;
  }

  // Draw a charming decorated pixel Christmas tree at bottom-center (x, y)
  function drawChristmasTree(c, x, y, scale, t, seed) {
    const s = scale || 1;
    // Trunk
    c.fillStyle = '#5c381e';
    c.fillRect(Math.round(x - 8 * s), Math.round(y - 16 * s), Math.round(16 * s), Math.round(18 * s));

    // Layered pine tiers
    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const tw = (52 - i * 8) * s;
      const ty = y - 16 * s - i * 24 * s;
      const th = 30 * s;
      c.fillStyle = i % 2 === 0 ? '#185432' : '#1f6b3e';
      c.beginPath();
      c.moveTo(x, ty - th);
      c.lineTo(x - tw, ty);
      c.lineTo(x + tw, ty);
      c.closePath();
      c.fill();
      // Snowy branch tips
      c.fillStyle = 'rgba(230, 242, 255, 0.55)';
      c.fillRect(Math.round(x - tw + 2 * s), Math.round(ty - 3 * s), Math.round(10 * s), Math.round(3 * s));
      c.fillRect(Math.round(x + tw - 12 * s), Math.round(ty - 3 * s), Math.round(10 * s), Math.round(3 * s));
    }

    // Golden star topper with soft glow
    const starY = y - 16 * s - tiers * 24 * s - 4 * s;
    const pulse = 0.75 + 0.25 * Math.sin(t * 3.5 + (seed || 0));
    const sg = c.createRadialGradient(x, starY, 2, x, starY, 22 * s);
    sg.addColorStop(0, `rgba(255, 232, 120, ${0.55 * pulse})`);
    sg.addColorStop(1, 'rgba(255, 232, 120, 0)');
    c.fillStyle = sg;
    c.beginPath(); c.arc(x, starY, 22 * s, 0, Math.PI * 2); c.fill();

    c.fillStyle = '#ffe066';
    c.fillRect(Math.round(x - 5 * s), Math.round(starY - 5 * s), Math.round(10 * s), Math.round(10 * s));
    c.fillRect(Math.round(x - 8 * s), Math.round(starY - 2 * s), Math.round(16 * s), Math.round(4 * s));
    c.fillRect(Math.round(x - 2 * s), Math.round(starY - 8 * s), Math.round(4 * s), Math.round(16 * s));
    c.fillStyle = '#fff9d6';
    c.fillRect(Math.round(x - 2 * s), Math.round(starY - 2 * s), Math.round(4 * s), Math.round(4 * s));

    // Twinkling ornaments / lights
    const lights = [
      [-14, -108, '#ff5c6c'], [10, -96, '#ffe066'], [-22, -82, '#6fd3ff'], [18, -76, '#ff5c6c'],
      [-6, -68, '#ffe066'], [-28, -54, '#7bf09b'], [24, -52, '#6fd3ff'], [2, -46, '#ff5c6c'],
      [-34, -30, '#ffe066'], [-10, -28, '#6fd3ff'], [16, -30, '#ff5c6c'], [34, -26, '#ffe066']
    ];
    for (let i = 0; i < lights.length; i++) {
      const [ox, oy, col] = lights[i];
      const lx = x + ox * s, ly = y + oy * s;
      const on = Math.sin(t * 2.8 + i * 1.4 + (seed || 0)) > -0.15;
      if (on) {
        c.fillStyle = col;
        c.globalAlpha = 0.25;
        c.beginPath(); c.arc(lx, ly, 6 * s, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
      }
      c.fillStyle = on ? col : '#523c3c';
      c.fillRect(Math.round(lx - 2.5 * s), Math.round(ly - 2.5 * s), Math.ceil(5 * s), Math.ceil(5 * s));
      if (on) {
        c.fillStyle = '#ffffff';
        c.fillRect(Math.round(lx - 1 * s), Math.round(ly - 1 * s), Math.ceil(2 * s), Math.ceil(2 * s));
      }
    }
  }

  // Draw the full animated cozy snowy night scene
  function drawCozyNight(c, t, stars, snowLayers, alpha, showMainTree) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = G.clamp(alpha, 0, 1);
    if (!bgCache) bgCache = buildBackdropCache();
    c.drawImage(bgCache, 0, 0);

    // Twinkling stars
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.sp + st.ph));
      c.fillStyle = st.col;
      c.globalAlpha = alpha * tw;
      c.fillRect(st.x, st.y, st.s, st.s);
    }
    c.globalAlpha = alpha;

    // Warm flickering cottage windows (right house)
    const flick1 = 0.88 + 0.12 * Math.sin(t * 3.1);
    const flick2 = 0.88 + 0.12 * Math.sin(t * 2.4 + 1.7);
    const drawWindow = (wx, wy, ww, wh, fl) => {
      const wg = c.createRadialGradient(wx + ww / 2, wy + wh / 2, 4, wx + ww / 2, wy + wh / 2, ww * 1.9);
      wg.addColorStop(0, `rgba(255, 200, 95, ${0.42 * fl})`);
      wg.addColorStop(1, 'rgba(255, 180, 70, 0)');
      c.fillStyle = wg;
      c.fillRect(wx - ww, wy - wh, ww * 3, wh * 3);
      c.fillStyle = fl > 0.92 ? '#ffdf8c' : '#ffca66';
      c.fillRect(wx, wy, ww, wh);
      c.fillStyle = '#3a2416';
      c.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      c.fillRect(wx, wy + wh / 2 - 1, ww, 2);
    };
    drawWindow(794, 370, 26, 24, flick1);
    drawWindow(846, 370, 26, 24, flick2);
    // Warm chimney smoke wisps
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.32 + i * 0.25) % 1;
      const sx = 868 + Math.sin(p * 5 + i) * 9 + p * 18;
      const sy = 316 - p * 54;
      c.fillStyle = `rgba(220, 230, 255, ${(1 - p) * 0.22})`;
      c.beginPath(); c.arc(sx, sy, 5 + p * 9, 0, Math.PI * 2); c.fill();
    }
    // Left cottage windows
    drawWindow(39, 382, 18, 16, flick2);
    drawWindow(70, 382, 18, 16, flick1);

    // Decorated Christmas tree on the left snowy bank
    if (showMainTree !== false) {
      drawChristmasTree(c, 128, 424, 1.05, t, 1);
    }

    // Back snow layer
    drawSnowLayer(c, snowLayers[0], alpha * 0.45);
    c.restore();
  }

  function createSnowLayers() {
    const mk = (n, sMin, sMax, vMin, vMax, drift) =>
      Array.from({ length: n }, () => ({
        x: G.rand(0, W), y: G.rand(0, H),
        s: G.rand(sMin, sMax), v: G.rand(vMin, vMax),
        w: G.rand(0, Math.PI * 2), drift
      }));
    return [
      mk(55, 1, 2, 14, 28, 8),   // far
      mk(45, 2, 3, 28, 48, 16),  // mid
      mk(25, 3, 4.2, 46, 72, 26) // near foreground
    ];
  }

  function updateSnowLayers(layers, dt, t) {
    for (let l = 0; l < layers.length; l++) {
      const arr = layers[l];
      for (let i = 0; i < arr.length; i++) {
        const f = arr[i];
        f.y += f.v * dt;
        f.x += Math.sin(t * 0.9 + f.w) * f.drift * dt;
        if (f.y > H + 6) { f.y = -6; f.x = G.rand(0, W); }
        if (f.x < -8) f.x = W + 6;
        if (f.x > W + 8) f.x = -6;
      }
    }
  }

  function drawSnowLayer(c, arr, alpha) {
    c.save();
    c.fillStyle = '#ffffff';
    c.globalAlpha = G.clamp(alpha, 0, 1);
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      const sz = Math.ceil(f.s);
      c.fillRect(Math.round(f.x), Math.round(f.y), sz, sz);
    }
    c.restore();
  }

  // ------------------------------------------------------------ closed card front art
  function drawGoldCorner(c, x, y, dx, dy) {
    c.fillStyle = '#f5d061';
    c.fillRect(x, y, dx * 16, dy * 3);
    c.fillRect(x, y, dx * 3, dy * 16);
    c.fillRect(x + dx * 6, y + dy * 6, dx * 5, dy * 5);
  }

  function drawClosedCardFront(c, x, y, w, h, t) {
    c.save();
    // Deep crimson gradient
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#9e1c27');
    g.addColorStop(0.5, '#82141e');
    g.addColorStop(1, '#5e0c14');
    roundRectPath(c, x, y, w, h, 8);
    c.fillStyle = g;
    c.fill();

    // Subtle paper grain / sheen
    c.strokeStyle = '#f5d061';
    c.lineWidth = 3;
    roundRectPath(c, x + 10, y + 10, w - 20, h - 20, 5);
    c.stroke();

    c.strokeStyle = 'rgba(245, 208, 97, 0.45)';
    c.lineWidth = 1;
    roundRectPath(c, x + 17, y + 17, w - 34, h - 34, 3);
    c.stroke();

    // Gold corner ornaments
    drawGoldCorner(c, x + 21, y + 21, 1, 1);
    drawGoldCorner(c, x + w - 21, y + 21, -1, 1);
    drawGoldCorner(c, x + 21, y + h - 21, 1, -1);
    drawGoldCorner(c, x + w - 21, y + h - 21, -1, -1);

    // Top decorative gold holly & stars
    const cx = x + w / 2;
    c.fillStyle = '#2d7a47';
    c.fillRect(cx - 24, y + 32, 14, 6);
    c.fillRect(cx + 10, y + 32, 14, 6);
    c.fillStyle = '#ff4d5a';
    c.fillRect(cx - 5, y + 31, 4, 4);
    c.fillRect(cx + 1, y + 31, 4, 4);
    c.fillRect(cx - 2, y + 35, 4, 4);

    // Framed snowy vignette window on the front cover
    const vx = x + 42, vy = y + 54, vw = w - 84, vh = 228;
    c.save();
    roundRectPath(c, vx, vy, vw, vh, 6);
    c.clip();
    const vg = c.createLinearGradient(vx, vy, vx, vy + vh);
    vg.addColorStop(0, '#0d1738');
    vg.addColorStop(1, '#263970');
    c.fillStyle = vg;
    c.fillRect(vx, vy, vw, vh);

    // Little stars inside vignette
    for (let i = 0; i < 18; i++) {
      const sx = vx + ((i * 53 + 17) % vw);
      const sy = vy + ((i * 29 + 11) % 105);
      c.fillStyle = Math.sin(t * 2.5 + i) > 0.2 ? '#fff8d6' : '#7f93c9';
      c.fillRect(sx, sy, 2, 2);
    }

    // Vignette snowy ground
    c.fillStyle = '#e5efff';
    c.fillRect(vx, vy + vh - 46, vw, 46);
    c.fillStyle = '#c4d5f5';
    c.fillRect(vx, vy + vh - 46, vw, 4);

    // Vignette Christmas tree
    drawChristmasTree(c, cx - 52, vy + vh - 32, 0.78, t, 7);

    // Ryan + Circe & Aspen standing together under snow
    G.drawRyan(c, cx + 38, vy + vh - 22, { scale: 2.3, t, facing: -1, state: 'idle' });
    G.drawCat(c, cx + 4, vy + vh - 20, { who: 'circe', pose: 'sit', scale: 2.1, t, facing: 1 });
    G.drawCat(c, cx + 82, vy + vh - 20, { who: 'aspen', pose: 'sit', scale: 2.1, t: t + 1.3, facing: -1 });

    // Gentle snow inside vignette
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 24; i++) {
      const fx = vx + ((i * 41 + Math.sin(t + i) * 14 + t * 8) % vw + vw) % vw;
      const fy = vy + ((i * 37 + t * (22 + (i % 3) * 8)) % vh);
      c.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    }
    c.restore();

    // Gold frame around vignette
    c.strokeStyle = '#f5d061';
    c.lineWidth = 2.5;
    roundRectPath(c, vx, vy, vw, vh, 6);
    c.stroke();

    // Gold divider flourish
    c.fillStyle = '#f5d061';
    c.fillRect(cx - 72, y + 302, 144, 2);
    c.fillRect(cx - 4, y + 299, 8, 8);

    // "To: Ryan" in shimmering warm gold
    const shimmer = 0.88 + 0.12 * Math.sin(t * 2.5);
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 30px Georgia, "Times New Roman", serif';
    c.fillStyle = 'rgba(40, 4, 8, 0.65)';
    c.fillText('To: ' + G.CONFIG.playerName, cx + 2, y + 344);
    c.fillStyle = shimmer > 0.94 ? '#fff1a8' : '#f7d56b';
    c.fillText('To: ' + G.CONFIG.playerName, cx, y + 342);

    c.font = 'italic 15px Georgia, "Times New Roman", serif';
    c.fillStyle = 'rgba(255, 232, 175, 0.85)';
    c.fillText('From: ' + G.CONFIG.from, cx, y + 380);
    c.restore();

    c.restore();
  }

  // ------------------------------------------------------------ open card interior pages
  function drawInsideLeftPage(c, x, y, w, h, t) {
    c.save();
    // Cream stationery paper
    const pg = c.createLinearGradient(x, y, x + w, y);
    pg.addColorStop(0, '#f7efdc');
    pg.addColorStop(0.88, '#fbf5e6');
    pg.addColorStop(1, '#e3d5ba'); // subtle fold shadow at spine
    c.fillStyle = pg;
    c.fillRect(x, y, w, h);

    // Delicate gold inner border
    c.strokeStyle = '#cfa952';
    c.lineWidth = 1.5;
    c.strokeRect(x + 16, y + 16, w - 32, h - 32);
    c.strokeStyle = 'rgba(207, 169, 82, 0.35)';
    c.lineWidth = 1;
    c.strokeRect(x + 22, y + 22, w - 44, h - 44);

    // Cozy illustration on the left inside page
    const cx = x + w / 2;
    const vx = x + 36, vy = y + 48, vw = w - 72, vh = 248;
    c.save();
    roundRectPath(c, vx, vy, vw, vh, 8);
    c.clip();

    // Warm indoor/window night backdrop
    const bg = c.createLinearGradient(vx, vy, vx, vy + vh);
    bg.addColorStop(0, '#131d40');
    bg.addColorStop(0.75, '#253463');
    bg.addColorStop(1, '#36261d');
    c.fillStyle = bg;
    c.fillRect(vx, vy, vw, vh);

    // Stars & moon in mini scene
    c.fillStyle = '#fff6cf';
    c.beginPath(); c.arc(vx + vw - 42, vy + 36, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#17224a';
    c.beginPath(); c.arc(vx + vw - 35, vy + 32, 12, 0, Math.PI * 2); c.fill();

    // Snow floor
    c.fillStyle = '#e4eeff';
    c.fillRect(vx, vy + vh - 44, vw, 44);

    // Decorated tree
    drawChristmasTree(c, cx, vy + vh - 32, 1.0, t, 3);

    // Circe & Aspen curled up / sitting happily by the tree
    G.drawCat(c, cx - 72, vy + vh - 20, { who: 'circe', pose: 'sleep', scale: 2.3, t, facing: 1 });
    G.drawCat(c, cx + 74, vy + vh - 20, { who: 'aspen', pose: 'sit', scale: 2.2, t: t + 0.9, facing: -1 });

    // Little golden roll gift under the tree
    G.drawRoll(c, cx - 22, vy + vh - 26, { golden: true, t, scale: 1.5 });
    G.drawRoll(c, cx + 22, vy + vh - 25, { golden: false, t: t + 1.2, scale: 1.5 });

    // Falling snow inside frame
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 20; i++) {
      const fx = vx + ((i * 43 + Math.sin(t + i) * 10) % vw + vw) % vw;
      const fy = vy + ((i * 31 + t * (18 + (i % 3) * 6)) % vh);
      c.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    }
    c.restore();

    // Frame stroke
    c.strokeStyle = '#cfa952';
    c.lineWidth = 2;
    roundRectPath(c, vx, vy, vw, vh, 8);
    c.stroke();

    // Decorative sentiment below illustration
    c.fillStyle = '#8f1822';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'italic 16px Georgia, "Times New Roman", serif';
    c.fillText('All five worlds conquered.', cx, y + 334);

    c.fillStyle = '#6b533b';
    c.font = '12px Georgia, "Times New Roman", serif';
    c.fillText('~  \u2744  ~', cx, y + 366);

    c.restore();
  }

  function drawInsideRightPageBase(c, x, y, w, h) {
    c.save();
    const pg = c.createLinearGradient(x, y, x + w, y);
    pg.addColorStop(0, '#e3d5ba'); // subtle fold shadow at spine
    pg.addColorStop(0.08, '#fbf5e6');
    pg.addColorStop(1, '#f6eed9');
    c.fillStyle = pg;
    c.fillRect(x, y, w, h);

    c.strokeStyle = '#cfa952';
    c.lineWidth = 1.5;
    c.strokeRect(x + 16, y + 16, w - 32, h - 32);
    c.strokeStyle = 'rgba(207, 169, 82, 0.35)';
    c.lineWidth = 1;
    c.strokeRect(x + 22, y + 22, w - 44, h - 44);
    c.restore();
  }

  // ------------------------------------------------------------ Card Scene
  function CardScene() {
    let t = 0;
    let phase = 'assemble'; // assemble | closed | opening | reading | photos | final
    let phaseT = 0;

    // Background stars & parallax snow
    const stars = Array.from({ length: 70 }, (_, i) => ({
      x: (i * 139 + 23) % W,
      y: (i * 67 + 11) % 280,
      s: i % 5 === 0 ? 3 : 2,
      sp: 1.2 + (i % 4) * 0.6,
      ph: i * 0.9,
      col: i % 7 === 0 ? '#ffe9b0' : '#dce6ff'
    }));
    const snowLayers = createSnowLayers();
    const parts = new G.Particles();

    // Card dimensions (each page is 380x440; closed card is 380x440 centered; open spread is 760x440 centered)
    const PW = 380, PH = 440;
    const CARD_Y = 36;
    const CLOSED_X = (W - PW) / 2;
    const OPEN_LEFT_X = W / 2 - PW;
    const OPEN_RIGHT_X = W / 2;

    // ---- Stage 1: 5 red card pieces flying in
    const pieceStarts = [
      { x: -120, y: -90, rot: -2.4 },
      { x: W + 120, y: -80, rot: 2.6 },
      { x: -140, y: H + 80, rot: 2.1 },
      { x: W + 140, y: H + 90, rot: -2.2 },
      { x: W / 2, y: -140, rot: 3.1 }
    ];
    const pieces = pieceStarts.map((st, idx) => ({
      idx,
      sx: st.x, sy: st.y, srot: st.rot,
      tx: CLOSED_X + (idx * PW) / 5,
      ty: CARD_Y,
      w: PW / 5 + 1,
      h: PH,
      delay: 0.35 + idx * 0.36,
      dur: 0.72,
      snapped: false,
      trailT: 0
    }));
    let flashAlpha = 0;
    let assembleDone = false;
    let nightFade = 0;

    // ---- Stage 2: opening fold
    let openProgress = 0; // 0 = closed centered, 1 = fully open spread

    // ---- Stage 3: reading
    const BODY_FONT = '13.5px Georgia, "Times New Roman", serif';
    const HEAD_FONT = 'bold 20px Georgia, "Times New Roman", serif';
    const SIGN_FONT = 'italic 22px "Segoe Script", "Lucida Handwriting", Georgia, serif';
    const TEXT_W = PW - 58; // 322px inner width
    const LINE_H = 18;
    const PARA_GAP = 8;

    let headingAlpha = 0;
    let paraLayouts = []; // [{ text, lines }]
    let curPara = 0;
    let curChars = 0;
    let paraPauseT = 0;
    let signoffProgress = 0; // 0..1
    let readingComplete = false;
    let typeSoundAcc = 0;
    let scrollY = 0;
    let targetScrollY = 0;

    function prepareLetterLayout() {
      const cfg = G.CONFIG.card;
      const tmpCtx = G.ctx;
      paraLayouts = (cfg.paragraphs || []).map((text) => ({
        text,
        lines: wrapCanvasText(tmpCtx, text, TEXT_W, BODY_FONT)
      }));
      curPara = 0;
      curChars = 0;
      paraPauseT = 0;
      signoffProgress = 0;
      readingComplete = false;
      headingAlpha = 0;
      scrollY = 0;
      targetScrollY = 0;
    }

    // ---- Stage 4: photos slideshow
    let photoItems = []; // [{ src, img, status:'loading'|'ok'|'err', angle }]
    let validPhotos = [];
    let photoIdx = 0;
    let prevPhotoIdx = -1;
    let photoTimer = 0;
    let photoCrossfade = 1;
    let photosWaitingLoad = false;
    let photosWaitT = 0;
    const PHOTO_HOLD = 4.0;
    const PHOTO_FADE = 0.75;
    const polaroidAngles = [-0.065, 0.055, -0.045, 0.06, -0.05];

    function startPhotoPreload() {
      const list = (G.CONFIG.card && G.CONFIG.card.photos) || [];
      photoItems = list.map((src, i) => {
        const item = { src, img: null, status: 'loading', angle: polaroidAngles[i % polaroidAngles.length] };
        if (!src) { item.status = 'err'; return item; }
        const img = new Image();
        img.onload = () => {
          item.status = (img.naturalWidth > 0 && img.naturalHeight > 0) ? 'ok' : 'err';
        };
        img.onerror = () => { item.status = 'err'; };
        img.src = src;
        item.img = img;
        return item;
      });
    }

    function beginPhotosOrFinal() {
      // Re-check G.CONFIG.card.photos in case it was updated dynamically
      const cfgList = (G.CONFIG.card && G.CONFIG.card.photos) || [];
      const same = cfgList.length === photoItems.length && cfgList.every((s, i) => photoItems[i] && photoItems[i].src === s);
      if (!same) startPhotoPreload();

      if (photoItems.length === 0) {
        enterFinal();
        return;
      }
      // Check if any are still loading
      const anyLoading = photoItems.some((p) => p.status === 'loading');
      if (anyLoading) {
        phase = 'photos';
        phaseT = 0;
        photosWaitingLoad = true;
        photosWaitT = 0;
        return;
      }
      activatePhotosStage();
    }

    function activatePhotosStage() {
      validPhotos = photoItems.filter((p) => p.status === 'ok');
      photosWaitingLoad = false;
      if (validPhotos.length === 0) {
        enterFinal();
        return;
      }
      phase = 'photos';
      phaseT = 0;
      photoIdx = 0;
      prevPhotoIdx = -1;
      photoTimer = 0;
      photoCrossfade = 0;
      sfxSoftChime();
    }

    // ---- Stage 5: final screen
    let finalSel = 0;
    const finalOptions = ['Read the card again', 'Back to title'];
    let fireworkT = 0.6;

    function enterFinal() {
      phase = 'final';
      phaseT = 0;
      finalSel = 0;
      fireworkT = 0.5;
      sfxAssembleComplete();
    }

    function spawnFirework() {
      const fx = G.rand(140, W - 140);
      const fy = G.rand(55, 195);
      const palettes = [
        ['#ffe066', '#fff5c0', '#ffad42'],
        ['#ff6b7a', '#ffd23f', '#ffffff'],
        ['#7ad3ff', '#c9f0ff', '#ffe066'],
        ['#7bf09b', '#ffe066', '#ffffff']
      ];
      parts.emit(fx, fy, {
        count: 26,
        color: G.choice(palettes),
        speed: 115,
        speedMin: 35,
        life: 1.15,
        size: 3.5,
        gravity: 65,
        drag: 1.6
      });
      sfxFirework();
    }

    function restartCardReading() {
      sfxCardOpen();
      prepareLetterLayout();
      phase = 'opening';
      phaseT = 0;
      openProgress = 0;
    }

    // ------------------------------------------------------------ update
    function update(dt) {
      t += dt;
      phaseT += dt;
      updateSnowLayers(snowLayers, dt, t);
      parts.update(dt);

      if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);

      if (phase === 'assemble') {
        let allSnapped = true;
        for (let i = 0; i < pieces.length; i++) {
          const p = pieces[i];
          const localT = (phaseT - p.delay) / p.dur;
          if (localT < 1) {
            allSnapped = false;
            if (localT > 0) {
              p.trailT += dt;
              if (p.trailT > 0.025) {
                p.trailT = 0;
                const k = easeOutCubic(localT);
                const cx = G.lerp(p.sx, p.tx + p.w / 2, k);
                const cy = G.lerp(p.sy, p.ty + p.h / 2, k) - Math.sin(k * Math.PI) * 55;
                parts.emit(cx, cy, {
                  count: 2,
                  color: ['#ffe066', '#ff8b6b', '#fff5cc'],
                  speed: 35,
                  life: 0.45,
                  size: 3,
                  gravity: 20
                });
              }
            }
          } else if (!p.snapped) {
            p.snapped = true;
            sfxSnap(i);
            parts.emit(p.tx + p.w / 2, p.ty + p.h / 2, {
              count: 14,
              color: ['#ffe066', '#fff8d6', '#ff6b7a'],
              speed: 140,
              life: 0.65,
              size: 3.5,
              gravity: 80
            });
          }
        }
        if (allSnapped && !assembleDone) {
          assembleDone = true;
          flashAlpha = 0.92;
          sfxAssembleComplete();
          parts.emit(W / 2, CARD_Y + PH / 2, {
            count: 55,
            color: ['#ffe066', '#fff9d6', '#ffcf56', '#ffffff'],
            speed: 240,
            speedMin: 40,
            life: 1.25,
            size: 4,
            gravity: 75,
            drag: 1.4
          });
        }
        if (assembleDone) {
          nightFade = Math.min(1, nightFade + dt * 1.1);
          if (nightFade >= 1) {
            phase = 'closed';
            phaseT = 0;
          }
        }
        // Allow Enter to fast-forward assembly if desired
        if (I.pressed('confirm') && phaseT > 0.4) {
          for (const p of pieces) p.snapped = true;
          assembleDone = true;
          flashAlpha = 0.65;
          nightFade = 1;
          sfxAssembleComplete();
          phase = 'closed';
          phaseT = 0;
        }
      } else if (phase === 'closed') {
        nightFade = 1;
        // Subtle ambient gold sparkles around closed card
        if (Math.random() < 0.08) {
          parts.emit(CLOSED_X + G.rand(-12, PW + 12), CARD_Y + G.rand(-12, PH + 12), {
            count: 1, color: ['#ffe066', '#fff8d6'], speed: 18, life: 1.1, size: 2.5, gravity: -10
          });
        }
        if (I.pressed('confirm')) {
          sfxCardOpen();
          prepareLetterLayout();
          phase = 'opening';
          phaseT = 0;
          openProgress = 0;
        }
      } else if (phase === 'opening') {
        openProgress = Math.min(1, phaseT / 1.05);
        if (openProgress >= 1) {
          phase = 'reading';
          phaseT = 0;
        }
      } else if (phase === 'reading') {
        headingAlpha = Math.min(1, headingAlpha + dt * 1.8);

        if (headingAlpha >= 0.65 && !readingComplete) {
          if (curPara < paraLayouts.length) {
            const fullLen = paraLayouts[curPara].text.length;
            if (curChars < fullLen) {
              const prev = Math.floor(curChars);
              curChars = Math.min(fullLen, curChars + dt * 42);
              const now = Math.floor(curChars);
              if (now > prev) {
                const ch = paraLayouts[curPara].text[now - 1];
                if (ch && ch !== ' ') {
                  typeSoundAcc++;
                  if (typeSoundAcc % 3 === 0) sfxSoftType();
                }
              }
            } else {
              paraPauseT += dt;
              if (paraPauseT >= 0.72) {
                curPara++;
                curChars = 0;
                paraPauseT = 0;
              }
            }
          } else {
            // Reveal signoff
            signoffProgress = Math.min(1, signoffProgress + dt * 1.25);
            if (signoffProgress >= 1) {
              readingComplete = true;
              sfxSoftChime();
            }
          }
        }

        // Manual scroll with Up/Down when text exceeds page height
        const maxScroll = computeMaxLetterScroll();
        if (readingComplete && maxScroll > 0) {
          if (I.down('down')) targetScrollY = Math.min(maxScroll, targetScrollY + 140 * dt);
          if (I.down('up')) targetScrollY = Math.max(0, targetScrollY - 140 * dt);
        } else {
          // Auto-scroll to follow the active typing line
          targetScrollY = computeAutoScrollTarget(maxScroll);
        }
        scrollY = G.lerp(scrollY, targetScrollY, Math.min(1, dt * 8));

        // Enter: show whole current paragraph instantly / advance / continue
        if (I.pressed('confirm')) {
          if (!readingComplete) {
            headingAlpha = 1;
            if (curPara < paraLayouts.length) {
              const fullLen = paraLayouts[curPara].text.length;
              if (curChars < fullLen) {
                curChars = fullLen;
                paraPauseT = 0;
                sfxSoftType();
              } else {
                curPara++;
                curChars = 0;
                paraPauseT = 0;
                sfxSoftType();
              }
            } else {
              signoffProgress = 1;
              readingComplete = true;
              sfxSoftChime();
            }
          } else {
            sfxSoftChime();
            beginPhotosOrFinal();
          }
        }
      } else if (phase === 'photos') {
        if (photosWaitingLoad) {
          photosWaitT += dt;
          const anyLoading = photoItems.some((p) => p.status === 'loading');
          if (!anyLoading || photosWaitT > 1.5) {
            activatePhotosStage();
          }
          return;
        }
        photoTimer += dt;
        photoCrossfade = Math.min(1, photoCrossfade + dt / PHOTO_FADE);

        const advancePhoto = () => {
          if (photoIdx + 1 < validPhotos.length) {
            prevPhotoIdx = photoIdx;
            photoIdx++;
            photoTimer = 0;
            photoCrossfade = 0;
            sfxSoftChime();
          } else {
            enterFinal();
          }
        };

        if (photoTimer >= PHOTO_HOLD) {
          advancePhoto();
        } else if (I.pressed('confirm')) {
          advancePhoto();
        }
      } else if (phase === 'final') {
        fireworkT -= dt;
        if (fireworkT <= 0) {
          spawnFirework();
          fireworkT = G.rand(1.3, 2.5);
        }
        if (I.pressed('up') || I.pressed('left')) {
          finalSel = (finalSel + finalOptions.length - 1) % finalOptions.length;
          G.sfx('select');
        }
        if (I.pressed('down') || I.pressed('right')) {
          finalSel = (finalSel + 1) % finalOptions.length;
          G.sfx('select');
        }
        if (I.pressed('confirm')) {
          G.sfx('confirm');
          if (finalSel === 0) {
            restartCardReading();
          } else {
            G.flow.toTitle();
          }
        }
      }
    }

    // ------------------------------------------------------------ letter layout metrics
    const LETTER_VIEW_H = PH - 88; // space below heading inside right page

    function computeLetterContentHeight(upToPara, charsInCur, includeSignoff) {
      let y = 0;
      for (let i = 0; i < paraLayouts.length; i++) {
        if (i > upToPara) break;
        const p = paraLayouts[i];
        let linesCount = p.lines.length;
        if (i === upToPara && charsInCur != null) {
          // Count visible lines for partial text
          let rem = Math.floor(charsInCur);
          let vis = 0;
          for (let l = 0; l < p.lines.length; l++) {
            if (rem <= 0) break;
            vis++;
            rem -= p.lines[l].length + 1;
          }
          linesCount = Math.max(1, vis);
        }
        y += linesCount * LINE_H + PARA_GAP;
      }
      if (includeSignoff) y += 36;
      return y;
    }

    function computeMaxLetterScroll() {
      const total = computeLetterContentHeight(paraLayouts.length - 1, null, true);
      return Math.max(0, total - LETTER_VIEW_H);
    }

    function computeAutoScrollTarget(maxScroll) {
      if (maxScroll <= 0) return 0;
      const curH = computeLetterContentHeight(
        Math.min(curPara, paraLayouts.length - 1),
        curPara < paraLayouts.length ? curChars : null,
        curPara >= paraLayouts.length
      );
      return G.clamp(curH - LETTER_VIEW_H + 14, 0, maxScroll);
    }

    // ------------------------------------------------------------ draw helpers
    function drawLetterOnRightPage(c, rx, ry) {
      const cfg = G.CONFIG.card;
      const padX = 29;
      const innerX = rx + padX;

      c.save();
      // Heading
      c.globalAlpha = headingAlpha;
      c.font = HEAD_FONT;
      c.fillStyle = '#8f1822';
      c.textAlign = 'center';
      c.textBaseline = 'top';
      c.fillText(cfg.heading || ('Merry Christmas, ' + G.CONFIG.playerName + '!'), rx + PW / 2, ry + 26);

      // Thin gold rule under heading
      c.fillStyle = 'rgba(207, 169, 82, 0.7)';
      c.fillRect(rx + 56, ry + 54, PW - 112, 1.5);
      c.globalAlpha = 1;

      // Clipped scrollable body area
      const viewTop = ry + 64;
      c.save();
      c.beginPath();
      c.rect(rx + 24, viewTop, PW - 48, LETTER_VIEW_H);
      c.clip();

      c.font = BODY_FONT;
      c.fillStyle = '#2b1e16';
      c.textAlign = 'left';
      c.textBaseline = 'top';

      let y = viewTop - scrollY;
      for (let i = 0; i < paraLayouts.length; i++) {
        if (i > curPara) break;
        const p = paraLayouts[i];
        let remaining = i < curPara ? Infinity : Math.floor(curChars);
        for (let l = 0; l < p.lines.length; l++) {
          if (remaining <= 0) break;
          const line = p.lines[l];
          const shown = remaining >= line.length ? line : line.slice(0, remaining);
          c.fillText(shown, innerX, Math.round(y));
          remaining -= line.length + 1;
          y += LINE_H;
        }
        y += PARA_GAP;
      }

      // Signoff in handwritten-ish larger style
      if (curPara >= paraLayouts.length && signoffProgress > 0) {
        c.save();
        c.globalAlpha = easeOutCubic(signoffProgress);
        c.font = SIGN_FONT;
        c.fillStyle = '#8f1822';
        c.textAlign = 'right';
        c.textBaseline = 'top';
        c.fillText(cfg.signoff || ('Love, ' + G.CONFIG.from), rx + PW - padX, Math.round(y + 4));
        c.restore();
      }
      c.restore();

      // Subtle scroll hint if content overflows
      const maxScroll = computeMaxLetterScroll();
      if (readingComplete && maxScroll > 2) {
        c.fillStyle = 'rgba(143, 24, 34, 0.55)';
        c.font = '10px Georgia, serif';
        c.textAlign = 'center';
        c.fillText(scrollY < maxScroll - 2 ? '\u2191\u2193 scroll' : '\u2191 scroll up', rx + PW / 2, ry + PH - 26);
      }

      c.restore();
    }

    function drawPolaroid(c, item, alpha) {
      if (!item || !item.img || alpha <= 0) return;
      c.save();
      c.globalAlpha = G.clamp(alpha, 0, 1);
      c.translate(W / 2, H / 2 - 14);
      c.rotate(item.angle);

      const frameW = 430, frameH = 382;
      const pad = 20, botPad = 68;
      const imgBoxW = frameW - pad * 2;
      const imgBoxH = frameH - pad - botPad;

      // Soft drop shadow
      c.fillStyle = 'rgba(0, 0, 0, 0.45)';
      roundRectPath(c, -frameW / 2 + 8, -frameH / 2 + 12, frameW, frameH, 4);
      c.fill();

      // Polaroid paper frame
      c.fillStyle = '#faf6ed';
      roundRectPath(c, -frameW / 2, -frameH / 2, frameW, frameH, 3);
      c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.12)';
      c.lineWidth = 1;
      c.stroke();

      // Photo area (aspect-preserving contain with warm dark backing)
      const ix = -frameW / 2 + pad;
      const iy = -frameH / 2 + pad;
      c.fillStyle = '#1b1815';
      c.fillRect(ix, iy, imgBoxW, imgBoxH);

      const iw = item.img.naturalWidth || 1;
      const ih = item.img.naturalHeight || 1;
      const scale = Math.min(imgBoxW / iw, imgBoxH / ih);
      const dw = iw * scale, dh = ih * scale;
      c.imageSmoothingEnabled = true;
      c.drawImage(item.img, ix + (imgBoxW - dw) / 2, iy + (imgBoxH - dh) / 2, dw, dh);
      c.imageSmoothingEnabled = false;

      // Subtle caption flourish in bottom Polaroid margin
      c.fillStyle = '#5c4b3b';
      c.font = 'italic 16px "Segoe Script", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Merry Christmas, ' + G.CONFIG.playerName + ' \u2605', 0, frameH / 2 - botPad / 2);

      c.restore();
    }

    function drawFinalScreen(c) {
      const fadeIn = easeOutCubic(Math.min(1, phaseT / 0.8));
      c.save();
      c.globalAlpha = fadeIn;

      // Title
      const heading = (G.CONFIG.card && G.CONFIG.card.heading) || ('Merry Christmas, ' + G.CONFIG.playerName + '!');
      G.text(heading, W / 2, 26, { size: 24, align: 'center', color: '#ffe066', shadowColor: '#4a1808' });

      // Stats panel
      const sx = 230, sy = 74, sw = 500, sh = 178;
      c.fillStyle = 'rgba(11, 16, 40, 0.72)';
      roundRectPath(c, sx, sy, sw, sh, 10);
      c.fill();
      c.strokeStyle = 'rgba(245, 208, 97, 0.65)';
      c.lineWidth = 2;
      roundRectPath(c, sx, sy, sw, sh, 10);
      c.stroke();

      const diffObj = G.DIFFS[G.state.difficulty] || G.DIFFS.normal;
      const goldenCount = (G.state.golden || []).filter(Boolean).length;
      const rolls = G.state.rolls || 0;
      const deaths = G.state.deaths || 0;
      const timeStr = G.fmtTime(G.state.elapsed || 0);

      // Two clean columns for core stats
      const col1 = sx + 28, col2 = sx + 275;
      G.text('DIFFICULTY', col1, sy + 18, { size: 9, color: '#9fb4e5' });
      G.text(diffObj.label.toUpperCase(), col1, sy + 34, { size: 12, color: diffObj.color });

      G.text('TOTAL TIME', col2, sy + 18, { size: 9, color: '#9fb4e5' });
      G.text(timeStr, col2, sy + 34, { size: 12, color: '#ffffff' });

      G.text('DEATHS', col1, sy + 66, { size: 9, color: '#9fb4e5' });
      G.text(String(deaths), col1, sy + 82, { size: 12, color: '#ffb8b8' });

      G.text('GOLDEN ROLLS', col2, sy + 66, { size: 9, color: '#9fb4e5' });
      G.text(goldenCount + ' / 5', col2, sy + 82, { size: 12, color: '#ffd23f' });
      // Mini golden roll indicators
      for (let k = 0; k < 5; k++) {
        const has = !!(G.state.golden && G.state.golden[k]);
        c.save();
        c.globalAlpha = fadeIn * (has ? 1 : 0.25);
        G.drawRoll(c, col2 + 86 + k * 24, sy + 88, { golden: has, t: t + k * 0.4, scale: 1.25 });
        c.restore();
      }

      // Cute rolls eaten line
      c.fillStyle = 'rgba(245, 208, 97, 0.22)';
      c.fillRect(sx + 24, sy + 114, sw - 48, 1);
      G.drawRoll(c, W / 2 - 168, sy + 144, { golden: false, t, scale: 1.8 });
      G.text('Rolls eaten along the way: ' + rolls, W / 2 + 12, sy + 137, { size: 11, align: 'center', color: '#ffe9b0' });

      // Whole family standing together in the snow!
      const gy = 434;
      const sc = 2.6;
      const drawFootShadow = (fx, rw) => {
        c.fillStyle = 'rgba(40, 58, 105, 0.28)';
        c.beginPath(); c.ellipse(fx, gy + 2, rw, 5, 0, 0, Math.PI * 2); c.fill();
      };

      const familyPositions = [
        { x: 266, w: 18 }, { x: 338, w: 18 }, { x: 406, w: 18 },
        { x: 480, w: 20 }, { x: 554, w: 18 }, { x: 616, w: 15 }, { x: 686, w: 16 }
      ];
      familyPositions.forEach((fp) => drawFootShadow(fp.x, fp.w));

      G.drawCat(c, 266, gy, { who: 'circe', pose: 'sit', scale: 2.6, t, facing: 1 });
      G.text('Circe', 266, gy + 10, { size: 8, align: 'center', color: '#24325c', shadow: false });

      G.drawPerson(c, 338, gy, { who: 'dad', facing: 1, t, scale: sc, wave: true, label: true });
      G.drawPerson(c, 406, gy, { who: 'mom', facing: 1, t: t + 0.35, scale: sc, wave: true, label: true });

      // Ryan in the center, happily hopping/celebrating
      const ryanHop = Math.max(0, Math.sin(t * 4.2)) > 0.82 ? -Math.sin((Math.sin(t * 4.2) - 0.82) * 16) * 8 : 0;
      G.drawRyan(c, 480, gy + ryanHop, { facing: 1, state: ryanHop < -1 ? 'jump' : 'idle', t, scale: sc });
      G.text(G.CONFIG.playerName, 480, gy - 22 * sc - 16, { size: 9, align: 'center', color: '#ffe066' });

      G.drawPerson(c, 554, gy, { who: 'lillian', facing: -1, t: t + 0.6, scale: sc, wave: true, label: true });
      G.drawPerson(c, 616, gy, { who: 'ellen', facing: -1, t: t + 0.9, scale: sc, wave: true, label: true });

      G.drawCat(c, 686, gy, { who: 'aspen', pose: 'sit', scale: 2.6, t: t + 1.4, facing: -1 });
      G.text('Aspen', 686, gy + 10, { size: 8, align: 'center', color: '#24325c', shadow: false });

      // Menu options on the snowy foreground
      const optY = 486;
      const optXs = [320, 650];
      finalOptions.forEach((label, idx) => {
        const on = idx === finalSel;
        const ox = optXs[idx];
        if (on) {
          c.fillStyle = 'rgba(18, 28, 64, 0.82)';
          roundRectPath(c, ox - 134, optY - 12, 268, 34, 6);
          c.fill();
          c.strokeStyle = '#ffe066';
          c.lineWidth = 2;
          roundRectPath(c, ox - 134, optY - 12, 268, 34, 6);
          c.stroke();
        } else {
          c.fillStyle = 'rgba(18, 28, 64, 0.45)';
          roundRectPath(c, ox - 134, optY - 12, 268, 34, 6);
          c.fill();
        }
        G.text((on ? '\u25B6 ' : '  ') + label, ox, optY, {
          size: 11,
          align: 'center',
          color: on ? '#ffe066' : '#dce6ff'
        });
      });

      c.restore();
    }

    // ------------------------------------------------------------ main draw
    function draw(c) {
      // Dark base
      c.fillStyle = '#050712';
      c.fillRect(0, 0, W, H);

      if (phase === 'assemble') {
        if (nightFade > 0) drawCozyNight(c, t, stars, snowLayers, nightFade, true);

        // Subtle target silhouette while assembling
        if (!assembleDone) {
          c.strokeStyle = 'rgba(245, 208, 97, 0.16)';
          c.lineWidth = 2;
          roundRectPath(c, CLOSED_X, CARD_Y, PW, PH, 8);
          c.stroke();
        }

        if (assembleDone) {
          // Seamless finished closed card
          c.fillStyle = 'rgba(0,0,0,0.45)';
          roundRectPath(c, CLOSED_X + 8, CARD_Y + 10, PW, PH, 8);
          c.fill();
          drawClosedCardFront(c, CLOSED_X, CARD_Y, PW, PH, t);
        } else {
          // Draw the 5 flying/snapped red pieces
          for (let i = 0; i < pieces.length; i++) {
            const p = pieces[i];
            const raw = (phaseT - p.delay) / p.dur;
            if (raw <= 0) continue;
            const k = easeOutCubic(Math.min(1, raw));
            const cx = G.lerp(p.sx, p.tx + p.w / 2, k);
            const cy = G.lerp(p.sy, p.ty + p.h / 2, k) - Math.sin(k * Math.PI) * 55;
            const rot = G.lerp(p.srot, 0, k);

            c.save();
            c.translate(cx, cy);
            c.rotate(rot);
            // Warm glow around flying piece
            if (k < 1) {
              c.fillStyle = 'rgba(255, 215, 90, 0.28)';
              c.fillRect(-p.w / 2 - 6, -p.h / 2 - 6, p.w + 12, p.h + 12);
            }
            c.fillStyle = '#8f1822';
            c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            // Gold trim strips on top/bottom of each piece
            c.fillStyle = '#f5d061';
            c.fillRect(-p.w / 2, -p.h / 2 + 10, p.w, 3);
            c.fillRect(-p.w / 2, p.h / 2 - 13, p.w, 3);
            if (i === 0) c.fillRect(-p.w / 2 + 10, -p.h / 2 + 10, 3, p.h - 20);
            if (i === 4) c.fillRect(p.w / 2 - 13, -p.h / 2 + 10, 3, p.h - 20);
            c.restore();
          }
        }

        parts.draw(c);

        if (flashAlpha > 0) {
          c.fillStyle = `rgba(255, 245, 200, ${flashAlpha})`;
          c.fillRect(0, 0, W, H);
        }
        return;
      }

      // Cozy snowy night background for closed, opening, reading, photos, final
      drawCozyNight(c, t, stars, snowLayers, 1, phase !== 'reading');
      drawSnowLayer(c, snowLayers[1], 0.72);

      if (phase === 'closed') {
        const bob = Math.sin(t * 1.8) * 3;
        // Drop shadow
        c.fillStyle = 'rgba(0, 0, 0, 0.48)';
        roundRectPath(c, CLOSED_X + 10, CARD_Y + 14 + bob, PW, PH, 8);
        c.fill();
        drawClosedCardFront(c, CLOSED_X, CARD_Y + bob, PW, PH, t);

        parts.draw(c);

        // Prompt with subtle dark pill for crisp readability over snow
        const pulse = 0.65 + 0.35 * Math.sin(t * 3.2);
        c.save();
        c.fillStyle = 'rgba(11, 16, 40, 0.72)';
        roundRectPath(c, W / 2 - 148, 492, 296, 30, 8);
        c.fill();
        c.strokeStyle = `rgba(245, 208, 97, ${0.45 * pulse})`;
        c.lineWidth = 1.5;
        roundRectPath(c, W / 2 - 148, 492, 296, 30, 8);
        c.stroke();
        c.restore();
        G.text('Press Enter to open', W / 2, 501, {
          size: 12, align: 'center', color: '#ffe066', alpha: pulse
        });
      } else if (phase === 'opening') {
        const k = easeInOutCubic(openProgress);
        // Spine moves from CLOSED_X (290) to W/2 (480) as card opens
        const spineX = G.lerp(CLOSED_X, W / 2, k);
        const angle = k * Math.PI; // 0 -> PI
        const cosA = Math.cos(angle);

        // Shadow behind open portion
        c.fillStyle = 'rgba(0, 0, 0, 0.42)';
        c.fillRect(spineX + 6, CARD_Y + 10, PW, PH);

        // Revealed right inside page underneath
        drawInsideRightPageBase(c, spineX, CARD_Y, PW, PH);

        // Flipping cover leaf
        c.save();
        c.translate(spineX, CARD_Y);
        c.scale(cosA, 1);
        if (cosA >= 0) {
          // Front cover still facing viewer
          drawClosedCardFront(c, 0, 0, PW, PH, t);
        } else {
          // Inside-left page now revealed (un-mirror x so text/art reads normally)
          c.scale(-1, 1);
          drawInsideLeftPage(c, -PW, 0, PW, PH, t);
        }
        c.restore();

        // Spine crease line
        c.fillStyle = 'rgba(80, 50, 25, 0.35)';
        c.fillRect(Math.round(spineX) - 1, CARD_Y, 2, PH);
      } else if (phase === 'reading') {
        // Drop shadow under open spread
        c.fillStyle = 'rgba(0, 0, 0, 0.48)';
        roundRectPath(c, OPEN_LEFT_X + 8, CARD_Y + 12, PW * 2, PH, 6);
        c.fill();

        // Red card backing edge (subtle crimson border peeking out)
        c.fillStyle = '#75121b';
        roundRectPath(c, OPEN_LEFT_X - 5, CARD_Y - 5, PW * 2 + 10, PH + 10, 6);
        c.fill();

        // Left & right cream pages
        drawInsideLeftPage(c, OPEN_LEFT_X, CARD_Y, PW, PH, t);
        drawInsideRightPageBase(c, OPEN_RIGHT_X, CARD_Y, PW, PH);
        drawLetterOnRightPage(c, OPEN_RIGHT_X, CARD_Y);

        // Spine crease
        c.fillStyle = 'rgba(70, 45, 20, 0.32)';
        c.fillRect(W / 2 - 1, CARD_Y, 2, PH);

        // Bottom prompt with subtle dark pill for crisp readability over snow
        const hint = readingComplete ? 'Press Enter to continue' : 'Enter: skip / next';
        const alpha = readingComplete ? (0.68 + 0.32 * Math.sin(t * 3.2)) : 0.85;
        const pillW = readingComplete ? 308 : 206;
        c.save();
        c.fillStyle = 'rgba(11, 16, 40, 0.72)';
        roundRectPath(c, W / 2 - pillW / 2, 492, pillW, 28, 8);
        c.fill();
        if (readingComplete) {
          c.strokeStyle = `rgba(245, 208, 97, ${0.45 * alpha})`;
          c.lineWidth = 1.5;
          roundRectPath(c, W / 2 - pillW / 2, 492, pillW, 28, 8);
          c.stroke();
        }
        c.restore();
        G.text(hint, W / 2, 501, {
          size: readingComplete ? 11 : 9,
          align: 'center',
          color: readingComplete ? '#ffe066' : '#dce6ff',
          alpha
        });
      } else if (phase === 'photos') {
        if (!photosWaitingLoad && validPhotos.length > 0) {
          if (prevPhotoIdx >= 0 && photoCrossfade < 1) {
            drawPolaroid(c, validPhotos[prevPhotoIdx], 1 - photoCrossfade);
          }
          drawPolaroid(c, validPhotos[photoIdx], photoCrossfade);

          // Dot indicators
          const n = validPhotos.length;
          if (n > 1) {
            for (let i = 0; i < n; i++) {
              const dx = W / 2 - ((n - 1) * 18) / 2 + i * 18;
              c.fillStyle = i === photoIdx ? '#ffe066' : 'rgba(255,255,255,0.35)';
              c.beginPath(); c.arc(dx, 480, i === photoIdx ? 4.5 : 3, 0, Math.PI * 2); c.fill();
            }
          }
          c.save();
          c.fillStyle = 'rgba(11, 16, 40, 0.7)';
          roundRectPath(c, W / 2 - 76, 497, 152, 24, 7);
          c.fill();
          c.restore();
          G.text('Enter: next', W / 2, 504, { size: 9, align: 'center', color: '#dce6ff', alpha: 0.9 });
        }
      } else if (phase === 'final') {
        parts.draw(c);
        drawFinalScreen(c);
      }

      // Foreground snow layer
      drawSnowLayer(c, snowLayers[2], phase === 'reading' ? 0.35 : 0.85);
    }

    return {
      enter() {
        G.music.play('card_carol', { restart: true });
        startPhotoPreload();
      },
      exit() {
        G.music.stop();
      },
      update,
      draw
    };
  }

  G.registerCard(() => CardScene());
})();
