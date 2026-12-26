"""The falcon Svaroh turns into: the bird of fire, two metres from tip to tip, long narrow wings made for one straight line. Run by build_svaroh.py.
It keeps what is his: brows of iron, a beard of sparks, irons on its feet. Feathers run from soot at the root to live flame at the tip.
"""
from god_kit import *

SOOT, IRON, EMBER, FLAME, WHITE, STEEL, BRASS = map(lin, ('3a1c18', '4a4350', 'd8401a', 'ff9a24', 'ffe9a8', '7d7f8e', 'e8a040'))
BONES.update({'hips': (None, (-.10, 0, 0), (.10, 0, .02)), 'chest': ('hips', (.10, 0, .02), (.32, 0, .04)), 'neck': ('chest', (.32, 0, .04), (.42, 0, .08)), 'head': ('neck', (.42, 0, .08), (.55, 0, .10)),
              'jaw': ('head', (.50, 0, .068), (.60, 0, .045)), 'eyes': ('head', (.51, 0, .12), (.61, 0, .12)), 'tail1': ('hips', (-.20, 0, .02), (-.46, 0, .02)), 'tail2': ('tail1', (-.46, 0, .02), (-.78, 0, .01))})
for s, y in SIDES:
    BONES.update({'wing1' + s: ('chest', (.20, .09 * y, .06), (.30, .34 * y, .11)), 'wing2' + s: ('wing1' + s, (.30, .34 * y, .11), (.32, .66 * y, .11)), 'wing3' + s: ('wing2' + s, (.32, .66 * y, .11), (.10, 1.18 * y, .08)),
                  'leg' + s: ('hips', (-.02, .065 * y, -.05), (-.10, .075 * y, -.17)), 'claw' + s: ('leg' + s, (-.10, .075 * y, -.17), (-.02, .08 * y, -.24))})
GIRTH.update({'hips': .13, 'chest': .15, 'neck': .10, 'head': .09, 'jaw': .03, 'tail1': .05, 'tail2': .05})
for s in 'LR': GIRTH.update({'wing1' + s: .055, 'wing2' + s: .045, 'wing3' + s: .035, 'leg' + s: .05, 'claw' + s: .035})
body = limb([((-.26, 0, .015), (.10, .055, .046)), ((-.06, 0, .0), (.16, .112, .104)), ((.15, 0, .010), (.17, .146, .138)), ((.32, 0, .040), (.12, .116, .112)), ((.44, 0, .085), (.09, .086, .084))])
for y in (1, -1): body += limb([((.20, .09 * y, .05), (.09, .07, .056)), ((.30, .34 * y, .11), (.054, .054, .031)), ((.32, .66 * y, .11), (.038, .044, .021)), ((.16, 1.02 * y, .085), (.016, .026, .010))]); body += limb([((-.02, .065 * y, -.045), .056), ((-.09, .075 * y, -.15), .032)])
def coat(p, n):
    back = mix(SOOT, EMBER, .35 + .4 * smooth(-.1, .5, p.x)); belly = mix(FLAME, WHITE, .55 * smooth(.0, .4, p.x)); return mix(belly, back, smooth(-.35, .45, n.z))
