import type { CharId } from '../../sim/types';
import * as THREE from 'three/webgpu';
import { SUN, bump, drawn, rgb, scatter, soften, vivid, type N, type Power } from './parts';
import { lookOf, type Look } from '../look';
import { lidded, lids } from './lids';
import {
  attribute,
  cameraViewMatrix,
  float,
  hue,
  mix,
  mx_noise_float,
  mx_worley_noise_float,
  normalLocal,
  normalMap,
  normalViewGeometry,
  positionGeometry,
  positionLocal,
  sin,
  smoothstep,
  step,
  texture,
  uniform,
  vec3,
  vec4,
} from 'three/tsl';

/** Living hide with physical light: fur, scale or nanotech plate. Mint (storm) or orange (ember) paint is what glows.
 *  `map` holds R = shadow in the folds, G = roughness. */
export function hide(
  char: CharId,
  src: THREE.MeshStandardMaterial,
  map: THREE.Texture,
  pw: Power,
  alt: boolean,
  form = 0,
  hair = false,
): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(),
    { coat, echo } = lookOf(char),
    storm = coat === 'fur',
    p: N = positionGeometry;
  for (const t of [src.map, src.normalMap, map]) if (t) t.anisotropy = 8;
  // Broad strokes of colour come from the tones of the light; the picture itself is read as sharply as it was painted.
  let raw: N = vivid((texture(src.map!) as N).bias(0.1).rgb);
  if (pw.lids) {
    // Closed lids are hide like any other: whatever is done to the hide below is done to them.
    const { cover, lash } = lids(p, pw.lids);
    raw = mix(raw, lidded(pw.lids, p), cover).mul(lash.mul(-0.9).add(1));
  }
  const surf: N = texture(map),
    fold: N = surf.r,
    shade: N = smoothstep(0.12, 0.95, fold).mul(0.82).add(0.18);
  const lit: N = storm
    ? smoothstep(0.1, 0.3, raw.g.sub(raw.r.max(raw.b.mul(0.82))))
    : smoothstep(0.16, 0.42, raw.r.sub(raw.b.mul(1.3)))
        .mul(smoothstep(0.1, 0.3, raw.r.sub(raw.g.mul(1.45))))
        .mul(smoothstep(0.02, 0.1, raw.g.sub(raw.b.mul(1.1))));
  const g: N = normalViewGeometry;
  let relief: N = normalMap(texture(src.normalMap!), uniform(new THREE.Vector2(1, 1).multiplyScalar(form ? 0.6 : storm ? 0.6 : 0.7)));
  let paint: N = alt ? mix(hue(raw, float(storm ? 2.35 : 2.8)), raw, lit) : raw,
    rough: N,
    metal: N = float(0),
    charge: N = float(0),
    plate: N = float(0);
  // Drawn hair needs no painted strands under it.
  // strands lie along the body; scales carry a fine grain
  const strand: N = hair ? float(0) : mx_noise_float(p.mul(storm ? vec3(150, 34, 150) : vec3(64, 64, 64))),
    clump: N = hair ? float(0) : mx_noise_float(p.mul(storm ? vec3(34, 11, 34) : vec3(17, 17, 17)));
  if (storm) {
    rough = clump.mul(0.08).add(0.7);
    relief = relief.add(vec3(strand.mul(0.05).add(clump.mul(0.08)), strand.mul(0.02), 0)).normalize();
    paint = paint.mul(strand.mul(0.05).add(clump.mul(0.1)).add(1.06));
  } else {
    // Every scale is a small plate of its own: dull in the grooves, worn smooth in the middle, never one even sheen.
    const cell: N = mx_worley_noise_float(p.mul(vec3(30, 26, 30))),
      groove: N = smoothstep(0.3, 0.62, cell),
      back: N = smoothstep(0.02, 0.12, raw.g.sub(raw.r));
    rough = surf.g.mul(0.42).add(0.27).add(strand.mul(0.09)).add(clump.mul(0.12)).add(groove.mul(0.16).mul(back));
    relief = mix(relief, bump(cell.mul(-1), 0.006), back.mul(0.26))
      .add(vec3(strand, clump, 0).mul(0.02))
      .normalize();
    paint = paint.mul(clump.mul(0.08).add(1)).mul(groove.mul(back).mul(-0.2).add(1.08));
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
        paw: N = smoothstep(0.2, 0.7, attribute('paw', 'float')).max(smoothstep(2.51, 2.61, p.y));
      const snow: N = mix(vec3(0.44, 0.44, 0.78), vec3(0.84, 0.92, 1.08), smoothstep(0.03, 0.2, l)).mul(strand.mul(0.12).add(1)),
        sun: N = vec3(1, 0.68, 0.24);
      paint = mix(paint, mix(mix(snow, sun, mark), raw.mul(1.15), paw), D.mul(violet));
      metal = mark.mul(D).mul(paw.oneMinus()).mul(0.85);
      rough = mix(rough, float(0.34), metal);
    } else {
      const seam: N = smoothstep(0.62, 0.3, fold),
        horn: N = smoothstep(2.6, 2.67, p.y)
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
  // Light that has gone into the skin comes out again nearby, redder, just past the edge of the shadow.
  const facingSun: N = relief.dot(cameraViewMatrix.mul(vec4(SUN, 0)).xyz),
    flesh: N = smoothstep(-0.42, 0.02, facingSun)
      .mul(smoothstep(0.42, 0.02, facingSun))
      .mul(metal.oneMinus())
      .mul(shade);
  m.emissiveNode = paint
    .mul(vec3(0.03, 0.028, 0.045))
    .add(paint.mul(storm ? vec3(0.2, 0.11, 0.2) : vec3(0.34, 0.13, 0.09)).mul(flesh))
    .add(
      paint
        .mul(0.9)
        .add(vec3(0.1, 0.07, 0.09))
        .mul(halo)
        .mul(storm ? 0.7 : 0.42),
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
  drawn(m, (m as any).colorNode, metal);
  scatter(m, p, pw);
  return m;
}

/** What a fight does to the coat of a cub: the flash of a blow, the glow of power, and the cold look of an echo. */
function awake(m: THREE.MeshStandardNodeMaterial, rim: N, pw: Power, echo: Look['echo']) {
  if (pw.ghost) {
    const c: N = m.colorNode,
      l: N = c.dot(vec3(0.3, 0.55, 0.15));
    m.colorNode = mix(c, mix(rgb(echo.dark), rgb(echo.pale), smoothstep(0.02, 0.7, l)), pw.ghost.mul(0.86));
    m.emissiveNode = mix(m.emissiveNode as N, rgb(echo.glow).mul(rim.pow(1.8)), pw.ghost.mul(0.8));
  }
  m.emissiveNode = (m.emissiveNode as N)
    .add(
      pw.tint
        .mul(pw.glow)
        .mul(smoothstep(0.35, 0.8, rim))
        .mul(0.8),
    )
    .add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.3)));
  scatter(m, positionGeometry, pw);
}

