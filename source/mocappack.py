#!/usr/bin/env python3
"""Real dance motion capture -> src/mocap-data.js.
Data: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH conversion by Bruce Hahne, from github.com/una-dinosauria/cmu-mocap
usage: python3 -I mocappack.py <folder that holds data/NNN/NNN_NN.bvh> <out.js>
Each clip is cut to whole beats, its footfalls are pulled onto the beat, its ends are melted together, and planted feet are pinned."""
import sys, json, base64, numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Rot
from scipy.ndimage import gaussian_filter1d
SRC, OUT = sys.argv[1], sys.argv[2]; PB = 12; Q16 = 8000; FPS = 60
# id, take, start s, length s, beats, turn (deg, so that kicks do not point straight at the camera), what lands on the beat
CLIPS = [('charleston', '93_03', 1.17, 1.97, 4, 38, 'foot'), ('kicks', '90_31', 3.47, 2.13, 4, 0, 'hip'), ('twist', '15_04', 110.77, 3.03, 8, 0, 'yaw'), ('patch', '15_04', 118.2, 4.77, 8, 0, 'hand'), ('toprock', '85_12', 12.05, 3.75, 8, 0, 'foot')]
def bvh(n, step=2):
    a, b = open('%s/data/%03d/%s.bvh' % (SRC, int(n.split('_')[0]), n)).read().split('MOTION'); N, par, off, ch, st, cur = [], [], [], [], [], 0
    for l in a.splitlines():
        t = l.split()
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): N.append(t[1]); par.append(st[-1] if st else -1); off.append(None); ch.append(None); cur = len(N) - 1
        elif t[0] == 'End': cur = -9
        elif t[0] == '{': st.append(cur)
        elif t[0] == '}': st.pop()
        elif t[0] == 'OFFSET' and cur != -9: off[cur] = [float(x) for x in t[1:]]
        elif t[0] == 'CHANNELS': ch[cur] = t[2:]
    X = np.array([[float(v) for v in l.split()] for l in b.split('\n')[3:] if l.strip()]); X = np.concatenate([X[:1], X[1::step]]); P, R, k = [], [], 0
    for j in range(len(N)):
        o = np.tile(np.array(off[j]), (len(X), 1)); ax = ''; an = []
        for c in ch[j]:
            if 'position' in c: o[:, 'XYZ'.index(c[0])] = X[:, k]
            else: ax += c[0]; an.append(X[:, k])
            k += 1
        r = Rot.from_euler(ax, np.array(an).T, degrees=True); p = par[j]; P.append(o if p < 0 else P[p] + R[p].apply(o)); R.append(r if p < 0 else R[p] * r)
    return {n: p for n, p in zip(N, P)}, {n: r for n, r in zip(N, R)}
def rvmix(a, b, k): return a * Rot.from_rotvec((a.inv() * b).as_rotvec() * k)
def runs(c):  # cyclic runs of True
    n = len(c)
    if c.all(): return [np.arange(n)]
    s = [i for i in range(n) if c[i] and not c[i - 1]]; out = []
    for i in s:
        r = []
        while c[i % n]: r.append(i % n); i += 1
        out.append(np.array(r))
    return out
