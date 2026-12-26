# A small kit for flat cartoon ("Q-ban") pictures: clean colour areas, one shadow tone, clear outlines. Picture pixels are 800 x 920, drawn S times larger.
import skia, numpy as np, math, sys, os
from PIL import Image
S = 3
INK = '#2c1a24'
def rgb(h, a=1.):
    h = [int(h[i:i + 2], 16) for i in (1, 3, 5)] if isinstance(h, str) else h; return skia.Color(int(h[0]), int(h[1]), int(h[2]), int(round(a * 255)))
def hx(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) if isinstance(h, str) else np.array(h, float)
def mix(a, b, t): return hx(a) + (hx(b) - hx(a)) * t
def spline(P, n=14):
    # through the points, centripetal
    P = [np.array(p[:2], float) for p in P]
    if len(P) == 2: return np.linspace(P[0], P[1], 3)
    Q = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]; out = []
    for i in range(len(Q) - 3):
        p0, p1, p2, p3 = Q[i:i + 4]; d = lambda a, b: max(np.linalg.norm(a - b), 1e-6) ** .5; t0 = 0; t1 = t0 + d(p0, p1); t2 = t1 + d(p1, p2); t3 = t2 + d(p2, p3); t = np.linspace(t1, t2, n, endpoint=False)[:, None]
        A1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1; A2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2; A3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3; B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2; B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; out.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    return np.vstack(out + [P[-1]])
def curve(pts, closed=True):
    # points (x, y) are smooth, (x, y, 1) are corners
    pts = [tuple(p) for p in pts]; n = len(pts); cs = [i for i, p in enumerate(pts) if len(p) > 2 and p[2]]
    if not closed:
        ks = sorted({0, n - 1, *cs}); return np.vstack([spline(pts[i:j + 1])[(1 if k else 0):] for k, (i, j) in enumerate(zip(ks, ks[1:]))])
    if not cs: Q = pts[-2:] + pts + pts[:2]; X = spline(Q); m = 14; return X[2 * m:(2 + n) * m]
    pts = pts[cs[0]:] + pts[:cs[0]] + [pts[cs[0]]]; ks = [i for i, p in enumerate(pts) if len(p) > 2 and p[2]]; return np.vstack([spline(pts[i:j + 1])[(1 if k else 0):] for k, (i, j) in enumerate(zip(ks, ks[1:]))])
def topath(P, closed=True):
    if isinstance(P, skia.Path): return P
    p = skia.Path(); p.addPoly([skia.Point(float(x) * S, float(y) * S) for x, y in np.asarray(P)[:, :2]], closed); return p
def shp(pts): return pts if isinstance(pts, skia.Path) else topath(curve(pts) if not isinstance(pts, np.ndarray) else pts)
def oval(x, y, rx, ry=None, rot=0): ry = ry or rx; t = np.linspace(0, 2 * np.pi, 72, endpoint=False); r = math.radians(rot); X, Y = rx * np.cos(t), ry * np.sin(t); return np.stack([x + X * math.cos(r) - Y * math.sin(r), y + X * math.sin(r) + Y * math.cos(r)], 1)
def star(x, y, r, k=.48, rot=0, n=5): t = np.radians(rot - 90 + np.arange(2 * n) * 180 / n); q = np.where(np.arange(2 * n) % 2, r * k, r); return np.stack([x + q * np.cos(t), y + q * np.sin(t)], 1)
def op(a, b, how='minus'): return skia.Op(a, b, dict(minus=skia.PathOp.kDifference_PathOp, both=skia.PathOp.kIntersect_PathOp, add=skia.PathOp.kUnion_PathOp)[how]) or skia.Path()
def moved(p, dx, dy): q = skia.Path(p); q.offset(dx * S, dy * S); return q
def lin_(p0, p1, cols, pos=None): return skia.GradientShader.MakeLinear([skia.Point(p0[0] * S, p0[1] * S), skia.Point(p1[0] * S, p1[1] * S)], [rgb(*c) if isinstance(c, tuple) else rgb(c) for c in cols], pos)
def resample(P, n): P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, d[-1], n); return np.stack([np.interp(t, d, P[:, i]) for i in (0, 1)], 1)
def tube(pts, w, n=60, raw=False):
    # a band along a line: w is a number or a list of widths along it
    P = resample(np.array(pts, float) if raw else curve(pts, False), n); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; N = np.stack([-T[:, 1], T[:, 0]], 1); w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(w)), w) if hasattr(w, '__len__') else np.full(n, w); return np.vstack([P + N * w[:, None] / 2, (P - N * w[:, None] / 2)[::-1]])
