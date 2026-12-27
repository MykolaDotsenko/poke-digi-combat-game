"""Builds what lives and stands in the meadows of the adventure: loose parts in one packed GLB.  Needs: pip install bpy

Usage: python tools/build_steppe.py -- all | <names of things>   (then tools/lighten.mjs and tools/pack.mjs)
Everything faces +X, Z is up. Each part keeps its joint at zero, src/render/quest/puppets.ts puts them together.
Colour comes with each point. uv.y = what it is: 0 cloth and skin, 1 wet or polished, 2 metal, 3 light, 4 straw and grass, 5 stone.
uv.x = how loose it hangs, 0..1; on stone, how much of the carving glows.
"""
import random, sys
import beast_kit as kit
from god_kit import *

WANT = sys.argv[sys.argv.index('--') + 1:]; begin(); BONES['x'] = (None, (0, 0, 0), (0, 0, 1)); OUT = []
KIND = {'iris': 3, 'gem': 3, 'white': 3, 'dark': 1, 'teeth': 1, 'mouth': 1, 'iron': 2}
rnd = random.Random(5)
TIGHT = lambda p, n: 0
K = lambda k: lambda p, n: k
noise = lambda p, f: .5 + .5 * math.sin(p.x * f + 1.7 * math.sin(p.z * f * .7)) * math.cos(p.y * f * 1.3 + 2.1 * math.sin(p.x * f * .6))


