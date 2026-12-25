# Clothes and armour, wrapped onto a posed body. Body frame: x their left, -y front, z up, eyes at the origin, decimetres.
import bpy, numpy as np, math, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import stage as s, body as b
from fig import N, sm, Mat, FB, curves, hairmat
HERE = os.path.dirname(os.path.abspath(__file__))
def grid(nu, nv, close=False): a = np.arange((nu + (0 if close else 0)) * nv).reshape(nu, nv); i = np.arange(nu if close else nu - 1); j = np.arange(nv - 1); I, J = np.meshgrid(i, j, indexing='ij'); K = (I + 1) % nu; return np.stack([a[I, J], a[K, J], a[K, J + 1], a[I, J + 1]], -1).reshape(-1, 4)
def sheet(P, mat, thick=0., uv=None, sub=1, close=False, flip=False, name='sheet', bevel=0.):
    P = np.asarray(P, float); nu, nv = P.shape[:2]; F = grid(nu, nv, close); 
    if flip: F = F[:, ::-1]
    U = None
    if uv is not None: U = np.asarray(uv, float).reshape(-1, 2)[F.ravel()]
    o = s.mesh(name, P.reshape(-1, 3), F, mat, uv=U)
    if thick: m = o.modifiers.new('so', 'SOLIDIFY'); m.thickness = thick; m.offset = 1; m.use_rim = True
    if bevel: m = o.modifiers.new('be', 'BEVEL'); m.width = bevel; m.segments = 2; m.limit_method = 'ANGLE'
    if sub: m = o.modifiers.new('su', 'SUBSURF'); m.levels = m.render_levels = sub
    return o
