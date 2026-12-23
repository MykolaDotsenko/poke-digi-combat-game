import * as THREE from 'three/webgpu';
import {
  attribute,
  cross,
  dFdx,
  dFdy,
  dot,
  float,
  mix,
  hue,
  mx_noise_float,
  mx_worley_noise_float,
  normalLocal,
  normalMap,
  normalViewGeometry,
  texture,
  positionGeometry,
  positionLocal,
  step,
  positionView,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import type { CharId } from '../sim/types';
import { lookOf, type Look, type RGB } from './look';

/* TSL node types are loose, so the shader code below works on `any`. */
type N = any;
const TWO = Math.PI * 2;

export interface Power {
  flash: N;
  tint: N;
  glow: N;
  time: N;
  line: N;
  veil?: N;
  divine?: N;
  /** 1 = an echo from the Rift */ ghost?: N;
  /** everything below this height has turned to sparks */ gone?: N;
}
/** Echoes fall apart cell by cell from the ground up. */
function scatter(m: THREE.MeshStandardNodeMaterial, p: N, pw: Power) {
  if (!pw.gone) return;
  const h: N = p.y.add(mx_worley_noise_float(p.mul(8)).mul(0.55));
  m.maskNode = h.greaterThan(pw.gone);
  m.emissiveNode = (m.emissiveNode as N).add(pw.tint.mul(smoothstep(0.2, 0, h.sub(pw.gone)).mul(smoothstep(0, 0.05, pw.gone))).mul(2.2));
}

/** Bends the surface normal by the slope of a height function, no textures needed. */
export function bump(h: N, strength: number | N): N {
  const px: N = dFdx(positionView),
    py: N = dFdy(positionView),
    n: N = normalViewGeometry;
  const r1: N = cross(py, n),
    r2: N = cross(n, px),
    det: N = dot(px, r1);
  const g: N = r1
    .mul(dFdx(h))
    .add(r2.mul(dFdy(h)))
    .mul(det.sign())
    .mul(strength);
  return n.mul(det.abs()).sub(g).normalize();
}
/** Colours of a beast are numbers handed to the shader, not part of it: beasts of one make share one program. */
const rgb = (c: RGB): N => uniform(new THREE.Vector3(...c));

/** Living hide with physical light: fur, scale or nanotech plate. Mint (storm) or orange (ember) paint is what glows.
 *  `map` holds R = shadow in the folds, G = roughness. */
export function hide(char: CharId, src: THREE.MeshStandardMaterial, map: THREE.Texture, pw: Power, alt: boolean, form = 0): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(),
    { coat, echo } = lookOf(char),
    storm = coat === 'fur',
    p: N = positionGeometry;
  for (const t of [src.map, src.normalMap, map]) if (t) t.anisotropy = 8;
  const raw: N = texture(src.map!).rgb,
    surf: N = texture(map),
    fold: N = surf.r,
    shade: N = smoothstep(0.12, 0.95, fold).mul(0.82).add(0.18);
  const lit: N = storm
    ? smoothstep(0.1, 0.3, raw.g.sub(raw.r.max(raw.b.mul(0.82))))
    : smoothstep(0.16, 0.42, raw.r.sub(raw.b.mul(1.3)))
        .mul(smoothstep(0.1, 0.3, raw.r.sub(raw.g.mul(1.45))))
        .mul(smoothstep(0.02, 0.1, raw.g.sub(raw.b.mul(1.1))));
  const g: N = normalViewGeometry;
  let relief: N = normalMap(texture(src.normalMap!), uniform(new THREE.Vector2(1, 1).multiplyScalar(form ? 0.7 : storm ? 1 : 1.15)));
  let paint: N = alt ? mix(hue(raw, float(storm ? 2.35 : 2.8)), raw, lit) : raw,
    rough: N,
    metal: N = float(0),
    charge: N = float(0),
    plate: N = float(0);
  // strands lie along the body; scales carry a fine grain
  const strand: N = mx_noise_float(p.mul(storm ? vec3(150, 34, 150) : vec3(64, 64, 64))),
    clump: N = mx_noise_float(p.mul(storm ? vec3(34, 11, 34) : vec3(17, 17, 17)));
  if (storm) {
    rough = clump.mul(0.08).add(0.7);
    relief = relief.add(vec3(strand.mul(0.2).add(clump.mul(0.12)), strand.mul(0.07), 0)).normalize();
    paint = paint.mul(strand.mul(0.22).add(clump.mul(0.13)).add(1.02));
  } else {
    rough = surf.g.mul(0.42).add(0.14).add(strand.mul(0.07));
    relief = relief.add(vec3(strand, clump, 0).mul(0.045)).normalize();
    paint = paint.mul(clump.mul(0.12).add(1));
  }
  if (form) {
    // Nanotech plate: whatever is neither hide nor glow is metal.
    const hi: N = raw.r.max(raw.g).max(raw.b),
      lo: N = raw.r.min(raw.g).min(raw.b),
      sat: N = hi.sub(lo).div(hi.add(0.02)),
      copper: N = smoothstep(0.1, 0.2, raw.r.sub(raw.b))
        .mul(smoothstep(0.45, 0.3, raw.g))
        .mul(storm ? 0 : 1);
    plate = (storm ? smoothstep(0.66, 0.52, sat) : smoothstep(0.42, 0.24, sat)).max(copper).mul(float(1).sub(lit));
    // data pulses run along the glow lines from the Core
    charge = smoothstep(0.86, 1, sin(p.y.sub(1.6).abs().mul(9).sub(pw.time.mul(5.5)))).mul(1.1);
    let steel: N = raw.mul(1.5).add(mix(vec3(0.05, 0.055, 0.1), vec3(0.24, 0.1, 0.05), copper));
    metal = plate.mul(0.92);
    paint = mix(paint, steel, plate);
    rough = mix(rough, surf.g.mul(0.2).add(0.3), plate);
    relief = mix(relief, normalMap(texture(src.normalMap!), uniform(new THREE.Vector2(0.55, 0.55))), plate).normalize();
  }
  if (!form && pw.divine) {
    // Divine stage: the living beast again, washed white or lined with gold.
    const l: N = raw.dot(vec3(0.3, 0.59, 0.11)),
      D: N = pw.divine;
    if (storm) {
      const violet: N = smoothstep(0.02, 0.1, raw.b.sub(raw.g.max(raw.r.mul(0.72)))).mul(lit.oneMinus()),
        mark: N = smoothstep(0.115, 0.06, l.div(shade.mul(0.6).add(0.4))).mul(violet),
        paw: N = smoothstep(0.2, 0.7, attribute('paw', 'float')).max(smoothstep(2.42, 2.5, p.y));
      const snow: N = mix(vec3(0.44, 0.44, 0.78), vec3(0.84, 0.92, 1.08), smoothstep(0.03, 0.2, l)).mul(strand.mul(0.12).add(1)),
        sun: N = vec3(1, 0.68, 0.24);
      paint = mix(paint, mix(mix(snow, sun, mark), raw.mul(1.15), paw), D.mul(violet));
      metal = mark.mul(D).mul(paw.oneMinus()).mul(0.85);
      rough = mix(rough, float(0.34), metal);
    } else {
      const seam: N = smoothstep(0.62, 0.3, fold),
        horn: N = smoothstep(2.56, 2.62, p.y)
          .mul(smoothstep(0.1, 0.0, raw.b.sub(raw.r)))
          .mul(smoothstep(0.35, 0.1, l)),
        teal: N = smoothstep(0.02, 0.1, raw.b.sub(raw.r));
      const g2: N = seam.mul(teal).max(horn).mul(D);
      paint = mix(mix(paint, paint.mul(vec3(0.75, 0.95, 1.1)), D.mul(teal)), vec3(1, 0.62, 0.18), g2);
      metal = g2.mul(0.95);
      rough = mix(rough, float(0.3), g2);
      charge = g2.mul(0.0);
    }
  }
  const lustre: N = metal;
  m.normalNode = relief;
  m.roughnessNode = rough.mul(lit.mul(-0.6).add(1)).clamp(0.12, 1);
  m.metalnessNode = metal;
  m.envMapIntensity = 1.3;
  paint = paint.mul(mix(shade, float(1), form ? float(0) : lustre.mul(0.8)));
  const facing: N = relief.z.abs().clamp(0, 1),
    rim: N = float(1).sub(g.z.abs()).clamp(0, 1),
    top: N = smoothstep(-0.35, 0.65, g.y);
  const beat: N = sin(pw.time.mul(3).sub(p.y.mul(4)))
    .mul(0.5)
    .add(0.5);
  // Light caught in the outer hairs, or passing along the edge of wet scale.
  const halo: N = (storm ? facing.oneMinus().pow(2.2).mul(plate.oneMinus()) : facing.oneMinus().pow(4).mul(0.55)).mul(top).mul(shade);
  (m as any).colorNode = paint;
  m.emissiveNode = paint
    .mul(vec3(0.055, 0.05, 0.085))
    .add(
      paint
        .mul(0.9)
        .add(vec3(0.1, 0.07, 0.09))
        .mul(halo)
        .mul(storm ? 0.85 : 0.7),
    )
    .add(
      raw.mul(lit).mul(
        beat
          .mul(0.35)
          .add(0.75)
          .add(charge)
          .add(pw.glow.mul(form ? 1.5 : 2.4)),
      ),
    )
    .add(
      pw.tint
        .mul(pw.glow)
        .mul(smoothstep(0.45, 0.85, rim))
        .mul(form ? 0.3 : 0.6),
    )
    .add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.25)));
  if (pw.ghost) {
    // An echo is a memory of a body: drained of colour, lit from inside, with scan lines running over it.
    const l: N = paint.dot(vec3(0.3, 0.55, 0.15)),
      cold: N = mix(rgb(echo.dark), rgb(echo.pale), smoothstep(0.02, 0.6, l)),
      glowing: N = rgb(echo.glow);
    const scan: N = smoothstep(0.82, 1, sin(p.y.mul(70).add(pw.time.mul(9))))
      .mul(0.1)
      .add(smoothstep(0.985, 1, sin(p.y.mul(2.2).sub(pw.time.mul(1.7)))).mul(0.55));
    paint = mix(paint, cold.mul(shade), pw.ghost.mul(0.86));
    m.emissiveNode = mix(m.emissiveNode as N, paint.mul(0.1).add(raw.mul(lit).mul(0.5)), pw.ghost.mul(0.6)).add(
      glowing.mul(rim.pow(1.8).mul(uniform(echo.rim)).add(scan)).mul(pw.ghost),
    );
    (m as any).colorNode = paint;
  }
  if (pw.veil) {
    // Evolution: hexagon-sized cells flip to light and back as the front climbs the body.
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(0.5)),
      on: N = smoothstep(0, 0.02, h.sub(pw.veil.x)).mul(smoothstep(0, 0.02, pw.veil.y.sub(h))),
      seam: N = smoothstep(0.16, 0, h.sub(pw.veil.x).abs()).mul(smoothstep(0, 0.05, pw.veil.x));
    const light: N = mix(pw.tint, vec3(1, 1, 1), rim.oneMinus().mul(0.35).add(0.35)).mul(1.25);
    (m as any).colorNode = paint.mul(on.oneMinus());
    m.emissiveNode = mix(m.emissiveNode as N, light, on).add(pw.tint.mul(seam).mul(1.4));
  }
  scatter(m, p, pw);
  return m;
}