def pack(name, joint=(0, 0, 0)):
    """Everything taken so far becomes one thing called `name`."""
    P, N, U, C, F = [V(p) for p in kit.P], list(kit.NR), list(kit.UV), list(kit.C), list(kit.F)
    for o, _ in kit.PARTS:
        me = o.data; me.calc_loop_triangles(); m = me.materials[0]; c = np.array(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]); at = len(P); k = KIND.get(m.name.split('_')[0], 0)
        for v in me.vertices: P.append(v.co.copy()); N.append(v.normal.copy()); U.append((0, k)); C.append(c)
        F += [tuple(at + i for i in t.vertices) for t in me.loop_triangles]; bpy.data.objects.remove(o)
    for l in (kit.P, kit.NR, kit.UV, kit.C, kit.W, kit.F, kit.PARTS): l.clear()
    j = V(joint); me = bpy.data.meshes.new(name); me.from_pydata([tuple(p - j) for p in P], [], F); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    uv = me.uv_layers.new(name='UVMap'); col = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    uv.data.foreach_set('uv', np.array(U, float)[li].ravel()); col.data.foreach_set('color', np.c_[np.clip(np.array(C, float), 0, 1), np.ones(len(C))].ravel()); me.color_attributes.active_color = col
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices([tuple(n) for n in N])
    m = bpy.data.materials.get('all')
    if not m: m = mat('all', 'ffffff'); v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; m.node_tree.links.new(v.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    me.materials.append(m); OUT.append(o); print('THING', name, len(P), len(F))


def export(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in OUT: o.select_set(True)
    tmp = os.path.join(HERE, '..', 'node_modules', '.steppe.glb'); bpy.ops.export_scene.gltf(filepath=tmp, export_yup=True, export_animations=False, export_vertex_color='MATERIAL', use_selection=True)
    d = bytearray(open(tmp, 'rb').read()); os.remove(tmp); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); at = 28 + n
    for a in j['accessors']:
        if a['componentType'] != 5126: continue
        v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = at + v.get('byteOffset', 0) + a.get('byteOffset', 0); x = np.frombuffer(d, '<f4', a['count'] * k, o).copy()
        q = np.round(x * 255) / 255 if a['type'] == 'VEC4' else np.round(x * 64) / 64 if a['type'] == 'VEC2' else np.round(x * 4096) / 4096 if abs(np.linalg.norm(x[:3]) - 1) > 1e-3 else np.round(x * 256) / 256
        d[o:o + len(x) * 4] = q.astype('<f4').tobytes()
    dst = os.path.join(HERE, '..', 'src', 'assets', 'arena', name + '.glb.gz'); open(dst, 'wb').write(gzip.compress(bytes(d), 9, mtime=0)); print('BUILT', name, os.path.getsize(dst) // 1024, 'KB')


STRAW, RIPE, DRY, SACK, SOOT, RED, LINEN = map(lin, ('d9b25a', 'f0c866', '8a6a34', 'b59a6e', '2c2430', 'c2282c', 'f3ead8'))
STONE, PALE, MOSS, EARTH, SOIL, GRASS = map(lin, ('8d8a92', 'b9b5b4', '6c7a4a', '5a4634', '3a2c26', '7f8a3c'))
RUST, TIN, WIRE, BARK, WHITE, FROST = map(lin, ('9a5a34', '9fb0c0', '4a505e', '7c5a3e', 'eee9e2', 'dfe9f6'))


def straws(root, way, n, long, spread, wide=.012, droop=.3, tone=None):
    """A bunch of straw that comes out of a hole."""
    root, way = V(root), V(way).normalized(); many = []
    for i in range(n):
        d = (way + V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * spread).normalized(); many.append((root + d * .01, d, long * rnd.uniform(.6, 1.15), wide * rnd.uniform(.7, 1.2), droop * rnd.uniform(.2, 1)))
    take_tufts(many, tone or (lambda v, i: mix(DRY, RIPE, .25 + .6 * v + .2 * ((i * .37) % 1))))


def take_tufts(many, colour, k=4):
    at = len(kit.UV); tufts(many, 'x', colour)
    for i in range(at, len(kit.UV)): kit.UV[i] = (kit.UV[i][0], k)


def stone(o, moss=.5, glow=None):
    def c(p, n):
        q = mix(STONE * .62, PALE, smooth(-.5, .9, n.z * .6 + n.x * .4) * .8 + .2 * noise(p, 7)); q = q * (.86 + .2 * noise(p, 23)); return mix(q, MOSS, moss * smooth(.25, .8, n.z + .5 * noise(p, 4) - .3 * (p.z > 1.4)))
    take(o, 'x', c, 5, mark=glow or (lambda p, n: 0))


def baba():
    """She has stood on her barrow longer than anybody can count: a broad face, plaits, hands folded over a bowl."""
    b = [((0, 0, .30), (.34, .44, .36)), ((0, 0, .72), (.31, .42, .42)), ((-.01, 0, 1.18), (.27, .39, .32)), ((0, 0, 1.38), (.22, .33, .18)), ((.01, 0, 1.78), (.23, .25, .27)), ((-.02, 0, 1.98), (.24, .27, .16)), ((.0, 0, 2.06), (.19, .21, .10))]
    for y in (1, -1):
        b += limb([((0, .36 * y, 1.28), .12), ((.06, .42 * y, 1.00), .105), ((.20, .30 * y, .82), .09), ((.31, .10 * y, .86), .075)])
        b += limb([((-.02, .24 * y, 1.84), .06), ((.06, .30 * y, 1.62), .055), ((.14, .27 * y, 1.40), .05), ((.20, .22 * y, 1.18), .045)])
        b += [((.19, .088 * y, 1.86), (.05, .085, .030)), ((.17, .13 * y, 1.70), (.05, .06, .055)), ((.20, .15 * y, 1.10), (.075, .10, .09))]
    b += limb([((.215, 0, 1.86), .032), ((.255, 0, 1.76), .040)]) + limb([((.215, -.055, 1.655), .020), ((.232, 0, 1.648), .024), ((.215, .055, 1.655), .020)]) + [((.34, 0, .84), (.09, .13, .09)), ((0, 0, .06), (.46, .54, .10))]
    beads = [(V((.10 + .17 * math.cos(a), .27 * math.sin(a), 1.50 - .09 * math.cos(a))), .030) for a in (i / 8 * 2.6 - 1.3 for i in range(9))]
    o = solid(b + beads, .022, 3, .32); eyes = [V((.235, .088 * y, 1.815)) for y in (1, -1)]
    def glow(p, n): return max(max(smooth(.052, .026, V(((p - e).x * .5, (p - e).y, (p - e).z * 1.9)).length) for e in eyes), max(smooth(.040, .022, (p - q).length) for q, _ in beads), smooth(.10, .05, V((p.x - .37, p.y, (p.z - .90) * 2)).length) if n.z > .3 else 0)
    stone(o, .6, glow); pack('baba')


def singer():
    """A tall stone with a mouth, for the wind to sing in."""
    b = limb([((0, 0, .1), (.30, .40, .2)), ((.02, .02, .8), (.27, .36, .3)), ((-.02, 0, 1.5), (.24, .33, .3)), ((.03, -.02, 2.05), (.19, .27, .22)), ((.02, .03, 2.32), (.10, .16, .10))]) + [((0, 0, .02), (.42, .5, .12))]
    for y in (1, -1): b += limb([((.17, .05 * y, 1.98), .035), ((.21, .13 * y, 1.95), .042), ((.17, .20 * y, 1.90), .03)])
    b += limb([((.205, 0, 1.94), .03), ((.25, 0, 1.78), .042)]) + limb([((.235 - .02 * abs(math.sin(a)), .105 * math.sin(a), 1.56 + .115 * math.cos(a)), .030) for a in (i / 12 * math.tau for i in range(13))])
    o = solid(b, .024, 2, .32)
    for v in o.data.vertices:   # the mouth goes in
        d = V((0, v.co.y, v.co.z - 1.56)).length
        if v.co.x > .1: v.co.x -= .16 * smooth(.10, .055, d)
    lines = lambda p: max(0, 1 - abs(((p.z - 1.02 + .06 * math.cos(p.y * 9)) % .15) - .075) / .013) * (p.x > .12) * smooth(.62, .70, p.z) * smooth(1.32, 1.24, p.z)
    def glow(p, n): return max(smooth(.115, .06, V((0, p.y, p.z - 1.56)).length) * (p.x > .02), lines(p), max(smooth(.045, .02, V((0, (p.y - .11 * y), (p.z - 1.88) * 2)).length) for y in (1, -1)) * (p.x > .1))
    stone(o, .7, glow); pack('singer')


def scarecrow():
    """Somebody gave him a coat, a pot for a head and a sickle, and forgot to take him in for the winter."""
    pole = lambda p, n: mix(BARK * .5, BARK, noise(p, 18))
    take(tube([(0, 0, 0), (.015, .01, .5), (-.01, 0, 1.0), (.0, 0, 1.75)], [.034, .044, .040, .032], 9), 'x', pole, 0, mark=TIGHT); take(solid(limb([((-.02, 0, .0), .05), ((0, 0, .06), .03)]), .016, 1), 'x', pole, 0, mark=TIGHT)
    take(solid([((0, 0, 1.05), (.16, .20, .17)), ((.0, 0, 1.27), (.19, .25, .20)), ((-.01, 0, 1.46), (.14, .25, .12))], .02, 4, .7), 'x', lambda p, n: mix(SACK * .6, SACK, smooth(-.5, .8, n.z + n.x * .5)) * (.85 + .2 * noise(p, 30)), 0, mark=TIGHT)
    def coat(u, v):
        a = (u - .5) * 5.2 + math.pi; r = .20 + .15 * v + .02 * math.sin(u * 40) * v; return (math.cos(a) * r * .86, math.sin(a) * (r + .07), 1.50 - .92 * v - .06 * abs(math.sin(u * 19)) * (v > .9) + .02 * math.sin(u * 23) * v)
    COAT = lin('54405e'); patch = lambda u, v: abs(u - .30) < .055 and abs(v - .62) < .10 or abs(u - .72) < .05 and abs(v - .40) < .08
    sheet(12, 34, coat, .014, 'x', lambda u, v, side: (RED * .8 if patch(u, v) else mix(COAT, COAT * 1.7, .5 + .5 * math.sin(u * 55))) * (.6 if side < 0 else 1) * (1.12 - .45 * v), lambda u, v, side: 0, lambda u, v, side: v * .9)
    straws((0, 0, .86), (0, 0, -1), 46, .42, .42); straws((.13, 0, 1.36), (1, 0, .1), 12, .18, .5); take(tube([(.0, .27 * math.sin(i / 16 * math.tau), 1.02 + .02 * math.sin(i)) if 0 else (.24 * math.cos(i / 16 * math.tau), .30 * math.sin(i / 16 * math.tau), 1.02 - .015 * math.cos(i * .9)) for i in range(17)], .018, 6), 'x', lambda p, n: DRY, 4, mark=lambda p, n: 0)
    pack('straw_body')
    # the head: a clay pot under a hat, with a grin somebody has scratched into it
    CLAY = lin('b8643c'); o = solid([((.01, 0, .20), (.20, .20, .19)), ((0, 0, .06), (.11, .11, .08)), ((.02, 0, .33), (.15, .15, .08))], .014, 4, .7)
    eyes = [V((.19, .078 * y, .235)) for y in (1, -1)]
    def pot(p, n):
        c = mix(CLAY * .6, CLAY * 1.15, smooth(-.5, .8, n.z + .5 * n.x)) * (.9 + .15 * noise(p, 26)); hole = max(smooth(.062, .050, V(((p - e).x * .4, (p - e).y, (p - e).z + .35 * abs(p.y) - .02)).length) for e in eyes)
        grin = smooth(.020, .010, abs(p.z - .115 - 1.6 * p.y * p.y)) * (abs(p.y) < .125) * (p.x > .05); crack = smooth(.007, .003, abs(p.y - .04 - .05 * math.sin(p.z * 34))) * (p.z > .28) * (p.x > 0); return mix(c, SOOT * .5, max(hole, grin, crack))
    take(o, 'x', pot, 1, mark=TIGHT)
    for e in eyes: part(ball(e + V((.002, 0, -.004)), (.014, .024, .024), seg=10), mat('iris', 'ff9a2a'), 'x')
    for i in range(7): y = (i - 3) * .034; part(ball((.196 - 1.6 * y * y, y, .118 + 1.6 * y * y), (.010, .010, .016), seg=7), mat('teeth', 'f0dcb0'), 'x')
    hat = lathe((-.02, 0, .33), (-.16, .05, 1), [(-.05, .37), (-.01, .30), (.015, .19), (.10, .165), (.22, .11), (.30, .03), (.31, .004)], 30, .014); take(hat, 'x', lambda p, n: mix(DRY * .7, STRAW, .4 + .6 * noise(p, 44)) * (1 if n.z > 0 else .6), 4, mark=lambda p, n: 0)
    take(tube([(-.02 + .185 * math.cos(a), .185 * math.sin(a), .365 + .03 * math.cos(a)) for a in (i / 24 * math.tau for i in range(25))], .018, 6), 'x', flat(RED), 0, mark=TIGHT); straws((0, 0, .04), (0, 0, -1), 22, .16, .8); take_tufts([(V((-.10, .19, .40)), V((-.5, .3, 1)), .26, .03, .3), (V((-.12, .17, .39)), V((-.8, .2, .8)), .22, .03, .3)], lambda v, i: mix(lin('20304a'), lin('6a88b0'), v), 0)
    pack('straw_head')
    # an arm: along +Y from the shoulder, sleeve, straw, and on one of them the sickle
    take(tube([(0, 0, 0), (0, .45, .02), (.0, .92, .0)], [.028, .026, .02], 7), 'x', pole, 0, mark=TIGHT)
    def sleeve(u, v): a = u * math.tau; r = .085 + .055 * v + .012 * math.sin(u * 25) * v; return (math.cos(a) * r, -.02 + .72 * v, math.sin(a) * r * 1.1 - .10 * v * v * (math.sin(a) < 0))
    sheet(9, 18, sleeve, .012, 'x', lambda u, v, side: mix(COAT, COAT * 1.7, .5 + .5 * math.sin(v * 40)) * (.55 if side < 0 else 1), lambda u, v, side: 0, lambda u, v, side: v * .8); straws((0, .70, -.01), (0, 1, -.1), 30, .34, .34); pack('straw_arm')
    arc = [V((.10 - .30 * math.cos(a), .30 + .34 * math.sin(a) * 1.0, 0)) for a in (i / 14 * 3.7 - .5 for i in range(15))]
    def blade(u, v): i = v * 14; k = min(13, int(i)); c = arc[k].lerp(arc[k + 1], i - k); t = (arc[k + 1] - arc[k]).normalized(); w = .055 * math.sin(math.pi * min(1, .18 + .82 * (1 - v))) + .003; return tuple(c + V((-t.y, t.x, 0)) * (u - .2) * w)
    sheet(28, 3, blade, .012, 'x', lambda u, v, side: mix(WIRE * 1.4, TIN * 1.3, 1 - u), lambda u, v, side: 2, lambda u, v, side: 0, 0); take(tube([(.10, -.16, 0), (.10, 0, 0), (-.13, .10, 0)], [.024, .021, .013], 8), 'x', lambda p, n: BARK, 1, mark=TIGHT); pack('hook')


def magpie():
    """A bird bent out of roofing tin, with a lamp from the dead network where the heart should be."""
    black, sheen = lin('1a1e30'), lin('3c6a9a')
    def plume(p, n):
        belly = p.z < .30 - .25 * p.x and abs(p.y) < .16 and -.18 < p.x < .20; c = WHITE if belly else mix(black, sheen, smooth(-.2, .9, n.z)); return c * (.88 + .16 * noise(p, 40))
    take(solid([((0, 0, .30), (.25, .15, .15)), ((.13, 0, .33), (.17, .14, .14)), ((-.17, 0, .30), (.16, .09, .08)), ((.29, 0, .46), (.115, .105, .105)), ((.21, 0, .40), (.11, .11, .11))], .013, 4, .7), 'x', plume, 1)
    beak = lambda up: tube([(.36, 0, .455 + up), (.46, 0, .450 + up * 1.2), (.56, 0, .425 + up * .4)], [.036, .026, .003], 8)
    for up in (.014, -.014): take(beak(up), 'x', flat(lin('f0a838') if up > 0 else lin('a8641c')), 2)
    for y in (1, -1): part(ball((.325, .083 * y, .487), (.030, .017, .030), seg=12), mat('dark', '10101a'), 'x'); part(ball((.334, .094 * y, .488), (.017, .009, .017), seg=10), mat('iris', '52ffd0'), 'x'); take(tube([(-.02, .06 * y, .18), (.02, .07 * y, .06), (.10, .075 * y, .02)], [.013, .010, .004], 6), 'x', flat(RUST), 2)
    part(ball((.17, 0, .21), (.045, .045, .035), seg=12), mat('gem', '52ffd0'), 'x')
    for i in range(6): a = i / 6 * math.tau; take(ball((.05 + .11 * math.cos(a), .125, .34 + .06 * math.sin(a)), .010, seg=6), 'x', flat(RUST), 2); take(ball((.05 + .11 * math.cos(a), -.125, .34 + .06 * math.sin(a)), .010, seg=6), 'x', flat(RUST), 2)
    pack('mag_body')
    for i in range(9):   # a wing along +Y: long blades at the hand, short ones at the arm
        v = i / 8; q = V((.12 - .10 * v, .06 + .40 * v, 0)); d = V((-1 + .85 * v, .15 + 1.0 * v, 0)); pinion(q, d, (0, 0, 1) if 0 else (d.y, -d.x, 0), .30 + .26 * v, .060, 'x', lambda u, w, side, v=v: mix(black, WHITE if v > .45 and .25 < w < .8 and abs(u - .5) < .32 else sheen, .75 if v > .45 else .5 * w), .012, 7)
    take(solid(limb([((.13, .02, .0), (.06, .06, .035)), ((.12, .26, .01), (.05, .06, .03)), ((.03, .50, 0), (.035, .04, .02))]), .012, 2, .6), 'x', lambda p, n: mix(black, sheen, .4 + .5 * n.z), 1)
    for i in range(len(kit.UV)): kit.UV[i] = (min(1, max(0, kit.P[i].y)), 1)
    pack('mag_wing')
    for i in range(5): a = (i - 2) * .11; pinion((-.02, 0, -.004 * abs(i - 2)), (-1, a, 0), (-a, -1, 0), .56 - .09 * abs(i - 2), .042, 'x', lambda u, w, side: mix(black, lin('2c8a7a'), w), .01, 7)
    for i in range(len(kit.UV)): kit.UV[i] = (min(1, max(0, -kit.P[i].x)), 1)
    pack('mag_tail')


def roller():
    """Steppe thorn and telegraph wire, wound round each other by a hundred winters."""
    rust = lambda p, n: mix(RUST * .5, RUST, noise(p, 20))
    for i in range(46):
        ax = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); u = ax.orthogonal().normalized(); v = ax.cross(u); a0 = rnd.random() * 6.28; n = rnd.randint(7, 13); r = rnd.uniform(.24, .47); wire = i % 5 == 0
        pts = [(u * math.cos(a0 + k * .33) + v * math.sin(a0 + k * .33)) * (r + .05 * math.sin(k * 1.3 + i)) + ax * (.16 * math.sin(k * .5 + i)) for k in range(n)]
        take(tube(pts, [.012 if wire else .016 * (1 - k / n) + .005 for k in range(n)], 5), 'x', rust if wire else (lambda p, n, s=rnd.random(): mix(DRY * .45, STRAW * .85, s * .6 + .4 * smooth(.2, .5, p.length))), 2 if wire else 4, mark=lambda p, n: 0)
    many = []
    for i in range(110): d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); many.append((d * rnd.uniform(.30, .42), (d + V((rnd.uniform(-.7, .7), rnd.uniform(-.7, .7), rnd.uniform(-.7, .7)))), rnd.uniform(.08, .20), .010, 0))
    take_tufts(many, lambda v, i: mix(DRY * .6, FROST if i % 4 == 0 else STRAW, v)); part(ball((0, 0, 0), .10, seg=12), mat('gem', 'ff6a4a'), 'x'); pack('roller')


