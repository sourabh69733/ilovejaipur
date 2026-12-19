// Paints the textures for the real look in code, so there are no image files to download. Runs in a worker.
// Two pictures of the same layout: the colours, and a mask that says where a wall's own colour applies (green)
// and what is lit at night (red). 8 x 4 cells of 256 px. Most cells cover about 3.5 x 3.2 m of wall.
const CELL = 256;
const CELLS = {
  jali: 0, shutters: 1, niches: 2, worn: 3, arches: 4, flatA: 5, flatB: 6, flatC: 7,
  cloth: 8, shelves: 9, bags: 10, closed: 11, half: 12, sweets: 13, door: 14, plaster: 15,
  signsA: 16, signsB: 17, stripes: 18, tarps: 19, teeth: 20, rails: 21, leaves: 22, plain: 23,
  hawaWide: 24, hawaSlim: 25, hawaBase: 26, bands: 27, dome: 28, tower: 29, gallery: 30, roof: 31,
};

function paintAtlas() {
  let seed = 20261220;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const colour = new OffscreenCanvas(CELL * 8, CELL * 4), mask = new OffscreenCanvas(CELL * 4, CELL * 2);
  const c = colour.getContext('2d'), m = mask.getContext('2d');
  m.scale(0.5, 0.5);
  m.fillStyle = '#000'; m.fillRect(0, 0, CELL * 8, CELL * 4);

  // Draws the same shape in both pictures.
  const both = (fill, tint, glow, draw) => {
    c.fillStyle = c.strokeStyle = fill;
    m.fillStyle = m.strokeStyle = `rgb(${Math.round(glow * 255)},${Math.round(tint * 255)},0)`;
    for (const x of [c, m]) draw(x);
  };
  const box = (x, y, w, h, fill, tint = 0, glow = 0) => both(fill, tint, glow, (k) => k.fillRect(x, y, w, h));
  const cell = (name, draw) => {
    const n = CELLS[name], x = (n % 8) * CELL, y = Math.floor(n / 8) * CELL;
    for (const k of [c, m]) { k.save(); k.beginPath(); k.rect(x, y, CELL, CELL); k.clip(); k.translate(x, y); }
    draw();
    for (const k of [c, m]) k.restore();
  };
  // A pointed, slightly lobed arch, standing on y with its top at y - h.
  const arch = (k, x, y, w, h) => {
    const s = y - h + w * 0.62;
    k.beginPath();
    k.moveTo(x - w / 2, y); k.lineTo(x - w / 2, s);
    k.quadraticCurveTo(x - w / 2, s - w * 0.3, x - w * 0.27, s - w * 0.36);
    k.quadraticCurveTo(x - w * 0.16, s - w * 0.54, x, y - h);
    k.quadraticCurveTo(x + w * 0.16, s - w * 0.54, x + w * 0.27, s - w * 0.36);
    k.quadraticCurveTo(x + w / 2, s - w * 0.3, x + w / 2, s); k.lineTo(x + w / 2, y);
    k.closePath();
  };
  const speckle = (n, w = CELL, h = CELL) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${rnd() * 0.045})` : `rgba(40,20,10,${rnd() * 0.05})`;
      const r = 2 + rnd() * 16;
      c.beginPath(); c.ellipse(rnd() * w, rnd() * h, r, r * (0.6 + rnd()), 0, 0, 7); c.fill();
    }
  };
  const drips = (n, top = 0) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * CELL, l = 30 + rnd() * 110, g = c.createLinearGradient(0, top, 0, top + l);
      g.addColorStop(0, `rgba(45,28,20,${0.1 + rnd() * 0.16})`); g.addColorStop(1, 'rgba(45,28,20,0)');
      c.fillStyle = g; c.fillRect(x, top, 2 + rnd() * 9, l);
    }
  };
  const WALL = '#d2d2d2', LINE = '#f3e7da', DARK = '#1d1512';
  const wall = () => { box(0, 0, CELL, CELL, WALL, 1); speckle(60); };
  const line = (x, y, w, h, t = 3) => both(LINE, 0.12, 0, (k) => { k.lineWidth = t; k.strokeRect(x, y, w, h); });
  const ledge = (y, t = 9) => { box(0, y, CELL, t, '#ded3c8', 0.55); c.fillStyle = 'rgba(30,14,8,.42)'; c.fillRect(0, y + t, CELL, 11); };
  const shade = (x, y, w, h, a = 0.5) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(10,4,2,${a})`); g.addColorStop(1, 'rgba(10,4,2,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); };
  const lattice = (x, y, w, h, step, glow) => {
    both('#2a1a15', 0.15, glow, (k) => { arch(k, x, y, w, h); k.fill(); });
    for (const k of [c, m]) { k.save(); arch(k, x, y, w, h); k.clip(); }
    both('#c9a391', 0.75, glow * 0.25, (k) => {
      k.lineWidth = 1.7; k.beginPath();
      for (let d = -h; d < w + h; d += step) { k.moveTo(x - w / 2 + d, y); k.lineTo(x - w / 2 + d + h, y - h); k.moveTo(x - w / 2 + d, y - h); k.lineTo(x - w / 2 + d + h, y); }
      k.stroke();
    });
    for (const k of [c, m]) k.restore();
  };
  const frame = (x, y, w, h, t = 4) => both(LINE, 0.1, 0, (k) => { k.lineWidth = t; arch(k, x, y, w, h); k.stroke(); });
  const window_ = (x, y, w, h, wood, glow = 1) => {
    box(x - 4, y - 4, w + 8, h + 8, LINE, 0.1);
    box(x, y, w, h, DARK, 0, glow);
    if (wood) { box(x, y, w * 0.3, h, wood, 0); box(x + w * 0.7, y, w * 0.3, h, wood, 0); }
    shade(x, y, w, h * 0.5, 0.45);
  };

  /* ---------- old terracotta fronts ---------- */
  cell('jali', () => {
    wall(); line(14, 22, 228, 210);
    for (const [x, w, h] of [[128, 82, 152], [48, 40, 118], [208, 40, 118]]) { lattice(x, 212, w, h, w > 60 ? 11 : 9, 0.8); frame(x, 212, w, h); frame(x, 212, w + 13, h + 14, 2); }
    box(108, 166, 40, 46, DARK, 0, 1); box(20, 214, 216, 7, LINE, 0.15);
    drips(7, 220); ledge(0);
  });
  cell('shutters', () => {
    wall(); line(12, 24, 110, 206); line(134, 24, 110, 206);
    for (const x of [67, 189]) { both(LINE, 0.1, 0, (k) => { k.lineWidth = 3; arch(k, x, 88, 74, 52); k.stroke(); }); window_(x - 27, 92, 54, 104, pick(['#4a2a20', '#3f4a3c', '#54392a'])); }
    drips(8, 200); ledge(0);
  });
  cell('niches', () => {
    wall();
    for (let i = 0; i < 4; i++) {
      const x = 32 + i * 64;
      line(x - 27, 26, 54, 200, 2.5); both('#b9b0aa', 0.9, 0, (k) => { arch(k, x, 168, 34, 96); k.fill(); }); frame(x, 168, 34, 96, 3);
      both(LINE, 0.1, 0, (k) => { k.beginPath(); k.arc(x, 198, 9, 0, 7); k.lineWidth = 2.5; k.stroke(); k.beginPath(); k.arc(x, 198, 3, 0, 7); k.fill(); });
      if (i % 2) box(x - 9, 128, 18, 30, DARK, 0, 0.7);
    }
    drips(5, 170); ledge(0);
  });
  cell('worn', () => {
    wall(); speckle(90); line(16, 26, 224, 200, 2);
    window_(46, 78, 60, 112, '#5b3a2a'); window_(152, 96, 52, 80, null, 0.8);
    box(146, 190, 62, 40, '#cfcabf', 0); box(150, 195, 34, 30, '#6d6a66', 0);
    drips(14, 40); ledge(0);
  });
  cell('arches', () => {
    wall(); line(10, 20, 236, 214);
    for (const x of [48, 128, 208]) { both(DARK, 0, 0.9, (k) => { arch(k, x, 190, 62, 150); k.fill(); }); frame(x, 190, 62, 150, 5); }
    box(8, 190, 240, 36, '#d9cabd', 0.6); for (let x = 14; x < 244; x += 12) box(x, 196, 5, 24, '#8a6656', 0.7);
    shade(8, 40, 240, 60, 0.25); drips(5, 226); ledge(0);
  });
  /* ---------- plain later houses ---------- */
  cell('flatA', () => { wall(); drips(8); window_(56, 74, 76, 100, null); for (let x = 60; x < 132; x += 12) box(x, 74, 3, 100, '#7d7a74', 0.2); box(44, 58, 100, 9, '#c4bcb0', 0.6); window_(178, 84, 44, 70, '#6b4a34', 0.6); drips(6, 170); });
  cell('flatB', () => { wall(); drips(10); window_(30, 82, 50, 84, '#51443a', 0.8); window_(168, 82, 50, 84, '#51443a', 0.9); box(20, 66, 72, 8, '#c4bcb0', 0.6); box(158, 66, 72, 8, '#c4bcb0', 0.6); box(122, 0, 7, 256, '#8c8880', 0.3); });
  cell('flatC', () => { wall(); drips(8); window_(92, 60, 66, 150, '#5d4a3a', 0.7); box(40, 204, 176, 10, '#bdb5aa', 0.6); for (let x = 44; x < 214; x += 14) box(x, 160, 3, 44, '#6e6b68', 0); box(40, 158, 176, 4, '#6e6b68', 0); });
  cell('plaster', () => { wall(); speckle(80); drips(9); });

  /* ---------- shops ---------- */
  const inside = (glow = 0.75) => { box(0, 0, CELL, CELL, '#2b1f1a', 0, glow); const g = c.createLinearGradient(0, 0, 0, CELL); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.5, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(0, 0, CELL, CELL); };
  const jamb = () => { box(0, 0, 16, CELL, WALL, 1); box(240, 0, 16, CELL, WALL, 1); box(16, 0, 3, CELL, LINE, 0.1); box(237, 0, 3, CELL, LINE, 0.1); };
  const CLOTH = ['#b3273a', '#d9822b', '#e0b12e', '#1f7a6d', '#274b8f', '#8a2a6d', '#c9473f', '#e8dcc8', '#3f8f4f', '#d45b8a'];
  cell('cloth', () => {
    inside();
    for (let x = 18; x < 236;) { const w = 9 + rnd() * 15, h = 60 + rnd() * 90; box(x, 18 + rnd() * 10, w, h, pick(CLOTH), 0, 0.5); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + w * 0.7, 18, w * 0.3, h); x += w + 1 + rnd() * 5; }
    for (let x = 18; x < 236; x += 24) for (let y = 188; y < 256; y += 9) box(x, y, 22, 7, pick(CLOTH), 0, 0.45);
    jamb();
  });
  cell('shelves', () => {
    inside(0.9);
    for (let y = 22; y < 190; y += 24) { box(20, y + 18, 216, 3, '#8d6b4a', 0, 0.5); for (let x = 22; x < 232; x += 8 + rnd() * 5) { const h = 8 + rnd() * 9; box(x, y + 18 - h, 6, h, pick(['#d9b24a', '#c5463c', '#e9e1d0', '#3d7fa6', '#9e3d72', '#c98a3a']), 0, 0.8); } }
    box(20, 196, 216, 60, '#6f4a35', 0, 0.3); box(20, 192, 216, 7, '#d8cbb5', 0, 0.6); jamb();
  });
  cell('bags', () => {
    inside();
    for (let i = 0; i < 46; i++) { const x = 22 + rnd() * 196, y = 24 + Math.floor(rnd() * 6) * 30; both(pick(['#7a4a2b', '#2c2c34', '#a8322f', '#c79a5c', '#395b7c', '#d8d0c0', '#58703c']), 0, 0.5, (k) => { k.beginPath(); k.roundRect(x, y + 8, 18, 20, 4); k.fill(); k.lineWidth = 2; k.beginPath(); k.arc(x + 9, y + 9, 6, 3.2, 6.2); k.stroke(); }); }
    box(20, 214, 216, 42, '#5b4636', 0, 0.2); jamb();
  });
  const slats = (top, bottom, fill) => { box(16, top, 224, bottom - top, fill, 0); for (let y = top; y < bottom; y += 8) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(16, y, 224, 2); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(16, y + 3, 224, 1.5); } c.fillStyle = 'rgba(60,40,25,.16)'; for (let i = 0; i < 16; i++) c.fillRect(16 + rnd() * 210, top + rnd() * (bottom - top), 14 * rnd(), 60 * rnd()); };
  cell('closed', () => { slats(8, 256, '#7f8688'); jamb(); });
  cell('half', () => { inside(0.5); for (let i = 0; i < 20; i++) box(20 + rnd() * 200, 150 + rnd() * 80, 18, 24, pick(CLOTH), 0, 0.4); slats(8, 120, '#6b7f8c'); jamb(); });
  cell('sweets', () => {
    inside(1);
    box(18, 14, 220, 120, '#8c5a34', 0, 0.75); for (let i = 0; i < 24; i++) box(22 + (i % 8) * 27, 20 + Math.floor(i / 8) * 37, 23, 30, pick(['#e9c36a', '#d99a3a', '#f0e3c4', '#b5572b', '#c9d08a']), 0, 0.9);
    box(18, 170, 220, 60, '#b9c7c9', 0, 0.9); for (let i = 0; i < 12; i++) both(pick(['#e8a22f', '#f2dfae', '#c2571f', '#eac9cf']), 0, 1, (k) => { k.beginPath(); k.arc(32 + i * 17.5, 206, 8, 0, 7); k.fill(); });
    box(18, 230, 220, 26, '#7a5540', 0); jamb();
  });
  cell('door', () => { wall(); both('#3a2218', 0, 0.2, (k) => { arch(k, 128, 256, 110, 216); k.fill(); }); frame(128, 256, 110, 216, 6); frame(128, 256, 132, 236, 3); for (let y = 90; y < 250; y += 26) for (const x of [92, 136]) box(x, y, 28, 18, '#54341f', 0); drips(4, 0); });

  /* ---------- signs, cloth roofs ---------- */
  const sign = (y, bg, fg, a, b) => {
    box(0, y, CELL, 64, bg, 0, 0.55); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y + 60, CELL, 4); c.fillRect(0, y, 3, 64);
    both(fg, 0, 0.9, (k) => { k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 30px "Noto Sans Devanagari", "Kohinoor Devanagari", "Nirmala UI", sans-serif'; k.fillText(a, 70, y + 33, 118); k.font = '700 23px sans-serif'; k.fillText(b, 188, y + 33, 112); });
    speckle(0);
  };
  cell('signsA', () => { sign(0, '#efe6d6', '#8e2430', 'साड़ी', 'SAREES'); sign(64, '#e8ddca', '#27406e', 'रत्न', 'GEMS'); sign(128, '#f0e9dc', '#33302c', 'मिठाई', 'SWEETS'); sign(192, '#ecdfc6', '#7c3b1e', 'जूती', 'FOOTWEAR'); });
  cell('signsB', () => { sign(0, '#efe7d8', '#1f5a4c', 'चाय', 'TEA'); sign(64, '#a5342f', '#f5ead2', 'रज़ाई', 'QUILTS'); sign(128, '#e9e0cf', '#6b2352', 'चूड़ी', 'BANGLES'); sign(192, '#2d4f7c', '#f2ecdd', 'हस्तकला', 'CRAFTS'); });
  cell('stripes', () => { for (let x = 0; x < CELL; x += 32) { box(x, 0, 16, CELL, '#a5483c', 0, 0.12); box(x + 16, 0, 16, CELL, '#e6dac4', 0, 0.12); } speckle(60); drips(10); });
  cell('tarps', () => { [['#8c8571', 0, 0], ['#4d6f8f', 128, 0], ['#b99a5e', 0, 128], ['#6b7464', 128, 128]].forEach(([f, x, y]) => box(x, y, 128, 128, f, 0, 0.1)); speckle(120); });

  /* ---------- parts with holes: the colour picture stays see-through where nothing is drawn ---------- */
  cell('teeth', () => {
    for (let x = 0; x < CELL; x += 32) both(WALL, 1, 0, (k) => { k.beginPath(); k.moveTo(x + 3, 128); k.lineTo(x + 3, 60); k.quadraticCurveTo(x + 3, 34, x + 16, 14); k.quadraticCurveTo(x + 29, 34, x + 29, 60); k.lineTo(x + 29, 128); k.fill(); });
    box(0, 74, CELL, 54, WALL, 1); box(0, 72, CELL, 5, LINE, 0.1); box(0, 112, CELL, 5, LINE, 0.1);
    for (let x = 8; x < CELL; x += 16) both(LINE, 0.1, 0, (k) => { k.beginPath(); k.arc(x, 95, 4, 0, 7); k.lineWidth = 2; k.stroke(); });
    // lower half: pale stone balustrade
    box(0, 136, CELL, 12, '#e9dcca', 0); box(0, 240, CELL, 16, '#e3d5c2', 0);
    for (let x = 0; x < CELL; x += 32) { box(x, 136, 6, 120, '#e6d9c6', 0); both('#e6d9c6', 0, 0, (k) => { k.lineWidth = 5; arch(k, x + 19, 244, 20, 84); k.stroke(); }); }
  });
  cell('rails', () => {
    box(0, 12, CELL, 7, '#23211f'); box(0, 108, CELL, 6, '#23211f');
    for (let x = 4; x < CELL; x += 16) box(x, 4, 4, 124, '#23211f');
    for (let x = 12; x < CELL; x += 32) both('#23211f', 0, 0, (k) => { k.lineWidth = 3; k.beginPath(); k.arc(x, 62, 9, 0, 7); k.stroke(); });
    // lower half: pierced stone screen
    box(0, 136, CELL, 120, '#d7b48f'); for (let y = 150; y < 250; y += 20) for (let x = (y / 10) % 4 * 5; x < CELL; x += 20) { c.clearRect(x + 4, y, 10, 10); }
    box(0, 134, CELL, 10, '#e0c19e');
  });
  cell('leaves', () => {
    for (let i = 0; i < 900; i++) {
      const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * 0.9, s = 4 + rnd() * 5, l = 17 + rnd() * 20 - (y - 128) * 0.05;
      both(`hsl(${72 + rnd() * 26} ${20 + rnd() * 16}% ${l}%)`, 0, 0, (k) => { k.save(); k.translate(x, y); k.rotate(rnd() * 0); k.beginPath(); k.ellipse(0, 0, s, s * 0.5, a * 3, 0, 7); k.fill(); k.restore(); });
    }
  });
  cell('plain', () => { box(0, 0, CELL, CELL, '#ffffff', 1); });

  /* ---------- Hawa Mahal ---------- */
  const trellis = (x0, x1, y, n) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; both(LINE, 0.05, 0, (k) => { k.lineWidth = 2; k.beginPath(); k.arc(x, y, 5, 0, 7); k.stroke(); k.beginPath(); k.arc(x, y, 1.8, 0, 7); k.fill(); }); } };
  cell('hawaWide', () => {
    wall(); line(8, 8, 240, 240, 5); line(17, 17, 222, 222, 2);
    for (const [x, w, h] of [[128, 92, 168], [42, 40, 128], [214, 40, 128]]) { lattice(x, 206, w, h, w > 60 ? 13 : 10, 0.35); frame(x, 206, w, h, 6); frame(x, 206, w + 16, h + 16, 2.5); }
    box(96, 150, 64, 56, '#241512', 0, 0.5); box(126, 150, 4, 56, LINE, 0.1); box(96, 148, 64, 4, LINE, 0.1);
    box(12, 206, 232, 6, LINE, 0.05); trellis(18, 238, 226, 12); drips(5, 212);
  });
  cell('hawaSlim', () => {
    wall(); for (const x of [64, 192]) {
      line(x - 58, 8, 116, 240, 5); lattice(x, 178, 54, 124, 11, 0.3); frame(x, 178, 54, 124, 6); frame(x, 178, 72, 142, 2.5);
      box(x - 11, 134, 22, 40, '#241512', 0, 0.5); box(x - 54, 182, 108, 5, LINE, 0.05); line(x - 40, 198, 80, 38, 3);
    }
    drips(4, 190);
  });
  cell('hawaBase', () => {
    wall(); line(8, 8, 240, 240, 5); both('#bdb3ac', 1, 0, (k) => { arch(k, 128, 226, 128, 190); k.fill(); }); frame(128, 226, 128, 190, 6); frame(128, 226, 148, 208, 2.5);
    line(92, 112, 72, 92, 4); box(110, 130, 36, 58, '#2a1915', 0, 0.35); frame(128, 190, 44, 70, 4);
    for (const x of [34, 222]) { line(x - 16, 60, 32, 150, 3); trellis(x - 12, x + 12, 226, 2); }
    both(LINE, 0.05, 0, (k) => { for (const s of [-1, 1]) { k.lineWidth = 2.5; k.beginPath(); k.arc(128 + s * 78, 40, 15, 0, 7); k.stroke(); } }); drips(6, 200);
  });
  cell('bands', () => {
    box(0, 0, CELL, CELL, WALL, 1);
    for (let y = 0; y < CELL; y += 64) { box(0, y, CELL, 9, LINE, 0.08); box(0, y + 48, CELL, 5, LINE, 0.08); for (let x = 8; x < CELL; x += 21.3) both(LINE, 0.06, 0, (k) => { k.lineWidth = 2.5; arch(k, x + 3, y + 46, 13, 28); k.stroke(); }); c.fillStyle = 'rgba(30,14,8,.35)'; c.fillRect(0, y + 53, CELL, 11); }
  });
  cell('dome', () => {
    const g = c.createLinearGradient(0, 0, 0, CELL); g.addColorStop(0, '#e8ded4'); g.addColorStop(1, '#b7aca2');
    box(0, 0, CELL, CELL, '#ffffff', 0.85); c.fillStyle = g; c.fillRect(0, 0, CELL, CELL);
    for (let x = 0; x < CELL; x += 32) { c.fillStyle = 'rgba(50,20,10,.3)'; c.fillRect(x, 0, 5, CELL); c.fillStyle = 'rgba(255,245,235,.4)'; c.fillRect(x + 13, 0, 6, CELL); }
    box(0, 236, CELL, 8, LINE, 0.1); drips(12); speckle(40);
  });
  cell('tower', () => { wall(); speckle(60); for (let y = 40; y < 250; y += 64) for (let x = 24; x < 250; x += 64) { box(x, y, 15, 17, '#4a2419', 0.4); c.fillStyle = 'rgba(255,235,220,.35)'; c.fillRect(x, y + 17, 15, 2); } drips(14); });
  cell('gallery', () => {
    wall(); for (const x of [64, 192]) { line(x - 54, 34, 108, 188, 5); line(x - 46, 42, 92, 172, 2); both('#ece0d2', 0.12, 0, (k) => { arch(k, x, 190, 62, 128); k.fill(); }); both(WALL, 1, 0, (k) => { arch(k, x, 190, 48, 112); k.fill(); }); frame(x, 190, 30, 78, 3); box(x - 9, 140, 18, 34, '#2a1814', 0, 0.7); both(LINE, 0.05, 0, (k) => { for (const s of [-1, 1]) { k.beginPath(); k.arc(x + s * 38, 64, 5, 0, 7); k.fill(); } }); }
    trellis(6, 250, 236, 14); ledge(0, 12);
  });
  cell('roof', () => { box(0, 0, CELL, CELL, '#cfcac2', 1); speckle(160); c.strokeStyle = 'rgba(40,34,30,.3)'; c.lineWidth = 2; for (let i = 64; i < 256; i += 64) { c.strokeRect(-4, i, 300, 64); } });

  return [colour.transferToImageBitmap(), mask.transferToImageBitmap()];
}

