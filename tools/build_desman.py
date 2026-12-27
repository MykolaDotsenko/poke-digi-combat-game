"""Builds Vykhluna, the desman from under the ice, as a rigged GLB.  Needs: pip install bpy

Usage: python tools/build_desman.py -- vykhluna|vykhluna3|khliupka
Colour comes with each point. uv.y = what the skin is: 0 fur, 1 bare skin and horn, 2 nanotech plate, 3 bell metal, 4 scales of the tail.
uv.x = distance from the middle of the nearest ripple mark (0..1, 1 = none); on bells how far down the bell.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beast_kit import *
from beast_style import comb as brush_out, cuff, lock, paw as toes

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3'); CUB = NAME == 'khliupka'
begin()
NUT, DEEP, SILVER, ROSE, TAIL, PEARL, WINE = map(lin, ('8a4632', '4c2430', 'efe9f2', 'd98f9b', '6d4a5a', 'ffc2de', '2e1a2a'))
STEEL, NIGHT, BELL, GLOW = map(lin, ('6a5a78', '1c1526', 'd8bccb', 'ffd0e8'))
SIDES = (('L', 1), ('R', -1))



def lid(e, y, turn, k, bone):
    """A heavy upper lid: it hears better than it sees."""
    f = V((math.cos(turn), math.sin(turn) * y, 0)); take(solid([(V(e) - f * .006 * k + V((0, 0, .058 * k)), (.034 * k, .054 * k, .0125 * k), (-.26 * y, .30, turn * y))], .0055, 2, .6), bone, lambda p, n: mix(NUT, SILVER, .16), 1)


def ripples(spots):
    return lambda p, n: min([1] + [(p - V(c)).length / r for c, r in spots])


def paw(at, fwd, side, out, k, bone, skin, nail, fingers, kind=1, claw=3):
    """A swimmer's paw: a broad palm, long fingers and a web between them."""
    at, fwd, side, out = V(at), V(fwd).normalized(), V(side).normalized(), V(out).normalized(); tips = []
    palm = [(at + fwd * .05 * k, .058 * k), (at + fwd * .10 * k + side * .035 * k, .045 * k), (at + fwd * .10 * k - side * .035 * k, .045 * k)]
    for a, l in fingers:
        d = (fwd * math.cos(a) + side * math.sin(a)).normalized(); r = at + fwd * .09 * k + side * math.sin(a) * .075 * k; t = r + d * l * k; tips.append((r, t, d))
        palm += limb([(r, .030 * k), ((r + t) / 2 + out * .012 * k, .027 * k), (t, .021 * k)])
    for (r, t, _), (q, s, _) in zip(tips, tips[1:]):   # the web: thin, drawn in between two fingertips
        for u in (.25, .5, .75):
            for v in (.15, .35, .55, .72 - .12 * math.sin(u * math.pi)): palm.append(((r.lerp(t, v)).lerp(q.lerp(s, v), u) - out * .006 * k, .017 * k))
    take(solid(palm, .011 * k, 4, .55), bone, skin, kind)
    for r, t, d in tips: take(solid(limb([(t - d * .012 * k, .016 * k), (t + d * .035 * k - out * .008 * k, .011 * k), (t + d * .072 * k - out * .026 * k, .003)]), .007, 1, .35), bone, nail, claw)


