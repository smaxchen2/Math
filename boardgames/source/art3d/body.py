# The human under the armour: MakeHuman's base mesh, shaped by its own sliders, posed by its own skeleton.
import json, zipfile, io, os, numpy as np
R = os.environ.get('R3D', '/home/user/r3d')
_d = json.load(open(f'{R}/npmd/x/models/human_full_size.json')); _z = zipfile.ZipFile(f'{R}/mhx/makehuman/data/targets.npz')
BASE = np.array(_d['vertices'], float).reshape(-1, 3); UV = np.array(_d['uvs'][0], float).reshape(-1, 2)
_f = np.array(_d['faces']).reshape(-1, 10)
_mats = [m.get('DbgName', '') for m in _d['materials']]
JP = _d['metadata']['joint_pos_idxs']; BONES = _d['bones']
SI = np.array(_d['skinIndices']).reshape(-1, 4); SW = np.array(_d['skinWeights'], float).reshape(-1, 4)
FACES, FUV, FMAT = _f[:, 1:5], _f[:, 6:10], _f[:, 5]
_INT = True
def target(v, name, w=1.0):
    n = f'targets/{name}'; i = np.load(io.BytesIO(_z.read(n + '.index.npy'))).astype(int); d = np.load(io.BytesIO(_z.read(n + '.vector.npy'))).astype(float)
    if not len(d): return
    if _INT: d = d / 1000.0
    v[i] += d * w
def shape(sl):
    v = BASE.copy()
    for k, w in sl.items():
        if w == 0: continue
        if '*' in k:
            for s in 'lr': target(v, k.replace('*', s), w)
        else: target(v, k, w)
    return v
def joint(v, n): return v[JP[n]].mean(0)
_names = [b['name'] for b in BONES]; _par = [b['parent'] for b in BONES]
def rot(ax, deg):
    ax = np.array(ax, float); ax /= np.linalg.norm(ax); a = np.radians(deg); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def pose(v, ps):
    # ps: bone -> list of (axis, degrees), about the bone's head, in world axes (x: their left, y: up, z: forward)
    M = [None] * len(BONES)
    for i, n in enumerate(_names):
        m = np.eye(4) if _par[i] < 0 else M[_par[i]]
        if n.endswith('____head') and n[:-8] in ps:
            h = joint(v, n); r = np.eye(3)
            q = ps[n[:-8]]
            if isinstance(q, np.ndarray): r = q
            else:
                for ax, d in q: r = rot(ax, d) @ r
            l = np.eye(4); l[:3, :3] = r; l[:3, 3] = h - r @ h; m = m @ l
        M[i] = m
    M = np.array(M); hv = np.c_[v, np.ones(len(v))]; out = np.zeros_like(v)
    for k in range(4): out += SW[:, k:k + 1] * np.einsum('nij,nj->ni', M[SI[:, k]], hv)[:, :3]
    return out, {n: M[i] for i, n in enumerate(_names)}
def mask(names, p=1.0):
    m = np.zeros(len(BASE))
    for n in names:
        t = np.zeros_like(BASE); target(t, n); a = np.linalg.norm(t, axis=1); m = np.maximum(m, a / a.max())
    return m ** p
def tob(v): return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)

def turn(a, c):
    a, c = a / np.linalg.norm(a), c / np.linalg.norm(c); x = np.cross(a, c); n = np.linalg.norm(x)
    return np.eye(3) if n < 1e-6 else rot(x, np.degrees(np.arctan2(n, a @ c)))
