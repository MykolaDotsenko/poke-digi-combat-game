"""Builds Siroman, the grey wolf of the night steppe, as a rigged GLB.  Needs: pip install bpy

Usage: python tools/build_siroman.py -- siroman|siroman3|sirko|siroman-pack
Colour comes with each point. uv.y = what the skin is: 0 fur, 1 nose, pads and bare skin, 2 plate, 3 blade, 4 claw, 5 lock. uv.x = length of the fur (0..1), or how far along the blade or lock.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beast_kit import *
from fur_locks import grow
from beast_style import comb as brush_out, cuff, ear, lock, paw as toes

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3'); CUB = NAME == 'sirko'
begin()
if NAME == 'siroman-pack':
    import runpy; runpy.run_path(os.path.join(HERE, 'siroman_pack.py')); finish(NAME); sys.exit()
NIGHT, SLATE, GREY, ASH, MILK, SAND, SKIN = map(lin, ('1b1f30', '3b4358', '6d7688', '9fa7b6', 'efe8dc', 'c98f78', '3a3440'))
IRON, STEEL, SILVER, GLOW = map(lin, ('141a2c', '3b4a68', 'c4d2ec', 'bfe4ff'))
SIDES = (('L', 1), ('R', -1))


def eye(e, y, turn, k, bone):
    """Almond, amber, under a heavy brow: the dark rim makes it readable from across the ring."""
    f = V((math.cos(turn), math.sin(turn) * y, 0)); r = (.20 * -y, 0, turn * y); e = V(e)
    orb(e + f * .004 * k, y, turn, (.034, .052, .038), 'ffa526', bone, k, .20, (.84, .86), (.30, .42), '10121c', .002)


def glare(e, y, turn, k, bone):
    """The grown wolf's eye: a dark almond whose inner corner points down at the nose, a flat amber iris, and the lid lying on it."""
    f = V((math.cos(turn), math.sin(turn) * y, 0)); r = (.36 * -y, 0, turn * y); e = V(e); q = V((-math.sin(turn), math.cos(turn) * y, 0))
    part(ball(e - f * .004 * k, (.024 * k, .060 * k, .031 * k), r), mat('dark', '10121c'), bone)
    part(ball(e + q * .050 * k + V((0, 0, .020 * k)) - f * .012 * k, (.016 * k, .036 * k, .010 * k), (.62 * -y, 0, turn * y)), mat('dark', '10121c'), bone)      # the line runs on to the temple
    orb(e + f * .003 * k, y, turn, (.024, .051, .0315), 'ffa526', bone, k, .36, (.86, .93), (.25, .44), '10121c', .003)


def paw(at, fwd, side, out, k, bone, skin, fingers, thumb=0, claw=(1, .5), hand=True):
    """Thick, blunt toes with a dark pad under each and a strong claw at its end."""
    at, fwd, side, out = V(at), V(fwd).normalized(), V(side).normalized(), V(out).normalized(); tips = []
    palm = limb([(at, .056 * k), (at + fwd * .085 * k, (.066 * k,) * 3)]) + [(at + fwd * .095 * k + side * .036 * k, .050 * k), (at + fwd * .095 * k - side * .036 * k, .050 * k)]
    rows = [(a, l, side * math.sin(a) * .085 * k, .034) for a, l in fingers] + ([(thumb, .085, side * math.copysign(.052 * k, thumb) - fwd * .06 * k, .031)] if thumb else [])
    for a, l, off, r in rows:
        d = (fwd * math.cos(a * .55) + side * math.sin(a * .55)).normalized(); b = at + fwd * .115 * k + off; m = b + d * l * .5 * k + out * .012 * k; t = b + d * l * k - out * (.012 if hand else .002) * k; tips.append((t, d))
        palm += limb([(b, r * k), (m, r * .98 * k), (t, r * .84 * k)])
    take(solid(palm, .0095 * k, 4, .55), bone, skin, 2 if NANO else 0, mark=lambda p, n: .12)
    for t, d in tips:
        nail = (lambda p, n: GLOW) if NANO else (lambda p, n: lin('2b2a36'))
        take(solid(limb([(t + d * .006 * k, .020 * k), (t + d * .036 * k * claw[0] - out * .006 * k, .015 * k), (t + d * .078 * k * claw[0] - out * .036 * k * claw[1], .003)]), .0062, 1, .4), bone, nail, 4)
        if not NANO: part(ball(t - out * .022 * k - d * .012 * k, (.020 * k, .020 * k, .012 * k), seg=10), mat('nose', '2c2733'), bone)