if not CUB:
    BONES |= {
        'hips': (None, (-.02, 0, .84), (-.01, 0, .98)), 'spine': ('hips', (-.01, 0, .98), (.0, 0, 1.16)), 'chest': ('spine', (.0, 0, 1.16), (.03, 0, 1.44)), 'head': ('chest', (.04, 0, 1.47), (.10, 0, 1.76)),
        'jaw': ('head', (.17, 0, 1.56), (.40, 0, 1.52)), 'eyes': ('head', (.20, 0, 1.70), (.30, 0, 1.70)), 'crest': ('head', (.04, 0, 1.82), (-.14, 0, 1.94)),
        'nose1': ('head', (.32, 0, 1.615), (.47, 0, 1.592)), 'nose2': ('nose1', (.47, 0, 1.592), (.63, 0, 1.572)),
        'tail1': ('hips', (-.22, 0, .80), (-.50, 0, .56)), 'tail2': ('tail1', (-.50, 0, .56), (-.84, 0, .36)), 'tail3': ('tail2', (-.84, 0, .36), (-1.18, 0, .30)),
        'wake1': ('chest', (-.06, 0, 1.40), (-.26, 0, 1.52)), 'wake2': ('head', (.08, 0, 1.83), (.04, 0, 1.98)),
        'cloth1': ('chest', (.255, 0, 1.36), (.31, 0, 1.24)), 'cloth2': ('cloth1', (.31, 0, 1.24), (.335, 0, 1.12)),
    }
    for s, y in SIDES:
        BONES |= {'arm' + s: ('chest', (0, .245 * y, 1.355), (.02, .405 * y, 1.10)), 'fore' + s: ('arm' + s, (.02, .405 * y, 1.10), (.07, .505 * y, .84)), 'hand' + s: ('fore' + s, (.07, .505 * y, .84), (.10, .55 * y, .66)),
                  'leg' + s: ('hips', (0, .155 * y, .80), (.055, .19 * y, .46)), 'shin' + s: ('leg' + s, (.055, .19 * y, .46), (-.02, .20 * y, .125)), 'foot' + s: ('shin' + s, (-.02, .20 * y, .125), (.20, .215 * y, .03))}
    GIRTH |= {'hips': .30, 'spine': .31, 'chest': .27, 'head': .20, 'jaw': .055, 'nose1': .065, 'nose2': .05, 'tail1': .09, 'tail2': .08, 'tail3': .07}
    for s in 'LR': GIRTH |= {'arm' + s: .105, 'fore' + s: .085, 'hand' + s: .075, 'leg' + s: .155, 'shin' + s: .095, 'foot' + s: .09}

    slim = .93 if NANO else 1
    trunk = [((-.03, 0, .86), (.235, .252, .19)), ((.0, 0, .98), (.258, .262, .21)), ((.02, 0, 1.12), (.246, .256, .20)), ((.015, 0, 1.26), (.220, .252, .17)), ((.01, 0, 1.38), (.185, .230, .13)), ((.045, 0, 1.49), (.165, .165, .14))]
    body = [(c, tuple(v * slim for v in q)) for c, q in limb(trunk)][::2]
    body += [((.075, 0, 1.675), (.215, .205, .180)), ((.02, 0, 1.70), (.170, .178, .155)), ((.165, 0, 1.70), (.135, .145, .125))]
    for _, y in SIDES:
        body += [((.150, .095 * y, 1.60), (.115, .095, .085)), ((-.045, .155 * y, 1.77), (.035, .055, .058))]   # cheeks, ears that hardly show
        body += limb([((0, .235 * y, 1.355), .125), ((.02, .405 * y, 1.10), .082), ((.05, .47 * y, .94), .070), ((.07, .505 * y, .84), .054)])
        body += limb([((-.01, .148 * y, .80), (.168, .138, .165)), ((.030, .172 * y, .63), (.130, .106, .13)), ((.056, .19 * y, .48), .086), ((.014, .197 * y, .29), .062), ((-.02, .20 * y, .14), .054)])
    snout = limb([((.22, 0, 1.635), (.10, .105, .085)), ((.33, 0, 1.612), (.075, .083, .066)), ((.46, 0, 1.592), (.050, .056, .046)), ((.60, 0, 1.572), (.033, .039, .031))])
    spots = [((.02, .385 * y, 1.345), .185) for y in (1, -1)] + [((-.08, .315 * y, .88), .215) for y in (1, -1)] + [((.10, 0, 1.86), .115)]
    rings = ripples(spots); marks = lambda p, n: 1 if abs(p.y) > .345 and p.z < 1.15 else rings(p, n)   # the ring on the hip stays off the forearm beside it
    ALL = ['hips', 'spine', 'chest', 'head', 'nose1', 'nose2', 'jaw'] + [b + s for s in 'LR' for b in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')]

    def fur(p, n):
        x, y, z = p; back = mix(NUT, DEEP, smooth(.05, -.25, x) * .75); c = back
        belly = smooth(.02, .16, x - abs(y) * .55) * smooth(.60, .74, z) * smooth(1.60, 1.50, z)                        # silver from the chin to the lap
        c = mix(c, SILVER, belly * smooth(.1, .55, n.x + .15))
        if abs(y) < .24 and z > 1.45: c = mix(c, SILVER, smooth(1.625, 1.565, z) * smooth(.04, .14, x)); c = mix(c, mix(SILVER, PEARL, .3), smooth(.075, .035, V((x - .205, abs(y) - .115, z - 1.775)).length) * .85)   # chin, and a pale brow over each eye
        if abs(y) < .26 and z > 1.45: c = mix(c, DEEP, smooth(.12, .05, V((x - .235, abs(y) - .115, z - 1.695)).length) * .8)                                          # a dark mask for the eyes
        c = mix(c, DEEP * .8, .75 * smooth(.30, .50, x) * smooth(-.1, .6, n.z) * (1 if abs(y) < .1 and z > 1.45 else 0)); c = mix(c, ROSE * .85, smooth(.545, .610, x) * smooth(1.45, 1.5, z) * (1 if abs(y) < .1 else 0))
        if abs(y) > .33: c = mix(c, DEEP, smooth(1.12, .88, z))
        elif z < .5: c = mix(c, DEEP, smooth(.5, .2, z))
        return c
    plate = lambda p, n: mix(NIGHT, STEEL, .25 + .35 * smooth(-.2, .8, n.x) + .2 * smooth(0, 1, n.z))
    o = solid(body + snout, .0125, 12, .5)
    if not NANO:   # wet fur gathers into points: at the cheeks, the elbows, the hips and along the edge of the silver bib
        def longs(p, n):
            x, y, z = p; ay = abs(y); back = -n.x; out = n.y * (1 if y > 0 else -1)
            if z > 1.50 and ay < .28: return .16 * smooth(1.74, 1.66, z) * smooth(.16, .06, x) * smooth(.10, .15, ay)
            if ay > .30 and z > .88: return .15 * smooth(.25, .8, back) * smooth(.86, .94, z) + .13 * smooth(.3, .8, out) * smooth(1.10, 1.02, z)
            if z > 1.36: return .19 * smooth(.25, .75, abs(n.x)) * smooth(1.52, 1.46, z)
            if z > .62: return .15 * smooth(.35, .8, back) + (.16 * smooth(.35, .8, n.x) * smooth(1.02, .94, z) if z > .76 else 0)
            return .12 * smooth(.35, .8, back) * smooth(.34, .44, z)
        def way(p, n):
            x, y, z = p; s = 1 if y > 0 else -1; ay = abs(y)
            if z > 1.50 and ay < .28: return V((-1, .6 * s, -.45))
            if ay > .28 and z > .85: return V((-.35, .25 * s, -1))
            return V((-.40 if x < .04 else .12, .22 * s * smooth(0, .12, ay), -1))
        wet = lambda c, t, ridge, p: mix(c, mix(c, SILVER, .22), smooth(.55, 1, t)) * (1 - .22 * smooth(.25, 0, ridge) * smooth(.1, .5, t))
        brush_out(o, 190, longs, way, fur, ALL, near=wet, seed=5, lift=lambda p, n: .16 if n.x > .3 else .28, wide=.34, gap=.30, fall=.45, kind=0, mark=1)
    take(o, ALL, plate if NANO else fur, 2 if NANO else 0, 6, marks, 5)
    skin = plate if NANO else lambda p, n: mix(ROSE * .72, ROSE, smooth(-.3, .7, n.x))
    # ---- nose: two round nostrils that never rest ----
    tip = lin('6e2438')
    take(solid([((.632, 0, 1.572), (.030, .042, .035)), ((.648, .019, 1.577), (.025, .026, .028)), ((.648, -.019, 1.577), (.025, .026, .028)), ((.644, 0, 1.553), (.020, .020, .018))], .0055, 3, .7), 'nose2', (lambda p, n: BELL) if NANO else (lambda p, n: mix(tip * .7, mix(tip, ROSE, .45), smooth(.2, .95, n.z))), 1)
    for y in (1, -1): part(ball((.6665, .0215 * y, 1.575), (.0065, .0085, .0100), (0, 0, .35 * y)), mat('dark', '1a1018'), 'nose2')
    # ---- jaw, front teeth ----
    take(solid(limb([((.17, 0, 1.555), (.085, .085, .045)), ((.30, 0, 1.535), (.06, .052, .030)), ((.40, 0, 1.532), .022)]), .010, 4, .6), 'jaw', plate if NANO else lambda p, n: SILVER * .95, 2 if NANO else 0)
    part(ball((.315, 0, 1.553), (.085, .036, .012)), mat('mouth', '7a2440'), 'jaw')
    for y in (1, -1): part(ball((.405, .013 * y, 1.553), (.010, .012, .028)), mat('teeth', 'fff4ea'), 'head')
    # ---- tail: flat like an oar, scaled ----
    oar = limb([((-.16, 0, .86), (.12, .13, .13)), ((-.36, 0, .67), (.08, .078, .115)), ((-.50, 0, .56), (.07, .058, .120)), ((-.68, 0, .44), (.06, .046, .130)), ((-.86, 0, .36), (.06, .038, .125)), ((-1.04, 0, .32), (.05, .030, .095)), ((-1.18, 0, .30), (.03, .018, .040))])
    def oarskin(p, n): return mix(mix(DEEP, TAIL, smooth(-.2, -.42, p.x)), ROSE, smooth(.45, .95, abs(n.z)) * smooth(-.45, -.7, p.x) * .8)
    take(solid(oar, .0135, 5, .6), ['hips', 'tail1', 'tail2', 'tail3'], plate if NANO else oarskin, 2 if NANO else 4, 5, ripples([((-.86, 0, .36), .001)]), 3)
    # ---- paws ----
    nail = (lambda p, n: GLOW) if NANO else (lambda p, n: mix(SILVER, PEARL, .5))
    for s, y in SIDES:
        own = dict(nail=nail, nailkind=2 if NANO else 1, kind=2 if NANO else 1, mark=0, web=1, r=.027, palm=.050, dark=.74, spread_=.85)
        toes((.07, .505 * y, .85), (.16, .22 * y, -1), (1, 0, .16), (0, 1 * y, .22), 1.10, 'hand' + s, skin, [(-.62, .112), (-.21, .142), (.21, .142), (.60, .114)], spread=.068, **own)
        toes((-.035, .20 * y, .052), (1, .16 * y, -.02), (0, 1, 0), (0, 0, 1), 1.34, 'foot' + s, skin, [(-.56, .118), (-.19, .152), (.19, .152), (.56, .118)], spread=.066, foot=True, **own)
        if not NANO:
            sleeve = lambda t, r: mix(DEEP, NUT, .35 + .5 * smooth(.3, 1, t)) * (.84 + .16 * r)
            cuff((.068, .500 * y, .890), (.12, .2 * y, -1), (0, y, 0), .062, 10, .105, .030, sleeve, [('fore' + s, .55), ('hand' + s, .45)], kind=0, mark=1, seed=3)
            cuff((-.022, .200 * y, .150), (.05, 0, -1), (1, 0, 0), .058, 10, .100, .030, sleeve, [('shin' + s, .6), ('foot' + s, .4)], kind=0, mark=1, seed=4)
    # ---- tuft on the crown ----
    if not NANO:
        for a, l, x in ((-.42, .15, .05), (-.05, .23, .09), (.36, .17, .06), (-.22, .19, .01), (.20, .20, .01), (.02, .16, -.04)):
            b = V((x, a * .12, 1.810)); lock((b, b + V((.015, a * .05, l * .55)), b + V((-.06, a * .16, l * .95)), b + V((-.17, a * .24, l * .80))), (-.3, a, 1), .034, lambda t, r: mix(DEEP, NUT, .25 + .6 * t) * (.8 + .2 * r), [('crest', 1)], kind=0, mark=1)
    # ---- eyes: small, pale, always a little surprised ----
    for y in (1, -1):
        r = (0, 0, .62 * y); f = V((math.cos(.62), math.sin(.62) * y, 0)); e = V((.236, .112 * y, 1.695))
        if NANO: part(ball(V((.262, .108 * y, 1.685)) , (.030, .062, .021), r), mat('iris', 'ffc4e4'), 'eyes')
        else: orb(e + f * .024, y, .62, (.024, .050, .054), 'ff8cc6', k=1.42, inn=.003, iris=(.86, .88)); lid(e + f * .012, y, .62, 1.42, 'head')
    if not NANO:
        for y in (1, -1):   # whiskers
            for i, (z, l, up) in enumerate(((1.60, .20, .06), (1.585, .23, -.01), (1.57, .19, -.08))):
                b = V((.42 - .035 * i, .056 * y, z)); part(tube([b, b + V((.03, l * .5 * y, up * .6)), b + V((-.02, l * y, up))], [.0045, .0032, .0012], 5), mat('line', 'f4e6ee'), 'nose1')
    # ---- the stone on which the Core once lay, on a red cord ----
    if not NANO:
        cord = [V((.03 + .235 * math.cos(a), .215 * math.sin(a), 1.445 - .085 * max(0, math.cos(a)) ** 1.5)) for a in (i / 32 * math.tau for i in range(33))]
        part(tube(cord, .0125, 7), mat('cloth', 'd3263a'), 'chest'); part(tube([(.262, 0, 1.362), (.288, .004, 1.30), (.300, 0, 1.235)], .0115, 7), mat('cloth', 'd3263a'), 'cloth1')
        part(ball((.318, 0, 1.165), (.034, .083, .077), (0, -.18, 0), 26), mat('nose', '77707f'), 'cloth2')
        for r in (.018, .040): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.0055, major_segments=22, minor_segments=6, location=(.3505 - r * .10, 0, 1.171), rotation=(0, math.pi / 2 - .18, 0)); part(bpy.context.object, mat('gem', 'ffb0d8'), 'cloth2')
    # ---- pearls that rise from the fur when she wakes ----
    for y in (1, -1):
        for x, w, z, r in ((-.02, .19, 1.505, .052), (-.11, .13, 1.52, .043), (-.17, .055, 1.515, .035)): part(ball((x, w * y, z), r), mat('gem', 'ffc6e4'), 'wake1')
    for y, r in ((0, .04), (.062, .028), (-.062, .028)): part(ball((.12 - abs(y), y, 1.885 - abs(y) * .3), r), mat('gem', 'ffc6e4'), 'wake2')
    if NANO:
        cast = lambda p, n: BELL * (.82 + .18 * smooth(-.5, .8, n.z)); big = (1.0, .92)
        take(lathe((0, 0, 0), (0, 0, 1), [(1.475, .165), (1.455, .215), (1.40, .262), (1.30, .292), (1.16, .312), (1.02, .335), (.90, .37), (.81, .425), (.765, .468), (.745, .468)], 56, .016, .96), ['hips', 'spine', 'chest'], cast, 3, 3)
        for s, y in SIDES:
            take(lathe((.0, .235 * y, 1.415), (-.05, -.80 * y, .60), [(.075, .004), (.070, .055), (.045, .105), (-.01, .140), (-.08, .160), (-.135, .195), (-.150, .195)], 36, .014), 'arm' + s, cast, 3)
            d = V((.05, .10 * y, -.26)); take(lathe(V((.02, .405 * y, 1.10)) + d * .1, d, [(0, .098), (.03, .108), (.12, .112), (.18, .128), (.225, .160), (.24, .160)], 32, .013), 'fore' + s, cast, 3)
            d = V((-.075, .01 * y, -.335)); take(lathe(V((.055, .19 * y, .46)) + d * .02, d, [(0, .118), (.03, .124), (.15, .110), (.23, .122), (.285, .158), (.30, .158)], 32, .013), 'shin' + s, cast, 3)
            part(ball((.0, .42 * y, 1.445), .034), mat('gem', 'ffc6e4'), 'arm' + s)
        take(lathe((-.005, 0, 1.70), (-.34, 0, 1), [(.225, .004), (.220, .06), (.195, .125), (.13, .185), (.05, .212), (.0, .222), (-.045, .25), (-.06, .25)], 44, .014, .94), 'head', cast, 3)
        take(solid(limb([((-1.10, 0, .31), .03), ((-1.20, 0, .30), .035), ((-1.27, 0, .30), .095)]), .012, 3, .6), 'tail3', cast, 3, mark=lambda p, n: smooth(-1.36, -1.10, p.x))   # the clapper
        part(ball((.325, 0, 1.24), (.022, .052, .052)), mat('gem', 'ffc6e4'), 'chest')