def clip(id, take, t0, L, beats, turn, key):
    P, R = bvh(take); T0 = {n: r[0] for n, r in R.items()}; P = {n: p[1:] for n, p in P.items()}; D = {n: r[1:] * T0[n].inv() for n, r in R.items()}
    leg = np.linalg.norm(P['LeftUpLeg'][0] - P['LeftLeg'][0]) + np.linalg.norm(P['LeftLeg'][0] - P['LeftFoot'][0]); i0, i1 = int(t0 * FPS), int((t0 + L) * FPS)
    v = (P['LeftUpLeg'] - P['RightUpLeg'])[i0:i1].mean(0); yaw = -np.arctan2(v[2], v[0]); F = Rot.from_euler('y', turn - np.degrees(yaw), degrees=True)
    P = {n: F.apply(p) / leg for n, p in P.items()}; D = {n: F * r for n, r in D.items()}
    hip = (P['LeftUpLeg'] + P['RightUpLeg']) / 2; ft = {}
    for s in ('Left', 'Right'):
        a, b = P[s + 'Foot'], P[s + 'ToeBase']; w = slice(max(0, i0 - 30), i1 + 30); h = np.minimum(a[:, 1] - np.percentile(a[w, 1], 4), b[:, 1] - np.percentile(b[w, 1], 4)); f = a * .5 + b * .5; f[:, 1] = np.maximum(0, h); ft[s] = f
    fl = np.percentile(np.minimum(P['LeftFoot'][i0:i1, 1], P['RightFoot'][i0:i1, 1]), 4); hip[:, 1] = hip[:, 1] - fl  # hip over the ankle on the floor: 1 = straight legs
    if id == 'kicks':  # filmed hanging back from a support with both feet far in front: put the feet under him, and call the lower one the standing one
        z = (ft['Left'][i0:i1, 2] + ft['Right'][i0:i1, 2]).mean() / 2 - hip[i0:i1, 2].mean() - .12; lo = gaussian_filter1d(np.minimum(P['LeftFoot'][:, 1], P['RightFoot'][:, 1]), 1.5)
        for s in ft: ft[s][:, 2] -= z; ft[s][:, 1] = np.maximum(0, P[s + 'Foot'][:, 1] - lo - .02)
        hip[:, 1] += .16
    con = {}
    for s in ft: v = np.linalg.norm(np.gradient(gaussian_filter1d(ft[s], 2, axis=0), axis=0), axis=1) * FPS; con[s] = (ft[s][:, 1] < .05) & (v < (9 if id == 'kicks' else .75))
    # beat: where in the bar do the accents fall, and what must be stretched so that they fall on it
    if key == 'foot': ev = [i for s in con for i in range(i0, i1) if con[s][i] and not con[s][i - 1]]
    elif key == 'hand':  # both fists go round together: the beat is where they are furthest to one side
        x = P['LeftArm'] - P['RightArm']; y = gaussian_filter1d(((P['LeftHand'] + P['RightHand']) / 2 * x).sum(1) - (P['Neck'] * x).sum(1), 4); ev = [i for i in range(i0, i1) if (y[i] - y[i - 1]) * (y[i + 1] - y[i]) <= 0]
    elif key == 'hip': y = gaussian_filter1d(hip[:, 1], 3); ev = [i for i in range(i0, i1) if y[i] < y[i - 1] and y[i] <= y[i + 1]]
    else: y = gaussian_filter1d(np.unwrap(D['Hips'].as_euler('YXZ')[:, 0]), 4); ev = [i for i in range(i0, i1) if (y[i] - y[i - 1]) * (y[i + 1] - y[i]) <= 0]
    ev = np.array(sorted(ev)); b = (ev - i0) / (i1 - i0) * beats; ph = max(np.linspace(0, 1, 60, endpoint=False), key=lambda p: np.cos(2 * np.pi * (b + p)).sum() + .4 * np.cos(4 * np.pi * (b + p)).sum()); b = b + ph
    kt, kb = [], []
    for e, x in zip(ev, b):
        q = round(x); q = q if abs(x - q) < .3 else round(x * 2) / 2
        if (not kb or (q - kb[-1] >= .5 and (q - kb[-1]) / max(1e-6, (e - kt[-1]) / (i1 - i0) * beats) < 1.7)) and q - (kb[0] if kb else q) < beats - .4: kt.append(e); kb.append(q)
    raw = np.abs(b - np.round(b)).mean(); per = i1 - i0; kt = np.array(kt, float); kb = np.array(kb, float); W = PchipInterpolator(np.concatenate([kb - beats, kb, kb + beats, kb + 2 * beats]), np.concatenate([kt - per, kt, kt + per, kt + 2 * per])); n = beats * PB
    tb = W(np.arange(n) / PB); bl = int(PB * 1.0); print(id, take, 'events', len(ev), 'off the beat %.2f -> snapped %d' % (raw, len(kb)), 'speed %.2f' % (L / (beats * 60 / 126)), 'leg %.2f' % leg, 'frames %.0f..%.0f' % (tb[0], tb[-1]))
    slope = np.gradient(tb); print('   time warp min %.2f max %.2f' % (slope.min() / slope.mean(), slope.max() / slope.mean()))
    def at(x, t): i = np.clip(np.floor(t).astype(int), 0, len(x) - 2); f = (t - i)[:, None]; return x[i] * (1 - f) + x[i + 1] * f
    def atR(r, t): i = np.clip(np.floor(t).astype(int), 0, len(r) - 2); return rvmix(r[i], r[i + 1], (t - i)[:, None])
    dr = (hip[i1] - hip[i0]) * [1, 0, 1] / per; mid = hip[i0:i1].mean(0) * [1, 0, 1]
    # the last beat melts into what came before the first
    k = np.ones(n); k[n - bl:] = 1 - (np.arange(bl) + .5) / bl; k = k * k * (3 - 2 * k); K = k[:, None]
    # he must stay in the picture: long walks to the side are shortened, for hips and feet alike
    far = np.ptp(hip[i0:i1], axis=0); lp = gaussian_filter1d(hip - mid, 8, axis=0); cut = np.array([max(0, 1 - .62 / far[0]), 0, max(0, 1 - .4 / far[2])]); lp = lp * cut; hip = hip - lp; ft = {s: f - lp for s, f in ft.items()}
    def loop(x, move=0): x = x - (np.arange(len(x)) - i0 - per / 2)[:, None] * dr * move; return at(x, tb) * K + at(x, np.maximum(0, tb - per)) * (1 - K)
    def loopR(r): a = atR(r, tb); return rvmix(a, atR(r, np.maximum(0, tb - per)), 1 - K)
    B = rvmix(D['Hips'], D['Spine1'], .6); inv = B.inv(); body = loopR(B); head = loopR(D['Head']); H = loop(hip - mid, 1); ch = [H, body.as_rotvec(), head.as_rotvec()]
    ry = lambda r: np.unwrap(r.as_euler('YXZ')[:, 0]); ch.append(loop((ry(D['Hips']) - ry(D['Spine1']))[:, None])[:, :1])
    for s in ('Left', 'Right'):
        for a, b_ in ((s + 'Arm', s + 'ForeArm'), (s + 'ForeArm', s + 'Hand')): d = inv.apply(P[b_] - P[a]); d /= np.linalg.norm(d, axis=1)[:, None]; d = loop(d); ch.append(gaussian_filter1d(d / np.linalg.norm(d, axis=1)[:, None], .7, axis=0, mode='wrap'))
    C, G = [], []
    for s in ('Left', 'Right'):
        f = loop(ft[s] - mid, 1); c = loop(con[s][:, None].astype(float))[:, 0] > .5
        for r in runs(~c):
            if len(r) < 3: c[r] = True
        for r in runs(c):
            if len(r) < 3: c[r] = False
        g = f.copy(); g[:, 1] = np.maximum(f[:, 1], .02)
        for r in runs(c):
            m = np.median(f[r], axis=0); g[r] = [m[0], 0, m[2]]
        for r in runs(~c) if c.any() else []:  # in the air: from where he stood to where he will stand
            e = np.linspace(0, 1, len(r) + 2)[1:-1]; e = e * e * (3 - 2 * e); a, b_ = r[0] - 1, (r[-1] + 1) % n
            for q in (0, 2): g[r, q] += (g[a, q] - f[a, q]) * (1 - e) + (g[b_, q] - f[b_, q]) * e
        h = gaussian_filter1d(g[:, 1], 1.3, mode='wrap'); g[:, 1] = np.where(c, 0, h); g[:, 1] *= np.where(~c & (np.roll(c, 1) | np.roll(c, -1)), .55, 1)  # leave the floor and come back to it softly
        G.append((s, g, c, f))
    for q in range(40):  # short legs, broad feet: no crossing. Whoever stands is moved as one piece, whoever is in the air follows
        (_, a, ca, _), (_, b_, cb, _) = G; v = np.maximum(0, .02 - (a[:, 0] - b_[:, 0]))
        if v.max() < 1e-3: break
        for g, c, z in ((a, ca, 1), (b_, cb, -1)):
            m = np.zeros(n)
            for r in runs(c): m[r] = v[r].max()
            for r in runs(~c): m[r] = v[r]
            m2 = gaussian_filter1d(m, 1.5, mode='wrap'); g[:, 0] += z * .55 * np.where(c, m, np.maximum(m, m2))
    for s, g, c, f in G:
        ch.append(g); C.append(c.astype(float)); print('   %s planted %.0f%%, lift %.2f, x %.2f..%.2f z %.2f..%.2f' % (s, c.mean() * 100, g[:, 1].max(), g[:, 0].min(), g[:, 0].max(), g[:, 2].min(), g[:, 2].max()))
    A = np.concatenate(ch + [np.array(C).T], axis=1); print('   hip y %.2f..%.2f x %.2f..%.2f' % (H[:, 1].min(), H[:, 1].max(), H[:, 0].min(), H[:, 0].max()), A.shape, 'biggest step', np.abs(np.diff(A[:, :22], axis=0, append=A[:1, :22])).max(0).round(2)[[0, 1, 2, 3, 4, 5]])
    return A
