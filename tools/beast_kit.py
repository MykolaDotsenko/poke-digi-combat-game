"""What every beast built here from scratch needs: soft volumes, weights, small parts, and the way into a rigged GLB.
A beast script fills BONES, calls `take` for its skin and `part` for eyes, cloth and stones, then `finish`.
Beasts face +X, Z is up, +Y is their left side; units are game metres.
"""
import gzip, json, math, os, struct
import bpy
import numpy as np
from mathutils import Vector as V

HERE = os.path.dirname(os.path.abspath(__file__))
BONES, GIRTH = {}, {}   # name: (parent, head, tail); how thick the body is around a bone, metres
P, NR, UV, C, W, F, PARTS = [], [], [], [], [], [], []
lin = lambda h: np.array([pow(int(h[i:i + 2], 16) / 255, 2.2) for i in (0, 2, 4)])
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))


def begin(): bpy.ops.wm.read_factory_settings(use_empty=True)


def limb(pts):
    """A chain of balls: ((x, y, z), radius or (rx, ry, rz)), ..."""
    out = []
    for (a, ra), (b, rb) in zip(pts, pts[1:]):
        ra, rb = [V(r if hasattr(r, '__len__') else (r,) * 3) for r in (ra, rb)]; a, b = V(a), V(b); n = max(2, int((b - a).length / (min(*ra, *rb) * .35 + .004)))
        out += [(a.lerp(b, i / n), tuple(ra.lerp(rb, i / n))) for i in range(n + 1)]
    return out


def solid(balls, vox, passes=6, ratio=1.0, seg=20):
    """Melts ellipsoids (centre, radii, optional turn) into one smooth volume."""
    objs = []
    for p, s, *rot in balls:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=int(seg * .7), location=p, rotation=rot[0] if rot else (0, 0, 0)); o = bpy.context.object; o.scale = s if hasattr(s, '__len__') else (s,) * 3; objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; bpy.ops.object.modifier_apply(modifier='r')
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = passes; bpy.ops.object.modifier_apply(modifier='s')
    if ratio < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; bpy.ops.object.modifier_apply(modifier='d')
    return o


def lathe(centre, axis, profile, seg=40, wall=.012, squash=1):
    """A bell: `profile` = (along the axis, radius); it gets a wall and a rolled lip. Each point remembers how far along it lies."""
    axis = V(axis).normalized(); q = axis.to_track_quat('Z', 'Y'); fine = []
    for (h0, r0), (h1, r1) in zip(profile, profile[1:]):
        n = max(2, int(math.hypot(h1 - h0, r1 - r0) / .02)); fine += [(h0 + (h1 - h0) * i / n, r0 + (r1 - r0) * i / n) for i in range(n)]
    fine.append(profile[-1]); lines = fine + [(h, max(.002, r - wall)) for h, r in reversed(fine)]; vs, fs = [], []
    for h, r in lines: vs += [V(centre) + q @ V((math.cos(a) * r, math.sin(a) * r * squash, h)) for a in (k / seg * math.tau for k in range(seg))]
    for i in range(len(lines) - 1): fs += [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for k in range(seg)]
    me = bpy.data.meshes.new('bell'); me.from_pydata([tuple(v) for v in vs], [], fs); o = bpy.data.objects.new('bell', me); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    n = len(fine); o['along'] = [(i if i < n else 2 * n - 1 - i) / (n - 1) for i in range(2 * n) for _ in range(seg)]
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return o


def weigh(p, bones, power=5):
    """Soft share of the nearest bones; thick parts of the body reach further than thin ones."""
    raw = {}
    for n in bones:
        a, b = V(BONES[n][1]), V(BONES[n][2]); ab = b - a; t = max(0, min(1, (p - a).dot(ab) / ab.length_squared)); raw[n] = 1 / max(.05, (p - (a + ab * t)).length / GIRTH.get(n, .1)) ** power
    top = sorted(raw.items(), key=lambda kv: -kv[1])[:4]; top = [(n, x) for n, x in top if x > top[0][1] * .04]; s = sum(x for _, x in top)
    return [(n, x / s) for n, x in top]


