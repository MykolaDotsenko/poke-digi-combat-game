import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraViewMatrix,
  clamp,
  float,
  floor,
  mix,
  mx_noise_float,
  mx_worley_noise_float,
  mx_worley_noise_vec2,
  normalGeometry,
  normalLocal,
  normalViewGeometry,
  positionGeometry,
  positionLocal,
  sin,
  smoothstep,
  step,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import type { Look, Pelt } from '../look';
import { SUN, bump, drawn, fringe, quill, rgb, soften, vivid, worn, type N, type Power } from './parts';

/**
 * Coat of the beasts with combed fur: tools/build_siroman.py, tools/build_squirrel.py. The colour comes with each point, and large locks are sculpted;
 * what is drawn here is the hair on them. `quill().y` = 0 fur, 1 bare skin, 2 plate, 3 blade, 4 claw, 5 lock; `quill().x` = length of the
 * hair, or how far along the blade or the lock.
 */
const kinds = () => {
  const U: N = quill().toVar(),
    is = (k: number): N => step(k - 0.5, U.y).mul(step(U.y, k + 0.5));
  return { long: U.x as N, fur: is(0), skin: is(1), plate: is(2), blade: is(3), claw: is(4), lock: is(5) };
};
/** The Wagon, seven stars by which the steppe finds its way: four on the shoulder, three down the arm (metres forward, metres up). */
const WAGON: readonly (readonly [number, number])[] = [
  [0.07, 1.745],
  [-0.075, 1.735],
  [-0.06, 1.6],
  [0.055, 1.585],
  [0.03, 1.475],
  [-0.01, 1.375],
  [0.035, 1.26],
];
const wagon = (p: N): { line: N; star: N } => {
  const q: N = vec2(p.x, p.y);
  let line: N = float(1),
    star: N = float(1);
  WAGON.forEach((a, i) => {
    const [bx, by] = WAGON[i === 3 ? 0 : i + 1] ?? [0, 0],
      A: N = q.sub(vec2(...a));
    star = star.min(A.length());
    const join = (x: number, y: number) => {
      const B: N = vec2(x - a[0], y - a[1]);
      line = line.min(A.sub(B.mul(clamp(A.dot(B).div(B.dot(B)), 0, 1))).length());
    };
    if (i < 6) join(bx, by);
    if (i === 3) join(...WAGON[4]);
  });
  const outer: N = smoothstep(0.27, 0.31, p.z.abs()).mul(smoothstep(0.05, 0.35, (normalGeometry as N).z.mul(p.z.sign())));
  return { line: smoothstep(0.0045, 0.002, line).mul(outer), star: smoothstep(0.016, 0.01, star).mul(outer) };
};
/** The first of them, the wolf. */
const WOLF: Pelt = {
  mark: 'wagon',
  head: 2.03,
  blade: [
    [0.16, 0.2, 0.32],
    [0.78, 0.86, 1],
  ],
  sky: [
    [0.01, 0.016, 0.085],
    [0.03, 0.055, 0.22],
    [0.12, 0.17, 0.52],
    [0.42, 0.3, 0.7],
  ],
  pale: [0.74, 0.84, 1.06],
  star: [0.95, 0.97, 1],
  rim: [0.42, 0.62, 1],
};
/** A cut of the Oak on each shoulder: rings of the years, drawn by a hand that was in a hurry, and a drop of resin in the middle. */
const rings = (p: N): { line: N; star: N } => {
  const q: N = vec2(p.x.sub(0.004), p.y.sub(1.325)),
    d: N = q.length().add(mx_noise_float(p.mul(16)).mul(0.007)),
    outer: N = smoothstep(0.19, 0.23, p.z.abs()).mul(smoothstep(0.05, 0.35, (normalGeometry as N).z.mul(p.z.sign()))),
    ring = (r: number, w: number): N => smoothstep(w, w * 0.4, d.sub(r).abs());
  return {
    line: ring(0.03, 0.0045).add(ring(0.053, 0.005)).add(ring(0.079, 0.0055)).min(1).mul(outer),
    star: smoothstep(0.015, 0.009, d).mul(outer),
  };
};
/** A piece of comb on each shoulder: seven cells, and light in the middle one. */
const cells = (p: N): { line: N; star: N } => {
  const q: N = vec2(p.x.add(0.005), p.y.sub(1.665)),
    outer: N = smoothstep(0.27, 0.31, p.z.abs()).mul(smoothstep(0.05, 0.35, (normalGeometry as N).z.mul(p.z.sign()))),
    hex = (x: number, y: number): N => {
      const a: N = q.sub(vec2(x, y)).abs();
      return a.x.max(a.x.mul(0.5).add(a.y.mul(0.866)));
    },
    R = 0.031;
  let line: N = float(0),
    full: N = smoothstep(R * 0.62, R * 0.4, hex(0, 0));
  for (let i = 0; i < 7; i++) {
    const a = ((i - 1) / 6) * Math.PI * 2,
      d = i ? R * 2.1 : 0,
      h: N = hex(Math.cos(a) * d, Math.sin(a) * d);
    line = line.max(smoothstep(0.0052, 0.002, h.sub(R).abs()));
    if (i === 2 || i === 4) full = full.max(smoothstep(R * 0.62, R * 0.4, h).mul(0.6));
  }
  return { line: line.mul(outer), star: full.mul(outer) };
};
/** Night over the steppe: deep blue, a milky road across it, and stars of two sizes that take turns to shine. */
const sky = (p: N, t: N, c: Pelt['sky']): { night: N; stars: N } => {
  const road: N = smoothstep(
      0.62,
      0.06,
      p.y
        .sub(1.45)
        .sub(p.x.mul(0.9))
        .add(p.z.mul(0.5))
        .add(mx_noise_float(p.mul(3.1)).mul(0.24))
        .abs(),
    ).mul(mx_noise_float(p.mul(6.5)).mul(0.34).add(0.62)),
    night: N = mix(
      mix(rgb(c[0]), rgb(c[1]), smoothstep(0.1, 2.3, p.y)),
      mix(rgb(c[2]), rgb(c[3]), mx_noise_float(p.mul(4)).mul(0.5).add(0.5)),
      road.mul(0.62),
    ),
    point = (size: number, small: number): N => {
      const g: N = p.mul(size),
        d: N = mx_worley_noise_float(g),
        turn: N = mx_noise_float(floor(g).mul(0.73).add(t.mul(0.5)))
          .mul(0.55)
          .add(0.7);
      return smoothstep(small, small * 0.35, d).mul(turn);
    };
  return { night, stars: point(26, 0.2).mul(0.75).add(point(9, 0.1).mul(1.5)) };
};
export function mane(pw: Power, look: Look, alt: boolean, form = 0): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(),
    pelt = look.pelt ?? WOLF,
    p: N = positionGeometry,
    n: N = normalViewGeometry,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    { long, fur: short, skin, plate, blade, claw, lock } = kinds(),
    fur: N = short.add(lock),
    lamp: N = alt ? vec3(1, 0.5, 0.3) : rgb(look.jewel.high),
    beat: N = sin(pw.time.mul(1.9).sub(p.y.mul(2.6)))
      .mul(0.5)
      .add(0.5);
  let raw: N = vivid(attribute('color', 'vec3'), 1.12);
  if (alt) {
    // The other wolf of the same litter: rust and cream.
    const l: N = raw.dot(vec3(0.3, 0.55, 0.15));
    raw = mix(raw, mix(vec3(0.07, 0.025, 0.02), vec3(0.98, 0.72, 0.46), smoothstep(0.01, 0.8, l)), fur.mul(0.85));
  }
  // Hair runs down the body, and back from the nose on the head.
  const along: N = mix(vec3(60, 13, 60), vec3(16, 60, 60), step(pelt.head, p.y)),
    strand: N = mx_noise_float(p.mul(along)),
    tuft: N = mx_noise_float(p.mul(along.mul(0.36)));
  // A wide brush first, then a thin one: every tuft has a light side and a dark one.
  let paint: N = raw.mul(mix(float(1), smoothstep(-0.35, 0.4, tuft).mul(0.14).add(0.93).add(strand.mul(0.05)), fur));
  // On a lock the brush leaves a few long lines that run together at the tip.
  const comb: N = mx_noise_float(p.mul(along.mul(1.25)).add(11));
  paint = paint.mul(
    smoothstep(0.1, 0.34, comb)
      .mul(-0.2)
      .mul(lock)
      .mul(smoothstep(1.02, 0.55, long))
      .add(1),
  );
  let rough: N = mix(mix(float(0.74), float(0.3), skin), float(0.22), claw),
    shine: N = float(0);
  // Light glides over hair in a band across the strands, not in a spot.
  const sun: N = cameraViewMatrix.mul(vec4(SUN, 0)).xyz,
    half: N = sun.add(vec3(0, 0, 1)).normalize(),
    lie: N = cameraViewMatrix.mul(vec4(0, -1, 0, 0)).xyz,
    flow: N = lie
      .sub(n.mul(lie.dot(n)))
      .add(n.mul(tuft.mul(0.22).add(strand.mul(0.12))))
      .normalize(),
    silk: N = float(1)
      .sub(flow.dot(half).pow(2))
      .max(0)
      .pow(22)
      .mul(smoothstep(-0.1, 0.5, n.dot(sun)));
  let emit: N = paint
    .mul(vec3(0.05, 0.055, 0.085))
    .add(
      paint
        .add(0.03)
        .mul(vec3(0.92, 0.97, 1.1))
        .mul(silk)
        .mul(fur)
        .mul(0.42),
    )
    // the moon behind him in every arena
    .add(
      paint
        .add(0.04)
        .mul(vec3(0.8, 0.92, 1.25))
        .mul(rim.pow(2.6))
        .mul(smoothstep(-0.4, 0.6, n.y))
        .mul(fur)
        .mul(0.42),
    );
  m.normalNode = bump(tuft.mul(0.0011).add(strand.mul(0.0004)).mul(fur), 1);
  if (form === 1) {
    // Plates meet in fine seams that carry light; a mane of blades, bright along the edge.
    const cell: N = mx_worley_noise_vec2(p.mul(vec3(4.6, 3.4, 4.6))),
      // straight edges between neighbours, as between hammered plates
      seam: N = smoothstep(0.022, 0.005, cell.y.sub(cell.x)).mul(plate),
      brushed: N = mx_noise_float(p.mul(vec3(150, 9, 150))),
      edge: N = smoothstep(0.35, 1, long).mul(blade),
      pulse: N = smoothstep(0.82, 1, sin(long.mul(5).sub(pw.time.mul(3.4)).add(p.y.mul(3)))).mul(blade),
      steel: N = mix(rgb(pelt.blade[0]), rgb(pelt.blade[1]), smoothstep(-0.3, 0.8, n.y.add(brushed.mul(0.18))));
    paint = mix(paint, mix(steel.mul(0.6), steel, edge), blade).mul(seam.mul(-0.7).add(1));
    shine = plate.mul(0.78).add(blade.mul(0.95));
    rough = mix(mix(rough, brushed.mul(0.05).add(0.4), plate), brushed.mul(0.07).add(0.24), blade);
    emit = emit
      .add(lamp.mul(seam).mul(beat.mul(0.45).add(0.4)))
      .add(
        lamp
          .mul(smoothstep(0.3, 0, long))
          .mul(blade)
          .mul(beat.mul(0.35).add(0.3)),
      )
      .add(lamp.mul(pulse).mul(pw.glow.mul(0.3).add(0.14)))
      .add(lamp.mul(claw).mul(0.7))
      .add(paint.mul(blade).mul(rim.pow(2)).mul(0.5));
  } else {
    const { line, star } = { wagon, rings, comb: cells }[pelt.mark](p),
      mark: N = line.mul(0.55).max(star).mul(fur),
      wink: N = sin(pw.time.mul(2.3).add(floor(p.y.mul(9)).mul(1.9)))
        .mul(0.22)
        .add(0.78);
    paint = mix(paint, lamp, mark.mul(0.8));
    emit = emit.add(lamp.mul(mark).mul(wink).mul(pw.glow.mul(1.3).add(0.75)));
    if (pw.divine) {
      const D: N = pw.divine.mul(fur),
        l: N = raw.dot(vec3(0.3, 0.55, 0.15)),
        { night, stars } = sky(p, pw.time, pelt.sky),
        // where he was white he is now moonlight, where he was grey there is sky
        moon: N = smoothstep(0.42, 0.72, l),
        coat: N = mix(night.mul(tuft.mul(0.16).add(1)), rgb(pelt.pale).mul(smoothstep(-0.6, 0.6, tuft).mul(0.2).add(0.82)), moon);
      paint = mix(paint, coat, D);
      emit = emit
        .add(night.mul(D).mul(moon.oneMinus()).mul(0.55))
        .add(rgb(pelt.star).mul(stars).mul(D).mul(moon.mul(-0.85).add(1)).mul(1.15))
        .add(rgb(pelt.rim).mul(rim.pow(2)).mul(D).mul(0.42));
      rough = mix(rough, float(0.5), D);
    }
  }
  emit = emit.add(
    pw.tint
      .mul(pw.glow)
      .mul(smoothstep(0.45, 0.85, rim))
      .mul(0.42),
  );
  m.roughnessNode = rough;
  m.metalnessNode = shine;
  m.envMapIntensity = 1.1;
  worn(m, paint, emit, pw, look.echo);
  drawn(m, (m as any).colorNode, shine);
  return m;
}
/** The short hair between the locks and on them, in layers: it lies the way the wind has combed it, and its tips are frosted. */
export function undercoat(m: THREE.MeshStandardNodeMaterial, pw: Power, small = false): THREE.Material {
  const p: N = positionGeometry,
    K: N = attribute('layer', 'float'),
    { long: L, fur } = kinds(),
    k = small ? 1.7 : 1,
    long: N = fur.mul(L).mul(small ? 0.013 : 0.01),
    tuft: N = mx_noise_float(p.mul(10 * k))
      .mul(0.35)
      .add(1),
    out: N = long.mul(tuft).mul(K),
    sway: N = sin(pw.time.mul(1.5).add(p.y.mul(5)).add(p.x.mul(3))).mul(0.14);
  m.positionNode = positionLocal.add((normalLocal as N).mul(out)).add(vec3(sway, -0.7, 0).mul(out).mul(K));
  const hair: N = mx_noise_float(p.mul(vec3(54, 17, 54).mul(k)))
      .mul(0.5)
      .add(0.5),
    lock: N = mx_noise_float(p.mul(vec3(26, 8, 26).mul(k)))
      .mul(0.5)
      .add(0.5);
  const there: N = long.greaterThan(0.002);
  soften(m, hair.mul(0.42).add(lock.mul(0.58)).sub(K.mul(0.29).add(0.26)).sub(fringe().oneMinus()));
  m.maskNode = m.maskNode ? (m.maskNode as N).and(there) : there;
  const depth: N = K.mul(0.3).add(0.8);
  m.normalNode = normalViewGeometry;
  (m as any).colorNode = (m as any).colorNode.mul(depth);
  m.emissiveNode = (m.emissiveNode as N).mul(depth);
  m.roughness = 0.85;
  return m;
}