/** Fur of the young. `layer` (0..1) is the height of a layer of hair, 0 being the skin; `dye` = colour, `kind` = length of the hair, spots, inner light. */
export function furry(face: THREE.Box3, pw: Power, echo: Look['echo']): THREE.Material {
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
  const strand: N = mx_noise_float(p.mul(vec3(78, 44, 78)))
    .mul(0.5)
    .add(0.5);
  soften(m, strand.sub(cut));
  const spot: N = smoothstep(0.34, 0.27, mx_worley_noise_float(p.mul(vec3(7.2, 6.2, 7.2)))).mul(
    smoothstep(-0.35, 0.2, n.y.add(p.y.mul(0.6))),
  );
  const paint: N = mix(
    mix(c, vec3(0.36, 0.2, 0.78), smoothstep(0.62, 0.15, p.y).mul(0.35).mul(spots)),
    vec3(0.075, 0.03, 0.22),
    spot.mul(0.85).mul(spots),
  );
  m.colorNode = paint.mul(K.mul(0.3).add(0.74)).mul(strand.mul(0.14).add(0.95));
  m.roughness = 0.82;
  m.emissiveNode = paint.mul(rim.pow(2.2).mul(top).mul(K.mul(0.55).add(0.05))).add(mix(paint.mul(0.05), c.mul(K.mul(0.5).add(0.3)), lamp));
  m.envMapIntensity = 0.9;
  awake(m, rim, pw, echo);
  drawn(m, m.colorNode as N, lamp);
  return m;
}
/** The hatchling wears wet little scales. `kind` = back, glowing crest, claw. */
export function scaly(pw: Power, echo: Look['echo']): THREE.Material {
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
  awake(m, rim, pw, echo);
  drawn(m, m.colorNode as N, crest);
  return m;
}