def yangge():
    """Not a recording: the Yangge, a folk dance of northern China for New Year and harvest, written down from its basic step. Four steps to a cross (forward, forward, back, back), a bounce on every one,
    hips and arms sweeping from side to side, one hand high and one across the chest as if swinging a handkerchief, and a heel kick in the second half."""
    from scipy.interpolate import CubicSpline
    n = 8 * PB; b = np.arange(n) / PB; per = lambda k, v: CubicSpline(np.append(k, 8.), np.array(list(v) + [v[0]], float), bc_type='periodic')(b); u = lambda d: d / np.linalg.norm(d, axis=1)[:, None]; M = np.array([-1, 1, 1.])
    HI, HL, AC, AL, LO, LL = (.72, .5, .3), (.4, .88, .25), (.35, -.5, .7), (-.82, .2, .5), (.62, -.62, .42), (.55, -.35, .75)
    # half beats: 1 left hand high, -1 right hand high, 2 both high
    S = [1, 0, -1, 0, 1, 0, -1, 0, 2, 2, 2, 0, 1, 0, -1, 0]; k = np.arange(16) / 2
    L = [HI if s in (1, 2) else AC if s == -1 else LO for s in S]; l = [HL if s in (1, 2) else AL if s == -1 else LL for s in S]; Rr = [HI if s in (-1, 2) else AC if s == 1 else LO for s in S]; r = [HL if s in (-1, 2) else AL if s == 1 else LL for s in S]
    arms = [u(per(k, L)), u(per(k, l)), u(per(k, np.array(Rr) * M)), u(per(k, np.array(r) * M))]
    side = per(np.arange(8), [1, -1, 1, -1, .6, -.6, 1, -1]); y = .9 - .1 * np.cos(2 * np.pi * b) * .5 - .03
    foot = {'Left': [(0, .07, .30, 0), (2, .24, -.10, 0), (4, .07, .28, 0), (7, .22, -.10, 0)], 'Right': [(1, -.07, .34, 0), (3, -.24, -.10, 0), (5, -.08, .52, .34), (6, -.22, -.10, 0)]}; G, C = [], []
    for s in ('Left', 'Right'):
        f = foot[s]; g = np.zeros((n, 3)); c = np.ones(n)
        for q, (t0, x0, z0, h0) in enumerate(f):
            t1, x1, z1, h1 = f[(q + 1) % len(f)]; t1 += 8 * (q == len(f) - 1); go = t1 - (.95 if h0 or h1 else .62)
            for i in range(int(np.ceil(t0 * PB)), int(np.ceil(t1 * PB))):
                e = np.clip((i / PB - go) / (t1 - go), 0, 1); m = e * e * (3 - 2 * e); g[i % n] = [x0 + (x1 - x0) * m, h0 + (h1 - h0) * m + np.sin(np.pi * e) * (.13 if not (h0 or h1) else .05), z0 + (z1 - z0) * m]; c[i % n] = float(e == 0 and h0 == 0)
        G.append(g); C.append(c)
    z = (G[0][:, 2] + G[1][:, 2]) / 2; H = np.stack([side * .13, y, gaussian_filter1d(z, 5, mode='wrap') * .8], 1); body = np.stack([.10 + .05 * np.cos(2 * np.pi * b), side * -.38, side * -.2], 1); head = np.stack([-.05 + 0 * b, side * .3, side * .24], 1)
    return np.concatenate([H, body, head, (side * .5)[:, None]] + arms + G + [np.array(C).T], axis=1)