def tube(P, r, mat, close=False, k=10, flat=1.0, nrm=None):
    P = np.asarray(P, float); n = len(P); T = N(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if close else N(np.gradient(P, axis=0)); r = np.broadcast_to(np.asarray(r, float), (n,)); A = np.zeros_like(P)
    if nrm is not None: A = N(np.asarray(nrm, float) - T * (np.asarray(nrm, float) * T).sum(1, keepdims=True))
    else:
        a = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([1., 0, 0])
        for i in range(n): a = a - T[i] * (a @ T[i]); a /= np.linalg.norm(a); A[i] = a
    B = np.cross(T, A); th = np.linspace(0, 2 * np.pi, k, endpoint=False); V = P[:, None] + r[:, None, None] * (np.cos(th)[None, :, None] * A[:, None] * flat + np.sin(th)[None, :, None] * B[:, None]); V = np.concatenate([V, V[:, :1]], 1); 
    o = sheet(V, mat, sub=0, close=close, name='tube'); 
    m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-4; return o
def copies(V, F, mats, mat, name='copies'):
    V = np.asarray(V, float); M = np.asarray(mats, float); n = len(V); P = np.einsum('kij,nj->kni', M[:, :3, :3], V) + M[:, None, :3, 3]; G = (np.asarray(F)[None] + (np.arange(len(M)) * n)[:, None, None]).reshape(-1, 4); return s.mesh(name, P.reshape(-1, 3), G, mat, attrs={'rnd': np.repeat(np.random.default_rng(1).random(len(M)), n)})
def ball(c, r, mat, sq=(1, 1, 1), R=None, seg=24):
    u = np.linspace(0, 2 * np.pi, seg, endpoint=False); w = np.linspace(0, np.pi, seg // 2 + 1); P = np.stack([np.outer(np.cos(u), np.sin(w)), np.outer(np.sin(u), np.sin(w)), np.outer(np.ones(seg), np.cos(w))], -1) * np.array(sq) * r
    if R is not None: P = P @ np.asarray(R).T
    return sheet(P + np.array(c), mat, sub=0, close=True, name='ball')
def lathe(prof, frame, mat, a0=-180, a1=180, n=64, thick=0., uvs=1., sub=0, wob=None):
    # prof: (radius, height) pairs about frame's third axis; frame: 4x4
    pr = np.array(prof, float); an = np.radians(np.linspace(a0, a1, n)); R = np.broadcast_to(pr[None, :, 0] * (1 if wob is None else wob(an)[:, None]), (n, len(pr))); P = np.stack([np.sin(an)[:, None] * R, -np.cos(an)[:, None] * R, np.broadcast_to(pr[None, :, 1], R.shape)], -1); F = np.asarray(frame, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]; U = np.stack(np.broadcast_arrays(an[:, None] * pr[:, 0].mean() * uvs, d[None] * uvs), -1)
    return sheet(P @ F[:3, :3].T + F[:3, 3], mat, thick, U, sub, name='lathe')
def frame(o, z, y=None):
    # a 4x4 whose third axis is z and whose second leans towards y
    z = N(np.array(z, float)[None])[0]; y = np.array([0, 1., 0]) if y is None else np.array(y, float); y = y - z * (y @ z); y /= np.linalg.norm(y); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = np.cross(y, z), y, z, o; return M
# ---- materials
_img = {}
def img(name, data=True):
    if name not in _img or _img[name][1] != id(bpy.data): 
        i = bpy.data.images.load(f'{HERE}/tex/{name}.png'); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; _img[name] = (i, id(bpy.data))
    return _img[name][0]
def metal(col='#c9ced6', dark=None, rough=.28, relief=None, scale=.35, depth=.05, gold=None, hammer=.12, wear=.5, name='metal', enamel=None):
    # brushed, slightly beaten metal; relief: a height picture, raised parts optionally in another metal
    M = Mat(name); g = M.n('TexCoord'); o = g.outputs['Object']; ao = M.n('AmbientOcclusion'); ao.inputs['Distance'].default_value = .25; ao.samples = 6; c = dark or '#1a1712'; nz = M.noise(7, 5, .65, o); nrm = M.bump(M.noise(14, 2, .5, o), hammer, .03); base = s.lin(col); rg = M.math('ADD', rough - .09, M.math('MULTIPLY', nz, .22)); mt = 1.0
    if relief:
        mp = M.n('Mapping'); mp.inputs['Scale'].default_value = (scale,) * 3; M.l(g.outputs['UV'], mp.inputs[0]); t = M.n('TexImage'); t.image = img(relief); M.l(mp.outputs[0], t.inputs[0]); h = t.outputs[0]; nrm = M.bump(h, 1.0, depth, nrm); hi = M.ramp(h, [(.30, 0.), (.55, 1.)])
        base = M.mix(hi, enamel or c, gold or col); 
        if enamel: M.l(M.math('ADD', M.math('MULTIPLY', hi, .85), .15), M.p.inputs['Metallic'])
        else: base = M.mix(.45, base, col)
    e = M.n('NewGeometry').outputs['Pointiness']; base = M.mix(M.math('MULTIPLY', M.ramp(e, [(.50, 0.), (.60, 1.)]), wear), base, tuple(min(1, x * 1.5 + .12) for x in s.lin(gold or col)[:3]) + (1,)); base = M.mix(M.ramp(ao.outputs[1], [(.15, 1.), (.75, 0.)]), base, c); base = M.mix(M.math('MULTIPLY', M.ramp(nz, [(.45, 0.), (.8, 1.)]), .35), base, c)
    M.l(base, M.p.inputs['Base Color']); M.l(rg, M.p.inputs['Roughness']); M.l(nrm, M.p.inputs['Normal']); 
    if not enamel: M.set(Metallic=mt)
    return M.m
def cloth(col, col2=None, pat=None, scale=.3, rough=.75, sheen=.4, weave=.25, gold=False, name='cloth', wrinkle=0., sheen_col=None):
    M = Mat(name); g = M.n('TexCoord'); o = g.outputs['Object']; ao = M.n('AmbientOcclusion'); ao.inputs['Distance'].default_value = .6; ao.samples = 6; v = M.noise(2.2, 4, .6, o); base = M.mix(M.math('MULTIPLY', v, .35), col, tuple(x * .45 for x in s.lin(col)[:3]) + (1,)); nrm = M.bump(M.noise(70, 2, .5, o), weave, .01)
    if wrinkle: mp = M.n('Mapping'); mp.inputs['Scale'].default_value = (1.4, 1.4, .5); M.l(o, mp.inputs[0]); nrm = M.bump(M.noise(1.5, 3, .5, mp.outputs[0]), wrinkle, .12, nrm)
    if pat:
        mp = M.n('Mapping'); mp.inputs['Scale'].default_value = (scale,) * 3; M.l(g.outputs['UV'], mp.inputs[0]); t = M.n('TexImage'); t.image = img(pat); M.l(mp.outputs[0], t.inputs[0]); hi = M.ramp(t.outputs[0], [(.32, 0.), (.5, 1.)]); base = M.mix(hi, base, col2); nrm = M.bump(t.outputs[0], .5, .02, nrm)
        if gold: M.l(M.math('MULTIPLY', hi, .9), M.p.inputs['Metallic']); M.l(M.math('SUBTRACT', rough, M.math('MULTIPLY', hi, rough - .33)), M.p.inputs['Roughness'])
    base = M.mix(M.ramp(ao.outputs[1], [(.1, 1.), (.7, 0.)]), base, tuple(x * .16 for x in s.lin(col)[:3]) + (1,)); M.l(base, M.p.inputs['Base Color']); M.set(Sheen_Weight=sheen, Sheen_Roughness=.4, Specular_IOR_Level=.25); M.p.inputs['Sheen Tint'].default_value = s.lin(sheen_col or col)
    if not (pat and gold): M.set(Roughness=rough)
    M.l(nrm, M.p.inputs['Normal']); return M.m
def leather(col='#3a241a', rough=.5, name='leather'):
    M = Mat(name); o = M.n('TexCoord').outputs['Object']; ao = M.n('AmbientOcclusion'); ao.inputs['Distance'].default_value = .25; v = M.n('TexVoronoi'); v.inputs['Scale'].default_value = 34; M.l(o, v.inputs[0]); n = M.noise(5, 5, .6, o); c = M.mix(n, tuple(x * .45 for x in s.lin(col)[:3]) + (1,), tuple(min(1, x * 1.5) for x in s.lin(col)[:3]) + (1,)); M.l(M.mix(M.ramp(ao.outputs[1], [(.1, 1.), (.7, 0.)]), c, '#080504'), M.p.inputs['Base Color']); M.l(M.bump(v.outputs[0], .25, .012), M.p.inputs['Normal']); M.set(Roughness=rough, Specular_IOR_Level=.5); return M.m
def gem(col, glow=0., name='gem'): M = Mat(name); M.set(Base_Color=col, Roughness=.06, Coat_Weight=1., Specular_IOR_Level=.8, Subsurface_Weight=.25, Subsurface_Scale=.05, Emission_Color=col, Emission_Strength=glow); return M.m
def plain(col, rough=.5, metallic=0., glow=0., name='plain', coat=0., sss=0.): M = Mat(name); M.set(Base_Color=col, Roughness=rough, Metallic=metallic, Emission_Color=col, Emission_Strength=glow, Coat_Weight=coat, Subsurface_Weight=sss, Subsurface_Scale=.05); return M.m
# ---- the dressed body
TORSO = ('spine', 'clavicle', 'shoulder', 'breast', 'pelvis', 'root', 'upperleg01')
class Wear:
    def __init__(w, f, smooth=14):
        w.f = f; J = lambda n, e='head': f.J(n, e); w.sh = {k: J(f'upperarm01.{k}') for k in 'LR'}; w.el = {k: J(f'lowerarm01.{k}') for k in 'LR'}; w.wr = {k: J(f'wrist.{k}') for k in 'LR'}; w.neck = J('neck01'); w.neck2 = J('head'); w.waist = J('spine04'); w.hip = J('spine05')
        w.yc = lambda z: np.interp(z, [w.hip[2], w.waist[2], J('spine02')[2], w.neck[2]], [w.hip[1], w.waist[1], J('spine02')[1], w.neck[1]]) - .15
        w.tr = w.region(lambda n: n.startswith(TORSO + ('neck01', 'neck02')), smooth, .10); w.tb = BVHTree.FromPolygons([tuple(p) for p in w.tr[0]], [tuple(q) for q in w.tr[1]])
    def region(w, pick, smooth=8, off=.1):
        ok = np.array([pick(n) for n in w.f.dom[:w.f.nv]]); F = FB[ok[FB].sum(1) >= 3]; ids, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 4); V = w.f.v[ids].copy(); E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); E = np.vstack([E, E[:, ::-1]]); cnt = np.bincount(E[:, 0], minlength=len(V))[:, None]
        for _ in range(smooth): A = np.zeros_like(V); np.add.at(A, E[:, 0], V[E[:, 1]]); V = V * .4 + A / cnt * .6
        return V + w.f.normals(V, F) * off, F
    def cloth(w, pick, mat, smooth=8, off=.1, folds=0., seed=1, thick=.03, sub=3):
        V, F = w.region(pick, smooth, off); o = s.mesh('cloth', V, F, mat, uv=np.stack([V[F.ravel(), 0] + V[F.ravel(), 1] * .6, V[F.ravel(), 2]], 1))
        m = o.modifiers.new('su', 'SUBSURF'); m.levels = m.render_levels = sub
        if folds and folds < .08:
            t = bpy.data.textures.new('f', 'CLOUDS'); t.noise_scale = .55; t.noise_depth = 1; e = bpy.data.objects.new('fold', None); bpy.context.collection.objects.link(e); e.scale = (1.5, 1.5, .55); d = o.modifiers.new('di', 'DISPLACE'); d.texture = t; d.texture_coords = 'OBJECT'; d.texture_coords_object = e; d.strength = folds * 3; d.mid_level = .5
        elif folds:
            t = bpy.data.textures.new('f', 'MUSGRAVE'); t.musgrave_type = 'RIDGED_MULTIFRACTAL'; t.noise_scale = .62; t.octaves = 1.6; t.lacunarity = 2.1; t.offset = .9; t.gain = 1.2; e = bpy.data.objects.new('fold', None); bpy.context.collection.objects.link(e); e.scale = (.55, .55, 1.9); e.rotation_euler = (.35, .3, 0); d = o.modifiers.new('di', 'DISPLACE'); d.texture = t; d.texture_coords = 'OBJECT'; d.texture_coords_object = e; d.strength = folds; d.mid_level = .6
        m = o.modifiers.new('so', 'SOLIDIFY'); m.thickness = thick; m.offset = 1; return o
    def at(w, az, z, off=0., tilt=0.):
        a = math.radians(az); d = np.array([math.sin(a), -math.cos(a), 0]); c = np.array([0, w.yc(z), z]); d2 = N((d + np.array([0, 0, tilt]))[None])[0]; q, n, _, _ = w.tb.ray_cast(Vector(c + d2 * 7), Vector(-d2))
        if q is None: q, n, _, _ = w.tb.find_nearest(Vector(c + d * 1.2))
        q, n = np.array(q), np.array(n); n = n if n @ d > 0 else -n; return q + n * off, n
    def panel(w, edge, z0, z1, mat, off=.1, thick=.06, nu=49, nv=33, uvs=1., sub=1, bulge=0., smooth=2):
        # edge(t) -> half-width in degrees at height t (0 bottom, 1 top); or a pair (az0, az1)
        P = np.zeros((nu, nv, 3)); U = np.zeros((nu, nv, 2))
        for j, t in enumerate(np.linspace(0, 1, nv)):
            e = edge(t); a0, a1 = e if isinstance(e, tuple) else (-e, e); z = z0 + (z1 - z0) * t
            for i, u in enumerate(np.linspace(0, 1, nu)): az = a0 + (a1 - a0) * u; q, n = w.at(az, z); P[i, j] = q + n * (off + bulge * math.sin(u * math.pi) * math.sin(t * math.pi)); U[i, j] = (math.radians(az) * 1.6 * uvs, z * uvs)
        for _ in range(smooth): Q = P.copy(); Q[1:-1] = P[1:-1] * .5 + (P[2:] + P[:-2]) * .25; P = Q; Q = P.copy(); Q[:, 1:-1] = P[:, 1:-1] * .5 + (P[:, 2:] + P[:, :-2]) * .25; P = Q
        sheet(P, mat, thick, U, sub, flip=False, name='panel'); return P
    def lames(w, edge, z0, z1, mat, lace=None, pw=.17, ph=.30, off=.08, step=.21, kind='rect'):
        # rows of small plates, each row over the one below
        V, F = plate(pw, ph, kind); Ms = []; L = []; z = z0; r = 0
        while z <= z1:
            t = (z - z0) / (z1 - z0); e = edge(t); a0, a1 = e if isinstance(e, tuple) else (-e, e); az = a0 + (r % 2) * 2.0
            while az <= a1:
                q, n = w.at(az, z, off); up = np.array([0, 0, 1.]); up = N((up - n * up[2])[None])[0]; up2 = N((up - n * .16)[None])[0]; R = np.stack([np.cross(up2, N(np.cross(np.cross(up2, n), up2)[None])[0]) * 1, up2, N(np.cross(np.cross(up2, n), up2)[None])[0]], 1); R[:, 0] = np.cross(R[:, 1], R[:, 2]); M = np.eye(4); M[:3, :3] = R; M[:3, 3] = q; Ms.append(M)
                rad = max(.6, math.hypot(q[0], q[1] - w.yc(z))); az += math.degrees(pw * .97 / rad)
                if lace: L.append(q + n * .045 + up * ph * .30)
            z += step; r += 1
        copies(V, F, Ms, mat, 'lames')
        if lace and L:
            c = np.array(L); V2, F2 = plate(.045, .10, 'rect', .02); M2 = []
            for q in c: n = N((q - np.array([0, w.yc(q[2]), q[2]]))[None])[0]; M = frame(q, n, [0, 0, 1]); M2.append(M)
            copies(V2, F2, M2, lace, 'lace')
    def shoulder(w, k, layers, mat, trim=None, size=1., spread=112, flare=.32, drop=.36, off=.26, thick=.05, uvs=1., tilt=0., boss=None, first=0., point=.0, studs=None, shift=0., inset=-.12):
        # curved plates stacked down the outside of an upper arm
        sg = 1 if k == 'L' else -1; S, E = w.sh[k], w.el[k]; ax = N((E - S)[None])[0]; out = np.array([sg, 0, .15]); out = N((out - ax * (out @ ax))[None])[0]; if_ = np.cross(ax, out) * sg; top = S - ax * (.62 * size - shift) + out * inset; rings = []
        for i in range(layers):
            L = .62 * size; P = np.zeros((41, 15, 3)); U = np.zeros((41, 15, 2)); r0 = (off + .30) * size + i * .035
            for a, th in enumerate(np.radians(np.linspace(-spread, spread, 41))):
                for c, t in enumerate(np.linspace(0, 1, 15)):
                    edge = 1 + point * (math.cos(th * .8) ** 6) * (1 if i == layers - 1 else .35); h = (i * drop * size) + t * L * edge * (math.cos(th * .55) ** .5); dome = math.sqrt(max(0, 1 - (1 - min(1, (t + .02) * 1.5)) ** 2)) if i == 0 else 1; r = r0 * (.18 + .82 * dome) + flare * size * (t ** 2) * (.5 + .5 * math.cos(th)) + (0 if i == 0 else .02)
                    P[a, c] = top + ax * h + (out * math.cos(th) + if_ * math.sin(th)) * r * (1 if i else 1) + out * tilt * i; U[a, c] = (th * r0 * uvs, h * uvs)
            sheet(P, mat if not isinstance(mat, (list, tuple)) else mat[min(i, len(mat) - 1)], thick, U, 1, flip=(sg > 0), name='pauldron'); rings.append(P)
            if trim: 
                e = P[:, -1]; tube(e + N(e - (top + ax * ((e - top) @ ax)[:, None])) * .03, .038 * size, trim); 
                for q in (P[0], P[-1]): tube(q, .026 * size, trim)
            if studs:
                e = P[4:-4:4, -3]; 
                for q in e: ball(q + N((q - (top + ax * ((q - top) @ ax)))[None])[0] * .05, .042 * size, studs, seg=12)
        return rings, (top, ax, out, if_)
    def band(w, pts, width, mat, off=.12, thick=.05, uvs=1., n=60, trim=None, tr=.02):
        # a strip laid on the torso through (az, z) points
        p = np.array(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p * [.03, 1], axis=0), axis=1))]; T = np.linspace(0, t[-1], n); q = [w.at(np.interp(x, t, p[:, 0]), np.interp(x, t, p[:, 1]), off) for x in T]; P = np.array([a for a, _ in q]); M = np.array([c for _, c in q]); 
        for _ in range(4): P[1:-1] = P[1:-1] * .5 + (P[2:] + P[:-2]) * .25; M[1:-1] = M[1:-1] * .5 + (M[2:] + M[:-2]) * .25
        M = N(M); D = N(np.gradient(P, axis=0)); B = N(np.cross(M, D)); K = np.linspace(-.5, .5, 7); wd = width(np.linspace(0, 1, n)) if callable(width) else np.full(n, width); V = P[:, None] + B[:, None] * (K[None, :, None] * wd[:, None, None]) + M[:, None] * ((.25 - K ** 2) * .10)[None, :, None]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; U = np.stack(np.broadcast_arrays(L[:, None], K[None] * wd[:, None]), -1) * uvs
        sheet(V, mat, thick, U, 1, flip=True, name='band')
        if trim: tube(V[:, 0] + M * thick * .6, tr, trim); tube(V[:, -1] + M * thick * .6, tr, trim)
        return V, M
    def lapel(w, side, width, mat, off=.12, cross=-3.0, end=(-50, -5.0), r=.70, back=.30, thick=.05, trim=None, tr=.018, uvs=1., n=90, open_=44):
        # one side of a crossed collar: round the back of the neck, down over the chest, past the middle
        P = []; M = []; c = w.neck2[2] * .45 + w.neck[2] * .55; k = [(184, back + .10), (150, back + .06), (115, back * .7), (85, back * .35), (60, -.02), (42, -.32), (28, -.78)]; k = [(a, c + z) for a, z in k]; k += [(12, k[-1][1] * .4 + cross * .6), (0, cross), (end[0] * .5, (cross + end[1]) / 2), (end[0], end[1])]; k = np.array(k, float); tt = np.linspace(0, len(k) - 1, 70)
        for t in tt: q, m = w.at(side * np.interp(t, np.arange(len(k)), k[:, 0]), np.interp(t, np.arange(len(k)), k[:, 1]), off); P.append(q); M.append(m)
        P, M = np.array(P), np.array(M); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; T = np.linspace(0, L[-1], n); P = np.stack([np.interp(T, L, P[:, i]) for i in range(3)], 1); M = np.stack([np.interp(T, L, M[:, i]) for i in range(3)], 1)
        for it in range(16):
            P[1:-1] = P[1:-1] * .5 + (P[2:] + P[:-2]) * .25; M[1:-1] = M[1:-1] * .5 + (M[2:] + M[:-2]) * .25
            for i in range(n):
                q, m, _, _ = w.tb.find_nearest(Vector(P[i])); q, m = np.array(q), np.array(m); e = (P[i] - q) @ m
                if e < off: P[i] = P[i] + m * (off - e) * .8; M[i] = M[i] * .6 + m * .4
        M = N(M); D = N(np.gradient(P, axis=0)); B = N(np.cross(M, D)); K = np.linspace(-.5, .5, 9); V = P[:, None] + B[:, None] * (K[None, :, None] * width) + M[:, None] * ((.25 - K ** 2) * .12)[None, :, None]; U = np.stack(np.broadcast_arrays(T[:, None], K[None] * width), -1) * uvs; sheet(V, mat, thick, U, 1, flip=(side > 0), name='lapel')
        if trim: tube(V[:, 0] + M * thick * .5, tr, trim); tube(V[:, -1] + M * thick * .5, tr, trim)
    def mirror(w, az, z, r, mat, rim, off=.16, core=None):
        q, n = w.at(az, z); q = q + n * off; F = frame(q, n, [0, 0, 1]); lathe([(0.001, .10), (r * .28, .095), (r * .34, .05), (r * .62, .06), (r * .70, .03), (r * .92, .0), (r, -.05)], F, mat, n=56, uvs=1); ring = [(math.sin(a) * r, -math.cos(a) * r, -.01) for a in np.linspace(0, 2 * np.pi, 56, endpoint=False)]; tube(np.array(ring) @ F[:3, :3].T + F[:3, 3], .04, rim, close=True); ring = np.array(ring) * [.66, .66, 1] + [0, 0, .055]; tube(ring @ F[:3, :3].T + F[:3, 3], .018, rim, close=True)
        for a in np.linspace(0, 2 * np.pi, 16, endpoint=False): ball((np.array([math.sin(a) * r * .82, -math.cos(a) * r * .82, .02]) @ F[:3, :3].T) + F[:3, 3], .026, rim, seg=10)
        if core: ball(q + n * .10, r * .22, core, seg=20)
    def bell(w, k, mat, r0=.62, r1=1.15, droop=1.5, a=-.25, z=.96, folds=.07, uvs=1., trim=None, inner=None, seed=1):
        # a wide hanging sleeve from the upper arm to the wrist
        S, E, W = w.sh[k], w.el[k], w.wr[k]; n, m = 72, 44; P = np.zeros((n + 1, m, 3)); U = np.zeros((n + 1, m, 2)); A = np.linspace(0, 2 * np.pi, n + 1); dn = np.array([0, 0, -1.])
        for j, t in enumerate(np.linspace(0, 1, m)):
            x = a + (z - a) * t; c = E + (W - E) * x if x > 0 else E + (S - E) * (-x); d = N(((W - E) if x > .15 else (W - E) * .5 + (E - S) * .5)[None])[0]; up = N((-dn - d * (-dn @ d))[None])[0]; sd = np.cross(d, up); r = r0 + (r1 - r0) * t ** 1.3
            for i, h in enumerate(A): lo = max(0, -math.cos(h)); fo = folds * (math.sin(h * 5 + t * 4 + seed) + .35 * math.sin(h * 9 - t * 6)) * (.5 + .5 * t); P[i, j] = c + up * math.cos(h) * (r * .62 + fo) + sd * math.sin(h) * (r * .72 + fo) + dn * lo ** 1.3 * droop * t ** 1.5; U[i, j] = (h * r0 * uvs, t * 3 * uvs)
        P[-1] = P[0]; sheet(P, mat, .04, U, 1, name='bell'); trim and tube(P[:-1, -1], .05, trim, close=True)
        if inner: q = P.copy(); q = q[:, -8:] * .985 + P.mean((0,))[None, -8:] * .015; sheet(q, inner, 0, None, 1)
        return P
    def vambrace(w, k, mat, trim=None, off=.10, a=.12, z=.92, flare=.10, uvs=1.):
        E, W = w.el[k], w.wr[k]; ax = N((W - E)[None])[0]; L = np.linalg.norm(W - E); F = frame(E, ax, [0, 1, .2]); pr = [(.50 - .20 * t + off + flare * (1 - t) ** 3, L * (a + (z - a) * t)) for t in np.linspace(0, 1, 12)]; lathe(pr, F, mat, n=48, thick=.03, uvs=uvs, sub=1)
        if trim:
            for t in (0, -1): r, h = pr[t]; A = np.linspace(0, 2 * np.pi, 40, endpoint=False); tube(np.stack([np.sin(A) * (r + .02), -np.cos(A) * (r + .02), np.full(40, h)], 1) @ F[:3, :3].T + F[:3, 3], .035, trim, close=True)
    def gorget(w, mat, trim=None, r=.86, h=.75, flare=.35, open_=36, lean=.0, z=-.35, back=.25, thick=.05, uvs=1.):
        # a standing collar, higher at the back, open in front
        c = w.neck + np.array([0, .05, z]); A = np.radians(np.linspace(open_, 360 - open_, 61)); P = np.zeros((61, 11, 3)); U = np.zeros((61, 11, 2))
        for i, a in enumerate(A):
            hi = h * (.55 + .45 * (1 - math.cos(a)) / 2) + back * ((1 - math.cos(a)) / 2) ** 3
            for j, t in enumerate(np.linspace(0, 1, 11)): R = r + flare * t ** 1.6; P[i, j] = c + np.array([math.sin(a) * R * 1.08, -math.cos(a) * R * .95, hi * t + lean * math.cos(a)]); U[i, j] = (a * r * uvs, hi * t * uvs)
        sheet(P, mat, thick, U, 1, flip=True, name='gorget')
        if trim: tube(P[:, -1], .035, trim); tube(P[0], .03, trim); tube(P[-1], .03, trim)
        return P
    def scarf(w, mat, r=.72, tube_=.24, z=-.12, turns=1.35, front=.18, seed=2, squash=.7):
        g = np.random.default_rng(seed); A = np.linspace(-.4, turns * 2 * np.pi, 140); c = w.neck + np.array([0, .0, z]); P = np.stack([np.sin(A) * r * 1.12, -np.cos(A) * r * (1.0) - front * np.maximum(0, np.cos(A)), .10 * A / 6.28 * 1.6 - .22 * np.maximum(0, np.cos(A)) + .04 * np.sin(A * 3)], 1) + c; th = np.linspace(0, 2 * np.pi, 48, endpoint=False); T = N(np.gradient(P, axis=0)); O = N(P - (c + [0, 0, 0]) * np.array([1, 1, 0]) - np.stack([0 * A, 0 * A, P[:, 2]], 1)); B = np.cross(T, O); V = np.zeros((140, 48, 3))
        for i in range(140): rr = tube_ * (1 + .16 * np.sin(th * 5 + A[i] * 1.1) + .10 * np.sin(th * 9 - A[i] * 1.7 + 1) + .05 * np.sin(A[i] * 7 + th * 2)); V[i] = P[i] + (np.cos(th) * rr)[:, None] * O[i] * squash + (np.sin(th) * rr)[:, None] * B[i]
        V = np.concatenate([V, V[:, :1]], 1); sheet(V, mat, sub=1, uv=np.stack(np.broadcast_arrays(A[:, None] * .7, th.tolist() + [6.28] and np.linspace(0, 1.4, 49)[None]), -1), name='scarf')
    def cape(w, mat, spread=2.6, L=9., wind=(0, 0, 0), folds=9, amp=.16, seed=4, top=.35, trim=None, inner=None, fall=.55, clasp=None, wrap=62):
        # hangs from the shoulders, behind the arms
        nu, nv = 121, 60; P = np.zeros((nu, nv, 3)); U = np.zeros((nu, nv, 2)); g = np.random.default_rng(seed); ph = g.uniform(0, 6, 5); z0 = w.neck[2]
        for i, u in enumerate(np.linspace(-1, 1, nu)):
            az = 180 + u * (180 - wrap); a = math.radians(az); p0 = np.array([math.sin(a) * 1.02, -math.cos(a) * .80 + w.neck[1] + .08, z0 - .30 + top * (1 - math.cos(a)) / 2])
            for j, t in enumerate(np.linspace(0, 1, nv)):
                sx = abs(math.sin(a)); d = np.array([math.sin(a) * (spread - 1.0) * (1 - math.exp(-t * 7)), (-math.cos(a) * (.85 + .5 * t)) * (1 - math.exp(-t * 5)) + (.35 * sx) * min(1, t * 4), -L * max(0, t - .075 * sx) ** (1.0) * (1 if t > .075 * sx else 0) + .10 * sx * math.sin(min(1, t * 9) * math.pi)]); fo = amp * min(1, t * 2.4) * (math.sin(u * folds * 3.1 + ph[0] + t * 1.3) + .5 * math.sin(u * folds * 6.7 + ph[1] - t * 2)); d = d + np.array([math.sin(a) * fo, -math.cos(a) * fo, 0]) + np.array(wind) * t ** 1.7; P[i, j] = p0 + d; U[i, j] = (u * 3, -t * L * .5)
        o = sheet(P, mat, .05, U, 1, name='cape'); inner and (o.data.materials.append(inner))
        if trim: tube(P[0], .05, trim); tube(P[-1], .05, trim)
        return P
    def fur(w, pts, r, col, tip, n=26000, L=.36, mat=None, seed=5, lay=(0, -.3, -.5)):
        # a thick fur roll along a path
        g = np.random.default_rng(seed); P = np.array(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; T = N(np.gradient(P, axis=0)); S = []; W = []; rr = np.broadcast_to(np.asarray(r, float), (len(P),)); X = g.uniform(0, t[-1], n); Q = np.stack([np.interp(X, t, P[:, i]) for i in range(3)], 1); TT = N(np.stack([np.interp(X, t, T[:, i]) for i in range(3)], 1)); R = np.interp(X, t, rr); d = N(np.cross(TT, g.normal(size=(n, 3)))); d = N(d); ly = np.array(lay, float); cl = np.sin(X * 23) * .3; q = Q + d * R[:, None] * .9; l = L * g.uniform(.6, 1.15, n); d2 = N(d + ly * .8 + TT * cl[:, None] + g.normal(0, .22, (n, 3)))
        K = np.linspace(0, 1, 7); C = q[:, None] + d[:, None] * (l[:, None] * K * .55)[..., None] + d2[:, None] * (l[:, None] * K ** 1.6 * .65)[..., None]; curves(list(C), [np.interp(K, [0, 1], [.0075, .001])] * n, hairmat(col, rough=.42, rnd=.35, tip=tip), 'fur'); tube(P, rr * .97, plain(col, .9))
def plate(w, h, kind='rect', d=.035):
    n = 9; x = np.linspace(-1, 1, n); y = np.linspace(-1, 1, n); X, Y = np.meshgrid(x, y, indexing='ij')
    if kind == 'scale': X2 = X * np.sqrt(np.clip(1 - np.clip(-Y - .1, 0, 1) ** 2 * 1.1, .02, 1))
    elif kind == 'point': X2 = X * np.where(Y < -.3, np.clip((Y + 1.0) / .7, .03, 1), 1)
    else: X2 = X * np.where(Y < -.75, .9, 1)
    Z = d * (1 - .55 * X ** 2 - .15 * Y ** 2) + (.018 * np.exp(-(X / .18) ** 2) if kind != 'rect' else .0); V = np.stack([X2 * w / 2, Y * h / 2, Z], -1).reshape(-1, 3); return V, grid(n, n)
# ---- things worn on the head, in the head's own frame
class Head:
    def __init__(h, f): h.f = f
    def fr(h, p, tip=0, side=0): 
        R = b.rot((1, 0, 0), tip) @ b.rot((0, 1, 0), side); M = np.eye(4); M[:3, :3] = h.f.R.T @ R; M[:3, 3] = h.f.world(p); return M
    def on(h, az, z, off=0.):
        # the head's surface at a height, seen from its axis
        a = math.radians(az); d = np.array([math.sin(a), -math.cos(a), 0.]); c = np.array([0, .95, z]); q, n, _, _ = h.f.bvh.ray_cast(Vector(h.f.world(c + d * 5)), Vector(-h.f.world(d))); r = np.linalg.norm(h.f.local(np.array(q)) - c) if q else .9; return c + d * (r + off)
    def ring(h, z, off=.05, n=96, sm_=6):
        P = np.array([h.on(a, z(a) if callable(z) else z, off) for a in np.linspace(-180, 180, n, endpoint=False)])
        # ears stick out: smooth over them
        for _ in range(sm_): P = P * .4 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .3
        return P
    def band(h, z0, z1, mat, off=.06, thick=.04, uvs=1., trim=None, bulge=.03, rows=6, tr=.02):
        R = [h.ring((lambda t: (lambda a: (z0(a) if callable(z0) else z0) * (1 - t) + (z1(a) if callable(z1) else z1) * t))(t), off + bulge * math.sin(t * math.pi)) for t in np.linspace(0, 1, rows)]; P = np.stack(R, 1); A = np.linspace(-math.pi, math.pi, len(P), endpoint=False); L = h.f.world(P); P2 = np.concatenate([L, L[:1]], 0); A = np.r_[A, math.pi]; U = np.stack(np.broadcast_arrays(A[:, None] * .9 * uvs, P[0, :, 2][None] * uvs), -1); sheet(P2, mat, thick, U, 1, name='hband')
        if trim: tube(L[:, 0], tr, trim, close=True); tube(L[:, -1], tr, trim, close=True)
        return L
    def dome(h, z0, mat, off=.07, tall=.0, back=0., thick=.03, uvs=1., n=97, m=26, folds=0., nf=9, a0=-180, a1=180, wob=.0):
        # a cap or cloth over the skull from a rim height z0(az) to the crown
        P = np.zeros((n, m, 3)); U = np.zeros((n, m, 2)); c = np.array([0, .95, .35]); f = h.f
        for i, az in enumerate(np.linspace(a0, a1, n)):
            a = math.radians(az); q0 = h.on(az, z0(az) if callable(z0) else z0, off); v = q0 - c; e0 = math.atan2(v[2], math.hypot(v[0], v[1]))
            for j, t in enumerate(np.linspace(0, 1, m)):
                e = e0 + (math.pi / 2 - e0) * t; d = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); q, _, _, _ = f.bvh.ray_cast(Vector(f.world(c + d * 5)), Vector(-f.world(d))); r = np.linalg.norm(f.local(np.array(q)) - c) if q else 1.; fo = folds * math.sin(a * nf + t * 2) * math.sin(t * math.pi) ; k = math.sin(e) if e > 0 else 0; P[i, j] = c + d * (r + off + fo + wob * math.sin(a * 3 + t * 5)) + np.array([0, back, tall]) * k ** 1.6; U[i, j] = (a * .9 * uvs, e * 1.1 * uvs)
        for _ in range(5): Q = P.copy(); Q[:, 0] = P[:, 0] * .4 + (np.roll(P[:, 0], 1, 0) + np.roll(P[:, 0], -1, 0)) * .3; Q[:, 1:4] = P[:, 1:4] * .4 + (np.roll(P[:, 1:4], 1, 0) + np.roll(P[:, 1:4], -1, 0)) * .3; P = Q if a1 - a0 >= 359 else P
        if a1 - a0 >= 359: P[-1] = P[0]
        sheet(f.world(P), mat, thick, U, 1, name='dome'); return f.world(P)
