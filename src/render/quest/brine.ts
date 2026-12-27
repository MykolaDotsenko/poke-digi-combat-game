import * as THREE from 'three/webgpu';
import {
  abs,
  attribute,
  float,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { toView } from '../lands/kit';
import { blend, type Climate } from './climate';

/** Every kind of water by the sea: the sheet that comes and goes, a wave that breaks, a spout, a whirl, the pool in a cleft. */

type N = any;
type Dial = { value: number } & N;

/** Colour of the depth, and colour of the light in it, by the weather. */
const depth = (w: Parameters<typeof blend>[0]) =>
  blend(w, vec3(0.045, 0.24, 0.29), vec3(0.03, 0.16, 0.25), vec3(0.01, 0.062, 0.088), vec3(0.03, 0.2, 0.28));
const shine = (w: Parameters<typeof blend>[0]) =>
  blend(w, vec3(0.62, 0.86, 0.78), vec3(1, 0.66, 0.6), vec3(0.32, 0.56, 0.54), vec3(1, 0.82, 0.6));

/** The sea as far as one sees. It lies still under whoever goes over it: the picture is made from the place, not from the sheet. */
export function sheet(t: N, clime: Climate) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true }),
    at: N = positionWorld,
    x: N = at.x.add(clime.origin),
    z: N = at.z,
    w = clime.mask(x),
    storm: N = w.third,
    // the long swell lifts the sheet itself; in the storm it is as high as a child
    swell: N = sin(x.mul(0.42).add(t.mul(1.1)).add(z.mul(0.5)))
      .add(sin(x.mul(0.23).sub(t.mul(0.7)).add(z.mul(0.86))).mul(0.8))
      .mul(mix(float(0.05), float(0.24), storm)),
    small: N = mx_noise_float(vec3(x.mul(0.8).sub(t.mul(0.45)), z.mul(1.9).add(t.mul(0.2)), t.mul(0.35))),
    wide: N = mx_noise_float(vec3(x.mul(0.27).add(t.mul(0.18)), z.mul(0.7), t.mul(0.1))),
    // foam is lace: thin seams between cells that drift
    fold: N = mx_fractal_noise_float(vec3(x.mul(0.34).sub(t.mul(0.12)), z.mul(0.72), t.mul(0.12)), 3),
    lace: N = smoothstep(0.075, 0.01, abs(fold.add(small.mul(0.1)))),
    caps: N = smoothstep(0.2, 0.5, wide.add(small.mul(0.4))),
    foam: N = lace.mul(mix(float(0.22), caps.mul(0.75).add(0.2), storm)),
    glint: N = smoothstep(0.36, 0.62, small.add(wide.mul(0.5)));
  m.positionNode = (positionLocal as N).add(vec3(0, swell, 0));
  m.colorNode = mix(depth(w).mul(wide.mul(0.5).add(1)), vec3(0.8, 0.95, 0.96), foam);
  m.emissiveNode = shine(w)
    .mul(glint.mul(0.2))
    .add(depth(w).mul(0.34))
    .add(vec3(0.3, 0.42, 0.44).mul(foam).mul(0.5));
  m.roughnessNode = mix(float(0.14), float(0.8), foam);
  m.normalNode = toView(
    vec3(small.mul(0.2).add(wide.mul(mix(float(0.1), float(0.5), storm))), 1, wide.mul(0.2).add(small.mul(0.1))).normalize(),
  );
  m.opacityNode = smoothstep(-46, -20, z);
  m.envMapIntensity = 0.8;
  m.fog = false;
  // it ends before the camera, and in small pieces: one huge sheet that passes under the lens is cut imprecisely
  const o = new THREE.Mesh(new THREE.PlaneGeometry(130, 57, 78, 34).rotateX(-Math.PI / 2).translate(0, 0, -20), m);
  o.renderOrder = -1;
  return o;
}

