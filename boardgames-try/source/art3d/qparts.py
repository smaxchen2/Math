# Parts that several characters share: hands, legs and boots, armour, hair locks, weapons.
from qkit import *
WHITE = Tone('#ffffff', '#f1f4fc', '#b9c4e0', '#8492b8'); BLUE = Tone('#8cc4ff', '#2f74d0', '#1b468f', '#122e66'); NAVY = Tone('#6d80b8', '#33406c', '#1f2848', '#141a32'); BROWN = Tone('#c98a5a', '#7a4426', '#4c2614', '#2f160c'); SNOW = Tone('#ffffff', '#f7f6fd', '#c9c6e8', '#9a94c8'); INKB = Tone('#5a68b0', '#262b58', '#171a3a', '#0e1026'); WOOD = Tone('#ff9a86', '#b32438', '#74122a', '#4a0c1c'); SOLE = Tone('#6a6a80', '#33334a', '#1e1e30', '#12121e'); IRON = Tone('#8b90ac', '#3d4058', '#25273a', '#161726')
RUBY, SAPP, JADEG, AMBER, AMETH = ('#ff9a8a', '#d92f36', '#7a1020'), ('#bfeaff', '#2f8fe8', '#123f8e'), ('#c8ffe4', '#28b487', '#0d5a48'), ('#fff0a0', '#ff9a2a', '#a04a08'), ('#ecc8ff', '#9a48dc', '#4a1c86')
def pos(o, r, x, y, k=1.): c, s = math.cos(math.radians(r)), math.sin(math.radians(r)); return o[0] + (x * c - y * s) * k, o[1] + (x * s + y * c) * k
def skintone(k='fair'): s = SKIN[k]; return Tone(s[2], s[0], s[1], mix(s[1], '#8a3a3a', .35))
def lines(a, L, w, col, al=1., prof=(.1, 1, .3)): [a.line(p, w, col, al, prof) for p in L]
# ---- hands. rot turns the hand; 'up' of the hand is towards the thumb for a fist, towards the fingertips for an open hand
def fist(a, x, y, rot=0, k=1., skin='fair', flip=False, glove=None):
    t = glove or skintone(skin); a.group(x, y, rot, k, flip); piece(a, [(-30, -20), (-14, -31), (8, -29), (12, 0), (8, 31), (-14, 31), (-30, 21), (-36, 0)], t, d=(-4, -6), h=None)
    for i, yy in enumerate((23, 8, -7, -21)): X = (27, 32, 32, 28)[i]; piece(a, [(-3, yy - 8), (12, yy - 9), (X - 5, yy - 8), (X + 2, yy), (X - 5, yy + 8), (12, yy + 8), (-3, yy + 7), (-7, yy)], t, d=(-3, -4), h=(2, 2), hik=.6, w=3, drop=.18, soft=False)
    piece(a, limb([(-22, -10), (-8, -27), (15, -31)], [16, 17, 14]), t, d=(-2, -4), h=(2, 2), hik=.6, w=3, drop=.2, soft=False); a.end()
def palm(a, x, y, rot=0, k=1., skin='fair', flip=False, up=(1, 1, 1, 1), spread=8, thumb=True, glove=None, ang=None):
    # an open hand, fingers up; up says which of the four fingers are straight (index first), the others are folded
    t = glove or skintone(skin); a.group(x, y, rot, k, flip); base = [(-19, -16), (-6, -22), (8, -21), (20, -14)]; L = (36, 42, 38, 28); A = ang or [(-1.5 + i) * spread for i in range(4)]
    if thumb: piece(a, limb([(-18, 12), (-34, -2), (-40, -18)], [17, 16, 12]), t, d=(-2, -3), h=None, w=3.2, drop=0, soft=False)
    for i in range(4):
        if up[i]: q = math.radians(A[i] - 90); bx, by = base[i]; piece(a, limb([(bx, by + 8), (bx + math.cos(q) * L[i] * .5, by + math.sin(q) * L[i] * .5), (bx + math.cos(q) * L[i], by + math.sin(q) * L[i])], [15, 15, 12]), t, d=(-3, -2), h=None, w=3.2, drop=0, soft=False)
    piece(a, [(-26, -16), (0, -25), (25, -15), (28, 6), (20, 28), (0, 33), (-18, 28), (-28, 8)], t, d=(-4, -6), h=None, w=3.4, drop=0)
    for i in range(4):
        if not up[i]: bx, by = base[i]; piece(a, [(bx - 8, by - 4), (bx, by - 8), (bx + 8, by - 3), (bx + 7, by + 17), (bx, by + 21), (bx - 7, by + 16)], t, d=(-2, -4), h=None, w=3, drop=.15, soft=False)
    if not thumb: piece(a, limb([(-22, 16), (-6, 4), (12, 2)], [16, 16, 13]), t, d=(-2, -4), h=None, w=3, drop=.2, soft=False)
    a.end()