class Q:
    LW = 3.8
    def __init__(a, w=800, h=920): a.w, a.h = w, h; a.s = skia.Surface(int(w * S), int(h * S)); a.c = a.s.getCanvas(); a.c.clear(0)
    def group(a, x=0, y=0, rot=0, k=1, flip=False): a.c.save(); a.c.translate(x * S, y * S); a.c.rotate(rot); a.c.scale(-k if flip else k, k)
    def end(a): a.c.restore()
    def fill(a, p, col='#000000', al=1., blur=0., mode=None, shader=None):
        q = skia.Paint(AntiAlias=True, Color=rgb(col, al)); shader and q.setShader(shader); blur and q.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur * S)); mode and q.setBlendMode(mode); a.c.drawPath(shp(p), q)
    def stroke(a, p, col=INK, w=None, al=1.): a.c.drawPath(shp(p), skia.Paint(AntiAlias=True, Color=rgb(col, al), Style=skia.Paint.kStroke_Style, StrokeWidth=(w or a.LW) * S, StrokeJoin=skia.Paint.kRound_Join, StrokeCap=skia.Paint.kRound_Cap))
    def line(a, pts, w=None, col=INK, al=1., prof=(.25, 1, .25), raw=False, blur=0.): w = w or a.LW * .8; a.fill(tube(pts, [w * x for x in prof], raw=raw), col, al, blur)
    def part(a, p, col, sh=None, hi=None, d=(-9, -8), h=(5, 6), ink=INK, w=None, inside=None, shader=None, shk=1., hik=1.):
        # one piece of the figure: colour, a shadow along the side away from the light, a light edge, whatever goes inside it, then its outline
        p = shp(p); a.fill(p, col, shader=shader)
        if sh: a.fill(op(p, moved(p, *d)), sh, shk)
        if hi: a.fill(op(p, moved(p, *h)), hi, hik)
        if inside: a.c.save(); a.c.clipPath(p, skia.ClipOp.kIntersect, True); inside(a); a.c.restore()
        if w != 0: a.stroke(p, ink, w)
        return p
    def arr(a): return np.array(a.s.makeImageSnapshot().toarray(), float)[..., [2, 1, 0, 3]] / 255
    def image(a, w=None, h=None): x = a.arr(); x = Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'); return x.resize((w or a.w, h or a.h), Image.LANCZOS)
MUL, SCR = skia.BlendMode.kMultiply, skia.BlendMode.kScreen
def bounds(p): b = p.getBounds(); return b.left() / S, b.top() / S, b.right() / S, b.bottom() / S
def grad(p, cols, ang=90, pos=None):
    # a gradient across the whole shape; ang 90 = from top to bottom
    x0, y0, x1, y1 = bounds(shp(p)); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; u = np.array([math.cos(math.radians(ang)), math.sin(math.radians(ang))]); r = (abs(u[0]) * (x1 - x0) + abs(u[1]) * (y1 - y0)) / 2; return lin_((cx - u[0] * r, cy - u[1] * r), (cx + u[0] * r, cy + u[1] * r), cols, pos)
class Tone:
    # one material: light, base, shadow, deep shadow
    def __init__(t, lt, base, sh, deep): t.lt, t.base, t.sh, t.deep = lt, base, sh, deep
