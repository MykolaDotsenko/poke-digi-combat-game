"""Builds the blind giant from under the bottom in each of his three shapes, as rigged GLBs.  Needs: pip install bpy

Usage: python tools/build_mole.py -- nadrohryz|drotohryz|pershostuk [preview.png]      (what is inside of him: build_moleling.py)
nadrohryz = clay and slate; drotohryz = the same beast wound in wires, with sockets for those that pull him; pershostuk = pale stone, his plates turned to crystal.
Colour comes with each point. uv.y = what the skin is: 0 wet clay, 1 bare skin of nose and paws, 2 slate on the back, 3 teeth and claws, 4 wires, 5 alloy, 6 crystal.
uv.x = how close the point is to the belly where the light sits (0 = right on it, 1 = none reaches it).
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beast_kit import *

ARGS = sys.argv[sys.argv.index('--') + 1:]; NAME = ARGS[0]; WIRED, FIRST = NAME == 'drotohryz', NAME == 'pershostuk'
begin()
CLAY, WET, PALE, SKIN, SLATE, MOSS, IVORY, AMBER, COPPER, DARK = map(lin, ('7d7488', '4a4358', 'b8aca8', 'c08f88', '3d4456', '5d7a78', 'f2dfb4', 'd98a34', 'b8643a', '2a2433'))
STEEL, SOOT, HONEY = map(lin, ('8d93a6', '34303f', 'ffc860'))
if WIRED: CLAY, WET, PALE, MOSS = map(lin, ('665f78', '393548', '9a90a0', '70665c'))
if FIRST: CLAY, WET, PALE, SKIN, COPPER, DARK = map(lin, ('d9cfc0', 'a294a6', 'fff3dc', 'd6a08c', 'd99a3c', '6a5a78'))
SIDES = (('L', 1), ('R', -1))
BONES |= {
    'hips': (None, (-.95, 0, .80), (-.25, 0, .86)), 'chest': ('hips', (-.25, 0, .86), (.50, 0, .84)), 'head': ('chest', (.56, 0, .86), (1.40, 0, .78)), 'jaw': ('head', (.84, 0, .50), (1.46, 0, .36)),
    'nose1': ('head', (1.40, 0, .80), (1.62, 0, .78)), 'belly': ('hips', (-.28, 0, .46), (-.22, 0, .22)), 'crest': ('chest', (.16, 0, 1.40), (-.10, 0, 1.62)), 'tail1': ('hips', (-1.28, 0, .66), (-1.52, 0, .58)),
}
for s, y in SIDES:
    BONES |= {'legF' + s: ('chest', (.42, .52 * y, .66), (.62, .74 * y, .22)), 'pawF' + s: ('legF' + s, (.62, .74 * y, .22), (1.06, .82 * y, .06)),
              'legB' + s: ('hips', (-.92, .50 * y, .56), (-.80, .64 * y, .20)), 'pawB' + s: ('legB' + s, (-.80, .64 * y, .20), (-.44, .70 * y, .05)), 'ear' + s: ('head', (.62, .40 * y, 1.16), (.54, .52 * y, 1.26))}
GIRTH |= {'hips': .66, 'chest': .62, 'head': .46, 'jaw': .15, 'nose1': .14, 'belly': .34, 'crest': .10, 'tail1': .12}
for s in 'LR': GIRTH |= {'legF' + s: .23, 'pawF' + s: .20, 'legB' + s: .24, 'pawB' + s: .17, 'ear' + s: .09}
SKELETON = ['hips', 'chest', 'head', 'belly', 'tail1'] + [b + s for s in 'LR' for b in ('legF', 'pawF', 'legB', 'pawB', 'ear')]

# ---- one heavy body, highest over the shoulders ----
body = limb([((-1.08, 0, .74), (.40, .46, .46)), ((-.70, 0, .80), (.52, .60, .58)), ((-.20, 0, .84), (.52, .66, .60)), ((.26, 0, .90), (.46, .62, .60)), ((.58, 0, .88), (.38, .52, .50)), ((.86, 0, .80), (.34, .44, .39)), ((1.12, 0, .74), (.26, .33, .28)), ((1.34, 0, .74), (.17, .23, .19))])[::2]
trunk = [*body, ((-.26, 0, .50), (.66, .54, .34)), ((.60, 0, .56), (.30, .40, .24))]
body += [((-.26, 0, .50), (.66, .54, .34)), ((-1.34, 0, .60), (.14, .12, .12))]                       # the belly that carries the light, and what is left of a tail
for _, y in SIDES:
    body += [((.30, .42 * y, .92), (.32, .26, .34)), ((-.86, .36 * y, .70), (.40, .30, .42))]          # shoulders and haunches
    body += [((.92, .34 * y, .66), (.26, .17, .21)), ((.90, .27 * y, .99), (.17, .11, .10))]           # cheeks full of jaw muscle, and the smooth brow where eyes should be
    body += limb([((.42, .52 * y, .66), (.26, .22, .28)), ((.58, .69 * y, .36), (.25, .23, .22)), ((.70, .75 * y, .17), (.25, .23, .14))])
    body += limb([((-.92, .50 * y, .54), (.30, .22, .30)), ((-.84, .62 * y, .30), (.26, .21, .22)), ((-.68, .67 * y, .13), (.24, .19, .11))])
    body += [((.58, .46 * y, 1.17), (.045, .085, .10))]                                                # ears are only folds


def clay(p, n):
    x, y, z = p; c = mix(CLAY, WET, smooth(.95, 1.38, z) * .75 + smooth(-.6, -1.3, x) * .3)
    c = mix(c, PALE, smooth(.62, .30, z) * smooth(.62, .2, abs(y)) * smooth(.2, -.4, n.z) * .8)
    c = mix(c, WET, smooth(.40, .10, z) * smooth(.45, .62, abs(y)) * .8)                              # legs in dried mud
    c = mix(c, PALE, smooth(1.02, 1.30, x) * .55)                                                      # muzzle
    d = V((x - .965, abs(y) - .335, (z - .985) * 1.2)).length; c = mix(c, PALE, smooth(.16, .05, d) * .75)   # blind spots, pale and smooth
    c = mix(c, WET, smooth(.035, .012, abs((V((x - .965, 0, (z - .965))).length) - .15)) * smooth(.24, .3, abs(y)) * smooth(-.02, -.09, z - .985) * .7)
    return c


near = lambda p, n: min(1, V(((p[0] + .24) / .98, p[1] / .74, (p[2] - .38) / .56)).length)
whole = solid(body, .024, 9, .55)
if WIRED:
    from mathutils.bvhtree import BVHTree
    def tree(o): bpy.context.view_layer.update(); return BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    skin = tree(whole); core = solid(trunk, .05, 6); inner = tree(core); bpy.data.objects.remove(core)    # on the sides wires pass inside of the legs
take(whole, SKELETON, clay, 0, 5, near, 4)


def wind(turns, x0, x1, start, r, lift=.6, sag=0.0):
    """A wire laid round the body from `x0` to `x1`: it is dropped on the hide from outside and bites into it a little."""
    pts = []; n = int(26 * abs(turns)) + 12
    for i in range(n + 1):
        t = i / n; a = start + turns * math.tau * t; x = x0 + (x1 - x0) * t + sag * math.sin(a * 2); c = V((x, 0, .78)); d = V((.10 * math.sin(a * 3 + start), math.sin(a), math.cos(a))).normalized()
        hit = (skin if d.z > .15 else inner).ray_cast(c + d * 2.4, -d)
        if hit[0] is not None: pts.append(hit[0] + hit[1] * r * lift)
    for _ in range(2): pts = [pts[0]] + [(a + b * 2 + c) / 4 for a, b, c in zip(pts, pts[1:], pts[2:])] + [pts[-1]]
    return pts


if WIRED:
    for i, (turns, x0, x1, start, r) in enumerate(((3.0, -1.10, .58, .4, .044), (-2.4, .46, -1.0, 2.2, .036), (2.0, -.66, .30, 4.0, .054), (1.0, .56, .52, .2, .046), (-1.0, -.92, -1.02, 1.0, .050))):
        path = wind(turns, x0, x1, start, r, .55, .03); run = [0]
        for a, b in zip(path, path[1:]): run.append(run[-1] + (b - a).length)
        o = solid(limb([(tuple(p), r) for p in path]), max(.016, r * .42), 1, .34)
        take(o, SKELETON, lambda p, n, i=i: mix(COPPER * (.55 + .12 * (i % 3)), SOOT, .55 if i % 2 else .1), 4, 5, lambda p, n, path=path, run=run: (run[min(range(len(path)), key=lambda j: (path[j] - V(p)).length_squared)] * 1.0) % 1, 2)
    # a bridle over the blind brow, and three sockets where the net holds him
    for x, r in ((1.02, .036), (.80, .042)):
        path = wind(1, x, x, 0, r, .6); take(solid(limb([(tuple(p), r) for p in path]), .013, 1, .5), 'head', lambda p, n: mix(STEEL, SOOT, .45), 5)
    take(solid(limb([((.78, 0, 1.24), (.05, .10, .03)), ((1.05, 0, 1.13), (.05, .13, .03)), ((1.28, 0, .98), (.05, .09, .03))]), .016, 2, .6), 'head', lambda p, n: mix(STEEL, SOOT, smooth(.0, -.6, n[2])), 5)
    for x, z, b in ((.18, 1.50, 'chest'), (-.36, 1.46, 'hips'), (-.84, 1.27, 'hips')):
        up = V((x * .25, 0, 1)).normalized()
        take(lathe((x, 0, z - .10), up, ((0, .20), (.10, .19), (.13, .15), (.24, .145), (.26, .11), (.20, .09)), 28, .02), b, lambda p, n: mix(STEEL, SOOT, smooth(.5, -.4, n[2])), 5)
        part(ball(tuple(V((x, 0, z)) + up * .10), (.085, .085, .05)), mat('gem', 'ffc04a'), b)
# ---- muzzle: a leather pad that finds its way ----
take(solid([((1.50, 0, .80), (.10, .165, .115)), ((1.555, .062, .795), (.065, .070, .078)), ((1.555, -.062, .795), (.065, .070, .078)), ((1.46, 0, .90), (.12, .12, .05))], .014, 4, .7), 'nose1', lambda p, n: mix(SKIN, SKIN * .62, smooth(.3, -.8, n.z)), 1)
for y in (1, -1): part(ball((1.612, .064 * y, .785), (.016, .026, .034)), mat('dark', '1c1420'), 'nose1')
# the lips close behind the teeth, so that he can dig with his mouth shut
take(solid(limb([((.80, 0, .50), (.24, .30, .15)), ((1.10, 0, .43), (.20, .22, .11)), ((1.32, 0, .42), (.11, .13, .08))]), .018, 6, .6), 'jaw', lambda p, n: mix(clay(p, n), PALE, .5), 0)
part(ball((1.14, 0, .53), (.27, .17, .035)), mat('mouth', '8a3a34'), 'jaw'); part(ball((1.16, 0, .56), (.20, .10, .035)), mat('tongue', 'c9776c'), 'jaw')


def tooth(at, turn, long, wide, deep, bend, bone):
    """A chisel that never stops growing: `bend` > 0 curls it back to the mouth."""
    at = V(at); pts = []
    for i in range(9):
        t = i / 8; a = turn + bend * t; at = at + V((math.cos(a), 0, math.sin(a))) * long / 8; pts.append((tuple(at), (deep * (1 - .45 * t ** 2), wide * (1 - .12 * t), deep * (1 - .45 * t ** 2))))
    z0, z1 = pts[0][0][2], pts[-1][0][2]
    take(solid(limb(pts), .011, 2, .6), bone, lambda p, n: mix(mix(COPPER, IVORY, smooth(0, .45, (p[2] - z0) / (z1 - z0))), IVORY * 1.12, smooth(.75, 1, (p[2] - z0) / (z1 - z0))) if not WIRED else mix(IVORY * .8, STEEL, smooth(.30, .42, (p[2] - z0) / (z1 - z0))), 5 if WIRED else 3)


for y in (1, -1):
    tooth((1.37, .072 * y, .70), -.42, .46, .066, .054, -1.75, 'head')
    tooth((1.22, .056 * y, .47), .20, .30, .050, .042, 1.2, 'jaw')
# ---- spades ----
for s, y in SIDES:
    for bone, x, w, z, k, fan in (('pawF' + s, .82, .77, .13, 1.22, (-.55, -.26, .02, .30, .58)), ('pawB' + s, -.50, .69, .10, .84, (-.40, -.13, .13, .40))):
        c = V((x, w * y, z)); pad = [(c, (.20 * k, .21 * k, .10 * k))]; tips = []
        for a in fan:
            d = V((math.cos(a), math.sin(a) * y, -.10)).normalized(); r = c + d * .15 * k + V((0, math.sin(a) * .10 * y * k, 0)); pad += limb([(r, .070 * k), (r + d * .13 * k, .058 * k)]); tips.append((r + d * .15 * k, d))
        take(solid(pad, .015 if k > .9 else .013, 4, .6), bone, lambda p, n: mix(SKIN * .55, SKIN * .85, smooth(-.2, .8, n[2])), 1)
        for r, d in tips:
            l = .27 * k if k > .9 else .17 * k
            take(solid(limb([(r - d * .03, (.050 * k, .044 * k, .036 * k)), (r + d * l * .5 + V((0, 0, .030 * k)), (.044 * k, .036 * k, .026 * k)), (r + d * l + V((0, 0, -.035 * k)), .010)]), .010, 1, .5), bone, lambda p, n: mix(COPPER, IVORY, .72), 3)
# ---- a sense of touch where the eyes should be: a row of stiff bristles from the nose to the ear ----
for y in (1, -1):
    for i in range(9):
        t = i / 8; x = 1.40 - .62 * t; b = V((x, (.165 + .245 * math.sin(t * 1.35)) * y, .86 + .16 * t)); o = V((-.25, .9 * y, .42)).normalized()
        part(tube([b, b + o * .07 + V((0, 0, .01)), b + o * .135 + V((-.03, 0, -.005))], [.0085, .006, .002], 5), mat('line', 'e9dcc8'), 'head')
    for i, (z, l) in enumerate(((.74, .34), (.70, .30), (.66, .24))):
        b = V((1.40 - .05 * i, .175 * y, z)); part(tube([b, b + V((.05, l * .55 * y, .02 - .03 * i)), b + V((-.02, l * y, -.05 - .03 * i))], [.0075, .005, .0016], 5), mat('line', 'e9dcc8'), 'nose1')
# ---- slate that settled on his back while he slept, split where he moves ----
rnd = np.random.default_rng(5)
for i, (x, w, z, r, up) in enumerate(((.42, 0, 1.44, .25, .11), (.10, .16, 1.47, .24, .13), (.08, -.18, 1.46, .23, .12), (-.26, 0, 1.44, .29, .14), (-.60, .15, 1.36, .25, .12), (-.60, -.17, 1.35, .24, .11), (-.95, 0, 1.18, .26, .10), (.26, .40, 1.32, .17, .08), (.26, -.40, 1.32, .17, .08), (-.24, .42, 1.27, .20, .09), (-.24, -.42, 1.27, .20, .09), (-.82, .40, 1.08, .17, .07), (-.82, -.40, 1.08, .17, .07))):
    if WIRED and not w: continue                                                                        # the sockets sit there
    if FIRST:
        # the plates have become clear, and grown: a ridge of crystals, tallest over the shoulders
        lean = V((-.34 + x * .22, w * 1.1, 1)).normalized(); tall = (.62 if not w else .44) * (1.12 - .30 * abs(x - .05))
        for j, (dx, dw, k, l) in enumerate(((0, 0, 1, 1), (.13, .09, .62, .66), (-.13, -.07, .55, .58), (-.04, .13, .46, .42))):
            q = (lean + V((dx * 1.6, dw * 2.2, 0))).normalized().to_track_quat('Z', 'Y'); c = V((x + dx * .9, w + dw * .9, z - .16)); R = r * .46 * k; H = tall * l + .14; ring = lambda h, m: [c + q @ V((math.cos(s / 6 * math.tau + i + j) * R * m, math.sin(s / 6 * math.tau + i + j) * R * m * .82, h)) for s in range(6)]
            vs = ring(0, .8) + ring(H * .30, 1.05) + ring(H * .74, .86) + [c + q @ V((R * .2, 0, H))]; fs = [(a * 6 + s, a * 6 + (s + 1) % 6, a * 6 + 6 + (s + 1) % 6, a * 6 + 6 + s) for a in range(2) for s in range(6)] + [(12 + s, 12 + (s + 1) % 6, 18) for s in range(6)] + [tuple(reversed(range(6)))]
            me = bpy.data.meshes.new('crystal'); me.from_pydata([tuple(v) for v in vs], [], fs); o = bpy.data.objects.new('crystal', me); bpy.context.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
            b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 1; bpy.ops.object.modifier_apply(modifier='b'); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .5; bpy.ops.object.modifier_apply(modifier='e'); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
            take(o, 'chest' if x > .2 else 'hips', lambda p, m, c=c, H=H: mix(HONEY * .75, PALE, smooth(.25, 1.0, (V(p) - c).length / H)), 6, 5, lambda p, m, c=c, H=H: min(1, (V(p) - c).length / H))
        continue
    n = V((x * .12, w * 1.25, 1)).normalized(); q = n.to_track_quat('Z', 'Y'); k = 6; vs = []
    for ring, (h, m) in enumerate(((-.10, 1.02), (up * .55, 1.0), (up, .74))):
        vs += [V((x, w, z)) + q @ V((math.cos(j / k * math.tau + i) * r * m * (.86 + .28 * rnd.random()), math.sin(j / k * math.tau + i) * r * m * (.86 + .28 * rnd.random()), h + (.03 * rnd.random() if ring else 0))) for j in range(k)]
    fs = [(a * k + j, a * k + (j + 1) % k, (a + 1) * k + (j + 1) % k, (a + 1) * k + j) for a in range(2) for j in range(k)] + [tuple(range(2 * k, 3 * k)), tuple(reversed(range(k)))]
    me = bpy.data.meshes.new('slate'); me.from_pydata([tuple(v) for v in vs], [], fs); o = bpy.data.objects.new('slate', me); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    b = o.modifiers.new('b', 'BEVEL'); b.width = .022; b.segments = 2; bpy.ops.object.modifier_apply(modifier='b'); u = o.modifiers.new('u', 'SUBSURF'); u.levels = 1; u.subdivision_type = 'SIMPLE'; bpy.ops.object.modifier_apply(modifier='u')
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    take(o, ['hips', 'chest'] if x < .3 else ['chest'], lambda p, m, z=z: mix(mix(SLATE, DARK, smooth(.1, -.4, m[2])), MOSS, smooth(.75, 1, m[2]) * .45), 2, 6)
# ---- wires of the old net that took root between the plates; their ends still look for current ----
for i, (x, w, z, l, a, b) in enumerate(((.30, .20, 1.45, .46, .5, .3), (.28, -.22, 1.45, .42, -.6, .3), (-.06, .02, 1.54, .52, .1, .5), (-.42, .20, 1.44, .44, .7, .4), (-.44, -.22, 1.44, .48, -.6, .5), (-.78, .06, 1.34, .40, .2, .5), (.16, .0, 1.53, .38, -.2, .2), (-.74, -.12, 1.34, .36, -.4, .6))):
    if FIRST or (WIRED and i in (2, 5, 6)): continue
    p0 = V((x, w, z - .04)); d = V((-b, a * .7, 1)).normalized(); mid = p0 + d * l * .55; end = p0 + d * l * .8 + V((-.20, a * .22, -.10 + .05 * (i % 3)))
    path = [tuple(p0.lerp(mid, t).lerp(mid.lerp(end, t), t)) for t in (j / 7 for j in range(8))]
    take(solid(limb([(p, .021 - .010 * j / 7) for j, p in enumerate(path)]), .0085, 1, .6), 'crest' if x > -.3 else 'hips', lambda p, n: mix(COPPER, DARK, .35), 4)
    part(ball(end, .030 + .006 * (i % 2)), mat('gem', 'ffc04a'), 'crest' if x > -.3 else 'hips')


def settle(p):
    """He sinks under his own weight: the body comes down on short legs, the head grows."""
    p = V(p); low = smooth(.34, .44, p.z); h = smooth(.45, .95, p.x) * max(low, smooth(.60, .48, abs(p.y))); q = V((.62, 0, .74)); p = p + (p - q) * (.17 * h)
    p.z -= mix(.17 * smooth(.16, .62, p.z), .07, h * smooth(.75, 1.1, p.x)); return p


P[:] = [settle(p) for p in P]
for o, _ in PARTS:
    for v in o.data.vertices: v.co = o.matrix_world.inverted() @ settle(o.matrix_world @ v.co)
for n, (q, a, b) in BONES.items(): BONES[n] = (q, tuple(settle(a)), tuple(settle(b)))
finish(NAME)
if len(ARGS) > 1:
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 6; sc.render.resolution_x, sc.render.resolution_y = 900, 560; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.35, .38, .45, 1)
    bpy.ops.object.light_add(type='SUN', rotation=(.7, .5, -.6)); bpy.context.object.data.energy = 3; bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam; cam.data.lens = 50
    for i, (at, to) in enumerate((((2.6, -5.2, 1.7), (.1, 0, .75)), ((5.2, -1.6, 1.3), (.2, 0, .75)), ((-1.0, -5.6, 2.6), (0, 0, .7)))):
        cam.location = at; cam.rotation_euler = (V(to) - V(at)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = ARGS[1].replace('.png', f'{i}.png'); bpy.ops.render.render(write_still=True)
