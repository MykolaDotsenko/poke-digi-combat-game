"""The eagle Perun turns into: wings spread, two metres and a half from tip to tip. Run by build_perun.py.
It keeps what is his: a silver head and a golden moustache. Skin kind 8 = feathers, uv.x = root to tip (2..3 on a single feather).
"""
from god_kit import *

UMBER, BARK, TAWNY, SILVER, GOLD, OCHRE, BEAK, CREAM = map(lin, ('4a2c1a', '2a1a16', 'b8783a', 'eef1f8', 'f3a02a', 'a85a14', '3a3440', 'e6cfa6'))
BONES.update({'hips': (None, (-.10, 0, 0), (.12, 0, .02)), 'chest': ('hips', (.12, 0, .02), (.36, 0, .05)), 'neck': ('chest', (.36, 0, .05), (.50, 0, .11)), 'head': ('neck', (.50, 0, .11), (.64, 0, .13)),
              'jaw': ('head', (.60, 0, .095), (.72, 0, .070)), 'eyes': ('head', (.60, 0, .15), (.7, 0, .15)), 'tail1': ('hips', (-.22, 0, .02), (-.48, 0, .02)), 'tail2': ('tail1', (-.48, 0, .02), (-.80, 0, .01))})
for s, y in SIDES:
    BONES.update({'wing1' + s: ('chest', (.20, .10 * y, .07), (.24, .42 * y, .14)), 'wing2' + s: ('wing1' + s, (.24, .42 * y, .14), (.30, .86 * y, .13)), 'wing3' + s: ('wing2' + s, (.30, .86 * y, .13), (.20, 1.30 * y, .10)),
                  'leg' + s: ('hips', (-.02, .075 * y, -.06), (-.10, .085 * y, -.20)), 'claw' + s: ('leg' + s, (-.10, .085 * y, -.20), (-.02, .09 * y, -.28))})
GIRTH.update({'hips': .15, 'chest': .17, 'neck': .11, 'head': .10, 'jaw': .03, 'tail1': .06, 'tail2': .06})
for s in 'LR': GIRTH.update({'wing1' + s: .06, 'wing2' + s: .05, 'wing3' + s: .04, 'leg' + s: .06, 'claw' + s: .04})
rust = lambda p, n: mix(mix(BARK, UMBER, smooth(-.6, .7, n.z)), TAWNY, .5 * smooth(.2, -.6, n.z))
body = limb([((-.26, 0, .015), (.10, .065, .055)), ((-.06, 0, .0), (.17, .135, .125)), ((.16, 0, .015), (.19, .165, .155)), ((.36, 0, .055), (.13, .120, .120)), ((.50, 0, .115), (.10, .090, .092))])
for y in (1, -1): body += limb([((.20, .10 * y, .06), (.10, .08, .065)), ((.24, .42 * y, .14), (.062, .06, .036)), ((.30, .86 * y, .13), (.042, .05, .024)), ((.22, 1.22 * y, .105), (.020, .03, .012))]); body += limb([((-.02, .075 * y, -.05), .066), ((-.09, .085 * y, -.17), .040)])
def coat(p, n):
    c = rust(p, n); w = smooth(.34, .46, p.x) * smooth(.2, .12, abs(p.y)); return mix(c, SILVER, w)
def rows(p): return (p.x + .30) / .85 if abs(p.y) < .2 else abs(p.y) / 1.3
take(solid(body, .0125, 5, .5), ['hips', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ('wing1', 'wing2', 'wing3', 'leg')], coat, kind(8, lambda p: abs(math.atan2(p.y, p.z)) / math.pi if abs(p.y) < .2 else (p.x + .2) % 1), 5, lambda p, n: rows(p), 3)
# ---- head: silver, a heavy brow, a hooked beak with golden roots ----
hd = [((.585, 0, .135), (.088, .074, .076)), ((.640, 0, .125), (.062, .054, .058))]
for y in (1, -1): hd += limb([((.575, .060 * y, .180), .016), ((.640, .050 * y, .176), .019), ((.688, .024 * y, .160), .013)])
take(solid(hd, .0075, 3, .6), 'head', lambda p, n: mix(SILVER * .82, SILVER, smooth(-.5, .6, n.z)), kind(8, lambda p: abs(math.atan2(p.y, p.z - .13)) / math.pi), mark=lambda p, n: (p.x - .5) / .7)
take(solid(limb([((.670, 0, .133), (.034, .036, .036)), ((.728, 0, .130), (.032, .027, .031)), ((.778, 0, .108), (.020, .017, .024)), ((.794, 0, .070), (.010, .009, .016)), ((.786, 0, .044), .003)]), .006, 3, .7), 'head', lambda p, n: mix(GOLD, BEAK, smooth(.70, .76, p.x)), kind(5))
take(solid(limb([((.640, 0, .092), (.034, .032, .015)), ((.715, 0, .084), (.026, .019, .011)), ((.752, 0, .080), .005)]), .006, 3, .7), 'jaw', lambda p, n: mix(GOLD, BEAK, smooth(.69, .74, p.x)), kind(5))
for y in (1, -1):
    eye((.655, .052 * y, .146), y, .72, .62, 'ffb52e')
    for i in range(3): pinion((.66 - .012 * i, .040 * y, .108 - .010 * i), (-.85 - .1 * i, .50 * y, -.52 + .1 * i), (0, .2, 1), .20 - .03 * i, .020, 'head', lambda u, v, side: mix(OCHRE, GOLD, .3 + .7 * v), .008, 6)   # the moustache
