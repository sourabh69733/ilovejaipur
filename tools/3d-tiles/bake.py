"""Packs building outlines, heights and streets into small tiles. The format is in README.md."""
import gzip, json, math, os, struct, sys
from collections import defaultdict
import numpy as np
import mapbox_earcut as earcut
from PIL import Image, ImageDraw
from pyproj import Transformer

data, out = sys.argv[1:3]
UNIT, TILE = 0.2, int(os.environ.get('TILE', 512))
LON0, LAT0 = 75.805, 26.905
utm = Transformer.from_crs(4326, 32643, always_xy=True)
x0, y0 = utm.transform(LON0, LAT0)
x1, y1 = utm.transform(75.842, 26.936)
heights = np.load(f'{data}/heights.npy')
H, W = heights.shape
local = lambda p: (lambda q: (q[0] - x0, q[1] - y0))(utm.transform(p[0], p[1]))

# Fixes for places the sources get wrong, by the point they contain: forced height in metres.
# Hawa Mahal: the raster averages the tall street front into the low wings. The front is modelled in hawa.js.
FORCE_HEIGHT = [((2125, 2085), 9.0)]

# Rough line of the old city wall through its gates. Inside it, buildings get the pink colours.
WALL = [(398, 3500), (398, 2386), (518, 1566), (1181, 1325), (2000, 1132), (2796, 1036), (3700, 891), (3700, 3500)]

# Street widths in metres, by class. Classes not listed are left out (metro, railway).
WIDTH = dict(trunk=10, primary=9, secondary=8, tertiary=7, residential=4, living_street=3.5, unclassified=4,
             unknown=2.5, service=3, pedestrian=3, footway=2, path=2, steps=2)

def area(r):
    return sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r))) / 2

def inside(p, r):
    hit = False
    for (ax, ay), (bx, by) in zip(r, r[1:] + r[:1]):
        if (ay > p[1]) != (by > p[1]) and p[0] < ax + (p[1] - ay) * (bx - ax) / (by - ay):
            hit = not hit
    return hit

def simplify(p, tol):
    if len(p) < 3:
        return p
    (ax, ay), (bx, by) = p[0], p[-1]
    length = math.hypot(bx - ax, by - ay)
    d = [abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / length if length > 1e-6 else math.hypot(x - ax, y - ay)
         for x, y in p[1:-1]]
    i = max(range(len(d)), key=d.__getitem__) + 1
    return simplify(p[:i + 1], tol)[:-1] + simplify(p[i:], tol) if d[i - 1] > tol else [p[0], p[-1]]

def clean_ring(points, tol, anticlockwise):
    r = [local(p) for p in points[:-1]]
    far = max(range(len(r)), key=lambda i: math.dist(r[i], r[0]))
    r = simplify(r[:far + 1], tol)[:-1] + simplify(r[far:] + [r[0]], tol)[:-1]
    if len(r) < 3:
        return None
    return r if (area(r) > 0) == anticlockwise else r[::-1]

def is_convex(r):
    n = len(r)
    return all((r[i - 1][0] - r[i - 2][0]) * (r[i][1] - r[i - 1][1]) - (r[i - 1][1] - r[i - 2][1]) * (r[i][0] - r[i - 1][0]) > -1e-6
               for i in range(n))

def roof_height(rings):
    xs, ys = [p[0] for p in rings[0]], [p[1] for p in rings[0]]
    c0, c1 = max(0, int(min(xs))), min(W, int(max(xs)) + 1)
    r0, r1 = max(0, int(H - max(ys))), min(H, int(H - min(ys)) + 1)
    if c1 <= c0 or r1 <= r0:
        return 0
    mask = Image.new('1', (c1 - c0, r1 - r0))
    draw = ImageDraw.Draw(mask)
    for i, ring in enumerate(rings):
        draw.polygon([(x - c0, H - y - r0) for x, y in ring], fill=int(i == 0))
    part = heights[r0:r1, c0:c1]
    v = part[np.array(mask)]
    return float(np.percentile(v if v.size else part, 75))

def pack_points(points, tx, ty):
    b, px, py = bytearray(), 0, 0
    for x, y in points:
        qx, qy = round((x - tx * TILE) / UNIT), round((y - ty * TILE) / UNIT)
        b += struct.pack('<hh', qx - px, qy - py)
        px, py = qx, qy
    return b

