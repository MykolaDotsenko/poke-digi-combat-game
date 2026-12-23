"""Turns motion capture of real fighters into compact clips for the game's rigs.  Needs: numpy

Usage: python tools/build_moves.py [folder with .bvh files; missing ones are downloaded]
Source: the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, created with funding from NSF EIA-0196217),
free for research and commercial use, in Bruce Hahne's BVH conversion.
"""
import base64, json, os, sys, urllib.request
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '.mocap')
URL = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/%03d/%s.bvh'

# name: (file, first, key, last, what looks at the opponent); frames at 30 per second, key = moment of contact
CLIPS = {
    'stanceZ': ('13_17', 780, 780, 808, 'head'),       # light bounce, hands high
    'stanceK': ('13_17', 12, 12, 36, 'head'),
    'jab': ('13_17', 82, 91, 95, 'LeftHand'),
    'cross': ('13_17', 92, 98, 107, 'RightHand'),
    'jabK': ('13_17', 638, 649, 653, 'LeftHand'),
    'crossK': ('13_17', 648, 655, 665, 'RightHand'),
    'roundhouse': ('135_07', 14, 29, 50, 'RightFoot'),
    'overhand': ('14_03', 745, 759, 774, 'RightHand'),
    'uppercut': ('13_17', 317, 331, 343, 'RightHand'),
    'lunge': ('135_09', 60, 76, 92, 'RightHand'),
    'spinkick': ('88_06', 9, 20, 30, 'RightFoot'),
    'jumpkick': ('90_05', 56, 77, 88, 'LeftFoot'),
    'backflip': ('87_03', 29, 38, 52, 'hips'),
    'slip': ('90_17', 86, 95, 112, 'hips'),
    'fall': ('90_18', 26, 37, 56, 'hips'),
    'low': ('144_20', 268, 280, 291, 'RightHand'),
    'slam': ('29_23', 356, 396, 408, 'head'),          # both arms from overhead down
    'getup': ('140_08', 104, 140, 166, 'head'),        # from the back, over one hand, to the feet
    'roar': ('29_23', 346, 372, 398, 'head'),
    'run': ('09_06', 4, 4, 27, 'head'),                # one sprint cycle, looped
}
JOINTS = ['hips', 'spine', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']
PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14]
BVH = ['Hips', 'Spine', 'Spine1', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']


def load(name):
    """60 frames per second: names, offsets, world positions and rotations."""
    path = os.path.join(SRC, name + '.bvh')
    if not os.path.exists(path):
        os.makedirs(SRC, exist_ok=True); urllib.request.urlretrieve(URL % (int(name.split('_')[0]), name), path)
    L = open(path).read().split('\n'); names, par, off, ch, st, i = [], [], [], [], [], 0
    while not L[i].startswith('MOTION'):
        t = L[i].split(); i += 1
        if not t: continue
        if t[0] in ('ROOT', 'JOINT', 'End'):
            names.append(t[1] if t[0] != 'End' else names[-1] + '_end'); par.append(st[-1] if st else -1); off.append([0, 0, 0]); ch.append([]); st.append(len(names) - 1)
        elif t[0] == 'OFFSET': off[st[-1]] = [float(v) for v in t[1:4]]
        elif t[0] == 'CHANNELS': ch[st[-1]] = t[2:]
        elif t[0] == '}': st.pop()
    n = int(L[i + 1].split()[1]); D = np.array([[float(v) for v in l.split()] for l in L[i + 3:i + 3 + n:2]]); off = np.array(off, float)
    F = len(D); R = np.zeros((F, len(names), 3, 3)); P = np.zeros((F, len(names), 3)); c = 0

    def turn(a, axis):
        a = np.radians(a); C, S, O, I = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a)
        return np.moveaxis(np.array({'X': [[I, O, O], [O, C, -S], [O, S, C]], 'Y': [[C, O, S], [O, I, O], [-S, O, C]], 'Z': [[C, -S, O], [S, C, O], [O, O, I]]}[axis]), -1, 0)
    for j in range(len(names)):
        r = np.tile(np.eye(3), (F, 1, 1)); t = np.tile(off[j], (F, 1))
        for k in ch[j]:
            v = D[:, c]; c += 1
            if k.endswith('position'): t[:, 'XYZ'.index(k[0])] += v
            else: r = r @ turn(v, k[0])
        if par[j] < 0: R[:, j], P[:, j] = r, t
        else: R[:, j] = R[:, par[j]] @ r; P[:, j] = P[:, par[j]] + np.einsum('fij,fj->fi', R[:, par[j]], t)
    return names, off, P, R


