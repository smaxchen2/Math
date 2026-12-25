# One person: shaped, posed, skinned, with eyes, lashes and brows. Units are decimetres, eyes at the origin, facing -y.
import bpy, numpy as np, math
import body as b, stage as s
from mathutils import Vector
from mathutils.bvhtree import BVHTree
N = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def sm(a, b_, x): t = np.clip((x - a) / (b_ - a), 0, 1); return t * t * (3 - 2 * t)
FB = b.FACES[b.FMAT == 0]
DOM = np.array([b._names[i].replace('____head', '') for i in b.SI[np.arange(len(b.SI)), b.SW.argmax(1)]])
def nodes(m): m.use_nodes = True; return m.node_tree
class Mat:
    def __init__(s_, name): s_.m = bpy.data.materials.new(name); s_.t = nodes(s_.m); s_.p = s_.t.nodes.get('Principled BSDF'); s_.out = s_.t.nodes.get('Material Output')
    def n(s_, kind, **k):
        x = s_.t.nodes.new('ShaderNode' + kind)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def l(s_, a, c): s_.t.links.new(a, c); return s_
    def set(s_, **k):
        for a, v in k.items(): s_.p.inputs[a.replace('_', ' ')].default_value = s.lin(v) if isinstance(v, str) else v
        return s_
    def mix(s_, f, a, c, mode='MIX'):
        x = s_.n('Mix', data_type='RGBA', blend_type=mode); F, A, B = x.inputs[0], x.inputs[6], x.inputs[7]
        for sock, v in ((F, f), (A, a), (B, c)):
            if hasattr(v, 'links'): s_.l(v, sock)
            else: sock.default_value = s.lin(v) if isinstance(v, str) else v
        return x.outputs[2]
    def ramp(s_, f, stops):
        r = s_.n('ValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = s.lin(c) if isinstance(c, str) else (c, c, c, 1)
        s_.l(f, r.inputs[0]); return r.outputs[0]
    def math(s_, op, a, c=0.):
        x = s_.n('Math', operation=op)
        for i, v in enumerate((a, c)):
            if hasattr(v, 'links'): s_.l(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[0]
    def noise(s_, scale, detail=4, rough=.55, vec=None): x = s_.n('TexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; vec and s_.l(vec, x.inputs[0]); return x.outputs[0]
    def attr(s_, name): return s_.n('Attribute', attribute_name=name)
    def bump(s_, h, strength=.3, dist=.02, nrm=None): x = s_.n('Bump'); x.inputs['Strength'].default_value = strength; x.inputs['Distance'].default_value = dist; s_.l(h, x.inputs['Height']); nrm and s_.l(nrm, x.inputs['Normal']); return x.outputs[0]
def enlarge(v, k):
    if not k: return v
    v = v.copy()
    for a, e in ((14598, 14670), (14670, 14742)):
        c = (v[a:e].max(0) + v[a:e].min(0)) / 2; r = (v[a:e].max(0) - v[a:e].min(0))[1] / 2; d = np.linalg.norm(v - c, axis=1) / r; w = np.exp(-(d / 1.9) ** 4 if k < .5 else -(d / 2.35) ** 2.4)[:, None]; v = v + (v - c) * w * np.array([k, k * 1.12, k * .7])
    return v
def toon(v, k):
    # towards an animated film: a shorter lower face, a small nose and mouth, a narrow jaw, full cheeks. Raw axes: x side, y up, z front.
    v = v.copy(); c = np.array([(v[a:e].max(0) + v[a:e].min(0)) / 2 for a, e in ((14598, 14670), (14670, 14742))]).mean(0); w = b.HEADW; g = lambda q, *r: np.exp(-sum(((q[:, i] - m) / s_) ** 2 for i, (m, s_) in enumerate(r)))
    lip = np.maximum(b.mask(['mouth/mouth-upperlip-volume-incr']), b.mask(['mouth/mouth-lowerlip-volume-incr'])) > .4; my = v[lip, 1].mean() - c[1]; mz = v[lip, 2].max()
    q = v - c; nz = q[(np.abs(q[:, 0]) < .06) & (q[:, 1] < -.15) & (q[:, 1] > my + .12) & (w > .9)]; tip = nz[nz[:, 2].argmax()]
    n = g(q, (0, .20), (tip[1] + .03, .20), (tip[2], .45)) * w; base = tip[2] - .24; v[:, 0] -= q[:, 0] * n * .30 * k; v[:, 2] -= np.maximum(q[:, 2] - base, 0) * n * .34 * k; v[:, 1] += n * .055 * k
    q = v - c; m = g(q, (0, .34), (my, .17), (mz - c[2], .5)) * w; v[:, 0] -= q[:, 0] * m * .16 * k; v[:, 1] -= (q[:, 1] - my) * m * .10 * k; v[:, 1] += m * .05 * k
    q = v - c; low = np.clip((-q[:, 1]) / 1.15, 0, 1); v[:, 1] += low * .125 * k * w; v[:, 0] -= q[:, 0] * sm(-.30, -1.05, q[:, 1]) * (q[:, 1] > -1.6) * .13 * k * w * (q[:, 2] > -1.2)
    q = v - c; ck = sum(g(q, (sg * .46, .22), (-.40, .20), (tip[2] - .35, .5)) for sg in (1, -1)) * w; v[:, 2] += ck * .045 * k; return v
class Fig:
    def __init__(f, sliders, pose=None, skin='#f0c8a8', lip='#c4675c', blush='#e08a70', scalp_='#1a1416', liner='#1a0e10', shadow=None, hairline=None, turn=(0, 0, 0), gaze=(0, -30, 0), eye=.0, rough=.42, bigger=.12, iris=None, contour=1., headscale=0., glow=.12, spark=.016, cam=None, rug=0., stub='#4a4a52', toony=0.):
        v = b.shape(sliders); v = enlarge(b.bighead(v, headscale) if headscale else v, bigger); v = toon(v, toony) if toony else v; f.glow, f.spark, f.toony = glow, spark, toony; v, f.M = b.pose(v, pose or {}); v = b.tob(v); le, re = v[14598:14670], v[14670:14742]
        def sph(p): A = np.c_[2 * p, np.ones(len(p))]; x = np.linalg.lstsq(A, (p ** 2).sum(1), rcond=None)[0]; return x[:3], math.sqrt(x[3] + x[:3] @ x[:3])
        (cl, rl), (cr, rr) = sph(le), sph(re); f.off = (cl + cr) / 2; v = v - f.off; f.v = v; f.eyes = [(cl - f.off, rl), (cr - f.off, rr)]
        f.X = N((f.eyes[0][0] - f.eyes[1][0])[None])[0]; hd = f.M['head'][:3, :3]; T = lambda q: np.array([q[0], -q[2], q[1]]); f.F = T(hd @ np.array([0, 0, 1.])); f.U = T(hd @ np.array([0, 1., 0]))
        f.hc = -f.F * .95 + f.U * .55; f.R = np.stack([f.X, -f.F, f.U])   # head frame: rows are left, back, up
        f.J = lambda n, e='head': np.array([v[b.JP[f'{n}____{e}']].mean(0)[i] for i in range(3)])
        f.dom = DOM; f.nv = 13380; f.head = np.isin(DOM[:f.nv], [n for n in set(DOM) if n.startswith(('head', 'jaw', 'oris', 'levator', 'special', 'temporalis', 'oculi', 'orbicularis', 'risorius', 'eye', 'tongue'))])
        f.bvh = BVHTree.FromPolygons([tuple(p) for p in v[:f.nv]], [tuple(q) for q in FB]); f.nrm = f.normals(v[:f.nv], FB)
        h = f.local(v[:f.nv]); f.h = h; az = np.degrees(np.arctan2(np.abs(h[:, 0]), -(h[:, 1] - .95))); f.az = az
        f.hl = hairline or ([0, 18, 34, 48, 62, 78, 92, 104, 125, 180], [.78, .80, .77, .60, .25, .05, .1, -.35, -.75, -.85]); f.zh = np.interp(az, *f.hl)
        f.scalp = sm(-.10, .10, h[:, 2] - f.zh) * f.head * (np.abs(h[:, 0]) < 2)
        up, lo = b.mask(['mouth/mouth-upperlip-volume-incr'])[:f.nv], b.mask(['mouth/mouth-lowerlip-volume-incr'])[:f.nv]; ls = (np.maximum(up, lo) > .2)
        mz = (h[(up > .4) & (np.abs(h[:, 0]) < .05), 2].min() + h[(lo > .3) & (np.abs(h[:, 0]) < .05), 2].max()) / 2; mw = np.abs(h[ls, 0]).max() * (.93 if not toony else 1.12); ut = h[(up > .5) & (np.abs(h[:, 0]) < .1), 2].max() - mz; lt = mz - h[(lo > .5) & (np.abs(h[:, 0]) < .05), 2].min(); f.mouth = (mz, mw, ut, lt)
        f.skin_mat(rough); o = s.mesh('body', v[:f.nv], FB, f.sk, sub=2, attrs={'scalp': f.scalp, 'hd': f.head.astype(float), 'cov': np.array([n.startswith(('spine', 'clavicle', 'shoulder', 'breast', 'pelvis', 'root', 'upperarm', 'lowerarm01', 'upperleg', 'lowerleg', 'foot', 'toe')) for n in DOM[:f.nv]], float)}); dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m2; f.obj = o
        n = len(m2.vertices); p = np.zeros(n * 3); m2.vertices.foreach_get('co', p); p = p.reshape(-1, 3); q = np.zeros(n); m2.attributes['scalp'].data.foreach_get('value', q); scalp = q.copy(); m2.attributes['hd'].data.foreach_get('value', q); H = f.local(p); X, Y, Z = H.T; front = (q > .5) & (Y < .5); ax = np.abs(X)
        d = np.min([np.linalg.norm(p - c, axis=1) / r for c, r in f.eyes], axis=0); upper = sm(-.02, .05, Z); lid = (1 - sm(1.01, 1.09, d)) * front; sh = (1 - sm(1.05, 1.8, d)) * front * upper
        x = np.clip(ax / mw, 0, 1); seam = mz + .012 * np.cos(x * 3.1) - .004; top = ut * (1 - x ** 2.3) * (1 - .20 * np.exp(-(ax / .035) ** 2)); bot = lt * 1.02 * np.clip(1 - x ** 2.2, 0, 1) ** .75; dz = Z - seam; e_ = .012
        lipm = np.where(dz > 0, 1 - sm(top - e_, top + e_, dz), 1 - sm(bot - e_ * 1.6, bot + e_ * 1.6, -dz)) * (1 - sm(.93, 1.0, ax / mw)) * front * (Y < .25); line = np.exp(-(dz / .010) ** 2) * (1 - sm(.96 - .16 * bool(toony), 1.08 - .12 * bool(toony), ax / mw)) * front
        ch = np.exp(-((ax - .50) ** 2 / .05 + (Z + .40) ** 2 / .035)) * front; ns = np.exp(-(X ** 2 / .02 + (Z + .46) ** 2 / .02)) * front
        ruga = np.zeros(n); hollow = np.zeros(n); beardm = np.zeros(n)
        if rug:
            def seg(a, b_, w0, w1):   # a crease from a to b on the front of the face, fading at both ends
                a, b_ = np.array(a), np.array(b_); d_ = b_ - a; Q = np.stack([ax, Z], 1) - a; t = Q @ d_ / (d_ @ d_); k = np.clip(t, 0, 1); r_ = np.linalg.norm(Q - k[:, None] * d_, axis=1); return np.exp(-(r_ / (w0 + (w1 - w0) * k)) ** 2) * np.clip(np.sin(np.clip(k, .06, .94) * 3.1416) * 1.6, 0, 1) * front
            ruga = .95 * seg((.065, .06), (.050, .34), .020, .014) + .80 * seg((.20, mz + ut + .20), (mw + .10, mz - .06), .024, .020) + .45 * seg((.13, -.13), (.42, -.26), .022, .016) + .30 * seg((mw + .03, mz - .04), (mw + .06, mz - .20), .020, .015)
            hollow = np.exp(-((ax - .60) ** 2 / .030 + (Z + .50 - (ax - .60) * .45) ** 2 / .035)) * front * .8 + np.exp(-((ax - .30) ** 2 / .05 + (Z - .13) ** 2 / .006)) * front * .7 + np.exp(-((ax - .80) ** 2 / .02 + (Z - .30) ** 2 / .05)) * (q > .5) * .5
            beardm = sm(mz + .24, mz + .02, Z) * (1 - sm(-1.25, -1.42, Z)) * (q > .5) * (Y < 1.0) * np.clip(np.maximum(sm(mw * .75, mw * 1.35, ax), np.maximum(sm(mz - lt - .03, mz - lt - .10, Z), sm(mz + ut * .8, mz + ut + .05, Z) * (ax < mw * 1.2))), 0, 1) * (1 - lipm)
            nn = np.zeros(n * 3); m2.vertices.foreach_get('normal', nn); p = p - nn.reshape(-1, 3) * ((ruga * .024 + hollow * .030) * rug)[:, None]; m2.vertices.foreach_set('co', p.ravel())
        C = lambda c: np.array(s.lin(c)[:3]); col = np.tile(C(skin), (n, 1)); mx = lambda c, m: col + (C(c) - col) * np.clip(m, 0, 1)[:, None]
        col = mx(blush, ch * .30 + ns * .16)
        ct = np.exp(-((ax - .66) ** 2 / .035 + (Z + .52 - (ax - .66) * .5) ** 2 / .05)) * front * .5 + np.exp(-((ax - .20) ** 2 / .010 + (Z + .10) ** 2 / .05)) * front * .28 + np.exp(-(ax ** 2 / .06 + (Z + .92) ** 2 / .004)) * front * .25 + (1 - sm(-1.7, -1.05, Z)) * .35 * (Y < 1.2) * (q > .5); dk = tuple(x * y for x, y in zip(C(skin), (.62, .42, .34))); col = col + (np.array(dk) - col) * np.clip(ct * contour, 0, 1)[:, None]
        if rug: deep = tuple(np.array(dk) * (.62, .55, .6)); col = col + (np.array(deep) - col) * np.clip((ruga * .55 + hollow * .22) * rug, 0, 1)[:, None]; col = mx(stub, beardm * .30 * rug)
        if shadow: col = mx(shadow, sh * (.55 if not toony else .22 * (1 - sm(1.05, 1.45, d))))
        col = mx(lip, lipm * .92); col = mx('#5a1c1a', line * .75); col = mx(liner, lid * (.25 + .75 * upper)); col = mx(scalp_, scalp)
        for k, a_ in (('col', np.c_[col, np.ones(n)]),): m2.attributes.new(k, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', a_.ravel())
        m2.attributes.new('lip', 'FLOAT', 'POINT').data.foreach_set('value', lipm); f.make_eyes(gaze, eye, iris)
    def cover(f, z):
        # skin that clothes hide is removed, so it can never show through them
        import bmesh
        m = f.obj.data; q = np.zeros(len(m.vertices)); m.attributes['cov'].data.foreach_get('value', q); p = np.zeros(len(q) * 3); m.vertices.foreach_get('co', p); gone = (q > .5) & (p.reshape(-1, 3)[:, 2] < z); bm = bmesh.new(); bm.from_mesh(m); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.where(gone)[0]], context='VERTS'); bm.to_mesh(m); bm.free(); m.update()
    def local(f, p): return np.asarray(p) @ f.R.T
    def world(f, p): return np.asarray(p) @ f.R
    def normals(f, v, F):
        a, b_, c, d = (v[F[:, i]] for i in range(4)); n = np.cross(c - a, d - b_); o = np.zeros_like(v)
        for i in range(4): np.add.at(o, F[:, i], n)
        return N(o)
    def skin_mat(f, rough):
        m = f.sk = None; M = Mat('skin'); c = M.attr('col').outputs[0]; lip = M.attr('lip').outputs[2]; M.l(c, M.p.inputs['Base Color'])
        M.set(Subsurface_Weight=.32, Subsurface_Scale=.055, Specular_IOR_Level=.42); M.p.inputs['Subsurface Radius'].default_value = (1, .32, .18)
        r = M.math('SUBTRACT', rough, M.math('MULTIPLY', lip, .16)); M.l(r, M.p.inputs['Roughness']); g = M.n('TexCoord').outputs['Object']; M.l(M.bump(M.noise(95, 3, .6, g), .06, .006), M.p.inputs['Normal']); f.sk = M.m
    def make_eyes(f, gaze, big, iris=None):
        M = Mat('eye'); o = M.n('TexCoord').outputs['Object']; sep = M.n('SeparateXYZ'); M.l(o, sep.inputs[0]); X, Y, Z = sep.outputs; r = M.math('SQRT', M.math('ADD', M.math('MULTIPLY', X, X), M.math('MULTIPLY', Z, Z)))
        ic = f.iris = iris or ['#0c0706', '#3a2318', '#8a5a34']; R = .50 + big; f.ir = R
        ang = M.math('ARCTAN2', Z, X); cv = M.n('CombineXYZ'); M.l(M.math('MULTIPLY', ang, 9), cv.inputs[0]); M.l(M.math('MULTIPLY', r, 2.4), cv.inputs[1]); fib = M.noise(1.6, 3, .6, cv.outputs[0]); low = M.math('ADD', M.math('MULTIPLY', Z, -.9), .45)
        f.im = M; base = M.mix(M.ramp(M.math('ADD', M.math('MULTIPLY', fib, .45), M.math('MULTIPLY', low, .75)), [(.38, 0.), (.95, .85)]), ic[1], ic[2]); k = lambda a, c: M.ramp(r, [(a, 0.), (c, 1.)])
        iris = M.mix(k(R * .80, R * .985), M.mix(k(R * (.42 if not f.toony else .50), R * (.50 if not f.toony else .56)), '#050305', base), ic[0]); white = M.mix(M.ramp(Z, [(.10, 0.), (.75, 1.)]), '#e9e4e4', '#8d8088'); M.l(M.mix(k(R * .985, R * 1.05), iris, white), M.p.inputs['Base Color']); M.set(Roughness=.12, Coat_Weight=1. if not f.toony else .12, Coat_Roughness=.02, Specular_IOR_Level=.6 if not f.toony else .15, Subsurface_Weight=.05, Subsurface_Scale=.03)
        M.l(M.mix(k(R * .5, R * .95), M.mix(.5, '#000000', ic[2]), '#000000'), M.p.inputs['Emission Color']); M.set(Emission_Strength=f.glow)
        for c, r_ in f.eyes:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=1); e = bpy.context.object; e.data.materials.append(M.m); e.data.polygons.foreach_set('use_smooth', [True] * len(e.data.polygons)); e.location = c; e.scale = [r_ * .985] * 3
            e.rotation_euler = (Vector(gaze) - Vector(c)).to_track_quat('-Y', 'Z').to_euler()
        # catchlights: a large one up and to the light, a small one opposite
        if f.spark:
            W = Mat('spark'); W.set(Base_Color='#ffffff', Emission_Color='#ffffff', Emission_Strength=2.2, Roughness=.3); g = N(np.array(gaze, float)[None])[0]; rt = N(np.cross(g, [0, 0, 1.])[None])[0]; up = np.cross(rt, g)
            for c, r_ in f.eyes:
                for x, y, q in ((-.20, .24, 1.0), (.20, -.20, .5)):
                    p = c + (g * math.sqrt(1 - x * x - y * y) + rt * x + up * y) * r_ * 1.0; bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1); e = bpy.context.object; e.data.materials.append(W.m); e.data.polygons.foreach_set('use_smooth', [True] * len(e.data.polygons)); e.location = p; e.scale = (f.spark * q, f.spark * q * .35, f.spark * q * 1.15); e.rotation_euler = (Vector(gaze) - Vector(c)).to_track_quat('-Y', 'Z').to_euler()
    # points on the face seen from the front, in head coordinates
    def onface(f, x, z, lift=0.):
        o = f.world([x, -6, z]); q, n, _, _ = f.bvh.ray_cast(Vector(o), Vector(-f.F)); return (np.array(q) + np.array(n) * lift, np.array(n)) if q else (None, None)
    def lashes(f, col='#0d0708', L=.12, n=70, low=.35, thick=.0045, only=-9.):
        # rows of tapered hairs from the lid edge strips the base mesh already carries
        S = []; W = []
        for (a, k), sc in (((14742, 0), 1), ((14867, 1), 1)):
            c, r = f.eyes[k]; p = f.v[f.nv:] ; ring = f.lidring(k)
            for part, ln in ((ring[0], L), (ring[1], L * low)):
                t = np.linspace(0, 1, len(part)); 
                for u in np.linspace(.02, .98, n if ln == L else n // 2):
                    q = np.array([np.interp(u, t, part[:, j]) for j in range(3)]); h = f.local(q - c); out = (h[0] if k == 0 else -h[0]) / r; sgn = 1 if ln == L else -1
                    if out < only: continue
                    d = f.world(N(np.array([[(.75 * out + .25) * (1 if k == 0 else -1), -1.1, sgn * .55]]))[0]); g = f.world([0, -.1, sgn * 1.]); l = ln * (.62 + .5 * sm(-.6, .9, out)) * (.85 + .3 * np.random.rand()); d = N((d + np.random.randn(3) * .1)[None])[0]
                    tt = np.linspace(0, 1, 7)[:, None]; S.append(q + d * l * tt + g * l * .75 * tt ** 2); W.append(thick * (1 - tt[:, 0] ** 1.5 * .92))
        curves(S, W, hairmat(col, rough=.35, rnd=0.), 'lash')
    def lidring(f, k):
        c, r = f.eyes[k]; out = []
        for grp in ((10, 13) if k == 0 else (8, 12)):
            i = np.unique(b.FACES[b.FMAT == grp]); h = f.local(f.v[i] - c); h = h[np.linalg.norm(h, axis=1) < 1.13 * r]; h = h[h[:, 0].argsort()]; h = h[:, :] if k == 0 else h[::-1]
            t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(h, axis=0), axis=1))]; t /= t[-1]; K = np.linspace(0, 1, 40); q = np.stack([np.interp(K, t, h[:, j]) for j in range(3)], 1); q = np.array([q[max(0, a - 2):a + 3].mean(0) for a in range(40)]); q[:, 1] -= .012; out.append(f.world(q) + c)
        return out
    def liner(f, col='#0d0708', w=.010, wing=.05):
        S = []; W = []
        for k in (0, 1):
            u, _ = f.lidring(k); tip = u[-1] + f.world(np.array([wing * (1 if k == 0 else -1), .01, wing * .55])); q = np.vstack([u, tip]); S.append(q); W.append(w * np.interp(np.linspace(0, 1, len(q)), [0, .25, .75, .97, 1], [.25, .7, 1.1, .9, .05]))
        M = Mat('liner'); M.set(Base_Color=col, Roughness=.5); curves(S, W, M.m, 'liner')
    def brows(f, pts, col, n=420, w=.075, L=.20, thick=.0055, seed=1):
        # pts: inner to outer, (x, z, width factor) in head coordinates for their left side
        g = np.random.default_rng(seed); S = []; W = []; P = np.array(pts, float); t = np.linspace(0, 1, len(P))
        for sg in (1, -1):
            for _ in range(n):
                u = g.random() ** .9; x, z, k = (np.interp(u, t, P[:, j]) for j in range(3)); e = 1e-2; dx, dz = (np.interp(min(1, u + e), t, P[:, j]) - np.interp(max(0, u - e), t, P[:, j]) for j in (0, 1)); q = math.hypot(dx, dz) + 1e-9; dx, dz = dx / q, dz / q; o = g.uniform(-1, 1) * w * k; up = .75 * (1 - u) ** 2 - o / (w * 1.2) * .28
                l = L * (.45 + .55 * k) * (1 - .55 * u) * g.uniform(.7, 1.1); row = []
                for a in np.linspace(0, 1, 7):
                    px = x - dz * o + (dx - dz * up * (1 - a * .6)) * l * a; pz = z + dx * o + (dz + dx * up * (1 - a * .6)) * l * a; q_, _n = f.onface(sg * px, pz, .012 + .02 * math.sin(a * 3.1)); row.append(q_)
                if all(r is not None for r in row): S.append(np.array(row)); W.append(thick * (1 - np.linspace(0, 1, 7) ** 2 * .85))
        curves(S, W, hairmat(col, rough=.4, rnd=.1), 'brow')
def hairmat(col, rough=.28, rnd=.25, coat=0., tip=None, rr=.4, sheen=None):
    M = Mat('hair'); M.t.nodes.remove(M.p); h = M.n('BsdfHairPrincipled'); h.parametrization = 'COLOR'; h.inputs['Roughness'].default_value = rough; h.inputs['Radial Roughness'].default_value = rr; h.inputs['Random Roughness'].default_value = .2; h.inputs['Coat'].default_value = coat; i = M.n('HairInfo')
    c = M.mix(M.math('MULTIPLY', i.outputs['Random'], rnd), col, tuple(min(1, x * 2.4 + .02) for x in s.lin(col)[:3]) + (1,))
    if tip: c = M.mix(M.ramp(i.outputs['Intercept'], [(.35, 0.), (.95, 1.)]), c, tip)
    M.l(c, h.inputs['Color']); M.l(h.outputs[0], M.out.inputs[0]); return M.m
def curves(S, W, mat, name='hair'):
    if not len(S): return
    c = bpy.data.hair_curves.new(name); c.add_curves([len(q) for q in S]); c.position_data.foreach_set('vector', np.concatenate(S).astype(np.float32).ravel()); a = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.concatenate(W).astype(np.float32)); o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); c.materials.append(mat); return o
