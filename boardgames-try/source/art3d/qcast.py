# The Q-ban pictures: figures from qsan.py and qidol.py on flat backdrops. python qcast.py name ... -> OUT/name.png (transparent), OUT/name.webp and t/name_q.png
from qsan import *
DIR = os.environ.get('QDIR', '.'); OUT = f'{DIR}/q'; TMP = f'{DIR}/t'; [os.makedirs(d, exist_ok=True) for d in (OUT, TMP)]; CAST = {**GENERALS}
try: from qidol import IDOLS; CAST.update(IDOLS)
except ImportError: pass
def cloud(a, x, y, k, col, line, al=1., flip=False):
    # a rolled auspicious cloud with a trailing tail
    a.group(x, y, 0, k, flip); P = [(-150, 30, 1), (-104, 16), (-92, -10), (-62, -16), (-46, -42), (-8, -46), (14, -24), (44, -36), (76, -16), (76, 6), (112, 8), (150, 30, 1), (90, 26), (0, 34), (-80, 27)]; a.fill(P, col, al); a.fill(op(shp(P), moved(shp(P), 0, -9)), line, .55 * al)
    for q in ([(-92, 14), (-76, -6), (-56, 2), (-60, 16), (-74, 12)], [(-46, -22), (-22, -34), (-4, -16), (-14, 2), (-30, -4), (-22, -14)], [(24, -14), (48, -24), (62, -8), (52, 8), (38, 2)]): a.line(q, 4, line, al, prof=(.6, 1, .4))
    a.end()
def back_sanguo(a, sky=('#2f6fb8', '#86c0ea', '#eaf6fb'), sun=('#fff3cf', 590, 270, 150), hill=('#7fa9cf', '#5a88b6', '#3e6a99'), flag=None):
    a.fill(np.array([(0, 0), (800, 0), (800, 920), (0, 920)]), '#ffffff', shader=lin_((0, 0), (0, 700), list(sky), [0, .55, 1])); x, y, r = sun[1:]; [a.fill(oval(x, y, r * k), sun[0], al) for k, al in ((1.42, .20), (1.2, .30), (1, 1.))]
    g = np.random.default_rng(3)
    for k, (col, y0, h) in enumerate(zip(hill, (600, 660, 730), (150, 120, 80))): P = [(-20, 940, 1), (-20, y0, 1)] + [(xx, y0 - h * g.uniform(.15, 1) * (1 if i % 2 else .25)) for i, xx in enumerate(np.linspace(40, 760, 8))] + [(820, y0, 1), (820, 940, 1)]; a.fill(P, col, shader=grad(P, [col, mix(col, sky[2], .55)]))
    for q in ((130, 170, 1.0, .85, False), (690, 120, .8, .8, True), (700, 560, 1.05, .95, False), (70, 700, .95, .95, True)): cloud(a, *q[:3], '#ffffff', mix(sky[1], '#ffffff', .25), q[3], q[4])
    a.fill([(-20, 800, 1), (200, 784), (430, 792), (640, 782), (820, 798, 1), (820, 940, 1), (-20, 940, 1)], '#c9b186', shader=lin_((0, 785), (0, 920), ['#e6d3a4', '#b8955f'])); a.fill(oval(392, 872, 260, 24), '#5a3f24', .38, 5)
def back_stage(a, sky=('#3a1c78', '#a03cb8', '#ff8fc0'), beam=('#fff2a8', '#9fe8ff', '#ffc2f0')):
    a.fill(np.array([(0, 0), (800, 0), (800, 920), (0, 920)]), '#ffffff', shader=lin_((0, 0), (0, 800), list(sky), [0, .55, 1])); g = np.random.default_rng(5)
    for x0, x1, w, c_ in ((60, 250, 150, beam[0]), (260, 90, 120, beam[1]), (560, 720, 130, beam[2]), (750, 560, 150, beam[1])): a.fill(np.array([(x0 - 8, -10), (x0 + 8, -10), (x1 + w, 800), (x1 - w, 800)]), c_, 1, shader=lin_((x0, 0), (x1, 800), [(c_, .62), (c_, .04)]))
    [a.fill(oval(400, 330, r), '#ffd6f4', al) for r, al in ((380, .10), (300, .14), (215, .18))]
    for _ in range(26): x, y, r = g.uniform(0, 800), g.uniform(0, 760), g.uniform(4, 22); a.fill(oval(x, y, r), beam[int(g.integers(3))], g.uniform(.18, .5))
    for _ in range(24): x, y, r = g.uniform(10, 790), g.uniform(10, 740), g.uniform(5, 13); a.fill(star(x, y, r, .36, g.uniform(-20, 20), int(g.choice([4, 5]))), '#ffffff', g.uniform(.6, 1))
    a.fill([(-20, 800, 1), (400, 770), (820, 800, 1), (820, 940, 1), (-20, 940, 1)], '#5a2a9a', shader=lin_((0, 770), (0, 920), ['#ffd0ec', '#8a4cc8'])); [a.line([(-20, y), (400, y - 26), (820, y)], 4, '#ffffff', .45, (1, 1)) for y in (820, 862)]; a.fill(oval(400, 866, 220, 22), '#2a1050', .4, 5)