def between(a, b):
    """Shortest rotation from direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def quat(m):
    """Matrices -> x, y, z, w without sign flips from frame to frame."""
    m = np.asarray(m); w = np.sqrt(np.maximum(0, 1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2])) / 2
    x = np.sqrt(np.maximum(0, 1 + m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2])) / 2; y = np.sqrt(np.maximum(0, 1 - m[:, 0, 0] + m[:, 1, 1] - m[:, 2, 2])) / 2; z = np.sqrt(np.maximum(0, 1 - m[:, 0, 0] - m[:, 1, 1] + m[:, 2, 2])) / 2
    q = np.zeros((len(m), 4))
    for f in range(len(m)):
        k = int(np.argmax([w[f], x[f], y[f], z[f]])); a = m[f]
        if k == 0: q[f] = [(a[2, 1] - a[1, 2]) / (4 * w[f]), (a[0, 2] - a[2, 0]) / (4 * w[f]), (a[1, 0] - a[0, 1]) / (4 * w[f]), w[f]]
        elif k == 1: q[f] = [x[f], (a[0, 1] + a[1, 0]) / (4 * x[f]), (a[0, 2] + a[2, 0]) / (4 * x[f]), (a[2, 1] - a[1, 2]) / (4 * x[f])]
        elif k == 2: q[f] = [(a[0, 1] + a[1, 0]) / (4 * y[f]), y[f], (a[1, 2] + a[2, 1]) / (4 * y[f]), (a[0, 2] - a[2, 0]) / (4 * y[f])]
        else: q[f] = [(a[0, 2] + a[2, 0]) / (4 * z[f]), (a[1, 2] + a[2, 1]) / (4 * z[f]), z[f], (a[1, 0] - a[0, 1]) / (4 * z[f])]
        if f and q[f] @ q[f - 1] < 0: q[f] *= -1
    return q


out, cache = {}, {}
for name, (file, a, key, b, look) in CLIPS.items():
    if file not in cache: cache[file] = load(file)
    names, off, P, R = cache[file]; I = {k: i for i, k in enumerate(names)}
    a, key, b = a * 2, key * 2, min(b * 2, len(P) - 1); P, R = P[a:b + 1], R[a:b + 1]; key -= a
    leg = np.linalg.norm(off[I['LeftLeg']]) + np.linalg.norm(off[I['LeftFoot']])
    if look == 'head': d = (R[:, I['Head']] @ [0, 0, 1]).mean(0)
    elif look == 'hips': d = R[0, 0] @ [0, 0, 1]
    else: d = P[key, I[look]] - P[key, 0]
    d = d * [1, 0, 1]; d /= np.linalg.norm(d); side = np.cross(d, [0, 1, 0])
    M = np.array([d, [0, 1, 0], side]); M0 = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)   # capture and rest pose -> game axes
    G = []
    for j, bn in zip(JOINTS, BVH):
        rest = np.eye(3)
        child = {'arm': 'ForeArm', 'fore': 'Hand', 'hand': 'HandIndex1', 'leg': 'Leg', 'shin': 'Foot'}.get(j[:-1])
        if child: rest = between(off[I[('Left' if j[-1] == 'L' else 'Right') + child]], np.array([0, -1.0, 0]))
        G.append(M @ R[:, I[bn]] @ rest.T @ M0.T)
    G = np.array(G)
    q = np.stack([quat(G[i] if p < 0 else np.swapaxes(G[p], 1, 2) @ G[i]) for i, p in enumerate(PARENT)], 1)
    root = (P[:, 0] - P[0, 0] * [1, 0, 1]) @ M.T / leg
    ground = min(P[:, I['LeftFoot'], 1].min(), P[:, I['RightFoot'], 1].min()) if name not in ('backflip', 'spinkick', 'slip', 'jumpkick') else np.percentile(cache[file][2][:, [I['LeftFoot'], I['RightFoot']], 1], 4)
    root[:, 1] = (P[:, 0, 1] - ground) / leg - 1.0            # hips above a straight leg
    foot = np.stack([(P[:, I[k], 1] - ground) / leg for k in ('LeftFoot', 'RightFoot')], 1)
    if name.startswith('stance') or name == 'run':             # close the loop
        if name == 'run': root[:, 0] = 0                       # the game moves the body
        n = len(q); w = np.linspace(0, 1, n)[:, None]
        for i in range(16):
            e = q[0, i] * np.sign(q[0, i] @ q[-1, i]) - q[-1, i]; q[:, i] += e * w ** 1.5
        root += (root[0] - root[-1]) * w ** 1.5; foot += (foot[0] - foot[-1]) * w ** 1.5
        root[:, [0, 2]] -= root[:, [0, 2]].mean(0)
    q /= np.linalg.norm(q, axis=2, keepdims=True)
    pack = lambda v, k: base64.b64encode(np.clip(np.round(v * k), -32767, 32767).astype('<i2').tobytes()).decode()
    out[name] = dict(n=len(q), key=int(key), q=pack(q, 32767), root=pack(root, 8192), foot=pack(foot, 8192))
    print(f'{name:11s} {len(q):3d} frames, contact {key:3d}, hips {root[:, 1].min():+.2f}..{root[:, 1].max():+.2f}, travel {root[:, 0].min():+.2f}..{root[:, 0].max():+.2f}')
dst = os.path.join(HERE, '..', 'src', 'assets', 'moves.json')
json.dump(out, open(dst, 'w'), separators=(',', ':')); print(os.path.getsize(dst) // 1024, 'KB')
