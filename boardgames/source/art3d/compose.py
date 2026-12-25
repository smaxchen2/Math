# Puts a rendered figure (RGBA) in front of a painted backdrop, grades it, and saves the pictures the site uses.
# compose.py card NAME...   -> OUTDIR/NAME.webp  (800x920)
# compose.py home           -> OUTDIR/home-sanguo.webp, home-idol.webp (1500x900)
import sys, os, math, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom, map_coordinates
FIN = os.environ.get('FIN', '/home/user/r3d/fin'); OUT = os.environ.get('PIC', '/home/user/r3d/pic'); os.makedirs(OUT, exist_ok=True)
hx = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def lin(a): return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fbm(h, w, scale, seed, oct=6, stretch=1.):
    r = np.random.default_rng(seed); o = np.zeros((h, w)); amp = 1; tot = 0
    for i in range(oct):
        n = scale * 2 ** i; gh, gw = int(h / w * n * stretch) + 4, int(n) + 4; g = r.random((gh, gw)); yy = np.linspace(1, gh - 3, h); xx = np.linspace(1, gw - 3, w); o += amp * map_coordinates(g, np.meshgrid(yy, xx, indexing='ij'), order=3, mode='nearest'); tot += amp; amp *= .5
        if n > w / 3: break
    o /= tot; return (o - o.min()) / (o.max() - o.min())
def ramp(t, cols): p = [a for a, _ in cols]; return np.stack([np.interp(t, p, [lin(hx(c))[i] for _, c in cols]) for i in range(3)], -1)
def mix(a, b, k): return a + (b - a) * (k[..., None] if np.ndim(k) == 2 else k)
def glow(h, w, x, y, r, c, p=2.): yy, xx = np.mgrid[:h, :w]; d = np.hypot(xx - x, yy - y) / r; return np.exp(-d ** p)[..., None] * lin(hx(c))
def ridge(h, w, y, amp, seed, rough=.55):
    r = np.random.default_rng(seed); x = np.linspace(0, 1, w); o = np.zeros(w); a = 1
    for i in range(8): n = 3 * 2 ** i; o += a * np.interp(x * n, np.arange(n + 2), r.random(n + 2)); a *= rough
    o = (o - o.min()) / (o.max() - o.min()); return ss(0, 2.5, np.mgrid[:h, :w][0] - (y - o * amp))
def dots(h, w, n, seed, size, cols, region=None, soft=.35, bright=1., streak=0):
    # out-of-focus lights or embers
    r = np.random.default_rng(seed); im = np.zeros((h, w, 3))
    for i in range(n):
        x, y = r.random() * w, r.random() * h
        if region is not None and r.random() > region(x / w, y / h): continue
        s = size[0] + (size[1] - size[0]) * r.random() ** 2.2; c = lin(hx(cols[r.integers(len(cols))])) * bright * (.35 + .65 * r.random()); R = int(s * (2 + streak)) + 3; x0, y0 = int(x), int(y); X0, X1, Y0, Y1 = max(0, x0 - R), min(w, x0 + R), max(0, y0 - R), min(h, y0 + R)
        if X1 <= X0 or Y1 <= Y0: continue
        yy, xx = np.mgrid[Y0:Y1, X0:X1]; dx, dy = xx - x, yy - y
        if streak: a = r.normal(-1.0, .35); u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a); d = np.hypot(u / (1 + streak), v)
        else: d = np.hypot(dx, dy)
        im[Y0:Y1, X0:X1] += (1 - ss(s * (1 - soft), s, d))[..., None] * c
    return im
def beam(h, w, x, y, ang, spread, c, length=1.4, seed=0):
    yy, xx = np.mgrid[:h, :w]; dx, dy = xx - x, yy - y; a = math.radians(ang); u = dx * math.sin(a) + dy * math.cos(a); v = dx * math.cos(a) - dy * math.sin(a); wd = 6 + np.maximum(u, 0) * math.tan(math.radians(spread)); k = np.exp(-(v / wd) ** 2 * 2.2) * (u > 0) * np.exp(-u / (h * length)); k *= .75 + .25 * fbm(h, w, 5, seed + 77, 4); return k[..., None] * lin(hx(c))
