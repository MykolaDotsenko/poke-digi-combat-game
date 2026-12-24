import * as THREE from 'three/webgpu';
import {
  attribute,
  float,
  mix,
  mx_noise_float,
  mx_worley_noise_float,
  normalViewGeometry,
  positionGeometry,
  sin,
  smoothstep,
  step,
  vec3,
} from 'three/tsl';
import { bump, drawn, quill, vivid, type N, type Power } from './parts';

/**
 * Hide of the one from under the bottom (tools/build_mole.py): wet clay over a belly full of light.
 * `quill().y`: 0 clay, 1 bare skin of nose and paws, 2 slate, 3 teeth and claws, 4 wires, 5 alloy, 6 crystal, 7 velvet of the little one.
 * `quill().x`: 0 right on the belly, 1 out of its light; along a crystal from its root to its point.
 * `form`: -1 the little one, 0 the giant, 1 wound in wires, 2 grown together with the Core: his cracks are filled with light.
 * `pw.belly` = how full he is, `pw.glow` = how strong the last mouthful burns.
 */
export function clay(pw: Power, form = 0): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(),
    // the little one is a third as large, and the grain of his skin with him
    p: N = form < 0 ? positionGeometry.mul(3) : positionGeometry,
    n: N = normalViewGeometry,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    U: N = quill().toVar(),
    is = (k: number): N => step(k - 0.5, U.y).mul(step(U.y, k + 0.5)),
    [hide, bare, slate, horn, wire, alloy, crystal, velvet] = [0, 1, 2, 3, 4, 5, 6, 7].map(is),
    full: N = pw.belly;
  // Folds run round the body, cracks of dried mud over them, and wet places shine.
  const fold: N = sin(p.x.mul(21).add(mx_noise_float(p.mul(3.1)).mul(3.4)))
      .mul(0.5)
      .add(0.5)
      .pow(3),
    mud: N = mx_worley_noise_float(p.mul(vec3(6.5, 7.5, 6.5))),
    crack: N = smoothstep(0.5, 0.72, mud),
    fine: N = mx_noise_float(p.mul(26)),
    wet: N = smoothstep(-0.05, 0.4, mx_noise_float(p.mul(2.3).add(4))),
    soft: N = hide.max(bare).max(velvet);
  const raw: N = vivid(attribute('color', 'vec3'), 1.18),
    paint: N = raw
      .mul(fold.mul(-0.2).add(crack.mul(-0.26)).mul(hide).add(1))
      .mul(fine.mul(0.1).mul(soft.max(slate)).add(1))
      .mul(wet.mul(hide).mul(-0.16).add(1));
  // Light in the belly: a glow through the skin, brighter along the veins, and it breathes.
  const near: N = U.x,
    beat: N = sin(pw.time.mul(2.3).sub(near.mul(5)))
      .mul(0.5)
      .add(0.5),
    vein: N = smoothstep(0.1, 0.0, mx_noise_float(p.mul(vec3(4.6, 5.4, 4.6)).add(9)).abs()),
    reach: N = full.mul(0.62).add(0.42),
    core: N = smoothstep(reach, reach.mul(0.15), near),
    lit: N = core
      .mul(core)
      .mul(full.mul(1.25).add(0.12))
      .add(vein.mul(smoothstep(1.05, 0.25, near)).mul(full.mul(1.35).add(0.16))),
    amber: N = mix(vec3(0.95, 0.24, 0.03), vec3(1, 0.72, 0.24), core.mul(full).clamp(0, 1));
  // What he has eaten runs up the wires on his back.
  const run: N = smoothstep(0.55, 1, sin(p.y.mul(17).sub(pw.time.mul(5))));
  const glow: N = amber
    .mul(lit)
    .mul(beat.mul(0.3).add(0.75).add(pw.glow.mul(1.1)))
    .mul(hide.max(velvet.mul(0.8)))
    .add(vec3(1, 0.62, 0.2).mul(run).mul(full.mul(0.9).add(0.25)).mul(wire));
  // Wound in wires: what he eats runs away along them. With the Core in him every crack is full of light.
  const race: N = smoothstep(0.86, 1, sin(U.x.mul(6.283).sub(pw.time.mul(4.4)))),
    seam: N = smoothstep(0.052, 0.008, mx_noise_float(p.mul(vec3(1.9, 2.3, 1.9)).add(21)).abs()),
    pulse: N = sin(pw.time.mul(1.7).add(p.x.mul(1.4)))
      .mul(0.3)
      .add(0.8),
    more: N =
      form === 1
        ? vec3(1, 0.5, 0.12).mul(race).mul(wire).mul(full.mul(1.6).add(0.7).add(pw.glow))
        : form === 2
          ? vec3(1, 0.62, 0.16)
              .mul(seam.mul(hide).mul(pulse).mul(1.25))
              .add(
                mix(vec3(1, 0.5, 0.1), vec3(1, 0.9, 0.62), U.x)
                  .mul(crystal)
                  .mul(U.x.oneMinus().mul(0.75).add(rim.mul(0.5)).add(0.1))
                  .mul(pulse.add(pw.glow.mul(0.8))),
              )
          : vec3(0, 0, 0);
  m.normalNode = bump(
    fold
      .mul(-0.009)
      .mul(hide)
      .sub(crack.mul(0.007).mul(hide))
      .add(fine.mul(0.0024).mul(soft.max(slate))),
    1,
  );
  (m as any).colorNode = paint;
  const rough: N = mix(float(0.74), float(0.3), wet.mul(hide));
  m.roughnessNode = mix(mix(mix(rough, float(0.4), bare), float(0.62), slate), float(0.24), horn)
    .sub(alloy.mul(0.42))
    .sub(crystal.mul(0.6))
    .clamp(0.1, 1);
  m.metalnessNode = wire.mul(0.7).add(alloy.mul(0.9));
  m.envMapIntensity = 1.1;
  m.emissiveNode = paint
    .mul(vec3(0.075, 0.065, 0.1))
    .add(
      paint
        .add(0.04)
        .mul(vec3(1, 0.9, 0.95))
        .mul(rim.pow(2.6))
        .mul(smoothstep(-0.3, 0.6, n.y))
        .mul(0.22),
    )
    .add(glow)
    .add(more)
    // short fur catches the light at its edge
    .add(paint.mul(velvet).mul(rim.pow(1.6)).mul(0.5))
    .add(vec3(1, 0.95, 0.85).mul(pw.flash).mul(rim.mul(0.55).add(0.12)));
  drawn(m, paint, wire.mul(0.5).add(alloy.mul(0.6)).add(crystal.mul(0.7)));
  return m;
}
/** The heap of earth that travels over him while he is under the floor. */
export function heap(hot: N): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ flatShading: true }),
    p: N = positionGeometry,
    // light only in the cracks between the lumps, and more of it near the floor
    crack: N = mx_noise_float(p.mul(3.1))
      .abs()
      .add(mx_noise_float(p.mul(7.3)).abs().mul(0.35)),
    split: N = smoothstep(0.085, 0.015, crack).mul(smoothstep(0.75, -0.1, p.y).mul(0.8).add(0.2));
  m.colorNode = mix(vec3(0.075, 0.062, 0.085), vec3(0.19, 0.16, 0.2), mx_noise_float(p.mul(5)).mul(0.5).add(0.5));
  m.roughness = 0.86;
  m.emissiveNode = vec3(1, 0.45, 0.1).mul(split).mul(hot);
  return m;
}
