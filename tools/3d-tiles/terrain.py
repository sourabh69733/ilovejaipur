"""Hills and lakes for the 3D map, from Copernicus GLO-30: the surface model and its water mask, tile N26 E075.

    "$DATA/venv/bin/python" terrain.py <folder with cop30-N26E075.tif and cop30-N26E075-WBM.tif> ../../jaipur-3d-map/places

Download the two files from https://registry.opendata.aws/copernicus-dem/ (folder Copernicus_DSM_COG_10_N26_00_E075_00_DEM,
the WBM file is in AUXFILES). Writes terrain.bin.gz, all ten places at 100 m steps, and jal-mahal/ground.bin.gz at 20 m.

File: u32 length of a JSON header, the header, padding to 4 bytes, then i16 heights in 0.1 m (rows from the south, west to east),
then u8 kinds: 0 land, 1 water, 2 old city, kept flat so the city's buildings and streets stand on it.
Heights are metres above the old city's ground (header: base). This is a surface model, so trees and roofs add a few metres.
"""
import gzip, json, os, struct, sys

import numpy as np
import rasterio
from pyproj import Transformer

SRC, OUT = sys.argv[1], sys.argv[2]
TO_LONLAT = Transformer.from_crs(32643, 4326, always_xy=True)
X0, Y0 = Transformer.from_crs(4326, 32643, always_xy=True).transform(75.805, 26.905)
CITY = (0, 0, 3651, 3458)  # the tiles of buildings, in map metres

dem = rasterio.open(os.path.join(SRC, 'cop30-N26E075.tif'))
D = dem.read(1).astype(np.float64)
W = rasterio.open(os.path.join(SRC, 'cop30-N26E075-WBM.tif')).read(1) > 0


def pixel(x, y):
    lon, lat = TO_LONLAT.transform(np.asarray(x) + X0, np.asarray(y) + Y0)
    col, row = ~dem.transform * (lon, lat)
    return row - 0.5, col - 0.5


def height(x, y):
    r, c = pixel(x, y)
    r0, c0 = np.floor(r).astype(int), np.floor(c).astype(int)
    fr, fc = r - r0, c - c0
    return (D[r0, c0] * (1 - fr) * (1 - fc) + D[r0, c0 + 1] * (1 - fr) * fc + D[r0 + 1, c0] * fr * (1 - fc) + D[r0 + 1, c0 + 1] * fr * fc)


def water(x, y):
    r, c = pixel(x, y)
    return W[np.round(r).astype(int), np.round(c).astype(int)]


def ashore(xs, ys, box):
    """Metres from each point to the lakes' edge, negative on the water. The mask's 30 m squares are smoothed first, so the
    shore curves instead of running in steps."""
    fx, fy = np.arange(box[0] - 60, box[2] + 60, 10.0), np.arange(box[1] - 60, box[3] + 60, 10.0)
    gx, gy = np.meshgrid(fx, fy)
    m = water(gx, gy).astype(float)
    for _ in range(3):  # three box blurs, 50 m wide, are close to a Gaussian one
        for axis in (0, 1):
            m = np.mean([np.roll(m, k, axis) for k in range(-2, 3)], axis=0)
    wet = m > 0.5
    edge = np.zeros_like(wet)
    edge[1:-1, 1:-1] = wet[1:-1, 1:-1] & ~(wet[:-2, 1:-1] & wet[2:, 1:-1] & wet[1:-1, :-2] & wet[1:-1, 2:])
    ex, ey = gx[edge], gy[edge]
    d = np.full(xs.size, 1e9)
    for k, (x, y) in enumerate(zip(xs.ravel(), ys.ravel())):
        if len(ex):
            d[k] = np.sqrt(np.min((ex - x) ** 2 + (ey - y) ** 2))
    i, j = np.clip(np.round((ys - fy[0]) / 10).astype(int), 0, len(fy) - 1), np.clip(np.round((xs - fx[0]) / 10).astype(int), 0, len(fx) - 1)
    return np.where(wet[i, j], -d.reshape(xs.shape), d.reshape(xs.shape))


