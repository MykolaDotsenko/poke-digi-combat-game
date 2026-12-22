"""Turns a sculpted, textured model into a game-ready rigged fighter.  Needs: pip install bpy

Usage: python tools/rig_model.py -- zivra|kordrak|zivra3|kordrak3 [source.glb]
Source: art/<name>.glb, one textured mesh, 1 unit tall, facing +X, Z up, +Y = its left side.
Coordinates in SPEC are in source units, so they can be read straight off the sculpt.
"""
import gzip, json, math, os, struct, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix as M, Vector as V

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index('--') + 1:]
NAME = args[0]
SRC = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'art', NAME + '.glb')

SPEC = {
    'zivra': dict(
        scale=2.42,
        hips=(.01, 0, -.06), spine=(.015, 0, .02), chest=(.035, 0, .09), neck=(.045, 0, .24), head=(.065, 0, .39),
        sh=(.035, .125, .195), el=(.035, .2, .06), wr=(.07, .216, -.035), palm=(.1, .225, -.1),
        th=(.02, .085, -.08), kn=(.03, .135, -.235), an=(-.05, .145, -.365), toe=(.07, .17, -.47),
        tail=[(-.06, 0, -.005), (-.1, 0, -.025), (-.138, 0, -.04), (-.178, 0, -.05)],
        cloth=[(-.005, .085, .262), (-.03, .115, .235), (-.058, .14, .195)], crest=[(.075, 0, .385), (.075, 0, .49)],
        # where each limb points once the model stands at ease
        ease=dict(arm=(.02, .1, -1), fore=(.12, .02, -1), hand=(.12, 0, -1), leg=(.1, .1, -1), shin=(-.34, 0, -1)),
        jaw=dict(x=.127, y=.037, z=.2872, low=.257, tip=.175),
        core=dict(box=((.12, -.03, .095), (.2, .03, .19)), at=(.172, 0, .095), top=(.172, 0, .2), r=.034, side=1, color='7dffc4'),
        fur='e6dccb', gem=lambda r, g, b: g > .5 and g > r * 1.35 and g > b * 1.05,
        wake=[('wake1', (-.02, s * y, z), (-.12 - z * .1, s * (y + .05), z + l), .017) for s in (1, -1) for y, z, l in ((.05, .2, .13), (.09, .17, .1), (.03, .12, .08))]
            + [('wake2', (.05, 0, .36), (-.03, 0, .48), .014)],
    ),
    'kordrak': dict(
        scale=2.5, shift=-.12,
        hips=(.13, 0, -.06), spine=(.155, 0, .04), chest=(.165, 0, .15), neck=(.19, 0, .37), head=(.29, 0, .48),
        sh=(.17, .16, .27), el=(.165, .225, .115), wr=(.205, .24, .015), palm=(.26, .235, -.06),
        th=(.15, .1, -.09), kn=(.17, .145, -.235), an=(.125, .172, -.42), toe=(.27, .19, -.475),
        tail=[(.04, 0, -.08), (-.07, -.01, -.21), (-.2, -.03, -.335), (-.385, -.09, -.465)],
        ease=dict(arm=(0, .24, -1), fore=(.14, .04, -1), hand=(.14, 0, -1), leg=(.08, .12, -1), shin=(-.14, 0, -1)),
        jaw=dict(x=.285, y=.068, z=.4312, slope=-.1435, low=.372, soft=.026, tip=.392, hinge=(-.012, .03),
                 fangs=[(.3, .7, .007, .003), (.42, .66, .009, .0032), (.54, .6, .007, .003), (.66, .54, .011, .0036), (.78, .46, .007, .003), (.9, .3, .01, .0034), (.95, .1, .006, .0026)]),
        core=dict(box=((.265, -.034, .175), (.35, .03, .3)), at=(.316, -.006, .165), top=(.312, -.006, .305), r=.044, side=-1, color='ffb03a'),
        fur='cfc3a4', gem=lambda r, g, b: r > .42 and r > g * 1.35 and g > b * 1.25,
        wake=[('wake1', (x, s * .05, z), (x - .12, s * .11, z + l), .02) for s in (1, -1) for x, z, l in ((.09, .33, .14), (.06, .24, .13), (.05, .14, .1))]
            + [('wake2', (.27, s * .02, .475), (.2, s * .05, .58), .013) for s in (1, -1)],
    ),
    # third stage: living nanotech plate; its Core and glow lines are sculpted in, so nothing is replaced
    'zivra3': dict(
        scale=2.66, shift=-.03, tex=1536,
        hips=(.055, 0, -.03), spine=(.06, 0, .05), chest=(.06, 0, .12), neck=(.05, 0, .262), head=(.075, 0, .36),
        sh=(.03, .128, .228), el=(.025, .172, .1), wr=(.06, .218, -.005), palm=(.078, .232, -.07),
        th=(.05, .078, -.06), kn=(.03, .128, -.2), an=(-.035, .135, -.36), toe=(.1, .165, -.468),
        tail=[(-.01, 0, .02), (-.05, 0, .006), (-.088, 0, -.004), (-.125, 0, -.014)],
        cloth=[(-.015, 0, .28), (-.065, 0, .262), (-.12, 0, .2)], crest=[(.06, 0, .385), (.06, 0, .5)],
        ease=dict(arm=(.02, .1, -1), fore=(.12, .02, -1), hand=(.12, 0, -1), leg=(.06, .1, -1), shin=(-.34, 0, -1)),
        jaw=dict(x=.1, y=.029, z=.2985, low=.2765, tip=.142),
    ),
    'kordrak3': dict(
        scale=2.74, shift=-.17, tex=1536,
        hips=(.2, 0, -.03), spine=(.21, 0, .05), chest=(.21, 0, .14), neck=(.2, 0, .325), head=(.26, 0, .43),
        sh=(.19, .145, .27), el=(.18, .2, .12), wr=(.235, .245, .01), palm=(.28, .25, -.06),
        th=(.19, .09, -.07), kn=(.215, .13, -.21), an=(.185, .155, -.4), toe=(.305, .185, -.47),
        tail=[(.11, 0, -.05), (.05, 0, -.21), (-.06, -.03, -.345), (-.33, -.07, -.45)],
        ease=dict(arm=(0, .24, -1), fore=(.14, .04, -1), hand=(.14, 0, -1), leg=(.08, .12, -1), shin=(-.14, 0, -1)),
        jaw=dict(x=.262, y=.06, z=.4055, slope=-.23, low=.366, soft=.022, tip=.357, hinge=(-.012, .03),
                 fangs=[(.3, .7, .007, .003), (.42, .66, .009, .0032), (.54, .6, .007, .003), (.66, .54, .011, .0036), (.78, .46, .007, .003), (.9, .3, .01, .0034), (.95, .1, .006, .0026)]),
    ),
}
S = SPEC[NAME]
CAT = NAME.startswith('zivra')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
body = next(o for o in bpy.data.objects if o.type == 'MESH')
for o in list(bpy.data.objects):
    if o is not body:
        bpy.data.objects.remove(o)
