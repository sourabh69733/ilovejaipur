"""Makes the photo textures in jaipur-3d-map/real/photos from three CC0 photos (names and links in LICENSE.txt there).

usage: photos.py <folder with hawa.jpg, street1.jpg, street3.jpg> <output folder>
"""
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

src, out = sys.argv[1:3]
S = 64                     # pixels per metre of the straightened front
W, H = 2048, 1812          # it covers -0.5 to 31.5 m across and 0 to 28.3 m up

def straighten(im, corners, size, box):
    """corners: four photo points (at 1500 px width) that should land on box = (x0, y0, x1, y1)."""
    k = im.width / 1500
    x0, y0, x1, y1 = box
    a, b = [], []
    for (x, y), (u, v) in zip([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], corners):
        u, v = u * k, v * k
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return im.transform(size, Image.PERSPECTIVE, np.linalg.solve(np.array(a, float), np.array(b, float)), Image.BICUBIC)

# ---------- Hawa Mahal ----------
up = 1.05 * 30.8 * S / 1302  # the photo is 5% too flat against the point cloud
im = straighten(Image.open(f'{src}/hawa.jpg').convert('RGB'), [(130, 480), (1378, 480), (1405, 900), (103, 900)], (W, H),
                (0.5 * S, 480 * up, 31.3 * S, 900 * up))
row = lambda metres: round(H - metres * S)

def patch(x0, x1, y0, y1, shift=None, mirror=None, edge=8):
    """Covers x0..x1, y0..y1 (metres up) with a clean part of the same front: moved sideways, or mirrored about the middle."""
    box = (x0, row(y1), x1, row(y0))
    if mirror:
        piece = im.crop((mirror - x1, box[1], mirror - x0, box[3])).transpose(Image.FLIP_LEFT_RIGHT)
    else:
        piece = im.crop((x0 + shift, box[1], x1 + shift, box[3]))
    mask = Image.new('L', piece.size, 0)
    mask.paste(255, (edge, edge, piece.width - edge, piece.height))
    im.paste(piece, box[:2], mask.filter(ImageFilter.GaussianBlur(edge / 2)))

WIDE, SLIM = (240, 684, 1017, 1347, 1795), (93, 397, 517, 850, 1182, 1515, 1637, 1947)
patch(1347 - 30, 1347 + 4, 1.2, 2.1, shift=-330, edge=3)      # palm, right: the middle from the next bay, then mirrored
patch(1347, 1347 + 108, 0, 2.1, mirror=2694, edge=3)
patch(1515 - 62, 1515 + 60, 0, 4.75, shift=122)               # palm leaf over a narrow bay
patch(684 - 112, 684 + 112, 1.2, 4.9, mirror=2031)            # palm, left: the matching bay on the other side
patch(1795 + 40, 2046, 1.2, 4.2, mirror=2038)                 # tree, right end

# The lowest strip is full of people. Rebuild it from clean pieces: half a wide bay, a narrow bay and the wall between.
FOOT = 1.85
y0, y1 = row(FOOT), row(0.42)
half = Image.new('RGB', (98, y1 - y0))
half.paste(im.crop((1347 - 98, y0, 1347 - 44, y1)), (0, 0))
half.paste(im.crop((1017, y0, 1017 + 46, y1)).transpose(Image.FLIP_LEFT_RIGHT), (52, 0))
wide = Image.new('RGB', (196, y1 - y0))
wide.paste(half, (0, 0))
wide.paste(half.transpose(Image.FLIP_LEFT_RIGHT), (98, 0))
slim = im.crop((1637 - 50, y0, 1637 + 50, y1))
gap = im.crop((1568, y0, 1584, y1))
foot = im.crop((0, y0, W, y1))
foot.paste(gap.resize((W - 60, y1 - y0)), (30, 0))
for centre in WIDE:
    foot.paste(wide, (centre - 98, 0))
for centre in SLIM:
    foot.paste(slim, (centre - 50, 0))
mask = Image.new('L', foot.size, 255)
for k in range(8):
    mask.paste(k * 32, (0, k, W, k + 1))
im.paste(foot, (0, y0), mask)
im.paste(im.crop((0, y1 - 24, W, y1)).resize((W, H - y1 + 1)), (0, y1 - 1))  # below the photo, hidden by the platform

# Cut out the sky
a = np.asarray(im).astype(float)
bluish = (a[..., 2] > a[..., 0] * 0.97) & (a.sum(2) > 390)
sky = Image.fromarray((bluish * 255).astype('u1')).filter(ImageFilter.MedianFilter(3))
flood = sky.copy()
for x in range(0, W, 16):
    if flood.getpixel((x, 0)) == 255:
        ImageDraw.floodfill(flood, (x, 0), 128)
