import * as THREE from 'three/webgpu';
import {
  abs,
  attribute,
  float,
  floor,
  Fn,
  fract,
  fwidth,
  mix,
  mx_noise_float,
  mx_worley_noise_float,
  normalViewGeometry,
  positionGeometry,
  sin,
  smoothstep,
  step,
  vec2,
  vec3,
} from 'three/tsl';
import type { Look, RGB } from '../look';
import { bump, drawn, quill, rgb, scatter, vivid, type N, type Power } from './parts';

/**
 * What the gods wear, and their skin: bodies built by tools/build_perun.py and build_veles.py on tools/god_kit.py. The colour comes with each point.
 * `quill().y` = kind + 0.9 × how far around: 0 cloth, 1 skin, 2 forged plate, 3 hair, 4 scale armour, 5 gold, 6 leather, 7 stone and wood, 8 feathers, 9 fur.
 * `quill().x` = how far along: on cloth 0 is the hem, on hair the root.
 */
const kinds = () => {
  const U: N = quill().toVar(),
    k: N = floor(U.y.add(0.02)).toVar(),
    is = (n: number): N => step(k.sub(n).abs(), 0.5);
  return {
    along: U.x as N,
    turn: U.y.sub(k).div(0.9).clamp(0, 1).toVar() as N,
    cloth: is(0),
    flesh: is(1),
    plate: is(2),
    hair: is(3),
    scale: is(4),
    gold: is(5),
    hide: is(6),
    rough: is(7),
    plume: is(8),
    fur: is(9),
  };
};
const saw = (x: N): N => abs(fract(x).sub(0.5)).mul(2); /* 1 at whole numbers, 0 between them */
/** Lightning that crawls over a surface: thin bright veins which wake and die at their own time. */
export const veins = (p: N, t: N, size: number): N => {
  const bend: N = vec3(
      mx_noise_float(p.mul(size * 1.7)),
      mx_noise_float(p.mul(size * 1.7).add(7)),
      mx_noise_float(p.mul(size * 1.7).add(13)),
    ).mul(0.42),
    line: N = abs(
      mx_noise_float(
        p
          .mul(size)
          .add(bend)
          .add(vec3(0, floor(t.mul(5)).mul(3.7), 0)),
      ),
    ),
    awake: N = smoothstep(0.12, 0.5, mx_noise_float(p.mul(size * 0.4).add(vec3(floor(t.mul(5)).mul(1.9), 0, 0))));
  return smoothstep(0.035, 0, line)
    .add(smoothstep(0.16, 0, line).mul(0.25))
    .mul(awake);
};
/** Woven hem: rhombs between two lines, the oldest pattern there is. `b` runs 0…1 across the band, `s` along it. */
const woven = (b: N, s: N): N => {
  const u: N = saw(s),
    v: N = abs(b.sub(0.5)).mul(2),
    d: N = u.add(v.mul(1.25)),
    rhomb: N = smoothstep(0.86, 0.8, d)
      .sub(smoothstep(0.56, 0.5, d))
      .add(smoothstep(0.28, 0.22, d)),
    hook: N = smoothstep(0.12, 0.06, abs(u.oneMinus().add(v.mul(0.9)).sub(0.42))).mul(step(v, 0.72)),
    line = (at: number, w: number): N => smoothstep(w, w * 0.6, abs(b.sub(at)));
  return rhomb.add(hook).mul(step(v, 0.78)).add(line(0.05, 0.055)).add(line(0.95, 0.045)).clamp(0, 1).mul(step(b, 1)).mul(step(0, b));
};