body.parent = None
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = body.data
if me.has_custom_normals:
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.to_mesh(me); bm.free()
bpy.ops.object.shade_smooth()

# ---- painted colour under every vertex
skin = me.materials[0]; skin.name = 'skin'
bsdf = next(n for n in skin.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def image_of(sock):
    n = sock.links[0].from_node
    while n.type != 'TEX_IMAGE':
        n = next(i for i in n.inputs if i.is_linked).links[0].from_node
    return n.image


paint, relief = image_of(bsdf.inputs['Base Color']), image_of(bsdf.inputs['Normal'])
W, H = paint.size
px = np.empty(W * H * 4, np.float32); paint.pixels.foreach_get(px); px = px.reshape(H, W, 4)


def sample():
    n = len(me.vertices); out = np.zeros((n, 3)); cnt = np.zeros(n)
    li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    c = px[np.clip((uv[:, 1] % 1 * H).astype(int), 0, H - 1), np.clip((uv[:, 0] % 1 * W).astype(int), 0, W - 1), :3]
    np.add.at(out, li, c); np.add.at(cnt, li, 1)
    return out / np.maximum(cnt, 1)[:, None]


hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
rgb = sample()
P0 = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P0); P0 = P0.reshape(-1, 3).astype(float)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
red = (rgb[:, 0] > .35) & (rgb[:, 0] > rgb[:, 1] * 2) & (rgb[:, 0] > rgb[:, 2] * 1.6)

