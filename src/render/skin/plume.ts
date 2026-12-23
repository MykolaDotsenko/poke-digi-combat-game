import { scatter, type N, type Power } from './parts';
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
  uv,
  vec3,
} from 'three/tsl';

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
