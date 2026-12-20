"""Makes the light auto-rickshaw in jaipur-3d-map/real/models from the downloaded model (credit in LICENSE.txt there).

usage: auto.py <unzipped model folder> <work folder with meshoptimizer installed> <output folder>

The original has 8,128 triangles and a texture in hundreds of scraps. Here the shape is simplified and the colours are baked again
as flat pictures from the side, front, back and top. Corners that none of those pictures can see get one plain colour.
"""
import glob, gzip, os, struct, subprocess, sys
import numpy as np
from PIL import Image
import fbx

model, work, out = sys.argv[1:4]
METRES = 2.635  # a real one's length; the model is 1 long
SIZES = {'low': 1000, 'high': 2600}

_, roots = fbx.load(glob.glob(f'{model}/source/*.fbx')[0])
parts = {k[0]: k for r in roots if r[0] == 'Objects' for n in r[2] if n[0] == 'Geometry' for k in n[2]}
layer = {k[0]: k[1][0] for k in parts['LayerElementUV'][2] if k[1]}
corner = parts['PolygonVertexIndex'][1][0]
corner = np.where(corner < 0, -corner - 1, corner)
xyz = parts['Vertices'][1][0].reshape(-1, 3)
# forward is +x, up is +y, as the map's vehicles have it
P = np.stack([xyz[:, 1], xyz[:, 2], xyz[:, 0]], 1)[corner].reshape(-1, 3, 3)
UV = layer['UV'].reshape(-1, 2)[layer['UVIndex']].reshape(-1, 3, 2)
paint = np.asarray(Image.open(f'{model}/textures/Image_1.png').convert('RGB')).astype(float)
glass = np.asarray(Image.open(f'{model}/textures/Autorikshaw_Alpha_.png').convert('L')) < 220

def colour(uv):
    x, y = np.clip((uv[..., 0] * 1024).astype(int), 0, 1023), np.clip(((1 - uv[..., 1]) * 1024).astype(int), 0, 1023)
    return np.where(glass[y, x][..., None], paint[y, x] * 0.35 + np.array([22, 28, 32]) * 0.65, paint[y, x])

# ---------- flat pictures ----------
SCALE, MID = 430, np.array([0, 0.332, 0])
X, Y, Z = np.eye(3)
VIEWS = [  # right, up, towards the eye, place in the picture
    (X, Y, Z, (0, 0, 436, 288)), (-X, Y, -Z, None), (-Z, Y, X, (440, 0, 668, 288)), (Z, Y, -X, (672, 0, 900, 288)), (X, -Z, Y, (0, 292, 436, 512))]
VIEWS[1] = (-X, Y, -Z, (440, 292, 876, 512))  # the far side, squeezed in height
sheet, depth = np.full((512, 1024, 3), (46.0, 33.0, 24.0)), []
for right, up, eye, (x0, y0, x1, y1) in VIEWS:
    w, h = x1 - x0, y1 - y0
    sy = SCALE * h / 288 if abs(up[1]) else SCALE
    Q = P - MID
    xs, ys, zs = Q @ right * SCALE + w / 2, h / 2 - Q @ up * sy, Q @ eye
    z, pic = np.full((h, w), -9.0), np.zeros((h, w, 3))
    for x, y, d, uv in zip(xs, ys, zs, UV):
        a0, a1, b0, b1 = max(0, int(x.min())), min(w - 1, int(x.max()) + 1), max(0, int(y.min())), min(h - 1, int(y.max()) + 1)
        det = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if a1 < a0 or b1 < b0 or abs(det) < 1e-9:
            continue
        gx, gy = np.meshgrid(np.arange(a0, a1 + 1) + 0.5, np.arange(b0, b1 + 1) + 0.5)
        a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / det
        b = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / det
        c = 1 - a - b
        near = a * d[0] + b * d[1] + c * d[2]
        part = z[b0:b1 + 1, a0:a1 + 1]
        hit = (a > -1e-3) & (b > -1e-3) & (c > -1e-3) & (near > part)
        part[hit] = near[hit]
        pic[b0:b1 + 1, a0:a1 + 1][hit] = colour(a[..., None] * uv[0] + b[..., None] * uv[1] + c[..., None] * uv[2])[hit]
    seen = z > -9
    for _ in range(6):  # carry colour a little past the outline
        grow = np.zeros_like(pic); count = np.zeros(seen.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            s = np.roll(seen, (dy, dx), (0, 1)); grow += np.roll(pic, (dy, dx), (0, 1)) * s[..., None]; count += s
        new = ~seen & (count > 0)
        pic[new] = grow[new] / count[new][:, None]
        seen |= new
    sheet[y0:y1, x0:x1][seen] = pic[seen]
    depth.append((z, sy))
swatches = []
def swatch(rgb):
    rgb = tuple((np.round(np.asarray(rgb) / 24) * 24).clip(0, 255))
    if rgb not in swatches:
        swatches.append(rgb)
    k = swatches.index(rgb)
    x, y = 904 + k % 14 * 8, k // 14 * 8
    assert y < 504, 'too many plain colours'
    sheet[y:y + 8, x:x + 8] = rgb
    return (x + 4) / 1024, (y + 4) / 512

# ---------- simplified shapes ----------
middles, middle_colour = P.mean(1), colour(UV.mean(1))
first_normal = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); first_normal /= np.linalg.norm(first_normal, axis=1)[:, None] + 1e-12