# ---- the Core was sculpted whole: sink it into the chest and paint fur over it, half a crystal goes on top
c = S.get('core'); gem = np.zeros(len(P0), bool); near = gem
if c:
    lo, hi = map(np.array, c['box'])
    near = ((P0 >= lo) & (P0 <= hi)).all(1)
    gem = near & np.array([S['gem'](*v) for v in rgb])
for _ in range(3):  # grow by a ring or two to catch the painted border
    g = gem.copy()
    for e in me.edges:
        a, b = e.vertices
        if gem[a] != gem[b]:
            g[a] = g[b] = True
    gem = g & near
ev = np.array([e.vertices[:] for e in me.edges]); ev = ev[gem[ev].any(1)]
for _ in range(400):  # relax the sunk patch like a stretched skin held by its rim
    acc = np.zeros_like(P0); cnt = np.zeros(len(P0))
    for i, o in ((0, 1), (1, 0)): np.add.at(acc, ev[:, i], P0[ev[:, o]]); np.add.at(cnt, ev[:, i], 1)
    P0[gem] = acc[gem] / cnt[gem][:, None]
fur = hexc(S.get('fur', '888888')); uvd = me.uv_layers[0].data; rng = np.random.default_rng(4)
for p in me.polygons:
    if sum(gem[v] for v in p.vertices) < 1:
        continue
    t = np.array([uvd[l].uv[:] for l in p.loop_indices]) * [W, H]
    x0, y0 = np.floor(t.min(0)).astype(int) - 2; x1, y1 = np.ceil(t.max(0)).astype(int) + 3
    gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
    d = np.stack([(t[(i + 1) % 3][0] - t[i][0]) * (gy - t[i][1]) - (t[(i + 1) % 3][1] - t[i][1]) * (gx - t[i][0]) for i in range(3)])
    ln = np.array([np.linalg.norm(t[(i + 1) % 3] - t[i]) + 1e-6 for i in range(3)])[:, None, None]
    d = d / ln; ins = ((d > -2).all(0) | (d < 2).all(0))
    yy, xx = np.clip(gy[ins], 0, H - 1), np.clip(gx[ins], 0, W - 1)
    px[yy, xx, :3] = fur * (.94 + .05 * np.sin(yy * .11 + np.sin(xx * .07) * 2))[:, None]
paint.pixels.foreach_set(px.ravel()); paint.update()
print('CORE', int(gem.sum()), 'verts sunk')
if NAME == 'kordrak':  # bolder horns, brighter hide
    dark = (rgb.max(1) - rgb.min(1) < .1) & (rgb.max(1) < .5)
    for sd in (1, -1):
        base = np.array([.272, sd * .05 - .004, .478]); d = P0 - base
        m = smooth(.0, .02, d[:, 1] * sd + np.maximum(0, -d[:, 0]) * .5) * (P0[:, 2] > .468) * (P0[:, 0] > .17) * (P0[:, 1] * sd > .035) * dark
        P0 += d * (m * .85)[:, None] + np.c_[-m * .004, m * sd * .006, m * .014]
    r_, g_, b_ = px[..., 0], px[..., 1], px[..., 2]
    teal = smooth(.02, .12, b_ - r_)[..., None]
    lum = px[..., :3].mean(2, keepdims=True)
    px[..., :3] = np.clip(px[..., :3] * (1 - teal) + teal * ((px[..., :3] - lum) * 1.3 + lum * 1.12) * np.array([1.0, 1.3, 1.22]), 0, 1)
    warm = smooth(.12, .3, r_ - b_)[..., None] * (1 - smooth(.62, .75, lum))
    px[..., :3] = np.clip(px[..., :3] * (1 + warm * .22), 0, 1)
    paint.pixels.foreach_set(px.ravel()); paint.update()
me.vertices.foreach_set('co', P0.astype(np.float32).ravel()); me.update()