# ---- legs
def leg(a, H, K, A, t, w=(78, 74, 58), folds=True, pat=None):
    # trousers from the hip over the knee into the boot
    P = [H, K, (K[0] + (A[0] - K[0]) * .45, K[1] + (A[1] - K[1]) * .45)]; m = lambda q, s: (H[0] + (K[0] - H[0]) * q + s, H[1] + (K[1] - H[1]) * q); piece(a, limb(P, w), t, d=(-9, -7), pat=pat, inside=lambda a: (fold(a, [m(.55, -20), (K[0] - 4, K[1] - 6), (K[0] + 22, K[1] + 4)], 9, t.sh), fold(a, [(K[0] - 26, K[1] + 14), (K[0], K[1] + 20), (K[0] + 22, K[1] + 14)], 8, t.sh)) if folds else None)
def boot(a, K, A, sg, t, sole=SOLE, w=(62, 50), cuff=None, toe=1., greave=None, rim=GOLD, gemc=None, up=.72, k=1., lace=None, pat=None, heel=0, point=0):
    # the shin from the knee K to the ankle A, and a foot whose toe points to sg; up: how far up the shin the boot goes
    dx, dy = A[0] - K[0], A[1] - K[1]; L = math.hypot(dx, dy); a.group(*A, math.degrees(math.atan2(dy, dx)) - 90, k); top = -L * up; w0, w1 = w[0] / 2, w[1] / 2; s = sg; F = lambda P: [(p[0] * s, *p[1:]) for p in P]; R = 52 * toe
    piece(a, F([(-w0, top, 1), (w0, top, 1), (w1, -6), (w1 + 12, 8), (R - 4, 15 - point * .5), (R + 12, 26 - point), (R + 8, 40 - point * .6), (R - 8, 45, 1), (-w1 + 2, 45, 1), (-w1 - 5, 16), (-w1, -10)]), t, d=(-7, -7), pat=pat, inside=lambda a: (fold(a, F([(-w1, 6), (0, 12), (w1 + 6, 4)]), 8, t.sh), fold(a, F([(-w1, -6), (2, 0), (w1, -8)]), 5, t.sh, .7)))
    piece(a, F([(-w1 - 4, 37, 1), (0, 38), (R * .6, 37), (R + 9, 33 - point * .6), (R + 8, 46 - point * .4), (R - 12, 52), (-w1 - 4, 52, 1)]), sole, d=(0, -5), h=None, w=3.2, soft=False)
    if heel: piece(a, F([(-w1 - 3, 46, 1), (-w1 + 20, 46, 1), (-w1 + 15, 46 + heel, 1), (-w1 + 1, 46 + heel, 1)]), sole, d=(-4, 0), h=None, w=3.2, soft=False)
    if lace: [a.line([(-9, y), (9, y + 9)], 3.2, lace, prof=(1, 1)) for y in np.arange(top + 26, -16, 15)]; [a.line([(9, y), (-9, y + 9)], 3.2, lace, prof=(1, 1)) for y in np.arange(top + 26, -16, 15)]
    if greave: g0 = w0 + 3; G = [(-g0, top - 2), (0, top - 16), (g0, top - 2), (w1 + 5, -34), (w1 + 3, -8), (0, 3), (-w1 - 3, -8), (-w1 - 5, -34)]; piece(a, G, greave, d=(-8, -4), pat=None, inside=lambda a: (a.line([(0, top), (0, 0)], 3, greave.sh, prof=(1, 1)), scroll(a, -11, top * .45, 8, 90, False, rim.base, 3), scroll(a, 11, top * .45, 8, -90, True, rim.base, 3))); trim(a, curve([(-w1 - 2, -10), (0, 0), (w1 + 2, -10)], False), 8, rim); piece(a, [(-g0 + 2, top - 14), (0, top - 32), (g0 - 2, top - 14), (g0 - 6, top + 10), (0, top + 20), (-g0 + 6, top + 10)], rim, d=(-5, -6), h=(3, 4)); gem(a, 0, top - 6, 8, 8, gemc or RUBY, greave, 3)
    if cuff: q = w0 + 6; piece(a, [(-q, top - 11), (0, top - 6), (q, top - 11), (q - 1, top + 13), (0, top + 19), (-q + 1, top + 13)], cuff, d=(0, -8), h=(0, 3))
    a.end()