// Tileable noise, 256 x 256: red fine grain, green soft patches, blue upright streaks, alpha large stains.
function paintNoise() {
  const N = 256, out = new Uint8Array(N * N * 4);
  const grid = (n, s) => { let k = s; return Float32Array.from({ length: n * n }, () => { k = (k * 1664525 + 1013904223) >>> 0; return k / 4294967296; }); };
  const smooth = (g, n, x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), at = (a, b) => g[((b + n) % n) * n + (a + n) % n]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  const layers = [[8, 1], [16, 2], [32, 3], [64, 4], [128, 5]].map(([n, s]) => [n, grid(n, s * 7919)]), white = grid(N, 99991);
  const sum = (x, y, from, to) => { let t = 0, a = 1, w = 0; for (let l = from; l <= to; l++) { const [n, g] = layers[l]; t += smooth(g, n, x * n / N, y * n / N) * a; w += a; a *= 0.55; } return t / w; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4;
    out[o] = 255 * (white[y * N + x] * 0.5 + sum(x, y, 3, 4) * 0.5);
    out[o + 1] = 255 * sum(x, y, 1, 4);
    out[o + 2] = 255 * smooth(layers[3][1], 64, x * 64 / N, y * 8 / N) ** 1.5;
    out[o + 3] = 255 * Math.min(1, Math.max(0, (sum(x, y, 0, 3) - 0.3) * 2.2));
  }
  return out;
}