def mound():
    """The one who ploughs from below: a boulder of a body, turf on its back, and a door of stone it never puts down."""
    def hide(p, n): return mix(mix(SOIL, EARTH, smooth(-.6, .7, n.z + n.x * .4)) * (.8 + .35 * noise(p, 9)), MOSS * .9, smooth(.45, .9, n.z + .25 * noise(p, 6)))
    b = [((-.12, 0, .62), (.68, .62, .56)), ((.20, 0, .52), (.52, .56, .44)), ((-.42, 0, .92), (.42, .44, .34)), ((.42, 0, .66), (.30, .34, .27)), ((.0, 0, .12), (.72, .66, .16))]
    for y in (1, -1): b += [((.52, .16 * y, .82), (.15, .13, .09)), ((-.25, .5 * y, .3), (.34, .22, .28))]
    b += [((rnd.uniform(-.7, .3), rnd.uniform(-.5, .5), rnd.uniform(.5, 1.0)), rnd.uniform(.08, .15)) for _ in range(14)]
    take(solid(b, .032, 3, .3), 'x', hide, 6, mark=TIGHT)
    for y in (1, -1): part(ball((.63, .15 * y, .73), (.045, .062, .050), seg=14), mat('dark', '14101a'), 'x'); part(ball((.655, .15 * y, .735), (.030, .040, .036), seg=12), mat('iris', 'ffb43c'), 'x')
    for i in range(6): y = (i - 2.5) * .085; part(ball((.70 - .9 * y * y, y, .54 - .02 * (i % 2)), (.03, .032, .055), seg=8), mat('teeth', 'e8dcc0'), 'x')
    turf = [(V((rnd.uniform(-.75, .25), rnd.uniform(-.5, .5), 0)), None) for _ in range(330)]; many = []
    for q, _ in turf:
        best = max((p.z for p in kit.P[::7] if abs(p.x - q.x) < .06 and abs(p.y - q.y) < .06), default=0)
        if best > .55: many.append((V((q.x, q.y, best - .02)), V((rnd.uniform(-.7, .1), rnd.uniform(-.4, .4), 1)), rnd.uniform(.16, .34), .013, .3))
    take_tufts(many, lambda v, i: mix(MOSS * .6, mix(GRASS, STRAW, (i * .37) % 1), v)); part(tube([(-.5, .1, 1.1), (-.55, .12, 1.45), (-.50, .1, 1.72)], [.03, .024, .012], 7), mat('iron', '6a4a3a'), 'x'); pack('mound_body')
    o = solid([((0, 0, .62), (.10, .58, .60)), ((.02, .1, .95), (.09, .42, .38)), ((.0, -.12, .25), (.11, .52, .30))], .028, 2, .6)
    ring = lambda p, r, w: smooth(w, w * .4, abs(V((0, p.y, p.z - .66)).length - r))
    stone(o, .35, lambda p, n: (max(ring(p, .30, .026), ring(p, .10, .03), max(0, 1 - abs(math.sin(math.atan2(p.z - .66, p.y) * 4)) / .10) * (.12 < V((0, p.y, p.z - .66)).length < .28)) * (p.x > 0))); pack('mound_shield')
    take(solid(limb([((0, 0, 0), .15), ((.20, .05, -.10), .13), ((.36, .02, -.26), .15)]), .024, 3, .6), 'x', hide, 6, mark=TIGHT)
    for i in range(4): y = (i - 1.5) * .075; take(tube([(.40, .02 + y, -.28), (.52, .02 + y * 1.3, -.33), (.60, .02 + y * 1.4, -.43)], [.034, .026, .004], 7), 'x', lambda p, n: mix(SOIL, PALE, smooth(.40, .6, p.x)), 1)
    pack('mound_paw')


