# Relief pictures for metal and brocade, drawn here from spirals and lines.
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex'); os.makedirs(D, exist_ok=True); S = 2048
def strokes(draw, pts, w0, w1, wrap=True, val=255):
    n = len(pts)
    for ox in ((-S, 0, S) if wrap else (0,)):
        for oy in ((-S, 0, S) if wrap else (0,)):
            for i, (x, y) in enumerate(pts): r = w0 + (w1 - w0) * i / n; draw.ellipse((x + ox - r, y + oy - r, x + ox + r, y + oy + r), fill=val)
def spiral(cx, cy, r, a0, turns, sg=1, n=260, tail=0, ta=0):
    t = np.linspace(0, 1, n); a = a0 + sg * t * turns * 6.283; q = r * (1 - t) ** .8 + r * .06; p = np.stack([cx + np.cos(a) * q, cy + np.sin(a) * q], 1)
    if tail: d = np.array([np.cos(a0 - sg * 1.57), np.sin(a0 - sg * 1.57)]); k = np.linspace(1, 0, 160)[:, None]; e = np.array([np.cos(ta), np.sin(ta)]); tl = p[0] + d * tail * k + e * tail * .5 * k ** 2; p = np.vstack([tl, p])
    return p
def save(im, name, blur=5, size=1024): a = im.filter(ImageFilter.GaussianBlur(blur)); b = im.filter(ImageFilter.GaussianBlur(blur * 3)); x = np.asarray(a, float) * .7 + np.asarray(b, float) * .3; Image.fromarray(np.uint8(np.clip(x, 0, 255))).resize((size, size), Image.LANCZOS).save(f'{D}/{name}.png')
def scroll():
    # curling cloud scrolls, mirrored left to right
    im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im); g = np.random.default_rng(11); C = [(512, 330, 190, 1), (300, 760, 170, -1), (700, 850, 210, 1), (420, 1260, 200, 1), (760, 1420, 160, -1), (300, 1720, 190, -1), (700, 1860, 170, 1), (820, 480, 130, -1), (140, 420, 120, 1), (140, 1180, 120, -1)]
    for (x, y, r, sg) in C:
        a0 = g.uniform(0, 6.28); p = spiral(x, y, r, a0, 1.75, sg, tail=r * 1.5, ta=g.uniform(0, 6.28)); strokes(d, p, 9, 25)
        for k in range(3): b_ = a0 + sg * (k + 1) * 1.3; q = spiral(x + np.cos(b_) * r * 1.02, y + np.sin(b_) * r * 1.02, r * .34, b_ + 2.6, 1.1, -sg); strokes(d, q, 8, 15)
    a = np.asarray(im).copy(); a[:, S // 2:] = a[:, :S // 2][:, ::-1]; save(Image.fromarray(a), 'scroll', 6)
def flame():
    im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im); g = np.random.default_rng(5)
    for i in range(26):
        x = (i % 6) * S / 6 + (i // 6 % 2) * S / 12; y = (i // 6) * S / 4 + 120; t = np.linspace(0, 1, 300); h = 420 + g.uniform(-60, 60); sg = 1 if i % 2 else -1; p = np.stack([x + sg * 95 * np.sin(t * 5.2) * (1 - t * .5), y + 260 - t * h], 1); strokes(d, p, 34, 3); q = spiral(x + sg * 70, y + 170, 62, 0, 1.3, sg); strokes(d, q, 9, 14)
    save(im, 'flame', 5)
def meander():
    im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im); u = S // 8; k = u / 8
    for i in range(8):
        for j in range(8):
            m = lambda a, b_: ((i * u + (a if (i + j) % 2 == 0 else 8 - a) * k), j * u + b_ * k); p = [m(0, 7), m(1, 7), m(1, 1), m(7, 1), m(7, 5.4), m(3, 5.4), m(3, 3.2), m(5, 3.2)]; d.line(p, fill=255, width=int(k * .85), joint='curve'); d.line([(i * u, j * u + 7 * k), ((i + 1) * u, j * u + 7 * k)], fill=255, width=int(k * .85))
    save(im, 'meander', 3)
def scales():
    y, x = np.mgrid[0:S, 0:S]; u = S / 12; best = np.zeros((S, S))
    for r in range(26):
        cy = (r) * u * .5; cx = ((x + (r % 2) * u / 2) % u) - u / 2; dy = (y - cy + S / 2) % S - S / 2; q = np.hypot(cx, dy); m = (q < u * .5) & (dy > -u * .02); v = 255 * (.35 + .65 * np.clip(1 - q / (u * .5), 0, 1) ** .4); rim = np.abs(q - u * .43) < u * .035; v = np.where(rim, 255, v); best = np.where(m, v * .9, best)
    save(Image.fromarray(np.uint8(best)), 'scales', 3)
def lotus():
    im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
    for i in range(4):
        for j in range(4):
            cx, cy = (i + .5 * (j % 2)) * S / 4 + S / 8, j * S / 4 + S / 8
            for k in range(8):
                a = k * np.pi / 4; t = np.linspace(0, 1, 120)
                for sg in (1, -1): w = sg * 44 * np.sin(t * np.pi) ** .8; p = np.stack([cx + np.cos(a) * (34 + t * 120) - np.sin(a) * w, cy + np.sin(a) * (34 + t * 120) + np.cos(a) * w], 1); strokes(d, p, 7, 7)
            strokes(d, spiral(cx, cy, 26, 0, 1, 1), 8, 8)
            for a in (0, 1, 2, 3): b_ = a * np.pi / 2 + np.pi / 4; strokes(d, spiral(cx + np.cos(b_) * 205, cy + np.sin(b_) * 205, 44, b_, 1.3, 1 if a % 2 else -1), 7, 11)
    save(im, 'lotus', 4)
if __name__ == '__main__': scroll(); flame(); meander(); scales(); lotus()