take(solid(body, .0118, 5, .5), ['hips', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ('wing1', 'wing2', 'wing3', 'leg')], coat, kind(8, lambda p: abs(math.atan2(p.y, p.z)) / math.pi if abs(p.y) < .2 else (p.x + .2) % 1), 5, lambda p, n: (p.x + .30) / .85 if abs(p.y) < .2 else abs(p.y) / 1.3, 3)
# ---- head: small and round, an iron brow, a tooth on the beak ----
hd = [((.500, 0, .106), (.080, .070, .070)), ((.548, 0, .100), (.052, .048, .050))]
for y in (1, -1): hd += limb([((.490, .054 * y, .146), .015), ((.550, .046 * y, .144), .018), ((.596, .022 * y, .128), .012)])
take(solid(hd, .0068, 3, .6), 'head', lambda p, n: mix(mix(FLAME, WHITE, .4), mix(SOOT, IRON, .6), max(smooth(.115, .140, p.z), smooth(.022, .008, abs(p.x - .560 + (p.z - .10) * .4)) * smooth(.034, .046, abs(p.y)))), kind(8, lambda p: abs(math.atan2(p.y, p.z - .10)) / math.pi), mark=lambda p, n: (p.x - .4) / .7)
take(solid(limb([((.578, 0, .106), (.028, .032, .031)), ((.622, 0, .101), (.024, .021, .026)), ((.654, 0, .080), (.013, .012, .019)), ((.662, 0, .050), .003)]), .0055, 3, .7), 'head', lambda p, n: mix(BRASS, IRON, smooth(.60, .64, p.x)), kind(5))
take(solid(limb([((.555, 0, .070), (.028, .026, .012)), ((.615, 0, .062), (.020, .015, .009)), ((.640, 0, .059), .004)]), .0055, 3, .7), 'jaw', lambda p, n: mix(BRASS, IRON, smooth(.60, .63, p.x)), kind(5))
fire = lambda u, v, side: mix(mix(EMBER, FLAME, smooth(0, .5, v)), WHITE, .8 * smooth(.55, 1, v))
for y in (1, -1): eye((.560, .047 * y, .116), y, .74, .58, 'ffd060')
for i in range(5): a = (i - 2) / 2; pinion((.555 - .02 * abs(a), .026 * a, .056), (-.42, .30 * a, -.90 + .15 * abs(a)), (0, 1, 0), .17 - .045 * abs(a), .017, 'jaw', fire, .006, 6)   # the beard
for i in range(7): a = (i - 3) / 3; pinion((.455, .062 * math.sin(a * 1.3), .100 + .062 * math.cos(a * 1.3)), (-1, .30 * a, .42 - .25 * abs(a)), (0, math.cos(a), -math.sin(a)), .24 - .05 * abs(a), .026, 'neck', fire, .010, 6)
# ---- wings: long hands, short arms ----
def plume(q, way, across, long, wide, bone, k0=0., k1=1.): pinion(q, way, across, long, wide, bone, lambda u, v, side: mix(mix(SOOT, EMBER, smooth(0, .45, k0 + v * (k1 - k0))), mix(FLAME, WHITE, smooth(.72, 1, k0 + v * (k1 - k0))), smooth(.35, .8, k0 + v * (k1 - k0))), .014, 9)
for s, y in SIDES:
    for i in range(10): t = i / 9; root = V((.30 - .16 * t, (.68 + .32 * t) * y, .104 - .014 * t)); a = .18 + .86 * t ** 1.1; plume(root + V((0, 0, -.003 * i)), (-math.cos(a), math.sin(a) * y, .015), (.0, 1, 0) if a < .8 else (1, 0, 0), .36 + .24 * t, .038, 'wing3' + s)
    for i in range(9): t = i / 8; plume((.27 + .03 * t, (.30 + .37 * t) * y, .100), (-1, (.04 + .12 * t) * y, .0), (0, 1, 0), .31 + .05 * t, .046, 'wing2' + s)
    for i in range(4): t = i / 3; plume((.16 + .10 * t, (.11 + .18 * t) * y, .070 + .030 * t), (-1, -.03 * y, -.02), (0, 1, 0), .29 + .02 * t, .050, 'wing1' + s)
    for row, (long, dz, n0) in enumerate(((.20, .018, 15), (.12, .029, 14))):   # coverts
        for i in range(n0):
            t = (i + .5 * (row % 2)) / (n0 - .5); w = .10 + .90 * t; b = 'wing1' if w < .34 else 'wing2' if w < .68 else 'wing3'; plume((.24 + .10 * math.sin(min(1, t * 1.5) * 1.57) - .19 * max(0, t - .62) - .02 * row, w * y, .075 + .04 * min(1, t * 3) + dz - .03 * max(0, t - .6)), (-1, (.05 + .5 * max(0, t - .6)) * y, .05), (0, 1, 0), long * (1 - .2 * t), .038, b + s, .0, .62 - .22 * row)
    # ---- feet, shod in iron ----
    take(solid(limb([((-.09, .075 * y, -.155), .022), ((-.085, .078 * y, -.210), .016)]), .0075, 2, .6), 'claw' + s, lambda p, n: BRASS, kind(5)); gilt(tube([(-.087 + .024 * math.cos(a), .077 * y + .024 * math.sin(a), -.178) for a in (i / 14 * math.tau for i in range(15))], .008, 6), 'claw' + s, '7d7f8e')
    for dx, dy in ((.075, .0), (.058, .044), (.058, -.044), (-.048, .0)):
        q = V((-.085, .078 * y, -.214)); e = q + V((dx, dy, -.016)); take(solid(limb([(q, .014), (e, .011)]), .0065, 1, .6), 'claw' + s, lambda p, n: BRASS, kind(5)); take(solid(limb([(e, .009), (e + V((dx * .42, dy * .42, -.011)), .0065), (e + V((dx * .52, dy * .5, -.042)), .002)]), .0045, 1, .7), 'claw' + s, lambda p, n: IRON, kind(5))
for i in range(9): a = (i - 4) / 4; plume((-.22, .024 * a, .020 - .005 * abs(a)), (-1, .20 * a, 0), (0, 1, 0), .56 - .10 * abs(a), .040, 'tail1' if i % 2 else 'tail2')