def small():
    """Grain of light, a lark's feather, what is left of a rick, a birch."""
    take(solid([((0, 0, .02), (.050, .042, .085)), ((0, 0, .085), (.022, .02, .04))], .008, 2), 'x', lambda p, n: mix(lin('c87a1c'), lin('ffd86a'), smooth(-.4, .7, n.z + n.x) * (1 - .5 * smooth(.012, .004, abs(p.y)) * (p.x > 0))), 3); pack('grain')
    pinion((0, 0, -.20), (0, .0, 1), (0, 1, 0), .44, .075, 'x', lambda u, v, side: mix(lin('6a4a30'), lin('f6dca0'), smooth(.1, .8, v) * (.55 + .45 * math.sin(v * 30 + abs(u - .5) * 12))), .02, 14); take(tube([(0, 0, -.32), (0, 0, -.18), (.004, 0, .20)], [.008, .008, .002], 6), 'x', flat(WHITE), 3)
    for i in range(len(kit.UV)): kit.UV[i] = (0, 3)
    pack('feather')
    hay = solid([((0, 0, .45), (1.50, 1.20, .85)), ((0, 0, 1.05), (1.62, 1.30, .95)), ((0, 0, 1.70), (1.50, 1.12, .72)), ((.0, 0, 2.18), (1.42, .95, .34))], .075, 9, .5)
    take(hay, 'x', lambda p, n: mix(DRY * .5, STRAW * .95, .12 + .75 * smooth(-.6, .9, n.z + n.x * .2)) * (.7 + .4 * noise(p, 13)), 4, mark=TIGHT); many = []
    for i in range(900):
        a = rnd.random() * math.tau; z = rnd.uniform(.1, 2.5) if i % 4 else 2.44; r = (1 - .06 * abs(z - 1.05) ** 2 * 1.4) * (1 if i % 4 else rnd.random() ** .5); q = V((math.cos(a) * 1.60 * r, math.sin(a) * 1.28 * r, z)); many.append((q * 1.0, V((math.cos(a) * .55 + rnd.uniform(-.3, .3), math.sin(a) * .55 + rnd.uniform(-.3, .3), -1 + rnd.uniform(-.1, .8) + (i % 4 == 0) * 1.1)), rnd.uniform(.26, .52), .021, .35))
    take_tufts(many, lambda v, i: mix(DRY * .8, RIPE, .1 + .75 * v + .25 * ((i * .31) % 1)), 4)
    for i in range(len(kit.UV)): kit.UV[i] = (kit.UV[i][0] * .5, 4)
    take(tube([(.1, 0, 2.2), (.12, .02, 3.1)], [.05, .04], 8), 'x', lambda p, n: BARK, 0, mark=TIGHT); pack('rick')
    def bark(p, n): ring = smooth(.55, .8, noise(V((p.x * .4, p.y * .4, p.z * 1.2)), 17)); return mix(WHITE * .92, SOOT * .8, ring * .8 + .6 * smooth(.5, .1, p.z))
    trunk = [(0, 0, -.2), (.05, 0, .8), (-.03, .04, 1.9), (.10, .02, 3.1), (.06, 0, 4.4), (.18, 0, 5.6)]; take(tube(trunk, [.15, .115, .095, .072, .046, .012], 10), 'x', bark, 5, mark=lambda p, n: 0)
    for i in range(15):
        z = 1.5 + i * .27; a = i * 2.4; r = 1.25 - .15 * (z - 1.5); q = V((.05, 0, z)); d = V((math.cos(a), math.sin(a), 0)); pts = [q, q + d * r * .4 + V((0, 0, .42)), q + d * r * .8 + V((0, 0, .50)), q + d * r * 1.15 + V((0, 0, .12)), q + d * r * 1.25 + V((0, 0, -.45))]; take(tube([tuple(p) for p in pts], [.036, .024, .015, .009, .003], 5), 'x', lambda p, n: mix(SOOT, BARK * .8, .4), 0, mark=TIGHT)
        for k in range(3): s = pts[2 + k // 2].lerp(pts[3 + k // 2], rnd.random()); take(tube([tuple(s), tuple(s + V((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), -.35))), tuple(s + V((rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), -.85)))], [.008, .005, .002], 4), 'x', flat(SOOT * 1.3), 0)
    pack('birch')


def works():
    """What people have left by the way: a roof over hay on four poles, brambles grown into the wires, a cable, a platform of the old network."""
    wood = lambda p, n: mix(BARK * .55, BARK * 1.15, noise(V((p.x * 3, p.y * 3, p.z * .4)), 9))
    # zero is where one stands on it
    o = solid([((x, 0, -.24), (.62, 1.42, .27)) for x in (-1.25, -.75, -.25, .25, .75, 1.25)] + [((x, 0, -.10), (.55, 1.0, .12)) for x in (-1.1, 0, 1.1)], .06, 6, .3); take(o, 'x', lambda p, n: mix(DRY * .5, STRAW, .2 + .6 * smooth(-.4, .9, n.z)) * (.75 + .4 * noise(p, 14)), 4, mark=TIGHT); many = []
    for i in range(560):
        side = i % 4; u = rnd.uniform(-1, 1); top = i % 7 == 0; q = V((u * 1.72, (1 if side < 2 else -1) * 1.38, -.22)) if side != 3 or i % 8 < 4 else V(((1 if i % 16 < 8 else -1) * 1.78, u * 1.3, -.22))
        if top: q = V((u * 1.6, rnd.uniform(-1.1, 1.1), -.015))
        out = V((q.x * .22, q.y * .35, -1)) if not top else V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), .06)); many.append((q + V((0, 0, rnd.uniform(-.05, .12) * (not top))), out + V((rnd.uniform(-.25, .25), rnd.uniform(-.2, .2), 0)), rnd.uniform(.28, .54), .021, .2))
    take_tufts(many, lambda v, i: mix(DRY * .85, RIPE, .1 + .7 * v + .25 * ((i * .31) % 1)), 4)
    for i in range(len(kit.UV)): kit.UV[i] = (kit.UV[i][0] * .45, 4)
    for x in (-1.5, 1.5):
        for y in (-1.15, 1.15): take(tube([(x, y, -3.6), (x * 1.01, y, -1.8), (x, y * .99, -.2)], [.075, .066, .058], 8), 'x', wood, 0, mark=TIGHT)
        take(tube([(x, -1.4, -.46), (x, 1.4, -.46)], .05, 7), 'x', wood, 0, mark=TIGHT)
    for y in (-1.15, 1.15): take(tube([(-1.8, y, -.42), (1.8, y, -.42)], .05, 7), 'x', wood, 0, mark=TIGHT)
    pack('shelter')
    # brambles: a piece one metre and a half high, piled up and turned
    for i in range(9):
        a0 = i * .7; turns = rnd.uniform(.5, 1.1) * (1 if i % 2 else -1); r0 = rnd.uniform(.12, .42); pts = []
        for k in range(15): t = k / 14; a = a0 + turns * t * math.tau; r = r0 + .12 * math.sin(t * 7 + i); pts.append(V((r * math.cos(a) * .8, r * math.sin(a) * 1.5, -.15 + 1.8 * t + .07 * math.sin(t * 17 + i))))
        wire = i % 4 == 3; take(tube(pts, .014 if wire else [.050 - .012 * math.sin(k * 1.9) for k in range(15)], 7), 'x', flat(RUST) if wire else (lambda p, n: mix(lin('2a1c26'), lin('6a4a52'), smooth(-.5, .8, n.z + n.x * .6))), 2 if wire else 0, mark=TIGHT)
        for k in range(1, 14):
            for j in range(1 if wire else 2): d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.5, .9))).normalized(); q = pts[k]; l = .07 if wire else rnd.uniform(.12, .22); take(tube([q, q + d * l * .5, q + d * l + V((0, 0, .03))], [.008 if wire else .026, .004 if wire else .015, .001], 5), 'x', flat(TIN * .7) if wire else (lambda p, n: lin('b89a90')), 2 if wire else 1, mark=TIGHT)
    pack('thorn')
    # a cable torn off a mast, one metre along x, and its naked end
    take(tube([(x / 8 - .5, .05 * math.sin(x * 1.3), .07 + .035 * abs(math.sin(x * .9))) for x in range(9)], .058, 9), 'x', lambda p, n: mix(lin('14161e'), lin('3a4252'), smooth(-.3, .9, n.z)), 1, mark=TIGHT); pack('cable')
    take(tube([(0, 0, .08), (.12, 0, .16), (.22, .03, .30)], [.062, .066, .058], 9), 'x', flat(lin('20242e')), 1, mark=TIGHT)
    for i in range(9): a = i * .7; take(tube([(.22, .03, .29), (.27 + .03 * math.cos(a), .03 + .04 * math.sin(a), .38), (.30 + .10 * math.cos(a), .03 + .12 * math.sin(a), .47 + .05 * math.sin(i))], [.011, .010, .006], 5), 'x', flat(lin('e08a4a')), 2, mark=TIGHT)
    take(ball((.29, .03, .42), .045, seg=10), 'x', flat(lin('8affe8')), 3, mark=TIGHT); pack('plug')
    # a platform that still remembers how to float
    plate = lambda p, n: mix(lin('4c5a66'), lin('a8bcc4'), smooth(-.2, .9, n.z)) * (.8 + .3 * noise(p, 21)) if noise(p, 5) < .72 else mix(RUST * .6, RUST, smooth(-.3, .8, n.z))
    take(solid([((x, 0, -.10), (.34, .80 - .10 * abs(x), .11)) for x in (-1.0, -.7, -.35, 0, .35, .7, 1.0)], .03, 3, .22), 'x', plate, 2, mark=TIGHT)
    rim = [(1.30 * math.cos(a), .80 * math.sin(a), -.09) for a in (i / 40 * math.tau for i in range(41))]; take(tube(rim, .045, 8), 'x', flat(TIN * .8), 2, mark=TIGHT); take(tube([(x * .985, y * .985, -.035) for x, y, _ in rim], .014, 6), 'x', flat(lin('5affe0')), 3, mark=TIGHT)
    for x in (-.72, .72):
        take(lathe((x, 0, -.18), (0, 0, -1), [(0, .16), (.06, .17), (.09, .11), (.14, .20), (.18, .20), (.21, .11), (.26, .17), (.30, .16), (.33, .07), (.40, .05)], 20, .01), 'x', lambda p, n: mix(lin('2a4a4a'), lin('9adcd0'), smooth(-.5, .8, n.x + n.z)), 1, mark=TIGHT); take(ball((x, 0, -.62), (.07, .07, .09), seg=12), 'x', flat(lin('7affea')), 3, mark=TIGHT)
    pack('lift')
    # slabs of turf over the abyss: whole ones, and those that will not hold for long
    for name, w, broken in (('slab', 3.2, 0), ('crumb', 2.0, 1)):
        b = []
        for i in range(int(w * 5)): x = -w / 2 + .22 + (w - .44) * i / (int(w * 5) - 1); k = 1 - (2 * x / w) ** 2; b += [((x, rnd.uniform(-.1, .1), -.22), (.26, .82 + .12 * k, .20)), ((x, rnd.uniform(-.25, .25), -.42 - .30 * k * rnd.random()), (.24, .42 + .2 * k, .28 + .25 * k))]
        o = solid(b, .038, 3, .25)
        for v in o.data.vertices: v.co.z = min(v.co.z, .012 * math.sin(v.co.x * 9) * math.cos(v.co.y * 7))
        crack = lambda p: smooth(.030, .010, min(abs(p.x - x0 - .10 * math.sin(p.y * 7 + x0 * 9)) for x0 in (-.62, -.08, .50))) if broken else 0
        take(o, 'x', lambda p, n, broken=broken: mix(mix(mix(SOIL, EARTH, smooth(-.5, .6, n.z)) if p.z > -.30 else STONE * .7, MOSS * .85, smooth(.4, .9, n.z)), SOOT * .3, crack(p)), 5 if not broken else 6, mark=(lambda p, n: crack(p) * .55) if 0 else TIGHT); many = []
        for i in range(int(w * 60)): x = rnd.uniform(-w / 2 + .1, w / 2 - .1); y = rnd.choice((-1, 1)) * rnd.uniform(.5, .86); many.append((V((x, y, -.02)), V((rnd.uniform(-.4, .4), y * .8, .8)), rnd.uniform(.10, .24), .012, .5))
        for i in range(int(w * 14)): x = rnd.uniform(-w / 2 + .2, w / 2 - .2); many.append((V((x, rnd.uniform(-.5, .5), -.62)), V((rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), -1)), rnd.uniform(.25, .6), .014, .1))
        take_tufts(many, lambda v, i, n=int(w * 60): mix(MOSS * .6, STRAW, v * .8) if i < n else mix(EARTH, BARK, v), 4); pack(name)