GOLD = Tone('#fff3b0', '#f5c542', '#c98420', '#8a4f14'); STEEL = Tone('#ffffff', '#d3deee', '#93a6c6', '#5c6c92'); RED = Tone('#ff8a6e', '#d92f36', '#9c1a30', '#661028'); BLACK = Tone('#6474ac', '#2b2c44', '#181828', '#0e0e1a')
ATOP = skia.BlendMode.kSrcATop
def piece(a, p, t, d=(-8, -9), h=(4, 5), ang=80, w=None, inside=None, deep=0, ink=INK, hik=.9, drop=.30, soft=True, pat=None):
    # a part in one material: shadow on what is behind it, soft gradient, shadow side in two steps, light edge, pattern, inner drawing, outline
    p = shp(p); lw = w if w is not None else a.LW
    if drop: a.fill(moved(p, -3, 9), '#1c0f2c', drop, 6, ATOP)
    if lw: a.stroke(moved(p, -1.1, 1.3), ink, lw)
    a.fill(p, t.base, shader=grad(p, [mix(t.base, t.lt, .30), t.base, mix(t.base, t.sh, .50)], ang, [0, .42, 1])); a.c.save(); a.c.clipPath(p, skia.ClipOp.kIntersect, True)
    if pat: pattern(a, p, *pat)
    if soft: a.fill(op(p, moved(p, d[0] * 2.1, d[1] * 2.1)), t.sh, .42, 5)
    a.fill(op(p, moved(p, *d)), t.sh, .85); a.fill(op(p, moved(p, d[0] * .42, d[1] * .42)), t.deep, .45)
    if h: a.fill(op(p, moved(p, *h)), t.lt, hik)
    if inside: inside(a)
    a.c.restore()
    if lw: a.stroke(p, ink, lw)
    return p
def pattern(a, p, kind, col, al=.5, s=22, rot=0):
    # a small repeating figure woven or hammered into a piece
    x0, y0, x1, y1 = bounds(p); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; r = math.hypot(x1 - x0, y1 - y0) / 2 + s; a.group(cx, cy, rot); n = int(r / s) + 1
    for j in range(-n, n + 1):
        for i in range(-n, n + 1):
            x, y = (i + (.5 if j % 2 else 0)) * s, j * s * (.62 if kind == 'scale' else .86)
            if kind == 'scale': a.stroke(topath(curve([(x - s * .5, y - s * .15), (x - s * .3, y + s * .36), (x, y + s * .5), (x + s * .3, y + s * .36), (x + s * .5, y - s * .15)], False), False), col, 2., al)
            elif kind == 'flower': [a.fill(oval(x + s * .17 * math.cos(q), y + s * .17 * math.sin(q), s * .14, s * .09, math.degrees(q)), col, al) for q in np.radians([45, 135, 225, 315])]; a.fill(oval(x, y, s * .06), col, al)
            elif kind == 'cloud': a.line([(x - s * .34, y + s * .12), (x - s * .10, y + s * .14), (x + s * .02, y - s * .08), (x - s * .14, y - s * .14), (x - s * .16, y + .02 * s)], 2.2, col, al, (.4, 1, .6)); a.line([(x - s * .02, y + s * .13), (x + s * .20, y + s * .12), (x + s * .26, y - s * .02), (x + s * .14, y - s * .05)], 2.2, col, al, (.6, 1, .4))
            elif kind == 'key': q = s * .30; a.stroke(topath(np.array([(x - q, y + q), (x - q, y - q), (x + q, y - q), (x + q, y + q * .5), (x - q * .2, y + q * .5), (x - q * .2, y - q * .15), (x + q * .35, y - q * .15)]), False), col, 2., al)
            elif kind == 'star': a.fill(star(x, y, s * .22, .42, 0, 4), col, al)
            elif kind == 'spot': a.stroke(oval(x + 3 * math.sin(i * 7 + j), y + 3 * math.cos(j * 5 + i), s * .20, s * .15, i * 40), col, 3.4, al)
            elif kind == 'dot': a.fill(oval(x, y, s * .13), col, al)
            elif kind == 'heart': a.fill(heart(x, y, s * .20), col, al)
            elif kind == 'stripe': a.fill(np.array([(x - s * .25, -r), (x + s * .25, -r), (x + s * .25, r), (x - s * .25, r)]), col, al) if j == 0 else None
            elif kind == 'plaid': (a.fill(np.array([(x - s * .22, -r), (x + s * .22, -r), (x + s * .22, r), (x - s * .22, r)]), col, al), a.fill(np.array([(-r, x - s * .22), (-r, x + s * .22), (r, x + s * .22), (r, x - s * .22)]), col, al)) if j == 0 else None
    a.end()
def heart(x, y, r, rot=0): t = np.linspace(0, 2 * np.pi, 60, endpoint=False); X, Y = 16 * np.sin(t) ** 3 / 16, -(13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 16; q = math.radians(rot); return np.stack([x + r * (X * math.cos(q) - Y * math.sin(q)), y + r * (X * math.sin(q) + Y * math.cos(q))], 1)
def limb(pts, ws, n=60):
    # an arm or a leg: a band along the joints with round ends
    P = resample(curve(pts, False), n); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; N = np.stack([-T[:, 1], T[:, 0]], 1); w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(ws)), ws) / 2; c = lambda p, t, r, s: [p + r * (math.cos(q) * s * np.array([-t[1], t[0]]) + math.sin(q) * s * t) for q in np.linspace(0, math.pi, 12)[1:-1]]
    return np.vstack([P + N * w[:, None], c(P[-1], T[-1], w[-1], 1), (P - N * w[:, None])[::-1], c(P[0], T[0], w[0], -1)])