/** The sea lifts a boat on its palm: a hump one high, two across; scaled by whoever holds it. */
export function palm(t: N, clime: Climate) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false }),
    at: N = positionWorld,
    q: N = positionLocal,
    x: N = at.x.add(clime.origin),
    w = clime.mask(x),
    // water climbs towards the top from all sides
    run: N = mx_fractal_noise_float(vec3(x.mul(1.1), q.y.mul(2.2).sub(t.mul(0.7)), at.z.mul(1.1)), 3),
    lace: N = smoothstep(0.09, 0.01, abs(run)),
    top: N = smoothstep(0.55, 0.95, q.y),
    foot: N = smoothstep(0.02, 0.16, q.y);
  m.positionNode = q.add(vec3(0, run.mul(0.07).mul(foot), 0));
  m.colorNode = mix(depth(w).mul(1.5), vec3(0.84, 0.98, 0.98), lace.mul(0.6).add(top.mul(0.25)));
  m.emissiveNode = shine(w)
    .mul(0.12)
    .add(depth(w).mul(0.7))
    .add(vec3(0.3, 0.44, 0.44).mul(lace).mul(0.5));
  m.roughnessNode = float(0.2);
  m.opacityNode = foot.mul(0.9);
  m.fog = false;
  const g = new THREE.PlaneGeometry(2, 2, 26, 18).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.min(1, (Math.abs(p.getX(i)) ** 2.6 + Math.abs(p.getZ(i)) ** 2.6) ** (1 / 2.6)),
      u = Math.min(1, (1 - r) / 0.62);
    p.setY(i, u * u * (3 - 2 * u));
  }
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, m);
  o.renderOrder = 1;
  return o;
}

