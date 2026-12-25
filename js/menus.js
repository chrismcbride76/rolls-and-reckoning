// =====================================================================
//  ROLLS & RECKONING — menus, story, world flow, pause
// =====================================================================
(function () {
  const W = G.W, H = G.H;
  const CFG = G.CONFIG;
  const I = G.input;

  // ---------- shared snow background
  function makeSnow(n = 120) { return Array.from({ length: n }, () => ({ x: G.rand(0, W), y: G.rand(0, H), s: G.rand(1, 3), v: G.rand(20, 60), w: G.rand(0, 6) })); }
  function updSnow(snow, dt) { for (const f of snow) { f.y += f.v * dt; f.x += Math.sin(G.time + f.w) * 10 * dt; if (f.y > H) { f.y = -4; f.x = G.rand(0, W); } } }
  function drawSnow(c, snow) { c.fillStyle = '#fff'; for (const f of snow) c.fillRect(Math.round(f.x), Math.round(f.y), Math.ceil(f.s), Math.ceil(f.s)); }
  function nightSky(c, top = '#0b1030', bot = '#2a2f6b') {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  G.ui = { makeSnow, updSnow, drawSnow, nightSky };

  function menuList(c, items, sel, x, y, o = {}) {
    items.forEach((it, i) => {
      const on = i === sel; const size = o.size || 16;
      G.text((on ? '\u25B6 ' : '  ') + it, x, y + i * (size + 14), { size, align: o.align || 'center', color: on ? '#ffe066' : '#c8cde8' });
    });
  }

  // ======================================================= TITLE
  function TitleScene() {
    const snow = makeSnow(); let sel = 0; let t = 0;
    const save = G.loadSave();
    const items = () => {
      const a = ['New Game'];
      if (save && !save.beaten && save.worldIndex > 0) a.unshift('Continue');
      if (save && save.beaten) a.push('World Select');
      a.push('Sound: ' + (G.audio.muted ? 'OFF' : 'ON'));
      return a;
    };
    return {
      enter() { G.music.play('title'); },
      update(dt) {
        t += dt; updSnow(snow, dt);
        const it = items();
        if (I.pressed('up')) { sel = (sel + it.length - 1) % it.length; G.sfx('select'); }
        if (I.pressed('down')) { sel = (sel + 1) % it.length; G.sfx('select'); }
        if (I.pressed('confirm')) {
          const ch = it[sel];
          if (ch.startsWith('Sound')) { G.audio.toggleMute(); G.sfx('confirm'); return; }
          G.sfx('confirm');
          if (ch === 'New Game') G.fade(() => G.setScene(DifficultyScene()));
          if (ch === 'Continue') { G.state = save; G.fade(() => G.flow.startWorld(G.state.worldIndex)); }
          if (ch === 'World Select') { G.state = save; G.fade(() => G.setScene(WorldSelectScene())); }
        }
      },
      draw(c) {
        nightSky(c);
        // moon + stars
        c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(820, 90, 38, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#0b1030'; c.beginPath(); c.arc(836, 80, 34, 0, Math.PI * 2); c.fill();
        for (let i = 0; i < 60; i++) { const sx = (i * 137) % W, sy = (i * 71) % 260; c.fillStyle = (Math.sin(t * 2 + i) > 0.6) ? '#fff' : '#8890c0'; c.fillRect(sx, sy, 2, 2); }
        // snowy ground
        c.fillStyle = '#dfe8ff'; c.fillRect(0, 440, W, 100); c.fillStyle = '#b8c6ee'; c.fillRect(0, 440, W, 6);
        // little tree
        for (let i = 0; i < 5; i++) { c.fillStyle = '#1f6b3a'; c.fillRect(150 - (40 - i * 8), 300 + i * 26, (40 - i * 8) * 2, 30); }
        c.fillStyle = '#5a3a1e'; c.fillRect(142, 430, 16, 12); c.fillStyle = '#ffe066'; c.fillRect(144, 288, 12, 12);
        [[130, 340, '#e84a5f'], [168, 365, '#5fb8e8'], [140, 395, '#ffe066'], [175, 410, '#e84a5f']].forEach(([x, y, col]) => { c.fillStyle = Math.sin(t * 3 + x) > 0 ? col : '#fff'; c.fillRect(x, y, 6, 6); });
        G.drawRyan(c, 760, 442, { scale: 3, t, state: 'idle', facing: -1 });
        G.drawCat(c, 700, 442, { who: 'circe', pose: 'sit', scale: 3, t });
        G.drawCat(c, 830, 442, { who: 'aspen', pose: 'sit', scale: 3, t: t + 1.7, facing: -1 });
        G.drawRoll(c, 640, 425, { scale: 2, t });
        drawSnow(c, snow);
        // title
        const ty = 70 + Math.sin(t * 1.5) * 4;
        G.text('ROLLS', W / 2, ty, { size: 48, align: 'center', color: '#ffd23f', shadowColor: '#7a3b00' });
        G.text('& RECKONING', W / 2, ty + 62, { size: 32, align: 'center', color: '#ffffff', shadowColor: '#2a2f6b' });
        G.text('A Christmas quest for ' + CFG.playerName, W / 2, ty + 112, { size: 12, align: 'center', color: '#c8cde8' });
        menuList(c, items(), sel, W / 2, 240);
        G.text('Arrows/WASD move  Space/Z jump  X/J action  C/Shift dash  Esc pause  M mute', W / 2, 516, { size: 8, align: 'center', color: '#8890c0' });
      }
    };
  }

  // ======================================================= DIFFICULTY
  const DIFF_INFO = [
    ['supereasy', ['Made for 6-year-olds!', 'Super slow &', 'forgiving.', 'Hard to lose.', 'Skip anytime!']],
    ['easy', ['Relaxed and fun.', 'Lots of checkpoints,', 'extra health.', 'Skip a world after', '3 deaths.']],
    ['normal', ['Genuinely', 'challenging.', 'The way it was', 'meant to be played.']],
    ['hard', ['For a real gamer.', 'Fewer checkpoints,', 'faster, smarter', 'enemies.']],
    ['steel', ['Brutal.', 'Die once and the', 'WHOLE WORLD', 'restarts.', 'Good luck.']]
  ];
  function DifficultyScene() {
    let sel = 2; const snow = makeSnow(60); let t = 0;
    return {
      update(dt) {
        t += dt; updSnow(snow, dt);
        if (I.pressed('left')) { sel = (sel + 4) % 5; G.sfx('select'); }
        if (I.pressed('right')) { sel = (sel + 1) % 5; G.sfx('select'); }
        if (I.pressed('back')) { G.sfx('back'); G.fade(() => G.setScene(TitleScene())); return; }
        if (I.pressed('confirm')) {
          G.sfx('confirm'); G.state = G.newState(DIFF_INFO[sel][0]); G.save();
          G.fade(() => G.setScene(StoryScene()));
        }
      },
      draw(c) {
        nightSky(c); drawSnow(c, snow);
        G.text('CHOOSE YOUR DIFFICULTY', W / 2, 50, { size: 22, align: 'center', color: '#ffffff' });
        const w = 172, gap = 12, startX = 26;
        DIFF_INFO.forEach(([id, lines], i) => {
          const d = G.DIFFS[id]; const x = startX + i * (w + gap), y = 120, h = 300; const on = i === sel;
          c.fillStyle = on ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.35)'; c.fillRect(x, y - (on ? 8 : 0), w, h);
          c.fillStyle = d.color; c.fillRect(x, y - (on ? 8 : 0), w, 6);
          if (on) { c.strokeStyle = d.color; c.lineWidth = 3; c.strokeRect(x, y - 8, w, h); }
          const yy = y - (on ? 8 : 0);
          G.text(d.label.toUpperCase(), x + w / 2, yy + 26, { size: d.label.length > 6 ? 12 : 15, align: 'center', color: d.color });
          lines.forEach((l, j) => G.text(l, x + w / 2, yy + 80 + j * 24, { size: l.length > 18 ? 7 : 8, align: 'center', color: '#e0e4f8' }));
        });
        G.text('\u2190 \u2192 choose    Enter select    Esc back', W / 2, 470, { size: 10, align: 'center', color: '#8890c0' });
      }
    };
  }

  // ======================================================= STORY INTRO
  function StoryScene() {
    const panels = [
      'Christmas Eve. The house is quiet. Everyone is asleep...',
      '...everyone except Circe and Aspen.',
      "On the table sits Dad's Christmas card for " + CFG.playerName + '.',
      'CRASH! The cats knock it flying. It tears into FIVE glowing pieces...',
      '...that tumble into five strange worlds.',
      CFG.playerName + ' zips up his fleece, grabs a roll for the road, and heads out to get them back.'
    ];
    let p = 0, chars = 0, t = 0; const pieces = []; const parts = new G.Particles();
    return {
      enter() { G.music.play('story'); },
      update(dt) {
        t += dt; chars += dt * 40; parts.update(dt);
        if (p === 3 && pieces.length === 0) {
          G.sfx('break'); G.shake(6, 0.3);
          for (let i = 0; i < 5; i++) pieces.push({ x: 480, y: 300, vx: G.rand(-260, 260), vy: G.rand(-380, -200), r: 0 });
          parts.emit(480, 300, { count: 40, color: ['#ffd23f', '#fff', '#e84a5f'], speed: 300, gravity: 400 });
        }
        for (const pc of pieces) { pc.vy += 500 * dt; pc.x += pc.vx * dt; pc.y += pc.vy * dt; pc.r += dt * 6; }
        if (I.pressed('confirm') || I.pressed('action')) {
          const full = panels[p].length;
          if (chars < full) chars = full;
          else { p++; chars = 0; G.sfx('select'); if (p >= panels.length) { G.fade(() => G.flow.startWorld(0)); p = panels.length - 1; } }
        }
        if (I.pressed('pause')) G.fade(() => G.flow.startWorld(0));
        if (Math.floor(chars) % 3 === 0 && chars < panels[p].length) {}
      },
      draw(c) {
        // living room
        c.fillStyle = '#1a1530'; c.fillRect(0, 0, W, H);
        c.fillStyle = '#2b2348'; c.fillRect(0, 0, W, 360);
        c.fillStyle = '#3b2a20'; c.fillRect(0, 360, W, 180);
        // window with snow
        c.fillStyle = '#0b1030'; c.fillRect(620, 80, 200, 160); c.fillStyle = '#5a4a3a'; c.fillRect(615, 75, 210, 6); c.fillRect(615, 240, 210, 6); c.fillRect(717, 80, 6, 160);
        c.fillStyle = '#fff'; for (let i = 0; i < 20; i++) c.fillRect(625 + ((i * 47 + t * 20) % 190), 85 + ((i * 29 + t * 30) % 150), 2, 2);
        // tree with lights
        for (let i = 0; i < 6; i++) { c.fillStyle = '#1f6b3a'; c.fillRect(170 - (60 - i * 9), 150 + i * 36, (60 - i * 9) * 2, 40); }
        for (let i = 0; i < 14; i++) { c.fillStyle = Math.sin(t * 3 + i) > 0 ? ['#e84a5f', '#ffd23f', '#5fb8e8'][i % 3] : '#fff'; c.fillRect(120 + (i * 37) % 100, 170 + (i * 53) % 190, 6, 6); }
        c.fillStyle = '#ffd23f'; c.fillRect(162, 134, 16, 16);
        // table
        c.fillStyle = '#6b4a2b'; c.fillRect(380, 330, 200, 14); c.fillRect(395, 344, 12, 60); c.fillRect(553, 344, 12, 60);
        if (p < 3) { c.fillStyle = '#c0392b'; c.fillRect(455, 300, 50, 30); c.fillStyle = '#ffd23f'; c.fillRect(476, 300, 8, 30); }
        // cats
        if (p === 0) { G.drawCat(c, 300, 420, { who: 'circe', pose: 'sleep', t, scale: 3 }); G.drawCat(c, 680, 420, { who: 'aspen', pose: 'sleep', t: t + 1, scale: 3 }); }
        else if (p < 3) { G.drawCat(c, 420 + Math.min(1, t) * 0, 330, { who: 'circe', pose: 'sit', t, scale: 3 }); G.drawCat(c, 545, 330, { who: 'aspen', pose: 'sit', t, scale: 3, facing: -1 }); }
        else { G.drawCat(c, 300, 420, { who: 'circe', pose: 'sit', t, scale: 3 }); G.drawCat(c, 690, 420, { who: 'aspen', pose: 'sit', t, scale: 3, facing: -1 }); }
        for (const pc of pieces) {
          c.save(); c.translate(pc.x, pc.y); c.rotate(pc.r); c.fillStyle = '#ffd23f'; c.globalAlpha = 0.4; c.fillRect(-14, -18, 28, 36); c.globalAlpha = 1;
          c.fillStyle = '#c0392b'; c.fillRect(-9, -12, 18, 24); c.restore();
        }
        if (p === 5) G.drawRyan(c, 480, 430, { scale: 3, t, state: 'idle' });
        parts.draw(c);
        // text box
        c.fillStyle = 'rgba(0,0,0,0.8)'; c.fillRect(40, 440, W - 80, 80);
        const txt = panels[p].slice(0, Math.floor(chars));
        G.wrapText(txt, W - 120, 14).forEach((l, i) => G.text(l, 60, 456 + i * 22, { size: 14 }));
        G.text('Enter \u25B6', W - 60, 500, { size: 8, align: 'right', color: '#8890c0' });
      }
    };
  }

  // ======================================================= WORLD INTRO CARD
  function WorldIntroScene(i) {
    const def = G.worlds[i]; let t = 0;
    return {
      update(dt) { t += dt; if (t > 0.4 && I.pressed('confirm')) { G.sfx('confirm'); G.fade(() => G.flow.enterWorld(i)); } if (I.pressed('back')) { G.fade(() => G.setScene(TitleScene())); } },
      draw(c) {
        c.fillStyle = (def && def.color) || '#101020'; c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, W, H);
        G.text('WORLD ' + (i + 1) + ' / 5', W / 2, 60, { size: 14, align: 'center', color: '#ffd23f' });
        G.text(def ? def.name.toUpperCase() : 'WORLD ' + (i + 1), W / 2, 100, { size: 32, align: 'center' });
        if (def && def.subtitle) G.text(def.subtitle, W / 2, 150, { size: 11, align: 'center', color: '#c8cde8' });
        G.text('CONTROLS', W / 2, 210, { size: 12, align: 'center', color: '#ffd23f' });
        ((def && def.controls) || []).forEach((l, j) => G.text(l, W / 2, 240 + j * 26, { size: 11, align: 'center', color: '#ffffff' }));
        if (Math.floor(t * 2) % 2 === 0) G.text('Press Enter to begin', W / 2, 480, { size: 12, align: 'center', color: '#ffe066' });
        // card pieces
        for (let k = 0; k < 5; k++) { c.fillStyle = k < i ? '#c0392b' : 'rgba(255,255,255,0.15)'; c.fillRect(W / 2 - 75 + k * 31, 440, 26, 18); }
      }
    };
  }

  // ======================================================= WORLD WRAPPER (runs a world, handles pause)
  function WorldRunScene(i) {
    const def = G.worlds[i]; let inner = null;
    return {
      enter() { inner = def.create(); if (inner.enter) inner.enter(); },
      exit() { if (inner && inner.exit) inner.exit(); },
      update(dt) {
        if (I.pressed('pause')) { G.sfx('pause'); G.overlay = PauseOverlay(i); return; }
        G.world.time += dt; G.state.elapsed += dt;
        inner.update(dt);
      },
      draw(c) { inner.draw(c); },
      drawUI(c) { if (inner.drawUI) inner.drawUI(c); if (def.hud !== false) G.drawHUD(c); }
    };
  }

  // placeholder world when a world file is not ready yet
  function placeholderWorld(i) {
    return { index: i, id: 'todo' + i, name: 'World ' + (i + 1) + ' (coming soon)', subtitle: 'Under construction', controls: ['Enter: finish world'],
      create: () => ({ update() { if (I.pressed('confirm')) G.completeWorld(); }, draw(c) { c.fillStyle = '#222'; c.fillRect(0, 0, W, H); G.text('Under construction - press Enter', W / 2, H / 2, { size: 14, align: 'center' }); } }) };
  }

  // ======================================================= PAUSE
  function PauseOverlay(i) {
    let sel = 0;
    const items = () => { const a = ['Resume', 'Restart World']; if (G.canSkip()) a.push('Skip World'); a.push('Sound: ' + (G.audio.muted ? 'OFF' : 'ON')); a.push('Quit to Title'); return a; };
    return {
      update() {
        const it = items();
        if (I.pressed('pause')) { G.overlay = null; return; }
        if (I.pressed('up')) { sel = (sel + it.length - 1) % it.length; G.sfx('select'); }
        if (I.pressed('down')) { sel = (sel + 1) % it.length; G.sfx('select'); }
        if (I.pressed('confirm') || I.pressed('action')) {
          const ch = it[sel]; G.sfx('confirm');
          if (ch === 'Resume') G.overlay = null;
          else if (ch === 'Restart World') G.flow.restartWorld();
          else if (ch === 'Skip World') { G.overlay = null; G.flow.completeWorld(true); }
          else if (ch.startsWith('Sound')) G.audio.toggleMute();
          else if (ch === 'Quit to Title') { G.save(); G.fade(() => G.setScene(TitleScene())); }
          I.consume();
        }
      },
      draw(c) {
        c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(0, 0, W, H);
        G.text('PAUSED', W / 2, 120, { size: 28, align: 'center', color: '#ffd23f' });
        menuList(c, items(), sel, W / 2, 200);
        const def = G.worlds[i];
        ((def && def.controls) || []).forEach((l, j) => G.text(l, W / 2, 400 + j * 18, { size: 8, align: 'center', color: '#8890c0' }));
      }
    };
  }

  // ======================================================= PIECE RECOVERED
  function PieceScene(i, skipped) {
    let t = 0; const parts = new G.Particles();
    return {
      enter() { G.music.stop(); G.sfx('piece'); },
      update(dt) {
        t += dt; parts.update(dt);
        if (Math.random() < 0.3) parts.emit(G.rand(0, W), -10, { count: 1, color: ['#ffd23f', '#e84a5f', '#5fb8e8', '#6fd36f'], speed: 60, angle: Math.PI / 2, spread: 0.6, gravity: 60, life: 6, size: 5, shrink: false });
        if (t > 1 && I.pressed('confirm')) { G.sfx('confirm'); G.fade(() => (i + 1 < 5 ? G.flow.startWorld(i + 1) : G.flow.startCard())); }
      },
      draw(c) {
        nightSky(c, '#1a0b2e', '#3b1f5c');
        parts.draw(c);
        G.text(skipped ? 'WORLD SKIPPED' : 'CARD PIECE RECOVERED!', W / 2, 60, { size: 24, align: 'center', color: '#ffd23f' });
        // card assembling
        const cx = W / 2 - 150, cy = 120;
        for (let k = 0; k < 5; k++) {
          const got = k <= i; const pop = k === i ? Math.max(0, 1 - t * 2) * 30 : 0;
          c.fillStyle = got ? '#c0392b' : 'rgba(255,255,255,0.1)'; c.fillRect(cx + k * 60, cy - pop, 58, 160);
          if (got) { c.fillStyle = '#ffd23f'; c.fillRect(cx + k * 60, cy + 70 - pop, 58, 10); }
        }
        if (i >= 0) { c.fillStyle = '#1f6b3a'; c.fillRect(cx + 126, cy + 30 - (i === 2 ? Math.max(0, 1 - t * 2) * 30 : 0), 48, 30); }
        G.text((i + 1) + ' / 5', W / 2, 300, { size: 16, align: 'center' });
        const w = G.world;
        const lines = ['Rolls found: ' + w.rolls, 'Golden roll: ' + (w.golden ? 'YES!' : 'not found'), 'Deaths: ' + w.deaths, 'Time: ' + fmtTime(w.time)];
        lines.forEach((l, j) => G.text(l, W / 2, 345 + j * 26, { size: 12, align: 'center', color: '#e0e4f8' }));
        if (t > 1 && Math.floor(t * 2) % 2 === 0) G.text(i < 4 ? 'Press Enter for the next world' : 'Press Enter...', W / 2, 490, { size: 12, align: 'center', color: '#ffe066' });
      }
    };
  }
  function fmtTime(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  G.fmtTime = fmtTime;

  // ======================================================= WORLD SELECT (after beating the game)
  function WorldSelectScene() {
    let sel = 0; const snow = makeSnow(60);
    const items = () => [...[0, 1, 2, 3, 4].map((k) => (k + 1) + '. ' + (G.worlds[k] ? G.worlds[k].name : '?')), 'The Christmas Card', 'Back'];
    return {
      update(dt) {
        updSnow(snow, dt); const it = items();
        if (I.pressed('up')) { sel = (sel + it.length - 1) % it.length; G.sfx('select'); }
        if (I.pressed('down')) { sel = (sel + 1) % it.length; G.sfx('select'); }
        if (I.pressed('back')) { G.fade(() => G.setScene(TitleScene())); }
        if (I.pressed('confirm')) {
          G.sfx('confirm');
          if (sel < 5) { G.flow.singleWorld = true; G.fade(() => G.flow.startWorld(sel)); }
          else if (sel === 5) G.fade(() => G.flow.startCard());
          else G.fade(() => G.setScene(TitleScene()));
        }
      },
      draw(c) { nightSky(c); drawSnow(c, snow); G.text('WORLD SELECT', W / 2, 60, { size: 24, align: 'center', color: '#ffd23f' }); menuList(c, items(), sel, W / 2, 140, { size: 14 }); }
    };
  }

  // ======================================================= FLOW
  G.flow = {
    singleWorld: false,
    startWorld(i) {
      if (!G.worlds[i]) G.worlds[i] = placeholderWorld(i);
      G.state.worldIndex = i; G.save();
      G.setScene(WorldIntroScene(i));
    },
    enterWorld(i) {
      G.world = { index: i, rolls: 0, deaths: G.world.index === i ? G.world.deaths : 0, golden: false, time: G.world.index === i ? G.world.time : 0 };
      G.overlay = null;
      G.setScene(WorldRunScene(i));
    },
    restartWorld() {
      const i = G.world.index;
      G.fade(() => { G.world.rolls = 0; G.world.golden = false; G.overlay = null; G.setScene(WorldRunScene(i)); }, 0.3);
    },
    completeWorld(skipped) {
      const i = G.world.index;
      G.state.rolls += G.world.rolls;
      if (G.world.golden) G.state.golden[i] = true;
      G.state.worldStats[i] = { rolls: G.world.rolls, deaths: G.world.deaths, time: G.world.time, skipped: !!skipped };
      G.state.worldIndex = i + 1; G.save();
      if (G.flow.singleWorld) { G.flow.singleWorld = false; G.fade(() => G.setScene(WorldSelectScene())); return; }
      G.fade(() => G.setScene(PieceScene(i, skipped)), 0.6, '#ffffff');
    },
    startCard() {
      G.state.beaten = true; G.save(); G.music.stop();
      if (G.cardCreate) G.setScene(G.cardCreate());
      else G.setScene({ update() { if (I.pressed('confirm')) G.fade(() => G.setScene(TitleScene())); }, draw(c) { c.fillStyle = '#300'; c.fillRect(0, 0, W, H); G.text('Merry Christmas, ' + CFG.playerName + '!', W / 2, H / 2, { size: 20, align: 'center' }); } });
    },
    toTitle() { G.fade(() => G.setScene(TitleScene())); }
  };
  G.scenes = { TitleScene, DifficultyScene, StoryScene, WorldSelectScene };

  // ======================================================= MUSIC (title + story)
  G.music.define('title', { bpm: 96, channels: [
    { wave: 'triangle', vol: 0.09, notes: 'E5 - D5 C5 D5 - E5 - G5 - E5 - D5 - - - C5 - D5 E5 G5 - A5 - G5 - E5 - D5 - - - E5 - D5 C5 D5 - E5 - G5 - A5 - C6 - B5 A5 G5 - E5 - D5 - C5 - - - - -' },
    { wave: 'square', vol: 0.035, notes: 'C4 . G4 . E4 . G4 . A3 . E4 . C4 . E4 . F3 . C4 . A3 . C4 . G3 . D4 . B3 . D4 .' },
    { wave: 'noise', vol: 0.03, notes: 'h . h . h . h h' }
  ] });
  G.music.define('story', { bpm: 72, channels: [
    { wave: 'sine', vol: 0.09, notes: 'G4 - - A4 G4 - E4 - - - - - G4 - - A4 G4 - E4 - - - - - D5 - - - D5 - B4 - - - - - C5 - - - C5 - G4 - - - - -' },
    { wave: 'triangle', vol: 0.06, notes: 'C3 - - - - - C3 - - - - - C3 - - - - - C3 - - - - - G2 - - - - - G2 - - - - - C3 - - - - - C3 - - - - -' }
  ] });

  // ======================================================= BOOT
  function boot() {
    const q = new URLSearchParams(location.search);
    if (q.get('diff')) G.state = G.newState(q.get('diff'));
    if (q.get('world')) { const i = parseInt(q.get('world')) - 1; G.world.index = -1; G.flow.startWorld(i); if (q.get('skipintro')) G.flow.enterWorld(i); }
    else if (q.get('card')) G.flow.startCard();
    else G.setScene(TitleScene());
    G.start();
  }
  const go = () => (document.fonts && document.fonts.load ? document.fonts.load('16px "Press Start 2P"').then(boot, boot) : boot());
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