def across(pts, ws, t, bow=.12, n=60):
    # the line across a limb at t (0 to 1), a little curved like a cuff
    P = resample(curve(pts, False), n); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; i = int(round(t * (n - 1))); w = np.interp(t, np.linspace(0, 1, len(ws)), ws) / 2; N = np.array([-T[i][1], T[i][0]]); return curve([tuple(P[i] + N * w), tuple(P[i] + T[i] * w * 2 * bow), tuple(P[i] - N * w)], False)
def trim(a, pts, w=9, t=GOLD, ink=INK, lw=2.4):
    # a metal or braid edge that follows a line
    q = topath(tube(pts, w)); a.fill(q, t.base); a.fill(topath(tube([(x, y + w * .22) for x, y, *_ in pts], w * .5)), t.sh, .8); a.line([(x, y - w * .22) for x, y, *_ in pts], w * .26, t.lt, prof=(1, 1)); a.stroke(q, ink, lw)
def fold(a, pts, w, col, al=.9): a.fill(tube(pts, [.5, w, w * .7, .5]), col, al)
def scroll(a, x, y, r, rot=0, flip=False, col=GOLD.base, w=4.6, tail=1.6, ink=None):
    # a cloud scroll: a small spiral with a tail
    t = np.linspace(0, 1, 40); th = -.4 + t * 5.0; q = r * (1 - .80 * t); P = np.stack([q * np.cos(th), q * np.sin(th)], 1); T_ = np.array([[-r * tail, r * .55], [-r * tail * .55, r * .20], [-r * .0, -r * .10]]); 
    P = np.vstack([[[r * tail, r * .75], [r * 1.25, r * .15]], P]); P = curve([tuple(p) for p in P], False); a.group(x, y, rot, 1, flip)
    if ink: a.fill(tube(P, [w * .6 + 3, w + 3, w + 3, w * .7 + 3], raw=True), ink)
    a.fill(tube(P, [w * .4, w, w, w * .7], raw=True), col); a.end()
def gem(a, x, y, rx, ry=None, col=('#bfeaff', '#2f8fe8', '#123f8e'), rim=GOLD, w=5):
    ry = ry or rx; piece(a, oval(x, y, rx + w, ry + w), rim, d=(-3, -3), h=(2, 2), w=2.8); a.fill(oval(x, y, rx, ry), col[1], shader=lin_((x, y - ry), (x, y + ry), [col[2], col[1], col[0]])); a.stroke(oval(x, y, rx, ry), INK, 2.2); a.fill(oval(x - rx * .3, y - ry * .4, rx * .32, ry * .24), '#ffffff')
def lit(a, P, cols, w=26, n=1): [a.line(p, w * k, c, al, prof=(.05, 1, .8, .05)) for p in P for c, k, al in cols]
# ---- the head, in its own space: (0, 0) is the middle of the face, eyes at y = 30, chin at y = 152; the face is about 236 wide
SKIN = dict(fair=('#ffe4cf', '#eeb096', '#fff4ea'), warm=('#fcd6b4', '#dd9a76', '#ffeeda'), tan=('#eeb88c', '#c4794f', '#ffd8b0'))
def facepath(o=None, side=0):
    # a round face: full cheeks, a short round chin. tn: how far the head turns to the right of the picture (0 to 1); w widens the cheeks, chin lengthens the chin
    o = o or {}; k, c, tn = o.get('fat', 1.), o.get('chin', 0), o.get('turn', .6); R = [(84, -132), (113, -66), (118, -6), (118 * k, 44), (108 * k, 88), (82 * k, 122 + c * .5), (46 * k, 142 + c)]; L = [(90, -130), (121, -62), (127, 2), (127 * k, 50), (117 * k, 94), (90 * k, 126 + c * .5), (50 * k, 144 + c)]
    return [(0, -152)] + R + [(6 * tn, 149 + c)] + [(-x, y) for x, y in L[::-1]]