def forest():
    import runpy; runpy.run_path(os.path.join(HERE, 'forest_things.py'), {**{k: v for k, v in globals().items() if not k.startswith('__')}})


def bridge():
    import runpy; runpy.run_path(os.path.join(HERE, 'bridge_things.py'), {**{k: v for k, v in globals().items() if not k.startswith('__')}})


def nava():
    import runpy; runpy.run_path(os.path.join(HERE, 'nava_things.py'), {**{k: v for k, v in globals().items() if not k.startswith('__')}})


def vyrii():
    import runpy; runpy.run_path(os.path.join(HERE, 'vyrii_things.py'), {**{k: v for k, v in globals().items() if not k.startswith('__')}})


def lukomore():
    import runpy; runpy.run_path(os.path.join(HERE, 'lukomore_things.py'), {**{k: v for k, v in globals().items() if not k.startswith('__')}})


def lady():
    import runpy; runpy.run_path(os.path.join(HERE, 'steppe_lady.py'), {'pack': pack, 'straws': straws, 'take_tufts': take_tufts})


ALL = {'baba': baba, 'singer': singer, 'scarecrow': scarecrow, 'magpie': magpie, 'roller': roller, 'mound': mound, 'small': small, 'works': works}
if WANT[0] in ALL or WANT[0] == 'all':
    for n in ALL if WANT[0] == 'all' else WANT: ALL[n]()
    export('steppe' if WANT[0] == 'all' else '.try')
if WANT[0] in ('all', 'lady'): OUT.clear(); lady(); export('lady')
if WANT[0] == 'forest': OUT.clear(); forest(); export('forest' if len(WANT) == 1 else '.try')
if WANT[0] == 'bridge': OUT.clear(); bridge(); export('bridge' if len(WANT) == 1 else '.try')
if WANT[0] == 'nava': OUT.clear(); nava(); export('nava' if len(WANT) == 1 else '.try')
if WANT[0] == 'vyrii': OUT.clear(); vyrii(); export('vyrii' if len(WANT) == 1 else '.try')
if WANT[0] == 'lukomore': OUT.clear(); lukomore(); export('lukomore' if len(WANT) == 1 else '.try')
