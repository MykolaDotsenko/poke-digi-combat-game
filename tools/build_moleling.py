"""Builds Slipko, what was inside of the giant all the time: small, round, blind, with a pink nose and two teeth.  Needs: pip install bpy

Usage: python tools/build_moleling.py -- slipko [preview.png]
He wears the skeleton of build_mole.py under the same names, so that he can sleep, yawn and listen in the same poses.
uv.y: 7 velvet, 1 bare skin, 3 teeth and claws. uv.x = how close to the belly.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beast_kit import *

ARGS = sys.argv[sys.argv.index('--') + 1:]; NAME = ARGS[0]
begin()
PLUM, DUSK, CREAM, PINK, ROSE, IVORY = map(lin, ('7a6a92', '524668', 'e9d3c4', 'f2a6a0', 'd97f80', 'fff2d2'))
SIDES = (('L', 1), ('R', -1))
BONES |= {
    'hips': (None, (-.30, 0, .24), (-.10, 0, .26)), 'chest': ('hips', (-.10, 0, .26), (.10, 0, .28)), 'head': ('chest', (.10, 0, .30), (.40, 0, .32)), 'jaw': ('head', (.20, 0, .20), (.38, 0, .17)),
    'nose1': ('head', (.44, 0, .33), (.54, 0, .33)), 'belly': ('hips', (-.08, 0, .16), (-.06, 0, .08)), 'crest': ('chest', (.02, 0, .50), (-.02, 0, .58)), 'tail1': ('hips', (-.40, 0, .18), (-.50, 0, .16)),
}
for s, y in SIDES:
    BONES |= {'legF' + s: ('chest', (.10, .18 * y, .20), (.15, .24 * y, .07)), 'pawF' + s: ('legF' + s, (.15, .24 * y, .07), (.29, .27 * y, .02)),
              'legB' + s: ('hips', (-.26, .16 * y, .15), (-.22, .20 * y, .06)), 'pawB' + s: ('legB' + s, (-.22, .20 * y, .06), (-.11, .22 * y, .02)), 'ear' + s: ('head', (.12, .17 * y, .47), (.10, .21 * y, .51))}
GIRTH |= {'hips': .23, 'chest': .22, 'head': .22, 'jaw': .06, 'nose1': .05, 'belly': .13, 'crest': .04, 'tail1': .04}
for s in 'LR': GIRTH |= {'legF' + s: .08, 'pawF' + s: .07, 'legB' + s: .08, 'pawB' + s: .06, 'ear' + s: .04}
SKELETON = ['hips', 'chest', 'head', 'belly', 'tail1'] + [b + s for s in 'LR' for b in ('legF', 'pawF', 'legB', 'pawB', 'ear')]

body = [((-.17, 0, .245), (.25, .235, .225)), ((-.02, 0, .27), (.22, .225, .215)), ((.19, 0, .315), (.225, .225, .205)), ((.34, 0, .30), (.13, .135, .11)), ((.42, 0, .315), (.075, .08, .066))]
body += [((-.09, 0, .15), (.20, .18, .115)), ((-.41, 0, .175), (.05, .045, .045)), ((.03, 0, .485), (.05, .05, .035))]
for _, y in SIDES:
    body += [((.30, .11 * y, .255), (.10, .075, .075)), ((.11, .165 * y, .475), (.03, .05, .055))]
    body += limb([((.10, .17 * y, .20), (.09, .075, .10)), ((.15, .23 * y, .075), (.075, .065, .05))]) + limb([((-.25, .15 * y, .17), (.10, .085, .10)), ((-.21, .20 * y, .055), (.08, .065, .045))])


def fur(p, n):
    x, y, z = p; c = mix(PLUM, DUSK, smooth(.34, .52, z) * .7 + smooth(-.2, -.45, x) * .3)
    c = mix(c, CREAM, smooth(.24, .13, z) * smooth(.21, .10, abs(y)) * smooth(.3, -.4, n.z))
    c = mix(c, CREAM, smooth(.29, .41, x) * .75)
    d = V((x - .315, abs(y) - .115, (z - .405))).length; return mix(c, CREAM, smooth(.07, .03, d) * .8)   # two pale dots where eyes would be


near = lambda p, n: min(1, V(((p[0] + .08) / .36, p[1] / .28, (p[2] - .14) / .22)).length)
from mathutils.bvhtree import BVHTree
whole = solid(body, .0105, 7, .6); bpy.context.view_layer.update(); skin = BVHTree.FromObject(whole, bpy.context.evaluated_depsgraph_get())
take(whole, SKELETON, fur, 7, 5, near, 3)
take(solid([((.485, 0, .335), (.045, .062, .046)), ((.505, .024, .333), (.028, .03, .032)), ((.505, -.024, .333), (.028, .03, .032))], .006, 4, .7), 'nose1', lambda p, n: mix(PINK, ROSE, smooth(.2, -.8, n.z)), 1)
for y in (1, -1): part(ball((.531, .024 * y, .331), (.006, .010, .012)), mat('dark', '4a2430'), 'nose1')
# closed eyes that never opened: two thin smiling folds
for y in (1, -1):
    fold = []
    for a in np.linspace(-1.25, 1.25, 9):
        to = V((.70, .115 * y + .052 * math.sin(a) * y, .405 - .030 * math.cos(a) + .022)); hit = skin.ray_cast(to, V((-1, -.12 * y, 0))); fold.append(hit[0] + hit[1] * .002)
    part(tube(fold, [.002, .0045, .0062, .0070, .0072, .0070, .0062, .0045, .002], 6), mat('dark', '4a2430'), 'head')
take(solid(limb([((.21, 0, .205), (.075, .085, .035)), ((.355, 0, .205), (.055, .058, .026))]), .008, 5, .6), 'jaw', lambda p, n: mix(CREAM, PLUM, .15), 7)
part(ball((.30, 0, .228), (.075, .05, .012)), mat('mouth', '9a4450'), 'jaw'); part(ball((.315, 0, .236), (.05, .03, .012)), mat('tongue', 'e28a90'), 'jaw')
for y in (1, -1): take(solid(limb([((.432, .019 * y, .262), (.013, .0175, .014)), ((.440, .019 * y, .215), (.011, .0165, .012)), ((.434, .019 * y, .192), (.008, .014, .006))]), .0045, 2, .7), 'head', lambda p, n: IVORY, 3)
for s, y in SIDES:
    for bone, x, w, z, k, fan in (('pawF' + s, .20, .25, .045, 1, (-.6, -.28, .02, .32, .62)), ('pawB' + s, -.13, .215, .032, .68, (-.4, -.13, .13, .4))):
        c = V((x, w * y, z)); pad = [(c, (.066 * k, .070 * k, .036 * k))]; tips = []
        for a in fan:
            d = V((math.cos(a), math.sin(a) * y, -.12)).normalized(); r = c + d * .05 * k + V((0, math.sin(a) * .034 * y * k, 0)); pad += limb([(r, .025 * k), (r + d * .045 * k, .021 * k)]); tips.append((r + d * .05 * k, d))
        take(solid(pad, .0062 if k == 1 else .005, 4, .7), bone, lambda p, n: mix(ROSE, PINK, smooth(-.2, .8, n[2])), 1)
        for r, d in tips: take(solid(limb([(r, .0150 * k), (r + d * .034 * k + V((0, 0, .006)), .0125 * k), (r + d * .062 * k, .004)]), .0042, 1, .6), bone, lambda p, n: IVORY, 3)
for y in (1, -1):
    for i, (z, l) in enumerate(((.325, .15), (.305, .14), (.285, .11))):
        b = V((.43 - .02 * i, .062 * y, z)); part(tube([b, b + V((.02, l * .55 * y, .015 - .012 * i)), b + V((-.01, l * y, -.012 - .014 * i))], [.0032, .0022, .0009], 5), mat('line', 'fff0e0'), 'nose1')
# one short end of an old wire is still stuck in his forelock, and it glows when he is glad
path = [(.02, 0, .505), (.0, .012, .585), (-.04, .02, .62), (-.085, .012, .625)]
take(solid(limb([(p, .0085 - .0012 * i) for i, p in enumerate(path)]), .0042, 1, .7), 'crest', lambda p, n: lin('b8643a'), 4); part(ball((-.095, .010, .622), .016), mat('gem', 'ffc04a'), 'crest')


def sit(p):
    """Short legs and a low belly: the young have more body than legs."""
    p = V(p); p.z -= .062 * smooth(.055, .19, p.z); p.y *= 1 + .06 * smooth(.1, .2, p.z); return p


P[:] = [sit(p) for p in P]
for o, _ in PARTS:
    for v in o.data.vertices: v.co = o.matrix_world.inverted() @ sit(o.matrix_world @ v.co)
for n, (q, a, b) in BONES.items(): BONES[n] = (q, tuple(sit(a)), tuple(sit(b)))
finish(NAME)
if len(ARGS) > 1:
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 6; sc.render.resolution_x, sc.render.resolution_y = 900, 560; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.35, .38, .45, 1)
    bpy.ops.object.light_add(type='SUN', rotation=(.7, .5, -.6)); bpy.context.object.data.energy = 3; bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam; cam.data.lens = 50
    for i, (at, to) in enumerate((((.9, -1.5, .7), (.05, 0, .27)), ((1.8, -.4, .5), (.05, 0, .27)))):
        cam.location = at; cam.rotation_euler = (V(to) - V(at)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = ARGS[1].replace('.png', f'{i}.png'); bpy.ops.render.render(write_still=True)