# ---- arms
def sleeve(a, P, ws, t, pat=None, inside=None, folds=((.40, .58), (.52, .66))):
    X = resample(curve(P, False), 60); T = np.gradient(X, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], 1); w = np.interp(np.linspace(0, 1, 60), np.linspace(0, 1, len(ws)), ws) / 2; at = lambda q, s: tuple(X[int(q * 59)] + N[int(q * 59)] * w[int(q * 59)] * s); piece(a, limb(P, ws), t, d=(-8, -8), pat=pat, inside=lambda a: ([fold(a, [at(p, -.95), at((p + q) / 2, -.1), at(q, .75)], 8, t.sh) for p, q in folds], inside(a) if inside else None))
def bracer(a, E, W, w, t, rim=GOLD, deco=True):
    # armour on the forearm between elbow and wrist
    P = [E, ((E[0] + W[0]) / 2, (E[1] + W[1]) / 2), W]; piece(a, limb(P, w), t, d=(-6, -6), h=(3, 4), inside=None); [trim(a, across(P, w, q, .16), 8.5, rim) for q in (.06, .92)]
    if deco: m = P[1]; r = math.degrees(math.atan2(W[1] - E[1], W[0] - E[0])); scroll(a, m[0], m[1], 10, r, False, rim.base, 3.6)
def robe_sleeve(a, S_, E, W, drop, t, lining, w0=60, band=None, pat=None, open_=26, line=GOLD):
    # a wide hanging sleeve: from the shoulder over the elbow to the wrist; drop is where its lower corner hangs, from the wrist
    S_, E, W, D = (np.array(q, float) for q in (S_, E, W, drop)); u = (W - E) / np.linalg.norm(W - E); n = np.array([-u[1], u[0]]); n = n if n[1] < 0 else -n; top = W + n * open_ * .8; low = W + D; side = 1 if W[0] > S_[0] else -1
    P = [tuple(S_ + [-side * w0 * .35, -w0 * .30]), tuple(S_ + [side * w0 * .30, -w0 * .40]), tuple(E + n * w0 * .45), (*top, 1), (*low, 1), tuple((low + E) / 2 + D * .18 - u * 18), tuple(S_ + [side * w0 * .05, w0 * .75])]
    m = (top + low) / 2 + u * open_ * .55; piece(a, P, t, d=(-9, -9), pat=pat, inside=lambda a: ([fold(a, [tuple(E + n * 12), tuple(E * .5 + low * .5 + n * 6), tuple(low - u * q)], 11, t.sh) for q in (26, 58)], a.stroke(topath(curve([tuple(top), tuple(low)], False), False), band.base, 36) if band else None, a.stroke(topath(curve([tuple(top - u * 19), tuple(low - u * 19)], False), False), line.base, 4) if band else None))
    piece(a, [(*top, 1), tuple(m), (*low, 1), tuple((top + low) / 2 - u * open_ * .15)], lining, d=(-6, 0), h=None)
# ---- armour
def scalecoat(a, P, t, rim=GOLD, s=20, edge=None):
    piece(a, P, t, d=(-9, -8), pat=('scale', t.deep, .8, s)); edge and trim(a, curve(edge, False), 9, rim)
def lamella(a, x, y, rot, rows, w, t1, t2, rim=GOLD, flip=False, h=25, grow=6):
    a.group(x, y, rot, 1, flip)
    for k in range(rows)[::-1]:
        W, y0 = w + grow * k, h * k; t = t2 if k % 2 else t1; piece(a, [(-W, y0 - 5), (0, y0 - 11), (W, y0 - 5), (W + 3, y0 + h + 4), (0, y0 + h + 13), (-W - 3, y0 + h + 4)], t, d=(-5, -6), h=(2, 4), w=3.2, inside=lambda a: ([a.line([(q * W, y0 - 6), (q * (W + 3), y0 + h + 10)], 2.4, t.deep, prof=(1, 1)) for q in np.linspace(-.66, .66, 5)], [a.fill(oval((q + .16) * W, y0 + 4, 2.4), rim.base) for q in np.linspace(-.66, .34, 4)])); trim(a, curve([(-W - 2, y0 + h + 2), (0, y0 + h + 11), (W + 2, y0 + h + 2)], False), 6.5, rim, lw=2)
    a.end()