ST = lambda *s, beam=('#fff2a8', '#9fe8ff', '#ffc2f0'): dict(sky=s, beam=beam)
SK = lambda sky, sun, hill: dict(sky=sky, sun=sun, hill=hill)
SCENE = dict(caocao=(back_sanguo, SK(('#3a2a6a', '#a07ac0', '#f8d8d0'), ('#ffe8c8', 220, 240, 140), ('#8a74b0', '#64508e', '#443468')), (4, 16, .95)), zhouyu=(back_sanguo, SK(('#6a2a3a', '#e88a5a', '#ffe8b0'), ('#fff0b8', 560, 220, 140), ('#c88068', '#985050', '#6a3440')), (18, 44, .93)), sunshangxiang=(back_sanguo, SK(('#1a8a9a', '#8ae0d0', '#fff4c8'), ('#fff6c8', 200, 230, 140), ('#7ac8b8', '#4aa098', '#2e7a7a')), (14, 26, .95)), lvbu=(back_sanguo, SK(('#1e1a34', '#6a4a7a', '#e8a890'), ('#ff9a6a', 410, 250, 180), ('#6a5070', '#4a3654', '#2e2238')), (4, 14, .95)),
    guanyu=(back_sanguo, SK(('#3a7a8a', '#a8d8b0', '#f8f4d0'), ('#fff0b0', 250, 250, 150), ('#8ab890', '#5a9070', '#3a6a58')), (6, 22, .97)), zhangfei=(back_sanguo, SK(('#a83a2a', '#f08a4a', '#ffe0a0'), ('#ffe08a', 420, 330, 190), ('#d8845a', '#a85a48', '#7a3c3c')), (12, 22, .96)), zhugeliang=(back_sanguo, SK(('#3a5a9a', '#9ab8e0', '#f4e8f0'), ('#ffffff', 590, 240, 140), ('#a8b4d8', '#7c8cba', '#5a6a98')), (10, 12, .97)),
    zhaoyun=(back_sanguo, {}, (12, 24, .97)),
    xing=(back_stage, ST('#1c2a78', '#4a4cc8', '#8fb8ff'), (-22, -28, 1.03)), tang=(back_stage, ST('#4a2a98', '#8a6ae0', '#c8c0ff', beam=('#fff2a8', '#ffc2f0', '#b8fff0')), (-14, -20, .98)), fei=(back_stage, ST('#3a1a5a', '#8a3a8a', '#ff9a7a', beam=('#fff2a8', '#7dffd8', '#ffc2f0')), (0, -10, .98)), mo=(back_stage, ST('#0f2a5a', '#2a78b8', '#9fe8f0', beam=('#e8d8ff', '#ffffff', '#c8f4ff')), (0, -14, 1.0)), guo=(back_stage, ST('#0e5a78', '#2ab0b0', '#fff0a0', beam=('#fff2a8', '#ffffff', '#ffd0a0')), (6, 6, .96)))
