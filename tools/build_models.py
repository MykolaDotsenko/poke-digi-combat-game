"""Builds the cubs as rigged GLB files. The fighters come from rig_model.py.  Needs: pip install bpy

Usage: python tools/build_models.py -- ivryk|zharyk
Characters face +X in Blender (+X in the game too), Z is up, -Y is the camera side.
"""
import gzip, math, os, sys
import bpy
from mathutils import Vector as V

bpy.ops.wm.read_factory_settings(use_empty=True)
MATS, PARTS = {}, []


def mat(name, hexcol):
    if name not in MATS:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        c = [pow(int(hexcol[i:i + 2], 16) / 255, 2.2) for i in (0, 2, 4)]
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = [*c, 1]
        MATS[name] = m
    return MATS[name]


def ball(p, s, rot=(0, 0, 0), seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg * 2 // 3, location=p, rotation=rot)
    o = bpy.context.object
    o.scale = s if hasattr(s, '__len__') else (s,) * 3
    return o


def limb(pts):
    out = []
    for (a, ra), (b, rb) in zip(pts, pts[1:]):
        a, b = V(a), V(b)
        n = max(2, int((b - a).length / (min(ra, rb) * .4 + .004)))
        out += [ball(a.lerp(b, i / n), ra + (rb - ra) * i / n, seg=16) for i in range(n + 1)]
    return out


def part(objs, m, bone=None, vox=.035, smooth=6, ratio=1.0):
    """Merge primitives into one smooth volume. bone: a name, or a function from a point to {name: weight}; None means auto skinning."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if vox:
        r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox
        s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth
        bpy.ops.object.modifier_apply(modifier='r')
        bpy.ops.object.modifier_apply(modifier='s')
    if ratio < 1:
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = ratio
        bpy.ops.object.modifier_apply(modifier='d')
    o.data.materials.clear()
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    PARTS.append((o, bone))
    return o


def spike(pts, m, bone, vox=.024):
    return part(limb(pts), m, bone, vox, 2, .5)


def finish(name, bones):
    """bones: name -> (parent, head, tail, radius); radius 0 = never auto-skinned."""
    bpy.ops.object.armature_add()
    arm = bpy.context.object
    arm.name = 'Rig'
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.data.edit_bones
    eb.remove(eb[0])
    for n, (parent, head, tail, _) in bones.items():
        b = eb.new(n)
        b.head, b.tail = head, tail
        if parent:
            b.parent = eb[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    segs = {n: (V(h), V(t), r) for n, (_, h, t, r) in bones.items() if r}

    def dist(p, a, b):
        ab = b - a
        t = max(0, min(1, (p - a).dot(ab) / ab.length_squared))
        return (p - (a + ab * t)).length

    for o, _ in PARTS:  # keep the total light enough for phones
        n = len(o.data.vertices)
        if n > 120:
            bpy.context.view_layer.objects.active = o
            o.modifiers.new('d', 'DECIMATE').ratio = .5 if n > 1500 else .36
            bpy.ops.object.modifier_apply(modifier='d')
    for o, bone in PARTS:
        groups = {}
        for v in o.data.vertices:
            if callable(bone):
                w = {n: x for n, x in bone(o.matrix_world @ v.co).items() if x > .01}
            elif bone:
                w = {bone: 1}
            else:
                raw = {n: (r / max(dist(v.co, a, b), .02)) ** 7 for n, (a, b, r) in segs.items()}
                top = sorted(raw.items(), key=lambda kv: -kv[1])[:3]
                top = [(n, x) for n, x in top if x > top[0][1] * .06]
                tot = sum(x for _, x in top)
                w = {n: x / tot for n, x in top}
            for n, x in w.items():
                g = groups.get(n) or groups.setdefault(n, o.vertex_groups.new(name=n))
                g.add([v.index], x, 'REPLACE')
    bpy.ops.object.select_all(action='DESELECT')
    for o, _ in PARTS:
        o.select_set(True)
    bpy.context.view_layer.objects.active = PARTS[0][0]
    bpy.ops.object.join()
    body = bpy.context.object
    body.name = name
    body.parent = arm
    body.modifiers.new('Armature', 'ARMATURE').object = arm
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'assets', 'models', name + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_yup=True, export_animations=False, export_texcoords=False)
    data = open(out, 'rb').read(); os.remove(out); out += '.gz'; open(out, 'wb').write(gzip.compress(data, 9, mtime=0))   # the game unpacks it by itself
    print('BUILT', name, len(body.data.vertices), 'verts', os.path.getsize(out) // 1024, 'KB')


def eyes(x, y, z, w, h, iris, lid, line, tilt=.3, yaw=.5):
    """Large layered eyes: sclera, big iris, pupil, two glints, a bold lash line and a determined lid."""
    for s in (-1, 1):
        r = (0, 0, s * yaw)
        part([ball((x, s * y, z), (.05, w, h), r)], mat('white', 'ffffff'), 'eyes', 0)
        part([ball((x + .03, s * y * .965, z - h * .06), (.042, w * .72, h * .82), r)], mat('iris', iris), 'eyes', 0)
        part([ball((x + .052, s * y * .945, z - h * .06), (.03, w * .33, h * .5), r)], mat('dark', '17102a'), 'eyes', 0)
        part([ball((x + .08, s * y * .93 - .02, z + h * .32), (.014, w * .25, h * .22), seg=12)], mat('white', 'ffffff'), 'eyes', 0)
        part([ball((x + .078, s * y * .93 + .018, z - h * .42), (.012, w * .13, h * .1), seg=10)], mat('white', 'ffffff'), 'eyes', 0)
        part([ball((x - .004, s * y * .96, z + h * .95), (.07, w * 1.02, h * .32), (s * tilt, 0, s * yaw))], lid, 'head', 0)
        part([ball((x + .022, s * y * .97, z + h * .74), (.062, w * 1.06, h * .12), (s * tilt, 0, s * yaw))], line, 'head', 0)


def lynx_head(fur, cream, mint, dark, baby=False):
    """Broad cat face: short muzzle, cheek ruff, tufted ears."""
    head = [ball((.08, 0, 2.03), (.32, .36, .3)), ball((.33, 0, 1.94), (.15, .18, .125)), ball((.0, 0, 1.94), (.23, .29, .22))]
    for s in (1, -1):
        head += limb([((.03, s * .2, 2.2), .15), ((-.02, s * .29, 2.42), .095), ((-.06, s * .34, 2.58), .025)])
    part(head, fur, 'head', .024, 5, .7)
    for s in (1, -1):
        part([ball((.055, s * .27, 2.36), (.05, .075, .13), (s * .36, -.25, 0))], cream, 'head', 0)
        spike([((-.05, s * .335, 2.54), .034), ((-.09, s * .36, 2.66), .024), ((-.16, s * .39, 2.8), .004)], mint, 'head', .011)
        for i, (dy, dz) in enumerate(((.24, .02), (.25, -.12), (.17, -.24))):  # ruff hangs down like a real lynx
            spike([((.13, s * .26, 1.97 - i * .06), .1), ((.02, s * (.27 + dy * .6), 1.93 - i * .05 + dz * .5), .07), ((-.08, s * (.27 + dy), 1.9 - i * .05 + dz), .006)], cream, 'head', .018)
        part([ball((.4, s * .072, 1.89), (.11, .098, .075))], cream, 'head', .018, 4, .7)
        if not baby:
            spike([((.45, s * .085, 1.85), .018), ((.455, s * .088, 1.795), .004)], mat('teeth', 'ffffff'), 'head', .009)
    part([ball((.385, 0, 2.0), (.1, .06, .06))], fur, 'head', 0)
    part([ball((.5, 0, 1.955), (.034, .05, .03), seg=14)], mat('nose', 'ff7f9a'), 'head', 0)
    part([ball((.36, 0, 1.84), (.12, .1, .045))], mat('mouth', '9c2348'), 'jaw', 0)
    part([ball((.38, 0, 1.85), (.085, .055, .022))], mat('tongue', 'ff7d92'), 'jaw', 0)
    part([ball((.35, 0, 1.8), (.13, .11, .045)), ball((.18, 0, 1.82), (.13, .15, .06))], cream, 'jaw', .018, 4, .7)
    k = 1.22 if baby else 1
    eyes(.325, .19, 2.07, .088 * k, .108 * k, '1fd99a', fur, dark, .12 if baby else .26, .55)
    for y, L in ((-.09, .8), (0, 1), (.09, .8)):  # a short charged forelock
        spike([((.14, y, 2.29), .055), ((-.02, y * 1.5, 2.4), .05), ((-.24 * L, y * 2, 2.46), .005)], mint, 'crest', .015)


def lizard_head(hide, belly, dark, horn, fire, baby=False):
    """Monitor-like head: long smooth muzzle, one swept pair of horns, a low nape frill."""
    head = [ball((.22, 0, 2.28), (.33, .31, .28)), ball((.52, 0, 2.2), (.28, .22, .14)), ball((.72, 0, 2.21), (.13, .16, .1)), ball((.05, 0, 2.2), (.25, .25, .22))]
    for s in (1, -1):
        head += [ball((.78, s * .075, 2.265), (.06, .055, .04)), ball((.2, s * .22, 2.15), (.2, .12, .14))]
    part(head, hide, 'head', .026, 7, .7)
    part([ball((.5, 0, 2.055), (.28, .175, .062)), ball((.24, 0, 2.05), (.22, .22, .1))], belly, 'jaw', .022, 5, .7)
    part([ball((.5, 0, 2.105), (.24, .15, .045))], mat('mouth', '8f2036'), 'jaw', 0)
    part([ball((.52, 0, 2.12), (.18, .08, .026))], mat('tongue', 'ff8274'), 'jaw', 0)
    L = .35 if baby else 1
    for s in (1, -1):
        if not baby:
            for x, big in ((.72, .03), (.6, 0), (.5, 0)):
                spike([((x, s * (.135 + (.72 - x) * .2), 2.12), .026), ((x + .008, s * (.14 + (.72 - x) * .2), 2.055 - big), .005)], mat('teeth', 'ffffff'), 'head', .01)
        spike([((.08, s * .17, 2.46), .085), ((.08 - .2 * L, s * (.17 + .07 * L), 2.46 + .15 * L), .07), ((.08 - .46 * L, s * (.17 + .1 * L), 2.46 + .26 * L), .045), ((.08 - .74 * L, s * (.17 + .08 * L), 2.46 + .42 * L), .006)], horn, 'head', .02)
        part([ball((.835, s * .06, 2.275), (.018, .022, .015), seg=12)], dark, 'head', 0)
    k = 1.3 if baby else 1
    eyes(.43, .2, 2.36, .078 * k, .086 * k, 'ffb31a', hide, dark, .12 if baby else .34, .72)
    for i in range(3):  # nape frill, the first blades of the ridge
        spike([((.02 - i * .1, 0, 2.5 - i * .1), .07), ((-.12 - i * .1, 0, 2.62 - i * .09), .05), ((-.28 - i * .09, 0, 2.72 - i * .11), .006)], fire, 'crest', .018)


def move(start, k, pivot, to):
    """Rescale and carry the parts made since `start`, so cubs share their parents' faces."""
    for o, _ in PARTS[start:]:
        for v in o.data.vertices:
            v.co = V(to) + (o.matrix_world @ v.co - V(pivot)) * k


def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def cub_bones(neck, k, fore, hind, tail):
    """A small four-legged body: a spine that bends in the middle, a leg at each corner, ears and a tail that swing."""
    f = lambda x, z: (neck[0] + x * k, 0, neck[2] + z * k)
    bones = {
        'hips': (None, (-.2, 0, .33), (-.06, 0, .35), 0), 'chest': ('hips', (-.05, 0, .35), (.1, 0, .38), 0), 'head': ('chest', neck, f(.05, .3), 0),
        'eyes': ('head', f(.0, .33), f(.2, .33), 0), 'jaw': ('head', f(.1, .08), f(.4, .05), 0),
        'crest': ('head', f(-.05, .5), f(-.3, .7), 0),
    }
    for i, (p, q) in enumerate(zip(tail, tail[1:])):
        bones[f'tail{i + 1}'] = ('hips' if not i else f'tail{i}', p, q, 0)
    for n, y in (('L', 1), ('R', -1)):
        for w, (x, d, z), up in (('F', fore, 'chest'), ('B', hind, 'hips')):
            bones['leg' + w + n] = (up, (x, d * y, z), (x + .01, d * y, .05), 0)
        bones['ear' + n] = ('head', (neck[0] - .01, y * .2, neck[2] + .4), (neck[0] - .05, y * .25, neck[2] + .6), 0)
    return bones


def torso(fore, hind, top=.31, low=.15, tail=None):
    """Skin of the trunk: the front half follows the chest, the back half the hips, and what hangs below goes with its leg."""
    def w(p):
        front = smooth(-.16, .06, p.x)
        x, d, _ = fore if p.x > (fore[0] + hind[0]) / 2 else hind
        leg = smooth(top, low, p.z) * smooth(.03, .09, abs(p.y)) * smooth(.24, .13, abs(p.x - x))
        n = 'leg' + ('F' if p.x > (fore[0] + hind[0]) / 2 else 'B') + ('L' if p.y > 0 else 'R')
        out = {'chest': front * (1 - leg), 'hips': (1 - front) * (1 - leg), n: leg}
        if tail:
            t = smooth(tail[0][0] + .08, tail[0][0] - .06, p.x)
            t2, t3 = smooth(tail[1][0] + .07, tail[1][0] - .07, p.x), smooth(tail[2][0] + .06, tail[2][0] - .06, p.x)
            out = {k: v * (1 - t) for k, v in out.items()} | {'tail1': t * (1 - t2), 'tail2': t * t2 * (1 - t3), 'tail3': t * t2 * t3}
        return out
    return w


def ear(neck, k):
    """The ears swing from their roots; the skull stays."""
    def w(p):
        e = smooth(neck[2] + .46 * k, neck[2] + .7 * k, p.z) * smooth(.1, .17, abs(p.y))
        return {'head': 1 - e, 'earL' if p.y > 0 else 'earR': e}
    return w


def ivryk():
    """Stage one: a lynx kitten, all ears, paws and curiosity."""
    fur, cream, mint, dark = mat('main', '8059ea'), mat('light', 'fff3e2'), mat('accent', '35f5b5'), mat('line', '2b1650')
    fore, hind, tail = (.14, .12, .3), (-.25, .135, .3), [(-.36, 0, .35), (-.46, 0, .41), (-.55, 0, .55)]
    skin = torso(fore, hind)
    body = [ball((-.2, 0, .33), (.24, .2, .2)), ball((.08, 0, .37), (.2, .19, .2))]
    for s in (1, -1):
        body += limb([((.13, s * .11, .3), .08), ((.15, s * .12, .08), .066)]) + limb([((-.26, s * .13, .3), .12), ((-.26, s * .14, .08), .066)])
    part(body, fur, skin, .022, 6, .7)
    part([ball((.17, 0, .34), (.13, .13, .15))], cream, 'chest', 0)
    for s in (1, -1):
        for x, w in ((.18, 'F'), (-.23, 'B')):
            part([ball((x, s * .13, .05), (.095, .078, .055))], cream, 'leg' + w + ('L' if s > 0 else 'R'), 0)
    spike([((-.38, 0, .36), .075), ((-.5, 0, .44), .06)], fur, 'tail1', .018)
    spike([((-.48, 0, .43), .062), ((-.56, 0, .56), .006)], mint, 'tail2', .016)
    n = len(PARTS)
    lynx_head(fur, cream, mint, dark, True)
    move(n, .74, (.0, 0, 1.75), (.12, 0, .48))
    for i in range(n, len(PARTS)):  # everything that grows on the ears goes with them
        o, bone = PARTS[i]
        if bone == 'head':
            PARTS[i] = (o, ear((.12, 0, .48), .74))
    finish('ivryk', cub_bones((.12, 0, .5), .74, fore, hind, tail))


def zharyk():
    """Stage one: a hatchling that keeps warm with one ember on its tail."""
    hide, belly, fire = mat('main', '0f9c98'), mat('light', 'ffe4a6'), mat('accent', 'ff7a1a')
    dark, horn = mat('line', '0c3b45'), mat('claw', 'fff3d6')
    fore, hind, tail = (.14, .16, .32), (-.2, .2, .28), [(-.36, 0, .28), (-.53, 0, .2), (-.68, 0, .18), (-.84, 0, .3)]
    skin = torso(fore, hind, .3, .14, tail)
    body = [ball((-.14, 0, .32), (.27, .24, .23)), ball((.08, 0, .4), (.19, .19, .2))] + limb([((-.3, 0, .3), .16), ((-.62, 0, .16), .07), ((-.8, 0, .24), .04)])
    for s in (1, -1):
        body += limb([((.12, s * .15, .32), .075), ((.2, s * .2, .08), .06)]) + limb([((-.22, s * .19, .26), .11), ((-.18, s * .23, .08), .07)])
    part(body, hide, skin, .022, 6, .7)
    part([ball((.12, 0, .33), (.14, .14, .18)), ball((-.06, 0, .22), (.2, .16, .13))], belly, lambda p: {'chest': smooth(-.16, .06, p.x), 'hips': 1 - smooth(-.16, .06, p.x)}, .02, 4, .7)
    for s in (1, -1):
        for x, y, w in ((.27, .21, 'F'), (-.09, .24, 'B')):
            for i in (-1, 0, 1):
                part(limb([((x, s * y + i * .035, .045), .03), ((x + .06, s * y + i * .045, .03), .008)]), horn, 'leg' + w + ('L' if s > 0 else 'R'), 0, ratio=.6)
    for i in range(4):
        spike([((-.0 - i * .13, 0, .56 - i * .045), .05), ((-.09 - i * .13, 0, .66 - i * .06), .006)], fire, skin, .016)
    for a in (-.5, 0, .5):
        spike([((-.76, 0, .22), .05), ((-.86, a * .1, .34), .05), ((-.85, a * .2, .5 - abs(a) * .12), .005)], fire, 'tail3', .015)
    n = len(PARTS)
    lizard_head(hide, belly, dark, horn, fire, True)
    move(n, .68, (.12, 0, 2.0), (.12, 0, .5))
    finish('zharyk', cub_bones((.12, 0, .5), .68, fore, hind, tail))


{'ivryk': ivryk, 'zharyk': zharyk}[sys.argv[-1]]()
