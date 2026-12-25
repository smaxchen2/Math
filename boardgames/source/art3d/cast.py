# The cast: one function each. Run: python cast.py name [samples] [width]
import sys, os, time, math, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, body as b, stage as s
from fig import Fig, N, sm, hairmat, curves, Mat
from locks import Hair
from wear import *
OUT = os.environ.get('OUT', '/home/user/r3d/out')
MAN = {'macrodetails/asian-male-young': .5, 'macrodetails/caucasian-male-young': .5, 'macrodetails/universal-male-young-maxmuscle-averageweight': .75, 'macrodetails/universal-male-young-averagemuscle-averageweight': .25, 'eyes/*-eye-scale-incr': .9, 'eyes/*-eye-height2-incr': .3, 'chin/chin-triangle': .45, 'chin/chin-width-decr': .3, 'nose/nose-width1-decr': .3, 'nose/nose-scale-horiz-decr': .5, 'nose/nose-hump-incr': .25, 'head/head-invertedtriangular': .4, 'cheek/*-cheek-volume-decr': .6, 'neck/neck-scale-horiz-incr': .3}
def mk(base, **k): d = dict(base); d.update({a.replace('__', '/').replace('_X_', '*').replace('_', '-'): v for a, v in k.items()}); return d
def lights(cam, key='#fff0dc', rim='#9cc4ff', rim2=None, k=1., amb=.35, sky='#93a4c4', side=1):
    # placed relative to the camera so every portrait is lit alike; key from the upper left, rims from behind
    c = np.array(cam, float); d = N(-c[None])[0]; r = N(np.cross(d, [0, 0, 1.])[None])[0]; u = np.cross(r, d); at = lambda x, y, z: tuple(r * x * side + u * y - d * z)
    s.world(sky, amb); s.area(at(-7, 6, 8), (0, 0, -1.5), 3.2, 1500 * k, key); s.area(at(5, 1, 10), (0, 0, -2), 7, 260 * k, '#cfdcff'); s.area(at(7, 4.5, -7), (0, 0, -1.2), 2.6, 2300 * k, rim, 7); s.area(at(-8, 3, -8), (0, 0, -2), 2.6, 1300 * k, rim2 or rim, 7); s.area(at(0, -7, 7), (0, 0, -1), 5, 170 * k, '#ffcfa8')
    at2 = at(-1.2, 2.2, 14); s.area(at2, (0, 0, 0), .9, 60 * k, '#ffffff')
def shot(az, el=2, dist=34, look=(0, 0, -1.38), lens=186, roll=0):
    a, e = math.radians(az), math.radians(el); l = np.array(look, float); c = l + dist * np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); s.camera(tuple(c), tuple(l), lens, roll=roll); return c - l
def robe(w, mat, off=.09, folds=.10, sleeve='wrist'):
    w.cloth(lambda n: n.startswith(TORSO + ('neck01', 'upperarm', 'lowerarm01' if sleeve == 'elbow' else 'lowerarm')), mat, 6, off, folds)
def collar(w, mat, inner=None, trim=None, width=.36, off=.14, uvs=1., tr=.018, cross=-3.0, end=(-50, -5.0), r=.70, back=.30):
    # a crossed collar, their left over their right
    if inner: w.lapel(-1, width * .7, inner, off - .06, cross + .40, end, r, back + .12); w.lapel(1, width * .7, inner, off - .04, cross + .40, end, r, back + .12)
    w.lapel(-1, width, mat, off, cross, end, r, back, trim=trim, tr=tr, uvs=uvs); w.lapel(1, width, mat, off + .05, cross, end, r + .02, back, trim=trim, tr=tr, uvs=uvs)
def shaft(p0, p1, r, mat, ribs=None):
    P = np.array(p0) + (np.array(p1) - np.array(p0)) * np.linspace(0, 1, 40)[:, None]; tube(P, r, mat, k=16); return P
def grip(w, k): J = w.f.J; return np.mean([J(f'finger{a}-{j}.{k}') for a in (2, 3, 4, 5) for j in (1, 2, 3)] + [J(f'finger{a}-3.{k}', 'tail') for a in (2, 3, 4, 5)], 0)
def blade(outline, thick, mat, F, edge=.5, sub=0):
    # a flat blade from an outline in its own plane (x, y), ground towards its edges
    P = np.array(outline, float); n = len(P); c = P.mean(0); V = []; Fc = []
    for z, k in ((0, 1.), (thick, edge), (0, 1.), (-thick, edge)): pass
    m = n // 2; L, R = P[:m], P[m:][::-1]; k = len(L); mid = (L + R) / 2; q = [(L, 0), (L + (R - L) * .3, thick), (L + (R - L) * .7, thick), (R, 0), (L + (R - L) * .7, -thick), (L + (R - L) * .3, -thick)]; W = np.stack([np.c_[a, np.full(k, z)] for a, z in q], 0); W = W @ F[:3, :3].T + F[:3, 3]; return sheet(W, mat, sub=sub, close=True, name='blade')
def zhaoyun():
    S = mk(MAN, **{'cheek/*-cheek-bones-incr': .45, 'cheek/*-cheek-volume-decr': .5, 'chin/chin-width-decr': .15, **eyex(slit=.15, up=.3, down=.4, press=.2)}); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), -6)], 'head': [((0, 1, 0), -14), ((1, 0, 0), 4)]}; b.arm(rest, 'R', (-2.15, -3.8, 2.4), (-4.5, -4.8, .5), shaft=(-.20, .97, .1), palm=(.95, .55, .25), ps=pose); b.arm(rest, 'L', (3.0, -6.3, 1.0), (4.2, -4.2, -1.2), ps=pose, curl=.6)
    cam = shot(-24); f = Fig(S, pose, gaze=tuple(cam), skin='#e9b491', iris=['#0a1420', '#1f4668', '#6fa6cc'], bigger=.14, rug=.4); f.lashes(L=.042, low=0, n=54, thick=.0036); f.liner(w=.008, wing=.02); f.brows([(.14, .15, .8), (.40, .225, 1), (.62, .27, .75), (.74, .24, .2)], '#15101a', w=.05, L=.14)
    w = Wear(f); f.cover(w.neck[2] - .15); steel, gold, blue = metal('#cfd8e2', '#232a36', .26, 'scroll', .42, .05), metal('#e9c56a', '#3a2208', .24, name='gold'), metal('#dfe7f0', rough=.22, relief='scroll', scale=.4, enamel='#1f4f86', gold='#f0d48a', name='blue')
    robe(w, cloth('#eef2f6', '#c4d2e0', 'lotus', .3, wrinkle=.8))
    w.lames(lambda t: 80, -5.6, -3.0, metal('#c4cfda', '#28303c', .3, name='lame'), cloth('#a3202a', name='lace'), pw=.2, ph=.34, off=.16)
    P = w.panel(lambda t: 74 - 40 * t ** 2.2, -4.4, -1.95, steel, .24, .05, bulge=.05); tube(P[0], .035, gold); tube(P[-1], .035, gold); tube(P[:, 0], .035, gold); tube(P[:, -1], .035, gold); 
    w.mirror(0, -3.05, .74, metal('#eef3f8', '#33414f', .16, name='mir'), gold, .32, gem('#1f6fb0'))
    for a in (-30, 30): w.band([(a * 1.05, -2.1), (a * 1.35, -1.62), (a * 1.9, -1.25), (a * 3.2, -1.3)], .34, blue, .22, trim=gold)
    for k in 'LR': w.shoulder(k, 4, [blue, steel, steel, steel], gold, 1.15, off=.42, drop=.34, flare=.22, studs=gold); w.vambrace(k, blue, gold)
    w.scarf(cloth('#b01f2b', wrinkle=.6)); w.cape(cloth('#f2f4f8', wrinkle=.5), wind=(1.5, 1.2, 0))
    g = grip(w, 'R'); d = N(np.array([[-.20, -.1, .97]]))[0]; shaft(g - d * 9, g + d * 3.0, .085, plain('#6a121a', .3, coat=.6)); lathe([(.09, -.35), (.15, -.28), (.12, -.05), (.17, .10), (.08, .26)], frame(g + d * 3.0, d), gold, sub=1); spearhead(g + d * 3.15, d, 1.75, .19, metal('#dfe6ee', '#2c343c', .14, name='tip'), (.2, -1, 0)); tassel(g + d * 2.7, '#b3182a', 2200, .95, .10, wind=(.35, 0, 0))
    h = Hair(f, [w.tb]); knot = (0, 1.75, 1.18); h.cap(knot); grav = lambda p, t: N(np.array([[p[0] * .15, .10, -1.]]))[0]
    side = lambda sg, o: (lambda p, t: N(np.array([[sg * o * (1 - 1.5 * t), -.25 + .5 * t, -1.]]))[0])
    for sg, az, L, k, o in [(1, 8, 1.5, 420, .75), (1, 20, 2.0, 420, .8), (-1, 0, 1.3, 380, .55), (-1, -14, 1.7, 420, .75), (1, 36, 2.8, 380, .5), (-1, -34, 2.6, 380, .5), (1, 52, 4.2, 360, .3), (-1, -52, 4.4, 360, .3), (1, 64, 3.4, 260, .3), (-1, -64, 3.2, 260, .3)]:
        p, n = h.root(az, 42 - abs(az) * .30); G = h.grow(p, f.world([sg * .45, -.75, .55]), L, side(sg, o), off=lambda t: .05 + .12 * math.sin(min(1, t * 1.6) * 3.14), stiff=.34, n=26); h.fill(G, k, .15, .06, r=.0038)
    c = f.world(knot)
    for i in range(22):
        a = i / 22 * 6.28; G = h.grow(c + f.world([math.cos(a) * .10, .05, math.sin(a) * .10]), f.world([.35 * math.cos(a) + .25, .8, .9 + .3 * math.sin(a)]), 5.0 + (i * 7 % 5) * .55, lambda p, t: N(np.array([[.62 - .3 * math.sin(t * 5), .45, -.85 - .4 * t]]))[0], n=32, off=.14, stiff=.2); h.fill(G, 300, .22, .12, wave=.05, r=.004, m=6)
    h.done('#1c2336', rnd=.2); q = f.world(knot); F = frame(q - f.world([0, -.1, -.12]), f.world([0, .55, .8])); lathe([(.26, -.12), (.30, .0), (.25, .12), (.29, .24), (.22, .30)], F, blue, thick=.03, sub=1); ball(q + f.world([0, -.24, .18]), .07, gem('#1f6fb0'))
    lights(cam); return cam
def eyex(slit=0, up=0, down=0, smile=0, press=0):
    d = {}
    for e in ('left', 'right'):
        if slit: d[f'expression/units/asian/eye-{e}-slit'] = slit
        if up: d[f'expression/units/asian/eyebrows-{e}-extern-up'] = up
        if down: d[f'expression/units/asian/eyebrows-{e}-down'] = down
    if smile: d['expression/units/asian/mouth-corner-puller'] = smile
    if press: d['expression/units/asian/mouth-compression'] = press
    return d
def fall(x=0., y=.1, curl=0.): return lambda p, t: N(np.array([[x + curl * math.sin(t * 7), y, -1.]]))[0]
def fringe(h, f, L, k=380, wide=.15, spread=.7, r=.0038):
    # locks from a parting: (azimuth, length, sideways lean)
    for az, l, o in L:
        sg = 1 if o >= 0 else -1; p, n = h.root(az, 42 - abs(az) * .30); G = h.grow(p, f.world([sg * .45, -.75, .55]), l, (lambda o: lambda p, t: N(np.array([[o * (1 - 1.5 * t), -.25 + .5 * t, -1.]]))[0])(o), off=lambda t: .05 + .12 * math.sin(min(1, t * 1.6) * 3.14), stiff=.34, n=26); h.fill(G, k, wide, .06, r=r)
