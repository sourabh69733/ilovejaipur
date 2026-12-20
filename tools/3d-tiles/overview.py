"""Makes jaipur-3d-map/overview.json, the streets on the small overview map, from the finished tiles.

usage: overview.py <tiles folder> <output file>

Two lists of [width class, x, y, dx, dy, ...]: "city" holds the wide roads in units of 5 m, "near" every street round Hawa Mahal in metres.
"""
import gzip, json, struct, sys
from pathlib import Path

tiles, out = Path(sys.argv[1]), Path(sys.argv[2])
size = json.loads((tiles / 'index.json').read_text())['tile']
BOX = (1760, 1620, 2560, 2460)  # x0, y0, x1, y1 of the near map
streets = []
for path in sorted(tiles.glob('*.bin.gz')):
    tx, ty = map(int, path.name.split('.')[0].split('_'))
    b = gzip.decompress(path.read_bytes())
    buildings, count, at = *struct.unpack_from('<HH', b), 10
    for _ in range(buildings):
        rings, at = b[at], at + 3
        for _ in range(rings & 127):
            at += 1 + 4 * b[at]
        if rings & 128:
            at += 1 + 3 * b[at]
    for _ in range(count):
        width, n = b[at] / 2, b[at + 1]
        p = struct.unpack_from(f'<{2 * n}h', b, at + 2)
        at += 2 + 4 * n
        x, y, points = tx * size, ty * size, []
        for i in range(0, 2 * n, 2):
            x, y = x + p[i] * 0.2, y + p[i + 1] * 0.2
            points.append((x, y))
        streets.append((width, points))

def pack(width, points, unit, gap):
    row, last = [], None
    for k, (x, y) in enumerate(points):
        q = (round(x / unit), round(y / unit))
        if last and (q == last or (k < len(points) - 1 and abs(q[0] - last[0]) + abs(q[1] - last[1]) < gap)):
            continue
        row += q if last is None else (q[0] - last[0], q[1] - last[1])
        last = q
    return [3 if width >= 9 else 2 if width >= 7 else 1, *row] if len(row) > 2 else None

inside = lambda points: any(BOX[0] < x < BOX[2] and BOX[1] < y < BOX[3] for x, y in points)
city = [r for w, p in streets if w >= 7 and (r := pack(w, p, 5, 4))]
near = [r for w, p in streets if w >= 3 and inside(p) and (r := pack(w, p, 1, 5))]
out.write_text(json.dumps({'box': BOX, 'city': city, 'near': near}, separators=(',', ':')))
print(len(city), 'roads,', len(near), 'near streets,', out.stat().st_size // 1024, 'KB,', len(gzip.compress(out.read_bytes())) // 1024, 'KB gzipped')