def beard(f, pts, L, col, n=6000, flow=None, r=.0036, wob=.10, seed=8, lift=.01, tip=None, bv=(), steps=16, rough=.32, curl=0.):
    # pts(g) -> (x, z) in head coordinates or None; L(x, z) -> length
    g = np.random.default_rng(seed); S = []; W = []; flow = flow or (lambda p, t: np.array([p[0] * .1, -.25 + .3 * t, -1.])); K = 0
    cl = g.normal(size=(60, 2)) * [.35, .25] + [0, -.95]; cph = g.uniform(0, 6.28, 60)
    while len(S) < n and K < n * 4:
        K += 1; q = pts(g)
        if q is None: continue
        P, nn = f.onface(q[0], q[1], lift)
        if P is None: continue
        l = L(*q) * g.uniform(.72, 1.05); 
        if l < .02: continue
        ds = l / (steps - 1); p = P; d = N((nn * .9 + f.world(np.array([0, 0, -.5])))[None])[0]; row = [p]; ci = ((cl - np.array(q)) ** 2).sum(1).argmin(); ph = cph[ci]
        for i in range(steps - 1):
            t = i / (steps - 1); w_ = N(np.array(flow(f.local(p), t), float)[None])[0] + np.array([wob * math.sin(t * 6 + ph), 0, 0]) + np.array([(cl[ci][0] - q[0]) * .25 * t, 0, 0]) + curl * np.array([math.sin(t * 16 + ph), math.cos(t * 16 + ph), 0]); d = N((d + (f.world(w_) - d) * .30)[None])[0]; p = p + d * ds
            for v in (f.bvh, *bv):
                a, m, _, dd = v.find_nearest(Vector(p), .6)
                if a is not None:
                    e = (p - np.array(a)) @ np.array(m)
                    if e < .015 + .05 * t: p = p + np.array(m) * (.015 + .05 * t - e)
            row.append(p)
        S.append(np.array(row)); W.append(r * g.uniform(.8, 1.2) * np.interp(np.linspace(0, 1, steps), [0, .8, 1], [1, .75, .1]))
    curves(S, W, hairmat(col, rough=rough, rnd=.3, tip=tip), 'beard')