def mane(h, f, n, L, k=260, span=(95, 265), el=(38, -18), x=.0, curl=0., wide=.24, thin=.10, r=.004, wind=0., wave=.05, rows=3, puff=.10):
    # long loose hair from the back and sides of the head
    for j in range(rows):
        for i in range(n):
            az = span[0] + (span[1] - span[0]) * (i + .5 * (j % 2)) / (n - .5); a = ((az + 180) % 360) - 180; q = h.root(a, el[0] + (el[1] - el[0]) * j / max(1, rows - 1))
            G = h.grow(q[0], f.world([math.sin(math.radians(a)) * .6, .5, .1]), L * (.9 + .2 * h.g.random()), lambda p, t, a=a: N(np.array([[math.sin(math.radians(a)) * .25 + wind * t + curl * math.sin(t * 8 + j + i), .10 + wind * .4 * t, -1.]]))[0], off=puff, stiff=.28, n=28); h.fill(G, k, wide, thin, r=r, wave=wave)
def tail(h, f, knot, n, L, flow, k=300, wide=.22, thin=.12, up=(.8, .9), wave=.05, r=.004, sway=.35):
    c = f.world(knot)
    for i in range(n): a = i / n * 6.28; G = h.grow(c + f.world([math.cos(a) * .10, .05, math.sin(a) * .10]), f.world([sway * math.cos(a), up[0], up[1] + .3 * math.sin(a)]), L * (.85 + .25 * h.g.random()), flow, n=32, off=.14, stiff=.2); h.fill(G, k, wide, thin, wave=wave, r=r, m=6)
def spearhead(p, d, L, wd, mat, face=(0, -1, 0)):
    F = np.eye(4); y = N(np.array(d, float)[None])[0]; z = np.array(face, float); z = N((z - y * (z @ y))[None])[0]; F[:3, 0] = np.cross(y, z); F[:3, 1] = y; F[:3, 2] = z; F[:3, 3] = p; t = np.linspace(0, 1, 30); wv = wd * np.interp(t, [0, .12, .3, .75, 1], [.35, .8, 1, .62, .0]); return blade(np.vstack([np.c_[-wv, t * L], np.c_[wv, t * L][::-1]]), wd * .28, mat, F)
def tassel(p, col, n=2600, L=1.1, r=.12, wind=(0, 0, 0), seed=3):
    g = np.random.default_rng(seed); S = []; W = []; t = np.linspace(0, 1, 9)[:, None]
    for _ in range(n): a = g.uniform(0, 6.28); o = np.array([math.cos(a), math.sin(a), 0]) * r * g.uniform(.6, 1); S.append(np.array(p) + o * (1 + 1.4 * np.sin(t * 2.2)) + np.array([0, 0, -1.]) * L * t * g.uniform(.75, 1.05) + np.array(wind) * t ** 1.6 + g.normal(0, .03, 3) * t); W.append(np.interp(t[:, 0], [0, 1], [.007, .003]))
    curves(S, W, hairmat(col, rough=.35, rnd=.25), 'tassel')
def person(S, pose, cam, smooth=14, **k): f = Fig(S, pose, gaze=tuple(cam), **k); w = Wear(f, smooth); f.cover(w.neck[2] - .15); return f, w, Head(f)
GOLD = lambda r=.24: metal('#e9c56a', '#3a2208', r, name='gold')
def zhugeliang():
    S = mk(MAN, **{'head/head-oval': .5, 'chin/chin-width-decr': .5, **eyex(smile=.35), 'macrodetails/universal-male-young-maxmuscle-averageweight': .3, 'macrodetails/universal-male-young-averagemuscle-averageweight': .7}); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), 5)], 'head': [((0, 1, 0), 9), ((1, 0, 0), 3), ((0, 0, 1), 3)]}
    b.arm(rest, 'R', (-1.0, -4.75, 2.7), (-3.4, -5.4, .3), shaft=(-.12, .98, .12), palm=(.95, .1, .3), ps=pose); b.arm(rest, 'L', (2.6, -5.6, 1.2), (3.6, -4.6, -1.0), ps=pose, curl=.3)
    cam = shot(18); f, w, H = person(S, pose, cam, skin='#ecba97', iris=['#0a0f0e', '#23423c', '#5f9486'], bigger=.16, rug=0.2); f.lashes(L=.042, low=0, n=54, thick=.0036); f.liner(w=.008, wing=.03); f.brows([(.15, .235, .6), (.40, .27, .85), (.62, .27, .6), (.76, .215, .2)], '#17131a', w=.036, L=.12)
    white, teal, gold, jade = cloth('#f1f0ea', '#d5dad2', 'lotus', .34, wrinkle=.9, name='wh'), cloth('#1b6f69', '#0f4a47', 'scroll', .9, wrinkle=.3, name='teal'), GOLD(), gem('#4fa98a')
    robe(w, white, .16, .13); collar(w, teal, cloth('#f7f7f4'), gold, width=.36, off=.20, back=.18); w.cape(cloth('#e6ebe6', '#bfd0c8', 'scroll', .5, wrinkle=.7), spread=2.5, L=8, top=.30, folds=7, wrap=48); w.bell('R', white, trim=None); w.bell('L', white)
    for sg in (1, -1): w.band([(sg * 74, -1.75), (sg * 58, -2.4), (sg * 52, -3.4), (sg * 50, -5.4)], .46, teal, .34, trim=gold)
    q, n = w.at(4, -3.95, .42); ball(q, .16, jade, (1, .5, 1)); tube([q + np.array([.17 * math.cos(a), -.06, .17 * math.sin(a)]) for a in np.linspace(0, 6.28, 24, endpoint=False)], .03, gold, close=True); tassel(q - np.array([0, 0, .16]), '#1b7a70', 900, .8, .05)
    g = grip(w, 'R'); d = N(np.array([[-.12, -.12, .98]]))[0]; shaft(g - d * .9, g + d * .75, .085, plain('#5b2f1a', .3, coat=.5)); c = g + d * .8
    for i, a in enumerate(np.linspace(-78, 78, 13)): 
        r = math.radians(a); y = np.array([math.sin(r), -.10, math.cos(r)]); feather(frame(c + y * .12 + np.array([0, -.012 * (i % 2) - .01 * abs(i - 6) * 0, 0]), (.06 * math.sin(r), -1, 0), y) , 2.05 - .25 * abs(a) / 78, .235, '#f6f5ef', '#9fb0b0' if i % 2 else '#e8ecea', k=230, seed=i)
    ball(c - d * .05, .20, gold, (1, .55, .9)); ball(c - d * .05 + np.array([0, -.12, 0]), .08, jade)
    h = Hair(f, [w.tb]); knot = (0, 1.25, 1.30); h.cap(knot, 6000, zone=lambda p: p[2] > .15 or p[1] < .4); mane(h, f, 9, 5.6, 300, rows=3); fringe(h, f, [(10, 2.6, .75), (-6, 2.4, -.7), (24, 3.4, .5), (-22, 3.4, -.5), (44, 4.8, .2), (-44, 4.8, -.2), (60, 4.4, .15), (-60, 4.4, -.15)], 340, .12); c = f.world(knot)
    for i in range(14): a = i / 14 * 6.28; t = np.linspace(0, 1, 22); G = np.array([f.world(np.array(knot) + np.array([math.cos(a) * .30 * math.sin(x * 3.0) ** .7, math.sin(a) * .26 * math.sin(x * 3.0) ** .7, .52 * x - .05])) for x in t]); h.fill(G, 200, .12, .06, m=2, spread=.8)
    h.done('#121118', rnd=.2); crown = metal('#dfe6e2', '#2a3634', .20, 'scroll', .8, .04, enamel='#1f6a60', gold='#eef3ee', name='cr'); F = H.fr((knot[0], knot[1] - .02, knot[2] + .02), -12); lathe([(.24, -.04), (.33, .02), (.31, .16), (.36, .34), (.30, .36)], F, crown, thick=.03, sub=1); ball(f.world([0, knot[1] - .38, knot[2] + .14]), .10, jade, (1, .6, 1.3)); P = np.array([f.world([x, knot[1] + .02, knot[2] + .16]) for x in np.linspace(-.75, .75, 20)]); tube(P, .035, crown); [ball(q, .07, jade) for q in (P[0], P[-1])]
    for sg in (1, -1): P = np.array([f.world([sg * (.12 + .40 * t + .06 * math.sin(t * 6)), 1.75 + .55 * min(1, t * 3) + .10 * math.sin(t * 5), 1.45 - 5.2 * t ** 1.2]) for t in np.linspace(0, 1, 40)]); X = f.world([.11, 0, 0]); sheet(np.stack([P - X, P, P + X], 1), teal, .02, np.stack(np.broadcast_arrays(np.linspace(0, 4, 40)[:, None], np.array([-.11, 0, .11])[None]), -1))
    lights(cam, key='#fff0da', rim='#a6e0d4', rim2='#cfe6ff', side=-1); return cam