def field(h, w, sky, sun, far, near, mist, seed, ember, smoke=.5, fire=0):
    # a battlefield at dusk or dawn: sky, broken cloud, a low sun, ridges with mist between them, spears and banners far off
    yy, xx = np.mgrid[:h, :w] / np.array([h, w]).reshape(2, 1, 1); im = ramp(yy, sky); n = fbm(h, w, 2.2, seed, 7, 1.9); n2 = fbm(h, w, 4, seed + 1, 6, 2.2)
    im = mix(im, ramp(yy, sky) * .22, ss(.42, .86, n) * .85 * (1 - ss(.55, .95, yy))); im += (ss(.52, .8, n2) * ss(.9, .2, yy) * .30)[..., None] * lin(hx(sun[3])); im += glow(h, w, sun[0] * w, sun[1] * h, sun[2] * w, sun[3], 1.2) * .62 + glow(h, w, sun[0] * w, sun[1] * h, sun[2] * min(w, h) * .20, '#ffffff', 3.) * lin(hx(sun[3])) ** .5 * .55
    for i, (y, a, k) in enumerate([(.56, .22, .30), (.66, .16, .55), (.78, .11, .82)]):
        m = ridge(h, w, y * h, a * h, seed + 10 + i, .5); im = mix(im, mix(lin(hx(far)), lin(hx(near)), k), m); f = np.exp(-((yy - y - .06) / .07) ** 2) * (.35 + .65 * fbm(h, w, 3, seed + 20 + i, 5, 3.)); im = mix(im, lin(hx(mist)), np.clip(f * .62 * m, 0, 1))
    r = np.random.default_rng(seed + 40); flags = np.zeros((h, w)); cloth = np.zeros((h, w))
    for i in range(30):
        x = r.random() * w; y = h * (.80 + .05 * r.random()); L = h * (.10 + .10 * r.random()); s = r.normal(0, .06); t = np.linspace(0, 1, int(L)); px = (x + s * t * L).astype(int); py = (y - t * L).astype(int); ok = (px > 1) & (px < w - 2) & (py >= 0) & (py < h); flags[py[ok], px[ok]] = 1; flags[py[ok], px[ok] + 1] = .8
        if i % 5 == 0:
            W, H = int(L * .28), int(L * .62); top = int(y - L)
            for q in range(W):
                dy = int(math.sin(q / W * 5 + i) * 4); xx0 = int(x + s * L) + q
                if 0 <= xx0 < w: cloth[max(0, top + dy):max(0, top + dy + H - int(q * .25)), xx0] = 1
    k = G(np.maximum(flags, cloth), 1.2); im = mix(im, lin(hx(near)) * .5, np.clip(k, 0, 1) * .8); im = mix(im, lin(hx(near)) * .35, ss(.80, 1.0, yy) * .9)
    if fire: im += glow(h, w, .12 * w, .86 * h, .30 * w, '#ff6a1a', 1.5) * fire + glow(h, w, .92 * w, .80 * h, .26 * w, '#ff5a14', 1.5) * fire * .8
    im = mix(im, lin(hx(mist)), np.clip(ss(.45, .9, fbm(h, w, 2.4, seed + 60, 6, 2.6)) * smoke * ss(.25, .8, yy), 0, 1)); im = np.stack([G(im[..., i], 2.2 * h / 920) for i in range(3)], -1); return im, dots(h, w, 90, seed + 70, (1.0 * h / 920, 3.6 * h / 920), ember, lambda x, y: .25 + .75 * y, .6, 2.2, 1.6)
