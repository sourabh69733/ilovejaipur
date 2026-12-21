"""The stone sheet for Jantar Mantar, cut from Wikimedia Commons photos (sources in jaipur-3d-map/places/LICENSE.txt).

    "$DATA/venv/bin/python" -I jantar-photos.py <folder with the photos> ../../jaipur-3d-map/places/jantar-mantar

Twelve cells of 512, four across: cream plaster, warm plaster, orange plaster, red sandstone / pale stone, rough stone, marble,
marble with its engraved scale / the round dial, the door, the bronze disc, empty. The first seven repeat, so uneven light is
taken out of them. The page mirrors every second copy, which hides the joins. Prints the mean colour of each cell, which the
page uses far away (MEANS in jantar-mantar.js).
"""
import os, sys

import numpy as np
from PIL import Image, ImageFilter

SRC, OUT, S = sys.argv[1], sys.argv[2], 512
open_ = lambda name: Image.open(os.path.join(SRC, name)).convert('RGB')
samrat, scale = open_('full/Vrihat-Samrat-Yantra-Jantar-Mantar-Jaipur-54358376655.jpg'), open_('full/Jaipur-India-Capital-of-Rajasthan-49124751662.jpg')
small = lambda part: open_('1920/' + next(f for f in sorted(os.listdir(os.path.join(SRC, '1920'))) if part in f))
rashi, dial, laghu, rama, door, disc = (small(p) for p in ('49124072653', '49124567116', '33812292762', 'Rama', 'Vrihat-Samrat-Yantra-Jantar-Mantar-3', '26-2018-gje'))


def cut(im, box, k=1.0):
    return im.crop([round(v * k) for v in box]).resize((S, S), Image.LANCZOS)


def even(im, amount=0.8, blur=S / 5):
    """Takes slow changes of light out, so copies side by side do not show as a pattern."""
    a = np.asarray(im).astype(float)
    wide = Image.fromarray(np.pad(a, ((S, S), (S, S), (0, 0)), 'symmetric').astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    w = np.asarray(wide).astype(float)[S:2 * S, S:2 * S]
    return Image.fromarray(np.clip(a * (1 - amount + amount * a.mean((0, 1)) / np.maximum(w, 1)), 0, 255).astype(np.uint8))


def sample(im, x, y):
    """Bilinear reading of a photo at points given as arrays."""
    a = np.asarray(im).astype(float)
    x, y = np.clip(x, 0, a.shape[1] - 1.01), np.clip(y, 0, a.shape[0] - 1.01)
    i, j = x.astype(int), y.astype(int)
    f, g = (x - i)[..., None], (y - j)[..., None]
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g


def strip():
    """The marble between its two engraved edges, laid flat. The edges are curves through three points, read at 1920 wide."""
    k = scale.width / 1920
    far, near = np.array([[925, 676], [1085, 577], [1229, 474]]) * k, np.array([[812, 1052], [1068, 931], [1312, 776]]) * k
    big = S * 2
    u, v = np.meshgrid((np.arange(big) + 0.5) / big, (np.arange(big) + 0.5) / big)
    curve = lambda p: [(1 - u) * (1 - 2 * u) * p[0][c] + 4 * u * (1 - u) * p[1][c] + u * (2 * u - 1) * p[2][c] for c in (0, 1)]
    (ax, ay), (bx, by) = curve(far), curve(near)
    return Image.fromarray(sample(scale, ax + (bx - ax) * v, ay + (by - ay) * v).astype(np.uint8))


def round_dial():
    u, v = np.meshgrid((np.arange(S * 2) + 0.5) / S - 1, (np.arange(S * 2) + 0.5) / S - 1)
    v = np.where(541 + 611 * v < 2, -v, v)  # the top of the dial is outside the photo: take the bottom instead
    return Image.fromarray(sample(dial, 871 + 637 * u, 541 + 611 * v).astype(np.uint8)).resize((S, S), Image.LANCZOS)


def door_leaf():
    top = door.crop((976, 786, 1199, 1012)).resize((S, S // 2), Image.LANCZOS)  # below this a railing stands in front
    out = Image.new('RGB', (S, S))
    out.paste(top, (0, 0))
    out.paste(door.crop((976, 850, 1199, 1012)).resize((S, S // 2), Image.LANCZOS), (0, S // 2))
    return out


def bronze():
    top = disc.crop((925, 470, 1345, 700)).resize((S, S // 2), Image.LANCZOS)
    out = Image.new('RGB', (S, S))
    out.paste(top, (0, 0))
    out.paste(top.transpose(Image.FLIP_TOP_BOTTOM), (0, S // 2))
    return out


# What each surface looks like in plain light (linear), as the photos were taken in sun and in shade
TONES = {0: (.78, .55, .27), 1: (.74, .50, .22), 2: (.64, .35, .10), 3: (.25, .105, .075), 4: (.52, .43, .33), 5: (.42, .33, .24), 6: (.74, .69, .62), 7: (.74, .69, .62), 8: (.36, .245, .185)}
linear = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 0) ** (1 / 2.4) - 0.055)


def toned(im, tone):
    a = linear(np.asarray(im) / 255)
    return Image.fromarray(np.clip(srgb(np.clip(a * np.array(tone) / a.mean((0, 1)), 0, 1)) * 255 + 0.5, 0, 255).astype(np.uint8))


marble = strip()
cells = [
    even(cut(samrat, (246, 520, 536, 810), samrat.width / 1920)), even(cut(rashi, (245, 890, 400, 1110)), 1, S / 7), even(cut(rama, (738, 130, 916, 960)), 0.35), even(cut(laghu, (922, 562, 1272, 862)), 0.6),
    even(cut(scale, (1690, 1190, 1870, 1340), scale.width / 1920)), even(cut(rashi, (692, 762, 892, 940)), 0.6), even(marble.crop((60, 200, 960, 800)).resize((S, S), Image.LANCZOS)), marble.resize((S, S), Image.LANCZOS),
    round_dial(), door_leaf(), bronze(), Image.new('RGB', (S, S), (128, 128, 128)),
]
cells = [toned(c, TONES[i]) if i in TONES else c for i, c in enumerate(cells)]
sheet = Image.new('RGB', (S * 4, S * 3))
for i, c in enumerate(cells):
    sheet.paste(c, (i % 4 * S, i // 4 * S))
os.makedirs(OUT, exist_ok=True)
for size, quality in ((2048, 55), (1024, 60)):
    im = sheet.resize((size, size * 3 // 4), Image.LANCZOS)
    im.save(f'{OUT}/stone-{size}.avif', quality=quality, speed=3)
    if size == 1024:  # for browsers that cannot read AVIF
        im.save(f'{OUT}/stone-{size}.webp', quality=74, method=6)
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(os.path.join(OUT, f)))
print('MEANS', [[round(float(x), 3) for x in linear(np.asarray(c) / 255).mean((0, 1))] for c in cells])
if len(sys.argv) > 3:
    sheet.save(sys.argv[3])