def guanyu():
    S = mk(MAN, **{'macrodetails/asian-male-young': .75, 'macrodetails/caucasian-male-young': .25, 'macrodetails/universal-male-young-maxmuscle-averageweight': 1.1, 'macrodetails/universal-male-young-averagemuscle-averageweight': 0, 'head/head-rectangular': .5, 'head/head-invertedtriangular': 0, 'chin/chin-triangle': 0, 'cheek/*-cheek-bones-incr': .5, 'head/head-age-incr': .25, 'head/head-scale-vert-incr': .25, **eyex(slit=.35, up=.8, down=.4, press=.3)}); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), -5)], 'head': [((0, 1, 0), -9), ((1, 0, 0), -5)]}
    b.arm(rest, 'R', (-2.75, -3.7, 1.9), (-4.2, -5.0, -.3), shaft=(-.05, .99, .06), palm=(.8, .05, .6), ps=pose); b.arm(rest, 'L', (2.8, -5.8, 1.4), (4.4, -4.4, -.6), ps=pose, curl=.9)
    cam = shot(-14, -2); f, w, H = person(S, pose, cam, skin='#b9694a', lip='#8a3a30', blush='#a03c2a', iris=['#0c0503', '#3a1a0c', '#8a5a2a'], bigger=.10, rough=.40, rug=0.8); f.lashes(L=.038, low=0, n=50, thick=.0036); f.liner(w=.009, wing=.05); f.brows([(.14, .13, .8), (.40, .24, 1.1), (.64, .33, .9), (.86, .36, .4)], '#0e0b0c', w=.062, L=.2)
    gold, green, br = GOLD(), cloth('#1f5a34', '#d8b45c', 'scroll', .42, gold=True, wrinkle=.6, name='gr'), metal('#c98f3c', '#2a1606', .32, name='scale')
    robe(w, cloth('#1d4a2d', '#2f6a42', 'lotus', .34, wrinkle=.9), .10, .12); collar(w, cloth('#123a22', '#e0bc62', 'meander', 1.2, gold=True), cloth('#efe6cf'), gold, off=.16)
    w.lames(lambda t: 86 - 20 * t, -5.6, -2.0, br, cloth('#1b3d28'), pw=.235, ph=.36, off=.18, step=.20, kind='scale'); w.mirror(8, -3.35, .60, metal('#e3b65a', '#3a2208', .22, 'scales', .8, .03, name='gm'), gold, .30, gem('#8c1f1c'))
    w.shoulder('L', 4, [metal('#d8a94c', '#241405', .26, 'scroll', .42, .05, enamel='#143d24', gold='#efcb78', name='gp')], gold, 1.22, off=.42, drop=.34, flare=.24, studs=gold); w.vambrace('L', metal('#d8a94c', '#241405', .26, 'scroll', .4, .05, enamel='#143d24', gold='#efcb78', name='gv'), gold); w.bell('R', green, r0=.66, r1=1.0, droop=1.0, trim=gold)
    w.band([(74, -1.15), (40, -1.7), (10, -2.7), (-28, -4.0), (-60, -5.2)], .95, green, .34, trim=gold, tr=.028); w.cape(cloth('#1a4a2b', '#c9a24e', 'scroll', .4, gold=True, wrinkle=.5), wind=(1.3, .6, 0), top=.42)
    g = grip(w, 'R'); d = N(np.array([[-.05, -.06, .99]]))[0]; shaft(g - d * 6, g + d * 3.0, .10, plain('#4a1512', .3, coat=.6)); steel = metal('#d5dbe0', '#2c3238', .16, name='bl')
    F = frame(g + d * 2.55, (.35, -1, 0), d); T = np.linspace(0, 1, 40); sp = np.c_[.10 - .42 * T ** 2.2 + .10 * np.sin(T * 3), T * 2.75]; ed = np.c_[-.18 - .85 * np.sin(np.clip(T * 1.12, 0, 1) * np.pi) ** .8 * (1 - .30 * T) - .24 * T ** 2, T * 2.75 + .02]; ed[-1] = sp[-1]; blade(np.vstack([ed, sp[::-1]]), .05, steel, F, sub=0)
    hk = np.array([[.05, 1.05], [.24, 1.25], [.42, 1.62], [.40, 1.30], [.26, .95], [.05, .72]]); blade(np.vstack([np.c_[np.interp(np.linspace(0, 1, 14), [0, .5, 1], [.02, .2, .42]), np.interp(np.linspace(0, 1, 14), [0, .5, 1], [1.12, 1.30, 1.66])], np.c_[np.interp(np.linspace(0, 1, 14), [0, .5, 1], [.02, .3, .42]), np.interp(np.linspace(0, 1, 14), [0, .5, 1], [.70, .98, 1.66])][::-1]]), .04, steel, F)
    lathe([(.11, -.45), (.17, -.38), (.15, -.2), (.22, -.05), (.20, .12), (.10, .25)], frame(g + d * 2.6, d), gold, sub=1); tassel(g + d * 2.15, '#a01a1c', 1800, .9, .11, wind=(.25, 0, 0))
    h = Hair(f, [w.tb]); h.cap((0, 1.85, .9), 3600); fringe(h, f, [(66, 2.6, .1), (-66, 2.6, -.1)], 200, .07); h.done('#0c0b0e', rnd=.15)
    jaw = lambda g_: (lambda x, z: (x, z) if (abs(x) < .62 + .1 * min(0, z + .8) and z > -1.35 and z < -.72 - .10 * math.cos(x * 5) + .95 * max(0, abs(x) - .42) and not (abs(x) < .15 and z > -.93)) else None)(g_.uniform(-.72, .72), g_.uniform(-1.35, -.1)); beard(f, jaw, lambda x, z: 4.0 - 4.2 * abs(x) ** 1.6 * 1.3 if abs(x) < .45 else 1.2, '#0d0b0d', 11000, lambda p, t: np.array([-p[0] * .28 * (1 - t), -.35 + .55 * t, -1.]), wob=.05, bv=[w.tb], steps=22)
    mou = lambda g_: (lambda x, z: (x, z) if abs(z + .585 + .10 * abs(x)) < .035 and abs(x) > .02 else None)(g_.uniform(-.30, .30), g_.uniform(-.70, -.50)); beard(f, mou, lambda x, z: .5 + 2.1 * abs(x) ** 1.2, '#0d0b0d', 1500, lambda p, t: np.array([np.sign(p[0]) * (.9 - 1.0 * t), -.35 + .3 * t, -.55 - .7 * t]), wob=.02, bv=[w.tb], steps=18)
    rim = lambda a: .74 - .30 * (1 - math.cos(math.radians(a))) / 2 - .12 * max(0, math.sin(math.radians(abs(a))) ** 4); H.dome(lambda a: rim(a) + .1, green, .12, tall=.42, back=.35, folds=.05, nf=7); H.band(rim, lambda a: rim(a) + .34 + .16 * max(0, math.cos(math.radians(a))) ** 3, metal('#e3b65a', '#2a1606', .24, 'scroll', .6, .04, enamel='#143d24', gold='#f0cd7a', name='hb'), .15, trim=gold); p = H.on(0, 1.0, .24); ball(f.world(p), .12, gem('#b3201c'), (1, .5, 1.25))
    for sg in (1, -1): P = np.array([f.world([sg * (.22 + .30 * t + .06 * math.sin(t * 6)) + .5 * t * t, 2.2 + .35 * t, .5 - 3.6 * t]) for t in np.linspace(0, 1, 40)]); X = f.world([.18, 0, 0]); sheet(np.stack([P - X, P, P + X], 1), green, .02, np.stack(np.broadcast_arrays(np.linspace(0, 4, 40)[:, None], np.array([-.18, 0, .18])[None]), -1))
    lights(cam, key='#ffe9c8', rim='#b6e6a8', rim2='#ffe0a0'); return cam
def zhangfei():
    S = mk(MAN, **{'macrodetails/asian-male-young': .6, 'macrodetails/caucasian-male-young': .4, 'macrodetails/universal-male-young-maxmuscle-averageweight': .8, 'macrodetails/universal-male-young-averagemuscle-averageweight': 0, 'macrodetails/universal-male-young-maxmuscle-maxweight': .4, 'head/head-square': .6, 'head/head-invertedtriangular': 0, 'chin/chin-triangle': 0, 'chin/chin-width-decr': 0, 'chin/chin-width-incr': .5, 'nose/nose-scale-horiz-decr': 0, 'nose/nose-width1-decr': 0, 'nose/nose-flaring-incr': .6, 'cheek/*-cheek-bones-incr': .6, 'cheek/*-cheek-volume-decr': .2, 'head/head-age-incr': .2, 'neck/neck-scale-horiz-incr': .8, **eyex(up=.5, down=.9), 'expression/units/asian/mouth-retraction': .35, 'expression/units/asian/mouth-part-later': .3}); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), 7)], 'head': [((0, 1, 0), 10), ((1, 0, 0), 6)]}
    b.arm(rest, 'L', (1.95, -4.0, 2.5), (4.6, -4.8, .2), shaft=(.13, .98, .05), palm=(-.95, .4, .3), ps=pose); b.arm(rest, 'R', (-3.0, -5.9, 1.2), (-4.6, -4.4, -.6), ps=pose, curl=1)
    cam = shot(16, 0); f, w, H = person(S, pose, cam, skin='#b87a55', lip='#8f4a3a', blush='#a04a32', iris=['#0a0402', '#5a2a0e', '#c87a2c'], bigger=.24, rug=0.85); f.lashes(L=.038, low=0, n=50, thick=.0036); f.liner(w=.008, wing=0); f.brows([(.10, .09, 1.0), (.38, .27, 1.4), (.62, .40, 1.2), (.80, .44, .6)], '#0c0909', w=.085, L=.24, n=700)
    iron, bronze, red = metal('#8b8f96', '#17110e', .36, 'flame', .42, .06, hammer=.3, name='iron'), metal('#c98d4a', '#261205', .30, name='bronze'), cloth('#6e1a1a', wrinkle=.8, name='red')
    robe(w, cloth('#3a2420', wrinkle=1.0), .12, .12); w.lames(lambda t: 88 - 16 * t, -5.6, -2.1, metal('#777b82', '#140f0d', .36, hammer=.3, name='lm'), cloth('#7a1c1a'), pw=.26, ph=.38, off=.20, step=.24, kind='point')
    for a in (-38, 38): w.band([(a * 2.6, -1.2), (a * 1.5, -1.55), (a, -2.3), (a * .75, -4.6)], .46, leather('#4a2a1a'), .32, trim=bronze); [ball(w.at(a * k, z, .44)[0], .07, bronze) for k, z in ((1.02, -2.25), (.9, -3.1), (.8, -3.9))]
    q, n = w.at(0, -3.55, .30); F = frame(q, n, [0, 0, 1]); lathe([(.001, .20), (.22, .19), (.30, .10), (.46, .10), (.56, .02), (.60, -.04)], F, metal('#c98d4a', '#261205', .28, 'flame', .9, .06, name='bz'), n=40); tube(np.array([[math.sin(t) * .6, -math.cos(t) * .6, 0] for t in np.linspace(0, 6.28, 40, endpoint=False)]) @ F[:3, :3].T + q, .05, bronze, close=True)
    for k in 'LR':
        rg, (top, ax, out, _) = w.shoulder(k, 3, [iron], bronze, 1.35, off=.44, drop=.38, flare=.26, studs=bronze); 
        for th, zz in ((0, .52), (.75, .60), (-.75, .60)): d = N((out * math.cos(th) + np.cross(ax, out) * math.sin(th) - ax * .35)[None])[0]; p = top + ax * zz + d * .92; lathe([(.15, -.1), (.13, .1), (.06, .34), (.004, .52)], frame(p, d), bronze, n=20)
        w.vambrace(k, iron, bronze)
    A = np.radians(np.linspace(38, 322, 70)); w.fur(np.stack([np.sin(A) * 1.35, -np.cos(A) * .95 + w.neck[1] + .12, w.neck[2] - .32 + .28 * (1 - np.cos(A)) / 2 - .10 * np.abs(np.sin(A))], 1), .30, '#2a1a12', '#8a5f3a', 30000, .42)
    g = grip(w, 'L'); d = N(np.array([[.13, -.05, .98]]))[0]; shaft(g - d * 7, g + d * 2.5, .10, plain('#2a1410', .35, coat=.5)); p = g + d * 2.35; lathe([(.11, -.5), (.18, -.42), (.15, -.2), (.22, .0), (.12, .22)], frame(p, d), bronze, sub=1); t = np.linspace(0, 1, 60); sw = .17 * np.sin(t * 13) * (1 - t * .5); wv = .17 * np.interp(t, [0, .06, .8, 1], [.6, 1, .75, 0]); X = np.array([1., 0, 0]); blade(np.vstack([np.c_[sw - wv, t * 2.6], np.c_[sw + wv, t * 2.6][::-1]]), .05, metal('#cfd4da', '#22262c', .18), frame(p, (.2, -1, 0), d)); tassel(g + d * 1.9, '#8c1a16', 1600, .8, .11, wind=(-.2, 0, 0))
    h = Hair(f, [w.tb]); h.cap((0, 1.6, 1.25), 5000, puff=.05); g_ = h.g
    for i in range(70): az = g_.uniform(-170, 170); p, n = h.root(az, g_.uniform(-5, 70) if abs(az) > 60 else g_.uniform(38, 75)); G = h.grow(p, n * .9 + f.world([math.sin(math.radians(az)) * .5, .3, .5]), g_.uniform(1.1, 2.3), lambda p, t, a=az: N(np.array([[math.sin(math.radians(a)) * .9, .45, .45 - 1.6 * t]]))[0], off=.08, stiff=.18); h.fill(G, 170, .13, .07, wave=.05, spread=.35)
    h.done('#0d0a0b', rnd=.2)
    jaw = lambda g: (lambda x, z: (x, z) if (abs(x) < .78 and z < -.70 - .06 * math.cos(x * 5) + 1.15 * max(0, abs(x) - .36) and not (abs(x) < .13 and z > -.95)) else None)(g.uniform(-.80, .80), g.uniform(-1.35, .0)); beard(f, jaw, lambda x, z: 1.05 + .35 * math.sin(x * 9) - .25 * abs(x), '#0d0a0a', 13000, lambda p, t: np.array([p[0] * 1.5, -.75 + .7 * t, -.75 + .1 * t]), wob=.22, bv=[w.tb], steps=14, r=.0042, curl=.12)
    mou = lambda g: (lambda x, z: (x, z) if abs(z + .57 + .22 * abs(x)) < .05 and abs(x) > .015 else None)(g.uniform(-.36, .36), g.uniform(-.75, -.45)); beard(f, mou, lambda x, z: .30 + 1.2 * abs(x), '#0d0a0a', 2600, lambda p, t: np.array([np.sign(p[0]) * 1.0, -.55 + .4 * t, -.35 + .5 * t]), wob=.06, steps=12, r=.0042)
    rim = lambda a: .60 - .22 * (1 - math.cos(math.radians(a))) / 2 - .10 * max(0, math.sin(math.radians(abs(a))) ** 4); H.band(rim, lambda a: rim(a) + .26, red, .12, trim=bronze); 
    for a in (-44, -22, 0, 22, 44): p = H.on(a, .73 - .06 * (1 - math.cos(math.radians(a))), .20); ball(f.world(p), .085 if a else .12, bronze if a else gem('#d8651a'), (1, 1, 1))
    lights(cam, key='#ffe2bc', rim='#ffb066', rim2='#ff8a50', side=-1); return cam