def take(o, bones, colour, kind=0, power=5, mark=None, soft=0):
    """Moves a finished volume into the skin. `kind` tells the shader what it is (a number, or a function of point and normal), `mark` (0..1) where it glows; `soft` evens the weights out over the surface."""
    me = o.data; base = len(P); me.calc_loop_triangles(); along, dim, turn = (list(o[x]) if x in o else None for x in ('along', 'dim', 'turn')); near = [set() for _ in me.vertices]
    ws = [dict(bones(v.co) if callable(bones) else weigh(v.co, bones, power) if isinstance(bones, (list, tuple)) else [(bones, 1)]) for v in me.vertices]
    if soft:
        for e in me.edges: a, b = e.vertices; near[a].add(b); near[b].add(a)
        for _ in range(soft):
            was = ws; ws = []
            for i, w in enumerate(was):
                s = dict(w)
                for j in near[i]:
                    for n, x in was[j].items(): s[n] = s.get(n, 0) + x
                ws.append({n: x / (1 + len(near[i])) for n, x in s.items()})
    for v, w in zip(me.vertices, ws):
        top = sorted(w.items(), key=lambda kv: -kv[1])[:4]; s = sum(x for _, x in top)
        P.append(v.co.copy()); NR.append(v.normal.copy()); UV.append((along[v.index] if along else mark(v.co, v.normal) if mark else 1, kind(v.co, v.normal) if callable(kind) else kind + .9 * min(.999, turn[v.index]) if turn else kind)); C.append(colour(v.co, v.normal) * (dim[v.index] if dim else 1)); W.append([(n, x / s) for n, x in top if x > .004 * s])
    for t in me.loop_triangles: F.append(tuple(base + i for i in t.vertices))
    if os.environ.get('TALLY'): print('TAKE', bones if isinstance(bones, str) else 'share' if callable(bones) else bones[-1], len(P) - base)
    bpy.data.objects.remove(o)


def mat(name, hexcol):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = [*lin(hexcol), 1]; m.use_backface_culling = name != 'skin'; return m


def part(o, m, bone): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); PARTS.append((o, bone)); return o


def ball(p, s, rot=(0, 0, 0), seg=18):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg * 2 // 3, location=p, rotation=rot); o = bpy.context.object; o.scale = s if hasattr(s, '__len__') else (s,) * 3; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o


def tube(pts, radii, seg=8):
    """A bent wire: whiskers, cords, claws."""
    pts = [V(p) for p in pts]; vs, fs = [], []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)]).normalized(); q = d.to_track_quat('Z', 'Y'); r = radii[i] if hasattr(radii, '__len__') else radii
        vs += [tuple(p + q @ V((math.cos(a) * r, math.sin(a) * r, 0))) for a in (k / seg * math.tau for k in range(seg))]
    for i in range(len(pts) - 1): fs += [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for k in range(seg)]
    fs += [tuple(reversed(range(seg))), tuple(range(len(vs) - seg, len(vs)))]
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); return o


