"""Builds the original fighters as rigged GLB files.  Needs: pip install bpy

Usage: python tools/build_models.py -- zivra|kordrak|ivryk|zharyk
Characters face +X in Blender (+X in the game too), Z is up, -Y is the camera side.
"""
import math, os, sys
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
    """Merge primitives into one smooth volume. bone=None means auto skinning."""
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


def crystal(a, b, r, m, bone, waist=.35, side=0):
    """Six-sided cut crystal from a to b. side=+1/-1 keeps one half, as if snapped along its length."""
    a, b = V(a), V(b)
    d = b - a
    q = d.to_track_quat('Z', 'Y')
    ring = [V((r * math.cos(i * math.pi / 3), r * math.sin(i * math.pi / 3), d.length * waist)) for i in range(6)]
    pts = [V((0, 0, 0)), *ring, V((0, 0, d.length))]
    pts = [a + q @ v for v in pts]
    if side:
        pts = [V((v.x, max(0, v.y * side) * side, v.z)) for v in pts]
    me = bpy.data.meshes.new('crystal')
    me.from_pydata(pts, [], [f for i in range(6) for f in ((0, 1 + (i + 1) % 6, 1 + i), (1 + i, 1 + (i + 1) % 6, 7))])
    o = bpy.data.objects.new('crystal', me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    PARTS.append((o, bone))
    return o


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
            if bone:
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
    print('BUILT', name, len(body.data.vertices), 'verts', os.path.getsize(out) // 1024, 'KB')


def skeleton(hip, chest, neck, head, sh, el, wr, th, kn, an, r):
    """Shared humanoid layout. Side bones are given for +Y (L) and mirrored to -Y (R)."""
    b = {
        'hips': (None, hip, (0, 0, (hip[2] + chest[2]) / 2), r['hips']),
        'spine': ('hips', (0, 0, (hip[2] + chest[2]) / 2), chest, r['spine']),
        'chest': ('spine', chest, neck, r['chest']),
        'head': ('chest', neck, head, r['head']),
        'eyes': ('head', (neck[0], 0, head[2] + .05), (neck[0] + .2, 0, head[2] + .05), 0),
        'jaw': ('head', (neck[0] + .1, 0, head[2] - .12), (neck[0] + .4, 0, head[2] - .16), 0),
    }
    for s, k in ((1, 'L'), (-1, 'R')):
        f = lambda p: (p[0], p[1] * s, p[2])
        b['arm' + k] = ('chest', f(sh), f(el), r['arm'])
        b['fore' + k] = ('arm' + k, f(el), f(wr), r['fore'])
        b['hand' + k] = ('fore' + k, f(wr), f([w + (w - e) * .4 for w, e in zip(wr, el)]), r['hand'])
        b['leg' + k] = ('hips', f(th), f(kn), r['leg'])
        b['shin' + k] = ('leg' + k, f(kn), f(an), r['shin'])
        b['foot' + k] = ('shin' + k, f(an), f((an[0] + .25, an[1], an[2] - .03)), r['foot'])
    return b


def shrink(bones, k, pivot, names):
    """Scale the head group about the neck, so proportions read adult rather than toy-like."""
    pivot = V(pivot)
    f = lambda p: tuple(pivot + (V(p) - pivot) * k)
    for o, bone in PARTS:
        if bone in names:
            for v in o.data.vertices:
                v.co = f(v.co)
    for n in names:
        if n in bones:
            p, h, t, r = bones[n]
            bones[n] = (p, h if n == 'head' else f(h), f(t), r)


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


def hand(s, k, wrist, down, size, skin, nail, claw):
    """Four curled fingers with claws. `down` is the arm direction."""
    w, d = V(wrist), V(down).normalized()
    fwd = V((1, 0, 0))
    side = d.cross(fwd).normalized()
    palm = w + d * size * .75
    part([ball(palm, size * .8), ball(palm + d * size * .35, size * .72), ball(w, size * .62)], skin, 'hand' + k, size * .2, 3, .7)
    for i in range(4):
        thumb = i == 3
        base = palm + d * size * (.1 if thumb else .75) + fwd * size * (.55 if thumb else (i - 1) * .52)
        out = (fwd * .9 + d * .5) if thumb else (d + fwd * (i - 1) * .22)
        mid = base + out.normalized() * size * .75 - side * s * size * .12
        tip = mid + (out.normalized() * .7 - side * s * .55).normalized() * size * .6
        part(limb([(base, size * .34), (mid, size * .29), (tip, size * .22)]), skin, 'hand' + k, size * .13, 2, .7)
        end = tip + (out.normalized() * .55 - side * s * .8).normalized() * size * claw
        part(limb([(tip, size * .2), (end, size * .02)]), nail, 'hand' + k, 0, ratio=.5)


def paw(s, k, ankle, length, width, skin, nail, claw):
    a = V(ankle)
    part([ball(a + V((-.03, 0, -.03)), width * .8), ball(a + V((length * .5, 0, -.055)), (length * .55, width * .85, .075))], skin, 'foot' + k, .028, 3, .7)
    for i in (-1, 0, 1):
        t = a + V((length * .95, i * width * .62, -.075))
        part([ball(t, (width * .5, width * .36, .06))], skin, 'foot' + k, 0)
        part(limb([(t + V((width * .3, 0, .01)), .036), (t + V((width * .3 + claw, i * .01, -.035)), .005)]), nail, 'foot' + k, 0, ratio=.5)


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


def zivra():
    fur, cream, mint = mat('main', '8059ea'), mat('light', 'fff3e2'), mat('accent', '35f5b5')
    wrap, dark, nail = mat('cloth', 'ff4f5e'), mat('line', '2b1650'), mat('claw', 'fffaf0')
    b = skeleton((0, 0, .98), (.02, 0, 1.36), (.03, 0, 1.66), (.12, 0, 1.96), (.02, .3, 1.56), (.0, .54, 1.25), (.03, .75, .95),
                 (0, .15, .95), (.07, .19, .53), (-.04, .2, .14),
                 dict(hips=.22, spine=.18, chest=.28, head=.14, arm=.12, fore=.1, hand=.1, leg=.18, shin=.12, foot=.1))
    b['wake1'] = ('chest', (-.05, 0, 1.52), (-.3, 0, 1.6), 0)
    b['wake2'] = ('head', (.02, 0, 2.05), (-.2, 0, 2.3), 0)
    b['tail1'] = ('hips', (-.18, 0, .98), (-.36, 0, 1.04), 0)
    b['tail2'] = ('tail1', (-.36, 0, 1.04), (-.48, 0, 1.16), 0)
    b['tail3'] = ('tail2', (-.48, 0, 1.16), (-.54, 0, 1.34), 0)
    b['crest'] = ('head', (-.05, 0, 2.2), (-.5, 0, 2.45), 0)
    b['cloth1'] = ('chest', (-.12, 0, 1.7), (-.5, 0, 1.72), 0)
    b['cloth2'] = ('cloth1', (-.5, 0, 1.72), (-1.0, 0, 1.62), 0)
    body = [ball((-.01, 0, 1.0), (.18, .21, .19)), ball((.02, 0, 1.46), (.23, .31, .23)), ball((-.06, 0, 1.6), (.17, .27, .14))]
    body += limb([((0, 0, 1.0), .16), ((.02, 0, 1.3), .165)]) + limb([((-.02, 0, 1.58), .15), ((.06, 0, 1.82), .13)])
    for s in (1, -1):
        body += [ball((.15, s * .13, 1.5), (.13, .15, .115)), ball((-.02, s * .33, 1.58), (.15, .13, .15)), ball((-.1, s * .19, 1.38), (.12, .11, .2))]
        body += limb([((.0, s * .34, 1.52), .11), ((.0, s * .54, 1.25), .088), ((.03, s * .74, .97), .08)])
        body += [ball((.05, s * .43, 1.41), (.085, .085, .13), (s * -.7, 0, 0)), ball((.02, s * .61, 1.16), (.085, .08, .13), (s * -.6, 0, 0))]
        body += limb([((-.02, s * .14, .97), .17), ((.08, s * .19, .54), .115), ((-.05, s * .2, .17), .088)])
        body += [ball((.04, s * .19, .82), (.21, .17, .24)), ball((-.06, s * .19, .42), (.085, .08, .15)), ball((-.11, s * .13, .97), (.16, .15, .16))]
    part(body, fur, None, .03, 9, .6)
    part([ball((.17, 0, 1.46), (.12, .17, .17)), ball((.12, 0, 1.17), (.1, .1, .19)), ball((.12, 0, 1.66), (.12, .14, .1))], cream, None, .028, 4, .55)
    for i in range(12):  # full ruff of storm fur around the neck, longest in front
        a = i * math.pi / 6
        c, q, L = math.cos(a), math.sin(a), .1 * max(0, math.cos(a))
        spike([((.17 * c, .2 * q, 1.7), .085), ((.29 * c, .31 * q, 1.58 - L * .4), .07), ((.33 * c, .37 * q, 1.4 - L * 1.5), .006)], cream, 'chest', .02)
    for s in (1, -1):  # tufts at shoulder, hip and heel break up the outline
        for i in range(2):
            spike([((-.03, s * .36, 1.62 - i * .06), .085), ((-.12 - i * .05, s * (.52 + i * .02), 1.6 - i * .1), .05), ((-.22 - i * .04, s * (.62 + i * .02), 1.55 - i * .14), .005)], fur, 'arm' + ('L' if s > 0 else 'R'), .02)
        for i in range(3):
            spike([((-.06, s * .26, .86 - i * .1), .09), ((-.2, s * (.31 - i * .02), .74 - i * .1), .05), ((-.32, s * (.33 - i * .03), .62 - i * .1), .005)], fur, 'leg' + ('L' if s > 0 else 'R'), .02)
    for s, k in ((1, 'L'), (-1, 'R')):
        hand(s, k, (.03, s * .75, .95), (.05, s * .6, -.8), .13, cream, nail, .32)
        paw(s, k, (-.04, s * .2, .14), .29, .14, cream, nail, .065)
        part([ball((.015 + t * .012, s * (.63 + t * .035), 1.13 - t * .05), (.1, .095, .03), (s * .72, 0, 0)) for t in range(4)], wrap, 'fore' + k, .02, 1, .5)
        spike([((-.02, s * .55, 1.27), .07), ((-.13, s * .6, 1.24), .045), ((-.24, s * .62, 1.16), .005)], fur, 'fore' + k, .018)
    lynx_head(fur, cream, mint, dark)
    gem = mat('gem', '6dffe0')
    crystal((.345, 0, 1.33), (.335, 0, 1.68), .1, gem, 'chest', .5, 1)  # her half of the Core
    part([ball((.29, .02, 1.66), (.05, .07, .07))], wrap, 'chest', 0)
    for s in (1, -1):  # awakening: bolt wings and a crystal diadem
        for i, (o, u) in enumerate(((.75, .75), (.95, .3), (.8, -.1))):
            k = (-.2 - i * .06, s * (.18 + o * .42), 1.6 + u * .5)
            crystal((-.12, s * .12, 1.56 - i * .06), k, .075, gem, 'wake1', .7)
            crystal((k[0] + .05, k[1] - s * .06, k[2] - .12), (k[0] - .28, s * (.2 + o * .95), 1.62 + u * 1.15), .085, gem, 'wake1', .25)
        crystal((.2, s * .1, 2.26), (.06, s * .2, 2.72), .05, gem, 'wake2', .3)
    crystal((.24, 0, 2.26), (.16, 0, 2.92), .06, gem, 'wake2', .3)
    spike([((-.1, 0, .98), .1), ((-.36, 0, 1.04), .1)], fur, 'tail1')  # a true lynx bob, charged at the tip
    spike([((-.33, 0, 1.03), .1), ((-.48, 0, 1.16), .1)], fur, 'tail2')
    for a in (-.5, 0, .5):
        spike([((-.46, 0, 1.13), .1), ((-.53, a * .1, 1.26), .085), ((-.56 - abs(a) * .04, a * .22, 1.46 - abs(a) * .1), .006)], mint, 'tail3', .02)
    part([ball((.05 + .23 * math.cos(a), .26 * math.sin(a), 1.735 - .035 * math.cos(a)), (.065, .065, .06), seg=12) for a in [i * math.pi / 10 for i in range(20)]], wrap, 'chest', .02, 1, .5)
    for y in (.07, -.06):  # torn war sash
        part([ball((-.14 - i * .05, y * (1 + i * .12), 1.7), (.05, .012, .05 + i * .004), seg=12) for i in range(9)], wrap, 'cloth1', .014, 1, .5)
        part([ball((-.52 - i * .05, y * (2 + i * .1), 1.7 - i * .008), (.05, .012, max(.012, .085 - max(0, i - 5) * .016)), seg=12) for i in range(10)], wrap, 'cloth2', .014, 1, .5)
    shrink(b, 1.1, (.03, 0, 1.74), {'head', 'eyes', 'jaw', 'crest', 'wake2'})
    finish('zivra', b)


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


def kordrak():
    hide, belly, scute = mat('main', '0f9c98'), mat('light', 'ffe4a6'), mat('trim', 'd9803a')
    fire, dark, horn = mat('accent', 'ff7a1a'), mat('line', '0c3b45'), mat('claw', 'fff3d6')
    b = skeleton((0, 0, 1.02), (.04, 0, 1.5), (.14, 0, 1.92), (.34, 0, 2.2), (.04, .52, 1.78), (.0, .86, 1.38), (.05, 1.1, 1.0),
                 (0, .25, .98), (.08, .32, .54), (-.05, .33, .17),
                 dict(hips=.36, spine=.35, chest=.44, head=.2, arm=.2, fore=.17, hand=.16, leg=.27, shin=.17, foot=.15))
    b['wake1'] = ('chest', (-.05, 0, 1.7), (-.4, 0, 1.9), 0)
    b['wake2'] = ('head', (.1, 0, 2.3), (-.1, 0, 2.6), 0)
    b['tail1'] = ('hips', (-.3, 0, .95), (-.8, 0, .62), .24)
    b['tail2'] = ('tail1', (-.8, 0, .62), (-1.3, 0, .5), .16)
    b['tail3'] = ('tail2', (-1.3, 0, .5), (-1.75, 0, .72), .1)
    b['crest'] = ('head', (0, 0, 2.4), (-.4, 0, 2.6), 0)
    body = [ball((0, 0, 1.08), (.32, .35, .32)), ball((.03, 0, 1.62), (.37, .48, .34)), ball((-.1, 0, 1.82), (.3, .44, .22))]
    body += limb([((.04, 0, 1.8), .29), ((.2, 0, 2.1), .22)]) + limb([((0, 0, 1.1), .31), ((.03, 0, 1.45), .33)])
    body += limb([((-.2, 0, 1.0), .27), ((-.8, 0, .62), .18), ((-1.3, 0, .5), .1), ((-1.75, 0, .72), .035)])
    for s in (1, -1):
        body += [ball((.24, s * .2, 1.7), (.2, .24, .17)), ball((0, s * .55, 1.8), (.24, .21, .23)), ball((-.16, s * .3, 1.55), (.19, .19, .3))]
        body += [ball((.26, s * .1, z), (.09, .11, .08)) for z in (1.44, 1.28, 1.12)]
        body += limb([((.02, s * .55, 1.74), .19), ((0, s * .86, 1.38), .125), ((.05, s * 1.08, 1.03), .1)])
        body += [ball((.09, s * .7, 1.58), (.15, .14, .2), (s * -.7, 0, 0)), ball((-.08, s * .72, 1.55), (.13, .13, .19), (s * -.7, 0, 0)), ball((.03, s * .95, 1.25), (.16, .15, .2), (s * -.55, 0, 0))]
        body += limb([((-.02, s * .24, .98), .26), ((.09, s * .32, .55), .155), ((-.06, s * .33, .2), .11)])
        body += [ball((.12, s * .29, .8), (.18, .18, .26)), ball((-.09, s * .32, .43), (.14, .13, .2)), ball((-.14, s * .2, 1.02), (.2, .2, .2))]
    part(body, hide, None, .036, 10, .6)
    for i in range(8):  # overlapping belly plates
        z = 1.86 - i * .115
        w = .2 + .1 * math.sin(i / 7 * math.pi)
        part([ball((.315 - abs(i - 2.2) * .012 + (.04 if 1 < i < 6 else 0), 0, z), (.085, w, .078), (0, .18, 0))], belly, 'chest' if i < 2 else 'spine' if i < 5 else 'hips', 0)
    for s, k in ((1, 'L'), (-1, 'R')):
        hand(s, k, (.05, s * 1.1, 1.0), (.08, s * .5, -.85), .175, hide, horn, .6)
        paw(s, k, (-.05, s * .33, .17), .33, .17, hide, horn, .13)
        for i in range(3):  # horny scutes on the back of the forearm
            part([ball((-.06, s * (.93 + i * .055), 1.32 - i * .09), (.12, .1, .06), (s * .62, 0, 0))], scute, 'fore' + k, 0)
        for i in range(3):  # shoulder scutes
            part([ball((.0, s * (.5 + i * .115), 1.95 - i * .085), (.25 - i * .03, .16, .1), (s * (.45 + i * .22), 0, 0))], scute, 'arm' + k, 0)
        part([ball((.15, s * .325, .58), (.1, .12, .13)), ball((.09, s * .33, .38), (.07, .1, .16))], scute, 'shin' + k, .025, 1, .6)
    lizard_head(hide, belly, dark, horn, fire)
    gem, cloth = mat('gem', 'ffb63a'), mat('cloth', 'ff4f5e')
    crystal((.45, 0, 1.51), (.45, 0, 1.85), .1, gem, 'chest', .5, -1)  # his half of the Core
    for s in (1, -1):  # the other half of the torn scarf, wound round both wrists
        part([ball((.045 + t * .008, s * (1.045 + t * .022), 1.09 - t * .036), (.135, .125, .03), (s * .62, 0, 0)) for t in range(3)], cloth, 'fore' + ('L' if s > 0 else 'R'), .022, 1, .5)
        for i, (o, u) in enumerate(((.5, 1.05), (.85, .8), (1.05, .4))):  # awakening: magma ridge and crown
            crystal((-.1, s * (.25 + i * .12), 1.85 - i * .06), (-.35 - i * .05, s * (.25 + o * .75), 1.9 + u * .85), .13 - i * .015, gem, 'wake1', .3)
        crystal((.3, s * .12, 2.5), (.2, s * .24, 2.98), .06, gem, 'wake2', .3)
    crystal((.34, 0, 2.52), (.24, 0, 3.12), .075, gem, 'wake2', .3)
    for i in range(11):  # one ridge from nape to tail: it vents the furnace inside
        if i < 7:
            z, x = 2.0 - i * .16, -.25 - .1 * math.sin(i / 6 * math.pi)
            up, L, bone = .16, .17 + .1 * math.sin(i / 6 * math.pi), 'chest' if i < 2 else 'spine' if i < 5 else 'hips'
        else:
            z, x = .9 - (i - 7) * .11, -.52 - (i - 7) * .25
            up, L, bone = .2, .1, 'tail1' if i < 9 else 'tail2'
        spike([((x + .05, 0, z), .09), ((x - L * .55, 0, z + up * .5), .055), ((x - L, 0, z + up), .006)], fire, bone, .02)
    for a in (-.6, 0, .6):
        spike([((-1.62, 0, .65), .09), ((-1.84, a * .16, .88), .08), ((-1.86 - abs(a) * .1, a * .42, 1.2 - abs(a) * .2), .006)], fire, 'tail3', .02)
    finish('kordrak', b)


def move(start, k, pivot, to):
    """Rescale and carry the parts made since `start`, so cubs share their parents' faces."""
    for o, _ in PARTS[start:]:
        for v in o.data.vertices:
            v.co = V(to) + (o.matrix_world @ v.co - V(pivot)) * k


def cub_bones(neck, k):
    f = lambda x, z: (neck[0] + x * k, 0, neck[2] + z * k)
    return {
        'hips': (None, (-.12, 0, .3), (0, 0, .36), .5), 'head': ('hips', neck, f(.05, .3), 0),
        'eyes': ('head', f(.0, .33), f(.2, .33), 0), 'jaw': ('head', f(.1, .08), f(.4, .05), 0),
        'crest': ('head', f(-.05, .5), f(-.3, .7), 0), 'tail1': ('hips', (-.38, 0, .36), (-.6, 0, .46), 0),
    }


def ivryk():
    """Stage one: a lynx kitten, all ears, paws and curiosity."""
    fur, cream, mint, dark = mat('main', '8059ea'), mat('light', 'fff3e2'), mat('accent', '35f5b5'), mat('line', '2b1650')
    body = [ball((-.2, 0, .33), (.24, .2, .2)), ball((.08, 0, .37), (.2, .19, .2))]
    for s in (1, -1):
        body += limb([((.13, s * .11, .3), .08), ((.15, s * .12, .08), .066)]) + limb([((-.26, s * .13, .3), .12), ((-.26, s * .14, .08), .066)])
    part(body, fur, 'hips', .022, 6, .7)
    part([ball((.17, 0, .34), (.13, .13, .15))], cream, 'hips', 0)
    for s in (1, -1):
        for x in (.18, -.23):
            part([ball((x, s * .13, .05), (.095, .078, .055))], cream, 'hips', 0)
    spike([((-.38, 0, .36), .075), ((-.5, 0, .44), .06)], fur, 'tail1', .018)
    spike([((-.48, 0, .43), .062), ((-.56, 0, .56), .006)], mint, 'tail1', .016)
    n = len(PARTS)
    lynx_head(fur, cream, mint, dark, True)
    move(n, .74, (.0, 0, 1.75), (.12, 0, .48))
    finish('ivryk', cub_bones((.12, 0, .5), .74))


def zharyk():
    """Stage one: a hatchling that keeps warm with one ember on its tail."""
    hide, belly, fire = mat('main', '0f9c98'), mat('light', 'ffe4a6'), mat('accent', 'ff7a1a')
    dark, horn = mat('line', '0c3b45'), mat('claw', 'fff3d6')
    body = [ball((-.14, 0, .32), (.27, .24, .23)), ball((.08, 0, .4), (.19, .19, .2))] + limb([((-.3, 0, .3), .16), ((-.62, 0, .16), .07), ((-.8, 0, .24), .04)])
    for s in (1, -1):
        body += limb([((.12, s * .15, .32), .075), ((.2, s * .2, .08), .06)]) + limb([((-.22, s * .19, .26), .11), ((-.18, s * .23, .08), .07)])
    part(body, hide, 'hips', .022, 6, .7)
    part([ball((.12, 0, .33), (.14, .14, .18)), ball((-.06, 0, .22), (.2, .16, .13))], belly, 'hips', .02, 4, .7)
    for s in (1, -1):
        for x, y in ((.27, .21), (-.09, .24)):
            for i in (-1, 0, 1):
                part(limb([((x, s * y + i * .035, .045), .03), ((x + .06, s * y + i * .045, .03), .008)]), horn, 'hips', 0, ratio=.6)
    for i in range(4):
        spike([((-.0 - i * .13, 0, .56 - i * .045), .05), ((-.09 - i * .13, 0, .66 - i * .06), .006)], fire, 'hips', .016)
    for a in (-.5, 0, .5):
        spike([((-.76, 0, .22), .05), ((-.86, a * .1, .34), .05), ((-.85, a * .2, .5 - abs(a) * .12), .005)], fire, 'hips', .015)
    n = len(PARTS)
    lizard_head(hide, belly, dark, horn, fire, True)
    move(n, .68, (.12, 0, 2.0), (.12, 0, .5))
    finish('zharyk', cub_bones((.12, 0, .5), .68))


{'zivra': zivra, 'kordrak': kordrak, 'ivryk': ivryk, 'zharyk': zharyk}[sys.argv[-1]]()