def caocao():
    S = mk(MAN, **{'macrodetails/asian-male-young': .35, 'macrodetails/caucasian-male-young': .5, 'macrodetails/asian-male-old': .15, 'head/head-invertedtriangular': .6, 'chin/chin-triangle': .7, 'cheek/*-cheek-bones-incr': .6, 'cheek/*-cheek-volume-decr': .9, 'nose/nose-hump-incr': .7, 'nose/nose-scale-vert-incr': .3, **eyex(slit=.30, up=.7, down=.5, smile=.25)}); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), -5)], 'head': [((0, 1, 0), -11), ((1, 0, 0), 5), ((0, 0, 1), -3)]}
    b.arm(rest, 'R', (-1.5, -3.75, 2.7), (-3.9, -5.0, .4), shaft=(-.12, .98, -.1), palm=(.8, .1, .6), ps=pose); b.arm(rest, 'L', (2.9, -5.6, 1.4), (4.2, -4.4, -.6), ps=pose, curl=.8)
    cam = shot(-20, -1, look=(0, 0, -1.20)); f, w, H = person(S, pose, cam, skin='#e2b592', lip='#a0564c', iris=['#07040c', '#241530', '#5a4078'], bigger=.12, rug=0.65); f.lashes(L=.038, low=0, n=50, thick=.0036); f.liner(w=.010, wing=.05); f.brows([(.13, .13, .7), (.38, .23, .95), (.62, .33, .8), (.82, .36, .3)], '#100c12', w=.045, L=.16)
    gold, blk, pur = GOLD(), metal('#5c5870', '#0d0a14', .28, 'scroll', .42, .05, enamel='#191326', gold='#d9b25a', name='blk'), cloth('#2e2048', '#c9a14e', 'scroll', .40, gold=True, wrinkle=.6, name='pur')
    robe(w, cloth('#1d1730', '#2f2550', 'lotus', .34, wrinkle=.9), .11, .12); collar(w, pur, cloth('#e8e2d2'), gold, cross=-2.75, off=.16); w.lames(lambda t: 86 - 30 * t, -5.6, -3.0, metal('#6d6880', '#0d0a14', .28, name='l'), cloth('#6a4aa0'), pw=.21, ph=.34, off=.20)
    P = w.panel(lambda t: 60 - 20 * t ** 2, -4.6, -3.0, blk, .28, .05, bulge=.04); [tube(q, .035, gold) for q in (P[0], P[-1], P[:, 0], P[:, -1])]; w.mirror(0, -3.75, .50, metal('#d9b25a', '#2a1a08', .22, 'scroll', 1., .04, name='gm'), gold, .38, gem('#6a35b0'))
    for k in 'LR': w.shoulder(k, 4, [blk], gold, 1.2, off=.42, drop=.34, flare=.20, point=.35, studs=gold); 
    w.vambrace('R', blk, gold); w.vambrace('L', blk, gold); w.cape(pur, wind=(1.0, .8, 0), top=.4)
    A = np.radians(np.linspace(30, 330, 80)); w.fur(np.stack([np.sin(A) * 1.48, -np.cos(A) * 1.0 + w.neck[1] + .10, w.neck[2] - .30 + .36 * (1 - np.cos(A)) / 2 - .10 * np.abs(np.sin(A))], 1), .34, '#141018', '#5a5068', 34000, .44)
    g = grip(w, 'R'); cup = metal('#b88a4a', '#1c2a20', .26, 'meander', 1.2, .03, name='cup'); F = frame(g + np.array([-.02, 0, -.32]), (-.10, .1, 1)); lathe([(.001, -.02), (.10, .0), (.12, .10), (.10, .35), (.09, .52), (.15, .60), (.32, .72), (.40, .95), (.44, 1.18), (.41, 1.18), (.36, .95), (.10, .72)], F, cup, n=48); lathe([(.001, 1.04), (.40, 1.04)], F, plain('#5a0f18', .05, coat=1), n=40); tube(np.array([[math.sin(t) * .44, -math.cos(t) * .44, 1.18] for t in np.linspace(0, 6.28, 48, endpoint=False)]) @ F[:3, :3].T + F[:3, 3], .022, gold, close=True)
    h = Hair(f, [w.tb]); knot = (0, 1.2, 1.22); h.cap(knot, 6500); mane(h, f, 7, 3.6, 260, rows=2, el=(10, -20)); fringe(h, f, [(-16, 2.3, -.7), (8, 1.5, .8), (58, 3.4, .15), (-58, 3.4, -.15)], 260, .09); h.done('#0e0c12', rnd=.2)
    F = H.fr((0, knot[1] - .02, knot[2] - .02), -8); lathe([(.30, -.06), (.38, .02), (.35, .20), (.42, .46), (.36, .48), (.001, .50)], F, blk, thick=.02, sub=1); [tube(np.array([[math.sin(t) * r, -math.cos(t) * r, z] for t in np.linspace(0, 6.28, 40, endpoint=False)]) @ F[:3, :3].T + F[:3, 3], .03, gold, close=True) for r, z in ((.39, .02), (.43, .47))]
    fl = [(0, 0, .82), (.16, .05, .62), (-.16, .05, .62), (.29, .14, .40), (-.29, .14, .40)]
    for x, y, z in fl: p = F[:3, 3] + F[:3, :3] @ np.array([x, -.36 + y, .40]); spearhead(p, F[:3, :3] @ np.array([x * .9, -.05, 1.]), z * .8, .085, gold, tuple(F[:3, :3] @ np.array([x, -1, 0])))
    ball(F[:3, 3] + F[:3, :3] @ np.array([0, -.42, .26]), .095, gem('#7a3cc8'), (1, .6, 1.3)); P = np.array([F[:3, 3] + F[:3, :3] @ np.array([x, 0, .14]) for x in np.linspace(-.95, .95, 20)]); tube(P, .035, gold); [ball(q, .075, gem('#7a3cc8')) for q in (P[0], P[-1])]
    ch = lambda g: (lambda x, z: (x, z) if abs(x) < .13 + .25 * max(0, -z - 1.02) and z < -.92 else None)(g.uniform(-.25, .25), g.uniform(-1.3, -.85)); beard(f, ch, lambda x, z: 1.05 - 2.6 * abs(x), '#0f0c11', 2600, lambda p, t: np.array([-p[0] * .8, -.35 + .5 * t, -1.]), wob=.03, steps=14)
    mou = lambda g: (lambda x, z: (x, z) if abs(z + .575 + .16 * abs(x)) < .024 and abs(x) > .03 else None)(g.uniform(-.27, .27), g.uniform(-.68, -.5)); beard(f, mou, lambda x, z: .16 + 1.35 * abs(x) ** 1.1, '#0f0c11', 1300, lambda p, t: np.array([np.sign(p[0]) * (1.0 - .6 * t), -.4 + .3 * t, -.32 - .55 * t]), wob=.01, steps=12)
    lights(cam, key='#fff0dc', rim='#b79cff', rim2='#8f7bff'); return cam
def zhouyu():
    S = mk(MAN, **{'head/head-oval': .3, 'chin/chin-width-decr': .5, 'chin/chin-triangle': .6, 'macrodetails/universal-male-young-maxmuscle-averageweight': .5, 'macrodetails/universal-male-young-averagemuscle-averageweight': .5, 'cheek/*-cheek-bones-incr': .3, **eyex(smile=.45, up=.3)}); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), 6)], 'head': [((0, 1, 0), 12), ((1, 0, 0), 5), ((0, 0, 1), 5)]}
    b.arm(rest, 'L', (1.7, -3.55, 2.7), (4.1, -4.9, .3), shaft=(.86, .50, .05), palm=(-.45, .75, .5), ps=pose); b.arm(rest, 'R', (-2.9, -5.8, 1.2), (-4.2, -4.4, -.6), ps=pose, curl=.5)
    cam = shot(22, 1, look=(0, 0, -1.24)); f, w, H = person(S, pose, cam, skin='#eab38d', lip='#c0605a', iris=['#1a0806', '#6a2c14', '#d08a4a'], bigger=.20, rug=0.2); f.lashes(L=.038, low=0, n=50, thick=.0036); f.liner(w=.009, wing=.05); f.brows([(.14, .17, .7), (.40, .25, .95), (.58, .285, .7), (.70, .25, .2)], '#2a1512', w=.044, L=.14)
    gold, red = GOLD(), cloth('#a51c26', '#e8b85c', 'flame', .40, gold=True, wrinkle=.6, name='red'); plate_ = metal('#e3b45a', '#3a1206', .24, 'flame', .45, .05, enamel='#7a1018', gold='#f2cf80', name='pl')
    robe(w, cloth('#b3222c', '#8e1720', 'lotus', .34, wrinkle=.9), .11, .11); collar(w, cloth('#f3e9d8', '#d8b878', 'scroll', .8, gold=True), cloth('#fbf7ee'), gold, off=.20, width=.32, back=.18, cross=-2.75)
    P = w.panel(lambda t: 72 - 34 * t ** 2, -4.7, -2.75, plate_, .30, .05, bulge=.05); [tube(q, .035, gold) for q in (P[0], P[-1], P[:, 0], P[:, -1])]; w.mirror(0, -3.65, .46, metal('#f0c66a', '#3a1206', .2, name='m'), gold, .40, gem('#c4242a')); w.lames(lambda t: 80, -5.6, -4.5, metal('#d9ae5a', '#2a1606', .28, name='l'), cloth('#8a1720'), off=.20)
    w.shoulder('R', 4, [plate_], gold, 1.18, off=.42, drop=.34, flare=.22, point=.2, studs=gold); w.vambrace('R', plate_, gold); w.bell('L', red, r0=.64, r1=1.05, droop=1.3, trim=gold); w.cape(cloth('#8d141d', '#d9a64a', 'flame', .4, gold=True, wrinkle=.5), wind=(-1.5, .9, .3), top=.32)
    g = grip(w, 'L'); d = N(np.array([[.86, -.05, .50]]))[0]; jade = plain('#3f9a72', .14, coat=1., sss=.4); P = shaft(g - d * 2.9, g + d * 1.5, .10, jade); [tube(P[i:i + 2], .115, gold) for i in (0, 12, 24, 37)]; tassel(g + d * 1.35, '#c02a2a', 1200, 1.2, .07, wind=(-.2, 0, 0)); [ball(g - d * (1.0 + .28 * i) + np.array([.04, -.10, .06]), .036, plain('#0a1a12', .8)) for i in range(5)]
    h = Hair(f, [w.tb]); knot = (0, 1.5, 1.18); h.cap(knot, 6500, puff=.05); fl = lambda p, t: N(np.array([[-.75 - .3 * math.sin(t * 6), .35, -.80]]))[0]; tail(h, f, knot, 15, 5.0, fl, 300); mane(h, f, 7, 4.4, 260, rows=2, wind=-.7); fringe(h, f, [(10, 1.9, .9), (0, 1.5, -.5), (-16, 2.2, -.85), (24, 2.8, .6), (-32, 3.0, -.6), (46, 4.0, .2), (-48, 4.2, -.35), (62, 3.6, .1), (-62, 3.6, -.3)], 360, .13); h.done('#2e1510', rnd=.35)
    F = H.fr((0, knot[1] - .12, knot[2] + .02), 6); lathe([(.22, -.08), (.30, .0), (.27, .14), (.31, .26), (.24, .28)], F, plate_, thick=.02, sub=1)
    for x, z in ((0, .85), (.15, .66), (-.15, .66), (.28, .44), (-.28, .44)): spearhead(F[:3, 3] + F[:3, :3] @ np.array([x * .8, -.27, .16]), F[:3, :3] @ np.array([x * 1.6, -.10, 1.]), z * .85, .085, gold, tuple(F[:3, :3] @ np.array([x, -1, 0])))
    ball(F[:3, 3] + F[:3, :3] @ np.array([0, -.31, .12]), .085, gem('#d02020'), (1, .6, 1.3)); lights(cam, key='#ffe6c8', rim='#ff9a5a', rim2='#ffb870', side=-1); return cam