def pauldron(a, x, y, rot, flip, t1, t2, k=1., rim=GOLD, n=3, gemc=RUBY, spike=0):
    a.group(x, y, rot, k, flip)
    for i in range(n)[::-1]:
        yy, W = 21 * i, 45 + 5 * i; t = t1 if i == 0 else t2
        if spike and i == 0: [piece(a, [(q - 9, -20, 1), (q + 9, -22, 1), (q * 1.35, -22 - spike, 1)], rim, d=(-4, 0), h=(2, 2), w=3) for q in (-24, 4, 28)]
        piece(a, [(-W, yy + 20), (-W + 8, yy - 14), (0, yy - 32), (W - 8, yy - 14), (W, yy + 20), (0, yy + 34)], t, d=(-8, -7), h=(3, 4), w=3.4, inside=(lambda a: (scroll(a, -17, -4, 10, 10, False, rim.base, 3.6), scroll(a, 17, -4, 10, -10, True, rim.base, 3.6))) if i == 0 else None); trim(a, curve([(-W, yy + 17), (0, yy + 31), (W, yy + 17)], False), 8, rim, lw=2.2)
        for q in (-.55, 0, .55) if i else (): a.fill(oval(q * W, yy + 13 + 9 * (1 - abs(q)), 3.4), rim.lt); a.stroke(oval(q * W, yy + 13 + 9 * (1 - abs(q)), 3.4), INK, 1.6)
    gem(a, 0, -18, 7, 7, gemc); a.end()
def belt(a, x, y, w, t, rot=0, buckle=GOLD, gemc=RUBY, h=28, plates=None):
    a.group(x, y, rot); q = w / 2; piece(a, [(-q, -h / 2), (0, -h / 2 + 9), (q, -h / 2), (q + 3, h / 2), (0, h / 2 + 11), (-q - 3, h / 2)], t, d=(0, -9), h=(0, 4), inside=lambda a: a.line([(-q, 1), (0, 11), (q, 1)], 3, buckle.base, prof=(1, 1)))
    if plates: [piece(a, [(z - 11, -h / 2 + 7, 1), (z + 11, -h / 2 + 7, 1), (z + 11, h / 2 + 5, 1), (z - 11, h / 2 + 5, 1)], buckle, d=(-3, -4), h=(2, 2), w=2.8) for z in (-q * .62, q * .62)]
    piece(a, [(-26, -h / 2 - 1), (26, -h / 2 - 1), (35, 8), (25, h / 2 + 13), (0, h / 2 + 19), (-25, h / 2 + 13), (-35, 8)], buckle, d=(-5, -6), h=(3, 4), inside=lambda a: (scroll(a, -20, 8, 7, 0, False, buckle.deep, 3), scroll(a, 20, 8, 7, 0, True, buckle.deep, 3))); gem(a, 0, 9, 10, 10, gemc, STEEL, 4); a.end()
def hemmed(a, P, hem, t, band, off, folds=(), bw=44, line=GOLD, pat=None, d=(-10, -9)):
    # a flap of cloth with a coloured band and a metal line along its hem
    piece(a, P, t, d=d, pat=pat, inside=lambda a: ([fold(a, f, 15, t.sh) for f in folds], a.stroke(topath(curve(hem, False), False), band.base, bw), a.stroke(topath(curve(hem, False), False), band.sh, bw * .3), a.stroke(topath(curve([(x + off[0], y + off[1]) for x, y in hem], False), False), line.sh, 8), a.stroke(topath(curve([(x + off[0], y + off[1]) for x, y in hem], False), False), line.base, 5)))
def cape(a, P, t, lining=None, folds=(), edge=None, rim=GOLD, pat=None):
    piece(a, P, t, d=(-10, -15), h=(4, 7), ang=140, drop=0, pat=pat, inside=lambda a: [fold(a, p, w, {0: t.sh, 1: t.deep, 2: t.lt}[c], .9 if c < 2 else .7) for p, w, c in folds])
    for q in (edge or ()): trim(a, curve(q, False), 8, rim)
# ---- weapons
def pole(a, p0, p1, w, t, rings=(), rim=GOLD, butt=True):
    p0, p1 = np.array(p0, float), np.array(p1, float); u = p1 - p0; ang = math.degrees(math.atan2(u[1], u[0])); piece(a, tube([p0, p1], w), t, d=(-2, -4), h=(1, 3), w=3.4, soft=False)
    for q in rings: a.group(*(p0 + u * q), ang); piece(a, [(-10, -w * .72, 1), (10, -w * .72, 1), (10, w * .72, 1), (-10, w * .72, 1)], rim, d=(0, -5), h=(0, 3), w=2.8, soft=False); a.end()
    if butt: a.group(*p0, ang); piece(a, [(14, -10, 1), (2, -12), (-16, 0, 1), (2, 12), (14, 10, 1)], rim, d=(0, -6), h=(0, 3), w=3, soft=False); a.end()
    return ang, (lambda q: p0 + u * q)
