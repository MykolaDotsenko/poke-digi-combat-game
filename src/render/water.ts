import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  exp,
  fract,
  length,
  mix,
  mx_noise_float,
  normalWorld,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit, N } from './lands/kit';

/** What lives in the water of the Underice: rings of knocks, beads of air, bubbles, weeds and shafts of light. */
/** Seconds between two knocks of the great bell. */
export const TOLL = 7.5;
export const PEARL: N = vec3(1.25, 0.62, 0.98);
/** A ring that runs over the floor from the latest heavy blow, and a slower one from the bell behind. */
export const waves = ({ thud, t }: Kit, p: N): N => {
  const from: N = length(vec2(p.x.sub(thud.x), p.z.add(0.1))),
    front: N = from.sub(thud.y.mul(7.5)),
    near: N = smoothstep(0.55, 0, front.abs())
      .add(smoothstep(0.35, 0, front.add(1.1).abs()).mul(0.45))
      .mul(thud.z)
      .mul(smoothstep(1.25, 0.1, thud.y)),
    toll: N = fract(t.div(TOLL)).mul(TOLL),
    deep: N = length(vec2(p.x.sub(1.4), p.z.add(34))).sub(toll.mul(11).sub(4)),
    slow: N = smoothstep(1.5, 0, deep.abs())
      .mul(smoothstep(5, 3, toll))
      .mul(0.42);
  return near.add(slow);
};
/** Many small things that move by themselves: `at` = place and a lot of its own. */
function crowd(geo: THREE.BufferGeometry, m: THREE.Material, n: number, spot: (i: number) => number[]) {
  const f = new THREE.InstancedMesh(geo, m, n),
    at = new Float32Array(n * 4),
    I = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    at.set(spot(i), i * 4);
    f.setMatrixAt(i, I);
  }
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
  f.frustumCulled = false;
  return f;
}