tiles = defaultdict(lambda: ([], []))
stats = defaultdict(int)
for f in json.load(open(f'{data}/buildings.geojson'))['features']:
    g, p = f['geometry'], f['properties']
    if p.get('is_underground'):
        continue
    for poly in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
        outer = clean_ring(poly[0], 0.6, True)
        if not outer or area(outer) < 8:
            stats['dropped, tiny'] += 1
            continue
        cx, cy = sum(x for x, _ in outer) / len(outer), sum(y for _, y in outer) / len(outer)
        if not (0 <= cx < x1 - x0 and 0 <= cy < y1 - y0):
            stats['dropped, outside'] += 1
            continue
        holes = [h for h in (clean_ring(r, 0.6, False) for r in poly[1:]) if h and -area(h) > 8]
        rings = [outer] + holes
        z = roof_height(rings)
        for point, forced in FORCE_HEIGHT:
            if inside(point, outer) and not any(inside(point, h) for h in holes):
                z = forced
                stats['forced height'] += 1
        if z < 2:
            z = 3
            stats['default height'] += 1
        size = area(outer) + sum(area(h) for h in holes)
        colour = (int(abs(cx * 13 + cy * 7)) % 6) + (0 if inside((cx, cy), WALL) else 6)
        tris = []
        if holes or not is_convex(outer):
            pts = np.array([q for r in rings for q in r], 'f8')
            tris = earcut.triangulate_float64(pts, np.cumsum([len(r) for r in rings]).astype('u4')).tolist()
            got = sum(abs(area([tuple(pts[i]) for i in tris[k:k + 3]])) for k in range(0, len(tris), 3))
            if abs(got - size) > 0.02 * size + 0.5:
                stats['bad roof'] += 1
                continue
        n = sum(len(r) for r in rings)
        if n > 255 or len(tris) // 3 > 255 or len(rings) > 127:
            stats['dropped, too complex'] += 1
            print('too complex', n, 'points at', round(cx), round(cy))
            continue
        tiles[int(cx // TILE), int(cy // TILE)][0].append((size, rings, z, colour, tris))
        stats['buildings'] += 1
        stats['courtyards'] += len(holes)
        stats['triangles'] += 2 * n + (len(tris) // 3 if tris else n - 2)

for f in json.load(open(f'{data}/segments.geojson'))['features']:
    width = WIDTH.get(f['properties'].get('class'))
    if not width or f['properties'].get('subtype') != 'road':
        continue
    line = simplify([local(p) for p in f['geometry']['coordinates']], 0.4)
    run, at = [], None
    for a, b in zip(line, line[1:]):
        # cut long pieces so each one belongs to the tile it runs through
        n = max(1, math.ceil(math.dist(a, b) / 64))
        for i in range(n):
            p = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
            q = (a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n)
            m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            key = (int(m[0] // TILE), int(m[1] // TILE)) if 0 <= m[0] < x1 - x0 and 0 <= m[1] < y1 - y0 else None
            if key != at or len(run) > 200:
                if at and len(run) > 1:
                    tiles[at][1].append((width, simplify(run, 0.1)))
                run, at = [p], key
            run.append(q)
    if at and len(run) > 1:
        tiles[at][1].append((width, simplify(run, 0.1)))

os.makedirs(out, exist_ok=True)
for name in os.listdir(out):
    if name.endswith('.bin.gz'):
        os.remove(f'{out}/{name}')
listing = []
for (tx, ty), (buildings, streets) in sorted(tiles.items()):
    buildings.sort(key=lambda b: -b[0])
    b = bytearray(struct.pack('<HHHHH', len(buildings), len(streets), *(sum(s[0] >= a for s in buildings) for a in (200, 80, 35))))
    for size, rings, z, colour, tris in buildings:
        b += struct.pack('<BBB', len(rings) | (128 if tris else 0), min(255, round(z / UNIT)), colour)
        for r in rings:
            b += struct.pack('<B', len(r)) + pack_points(r, tx, ty)
        if tris:
            b += struct.pack('<B', len(tris) // 3) + bytes(tris)
    for width, points in streets:
        b += struct.pack('<BB', round(width * 2), len(points)) + pack_points(points, tx, ty)
    z = gzip.compress(bytes(b), 9, mtime=0)
    open(f'{out}/{tx}_{ty}.bin.gz', 'wb').write(z)
    listing.append([tx, ty, len(buildings), len(z)])
    stats['streets'] += len(streets)
json.dump({'version': 1, 'tile': TILE, 'unit': UNIT, 'size': [round(x1 - x0), round(y1 - y0)], 'tiles': listing},
          open(f'{out}/index.json', 'w'), separators=(',', ':'))
print(dict(stats))
print(len(listing), 'tiles', sum(t[3] for t in listing) // 1024, 'KB gzipped, largest', max(t[3] for t in listing) // 1024, 'KB')
