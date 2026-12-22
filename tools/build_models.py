"""Builds the original fighters as rigged GLB files.  Needs: pip install bpy

Usage: python tools/build_models.py -- zivra|kordrak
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


def eyes(x, y, z, w, h, iris, lid, brow, tilt=.35, yaw=.5):
    for s in (-1, 1):
        part([ball((x, s * y, z), (.05, w, h), (0, 0, s * yaw))], mat('white', 'ffffff'), 'eyes', 0)
        part([ball((x + .032, s * y * .97, z - .01), (.042, w * .66, h * .8), (0, 0, s * yaw))], mat('iris', iris), 'eyes', 0)
        part([ball((x + .055, s * y * .95, z - .012), (.028, w * .3, h * .5), (0, 0, s * yaw))], mat('dark', '191326'), 'eyes', 0)
        part([ball((x + .08, s * y * .95 - .02, z + h * .36), (.016, w * .22, h * .2), seg=12)], mat('white', 'ffffff'), 'eyes', 0)
        # heavy slanted upper lid gives the determined look
        part([ball((x + .012, s * y * 1.02, z + h * .92), (.1, w * 1.35, h * .42), (s * tilt, 0, s * yaw))], lid, 'head', 0)
        part([ball((x + .05, s * y * 1.02, z + h * .62), (.055, w * 1.2, h * .13), (s * tilt, 0, s * yaw))], brow, 'head', 0)


def zivra():
    plum, cream, mint = mat('main', '5b3a8e'), mat('light', 'fff1dc'), mat('accent', '4dffc3')
    coral, dark, ink = mat('cloth', 'ff6b5e'), mat('trim', '33204f'), mat('dark', '191326')
    b = skeleton((0, 0, .98), (.02, 0, 1.36), (.03, 0, 1.66), (.12, 0, 1.96), (.02, .27, 1.55), (.0, .5, 1.24), (.03, .7, .95),
                 (0, .15, .95), (.05, .19, .53), (-.02, .2, .12),
                 dict(hips=.23, spine=.2, chest=.27, head=.14, arm=.11, fore=.1, hand=.11, leg=.17, shin=.12, foot=.11))
    b['tail1'] = ('hips', (-.18, 0, .95), (-.62, 0, .8), 0)
    b['tail2'] = ('tail1', (-.62, 0, .8), (-.95, 0, 1.2), 0)
    b['tail3'] = ('tail2', (-.95, 0, 1.2), (-1.1, 0, 1.75), 0)
    b['crest'] = ('head', (-.05, 0, 2.2), (-.5, 0, 2.45), 0)
    b['cloth1'] = ('chest', (-.12, 0, 1.7), (-.5, 0, 1.72), 0)
    b['cloth2'] = ('cloth1', (-.5, 0, 1.72), (-1.0, 0, 1.62), 0)
    body = [ball((0, 0, 1.0), (.2, .22, .2)), ball((.03, 0, 1.42), (.24, .29, .26))]
    body += limb([((0, 0, 1.0), .19), ((.02, 0, 1.4), .2)]) + limb([((.03, 0, 1.55), .13), ((.08, 0, 1.8), .14)])
    for s in (1, -1):
        body += limb([((.02, s * .25, 1.55), .125), ((0, s * .5, 1.24), .085), ((.03, s * .68, .98), .1)])
        body += limb([((0, s * .14, .97), .19), ((.05, s * .19, .53), .115), ((-.03, s * .2, .16), .085)])
        body += limb([((-.03, s * .2, .1), .1), ((.2, s * .21, .08), .085)])
    part(body, plum, None, .032, 6, .6)
    part([ball((.12, 0, 1.38), (.19, .21, .24)), ball((.09, 0, 1.08), (.15, .15, .2))], cream, None, .032, 4, .6)
    for s, k in ((1, 'L'), (-1, 'R')):
        p = V((.035, s * .73, .9))
        part([ball(p, (.16, .14, .17))], cream, 'hand' + k, .03, 3, .6)
        part([ball(V((.02, s * .635, 1.04)), (.135, .125, .055), (s * .9, 0, 0))], mint, 'fore' + k, 0)
        part([ball((.14, s * .21, .085), (.21, .13, .09))], cream, 'foot' + k, .03, 3, .6)
        part([ball((-.02, s * .2, .25), (.125, .125, .05))], mint, 'shin' + k, 0)
    # head: wedge face, long tufted ears swept back
    head = [ball((.12, 0, 2.02), (.34, .36, .31)), ball((.38, 0, 1.92), (.17, .17, .12))]
    for s in (1, -1):
        head += limb([((.02, s * .22, 2.2), .15), ((-.14, s * .36, 2.5), .1), ((-.34, s * .44, 2.78), .03)])
    part(head, plum, 'head', .03, 5, .6)
    for s in (1, -1):
        part([ball((.2, s * .27, 1.86), (.17, .13, .12), (0, .2, s * .5))], cream, 'head', .025, 3, .6)
        spike([((.16, s * .36, 1.85), .06), ((-.02, s * .52, 1.72), .012)], cream, 'head')
        part([ball((-.02, s * .29, 2.38), (.05, .075, .17), (s * .4, -.6, 0))], coral, 'head', 0)
        spike([((-.27, s * .42, 2.7), .045), ((-.48, s * .52, 2.98), .008)], mint, 'head', .016)
        part([ball((.4, s * .2, 1.9), (.02, .035, .012), (0, 0, s * .4), 12)], dark, 'head', 0)
    part([ball((.42, 0, 1.885), (.15, .15, .085))], cream, 'head', .025, 3, .6)
    part([ball((.565, 0, 1.935), (.03, .05, .03), seg=12)], ink, 'head', 0)
    part([ball((.42, 0, 1.845), (.115, .1, .06))], mat('mouth', '8f2440'), 'jaw', 0)
    part([ball((.42, 0, 1.805), (.12, .11, .04))], cream, 'jaw', 0)
    eyes(.375, .185, 2.08, .085, .12, '2fd9a0', plum, dark)
    # lightning crest and jagged tail
    for i, y in enumerate((-.16, 0, .16)):
        h = .16 if i == 1 else 0
        spike([((.1 + h * .4, y, 2.27), .1), ((-.18, y * 1.5, 2.46 + h), .1), ((-.3, y * 1.7, 2.4 + h), .07),
               ((-.68 - h, y * 2.6, 2.62 + h), .01)], mint, 'crest')
    spike([((-.15, 0, .95), .09), ((-.62, 0, .8), .1)], plum, 'tail1')
    spike([((-.58, 0, .8), .11), ((-.72, 0, 1.12), .13), ((-.95, 0, 1.14), .1)], plum, 'tail2')
    spike([((-.92, 0, 1.12), .12), ((-1.0, 0, 1.45), .15), ((-1.24, 0, 1.5), .1), ((-1.3, 0, 1.95), .01)], mint, 'tail3')
    # scarf
    part([ball((.05 + .2 * math.cos(a), .24 * math.sin(a), 1.68 + .03 * math.cos(a)), .085, seg=12)
          for a in [i * math.pi / 9 for i in range(18)]], coral, 'chest', .025, 3, .6)
    for y in (.07, -.07):
        part([ball((-.14 - i * .06, y * (1 + i * .12), 1.7), (.07, .028, .06 + i * .004), seg=12) for i in range(7)], coral, 'cloth1', .022, 2, .6)
        part([ball((-.5 - i * .06, y * (1.8 + i * .1), 1.7 - i * .008), (.07, .028, .085 + i * .003), seg=12) for i in range(8)], coral, 'cloth2', .022, 2, .6)
    finish('zivra', b)


def kordrak():
    teal, sand, bronze = mat('main', '1f8f8c'), mat('light', 'ffe0a3'), mat('trim', 'b8692e')
    fire, stone, ink = mat('accent', 'ff8a1f'), mat('cloth', '3b3550'), mat('dark', '191326')
    b = skeleton((0, 0, 1.02), (.04, 0, 1.5), (.14, 0, 1.92), (.34, 0, 2.2), (.04, .46, 1.75), (.0, .8, 1.38), (.05, 1.05, 1.02),
                 (0, .25, .98), (.06, .32, .54), (-.03, .33, .15),
                 dict(hips=.36, spine=.36, chest=.42, head=.2, arm=.18, fore=.16, hand=.18, leg=.26, shin=.18, foot=.16))
    b['tail1'] = ('hips', (-.3, 0, .95), (-.8, 0, .62), .24)
    b['tail2'] = ('tail1', (-.8, 0, .62), (-1.3, 0, .5), .16)
    b['tail3'] = ('tail2', (-1.3, 0, .5), (-1.75, 0, .72), .1)
    b['crest'] = ('head', (0, 0, 2.4), (-.4, 0, 2.6), 0)
    body = [ball((0, 0, 1.1), (.36, .38, .36)), ball((.05, 0, 1.6), (.4, .46, .38))]
    body += limb([((.1, 0, 1.75), .28), ((.26, 0, 2.1), .22)])
    body += limb([((-.2, 0, 1.0), .28), ((-.8, 0, .62), .19), ((-1.3, 0, .5), .11), ((-1.75, 0, .72), .035)])
    for s in (1, -1):
        body += limb([((.04, s * .44, 1.74), .2), ((0, s * .8, 1.38), .14), ((.05, s * 1.02, 1.06), .17)])
        body += limb([((0, s * .24, .98), .28), ((.06, s * .32, .54), .18), ((-.03, s * .33, .2), .14)])
        body += limb([((-.03, s * .33, .13), .15), ((.25, s * .35, .12), .13)])
    part(body, teal, None, .04, 7, .6)
    part([ball((.17, 0, 1.58), (.32, .34, .33)), ball((.14, 0, 1.14), (.27, .27, .32))], sand, None, .035, 5, .6)
    for s, k in ((1, 'L'), (-1, 'R')):
        part([ball((.055, s * 1.07, .98), (.24, .21, .23))], stone, 'hand' + k, .035, 3, .6)
        for i in (-1, 0, 1):
            spike([((.2, s * 1.07 + i * .1, .94), .06), ((.38, s * 1.09 + i * .11, .84), .008)], sand, 'hand' + k, .02)
        part([ball((.03, s * .94, 1.18), (.2, .19, .09), (s * .85, 0, 0))], bronze, 'fore' + k, .03, 2, .6)
        part([ball((.02, s * .52, 1.88), (.3, .24, .2), (-s * .35, 0, 0))], bronze, 'arm' + k, .035, 3, .6)
        spike([((0, s * .6, 1.98), .1), ((-.1, s * .84, 2.24), .01)], sand, 'arm' + k)
        for i in (-1, 0, 1):
            spike([((.3, s * .35 + i * .09, .08), .055), ((.46, s * .36 + i * .1, .04), .01)], sand, 'foot' + k, .02)
        part([ball((.14, s * .325, .56), (.12, .14, .16))], bronze, 'shin' + k, .03, 2, .6)
    # head: broad blunt snout, side horns curling forward
    head = [ball((.3, 0, 2.28), (.33, .33, .28)), ball((.62, 0, 2.2), (.27, .24, .14)), ball((.82, 0, 2.23), (.1, .17, .09))]
    part(head, teal, 'head', .032, 5, .6)
    part([ball((.58, 0, 2.05), (.27, .19, .065)), ball((.32, 0, 2.06), (.2, .22, .1))], sand, 'jaw', .028, 4, .6)
    part([ball((.58, 0, 2.105), (.22, .165, .05))], mat('mouth', '7a1f2e'), 'jaw', 0)
    for s in (1, -1):
        for x in (.62, .76):
            spike([((x, s * .16, 2.12), .032), ((x + .01, s * .165, 2.03), .006)], mat('white', 'ffffff'), 'head', .012)
        spike([((.22, s * .28, 2.42), .1), ((.02, s * .52, 2.5), .09), ((.1, s * .68, 2.72), .06), ((.32, s * .7, 2.88), .01)], bronze, 'head')
        part([ball((.88, s * .07, 2.28), (.02, .022, .018), seg=12)], ink, 'head', 0)
    eyes(.505, .2, 2.38, .075, .085, 'ffb81f', teal, stone, .45, .75)
    for i, (x, h) in enumerate(((.3, .34), (.1, .44), (-.08, .36))):  # flame crest
        spike([((x, 0, 2.48 - i * .08), .11), ((x - .16, 0, 2.62 + h * .5 - i * .1), .09), ((x - .36, 0, 2.6 + h - i * .12), .01)], fire, 'crest')
    for z, x in ((1.8, -.24), (1.5, -.34), (1.18, -.34)):
        spike([((x + .06, 0, z), .12), ((x - .3, 0, z + .2), .01)], bronze, 'chest' if z > 1.6 else 'spine' if z > 1.3 else 'hips')
    spike([((-1.6, 0, .62), .12), ((-1.85, 0, .85), .13), ((-1.8, 0, 1.2), .012)], fire, 'tail3')
    finish('kordrak', b)


{'zivra': zivra, 'kordrak': kordrak}[sys.argv[-1]]()
