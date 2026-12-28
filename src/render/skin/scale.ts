import * as THREE from 'three/webgpu';
import {
  abs,
  attribute,
  float,
  fract,
  mix,
  mx_noise_float,
  normalViewGeometry,
  positionGeometry,
  sin,
  smoothstep,
  step,
  vec2,
  vec3,
} from 'three/tsl';
import { bump, drawn, quill, vivid, type N, type Power } from './parts';

/**
 * Hide of the one from the first sea (tools/build_serpent.py), seen from near by.
 * `quill().y`: 1 the inside of the mouth, 3 fins, 4 scales, 5 belly, 7 horn and teeth; its fraction runs round the neck.
 * `plain` = for weak devices: the same scales and colours without the noise that only shows from near by.
 * `pw.glow` = how strong the fire down his throat burns, `pw.belly` = how sore he is, `pw.tint` = the light of what he has eaten.
 */
export function scale(pw: Power, own: THREE.Color, back: THREE.Color, plain = false): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }),
    q: N = positionGeometry,
    n: N = normalViewGeometry,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    U: N = quill().toVar(),
    kind: N = U.y.floor(),
    round: N = fract(U.y).div(0.9),
    is = (k: number): N => step(k - 0.5, kind).mul(step(kind, k + 0.5)),
    [maw, fin, hide, under, horn] = [1, 3, 4, 5, 7].map(is),
    // two sizes of scales, each row half a scale further on
    tile = (long: number, wide: number): N => {
      const row: N = q.x.mul(long),
        col: N = round.mul(wide).add(fract(row.floor().mul(0.5))),
        cell: N = vec2(fract(row), fract(col).sub(0.5));
      return cell.x.add(cell.y.mul(cell.y).mul(1.7));
    },
    big: N = tile(5.2, 13),
    edge: N = smoothstep(0.7, 0.94, big),
    // every scale is lit along its keel and falls away to its edge
    keel: N = smoothstep(0.05, 0.62, big).mul(edge.oneMinus()),
    belly: N = smoothstep(0.68, 0.76, round)
      .mul(smoothstep(7.5, 7.2, q.x))
      .mul(hide)
      .max(under),
    plate: N = smoothstep(0.7, 0.98, fract(q.x.mul(2.6))),
    spine: N = smoothstep(0.3, 0.05, round).mul(hide),
    blot: N = plain ? float(0.35) : smoothstep(0.05, 0.42, mx_noise_float(q.mul(vec3(1.7, 2.6, 2.6)))),
    fine: N = plain ? float(0) : mx_noise_float(q.mul(24)),
    rib: N = smoothstep(0.32, 0.5, abs(fract(q.x.mul(5.5)).sub(0.5))),
    dye: N = vec3(own.r, own.g, own.b),
    dark: N = vec3(back.r, back.g, back.b);
  const raw: N = vivid(attribute('color', 'vec3'), 1.1);
  let c: N = mix(mix(raw, dye, 0.72), dark, spine.mul(0.62).add(blot.mul(0.3)).clamp(0, 0.8).mul(hide));
  c = c.mul(keel.mul(0.5).add(0.74).mul(hide).add(hide.oneMinus()));
  c = c.mul(edge.mul(hide).mul(belly.oneMinus()).mul(0.62).oneMinus());
  c = mix(c, mix(vec3(0.72, 0.68, 0.5), dye.add(0.22), 0.35).mul(plate.mul(0.5).oneMinus()), belly.mul(0.86));
  c = mix(c, mix(dark, dye.mul(1.5).add(0.05), U.x.clamp(0, 1)).mul(rib.mul(0.4).add(0.75)), fin);
  c = mix(c, mix(vec3(0.72, 0.64, 0.46), vec3(0.95, 0.92, 0.8), U.x.clamp(0, 1)), horn);
  c = mix(c, vec3(0.34, 0.07, 0.12).mul(fine.mul(0.2).add(1)), maw);
  const wet: N = plain ? float(0.4) : smoothstep(-0.1, 0.5, mx_noise_float(q.mul(vec3(2.4, 5, 5)).sub(vec3(0, pw.time.mul(0.35), 0)))),
    beat: N = sin(pw.time.mul(6).add(q.x.mul(5)))
      .mul(0.14)
      .add(0.9);
  if (!plain)
    m.normalNode = bump(
      edge.mul(-0.02).add(keel.mul(0.012)).mul(hide).mul(belly.oneMinus()).sub(plate.mul(belly).mul(0.018)).add(fine.mul(0.0016)),
      1,
    );
  (m as any).colorNode = c;
  m.roughnessNode = mix(float(0.62), float(0.26), wet.mul(hide.max(fin)))
    .sub(horn.mul(0.24))
    .clamp(0.14, 1);
  m.metalness = 0;
  m.envMapIntensity = 1.15;
  // sore scales glow at their edges: that is where a blow gets in
  const ajar: N = edge.mul(hide).add(plate.mul(belly)).mul(pw.belly).mul(beat);
  m.emissiveNode = c
    .mul(vec3(0.07, 0.08, 0.12))
    .add(vec3(1, 0.34, 0.08).mul(ajar).mul(0.42))
    .add(
      mix(vec3(1, 0.26, 0.05), pw.tint, 0.62)
        .mul(U.x.clamp(0, 1).pow(1.5))
        .mul(maw)
        .mul(pw.glow.mul(2.2).add(0.16))
        .mul(beat),
    )
    .add(pw.tint.mul(rim.pow(3)).mul(pw.glow.mul(0.5).add(0.12)))
    .add(pw.tint.mul(fin).mul(U.x.clamp(0, 1).pow(2)).mul(0.22))
    .add(vec3(1, 0.96, 0.88).mul(pw.flash).mul(rim.mul(0.6).add(0.14)));
  drawn(m, c, horn.mul(0.25).add(wet.mul(hide).mul(0.22)));
  return m;
}