def show(h, w, top, mid, low, beams, bok, seed, screen=None):
    # a concert: haze, light beams, a wall of light behind, the crowd's light sticks far out of focus
    yy, xx = np.mgrid[:h, :w] / np.array([h, w]).reshape(2, 1, 1); im = ramp(yy, [(0, top), (.55, mid), (1, low)])
    im *= (.70 + .6 * fbm(h, w, 2.2, seed, 5))[..., None]
    if screen:
        gx, gy = (xx * w % (w / 26)) / (w / 26), (yy * h % (w / 26)) / (w / 26); d = np.exp(-((gx - .5) ** 2 + (gy - .5) ** 2) / .035); wave = .5 + .5 * np.sin(xx * 9 + 3.5 * np.sin(yy * 5 + seed)); a = np.exp(-((yy - .34) / .32) ** 4); im += (d * wave * a * .55)[..., None] * lin(hx(screen))
        im = np.stack([G(im[..., i], 3.2 * h / 920) for i in range(3)], -1)
    for i, (x, a, s, c) in enumerate(beams): im += beam(h, w, x * w, -.04 * h, a, s, c, .9, seed + i) * .85
    im += dots(h, w, 90, seed + 5, (7 * h / 920, 30 * h / 920), bok, lambda x, y: ss(.50, .85, y) + .10, .25, .42)
    im += dots(h, w, 30, seed + 6, (4 * h / 920, 11 * h / 920), ['#ffffff', *bok], lambda x, y: ss(.30, .02, y), .5, 1.2)
    return im, dots(h, w, 70, seed + 9, (1.2 * h / 920, 4.2 * h / 920), ['#ffffff', *bok], None, .7, 1.6)
def star(h, w, x, y, r, c, arms=4):
    yy, xx = np.mgrid[:h, :w]; dx, dy = np.abs(xx - x) / r, np.abs(yy - y) / r; k = np.exp(-(dx * 9) ** .9 - (dy * 1.2) ** 1.4 * 1.4) + np.exp(-(dy * 9) ** .9 - (dx * 1.2) ** 1.4 * 1.4) + np.exp(-(dx ** 2 + dy ** 2) * 60) * 1.2; return k[..., None] * lin(hx(c))
def load(k, d=None):
    a = np.asarray(Image.open(f'{d or FIN}/{k}.png').convert('RGBA'), float) / 255; return a[..., :3], a[..., 3]
def grade(c, sat=1.12, con=.22, warm=(1, 1, 1)):
    # c in sRGB: a soft S curve, a little more colour
    c = np.clip(c, 0, 1); c = c + con * (c * c * (3 - 2 * c) - c); y = (c @ np.array([.2126, .7152, .0722]))[..., None]; return np.clip((y + (c - y) * sat) * np.array(warm), 0, 1)
def put(bg, fig, al, wrap='#ffffff', k=.35, shade=.35, blur=26):
    # light wrap from the backdrop onto the figure's edge, and a soft dark behind it so that it stands out
    h, w = al.shape; f = lin(fig); s = blur * h / 920; b = np.stack([G(bg[..., i], s) for i in range(3)], -1); edge = al * (1 - G(al, 9 * h / 920)); f = f + b * (edge * 2 * k)[..., None]; bg = bg * (1 - shade * G(al, s) * .8)[..., None]; return mix(bg, f, al)
def bloom(im, t=.75, k=.35, s=16):
    hi = np.maximum(im - t, 0); h = im.shape[0]; return im + k * np.stack([G(hi[..., i], s * h / 920) + .5 * G(hi[..., i], 3 * s * h / 920) for i in range(3)], -1)
def vig(im, k=.42): h, w = im.shape[:2]; yy, xx = np.mgrid[:h, :w]; d = np.hypot((xx / w - .5) * 1.05, (yy / h - .45)); return im * (1 - k * ss(.38, .85, d))[..., None]
DUSK = dict(shu=dict(sky=[(0, '#10222e'), (.45, '#3f6a66'), (.75, '#d9b779'), (1, '#f0d9a0')], sun=(.72, .46, .42, '#ffd88a'), far='#6f8f84', near='#12231f', mist='#cdbb8c', ember=['#ffd27a', '#ffe9b0']),
    blue=dict(sky=[(0, '#0d1d38'), (.45, '#3f6690'), (.75, '#c9d3d8'), (1, '#efe3cc')], sun=(.24, .40, .42, '#dfeaff'), far='#7690ab', near='#101d30', mist='#b9c8d6', ember=['#ffc27a', '#fff0d0']),
    wei=dict(sky=[(0, '#120c24'), (.45, '#3d2c5e'), (.75, '#a8658a'), (1, '#efb27c')], sun=(.76, .44, .40, '#ffb68a'), far='#6a5480', near='#140d20', mist='#8d6f96', ember=['#ff9a4a', '#ffc98a']),
    wu=dict(sky=[(0, '#240a10'), (.45, '#7c1f1c'), (.75, '#e8682c'), (1, '#ffc46a')], sun=(.24, .44, .44, '#ffb04a'), far='#9a4630', near='#26080a', mist='#c9683a', ember=['#ffb43a', '#ff7a2a']),
    war=dict(sky=[(0, '#0c0709'), (.45, '#4a0f12'), (.75, '#b8281a'), (1, '#ff8a3a')], sun=(.70, .42, .42, '#ff5a2a'), far='#6a1c1a', near='#120506', mist='#7a2a20', ember=['#ff8a2a', '#ffc04a', '#ff5a1a'], fire=.7))