def lakes(box):
    """Each lake in the box: its level (the surface model is flat on water) and extent."""
    xs, ys = np.meshgrid(np.arange(box[0], box[2], 15.0), np.arange(box[1], box[3], 15.0))
    wet, h = water(xs, ys), height(xs, ys)
    seen, found = np.zeros_like(wet), []
    for i, j in zip(*np.nonzero(wet)):
        if seen[i, j]:
            continue
        stack, cells = [(i, j)], []
        seen[i, j] = True
        while stack:
            a, b = stack.pop()
            cells.append((a, b))
            for p, q in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= p < wet.shape[0] and 0 <= q < wet.shape[1] and wet[p, q] and not seen[p, q]:
                    seen[p, q] = True
                    stack.append((p, q))
        if len(cells) < 40:
            continue
        a, b = np.array(cells).T
        found.append({'level': round(float(np.median(h[a, b])), 2),
                      'box': [float(xs[0, b.min()]) - 15, float(ys[a.min(), 0]) - 15, float(xs[0, b.max()]) + 15, float(ys[a.max(), 0]) + 15]})
    return found


def smoothstep(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bake(box, step, smooth, base, name):
    nx, ny = int((box[2] - box[0]) / step) + 1, int((box[3] - box[1]) / step) + 1
    xs, ys = np.meshgrid(box[0] + np.arange(nx) * step, box[1] + np.arange(ny) * step)
    if smooth:  # average over the step, so roofs and trees do not show as bumps
        k = np.linspace(-step / 3, step / 3, 3)
        h = np.mean([height(xs + a, ys + b) for a in k for b in k], axis=0)
    else:
        h = height(xs, ys)
    rel = h - base
    # Old city: flat at the level its buildings stand on, then easing into the real ground outside the tiles and up the hills
    out = np.hypot(np.maximum(0, np.maximum(CITY[0] - xs, xs - CITY[2])), np.maximum(0, np.maximum(CITY[1] - ys, ys - CITY[3])))
    flat = np.where(rel < 12, -0.15, -0.15 + (rel + 0.15) * smoothstep(12, 30, rel))
    rel = flat + (rel - flat) * smoothstep(0, 400, out)
    kind = np.where((out == 0) & (rel < 0), 2, 0).astype(np.uint8)
    found, d = lakes(box), ashore(xs, ys, box)
    for lake in found:
        x0, y0, x1, y1 = lake['box']
        inside = (xs >= x0) & (xs <= x1) & (ys >= y0) & (ys <= y1)
        level = lake['level'] - base
        lake['level'] = round(level, 2)
        # The bed slopes down from the shore and the land slopes up from it, so the water ends in a curve and not on a step
        rel = np.where(inside & (d <= 0), level + np.maximum(-2.5, 0.09 * d - 0.05), rel)
        dry = np.maximum(rel, level + 0.4)  # no dry ground below the water inside its box
        rel = np.where(inside & (d > 0), np.minimum(dry, level + 0.05 + 0.05 * d + (dry - level) * smoothstep(40, 160, d)), rel)
        kind = np.where(inside & (d <= 0), 1, kind)
    head = json.dumps({'x0': box[0], 'y0': box[1], 'nx': nx, 'ny': ny, 'step': step, 'base': round(base, 2), 'lakes': found}).encode()
    head += b' ' * (-(len(head) + 4) % 4)
    body = struct.pack('<I', len(head)) + head + np.round(rel * 10).astype('<i2').tobytes() + kind.tobytes()
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(gzip.compress(body, 9, mtime=0))
    print(f'{name}: {nx} x {ny} at {step} m, {os.path.getsize(path):,} bytes, {rel.min():.1f} to {rel.max():.1f} m, lakes {found}')


# The old city's ground: the most common height across the tiles, rounded
cx, cy = np.meshgrid(np.arange(CITY[0], CITY[2], 50.0), np.arange(CITY[1], CITY[3], 50.0))
BASE = float(np.round(np.percentile(height(cx, cy), 35), 1))
print('base', BASE)
bake((-1500, -1000, 7500, 10500), 100, True, BASE, 'terrain.bin.gz')
bake((2900, 4300, 5300, 6500), 20, False, BASE, 'jal-mahal/ground.bin.gz')
