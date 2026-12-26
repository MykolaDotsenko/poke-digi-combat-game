"""What stands and lives beside the river of fire and on the red-hot bridge. Run through tools/build_steppe.py -- bridge [names of things].
Faces +X, Z is up, every part has its joint at zero; the kinds of surface are those of build_steppe.py."""
import math, random
rnd = random.Random(29)
COAL, COALL, EMBER, FLAME, GOLD, BERRY, BERRYD, IRON, IRONL, RUSTD, PITCH, PITCHL, BONE, WOOD, WOODL, SMOKE, SMOKEL = map(lin, ('1c161c', '5a4a50', 'ff5a1e', 'ffb040', 'ffd98a', 'e02a30', '7a0f1c', '2c2c38', '8c94a8', '6a3424', '1a1420', '5c4a6a', 'eadcc0', '4a2420', 'a05a3c', '3a3440', '9a8c96'))


def soft(k, kind=None):
    for i in range(len(kit.UV)): kit.UV[i] = (kit.UV[i][0] * k, kind if kind is not None else kit.UV[i][1])


def seams(f=6.0, w=.10):
    """How strongly the fire shines through the cracks at one place."""
    def g(p, n):
        a = math.sin(p.x * f + 1.9 * math.sin(p.z * f * .8 + 1)) + math.sin(p.y * f * 1.1 + 2.1 * math.sin(p.x * f * .7 + 2)) + math.sin(p.z * f * 1.2 + 1.7 * math.sin(p.y * f * .9))
        return smooth(w * 2.2, w * .4, abs(a))
    return g


char = lambda p, n: mix(COAL, COALL, smooth(-.4, .9, n.z + .3 * n.x) * (.6 + .5 * noise(p, 11)))
iron = lambda p, n: mix(mix(IRON, IRONL, smooth(-.5, .95, n.z + .4 * n.x)), RUSTD, .7 * smooth(.62, .85, noise(p, 7))) * (.85 + .2 * noise(p, 31))
timber = lambda p, n: mix(WOOD, WOODL, smooth(-.4, .9, n.z + .2 * n.x) * (.55 + .5 * abs(math.sin(p.y * 31 + 3 * math.sin(p.x * 2.3)))))


def lick(at, long, wide, way=(0, 0, 1), n=5, spread=.45):
    """A tongue of fire made of blades."""
    q = V(at); many = []
    for i in range(n): a = i / n * math.tau; many.append((q + V((math.cos(a) * wide * .4, math.sin(a) * wide * .4, 0)), V(way) + V((math.cos(a) * spread, math.sin(a) * spread, 0)), long * rnd.uniform(.7, 1.15), wide * .55, -.1))
    at_ = len(kit.UV); tufts(many, 'x', lambda v, i: mix(GOLD, mix(FLAME, EMBER, v), smooth(0, .8, v)))
    for i in range(at_, len(kit.UV)): kit.UV[i] = (min(.9, max(0, (kit.P[i] - q).length / long * .5)), 3)


