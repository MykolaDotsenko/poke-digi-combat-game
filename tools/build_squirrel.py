"""Builds Mys, the black squirrel of the Carpathian pines who carries news along the Oak, as a rigged GLB.  Needs: pip install bpy

Usage: python tools/build_squirrel.py -- mys|mys3|zhyvka
Colour comes with each point. uv.y = what the skin is: 0 fur, 1 nose and bare skin, 2 plate, 3 blade, 4 claw and fang, 5 lock. uv.x = length of the fur (0..1).
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beast_kit import *
from fur_locks import grow

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3'); CUB = NAME == 'zhyvka'
begin()
# coal-black with a breath of plum, a chest like snow, and resin that has hardened into amber
COAL, SOOT, PLUM, SNOW, CREAM, ROSE, AMBER, HONEY, RUST = map(lin, ('1d1a26', '34303f', '56485f', 'f6efe2', 'e2cdb0', 'b9707a', 'e88a1e', 'ffc65a', '8a3c1e'))
DARK, STEEL, GLOW = map(lin, ('1a1420', '4f3c4a', 'ffc25e'))
SIDES = (('L', 1), ('R', -1))
amber = lambda top, tip: lambda p, n: mix(AMBER * .72, HONEY, smooth(top, tip, p.z) * .8 + .2 * max(0, n.x))


def eye(e, y, turn, k, bone):
    """Large and quick, a drop turned up at the outer corner."""
    f = V((math.cos(turn), math.sin(turn) * y, 0)); r = (.24 * -y, 0, turn * y); e = V(e); q = V((-math.sin(turn), math.cos(turn) * y, 0))
    part(ball(e - f * .003 * k, (.026 * k, .057 * k, .050 * k), r), mat('dark', '120f1a'), bone)
    part(ball(e + q * .050 * k + V((0, 0, .030 * k)) - f * .014 * k, (.014 * k, .030 * k, .010 * k), (.7 * -y, 0, turn * y)), mat('dark', '120f1a'), bone)
    part(ball(e + f * .010 * k, (.022 * k, .044 * k, .039 * k), r), mat('iris', '7df0cf'), bone)
    part(ball(e + f * .024 * k, (.011 * k, .019 * k, .024 * k), r), mat('dark', '120f1a'), bone)
    part(ball(e + f * .0275 * k + V((0, .008 * k, .015 * k)), (.006 * k, .010 * k, .011 * k), r, 10), mat('white', 'ffffff'), bone)


def paw(at, fwd, side, out, k, bone, skin, fingers):
    """Long climbing fingers, each with a hooked nail."""
    at, fwd, side, out = V(at), V(fwd).normalized(), V(side).normalized(), V(out).normalized(); tips = []
    palm = limb([(at, .044 * k), (at + fwd * .080 * k, (.050 * k,) * 3)]) + [(at + fwd * .085 * k + side * s * .032 * k, .038 * k) for s in (1, -1)]
    for a, l in fingers:
        d = (fwd * math.cos(a * .6) + side * math.sin(a * .6)).normalized(); b = at + fwd * .10 * k + side * math.sin(a) * .080 * k; m = b + d * l * .5 * k + out * .014 * k; t = b + d * l * k - out * .006 * k; tips.append((t, d))
        palm += limb([(b, .027 * k), (m, .025 * k), (t, .021 * k)])
    take(solid(palm, .0085 * k, 4, .55), bone, skin, 2 if NANO else 0, mark=lambda p, n: .10)
    for t, d in tips: take(solid(limb([(t + d * .004 * k, .015 * k), (t + d * .034 * k - out * .004 * k, .012 * k), (t + d * .074 * k - out * .040 * k, .003)]), .0058, 1, .4), bone, (lambda p, n: GLOW) if NANO else (lambda p, n: AMBER * .85), 4)


def fang(b, y, l, k, bone, back=.05):
    """A sabre of amber: thick at the lip, bent back, with an edge behind."""
    b = V(b); pts = []
    for i in range(9):
        t = i / 8; w = (1 - t ** 1.7) * .92 + .08
        pts.append((b + V((.050 * math.sin(t * 2.5) * l / .235 - back * t * t * 1.5, -.006 * y * t, -l * t)), (.024 * k * w, .0155 * k * w, .020 * k * w)))
    take(solid(limb(pts), .0050, 4, .5), bone, (lambda p, n: mix(GLOW, HONEY, .3)) if NANO else amber(b.z, b.z - l), 4)


def tail(line, long, seed, n, colour, wide=.17):
    """The tail: a bent brush whose locks stand out to both sides and flow to the tip."""
    pts = [V(p) for p, _ in line]
    def along(p):
        best = (9, V((0, 0, 1)), pts[0], 0)
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            t = max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared)); q = a.lerp(b, t); d = (p - q).length
            if d < best[0]: best = (d, (b - a).normalized(), q, (i + t) / (len(pts) - 1))
        return best
    o = solid(limb(line), .0125, 6, .5); bones = ['hips', 'tail1', 'tail2', 'tail3']; tint = lambda p, n: colour(p, n, along(p)[3])
    if not NANO: grow(o, n, lambda p, q: long * smooth(.03, .25, along(p)[3]) * (.80 + .50 * smooth(.25, .7, along(p)[3])), lambda p, q: along(p)[1] * .85 + (p - along(p)[2]).normalized() * .62, tint, bones, near=lambda c, t, sa, p: mix(mix(c * (.62 + .38 * smooth(0, .5, t)), RUST, smooth(.45, .85, t) * .55), HONEY, smooth(.84, 1, t) * .55), seed=seed, lift=.62, wide=wide, gap=.150, bend=-.35, droop=.16, rings=7, flat=.55)
    take(o, bones, plate if NANO else tint, 2 if NANO else 0, 5, lambda p, n: .7, 3)


plate = lambda p, n: mix(DARK, STEEL, .15 + .45 * smooth(-.2, .8, n.x) + .30 * smooth(0, 1, n.z))
ringed = lambda p, n, t: mix(mix(COAL, SOOT, .5 + .5 * math.sin(t * 24)), RUST, smooth(.80, 1, t) * .6)

if not CUB:
    BONES |= {
        'hips': (None, (-.03, 0, .84), (-.02, 0, .97)), 'spine': ('hips', (-.02, 0, .97), (.0, 0, 1.16)), 'chest': ('spine', (.0, 0, 1.16), (.03, 0, 1.42)), 'head': ('chest', (.05, 0, 1.46), (.13, 0, 1.76)),
        'jaw': ('head', (.14, 0, 1.560), (.34, 0, 1.530)), 'eyes': ('head', (.20, 0, 1.70), (.30, 0, 1.70)), 'crest': ('head', (.02, 0, 1.82), (-.02, 0, 2.02)),
        'tail1': ('hips', (-.16, 0, .82), (-.46, 0, .86)), 'tail2': ('tail1', (-.46, 0, .86), (-.70, 0, 1.28)), 'tail3': ('tail2', (-.70, 0, 1.28), (-.76, 0, 1.86)),
        'cloth1': ('chest', (-.09, -.17, 1.24), (-.11, -.22, 1.10)), 'cloth2': ('cloth1', (-.11, -.22, 1.10), (-.12, -.24, .94)),
    }
    for s, y in SIDES:
        BONES |= {'arm' + s: ('chest', (.0, .205 * y, 1.350), (-.01, .340 * y, 1.090)), 'fore' + s: ('arm' + s, (-.01, .340 * y, 1.090), (.07, .425 * y, .820)), 'hand' + s: ('fore' + s, (.07, .425 * y, .820), (.11, .455 * y, .650)),
                  'leg' + s: ('hips', (.0, .135 * y, .80), (.130, .195 * y, .475)), 'shin' + s: ('leg' + s, (.130, .195 * y, .475), (-.070, .200 * y, .170)), 'foot' + s: ('shin' + s, (-.070, .200 * y, .170), (.16, .215 * y, .035))}
    GIRTH |= {'hips': .20, 'spine': .17, 'chest': .20, 'head': .20, 'jaw': .05, 'crest': .06, 'tail1': .08, 'tail2': .13, 'tail3': .15}
    for s in 'LR': GIRTH |= {'arm' + s: .085, 'fore' + s: .068, 'hand' + s: .07, 'leg' + s: .16, 'shin' + s: .075, 'foot' + s: .07}
    ALL = ['hips', 'spine', 'chest', 'head'] + [b + s for s in 'LR' for b in ('arm', 'fore', 'leg', 'shin', 'foot')]
    trunk = [((-.03, 0, .84), (.150, .180, .13)), ((-.015, 0, .97), (.128, .150, .12)), ((.0, 0, 1.10), (.142, .160, .12)), ((.02, 0, 1.24), (.172, .200, .13)), ((.015, 0, 1.35), (.152, .195, .10)), ((.05, 0, 1.47), (.120, .125, .10))]
    body = limb(trunk)[::2]
    HEAD = [((.085, 0, 1.690), (.185, .180, .165)), ((.170, 0, 1.690), (.120, .135, .115)), ((.135, .105, 1.615), (.115, .085, .085)), ((.135, -.105, 1.615), (.115, .085, .085)), ((.235, .062, 1.758), (.050, .062, .026), (.1, .4, .45)), ((.235, -.062, 1.758), (.050, .062, .026), (-.1, .4, -.45))]
    snout = limb([((.215, 0, 1.635), (.098, .098, .078)), ((.300, 0, 1.622), (.066, .070, .056)), ((.345, 0, 1.620), (.036, .048, .042))]) + [((.315, .036 * y, 1.600), (.050, .042, .042)) for y in (1, -1)]
    for s, y in SIDES:
        body += limb([((.0, .205 * y, 1.350), (.102, .094, .105)), ((-.01, .285 * y, 1.215), (.080, .076, .09)), ((-.01, .340 * y, 1.095), (.060, .058, .062)), ((.025, .380 * y, .985), (.070, .064, .080)), ((.07, .425 * y, .835), (.044, .044, .048))])
        body += limb([((-.02, .130 * y, .81), (.180, .135, .160)), ((.055, .172 * y, .645), (.168, .118, .140)), ((.122, .195 * y, .490), (.090, .076, .080)), ((.02, .198 * y, .325), (.070, .056, .080)), ((-.066, .200 * y, .195), (.046, .043, .050)), ((-.050, .201 * y, .085), (.050, .046, .046))])

    def fur(p, n):
        x, y, z = p; ay = abs(y); s = 1 if y > 0 else -1; c = mix(SOOT, COAL, smooth(.12, -.12, x))
        if z > 1.52 and ay < .30:
            c = mix(c, PLUM, smooth(.02, .20, x) * smooth(1.66, 1.78, z) * .35)
            c = mix(c, SNOW, smooth(1.640, 1.595, z - max(0, ay - .07) * .45) * smooth(-.02, .09, x))                       # white cheeks, lips and chin
            c = mix(c, SNOW, smooth(.050, .026, V(((x - .262) * .7, ay - .060, z - 1.772)).length) * .9)                     # a pale spot over each eye
            c = mix(c, RUST, smooth(.060, .020, abs((z - 1.655) - (.18 - x) * .30)) * smooth(.20, .10, x) * smooth(.10, .15, ay) * .75)   # a rust stroke back from the eye
        elif ay > .27 and .78 < z < 1.24: c = mix(c, COAL, .6); c = mix(c, RUST, smooth(.96, .86, z) * smooth(.36, .40, ay) * .8)
        else:
            c = mix(c, SNOW, smooth(.02, .11, x - ay * .55) * smooth(.80, .92, z)); c = mix(c, CREAM, smooth(.02, .11, x - ay * .55) * smooth(1.0, .86, z) * .5)
            c = mix(c, RUST, smooth(.030, .010, abs(ay - .150 - .20 * max(0, x))) * smooth(.98, 1.06, z) * smooth(1.30, 1.22, z) * smooth(-.04, .03, x) * .9)   # the line along the side
            if z < .78: c = mix(c, RUST, smooth(.40, .18, z) * .85)
        return c
    def length(p, n):
        x, y, z = p; ay = abs(y)
        if z > 1.52 and ay < .30: return .06 + .40 * smooth(.14, .0, x)
        return .34 if ay > .26 and z > .78 else .55
    def comb(p, n):
        x, y, z = p; s = 1 if y > 0 else -1; ay = abs(y)
        if z > 1.52 and ay < .30: return V((-1, .65 * s * smooth(.02, .1, ay), -.35 if z < 1.66 else .15))
        if ay > .24 and z > .78: return V((-.55, .15 * s, -.9))
        return V((-.45 if x < .04 else .15, .35 * s * smooth(.0, .12, ay), -1))
    def longs(p, n):
        x, y, z = p; ay = abs(y); back = -n.x
        if z > 1.52 and ay < .30: return .15 * smooth(1.72, 1.64, z) * smooth(.17, .06, x) * smooth(.07, .13, ay)
        if ay > .24 and z > .78: return .11 * smooth(.35, .85, back)
        if z > 1.18: return .17 * smooth(.35, .8, n.x) * smooth(1.44, 1.38, z)
        if z > .46: return .12 * smooth(.45, .85, back)
        return 0
    tipped = lambda c, t, sa, p: mix(c * (.64 + .36 * smooth(0, .45, t)), mix(c, CREAM, .26), smooth(.5, 1, t))
    o = solid(body, .0115, 9, .5); h = solid(HEAD + snout, .0085, 5, .55)
    if not NANO:
        grow(o, 240, longs, comb, fur, ALL, near=tipped, seed=3, lift=.28, wide=.30, gap=.27, bend=.8)
        grow(o, 90, lambda p, n: .22 * smooth(1.36, 1.40, p.z) * smooth(1.56, 1.52, p.z) * (1 if abs(p.y) < .2 else 0), comb, lambda p, n: SNOW if p.x > .03 else COAL, ['chest', 'head'], near=tipped, seed=11, lift=.6, wide=.28, gap=.19)
        grow(h, 60, longs, comb, fur, ['head'], near=tipped, seed=5, lift=.46, wide=.25, gap=.24)
    skin, K = (plate, 2) if NANO else (fur, 0)
    take(o, ALL, skin, K, 6, length, 5); take(h, 'head', skin, K, 9, length)
    # ---- nose, jaw, the two sabres ----
    take(solid([((.372, 0, 1.648), (.024, .034, .024)), ((.382, .013, 1.640), (.015, .016, .016)), ((.382, -.013, 1.640), (.015, .016, .016))], .006, 3, .7), 'head', lambda p, n: DARK if NANO else ROSE, 1, mark=lambda p, n: 0)
    take(solid(limb([((.14, 0, 1.556), (.075, .078, .040)), ((.235, 0, 1.540), (.054, .048, .030)), ((.300, 0, 1.546), (.026, .030, .022))]), .008, 4, .6), 'jaw', plate if NANO else lambda p, n: SNOW * .97, K, mark=lambda p, n: .10)
    part(ball((.235, 0, 1.566), (.078, .036, .011)), mat('mouth', '6a2338'), 'jaw'); part(ball((.250, 0, 1.573), (.050, .022, .008)), mat('tongue', 'd9707e'), 'jaw')
    for y in (1, -1): fang((.322, .050 * y, 1.600), y, .235, 1.0, 'head'); part(ball((.352, .011 * y, 1.578), (.008, .010, .018), seg=10), mat('teeth', 'fff4e0'), 'head')
    if not NANO:
        for y in (1, -1):
            for i, (z, l, up) in enumerate(((1.635, .17, .05), (1.620, .20, -.01), (1.606, .16, -.07))): b = V((.325 - .02 * i, .062 * y, z)); part(tube([b, b + V((.02, l * .5 * y, up * .6)), b + V((-.04, l * y, up))], [.0040, .0028, .0011], 5), mat('line', 'fff0dc'), 'head')
    # ---- ears with long tufts ----
    for s, y in SIDES:
        a, b, c = V((.030, .100 * y, 1.800)), V((.020, .145 * y, 1.905)), V((-.015, .170 * y, 2.010)); balls = []
        for i in range(21):
            t = i / 20; q = a.lerp(b, t * 2) if t < .5 else b.lerp(c, t * 2 - 1); w = .066 * (1 - t ** 2.2) + .004
            for h_ in range(-5, 6): u = h_ / 5; balls.append((q + V((-.042 * (1 - u * u) * (1 - t * .7) + .018, u * w * y, 0)), .0155 * (1 - t * .45)))
        take(solid(balls, .0070, 3, .55), 'crest', plate if NANO else lambda p, n: mix(COAL, ROSE * .62, smooth(.30, .60, n.x) * smooth(1.99, 1.92, p.z)), K, mark=lambda p, n: .10)
        for j, (dx, dy, l) in enumerate(((-.02, .02, .20), (-.07, .05, .16), (.02, .05, .14))):
            tip = c + V((dx, dy * y, l)); take(solid(limb([(c - V((0, 0, .03)), .017), (c.lerp(tip, .5) + V((.012, 0, 0)), .014), (tip, .003)]), .0062, 2, .5), 'crest', (lambda p, n: GLOW) if NANO else (lambda p, n: mix(COAL, RUST, smooth(2.04, 2.16, p.z))), 3 if NANO else 5, mark=lambda p, n: smooth(1.99, 2.2, p.z))
    # ---- the tail ----
    tail([((-.13, 0, .83), .075), ((-.30, 0, .80), .078), ((-.48, 0, .87), .100), ((-.62, 0, 1.06), .110), ((-.70, 0, 1.30), .118), ((-.72, 0, 1.56), .118), ((-.72, 0, 1.78), .100), ((-.84, 0, 1.94), .070), ((-1.00, 0, 1.96), .030)], .34, 21, 620, ringed)
    # ---- paws ----
    for s, y in SIDES:
        paw((.07, .425 * y, .835), (.22, .14 * y, -1), (1, 0, .2), (0, 1 * y, .22), 1.02, 'hand' + s, skin if NANO else lambda p, n: mix(COAL, RUST, .55), [(-.58, .100), (-.18, .128), (.20, .126), (.58, .102)])
        paw((-.060, .200 * y, .060), (1, .14 * y, -.02), (0, 1, 0), (0, 0, 1), 1.34, 'foot' + s, skin if NANO else lambda p, n: mix(COAL, RUST, .55), [(-.55, .100), (-.18, .128), (.18, .128), (.55, .100)])
        eye((.246, .094 * y, 1.700), y, .66, 1.08, 'eyes')
    if not NANO:   # ---- a tube of birch bark with somebody's news in it, on a red strap ----
        strap = [V((.030 + .185 * math.cos(a), .205 * math.sin(a), 1.225 + .115 * math.sin(a))) for a in (i / 32 * math.tau for i in range(33))]
        part(tube(strap, .0115, 7), mat('cloth', 'c8323a'), 'chest')
        d = V((-.10, -.30, 1)).normalized(); m = V((-.155, -.165, 1.18))
        take(solid(limb([(m - d * .12, .044), (m + d * .12, .044)]), .0085, 2, .5), 'chest', lambda p, n: mix(CREAM, SOOT, .55 * (math.sin(p.z * 130 + p.y * 40) > .86)), 1, mark=lambda p, n: 0)
        for k in (-1, 1): part(ball(m + d * .135 * k, (.047, .047, .020), (.29, -.10, 0)), mat('cloth', 'c8323a'), 'chest')
        for w_, r in ((0, .0115), (.030, .009)): part(tube([(-.09, -.17 - w_, 1.24), (-.11, -.215 - w_, 1.10)], r, 7), mat('cloth', 'c8323a'), 'cloth1'); part(tube([(-.11, -.215 - w_, 1.10), (-.125, -.235 - w_, .95)], [r, r * .8], 7), mat('cloth', 'c8323a'), 'cloth2')
    for y in (1, -1): part(ball((.012, .160 * y, 1.425), (.030, .030, .036)), mat('gem', 'ffc65a'), 'chest')
    part(ball((.188, 0, 1.245) if not NANO else (.222, 0, 1.285), (.026, .034, .044)), mat('gem', 'ffc65a'), 'chest')
    if NANO:   # ---- plates like scales of a cone, and a tail of glass blades with amber in them ----
        def scale(at, down, out, l, w, bone, t):
            """One scale of a cone: a leaf with a ridge, its tip lifted off the body."""
            at, down, out = V(at), V(down).normalized(), V(out).normalized(); side = down.cross(out).normalized(); vs, fs = [], []; rows = 7
            for i in range(rows + 1):
                u = i / rows; ww = w * math.sin(math.pi * min(1, .30 + .70 * u)) ** .8 if u < 1 else .001; mid = at + down * l * u + out * (.010 + .055 * u * u * l / .16)
                for v in (-1, -.5, 0, .5, 1): vs.append(tuple(mid + side * ww * v + out * (.020 * (1 - abs(v)) * (1 - u * .6) - .010 * abs(v))))
                for v in (1, 0, -1): vs.append(tuple(mid + side * ww * v * .92 - out * .016 * (1 - u)))
            for i in range(rows):
                for k in range(8): a, b = i * 8 + k, i * 8 + (k + 1) % 8; fs.append((a, b, b + 8, a + 8))
            me = bpy.data.meshes.new('scale'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('scale', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
            take(o, bone, lambda p, n: mix(mix(DARK, STEEL, .55 + .4 * t), GLOW, smooth(.72, 1, (p - at).dot(down) / l) * .8), 3, mark=lambda p, n: min(1, max(0, (p - at).dot(down) / l)))
        for s, y in SIDES:
            for row, (h, r, n, l) in enumerate(((.115, .050, 5, .12), (.060, .092, 7, .14), (-.005, .108, 7, .15), (-.070, .098, 6, .14))):      # shoulders
                for i in range(n):
                    a = (i + .5 * (row % 2)) / n * 2.6 - 1.3; o_ = V((math.sin(a), math.cos(a) * y, 0)); c = V((0, (.208 + .030 * row) * y, 1.345)); scale(c + o_ * r + V((0, 0, h)), (o_.x * .25, .42 * y, -1), o_ + V((0, 0, .45 - .10 * row)), l, .046, 'arm' + s, row / 3)
            for row in range(3):                                                                                                                  # forearms, thighs
                for i in range(3): a = -.9 + .9 * i + .45 * (row % 2); o_ = V((-math.cos(a) * .55, math.cos(a) * y * .85, 0)) + V((math.sin(a) * .8, 0, 0)); o_.normalize(); q = V((-.01, .340 * y, 1.090)).lerp(V((.07, .425 * y, .820)), .16 + .24 * row); scale(q + o_ * .056, (.28, .28 * y, -1), o_, .115, .034, 'fore' + s, row / 2)
            for row in range(4):
                for i in range(4): a = -.75 + .5 * i + .25 * (row % 2); o_ = V((math.sin(a), math.cos(a) * y, 0)); q = V((.0, .135 * y, .83)).lerp(V((.125, .195 * y, .50)), .02 + .23 * row); scale(q + V((o_.x * (.165 - .030 * row), o_.y * (.120 - .014 * row), 0)), (.32, .10 * y, -1), o_ + V((0, 0, .1)), .140 - .012 * row, .044, 'leg' + s, row / 3)
            for i in range(3): scale(V((.150 - .058 * i, .198 * y, .44 - .085 * i)), (-.55, 0, -1), (1, 0, -.35), .115, .038, 'shin' + s, i / 2)
            part(ball((.075, .432 * y, .93), (.020, .016, .036)), mat('gem', 'ffc65a'), 'fore' + s)
        for row, (h, r, n) in enumerate(((1.375, .150, 6), (1.300, .182, 7), (1.215, .178, 6), (1.130, .152, 5), (1.050, .136, 4))):              # breast
            for i in range(n):
                a = ((i + .5) / n - .5) * 2.0; o_ = V((math.cos(a), math.sin(a), 0)); scale(V((.012, 0, h)) + V((o_.x * r, o_.y * r * 1.08, 0)), (.05, 0, -1), o_, .125, (.036, .044, .048, .046, .042)[row], 'chest' if row < 3 else 'spine', row / 4)
        line = [V(p) for p in ((-.48, 0, .87), (-.62, 0, 1.06), (-.70, 0, 1.30), (-.72, 0, 1.56), (-.72, 0, 1.78), (-.84, 0, 1.94))]
        for i in range(15):
            t = i / 14 * (len(line) - 1.001); j = int(t); q = line[j].lerp(line[j + 1], t - j); d = (line[j + 1] - line[j]).normalized(); l = .34 + .30 * math.sin(math.pi * (.15 + .75 * i / 14)); bone = 'tail2' if i < 7 else 'tail3'
            for y in (1, -1, 0):
                if y == 0 and i % 2: continue
                g = (V((-.75, 0, 0)) if y == 0 else V((-.35, .85 * y, 0))) + d * .62; e = q + g.normalized() * l
                take(solid(limb([(q, (.040, .040, .050)), (q.lerp(e, .55), (.034, .034, .048)), (e, .004)]), .0095, 2, .45), bone, lambda p, n, q=q, l=l: mix(STEEL, GLOW, smooth(.35, 1, (p - q).length / l)), 3, mark=lambda p, n, q=q, l=l: min(1, (p - q).length / l))
        part(ball((.262, 0, 1.812), (.022, .040, .018), (0, .5, 0)), mat('gem', 'ffc65a'), 'head')
else:
    # First stage: mostly a tail, with two teeth it is very proud of.
    BONES |= {
        'hips': (None, (-.14, 0, .19), (-.02, 0, .22)), 'chest': ('hips', (-.02, 0, .22), (.09, 0, .27)), 'head': ('chest', (.09, 0, .32), (.13, 0, .56)), 'eyes': ('head', (.24, 0, .50), (.34, 0, .50)), 'jaw': ('head', (.19, 0, .375), (.34, 0, .36)),
        'crest': ('head', (.08, 0, .64), (.04, 0, .78)), 'tail1': ('hips', (-.24, 0, .18), (-.37, 0, .24)), 'tail2': ('tail1', (-.37, 0, .24), (-.45, 0, .45)), 'tail3': ('tail2', (-.45, 0, .45), (-.46, 0, .74))}
    for s, y in SIDES: BONES |= {'legF' + s: ('chest', (.09, .105 * y, .18), (.12, .12 * y, .04)), 'legB' + s: ('hips', (-.13, .13 * y, .16), (-.09, .15 * y, .04)), 'ear' + s: ('head', (.06, .11 * y, .61), (.03, .15 * y, .74))}
    GIRTH |= {'hips': .16, 'chest': .15, 'head': .20, 'tail1': .06, 'tail2': .10, 'tail3': .11}
    for s in 'LR': GIRTH |= {'legF' + s: .055, 'legB' + s: .075, 'ear' + s: .05}
    body = [((-.11, 0, .22), (.165, .150, .150)), ((.03, 0, .245), (.135, .130, .135)), ((.12, 0, .49), (.185, .185, .170)), ((.18, .085, .43), (.10, .085, .080)), ((.18, -.085, .43), (.10, .085, .080))]
    for _, y in SIDES: body += [((.10, .105 * y, .13), (.052, .046, .10)), ((-.12, .125 * y, .13), (.090, .065, .100))]
    body += limb([((.24, 0, .435), (.075, .078, .058)), ((.31, 0, .428), (.042, .046, .036))])
    def fluff(p, n):
        x, y, z = p; ay = abs(y); c = mix(SOOT * 1.15, COAL, smooth(.02, -.2, x))
        c = mix(c, SNOW, smooth(.03, .12, x - ay * .5) * smooth(.36, .30, z) * smooth(.05, .5, n.x + .15)); c = mix(c, SNOW, smooth(.455, .400, z - max(0, ay - .06) * .4) * smooth(.06, .16, x) * smooth(.30, .34, z))
        c = mix(c, SNOW, smooth(.042, .020, V(((x - .27) * .6, ay - .055, z - .595)).length) * .9)
        return mix(c, RUST, smooth(.12, .05, z) * .7)
    ALL = ['hips', 'chest', 'head'] + [b + s for s in 'LR' for b in ('legF', 'legB')]
    o = solid(body, .0100, 6, .6)
    grow(o, 110, lambda p, n: (.085 * smooth(.35, .8, n.x) if .24 < p.z < .34 else .075 * smooth(.09, .14, abs(p.y)) * smooth(.18, .08, p.x) if .40 < p.z < .56 else 0), lambda p, n: V((-.5, .5 if p.y > 0 else -.5, -.7)), fluff, ALL, near=lambda c, t, sa, p: mix(c, mix(c, CREAM, .3), t), seed=4, lift=.4, wide=.32, gap=.26)
    take(o, ALL, fluff, 0, 6, lambda p, n: .10 if p.z > .4 and p.x > .16 else .5, 5)
    take(solid([((.348, 0, .444), (.018, .025, .018))], .0055, 2, .7), 'head', lambda p, n: ROSE, 1, mark=lambda p, n: 0)
    take(solid(limb([((.18, 0, .378), (.055, .058, .028)), ((.26, 0, .368), (.036, .034, .020))]), .0075, 4, .6), 'jaw', lambda p, n: SNOW * .97, 0, mark=lambda p, n: .1)
    part(ball((.245, 0, .385), (.050, .026, .008)), mat('mouth', '6a2338'), 'jaw')
    for s, y in SIDES:
        fang((.298, .032 * y, .410), y, .088, .62, 'head', .015)
        a, c = V((.055, .105 * y, .60)), V((.030, .150 * y, .735)); balls = [(a.lerp(c, i / 12) + V((-.028 * (1 - u * u) + .012, u * .050 * (1 - (i / 12) ** 2.2) * y, 0)), .012 * (1 - .4 * i / 12)) for i in range(13) for u in (-1, -.5, 0, .5, 1)]
        take(solid(balls, .0062, 3, .6), 'ear' + s, lambda p, n: mix(COAL, ROSE * .62, smooth(.3, .6, n.x)), 0, mark=lambda p, n: .1)
        for dy, l in ((.01, .10), (.035, .075)): take(solid(limb([(c, .012), (c + V((-.03, dy * y, l)), .003)]), .0055, 1, .5), 'ear' + s, lambda p, n: mix(COAL, RUST, .5), 5, mark=lambda p, n: smooth(.72, .84, p.z))
        eye((.262, .086 * y, .505), y, .60, 1.04, 'eyes')
        paw((.085, .120 * y, .030), (1, .1 * y, 0), (0, 1, 0), (0, 0, 1), .56, 'legF' + s, lambda p, n: mix(COAL, RUST, .5), [(-.5, .10), (0, .12), (.5, .10)])
        paw((-.13, .150 * y, .032), (1, .15 * y, 0), (0, 1, 0), (0, 0, 1), .72, 'legB' + s, lambda p, n: mix(COAL, RUST, .5), [(-.5, .10), (0, .12), (.5, .10)])
        for z, l, up in ((.445, .11, .03), (.432, .12, -.02)): b = V((.285, .045 * y, z)); part(tube([b, b + V((.01, l * .5 * y, up * .6)), b + V((-.03, l * y, up))], [.0030, .0022, .001], 5), mat('line', 'fff0dc'), 'head')
    tail([((-.20, 0, .19), .050), ((-.31, 0, .19), .058), ((-.40, 0, .28), .080), ((-.45, 0, .43), .100), ((-.46, 0, .60), .102), ((-.48, 0, .74), .074), ((-.56, 0, .82), .030)], .215, 22, 330, ringed)
    part(ball((.120, 0, .285), (.018, .024, .028)), mat('gem', 'ffc65a'), 'chest')
finish(NAME)
