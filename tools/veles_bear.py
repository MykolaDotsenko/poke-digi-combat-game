"""The bear Veles turns into: a metre and a half at the shoulder, two and a half when it stands up. Run by build_veles.py.
It keeps what is his: the beard with its green end, the amber, and a small wood that grows on its back.
"""
import random
from god_kit import *

random.seed(5); r_ = lambda k: (random.random() - .5) * 2 * k
PELT, UMBER, TAWNY, MUZZLE, BEARD, ASH, MOSS, DEEP, CLAW, BONE, CAP = map(lin, ('5f3a22', '26160c', '9a6a3c', 'b88a5a', 'cdc8ba', '6c675c', '8fb042', '3f5c22', '241c22', 'eadfbe', 'a2562a'))
BONES.update({'hips': (None, (-.62, 0, .98), (-.25, 0, 1.03)), 'chest': ('hips', (-.25, 0, 1.03), (.36, 0, 1.12)), 'neck': ('chest', (.36, 0, 1.12), (.70, 0, 1.20)), 'head': ('neck', (.70, 0, 1.20), (1.16, 0, 1.12)), 'jaw': ('head', (.80, 0, 1.08), (1.12, 0, 1.00)), 'eyes': ('head', (.92, 0, 1.25), (1.1, 0, 1.25)),
              'beard': ('jaw', (.98, 0, .98), (.96, 0, .66)), 'tail1': ('hips', (-.84, 0, 1.0), (-.98, 0, .92))})
for s, y in SIDES:
    BONES.update({'arm' + s: ('chest', (.30, .23 * y, 1.00), (.24, .27 * y, .60)), 'fore' + s: ('arm' + s, (.24, .27 * y, .60), (.30, .27 * y, .20)), 'paw' + s: ('fore' + s, (.30, .27 * y, .20), (.46, .27 * y, .06)),
                  'leg' + s: ('hips', (-.60, .20 * y, .92), (-.50, .25 * y, .52)), 'shin' + s: ('leg' + s, (-.50, .25 * y, .52), (-.66, .25 * y, .16)), 'foot' + s: ('shin' + s, (-.66, .25 * y, .16), (-.44, .25 * y, .05))})
GIRTH.update({'hips': .36, 'chest': .40, 'neck': .27, 'head': .22, 'jaw': .08, 'tail1': .08})
for s in 'LR': GIRTH.update({'arm' + s: .17, 'fore' + s: .13, 'paw' + s: .12, 'leg' + s: .19, 'shin' + s: .12, 'foot' + s: .12})
def hide(p, n):
    c = mix(mix(UMBER, PELT, smooth(-.7, .5, n.z + .15 * n.x)), TAWNY, .30 * smooth(.4, 1, n.z)); c = mix(c, UMBER, .6 * smooth(.45, .15, p.z)); return mix(c, MUZZLE, smooth(.98, 1.10, p.x) * smooth(.9, 1.0, p.z))
body = limb([((-.66, 0, .98), (.27, .29, .31)), ((-.30, 0, .98), (.33, .33, .35)), ((.08, 0, 1.03), (.35, .345, .38)), ((.36, 0, 1.10), (.27, .29, .33)), ((.60, 0, 1.17), (.22, .225, .235))]) + [((.20, 0, 1.36), (.26, .20, .14))]
for y in (1, -1):
    body += limb([((.30, .22 * y, 1.00), (.17, .13, .20)), ((.24, .27 * y, .62), .125), ((.29, .27 * y, .26), .100), ((.31, .27 * y, .15), .105)]) + limb([((-.60, .19 * y, .90), (.21, .14, .22)), ((-.50, .25 * y, .55), .135), ((-.64, .25 * y, .22), .088), ((-.62, .25 * y, .12), .092)])
    body += [((.40, .27 * y, .085), (.145, .115, .075)), ((-.52, .25 * y, .075), (.165, .105, .068))]