cut = np.asarray(flood) == 128
yy, xx = np.mgrid[0:H, 0:W]
m = (H - yy) / S
cut |= (xx < 30) | (xx > 2008) | (m < 5.7) & ((xx < 42) | (xx > 1998))  # shops and walls beyond both ends
# The right end has neighbours behind it, so its outline is checked against the left one, which is clear
left = Image.fromarray((~cut * 255).astype('u1')).transpose(Image.FLIP_LEFT_RIGHT).transform((W, H), Image.AFFINE, (1, 0, W - 2036, 0, 1, 0))
near = np.asarray(left.filter(ImageFilter.MaxFilter(13))) > 0
cut |= (xx > 1700) & (m > 16.5) & ~near
keep = Image.fromarray((~cut * 255).astype('u1')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))

# The photo was taken in the shade near sunset. Lift the shadows and calm the red, so our own light can do its work.
a = (a / 255) ** 0.80
a = a * np.array([1.04, 1.07, 0.98])
grey = a.mean(2, keepdims=True)
a = np.clip(grey + (a - grey) * 0.95, 0, 1)
# Carry colour past the edge, so small sizes don't pick up sky
solid = np.asarray(keep).astype(float)[..., None] / 255
col, wt = a * (solid > 0.9), (solid > 0.9).astype(float)
full = col.copy()
done = wt[..., 0] > 0
for r in (4, 16, 64, 256):
    blur = lambda z: np.asarray(Image.fromarray((z * 255).astype('u1')).filter(ImageFilter.BoxBlur(r))).astype(float) / 255
    w2 = blur(wt[..., 0])
    fill = np.stack([blur(col[..., i]) for i in range(3)], 2) / np.maximum(w2, 1e-3)[..., None]
    new = ~done & (w2 > 0.02)
    full[new] = fill[new]
    done |= new
full[~done] = (0.62, 0.36, 0.28)
front = Image.merge('RGBA', (*Image.fromarray((np.clip(full, 0, 1) * 255).astype('u1')).split(), keep))
for size, quality in ((2048, 56), (1024, 64), (256, 50)):  # the smallest is shown until a larger one arrives
    small = front.resize((size, size), Image.LANCZOS)
    if size < 2048:  # also shown by browsers that cannot read AVIF
        small.save(f'{out}/hawa-{size}.webp', quality=quality, alpha_quality=70, method=6)
    if size > 256:
        small.save(f'{out}/hawa-{size}.avif', quality=50 if size == 2048 else 55, speed=3)

# ---------- bazaar walls ----------
# One storey per strip, without people, vehicles or shop names. Points are in the photos at 1500 px width, left to right,
# top edge then bottom edge. Cells are in a 2048 x 1024 picture and must match PHOTO in street-worker.js.
ONE, THREE = (Image.open(f'{src}/{n}.jpg').convert('RGB') for n in ('street1', 'street3'))
STRIPS = [
    (ONE, [(112, 347), (498, 350), (497, 462), (119, 455)], (0, 0, 800, 256)),          # faded, white shutters, upper
    (ONE, [(119, 468), (497, 474), (497, 552), (119, 548)], (0, 256, 800, 512)),        # lower
    (ONE, [(857, 298), (1213, 300), (1216, 426), (857, 426)], (800, 0, 1440, 256)),     # green shutters, upper
    (ONE, [(857, 442), (1210, 446), (1212, 552), (857, 549)], (800, 256, 1440, 512)),   # lower
    (ONE, [(1230, 172), (1498, 178), (1498, 276), (1230, 276)], (1440, 0, 2048, 256)),  # pink, white frames, upper
    (ONE, [(1230, 294), (1498, 298), (1498, 384), (1230, 380)], (1440, 256, 2048, 512)),
    (THREE, [(640, 308), (1016, 307), (1016, 439), (640, 436)], (0, 512, 800, 768)),    # stone lattice and white lines, upper
    (THREE, [(640, 466), (1052, 464), (1052, 597), (640, 594)], (0, 768, 800, 1024)),
    (ONE, [(512, 338), (846, 340), (846, 516), (512, 514)], (800, 512, 1440, 1024)),    # painted timber balcony, tall
    (ONE, [(1338, 560), (1480, 562), (1480, 592), (1338, 591)], (1440, 512, 2048, 576)),  # painted frieze over the shops
]
sheet = Image.new('RGB', (2048, 1024), (150, 95, 75))
for photo, corners, (x0, y0, x1, y1) in STRIPS:
    sheet.paste(straighten(photo, corners, (x1 - x0, y1 - y0), (0, 0, x1 - x0, y1 - y0)), (x0, y0))
sheet.paste(sheet.crop((1440, 128, 1512, 196)), (1440, 443))  # a satellite dish with a logo
b = (np.asarray(sheet) / 255.0) ** 0.92
walls = Image.fromarray((np.clip(b, 0, 1) * 255).astype('u1'))
walls.save(f'{out}/bazaar.webp', quality=72, method=6)
walls.save(f'{out}/bazaar.avif', quality=52, speed=3)