/** From its back over the crest and down its hollow face: x forward, y up, for a wave one metre high. */
const PROFILE: readonly (readonly [number, number])[] = [
  [-2.5, -0.05],
  [-1.9, 0.1],
  [-1.3, 0.36],
  [-0.8, 0.68],
  [-0.36, 0.92],
  [0.02, 1.02],
  [0.32, 0.98],
  [0.5, 0.84],
  [0.54, 0.68],
  [0.44, 0.6],
  [0.32, 0.68],
  [0.16, 0.7],
  [0.03, 0.56],
  [0, 0.36],
  [0.08, 0.17],
  [0.3, 0.04],
  [0.62, -0.02],
];
const LIP = 9 / (PROFILE.length - 1);
/** A wave that never stops breaking; it runs towards +X. `k` = how much of it there is. */
export function breaker(t: N, wide = 5, seed = 0) {
  const line = new THREE.SplineCurve(PROFILE.map(([x, y]) => new THREE.Vector2(x, y))),
    n = 45,
    rows = 34,
    pos: number[] = [],
    st: number[] = [],
    idx: number[] = [];
  for (let j = 0; j < rows; j++) {
    const v = j / (rows - 1),
      z = (v - 0.62) * wide,
      // it is highest on the way itself, bends back at both ends and sinks into the ground there
      far = (v - 0.62) / (v > 0.62 ? 0.38 : 0.62),
      h = (1 - far * far) ** 0.6 * (1 + 0.09 * Math.sin(v * 11 + seed) + 0.05 * Math.sin(v * 27 + seed * 2));
    for (let i = 0; i < n; i++) {
      const { x, y } = line.getPoint(i / (n - 1));
      pos.push(x * (0.45 + 0.55 * h) - far * far * 1.7 + 0.16 * Math.sin(v * 13 + seed), y * h, z);
      st.push(i / (n - 1), v);
      if (i && j) {
        const c = j * n + i;
        idx.push(c, c - 1, c - n, c - 1, c - n - 1, c - n);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(st, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.3 }),
    k: Dial = uniform(0),
    q: N = uv(),
    p: N = positionLocal,
    // water climbs the back and falls down the face
    run: N = q.x.mul(4.2).sub(t.mul(1.7)),
    streak: N = mx_fractal_noise_float(vec3(run.mul(0.7), q.y.mul(wide * 2.6), seed), 3),
    fine: N = mx_fractal_noise_float(vec3(run.mul(2.4), q.y.mul(wide * 5), t.mul(0.5)), 2),
    froth: N = streak.mul(0.6).add(fine.mul(0.5)),
    lip: N = smoothstep(0.17, 0.01, abs(q.x.sub(LIP)).add(froth.mul(0.16))),
    foot: N = smoothstep(0.84, 0.96, q.x.add(froth.mul(0.14))),
    lace: N = smoothstep(0.07, 0.01, abs(froth)).mul(0.75),
    foam: N = lip.add(foot).add(lace).clamp(0, 1),
    // light comes through where the wall is thin: just under the crest
    thin: N = smoothstep(0.1, 0.95, p.y),
    hollow: N = smoothstep(0.6, 0.72, q.x).mul(smoothstep(0.98, 0.85, q.x));
  m.positionNode = p.add(vec3(froth.mul(0.1), fine.mul(0.11).mul(smoothstep(0.2, 0.9, p.y)), froth.mul(0.12)));
  m.colorNode = mix(
    mix(vec3(0.01, 0.075, 0.13), vec3(0.09, 0.46, 0.5), thin)
      .mul(hollow.mul(-0.45).add(1))
      .mul(streak.mul(0.9).add(1)),
    vec3(0.84, 0.99, 0.98),
    foam.mul(0.94),
  );
  // the crest is torn, and both ends run out into rags
  m.opacityNode = smoothstep(0, 0.3, k.add(froth.mul(0.3)))
    .mul(smoothstep(0.02, 0.2, q.x.add(froth.mul(0.1))))
    .mul(smoothstep(0.03, 0.12, q.y.add(froth.mul(0.12))))
    .mul(smoothstep(0.97, 0.86, q.y.add(froth.mul(0.12))))
    .mul(smoothstep(0.55, 0.3, fine.mul(lip).mul(1.5)));
  m.fog = false;
  const mesh = new THREE.Mesh(g, m);
  mesh.renderOrder = 5;
  mesh.frustumCulled = false;
  return { mesh, k };
}

/** Water that breaks out from below: a column `w` wide and `h` high, its foot at zero. A low one only boils. */
export function jet(t: N, w: number, h: number, seed: number, low = false) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.2 }),
    k: Dial = uniform(0),
    u: N = uv(),
    v: N = u.y.div(k.max(0.02)),
    x: N = u.x.sub(0.5).mul(2),
    y: N = u.y.mul(h),
    climb: N = t.mul(low ? 1.6 : 6.5),
    // the whole column sways, and what climbs in it climbs in strands
    bent: N = x.add(mx_noise_float(vec3(y.mul(0.34).sub(climb.mul(0.3)), seed, t.mul(0.5))).mul(low ? 0.1 : 0.2)),
    strand: N = mx_fractal_noise_float(vec3(bent.mul(w * 1.5).add(seed), y.mul(0.42).sub(climb.mul(0.42)), t.mul(0.4)), 3),
    fine: N = mx_noise_float(vec3(bent.mul(w * 3.4).add(seed), y.mul(1.5).sub(climb), 2)),
    crown: N = smoothstep(0.72, 1, v),
    wide: N = low
      ? float(1).sub(v.mul(v)).max(0).sqrt().mul(0.86)
      : crown
          .mul(0.44)
          .add(0.4)
          .add(smoothstep(0.14, 0, v).mul(0.24)),
    away: N = abs(bent).div(wide.max(0.05)),
    edge: N = float(1)
      .sub(away)
      .add(strand.mul(0.3))
      .add(fine.mul(crown.mul(0.5).add(0.16))),
    body: N = smoothstep(0.02, 0.1, edge).mul(smoothstep(1.02, 0.9, v.add(fine.mul(0.14)))),
    // round like a trunk of glass: dark at the sides, light where it is thick
    round: N = float(1).sub(away.mul(away)).max(0),
    foam: N = smoothstep(0.34, 0.06, edge)
      .add(smoothstep(0.1, 0.34, strand.add(fine.mul(0.45))).mul(0.85))
      .add(crown.mul(0.55))
      .add(low ? 0.3 : 0)
      .clamp(0, 1);
  m.colorNode = mix(mix(vec3(0.03, 0.22, 0.32), vec3(0.2, 0.62, 0.68), round), vec3(0.88, 1, 1), foam.mul(0.92));
  m.opacityNode = body
    .mul(foam.mul(0.2).add(0.76))
    .mul(smoothstep(0, 0.08, k))
    .clamp(0, 1);
  m.fog = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m);
  mesh.renderOrder = 5;
  return { mesh, k };
}