WOMAN = {'macrodetails/asian-female-young': .6, 'macrodetails/caucasian-female-young': .4, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1, 'eyes/*-eye-scale-incr': .9, 'eyes/*-eye-height2-incr': .5, 'chin/chin-triangle': .4, 'nose/nose-scale-horiz-decr': .5, 'nose/nose-scale-vert-decr': .2, 'nose/nose-point-up': .3, 'mouth/mouth-scale-horiz-decr': .15, 'cheek/*-cheek-volume-incr': .15}
def sunshangxiang():
    S = mk(WOMAN, **eyex(smile=.4, up=.4, down=.3)); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), -5)], 'head': [((0, 1, 0), -10), ((1, 0, 0), 2), ((0, 0, 1), -4)]}
    b.arm(rest, 'L', (2.25, -3.5, 2.5), (3.8, -4.6, .2), shaft=(.20, .97, .10), palm=(-.9, .2, .4), ps=pose); b.arm(rest, 'R', (-2.6, -5.4, 1.2), (-3.6, -4.2, -.6), ps=pose, curl=.7)
    cam = shot(-16, 0, look=(0, 0, -1.35), lens=200); f, w, H = person(S, pose, cam, smooth=60, skin='#f2bd9a', lip='#cf4a48', blush='#ea8468', shadow='#c8603e', iris=['#1c0a06', '#7a3a16', '#e0a050'], bigger=.26); f.lashes(L=.065, low=.12, n=60); f.liner(w=.011, wing=.09); f.brows([(.16, .23, .6), (.38, .275, .75), (.58, .285, .55), (.70, .25, .15)], '#331412', w=.034, L=.11)
    gold, red = GOLD(), cloth('#c22a30', '#eebf66', 'scroll', .42, gold=True, wrinkle=.6, name='red'); pl = metal('#e6b95e', '#3a1206', .22, 'scroll', .5, .05, enamel='#9a1a22', gold='#f4d48a', name='pl')
    robe(w, cloth('#c8373a', '#e2645a', 'lotus', .34, wrinkle=.9), .09, .11); collar(w, cloth('#fff0d8', '#e0b868', 'scroll', .9, gold=True), cloth('#fffaf0'), gold, width=.25, off=.17, back=.12, cross=-2.5)
    P = w.panel(lambda t: 70 - 34 * t ** 2, -4.6, -2.7, pl, .24, .05, bulge=.03); [tube(q, .032, gold) for q in (P[0], P[-1], P[:, 0], P[:, -1])]; w.mirror(0, -3.35, .34, metal('#f4d48a', '#3a1206', .2, name='m'), gold, .34, gem('#d8302c')); w.lames(lambda t: 80, -5.6, -4.4, metal('#dcae58', '#2a1606', .26, name='l'), cloth('#8a1720'), pw=.18, ph=.3, off=.16)
    for k in 'LR': w.shoulder(k, 3, [pl], gold, .98, off=.40, drop=.34, flare=.22, point=.3, studs=gold); w.vambrace(k, pl, gold, off=.08)
    g = grip(w, 'L'); up = N(np.array([[.20, -.10, .97]]))[0]; bk = N(np.array([[.55, .8, 0.]]))[0]; t = np.linspace(-1, 1, 90); cv = .95 * np.abs(t) ** 1.7 - .55 * np.clip((np.abs(t) - .78) / .22, 0, 1) ** 1.6; B = g + up * (t * 3.7)[:, None] + bk * cv[:, None]; tube(B, .10 * np.interp(np.abs(t), [0, .1, .15, .9, 1], [1.1, 1.1, .95, .55, .4]), plain('#5a1a14', .25, coat=.8)); [tube(B[i:j], .115 * k, gold) for i, j, k in ((37, 40, 1.05), (50, 53, 1.05), (20, 22, .85), (68, 70, .85), (1, 4, .6), (86, 89, .6))]; tube(np.array([B[2], B[2] * .5 + B[-3] * .5, B[-3]]), .012, plain('#fff4dc', .5))
    q0 = np.array([-1.0, 1.15, -1.7]); dq = N(np.array([[-.45, .05, 1.]]))[0]; tube(np.array([q0 - dq * 3, q0]), .30, leather('#6a2418')); 
    for i in range(6): a = q0 + np.array([math.cos(i) * .16, math.sin(i) * .16, 0]); e = a + dq * (.9 + .12 * (i % 3)); tube(np.array([a, e]), .022, plain('#c9a067', .5)); [feather(frame(e - dq * .62, (math.cos(i + s_ * 2.1), math.sin(i + s_ * 2.1), 0), dq), .58, .11, '#f7efe0', '#c22a30', k=60, seed=i) for s_ in range(2)]
    h = Hair(f, [w.tb]); knot = (0, 1.6, 1.14); h.cap(knot, 6500, puff=.05); fl = lambda p, t: N(np.array([[.60 + .35 * math.sin(t * 6.5), .42, -.85]]))[0]; tail(h, f, knot, 20, 5.6, fl, 320); fringe(h, f, [(8, 1.05, .35), (-6, 1.0, -.25), (20, 1.25, .5), (-20, 1.25, -.5), (34, 1.8, .4), (-34, 1.8, -.4), (50, 3.0, .15), (-50, 3.0, -.15), (62, 3.4, .1), (-62, 3.4, -.1)], 330, .13); h.done('#4a1420', rnd=.4)
    F = H.fr((0, knot[1] + .04, knot[2] + .03), -38); lathe([(.24, -.10), (.30, -.02), (.27, .12), (.32, .22), (.25, .24)], F, pl, thick=.02, sub=1)
    for x, z in ((0, .62), (.17, .46), (-.17, .46)): p = H.on(x * 60, .92, .12); spearhead(f.world(p), f.world([x * 1.2, .35, 1.]), z * .8, .085, gold, tuple(f.world([x, -1, .3])))
    ball(f.world(H.on(0, .93, .16)), .08, gem('#d8302c'), (1, .6, 1.3)); rim = lambda a: .82 + .02 * math.cos(math.radians(a)) - .12 * (1 - math.cos(math.radians(a))) / 2; H.band(rim, lambda a: rim(a) + .10, gold, .12, tr=.012)
    for sg in (1, -1): p = f.world([sg * .82, .95, -.42]); ball(p, .055, gold); ball(p - np.array([0, 0, .16]), .075, gem('#d8302c'), (1, 1, 1.4)); tassel(p - np.array([0, 0, .24]), '#e8b85c', 300, .4, .03)
    w.cape(cloth('#8f1a24', '#e0aa50', 'scroll', .4, gold=True, wrinkle=.5), wind=(1.2, .8, .2), top=.3, spread=2.2); lights(cam, key='#ffecd2', rim='#ffb27a', rim2='#ffc9a0'); return cam