def card(n):
    # the backdrop, a white edge like a sticker's round the figure, the figure
    fn, kw, (dx, dy, k) = SCENE[n]; f = Q(); f.group(dx, dy, 0, k); CAST[n](f); f.end(); fig = f.s.makeImageSnapshot(); a = Q(); fn(a, **kw); flt = skia.ImageFilters
    p = skia.Paint(ColorFilter=skia.ColorFilters.Blend(rgb('#ffffff'), skia.BlendMode.kSrcIn)); [a.c.drawImage(fig, 7.5 * S * math.cos(t), 7.5 * S * math.sin(t), skia.SamplingOptions(), p) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    a.c.drawImage(fig, 0, 0); return f, a
def run(n):
    f, a = card(n); os.makedirs(OUT, exist_ok=True); f.image().save(f'{OUT}/{n}.png'); im = a.image().convert('RGB'); im.save(f'{TMP}/{n}_q.png'); im.save(f'{OUT}/{n}.webp', quality=86, method=6); print(n, os.path.getsize(f'{OUT}/{n}.webp') // 1000, 'KB')
def figure(n, edge=7.5):
    # one figure on its own, with the white edge, as an image with room around it
    f = Q(1040, 1160); f.group(120, 140); CAST[n](f); f.end(); g = f.s.makeImageSnapshot(); a = Q(1040, 1160); p = skia.Paint(ColorFilter=skia.ColorFilters.Blend(rgb('#ffffff'), skia.BlendMode.kSrcIn)); [a.c.drawImage(g, edge * S * math.cos(t), edge * S * math.sin(t), skia.SamplingOptions(), p) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]; a.c.drawImage(g, 0, 0); return a.s.makeImageSnapshot()
HEAD = dict(zhaoyun=(432, 282), zhugeliang=(400, 278), guanyu=(408, 270), zhangfei=(400, 330), caocao=(404, 274), zhouyu=(388, 274), sunshangxiang=(372, 276), lvbu=(410, 300), tang=(404, 296), xing=(398, 276), fei=(392, 288), mo=(400, 288), guo=(396, 300))
def put(a, n, x, y, k, flip=False, haze=None):
    # a figure with its head at (x, y)
    hx_, hy = HEAD[n]; a.c.save(); a.c.translate(x * S, y * S); a.c.scale(-k if flip else k, k); a.c.translate(-(hx_ + 120) * S, -(hy + 140) * S); g = figure(n); sm = skia.SamplingOptions(skia.CubicResampler.Mitchell()); a.c.drawImage(g, 0, 0, sm)
    if haze: a.c.drawImage(g, 0, 0, sm, skia.Paint(Alphaf=haze[1], ColorFilter=skia.ColorFilters.Blend(rgb(haze[0]), skia.BlendMode.kSrcIn)))
    a.c.restore()
def banner(a, x, y, h, t, sg=1):
    piece(a, tube([(x, y), (x, y + 760)], 12), BROWN, d=(-3, 0), h=(2, 0), drop=0); piece(a, [(x - 8, y, 1), (x, y - 34, 1), (x + 8, y, 1)], GOLD, d=(-2, -3), h=None, drop=0); P = [(x + sg * 6, y + 14, 1), (x + sg * 70, y + 26), (x + sg * 138, y + 12, 1), (x + sg * 130, y + h * .5), (x + sg * 146, y + h, 1), (x + sg * 104, y + h - 24), (x + sg * 72, y + h + 16, 1), (x + sg * 40, y + h - 20), (x + sg * 6, y + h, 1)]
    piece(a, P, t, d=(-9, -10), drop=0, inside=lambda a: (fold(a, [(x + sg * 40, y + 20), (x + sg * 30, y + h * .5), (x + sg * 44, y + h)], 14, t.sh), a.stroke(topath(curve(P)), GOLD.base, 18))); [piece(a, oval(x + sg * 72, y + h * .46, r), c, d=(-3, -4), h=None, w=3, drop=0) for r, c in ((40, GOLD), (31, IVORY))]; a.line([(x + sg * 72 - 21, y + h * .46), (x + sg * 72 + 21, y + h * .46)], 5, t.sh, prof=(1, 1)); a.line([(x + sg * 72, y + h * .46 - 21), (x + sg * 72, y + h * .46 + 21)], 5, t.sh, prof=(1, 1)); a.fill(oval(x + sg * 72 - 10, y + h * .46 - 10, 8), INK); a.fill(oval(x + sg * 72 + 11, y + h * .46 + 10, 8), '#ffffff'); a.stroke(oval(x + sg * 72 + 11, y + h * .46 + 10, 8), INK, 2.4)
def home_sanguo():
    W, H = 1548, 800; a = Q(W, H); a.fill(np.array([(0, 0), (W, 0), (W, H), (0, H)]), '#ffffff', shader=lin_((0, 0), (0, 640), ['#8c2424', '#e8703a', '#ffd48a'], [0, .52, 1])); cx, cy = 774, 330
    [a.fill(np.array([(cx, cy), (cx + 1400 * math.cos(q), cy + 1400 * math.sin(q)), (cx + 1400 * math.cos(q + .10), cy + 1400 * math.sin(q + .10))]), '#ffe9b0', .16) for q in np.arange(24) * math.pi / 12]; [a.fill(oval(cx, cy, 250 * k), '#ffe9a8', al) for k, al in ((1.5, .18), (1.24, .28), (1, 1.))]
    g = np.random.default_rng(8)
    for k, (col, y0, h) in enumerate(zip(('#d07a50', '#a8543f', '#7a3636'), (560, 620, 690), (170, 130, 90))): P = [(-20, 860, 1), (-20, y0, 1)] + [(xx, y0 - h * g.uniform(.2, 1) * (1 if i % 2 else .25)) for i, xx in enumerate(np.linspace(30, W - 30, 14))] + [(W + 20, y0, 1), (W + 20, 860, 1)]; a.fill(P, col, shader=grad(P, [col, mix(col, '#ffd48a', .45)]))
    for q in ((210, 120, 1.1, False), (1330, 110, 1.15, True), (560, 70, .7, True), (1010, 90, .75, False)): cloud(a, *q[:3], '#fff2d8', '#f0a060', .92, q[3])
    banner(a, 20, 90, 230, RED, 1); banner(a, 1528, 90, 230, NAVY, -1); hz = ('#ff9a50', .08)
    for q in (('lvbu', 1078, 322, .71), ('caocao', 1376, 318, .69), ('zhangfei', 194, 288, .67), ('zhouyu', 482, 322, .69)): put(a, *q, haze=hz)
    for q in (('zhaoyun', 936, 552, .77), ('guanyu', 350, 554, .75), ('sunshangxiang', 1226, 556, .74), ('zhugeliang', 636, 556, .74)): put(a, *q)
    return a
def home_idol():
    W, H = 1548, 800; a = Q(W, H); a.fill(np.array([(0, 0), (W, 0), (W, H), (0, H)]), '#ffffff', shader=lin_((0, 0), (0, 760), ['#2a1a78', '#8a3ac0', '#ff9ac8'], [0, .52, 1])); g = np.random.default_rng(11); beam = ('#fff2a8', '#9fe8ff', '#ffc2f0', '#b8fff0')
    [a.fill(oval(774, 380, r), '#ffd6f4', al) for r, al in ((560, .10), (420, .14), (290, .20))]
    for i, (x0, x1, w) in enumerate(((60, 330, 170), (330, 120, 150), (600, 760, 150), (950, 790, 150), (1220, 1430, 150), (1490, 1220, 170))): c_ = beam[i % 4]; a.fill(np.array([(x0 - 9, -10), (x0 + 9, -10), (x1 + w, 800), (x1 - w, 800)]), c_, 1, shader=lin_((x0, 0), (x1, 800), [(c_, .60), (c_, .04)]))
    for _ in range(46): x, y, r = g.uniform(0, W), g.uniform(0, 700), g.uniform(5, 24); a.fill(oval(x, y, r), beam[int(g.integers(4))], g.uniform(.18, .5))
    for _ in range(44): x, y, r = g.uniform(10, W - 10), g.uniform(10, 640), g.uniform(5, 14); a.fill(star(x, y, r, .36, g.uniform(-20, 20), int(g.choice([4, 5]))), '#ffffff', g.uniform(.6, 1))
    a.fill([(-20, 700, 1), (774, 640), (W + 20, 700, 1), (W + 20, 860, 1), (-20, 860, 1)], '#5a2a9a', shader=lin_((0, 640), (0, 800), ['#ffd0ec', '#8a4cc8'])); [a.line([(-20, y), (774, y - 56), (W + 20, y)], 5, '#ffffff', .5, (1, 1)) for y in (724, 768)]
    put(a, 'mo', 786, 400, .84); put(a, 'tang', 252, 470, .76, True); put(a, 'guo', 1296, 480, .78)
    put(a, 'fei', 1052, 500, .82); put(a, 'xing', 520, 496, .84); return a
def home(k):
    im = dict(sanguo=home_sanguo, idol=home_idol)[k]().image().convert('RGB'); im.save(f'{TMP}/home-{k}.png'); f = f'{OUT}/home-{k}.webp'
    for q in (90, 86, 82, 78, 74, 70, 66, 62):
        im.save(f, quality=q, method=6)
        if os.path.getsize(f) < 197000: break
    print('home', k, q, os.path.getsize(f) // 1000, 'KB')
def wall(names, f, w=400):
    # several cards side by side, to look at
    from PIL import Image; h = round(w * 1.15); W = Image.new('RGB', (w * len(names), h)); [W.paste(Image.open(f'{TMP}/{n}_q.png').resize((w, h), 3), (i * w, 0)) for i, n in enumerate(names)]; W.save(f)
if __name__ == '__main__' and sys.argv[1] == 'home': [home(k) for k in sys.argv[2:] or ('sanguo', 'idol')]
elif __name__ == '__main__': N_ = sys.argv[1:]; [run(n) for n in N_]; wall(N_, f'{TMP}/wall.png', 800 if len(N_) < 3 else 560 if len(N_) == 3 else 480)
elif __name__ == '__main__': pass
def facebox(n): (dx, dy, k), (hx_, hy) = SCENE[n][2], HEAD[n]; s = round(204 * k); return max(0, min(400 - s, round((hx_ * k + dx) / 2 - s / 2))), max(0, min(460 - s, round((hy * k + dy) / 2 - s / 2 - 8))), s, s
