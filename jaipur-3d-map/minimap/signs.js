// The signs on the small map, drawn in code on a square from -12 to 12. Each is painted once and then only copied.
const INK = '#2A1118', CREAM = '#FFF6E9', YELLOW = '#F2B92B', ROSE = '#E07F6C', PINK = '#C93A73', BLUE = '#2F62B5', RED = '#D8392B', BROWN = '#6B4030';
const disc = (g, fill, ring = INK) => { g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 2; g.strokeStyle = ring; g.stroke(); };
const shape = (g, fill, path) => { g.fillStyle = fill; g.fill(new Path2D(path)); };
const SIGNS = {
  you(g) { const p = new Path2D('M0 -11 L8.6 9.4 L0 4.8 L-8.6 9.4 Z'); g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke(p); g.fillStyle = CREAM; g.fill(p); },
  // Where to go. The same yellow as its label in the ride
  pickup(g) { disc(g, YELLOW); shape(g, INK, 'M-2.9 -3.5 a2.9 2.9 0 1 1 5.8 0 a2.9 2.9 0 1 1 -5.8 0 Z M-5.4 6.2 a5.4 5.6 0 0 1 10.8 0 Z'); },
  drop(g) { disc(g, YELLOW); shape(g, INK, 'M-4.6 -6.8 H-2.9 V-6.2 H6 L3.7 -3 L6 0.2 H-2.9 V7 H-4.6 Z'); },
  point(g) { g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = INK; const p = new Path2D('M0 -11 L6 -3 H-6 Z'); g.stroke(p); g.fillStyle = YELLOW; g.fill(p); }, // which way it is, when it is off the map
  // What is going on
  cow(g) { disc(g, CREAM); shape(g, INK, 'M-6.6 -6.6 C-6.4 -4 -4.6 -3 -3 -3 L-3 -4.6 C-4.6 -4.6 -5.4 -5.4 -6.6 -6.6 Z M6.6 -6.6 C6.4 -4 4.6 -3 3 -3 L3 -4.6 C4.6 -4.6 5.4 -5.4 6.6 -6.6 Z'); shape(g, BROWN, 'M-3.4 -4.4 H3.4 L7.6 -2.2 L4 -0.6 L3 4 A3.2 3 0 0 1 -3 4 L-4 -0.6 L-7.6 -2.2 Z'); shape(g, '#F0B9A6', 'M-3 3.4 a3 2.5 0 1 1 6 0 a3 2.5 0 1 1 -6 0 Z'); },
  baraat(g) { disc(g, PINK); shape(g, CREAM, 'M-3 -6.4 L5.6 -7.6 V3.2 A2.7 2.2 0 1 1 3.8 1.2 V-3.6 L-1.2 -2.9 V4.8 A2.7 2.2 0 1 1 -3 2.8 Z'); },
  convoy(g) { disc(g, CREAM); shape(g, INK, 'M-4.4 -3.4 H4.4 L6 0.6 V5.2 H4 V3.8 H-4 V5.2 H-6 V0.6 Z'); shape(g, '#BFD6E6', 'M-3.4 -2.2 H3.4 L4.3 0.4 H-4.3 Z'); shape(g, RED, 'M-1.9 -3.4 V-5.6 A1.9 1.9 0 0 1 1.9 -5.6 V-3.4 Z'); },
  pothole(g) { disc(g, CREAM); shape(g, INK, 'M-6.4 0.8 L-4.4 -2.6 L-1.4 -2.2 L0.8 -3.8 L4.6 -2.4 L6.6 0.6 L4.4 3.4 L1 3 L-2 4.4 L-5 3 Z'); shape(g, '#8C6A5C', 'M-3.8 1.4 L-1 0 L2 0.8 L4 0.4 L3 2 L0 1.8 L-2 2.8 Z'); },
  police(g) { disc(g, BLUE, CREAM); shape(g, CREAM, 'M0 -6.8 L1.9 -2.2 L6.7 -2.1 L3 1 L4.2 5.8 L0 3.1 L-4.2 5.8 L-3 1 L-6.7 -2.1 L-1.9 -2.2 Z'); },
  other(g) { disc(g, CREAM); shape(g, RED, 'M-1.5 -6.6 H1.5 L1 1.8 H-1 Z M-1.6 4.6 a1.6 1.6 0 1 1 3.2 0 a1.6 1.6 0 1 1 -3.2 0 Z'); },
  // Hawa Mahal: its stepped front with the little domes
  hawa(g) { g.beginPath(); g.roundRect(-10, -10, 20, 20, 5); g.fillStyle = CREAM; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); shape(g, ROSE, 'M-7.4 7 V1.4 A1.6 1.8 0 0 1 -4.4 1.4 V-2.4 A1.5 1.8 0 0 1 -1.7 -2.8 V-5.4 A1.7 2 0 0 1 1.7 -5.4 V-2.8 A1.5 1.8 0 0 1 4.4 -2.4 V1.4 A1.6 1.8 0 0 1 7.4 1.4 V7 Z'); shape(g, INK, 'M-1.3 7 V3.4 A1.3 1.4 0 0 1 1.3 3.4 V7 Z M-5.6 6 V3.4 H-4.2 V6 Z M4.2 6 V3.4 H5.6 V6 Z'); },
};
export const KINDS = ['cow', 'baraat', 'convoy', 'pothole', 'police'];

// size: how wide on the screen, in CSS pixels. sharp: pixels of the screen to one of those
export function createSigns(sharp) {
  const made = new Map();
  return (kind, size) => {
    const key = kind + size;
    if (made.has(key)) return made.get(key);
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.width = canvas.height = Math.ceil(size * sharp);
    g.setTransform(canvas.width / 24, 0, 0, canvas.width / 24, canvas.width / 2, canvas.width / 2);
    (SIGNS[kind] ?? SIGNS.other)(g);
    made.set(key, canvas);
    return canvas;
  };
}