# The roof and panels have a lining just inside them, which would poke through once simplified. It goes: the map draws both sides.
seen = np.zeros(len(P), bool)
for (right, up, eye, (x0, y0, x1, y1)), (z, sy) in zip(VIEWS, depth):
    q = middles - MID
    px, py = (q @ right * SCALE + (x1 - x0) / 2).astype(int), ((y1 - y0) / 2 - q @ up * sy).astype(int)
    seen |= (first_normal @ eye > 0.05) & (np.abs(z[py.clip(0, y1 - y0 - 1), px.clip(0, x1 - x0 - 1)] - q @ eye) < 0.012)
outer = P[seen]
lining = np.zeros(len(P), bool)
for k in np.where(~seen)[0]:  # an outer piece close behind it, facing the other way
    n, o = first_normal[k], middles[k]
    e1, e2 = outer[:, 1] - outer[:, 0], outer[:, 2] - outer[:, 0]
    h = np.cross(-n, e2); det = (e1 * h).sum(1); safe = np.where(np.abs(det) < 1e-12, 1, det)
    a = ((o - outer[:, 0]) * h).sum(1) / safe; w = np.cross(o - outer[:, 0], e1)
    b, t = (w @ -n) / safe, (e2 * w).sum(1) / safe
    lining[k] = ((np.abs(det) > 1e-12) & (a >= 0) & (b >= 0) & (a + b <= 1) & (t > 0) & (t < 0.045) & (first_normal[seen] @ n < -0.5)).any()
print(int(seen.sum()), 'seen from outside,', int(lining.sum()), 'lining pieces dropped')
flat = np.round(P[~lining].reshape(-1, 3) * 4000).astype(int)
points, index = np.unique(flat, axis=0, return_inverse=True)
index = index.reshape(-1, 3)
index = index[(index[:, 0] != index[:, 1]) & (index[:, 1] != index[:, 2]) & (index[:, 0] != index[:, 2])]
points = points / 4000
points.astype('f4').tofile(f'{work}/pos.f32')
index.astype('u4').tofile(f'{work}/idx.u32')
subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'simplify.mjs'), work, *map(str, SIZES.values())], check=True)
def driver():
    """A seated driver in metres: blocks as (corners, colour)."""
    shirt, skin, dark = (186, 178, 156), (134, 90, 62), (40, 38, 42)
    def block(x0, x1, y0, y1, half, rgb, lean=0, z=0):
        c = np.array([[x0, y0], [x1, y0], [x1 + lean, y1], [x0 + lean, y1]])
        a, b = np.c_[c, np.full(4, z - half)], np.c_[c, np.full(4, z + half)]
        faces = [(b[0], b[1], b[2], b[3]), (a[1], a[0], a[3], a[2]), (b[3], b[2], a[2], a[3]), (b[1], a[1], a[2], b[2]), (a[0], b[0], b[3], a[3])]
        return [(np.array(t), rgb) for f in faces for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))]
    return [*block(0.16, 0.38, 0.74, 1.2, 0.19, shirt, -0.02), *block(0.18, 0.34, 1.2, 1.26, 0.07, skin), *block(0.15, 0.35, 1.25, 1.42, 0.085, skin),
            *block(0.13, 0.35, 1.4, 1.48, 0.095, dark), *block(0.2, 0.62, 0.72, 0.86, 0.17, dark), *block(0.52, 0.64, 0.36, 0.74, 0.15, dark),
            *block(0.3, 0.68, 0.98, 1.06, 0.04, shirt, z=0.22), *block(0.3, 0.68, 0.98, 1.06, 0.04, shirt, z=-0.22)]