def eyeplace(o, sg): tn = o.get('turn', .6); far = sg * tn > 0; return sg * o.get('x', 60) + 13 * tn, o.get('y', 34), o.get('w', 74) * (1 - .14 * tn if far else 1), o.get('h', 60)
def eye(a, sg, o):
    x, y, w, h = eyeplace(o, sg); X = lambda P: [(x + sg * p[0] * w / 2, y + p[1] * h / 2, *p[2:]) for p in P]; man = o.get('kind', 'man') == 'man'; c0, c1, c2 = o['iris']; ink = o.get('ink', INK)
    if o.get('shut') == 'both': a.fill(tube(X([(-1.0, .34), (-.55, -.18), (0, -.34), (.55, -.18), (1.05, .30)]), [2, 9, 11, 10, 2.5]), ink); [a.line(X(q), 5, ink, prof=(1, .1)) for q in ([(.74, -.04), (1.22, -.16)], [(.48, -.26), (.92, -.56)])]; return
    if o.get('shut') == sg: a.fill(tube(X([(-1.05, -.05), (-.5, .34), (.1, .42), (.65, .18), (1.12, -.36)]), [3, 9, 11, 10, 2]), ink); [a.line(X(q), 5.5, ink, prof=(1, .1)) for q in ([(.72, .18), (1.18, .10)], [(.42, .36), (.80, .56)])]; return
    top = o.get('top') or ([(-1, .34), (-.62, -.22), (.02, -.62), (.62, -.78), (1.02, -.52)] if man else [(-1, .20), (-.70, -.56), (-.06, -.96), (.62, -.82), (1.02, -.18)]); bot = o.get('bot') or ([(1.02, -.52), (.92, .30), (.40, .80), (-.30, .84), (-1, .34)] if man else [(1.02, -.18), (.88, .56), (.26, .96), (-.48, .84), (-1, .20)])
    T, B = X(top), X(bot); E = shp([(*T[0][:2], 1)] + T[1:-1] + [(*T[-1][:2], 1)] + B[1:-1]); a.fill(E, '#fffefc'); a.c.save(); a.c.clipPath(E, skia.ClipOp.kIntersect, True); lk = o.get('look', (4, 0)); ix, iy = x + lk[0], y + lk[1] + h * o.get('dy', .02); rx, ry = w * o.get('rx', .34), h * o.get('ry', .50)
    I = topath(oval(ix, iy, rx, ry)); a.fill(I, c1, shader=lin_((ix, iy - ry), (ix, iy + ry), [c0, mix(c0, c1, .5), c1, c2], [0, .35, .66, 1])); a.fill(op(I, topath(oval(ix, iy - ry * .26, rx * 1.02, ry * 1.0))), c2, .85); a.fill(oval(ix, iy + ry * .02, rx * .46, ry * .46), '#120a14'); a.stroke(I, c0, 3.4); a.fill(shp(T + [(p[0], p[1] + h * .17) for p in T[::-1]]), '#4a3350', .36)
    if o.get('spark'): a.fill(star(ix + rx * .05, iy + ry * .58, rx * .30, .42), '#ffffff', .8)
    a.fill(oval(ix - rx * .36, iy - ry * .34, rx * .32, ry * .27, -18), '#ffffff'); a.fill(oval(ix + rx * .40, iy + ry * .40, rx * .15, ry * .12), '#ffffff', .95); a.c.restore()
    fl = o.get('flick', (.20, -.10) if man else (.30, -.16)); lw = o.get('lash', 10.5); L = T + [(T[-1][0] + sg * fl[0] * w / 2, T[-1][1] + fl[1] * h / 2)]; a.fill(tube(L, [lw * .35, lw * .8, lw, lw * 1.12, lw * .1]), ink); a.line([T[-1][:2], B[1][:2]], 4.4, ink, prof=(1, .7, .1)); a.line([B[1][:2], B[2][:2], B[3][:2]], 2.6, mix(ink, '#a0584a', .35), prof=(.8, 1, .3)); a.line([(p[0], p[1] - h * .17) for p in T[1:-1]], 2.6, o.get('foldc', '#b87a66'), prof=(.1, 1, .3))
    if not man: [a.line(X(q), 6, ink, prof=(1, .1)) for q in ([(.66, -.72), (1.10, -1.06)], [(.90, -.44), (1.36, -.66)])]; [a.line(X(q), 3, ink, prof=(1, .1)) for q in ([(.62, .80), (.80, 1.02)], [(.80, .62), (1.04, .80)])]