take(solid(body, .020, 5, .5), ['hips', 'chest', 'neck', 'tail1'] + [b + s for s in 'LR' for b in ('arm', 'fore', 'paw', 'leg', 'shin', 'foot')], hide, kind(9, lambda p: (abs(math.atan2(p.y, p.z - .9)) * 1.3) % 1), 5, lambda p, n: .4, 2)
hd = [((.80, 0, 1.225), (.185, .190, .175)), ((.74, 0, 1.15), (.17, .200, .16))] + limb([((.94, 0, 1.17), (.12, .120, .095)), ((1.10, 0, 1.14), (.095, .088, .066)), ((1.20, 0, 1.135), (.050, .066, .046))])
for y in (1, -1): hd += [((.70, .165 * y, 1.40), (.045, .070, .075)), ((.92, .075 * y, 1.285), (.070, .048, .038)), ((.82, .150 * y, 1.13), (.10, .070, .10))]
take(solid(hd, .0135, 4, .5), ['head', 'neck'], hide, kind(9, lambda p: (p.y * 3) % 1), 6, lambda p, n: .4)
take(solid(limb([((.84, 0, 1.050), (.10, .100, .045)), ((1.02, 0, 1.030), (.085, .070, .034)), ((1.13, 0, 1.035), (.035, .045, .024))]), .010, 3, .5), 'jaw', hide, kind(9, lambda p: (p.y * 3) % 1), mark=lambda p, n: .4)
part(ball((1.245, 0, 1.165), (.034, .050, .032)), mat('dark', '1b1420'), 'head'); part(ball((1.00, 0, 1.066), (.13, .058, .014)), mat('mouth', 'a33a3a'), 'jaw')
for y in (1, -1):
    eye((.948, .092 * y, 1.232), y, .62, 1.05, 'a8e04a'); part(ball((.725, .180 * y, 1.40), (.024, .040, .046)), mat('mouth', '8a5040'), 'head')
    for x, yy, l, b, z in ((1.175, .046, .080, 'head', 1.100), (1.09, .064, .036, 'head', 1.088), (1.03, .070, .032, 'head', 1.085), (1.120, .036, -.062, 'jaw', 1.040), (1.05, .052, -.030, 'jaw', 1.048)): take(solid(limb([((x, yy * y, z), .015), ((x + .006, yy * y, z - l * .6), .0105), ((x + .002, yy * y, z - l), .002)]), .0065, 1, .7), b, lambda p, n: BONE, kind(7), mark=lambda p, n: .5)
aged = lambda p, n: mix(mix(ASH, BEARD, smooth(-.75, .55, n.z + .45 * n.x)), MOSS, .85 * smooth(.84, .70, p.z))
rope = []
for i in range(7): a = (i - 3) / 3; l = .40 - .16 * abs(a) + (.05 if i % 2 else 0); rope.append([((1.01 - .12 * abs(a), .070 * a, 1.015), .032), ((1.04 - .13 * abs(a), .088 * a, 1.0 - l * .35), .045), ((1.03 - .12 * abs(a), .070 * a, 1.0 - l * .7), .034), ((1.0 - .10 * abs(a), .045 * a, 1.0 - l), .003)])
locks(rope, ['jaw', 'beard'], aged, .013, 2, .5, 5); gilt(tube([(1.015 + .052 * math.cos(b), .058 * math.sin(b), .775) for b in (i / 22 * math.tau for i in range(23))], .013, 8), 'beard', 'd98a3a')
# ---- fur ----
def coat(v, i): return mix(mix(UMBER, PELT, .30 + .4 * ((i * .37) % 1)), TAWNY, (.10 + .55 * ((i * .71) % 1) ** 2) * v ** 1.5)
fur = []
def shell(n, c, r, a0, long, wide, back=(-1, 0, -.35), keep=lambda q: True):
    for _ in range(n):
        a, b = random.random() * math.tau, r_(1.35); o = V((math.sin(b), math.cos(b) * math.sin(a), math.cos(b) * math.cos(a)))
        if o.z > a0 or not keep(o): 
            if o.z > a0: fur.append((V(c) + V((o.x * r[0], o.y * r[1], o.z * r[2])) * .97, o * .42 + V(back), long * (1 + r_(.3)), wide, .25))