/** Thread of an embroidered hem: gold on dyed cloth, red on linen. */
const STITCH: readonly [RGB, RGB] = [
  [0.95, 0.52, 0.09],
  [0.6, 0.02, 0.035],
];
const PLAIN: NonNullable<Look['tones']> = { hair: [1, 1, 1], skin: [1, 1, 1] };
export function robe(pw: Power, look: Look, alt: boolean, form = 0): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionGeometry,
    n: N = normalViewGeometry,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    { along, turn, cloth, flesh, plate, hair, scale, gold, hide, rough, plume: down, fur } = kinds(),
    // single blades are feathers, unless they were forged onto armour
    plume: N = form === 1 ? down : down.max(plate.mul(step(1.5, along))),
    lamp: N = rgb(look.jewel.high),
    W = vec3(0.3, 0.55, 0.15);
  let raw: N = vivid(attribute('color', 'vec3'), 1.08);
  if (alt) {
    // The other of two twins wears the night instead of the fire.
    const red: N = smoothstep(0.08, 0.3, raw.x.sub(raw.y.max(raw.z)));
    raw = mix(raw, vec3(raw.z.mul(1.2).add(0.02), raw.y.mul(1.4).add(raw.x.mul(0.16)), raw.x.mul(0.72)), red.mul(cloth.max(hide)));
  }
  const { hair: locks, skin: tan } = look.tones ?? PLAIN;
  raw = raw.mul(mix(mix(vec3(1, 1, 1), rgb(locks), hair), rgb(tan), flesh));
  const fine: N = mx_noise_float(p.mul(vec3(38, 38, 38))),
    broad: N = mx_noise_float(p.mul(6)),
    pale: N = smoothstep(0.35, 0.6, raw.dot(W));
  // ---- cloth: a hem woven with rhombs, red on linen and gold on red ----
  const hem: N = woven(along.div(0.11), turn.mul(15).add(p.y.mul(8))).mul(cloth),
    [dark, light] = look.stitch ?? STITCH,
    thread: N = mix(mix(vec3(...dark), vec3(...light), pale), vec3(0.8, 0.84, 0.95), alt ? pale.oneMinus().mul(0.8) : 0);
  let paint: N = raw.mul(broad.mul(0.07).add(1));
  paint = mix(paint, thread, hem.mul(0.94));
  // ---- a checked weave: `along` between 1 and 2. Dark and light squares in turn, a rhomb in every other one, a bright thread along each edge ----
  const check: N = step(1.01, along).mul(cloth),
    sq: N = vec2(turn.mul(20), along.mul(9)),
    cell: N = floor(sq),
    q: N = fract(sq).sub(0.5),
    odd: N = fract(cell.x.add(cell.y).mul(0.5)).mul(2),
    third: N = step(0.5, fract(cell.x.mul(0.5).add(cell.y.mul(0.25)))),
    diamond: N = abs(q.x).add(abs(q.y)),
    border: N = smoothstep(0.4, 0.44, abs(q.x).max(abs(q.y))),
    inner: N = smoothstep(0.36, 0.33, diamond)
      .mul(smoothstep(0.14, 0.17, diamond))
      .max(smoothstep(0.08, 0.05, diamond));
  let weave: N = mix(raw, raw.mul(vec3(0.3, 0.2, 0.36)), odd);
  weave = mix(weave, mix(vec3(0.95, 0.52, 0.09), vec3(0.9, 0.86, 0.76), third), inner.mul(odd.oneMinus().mul(0.85).add(0.12)));
  weave = mix(weave, mix(vec3(0.03, 0.2, 0.2), vec3(0.95, 0.5, 0.1), step(0.47, abs(q.x).max(abs(q.y)))), border.mul(0.85));
  paint = mix(paint, weave.mul(broad.mul(0.07).add(1)), check);
  // ---- hair: broad strokes and a band of light across them, as it is painted by hand ----
  const stroke: N = sin(turn.mul(17).add(mx_noise_float(vec3(turn.mul(4), along.mul(2.2), p.y.mul(9))).mul(3)))
      .mul(0.5)
      .add(0.5),
    // single hairs run along the blade; from afar they melt into one tone
    close: N = smoothstep(0.9, 0.25, fwidth(turn.mul(26))),
    fibre: N = mx_noise_float(vec3(turn.mul(26), along.mul(1.6), p.y.mul(3))).mul(close),
    gloss: N = smoothstep(0.3, 0.05, abs(n.y.sub(0.42).add(fibre.mul(0.12)).add(stroke.mul(0.16)))).mul(smoothstep(0.02, 0.2, along));
  paint = mix(
    paint,
    paint
      .mul(mix(vec3(0.84, 0.84, 0.92), vec3(1.05, 1.05, 1.03), smoothstep(0.1, 0.65, stroke)))
      .mul(mix(vec3(0.84, 0.82, 0.86), vec3(1.05, 1.05, 1.04), smoothstep(-0.45, 0.4, fibre)))
      .add(gloss.mul(0.14)),
    hair,
  );
  // gold among silver
  paint = mix(paint, paint.mul(vec3(1.5, 1.42, 1.1)), hair.mul(smoothstep(0.12, 0.3, raw.x.sub(raw.z))));
  // ---- scale armour: rows of small tongues, each lying on the next ----
  const row: N = along.mul(13),
    r0: N = floor(row),
    cx: N = fract(turn.mul(17).add(fract(r0.mul(0.5)))).sub(0.5),
    cy: N = fract(row),
    tongue: N = vec2(cx.mul(1.75), cy.sub(1).mul(0.92)).length(),
    lip: N = smoothstep(0.8, 0.9, tongue),
    boss: N = smoothstep(0.16, 0.1, vec2(cx, cy.sub(0.76).mul(0.75)).length());
  paint = mix(paint, paint.mul(mix(float(1.16), float(0.62), smoothstep(0.1, 0.95, tongue))).mul(lip.mul(-0.72).add(1)), scale);
  paint = mix(paint, vec3(0.9, 0.46, 0.09), boss.mul(scale).mul(0.85));
  // ---- leather: creased and stitched ----
  const crease: N = abs(mx_noise_float(p.mul(vec3(13, 22, 13)))),
    stitch: N = smoothstep(0.022, 0.01, abs(abs(along.sub(0.5)).sub(0.36))).mul(step(0.35, saw(turn.mul(20))));
  paint = mix(paint, paint.mul(smoothstep(0, 0.13, crease).mul(0.26).add(0.78)), hide);
  paint = mix(paint, vec3(0.92, 0.62, 0.25), stitch.mul(hide).mul(0.75));
  // ---- the grain of oak, the chips of stone ----
  const wood: N = smoothstep(0.02, 0.12, raw.x.sub(raw.z)),
    grain: N = sin(mx_noise_float(p.mul(vec3(5, 60, 60))).mul(9))
      .mul(0.5)
      .add(0.5),
    chip: N = mx_worley_noise_float(p.mul(vec3(26, 26, 26)));
  paint = mix(paint, paint.mul(mix(chip.mul(0.5).add(0.72), grain.mul(0.34).add(0.78), wood)), rough);
  // ---- feathers: on the body they lie in rows, on the wings each is a blade with its own shaft and barbs ----
  const lone: N = step(1.5, along).mul(plume),
    small: N = plume.sub(lone),
    vane: N = abs(sin(along.mul(58).sub(turn.mul(13)))),
    quillLine: N = smoothstep(0.1, 0.03, turn).mul(lone),
    fringe: N = smoothstep(0.62, 0.95, turn).mul(lone),
    fr: N = along.mul(15),
    f0: N = floor(fr),
    fx: N = fract(turn.mul(13).add(fract(f0.mul(0.5)))).sub(0.5),
    lap: N = vec2(fx.mul(1.6), fract(fr).oneMinus().sub(1).mul(0.9)).length();
  paint = mix(paint, paint.mul(vane.mul(0.2).add(0.88)).mul(fringe.mul(0.4).add(1)), lone);
  paint = mix(paint, paint.mul(1.5).add(0.05), quillLine.mul(0.8));
  paint = mix(paint, paint.mul(mix(float(1.12), float(0.66), smoothstep(0.35, 1, lap))), small);
  // ---- fur: strands run with the hide, dark between them, pale where they end ----
  const strand: N = mx_noise_float(vec3(turn.mul(70), along.mul(2.4), p.y.mul(5))).add(mx_noise_float(p.mul(vec3(42, 15, 42))).mul(0.8)),
    nap: N = smoothstep(-0.45, 0.55, strand);
  // a horse's coat is short: it lies flat and shines, and keeps only a breath of the strands
  const sleek: N = step(1.5, along).mul(fur),
    shag: N = fur.sub(sleek);
  paint = mix(paint, paint.mul(mix(float(0.58), float(1.22), nap)).mul(broad.mul(0.16).add(1)), shag);
  paint = mix(paint, paint.mul(mix(float(0.93), float(1.05), nap)).mul(broad.mul(0.1).add(1)), sleek);
  // ---- skin: light goes a little way in, so its shadow is red ----
  const blush: N = smoothstep(0.35, -0.5, n.y.add(n.x.mul(0.3)));
  paint = mix(paint, paint.mul(mix(vec3(1, 1, 1), vec3(0.92, 0.7, 0.68), blush.mul(0.55))), flesh);

  let shine: N = scale.mul(0.72).add(gold.mul(0.92)),
    dull: N = float(0.82)
      .sub(flesh.mul(0.22))
      .sub(hair.mul(0.3))
      .sub(hide.mul(0.3))
      .sub(scale.mul(0.42))
      .sub(gold.mul(0.52))
      .sub(rough.mul(0.12))
      .sub(plume.mul(0.2))
      .add(shag.mul(0.08))
      .sub(sleek.mul(0.3));
  let height: N = fine
      .mul(0.0009)
      .mul(hide)
      .add(tongue.mul(-0.007).mul(scale))
      .add(chip.mul(0.004).mul(rough).mul(wood.oneMinus()))
      .add(vane.mul(0.0025).mul(lone))
      .add(lap.mul(-0.005).mul(small))
      .add(broad.mul(0.002).mul(gold))
      .add(nap.mul(0.005).mul(shag)),
    emit: N = paint.mul(vec3(0.055, 0.05, 0.075)).add(paint.mul(vec3(0.16, 0.055, 0.03)).mul(flesh));
  // The sky along the upper edge.
  emit = emit.add(
    paint
      .add(0.05)
      .mul(rim.pow(2.6))
      .mul(smoothstep(-0.2, 0.7, n.y))
      .mul(hair.max(shag).mul(0.4).add(0.14)),
  );
  if (form === 1) {
    // ---- forged: plates that meet in fine seams, and a storm shut up inside ----
    const blade: N = step(1.5, along),
      body: N = plate.mul(blade.oneMinus()),
      // bands around the limbs, each cut once more in front of or behind the last one
      band: N = along.mul(3.4),
      cut: N = abs(fract(band).sub(0.5)).mul(2),
      slit: N = abs(fract(turn.mul(1.5).add(floor(band).mul(0.37))).sub(0.5)).mul(2),
      seam: N = smoothstep(0.955, 0.985, cut)
        .add(smoothstep(0.965, 0.99, slit))
        .clamp(0, 1)
        .mul(body),
      edge: N = smoothstep(0.74, 0.86, turn).mul(blade).mul(plate),
      shaft: N = smoothstep(0.09, 0.03, turn).mul(blade).mul(plate),
      barb: N = sin(along.mul(64).sub(turn.mul(17)))
        .mul(0.5)
        .add(0.5)
        .mul(blade)
        .mul(plate),
      brushed: N = mx_noise_float(p.mul(vec3(9, 150, 9))).mul(plate.add(gold)),
      storm: N = veins(p, pw.time, 3.4).mul(body),
      pulse: N = sin(pw.time.mul(2.3).sub(p.y.mul(3)))
        .mul(0.5)
        .add(0.5);
    // The forged eagle: every feather a blade, its edge drawn in gold.
    paint = mix(paint, mix(vec3(0.1, 0.11, 0.17), vec3(0.62, 0.67, 0.8), smoothstep(0.05, 0.6, paint.dot(W))), plume.mul(0.7));
    paint = mix(paint, vec3(1, 0.62, 0.16), fringe.mul(0.8).max(quillLine.mul(0.7)));
    // A forged beast keeps every hair, but they are drawn wire now.
    paint = mix(
      paint,
      mix(rgb(look.gold.deep), rgb(look.gold.bright), smoothstep(0.02, 0.5, paint.dot(W)).mul(0.75).add(nap.mul(0.25))),
      shag.mul(0.6).add(sleek.mul(0.8)),
    );
    shine = shine.add(plate.max(plume).mul(0.86)).add(shag.mul(0.45)).add(sleek.mul(0.8));
    dull = mix(dull, brushed.mul(0.06).add(0.34), plate.max(plume));
    paint = paint.mul(brushed.mul(0.1).add(1)).mul(seam.mul(-0.7).add(1)).mul(barb.mul(-0.2).add(1));
    paint = mix(paint, vec3(1, 0.62, 0.16), edge.mul(0.75).max(shaft.mul(0.6)));
    emit = emit
      .add(lamp.mul(seam).mul(pulse.mul(0.6).add(0.35).add(pw.glow.mul(0.8))))
      .add(lamp.mul(storm).mul(pw.glow.mul(1.3).add(0.5)))
      .add(paint.mul(plate).mul(rim.pow(2)).mul(0.4));
    height = height.add(seam.mul(-0.005)).add(barb.mul(0.0025));
  } else if (pw.divine) {
    // ---- divine: his cloak is the thundercloud itself, his hair the light in it ----
    const D: N = pw.divine,
      [night, day] = look.mantle ?? [
        [0.012, 0.02, 0.085],
        [0.17, 0.25, 0.62],
      ],
      sky: N = mx_noise_float(p.mul(vec3(3.2, 2.2, 3.2)).add(vec3(0, pw.time.mul(-0.22), 0)))
        .add(mx_noise_float(p.mul(8).add(vec3(0, pw.time.mul(-0.4), 0))).mul(0.45))
        .mul(0.5)
        .add(0.5),
      dyed: N = cloth.max(hide).mul(pale.oneMinus()),
      cloud: N = mix(rgb(night), rgb(day), smoothstep(0.3, 0.95, sky)),
      bolt: N = veins(p, pw.time, 2.6).mul(dyed);
    paint = mix(paint, mix(cloud, vec3(1, 0.76, 0.3), hem), D.mul(dyed));
    paint = mix(paint, mix(vec3(1, 0.98, 0.9), vec3(1, 0.8, 0.36), hem), D.mul(cloth).mul(pale).mul(0.85));
    paint = mix(paint, mix(vec3(1, 0.8, 0.4), vec3(1, 1, 1), smoothstep(0.25, 0.7, paint.dot(W))), D.mul(hair).mul(0.55));
    paint = mix(paint, mix(vec3(0.95, 0.62, 0.2), vec3(1, 0.93, 0.7), smoothstep(0.2, 0.7, paint.dot(W))), D.mul(scale).mul(0.9));
    // The eagle of light: gold at the root of each feather, white at its tip.
    const bright: N = mix(
      vec3(1, 0.62, 0.2),
      vec3(1, 0.97, 0.88),
      smoothstep(0.02, 0.5, paint.dot(W)).mul(0.6).add(fringe.mul(0.4)).add(vane.mul(lone).mul(0.15)),
    );
    paint = mix(paint, bright, D.mul(plume).mul(0.92));
    // A horse of light: the coat is a warm sky, and only the muscles still throw a shade.
    paint = mix(
      paint,
      mix(vec3(1, 0.6, 0.16), vec3(1, 0.96, 0.8), smoothstep(0.1, 0.75, paint.dot(W)).mul(0.8).add(rim.mul(0.2))),
      D.mul(sleek).mul(0.9),
    );
    emit = emit
      .add(paint.mul(sleek).mul(D).mul(0.42))
      .add(bright.mul(plume).mul(D).mul(0.5))
      .add(vec3(0.75, 0.88, 1).mul(bolt).mul(D).mul(2.2))
      .add(paint.mul(D).mul(hair.mul(0.42).add(dyed.mul(0.1)).add(0.05)))
      .add(vec3(1, 0.7, 0.3).mul(rim.pow(1.8)).mul(D).mul(flesh.mul(0.5).add(0.14)))
      .add(vec3(1, 0.8, 0.4).mul(hem).mul(D).mul(0.4));
  }
  // The hem of the living one glimmers when the Core fills up.
  emit = emit
    .add(lamp.mul(hem).mul(pw.glow).mul(0.7))
    .add(
      pw.tint
        .mul(pw.glow)
        .mul(smoothstep(0.45, 0.85, rim))
        .mul(0.42),
    )
    .add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.25)));
  m.normalNode = bump(height, 1);
  (m as any).colorNode = paint;
  m.roughnessNode = dull;
  m.metalnessNode = shine;
  m.envMapIntensity = 1.15;
  m.emissiveNode = emit;
  if (pw.ghost) {
    const l: N = paint.dot(W),
      scan: N = smoothstep(0.82, 1, sin(p.y.mul(70).add(pw.time.mul(9)))).mul(0.1);
    paint = mix(paint, mix(rgb(look.echo.dark), rgb(look.echo.pale), smoothstep(0.02, 0.7, l)), pw.ghost.mul(0.86));
    (m as any).colorNode = paint;
    m.emissiveNode = mix(emit, paint.mul(0.12), pw.ghost.mul(0.7)).add(
      rgb(look.echo.glow).mul(rim.pow(1.8).mul(look.echo.rim).add(scan)).mul(pw.ghost),
    );
  }
  if (pw.veil) {
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(0.5)),
      on: N = smoothstep(0, 0.02, h.sub(pw.veil.x)).mul(smoothstep(0, 0.02, pw.veil.y.sub(h))),
      edge: N = smoothstep(0.16, 0, h.sub(pw.veil.x).abs()).mul(smoothstep(0, 0.05, pw.veil.x));
    (m as any).colorNode = paint.mul(on.oneMinus());
    m.emissiveNode = mix(m.emissiveNode as N, mix(pw.tint, vec3(1, 1, 1), rim.oneMinus().mul(0.35).add(0.35)).mul(1.25), on).add(
      pw.tint.mul(edge).mul(1.4),
    );
  }
  // Brows, hoops and noses throw no hard shadow on a face; the light of the arena still turns on it.
  m.receivedShadowNode = Fn(([shadow]: [N]) => mix(shadow, float(1), flesh.mul(0.62))) as any;
  drawn(m, (m as any).colorNode, shine, flesh);
  scatter(m, p, pw);
  return m;
}