def brow(a, sg, P, w=13, col=INK, tn=.6, prof=(.55, 1, .85, .08)): k = 1 - .12 * tn if sg * tn > 0 else 1; a.fill(tube([(sg * x * k + 13 * tn, y) for x, y in P], [w * q for q in prof]), col)
def blush(a, o, col='#ff7f78'):
    tn = o.get('turn', .6); al = o.get('blush', .35)
    for sg in (-1, 1): x = sg * 84 + 13 * tn - (7 if sg > 0 else 0); a.fill(oval(x, 84, 23, 14), col, al, 6); (al > .3) and [a.line([(x - 9 + 8 * k + 3, 77), (x - 9 + 8 * k - 3, 87)], 2.3, '#e05a58', .6, (1, 1)) for k in range(3)]
def face(a, o):
    s0, s1, s2 = SKIN[o.get('skin', 'fair')]; skin = Tone(s2, s0, s1, mix(s1, '#7a3a3a', .3)); tn = o.get('turn', .6)
    for sg in (-1, 1):
        if sg * tn > 0 and tn > .85: continue
        k = .62 if sg * tn > 0 else 1.; x = 120 if sg < 0 else 110; piece(a, [(sg * x, 6), (sg * (x + 20 * k), -4), (sg * (x + 31 * k), 18), (sg * (x + 23 * k), 48), (sg * x, 62)], skin, d=(0, -7), h=None); a.line([(sg * (x + 6), 16), (sg * (x + 19 * k), 14), (sg * (x + 14 * k), 38)], 2.8, '#b06a54')
    P = shp(facepath(o)); piece(a, P, skin, d=(-7, -7), h=None, ang=90, inside=lambda a: a.fill(o['shade'], s1, .9) if 'shade' in o else None); blush(a, o)
    nx = 13 * tn; a.line([(nx + 5, 78), (nx + 11, 86), (nx + 2, 89)], 3, '#b5654f', prof=(.2, 1, .5)); return P
def mouth(a, kind='firm', x=9, y=117, w=1.):
    if kind == 'open': p = [(x - 27 * w, y - 5, 1), (x, y + 1), (x + 27 * w, y - 6, 1), (x + 18 * w, y + 16), (x, y + 25), (x - 18 * w, y + 16)]; a.part(p, '#9c2c42', w=3.4, inside=lambda a: (a.fill(oval(x, y + 24, 17 * w, 11), '#ff8a8a'), a.fill([(x - 23 * w, y - 9, 1), (x + 23 * w, y - 9, 1), (x + 19 * w, y + 3), (x, y + 7), (x - 19 * w, y + 3)], '#ffffff')))
    elif kind == 'shout':
        # a fierce open mouth with clenched teeth showing
        p = [(x - 26 * w, y - 1, 1), (x - 4 * w, y - 7), (x + 24 * w, y - 9, 1), (x + 22 * w, y + 11), (x + 2 * w, y + 20), (x - 20 * w, y + 15)]; a.part(p, '#8a2036', w=3.6, inside=lambda a: (a.fill(oval(x + 2, y + 21, 17 * w, 9), '#ff8a8a'), a.fill([(x - 30 * w, y - 12, 1), (x + 30 * w, y - 14, 1), (x + 22 * w, y - 1), (x, y + 3), (x - 22 * w, y + 5)], '#ffffff')))
    elif kind == 'firm': a.line([(x - 17 * w, y + 4), (x - 5 * w, y - 1), (x + 8 * w, y), (x + 19 * w, y - 5)], 4.2, INK, prof=(.3, 1, 1, .4)); a.line([(x - 7, y + 11), (x + 6, y + 11)], 2.6, '#c98570', prof=(.2, 1, .2))
    elif kind == 'smirk': a.line([(x - 18 * w, y), (x - 4 * w, y + 6), (x + 12 * w, y + 2), (x + 22 * w, y - 8)], 4.4, INK, prof=(.3, 1, 1, .5)); a.line([(x + 19 * w, y - 12), (x + 26 * w, y - 5)], 2.8, INK, prof=(.4, .8)); a.line([(x - 4, y + 15), (x + 9, y + 14)], 2.6, '#c98570', prof=(.2, 1, .2))