def hand(beats, H, body, head, tw, arms, feet, con):
    """A dance written down by hand: every argument is a list of poses, one to each half beat, joined up smoothly. arms: left upper, left lower, right upper, right lower (x to his left). con: which foot stands, L, R, B or - """
    from scipy.interpolate import CubicSpline, PchipInterpolator
    n = beats * PB; b = np.arange(n) / PB; k = np.arange(beats * 2) / 2; u = lambda d: d / np.linalg.norm(d, axis=1)[:, None]
    f = lambda v, C=CubicSpline: C(np.append(k, float(beats)), np.array(list(v) + [v[0]], float), **({'bc_type': 'periodic'} if C is CubicSpline else {}))(b)
    c = [np.array([float(con[int(np.round(x * 2)) % len(con)] in s) for x in b]) for s in ('LB', 'RB')]; ft = [f([q[i] for q in feet], PchipInterpolator) for i in (0, 1)]
    for g in ft: g[:, 1] = np.maximum(0, g[:, 1])
    return np.concatenate([f(H), f(body), f(head), f([[x] for x in tw])] + [u(f([q[i] for q in arms])) for i in range(4)] + ft + [np.array(c).T], axis=1)
mx = lambda q: (np.array(q) * [-1, 1, 1]).tolist()
def flip(P): return [(mx(r), mx(rl), mx(l), mx(ll)) for l, ll, r, rl in P]
def runman():
    """The Running Man: a step down in front while the other foot slides back, then the back knee comes up. Fists chop at the chest."""
    A = ((.25, -.75, .6), (-.1, .35, .95), (-.25, -.55, -.7), (.05, -.2, .95)); B = ((.3, -.35, .85), (-.15, .85, .5), (-.3, -.7, -.2), (.1, .3, .95)); F, K, S = (.17, 0, .3), (.17, .5, .28), (.17, 0, -.05); G = (.17, .16, -.42)
    ar = [A, B] + flip([A, B]); fe = [(F, mx(G)), (S, mx(K)), (G, mx(F)), (K, mx(S))]
    return hand(8, [(0, .82, .02), (0, .97, 0)] * 8, [(.3, .12, 0), (.1, 0, 0), (.3, -.12, 0), (.1, 0, 0)] * 4, [(-.1, 0, 0), (-.2, 0, 0)] * 8, [.12, 0, -.12, 0] * 4, ar * 4, fe * 4, 'LLRR')
