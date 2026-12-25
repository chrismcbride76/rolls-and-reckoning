// =====================================================================
//  ROLLS & RECKONING — core engine (global namespace G)
//  Canvas 960x540, fixed 60Hz update, input, audio/music, sprites,
//  particles, HUD, scene manager, save system, difficulty.
// =====================================================================
(function () {
  const G = (window.G = {});
  const CFG = window.CONFIG;
  G.CONFIG = CFG;
  G.W = 960; G.H = 540;
  G.FONT = '"Press Start 2P", "Courier New", monospace';

  const canvas = document.getElementById('game');
  canvas.width = G.W; canvas.height = G.H;
  const ctx = (G.ctx = canvas.getContext('2d'));
  ctx.imageSmoothingEnabled = false;
  G.canvas = canvas;
  function resize() {
    const s = Math.min(innerWidth / G.W, innerHeight / G.H);
    canvas.style.width = Math.floor(G.W * s) + 'px';
    canvas.style.height = Math.floor(G.H * s) + 'px';
    G.screenScale = s;
  }
  addEventListener('resize', resize); resize();

  // ------------------------------------------------------------ utils
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  G.choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  G.approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
  G.aabb = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  G.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

  G.rect = (x, y, w, h, color, c = G.ctx) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // text: o = {size, color, align:'left'|'center'|'right', shadow:true, shadowColor, ctx, alpha, baseline}
  G.text = (str, x, y, o = {}) => {
    const c = o.ctx || G.ctx;
    const size = o.size || 16;
    c.save();
    if (o.alpha != null) c.globalAlpha = o.alpha;
    c.font = `${size}px ${G.FONT}`;
    c.textAlign = o.align || 'left';
    c.textBaseline = o.baseline || 'top';
    if (o.shadow !== false) {
      c.fillStyle = o.shadowColor || 'rgba(0,0,0,0.75)';
      const d = Math.max(1, Math.round(size / 8));
      c.fillText(str, Math.round(x + d), Math.round(y + d));
    }
    c.fillStyle = o.color || '#fff';
    c.fillText(str, Math.round(x), Math.round(y));
    c.restore();
  };
  G.wrapText = (str, maxWidth, size) => {
    const c = G.ctx; c.save(); c.font = `${size}px ${G.FONT}`;
    const words = String(str).split(' '); const lines = []; let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (c.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    c.restore(); return lines;
  };
  G.measure = (str, size) => { const c = G.ctx; c.save(); c.font = `${size}px ${G.FONT}`; const w = c.measureText(str).width; c.restore(); return w; };

  // ------------------------------------------------------------ input
  const KEYMAP = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    jump: ['Space', 'KeyZ'], action: ['KeyX', 'KeyJ'], dash: ['KeyC', 'KeyK', 'ShiftLeft', 'ShiftRight'],
    pause: ['Escape', 'KeyP'], confirm: ['Enter', 'Space', 'KeyZ'], back: ['Escape', 'Backspace'], mute: ['KeyM']
  };
  G.KEYMAP = KEYMAP;
  const keys = {}; let queued = new Set(); let tickPressed = new Set(); let queuedUp = new Set(); let tickReleased = new Set();
  addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    G.audio.init();
    if (!e.repeat) queued.add(e.code);
    keys[e.code] = true;
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; queuedUp.add(e.code); });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  addEventListener('mousedown', () => G.audio.init());
  G.input = {
    down: (a) => KEYMAP[a].some((k) => keys[k]),
    pressed: (a) => KEYMAP[a].some((k) => tickPressed.has(k)),
    released: (a) => KEYMAP[a].some((k) => tickReleased.has(k)),
    keyDown: (code) => !!keys[code],
    keyPressed: (code) => tickPressed.has(code),
    axisX: () => (G.input.down('right') ? 1 : 0) - (G.input.down('left') ? 1 : 0),
    axisY: () => (G.input.down('down') ? 1 : 0) - (G.input.down('up') ? 1 : 0),
    consume: () => { tickPressed = new Set(); } // swallow presses for the rest of this tick
  };
  function beginTick() { tickPressed = queued; queued = new Set(); tickReleased = queuedUp; queuedUp = new Set(); }
  function endTick() { tickPressed = new Set(); tickReleased = new Set(); }

  // ------------------------------------------------------------ audio
  const A = (G.audio = { ctx: null, muted: localStorage.getItem('rnr_muted') === '1' });
  A.init = () => {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    try {
      A.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { return; }
    A.master = A.ctx.createGain(); A.master.gain.value = A.muted ? 0 : 0.55; A.master.connect(A.ctx.destination);
    A.sfxBus = A.ctx.createGain(); A.sfxBus.gain.value = 1; A.sfxBus.connect(A.master);
    A.musicBus = A.ctx.createGain(); A.musicBus.gain.value = 0.55; A.musicBus.connect(A.master);
    const len = A.ctx.sampleRate; const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noiseBuf = buf;
    if (G.music._pending) { const p = G.music._pending; G.music._pending = null; G.music.play(p, { restart: true }); }
  };
  A.setMuted = (m) => { A.muted = m; localStorage.setItem('rnr_muted', m ? '1' : '0'); if (A.master) A.master.gain.value = m ? 0 : 0.55; };
  A.toggleMute = () => A.setMuted(!A.muted);
  // tone: {type, f, f2, dur, vol, delay, bus, attack, at}
  A.tone = (o) => {
    if (!A.ctx) return;
    const t = (o.at != null ? o.at : A.ctx.currentTime) + (o.delay || 0);
    const dur = o.dur || 0.1; const vol = o.vol == null ? 0.15 : o.vol;
    const osc = A.ctx.createOscillator(); const g = A.ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(Math.max(1, o.f || 440), t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.bus === 'music' ? A.musicBus : A.sfxBus);
    osc.start(t); osc.stop(t + dur + 0.05);
  };
  // noise: {dur, vol, f, filter:'lowpass'|'highpass'|'bandpass', delay, bus, at, f2}
  A.noise = (o) => {
    if (!A.ctx) return;
    const t = (o.at != null ? o.at : A.ctx.currentTime) + (o.delay || 0);
    const dur = o.dur || 0.1; const vol = o.vol == null ? 0.15 : o.vol;
    const src = A.ctx.createBufferSource(); src.buffer = A.noiseBuf; src.loop = true;
    const filt = A.ctx.createBiquadFilter(); filt.type = o.filter || 'lowpass'; filt.frequency.setValueAtTime(o.f || 2000, t);
    if (o.f2) filt.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = A.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt); filt.connect(g); g.connect(o.bus === 'music' ? A.musicBus : A.sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  };
  const arp = (freqs, step, o = {}) => freqs.forEach((f, i) => A.tone({ type: o.type || 'square', f, dur: o.dur || step * 1.5, vol: o.vol || 0.12, delay: i * step }));
  const SFX = {
    jump: () => A.tone({ type: 'square', f: 280, f2: 560, dur: 0.12, vol: 0.1 }),
    doublejump: () => A.tone({ type: 'square', f: 420, f2: 840, dur: 0.12, vol: 0.1 }),
    dash: () => { A.noise({ dur: 0.2, vol: 0.18, f: 2500, filter: 'highpass' }); A.tone({ type: 'sawtooth', f: 700, f2: 200, dur: 0.15, vol: 0.06 }); },
    roll: () => { A.tone({ type: 'square', f: 880, dur: 0.07, vol: 0.1 }); A.tone({ type: 'square', f: 1320, dur: 0.12, vol: 0.1, delay: 0.07 }); },
    golden: () => arp([660, 880, 1100, 1320, 1760], 0.07, { type: 'triangle', vol: 0.18 }),
    slash: () => A.noise({ dur: 0.09, vol: 0.22, f: 3000, filter: 'bandpass' }),
    hit: () => { A.tone({ type: 'square', f: 220, f2: 80, dur: 0.1, vol: 0.15 }); A.noise({ dur: 0.06, vol: 0.15, f: 1500 }); },
    hurt: () => A.tone({ type: 'sawtooth', f: 400, f2: 90, dur: 0.28, vol: 0.16 }),
    die: () => { A.tone({ type: 'square', f: 500, f2: 50, dur: 0.55, vol: 0.15 }); A.noise({ dur: 0.45, vol: 0.2, f: 900 }); },
    mine: () => { A.noise({ dur: 0.06, vol: 0.18, f: 1200, filter: 'bandpass' }); A.tone({ type: 'triangle', f: 160, dur: 0.05, vol: 0.12 }); },
    break: () => A.noise({ dur: 0.16, vol: 0.25, f: 1600, f2: 300 }),
    boost: () => A.noise({ dur: 0.25, vol: 0.12, f: 700, filter: 'bandpass' }),
    goal: () => { arp([523, 659, 784, 1047, 1319], 0.08, { vol: 0.14 }); A.noise({ dur: 0.8, vol: 0.12, f: 3000, filter: 'highpass' }); },
    select: () => A.tone({ type: 'square', f: 660, dur: 0.05, vol: 0.08 }),
    confirm: () => { A.tone({ type: 'square', f: 660, dur: 0.06, vol: 0.1 }); A.tone({ type: 'square', f: 990, dur: 0.12, vol: 0.1, delay: 0.06 }); },
    back: () => A.tone({ type: 'square', f: 440, f2: 330, dur: 0.1, vol: 0.08 }),
    checkpoint: () => arp([523, 659, 784, 1047], 0.08, { type: 'triangle', vol: 0.16 }),
    explode: () => { A.noise({ dur: 0.6, vol: 0.35, f: 700, f2: 100 }); A.tone({ type: 'sine', f: 120, f2: 30, dur: 0.5, vol: 0.25 }); },
    bounce: () => A.tone({ type: 'triangle', f: 200, f2: 500, dur: 0.1, vol: 0.14 }),
    land: () => A.noise({ dur: 0.05, vol: 0.08, f: 500 }),
    craft: () => arp([392, 523, 659, 784, 1047], 0.06, { type: 'triangle', vol: 0.15 }),
    meow: () => { A.tone({ type: 'triangle', f: 600, f2: 950, dur: 0.15, vol: 0.12 }); A.tone({ type: 'triangle', f: 950, f2: 500, dur: 0.25, vol: 0.12, delay: 0.14 }); },
    talk: () => A.tone({ type: 'square', f: G.rand(300, 480), dur: 0.035, vol: 0.04 }),
    pause: () => A.tone({ type: 'triangle', f: 440, dur: 0.08, vol: 0.1 }),
    heal: () => arp([440, 554, 659, 880], 0.05, { type: 'sine', vol: 0.15 }),
    piece: () => arp([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.09, { type: 'triangle', vol: 0.18 }),
    portal: () => A.tone({ type: 'sine', f: 200, f2: 1200, dur: 0.4, vol: 0.12 }),
    crumble: () => A.noise({ dur: 0.3, vol: 0.12, f: 800, f2: 200 }),
    spring: () => A.tone({ type: 'square', f: 150, f2: 900, dur: 0.18, vol: 0.12 }),
    whistle: () => { A.tone({ type: 'sine', f: 2200, dur: 0.15, vol: 0.12 }); A.tone({ type: 'sine', f: 2200, dur: 0.4, vol: 0.12, delay: 0.2 }); },
    horn: () => { A.tone({ type: 'sawtooth', f: 330, dur: 0.25, vol: 0.08 }); A.tone({ type: 'sawtooth', f: 415, dur: 0.25, vol: 0.06 }); }
  };
  G.SFX = SFX;
  G.sfx = (name) => { if (SFX[name]) SFX[name](); };

  // ------------------------------------------------------------ music
  // song = { bpm, div (steps per beat, default 2), loop (default true),
  //          channels: [{ wave:'square'|'triangle'|'sawtooth'|'sine'|'noise', vol, notes:'C4 - E4 . G4 ...' }] }
  // tokens: note (C4, F#5, Bb3) | '.' rest | '-' hold previous.  noise channel: k=kick s=snare h=hat
  const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function noteFreq(tok) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(tok); if (!m) return null;
    let n = NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const midi = (parseInt(m[3]) + 1) * 12 + n;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  G.noteFreq = noteFreq;
  const M = (G.music = { songs: {}, current: null, name: null, timer: null, startTime: 0, step: 0, nextTime: 0 });
  M.define = (name, song) => {
    const div = song.div || 2;
    const chans = song.channels.map((ch) => {
      const toks = ch.notes.trim().split(/\s+/);
      const ev = toks.map((t, i) => {
        if (t === '.' || t === '-') return null;
        let len = 1; while (toks[(i + len) % toks.length] === '-' && len < toks.length) len++;
        return { tok: t, len, f: ch.wave === 'noise' ? null : noteFreq(t) };
      });
      return { ...ch, toks, ev };
    });
    const maxLen = Math.max(...chans.map((c) => c.toks.length));
    M.songs[name] = { ...song, div, chans, maxLen, stepDur: 60 / song.bpm / div };
  };
  function schedStep(song, s, t) {
    for (const ch of song.chans) {
      const e = ch.ev[s % ch.toks.length]; if (!e) continue;
      const vol = ch.vol == null ? 0.06 : ch.vol;
      if (ch.wave === 'noise') {
        if (e.tok === 'k') A.tone({ type: 'sine', f: 160, f2: 40, dur: 0.16, vol: vol * 3, at: t, bus: 'music' });
        else if (e.tok === 's') A.noise({ dur: 0.12, vol: vol * 1.6, f: 1800, filter: 'bandpass', at: t, bus: 'music' });
        else if (e.tok === 'h') A.noise({ dur: 0.04, vol: vol * 0.8, f: 7000, filter: 'highpass', at: t, bus: 'music' });
      } else if (e.f) {
        A.tone({ type: ch.wave || 'square', f: e.f, dur: e.len * song.stepDur * 0.92, vol, at: t, bus: 'music', attack: 0.01 });
      }
    }
  }
  M.play = (name, o = {}) => {
    if (M.name === name && M.current && !o.restart) return;
    M.stop();
    if (!A.ctx) { M._pending = name; M.name = name; return; }
    const song = M.songs[name]; if (!song) return;
    M.current = song; M.name = name; M.step = 0;
    M.startTime = A.ctx.currentTime + 0.06; M.nextTime = M.startTime;
    M.timer = setInterval(() => {
      if (!M.current || !A.ctx) return;
      while (M.nextTime < A.ctx.currentTime + 0.15) {
        if (!song.loop && song.loop !== undefined && M.step >= song.maxLen) { M.stop(); return; }
        schedStep(song, M.step, M.nextTime);
        M.step++; M.nextTime += song.stepDur;
      }
    }, 25);
  };
  M.stop = () => { if (M.timer) clearInterval(M.timer); M.timer = null; M.current = null; M.name = null; M._pending = null; };
  M.time = () => (A.ctx && M.current ? A.ctx.currentTime - M.startTime : 0); // seconds since song start (for rhythm sync)

  // ------------------------------------------------------------ sprites
  const spriteCache = {};
  // rows: array of strings, palette: {char: color}, '.' or ' ' = transparent
  G.makeSprite = (key, rows, palette) => {
    if (key && spriteCache[key]) return spriteCache[key];
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.' || ch === ' ' || !palette[ch]) continue; c.fillStyle = palette[ch]; c.fillRect(x, y, 1, 1); } });
    if (key) spriteCache[key] = cv; return cv;
  };
  // draw a sprite canvas with its bottom-center at (x,y)
  G.drawSprite = (c, spr, x, y, scale = 2, flip = false) => {
    c.save(); c.imageSmoothingEnabled = false;
    const w = spr.width * scale, h = spr.height * scale;
    if (flip) { c.translate(Math.round(x), 0); c.scale(-1, 1); c.drawImage(spr, Math.round(-w / 2), Math.round(y - h), w, h); }
    else c.drawImage(spr, Math.round(x - w / 2), Math.round(y - h), w, h);
    c.restore();
  };

  // ---- Ryan. Feet at (x,y) bottom-center. Body is 12x22 units * scale (default 2 => 24x44 px).
  // o = {facing:1|-1, state:'idle'|'run'|'jump'|'fall'|'climb'|'dash'|'attack'|'crouch', t:seconds, scale, hairColor, alpha, flash}
  G.drawRyan = (c, x, y, o = {}) => {
    const s = o.scale || 2, f = o.facing || 1, st = o.state || 'idle', t = o.t || 0;
    const C = CFG.ryan.colors;
    const hair = o.hairColor || C.hair, hairD = o.hairDark || C.hairDark;
    c.save(); if (o.alpha != null) c.globalAlpha = o.alpha;
    let bob = 0, lb = 0, lf = 0, armDy = 0, armDx = 0, legLift = 0;
    if (st === 'run') {
      const ph = Math.floor(t * 12) % 4;
      lb = [-2, 0, 2, 0][ph]; lf = [2, 0, -2, 0][ph]; bob = ph % 2 ? -1 : 0; armDx = [1, 0, -1, 0][ph];
    } else if (st === 'jump') { lb = -1; lf = 1; legLift = 2; armDy = -3; }
    else if (st === 'fall') { lb = -1; lf = 1; armDy = -2; }
    else if (st === 'idle') { bob = Math.floor(t * 2) % 2 ? 0 : 0; }
    else if (st === 'crouch') { bob = 3; }
    else if (st === 'dash') { lb = -2; lf = 1; armDx = -2; }
    const P = (px, py, w, h, col) => {
      const rx = f > 0 ? px : 12 - px - w;
      c.fillStyle = o.flash ? '#ffffff' : col;
      c.fillRect(Math.round(x + (rx - 6) * s), Math.round(y + (py - 22) * s), w * s, h * s);
    };
    const B = bob;
    // back arm
    if (st === 'climb') P(2, 6 + B, 2, 6, C.hoodDark); else P(2 - armDx, 9 + B, 2, 6, C.hoodDark);
    // legs
    P(4 + lb, 16, 2, 5 - legLift, C.pantsDark); P(4 + lb, 21 - legLift, 3, 1, C.shoe);
    P(6 + lf, 16, 2, 5 - legLift, C.pants); P(6 + lf, 21 - legLift, 3, 1, C.shoe); P(6 + lf, 21 - legLift, 3, 1, C.shoe);
    P(4, 15 + Math.max(0, B - 1), 4, 2, C.pants);
    // torso (R1-style fleece with grid texture + half zip)
    P(3, 8 + B, 6, 8 - Math.max(0, B - 1), C.hood);
    P(4, 8 + B, 4, 1, C.hoodLight);
    P(8, 9 + B, 1, 3, C.zip);
    P(4, 11 + B, 1, 1, C.hoodLight); P(6, 13 + B, 1, 1, C.hoodLight); P(4, 14 + B, 1, 1, C.hoodLight); P(6, 10 + B, 1, 1, C.hoodLight);
    // head
    P(5, 7 + B, 2, 1, C.skin);
    P(3, 2 + B, 6, 6, C.skin);
    P(8, 4 + B, 1, 2, C.eye);
    P(8, 6 + B, 1, 1, '#c98f72');
    // hair: medium length, swept fringe
    P(3, 0 + B, 6, 2, hair); P(2, 1 + B, 8, 2, hair);
    P(2, 2 + B, 2, 6, hairD); P(3, 3 + B, 1, 3, hair);
    P(5, 2 + B, 5, 1, hair); P(8, 3 + B, 2, 1, hair); P(9, 2 + B, 1, 2, hairD);
    // front arm
    if (st === 'attack') { P(7, 10 + B, 5, 2, C.hoodLight); P(12, 10 + B, 1, 2, C.skin); }
    else if (st === 'climb') { P(7, 5 + B, 2, 6, C.hoodLight); P(7, 4 + B, 2, 1, C.skin); }
    else { P(7 + armDx, 9 + B + armDy, 2, 6, C.hoodLight); P(7 + armDx, 15 + B + armDy, 2, 1, C.skin); }
    c.restore();
  };

  // ---- Cats. Bottom-center at (x,y). o = {who:'circe'|'aspen', pose:'sit'|'sleep', facing, t, scale}
  const CAT_ART = {
    aspen_sit: [
      '.....D..D.', '.....BDDB.', '.....BEBE.', '.....BBPB.', '....BBBB..', '...BBDBBB.', '..BBBLLBB.', '..BDBLLBB.',
      '..BBBLLBB.', 'B.BDBLLBB.', 'BBBBBBBBB.', '.LL.LL.LL.'
    ],
    circe_sit: [
      '......D..D..', '......BDDB..', '......BEBE..', '......BBPB..', '....BBBBBB..', '...BBDBBBBB.', '..BBBBLLLBB.', '.BBDBBLLLBB.',
      '.BBBBBLLLBB.', 'B.BDBBLLLBB.', 'BBBBBBBBBBB.', '.LL..LL..LL.'
    ],
    aspen_sleep: [
      '..........D.D.', '.........BBBB.', '....BBBBBBDBD.', '..BBDBBBBBBPB.', '.BBBBBDBBBBBB.', 'BBDBBBBBBBBBB.', '.LLLLLLLLLLL..'
    ],
    circe_sleep: [
      '............D.D.', '...........BBBB.', '.....BBBBBBBDBD.', '...BBBDBBBBBBPB.', '.BBBBBBBBDBBBBBB', 'BBBDBBBBBBBBBBBB', 'BBBBBBBDBBBBBBB.', '.LLLLLLLLLLLLL..'
    ]
  };
  G.drawCat = (c, x, y, o = {}) => {
    const who = o.who || 'aspen', pose = o.pose || 'sit';
    const cc = CFG.cats[who];
    const pal = { B: cc.body, D: cc.dark, L: cc.light, E: cc.eye, P: cc.nose };
    let key = who + '_' + pose;
    // blink
    if (pose === 'sit' && Math.floor((o.t || 0) * 1.3) % 5 === 0 && ((o.t || 0) * 1.3) % 1 < 0.15) {
      G.drawSprite(c, G.makeSprite(key + '_blink', CAT_ART[key].map((r) => r.replace(/E/g, 'D')), pal), x, y, o.scale || 2, (o.facing || 1) < 0);
    } else G.drawSprite(c, G.makeSprite(key, CAT_ART[key], pal), x, y, o.scale || 2, (o.facing || 1) < 0);
    if (pose === 'sleep') {
      const t = (o.t || 0) % 2.4; const s = o.scale || 2;
      G.text('z', x + 6 * s + t * 6, y - 10 * s - t * 10, { size: 6 + Math.floor(s * 2), color: '#ffffff', alpha: Math.max(0, 1 - t / 2.4), shadow: false });
    }
  };

  // ---- People (NPCs). Bottom-center at (x,y). o = {who:'mom'|'dad'|'lillian'|'ellen'|'jacob'|'ashlynn', facing, t, scale, wave, cheer}
  G.drawPerson = (c, x, y, o = {}) => {
    const p = CFG.people[o.who] || CFG.people.dad; const s = o.scale || 2, f = o.facing || 1, t = o.t || 0;
    const H = p.height; const head = 7; const legs = Math.max(3, Math.round((H - head) * 0.42)); const torso = H - head - legs - 1;
    const top = 22 - H; // units from top of 22-high box
    const P = (px, py, w, h, col) => { const rx = f > 0 ? px : 12 - px - w; c.fillStyle = col; c.fillRect(Math.round(x + (rx - 6) * s), Math.round(y + (py - 22) * s), w * s, h * s); };
    const jump = o.cheer ? Math.abs(Math.sin(t * 6)) * 3 : 0; const ty = top - jump;
    const hairD = shade(p.hair, -30);
    if (p.hairStyle === 'long') P(2, ty + 2, 8, head + 3, hairD);
    if (p.hairStyle === 'ponytail') { P(1, ty + 2, 2, 5, hairD); P(0, ty + 4, 2, 3, hairD); }
    // legs & shoes
    const ly = ty + head + torso;
    P(4, ly, 2, legs, shade(p.pants, -15)); P(6, ly, 2, legs, p.pants); P(4, ly + legs, 2, 1, '#222'); P(6, ly + legs, 3, 1, '#222');
    // torso
    P(3, ty + head, 6, torso, p.shirt); P(3, ty + head, 6, 1, shade(p.shirt, 20));
    // arms
    const wave = o.wave || o.cheer;
    if (wave) { const up = Math.floor(t * 4) % 2; P(8, ty + head - (up ? 4 : 3), 2, 4, p.shirt); P(8, ty + head - (up ? 5 : 4), 2, 1, p.skin); }
    else { P(7, ty + head + 1, 2, torso - 1, shade(p.shirt, -10)); P(7, ty + head + torso, 2, 1, p.skin); }
    P(2, ty + head + 1, 2, torso - 1, shade(p.shirt, -25));
    // head
    P(3, ty + 1, 6, 6, p.skin); P(5, ty + 7, 2, 0, p.skin);
    P(7, ty + 3, 1, 2, '#2b2b33'); P(7, ty + 5, 1, 1, '#c98f72');
    // hair
    P(3, ty, 6, 2, p.hair); P(2, ty + 1, 2, p.hairStyle === 'short' ? 3 : 6, p.hair); P(4, ty + 1, 5, 1, p.hair);
    if (p.hairStyle !== 'short') P(8, ty + 1, 1, 2, p.hair);
    // name tag (optional)
    if (o.label) G.text(o.label === true ? p.name : o.label, x, y - H * s - 16, { size: 8, align: 'center', color: '#fff' });
  };
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16); let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = G.clamp(r, 0, 255); g = G.clamp(g, 0, 255); b = G.clamp(b, 0, 255);
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }
  G.shade = shade;

  // ---- Bread roll collectible, centered at (x,y). o = {golden, t, scale}
  const ROLL_ART = ['...LLLL...', '.LBBBBBBL.', 'LBBHHBBBBL', 'LBBBBHHBBL', 'BBBBBBBBBB', '.DBBBBBBD.', '..DDDDDD..'];
  G.drawRoll = (c, x, y, o = {}) => {
    const s = o.scale || 2; const t = o.t || 0; const bobY = Math.sin(t * 3) * 2;
    const pal = o.golden ? { B: '#ffd23f', L: '#fff3a6', H: '#ffffff', D: '#d39a00' } : { B: '#d99a4e', L: '#f0c27a', H: '#f7dca5', D: '#9c6a2c' };
    if (o.golden) {
      c.save(); c.globalAlpha = 0.35 + 0.2 * Math.sin(t * 5); c.fillStyle = '#fff3a6';
      c.beginPath(); c.arc(x, y + bobY, 9 * s, 0, Math.PI * 2); c.fill(); c.restore();
    }
    G.drawSprite(c, G.makeSprite(o.golden ? 'roll_g' : 'roll', ROLL_ART, pal), x, y + bobY + 3.5 * s, s);
  };

  // ---- Speech bubble pointing down at (x,y)
  G.drawSpeech = (c, x, y, text, o = {}) => {
    const size = o.size || 10, maxW = o.maxWidth || 240, pad = 8;
    const lines = G.wrapText(text, maxW, size);
    const w = Math.max(...lines.map((l) => G.measure(l, size))) + pad * 2; const h = lines.length * (size + 6) + pad * 2 - 6;
    let bx = G.clamp(x - w / 2, 4, G.W - w - 4), by = y - h - 10;
    c.fillStyle = o.bg || '#ffffff'; c.fillRect(bx, by, w, h);
    c.fillStyle = o.border || '#1b1b24'; c.fillRect(bx, by - 2, w, 2); c.fillRect(bx, by + h, w, 2); c.fillRect(bx - 2, by, 2, h); c.fillRect(bx + w, by, 2, h);
    c.fillStyle = o.bg || '#ffffff'; c.beginPath(); c.moveTo(x - 6, by + h); c.lineTo(x + 6, by + h); c.lineTo(x, by + h + 9); c.fill();
    lines.forEach((l, i) => G.text(l, bx + pad, by + pad + i * (size + 6), { size, color: o.color || '#1b1b24', shadow: false, ctx: c }));
  };

  // ------------------------------------------------------------ particles
  G.Particles = class {
    constructor() { this.list = []; }
    // o = {count, color (string|array), speed, speedMin, angle, spread, life, size, gravity, drag, shrink}
    emit(x, y, o = {}) {
      const n = o.count || 8;
      for (let i = 0; i < n; i++) {
        const a = o.angle != null ? o.angle + G.rand(-(o.spread || Math.PI * 2) / 2, (o.spread || Math.PI * 2) / 2) : G.rand(0, Math.PI * 2);
        const sp = G.rand(o.speedMin != null ? o.speedMin : (o.speed || 120) * 0.4, o.speed || 120);
        const life = (o.life || 0.6) * G.rand(0.7, 1.2);
        this.list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life,
          color: Array.isArray(o.color) ? G.choice(o.color) : o.color || '#fff', size: o.size || 3, g: o.gravity || 0, drag: o.drag || 0, shrink: o.shrink !== false });
      }
    }
    update(dt) {
      for (const p of this.list) { p.vy += p.g * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      this.list = this.list.filter((p) => p.life > 0);
    }
    draw(c, camX = 0, camY = 0) {
      for (const p of this.list) {
        const k = p.life / p.max; c.globalAlpha = Math.min(1, k * 1.5); c.fillStyle = p.color;
        const sz = p.shrink ? Math.max(1, p.size * k) : p.size;
        c.fillRect(Math.round(p.x - camX - sz / 2), Math.round(p.y - camY - sz / 2), Math.ceil(sz), Math.ceil(sz));
      }
      c.globalAlpha = 1;
    }
  };

  // ---- Kid-mode guidance overlay (bottom instruction pill + bouncing golden arrow)
  // targetX/targetY are in world coordinates; camX/camY default to 0 for screen-space scenes.
  G.drawKidGuide = (c, text, targetX = null, targetY = null, camX = 0, camY = 0) => {
    if (!G.diff().kidMode) return;
    c.save();

    // 1. Bouncing golden arrow pointing at target (or clamped to screen edge if off-screen)
    if (targetX != null && targetY != null) {
      const sx = targetX - camX;
      const sy = targetY - camY;
      const bounce = Math.sin(G.time * 7.5) * 7;
      const padX = 52, padTop = 64, padBot = 92;
      const onScreen = sx >= padX && sx <= G.W - padX && sy >= padTop && sy <= G.H - padBot;

      const drawArrowShape = (ax, ay, ang) => {
        c.save();
        c.translate(Math.round(ax), Math.round(ay));
        c.rotate(ang);
        // Soft golden glow
        c.fillStyle = 'rgba(255, 210, 63, 0.28)';
        c.beginPath();
        c.arc(0, 0, 24, 0, Math.PI * 2);
        c.fill();
        // Bold arrow pointing along +X (rotated by ang)
        c.beginPath();
        c.moveTo(20, 0);
        c.lineTo(2, -16);
        c.lineTo(2, -7);
        c.lineTo(-18, -7);
        c.lineTo(-18, 7);
        c.lineTo(2, 7);
        c.lineTo(2, 16);
        c.closePath();
        c.fillStyle = '#ffd23f';
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = '#1b1206';
        c.stroke();
        // Bright inner highlight
        c.fillStyle = '#fff9c4';
        c.fillRect(-13, -3, 16, 4);
        c.restore();
      };

      if (onScreen) {
        // Point downward right above the target
        drawArrowShape(sx, sy - 34 + bounce, Math.PI / 2);
      } else {
        // Clamp to edge and point toward off-screen target
        const ex = G.clamp(sx, padX, G.W - padX);
        const ey = G.clamp(sy, padTop, G.H - padBot);
        const ang = Math.atan2(sy - ey, sx - ex);
        drawArrowShape(ex + Math.cos(ang) * bounce, ey + Math.sin(ang) * bounce, ang);
      }
    }

    // 2. High-contrast bottom instruction pill (kept clear of bottom-right boost meter)
    if (text) {
      const size = 10;
      const maxW = 700;
      const lines = G.wrapText(text, maxW, size);
      const lineH = size + 7;
      const textW = Math.max(...lines.map((l) => G.measure(l, size)));
      const padX = 18, padY = 10;
      const pw = Math.min(maxW + padX * 2, textW + padX * 2);
      const ph = lines.length * lineH + padY * 2 - 5;
      const px = Math.round(G.W / 2 - pw / 2);
      const py = Math.round(G.H - ph - 22);
      const r = 12;

      // Rounded pill background
      c.beginPath();
      c.moveTo(px + r, py);
      c.lineTo(px + pw - r, py);
      c.quadraticCurveTo(px + pw, py, px + pw, py + r);
      c.lineTo(px + pw, py + ph - r);
      c.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph);
      c.lineTo(px + r, py + ph);
      c.quadraticCurveTo(px, py + ph, px, py + ph - r);
      c.lineTo(px, py + r);
      c.quadraticCurveTo(px, py, px + r, py);
      c.closePath();
      c.fillStyle = 'rgba(12, 16, 36, 0.92)';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#ffd23f';
      c.stroke();

      lines.forEach((l, i) => {
        G.text(l, G.W / 2, py + padY + i * lineH, {
          size,
          align: 'center',
          color: i === 0 ? '#ffe566' : '#ffffff',
          ctx: c
        });
      });
    }

    c.restore();
  };

  // ------------------------------------------------------------ difficulty
  G.DIFFS = {
    supereasy: { id: 'supereasy', label: 'Super Easy', color: '#ff8ad8', kidMode: true,
              checkpointDensity: 'high', hkMasks: 15, bossHpMult: 0.25, bossDamage: 1, enemyMult: 0.3,
              celesteDashes: 3, celesteStamina: 4.0, gameSpeed: 0.72, gdSpeed: 0.55, gdPractice: true,
              rlGoals: 1, rlAI: 0.12, rlTime: 300, skipAfter: 1, restartWorldOnDeath: false, terrariaNightMult: 0.2 },
    easy:   { id: 'easy', label: 'Easy', color: '#6fd36f', checkpointDensity: 'high', hkMasks: 9, bossHpMult: 0.5, bossDamage: 1, enemyMult: 0.6,
              celesteDashes: 2, celesteStamina: 2.0, gameSpeed: 0.85, gdSpeed: 0.75, gdPractice: true, rlGoals: 1, rlAI: 0.3, rlTime: 180,
              skipAfter: 3, restartWorldOnDeath: false, terrariaNightMult: 0.5 },
    normal: { id: 'normal', label: 'Normal', color: '#5fb8e8', checkpointDensity: 'normal', hkMasks: 5, bossHpMult: 1, bossDamage: 1, enemyMult: 1,
              celesteDashes: 1, celesteStamina: 1.0, gameSpeed: 1, gdSpeed: 1, gdPractice: false, rlGoals: 3, rlAI: 0.6, rlTime: 180,
              skipAfter: null, restartWorldOnDeath: false, terrariaNightMult: 1 },
    hard:   { id: 'hard', label: 'Hard', color: '#f0a03c', checkpointDensity: 'low', hkMasks: 4, bossHpMult: 1.3, bossDamage: 1, enemyMult: 1.3,
              celesteDashes: 1, celesteStamina: 0.85, gameSpeed: 1, gdSpeed: 1.15, gdPractice: false, rlGoals: 3, rlAI: 0.85, rlTime: 180,
              skipAfter: null, restartWorldOnDeath: false, terrariaNightMult: 1.4 },
    steel:  { id: 'steel', label: 'Steel Soul', color: '#e84a5f', checkpointDensity: 'none', hkMasks: 3, bossHpMult: 1.6, bossDamage: 2, enemyMult: 1.6,
              celesteDashes: 1, celesteStamina: 0.7, gameSpeed: 1, gdSpeed: 1.3, gdPractice: false, rlGoals: 5, rlAI: 1.0, rlTime: 240,
              skipAfter: null, restartWorldOnDeath: true, terrariaNightMult: 1.8 }
  };
  G.diff = () => G.DIFFS[G.state.difficulty] || G.DIFFS.normal;

  // ------------------------------------------------------------ game state & save
  G.newState = (difficulty) => ({ difficulty: difficulty || 'normal', worldIndex: 0, rolls: 0, deaths: 0, golden: [false, false, false, false, false],
    elapsed: 0, beaten: false, worldStats: [] });
  G.state = G.newState('normal');
  G.world = { index: -1, rolls: 0, deaths: 0, golden: false, time: 0 }; // per-attempt stats for current world
  G.save = () => { try { localStorage.setItem('rnr_save', JSON.stringify(G.state)); } catch (e) {} };
  G.loadSave = () => { try { const s = JSON.parse(localStorage.getItem('rnr_save')); return s && s.difficulty ? s : null; } catch (e) { return null; } };
  G.clearSave = () => localStorage.removeItem('rnr_save');

  // ---- World API (called from world scenes)
  G.addRoll = (n = 1) => { G.world.rolls += n; G.sfx('roll'); };
  G.addGolden = () => { if (!G.world.golden) { G.world.golden = true; G.sfx('golden'); G.toast('GOLDEN ROLL!', 2.5, '#ffd23f'); } };
  G.checkpoint = (silent) => { if (!silent) { G.sfx('checkpoint'); G.toast('Checkpoint', 1.2); } };
  // Call when the player dies. Returns true if the engine will restart the world (Steel Soul) — freeze your player.
  // Returns false: respawn the player at your last checkpoint yourself.
  G.die = () => {
    G.world.deaths++; G.state.deaths++; G.sfx('die'); G.shake(6, 0.3);
    if (G.diff().restartWorldOnDeath) {
      G.toast('STEEL SOUL — the world resets', 2, '#e84a5f');
      setTimeout(() => G.flow.restartWorld(), 1100);
      return true;
    }
    const sk = G.diff().skipAfter;
    if (sk && G.world.deaths === sk) G.toast('Stuck? Press Esc to skip this world', 3.5, '#6fd36f');
    return false;
  };
  G.completeWorld = () => G.flow.completeWorld();
  G.canSkip = () => { const d = G.diff(); if (d.kidMode) return true; const sk = d.skipAfter; return !!(sk && G.world.deaths >= sk); };

  // ---- toasts / shake / fades
  let toasts = [];
  G.toast = (text, dur = 2, color = '#ffffff') => { toasts.push({ text, t: dur, max: dur, color }); if (toasts.length > 3) toasts.shift(); };
  let shakeMag = 0, shakeT = 0;
  G.shake = (mag = 4, dur = 0.2) => { shakeMag = Math.max(shakeMag, mag); shakeT = Math.max(shakeT, dur); };
  let fade = null; // {phase:'out'|'in', t, dur, fn, color}
  G.fade = (fn, dur = 0.35, color = '#000') => { if (fade && fade.phase === 'out') return; fade = { phase: 'out', t: 0, dur, fn, color }; };
  G.isFading = () => !!(fade && fade.phase === 'out');

  // ---- HUD (drawn by engine on top of world scenes unless world def has hud:false)
  G.drawHUD = (c = G.ctx) => {
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(8, 8, 190, 30);
    G.drawRoll(c, 26, 23, { scale: 2 });
    G.text('x ' + (G.state.rolls + G.world.rolls), 44, 16, { size: 12, color: '#ffe9b0' });
    G.text('\u2620 ' + G.world.deaths, 124, 16, { size: 12, color: '#ffb0b0' });
    if (G.world.golden) G.drawRoll(c, 184, 23, { scale: 1.4, golden: true });
    const d = G.diff();
    G.text(d.label.toUpperCase(), G.W - 12, 14, { size: 8, color: d.color, align: 'right' });
  };

  // ------------------------------------------------------------ scenes & loop
  G.scene = null; G.overlay = null;
  G.setScene = (s) => { if (G.scene && G.scene.exit) G.scene.exit(); G.scene = s; if (s && s.enter) s.enter(); };
  G.time = 0;

  function tick(dt) {
    beginTick();
    G.time += dt;
    if (G.input.pressed('mute')) { G.audio.toggleMute(); G.toast(G.audio.muted ? 'Sound OFF' : 'Sound ON', 1); }
    if (fade) {
      fade.t += dt;
      if (fade.phase === 'out' && fade.t >= fade.dur) { const fn = fade.fn; fade = { phase: 'in', t: 0, dur: fade.dur, color: fade.color }; G.overlay = null; if (fn) fn(); }
      else if (fade.phase === 'in' && fade.t >= fade.dur) fade = null;
    }
    const frozen = fade && fade.phase === 'out';
    if (!frozen) {
      if (G.overlay) G.overlay.update(dt);
      else if (G.scene) G.scene.update(dt);
    }
    for (const t of toasts) t.t -= dt; toasts = toasts.filter((t) => t.t > 0);
    if (shakeT > 0) { shakeT -= dt; if (shakeT <= 0) shakeMag = 0; }
    endTick();
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H);
    ctx.save();
    if (shakeT > 0) ctx.translate(Math.round(G.rand(-shakeMag, shakeMag)), Math.round(G.rand(-shakeMag, shakeMag)));
    if (G.scene) { try { G.scene.draw(ctx); } catch (e) { console.error(e); } }
    ctx.restore();
    ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
    if (G.scene && G.scene.drawUI) G.scene.drawUI(ctx);
    if (G.overlay) G.overlay.draw(ctx);
    toasts.forEach((t, i) => {
      const a = Math.min(1, t.t * 3, (t.max - t.t) * 6);
      const w = G.measure(t.text, 14) + 28;
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(G.W / 2 - w / 2, 50 + i * 34, w, 28); ctx.globalAlpha = 1;
      G.text(t.text, G.W / 2, 57 + i * 34, { size: 14, align: 'center', color: t.color, alpha: a });
    });
    if (fade) {
      const k = fade.phase === 'out' ? fade.t / fade.dur : 1 - fade.t / fade.dur;
      ctx.globalAlpha = G.clamp(k, 0, 1); ctx.fillStyle = fade.color; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1;
    }
  }
  const STEP = 1 / 60; let last = performance.now(), acc = 0;
  function frame(now) {
    let d = (now - last) / 1000; last = now; if (d > 0.25) d = 0.25; acc += d;
    let n = 0;
    while (acc >= STEP && n < 5) {
      try { tick(STEP); } catch (e) { console.error(e); }
      acc -= STEP; n++;
    }
    if (n >= 5) acc = 0;
    render();
    requestAnimationFrame(frame);
  }
  G.start = () => requestAnimationFrame(frame);

  // ------------------------------------------------------------ registries
  G.worlds = [];
  // def = { index:0-4, id, name, subtitle, color (intro bg), controls:[lines], hud:true|false, create:() => scene{update(dt),draw(ctx),exit?()} }
  G.registerWorld = (def) => { G.worlds[def.index] = def; };
  G.cardCreate = null;
  G.registerCard = (createFn) => { G.cardCreate = createFn; };
})();