/**
 * Plumage: every feather is a real blade of the model, so nothing is painted on. The colour comes with each point; `uv` runs across and along a feather.
 * Bare parts carry x = 2 and their kind in y: 0 down, 1 horn, 2 nanotech plate, 3 crystal.
 */
export function plume(pw: Power, alt: boolean, form = 0): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }),
    p: N = positionGeometry,
    U: N = uv(),
    raw: N = attribute('color', 'vec3');
  const bare: N = step(1.5, U.x),
    is = (k: number): N => bare.mul(step(k - 0.5, U.y)).mul(step(U.y, k + 0.5)),
    horn: N = is(1),
    metal: N = is(2),
    ice: N = is(3),
    vane: N = bare.oneMinus();
  const across: N = U.x.sub(0.5).abs().mul(2),
    along: N = U.y,
    cold: N = smoothstep(0.1, 0.34, raw.b.sub(raw.r)),
    pale: N = smoothstep(0.25, 0.6, raw.dot(vec3(0.3, 0.55, 0.15)));
  // Barbs leave the shaft at an angle; the shaft itself is a fine bright line.
  const barb: N = sin(along.mul(95).sub(across.mul(26)))
      .mul(0.5)
      .add(0.5),
    shaft: N = smoothstep(0.13, 0.03, across).mul(vane),
    root: N = mix(float(1), smoothstep(-0.12, 0.42, along).mul(0.52).add(0.48), vane);
  const n: N = normalViewGeometry,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    top: N = smoothstep(-0.4, 0.7, n.y),
    grain: N = mx_noise_float(p.mul(70));
  let paint: N = raw;
  if (alt) paint = mix(raw.mul(vec3(0.2, 0.21, 0.36)).add(vec3(0.012, 0.008, 0.03)), vec3(1, 0.46, 0.34).mul(raw.b.add(0.1)), cold);
  paint = paint
    .mul(mix(float(1), barb.mul(0.2).add(0.86), vane))
    .mul(root)
    .mul(grain.mul(0.07).add(1))
    .add(paint.mul(shaft).mul(0.25));
  let rough: N = mix(float(0.6), float(0.36), horn),
    shine: N = float(0),
    emit: N = vec3(0, 0, 0);
  // Mother-of-pearl: the pale feathers turn from rose to ice with the angle.
  const sheen: N = mix(vec3(1, 0.62, 0.6), vec3(0.5, 0.82, 1), smoothstep(0.15, 0.75, rim.add(n.y.mul(0.25)))),
    lamp: N = alt ? vec3(1, 0.42, 0.3) : vec3(0.32, 0.8, 1);
  emit = paint
    .mul(vec3(0.06, 0.065, 0.09))
    .add(sheen.mul(paint).mul(rim.pow(1.8)).mul(top.mul(0.8).add(0.2)).mul(pale.mul(0.55).add(0.12)));
  const beat: N = sin(pw.time.mul(2.2).sub(p.y.mul(3)))
      .mul(0.5)
      .add(0.5),
    core: N = ice.max(cold.mul(vane).mul(0.55));
  if (form === 1) {
    // Nanotech: dark steel vanes with an edge of living ice; a pulse runs from root to tip.
    const edge: N = smoothstep(0.62, 0.95, across)
        .mul(vane)
        .max(smoothstep(0.82, 0.98, along).mul(vane)),
      run: N = smoothstep(0.88, 1, sin(along.mul(4).add(p.y.mul(5)).sub(pw.time.mul(5)))).mul(vane);
    const plate: N = metal.max(vane.mul(cold.oneMinus()));
    shine = plate.mul(0.9);
    rough = mix(rough, float(0.3), plate);
    paint = mix(paint, paint.mul(1.3).add(vec3(0.02, 0.028, 0.05)), plate);
    emit = emit
      .add(
        lamp
          .mul(
            edge
              .mul(cold.mul(0.6).add(0.25))
              .mul(beat.mul(0.3).add(0.7))
              .add(run.mul(cold.mul(0.5).add(0.12))),
          )
          .mul(0.85),
      )
      .add(pw.tint.mul(edge).mul(pw.glow).mul(0.35));
  } else if (pw.divine) {
    // Divine: the dawn over the lake has soaked into every feather; what was graphite is rose gold.
    const D: N = pw.divine,
      dark: N = smoothstep(0.32, 0.1, raw.dot(vec3(0.3, 0.55, 0.15))),
      h: N = smoothstep(0.2, 2.6, p.y),
      dawn: N = mix(mix(vec3(1, 0.6, 0.5), vec3(1, 0.86, 0.74), smoothstep(0, 0.55, h)), vec3(0.94, 0.97, 1.06), smoothstep(0.45, 0.9, h));
    paint = mix(
      paint,
      mix(dawn.mul(barb.mul(0.16).add(0.88)).mul(root), vec3(1, 0.6, 0.4), dark),
      D.mul(mix(vane, float(1), dark).max(horn)).mul(ice.oneMinus()),
    );
    shine = dark.max(horn).mul(D).mul(0.92);
    rough = mix(rough, float(0.3), shine);
    emit = emit.add(
      mix(vec3(1, 0.55, 0.4), vec3(0.55, 0.85, 1), h)
        .mul(smoothstep(0.55, 1, along))
        .mul(vane)
        .mul(D)
        .mul(beat.mul(0.12).add(0.16)),
    );
  }
  emit = emit
    .add(paint.mul(core).mul(beat.mul(0.22).add(ice.mul(0.5)).add(0.16).add(pw.glow.mul(0.9))))
    .add(
      pw.tint
        .mul(pw.glow)
        .mul(smoothstep(0.45, 0.85, rim))
        .mul(0.42),
    )
    .add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.25)));
  (m as any).colorNode = paint;
  m.roughnessNode = mix(rough, float(0.14), ice);
  m.metalnessNode = shine;
  m.envMapIntensity = 1.15;
  if (pw.ghost) {
    const l: N = paint.dot(vec3(0.3, 0.55, 0.15)),
      scan: N = smoothstep(0.82, 1, sin(p.y.mul(70).add(pw.time.mul(9))))
        .mul(0.1)
        .add(smoothstep(0.985, 1, sin(p.y.mul(2.2).sub(pw.time.mul(1.7)))).mul(0.55));
    paint = mix(paint, mix(vec3(0.02, 0.03, 0.07), vec3(0.34, 0.46, 0.7), smoothstep(0.02, 0.7, l)), pw.ghost.mul(0.86));
    (m as any).colorNode = paint;
    m.emissiveNode = mix(emit, paint.mul(0.12), pw.ghost.mul(0.7)).add(
      vec3(0.3, 0.62, 1).mul(rim.pow(1.8).mul(0.8).add(scan)).mul(pw.ghost),
    );
  } else m.emissiveNode = emit;
  if (pw.veil) {
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(0.5)),
      on: N = smoothstep(0, 0.02, h.sub(pw.veil.x)).mul(smoothstep(0, 0.02, pw.veil.y.sub(h))),
      seam: N = smoothstep(0.16, 0, h.sub(pw.veil.x).abs()).mul(smoothstep(0, 0.05, pw.veil.x));
    (m as any).colorNode = paint.mul(on.oneMinus());
    m.emissiveNode = mix(m.emissiveNode as N, mix(pw.tint, vec3(1, 1, 1), rim.oneMinus().mul(0.35).add(0.35)).mul(1.25), on).add(
      pw.tint.mul(seam).mul(1.4),
    );
  }
  scatter(m, p, pw);
  return m;
}