def lvbu():
    S = mk(MAN, **{'macrodetails/asian-male-young': .4, 'macrodetails/caucasian-male-young': .6, 'macrodetails/universal-male-young-maxmuscle-averageweight': 1.15, 'macrodetails/universal-male-young-averagemuscle-averageweight': 0, 'head/head-rectangular': .3, 'chin/chin-triangle': .2, 'chin/chin-width-decr': 0, 'cheek/*-cheek-bones-incr': .7, 'cheek/*-cheek-volume-decr': .9, 'neck/neck-scale-horiz-incr': .9, **eyex(slit=.22, up=.9, down=1.15, press=.5), 'expression/units/asian/mouth-depression': .4, 'expression/units/asian/nose-compression': .35, 'expression/units/asian/nose-left-dilatation': .5, 'expression/units/asian/nose-right-dilatation': .5}); rest = b.shape(S); pose = {'neck01': [((0, 1, 0), 5)], 'head': [((0, 1, 0), 9), ((1, 0, 0), 7)]}
    b.arm(rest, 'L', (2.75, -3.8, 1.9), (4.7, -5.0, -.2), shaft=(.06, .99, .05), palm=(-.8, .05, .6), ps=pose); b.arm(rest, 'R', (-3.0, -5.9, 1.2), (-4.7, -4.4, -.6), ps=pose, curl=1)
    cam = shot(15, -3); f, w, H = person(S, pose, cam, skin='#c98f6c', lip='#8f4c42', blush='#a8583e', iris=['#1a0202', '#8a140c', '#ff5a34'], bigger=.12, scalp_='#1a181f', rug=.7); f.lashes(L=.038, low=0, n=50, thick=.0036); f.liner(w=.011, wing=.05); f.brows([(.12, .10, .9), (.38, .23, 1.15), (.62, .36, .95), (.82, .42, .4)], '#121016', w=.058, L=.18)
    gold, blk = metal('#d9a24a', '#2a1206', .26, name='g'), metal('#4a4a56', '#08080c', .30, 'flame', .42, .06, enamel='#16161d', gold='#b8342a', name='blk'); red = cloth('#9a1418', wrinkle=.8, name='red'); st = metal('#5c5c68', '#08080c', .28, name='st')
    robe(w, cloth('#1c1a22', wrinkle=.8), .11, .10); w.lames(lambda t: 88, -5.6, -3.2, st, cloth('#a31a1a'), pw=.23, ph=.36, off=.20, kind='point'); P = w.panel(lambda t: 78 - 36 * t ** 2, -4.3, -2.0, blk, .28, .06, bulge=.06); [tube(q, .042, gold) for q in (P[0], P[-1], P[:, 0], P[:, -1])]
    q, n = w.at(0, -3.0, .40); F = frame(q, n, [0, 0, 1]); lathe([(.001, .22), (.16, .20), (.24, .10), (.40, .11), (.52, .02), (.56, -.05)], F, metal('#d9a24a', '#2a1206', .24, 'flame', .9, .06, name='bz'), n=40); ball(q + n * .2, .15, gem('#c01414', .3)); 
    for a in np.linspace(0, 6.28, 8, endpoint=False): d = np.array([math.sin(a), 0, math.cos(a)]); d = N((d - n * (d @ n))[None])[0]; lathe([(.075, 0), (.05, .14), (.003, .30)], frame(q + d * .50 + n * .02, d), gold, n=14)
    for a in (-34, 34): w.band([(a * 3.0, -1.25), (a * 1.8, -1.45), (a * 1.1, -2.1)], .42, blk, .30, trim=gold)
    w.scarf(cloth('#6a1016', wrinkle=.6))
    for k in 'LR':
        rg, (top, ax, out, _) = w.shoulder(k, 4, [blk], gold, 1.42, off=.44, drop=.32, flare=.34, point=.4); 
        for th, zz, l in ((.0, .40, 1.0), (.62, .52, .78), (-.62, .52, .78)): d = N((out * math.cos(th) + np.cross(ax, out) * math.sin(th) - ax * .75)[None])[0]; p = top + ax * zz + N((out * math.cos(th) + np.cross(ax, out) * math.sin(th))[None])[0] * .84; t = np.linspace(0, 1, 14)[:, None]; tube(p + d * l * t - ax * .35 * l * t ** 2, .13 * (1 - np.linspace(0, 1, 14) * .97), gold)
        w.vambrace(k, blk, gold)
    w.gorget(blk, gold, r=.92, h=.62, flare=.42, open_=42, z=-.42, back=.30); w.cape(cloth('#8c1014', '#2a0a0c', 'flame', .4, wrinkle=.6), wind=(-1.4, 1.0, .4), top=.40, spread=2.9)
    g = grip(w, 'L'); d = N(np.array([[.06, -.05, .99]]))[0]; shaft(g - d * 6, g + d * 3.4, .11, plain('#1a1216', .3, coat=.6)); steel = metal('#cfd5dc', '#20242a', .15, name='bl'); p = g + d * 3.0; spearhead(p, d, 2.0, .26, steel, (.3, -1, 0)); F = frame(g + d * 2.5, (.3, -1, 0), d); t = np.linspace(0, 1, 34); y = -.85 + 1.9 * t; blade(np.vstack([np.c_[-.62 - .34 * np.sin(t * math.pi), y], np.c_[-.55 - .02 * np.sin(t * math.pi) * -6, y][::-1]]), .05, steel, F)
    for yy in (-.25, .45): tube(np.array([[0, yy, 0], [-.55, yy, 0]]) @ F[:3, :3].T + F[:3, 3], .055, gold)
    lathe([(.12, -.4), (.20, -.3), (.16, 0), (.22, .2), (.13, .4)], frame(p, d), gold, sub=1); tassel(g + d * 1.7, '#a31414', 1800, 1.0, .13, wind=(-.3, 0, 0))
    h = Hair(f, [w.tb]); h.cap((0, 1.7, 1.2), 5200); mane(h, f, 10, 5.0, 300, rows=3, wind=-.55, wide=.26); fringe(h, f, [(12, 1.35, .7), (-10, 1.35, -.7), (30, 2.2, .5), (-30, 2.2, -.5), (50, 3.6, .3), (-50, 3.8, -.3), (62, 3.6, .2), (-62, 3.8, -.3)], 330, .12); h.done('#23222b', rnd=.35)
    rim = lambda a: .72 - .10 * math.cos(math.radians(a)) ** 8 - .20 * (1 - math.cos(math.radians(a))) / 2 - .10 * max(0, math.sin(math.radians(abs(a))) ** 4); H.band(rim, lambda a: rim(a) + .24 + .26 * max(0, math.cos(math.radians(a))) ** 6, blk, .13, trim=gold, tr=.03); ball(f.world(H.on(0, .92, .22)), .11, gem('#c01414', .3), (1, .6, 1.4))
    for sg in (1, -1):
        t = np.linspace(0, 1, 26); p0 = H.on(sg * 26, .92, .16); X = np.stack([p0[0] + sg * (.48 * np.sin(t * 1.9) + .06 * t), p0[1] - .20 * np.sin(t * 2.6) + .45 * t ** 2, p0[2] + .20 * t + .62 * t ** 1.7], 1); tube(f.world(X), .115 * (1 - t * .96), gold); [tube(f.world(X[i:i + 2]), .125 * (1 - t[i] * .96), st) for i in (3, 6, 9, 12)]
    lights(cam, key='#ffe0c8', rim='#ff5a4a', rim2='#ff8a6a', side=-1); return cam