def tassel(a, t=Tone('#ff9a7a', '#e2343a', '#a01c34', '#6a1028'), k=1.):
    # horse hair that streams back from (0, 0) towards -x
    a.group(0, 0, 0, k); piece(a, [(-20, -11), (-40, -38), (-84, -54), (-128, -52), (-172, -66, 1), (-150, -44), (-184, -38, 1), (-148, -28), (-196, -8, 1), (-150, -10), (-190, 22, 1), (-142, 12), (-168, 48, 1), (-124, 30), (-140, 62, 1), (-92, 44), (-46, 30), (-18, 11)], t, d=(8, -9), h=(-3, 5), ang=0, inside=lambda a: (lines(a, ([(-24, -8), (-66, -32), (-150, -46)], [(-24, -3), (-80, -16), (-170, -22)], [(-24, 2), (-80, 0), (-172, 12)], [(-24, 6), (-70, 16), (-146, 38)]), 3.4, t.sh), lines(a, ([(-34, -20), (-80, -40), (-130, -44)], [(-34, -4), (-90, -8), (-150, -4)]), 3, t.lt, .9))); a.end()
# ---- hair
def hairlight(a, L, t, w=19, mid=None, hot=None): lit(a, L, [(mid or mix(t.base, t.lt, .40), 1, .95), (hot or t.lt, .32, .95)], w)
def hair(a, P, t, light=(), dark=(), d=(-8, -10), h=(3, 5), w=18, drop=.30, ang=90, hik=.6, deep=None): return piece(a, P, t, d=d, h=h, hik=hik, ang=ang, drop=drop, inside=lambda a: (hairlight(a, light, t, w), lines(a, dark, 3, deep or t.deep, prof=(.1, 1, .5))))
def wisps(a, L, t, w=11): [piece(a, tube(p, [w, w * .8, .6]), t, d=(-2, -3), h=None, w=3, drop=.2, soft=False) for p in L]
def mic(a, x, y, rot, t=SNOW, head=INKB, k=1.):
    a.group(x, y, rot, k); piece(a, [(-10, -30, 1), (10, -30, 1), (8, 66), (-8, 66)], t, d=(-5, 0), h=(2, 0), soft=False); piece(a, [(-13, -34), (13, -34), (12, -20), (-12, -20)], GOLD, d=(-4, -4), h=(2, 2), w=3, soft=False); piece(a, oval(0, -54, 23, 24), head, d=(-7, -7), h=(4, 5), inside=lambda a: ([a.line([(-24, q), (24, q - 8)], 1.8, head.lt, .8, (1, 1)) for q in range(-78, -26, 9)], [a.line([(q, -80), (q + 5, -26)], 1.8, head.lt, .8, (1, 1)) for q in range(-24, 24, 9)])); a.end()
def curls(a, C, t, drop=.3, swirl=True):
    # a mass of round curls: C is a list of (x, y, r)
    p = skia.Path()
    for x, y, r in C: p = op(p, topath(oval(x, y, r)), 'add')
    piece(a, p, t, d=(-9, -10), h=(4, 5), drop=drop, inside=lambda a: [(a.stroke(topath(np.stack([x + (r * .62 - q * r * .10) * np.cos(q + i), y + (r * .62 - q * r * .10) * np.sin(q + i)], 1), False), t.deep, 3, .8), a.stroke(topath(np.stack([x + r * .74 * np.cos(z), y + r * .74 * np.sin(z)], 1), False), t.lt, 4.5, .85)) for i, (x, y, r) in enumerate(C) for q in [np.linspace(0, 4.6, 30)] for z in [np.linspace(3.5, 4.6, 12)]] if swirl else None)
def lips(a, x, y, w=1.): a.fill([(x - 15 * w, y, 1), (x - 5 * w, y - 6), (x, y - 3), (x + 6 * w, y - 6), (x + 16 * w, y - 2, 1), (x + 1, y + 8)], '#e0607a'); a.line([(x - 16 * w, y - 1), (x, y + 1), (x + 18 * w, y - 4)], 3.2, INK, prof=(.3, 1, .3)); a.fill(oval(x + 2, y + 4, 5, 1.8), '#ffc0cc', .9)