SG = dict(zhaoyun=('blue', 3, {}), zhugeliang=('shu', 5, {}), guanyu=('shu', 9, dict(sun=(.20, .42, .42, '#ffd88a'))), zhangfei=('war', 11, dict(sun=(.25, .42, .40, '#ff7a3a'), fire=.5)), caocao=('wei', 14, {}), zhouyu=('wu', 17, {}), sunshangxiang=('wu', 21, dict(sun=(.74, .42, .42, '#ffcf7a'), sky=[(0, '#2c1420'), (.45, '#b0483a'), (.75, '#ff9a4a'), (1, '#ffe09a')])), lvbu=('war', 25, {}))
P1 = [(.12, 24, 7, '#7a6cff'), (.34, 9, 6, '#ff6ad0'), (.66, -9, 6, '#5ac8ff'), (.88, -24, 7, '#b06cff')]
ST = dict(tang=dict(top='#1a1140', mid='#6a2c9a', low='#e0529c', beams=[(.10, 26, 7, '#ff7ad0'), (.36, 9, 6, '#9a7cff'), (.64, -9, 6, '#ff9ae0'), (.90, -26, 7, '#7a8cff')], bok=['#ff7ac0', '#ffd0ec', '#b08cff'], screen='#ff8ad8', seed=2),
    xing=dict(top='#0a1440', mid='#2448a8', low='#6a7cf0', beams=[(.10, 26, 7, '#5ab4ff'), (.36, 9, 6, '#a0a4ff'), (.64, -9, 6, '#6ae0ff'), (.90, -26, 7, '#8a7cff')], bok=['#7ac8ff', '#d0f0ff', '#a89cff'], screen='#7ac0ff', seed=4),
    fei=dict(top='#081a2a', mid='#12605c', low='#5a4cc0', beams=[(.10, 26, 7, '#3affb8'), (.36, 9, 6, '#7a7cff'), (.64, -9, 6, '#5affd8'), (.90, -26, 7, '#9a6cff')], bok=['#5affc0', '#d8ffe8', '#9a8cff'], screen='#4affc0', seed=6),
    mo=dict(top='#0a0826', mid='#34208a', low='#7a3cd0', beams=[(.10, 26, 7, '#8a5cff'), (.36, 9, 6, '#4a7cff'), (.64, -9, 6, '#c06cff'), (.90, -26, 7, '#5a6cff')], bok=['#a07cff', '#e0d0ff', '#6a8cff'], screen='#9a7cff', seed=8),
    guo=dict(top='#20124a', mid='#8a3a90', low='#ff8a5a', beams=[(.10, 26, 7, '#ffb04a'), (.36, 9, 6, '#ff7ab0'), (.64, -9, 6, '#ffd86a'), (.90, -26, 7, '#9a7cff')], bok=['#ffc04a', '#fff0c0', '#ff8ab0'], screen='#ffb86a', seed=10))
def save(im, name, q=84): Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=q, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB', flush=True)
def card(k):
    c, a = load(k); h, w = a.shape
    if k in SG: st, seed, o = SG[k]; bg, em = field(h, w, seed=seed, **{**DUSK[st], **o}); c = grade(c, 1.12, .25); im = put(bg * .92, c, a, k=.45, shade=.42); im = bloom(im + em * (1 - .85 * a[..., None]), .72, .30, 14); im = vig(im, .45)
    else: bg, em = show(h, w, **ST[k]); c = grade(c ** .92, 1.14, .16); im = put(bg, c, a, k=.55, shade=.30); im = bloom(im + em * (1 - a[..., None]), .78, .28, 14); im = vig(im, .28)
    save(srgb(im), k)
