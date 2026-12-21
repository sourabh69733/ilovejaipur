"""Wall pictures for Jal Mahal, from two CC BY 4.0 photos on Wikimedia Commons (see jaipur-3d-map/places/jal-mahal/LICENSE.txt).

    "$DATA/venv/bin/python" jal-photos.py <folder with the photos> ../../jaipur-3d-map/places/jal-mahal

Save them in the folder as west.jpg, "Jal Mahal in Man Sagar Lake, January 2024.jpg" (Noon Plastic, taken from the promenade),
and side.jpg, "Jal Mahal, in Jaipur 2014.jpg" (Utkarsh Goel). Both are near straight-on, so each front is cut out as a rectangle
from the outer edge of one corner tower to the other, and from the top of the parapet to the water.
Top half of the picture: the west front, which faces the promenade. Bottom half: the other three fronts, from the second photo.
"""
import os, sys

import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
FRONTS = (('west.jpg', (410, 912, 3040, 1322)), ('side.jpg', (502, 704, 4464, 1179)))

rows = []
for name, box in FRONTS:
    rows.append(np.asarray(Image.open(os.path.join(SRC, name)).convert('RGB').crop(box).resize((2048, 384), Image.LANCZOS)).astype(np.float64))
# The second photo is warmer and stronger. Move its colours halfway to the first, so the fronts look like one building.
west, side = rows
for c in range(3):
    a, b = side[..., c], west[..., c]
    side[..., c] = (a - a.mean()) / a.std() * (a.std() + b.std()) / 2 + (a.mean() + b.mean()) / 2
picture = Image.fromarray(np.clip(np.concatenate([west, side]), 0, 255).astype(np.uint8))
os.makedirs(OUT, exist_ok=True)
for size, quality in ((2048, 52), (1024, 58)):
    small = picture.resize((size, size * 3 // 8), Image.LANCZOS)
    small.save(f'{OUT}/front-{size}.avif', quality=quality, speed=3)
    if size == 1024:  # for browsers that cannot read AVIF
        small.save(f'{OUT}/front-{size}.webp', quality=72, method=6)
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(os.path.join(OUT, f)))