/** The same change of body and the same echo as the hide, for whatever is worn on it. */
function worn(m: THREE.MeshStandardNodeMaterial, paint: N, emit: N, pw: Power, echo: Look['echo']) {
  const p: N = positionGeometry,
    rim: N = float(1).sub(normalViewGeometry.z.abs()).clamp(0, 1);
  if (pw.ghost) {
    const l: N = paint.dot(vec3(0.3, 0.55, 0.15));
    paint = mix(paint, mix(rgb(echo.dark), rgb(echo.pale), smoothstep(0.02, 0.7, l)), pw.ghost.mul(0.86));
    emit = mix(emit, rgb(echo.glow).mul(rim.pow(1.8)), pw.ghost.mul(0.7));
  }
  if (pw.veil) {
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(0.5)),
      on: N = smoothstep(0, 0.02, h.sub(pw.veil.x)).mul(smoothstep(0, 0.02, pw.veil.y.sub(h)));
    emit = mix(emit, mix(pw.tint, vec3(1, 1, 1), 0.6).mul(1.25), on);
    paint = paint.mul(on.oneMinus());
  }
  (m as any).colorNode = paint;
  m.emissiveNode = emit.add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.25)));
  scatter(m, p, pw);
}
/** Hammered gold with an engraved border; `uv` runs around and along each plate. */
export function gilded(char: CharId, pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }),
    { gold: look, echo } = lookOf(char),
    storm = look.engraving === 'wave',
    p: N = positionGeometry,
    u: N = uv(),
    n: N = normalViewGeometry;
  const dent: N = mx_noise_float(p.mul(26)),
    grain: N = mx_noise_float(p.mul(vec3(90, 160, 90)));
  const wave: N = storm
      ? sin(u.x.mul(TWO * 9).add(sin(u.y.mul(TWO * 1.5)).mul(2.2)))
      : sin(u.x.mul(TWO * 8))
          .mul(0.55)
          .add(sin(u.y.mul(TWO * 5)).mul(0.55)),
    cut: N = smoothstep(storm ? 0.7 : 0.8, storm ? 0.95 : 1, wave.abs())
      .mul(smoothstep(0.16, 0.26, u.y))
      .mul(smoothstep(0.84, 0.74, u.y));
  const gold: N = mix(
    rgb(look.deep),
    rgb(look.bright),
    smoothstep(-0.7, 0.5, dent)
      .mul(0.35)
      .add(0.65)
      .mul(cut.mul(storm ? -0.4 : -0.34).add(1)),
  );
  m.metalnessNode = float(1);
  m.roughnessNode = dent.mul(0.07).add(grain.mul(0.05)).add(cut.mul(0.2)).add(0.34).clamp(0.24, 1);
  m.envMapIntensity = 1.75;
  m.normalNode = n.add(vec3(dent.mul(0.09).add(grain.mul(0.04)), dent.mul(0.07), 0)).normalize();
  const rim: N = float(1).sub(n.z.abs()).clamp(0, 1),
    sky: N = smoothstep(-0.2, 0.8, n.y);
  worn(
    m,
    gold,
    gold
      .mul(sky.mul(0.1).add(0.05))
      .add(gold.mul(rim.pow(3)).mul(sky).mul(0.45))
      .add(pw.tint.mul(cut).mul(pw.glow).mul(0.35)),
    pw,
    echo,
  );
  return m;
}
/** Stones hold a light of their own that beats with the Core. */
export function jewel(char: CharId, pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.1, metalness: 0.1 }),
    { jewel: look, echo } = lookOf(char),
    p: N = positionGeometry,
    n: N = normalViewGeometry,
    rim: N = float(1).sub(n.z.abs()).clamp(0, 1),
    v: N = uv().y;
  const beat: N = sin(pw.time.mul(3).sub(p.y.mul(3)))
      .mul(0.5)
      .add(0.5),
    facet: N = sin(n.x.mul(5).add(n.y.mul(7)).add(p.y.mul(6)))
      .mul(0.5)
      .add(0.5);
  const low = rgb(look.low),
    high = rgb(look.high),
    c: N = mix(low, high, facet.mul(0.55).add(v.mul(0.45)));
  m.envMapIntensity = 1.6;
  worn(
    m,
    c.mul(0.55),
    c
      .mul(beat.mul(0.3).add(0.55))
      .add(high.mul(rim.pow(2.5)).mul(0.7))
      .add(c.mul(pw.glow).mul(0.5)),
    pw,
    echo,
  );
  return m;
}

