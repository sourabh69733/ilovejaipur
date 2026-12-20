// The small overview map: where you are, which way you look, and which streets you can walk. North is up.
const NEAR = 430; // metres across on the closer of its two scales
const COLOURS = { land: '#F6E7D2', street: '#FFFFFF', edge: '#E2C9A6', walk: '#B04A56', ink: '#4B1727', cream: '#FFF6E9' };

// walks: the walkable parts as rings of [x, y]. marks: [name, x, y]. onGo gets the map point that was clicked.
export function createOverview({ canvas, size: [WIDTH, HEIGHT], walks, marks, onGo }) {
  const g = canvas.getContext('2d');
  let data = null, bases = {}, across = 0, shown = '', last = null;

  function base(near) {
    const scale = near ? across / NEAR : across / Math.max(WIDTH, HEIGHT), [x0, y0, x1, y1] = near ? data.box : [0, 0, WIDTH, HEIGHT];
    const c = document.createElement('canvas'), b = c.getContext('2d');
    c.width = Math.ceil((x1 - x0) * scale); c.height = Math.ceil((y1 - y0) * scale);
    b.fillStyle = COLOURS.land;
    b.fillRect(0, 0, c.width, c.height);
    b.setTransform(scale, 0, 0, -scale, -x0 * scale, y1 * scale);
    b.lineCap = b.lineJoin = 'round';
    const unit = near ? 1 : 5, rows = near ? data.near : data.city;
    for (const [colour, extra] of [[COLOURS.edge, near ? 3 : 26], [COLOURS.street, 0]]) for (const size of [1, 2, 3]) {
      b.strokeStyle = colour;
      b.lineWidth = (near ? [0, 5, 10, 15] : [0, 14, 34, 50])[size] + extra;
      b.beginPath();
      for (const r of rows) {
        if (r[0] !== size) continue;
        let x = r[1], y = r[2];
        b.moveTo(x * unit, y * unit);
        for (let i = 3; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; b.lineTo(x * unit, y * unit); }
      }
      b.stroke();
    }
    b.fillStyle = b.strokeStyle = COLOURS.walk;
    b.lineWidth = near ? 0.1 : 34;
    for (const ring of walks) { b.beginPath(); for (const [x, y] of ring) b.lineTo(x, y); b.closePath(); b.globalAlpha = near ? 0.75 : 1; b.fill(); if (!near) b.stroke(); }
    return { c, scale, x0, y1 };
  }

  function draw(at) {
    last = at;
    if (!data || !canvas.clientWidth) return;
    const px = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio));
    if (px !== across) { across = canvas.width = canvas.height = px; bases = {}; shown = ''; }
    const [bx0, by0, bx1, by1] = data.box, near = at.span < 420 && at.x > bx0 + 40 && at.x < bx1 - 40 && at.y > by0 + 40 && at.y < by1 - 40;
    const key = `${near}${(at.x * (near ? 1 : 0.2)).toFixed(0)},${(at.y * (near ? 1 : 0.2)).toFixed(0)},${(at.turn / 2).toFixed(0)}`;
    if (key === shown) return;
    shown = key;
    const b = bases[near] ??= base(near), dot = px / 132;
    const left = near ? at.x - NEAR / 2 : WIDTH / 2 - px / b.scale / 2, top = near ? at.y + NEAR / 2 : HEIGHT / 2 + px / b.scale / 2; // map point at the canvas corner
    const to = (x, y) => [(x - left) * b.scale, (top - y) * b.scale];
    view = { left, top, scale: b.scale };
    g.fillStyle = COLOURS.land;
    g.fillRect(0, 0, px, px);
    g.drawImage(b.c, ...to(b.x0, b.y1).map(Math.round));
    g.font = `600 ${10 * dot}px "DM Sans", system-ui, sans-serif`;
    g.textBaseline = 'middle';
    for (const [name, x, y, always] of marks) {
      if (!near && !always) continue;
      const [mx, my] = to(x, y), wide = g.measureText(name).width, right = mx + wide + 8 * dot > px && mx - wide - 8 * dot > 0;
      g.fillStyle = COLOURS.ink;
      g.beginPath(); g.arc(mx, my, 2.6 * dot, 0, 7); g.fill();
      g.strokeStyle = COLOURS.cream; g.lineWidth = 3 * dot;
      g.textAlign = right ? 'right' : 'left';
      const tx = right ? mx - 6 * dot : Math.min(mx + 6 * dot, px - wide - 3 * dot);
      g.strokeText(name, tx, my); g.fillText(name, tx, my);
    }
    // You: a dot with the cone you look into
    const [x, y] = to(at.x, at.y), a = -Math.PI / 2 - at.turn * Math.PI / 180, r = 26 * dot;
    const fade = g.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, 'rgba(75,23,39,.7)'); fade.addColorStop(1, 'rgba(75,23,39,0)');
    g.fillStyle = fade;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - 0.55, a + 0.55); g.fill();
    g.fillStyle = COLOURS.ink; g.strokeStyle = COLOURS.cream; g.lineWidth = 2 * dot;
    g.beginPath(); g.arc(x, y, 5 * dot, 0, 7); g.fill(); g.stroke();
    g.textAlign = 'center';
    g.font = `700 ${11 * dot}px "DM Sans", system-ui, sans-serif`;
    g.fillText('N', px / 2, 9 * dot);
  }
  let view = null;
  canvas.addEventListener('click', (e) => {
    if (!view) return;
    const r = canvas.getBoundingClientRect(), k = across / r.width / view.scale;
    onGo(view.left + (e.clientX - r.left) * k, view.top - (e.clientY - r.top) * k);
  });
  return {
    draw,
    async load() {
      try {
        const r = await fetch(new URL('./overview.json', import.meta.url));
        if (!r.ok) throw new Error(`${r.status} for overview.json`);
        data = await r.json();
        canvas.hidden = false;
        if (last) draw(last);
      } catch (error) { console.warn(error); } // the map works without it
    },
  };
}
