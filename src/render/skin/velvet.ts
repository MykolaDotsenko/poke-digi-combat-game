import * as THREE from 'three/webgpu';
import {
  atan,
  attribute,
  float,
  floor,
  mix,
  mx_noise_float,
  mx_worley_noise_float,
  normalLocal,
  normalViewGeometry,
  positionGeometry,
  positionLocal,
  sin,
  smoothstep,
  step,
  vec2,
  vec3,
} from 'three/tsl';
import type { Look } from '../look';
import { bump, drawn, fringe, quill, rgb, scatter, soften, vivid, type N, type Power } from './parts';

/**
 * Hide of the beasts built by tools/build_desman.py: no picture is wrapped around them, the colour comes with each point.
 * `quill().y` says what the skin is: 0 fur, 1 bare skin and horn, 2 nanotech plate, 3 bell metal, 4 scales of a flat tail.
 * `quill().x` is the distance from the middle of the nearest ripple mark (1 = none); on bell metal, how far down the bell.
 */
const kinds = () => {
  const U: N = quill().toVar(),
    is = (k: number): N => step(k - 0.5, U.y).mul(step(U.y, k + 0.5));
  return { near: U.x as N, fur: is(0), skin: is(1), plate: is(2), bell: is(3), scale: is(4) };
};
/** Three rings around one middle, drawn like the ones a drop leaves on water. They run outwards when she wakes. */
const ripple = (near: N, pw: Power): N => {
  const ring = (at: number, w: number): N => smoothstep(w, w * 0.45, near.sub(at).abs()),
    run: N = sin(near.mul(16).sub(pw.time.mul(3.2)))
      .mul(0.5)
      .add(0.5);
  return ring(0.12, 0.1).add(ring(0.45, 0.075)).add(ring(0.78, 0.055)).clamp(0, 1).mul(run.mul(0.45).add(0.65));
};
export function velvet(pw: Power, look: Look, alt: boolean, form = 0): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionGeometry,
    n: N = normalViewGeometry,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    { near, fur, skin, plate, bell, scale } = kinds(),
    lamp: N = alt ? vec3(1, 0.78, 0.36) : rgb(look.jewel.high),
    beat: N = sin(pw.time.mul(2.1).sub(p.y.mul(2.4)))
      .mul(0.5)
      .add(0.5);
  let raw: N = vivid(attribute('color', 'vec3'), 1.12);
  if (alt) {
    const l: N = raw.dot(vec3(0.3, 0.55, 0.15));
    raw = mix(raw, mix(vec3(0.05, 0.07, 0.16), vec3(0.62, 0.74, 0.92), smoothstep(0.02, 0.75, l)), fur.max(scale).mul(0.85));
  }
  // Locks lie along the body, broad and soft, like strokes of a wide brush.
  const lock: N = mx_noise_float(p.mul(vec3(15, 5, 15))),
    fine: N = mx_noise_float(p.mul(vec3(46, 15, 46))),
    mark: N = ripple(near, pw).mul(fur.max(plate)),
    // Rows of scales on the tail, each one a small crescent.
    cell: N = mx_worley_noise_float(p.mul(vec3(17, 26, 17))),
    crease: N = smoothstep(0.34, 0.62, cell);
  let paint: N = raw
    .mul(mix(float(1), smoothstep(-0.35, 0.4, lock).mul(0.13).add(0.93).add(fine.mul(0.03)), fur))
    .mul(crease.mul(scale).mul(-0.32).add(1));
  let rough: N = mix(float(0.78), float(0.42), skin.max(scale)),
    shine: N = float(0),
    emit: N = paint.mul(vec3(0.07, 0.055, 0.075));
  // Water beads off her coat: a cool sheen along the edge.
  emit = emit.add(
    paint
      .add(0.05)
      .mul(vec3(1, 0.86, 1))
      .mul(rim.pow(2.4))
      .mul(smoothstep(-0.3, 0.6, n.y))
      .mul(fur.mul(0.3).add(0.12)),
  );
  const height: N = lock.mul(0.0012).mul(fur).sub(crease.mul(0.0035).mul(scale));
  if (form === 1) {
    // Plates meet in fine seams that carry light; bells are turned metal with grooves, brightest at the lip.
    const seam: N = smoothstep(
        0.03,
        0,
        mx_worley_noise_float(p.mul(vec3(5.2, 6.4, 5.2)))
          .sub(0.62)
          .abs(),
      ).mul(plate),
      groove = (at: number): N => smoothstep(0.014, 0.004, near.sub(at).abs()),
      cut: N = groove(0.3).add(groove(0.36)).add(groove(0.8)).add(groove(0.94)).clamp(0, 1).mul(bell),
      tuned: N = sin(near.mul(210)).mul(0.5).add(0.5).mul(bell),
      // Round the big bell runs a row of lights: her own voice, drawn as it sounds.
      turn: N = atan(p.z, p.x).mul(36 / Math.PI),
      bar: N = floor(turn),
      loud: N = mx_noise_float(vec3(bar.mul(0.37), pw.time.mul(1.7), 3))
        .mul(0.5)
        .add(0.42)
        .add(pw.glow.mul(0.12))
        .clamp(0.08, 0.95),
      print: N = smoothstep(0.36, 0.26, turn.sub(bar).sub(0.5).abs())
        .mul(smoothstep(loud, loud.sub(0.12), near.sub(0.58).abs().div(0.17)))
        .mul(step(vec2(p.x, p.z).length(), 0.42))
        .mul(step(0.82, p.y))
        .mul(step(p.y, 1.4))
        .mul(bell),
      ringing: N = smoothstep(0.75, 1, sin(near.mul(7).sub(pw.time.mul(4)))).mul(bell);
    shine = plate.mul(0.72).add(bell.mul(0.94));
    rough = mix(rough, tuned.mul(0.08).add(0.27), bell);
    rough = mix(rough, float(0.4), plate);
    paint = mix(paint, mix(vec3(0.44, 0.23, 0.31), vec3(0.95, 0.7, 0.76), smoothstep(-0.4, 0.75, n.y.add(tuned.mul(0.05)))), bell);
    paint = paint.mul(cut.mul(-0.7).add(1)).mul(print.mul(-0.6).add(1)).mul(seam.mul(-0.5).add(1));
    emit = emit
      .add(lamp.mul(cut.mul(0.75).add(seam.mul(0.4))).mul(beat.mul(0.4).add(0.6)))
      .add(lamp.mul(print).mul(beat.mul(0.35).add(0.75)))
      .add(lamp.mul(ringing).mul(pw.glow.mul(0.35).add(0.06)))
      .add(paint.mul(bell).mul(rim.pow(2)).mul(0.35));
  } else if (pw.divine) {
    // Divine: nacre. The coat turns to mother-of-pearl, its colour runs with the angle.
    const D: N = pw.divine,
      turn: N = rim.mul(2.6).add(p.y.mul(1.7)).add(lock.mul(0.5)),
      nacre: N = mix(
        mix(vec3(1, 0.88, 0.93), vec3(1, 0.62, 0.8), smoothstep(-0.3, 1, sin(turn))),
        vec3(0.62, 0.84, 1),
        smoothstep(0.35, 1, sin(turn.add(2.2))).mul(0.75),
      ),
      dark: N = smoothstep(0.3, 0.06, raw.dot(vec3(0.3, 0.55, 0.15)));
    paint = mix(
      paint,
      nacre.mul(lock.mul(0.08).add(0.92)).mul(mix(float(1), vec3(0.82, 0.6, 0.76), dark.mul(0.55))),
      D.mul(fur.max(scale)),
    );
    rough = mix(rough, float(0.36), D.mul(fur.max(scale)));
    emit = emit.add(nacre.mul(rim.pow(1.5)).mul(D).mul(0.3));
  }
  paint = mix(paint, lamp.mul(0.9), mark.mul(0.75));
  emit = emit
    .add(lamp.mul(mark).mul(beat.mul(0.2).add(0.4).add(pw.glow.mul(0.9))))
    .add(
      pw.tint
        .mul(pw.glow)
        .mul(smoothstep(0.45, 0.85, rim))
        .mul(0.42),
    )
    .add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.25)));
  m.normalNode = bump(height, 1);
  (m as any).colorNode = paint;
  m.roughnessNode = rough;
  m.metalnessNode = shine;
  m.envMapIntensity = 1.15;
  m.emissiveNode = emit;
  if (pw.ghost) {
    const l: N = paint.dot(vec3(0.3, 0.55, 0.15)),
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
  drawn(m, (m as any).colorNode, shine);
  scatter(m, p, pw);
  return m;
}
/** Dense short fur in layers: longest on the back and the cheeks, none on the snout, the paws and the tail. `size` = height of the beast, metres. */
export function nap(m: THREE.MeshStandardNodeMaterial, pw: Power, size: number): THREE.Material {
  const p: N = positionGeometry,
    K: N = attribute('layer', 'float'),
    { fur } = kinds(),
    small = size < 1,
    // The snout is thin and far in front, so the fur ends where the body does.
    snout: N = smoothstep(small ? 0.42 : 0.42, small ? 0.33 : 0.3, p.x),
    // Bare round the eyes: small as they are, they have to be seen.
    bare: N = smoothstep(
      small ? 0.07 : 0.095,
      small ? 0.12 : 0.17,
      vec3(p.x, p.y, p.z.abs())
        .sub(small ? vec3(0.302, 0.47, 0.108) : vec3(0.245, 1.7, 0.12))
        .length(),
    ),
    long: N = fur
      .mul(bare)
      .mul(small ? 0.012 : 0.011)
      .mul(snout.mul(0.86).add(0.14)),
    tuft: N = mx_noise_float(p.mul(small ? 15 : 9))
      .mul(0.4)
      .add(1),
    out: N = long.mul(tuft).mul(K),
    sway: N = sin(pw.time.mul(1.5).add(p.y.mul(5)).add(p.x.mul(3))).mul(0.12);
  m.positionNode = positionLocal.add((normalLocal as N).mul(out)).add(vec3(sway, -0.62, 0).mul(out).mul(K));
  const hair: N = mx_noise_float(p.mul(vec3(66, 25, 66)))
      .mul(0.5)
      .add(0.5),
    lock: N = mx_noise_float(p.mul(vec3(30, 12, 30)))
      .mul(0.5)
      .add(0.5);
  const there: N = long.greaterThan(0.002);
  soften(m, hair.mul(0.55).add(lock.mul(0.45)).sub(K.mul(0.27).add(0.3)).sub(fringe().oneMinus()));
  m.maskNode = m.maskNode ? (m.maskNode as N).and(there) : there;
  const depth: N = K.mul(0.24).add(0.84);
  m.normalNode = normalViewGeometry;
  (m as any).colorNode = (m as any).colorNode.mul(depth);
  m.emissiveNode = (m.emissiveNode as N).mul(depth);
  m.roughness = 0.85;
  return m;
}