def place(im, k, d, x, y, z, haze=0., hc='#000000', sat=1.12, con=.25, lift=1., shade=.5):
    # one figure into the big picture: x = where its middle goes, y = its top edge, z = scale; haze pushes it back
    c, a = load(k, d); H, W = im.shape[:2]; p = Image.fromarray((np.dstack([c * a[..., None], a]) * 255 + .5).astype(np.uint8), 'RGBA'); w, h = round(p.width * z), round(p.height * z); q = np.asarray(p.resize((w, h), Image.LANCZOS), float) / 255
    F = np.zeros((H, W, 4)); x0, y0 = round(x - w / 2), round(y); X0, X1, Y0, Y1 = max(0, x0), min(W, x0 + w), max(0, y0), min(H, y0 + h); F[Y0:Y1, X0:X1] = q[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
    al = F[..., 3]
    c = F[..., :3] / np.maximum(al, 1e-3)[..., None]; c = grade(c, sat, con); f = lin(c) * lift; f = mix(f, lin(hx(hc)), haze); s = 22 * H / 775; b = np.stack([G(im[..., i], s) for i in range(3)], -1); edge = al * (1 - G(al, 5 * H / 775)); f = f + b * (edge * .9)[..., None]
    return mix(im * (1 - shade * G(al, s))[..., None], f, al)
def home_sanguo(h=800, w=1548, d='/home/user/r3d/w'):
    im, em = field(h, w, seed=33, **{**DUSK['war'], 'sky': [(0, '#12080c'), (.35, '#5a1416'), (.62, '#d8441e'), (1, '#ffb04a')], 'sun': (.5, .30, .30, '#ffb45a'), 'fire': .9, 'smoke': .45}); m = w / 2; u = h / 800
    for k, x, y, z, hz in [('zhouyu', -668, 205, .92, .24), ('zhangfei', -365, 168, .96, .24), ('caocao', 452, 150, .98, .24), ('guanyu', -520, 268, 1.04, .05), ('sunshangxiang', 612, 262, 1.02, .05), ('zhugeliang', -232, 262, 1.06, .0), ('lvbu', 282, 236, 1.12, .0), ('zhaoyun', 0, 206, 1.24, .0)]:
        if os.path.exists(f'{d}/{k}.png'): im = place(im, k, d, m + x * u, y * u, z * u, hz, '#b8542a')
    im = bloom(im + em, .72, .30, 14); im = vig(im, .40); yy = np.mgrid[:h, :w][0] / h; im = im * (1 - .55 * ss(.84, 1., yy))[..., None]; save(srgb(im), 'home-sanguo', 82)
def home_idol(h=800, w=1548, d='/home/user/r3d/w'):
    B = [(.06, 30, 5, '#7a6cff'), (.20, 20, 5, '#ff6ad0'), (.36, 9, 5, '#5ac8ff'), (.5, 0, 6, '#c08cff'), (.64, -9, 5, '#5ac8ff'), (.80, -20, 5, '#ff6ad0'), (.94, -30, 5, '#7a6cff')]
    im, em = show(h, w, '#140c3c', '#5a2aa4', '#e05ab0', B, ['#ff7ac0', '#7ac8ff', '#b08cff', '#ffd86a', '#5affc0'], 12, '#a08cff'); m = w / 2; u = h / 800
    for k, x, y, z, hz in [('tang', 590, 262, 1.0, .05), ('fei', -590, 270, 1.02, .03), ('mo', 0, 176, 1.16, 0), ('xing', -292, 262, 1.10, 0), ('guo', 306, 262, 1.10, 0)]:
        if os.path.exists(f'{d}/{k}.png'): im = place(im, k, d, m + x * u, y * u, z * u, hz, '#6a4ad0', 1.10, .15, 1.05, .35)
    im = bloom(im + em, .78, .28, 14); im = vig(im, .22); yy = np.mgrid[:h, :w][0] / h; im = im * (1 - .30 * ss(.88, 1., yy))[..., None]; save(srgb(im), 'home-idol', 82)
if __name__ == '__main__':
    if sys.argv[1] == 'home': home_sanguo(); home_idol()
    for k in (sys.argv[2:] or [*SG, *ST]) if sys.argv[1] == 'card' else []:
        if os.path.exists(f'{FIN}/{k}.png'): card(k)