/** Beads of air that roll along the ice and part before every step. */
export function beads(k: Kit, rnd: () => number) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: 0.04 }),
    a: N = attribute('at', 'vec4'),
    q: N = attribute('position', 'vec3'),
    r: N = a.w.pow(3).mul(0.115).add(0.02);
  let c: N = vec2(
    a.x
      .add(k.t.mul(a.w.mul(0.12).add(0.05)))
      .add(sin(k.t.mul(0.5).add(a.y.mul(9))).mul(0.12))
      .add(8.6)
      .mod(17.2)
      .sub(8.6),
    a.z.add(sin(k.t.mul(0.37).add(a.y.mul(20))).mul(0.16)),
  );
  for (const [x, y] of [
    [k.feet.x, k.feet.y],
    [k.feet.z, k.feet.w],
  ]) {
    const away: N = c.sub(vec2(x, 0)),
      d: N = length(away.mul(vec2(1, 1.25))).max(0.01),
      push: N = smoothstep(1.5, 0, d)
        .mul(smoothstep(1, 0.1, y))
        .mul(0.95);
    c = c.add(away.div(d).mul(push));
  }
  const wave: N = waves(k, vec3(c.x, 0, c.y)),
    hop: N = wave.mul(a.y.mul(0.3).add(0.12));
  // flattened against the ice, as air under it is
  m.positionNode = vec3(c.x, r.mul(0.62).add(hop), c.y).add(q.mul(r).mul(vec3(1, 0.7, 1)));
  const eye: N = cameraPosition.sub(positionWorld).normalize(),
    rim: N = eye.dot(normalWorld).clamp(0, 1).oneMinus();
  m.colorNode = vec3(0.35, 0.75, 0.85);
  m.emissiveNode = vec3(0.45, 0.95, 1)
    .mul(rim.pow(2.2).mul(0.85).add(0.05))
    .add(
      vec3(1, 1, 1)
        .mul(smoothstep(0.93, 0.99, normalWorld.dot(vec3(-0.42, 0.78, 0.46))))
        .mul(1.5),
    )
    .add(PEARL.mul(wave).mul(0.6));
  m.opacityNode = rim.pow(1.4).mul(0.75).add(0.16).add(wave.mul(0.3)).clamp(0, 1);
  m.envMapIntensity = 1.6;
  const all = 300,
    f = crowd(new THREE.IcosahedronGeometry(1, 2), m, all, () => {
      // most of them lie in strings, as they gather along the cups of the ice
      const s = Math.floor(rnd() * 26),
        u = rnd(),
        z = -4.6 + ((s * 0.618) % 1) * 6.4;
      return [((s * 0.381) % 1) * 17 - 8.5 + (u - 0.5) * 2.6, rnd(), z + Math.sin(u * 5 + s) * 0.34 + (rnd() - 0.5) * 0.16, rnd()];
    });
  k.lush.push((n) => {
    f.count = Math.round(all * n);
  });
  f.renderOrder = 2;
  k.g.add(f);
}
/** Bubbles on their way to the ice. Down here that way leads towards the feet. */
export function rising(k: Kit, rnd: () => number) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
    a: N = attribute('at', 'vec4'),
    q: N = attribute('position', 'vec3'),
    s: N = a.w.pow(3).mul(0.09).add(0.018),
    y: N = a.y.sub(k.t.mul(a.w.mul(0.75).add(0.5))).mod(9.5),
    sway: N = sin(k.t.mul(2.1).add(a.w.mul(50))).mul(0.09);
  m.positionNode = vec3(a.x.add(sway).add(q.x.mul(s)), y.add(q.y.mul(s)), a.z);
  const d: N = length(uv().sub(0.5)).mul(2),
    glint: N = smoothstep(0.24, 0.05, length(uv().sub(vec2(0.34, 0.68))));
  m.colorNode = vec3(0.5, 0.95, 1.05)
    .mul(smoothstep(0.5, 0.95, d).mul(0.7).add(0.05))
    .add(glint);
  m.opacityNode = smoothstep(1, 0.93, d)
    .mul(smoothstep(0, 0.35, y))
    .mul(smoothstep(9.5, 7, y))
    .mul(0.6);
  const all = 190,
    f = crowd(new THREE.PlaneGeometry(1, 1), m, all, (i) => {
      const c = i % 9; // they rise in chains, each chain from its own crack in the bed
      return i % 3
        ? [((c * 0.618) % 1) * 19 - 9.5 + (rnd() - 0.5) * 0.5, rnd() * 9.5, -8.5 + ((c * 0.37) % 1) * 8, rnd()]
        : [(rnd() - 0.5) * 22, rnd() * 9.5, -10 + rnd() * 12, rnd()];
    });
  k.lush.push((n) => {
    f.count = Math.round(all * n);
  });
  f.renderOrder = 3;
  k.g.add(f);
}
/** Weeds that are rooted in the lake bed overhead and reach for the light. */
export function weeds(k: Kit, rnd: () => number) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.55 }),
    p: N = positionLocal,
    v: N = uv();
  // the free end swings, the root far above does not
  const free: N = smoothstep(11, 1, p.y),
    slow: N = sin(k.t.mul(0.7).add(p.x.mul(0.8)).add(p.y.mul(0.55))),
    fast: N = sin(k.t.mul(1.5).add(p.z.mul(2)).add(p.y.mul(1.3))).mul(0.25);
  m.positionNode = p.add(vec3(slow.add(fast).mul(free).mul(0.42), 0, slow.mul(free).mul(0.2)));
  const vein: N = smoothstep(0.1, 0.02, v.x.sub(0.5).abs()),
    glow: N = smoothstep(9, 0.6, positionWorld.y);
  m.colorNode = mix(vec3(0.02, 0.07, 0.12), vec3(0.1, 0.36, 0.3), glow).mul(vein.mul(0.6).add(0.75));
  m.emissiveNode = vec3(0.03, 0.3, 0.3)
    .mul(glow.mul(glow))
    .mul(v.x.sub(0.5).abs().mul(1.5).add(0.3))
    .add(PEARL.mul(smoothstep(0.03, 0.005, v.y)).mul(0.9));
  m.envMapIntensity = 0.5;
  const list: THREE.BufferGeometry[] = [];
  const strand = (x: number, z: number, end: number, w: number) => {
    const n = 22,
      g = new THREE.PlaneGeometry(1, 1, 1, n),
      at = g.attributes.position,
      a = rnd() * 6.28,
      turn = (rnd() - 0.5) * 1.6;
    for (let i = 0; i < at.count; i++) {
      const u = at.getY(i) + 0.5,
        side = at.getX(i),
        y = end + u * (13 - end),
        ruff = 1 + 0.45 * Math.sin(u * 46 + a) * (side > 0 ? 1 : -1),
        broad = w * Math.min(1, u * 9 + 0.12) * (0.55 + 0.45 * Math.sin(Math.min(1, u * 2.4) * Math.PI * 0.62)) * ruff,
        b = a + turn * u;
      at.setXYZ(
        i,
        x + Math.sin(u * 5 + a) * 0.24 + Math.cos(b) * side * broad,
        y,
        z + Math.cos(u * 4 + a) * 0.2 + Math.sin(b) * side * broad * 0.5,
      );
    }
    g.computeVertexNormals();
    list.push(g);
  };
  for (const [x, z, end, n] of [
    [-8.6, -6.2, 1.5, 9],
    [9, -6.6, 1.9, 9],
    [-5.6, -10.4, 3, 6],
    [5.2, -11, 3.3, 6],
    [-12.4, -9.6, 1.4, 7],
    [12.8, -10.4, 1.6, 7],
    [-0.8, -13, 4.6, 4],
  ])
    for (let i = 0; i < n; i++) strand(x + (rnd() - 0.5) * 2.1, z + (rnd() - 0.5) * 1.6, end + rnd() ** 1.4 * 3.6, 0.13 + rnd() * 0.15);
  const f = new THREE.Mesh(mergeGeometries(list), m);
  f.frustumCulled = false;
  k.g.add(f);
}
/** Daylight that falls up through the clear spots of the ice. */
export function shafts(k: Kit, rnd: () => number) {
  const m = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
    u: N = uv(),
    lot: N = attribute('lot', 'float');
  const comb: N = mx_noise_float(vec3(u.x.mul(5).add(lot.mul(19)), u.y.mul(0.4), k.t.mul(0.13).add(lot.mul(7))))
      .mul(0.5)
      .add(0.5),
    soft: N = smoothstep(0, 0.32, u.x).mul(smoothstep(1, 0.68, u.x));
  m.colorNode = vec3(0.34, 0.95, 1);
  m.opacityNode = soft
    .mul(smoothstep(0.28, 0.8, comb))
    .mul(exp(u.y.mul(-2.1)))
    .mul(smoothstep(1, 0.55, u.y))
    .mul(smoothstep(0, 0.06, u.y))
    .mul(
      sin(k.t.mul(0.4).add(lot.mul(40)))
        .mul(0.25)
        .add(0.75),
    )
    .mul(0.34);
  const list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    const w = 1 + rnd() * 1.7,
      h = 7 + rnd() * 3,
      g = new THREE.PlaneGeometry(w, h, 1, 6).translate(0, h / 2, 0),
      at = g.attributes.position;
    for (let j = 0; j < at.count; j++) at.setX(j, at.getX(j) * (1 + (at.getY(j) / h) * 0.7) + at.getY(j) * 0.3);
    g.translate(-9.5 + i * 1.75 + (rnd() - 0.5), 0, -2.6 - rnd() * 8.5);
    g.setAttribute('lot', new THREE.Float32BufferAttribute(Array(at.count).fill(rnd()), 1));
    list.push(g);
  }
  const f = new THREE.Mesh(mergeGeometries(list), m);
  f.renderOrder = 1;
  f.frustumCulled = false;
  k.g.add(f);
}