def feather(F, L, wd, col='#f4f4f0', tip=None, k=260, seed=1, curl=.12, quill=None, dark=.0):
    # one feather in a frame: grows along the frame's second axis, faces its third
    g = np.random.default_rng(seed); S = []; W = []; t = np.linspace(.12, .995, k); prof = lambda u: wd * (np.sin(np.clip(u * .92 + .06, 0, 1) ** .75 * np.pi) ** .55)
    for u in t:
        for sg in (1, -1):
            l = prof(u) * g.uniform(.94, 1.03); x = np.linspace(0, 1, 6); ang = .62 + .5 * u; S.append(np.stack([sg * x * l, u * L + x * l * ang * .9 + x ** 2 * l * .25, curl * wd * np.sin(x * 2.2) + g.normal(0, .003) + (.02 if sg > 0 else .0)], 1)); W.append(np.interp(x, [0, 1], [.012, .004]) * (L / 3 + .4))
    M = np.asarray(F, float); S = [q @ M[:3, :3].T + M[:3, 3] for q in S]; curves(S, W, hairmat(col, rough=.55, rnd=.08, tip=tip), 'feather'); q = np.stack([np.zeros(20), np.linspace(-.25, 1, 20) * L, np.full(20, .015)], 1) @ M[:3, :3].T + M[:3, 3]; tube(q, np.linspace(.028, .006, 20), quill or plain('#e9e0c8', .4))