else:
    # First stage: a wet mitten with a nose.
    neck, k = (.10, 0, .30), 1
    BONES |= {
        'hips': (None, (-.17, 0, .19), (-.03, 0, .21)), 'chest': ('hips', (-.03, 0, .21), (.10, 0, .24)), 'head': ('chest', (.10, 0, .28), (.15, 0, .50)), 'eyes': ('head', (.25, 0, .46), (.35, 0, .46)), 'jaw': ('head', (.24, 0, .335), (.42, 0, .32)),
        'crest': ('head', (.10, 0, .60), (.02, 0, .70)), 'nose1': ('head', (.33, 0, .385), (.43, 0, .375)), 'nose2': ('nose1', (.43, 0, .375), (.53, 0, .37)),
        'tail1': ('hips', (-.27, 0, .17), (-.40, 0, .14)), 'tail2': ('tail1', (-.40, 0, .14), (-.54, 0, .13)), 'tail3': ('tail2', (-.54, 0, .13), (-.68, 0, .14))}
    for s, y in SIDES:
        BONES |= {'legF' + s: ('chest', (.10, .135 * y, .17), (.13, .15 * y, .04)), 'legB' + s: ('hips', (-.17, .14 * y, .15), (-.13, .155 * y, .04)), 'ear' + s: ('head', (.05, .15 * y, .54), (.03, .20 * y, .62))}
    GIRTH |= {'hips': .19, 'chest': .18, 'head': .20, 'nose1': .055, 'nose2': .04, 'tail1': .06, 'tail2': .06, 'tail3': .05}
    for s in 'LR': GIRTH |= {'legF' + s: .062, 'legB' + s: .068, 'ear' + s: .04}
    body = [((-.13, 0, .23), (.20, .185, .17)), ((.03, 0, .25), (.165, .165, .155)), ((.15, 0, .455), (.195, .19, .175)), ((.22, .09, .40), (.10, .09, .08)), ((.22, -.09, .40), (.10, .09, .08))]
    for _, y in SIDES: body += [((.10, .13 * y, .13), (.07, .06, .10)), ((-.16, .135 * y, .12), (.085, .068, .10)), ((.05, .165 * y, .575), (.030, .042, .045))]
    body += limb([((.28, 0, .400), (.075, .080, .060)), ((.37, 0, .385), (.046, .051, .039)), ((.50, 0, .372), (.026, .030, .024))])
    spots = [((-.17, .185 * y, .27), .13) for y in (1, -1)] + [((.17, 0, .635), .08)]
    def fluff(p, n):
        x, y, z = p; c = mix(NUT * 1.12, DEEP, smooth(.0, -.3, x) * .5); c = mix(c, SILVER, smooth(.02, .14, x - abs(y) * .5) * smooth(.33, .24, z) * smooth(.1, .5, n.x + .2)); c = mix(c, SILVER, smooth(.405, .35, z) * smooth(.12, .24, x))
        c = mix(c, mix(SILVER, PEARL, .3), smooth(.06, .025, V((x - .27, abs(y) - .10, z - .565)).length) * .85); c = mix(c, DEEP, smooth(.115, .06, V((x - .31, abs(y) - .105, z - .475)).length) * .7)
        return mix(mix(c, ROSE * .85, smooth(.455, .505, x)), DEEP, smooth(.12, .04, z) * .6)
    take(solid(body, .0105, 6, .7), list(BONES)[:3] + ['nose1', 'nose2'] + [b + s for s in 'LR' for b in ('legF', 'legB', 'ear')], fluff, 0, 6, ripples(spots), 5)
    take(solid([((.524, 0, .373), (.024, .033, .028)), ((.536, .015, .377), (.020, .020, .022)), ((.536, -.015, .377), (.020, .020, .022))], .005, 3, .7), 'nose2', lambda p, n: mix(lin('6e2438') * .7, mix(lin('6e2438'), ROSE, .45), smooth(.2, .95, n.z)), 1)
    for y in (1, -1): part(ball((.5515, .0165 * y, .376), (.005, .0066, .0076), seg=10), mat('dark', '1a1018'), 'nose2')
    take(solid(limb([((.22, 0, .345), (.06, .065, .032)), ((.32, 0, .330), (.045, .038, .022))]), .008, 4, .6), 'jaw', lambda p, n: SILVER * .95, 0)
    part(ball((.31, 0, .345), (.06, .028, .009)), mat('mouth', '7a2440'), 'jaw')
    for y in (1, -1): part(ball((.365, .010 * y, .345), (.007, .009, .018), seg=10), mat('teeth', 'fff4ea'), 'head')
    take(solid(limb([((-.24, 0, .185), (.08, .085, .075)), ((-.36, 0, .15), (.05, .050, .062)), ((-.52, 0, .135), (.045, .032, .068)), ((-.64, 0, .135), (.035, .022, .050)), ((-.70, 0, .14), (.02, .012, .022))]), .0095, 4, .6), ['hips', 'tail1', 'tail2', 'tail3'],
         lambda p, n: mix(mix(DEEP, TAIL, smooth(-.26, -.38, p.x)), ROSE, smooth(.45, .95, abs(n.z)) * smooth(-.36, -.5, p.x) * .8), 4, 5, None, 3)
    for s, y in SIDES:
        for b, x, w in (('legF', .085, .15), ('legB', -.18, .158)): paw((x, w * y, .030), (1, .2 * y, 0), (0, 1, 0), (0, 0, 1), .66, b + s, lambda p, n: mix(ROSE * .75, ROSE, smooth(-.2, .8, n.z)), lambda p, n: mix(SILVER, PEARL, .5), [(-.5, .11), (0, .145), (.5, .11)], 1, 1)
    for a, l in ((-.4, .11), (0, .16), (.4, .11)):
        b = V((.13, a * .08, .605)); take(solid(limb([(b, .026), (b + V((-.03, a * .08, l * .55)), .019), (b + V((-.10, a * .18, l * .85)), .003)]), .007, 2, .6), 'crest', lambda p, n: mix(DEEP, NUT, .5), 0)
    for y in (1, -1):
        a = .60; f = V((math.cos(a), math.sin(a) * y, 0)); orb(V((.302, .108 * y, .470)) + f * .012, y, a, (.025, .050, .054), 'ff8cc6', k=1.12, inn=.003, iris=(.86, .88)); lid((.302, .108 * y, .470), y, a, 1.12, 'head')
        for i, (z, l, up) in enumerate(((.39, .13, .05), (.375, .15, -.01))): b = V((.41 - .03 * i, .046 * y, z)); part(tube([b, b + V((.02, l * .5 * y, up * .6)), b + V((-.02, l * y, up))], [.0032, .0024, .001], 5), mat('line', 'f4e6ee'), 'nose1')
finish(NAME)