# ---- skeleton in the sculpted pose
rad = V
bones = {'hips': (None, S['hips'], S['spine']), 'spine': ('hips', S['spine'], S['chest']), 'chest': ('spine', S['chest'], S['neck']), 'head': ('chest', S['neck'], S['head'])}
for s, k in ((1, 'L'), (-1, 'R')):
    f = lambda n: (S[n][0], S[n][1] * s, S[n][2])
    for b, p, a, z in (('arm', 'chest', 'sh', 'el'), ('fore', 'arm' + k, 'el', 'wr'), ('hand', 'fore' + k, 'wr', 'palm'), ('leg', 'hips', 'th', 'kn'), ('shin', 'leg' + k, 'kn', 'an'), ('foot', 'shin' + k, 'an', 'toe')):
        bones[b + k] = (p, f(a), f(z))
for i in range(3):
    bones[f'tail{i + 1}'] = (f'tail{i}' if i else 'hips', S['tail'][i], S['tail'][i + 1])
heat = list(bones)
j = S['jaw']
lipz = lambda x: j['z'] + j.get('slope', 0) * (x - j['x'])   # height of the lip line
bones['jaw'] = ('head', (j['x'], 0, j['z']), (j['tip'], 0, lipz(j['tip']) - .01))
if 'wake' in S: bones['wake1'] = ('chest', (S['chest'][0] - .03, 0, S['sh'][2] - .03), (S['chest'][0] - .12, 0, S['sh'][2]))
if 'wake' in S: bones['wake2'] = ('head', tuple(np.array(S['head']) - (.02, 0, .01)), tuple(np.array(S['head']) + (-.08, 0, .06)))
if 'crest' in S: bones['crest'] = ('head', *S['crest'])
if 'cloth' in S:
    bones['cloth1'] = ('chest', S['cloth'][0], S['cloth'][1]); bones['cloth2'] = ('cloth1', S['cloth'][1], S['cloth'][2])


def armature(names, bn):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.object.armature_add(); arm = bpy.context.object; arm.name = 'Rig'
    bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; eb.remove(eb[0])
    for n in names:
        p, h, t = bn[n]; b = eb.new(n); b.head, b.tail = h, t
        if p: b.parent = eb[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm


tmp = armature(heat, bones)
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); tmp.select_set(True); bpy.context.view_layer.objects.active = tmp
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
names = list(bones); idx = {n: i for i, n in enumerate(names)}
wt = np.zeros((len(me.vertices), len(names)))
gi = {g.index: idx[g.name] for g in body.vertex_groups}
for v in me.vertices:
    for g in v.groups: wt[v.index, gi[g.group]] = g.weight
print('HEAT unweighted', int((wt.sum(1) < .01).sum()))
body.parent = None; body.modifiers.clear(); body.vertex_groups.clear(); bpy.data.objects.remove(tmp)
x, y, z = P0.T; ay = abs(y)


def give(mask, **to):
    """Hand the masked share of each vertex over to the given bones."""
    m = np.asarray(mask, float)[:, None]; row = np.zeros((len(x), len(names)))
    for n, w in to.items(): row[:, idx[n]] = w
    row /= np.maximum(row.sum(1, keepdims=True), 1e-9)
    wt[:] = wt * (1 - m) + row * m