def column(x, y, top, deep, r, lean=(0, 0)):
    """One prism of basalt, six sides and a worn edge."""
    vs, fs, prof = [], [], [(-deep, .9), (-deep * .66, 1.02), (-deep * .33, .97), (-.05, 1), (0, .86), (0, .02)]; a0 = rnd.random()
    for h, k in prof: vs += [(x + lean[0] * (h + deep) + r * k * math.cos(a0 + i / 6 * math.tau), y + lean[1] * (h + deep) + r * k * math.sin(a0 + i / 6 * math.tau), top + h) for i in range(6)]
    for j in range(len(prof) - 1): fs += [(j * 6 + i, j * 6 + (i + 1) % 6, j * 6 + 6 + (i + 1) % 6, j * 6 + 6 + i) for i in range(6)]
    me = bpy.data.meshes.new('column'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('column', me); bpy.context.collection.objects.link(o); m = o.modifiers.new('b', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = 1; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b'); return o


def berries(at, n, r, spread, dry=0):
    for i in range(n):
        a = i * 2.4; k = math.sqrt((i + .5) / n); c = V(at) + V((spread * k * math.cos(a), spread * k * math.sin(a), -spread * .45 * k * rnd.uniform(.4, 1.3))); take(ball(c, r * rnd.uniform(.85, 1.15), seg=9), 'x', lambda p, n_: mix(BERRYD, BERRY, smooth(-.4, .8, n_.z)), 1, mark=TIGHT); part(ball(c + V((r * .45, 0, r * .6)), r * .20, seg=5), mat('white', 'fff2e0'), 'x')


def cinder():
    """A coal with legs. It has large eyes, because everything it sees is colder than itself."""
    b = [((0, 0, .02), (.30, .29, .28)), ((.06, 0, .10), (.26, .26, .22)), ((-.12, 0, .06), (.23, .24, .24))] + [((.23 * math.cos(i * 2.4), .23 * math.sin(i * 2.4), .15 * math.cos(i * 1.7)), .10) for i in range(9)]
    take(solid(b, .020, 2, .35), 'x', char, 5, mark=seams(9, .11))
    for s in (1, -1): part(ball((.255, .115 * s, .10), (.050, .088, .098), seg=16), mat('white', 'ffe9b0'), 'x'); part(ball((.292, .108 * s, .095), (.026, .046, .056), seg=14), mat('dark', '1a0c0c'), 'x'); part(ball((.314, .125 * s, .118), (.010, .015, .018), seg=8), mat('white', 'ffffff'), 'x')
    take(tube([(.285, -.05, -.055), (.305, 0, -.072), (.285, .05, -.055)], [.007, .012, .007], 7), 'x', flat(lin('3a0c08')), 0, mark=TIGHT)
    lick((-.03, 0, .26), .34, .13, (-.25, 0, 1), 7, .35); lick((-.05, .15, .20), .17, .06, (-.3, .4, 1), 4); lick((-.05, -.15, .20), .17, .06, (-.3, -.4, 1), 4); pack('cinder_body')
    take(solid(limb([((0, 0, 0), .060), ((.01, 0, -.10), .050)]) + [((.05, 0, -.15), (.10, .075, .045))], .014, 2, .5), 'x', char, 5, mark=TIGHT); pack('cinder_foot')


def kite():
    """A spark that calls itself a dragon: a head no larger than a cat's, and a long tail of fire behind it."""
    hide = lambda p, n: mix(mix(lin('a01c20'), lin('ff7a2c'), smooth(-.5, .8, n.z)), lin('ffd890'), smooth(-.25, -.8, n.z))
    take(solid([((0, 0, .02), (.21, .185, .17)), ((.17, 0, -.03), (.16, .125, .095)), ((.28, 0, -.045), (.075, .095, .065)), ((.09, .10, .08), (.09, .07, .07)), ((.09, -.10, .08), (.09, .07, .07))], .014, 3, .5), 'x', hide, 1)
    for s in (1, -1):
        part(ball((.135, .118 * s, .085), (.055, .040, .062), seg=16), mat('white', 'fff0b8'), 'x'); part(ball((.158, .138 * s, .085), (.030, .024, .042), seg=12), mat('dark', '1a0c0c'), 'x'); part(ball((.345, .040 * s, -.020), (.012, .014, .012), seg=8), mat('dark', '1a0c0c'), 'x')
        take(tube([(-.02, .10 * s, .14), (-.14, .16 * s, .27), (-.30, .17 * s, .31)], [.036, .026, .004], 9), 'x', lambda p, n: mix(lin('5a1a14'), GOLD, smooth(-.02, -.28, p.x)), 1); take(tube([(.29, .08 * s, -.06), (.36, .20 * s, -.09), (.27, .32 * s, -.02), (.16, .36 * s, .03)], [.012, .010, .007, .002], 6), 'x', flat(GOLD), 3)
        for i in range(4): pinion((-.06, .13 * s, .02 - .04 * i), (-1, .75 * s, .35 - .3 * i), (0, 0, 1), .26 - .03 * i, .05, 'x', lambda u, v, side: mix(lin('c22c1c'), GOLD, v), .015, 7)
    soft(.12); lick((-.08, 0, .15), .26, .07, (-1, 0, .7), 5, .3); pack('kite_head')
    # one link of the body and the last tongue of it
    take(solid([((0, 0, 0), (.17, .13, .13)), ((-.07, 0, 0), (.13, .115, .115))], .016, 3, .5), 'x', hide, 1); pinion((.02, 0, .10), (-.9, 0, .8), (1, 0, .9), .24, .07, 'x', lambda u, v, side: mix(lin('c22c1c'), GOLD, v), .01, 7); soft(.2); pack('kite_link')
    for i in range(7): a = (i - 3) * .30; pinion((0, 0, 0), (-1, .5 * math.sin(a), a), (0, 0, 1), .62 - .07 * abs(i - 3), .085, 'x', lambda u, v, side: mix(EMBER, GOLD, v), .02, 9)
    for i in range(len(kit.UV)): kit.UV[i] = (min(1, max(0, -kit.P[i].x)), 3)
    pack('kite_tail')
    for i in range(6):   # a wing along +Y, of thin fire
        v = i / 5; pinion((.05 - .12 * v, .04 + .26 * v, 0), (-1 + .9 * v, .35 + .9 * v, 0), (.9 * v + .3, 1 - .9 * v, 0), .34 + .12 * v, .085, 'x', lambda u, w, side: mix(lin('e8441c'), GOLD, w), .012, 7)
    for i in range(len(kit.UV)): kit.UV[i] = (min(1, max(0, kit.P[i].y)), 0)
    take(tube([(.06, 0, 0), (.03, .22, .02), (-.06, .40, 0)], [.030, .022, .008], 7), 'x', flat(lin('8a1c1c')), 1, mark=TIGHT); pack('kite_wing')


def warden():
    """A suit of iron that has gone on taking the toll since there was nobody left inside: only a little smoke and a sense of order."""
    plate = lambda p, n: mix(iron(p, n), GOLD * .8, smooth(.018, .008, abs(p.z - 1.02)) + smooth(.016, .008, abs(p.z - 1.52)) * (p.x > -.1))
    take(solid([((0, 0, 1.40), (.30, .40, .27)), ((.05, 0, 1.22), (.27, .33, .25)), ((0, 0, .98), (.22, .28, .16)), ((0, 0, 1.62), (.20, .26, .10))], .022, 3, .45), 'x', plate, 2)
    for s in (1, -1):
        for k in range(3): take(ball((-.01, (.42 + .055 * k) * s, 1.60 - .085 * k), (.19 - .02 * k, .15, .075), (-.45 * s, 0, 0), 18), 'x', lambda p, n: iron(p, n) * 1.1, 2)
        part(ball((.03, .50 * s, 1.70), (.035, .035, .035), seg=9), mat('gem', 'ff8a3a'), 'x')
    take(ball((.30, 0, 1.36), (.045, .085, .085), seg=16), 'x', lambda p, n: mix(EMBER, GOLD, smooth(0, .9, n.x)), 3); take(tube([(.30 , .115 * math.cos(a), 1.36 + .115 * math.sin(a)) for a in (i / 20 * math.tau for i in range(21))], .018, 7), 'x', flat(lin('d8a04a')), 2)
    def skirt(u, v): a = (u - .5) * math.tau; r = .24 + .13 * v + .018 * math.sin(u * 60) * v; return (math.cos(a) * r, math.sin(a) * (r + .06), 1.00 - .50 * v - .05 * abs(math.sin(u * 22)) * (v > .9))
    sheet(10, 42, skirt, .014, 'x', lambda u, v, side: mix(lin('4a1420'), lin('b0303a'), .35 + .5 * abs(math.sin(u * 66))) * (.55 if side < 0 else 1) if v < .86 else mix(GOLD * .7, lin('8a2a2a'), abs(math.sin(u * 88)) > .6), lambda u, v, side: 0, lambda u, v, side: v * .7); pack('warden_body')
    # the helmet: a bell with a slit, and two eyes that burn behind it
    helm = lathe((0, 0, -.06), (0, 0, 1), [(-.02, .225), (.03, .215), (.20, .205), (.31, .165), (.39, .09), (.46, .030), (.56, .018), (.58, .004)], 36, .016); slit = lambda p: smooth(.030, .020, abs(p.z - .115)) * (p.x > .07) * (abs(p.y) < .155)
    take(helm, 'x', lambda p, n: mix(mix(iron(p, n), GOLD * .8, smooth(.022, .010, abs(p.z - .185)) + smooth(.022, .012, abs(p.y)) * (p.x > 0) * (p.z < .19)), SOOT * .2, slit(p)), 2)
    for s in (1, -1): part(ball((.200, .078 * s, .115), (.020, .040, .020), seg=12), mat('iris', 'ff9a2a'), 'x'); take(tube([(.0, .19 * s, .10), (-.05, .32 * s, .16), (-.02, .40 * s, .32), (.05, .39 * s, .44)], [.045, .040, .028, .004], 10), 'x', lambda p, n: mix(lin('5a4a3a'), BONE, smooth(.1, .42, p.z)), 1)
    take_tufts([(V((-.10 - .02 * math.cos(i), .02 * math.sin(i * 2.1), .40 - .03 * (i % 9))), V((-1, rnd.uniform(-.25, .25), .55 - .11 * (i % 9))), rnd.uniform(.32, .55), .028, .5) for i in range(46)], lambda v, i: mix(lin('6a1020'), lin('e0483a'), v), 0); pack('warden_head')
    # the shield: a door off its hinges, with a ring to knock
    def door(u, v): y = (u - .5) * 1.06; return (.09 * math.cos(y * 1.7) + .02, y, .78 - 1.56 * v + (.16 * (1 - (2 * u - 1) ** 2) if v < .02 else 0))
    sun = lambda y, z: V((0, y, z - .22)).length
    def tone(u, v, side):
        y = (u - .5) * 1.06; z = .78 - 1.56 * v; c = mix(timber(V((z * 2, y * 1.6, 0)), V((.3, 0, .6))), SOOT, .35); band = min(abs(z - .48), abs(z + .46)); r = sun(y, z)
        return mix(mix(c, IRONL * .55, smooth(.075, .065, band) + smooth(.47, .485, abs(y))), GOLD * .85, max(smooth(.030, .016, abs(r - .22)), smooth(.03, .014, abs(math.sin(math.atan2(z - .22, y) * 4)) * r) * (.05 < r < .20)))
    sheet(26, 22, door, .07, 'x', tone, lambda u, v, side: 2 if abs((.78 - 1.56 * v) - .48) < .07 or abs((.78 - 1.56 * v) + .46) < .07 else 0, lambda u, v, side: 0)
    for z in (.48, -.46):
        for y in (-.44, -.22, .22, .44): take(ball((.12, y, z), .030, seg=9), 'x', flat(IRONL), 2)
    take(tube([(.155 + .02 * math.sin(a), .10 * math.cos(a), -.10 + .10 * math.sin(a)) for a in (i / 20 * math.tau for i in range(21))], .019, 7), 'x', flat(GOLD * .9), 2); take(ball((.125, 0, .0), (.04, .05, .05), seg=12), 'x', flat(IRONL), 2); pack('warden_shield')
    arm = limb([((0, 0, 0), .105), ((.02, 0, -.28), .080)]) + limb([((.02, 0, -.30), .095), ((.16, 0, -.52), .078)]) + [((.20, 0, -.58), (.085, .075, .080))]; take(solid(arm, .018, 3, .5), 'x', iron, 2); pack('warden_arm')
    # the halberd: joint where the hand holds it, blade up
    take(tube([(0, 0, -.75), (.01, 0, .2), (0, 0, 1.25)], [.030, .032, .028], 9), 'x', lambda p, n: timber(p * 1.7, n), 0, mark=TIGHT)
    def blade(u, v): a = (v - .5) * 2.0; r = .10 + .36 * u; return (.02 + math.cos(a) * r, 0, .98 + math.sin(a) * r * (1.0 + .12 * u))
    sheet(20, 8, blade, .034, 'x', lambda u, v, side: mix(mix(IRON, IRONL, u), lin('ffb060'), smooth(.80, .98, u)), lambda u, v, side: 2, lambda u, v, side: 0); take(tube([(0, 0, 1.2), (0, 0, 1.40), (0, 0, 1.68)], [.030, .045, .003], 8), 'x', iron, 2); take(tube([(-.02, 0, 1.0), (-.18, 0, 1.03), (-.30, 0, .92)], [.040, .032, .004], 8), 'x', iron, 2); pack('warden_pole')
    take(solid(limb([((0, 0, 0), .125), ((.03, 0, -.27), .092)]) + limb([((.03, 0, -.30), .105), ((-.01, 0, -.60), .080)]) + [((.07, 0, -.66), (.17, .095, .070))], .02, 3, .5), 'x', iron, 2); pack('warden_leg')


def toad():
    """She has sat in warm pitch for a hundred years and sees no reason to get up."""
    skin = lambda p, n: mix(mix(PITCH, PITCHL, smooth(-.4, .9, n.z)), lin('d0843c'), .85 * smooth(-.1, -.7, n.z) * (p.x > -.1))
    warts = [(rnd.uniform(-.45, .15), rnd.uniform(-.36, .36)) for _ in range(16)]; top = lambda x, y: .40 + .30 * math.sqrt(max(0, 1 - ((x + .1) / .62) ** 2 - (y / .52) ** 2))
    b = [((-.08, 0, .34), (.55, .47, .33)), ((.24, 0, .36), (.36, .43, .25)), ((-.34, 0, .26), (.32, .38, .22)), ((.0, 0, .16), (.50, .50, .14))] + [((.27, .22 * s, .60), (.15, .14, .14)) for s in (1, -1)] + [((x, y, top(x, y) - .02), rnd.uniform(.05, .085)) for x, y in warts]
    glow = lambda p, n: max(smooth(.075, .045, V((p.x - x, p.y - y, p.z - top(x, y) - .035)).length) for x, y in warts)
    take(solid(b, .024, 3, .4), 'x', skin, 5, mark=glow); take(ball((.47, 0, .37), (.13, .34, .030), seg=20), 'x', flat(lin('ff7a2c')), 3)
    for s in (1, -1): part(ball((.345, .235 * s, .630), (.095, .085, .100), seg=18), mat('iris', 'ffc040'), 'x'); part(ball((.420, .245 * s, .630), (.030, .058, .030), seg=12), mat('dark', '120a10'), 'x'); part(ball((.590, .055 * s, .455), (.010, .013, .010), seg=6), mat('dark', '120a10'), 'x')
    pack('toad_body')
    take(solid([((.16, 0, -.03), (.33, .38, .10)), ((.05, 0, -.10), (.30, .34, .13))], .022, 3, .5), 'x', lambda p, n: mix(lin('d0843c'), lin('ffcf80'), smooth(.2, -.9, n.z)), 1); pack('toad_jaw')
    arm = limb([((0, 0, 0), .13), ((.12, .05, -.16), .085), ((.12, .04, -.30), .075)]); take(solid(arm + [((.24 , (i - 1) * .10, -.35), (.13, .038, .030)) for i in range(3)], .018, 3, .5), 'x', skin, 1); [take(ball((.36, (i - 1) * .11, -.35), .042, seg=9), 'x', flat(EMBER), 3) for i in range(3)]; pack('toad_arm')
    leg = [((-.02, .02, .0), (.29, .15, .20))] + limb([((-.22, .06, -.05), .10), ((.10, .16, -.20), .075), ((-.08, .16, -.27), .06)]); take(solid(leg + [((.16, .16 + (i - 1) * .10, -.29), (.20, .042, .030)) for i in range(3)], .02, 3, .5), 'x', skin, 1); pack('toad_leg')


def serpent():
    """The one under the bridge. Old iron on his back, viburnum on his horns, and three opinions about everything."""
    back, side_, gold, belly = lin('241a26'), lin('7a2430'), lin('f0a848'), lin('ffcf8a')
    scale = lambda p, f=9: abs(math.sin(p.x * f * 1.5 + math.pi * (int(math.floor(math.atan2(p.z, p.y) * 4)) % 2) * .5))
    def hide(p, n):
        c = mix(mix(side_, back, smooth(-.1, .75, n.z)), belly * .82, smooth(-.35, -.75, n.z)); k = abs(math.sin(p.x * 13)) * abs(math.sin(math.atan2(p.z, p.y) * 7)); return mix(c, gold, .75 * smooth(.42, .30, n.z * .5 + .5) * smooth(.40, .75, n.z * .5 + .5) * 0 + .55 * smooth(.16, .03, k) * smooth(-.4, .2, n.z)) * (.86 + .2 * noise(p, 17))
    # one ring of the neck: forward along x, plates of iron on top
    take(solid([((0, 0, 0), (.40, .44, .42)), ((-.20, 0, 0), (.30, .42, .40)), ((.20, 0, 0), (.30, .40, .38))], .034, 3, .4), 'x', hide, 1)
    for x in (-.24, 0, .24): take(tube([(x, .24 * math.sin(a), -.385 + .10 * (1 - math.cos(a)) * 1.2) for a in ((i - 4) * .33 for i in range(9))], .030, 6), 'x', flat(belly), 0, mark=TIGHT)
    take(solid(limb([((.12, 0, .36), (.14, .05, .09)), ((-.10, 0, .56), (.09, .035, .08)), ((-.26, 0, .70), (.03, .015, .03))]), .018, 2, .5), 'x', lambda p, n: mix(IRON, IRONL, smooth(.4, .7, p.z)), 2)
    for s in (1, -1): pinion((.02, .24 * s, .30), (-1, .35 * s, .9), (0, 1, 0), .40, .10, 'x', lambda u, v, side: mix(IRON, lin('c8542c'), v), .02, 6)
    soft(.05); pack('worm_link')
    # the head: a broad old muzzle, brows, whiskers of smoke
    h = [((-.10, 0, .10), (.46, .42, .36)), ((.30, 0, .10), (.42, .33, .23)), ((.66, 0, .09), (.30, .28, .18)), ((.86, 0, .11), (.15, .23, .15)), ((-.34, 0, .06), (.34, .40, .36))]
    for s in (1, -1): h += [((.20, .25 * s, .33), (.24, .12, .10)), ((.02, .30 * s, .05), (.26, .17, .22)), ((.90, .13 * s, .20), (.085, .085, .075))]
    def face_(p, n): c = hide(p, n); return mix(c, back * .7, smooth(.055, .03, V((p.x - .985, abs(p.y) - .125, p.z - .215)).length))
    take(solid(h, .030, 3, .5), 'x', face_, 1)
    for s in (1, -1):
        part(ball((.285, .285 * s, .235), (.105, .055, .085), seg=20), mat('iris', 'ffc83c'), 'x'); part(ball((.305, .325 * s, .235), (.026, .022, .070), seg=12), mat('dark', '140a0e'), 'x'); part(ball((.335, .340 * s, .272), (.016, .010, .018), seg=8), mat('white', 'ffffff'), 'x')
        take(solid(limb([((.44, .24 * s, .32), (.07, .05, .035)), ((.24, .31 * s, .385), (.10, .07, .045)), ((.00, .33 * s, .40), (.06, .05, .035))]), .016, 2, .5), 'x', lambda p, n: iron(p, n) * 1.15, 2)
        for i in range(6): x = .92 - .13 * i; part(ball((x, (.235 + .012 * i) * s, -.045), (.034, .026, .080 if i % 2 else .115), seg=9), mat('teeth', 'f4e6c4'), 'x')
        for pts in (((.88, .20, .10), (1.02, .46, .02), (.86, .74, -.12), (.52, .92, -.30)), ((.70, .28, .02), (.74, .54, -.16), (.50, .72, -.42))): n_ = len(pts); take(tube([(x, y * s, z) for x, y, z in pts], [.030 * (1 - .85 * i / (n_ - 1)) for i in range(n_)], 7), 'x', lambda p, n: mix(gold, belly, smooth(.3, .9, abs(p.y))), 0, mark=lambda p, n: min(1, max(0, abs(p.y) - .2)) * .5)
        for i in range(6): pinion((-.22 - .03 * i, .34 * s, .22 - .11 * i), (-1, .9 * s, .55 - .26 * i), (0, 0, 1), .52 - .03 * i, .10, 'x', lambda u, v, side: mix(lin('5a1622'), mix(lin('d8482c'), gold, smooth(.5, 1, v)), v), .03, 8)
    for i in range(len(kit.UV)):
        if kit.UV[i][0] >= 2: kit.UV[i] = ((kit.UV[i][0] - 2) * .30, 0)
    take(ball((.60, 0, -.06), (.40, .20, .03), seg=18), 'x', flat(lin('5a1018')), 1, mark=TIGHT); pack('worm_head')
    jaw = [((.10, 0, -.03), (.26, .29, .10)), ((.48, 0, -.02), (.34, .24, .085)), ((.76, 0, .0), (.15, .19, .085))]; take(solid(jaw, .026, 3, .5), 'x', lambda p, n: mix(lin('8a2030'), belly * .85, smooth(.2, -.6, n.z)), 1)
    for s in (1, -1):
        for i in range(5): x = .84 - .15 * i; part(ball((x, (.165 + .014 * i) * s, .085), (.030, .024, .075 if i % 2 else .055), seg=9), mat('teeth', 'f4e6c4'), 'x')
    take(solid(limb([((.18, 0, .06), (.09, .11, .03)), ((.52, 0, .08), (.08, .09, .025)), ((.74, 0, .10), (.06, .05, .02))]), .016, 2, .5), 'x', flat(lin('ff7a50')), 1); take_tufts([(V((.80 - .1 * (i % 4), rnd.uniform(-.12, .12), -.07)), V((-.35, rnd.uniform(-.3, .3), -1)), rnd.uniform(.28, .55), .030, .2) for i in range(34)], lambda v, i: mix(SMOKE, SMOKEL, v), 0); pack('worm_jaw')
    # three crowns, one for each temper: boughs of viburnum, a broken crown of iron, one single crooked horn
    wood = lambda p, n: mix(lin('3a1a18'), lin('a06a4a'), smooth(-.3, .9, n.z) * (.6 + .4 * noise(p, 13)))
    for s in (1, -1):
        for pts, r in ((((-.10, .20, .36), (-.34, .34, .62), (-.44, .30, .92), (-.66, .44, 1.14)), .070), (((-.30, .32, .58), (-.14, .50, .78), (-.12, .54, .98)), .042), (((-.42, .31, .84), (-.62, .22, .96), (-.80, .26, 1.16)), .036)): n_ = len(pts); take(tube([(x, y * s, z) for x, y, z in pts], [r * (1 - .75 * i / (n_ - 1)) for i in range(n_)], 9), 'x', wood, 0, mark=TIGHT)
        for q in ((-.66, .46, 1.02), (-.12, .54, .88), (-.80, .27, 1.04)): berries((q[0], q[1] * s, q[2]), 11, .042, .11)
        for q in ((-.60, .42, 1.12), (-.13, .52, .98), (-.78, .24, 1.14)):
            for i in range(4): a = i * 1.7; pinion((q[0], q[1] * s, q[2]), (math.cos(a), math.sin(a), .35), (-math.sin(a), math.cos(a), 0), .24, .075, 'x', lambda u, v, side: mix(lin('7a1c1c'), lin('f07a2c'), v + .3 * abs(u - .5)), .02, 6)
    soft(.06); pack('worm_crown0')
    ring = lathe((-.14, 0, .40), (-.18, 0, 1), [(-.05, .31), (.10, .33), (.12, .30)], 40, .035, 1.0); take(ring, 'x', lambda p, n: mix(iron(p, n), gold, smooth(.025, .012, abs((p.z - .18 * p.x) - .47))), 2)
    for i in range(9):
        a = i / 9 * math.tau + .35
        if i != 3: c = V((-.14 + .32 * math.cos(a), .32 * math.sin(a), .52)); take(tube([c, c + V((.04 * math.cos(a), .04 * math.sin(a), .16)), c + V((.0, 0, .34 if i % 2 else .24))], [.055, .044, .004], 7), 'x', iron, 2)
        if i % 3 == 0: part(ball((-.14 + .345 * math.cos(a), .345 * math.sin(a), .46), .045, seg=10), mat('gem', 'ff4a3a'), 'x')
    pack('worm_crown1')
    take(tube([(-.02, 0, .40), (.10, 0, .72), (.02, .02, 1.02), (.20, .03, 1.30)], [.12, .095, .06, .005], 11), 'x', lambda p, n: mix(lin('6a5444'), BONE, smooth(.4, 1.2, p.z)) * (.8 + .25 * abs(math.sin(p.z * 24))), 1)
    take_tufts([(V((-.1 - .5 * rnd.random(), rnd.uniform(-.24, .24), .38)), V((-.8, rnd.uniform(-.5, .5), rnd.uniform(.2, 1))), rnd.uniform(.35, .75), .040, .3) for _ in range(90)], lambda v, i: mix(SMOKE, mix(SMOKEL, lin('ff8a4a'), (i % 5 == 0) * .8), v), 0); pack('worm_crown2')
    # what has been stuck in his throat all this time
    take(tube([(.0, .10 * math.cos(a), .30 + .10 * math.sin(a)) for a in (i / 22 * math.tau for i in range(23))], .026, 8), 'x', flat(GOLD), 3); take(tube([(0, 0, .20), (0, 0, -.28)], .026, 8), 'x', flat(GOLD), 3); [take(tube([(0, 0, z), (0, .13 - .03 * i, z)], .022, 7), 'x', flat(GOLD), 3) for i, z in enumerate((-.25, -.16, -.08))]; pack('key')


def bridge():
    """Four metres of the bridge at a time: viburnum beams that burn and do not burn away, bound with iron."""
    for i in range(9):
        x = -1.78 + i * .445; t = rnd.uniform(-.012, .012); o = solid([((x, y, -.13), (.235, .42, .15)) for y in (-1.8, -1.5, -1.2, -.9, -.6, -.3, 0, .3, .6, .9, 1.2, 1.5, 1.8)], .055, 2, .10)
        for v in o.data.vertices: v.co.z = min(v.co.z, .004 + t + .010 * math.sin(v.co.y * 5 + i)); v.co.x = min(x + .205, max(x - .205, v.co.x))
        take(o, 'x', lambda p, n, x=x: mix(timber(V((p.y, p.x * 3, 0)), n), SOOT, .30 * noise(p, 4)), 5, mark=lambda p, n, x=x: .95 * smooth(.17, .205, abs(p.x - x)) * (n.z < .8) + .30 * smooth(.88, .99, abs(math.sin(p.y * 7 + 2 * math.sin(p.x * 9) + x * 5))) * smooth(.55, .8, noise(V((p.x + x, p.y, 0)), 2.7)))
    for y in (-1.95, 1.95): take(solid([((x, y, -.24), (.32, .17, .22)) for x in (-1.75, -1.25, -.75, -.25, .25, .75, 1.25, 1.75)], .06, 1, .12), 'x', timber, 5, mark=TIGHT)
    for x in (-1.5, 0, 1.5): take(solid(limb([((x, -2.1, -.52), (.13, .13, .15)), ((x, 2.1, -.52), (.13, .13, .15))]), .055, 1, .15), 'x', timber, 5, mark=TIGHT)
    for x in (-1.0, 1.0):
        for y in (-1.95, 1.95): take(solid([((x, y, -.2), (.09, .21, .27))], .03, 1, .5), 'x', iron, 2); take(ball((x, y, .06), (.05, .05, .03), seg=9), 'x', flat(IRONL), 2)
    pack('deck')
    # what is left of it where it has burnt through: five planks and two ropes of iron
    for i in range(5):
        x = -.80 + i * .40; l, r = -rnd.uniform(.72, 1.12), rnd.uniform(.72, 1.12); o = solid([((x, l + (r - l) * k / 8, -.12), (.21, .20, .14 - .05 * (k in (0, 8)))) for k in range(9)], .045, 2, .10)
        for v in o.data.vertices: v.co.z = min(v.co.z, .003 + .012 * math.sin(v.co.y * 5 + i)); v.co.x = min(x + .186, max(x - .186, v.co.x))
        take(o, 'x', lambda p, n: mix(COAL, timber(V((p.y, p.x * 3, 0)), n), .10 + .30 * noise(p, 5)), 5, mark=lambda p, n, x=x, l=l, r=r: max(.34 * smooth(.165, .186, abs(p.x - x)) * (n.z < .6), .30 * smooth(.07, .0, min(p.y - l, r - p.y) + .09 * noise(p, 9)), .20 * smooth(.95, .998, abs(math.sin(p.y * 6 + 2 * math.sin(p.x * 9) + x * 5)))))
    for y in (-.5, .5): take(tube([(-1.0 + .1 * k, y + .02 * math.sin(k * 2.1), -.27 - .02 * math.cos(k * 1.3)) for k in range(21)], .040, 7), 'x', iron, 2)
    pack('rot')
    # the rail behind: a carved post, and a chain that sags to the next one
    take(solid(limb([((0, 0, -.2), .13), ((0, 0, .85), .105)]) + [((0, 0, 1.0), (.15, .15, .10)), ((0, 0, 1.18), (.10, .10, .13)), ((0, 0, .5), (.14, .14, .05))], .022, 2, .4), 'x', timber, 5, mark=lambda p, n: smooth(.030, .012, abs(p.z - .72 - .05 * math.sin(math.atan2(p.y, p.x) * 6))) + smooth(.030, .012, abs(p.z - .34 + .05 * math.sin(math.atan2(p.y, p.x) * 6)))); pack('post')
    for i in range(12):
        u = (i + .5) / 12; x = 4 * u; z = -.42 * 4 * u * (1 - u); link = [(x + .20 * math.cos(a), (.085 * math.sin(a)) * (i % 2), z + (.085 * math.sin(a)) * (1 - i % 2)) for a in (k / 14 * math.tau for k in range(15))]; take(tube(link, .026, 6), 'x', iron, 2)
    pack('chain')
    for i in range(7): z = .14 + i * .28; take(tube([(.085 * math.sin(a) * (i % 2), .085 * math.sin(a) * (1 - i % 2), z + .19 * math.cos(a)) for a in (k / 14 * math.tau for k in range(15))], .026, 6), 'x', iron, 2)
    pack('links')   # two metres of chain, upwards
    # a pier: from the deck down into the river
    b = limb([((0, -1.0, -.6), (.42, .55, .4)), ((0, -1.0, -8.6), (.62, .75, .6))]) + limb([((0, 1.0, -.6), (.42, .55, .4)), ((0, 1.0, -8.6), (.62, .75, .6))]) + limb([((0, -1.2, -2.2), .30), ((0, 1.2, -2.2), .30)]) + [((rnd.uniform(-.35, .35), rnd.choice((-1, 1)) * rnd.uniform(.7, 1.6), -1 - 7 * rnd.random()), rnd.uniform(.25, .42)) for _ in range(30)]
    take(solid(b, .11, 2, .5), 'x', lambda p, n: mix(COAL * 1.3, lin('6a5a5e'), smooth(-.3, .9, n.z + .5 * n.x) * (.5 + .6 * noise(p, 5))), 5, mark=lambda p, n: seams(2.6, .10)(p, n) * smooth(-3, -7, p.z)); pack('pier')
    # the gate: two towers and a beam with a sun on it
    for y in (-2.2, 2.2):
        o = solid(limb([((0, y, -.5), (.42, .42, .5)), ((0, y, 4.6), (.32, .32, .4))]) + [((0, y, 5.0), (.46, .46, .20)), ((0, y, 5.45), (.24, .24, .42)), ((0, y, 6.0), (.09, .09, .3))], .06, 2, .35); take(o, 'x', timber, 5, mark=lambda p, n: max(smooth(.05, .02, abs(p.z - k - .10 * abs(((math.atan2(p.y - (2.2 if p.y > 0 else -2.2), p.x) * 3) % 2) - 1))) for k in (1.0, 2.6, 4.2)))
    take(solid(limb([((0, -2.7, 4.5), (.26, .26, .26)), ((0, 0, 4.85), (.24, .3, .24)), ((0, 2.7, 4.5), (.26, .26, .26))]), .05, 2, .4), 'x', timber, 5, mark=TIGHT)
    take(tube([(.0, .62 * math.cos(a), 5.35 + .62 * math.sin(a)) for a in (i / 30 * math.tau for i in range(31))], .060, 8), 'x', flat(lin('ffb050')), 3)
    for i in range(8): a = i / 8 * math.tau; take(tube([(0, .12 * math.cos(a), 5.35 + .12 * math.sin(a)), (0, .98 * math.cos(a), 5.35 + .98 * math.sin(a))], [.05, .012], 7), 'x', flat(lin('ffb050')), 3)
    pack('tower')


def ways():
    """What carries the wolf: a pan on chains, an iron plate, a raft of basalt, and the skin of the river itself."""
    pan = lathe((0, 0, -.30), (0, 0, 1), [(-.02, .30), (.0, .70), (.10, 1.10), (.22, 1.28), (.30, 1.30)], 44, .05, .72); take(pan, 'x', lambda p, n: mix(iron(p, n), GOLD * .8, smooth(.03, .015, abs(p.z + .06))), 2)
    take(ball((0, 0, -.06), (1.22, .86, .06), seg=30), 'x', lambda p, n: mix(COAL, lin('5a4a48'), noise(p, 9)), 5, mark=seams(4.5, .10)); [take(tube([(1.28 * c, .55 * s, -.02), (1.28 * c, .55 * s, .14)], .04, 7), 'x', iron, 2) for c, s in ((.86, .7), (.86, -.7), (-.86, .7), (-.86, -.7))]; pack('pan')
    o = solid([((x, 0, -.13), (.30, .80, .14)) for x in (-1.35, -1, -.6, -.2, .2, .6, 1, 1.35)], .05, 1, .3)
    for v in o.data.vertices: v.co.z = min(v.co.z, 0)
    take(o, 'x', lambda p, n: iron(p, n) * .9, 5, mark=lambda p, n: .55 * max(smooth(.05, .02, abs(abs(p.y) - .56)), smooth(.05, .02, abs(math.sin(p.x * 4.2 + p.y * 2)) * .4)))
    for x in (-1.4, 1.4):
        for y in (-.6, .6): take(ball((x, y, .02), (.06, .06, .035), seg=9), 'x', flat(IRONL), 2)
    pack('iron')
    b = []   # columns of basalt side by side
    for i in range(7):
        for j in range(3): x, y = (i - 3) * .42 + (j % 2) * .21, (j - 1) * .48; b.append((x, y, rnd.uniform(1.6, 3.4), rnd.uniform(-.02, .0)))
    for x, y, d, t in b:
        if abs(x) > 1.4: continue
        o = column(x, y, t, d, .255); take(o, 'x', lambda p, n: mix(COAL * 1.2, lin('7a6a72'), smooth(-.2, .95, n.z + .4 * n.x)) * (.8 + .3 * noise(p, 6)), 5, mark=lambda p, n: smooth(-1.3, -3.0, p.z) * .42 + .5 * smooth(.62, .75, noise(p, 3.1)) * smooth(-.4, -1.6, p.z)); 
    pack('raft')
    b = []   # a plate of crust
    for i in range(12): x = -1.35 + 2.7 * i / 11; k = 1 - (x / 1.6) ** 2; b += [((x, rnd.uniform(-.2, .2), -.17), (.30, .85 * (.45 + .6 * k), .16))]
    o = solid(b, .05, 2, .4)
    for v in o.data.vertices: v.co.z = min(v.co.z, .02 * math.sin(v.co.x * 6) * math.cos(v.co.y * 5))
    take(o, 'x', lambda p, n: mix(COAL, lin('6a565a'), smooth(.2, .95, n.z) * (.6 + .5 * noise(p, 7))), 5, mark=lambda p, n: max(seams(3.4, .12)(p, n), smooth(.3, -.4, n.z))); pack('crust')


def stand():
    """Things by the way: a bell under a little roof, a heavy one that sings, bushes, rocks, what the fire has left."""
    for name, big in (('hearth', 0), ('bell', 1)):
        k = 1.35 if big else 1; H = 1.75 * k
        for y in (-.42, .42): take(solid(limb([((0, y * k, -.15), .085 * k), ((0, y * k * .92, H), .070 * k)]), .024, 2, .4), 'x', timber, 5, mark=lambda p, n: smooth(.03, .012, abs(p.z - .8 - .05 * math.sin(p.x * 60))) * .8)
        take(solid(limb([((0, -.62 * k, H - .02), .075 * k), ((0, .62 * k, H - .02), .075 * k)]), .024, 2, .4), 'x', timber, 5, mark=TIGHT)
        def roof(u, v, k=k, H=H): s = (u - .5) * 2; return (s * .46 * k, (v - .5) * 1.75 * k, H + .42 * k - .34 * k * abs(s) ** 1.2)
        sheet(10, 14, roof, .05, 'x', lambda u, v, side: mix(WOOD, WOODL, .3 + .6 * abs(math.sin(v * 40 + int(u * 9) * 1.7)) * (.5 + .5 * abs(math.sin(u * 28)))) * (.6 if side < 0 else 1), lambda u, v, side: 0, lambda u, v, side: 0)
        if big: pack('bell')
        prof = [(-.62, .33), (-.58, .335), (-.48, .27), (-.30, .215), (-.12, .19), (-.04, .13), (.0, .02)]; bell = lathe((0, 0, H - .16 * k), (0, 0, 1), [(z * k, r * k) for z, r in prof], 34, .025)
        take(bell, 'x', lambda p, n: mix(lin('6a3a1c'), lin('f0b050'), smooth(-.4, .8, n.z + n.x * .6)), 5 if big else 5, mark=lambda p, n, k=k, H=H: max(smooth(.020, .009, abs((p.z - H) / k + .60)), smooth(.018, .008, abs((p.z - H) / k + .52 + .03 * math.sin(math.atan2(p.y, p.x) * 9))))); take(tube([(0, 0, H - .3 * k), (.02, 0, H - .84 * k)], [.014, .016], 6), 'x', iron, 2); take(ball((.02, 0, H - .86 * k), .055 * k, seg=12), 'x', iron, 2)
        if not big: take(solid([((0, 0, .06), (.40, .55, .13)), ((.12, .3, .05), .16), ((-.1, -.3, .06), .17)], .03, 2, .4), 'x', char, 5, mark=seams(5, .13)); berries((.10, .44, 1.42), 10, .036, .10); berries((.10, -.44, 1.42), 8, .034, .09)
        pack('cup' if big else name, (0, 0, H - .16 * k) if big else (0, 0, 0))
    # viburnum: what the fire has left of it, and what comes back
    for name, alive in (('kalyna', 0), ('bloom', 1)):
        rnd.seed(41); tips = []
        for i in range(9):
            a = i * 2.4; r = .55 + .5 * rnd.random(); q = V((0, 0, -.1)); m = V((math.cos(a) * r * .45, math.sin(a) * r * .45, .75 + .2 * rnd.random())); e = V((math.cos(a) * r, math.sin(a) * r, 1.25 + .65 * rnd.random())); take(tube([q, m, e], [.045, .030, .012], 7), 'x', lambda p, n: mix(COAL, lin('6a4a44'), smooth(-.4, .9, n.z)) if not alive else mix(lin('4a3024'), lin('9a7454'), smooth(-.4, .9, n.z)), 0, mark=TIGHT); tips.append(e)
            for k in range(2): d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(.1, .8))) * .42; s = m.lerp(e, .45 + .3 * k); take(tube([s, s + d], [.018, .006], 5), 'x', lambda p, n: COALL if not alive else lin('8a6448'), 0, mark=TIGHT); tips.append(s + d)
        for j, e in enumerate(tips):
            for i in range(7 if alive else 2):
                a = i * 2.4 + j; pinion(e + V((rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), rnd.uniform(-.12, .1))), (math.cos(a), math.sin(a), .3), (-math.sin(a), math.cos(a), 0), .26, .10, 'x', (lambda u, v, side: mix(lin('2f6a24'), lin('a8d84a'), v * .8 + .3 * abs(u - .5))) if alive else (lambda u, v, side: mix(lin('5a1a14'), lin('e0602c'), v)), .03, 5)
            if alive and j % 3 != 2:   # flat white umbels
                for i in range(8): a = i * 2.4; k = .16 * math.sqrt((i + .5) / 8); c = e + V((k * math.cos(a), k * math.sin(a), .10 - k * .4)); take(ball(c, (.052, .052, .020), seg=6), 'x', flat(lin('fffdf2')), 0, mark=TIGHT)
            elif not alive and j % 2 == 0: berries(e + V((0, 0, -.04)), 9, .036, .10)
        soft(.35, None)
        for i in range(len(kit.UV)):
            if kit.UV[i][1] not in (1, 3): kit.UV[i] = (min(.4, kit.UV[i][0]), 0)
        pack(name)
    rnd.seed(29)
    for i in range(11):
        a = i * 2.4; r = .62 * math.sqrt(i / 11); d = rnd.uniform(.7, 2.5) * (1.2 - r); x, y = r * 1.5 * math.cos(a), r * math.sin(a); o = column(x, y, d, d + .4, .29, (.05 * math.cos(a), .05 * math.sin(a))); take(o, 'x', lambda p, n: mix(COAL * 1.3, lin('8a767c'), smooth(-.2, .95, n.z + .4 * n.x)) * (.75 + .35 * noise(p, 5)), 5, mark=lambda p, n: .8 * smooth(.35, -.1, p.z) * noise(p, 6))
    pack('basalt')
    b = limb([((0, 0, -.2), .30), ((.08, 0, .8), .20), ((-.05, .05, 2.0), .15), ((.16, 0, 3.2), .09), ((.1, 0, 4.1), .02)]) + limb([((.0, 0, 1.7), .11), ((.6, .2, 2.5), .07), ((.7, .35, 3.2), .02)]) + limb([((.02, 0, 2.3), .09), ((-.55, -.15, 2.9), .055), ((-.8, -.1, 3.6), .015)]) + limb([((0, 0, .1), .2), ((.6, .2, -.1), .07)]) + limb([((0, 0, .1), .2), ((-.5, -.35, -.1), .07)])
    take(solid(b, .035, 2, .35), 'x', char, 5, mark=lambda p, n: seams(5, .10)(p, n) * smooth(2.4, .2, p.z)); pack('stake')
    take(solid([((0, 0, 0), (.40, .38, .36)), ((.12, .1, .1), .26), ((-.14, -.08, -.1), .28)] + [((.32 * math.cos(i * 2.4), .32 * math.sin(i * 2.4), .24 * math.cos(i * 1.7)), .12) for i in range(9)], .028, 1, .4), 'x', char, 5, mark=seams(7, .16)); pack('bomb')


def common():
    """What is found in every country: grains, feathers, a slab, a turf that crumbles."""
    small(); works(); keep = {'grain', 'feather', 'slab', 'crumb'}
    for o in list(OUT):
        if o.name not in keep: OUT.remove(o); bpy.data.objects.remove(o)


ALL = {'common': common, 'cinder': cinder, 'kite': kite, 'warden': warden, 'toad': toad, 'serpent': serpent, 'bridge': bridge, 'ways': ways, 'stand': stand}
for n in (WANT[1:] or ALL): ALL[n]()
