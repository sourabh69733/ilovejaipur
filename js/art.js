/*
 * Jaipur illustrations, drawn procedurally as inline SVG (no photos, no assets).
 *
 * Every structure builder returns SVG markup in local coordinates: the origin is
 * the base-centre of the building and y grows downward, so it rises into negative y.
 * `place()` positions and scales one inside a scene.
 */
(() => {
  'use strict';

  /* ---------- helpers ---------- */
  const rd = (n) => Math.round(n * 10) / 10;
  // Colours may be CSS variables (used by the day/night scene); those must go through `style`.
  const fl = (v) => (v.startsWith('var(') ? `style="fill:${v}"` : `fill="${v}"`);
  const place = (inner, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;

  const mulberry = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const haze = (p, to, t) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, mix(v, to, t)]));

  const PAL = {
    pink: { body: '#E58F7B', light: '#F6C7B3', dark: '#B85A4F', dome: '#FFF1DC', win: '#5B1F30', gold: '#D9A441' },
    sand: { body: '#E9B877', light: '#F8DDB0', dark: '#B9823F', dome: '#FFF1DC', win: '#5B2A1F', gold: '#C9973B' },
    cream: { body: '#F3D2AE', light: '#FFF4E2', dark: '#C69A72', dome: '#FFF7EA', win: '#6B3A34', gold: '#D9A441' },
    red: { body: '#C8584F', light: '#E9A093', dark: '#8E3339', dome: '#F2C9A6', win: '#3E1420', gold: '#E0AE4A' },
    deep: { body: '#8E3B4A', light: '#B75C68', dark: '#5E2231', dome: '#B75C68', win: '#3A1220', gold: '#C9973B' },
  };

  /* ---------- primitives ---------- */
  // Arched window: x,y = top-left, w,h = size.
  const arch = (x, y, w, h, v) =>
    `<path d="M${rd(x)} ${rd(y + h)}V${rd(y + w / 2)}a${rd(w / 2)} ${rd(w / 2)} 0 0 1 ${rd(w)} 0V${rd(y + h)}Z" ${fl(v)}/>`;

  const scallop = (x0, x1, y, r, v) => {
    let s = '';
    for (let x = x0 + r; x <= x1 - r + 0.1; x += r * 2) s += `<circle cx="${rd(x)}" cy="${y}" r="${r}" ${fl(v)}/>`;
    return s;
  };

  const crenel = (x0, x1, y, w, h, v) => {
    let s = '';
    for (let x = x0; x <= x1 - w + 0.1; x += w * 2) s += `<rect x="${rd(x)}" y="${y - h}" width="${w}" height="${h}" ${fl(v)}/>`;
    return s;
  };

  // Pillared pavilion with an onion dome, the signature Rajput chhatri.
  const chhatri = (cx, by, s, p) => `<g transform="translate(${cx} ${by}) scale(${s})">
    <rect x="-11" y="-21" width="22" height="17" ${fl(p.win)} opacity=".55"/>
    <rect x="-13" y="-4" width="26" height="4" ${fl(p.dark)}/>
    <rect x="-11" y="-21" width="3" height="17" ${fl(p.body)}/><rect x="-1.5" y="-21" width="3" height="17" ${fl(p.body)}/><rect x="8" y="-21" width="3" height="17" ${fl(p.body)}/>
    <rect x="-13" y="-24.5" width="26" height="3.5" ${fl(p.body)}/>
    <path d="M-11 -24.5C-14 -37 -4 -39 0 -50C4 -39 14 -37 11 -24.5Z" ${fl(p.dome)}/>
    <rect x="-.7" y="-60" width="1.4" height="11" ${fl(p.gold)}/><circle cx="0" cy="-60" r="1.7" ${fl(p.gold)}/></g>`;

  // Stacked tiers of arched windows. tiers = [halfWidth, height, columns, rows].
  function tower(tiers, p) {
    let y = 0, s = '';
    for (const [hw, h, cols, rows] of tiers) {
      const top = y - h;
      s += `<rect x="${-hw}" y="${top}" width="${hw * 2}" height="${h}" ${fl(p.body)}/>`;
      s += `<rect x="${-hw}" y="${top}" width="6" height="${h}" ${fl(p.light)} opacity=".45"/>`;
      s += `<rect x="${hw - 6}" y="${top}" width="6" height="${h}" ${fl(p.dark)} opacity=".25"/>`;
      const cw = (hw * 2 - 20) / cols, ww = cw * 0.5, rh = (h - 16) / rows, wh = rh * 0.68;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = -hw + 10 + c * cw + (cw - ww) / 2, yy = top + 12 + r * rh + (rh - wh) / 2;
          s += arch(x - 2, yy - 2, ww + 4, wh + 2, p.light) + arch(x, yy, ww, wh, p.win);
        }
      }
      s += `<rect x="${-hw - 3}" y="${top}" width="${hw * 2 + 6}" height="3" ${fl(p.dark)}/>`;
      s += scallop(-hw - 3, hw + 3, top, 4.5, p.light);
      y = top;
    }
    return s;
  }

  /* ---------- landmarks ---------- */
  function hawa(p = PAL.pink) {
    const tiers = [[150, 110, 11, 2], [128, 60, 9, 1], [108, 55, 8, 1], [84, 45, 6, 1], [54, 35, 4, 1]];
    let s = `<rect x="-160" y="-8" width="320" height="8" ${fl(p.dark)}/>` + tower(tiers, p);
    for (const [x, y] of [[138, -110], [116, -170], [96, -225], [70, -270]]) s += chhatri(x, y, 0.85, p) + chhatri(-x, y, 0.85, p);
    return s + chhatri(-30, -305, 1, p) + chhatri(30, -305, 1, p) + chhatri(0, -305, 1.5, p);
  }

  function cityPalace(p = PAL.cream) {
    let s = tower([[110, 64, 9, 2], [88, 50, 7, 1], [68, 46, 5, 1], [48, 40, 3, 1]], p);
    for (const d of [-1, 1]) {
      const x = d === 1 ? 110 : -230;
      s += `<rect x="${x}" y="-46" width="120" height="46" ${fl(p.body)}/>` + crenel(x, x + 120, -46, 8, 7, p.body);
      for (let i = 0; i < 5; i++) s += arch(x + 10 + i * 22, -36, 12, 26, p.win);
      s += chhatri(d * 222, -46, 0.8, p) + chhatri(d * 150, -46, 0.7, p);
    }
    s += chhatri(0, -200, 1.3, p) + chhatri(-34, -200, 0.8, p) + chhatri(34, -200, 0.8, p);
    s += `<rect x="-.8" y="-290" width="1.6" height="36" ${fl(p.dark)}/><path d="M.8 -290L26 -282L.8 -274Z" ${fl('#B04A56')}/>`;
    return s;
  }

  // Dashed stroke on top of a thick stroke reads as a crenellated wall following any slope.
  const wall = (d, p, w = 12) =>
    `<path d="${d}" fill="none" stroke="${p.body}" stroke-width="${w}"/>` +
    `<path d="${d}" fill="none" stroke="${p.body}" stroke-width="${w / 2}" stroke-dasharray="6 5" transform="translate(0 ${-w * 0.75})"/>`;

  function amer(p = PAL.sand) {
    let s = `<path d="M-240 0C-200 -40 -150 -90 -90 -125C-30 -160 60 -150 110 -110C160 -70 210 -30 250 0Z" ${fl(p.dark)}/>`;
    s += wall('M-236 -8L-160 -62L-96 -108', p) + wall('M70 -132L140 -84L214 -22', p);
    s += `<rect x="-66" y="-176" width="132" height="54" ${fl(p.body)}/>` + crenel(-66, 66, -176, 8, 7, p.body);
    for (let i = 0; i < 7; i++) s += arch(-58 + i * 18, -164, 10, 24, p.win);
    s += `<rect x="-42" y="-212" width="84" height="36" ${fl(p.light)}/>`;
    for (let i = 0; i < 4; i++) s += arch(-34 + i * 20, -204, 10, 22, p.win);
    s += chhatri(-56, -176, 1, p) + chhatri(56, -176, 1, p) + chhatri(0, -212, 1.3, p);
    s += `<rect x="-126" y="-138" width="24" height="44" ${fl(p.light)}/>` + chhatri(-114, -138, 0.85, p);
    s += `<rect x="112" y="-120" width="24" height="44" ${fl(p.light)}/>` + chhatri(124, -120, 0.85, p);
    s += `<rect x="-22" y="-124" width="44" height="36" ${fl(p.dark)}/>` + arch(-10, -114, 20, 26, p.win);
    return s;
  }

  function jal(p = PAL.red) {
    let s = `<rect x="-128" y="-14" width="256" height="14" ${fl(p.dark)}/>`;
    s += `<rect x="-104" y="-96" width="208" height="82" ${fl(p.body)}/>`;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) {
      const x = -96 + c * 21.3, y = -86 + r * 34;
      s += arch(x - 1.5, y - 1.5, 15, 28, p.light) + arch(x, y, 12, 25, p.win);
    }
    s += `<rect x="-104" y="-96" width="208" height="3" ${fl(p.dark)}/>` + scallop(-104, 104, -96, 4.5, p.light);
        for (const x of [-104, 104]) s += `<rect x="${x - 13}" y="-96" width="26" height="82" ${fl(p.body)}/><rect x="${x - 13}" y="-96" width="4" height="82" ${fl(p.light)} opacity=".4"/>` + arch(x - 5, -84, 10, 20, p.win) + chhatri(x, -96, 1.15, p);
    return s + chhatri(-52, -96, 0.85, p) + chhatri(52, -96, 0.85, p) + chhatri(0, -96, 1.7, p);
  }

  function jantar(p = PAL.cream) {
    let s = `<rect x="-210" y="-6" width="420" height="6" ${fl(p.dark)}/>`;
    // Samrat Yantra: the giant gnomon with a stair on its hypotenuse
    s += `<path d="M-70 -6V-200L62 -6Z" ${fl(p.body)}/><path d="M-70 -6V-200H-56V-6Z" ${fl(p.dark)} opacity=".55"/>`;
    for (let i = 1; i < 15; i++) {
      const t = i / 15, x = -70 + 132 * t, y = -200 + 194 * t;
      s += `<path d="M${rd(x)} ${rd(y)}h-13" stroke="${p.dark}" stroke-width="1.8"/>`;
    }
    s += chhatri(-63, -200, 0.8, p);
    // two quadrant walls
    s += `<path d="M76 -6V-96A96 96 0 0 0 -20 0Z" ${fl(p.light)}/><path d="M76 -6V-96" stroke="${p.dark}" stroke-width="3"/>`;
    // hemispherical bowl instrument
    s += `<path d="M104 -6A56 56 0 0 1 216 -6Z" ${fl(p.body)}/><path d="M118 -6A42 42 0 0 1 202 -6Z" ${fl(p.dark)} opacity=".35"/>`;
    for (let i = 1; i < 4; i++) s += `<path d="M160 -6L${rd(160 + (i - 2) * 30)} -48" stroke="${p.light}" stroke-width="1.5"/>`;
    // small pillar instruments
    s += `<rect x="-190" y="-44" width="22" height="38" ${fl(p.light)}/><path d="M-190 -44L-168 -44L-190 -64Z" ${fl(p.dark)}/>`;
    s += `<rect x="-150" y="-30" width="18" height="24" ${fl(p.body)}/><path d="M-150 -30L-132 -30L-150 -46Z" ${fl(p.dark)}/>`;
    return s;
  }

  function nahargarh(p = PAL.sand) {
    let s = `<path d="M-240 0V-46C-190 -66 -130 -92 -66 -108C0 -124 62 -118 122 -100C172 -86 214 -62 240 -40V0Z" ${fl(p.dark)}/>`;
    s += wall('M-214 -60C-160 -78 -110 -98 -60 -112L58 -118L122 -100L214 -62', p, 10);
    for (const [x, y] of [[-70, -108], [56, -116]]) s += `<rect x="${x - 13}" y="${y - 44}" width="26" height="46" ${fl(p.light)}/>` + chhatri(x, y - 44, 0.85, p);
    s += `<rect x="-30" y="-140" width="60" height="34" ${fl(p.body)}/>` + crenel(-30, 30, -140, 8, 7, p.body) + arch(-9, -130, 18, 24, p.win) + chhatri(0, -140, 1.1, p);
    for (const x of [-160, 150]) s += chhatri(x, x < 0 ? -70 : -70, 0.7, p);
    return s;
  }

  const street = (x0, x1, y, rand, p, hmin, hmax) => {
    let x = x0, s = '';
    while (x < x1) {
      const w = 48 + rand() * 52, h = hmin + rand() * (hmax - hmin);
      s += `<rect x="${rd(x)}" y="${rd(y - h)}" width="${rd(w)}" height="${rd(h + 40)}" ${fl(p.body)}/>`;
      s += `<rect x="${rd(x - 3)}" y="${rd(y - h - 4)}" width="${rd(w + 6)}" height="5" ${fl(p.dark)}/>`;
      const n = Math.max(1, Math.floor(w / 24));
      for (let i = 0; i < n; i++) s += arch(x + 8 + i * ((w - 16) / n) + 2, y - h + 14, 10, 17, p.win);
      if (h > 90) for (let i = 0; i < n; i++) s += arch(x + 8 + i * ((w - 16) / n) + 2, y - h + 44, 10, 17, p.win);
      if (rand() > 0.55) s += chhatri(rd(x + w / 2), rd(y - h - 4), 0.7, p);
      x += w + rand() * 3;
    }
    return s;
  };

  /* ---------- place cards (400x500, clipped to an arch by CSS) ---------- */
  const FAR = 'M0 380L60 340L130 372L210 322L290 366L350 336L400 362V500H0Z';
  function card(id, { label, sky, sun, far, ground, body, extra = '' }) {
    return `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">
      <defs><linearGradient id="cs-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
      <rect width="400" height="500" fill="url(#cs-${id})"/>
      ${sun ? `<circle cx="${sun.x}" cy="${sun.y}" r="${sun.r * 1.7}" fill="${sun.c}" opacity=".2"/><circle cx="${sun.x}" cy="${sun.y}" r="${sun.r}" fill="${sun.c}"/>` : ''}
      ${far ? `<path d="${FAR}" fill="${far}"/>` : ''}
      ${body}
      ${ground ? `<rect y="442" width="400" height="60" fill="${ground}"/>` : ''}
      ${extra}</svg>`;
  }

  const stars = (n, seed, w, h) => {
    const r = mulberry(seed);
    let s = '';
    for (let i = 0; i < n; i++) s += `<circle cx="${rd(r() * w)}" cy="${rd(r() * h)}" r="${rd(0.6 + r() * 1.4)}" fill="#FFF3D6" opacity="${rd(0.5 + r() * 0.5)}"/>`;
    return s;
  };

  const CARDS = {
    hawa: () => card('hawa', {
      label: 'Illustration of Hawa Mahal glowing at sunrise',
      sky: ['#F5A9A0', '#FFE6C4'], sun: { x: 312, y: 170, r: 46, c: '#FFB347' }, far: '#F0BFAE', ground: '#B85A4F',
      body: place(hawa(PAL.pink), 200, 452, 0.94),
    }),
    amer: () => card('amer', {
      label: 'Illustration of Amer Fort on its hill',
      sky: ['#F7C77E', '#FFEBC9'], sun: { x: 92, y: 150, r: 42, c: '#F29A2E' }, far: '#EBC18E', ground: '#8E5F36',
      body: place(amer(PAL.sand), 200, 452, 0.95),
    }),
    city: () => card('city', {
      label: 'Illustration of the City Palace and its flag',
      sky: ['#E8A3B5', '#FFEFD8'], sun: { x: 330, y: 130, r: 34, c: '#FFD27A' }, far: '#EFC1CB', ground: '#B0707D',
      body: place(cityPalace(PAL.cream), 200, 458, 0.84),
    }),
    jal: () => {
      const j = (s) => place(jal(PAL.red), 200, 410, s);
      const refl = `<g opacity=".28"><g transform="translate(200 410) scale(1.35 -1.1)">${jal(PAL.red)}</g></g>`;
      let ripples = '';
      for (let i = 0; i < 9; i++) ripples += `<path d="M${40 + (i * 53) % 300} ${430 + i * 7}h${30 + (i * 17) % 40}" stroke="#FFE7C6" stroke-width="1.5" opacity=".35"/>`;
      return card('jal', {
        label: 'Illustration of Jal Mahal floating on Man Sagar Lake at sunset',
        sky: ['#6A3A7A', '#FFAE6A'], sun: { x: 90, y: 300, r: 52, c: '#FF8A3D' }, far: '#8F4A78',
        body: `<rect y="410" width="400" height="100" fill="#3B6E8A"/><rect y="410" width="400" height="100" fill="#F08A5D" opacity=".28"/>` + j(1.35) + refl + ripples,
      });
    },
    jantar: () => card('jantar', {
      label: 'Illustration of the giant sundial at Jantar Mantar',
      sky: ['#79BEDD', '#FFF1D6'], sun: { x: 320, y: 110, r: 38, c: '#FFE07A' }, far: '#D8E2D8', ground: '#C9A46E',
      body: place(jantar(PAL.cream), 200, 452, 0.94),
    }),
    nahar: () => {
      const r = mulberry(11);
      let city = `<path d="M0 500V440C60 430 120 452 180 446C250 440 320 452 400 436V500Z" fill="#2B1230"/>`;
      for (let i = 0; i < 46; i++) city += `<rect x="${rd(r() * 396)}" y="${rd(452 + r() * 40)}" width="${rd(2 + r() * 3)}" height="${rd(2 + r() * 3)}" fill="#FFC857" opacity="${rd(0.5 + r() * 0.5)}"/>`;
      return card('nahar', {
        label: 'Illustration of Nahargarh Fort above the city lights at dusk',
        sky: ['#2A1E58', '#F08A63'], sun: { x: 130, y: 350, r: 44, c: '#FFB35C' }, far: '#5B2D66',
        body: stars(36, 3, 400, 240) + place(nahargarh(haze(PAL.deep, '#2B1230', 0.35)), 200, 440, 0.98),
        extra: city,
      });
    },
  };

  /* ---------- food (120x120) ---------- */
  const FOOD = {
    kachori: () => `<circle cx="60" cy="60" r="44" fill="#DE9F45"/><circle cx="60" cy="60" r="35" fill="#EDBA68"/>
      <path d="M60 60m-24 0a24 24 0 0 1 48 0M60 60m-15 0a15 15 0 0 0 30 0M60 60m-6 0a6 6 0 0 1 12 0" fill="none" stroke="#C88A38" stroke-width="3" stroke-linecap="round"/>
      ${[[38, 44], [80, 40], [84, 72], [44, 82], [62, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#B57228"/>`).join('')}
      <circle cx="98" cy="98" r="14" fill="#F6E7CF"/><circle cx="98" cy="98" r="9" fill="#5C8F3A"/>`,
    ghewar: () => {
      let h = '';
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
        const x = 24 + c * 14 + (r % 2 ? 7 : 0), y = 26 + r * 13;
        if ((x - 60) ** 2 + (y - 60) ** 2 < 36 ** 2) h += `<circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="#C88A2F" stroke-width="2"/>`;
      }
      return `<circle cx="60" cy="60" r="46" fill="#F1C56B"/><circle cx="60" cy="60" r="40" fill="#F7D98D"/>${h}
        <ellipse cx="60" cy="58" rx="16" ry="11" fill="#FFF4E2"/>
        ${[[52, 55, 20], [62, 52, -30], [68, 60, 50], [54, 62, -60]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width="9" height="2.6" rx="1.3" fill="#7BA649" transform="rotate(${a} ${x} ${y})"/>`).join('')}
        <path d="M56 56l6 4M60 54l4 6" stroke="#F08A1E" stroke-width="1.5" stroke-linecap="round"/>`;
    },
    laalmaas: () => `<path d="M14 56A46 46 0 0 0 106 56Z" fill="#6E2A22"/><ellipse cx="60" cy="56" rx="46" ry="13" fill="#B72E22"/>
      <ellipse cx="60" cy="56" rx="38" ry="9" fill="#D2452F"/>
      <path d="M40 54q8 -4 16 0M64 58q8 -4 16 0" stroke="#F6C77A" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M78 46q12 -6 20 4" stroke="#7B1D14" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M44 38q-6 -10 2 -16q6 -6 0 -14M62 36q-6 -10 2 -16q6 -6 0 -14M80 38q-6 -10 2 -16" stroke="#FFF4E2" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".6"/>`,
    lassi: () => `<path d="M32 36H88L80 102Q60 110 40 102Z" fill="#C4733B"/><path d="M38 60H82" stroke="#A85B2A" stroke-width="3"/>
      <ellipse cx="60" cy="36" rx="28" ry="8" fill="#FFF4E2"/>
      <path d="M36 34q4 -14 16 -10q6 -10 16 -2q12 -2 14 12Z" fill="#FFF9EE"/>
      ${[[48, 30], [58, 26], [68, 31], [76, 34]].map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="2" rx="1" fill="#7BA649"/>`).join('')}
      <circle cx="60" cy="22" r="3" fill="#B72E22"/>`,
    dalbati: () => `<path d="M8 74A34 34 0 0 0 76 74Z" fill="#8E5F36"/><ellipse cx="42" cy="74" rx="34" ry="8" fill="#E8B23E"/>
      ${[[80, 60], [98, 74], [78, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#D89A52"/><path d="M${x - 8} ${y - 6}l6 6l-2 8M${x + 2} ${y - 10}l4 8" stroke="#A86A28" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('')}
      ${[[22, 92], [30, 98], [38, 92], [46, 99], [54, 93], [62, 100], [26, 104], [42, 106], [58, 106]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#E4B060"/>`).join('')}`,
    chai: () => `<ellipse cx="60" cy="104" rx="40" ry="6" fill="#000" opacity=".12"/>
      <path d="M34 48H86L79 100Q60 108 41 100Z" fill="#B85A34"/><path d="M38 64H82" stroke="#95431F" stroke-width="3"/>
      <ellipse cx="60" cy="48" rx="26" ry="7" fill="#7A3E1E"/><ellipse cx="60" cy="48" rx="21" ry="4.6" fill="#B9773F"/>
      <path d="M48 36q-8 -10 0 -18q6 -8 0 -16M62 34q-8 -10 0 -18q6 -8 0 -16M76 36q-8 -10 0 -18" stroke="#8A6A5C" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".55"/>`,
  };

  /* ---------- craft tiles (square, sliced to fill) ---------- */
  const gem = (cx, cy, s, c1, c2) => `<g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-30 -12L-14 -30H14L30 -12L0 34Z" fill="${c1}"/><path d="M-30 -12H30L0 34Z" fill="${c2}" opacity=".55"/>
    <path d="M-14 -30L-8 -12L0 34L8 -12L14 -30M-30 -12H30" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" fill="none"/></g>`;

  const CRAFT = {
    block: () => {
      const f = (x, y) => `<g transform="translate(${x} ${y})">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-11" rx="5" ry="9" fill="#F6E7CF" transform="rotate(${a})"/>`).join('')}<circle r="4.5" fill="#E0A73C"/></g>`;
      return `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><pattern id="bp" width="72" height="72" patternUnits="userSpaceOnUse">${f(18, 18)}${f(54, 54)}<path d="M54 12q10 8 0 20q-8 -10 0 -20ZM18 48q10 8 0 20q-8 -10 0 -20Z" fill="#8FB1D9"/></pattern></defs><rect width="400" height="400" fill="#2B3768"/><rect width="400" height="400" fill="url(#bp)"/></svg>`;
    },
    pottery: () => `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><pattern id="pt" width="100" height="100" patternUnits="userSpaceOnUse">
      <circle cx="50" cy="50" r="34" fill="none" stroke="#1F5FA5" stroke-width="3"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="50" cy="26" rx="6" ry="14" fill="#1E9AA5" transform="rotate(${a} 50 50)"/>`).join('')}
      <circle cx="50" cy="50" r="9" fill="#1F5FA5"/><circle cx="50" cy="50" r="3.5" fill="#F5F1E6"/>
      <path d="M0 0q8 12 0 24q-8 -12 0 -24ZM100 0q8 12 0 24q-8 -12 0 -24ZM0 100q8 -12 0 -24q-8 12 0 24ZM100 100q8 -12 0 -24q-8 12 0 24Z" fill="#1E7A85"/></pattern></defs>
      <rect width="400" height="400" fill="#F5F1E6"/><rect width="400" height="400" fill="url(#pt)"/></svg>`,
    bangles: () => {
      const cols = ['#D9354B', '#E0A73C', '#2E8B6F', '#F08AAE', '#5B3A8E'];
      let s = '';
      for (let i = 0; i < 7; i++) {
        const c = cols[i % 5];
        s += `<circle cx="${150 + i * 18}" cy="${120 - i * 3}" r="${58 + i * 5}" fill="none" stroke="${c}" stroke-width="12"/><circle cx="${150 + i * 18}" cy="${120 - i * 3}" r="${58 + i * 5}" fill="none" stroke="#FFF4E2" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".8"/>`;
      }
      return `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="400" height="400" fill="#6E1B3B"/>${s}</svg>`;
    },
    gems: () => `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="400" height="400" fill="#241033"/>
      ${gem(84, 92, 1.5, '#D9354B', '#7A0F2A')}${gem(196, 62, 1.05, '#2FB39A', '#0F6B5E')}${gem(300, 98, 1.4, '#F2B632', '#B3701A')}${gem(150, 150, .8, '#8B5CF6', '#4B2A9E')}${gem(372, 40, .6, '#F08AAE', '#B04A7A')}
      <circle cx="240" cy="130" r="2.5" fill="#fff"/><circle cx="34" cy="30" r="2" fill="#fff"/><circle cx="350" cy="150" r="2.4" fill="#fff"/><circle cx="130" cy="30" r="1.8" fill="#fff"/></svg>`,
    mojari: () => {
      const shoe = (x, y, rot, sc, c) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})"><path d="M-80 12Q-82 -22 -36 -26Q16 -30 46 -16Q80 -34 92 -70Q112 -58 104 -22Q98 12 60 14Z" fill="${c}"/>
        <path d="M-80 12Q-40 22 60 14L58 24Q-40 34 -78 22Z" fill="#5E2231"/>
        <path d="M-30 -10Q10 -16 44 -4" stroke="#F2C56B" stroke-width="3" fill="none"/>${[-20, -6, 8, 22, 36].map((dx, i) => `<circle cx="${dx}" cy="${-10 + (i % 2) * 5}" r="2.6" fill="#F2C56B"/>`).join('')}</g>`;
      return `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="400" height="400" fill="#F4A81D"/>${shoe(130, 112, -6, .85, '#B0244B')}${shoe(285, 96, 8, .7, '#1E7A85')}</svg>`;
    },
  };

  /* ---------- hero panorama (1600x900) ---------- */
  function hero() {
    const rnd = mulberry(21);
    const hz = (p, t, to = '#FBD9B6') => haze(p, to, t);
    const kite = (x, y, c, c2, d) => `<g class="kite" style="animation-delay:${d}s"><g transform="translate(${x} ${y})">
      <path d="M0 -34L22 0L0 42L-22 0Z" fill="${c}"/><path d="M0 -34L22 0L0 0Z" fill="${c2}"/><path d="M0 -34V42M-22 0H22" stroke="#4B1727" stroke-width="1" opacity=".5"/>
      <path d="M0 42q-10 34 6 70t-4 80" fill="none" stroke="#4B1727" stroke-width="1.2" opacity=".55"/></g></g>`;
    const bird = (y, dur, delay, s = 1) => `<g class="bird" style="--y:${y}px;--s:${s};animation-duration:${dur}s;animation-delay:${delay}s"><path d="M0 0q6 -7 12 0q6 -7 12 0" fill="none" stroke="#7A3341" stroke-width="2.2" stroke-linecap="round"/></g>`;
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
      <defs><radialGradient id="hglow"><stop offset="0" stop-color="#FFC061" stop-opacity=".75"/><stop offset="1" stop-color="#FFC061" stop-opacity="0"/></radialGradient></defs>
      <g class="px" data-depth=".42"><circle cx="1330" cy="340" r="290" fill="url(#hglow)"/><circle cx="1330" cy="340" r="96" fill="#FFB347"/><circle cx="1330" cy="340" r="96" fill="#FFD27A" opacity=".5"/></g>
      <g class="px" data-depth=".36"><path d="M0 570L140 500L260 545L420 470L560 532L700 480L860 545L1020 468L1200 532L1360 482L1500 524L1600 490V900H0Z" fill="#EDB3A5"/></g>
      <g class="px" data-depth=".3"><path d="M420 720C520 640 640 600 780 596C900 592 990 640 1070 720V900H420Z" fill="#E4A08F"/></g>
      <g class="px" data-depth=".24"><path d="M960 720C1050 650 1160 606 1270 596C1390 585 1500 566 1600 526V900H960Z" fill="#D98D82"/>
        ${place(amer({ ...hz(PAL.sand, 0.45, '#EBA898'), dark: '#D98D82' }), 1462, 660, 0.62)}</g>
      <g class="px" data-depth=".14">${street(-20, 1620, 830, rnd, hz(PAL.pink, 0.25), 60, 150)}${place(hawa(PAL.pink), 1130, 840, 1.5)}</g>
      <g class="px" data-depth=".05">${street(-20, 1620, 910, rnd, PAL.deep, 34, 80)}</g>
      <g class="px" data-depth=".5">${kite(1010, 200, '#E0447A', '#F4A81D', 0)}${kite(1500, 160, '#1E7A85', '#F4A81D', -2)}${kite(1240, 110, '#F4A81D', '#B04A56', -4)}</g>
      ${bird(150, 46, 0)}${bird(230, 58, -14, .8)}${bird(90, 52, -30, 1.1)}${bird(310, 64, -8, .7)}${bird(200, 40, -22, .9)}
    </svg>`;
  }

  /* ---------- day/night scene (1200x560) ---------- */
  function scene() {
    const p = { ...PAL.red, win: 'var(--win)' };
    const rnd = mulberry(9);
    let ripples = '';
    for (let i = 0; i < 12; i++) ripples += `<path class="ripple" style="animation-delay:${rd(-i * 0.7)}s" d="M${rd(60 + rnd() * 1050)} ${rd(440 + rnd() * 100)}h${rd(30 + rnd() * 60)}"/>`;
    const palace = jal(p);
    return `<svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Jal Mahal on Man Sagar Lake with the Aravalli hills, changing from sunrise to night">
      <defs>
        <radialGradient id="sglow"><stop offset="0" style="stop-color:var(--sun-c)" stop-opacity=".85"/><stop offset="1" style="stop-color:var(--sun-c)" stop-opacity="0"/></radialGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--water-a)"/><stop offset="1" style="stop-color:var(--water-b)"/></linearGradient>
        <linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <mask id="rfm" maskUnits="userSpaceOnUse" x="0" y="428" width="1200" height="132"><rect x="0" y="428" width="1200" height="132" fill="url(#rf)"/></mask>
        <mask id="cres" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120"><rect x="-60" y="-60" width="120" height="120" fill="#fff"/><circle cx="16" cy="-8" r="30" fill="#000"/></mask>
      </defs>
      <g class="stars">${stars(70, 5, 1200, 300)}</g>
      <g class="sun"><circle r="170" fill="url(#sglow)"/><circle r="58" style="fill:var(--sun-c)"/></g>
      <g class="moon"><circle r="90" fill="#FFF3D6" opacity=".08"/><circle r="34" fill="#FFF3D6" mask="url(#cres)"/></g>
      <path d="M0 372L120 306L240 346L380 274L520 336L650 292L800 344L940 282L1080 332L1200 300V440H0Z" style="fill:var(--hill-far)"/>
      <path d="M0 430C100 346 220 312 330 332C440 352 480 404 560 430Z" style="fill:var(--hill-mid)"/>
      <path d="M660 430C760 388 880 336 1000 326C1100 318 1160 336 1200 326V430Z" style="fill:var(--hill-mid)"/>
      <path d="M60 394L161 350L246 335L320 340" fill="none" stroke-width="8" style="stroke:var(--wall)"/><path d="M60 394L161 350L246 335L320 340" fill="none" stroke-width="5" stroke-dasharray="6 5" transform="translate(0 -7)" style="stroke:var(--wall)"/>
      <rect y="428" width="1200" height="132" fill="url(#water)"/>
      <ellipse cx="600" cy="430" rx="190" ry="9" style="fill:var(--hill-mid)"/>
      <g mask="url(#rfm)" opacity=".5"><g class="palace" transform="translate(600 430) scale(1.5 -1.1)">${palace}</g></g>
      <g class="ripples">${ripples}</g>
      <g class="palace" transform="translate(600 430) scale(1.5)">${palace}</g>
      <path d="M0 560V492C70 474 150 490 230 516L300 560Z" style="fill:var(--shore)"/><path d="M1200 560V500C1130 484 1050 496 970 520L900 560Z" style="fill:var(--shore)"/>
    </svg>`;
  }

  /* ---------- mount ---------- */
  function mount() {
    document.querySelectorAll('[data-art]').forEach((el) => { const f = CARDS[el.dataset.art]; if (f) el.innerHTML = f(); });
    document.querySelectorAll('[data-food]').forEach((el) => { const f = FOOD[el.dataset.food]; if (f) el.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true">${f()}</svg>`; });
    document.querySelectorAll('[data-craft]').forEach((el) => { const f = CRAFT[el.dataset.craft]; if (f) el.innerHTML = f(); });
    document.querySelectorAll('[data-hero]').forEach((el) => { el.innerHTML = hero(); });
    document.querySelectorAll('[data-scene]').forEach((el) => { el.innerHTML = scene(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