if NAME == 'zivra3':
    pale = rgb.mean(1) > .34
    give(smooth(.285, .303, z) * ~red * ((ay < .09) & (x > -.03)), head=1)
    give((x > .055) & (ay > .028) & (ay < .09) & (z > .25) & pale & ~red, head=1)
    scarf = red & (z > .15)
    give(scarf, chest=.72, head=.28)
    a, b = np.array(S['cloth'][0]), np.array(S['cloth'][2])
    t = np.clip((P0 - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    give((scarf & (x < -.018)) * smooth(.0, .25, t), cloth1=1 - smooth(.35, .75, t), cloth2=smooth(.35, .75, t))
    give(smooth(.385, .42, z) * (ay > .024), crest=1)
elif NAME == 'kordrak3':
    give(smooth(.32, .385, z + (x - .22) * .5) * (ay < .075), head=1)
elif NAME == 'zivra':
    give(smooth(.27, .29, z) * ~red, head=1)
    give((x > .118) & (ay > .03) & (z > .212) & ~red, head=1)            # cheek tufts hang over the scarf
    scarf = red & (z > .18)
    give(scarf, chest=.72, head=.28)
    a, b = np.array(S['cloth'][0]), np.array(S['cloth'][2])
    t = np.clip((P0 - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    tail = scarf & (x < .012) & (y > .06)
    give(tail * smooth(.0, .22, t), cloth1=1 - smooth(.35, .75, t), cloth2=smooth(.35, .75, t))
    give(smooth(.378, .415, z) * (ay > .028), crest=1)
    give(((x > .12) & (ay < .035) & (z > .09) & (z < .2)), chest=1)
else:
    give(smooth(.36, .41, z + (x - .19) * .5) * (x > .12), head=1)
wt /= np.maximum(wt.sum(1, keepdims=True), 1e-9)

# ---- stand at ease: straighten the splayed limbs so poses start from a neutral body
move = {}
new = {}
for n in names:
    p, h, t = bones[n]; h, t = V(h), V(t)
    pm = move[p] if p else M.Identity(4)
    want = S['ease'].get(n[:-1]) if n[-1] in 'LR' else None
    if want:
        w = V((want[0], want[1] * (1 if n[-1] == 'L' else -1), want[2])).normalized()
        R = (t - h).normalized().rotation_difference(w).to_matrix().to_4x4()
    elif n[:-1] == 'foot':
        R = M.Rotation(-math.atan2((t - h).y, (t - h).x) * .8, 4, 'Z')
    elif n == 'hips': R = M.Identity(4)
    else: R = pm.to_3x3().to_4x4()
    at = pm @ h
    move[n] = M.Translation(at) @ R @ M.Translation(-h)
    new[n] = [p, at, move[n] @ t]
P1 = sum(wt[:, [idx[n]]] * (np.c_[P0, np.ones(len(P0))] @ np.array(move[n]).T)[:, :3] for n in names)
floor, k = P1[:, 2].min(), S['scale']
sh = S.get('shift', 0)
P1 += [sh, 0, -floor]; P1 *= k
for n in names: new[n][1:] = [(v + V((sh, 0, -floor))) * k for v in new[n][1:]]
up = lambda p: V((p[0] + sh, p[1], p[2] - floor)) * k   # source -> game space for parts that did not move
me.vertices.foreach_set('co', P1.astype(np.float32).ravel()); me.update()
for n in names: body.vertex_groups.new(name=n)
for i in range(len(wt)):
    for q in np.argsort(-wt[i])[:4]:
        if wt[i, q] > .01: body.vertex_groups[q].add([i], float(wt[i, q]), 'REPLACE')

# ---- mouth: cut along the painted lip line and close both sides with a palate and a floor
flat = {}


def material(n, h):
    m = bpy.data.materials.new(n); m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = [*(hexc(h) ** 2.2), 1]
    flat[n] = m
    return m


for n, h in (('mouth', '5a1626'), ('tongue', 'e0697c'), ('teeth', 'fff6e4'), ('gem', c['color'] if c else 'ffffff')): material(n, h)
jp, jy, tip = up((j['x'], 0, j['z'])), j['y'] * k, up((j['tip'], 0, lipz(j['tip'])))
m_ = j.get('slope', 0); lip = lambda co: co.z - jp.z - m_ * (co.x - jp.x)   # signed height above the lip line
me.materials.append(flat['mouth'])
bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active; J, HD = idx['jaw'], idx['head']
inside = lambda v: v.co.x > jp.x and abs(v.co.y) < jy and up((0, 0, j['low'])).z < v.co.z and lip(v.co) < .03 * k
geo = [f for f in bm.faces if any(inside(v) for v in f.verts)]
geo += list({e for f in geo for e in f.edges}) + list({v for f in geo for v in f.verts})
cut = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=jp, plane_no=V((-m_, 0, 1)).normalized(), dist=1e-5)['geom_cut']
edges = [e for e in cut if isinstance(e, bmesh.types.BMEdge) and all(v.co.x > jp.x and abs(v.co.y) < jy for v in e.verts)]
bmesh.ops.split_edges(bm, edges=edges)
low, soft, (h0, h1) = up((0, 0, j['low'])).z, j.get('soft', .001) * k, [h * k for h in j.get('hinge', (0, .012))]
centre = lambda fs: sum((f.calc_center_median() for f in fs), V()) / len(fs)
for v in bm.verts:   # everything below the cut follows the jaw
    if v.co.x > jp.x + h0 and abs(v.co.y) < jy * 1.04 and v.co.z > low - .01 and lip(v.co) < 1e-4 and v.link_faces and lip(centre(v.link_faces)) < 0:
        w = float(smooth(jp.x + h0, jp.x + h1, v.co.x) * smooth(low - .01, low + soft, v.co.z))
        if w > .02:
            rest = {g: q * (1 - w) for g, q in v[dl].items()} if soft > .01 else {HD: 1 - w}
            v[dl].clear(); v[dl][J] = w
            for g, q in rest.items():
                if g != J: v[dl][g] = q
rim = [e for e in bm.edges if e.is_boundary and all(abs(lip(v.co)) < 1e-3 and v.co.x > jp.x - 1e-3 for v in e.verts)]
for upper in (True, False):
    es = [e for e in rim if (lip(e.link_faces[0].calc_center_median()) > 0) == upper]
    vs = {v for e in es for v in e.verts}
    if not vs: print('NO RIM', upper); continue
    mx = jp.x + (tip.x - jp.x) * .35
    mid = bm.verts.new((mx, 0, jp.z + m_ * (mx - jp.x) + (.012 if upper else -.012) * k)); mid[dl][HD if upper else J] = 1
    ends = sorted(vs, key=lambda v: v.co.x)[:12]; ends = [min(ends, key=lambda v: v.co.y), max(ends, key=lambda v: v.co.y)]
    for a, b in [e.verts for e in es] + [ends]:
        if a is not b:
            try: f = bm.faces.new((a, b, mid)); f.material_index = 1; f.smooth = True
            except ValueError: pass
bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if f.material_index == 1])
print('MOUTH edges', len(edges), 'rim', len(rim))
bm.to_mesh(me); bm.free()
skin_flat = me.materials[1]; skin_flat.use_backface_culling = False

# ---- extra parts, each following one bone
PARTS = []


def shape(pts, faces, m, bone, sm=False):
    d = bpy.data.meshes.new(m); d.from_pydata([V(p) for p in pts], [], faces); o = bpy.data.objects.new(m, d)
    bpy.context.collection.objects.link(o); d.materials.append(flat[m]); g = o.vertex_groups.new(name=bone); g.add(range(len(pts)), 1, 'REPLACE')
    if sm: d.shade_smooth()
    PARTS.append(o)
    return o


def crystal(a, b, r, bone, waist=.35, m='gem'):
    a, b = V(a), V(b); d = b - a; q = d.to_track_quat('Z', 'Y')
    rg = [V((r * math.cos(i * math.pi / 3), r * math.sin(i * math.pi / 3), d.length * waist)) for i in range(6)]
    shape([a + q @ v for v in (V(), *rg, V((0, 0, d.length)))], [f for i in range(6) for f in ((0, 1 + (i + 1) % 6, 1 + i), (1 + i, 1 + (i + 1) % 6, 7))], m, bone)


def cone(a, b, r, bone, n=6):
    a, b = V(a), V(b); q = (b - a).to_track_quat('Z', 'Y')
    shape([a + q @ V((r * math.cos(i * 2 * math.pi / n), r * math.sin(i * 2 * math.pi / n), 0)) for i in range(n)] + [b], [(i, (i + 1) % n, n) for i in range(n)], 'teeth', bone, True)


w = (tip.x - jp.x)
for s in (1, -1):
    for fx, fy, l, r in j.get('fangs', ((.72, .36, .011, .0032), (.86, .14, .005, .002), (.5, .5, .006, .0025))):
        p = V((jp.x + w * fx, s * jy * fy, jp.z + m_ * w * fx)); cone(p + V((0, 0, .003 * k)), p - V((0, 0, l * k)), r * k, 'head'); cone(p + V((.02 * w, 0, -.003 * k)), p + V((.02 * w, 0, l * .7 * k)), r * .85 * k, 'jaw')
n = 8; tw = jy * .42
shape([(jp.x + w * .82 * i / 5, math.cos(a) * tw * (1 - (i / 5) ** 4 * .75), jp.z + m_ * w * .82 * i / 5 - .006 * k + math.sin(a) * .004 * k) for i in range(6) for a in [t * 2 * math.pi / n for t in range(n)]] , [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for i in range(5) for a in range(n)] + [tuple(range(5 * n, 6 * n))], 'tongue', 'jaw', True)
# half of the Core: smooth facets outside, a jagged break along the middle
if c: a, b, r, s = V(up(c['at'])), V(up(c['top'])), c['r'] * k, c['side']
zz = [0, .16, .3, .46, .6, .76, 1]; jag = [0, .16, -.1, .2, -.06, .14, 0]; wide = [0, .55, 1, 1, .86, .5, 0]; pts = []
for t, g, wd in zip(zz, jag, wide) if c else ():
    o = a.lerp(b, t)
    pts += [o + V((-.02 * k, s * g * r, 0)), o + V((.012 * k * wd, s * g * r, 0)), o + V((.009 * k * wd, s * r * max(g + .02, .62 * wd), 0)), o + V((-.02 * k, s * r * max(g + .03, wd), 0))]
if c: shape(pts, [(i * 4 + e, i * 4 + (e + 1) % 4, i * 4 + 4 + (e + 1) % 4, i * 4 + 4 + e) for i in range(6) for e in range(4)], 'gem', 'chest')
for bone, p, q, r in S.get('wake', ()): crystal(up(p), up(q), r * k, bone)
for o in PARTS:
    b2 = bmesh.new(); b2.from_mesh(o.data); bmesh.ops.recalc_face_normals(b2, faces=b2.faces); b2.to_mesh(o.data); b2.free()

arm = armature(names, new)
bpy.ops.object.select_all(action='DESELECT')
for o in PARTS: o.select_set(True)
body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = NAME; body.parent = arm; body.modifiers.new('Armature', 'ARMATURE').object = arm

# ---- light textures: painted colour and relief only
T = S.get('tex', 2048); paint.scale(T, T); relief.scale(1024, 1024)
for s in ('Metallic', 'Roughness'):
    for l in list(bsdf.inputs[s].links): skin.node_tree.links.remove(l)
out = os.path.join(HERE, '..', 'src', 'assets', 'models', NAME + '.glb')
bpy.ops.export_scene.gltf(filepath=out, export_yup=True, export_animations=False, export_image_format='WEBP', export_image_quality=84)


def pack(path):
    """Round vertex data to what the eye can see, then gzip: the browser unpacks it by itself."""
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + n]); b = bytearray(d[28 + n:])
    step = dict(POSITION=2048, NORMAL=64, TEXCOORD_0=8192, WEIGHTS_0=128)
    for m in j['meshes']:
        for p in m['primitives']:
            for a, i in p['attributes'].items():
                acc = j['accessors'][i]
                if a not in step or acc['componentType'] != 5126: continue
                bv = j['bufferViews'][acc['bufferView']]; o = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
                c = acc['count'] * {'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[acc['type']]
                v = np.frombuffer(b, '<f4', c, o).copy(); v = np.round(v * step[a]) / step[a]
                if a == 'POSITION': q = v.reshape(-1, 3); acc['min'], acc['max'] = q.min(0).tolist(), q.max(0).tolist()
                b[o:o + 4 * c] = v.astype('<f4').tobytes()
    h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    g = struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(b)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(b), 0x004E4942) + bytes(b)
    open(path + '.gz', 'wb').write(gzip.compress(g, 9, mtime=0)); os.remove(path)
    return path + '.gz'


raw = os.path.getsize(out); out = pack(out)
print('BUILT', NAME, len(body.data.vertices), 'verts', raw // 1024, '->', os.path.getsize(out) // 1024, 'KB; ankle', round(new['footL'][1].z, 3), 'hips', round(new['hips'][1].z, 3), 'head', round(new['head'][2].z, 3), 'top', round(P1[:, 2].max(), 2))