/** Somebody who is water: over whatever `m` paints run threads of light, faster below than above. */
export function flowing<T extends THREE.Material>(m: T, t: N, speed = 1): T {
  const o = m as N,
    q: N = positionLocal,
    run: N = mx_fractal_noise_float(vec3(q.x.mul(2.1).add(q.z.mul(1.3)), q.y.mul(1.15).add(t.mul(0.55 * speed)), q.z.mul(2.1).sub(q.x)), 3),
    thread: N = smoothstep(0.07, 0.005, abs(run)),
    deep: N = smoothstep(-0.35, 0.3, run),
    // only what is blue is water; boats, nets and brass stay what they are
    tint: N = attribute('color', 'vec3'),
    wet: N = smoothstep(0.02, 0.1, tint.z.sub(tint.x)),
    c: N = o.colorNode;
  o.colorNode = mix(c, c.mul(mix(vec3(0.42, 0.55, 0.75), vec3(1.15, 1.15, 1.1), deep)), wet);
  o.emissiveNode = (o.emissiveNode as N).add(vec3(0.34, 0.8, 0.8).mul(thread.mul(0.55).mul(wet)));
  return m;
}

/** A whirlpool that stands up round somebody: a bowl one metre in radius at its rim and one high. */
export function whirl(t: N) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.12, depthWrite: false }),
    k: Dial = uniform(0),
    u: N = uv(),
    // noise on a circle has no seam; the rim is slower than the middle, so everything is drawn out into spirals
    a: N = u.x
      .mul(Math.PI * 2)
      .add(u.y.mul(3.4))
      .sub(t.mul(4.4)),
    round: N = vec2(sin(a), sin(a.add(Math.PI / 2))),
    band: N = mx_fractal_noise_float(vec3(round.mul(1.3), u.y.mul(5.5).add(t.mul(0.5))), 3),
    fine: N = mx_noise_float(vec3(round.mul(4.6), u.y.mul(15).add(t.mul(1.4)))),
    froth: N = band.mul(0.8).add(fine.mul(0.35)),
    lace: N = smoothstep(0.1, 0.01, abs(froth)),
    rim: N = smoothstep(0.7, 0.92, u.y.add(froth.mul(0.24))),
    foam: N = lace.mul(0.85).add(rim).clamp(0, 1);
  m.colorNode = mix(mix(vec3(0.012, 0.09, 0.15), vec3(0.08, 0.42, 0.48), u.y.add(band.mul(0.6)).clamp(0, 1)), vec3(0.86, 1, 0.99), foam);
  m.opacityNode = foam
    .mul(0.5)
    .add(0.5)
    .mul(smoothstep(0, 0.1, u.y))
    .mul(smoothstep(1, 0.84, u.y.add(froth.mul(0.42))))
    .mul(k)
    .clamp(0, 1);
  m.fog = false;
  const shape = new THREE.SplineCurve(
      [
        [0.24, 0.02],
        [0.5, 0.04],
        [0.74, 0.14],
        [0.9, 0.38],
        [0.97, 0.7],
        [1.03, 1],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    ).getPoints(22),
    mesh = new THREE.Mesh(new THREE.LatheGeometry(shape, 72), m);
  mesh.renderOrder = 6;
  return { mesh, k };
}
