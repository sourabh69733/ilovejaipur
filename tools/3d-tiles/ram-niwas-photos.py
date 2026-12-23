"""The picture sheet for Ram Niwas Garden: Albert Hall's stone, cut from two CC0 photos (sources in
jaipur-3d-map/places/LICENSE.txt), and everything else drawn here: railings, a door, bricks, plain signs and stall insides.

    "$DATA/venv/bin/python" -I ram-niwas-photos.py <folder with the photos> ../../jaipur-3d-map/places/ram-niwas [preview.png]

Sixteen cells of 512, four across: sandstone blocks, marble, barred window, timber window / ornament strips, carved panel,
railing (black is cut out by the page), door / bricks, stall A, eight signs, eight signs / stall B, C, D, food pictures.
The signs name dishes, never shops. Prints the mean colour of each cell, which the page uses far away.
The Devanagari letters need Pillow with raqm and a Devanagari font (FONT below).
"""
import math, os, random, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, OUT, S = sys.argv[1], sys.argv[2], 512
FONT = os.environ.get('FONT', '/System/Library/Fonts/Kohinoor.ttc')
side = Image.open(os.path.join(SRC, 'full/Museum-building-10.jpg')).convert('RGB')
court = Image.open(os.path.join(SRC, 'full/Hall10.jpg')).convert('RGB')
linear = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 0) ** (1 / 2.4) - 0.055)


def flat(im, tl, tr, br, bl, w=S, h=S):
    """The four-cornered part of a photo as a straight rectangle."""
    src, dst = [tl, tr, br, bl], [(0, 0), (w, 0), (w, h), (0, h)]
    rows = []
    for (x, y), (u, v) in zip(src, dst):
        rows += [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]
    k = np.linalg.solve(np.array(rows, float), np.array(src, float).reshape(-1))
    return im.transform((w, h), Image.PERSPECTIVE, k, Image.BICUBIC)