os.makedirs(out, exist_ok=True)
for name, size in SIZES.items():
    tri = np.fromfile(f'{work}/{size}.u32', 'u4').reshape(-1, 3)
    T = points[tri]
    N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    area = np.linalg.norm(N, axis=1)
    tri, T, N = tri[area > 1e-9], T[area > 1e-9], (N / np.maximum(area, 1e-12)[:, None])[area > 1e-9]
    touching = {}
    for k, t in enumerate(tri):
        for p in t:
            touching.setdefault(p, []).append(k)
    corners, order, plain = {}, [], 0
    def add(pos, normal, uv):
        key = (*np.round(pos * 1000).astype(int), *np.round(normal * 127).astype(int), *np.round(np.asarray(uv) * 65535).astype(int))
        order.append(corners.setdefault(key, len(corners)))
    for k, t in enumerate(tri):
        uvs = None
        for v in np.argsort([-(N[k] @ view[2]) for view in VIEWS])[:2]:
            right, up, eye, (x0, y0, x1, y1) = VIEWS[v]
            if N[k] @ eye < 0.3:
                break
            z, sy = depth[v]
            probe = np.array([T[k].mean(0), *(T[k] * 0.7 + T[k].mean(0) * 0.3)]) - MID
            px, py = probe @ right * SCALE + (x1 - x0) / 2, (y1 - y0) / 2 - probe @ up * sy
            zs = z[np.clip(py.astype(int), 0, y1 - y0 - 1), np.clip(px.astype(int), 0, x1 - x0 - 1)]
            if (np.abs(zs - probe @ eye) < 0.035).sum() >= 3:
                q = T[k] - MID
                uvs = np.c_[(x0 + q @ right * SCALE + (x1 - x0) / 2) / 1024, (y0 + (y1 - y0) / 2 - q @ up * sy) / 512]
                break
        if uvs is None:
            plain += 1
            d = np.linalg.norm(middles - T[k].mean(0), axis=1) + 0.1 * (1 - first_normal @ N[k])
            uvs = [swatch(np.median(middle_colour[np.argsort(d)[:5]], 0))] * 3
        for p, pos, uv in zip(t, T[k], uvs):
            soft = sum(N[j] for j in touching[p] if N[j] @ N[k] > 0.6)
            add(pos * METRES, soft / np.linalg.norm(soft), uv)
    dark = swatch((48, 48, 48))  # the shade below it
    ring = [np.array([1.12 * np.sign(np.cos(a)) * abs(np.cos(a)) ** 0.6, 0.03, -0.56 * np.sign(np.sin(a)) * abs(np.sin(a)) ** 0.6]) for a in np.arange(12) * np.pi / 6]
    for k in range(1, 11):
        for pos in (ring[0], ring[k], ring[k + 1]):
            add(pos, Y, dark)
    body = len(order)
    for t, rgb in driver():
        n = np.cross(t[1] - t[0], t[2] - t[0]); n /= np.linalg.norm(n)
        for pos in t:
            add(pos, n, swatch(rgb))
    v = np.array(list(corners), int)
    # u32 corners, indices, indices without the driver; then i16 millimetres, u16 place in the picture, u16 indices, i8 normals
    data = (struct.pack('<III', len(v), len(order), body) + v[:, :3].astype('<i2').tobytes() + v[:, 6:8].clip(0, 65535).astype('<u2').tobytes() + np.array(order, '<u2').tobytes() + v[:, 3:6].astype('i1').tobytes())
    with open(f'{out}/auto-{name}.bin.gz', 'wb') as f:
        f.write(gzip.compress(data, 9, mtime=0))
    print(name, len(order) // 3, 'triangles,', len(v), 'corners,', plain, 'plain,', os.path.getsize(f'{out}/auto-{name}.bin.gz') // 1024, 'KB')
Image.fromarray(np.clip(sheet, 0, 255).astype('u1')).save(f'{out}/auto.webp', quality=78, method=6)
print(len(swatches), 'plain colours, picture', os.path.getsize(f'{out}/auto.webp') // 1024, 'KB')
