"""The owl Morana turns into: white, barred with the dark, two metres and a half from tip to tip, and no sound at all. Run by build_morana.py.
It keeps what is hers: tired eyes the colour of dusk. Skin kind 8 = feathers, uv.x = root to tip (2..3 on a single feather).
"""
from god_kit import *

UMBER, BARK, TAWNY, SILVER, GOLD, OCHRE, BEAK, CREAM = map(lin, ('d9dcea', '55526e', 'f4f5fb', 'fbfbff', 'c9b27a', '8a7f8e', '2a2440', 'ecebf6'))
BONES.update({'hips': (None, (-.10, 0, 0), (.12, 0, .02)), 'chest': ('hips', (.12, 0, .02), (.36, 0, .05)), 'neck': ('chest', (.36, 0, .05), (.50, 0, .11)), 'head': ('neck', (.50, 0, .11), (.64, 0, .13)),
              'jaw': ('head', (.60, 0, .095), (.72, 0, .070)), 'eyes': ('head', (.60, 0, .15), (.7, 0, .15)), 'tail1': ('hips', (-.22, 0, .02), (-.48, 0, .02)), 'tail2': ('tail1', (-.48, 0, .02), (-.80, 0, .01))})
for s, y in SIDES:
    BONES.update({'wing1' + s: ('chest', (.20, .10 * y, .07), (.24, .42 * y, .14)), 'wing2' + s: ('wing1' + s, (.24, .42 * y, .14), (.30, .86 * y, .13)), 'wing3' + s: ('wing2' + s, (.30, .86 * y, .13), (.20, 1.30 * y, .10)),
                  'leg' + s: ('hips', (-.02, .075 * y, -.06), (-.10, .085 * y, -.20)), 'claw' + s: ('leg' + s, (-.10, .085 * y, -.20), (-.02, .09 * y, -.28))})
GIRTH.update({'hips': .15, 'chest': .17, 'neck': .11, 'head': .10, 'jaw': .03, 'tail1': .06, 'tail2': .06})
for s in 'LR': GIRTH.update({'wing1' + s: .06, 'wing2' + s: .05, 'wing3' + s: .04, 'leg' + s: .06, 'claw' + s: .04})
rust = lambda p, n: mix(mix(UMBER, TAWNY, smooth(-.6, .7, n.z)), BARK, .5 * smooth(.42, .5, abs(((p.x * 9) % 1) - .5) * 2) * smooth(-.2, .6, n.z))
body = limb([((-.26, 0, .015), (.10, .065, .055)), ((-.06, 0, .0), (.17, .135, .125)), ((.16, 0, .015), (.19, .165, .155)), ((.36, 0, .055), (.15, .140, .140)), ((.50, 0, .115), (.12, .110, .112))])
for y in (1, -1): body += limb([((.20, .10 * y, .06), (.10, .08, .065)), ((.24, .42 * y, .14), (.062, .06, .036)), ((.30, .86 * y, .13), (.042, .05, .024)), ((.22, 1.22 * y, .105), (.020, .03, .012))]); body += limb([((-.02, .075 * y, -.05), .066), ((-.09, .085 * y, -.17), .040)])
def coat(p, n):
    return rust(p, n)
def rows(p): return (p.x + .30) / .85 if abs(p.y) < .2 else abs(p.y) / 1.3
take(solid(body, .0125, 5, .5), ['hips', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ('wing1', 'wing2', 'wing3', 'leg')], coat, kind(8, lambda p: abs(math.atan2(p.y, p.z)) / math.pi if abs(p.y) < .2 else (p.x + .2) % 1), 5, lambda p, n: rows(p), 3)
# ---- head: round as a moon, a flat face with a dark rim, a small hooked beak almost lost in it ----
hd = [((.585, 0, .140), (.104, .112, .106)), ((.640, 0, .132), (.080, .098, .094))]
def disc(p, n):
    r = math.hypot(p.y, p.z - .138); c = mix(SILVER * .86, SILVER, smooth(-.5, .6, n.z)); rim = smooth(.012, .0, abs(r - .088)) * smooth(.60, .66, p.x)
    return mix(mix(c, CREAM, .5 * smooth(.62, .70, p.x) * smooth(.085, .03, r)), BARK, .7 * rim)