def even(im, amount=0.8, blur=S / 5):
    """Takes slow changes of light out, so copies side by side do not show as a pattern."""
    a = np.asarray(im).astype(float)
    wide = Image.fromarray(np.pad(a, ((S, S), (S, S), (0, 0)), 'symmetric').astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    w = np.asarray(wide).astype(float)[S:2 * S, S:2 * S]
    return Image.fromarray(np.clip(a * (1 - amount + amount * a.mean((0, 1)) / np.maximum(w, 1)), 0, 255).astype(np.uint8))


def toned(im, tone, colour=1.0, contrast=1.0):
    """Brings the mean colour to tone (linear), and can strengthen what differs from it."""
    a = linear(np.asarray(im) / 255)
    a = a * np.array(tone) / a.mean((0, 1))
    light = a.mean(2, keepdims=True)
    mean = np.array(tone)
    a = light * (mean / mean.mean()) + (a - light * (mean / mean.mean())) * colour
    a = mean + (a - mean) * contrast
    return Image.fromarray(np.clip(srgb(np.clip(a, 0, 1)) * 255 + 0.5, 0, 255).astype(np.uint8))


def along(im, outer, inner, w, h):
    """A curved band between two lines of points, laid straight."""
    def line(pts):
        p = np.array(pts, float)
        t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        u = np.linspace(0, t[-1], w)
        c = [np.polyfit(t, p[:, k], 3) for k in (0, 1)]
        return np.stack([np.polyval(c[0], u), np.polyval(c[1], u)], 1)
    a, b = line(outer), line(inner)
    v = (np.arange(h) + 0.5)[:, None, None] / h
    q = a[None] * (1 - v) + b[None] * v
    s = np.asarray(im).astype(float)
    x, y = q[..., 0], q[..., 1]
    i, j = x.astype(int), y.astype(int)
    f, g = (x - i)[..., None], (y - j)[..., None]
    return Image.fromarray(((s[j, i] * (1 - f) + s[j, i + 1] * f) * (1 - g) + (s[j + 1, i] * (1 - f) + s[j + 1, i + 1] * f) * g).astype(np.uint8))


# ---------- drawn parts, at twice the size ----------
B = S * 2
rnd = random.Random(7)


def sheet_of(colour):
    im = Image.new('RGB', (B, B), colour)
    return im, ImageDraw.Draw(im)


def grain(im, amount=10, blur=1.2, seed=3):
    n = np.random.default_rng(seed).normal(0, 1, (im.height, im.width))
    n = np.asarray(Image.fromarray(np.clip(n * 40 + 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))).astype(float)
    n = (n - n.mean()) / n.std() * amount
    return Image.fromarray(np.clip(np.asarray(im).astype(float) + n[..., None], 0, 255).astype(np.uint8))


def relief(height, base, strength=1.6, soft=1.5):
    """Lights a height picture (0 to 1) from the top left, like shallow carving."""
    h = np.asarray(Image.fromarray((height * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(soft))).astype(float) / 255
    gy, gx = np.gradient(h)
    light = np.clip(1 + (gx + gy) * strength * 10, 0.45, 1.35) * (0.72 + 0.28 * h)
    return Image.fromarray(np.clip(np.array(base)[None, None] * light[..., None], 0, 255).astype(np.uint8))


def carved():
    """Scrolls and flowers in a border, like the panels over the doors."""
    im = Image.new('L', (B, B), 40)
    d = ImageDraw.Draw(im)
    for k in range(4):
        d.rectangle([18 + k * 14, 18 + k * 14, B - 18 - k * 14, B - 18 - k * 14], outline=(220 if k % 2 == 0 else 90), width=9)

    def flower(x, y, r, n=8):
        for k in range(n):
            a = k / n * math.tau
            cx, cy = x + math.cos(a) * r * 0.62, y + math.sin(a) * r * 0.62
            d.ellipse([cx - r * 0.3, cy - r * 0.3, cx + r * 0.3, cy + r * 0.3], fill=225, outline=70, width=3)
        d.ellipse([x - r * 0.3, y - r * 0.3, x + r * 0.3, y + r * 0.3], fill=255, outline=60, width=4)

    def scroll(x, y, r, a0, way):
        pts = [(x + math.cos(a0 + way * t * 0.2) * r * (1 - t / 34), y + math.sin(a0 + way * t * 0.2) * r * (1 - t / 34)) for t in range(30)]
        d.line(pts, fill=230, width=13, joint='curve')
        for t in range(3, 28, 4):
            px, py = pts[t]
            a = a0 + way * t * 0.2
            qx, qy = px + math.cos(a + 0.6 * way) * r * 0.27, py + math.sin(a + 0.6 * way) * r * 0.27
            d.ellipse([qx - 15, qy - 11, qx + 15, qy + 11], fill=200)
    for j in range(3):
        for i in range(3):
            x, y = 200 + i * 312, 200 + j * 312
            if (i + j) % 2 == 0:
                flower(x, y, 88)
            for q in range(4):
                a = q * math.pi / 2 + math.pi / 4
                scroll(x + math.cos(a) * 112, y + math.sin(a) * 112, 58, a, 1 if q % 2 else -1)
    return grain(relief(np.asarray(im) / 255, (232, 224, 208)), 5)


def railing():
    """Two metres of railing: turned posts below, a lattice above. Black is air."""
    im, d = sheet_of((0, 0, 0))
    stone, dark, lit = (214, 202, 184), (150, 138, 122), (238, 229, 212)
    d.rectangle([0, 0, B, 92], fill=stone); d.rectangle([0, 0, B, 26], fill=lit); d.rectangle([0, 78, B, 92], fill=dark)
    d.rectangle([0, B - 110, B, B], fill=stone); d.rectangle([0, B - 110, B, B - 92], fill=lit); d.rectangle([0, B - 22, B, B], fill=dark)
    d.rectangle([0, 388, B, 420], fill=stone); d.rectangle([0, 412, B, 420], fill=dark)
    n = 8
    w = B / n
    for k in range(n):
        x = k * w
        d.line([(x, 92), (x + w, 388)], fill=stone, width=34); d.line([(x + w, 92), (x, 388)], fill=stone, width=34)
        d.ellipse([x + w / 2 - 30, 210, x + w / 2 + 30, 270], fill=lit)
        for e in (0, w):
            d.ellipse([x + e - 26, 214, x + e + 26, 266], fill=lit)
        c = x + w / 2
        prof = [(420, 30), (452, 34), (470, 18), (530, 24), (640, 36), (740, 40), (800, 26), (830, 18), (850, 36), (914, 36)]
        d.polygon([(c - r, y) for y, r in prof] + [(c + r, y) for y, r in reversed(prof)], fill=stone)
        d.polygon([(c + r * 0.35, y) for y, r in prof] + [(c + r, y) for y, r in reversed(prof)], fill=dark)
        d.polygon([(c - r * 0.75, y) for y, r in prof] + [(c - r * 0.3, y) for y, r in reversed(prof)], fill=lit)
    return im


def door():
    im, d = sheet_of((84, 44, 26))
    for i in range(2):
        for j in range(5):
            x0, y0 = 44 + i * (B // 2 - 6), 40 + j * 196
            d.rectangle([x0, y0, x0 + 436, y0 + 168], fill=(58, 28, 16))
            d.polygon([(x0 + 22, y0 + 22), (x0 + 414, y0 + 22), (x0 + 380, y0 + 52), (x0 + 56, y0 + 52)], fill=(52, 25, 14))
            d.rectangle([x0 + 40, y0 + 36, x0 + 396, y0 + 132], fill=(112, 62, 36))
            d.polygon([(x0 + 40, y0 + 84), (x0 + 218, y0 + 40), (x0 + 396, y0 + 84), (x0 + 218, y0 + 128)], fill=(136, 80, 48), outline=(64, 32, 18))
            d.ellipse([x0 + 190, y0 + 56, x0 + 246, y0 + 112], fill=(158, 98, 58), outline=(64, 32, 18), width=4)
    d.rectangle([B // 2 - 8, 0, B // 2 + 8, B], fill=(40, 20, 12))
    for y in range(20, B, 98):
        for x in (20, B // 2 - 24, B // 2 + 24, B - 20):
            d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(168, 132, 74))
    return grain(im, 6, 1)


def bricks():
    im, d = sheet_of((150, 128, 116))
    h, w = B / 16, B / 5
    for j in range(16):
        for i in range(-1, 6):
            r = rnd.random()
            c = (int(128 + r * 44), int(62 + r * 26 + rnd.random() * 12), int(52 + r * 20))
            if rnd.random() < 0.12:
                c = (170, 126, 110)
            x = i * w + (w / 2 if j % 2 else 0)
            e = [rnd.uniform(-3, 3) for _ in range(4)]
            d.rounded_rectangle([x + 6 + e[0], j * h + 5 + e[1], x + w - 6 + e[2], (j + 1) * h - 5 + e[3]], 7, fill=c)
    return grain(im, 11, 1.6)


def strips(moulding, pendants):
    """Four ornaments, each a quarter of the cell: the band round an arch, the drops under an eave, scallops, a frieze."""
    out = Image.new('RGB', (S, S))
    out.paste(moulding, (0, 0)); out.paste(pendants, (0, S // 4))
    im = Image.new('RGB', (B, B // 4), (214, 196, 206))  # the painted board along the stalls' roof
    d = ImageDraw.Draw(im)
    for k in range(17):
        x = k * B / 16
        for y, r, c in ((60, 40, (176, 62, 84)), (150, 40, (176, 62, 84))):
            q = x + (B / 32 if y > 100 else 0)
            d.pieslice([q - r, y - r, q + r, y + r], 180, 360, fill=c); d.pieslice([q - r + 14, y - r + 16, q + r - 14, y + r - 10], 180, 360, fill=(224, 208, 214))
    d.rectangle([0, 0, B, 14], fill=(158, 52, 74)); d.rectangle([0, B // 4 - 60, B, B // 4 - 44], fill=(158, 52, 74))
    out.paste(im.resize((S, S // 4), Image.LANCZOS), (0, S // 2))
    h = Image.new('L', (B, B // 4), 60)
    d = ImageDraw.Draw(h)
    d.rectangle([0, 0, B, 20], fill=230); d.rectangle([0, B // 4 - 20, B, B // 4], fill=230)
    for k in range(9):
        x = k * B / 8
        d.arc([x - 64, 60, x + 64, 196], 180, 360, fill=230, width=16); d.arc([x, 60, x + 128, 196], 0, 180, fill=230, width=16)
        d.ellipse([x - 30, 104, x + 30, 160], fill=240); d.ellipse([x + 44, 90, x + 84, 130], fill=200)
    out.paste(relief(np.asarray(h) / 255, (226, 216, 198)).resize((S, S // 4), Image.LANCZOS), (0, S * 3 // 4))
    return out


def dish(d, x, y, r, kind):
    """One plate seen at an angle."""
    d.ellipse([x - r, y - r * 0.62, x + r, y + r * 0.62], fill=(236, 234, 228), outline=(170, 168, 160), width=3)
    c = [(196, 118, 40), (226, 172, 72), (150, 52, 28), (232, 214, 170), (112, 132, 52), (214, 92, 40)][kind % 6]
    d.ellipse([x - r * 0.72, y - r * 0.44, x + r * 0.72, y + r * 0.40], fill=c)
    for _ in range(16):
        a, q = rnd.random() * math.tau, rnd.random() ** 0.5 * r * 0.58
        e = r * rnd.uniform(0.05, 0.14)
        cx, cy = x + math.cos(a) * q, y - r * 0.04 + math.sin(a) * q * 0.55
        t = rnd.choice([(255, 236, 190), (84, 118, 40), (186, 40, 30), tuple(int(v * 0.72) for v in c), tuple(min(255, int(v * 1.25)) for v in c)])
        d.ellipse([cx - e, cy - e * 0.7, cx + e, cy + e * 0.7], fill=t)


def glass(d, x, y, h, c, top=(250, 244, 232)):
    w = h * 0.3
    d.polygon([(x - w * 0.75, y), (x + w * 0.75, y), (x + w, y - h), (x - w, y - h)], fill=c)
    d.ellipse([x - w, y - h - w * 0.5, x + w, y - h + w * 0.5], fill=top)
    d.line([(x - w * 0.5, y - h * 0.1), (x - w * 0.65, y - h * 0.85)], fill=tuple(min(255, v + 50) for v in c), width=5)


def stall(kind):
    """The inside of a stall above its counter: tiles, shelves with jars, pots, a gas ring and food in a glass case."""
    walls = [(226, 206, 160), (238, 232, 214), (206, 222, 210), (236, 214, 188)][kind]
    im, d = sheet_of(walls)
    for y in range(0, B, 64):
        d.line([(0, y), (B, y)], fill=tuple(int(v * 0.9) for v in walls), width=3)
    for x in range(0, B, 64):
        d.line([(x, 0), (x, B)], fill=tuple(int(v * 0.9) for v in walls), width=3)
    d.rectangle([0, 0, B, 120], fill=tuple(int(v * 0.62) for v in walls))
    d.rectangle([90, 66, B - 90, 88], fill=(255, 255, 250))  # the tube light
    for y, left, right in ((300, 40, 440 if kind % 2 else 560), (470, 40, 440 if kind % 2 else 560)):
        x = left + 40
        while x < right - 30:
            h, w = rnd.uniform(70, 118), rnd.uniform(26, 38)
            c = rnd.choice([(196, 120, 44), (178, 52, 36), (232, 190, 84), (110, 78, 48), (238, 232, 214), (92, 120, 52), (214, 214, 218)])
            d.rounded_rectangle([x - w, y - h, x + w, y], 10, fill=c, outline=(90, 76, 60), width=3)
            d.rectangle([x - w * 0.8, y - h - 14, x + w * 0.8, y - h + 4], fill=rnd.choice([(190, 40, 34), (240, 240, 236), (60, 60, 66)]))
            d.line([(x - w * 0.55, y - h * 0.85), (x - w * 0.55, y - 10)], fill=tuple(min(255, v + 46) for v in c), width=6)
            x += w * 2 + rnd.uniform(10, 26)
        d.rectangle([left, y, right, y + 14], fill=(120, 92, 66)); d.rectangle([left, y + 14, right, y + 22], fill=(70, 52, 38))
    bx = 500 if kind % 2 else 620  # the board with the day's dishes, as pictures
    board = [(46, 40, 36), (152, 34, 30), (28, 74, 60), (40, 48, 82)][kind]
    d.rectangle([bx - 12, 158, B - 34, 488], fill=(210, 180, 96)); d.rectangle([bx, 170, B - 46, 476], fill=board)
    n = 3 if kind % 2 else 2
    for j in range(2):
        for i in range(n):
            x, y = bx + (B - 46 - bx) * (i + 0.5) / n, 246 + j * 144
            if (i + j + kind) % 3 == 2:
                glass(d, x, y + 44, 96, rnd.choice([(244, 214, 186), (232, 150, 60), (206, 92, 120)]))
            else:
                dish(d, x, y, 66, i * 2 + j + kind)
            d.rectangle([x - 34, y + 54, x + 34, y + 62], fill=(236, 220, 160))
    d.rectangle([0, 700, B, B], fill=(140, 136, 130))  # the worktop, steel, with pots on it
    d.rectangle([0, 700, B, 716], fill=(214, 214, 212))
    for i in range(5):
        x, y, r = 110 + i * 205 + rnd.uniform(-20, 20), 706, rnd.uniform(62, 92)
        c = rnd.choice([(178, 180, 184), (150, 152, 156), (196, 148, 84)])
        if i % 2 == kind % 2:  # a deep pan over a flame
            d.pieslice([x - r, y - r * 1.35, x + r, y + r * 0.35], 0, 180, fill=tuple(int(v * 0.42) for v in c))
            d.ellipse([x - r, y - r * 0.72, x + r, y - r * 0.28], fill=rnd.choice([(214, 140, 44), (178, 74, 30), (226, 188, 98)]), outline=(60, 58, 56), width=5)
            for _ in range(8):
                a, q = rnd.random() * math.tau, rnd.random() * r * 0.7
                d.ellipse([x + math.cos(a) * q - 11, y - r * 0.5 + math.sin(a) * q * 0.2 - 8, x + math.cos(a) * q + 11, y - r * 0.5 + math.sin(a) * q * 0.2 + 7], fill=(240, 184, 84))
        else:
            h = r * 1.25
            d.rounded_rectangle([x - r * 0.8, y - h, x + r * 0.8, y], 12, fill=c)
            d.rectangle([x - r * 0.52, y - h + 6, x - r * 0.3, y - 8], fill=tuple(min(255, v + 50) for v in c))
            d.ellipse([x - r * 0.86, y - h - r * 0.2, x + r * 0.86, y - h + r * 0.2], fill=tuple(int(v * 0.8) for v in c))
            d.ellipse([x - 9, y - h - r * 0.32, x + 9, y - h - r * 0.12], fill=(50, 48, 46))
    d.rectangle([0, 860, B, B], fill=(120, 74, 50))  # trays behind the counter's glass
    for i in range(6):
        x0 = i * B / 6
        c = rnd.choice([(226, 158, 60), (238, 214, 160), (186, 84, 40), (240, 196, 88), (150, 170, 80), (236, 230, 220)])
        d.rectangle([x0 + 10, 880, x0 + B / 6 - 10, B - 14], fill=(196, 198, 200))
        for _ in range(34):
            x, y, r = rnd.uniform(x0 + 28, x0 + B / 6 - 28), rnd.uniform(896, B - 34), rnd.uniform(12, 20)
            k = rnd.uniform(0.78, 1.12)
            d.ellipse([x - r, y - r * 0.8, x + r, y + r * 0.8], fill=tuple(min(255, int(v * k)) for v in c), outline=tuple(int(v * 0.66) for v in c), width=2)
    return grain(im.filter(ImageFilter.GaussianBlur(1.2)), 5)


SIGNS = [('चाट', 'CHAAT'), ('गोलगप्पे', 'GOLGAPPE'), ('पाव भाजी', 'PAV BHAJI'), ('छोले भटूरे', 'CHOLE BHATURE'), ('डोसा', 'DOSA'), ('दाल बाटी चूरमा', 'DAL BAATI CHURMA'), ('कचौरी', 'KACHORI'), ('समोसा', 'SAMOSA'),
         ('लस्सी', 'LASSI'), ('कुल्फी फालूदा', 'KULFI FALUDA'), ('चाय', 'CHAI'), ('जलेबी', 'JALEBI'), ('मिर्ची वड़ा', 'MIRCHI VADA'), ('आइसक्रीम', 'ICE CREAM'), ('ताज़ा जूस', 'FRESH JUICE'), ('मोमोज़', 'MOMOS')]


def signs(first):
    im, d = sheet_of((240, 226, 178))
    h = B // 8
    font = lambda size, bold: ImageFont.truetype(FONT, size, index=bold)
    for k in range(8):
        hindi, latin = SIGNS[first + k]
        y = k * h
        back, ink = [((242, 230, 186), (40, 26, 22)), ((238, 222, 168), (120, 22, 24))][k % 2]
        d.rectangle([0, y, B, y + h], fill=back); d.rectangle([5, y + 5, B - 6, y + h - 6], outline=ink, width=4)
        d.ellipse([22, y + 24, 102, y + 104], outline=ink, width=5)
        d.text((62, y + 66), str(first + k + 1), fill=ink, font=font(44, 1), anchor='mm')
        f = font(76, 1)
        w = d.textlength(hindi, font=f)
        d.text((136, y + 88), hindi, fill=ink, font=f, anchor='ls')
        room = B - 30 - (136 + w + 40)
        size = 66
        while d.textlength(latin, font=font(size, 1)) > room:
            size -= 2
        d.text((B - 30, y + 86), latin, fill=ink, font=font(size, 1), anchor='rs')
    return im


def posters():
    """Six boards with pictures of food and no words."""
    im, d = sheet_of((30, 28, 28))
    for j in range(2):
        for i in range(3):
            x0, y0, w, h = i * B / 3, j * B / 2, B / 3, B / 2
            c = [(196, 40, 34), (238, 196, 60), (36, 34, 36), (52, 122, 70), (232, 226, 210), (222, 112, 40)][i + 3 * j]
            d.rectangle([x0 + 8, y0 + 8, x0 + w - 8, y0 + h - 8], fill=c, outline=(250, 240, 214), width=6)
            if (i + j) % 2:
                glass(d, x0 + w / 2, y0 + h * 0.66, h * 0.42, rnd.choice([(240, 206, 150), (232, 140, 60), (200, 90, 110)]))
            else:
                dish(d, x0 + w / 2, y0 + h * 0.4, w * 0.38, i + j * 2)
            for q in range(3):
                e = rnd.uniform(0.2, 0.34)
                d.rounded_rectangle([x0 + w * (0.5 - e), y0 + h * (0.76 + q * 0.07), x0 + w * (0.5 + e), y0 + h * (0.795 + q * 0.07)], 6, fill=(250, 244, 224) if sum(c) < 500 else (70, 40, 34))
    return im


moulding = along(court, [(2176, 2831), (2190, 2750), (2237, 2650), (2300, 2581), (2375, 2529)], [(2214, 2837), (2231, 2756), (2271, 2677), (2326, 2621), (2392, 2583)], S, S // 4)
pendants = flat(court, (1900, 2262), (2360, 2168), (2360, 2240), (1900, 2335), S, S // 4)
half = lambda im: im.resize((S, S), Image.LANCZOS)
cells = [
    toned(even(flat(side, (1965, 3485), (2400, 3470), (2395, 3762), (1950, 3772)), 0.9), (.36, .235, .165), 1.9, 1.15), toned(even(flat(side, (528, 3190), (666, 3180), (560, 3700), (432, 3710)), 0.7), (.53, .52, .47), 0.7),
    flat(side, (2549, 3070), (2848, 3055), (2903, 3533), (2575, 3547)), flat(court, (2692, 1610), (2960, 1535), (2985, 1795), (2702, 1885)),
    strips(toned(moulding, (.52, .49, .43), 0.5, 1.1), toned(pendants, (.42, .37, .31), 0.7, 1.1)), half(carved()), half(railing()), half(door()),
    half(bricks()), half(stall(0)), half(signs(0)), half(signs(8)),
    half(stall(1)), half(stall(2)), half(stall(3)), half(posters()),
]
sheet = Image.new('RGB', (S * 4, S * 4))
for i, c in enumerate(cells):
    sheet.paste(c, (i % 4 * S, i // 4 * S))
os.makedirs(OUT, exist_ok=True)
for size, quality in ((2048, 52), (1024, 58)):
    im = sheet.resize((size, size), Image.LANCZOS)
    im.save(f'{OUT}/stone-{size}.avif', quality=quality, speed=3)
    if size == 1024:  # for browsers that cannot read AVIF
        im.save(f'{OUT}/stone-{size}.webp', quality=72, method=6)
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(os.path.join(OUT, f)))
print('MEANS', [[round(float(x), 3) for x in linear(np.asarray(c) / 255).mean((0, 1))] for c in cells])
if len(sys.argv) > 3:
    sheet.save(sys.argv[3])