def cancan():
    """The can-can: hop with the knee up, hop and kick as high as it goes, then the other leg. Both hands hold up the skirt he has not got and shake it."""
    D = ((.75, -.6, .3), (.45, .2, .87), (-.75, -.6, .3), (-.45, .2, .87)); U = ((.8, -.15, .45), (.5, .62, .6), (-.8, -.15, .45), (-.5, .62, .6)); N, K, X = (.16, 0, 0), (.2, .52, .3), (.24, .98, .82)
    half = [(K, mx(N)), ((.18, .05, .05), mx(N)), (X, mx(N)), ((.18, .1, .1), mx(N))]; fe = half + [(mx(b), mx(a)) for a, b in half]
    s = lambda q: [q, 0, q * 1.3, 0, -q, 0, -q * 1.3, 0] * 2; return hand(8, [(x * .06, y, 0) for x, y in zip(s(-1), [.9, .8, .98, .8] * 4)], [(a, y * .2, z * .1) for a, y, z in zip([.1, .12, -.22, .1] * 4, s(1), s(-1))], [(-.05, y * .15, z * .16) for y, z in zip(s(1), s(1))], [x * .2 for x in s(1)], [U, D] * 8, fe * 2, 'RRRRLLLL')
res = {}
for c in CLIPS: A = clip(*c); res[c[0]] = {'t': c[1], 'b': c[4], 'n': A.shape[1], 'd': base64.b64encode(np.clip(np.round(A * Q16), -32767, 32767).astype('<i2').tobytes()).decode()}
A = yangge(); res['yangge'] = {'t': 'written by hand', 'b': 8, 'n': A.shape[1], 'd': base64.b64encode(np.clip(np.round(A * Q16), -32767, 32767).astype('<i2').tobytes()).decode()}
for k, A in (('runman', runman()), ('cancan', cancan())): res[k] = {'t': 'written by hand', 'b': 8, 'n': A.shape[1], 'd': base64.b64encode(np.clip(np.round(A * Q16), -32767, 32767).astype('<i2').tobytes()).decode()}
s = '// Made by mocappack.py from the CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu (free for research and commercial projects). t: the take. b: beats. %d frames to a beat, 16 bit, /%d.\n// hip xyz, body turn xyz, head turn xyz, hips against chest, left arm upper and lower, right arm upper and lower (directions seen from the chest), left foot xyz, right foot xyz, left and right planted\nexport const PB = %d, Q16 = %d;\nexport default %s;\n' % (PB, Q16, PB, Q16, json.dumps(res)); open(OUT, 'w').write(s); print(len(s) // 1024, 'KB')