/** What the small parts of a body are made of. */
const FEATURES = ['line', 'dark', 'nose', 'mouth', 'tongue', 'teeth', 'cloth', 'iris', 'white', 'gem'];
export const isFeature = (name: string) => FEATURES.includes(name);
/** The numbers that tell one small part from another; `fuse` writes them into its points. */
export function featured(name: string, box: THREE.Box3) {
  const wet = /^(iris|gem|nose|teeth|tongue|mouth)$/.test(name),
    [tight, k] =
      name === 'nose' || name === 'dark'
        ? [0.9, 0.5]
        : name === 'tongue' || name === 'mouth'
          ? [0.93, 0.2]
          : name === 'teeth'
            ? [0.93, 0.3]
            : name === 'gem'
              ? [0.9, 0.8]
              : [0.9, 0];
  return { kind: [Math.max(0, FEATURES.indexOf(name) - 4), wet ? 0.22 : 0.78, tight, k], span: [box.min.y, box.max.y] };
}
/** Eyes, mouth, claws of cloth and stones of every beast: one mesh and one program, whatever they are. */
export function features(pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionGeometry,
    c: N = attribute('dye', 'vec3'),
    kind: N = attribute('kind', 'vec4'),
    span: N = attribute('span', 'vec2'),
    n: N = normalViewGeometry,
    rim: N = float(1).sub(n.z.abs()).clamp(0, 1);
  const is = (name: string): N => step(0.5, kind.x.sub(FEATURES.indexOf(name) - 4).abs()).oneMinus(),
    teeth = is('teeth'),
    cloth = is('cloth'),
    iris = is('iris'),
    white = is('white'),
    gem = is('gem');
  // Lit from above, richer towards the ground.
  const body: N = c.mul(mix(0.84, 1.1, smoothstep(0.1, 2.3, p.y))),
    k: N = smoothstep(span.x, span.y, p.y);
  // Facets catch light in turn; the stone beats like a heart and burns when awake.
  const f: N = n.x.mul(3).add(n.y.mul(4)).add(p.y.mul(5)),
    beat: N = sin(pw.time.mul(3)).mul(0.5).add(0.5).pow(4);
  let paint: N = mix(body, c.mul(mix(0.82, 1, smoothstep(-0.6, 0.5, n.y))), teeth);
  paint = mix(
    paint,
    c.mul(
      sin(p.x.mul(34).add(p.y.mul(8)))
        .mul(0.06)
        .add(0.98),
    ),
    cloth,
  );
  paint = mix(paint, c.mul(0.25), iris);
  paint = mix(paint, vec3(0.4, 0.4, 0.4), white);
  paint = mix(paint, c.mul(mix(0.35, 0.8, smoothstep(-0.5, 0.8, sin(f)))), gem);
  const emit: N = c
    .mul(mix(1.5, 0.22, k))
    .add(
      vec3(1, 1, 0.8)
        .mul(smoothstep(0.3, 0.05, k))
        .mul(0.25),
    )
    .mul(pw.glow.mul(0.8).add(0.85))
    .mul(iris)
    .add(vec3(0.432, 0.444, 0.48).mul(white))
    .add(
      c
        .mul(
          smoothstep(0.2, 0.95, sin(f.mul(1.3)))
            .mul(0.7)
            .add(0.3),
        )
        .mul(beat.mul(0.25).add(0.6).add(pw.glow.mul(0.5)))
        .mul(gem),
    );
  const spec: N = smoothstep(kind.z, kind.z.add(0.025), dot(n, vec3(-0.32, 0.62, 0.72).normalize())).mul(kind.w);
  m.colorNode = paint.mul(0.82);
  m.roughnessNode = kind.y;
  m.emissiveNode = emit.add(painted(paint, spec, n, rim, pw));
  scatter(m, p, pw);
  return m;
}
/** What every hand-painted part shares: a crisp highlight, a rim from the sky, the glow of power and the flash of a blow. */
const painted = (paint: N, spec: N, n: N, rim: N, pw: Power): N =>
  paint
    .mul(vec3(0.05, 0.045, 0.08))
    .add(vec3(1, 1, 1).mul(spec).mul(0.4))
    .add(
      paint
        .add(0.06)
        .mul(smoothstep(0.58, 0.74, rim))
        .mul(smoothstep(-0.1, 0.6, n.y))
        .mul(0.4),
    )
    .add(
      pw.tint
        .mul(pw.glow)
        .mul(smoothstep(0.45, 0.7, rim))
        .mul(0.8),
    )
    .add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.3)));