shell(200, (-.62, 0, .98), (.29, .30, .32), -.75, .17, .020); shell(260, (-.26, 0, 1.0), (.36, .345, .37), -.85, .17, .021); shell(280, (.10, 0, 1.05), (.36, .355, .40), -.85, .18, .021); shell(260, (.36, 0, 1.12), (.28, .30, .34), -.8, .19, .021); shell(200, (.60, 0, 1.18), (.21, .235, .245), -.9, .18, .020)
tufts(fur, ['hips', 'chest', 'neck'], coat, 5); fur = []
shell(120, (.74, 0, 1.19), (.17, .205, .19), -.9, .125, .016, (-1, 0, -.3)); tufts(fur, ['head', 'neck'], coat, 6); fur = []
for s, y in SIDES:
    for a, b, r0, r1, bone, n in (((.29, .25 * y, .95), (.25, .27 * y, .62), .165, .125, 'arm', 70), ((.25, .27 * y, .60), (.30, .27 * y, .18), .125, .100, 'fore', 90), ((-.58, .22 * y, .90), (-.50, .25 * y, .56), .195, .135, 'leg', 70), ((-.50, .25 * y, .52), (-.64, .25 * y, .18), .125, .088, 'shin', 80)):
        fur = []
        for _ in range(n): t, w = random.random(), random.random() * math.tau; q = V(a).lerp(V(b), t); o = V((math.cos(w), math.sin(w), 0)); fur.append((q + o * (r0 + (r1 - r0) * t) * .96, o * .35 + V((-.2, 0, -1)), .13 * (1 + r_(.3)), .017, 0))
        tufts(fur, bone + s, coat)
    for x0, b, w in ((.47, 'paw', .046), (-.40, 'foot', .040)):
        for i in range(5): yy = (.27 if b == 'paw' else .25) * y + (i - 2) * w; take(solid(limb([((x0, yy, .085), .026), ((x0 + .065, yy, .075), .019), ((x0 + .115, yy, .022), .003)]), .008, 1, .6), b + s, lambda p, n: mix(CLAW, BONE, .5 * smooth(.06, .02, p.z)), kind(7), mark=lambda p, n: .5)
# ---- the wood on its back ----
lie = lambda x, y: 1.0 + .40 * math.sqrt(max(0, 1 - (y / .36) ** 2)) + (.07 * math.exp(-((x - .2) / .22) ** 2) if abs(y) < .2 else 0)
tufts([((x, y, lie(x, y) - .02), (-.5 + r_(.5), y * 2 + r_(.4), 1), .085 * (1 + r_(.4)), .015, .5) for x, y in ((r_(.42) - .04, r_(.22)) for _ in range(230))], ['hips', 'chest'], lambda v, i: mix(DEEP, MOSS, .2 + .8 * v), 5)
for x, y, h in ((.02, .06, .16), (-.14, -.09, .12), (.17, -.05, .10), (-.30, .05, .13)):
    z = lie(x, y); take(solid(limb([((x, y, z - .03), .022), ((x - .01, y, z + h), .017)]), .007, 1, .6), 'chest' if x > -.25 else 'hips', lambda p, n: BEARD, kind(7), mark=lambda p, n: .5); take(solid([((x - .01, y, z + h), (.074, .074, .036)), ((x - .012, y, z + h + .024), (.046, .046, .024))], .008, 3, .6), 'chest' if x > -.25 else 'hips', lambda p, n: mix(BEARD, CAP, smooth(-.2, .3, n.z)), kind(7), mark=lambda p, n: .5)
for x, y, w in ((.10, .10, (.2, .5, 1)), (-.05, -.12, (-.3, -.5, 1)), (-.22, .10, (-.4, .4, 1)), (.24, .03, (.3, 0, 1))):
    for k in range(5): pinion((x, y, lie(x, y) - .01), V(w) + V((math.cos(k * 1.26) * 1.1, math.sin(k * 1.26) * 1.1, 0)), (math.sin(k * 1.26), -math.cos(k * 1.26), .1), .20 + r_(.03), .034, 'chest' if x > -.25 else 'hips', lambda u, v, side: mix(DEEP, MOSS, .2 + .8 * v), .016, 6)