IDOL = mk(WOMAN, **{'breast/female-young-averagemuscle-averageweight-mincup-averagefirmness': 1.2, 'macrodetails/asian-female-young': .75, 'macrodetails/caucasian-female-young': .25, 'chin/chin-triangle': .6, 'chin/chin-width-decr': .45, 'nose/nose-scale-horiz-decr': .7, 'nose/nose-scale-vert-decr': .45, 'nose/nose-point-up': .5, 'nose/nose-hump-decr': .4, 'nose/nose-volume-decr': .4, 'mouth/mouth-scale-horiz-decr': .1, 'mouth/mouth-upperlip-volume-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .3, 'cheek/*-cheek-volume-incr': .25, 'neck/neck-scale-horiz-decr': .5, 'torso/torso-scale-horiz-decr': .25})
def satin(col, rough=.46, coat=.10, wrinkle=.5, name='satin', col2=None):
    M = Mat(name); g = M.n('TexCoord'); o = g.outputs['Object']; mp = M.n('Mapping'); mp.inputs['Scale'].default_value = (1.3, 1.3, .55); M.l(o, mp.inputs[0]); nrm = M.bump(M.noise(2.0, 3, .5, mp.outputs[0]), wrinkle, .14); nrm = M.bump(M.noise(80, 2, .5, o), .08, .006, nrm); ao = M.n('AmbientOcclusion'); ao.inputs['Distance'].default_value = .5; base = M.mix(M.ramp(ao.outputs[1], [(.1, 1.), (.7, 0.)]), s.lin(col), tuple(x * .22 for x in s.lin(col)[:3]) + (1,)); M.l(base, M.p.inputs['Base Color']); M.l(nrm, M.p.inputs['Normal']); M.set(Roughness=rough, Coat_Weight=coat, Coat_Roughness=.18, Sheen_Weight=.3); return M.m
def chrome(col='#e6e9f4', r=.12): return plain(col, r, 1., name='chrome')
def star2d(r=1., k=.46, n=5, pts=8): 
    a = np.linspace(0, 2 * np.pi, n * 2, endpoint=False); q = np.stack([np.sin(a), np.cos(a)], 1) * np.where(np.arange(n * 2) % 2 == 0, r, r * k)[:, None]; return q
def heart2d(r=1.): t = np.linspace(0, 2 * np.pi, 40, endpoint=False); return np.stack([16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t) + 2.5], 1) / 16 * r
def badge(F, pts, th, mat, puff=.6):
    # a little cushion of any outline
    F = np.asarray(F, float); K = np.array([1.0, .93, .78, .5, .02]); Z = np.array([0, .55, .85, 1.0, 1.05]) * th; V = np.stack([np.c_[pts * k, np.full(len(pts), z)] for k, z in zip(K, Z)], 1); V = np.concatenate([V, V[:1]], 0); return sheet(V @ F[:3, :3].T + F[:3, 3], mat, sub=1, name='badge')
def loop(w, z, off, r, mat, n=60, dz=None): P = np.array([w.at(a, z + (dz(a) if dz else 0), off)[0] for a in np.linspace(-180, 180, n, endpoint=False)]); P = P * .5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .25; tube(P, r, mat, close=True); return P
ARMS = ('upperarm', 'lowerarm', 'shoulder', 'clavicle')
def tee(w, mat, neck=None, off=.29, half=32):
    # the top under a jacket: a front piece, plus a neck when it has one
    w.panel(lambda t: half + 16 * t, -5.7, w.neck[2] + .02, mat, off, .02, nu=61, nv=61, smooth=8)
    if neck is not None: P = np.stack([np.array([w.at(a, w.neck[2] + t, .07 + .02 * math.sin(t * 9))[0] for a in np.linspace(-180, 180, 73)]) for t in np.linspace(-.12, neck, 9)], 1); sheet(P, mat, .03, None, 1, name='neck')
def jacket(w, body_, sleeve, trim, open_=(20, 34), z=(-5.7, None), off=.42, cuff=None, stripes=(), zip_=None, puff=.22, fold=.07):
    zt = w.neck[2] + .06 if z[1] is None else z[1]
    w.cloth(lambda n: n.startswith(TORSO), body_, 24, .06, 0, sub=2); w.cloth(lambda n: n.startswith(('spine01', 'spine02', 'spine03', 'breast', 'clavicle', 'shoulder', 'upperarm')), body_, 16, .07, 0, sub=2); w.cloth(lambda n: n.startswith(ARMS), sleeve, 5, puff, fold, sub=3, seed=2)
    for sg in (1, -1):
        P = np.zeros((41, 40, 3)); U = np.zeros((41, 40, 2))
        for j, t in enumerate(np.linspace(0, 1, 40)):
            op = open_[0] + (open_[1] - open_[0]) * t; zz = z[0] + (zt - z[0]) * t
            for i, a in enumerate(np.linspace(op, 112, 41)): q, n = w.at(sg * a, zz + .16 * (a / 112) ** 2 * t, 0); P[i, j] = q + n * (off * (1 - .42 * (i / 40) ** 2) + .025 * math.sin(a * .12 + t * 9) * (1 - t)); U[i, j] = (a * .03, zz)
        for _ in range(3): Q = P.copy(); Q[1:-1] = P[1:-1] * .5 + (P[2:] + P[:-2]) * .25; P = Q; Q = P.copy(); Q[:, 1:-1] = P[:, 1:-1] * .5 + (P[:, 2:] + P[:, :-2]) * .25; P = Q
        sheet(P, body_, .06, U, 1, flip=(sg < 0), name='flap'); tube(P[0], .036, trim); zip_ and tube(P[0] + np.array([-sg * .045, -.035, 0]), .018, zip_)
    for k in 'LR':
        E, W_, S_ = w.el[k], w.wr[k], w.sh[k]; ax = N((W_ - E)[None])[0]; L = np.linalg.norm(W_ - E); rr = lambda t: .30 + puff + .16 * (1 - t); F = frame(E, ax, [0, 1, .2]); lathe([(rr(.86), L * .80), (rr(.9) - .04, L * .85), (.40, L * .90), (.40, L * 1.0), (.37, L * 1.03)], F, cuff or trim, n=48, thick=.05, sub=1)
        for t in stripes: r = rr(t) + .07; A = np.linspace(0, 2 * np.pi, 48, endpoint=False); lathe([(r + .015, L * t - .055), (r + .03, L * t), (r + .01, L * t + .055)], F, trim, n=48, thick=.02)
def mic(p, d, col, ring_, r=.13, L=1.3):
    F = frame(p, d); lathe([(.001, -L), (r * .72, -L), (r * .82, -L * .6), (r, 0), (r * 1.25, .12), (r * 1.30, .22)], F, plain(col, .22, coat=1., metallic=.2), n=40); t = np.linspace(0, 2 * np.pi, 40, endpoint=False); tube(np.stack([np.sin(t) * r * 1.34, -np.cos(t) * r * 1.34, np.full(40, .20)], 1) @ F[:3, :3].T + F[:3, 3], .035, plain(ring_, .3, glow=2.5), close=True)
    M = Mat('grille'); v = M.n('TexVoronoi'); v.inputs['Scale'].default_value = 26; M.l(M.n('TexCoord').outputs['Object'], v.inputs[0]); M.l(M.ramp(v.outputs[0], [(.2, '#2a2a33'), (.55, '#d9dce8')]), M.p.inputs['Base Color']); M.l(M.bump(v.outputs[0], .8, .02), M.p.inputs['Normal']); M.set(Metallic=1., Roughness=.3); ball(F[:3, 3] + F[:3, 2] * .46, r * 1.75, M.m, (1, 1, 1.05))
def headset(f, col, side=1): p0 = f.world([side * .80, .95, -.05]); P = np.array([p0, f.world([side * .84, .55, -.30]), f.world([side * .74, .02, -.62]), f.world([side * .46, -.34, -.80])]); t = np.linspace(0, 1, 30); q = np.array([(1 - x) ** 3 * P[0] + 3 * x * (1 - x) ** 2 * P[1] + 3 * x * x * (1 - x) * P[2] + x ** 3 * P[3] for x in t]); tube(q, .020, plain(col, .3, coat=.6)); ball(P[-1], .062, plain('#22202a', .9)); ball(p0, .11, plain(col, .3, coat=.8), (.6, 1, 1.2))
def earring(f, col, L=.0, kind='ball'):
    for sg in (1, -1):
        p = f.world([sg * .80, .93, -.40]); ball(p, .045, chrome(col)); 
        if kind == 'hoop': t = np.linspace(0, 2 * np.pi, 36, endpoint=False); tube(p + np.stack([np.zeros(36), np.sin(t) * .17, np.cos(t) * .17 - .19], 1), .022, chrome(col), close=True)
        if kind == 'star': badge(frame(p + np.array([0, -.03, -.22]), (sg * .4, -1, 0), (0, 0, 1)), star2d(.13), .04, chrome(col))
        if kind == 'heart': badge(frame(p + np.array([0, -.03, -.20]), (sg * .4, -1, 0), (0, 0, 1)), heart2d(.11), .05, plain(col, .1, coat=1))
def stagelights(cam, a, c, key='#ffeee2', k=1.45): 
    c_ = np.array(cam, float); d = N(-c_[None])[0]; r = N(np.cross(d, [0, 0, 1.])[None])[0]; u = np.cross(r, d); at = lambda x, y, z: tuple(r * x + u * y - d * z)
    s.world('#b8a8c8', .30, glossy=3., hot='#ffe9ff', low='#3a2a5a'); s.area(at(-5, 5, 10), (0, 0, -1), 4, 1500 * k, key); s.area(at(5, 1, 10), (0, 0, -1.5), 7, 330 * k, '#ffe6ee'); s.area(at(7, 3.5, -7), (0, 0, -1.2), 2.4, 1700 * k, a, 8); s.area(at(-7.5, 3, -7.5), (0, 0, -1.5), 2.4, 1500 * k, c, 8); s.area(at(0, -7, 7), (0, 0, -1), 5, 200 * k, '#ffb8cc')
OPEN = {f'expression/units/asian/eye-{e}-opened-up': .55 for e in ('left', 'right')}
SMILE = {**eyex(smile=.6, up=.25), **OPEN}
def idol_person(extra, pose, cam, **k): 
    kw = dict(smooth=110, skin='#ffc4a2', lip='#e8506a', blush='#ff7a84', shadow='#e88a98', bigger=.60, eye=.13, headscale=.32, contour=.18, rough=.42, glow=.20, spark=.036, liner='#2a1420', toony=1.); kw.update(k); return person(mk(IDOL, **extra), pose, cam, **kw)
def tang():
    ex = dict(SMILE); S = mk(IDOL, **ex); rest = b.bighead(b.shape(S), .32); pose = {'neck01': [((0, 1, 0), 5)], 'head': [((0, 1, 0), 8), ((0, 0, 1), -9), ((1, 0, 0), 2)]}
    b.arm(rest, 'R', (-1.55, -1.75, 2.3), (-3.3, -4.2, .9), shaft=(.92, .1, .2), palm=(.05, -.12, 1.), ps=pose, fingers={2: (.03, 9), 3: (.03, -9), 4: (1.0, 0), 5: (1.0, 0)}); b.arm(rest, 'L', (2.3, -5.4, 1.2), (3.4, -4.3, -.4), ps=pose, curl=.5)
    cam = shot(12, 0, look=(0, 0, -1.3)); f, w, H = idol_person(ex, pose, cam, iris=['#4a1238', '#c23a8a', '#ffb0de']); f.lashes('#2a1020', L=.036, low=.0, n=44, thick=.012, only=.0); f.liner('#2a1020', w=.034, wing=.17); f.brows([(.17, .30, .6), (.38, .355, .8), (.57, .35, .6), (.68, .31, .2)], '#b8607e', w=.036, L=.11)
    pink, white, hot = satin('#ff7fb2'), satin('#fff6fa', .45, .2), plain('#ff3d8b', .25, coat=.8); tee(w, cloth('#ff9fc6', '#ffd3e4', 'meander', .5, wrinkle=.3), .55); jacket(w, white, pink, hot, open_=(24, 38), stripes=(.55, .68), zip_=chrome()); w.gorget(pink, hot, r=.78, h=.34, flare=.20, open_=38, z=-.16, back=.10)
    q, n = w.at(4, -3.3, .33); badge(frame(q, n, [0, 0, 1]), heart2d(.40), .16, plain('#fff4f8', .2, coat=1)); loop(w, w.neck[2] + .42, .13, .035, hot); ball(w.at(0, w.neck[2] + .30, .20)[0], .07, chrome('#ffd0e4'))
    h = Hair(f, [w.tb]); fr = [(6, 1.0, .25), (-4, .98, -.2), (16, 1.05, .35), (-14, 1.05, -.35), (28, 1.35, .45), (-26, 1.35, -.45), (44, 2.5, .15), (-44, 2.5, -.15), (60, 3.0, .1), (-60, 3.0, -.1)]
    for sg in (1, -1):
        kn = (sg * .98, 1.15, .88); h.cap(kn, 4200, zone=lambda p, sg=sg: p[0] * sg > -.03, puff=.05); tail(h, f, kn, 14, 4.6, lambda p, t, sg=sg: N(np.array([[sg * (.62 - .9 * t + .5 * math.sin(t * 9)), .05, -.75 - .5 * t]]))[0], 300, wide=.24, thin=.16, up=(.2, .5), sway=.4, wave=.05)
        c = f.world([sg * 1.0, 1.08, .95]); F = H.fr((sg * 1.02, .98, .98), 0, 0)
        for s2 in (1, -1): P = np.array([[s2 * (.05 + .42 * math.sin(t)), -.04 * math.sin(t * 2), .20 * math.sin(2 * t) * 1.0 + .05 * s2 * 0] for t in np.linspace(0, math.pi, 24)]); X = np.array([0, .15, 0]); sheet(np.stack([(P - X) @ F[:3, :3].T + F[:3, 3], P @ F[:3, :3].T + F[:3, 3], (P + X) @ F[:3, :3].T + F[:3, 3]], 1), hot, .03, None, 1)
        ball(F[:3, 3], .10, hot)
    fringe(h, f, fr, 420, .15); h.done('#d8306e', rnd=.18, tip='#ff7fb0', rough=.26); earring(f, '#ff4d94', kind='heart'); headset(f, '#ffffff', 1); stagelights(cam, '#ff5cc0', '#6fb8ff'); return cam
def xing():
    ex = dict(SMILE); S = mk(IDOL, **ex); rest = b.bighead(b.shape(S), .32); pose = {'neck01': [((0, 1, 0), -5)], 'head': [((0, 1, 0), -9), ((0, 0, 1), 6)]}
    b.arm(rest, 'L', (1.35, -2.55, 2.4), (3.4, -4.6, .5), shaft=(-.55, .80, .15), palm=(-.75, -.45, .1), ps=pose); b.arm(rest, 'R', (-2.4, -5.4, 1.2), (-3.4, -4.3, -.4), ps=pose, curl=.5)
    cam = shot(-14, 0, look=(0, 0, -1.3)); f, w, H = idol_person(ex, pose, cam, iris=['#0c2450', '#2f7fd8', '#a8e4ff'], shadow='#8fb4ee'); f.lashes('#1c1420', L=.036, low=.0, n=44, thick=.012, only=.0); f.liner('#1c1420', w=.034, wing=.17); f.brows([(.17, .30, .6), (.38, .35, .8), (.57, .345, .6), (.68, .305, .2)], '#b98a48', w=.034, L=.11)
    blue, navy, gold = satin('#2f7be0'), satin('#1c3f8f'), chrome('#ffd76a', .16); tee(w, cloth('#ffffff', wrinkle=.3), .38); jacket(w, blue, blue, gold, open_=(20, 34), stripes=(.6, .72), cuff=navy); w.gorget(navy, gold, r=.78, h=.42, flare=.26, open_=36, z=-.16, back=.14)
    for sg in (1, -1):
        for i in range(4): q, n = w.at(sg * (30 + i * 1.5), -2.5 - i * .62, .47); badge(frame(q, n, [0, 0, 1]), star2d(.13), .05, gold)
        S_ = w.sh['L' if sg > 0 else 'R']; 
        for i in range(3): t = np.linspace(0, 1, 30); a = S_ + np.array([-sg * .45, -.50, .62]); e = S_ + np.array([sg * .72, -.12, .02 - i * .20]); P = a + (e - a) * t[:, None] + np.stack([sg * .32 * np.sin(t * math.pi), -.30 * np.sin(t * math.pi), -.30 * np.sin(t * math.pi) + .22 * np.sin(t * math.pi) * 1.8], 1); tube(P, .032, gold)
    g = grip(w, 'L'); mic(g + N(np.array([[-.55, -.15, .80]]))[0] * .55, N(np.array([[-.55, -.15, .80]]))[0], '#1c3f8f', '#7fe0ff')
    h = Hair(f, [w.tb]); h.cap((0, 2.0, .2), 5200, puff=.04); mane(h, f, 12, 5.0, 300, rows=3, curl=.55, wide=.24, span=(98, 262), el=(48, -15), wave=.05); fringe(h, f, [(14, 1.0, .5), (26, 1.25, .5), (2, 1.05, -.5), (-10, 1.15, -.55), (-22, 1.35, -.5), (40, 2.6, .25), (-38, 2.7, -.25), (54, 4.2, .15), (-54, 4.2, -.15), (64, 4.4, .1), (-64, 4.4, -.1)], 420, .16); h.done('#a8701f', rnd=.25, tip='#e0a848', rough=.26)
    p = H.on(-40, .62, .22); badge(H.fr(p, 0, 0) @ np.array([[.8, 0, -.6, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 1]]) if 0 else frame(f.world(p), f.world(np.array(p) - [0, .95, .4]), f.world([.3, 0, 1])), star2d(.24), .09, gold); p = H.on(-54, .44, .22); badge(frame(f.world(p), f.world(np.array(p) - [0, .95, .3]), f.world([-.2, 0, 1])), star2d(.15), .07, plain('#ffffff', .1, coat=1, glow=.3)); earring(f, '#ffd76a', kind='star'); stagelights(cam, '#a9b4ff', '#e08bff'); return cam
def fei():
    ex = {**eyex(smile=.45, up=.6, down=.30), **OPEN, 'macrodetails/caucasian-female-young': .4, 'cheek/*-cheek-bones-incr': .4}; S = mk(IDOL, **ex); rest = b.bighead(b.shape(S), .32); pose = {'neck01': [((0, 1, 0), 6)], 'head': [((0, 1, 0), 9), ((1, 0, 0), -3), ((0, 0, 1), 5)]}
    b.arm(rest, 'R', (-1.15, -2.35, 2.5), (-3.6, -3.9, .8), shaft=(.62, .72, .25), palm=(.6, -.6, .1), ps=pose); b.arm(rest, 'L', (2.5, -5.3, 1.3), (3.6, -4.2, -.4), ps=pose, curl=.8)
    cam = shot(15, -2, look=(0, 0, -1.3)); f, w, H = idol_person(ex, pose, cam, skin='#c98a63', lip='#a8443e', blush='#d06a50', shadow='#4f8f6e', iris=['#1a0e06', '#8a5320', '#ffc870'], bigger=.38); f.lashes('#140c10', L=.036, low=.0, n=44, thick=.012, only=.0); f.liner('#140c10', w=.034, wing=.17); f.brows([(.16, .26, .7), (.38, .345, .85), (.58, .38, .7), (.72, .35, .2)], '#1c1218', w=.038, L=.12)
    blk, grn, sil = satin('#1b1a22', .30, .6), satin('#27c986', .35), chrome(); neon = plain('#4dffb0', .3, glow=1.6); tee(w, cloth('#efeff2', wrinkle=.3), .20); jacket(w, blk, grn, sil, open_=(26, 40), cuff=blk, zip_=neon, stripes=(.62, .74)); w.gorget(blk, neon, r=.80, h=.38, flare=.24, open_=42, z=-.16, back=.10)
    for z, r in ((.34, .030), (-.45, .040)): loop(w, w.neck[2] + z, .16, r, sil, dz=(lambda a: -.35 * max(0, math.cos(math.radians(a))) ** 2) if z < 0 else None)
    g = grip(w, 'R'); d = N(np.array([[.62, -.25, .72]]))[0]; mic(g + d * .55, d, '#141318', '#4dffb0')
    h = Hair(f, [w.tb]); h.cap((0, 2.0, .3), 4600, puff=.05); mane(h, f, 11, 1.9, 320, rows=3, span=(72, 288), el=(35, -5), wide=.22, puff=.12); fringe(h, f, [(20, .8, .3), (34, 1.0, .3), (-8, .8, -.3), (-22, .85, -.35), (-36, 1.1, -.3), (48, 2.0, .1), (-48, 2.0, -.1), (62, 2.1, .1), (-62, 2.1, -.1)], 400, .15); h.done('#17131d', rnd=.2, rough=.22); h2 = Hair(f, [w.tb], 9); fringe(h2, f, [(41, 2.05, .2), (-42, 2.05, -.2)], 420, .10); h2.done('#1fd18b', rnd=.2)
    rim = lambda a: .72 - .34 * (1 - math.cos(math.radians(a))) / 2; cap_ = cloth('#23222e', wrinkle=.35, name='cap'); H.dome(rim, cap_, .24, tall=.10, back=.12, thick=.05); H.band(lambda a: rim(a) - .02, lambda a: rim(a) + .16, grn, .26, tr=.014, trim=neon); A = np.linspace(-62, 62, 41); P = np.zeros((41, 10, 3))
    for i, a in enumerate(A):
        q = H.on(a, .72, .28)
        for j, t in enumerate(np.linspace(0, 1, 10)): c = math.cos(math.radians(a) * 1.4); P[i, j] = q + np.array([.12 * math.sin(math.radians(a)) * t, -1.05 * t * max(0, c) ** .6, .03 - .26 * t ** 2 * max(.0, c) - .05 * (1 - c)])
    sheet(f.world(P), cap_, .05, None, 1); tube(f.world(P[:, -1]), .03, neon); p = H.on(0, 1.02, .36); badge(frame(f.world(p), f.world([0, -1, .35]), f.world([0, .3, 1])), star2d(.20, .5, 4), .07, sil); earring(f, '#e6e9f4', kind='hoop'); stagelights(cam, '#3dffb4', '#8a6bff'); return cam
def mo():
    ex = {**eyex(smile=.35, up=.5, down=.15), **OPEN}; S = mk(IDOL, **ex); rest = b.bighead(b.shape(S), .32); pose = {'neck01': [((0, 1, 0), -4)], 'head': [((0, 1, 0), -8), ((1, 0, 0), 2)]}
    b.arm(rest, 'L', (.95, -2.15, 2.1), (3.5, -4.4, .5), shaft=(-.30, .55, .75), palm=(-.75, .35, -.45), ps=pose, curl=.8); b.arm(rest, 'R', (-1.0, -4.5, 2.1), (-3.5, -4.9, .1), shaft=(.2, .5, .9), palm=(.2, -.95, .3), ps=pose, curl=.6)
    cam = shot(-13, 0, look=(0, 0, -1.25)); f, w, H = idol_person(ex, pose, cam, iris=['#1c0f4a', '#6a48d8', '#d0baff'], lip='#c8446e', shadow='#9a78d8'); f.lashes('#120d1c', L=.036, low=.0, n=44, thick=.012, only=.0); f.liner('#120d1c', w=.034, wing=.17); f.brows([(.16, .28, .6), (.38, .35, .8), (.58, .365, .65), (.71, .33, .2)], '#1c1a30', w=.036, L=.11)
    vio, ink, sil = satin('#6a4bd0'), satin('#201a3c', .3, .5), chrome('#e8e4ff'); tee(w, cloth('#efe9ff', wrinkle=.3), .55); jacket(w, ink, vio, sil, open_=(10, 26), cuff=ink); w.gorget(vio, sil, r=.80, h=.50, flare=.24, open_=30, z=-.16, back=.18)
    for i in range(4):
        for sg in (1, -1): q, n = w.at(sg * (24 + i * 2), -2.55 - i * .62, .36); ball(q, .085, sil)
        P = np.array([w.at(a, -2.55 - i * .62 - .16 * math.cos(math.radians(a * 3.4)), .36)[0] for a in np.linspace(-24 - i * 2, 24 + i * 2, 30)]); tube(P, .034, sil)
    for k in 'LR': w.shoulder(k, 1, [ink], sil, .85, off=.40, drop=.3, flare=.20, studs=sil); 
    loop(w, w.neck[2] + .40, .13, .030, sil); q, n = w.at(0, w.neck[2] + .34, .19); badge(frame(q, n, [0, 0, 1]), star2d(.13, .4, 4), .06, plain('#c9a8ff', .1, coat=1, glow=.6))
    h = Hair(f, [w.tb]); kn = (0, 1.65, 1.35); h.cap(kn, 7000, puff=.05); tail(h, f, kn, 24, 6.0, lambda p, t: N(np.array([[.55 + .45 * math.sin(t * 7), .30, -.85]]))[0], 330, wide=.24, thin=.16); fringe(h, f, [(12, 1.0, .35), (24, 1.2, .4), (2, .95, -.15), (-10, 1.0, -.35), (-22, 1.2, -.4), (38, 2.0, .3), (-36, 2.0, -.3), (54, 3.8, .1), (-54, 3.8, -.1), (64, 3.6, .1), (-64, 3.6, -.1)], 400, .13); h.done('#1b1c3c', rnd=.25, tip='#6a50e0', rough=.24)
    F = H.fr((0, kn[1] + .02, kn[2] + .04), -32); lathe([(.24, -.10), (.29, -.02), (.29, .14), (.24, .22)], F, sil, thick=.03, sub=1); headset(f, '#d8ccff', -1); earring(f, '#e8e4ff', kind='star'); stagelights(cam, '#a06bff', '#ff6bd0'); return cam
def guo():
    ex = {**eyex(smile=.85, up=.3), 'expression/units/asian/eye-right-opened-up': .55, 'expression/units/asian/eye-left-closure': .95, 'expression/units/asian/mouth-part-later': .25}; S = mk(IDOL, **ex); rest = b.bighead(b.shape(S), .32); pose = {'neck01': [((0, 1, 0), 4)], 'head': [((0, 1, 0), 6), ((0, 0, 1), 10), ((1, 0, 0), 2)]}
    b.arm(rest, 'L', (1.75, -1.6, 2.1), (3.4, -4.0, .8), shaft=(-.1, .97, .2), palm=(-.35, -.1, .95), ps=pose, curl=.95); b.arm(rest, 'R', (-2.4, -5.3, 1.3), (-3.5, -4.2, -.4), ps=pose, curl=.6)
    cam = shot(12, 0, look=(0, 0, -1.3)); f, w, H = idol_person(ex, pose, cam, iris=['#0a3a2c', '#1fa57c', '#b0ffe0'], lip='#ee5a50', blush='#ff8a70', shadow='#f0a070'); f.lashes('#2a1410', L=.036, low=.0, n=44, thick=.012, only=.0); f.liner('#2a1410', w=.034, wing=.17); f.brows([(.17, .32, .6), (.38, .375, .8), (.57, .36, .6), (.68, .315, .2)], '#8a3c1c', w=.036, L=.11)
    org, wht, tea = satin('#ff8a2a'), satin('#ffffff', .4, .3), satin('#17a58c'); tee(w, cloth('#fff3e2', '#ffb45c', 'meander', .5, wrinkle=.3), .30); jacket(w, org, wht, tea, open_=(24, 38), stripes=(.48, .6, .72), cuff=org, zip_=chrome()); w.gorget(org, tea, r=.82, h=.40, flare=.24, open_=40, z=-.16, back=.12)
    for zz in (-2.6, -3.4, -4.2, -5.0): P = [w.at(a, zz, .31)[0] for a in np.linspace(30, 330, 60)]; tube(np.array(P), .028, satin('#d9660e'))
    q, n = w.at(34, -3.0, .47); badge(frame(q, n, [0, 0, 1]), np.stack([np.sin(np.linspace(0, 6.28, 30, endpoint=False)), np.cos(np.linspace(0, 6.28, 30, endpoint=False))], 1) * .24, .08, tea); badge(frame(q + n * .07, n, [0, 0, 1]), star2d(.15), .05, wht)
    h = Hair(f, [w.tb]); h.cap((0, 2.0, .3), 5000, puff=.08); mane(h, f, 12, 1.95, 320, rows=4, span=(68, 292), el=(55, -2), curl=1.1, wide=.24, thin=.16, puff=.16, wave=.05); fringe(h, f, [(8, .85, .3), (-6, .85, -.3), (20, .92, .4), (-18, .92, -.4), (33, 1.15, .4), (-31, 1.15, -.4), (48, 1.9, .3), (-48, 1.9, -.3), (62, 2.0, .3), (-62, 2.0, -.3)], 420, .16); h.done('#b8380c', rnd=.25, tip='#ff7a22', rough=.26)
    t = np.linspace(-1.42, 1.42, 40); P = np.stack([np.sin(t) * 1.20, np.full(40, .92), .10 + np.cos(t) * 1.40], 1); tube(f.world(P), .085, wht, flat=1.4); tube(f.world(P * [1.0, 1, 1] + [0, -.0, .09]), .03, tea)
    for sg in (1, -1): F = frame(f.world([sg * 1.10, .92, .02]), f.world([sg, 0, 0]), f.world([0, 0, 1])); lathe([(.001, .26), (.24, .25), (.36, .17), (.42, .02), (.42, -.10), (.34, -.20)], F, org, n=48, sub=1); badge(F @ np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, .24], [0, 0, 0, 1]]), star2d(.19), .06, plain('#ffffff', .2, coat=1, glow=.5)); tt = np.linspace(0, 6.28, 48, endpoint=False); tube(np.stack([np.sin(tt) * .43, -np.cos(tt) * .43, np.zeros(48)], 1) @ F[:3, :3].T + F[:3, 3], .035, plain('#5cffd8', .3, glow=1.4), close=True)
    stagelights(cam, '#ff9a4a', '#5ce0ff'); return cam
CAST = {k: v for k, v in globals().items() if callable(v) and k in ('zhaoyun', 'zhugeliang', 'guanyu', 'zhangfei', 'caocao', 'zhouyu', 'sunshangxiang', 'lvbu', 'tang', 'xing', 'fei', 'mo', 'guo')}
if __name__ == '__main__':
    k = sys.argv[1]; sp = int(sys.argv[2]) if len(sys.argv) > 2 else 24; W = int(sys.argv[3]) if len(sys.argv) > 3 else 400; t = time.time(); s.reset(round(W * float(os.environ.get('WIDE', 1))), round(W * 1.15), sp); CAST[k](); t1 = time.time(); r_ = bpy.context.scene.render
    if os.environ.get('FACE'): r_.use_border = r_.use_crop_to_border = True; r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = (float(x) for x in os.environ['FACE'].split(','))
    bpy.context.scene.cycles.samples = sp; s.render(f'{OUT}/{k}.png'); print(k, 'build %.0fs render %.0fs' % (t1 - t, time.time() - t1))