/** Coloured contour: a darker version of the part it surrounds. */
export function contour(pw: Power): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide });
  m.colorNode = mix((attribute('dye', 'vec3') as N).mul(0.1), uniform(new THREE.Color('#0e0620')) as N, 0.5);
  m.positionNode = positionLocal.add((normalLocal as N).mul(pw.line));
  return m;
}

/** Fur of the young. `layer` (0..1) is the height of a layer of hair, 0 being the skin; `dye` = colour, `kind` = length of the hair, spots, inner light. */
export function furry(face: THREE.Box3): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionGeometry,
    n: N = normalViewGeometry,
    rim: N = float(1).sub(n.z.abs()).clamp(0, 1),
    top: N = smoothstep(-0.5, 0.7, n.y);
  const c: N = attribute('dye', 'vec3'),
    kind: N = attribute('kind', 'vec3'),
    K: N = attribute('layer', 'float'),
    len: N = kind.x,
    spots: N = kind.y,
    lamp: N = kind.z,
    cut: N = mix(float(-1), K.mul(0.32).add(0.3), step(0.01, K));
  // short velvet around the eyes and muzzle, so the face stays readable
  const mid = face.getCenter(new THREE.Vector3()),
    size = face.getSize(new THREE.Vector3());
  const open: N = smoothstep(
    0.55,
    1.15,
    p
      .sub(vec3(mid.x, mid.y - size.y * 0.35, mid.z))
      .div(vec3(size.x + 0.14, size.y * 1.1, size.z * 0.62))
      .length(),
  );
  const tuft: N = mx_noise_float(p.mul(13)).mul(0.35).add(0.85).mul(open.mul(0.88).add(0.12));
  m.positionNode = positionLocal.add((normalLocal as N).mul(tuft.mul(len).mul(K))).add(vec3(0, -0.45, 0).mul(len).mul(K).mul(K));
  const strand: N = mx_noise_float(p.mul(vec3(150, 95, 150)))
    .mul(0.5)
    .add(0.5);
  m.maskNode = strand.greaterThan(cut);
  const spot: N = smoothstep(0.34, 0.27, mx_worley_noise_float(p.mul(vec3(7.2, 6.2, 7.2)))).mul(
    smoothstep(-0.35, 0.2, n.y.add(p.y.mul(0.6))),
  );
  const paint: N = mix(
    mix(c, vec3(0.36, 0.2, 0.78), smoothstep(0.62, 0.15, p.y).mul(0.35).mul(spots)),
    vec3(0.075, 0.03, 0.22),
    spot.mul(0.85).mul(spots),
  );
  m.colorNode = paint.mul(K.mul(0.55).add(0.5)).mul(strand.mul(0.35).add(0.82));
  m.roughness = 0.82;
  m.emissiveNode = paint.mul(rim.pow(2.2).mul(top).mul(K.mul(0.55).add(0.05))).add(mix(paint.mul(0.05), c.mul(K.mul(0.5).add(0.3)), lamp));
  m.envMapIntensity = 0.9;
  return m;
}
/** The hatchling wears wet little scales. `kind` = back, glowing crest, claw. */
export function scaly(): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionGeometry,
    c: N = attribute('dye', 'vec3'),
    kind: N = attribute('kind', 'vec3'),
    main: N = kind.x,
    crest: N = kind.y,
    claw: N = kind.z,
    n: N = normalViewGeometry,
    rim: N = float(1).sub(n.z.abs()).clamp(0, 1),
    top: N = smoothstep(-0.5, 0.7, n.y);
  const w: N = mx_worley_noise_float(p.mul(mix(11, 15, main))),
    broad: N = mx_noise_float(p.mul(4.5)).mul(0.5).add(0.5);
  m.normalNode = bump(w.mul(-1), mix(mix(float(0.0096), float(0.016), main), float(0.004), claw));
  const paint: N = mix(
      c,
      mix(mix(c, vec3(0.02, 0.16, 0.17), smoothstep(0.45, 0.7, broad).mul(0.75)), c.mul(1.5), smoothstep(0.28, 0.05, w).mul(0.5)),
      main,
    ),
    crack: N = smoothstep(0.5, 0.66, w)
      .mul(smoothstep(0.58, 0.74, broad))
      .mul(smoothstep(-0.5, 0.35, n.y));
  m.emissiveNode = mix(
    mix(
      paint.mul(rim.pow(3).mul(0.4).add(0.05)),
      vec3(1, 0.25, 0.02)
        .mul(crack)
        .mul(1.1)
        .add(paint.mul(rim.pow(3).mul(top).mul(0.5).add(0.05))),
      main,
    ),
    c.mul(0.55),
    crest,
  );
  m.colorNode = paint.mul(smoothstep(0.75, 0.3, w).mul(0.35).add(0.72));
  m.roughnessNode = mix(float(0.38), float(0.4), claw);
  m.envMapIntensity = 0.9;
  return m;
}