if not CUB:
    BONES |= {
        'hips': (None, (-.03, 0, 1.12), (-.02, 0, 1.26)), 'spine': ('hips', (-.02, 0, 1.26), (.0, 0, 1.48)), 'chest': ('spine', (.0, 0, 1.48), (.03, 0, 1.80)), 'head': ('chest', (.05, 0, 1.84), (.16, 0, 2.12)),
        'jaw': ('head', (.14, 0, 1.975), (.42, 0, 1.935)), 'eyes': ('head', (.20, 0, 2.11), (.30, 0, 2.11)), 'crest': ('head', (.03, 0, 2.20), (.0, 0, 2.36)),
        'tail1': ('hips', (-.20, 0, 1.08), (-.40, 0, .90)), 'tail2': ('tail1', (-.40, 0, .90), (-.66, 0, .72)), 'tail3': ('tail2', (-.66, 0, .72), (-.98, 0, .66)),
        'cloth1': ('hips', (.05, .235, 1.17), (.09, .275, 1.00)), 'cloth2': ('cloth1', (.09, .275, 1.00), (.11, .29, .82)),
    }
    for s, y in SIDES:
        BONES |= {'arm' + s: ('chest', (.0, .262 * y, 1.715), (-.02, .405 * y, 1.40)), 'fore' + s: ('arm' + s, (-.02, .405 * y, 1.40), (.07, .490 * y, 1.055)), 'hand' + s: ('fore' + s, (.07, .490 * y, 1.055), (.11, .525 * y, .86)),
                  'leg' + s: ('hips', (.0, .145 * y, 1.08), (.115, .195 * y, .64)), 'shin' + s: ('leg' + s, (.115, .195 * y, .64), (-.075, .205 * y, .235)), 'foot' + s: ('shin' + s, (-.075, .205 * y, .235), (.13, .22 * y, .04))}
    GIRTH |= {'hips': .23, 'spine': .22, 'chest': .27, 'head': .19, 'jaw': .055, 'crest': .07, 'tail1': .09, 'tail2': .11, 'tail3': .09}
    for s in 'LR': GIRTH |= {'arm' + s: .105, 'fore' + s: .085, 'hand' + s: .08, 'leg' + s: .15, 'shin' + s: .085, 'foot' + s: .075}

    trunk = [((-.03, 0, 1.12), (.160, .195, .13)), ((-.01, 0, 1.24), (.142, .165, .13)), ((.005, 0, 1.38), (.172, .200, .13)), ((.025, 0, 1.55), (.228, .272, .15)), ((.015, 0, 1.69), (.218, .290, .13)), ((.02, 0, 1.80), (.180, .215, .12)), ((.06, 0, 1.93), (.160, .165, .13))]
    body = limb(trunk)[::2] + [((.115, .075 * y, 1.60), (.10, .105, .115)) for y in (1, -1)]
    HEAD = [((.095, 0, 2.100), (.180, .172, .160)), ((.175, 0, 2.120), (.110, .125, .100)), ((.118, .092, 2.040), (.112, .070, .078)), ((.118, -.092, 2.040), (.112, .070, .078)), ((.236, .070, 2.158), (.058, .062, .027), (.22, .46, .50)), ((.236, -.070, 2.158), (.058, .062, .027), (-.22, .46, -.50)), ((.215, 0, 2.165), (.060, .050, .040)), ((.060, .120, 2.090), (.110, .080, .100)), ((.060, -.120, 2.090), (.110, .080, .100))]
    snout = limb([((.205, 0, 2.050), (.100, .100, .088)), ((.295, 0, 2.034), (.078, .076, .068)), ((.372, 0, 2.020), (.056, .064, .064)), ((.412, 0, 2.018), (.036, .056, .054))]) + [((.372, .034 * y, 1.998), (.050, .036, .042)) for y in (1, -1)]
    for s, y in SIDES:
        body += limb([((.0, .262 * y, 1.715), (.135, .125, .135)), ((-.005, .345 * y, 1.57), (.100, .094, .12)), ((-.02, .408 * y, 1.41), (.064, .062, .075)), ((.012, .442 * y, 1.27), (.080, .074, .11)), ((.07, .490 * y, 1.075), (.047, .047, .055))])
        body += limb([((-.02, .135 * y, 1.08), (.172, .132, .165)), ((.035, .168 * y, .88), (.134, .102, .14)), ((.100, .193 * y, .675), (.074, .068, .080)), ((.028, .199 * y, .52), (.068, .058, .095)), ((-.030, .203 * y, .38), (.047, .042, .07)), ((-.068, .205 * y, .255), (.040, .036, .045))])
    ALL = ['hips', 'spine', 'chest', 'head'] + [b + s for s in 'LR' for b in ('arm', 'fore', 'leg', 'shin')]
    HEADZ = 1.90

    def fur(p, n):
        x, y, z = p; ay = abs(y); arm = ay > .30 and z > .95 and z < 1.75; c = mix(GREY, SLATE, smooth(.10, -.10, x) * .85)
        if arm:   # dark above, pale inside, a blade of night down the outside of the forearm
            c = mix(GREY, ASH, smooth(.2, -.6, n.y * (1 if y > 0 else -1))); c = mix(c, SLATE, smooth(.1, .7, n.y * (1 if y > 0 else -1)) * .75); c = mix(c, NIGHT, smooth(1.28, 1.10, z) * .85)
        elif z > HEADZ:
            c = mix(GREY, SLATE, smooth(2.06, 2.20, z)); c = mix(c, NIGHT, smooth(.050, .015, ay) * smooth(2.05, 2.17, z) * .85)                                    # a dark line from the brow over the crown
            c = mix(c, MILK, smooth(2.055, 2.010, z - max(0, ay - .08) * .55) * smooth(-.02, .10, x))                                                             # white cheeks and lips
            c = mix(c, GREY * .8, smooth(.056, .026, ay) * smooth(.22, .28, x) * smooth(2.03, 2.07, z))                                                           # bridge of the nose
            c = mix(c, NIGHT, smooth(.040, .016, abs((z - 2.090) - (.20 - x) * .42)) * smooth(.245, .19, x) * smooth(.09, .12, ay) * .95)                          # the line that runs back from the eye
            c = mix(c, MILK, smooth(.036, .018, V(((x - .250) * .7, ay - .062, z - 2.184)).length) * .95)                                                         # a pale spot over each eye
        else:
            belly = smooth(.0, .13, x - ay * .42); c = mix(c, MILK, belly * smooth(1.02, 1.14, z)); c = mix(c, NIGHT, smooth(-.08, -.17, x) * smooth(1.1, 1.3, z) * .8)
            if z < 1.05: c = mix(c, ASH, smooth(.02, -.1, (ay - .16) * (1 if ay > 0 else 0)) * .7); c = mix(c, NIGHT, smooth(.62, .30, z) * .85)
        return c
    def length(p, n):   # of the short fur between the locks, 0..1
        x, y, z = p; ay = abs(y)
        if z > HEADZ and ay < .30: return .06 + .45 * smooth(.16, .0, x) * smooth(2.25, 2.05, z)
        if ay > .30 and z > .95: return .42 + .2 * smooth(1.3, 1.1, z)
        if abs(z - 1.195) < .10: return .10                                                    # flat under the belt
        return .78 if z > 1.1 else .48
    plate = lambda p, n: mix(IRON, STEEL, .15 + .45 * smooth(-.2, .8, n.x) + .25 * smooth(0, 1, n.z))
    skin = plate if NANO else fur; K = 2 if NANO else 0

    def comb(p, n):
        """The way the coat lies: back from the nose, down the chest, along every limb."""
        x, y, z = p; s = 1 if y > 0 else -1; ay = abs(y)
        if z > HEADZ and ay < .30: return V((-1, .55 * s * smooth(.02, .1, ay), -.50 if z < 2.06 else .10))
        if ay > .29 and z > .95: return V((-.40, .12 * s, -1)) if z > 1.40 else V((-.62, .16 * s, -.8))
        if z > 1.72: return V((-.45 if x < .05 else .35, .80 * s * smooth(.0, .10, ay), -.80))
        if z < 1.06: return V((-.62, .05 * s, -.8))
        return V((-.25 if x < .05 else .10, .28 * s * smooth(.0, .12, ay), -1))
    def longs(p, n):   # locks grow where they make the outline; the rest of the coat lies close
        x, y, z = p; ay = abs(y); out = n.y * (1 if y > 0 else -1); back = -n.x
        if z > HEADZ and ay < .30:
            if x > .17 or z > 2.20: return 0
            ruff = smooth(2.13, 2.05, z) * smooth(.20, .10, x) * smooth(.05, .10, ay); return max(.25 * ruff, .15 * smooth(.02, -.06, x))
        if ay > .30 and z > .95:
            if z > 1.52: return .20 * smooth(.1, .6, out + .5 * back)              # shoulders
            if z > 1.20: return .17 * smooth(.35, .85, back) * smooth(1.60, 1.48, z)   # elbows
            return 0
        if z > 1.60: return .27 * smooth(1.80, 1.74, z) * max(smooth(.13, .20, ay), smooth(.05, -.05, x))
        if z > 1.36: return .23 * smooth(.35, .8, n.x) * smooth(1.60, 1.52, z) + .20 * smooth(.3, .8, back)
        if z > 1.05: return .15 * smooth(.45, .85, back)
        if z > .40: return .17 * smooth(.45, .85, back) * smooth(.42, .56, z)          # the back of the thigh and the hock
        return 0
    def tipped(c, t, ridge, p): return mix(c, mix(c, MILK, .26), smooth(.5, 1, t)) * (1 - .22 * smooth(.25, .0, ridge) * smooth(.1, .5, t))

    o = solid(body, .0125, 10, .5)
    h = solid(HEAD + snout, .0085, 5, .55)
    if not NANO:
        SIDE = dict(near=tipped, wide=.33, gap=.30)
        brush_out(o, 210, longs, comb, fur, ALL, seed=3, lift=lambda p, n: .14 if n.x > .3 else .28, fall=.45, **SIDE)
        brush_out(o, 74, lambda p, n: (.36 if p.x < .14 else .30) * smooth(1.72, 1.77, p.z) * smooth(2.02, 1.97, p.z) * (1 if abs(p.y) < .27 else 0), comb, fur, ['chest', 'head'], near=tipped, seed=11, lift=.42, wide=.32, gap=.24, fall=.55)   # the collar
        brush_out(h, 46, longs, comb, fur, ['head', 'chest'], near=tipped, seed=5, lift=.36, wide=.32, gap=.28, power=9)
    take(o, ALL, skin, K, 6, length, 5); skull = len(P); take(h, ['head', 'chest'], skin, K, 9, length, 2)
    for i in range(skull, len(P)):   # only the nape may follow the chest: the muzzle is bone
        q = P[i]; nape = smooth(2.03, 1.93, q.z) * smooth(.15, .05, q.x); w = {n: x * (nape if n == 'chest' else 1) for n, x in W[i]}; w['head'] = w.get('head', 0) + 1e-4; t = sum(w.values()); W[i] = [(n, x / t) for n, x in w.items() if x > .004 * t]
    # ---- nose and jaw ----
    take(solid([((.434, 0, 2.054), (.030, .048, .031)), ((.449, .020, 2.043), (.020, .022, .022)), ((.449, -.020, 2.043), (.020, .022, .022)), ((.444, 0, 2.020), (.012, .008, .022))], .0065, 3, .7), 'head', lambda p, n: IRON if NANO else SKIN * .55, 1, mark=lambda p, n: 0)
    take(solid(limb([((.145, 0, 1.962), (.085, .092, .046)), ((.255, 0, 1.940), (.066, .062, .035)), ((.362, 0, 1.944), (.032, .040, .026))]), .0085, 4, .6), 'jaw', plate if NANO else lambda p, n: MILK * .97, K, mark=lambda p, n: .10)
    part(ball((.280, 0, 1.968), (.100, .046, .012)), mat('mouth', '6a2338'), 'jaw'); part(ball((.295, 0, 1.976), (.068, .028, .009)), mat('tongue', 'd9707e'), 'jaw')
    for y in (1, -1):
        for x, w, l in ((.390, .036, .050), (.340, .050, .020), (.303, .057, .016), (.268, .062, .015)): part(tube([(x, w * y, 1.985), (x + .002, w * y, 1.985 - l * .6), (x - .003, w * .96 * y, 1.985 - l)], [.0085, .0065, .001], 7), mat('teeth', 'fffaf0'), 'head')
        for x, w, l in ((.364, .029, .036), (.322, .042, .015)): part(tube([(x, w * y, 1.960), (x + .002, w * y, 1.960 + l * .6), (x - .002, w * y, 1.960 + l)], [.0075, .0055, .001], 7), mat('teeth', 'fffaf0'), 'jaw')
    # ---- ears: tall, open to the front; the left one was torn long ago ----
    for s, y in SIDES:
        torn = (lambda u, t, y=y: .42 * smooth(.2, .9, u * y) * math.exp(-((t - .60) / .050) ** 2)) if y > 0 else None
        def shell(p, n, inside, u, t):
            if NANO: return plate(p, n)
            back = mix(SLATE, NIGHT, smooth(.45, .92, t)); return mix(SAND * .50, NIGHT, max(smooth(.72, .98, abs(u)), smooth(.72, .95, t))) if inside else back
        line = (V((.030, .104 * y, 2.150)), V((.030, .150 * y, 2.290)), V((-.012, .190 * y, 2.440))); ear(line, (.30, y, 0) if y > 0 else (-.30, 1, 0), (1, .30 * y, .05), .100, .050, .020, 'crest', shell, K, notch=torn)
        if not NANO:
            for u, l in ((-.45, .13), (-.10, .17), (.28, .13), (.58, .09)):   # pale hair in the mouth of the ear
                q = line[0] + V((.012, u * .075 * y, .018)); lock((q, q + V((.030, .004 * y, l * .4)), q + V((.030, .012 * y, l * .75)), q + V((.010, .020 * y, l))), (1, 0, .2), .017, lambda t, r: mix(ASH, MILK, t), [('crest', 1)], rings=5)
    # ---- tail: a brush ----
    brush = limb([((-.14, 0, 1.10), (.085, .085, .09)), ((-.30, 0, .985), (.070, .070, .08)), ((-.44, 0, .87), (.085, .088, .09)), ((-.66, 0, .725), (.105, .108, .11)), ((-.84, 0, .672), (.085, .086, .09)), ((-1.00, 0, .655), (.030, .030, .03))])
    tail = lambda p, n: mix(mix(mix(GREY, SLATE, smooth(-.2, .7, n.z)), ASH, smooth(.1, -.7, n.z)), NIGHT, smooth(-.80, -.93, p.x))
    TB = ['hips', 'tail1', 'tail2', 'tail3']; t = solid(brush, .0125, 5, .55)
    if not NANO: brush_out(t, 84, lambda p, n: .26 * smooth(-.22, -.5, p.x) + .11, lambda p, n: V((-1, .12 * (1 if p.y > 0 else -1), -.55 if p.x > -.6 else -.12)), tail, TB, near=tipped, seed=9, lift=.26, wide=.36, gap=.26, power=5, fall=.3)
    take(t, TB, plate if NANO else tail, K, 5, lambda p, n: .9, 3)
    # ---- paws ----
    for s, y in SIDES:
        sock = plate if NANO else lambda p, n: mix(NIGHT, SLATE, smooth(-.5, .9, n.z if p.z < .4 else n.x) * .55)
        nail = (lambda p, n: GLOW) if NANO else (lambda p, n: mix(lin('2b2a36'), lin('8a8798'), .25)); own = dict(nail=nail, kind=K, pad=None if NANO else mat('nose', '3a3340'))
        toes((.070, .490 * y, 1.065), (.16, .15 * y, -1), (1, 0, .16), (0, 1 * y, .12), 1.08, 'hand' + s, sock, [(-.60, .104), (-.20, .130), (.20, .130), (.60, .106)], thumb=.98, **own)
        take(solid(limb([((-.075, .205 * y, .235), (.042, .040, .046)), ((-.02, .208 * y, .135), (.044, .043, .046)), ((.045, .213 * y, .075), (.056, .056, .046))]), .010, 4, .6), 'foot' + s, sock, K, mark=lambda p, n: .30)
        toes((.020, .212 * y, .058), (1, .10 * y, -.02), (0, 1, 0), (0, 0, 1), 1.24, 'foot' + s, sock, [(-.54, .082), (-.18, .114), (.18, .114), (.54, .082)], r=.0315, rise=.014, palm=.055, claw=(.8, .35), foot=True, **own)
        if not NANO:
            sleeve = lambda t, r: mix(mix(NIGHT, SLATE, .35), GREY, .55 * smooth(.35, 1, t)) * (.84 + .16 * r)
            cuff((.068, .486 * y, 1.115), (.1, .1 * y, -1), (0, y, 0), .058, 9, .115, .030, sleeve, [('fore' + s, .55), ('hand' + s, .45)], seed=3)
            cuff((-.060, .205 * y, .250), (.18, 0, -1), (1, 0, 0), .046, 9, .115, .028, sleeve, [('shin' + s, .6), ('foot' + s, .4)], seed=4)
    # ---- eyes ----
    for y in (1, -1):
        if NANO: part(ball((.246, .090 * y, 2.106), (.024, .054, .015), (.36 * -y, 0, .78 * y)), mat('iris', 'ffc04a'), 'eyes')
        else: glare((.226, .0905 * y, 2.106), y, .80, 1.16, 'eyes')
    # ---- a woven belt with a long end, a cord with a moon of bone ----
    if not NANO:
        ring = [V((-.010 + .196 * math.cos(a), .222 * math.sin(a), 1.195 + .012 * math.cos(a))) for a in (i / 40 * math.tau for i in range(41))]
        for dz, r, c in ((.030, .017, 'c4702a'), (0, .020, 'e8a53c'), (-.030, .017, 'c4702a')): part(tube([q + V((0, 0, dz)) for q in ring], r, 8), mat('cloth' if c[0] == 'e' else 'line', c), 'hips')
        for i in range(18):   # woven diamonds, dark on gold
            a = (i + .5) / 18 * math.tau; part(ball((-.010 + .214 * math.cos(a), .240 * math.sin(a), 1.195 + .012 * math.cos(a)), (.004, .013, .013), (.785, 0, a), 4), mat('line', 'c4702a'), 'hips')
        part(ball((.045, .222, 1.175), (.040, .036, .046)), mat('cloth', 'e8a53c'), 'hips')
        for a, b, w, bone in (((.050, .240, 1.160), (.075, .285, 1.00), .040, 'cloth1'), ((.075, .285, 1.01), (.095, .300, .80), .046, 'cloth2')): part(ball(((V(a) + V(b)) / 2), (w, .011, (V(a) - V(b)).length / 2 * 1.12), (.22, .12, 0)), mat('cloth', 'e8a53c'), bone)
        cord = [V((.062 + .252 * math.cos(a), .236 * math.sin(a), 1.80 - .125 * max(0, math.cos(a)) ** 1.4)) for a in (i / 32 * math.tau for i in range(33))]
        part(tube(cord, .0115, 7), mat('line', '7a3b22'), 'chest')
        for y in (1, -1): part(ball((.296, .085 * y, 1.688), (.013, .015, .015)), mat('gem', 'dfeaff'), 'chest')
        moon = [V((.322 + .006 * math.sin(a), .062 * math.cos(a), 1.618 + .062 * math.sin(a))) for a in (math.radians(140 + 260 * i / 20) for i in range(21))]
        part(tube(moon, [.004 + .013 * math.sin(math.pi * i / 20) for i in range(21)], 9), mat('gem', 'dfeaff'), 'chest')
    if NANO:
        # ---- Steelmane: every lock a blade, and plates where a wolf is bitten ----
        cast = lambda p, n: mix(STEEL, SILVER, .25 + .45 * smooth(-.4, .8, n.z)); edge = lambda c, t, sa, p: mix(STEEL, SILVER, .2 + .8 * t)
        o = solid(body, .02, 8, .5); h = solid(HEAD, .016, 4, .5); t = solid(brush, .02, 4, .5); B = dict(near=edge, kind=3, flat=.16)
        grow(o, 46, lambda p, n: .42 * smooth(1.74, 1.78, p.z) * smooth(2.02, 1.97, p.z) * (1 if abs(p.y) < .27 and p.x < .17 else 0), comb, cast, ['chest'], seed=11, lift=.70, wide=.15, gap=.22, bend=.5, droop=.55, **B)
        grow(o, 90, lambda p, n: longs(p, n) * 1.15 if p.z < 1.72 and (abs(p.y) > .3 or p.x < .05) else 0, comb, cast, ALL, seed=4, lift=.42, wide=.17, gap=.34, bend=.4, droop=.4, **B)
        grow(h, 26, lambda p, n: .26 * smooth(2.13, 2.05, p.z) * smooth(.16, .08, p.x) * smooth(.05, .11, abs(p.y)) + .22 * smooth(2.12, 2.18, p.z) * smooth(.045, .02, abs(p.y)) * smooth(.16, .10, p.x), comb, cast, ['head'], seed=6, lift=.55, wide=.16, gap=.22, bend=.4, droop=.35, power=9, **B)
        grow(t, 44, lambda p, n: .30 * smooth(-.25, -.5, p.x) + .10, lambda p, n: V((-1, 0, -.3)), cast, TB, seed=9, lift=.46, wide=.16, gap=.30, bend=.3, droop=.3, power=5, **B)
        for q in (o, h, t): bpy.data.objects.remove(q)
        for s, y in SIDES:
            for i, (d0, lay) in enumerate((((-.06, -.55 * y, .80), 0), ((-.03, -.75 * y, .55), .085))):   # two lames on the shoulder
                take(lathe((-.004, (.275 + lay) * y, 1.755 - lay * 1.15), d0, [(.085, .004), (.078, .06), (.045, .118), (-.02, .155), (-.075, .166), (-.088, .166)], 34, .013), 'arm' + s, cast, 2, mark=None)
            d = V((.09, .085 * y, -.345)); take(lathe(V((-.02, .405 * y, 1.40)) + d * .16, d, [(0, .100), (.02, .112), (.12, .108), (.20, .092), (.225, .098), (.235, .098)], 30, .012), 'fore' + s, cast, 2)
            d = V((-.19, .01 * y, -.405)); take(lathe(V((.115, .195 * y, .64)) + d * .06, d, [(0, .100), (.02, .110), (.14, .102), (.26, .078), (.29, .086), (.30, .086)], 30, .012), 'shin' + s, cast, 2)
            part(ball((.02, .470 * y, 1.262), (.030, .020, .044)), mat('gem', 'ffc04a'), 'fore' + s); part(ball((.0, .425 * y, 1.775), .030), mat('gem', 'ffc04a'), 'arm' + s)
        # a cuirass with a keel down the middle, one plate over each shoulder blade, and a mask from the crown to the nose
        take(solid([((.080, 0, 1.640), (.195, .262, .150)), ((.110, 0, 1.560), (.160, .215, .120)), ((.225, 0, 1.600), (.070, .030, .160), (0, .16, 0)), ((.030, 0, 1.745), (.160, .230, .060))], .0115, 2, .5), ['chest'], cast, 2, 5)
        take(solid(limb([((.030, 0, 2.245), (.060, .050, .030)), ((.130, 0, 2.255), (.060, .062, .026)), ((.225, 0, 2.185), (.050, .046, .022)), ((.310, 0, 2.100), (.050, .034, .018)), ((.392, 0, 2.076), (.030, .024, .014))])[::2], .0075, 2, .55), 'head', cast, 2)
        for y in (1, -1):
            take(solid(limb([((.225, .060 * y, 2.170), (.030, .030, .016)), ((.170, .120 * y, 2.185), (.030, .026, .016)), ((.080, .165 * y, 2.200), (.026, .018, .014))]), .0075, 2, .55), 'head', cast, 2)
            take(solid([((-.115, .100 * y, 1.640), (.095, .105, .140), (0, -.1, -.2 * y))], .0105, 2, .5), ['chest'], cast, 2, 5)
        for z, q in ((1.475, .218), (1.405, .196), (1.335, .182)):   # lames over the belly, each a little smaller
            take(lathe((.004, 0, z), (.05, 0, -1), [(-.030, q - .016), (.0, q), (.052, q - .006), (.066, q + .006)], 44, .012, 1.04), ['spine', 'chest'] if z > 1.45 else ['spine'], cast, 2, 4)
        take(lathe((-.010, 0, 1.255), (0, 0, -1), [(0, .186), (.03, .212), (.10, .232), (.125, .244)], 44, .013, 1.02), ['hips'], cast, 2)
        moon = [V((.312 + .010 * math.sin(a), .066 * math.cos(a), 1.620 + .066 * math.sin(a))) for a in (math.radians(140 + 260 * i / 24) for i in range(25))]
        part(tube(moon, [.005 + .017 * math.sin(math.pi * i / 24) for i in range(25)], 9), mat('gem', 'ffc04a'), 'chest')
