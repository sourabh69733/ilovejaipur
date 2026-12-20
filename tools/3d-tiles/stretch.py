"""The detailed stretch: Hawa Mahal road, Badi Chaupar and the start of the three other bazaars.

Street walls were read off the 1 m height raster, as the outline data misses many buildings here. Points are (u, v) in metres
from the middle of Badi Chaupar: u runs up Hawa Mahal road, v to the right of it. bake.py uses this to clear the outlines
that clash and to write street.json, which jaipur-3d-map/real/street-worker.js turns into shapes.
"""
import random
import numpy as np
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union

CENTRE = (2158.0, 2004.0)
U, V = (0.246, 0.969), (0.969, -0.246)
DEPTH = 11.0
HAWA = (83.1, 113.9)  # where Hawa Mahal's front stands on the left wall: 30.8 m, from the height raster and a photo point cloud

# Each front: start, end, side the road is on ('e', 'w', 'n', 's' in this turned frame), kind, gaps for lanes (metres from start).
FRONTS = [
    ((55, -23.2), (HAWA[0], -22.5), 'e', 'gallery', []),
    ((HAWA[1], -22.5), (143, -22.2), 'e', 'gallery', [(15, 19)]),
    ((143, -22.2), (245, -21.2), 'e', 'awning', []),
    ((51.7, 16.8), (104, 15.4), 'w', 'arcade', []),
    ((104, 15.4), (240, 11.7), 'w', 'awning', [(58, 61)]),
    ((55, -61), (55, -23.2), 's', 'arcade', []),
    ((11, -61), (55, -61), 'e', 'arcade', []),
    ((11, -61), (6.5, -150), 's', 'arcade', []),
    ((-17, -56), (-20.5, -150), 'n', 'arcade', [(48, 52)]),
    ((-55, -56), (-17, -56), 'e', 'arcade', []),
    ((-55, -56), (-55, -17.5), 'n', 'arcade', []),
    ((-55, -17.5), (-140, -16.6), 'e', 'arcade', []),
    ((-52, 12.8), (-140, 15.1), 'w', 'arcade', []),
    ((-52, 12.8), (-52, 46), 'n', 'arcade', []),
    ((-52, 46), (-15, 46), 'w', 'arcade', []),
    ((-15, 46), (-14, 150), 'n', 'arcade', [(34, 37)]),
    ((17, 52), (20, 150), 's', 'arcade', []),
    ((17, 52), (51.7, 52), 'w', 'arcade', []),
    ((51.7, 16.8), (51.7, 52), 's', 'arcade', []),
]
OUT = dict(e=(0, 1), w=(0, -1), n=(1, 0), s=(-1, 0))  # roughly towards the road, as (u, v)
KINDS = ['arcade', 'awning', 'gallery']

# Road space between the walls.
OPEN = [
    [(-55, -56), (-17, -56), (11, -61), (55, -61), (55, -23.2), (51.7, 16.8), (51.7, 52), (17, 52), (-15, 46), (-52, 46), (-52, 12.8), (-55, -17.5)],
    [(50, -23.3), (245, -21.2), (245, 11.6), (240, 11.7), (104, 15.4), (50, 16.8)],
    [(12, -60), (6.5, -150), (-20.5, -150), (-17, -55)],
    [(-54, -17.6), (-140, -16.6), (-140, 15.1), (-51, 12.8)],
    [(-15, 45), (-14, 150), (20, 150), (17, 51)],
]

def world(p):
    return (CENTRE[0] + p[0] * U[0] + p[1] * V[0], CENTRE[1] + p[0] * U[1] + p[1] * V[1])

def front_frame(a, b, side):
    """Ends in the order seen from the road, left to right, and the direction out of the wall."""
    a, b = np.array(a, float), np.array(b, float)
    along = (b - a) / np.linalg.norm(b - a)
    out = np.array([along[1], -along[0]])
    if out @ np.array(OUT[side]) < 0:
        out = -out
    right = np.array([out[1], -out[0]])  # out to the east means right is north
    return (a, b, out) if right @ along > 0 else (b, a, out)

def street_space():
    return unary_union([Polygon([world(p) for p in ring]).buffer(0.05) for ring in OPEN])

def strips():
    shapes = []
    for a, b, side, _, _ in FRONTS + [((HAWA[0], -22.5), (HAWA[1], -22.5), 'e', '', [])]:
        p, q, out = front_frame(a, b, side)
        shapes.append(Polygon([world(x) for x in (p, q, q - out * DEPTH, p - out * DEPTH)]).buffer(0.05))
    return unary_union(shapes)

def units(heights):
    """Splits every front into buildings 9 to 20 m wide, with the number of floors taken from the height raster."""
    rnd, rows = random.Random(7), heights.shape[0]
    found = []
    for a, b, side, kind, gaps in FRONTS:
        p, q, out = front_frame(a, b, side)
        length, at = float(np.linalg.norm(q - p)), 0.0
        along = (q - p) / length
        if not np.allclose(p, a):
            gaps = [(length - e, length - s) for s, e in gaps][::-1]
        stops = [(0.0, 0.0)] + gaps + [(length, length)]
        for (_, start), (end, _) in zip(stops, stops[1:]):
            at = start
            while end - at > 1:
                wide = end - at if kind == 'gallery' else rnd.choice([3, 4, 4, 5, 6]) * 3.5
                if end - at - wide < 8:
                    wide = end - at if end - at < 24 else (end - at) / 2
                s, e = p + along * at, p + along * (at + wide)
                band = []
                for k in np.arange(0.5, wide, 1):
                    for d in np.arange(2, 9, 1):
                        x, y = world(p + along * (at + k) - out * d)
                        band.append(heights[int(rows - y), int(x)])
                high = float(np.percentile(band, 70))
                floors = 1 if kind == 'gallery' else int(min(3, max(1, round((high - 2.6) / 2.6))))
                found.append([round(float(c) * 10) for c in (*s, *e)] + [floors, KINDS.index(kind), rnd.randrange(256)])
                at += wide
    return found
