# Hair: guides grown over the head by a flow, then filled with strands.
import numpy as np, math
from mathutils import Vector
from fig import N, sm, curves, hairmat
import os
DENS, THIN = float(os.environ.get('DENS', .6)), float(os.environ.get('THIN', 1.1))
class Hair:
    def __init__(h, f, bvhs=(), seed=3): h.f = f; h.g = np.random.default_rng(seed); h.bv = [f.bvh, *bvhs]; h.S = []; h.W = []
    def push(h, p, off):
        for bv in h.bv:
            q, n, _, d = bv.find_nearest(Vector(p), 1.5)
            if q is not None:
                q, n = np.array(q), np.array(n); e = (p - q) @ n
                if e < off: p = q + n * off + (p - q - n * e) * .5
        return p
    def grow(h, p, d, L, flow, n=22, off=.05, stiff=.25):
        # flow(p in head coordinates, t) -> wanted direction in head coordinates
        f = h.f; P = [np.array(p, float)]; d = N(np.array(d, float)[None])[0]; ds = L / (n - 1)
        for i in range(n - 1):
            w = f.world(flow(f.local(P[-1]), i / (n - 1))); d = d + (w - d) * stiff; d /= np.linalg.norm(d) + 1e-9; q = h.push(P[-1] + d * ds, off(i / (n - 1)) if callable(off) else off); d2 = q - P[-1]; d = d * .3 + d2 / (np.linalg.norm(d2) + 1e-9) * .7; P.append(q)
        return np.array(P)
    def fill(h, P, k, wide, thin, r=.0045, prof=None, wave=.012, cut=.18, up=None, frizz=0., m=5, spread=.55, fly=.03):
        # k strands round a guide; prof(t) scales the lock's cross-section along its length
        k = int(k * DENS); r = r * THIN; g = h.g; n = len(P); t = np.linspace(0, 1, n); prof = prof or (lambda t: np.interp(t, [0, .25, .6, 1], [.8, 1, .95, spread])); T = N(np.gradient(P, axis=0)); nr = []
        for p in P: q = h.f.bvh.find_nearest(Vector(p)); nr.append(np.array(p) - np.array(q[0]) if (np.array(p) - np.array(q[0])) @ (np.array(p) - np.array(q[0])) > 1e-6 else np.array(q[1]))
        nr = N(np.array(nr)) if up is None else np.tile(np.array(up, float), (n, 1)); Bn = N(np.cross(T, nr)); 
        for i in range(1, n):
            if Bn[i] @ Bn[i - 1] < 0: Bn[i] *= -1
        Bn = N(np.array([Bn[max(0, i - 2):i + 3].mean(0) for i in range(n)])); Nr = N(np.cross(Bn, T)); w = prof(t)
        a = g.uniform(-1, 1, k); c = g.uniform(-1, 1, k) * np.sqrt(np.clip(1 - a ** 2, .05, 1)); ph = g.uniform(0, 6.28, (k, 2)); fr = g.uniform(1.0, 2.6, (k, 2)); e = 1 - g.random(k) ** 2 * cut
        cn = np.c_[np.linspace(-.8, .8, m) + g.normal(0, .12, m), g.uniform(-.6, .6, m)]; cl = 1 - g.random(m) * cut * 1.6; own = np.abs(a[:, None] - cn[None, :, 0]).argmin(1); cph = g.uniform(0, 6.28, (m, 2)); cw = g.uniform(.6, 1.5, (m, 2)); fl = g.random(k) < fly; e = e * cl[own]
        for j in range(k):
            tt = t * e[j]; Q = np.stack([np.interp(tt, t, P[:, x]) for x in range(3)], 1); B = np.stack([np.interp(tt, t, Bn[:, x]) for x in range(3)], 1); R = np.stack([np.interp(tt, t, Nr[:, x]) for x in range(3)], 1); ww = np.interp(tt, t, w)
            wa = wave * np.sin(tt * 6.28 * fr[j, 0] + ph[j, 0]) * tt; wb = wave * np.sin(tt * 6.28 * fr[j, 1] + ph[j, 1]) * tt
            z = sm(.12, 1., t) * (.35 if fl[j] else 1.); o = own[j]; aj = a[j] * (1 - z) + (cn[o, 0] + (a[j] - cn[o, 0]) * .10) * z; cj = c[j] * (1 - z) + (cn[o, 1] + (c[j] - cn[o, 1]) * .12) * z
            wa = wa * (.35 + 2 * fl[j]) + wave * 2.2 * np.sin(tt * 6.28 * cw[o, 0] + cph[o, 0]) * tt; wb = wb * (.35 + 2 * fl[j]) + wave * 2.2 * np.sin(tt * 6.28 * cw[o, 1] + cph[o, 1]) * tt
            q = Q + B * ((aj * wide * ww + wa)[:, None]) + R * ((cj * thin * ww + thin * .35 * (1 - a[j] ** 2) * ww + wb)[:, None])
            if frizz: q = q + np.cumsum(g.normal(0, frizz, (n, 3)), 0) * t[:, None]
            h.S.append(q); h.W.append(r * (g.uniform(.75, 1.15)) * np.interp(t, [0, .7, 1], [1, .85, .12]))
    def root(h, az, el, lift=.02):
        # a point on the scalp: az from the front towards their left, el up from ear level, in degrees
        a, e = math.radians(az), math.radians(el); d = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); c = np.array([0, .95, .30]); o = h.f.world(c + d * 5); q, n, _, _ = h.f.bvh.ray_cast(Vector(o), Vector(-h.f.world(d))); return np.array(q) + np.array(n) * lift, np.array(n)
    def cap(h, knot, k=5200, lift=.045, r=.0045, zone=None, puff=0.):
        # hair combed over the skull from everywhere to a knot (head coordinates), lying close
        f, g = h.f, h.g; ob = f.obj.data; hv = f.h; ok = f.scalp > .35; F = np.array([q for q in __import__('fig').FB if ok[q].all()]); V = f.v; A = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 0]]), axis=1); idx = g.choice(len(F), k, p=A / A.sum()); u, w = g.random((2, k)); q = F[idx]
        P = (V[q[:, 0]] * ((1 - u) * (1 - w))[:, None] + V[q[:, 1]] * (u * (1 - w))[:, None] + V[q[:, 2]] * (u * w)[:, None] + V[q[:, 3]] * ((1 - u) * w)[:, None]); H = f.local(P); kn = np.array(knot, float); c = np.array([0, .95, .30]); n = 20; t = np.linspace(0, 1, n)
        for i in range(k):
            if zone and not zone(H[i]): continue
            a, e = H[i] - c, kn - c; ra, re = np.linalg.norm(a), np.linalg.norm(e); ua, ue = a / ra, e / re; th = math.acos(np.clip(ua @ ue, -1, 1)); 
            if th < 1e-3: continue
            row = []
            for x in t:
                d = (math.sin((1 - x) * th) * ua + math.sin(x * th) * ue) / math.sin(th) if math.sin(th) > 1e-3 else ua; o = c + d * 5; q_, nn, _, _ = f.bvh.ray_cast(Vector(f.world(o)), Vector(-f.world(d))); rr = np.linalg.norm(f.local(np.array(q_)) - c) if q_ else ra; b_ = lift * (.35 + .65 * g.random()) if x == 0 else b_; row.append(c + d * (rr + b_ * min(1, x * 6 + .15) + puff * math.sin(x * 3.1416) ** .8 * (.7 + .3 * math.sin(i)))) 
            row = np.array(row); row[-1] = kn + g.normal(0, .05, 3); row[-2] = (row[-3] + row[-1]) / 2; h.S.append(f.world(row)); h.W.append(np.full(n, r) * np.interp(t, [0, .06, 1], [.3, 1, 1]))
    def done(h, *a, **k): o = curves(h.S, h.W, hairmat(*a, **k)); h.S, h.W = [], []; return o