else:
    # First stage: more paws and ears than wolf.
    BONES |= {
        'hips': (None, (-.17, 0, .21), (-.03, 0, .23)), 'chest': ('hips', (-.03, 0, .23), (.10, 0, .26)), 'head': ('chest', (.11, 0, .30), (.16, 0, .52)), 'eyes': ('head', (.26, 0, .47), (.36, 0, .47)), 'jaw': ('head', (.23, 0, .375), (.38, 0, .355)),
        'crest': ('head', (.12, 0, .62), (.06, 0, .72)), 'tail1': ('hips', (-.27, 0, .23), (-.37, 0, .30)), 'tail2': ('tail1', (-.37, 0, .30), (-.44, 0, .40)), 'tail3': ('tail2', (-.44, 0, .40), (-.45, 0, .52))}
    for s, y in SIDES: BONES |= {'legF' + s: ('chest', (.10, .115 * y, .19), (.115, .125 * y, .04)), 'legB' + s: ('hips', (-.17, .115 * y, .18), (-.15, .13 * y, .04)), 'ear' + s: ('head', (.09, .12 * y, .60), (.06, .19 * y, .74))}
    GIRTH |= {'hips': .16, 'chest': .17, 'head': .21, 'tail1': .07, 'tail2': .08, 'tail3': .07}
    for s in 'LR': GIRTH |= {'legF' + s: .06, 'legB' + s: .065, 'ear' + s: .05}
    body = [((-.14, 0, .235), (.155, .145, .135)), ((.0, 0, .245), (.150, .135, .13)), ((.10, 0, .285), (.135, .135, .14))]
    for _, y in SIDES: body += limb([((.095, .105 * y, .20), .066), ((.11, .12 * y, .07), .050)]) + limb([((-.17, .105 * y, .19), (.085, .066, .08)), ((-.165, .125 * y, .07), .052)])
    head = [((.155, 0, .475), (.180, .178, .160)), ((.225, .080, .405), (.095, .085, .080)), ((.225, -.080, .405), (.095, .085, .080))] + limb([((.27, 0, .415), (.080, .075, .060)), ((.355, 0, .405), (.048, .050, .042))])
    CB = ['hips', 'chest'] + [b + s for s in 'LR' for b in ('legF', 'legB')]
    def pup(p, n):
        x, y, z = p; ay = abs(y)
        if z > .355 and x > -.02:
            c = mix(GREY * 1.1, SLATE, smooth(.50, .62, z)); c = mix(c, NIGHT, smooth(.045, .015, ay) * smooth(.52, .62, z) * .8); c = mix(c, MILK, smooth(.465, .405, z - max(0, ay - .07) * .4) * smooth(.06, .18, x))
            c = mix(c, NIGHT, smooth(.034, .014, abs((z - .475) - (.27 - x) * .35)) * smooth(.27, .20, x) * smooth(.10, .14, ay) * .8); return mix(c, MILK, smooth(.040, .018, V(((x - .30) * .6, ay - .070, z - .580)).length) * .95)
        c = mix(GREY * 1.1, SLATE, smooth(.05, .9, n.z) * .9); c = mix(c, MILK, smooth(.05, .14, x - ay * .4) * smooth(.12, .20, z)); return mix(c, NIGHT, smooth(.13, .04, z) * .85)
    def pull(p, n):
        s = 1 if p.y > 0 else -1; return V((-1, .7 * s * smooth(.02, .1, abs(p.y)), -.55)) if p.z > .355 and p.x > -.02 else V((-.75, .2 * s, -.7))
    tipped = lambda c, t, ridge, p: mix(c, mix(c, MILK, .28), smooth(.5, 1, t)) * (1 - .18 * smooth(.25, 0, ridge) * smooth(.1, .5, t))
    o = solid(body, .0105, 6, .7); h = solid(head, .0100, 5, .7)
    brush_out(o, 80, lambda p, n: (.115 if p.x > .03 else .085) * smooth(.12, .18, p.z), pull, pup, CB, near=tipped, seed=2, lift=.34, wide=.40, gap=.32)
    brush_out(h, 54, lambda p, n: .125 * smooth(.17, .08, p.x) * smooth(.60, .50, p.z) + .10 * smooth(.055, .02, abs(p.y)) * smooth(.58, .62, p.z), pull, pup, ['head'], near=tipped, seed=4, lift=.40, wide=.38, gap=.30)
    fuzz = lambda p, n: .25 + .55 * smooth(.24, .10, p.x)
    take(o, CB, pup, 0, 6, lambda p, n: .85, 4); take(h, 'head', pup, 0, 6, fuzz)
    take(solid([((.395, 0, .428), (.024, .034, .022)), ((.405, .013, .420), .015), ((.405, -.013, .420), .015)], .006, 3, .7), 'head', lambda p, n: SKIN * .5, 1, mark=lambda p, n: 0)
    take(solid(limb([((.23, 0, .370), (.055, .060, .026)), ((.33, 0, .362), (.036, .034, .018))]), .0075, 4, .6), 'jaw', lambda p, n: MILK * .97, 0, mark=lambda p, n: .1)
    part(ball((.300, 0, .377), (.060, .030, .008)), mat('mouth', '6a2338'), 'jaw'); part(ball((.315, 0, .382), (.045, .018, .006)), mat('tongue', 'e0808c'), 'jaw')
    for y in (1, -1): part(tube([(.350, .022 * y, .386), (.351, .022 * y, .374), (.349, .021 * y, .364)], [.006, .0045, .001], 7), mat('teeth', 'fffaf0'), 'head')
    for s, y in SIDES:   # one ear stands, the other has not decided yet
        a, b, c = V((.095, .105 * y, .600)), V((.090, .155 * y, .690)), V((.060, .195 * y, .795)) if y < 0 else V((.165, .215 * y, .690))
        shell = lambda p, n, inside, u, t: mix(SAND * .62, NIGHT, max(smooth(.72, .97, abs(u)), smooth(.75, .95, t))) if inside else mix(SLATE, NIGHT, smooth(.45, .9, t))
        ear((a, b, c), (.25, y, 0) if y > 0 else (-.25, 1, 0), (1, .25 * y, .05), .072, .036, .016, 'ear' + s, shell, 0)
        for b_, x, w in (('legF', .105, .125), ('legB', -.155, .132)): paw((x - .01, w * y, .040), (1, .12 * y, -.02), (0, 1, 0), (0, 0, 1), .70, b_ + s, lambda p, n: mix(NIGHT, SLATE, smooth(-.3, .9, n.z) * .6), [(-.5, .058), (0, .080), (.5, .058)], 0, (.55, .35), False)
    TB = ['hips', 'tail1', 'tail2', 'tail3']; t = solid(limb([((-.25, 0, .22), .045), ((-.36, 0, .30), .052), ((-.44, 0, .40), .060), ((-.45, 0, .50), .030)]), .0100, 4, .7)
    tail = lambda p, n: mix(mix(GREY, SLATE, smooth(.3, -.6, n.x)), MILK, smooth(.44, .50, p.z))
    brush_out(t, 40, lambda p, n: .125 * smooth(.24, .32, p.z), lambda p, n: V((-.45, .1 * (1 if p.y > 0 else -1), 1)), tail, TB, near=tipped, seed=8, lift=.34, wide=.40, gap=.30, power=5); take(t, TB, tail, 0, 5, lambda p, n: .8, 3)
    for y in (1, -1): eye((.292, .096 * y, .478), y, .58, 1.30, 'eyes')
    ring = [V((.105 + .150 * math.cos(a), .150 * math.sin(a), .335 - .055 * math.cos(a))) for a in (i / 32 * math.tau for i in range(33))]
    part(tube(ring, .015, 8), mat('cloth', 'e8a53c'), 'chest'); part(ball((.262, 0, .262), (.018, .030, .030)), mat('gem', 'dfeaff'), 'chest')
finish(NAME)