def basis(a, c): a = a / np.linalg.norm(a); c = c - a * (a @ c); c /= np.linalg.norm(c); return np.stack([a, c, np.cross(a, c)], 1)
def arm(v, side, hand, elbow, shaft=None, palm=None, curl=1.0, ps=None, fingers=None):
    # hand, elbow hint: rest-pose world points (x: their left, y up, z forward) measured from the point between the eyes. shaft: direction the thumb side points; palm: direction the palm faces.
    ps = {} if ps is None else ps; J = lambda n: joint(v, f'{n}.{side}____head'); o = (joint(v, 'eye.L____head') + joint(v, 'eye.R____head')) / 2; S, E, W = J('upperarm01'), J('lowerarm01'), J('wrist'); T = o + np.array(hand, float); H = o + np.array(elbow, float)
    a, c = np.linalg.norm(E - S), np.linalg.norm(W - E); d = T - S; L = min(np.linalg.norm(d), (a + c) * .995); d /= np.linalg.norm(d); T = S + d * L; k = (a * a + L * L - c * c) / (2 * L); h = np.sqrt(max(a * a - k * k, 0)); q = H - S; q = q - d * (q @ d); q /= np.linalg.norm(q); E2 = S + d * k + q * h
    R1 = turn(E - S, E2 - S); R2 = turn(R1 @ (W - E), T - E2) @ R1; ps[f'upperarm01.{side}'] = R1; ps[f'lowerarm01.{side}'] = R1.T @ R2
    I, P, M = J('finger2-1'), J('finger5-1'), J('finger3-1'); s0 = I - P; f0 = M - W; n0 = np.cross(f0, s0) * (1 if side == 'L' else -1); n0 /= np.linalg.norm(n0)
    if shaft is not None: ps[f'wrist.{side}'] = R2.T @ (basis(np.array(shaft, float), np.array(palm, float)) @ basis(s0, n0).T)
    ax = np.cross(f0 / np.linalg.norm(f0), n0)
    for k_ in (2, 3, 4, 5):
        cu = curl if fingers is None else fingers.get(k_, (curl, 0))[0]; sp = 0 if fingers is None else fingers.get(k_, (curl, 0))[1]
        for j, g in ((1, 72), (2, 88), (3, 52)): ps[f'finger{k_}-{j}.{side}'] = rot(ax, g * cu) @ (rot(n0, sp * (1 if side == 'L' else -1)) if j == 1 and sp else np.eye(3))
    if curl > .3:
        tf = 2 if fingers is None or fingers.get(2, (1, 0))[0] > .5 else 4
        # close the thumb over the forefinger
        fr = {k: ps[f'finger{tf}-{k}.{side}'] for k in (1, 2, 3)}; q1, q2, q3 = J(f'finger{tf}-1'), J(f'finger{tf}-2'), J(f'finger{tf}-3'); tp = joint(v, f'finger{tf}-3.{side}____tail'); A = fr[1]; p2 = q1 + A @ (q2 - q1); A2 = A @ fr[2]; p3 = p2 + A2 @ (q3 - q2); sd = s0 / np.linalg.norm(s0); goal = (p2 + p3) / 2 + n0 * .13 + sd * .02 - f0 / np.linalg.norm(f0) * .02
        nm = ['finger1-1', 'finger1-2', 'finger1-3']; pt = [J(x) for x in nm] + [joint(v, f'finger1-3.{side}____tail')]; G = [np.eye(3) for _ in nm]
        for it in range(60):
            for j in (2, 1, 0):
                r = turn(pt[3] - pt[j], goal - pt[j]); w = {0: .10, 1: .35, 2: .35}[j]; r = np.eye(3) + (r - np.eye(3)) * w; u_, _, vt = np.linalg.svd(r); r = u_ @ vt
                for k in range(j + 1, 4): pt[k] = pt[j] + r @ (pt[k] - pt[j])
                for k in range(j, 3): G[k] = r @ G[k]
        prev = np.eye(3)
        for x, g in zip(nm, G): ps[f'{x}.{side}'] = prev.T @ g; prev = g
    return ps

def _under(n):
    i = _names.index(n); out = {i}
    for j in range(len(_names)):
        k = j
        while k >= 0:
            if k == i: out.add(j); break
            k = _par[k]
    return out
HEADW = sum(SW[:, k] * np.isin(SI[:, k], list(_under('head____head'))) for k in range(4))
def bighead(v, k):
    c = joint(v, 'head____head'); return v + (v - c) * (HEADW * k)[:, None]