take(solid(hd, .0075, 3, .6), 'head', disc, kind(8, lambda p: abs(math.atan2(p.y, p.z - .13)) / math.pi), mark=lambda p, n: (p.x - .5) / .7)
take(solid(limb([((.700, 0, .128), (.022, .020, .022)), ((.730, 0, .112), (.016, .013, .018)), ((.738, 0, .090), (.007, .006, .010))]), .005, 3, .7), 'head', lambda p, n: mix(GOLD, BEAK, smooth(.70, .73, p.x)), kind(5))
take(solid(limb([((.690, 0, .100), (.020, .018, .010)), ((.722, 0, .094), .005)]), .005, 3, .7), 'jaw', lambda p, n: BEAK, kind(5))
for y in (1, -1):
    eye((.690, .050 * y, .150), y, .30, .95, 'b9a8ff')
    for i in range(2): pinion((.60, .060 * y, .215 - .01 * i), (-.35, .45 * y, 1), (1, 0, 0), .075 - .02 * i, .022, 'head', lambda u, v, side: mix(SILVER, BARK, .5 * v), .008, 5)   # two small ears, for listening to the dark
# ---- wings ----
def plume(q, way, across, long, wide, bone, c0, c1): pinion(q, way, across, long, wide * 1.25, bone, lambda u, v, side: mix(mix(c0, c1, v ** 1.5), BARK, .6 * smooth(.42, .5, abs(((v * 3.6) % 1) - .5) * 2) * smooth(.15, .35, v)), .016, 9)
for s, y in SIDES:
    for i in range(10):   # fingers
        t = i / 9; root = V((.235 + .06 * (1 - t), (.88 + .40 * t) * y, .118 - .012 * t)); a = .12 + 1.12 * t ** 1.25; plume(root + V((0, 0, -.003 * i)), (-math.cos(a), math.sin(a) * y, .02), (.0, 1, 0) if a < .8 else (1, 0, 0), .40 + .16 * math.sin(math.pi * min(1, .35 + t * .6)), .060, 'wing3' + s, TAWNY, UMBER)
    for i in range(10): t = i / 9; plume((.215 + .05 * t, (.36 + .50 * t) * y, .124), (-1, (.02 + .10 * t) * y, .0), (0, 1, 0), .42 + .05 * t, .060, 'wing2' + s, TAWNY, UMBER)
    for i in range(5): t = i / 4; plume((.14 + .05 * t, (.13 + .22 * t) * y, .082 + .035 * t), (-1, -.03 * y, -.02), (0, 1, 0), .38 + .02 * t, .064, 'wing1' + s, TAWNY, UMBER)
    for row, (long, dz, n0) in enumerate(((.25, .020, 16), (.15, .032, 15))):   # coverts
        for i in range(n0):
            t = (i + .5 * (row % 2)) / (n0 - .5); w = .12 + 1.02 * t; b = 'wing1' if w < .42 else 'wing2' if w < .88 else 'wing3'; plume((.235 + .04 * math.sin(t * 2.4) - .02 * row, w * y, .085 + .05 * min(1, t * 3) + dz - .03 * max(0, t - .6)), (-1, (.05 + .45 * max(0, t - .72)) * y, .05), (0, 1, 0), long * (1 - .25 * t), .046, b + s, SILVER, mix(CREAM, UMBER, .3 * row))
    # ---- feet ----
    take(solid(limb([((-.09, .085 * y, -.18), .026), ((-.085, .088 * y, -.245), .019)]), .008, 2, .6), 'claw' + s, lambda p, n: mix(OCHRE, GOLD, .7), kind(5))
    for dx, dy in ((.085, .0), (.066, .050), (.066, -.050), (-.055, .0)):
        q = V((-.085, .088 * y, -.250)); e = q + V((dx, dy, -.018)); take(solid(limb([(q, .016), (e, .013)]), .007, 1, .6), 'claw' + s, lambda p, n: mix(OCHRE, GOLD, .7), kind(5)); take(solid(limb([(e, .0105), (e + V((dx * .42, dy * .42, -.012)), .0075), (e + V((dx * .52, dy * .5, -.048)), .002)]), .005, 1, .7), 'claw' + s, lambda p, n: BEAK, kind(5))
for i in range(9): a = (i - 4) / 4; plume((-.24, .028 * a, .022 - .006 * abs(a)), (-1, .36 * a, 0), (0, 1, 0), .34 - .04 * abs(a), .060, 'tail1' if i % 2 else 'tail2', TAWNY, UMBER)