def leaves(e, r, ball_, bone, k=1.0):
    """Drawing on an eyeball. Gives leaf(u, v, ru, rv, lift, material, colour): a thin oval that lies on the ball, u across, v up, metres."""
    from mathutils import Euler
    m = Euler(r).to_matrix(); f, s, up = (m @ V(q) for q in ((1, 0, 0), (0, 1, 0), (0, 0, 1))); D, W, T = ball_; e = V(e)
    def leaf(u0, v0, ru, rv, lift, name, col, rings=5, seg=28):
        vs, fs = [], []
        for i in range(rings + 1):
            for j in range(seg):
                a = j / seg * math.tau; u, v = u0 + ru * i / rings * math.cos(a), v0 + rv * i / rings * math.sin(a); d = D * math.sqrt(max(0, 1 - (u / W) ** 2 - (v / T) ** 2)) + lift - .0004 * (i == rings); vs.append(tuple(e + (f * d + s * u + up * v) * k))
        for i in range(rings): fs += [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for j in range(seg)]
        me = bpy.data.meshes.new('leaf'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('leaf', me); bpy.context.collection.objects.link(o); part(o, mat(name, col), bone)
    return leaf


def orb(e, y, turn, size, col, bone='eyes', k=1.0, tilt=0, iris=(.8, .84), pupil=(.3, .42), rim='14101a', inn=.0):
    """The eye of a beast: a dark ball, and on it an iris, a pupil and two lights. `iris` and `pupil` are shares of the ball, `inn` = how far it looks towards the nose."""
    r = (tilt * -y, 0, turn * y); D, W, T = size; part(ball(e, tuple(q * k for q in size), r, 24), mat('dark', rim), bone); leaf = leaves(e, r, size, bone, k); u = -inn * y
    leaf(u, 0, W * iris[0], T * iris[1], .0018, 'iris', col, 7); leaf(u, 0, W * pupil[0], T * pupil[1], .0030, 'dark', rim, 4, 20)
    leaf(u + W * .24, T * .36, W * .20, T * .22, .0042, 'white', 'ffffff', 3, 16); leaf(u - W * .26, -T * .40, W * .10, T * .11, .0042, 'white', 'ffffff', 2, 12)


def finish(name):
    """Skin, skeleton and weights into src/assets/models/<name>.glb.gz."""
    skin = bpy.data.meshes.new('skin'); skin.from_pydata([tuple(p) for p in P], [], F); body = bpy.data.objects.new(name, skin); bpy.context.collection.objects.link(body)
    uv = skin.uv_layers.new(name='UVMap'); col = skin.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
    li = np.empty(len(skin.loops), int); skin.loops.foreach_get('vertex_index', li); uv.data.foreach_set('uv', np.array(UV, float)[li].ravel()); col.data.foreach_set('color', np.c_[np.clip(np.array(C, float), 0, 1), np.ones(len(C))].ravel())
    skin.color_attributes.active_color = col; skin.polygons.foreach_set('use_smooth', [True] * len(skin.polygons)); skin.normals_split_custom_set_from_vertices([tuple(n) for n in NR])
    sm = mat('skin', 'ffffff'); vc = sm.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; sm.node_tree.links.new(vc.outputs[0], sm.node_tree.nodes['Principled BSDF'].inputs['Base Color']); skin.materials.append(sm)
    bpy.ops.object.armature_add(); arm = bpy.context.object; arm.name = 'Rig'; bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; eb.remove(eb[0])
    for n in BONES: b = eb.new(n); b.head, b.tail = BONES[n][1], BONES[n][2]
    for n, (q, *_) in BONES.items():
        if q: eb[n].parent = eb[q]
    bpy.ops.object.mode_set(mode='OBJECT')
    for o, bone in [(body, None), *PARTS]:
        groups = {}
        for v in o.data.vertices:
            for n, x in (W[v.index] if bone is None else bone(v.co) if callable(bone) else [(bone, 1)]): (groups.get(n) or groups.setdefault(n, o.vertex_groups.new(name=n))).add([v.index], float(x), 'REPLACE')
        o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm
    tmp = os.path.join(HERE, '..', 'node_modules', '.' + name + '.glb')
    bpy.ops.export_scene.gltf(filepath=tmp, export_yup=True, export_animations=False, export_vertex_color='MATERIAL')
    d = bytearray(open(tmp, 'rb').read()); os.remove(tmp); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); at = 28 + n
    for a in j['accessors']:   # fewer distinct numbers pack better: 1/8192 m is far below a pixel
        if a['componentType'] != 5126 or a['type'] == 'MAT4': continue
        v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = at + v.get('byteOffset', 0) + a.get('byteOffset', 0); x = np.frombuffer(d, '<f4', a['count'] * k, o).copy()
        if a['type'] in ('VEC2', 'VEC4'): q = np.round(x * 255) / 255 if a['type'] == 'VEC4' else np.round(x * 512) / 512
        else: q = np.round(x * 4096) / 4096 if abs(np.linalg.norm(x[:3]) - 1) > 1e-3 else np.round(x * 256) / 256
        d[o:o + len(x) * 4] = q.astype('<f4').tobytes()
    dst = os.path.join(HERE, '..', 'src', 'assets', 'models', name + '.glb.gz'); open(dst, 'wb').write(gzip.compress(bytes(d), 9, mtime=0))
    print('BUILT', name, 'skin', len(P), 'verts', len(F), 'tris', 'gz', os.path.getsize(dst) // 1024, 'KB')