for i in range(7):   # hackles stand up when he is angry
    a = (i - 3) / 3; pinion((.52, .070 * math.sin(a * 1.4), .115 + .075 * math.cos(a * 1.4)), (-1, .35 * a, .30 - .25 * abs(a)), (0, math.cos(a), -math.sin(a)), .20, .034, 'neck', lambda u, v, side: SILVER * (.86 + .14 * v), .012, 6)
# ---- wings ----
def plume(q, way, across, long, wide, bone, c0, c1): pinion(q, way, across, long, wide, bone, lambda u, v, side: mix(c0, c1, v ** 1.5), .016, 9)
for s, y in SIDES:
    for i in range(10):   # fingers
        t = i / 9; root = V((.235 + .06 * (1 - t), (.88 + .40 * t) * y, .118 - .012 * t)); a = .12 + 1.12 * t ** 1.25; plume(root + V((0, 0, -.003 * i)), (-math.cos(a), math.sin(a) * y, .02), (.0, 1, 0) if a < .8 else (1, 0, 0), .46 + .14 * math.sin(math.pi * min(1, .35 + t * .6)), .050, 'wing3' + s, UMBER, BARK)
    for i in range(10): t = i / 9; plume((.215 + .05 * t, (.36 + .50 * t) * y, .124), (-1, (.02 + .10 * t) * y, .0), (0, 1, 0), .42 + .05 * t, .056, 'wing2' + s, TAWNY * .7, BARK)
    for i in range(5): t = i / 4; plume((.14 + .05 * t, (.13 + .22 * t) * y, .082 + .035 * t), (-1, -.03 * y, -.02), (0, 1, 0), .38 + .02 * t, .060, 'wing1' + s, TAWNY * .7, UMBER)
    for row, (long, dz, n0) in enumerate(((.25, .020, 16), (.15, .032, 15))):   # coverts
        for i in range(n0):
            t = (i + .5 * (row % 2)) / (n0 - .5); w = .12 + 1.02 * t; b = 'wing1' if w < .42 else 'wing2' if w < .88 else 'wing3'; plume((.235 + .04 * math.sin(t * 2.4) - .02 * row, w * y, .085 + .05 * min(1, t * 3) + dz - .03 * max(0, t - .6)), (-1, (.05 + .45 * max(0, t - .72)) * y, .05), (0, 1, 0), long * (1 - .25 * t), .046, b + s, mix(TAWNY, UMBER, .35 + .3 * row), mix(CREAM, TAWNY, .4 + .5 * row))
    # ---- feet ----
    take(solid(limb([((-.09, .085 * y, -.18), .026), ((-.085, .088 * y, -.245), .019)]), .008, 2, .6), 'claw' + s, lambda p, n: mix(OCHRE, GOLD, .7), kind(5))
    for dx, dy in ((.085, .0), (.066, .050), (.066, -.050), (-.055, .0)):
        q = V((-.085, .088 * y, -.250)); e = q + V((dx, dy, -.018)); take(solid(limb([(q, .016), (e, .013)]), .007, 1, .6), 'claw' + s, lambda p, n: mix(OCHRE, GOLD, .7), kind(5)); take(solid(limb([(e, .0105), (e + V((dx * .42, dy * .42, -.012)), .0075), (e + V((dx * .52, dy * .5, -.048)), .002)]), .005, 1, .7), 'claw' + s, lambda p, n: BEAK, kind(5))
for i in range(9): a = (i - 4) / 4; plume((-.24, .028 * a, .022 - .006 * abs(a)), (-1, .36 * a, 0), (0, 1, 0), .50 - .05 * abs(a), .050, 'tail1' if i % 2 else 'tail2', CREAM * .8, BARK)
