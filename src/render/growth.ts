import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  texture,
  Fn,
  If,
  float,
  length,
  mix,
  mx_noise_float,
  normalView,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  step,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toView, type Kit, type N } from './lands/kit';
import { fine } from './crust';
import { gale } from './quake';

/** What grows on the ground and stones of an arena and has a body of its own: cushions of moss, wild flowers, blades in front of the ring. */

/** One place for something that grows: where, which way is up there, how large. */
export interface Seat {
  at: THREE.Vector3;
  up: THREE.Vector3;
  size: number;
}
const UP = new THREE.Vector3(0, 1, 0);

/** Finds places on whatever part of these stones looks to the sky; `flat` = how level it must be, 0..1. */
export function ledges(on: THREE.Mesh[], rnd: () => number, each: number, size: [number, number], flat = 0.55): Seat[] {
  const out: Seat[] = [],
    turn = new THREE.Matrix3();
  for (const o of on) {
    o.updateMatrixWorld(true);
    turn.getNormalMatrix(o.matrixWorld);
    const s = new MeshSurfaceSampler(new THREE.Mesh(o.geometry));
    Object.assign(s, { randomFunction: rnd });
    s.build();
    for (let i = 0, tries = 0; i < each && tries < each * 14; tries++) {
      const at = new THREE.Vector3(),
        up = new THREE.Vector3();
      s.sample(at, up);
      up.applyMatrix3(turn).normalize();
      // moss likes the top and the side that is turned away from the sun a little
      if (up.y < flat - rnd() * 0.25) continue;
      out.push({ at: at.applyMatrix4(o.matrixWorld), up: up.lerp(UP, 0.35).normalize(), size: size[0] + rnd() ** 2 * (size[1] - size[0]) });
      i++;
    }
  }
  return out;
}

/** A dome with a torn hem. It is spiky at a closer look: every second ring of points is pulled out. */
function dome() {
  const g = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.56),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      out = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 4);
    p.setXYZ(i, x * out, y * 0.52, z * out);
  }
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g;
}
/** Colours of a cushion: its deep, its fuzz and the light in its edge. */
export interface Moss {
  deep: N;
  tip: N;
  rim: N;
}
/** Soft cushions of moss. They darken towards the stone and catch light on the fuzz of their edge. */
export function cushions(k: Kit, seats: Seat[], { deep, tip, rim }: Moss) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 1 }),
    q: N = positionLocal,
    w: N = positionWorld,
    own: N = attribute('position', 'vec3'),
    high: N = varying(own.y.mul(1.9)),
    // tiny stars of leaves: two noises, the finer one sits on top of the coarser
    star: N = mx_noise_float(w.mul(58)),
    lump: N = mx_noise_float(w.mul(13)),
    edge: N = (normalView as N).z.abs().oneMinus();
  m.positionNode = q.add((attribute('normal', 'vec3') as N).mul(mx_noise_float(q.mul(9)).mul(0.035)));
  m.normalNode = (normalView as N).add(vec3(star.mul(0.55), mx_noise_float(w.mul(58).add(9)).mul(0.55), 0)).normalize();
  m.colorNode = mix(deep, tip, smoothstep(0.05, 1.05, high.add(lump.mul(0.35)).add(star.mul(0.42)))).mul(high.mul(0.6).add(0.45).min(1));
  m.emissiveNode = (rim as N).mul(edge.pow(3)).mul(star.mul(0.5).add(0.7)).mul(high.min(1));
  m.envMapIntensity = 0.35;
  const mesh = new THREE.InstancedMesh(dome(), m, seats.length),
    o = new THREE.Object3D();
  seats.forEach(({ at, up, size }, i) => {
    o.position.copy(at).addScaledVector(up, size * -0.08);
    o.quaternion.setFromUnitVectors(UP, up);
    o.rotateY(i * 2.4);
    o.scale.set(size * (0.85 + ((i * 7) % 5) * 0.08), size * (0.75 + ((i * 3) % 4) * 0.14), size);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  k.lush.push((n) => (mesh.count = Math.round(seats.length * n)));
  k.g.add(mesh);
  return mesh;
}

/** A thin stalk with a leaf and an open flower of `n` petals; `cup` = how far they are closed. The mark: 0 stalk, 1 petal, 2 heart. */
function flower(n: number, cup: number, wide: number) {
  const list: THREE.BufferGeometry[] = [],
    mark = (g: THREE.BufferGeometry, v: number) => {
      g.setAttribute('mark', new THREE.Float32BufferAttribute(Array(g.attributes.position.count).fill(v), 1));
      list.push(g.index ? g.toNonIndexed() : g);
    };
  mark(new THREE.CylinderGeometry(0.011, 0.016, 1, 4, 3, true).translate(0, 0.5, 0), 0);
  for (const [y, a] of [
    [0.3, 0.4],
    [0.46, 2.9],
  ])
    mark(new THREE.PlaneGeometry(0.05, 0.3, 1, 2).translate(0, 0.15, 0).rotateX(0.9).rotateY(a).translate(0, y, 0), 0);
  for (let i = 0; i < n; i++) {
    const g = new THREE.CircleGeometry(0.5, 7).scale(wide, 1, 1).translate(0, 0.46, 0),
      p = g.attributes.position;
    // a petal is a little hollow
    for (let j = 0; j < p.count; j++) p.setZ(j, (p.getY(j) - 0.4) ** 2 * 0.35 + p.getX(j) ** 2 * 0.5);
    mark(
      g
        .rotateX(Math.PI / 2 - cup - (i % 2) * 0.16)
        .rotateY((i / n) * Math.PI * 2)
        .scale(0.15, 0.15, 0.15)
        .translate(0, 1, 0),
      1,
    );
  }
  mark(new THREE.SphereGeometry(0.034, 6, 4).scale(1, 0.7, 1).translate(0, 1.012, 0), 2);
  const g = mergeGeometries(list);
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}
/** Kinds of flowers of the open field. */
const FIELD = {
  poppy: { shape: [5, 0.62, 0.95], petal: '#e8261a', heart: '#1a1016' },
  cornflower: { shape: [9, 0.35, 0.42], petal: '#4467f0', heart: '#7a3fd0' },
  daisy: { shape: [12, 0.06, 0.3], petal: '#fff8ea', heart: '#f2b21c' },
} as const;
export type Bloom = keyof typeof FIELD;
/** A field of one kind; it nods in the wind and bows to blows like the grass does. */
export function flowers(k: Kit, kind: Bloom, seats: Seat[]) {
  const { shape, petal, heart } = FIELD[kind],
    m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.7 }),
    q: N = positionLocal,
    y: N = attribute('position', 'vec3').y,
    kindOf: N = attribute('mark', 'float'),
    tint = (c: string): N => {
      const { r, g, b } = new THREE.Color(c);
      return vec3(r, g, b);
    },
    wind: N = sin(k.t.mul(1.7).add(q.x.mul(0.9)).add(q.z.mul(0.6)))
      .mul(0.5)
      .add(sin(k.t.mul(4.1).add(q.x.mul(5))).mul(0.14))
      .add(0.4),
    bow: N = gale(k.blows, q);
  m.positionNode = q.add(
    vec3(wind.mul(0.11).add(bow.x.mul(0.5)), length(bow).mul(-0.14), bow.y.mul(0.5).add(wind.mul(0.03))).mul(y.mul(y).min(1.2)),
  );
  // light shines through a petal
  const lot: N = mx_noise_float(positionWorld.mul(2.3)).mul(0.22).add(1);
  m.colorNode = mix(
    mix(vec3(0.05, 0.1, 0.025), vec3(0.17, 0.26, 0.06), y),
    mix(tint(petal), tint(heart), step(1.5, kindOf)),
    step(0.5, kindOf),
  ).mul(lot);
  m.emissiveNode = tint(petal)
    .mul(step(0.5, kindOf).mul(step(kindOf, 1.5)))
    .mul(0.2);
  m.normalNode = toView(vec3(0, 0.85, 0.5).normalize());
  m.envMapIntensity = 0.4;
  const mesh = new THREE.InstancedMesh(flower(shape[0], shape[1], shape[2]), m, seats.length),
    o = new THREE.Object3D();
  seats.forEach(({ at, size }, i) => {
    o.position.copy(at);
    o.rotation.set(0.12 * Math.sin(i * 1.7) + 0.16, i * 2.4, 0.14 * Math.cos(i * 2.9));
    // the head keeps its size, only the stalk is longer or shorter
    o.scale.set(0.42 + size * 0.45, size, 0.42 + size * 0.45);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  k.lush.push((n) => (mesh.count = Math.round(seats.length * (n * 0.7 + 0.3))));
  k.g.add(mesh);
  return mesh;
}

/** Bunches of berries hung into a bush whose leaves are `leaves`: they become a part of it, so they sway with it. Made for the paint of quest/stuff.ts. */
export function berried(leaves: THREE.BufferGeometry, rnd: () => number, bunches: number, tint = '#d8101c') {
  const own = leaves.index ? leaves.toNonIndexed() : leaves.clone();
  own.computeBoundingBox();
  const seats = ledges([new THREE.Mesh(own)], rnd, bunches * 3, [0.034, 0.046], 0.3)
      .filter(({ at }) => at.y > own.boundingBox!.max.y * 0.58)
      .slice(0, bunches),
    c = new THREE.Color(tint),
    list: THREE.BufferGeometry[] = [];
  for (const { at, size } of seats)
    for (let i = 0; i < 9; i++) {
      // a bunch is wide above and narrow below, and hangs a little under the leaves
      const u = i / 9,
        a = i * 2.4,
        r = (1 - u) * 0.085 + 0.012,
        g = new THREE.IcosahedronGeometry(size * (0.95 + 0.2 * rnd()), 0);
      // twenty faces, lit as a ball
      g.setAttribute('normal', g.attributes.position.clone());
      g.normalizeNormals();
      g.translate(at.x + Math.cos(a) * r, at.y + 0.015 - u * 0.13, at.z + Math.sin(a) * r);
      const n = g.attributes.position.count,
        paint = own.attributes.color,
        tone = 0.75 + 0.4 * rnd(),
        col = new Float32Array(n * paint.itemSize).fill(1);
      for (let j = 0; j < n; j++) col.set([c.r * tone, c.g * tone, c.b * tone], j * paint.itemSize);
      g.setAttribute('color', new THREE.BufferAttribute(col, paint.itemSize));
      // polished, and fastened: see the kinds in quest/stuff.ts
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      list.push(g);
    }
  const keep = ['position', 'normal', 'color', 'uv'];
  for (const k of Object.keys(own.attributes)) if (!keep.includes(k)) own.deleteAttribute(k);
  own.setAttribute('position', plain(own.attributes.position));
  own.setAttribute('normal', plain(own.attributes.normal));
  own.setAttribute('uv', plain(own.attributes.uv));
  own.setAttribute('color', plain(own.attributes.color));
  return mergeGeometries([own, ...list]);
}
/** The same numbers without packing, so that they can be joined to others. */
function plain(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(i, j);
  return new THREE.BufferAttribute(out, a.itemSize);
}

/** How deep the hollows of the ground are at a place given in metres. */
export const hollow = (p: N): N =>
  mx_noise_float(vec3(p.x.mul(0.42), 21, p.z.mul(0.7))).add(mx_noise_float(vec3(p.x.mul(1.9), 4, p.z.mul(2.6))).mul(0.16));
/** Still water in those hollows: 1 = under water. `share` = how much of the ground it covers, 0..1. The lens asks the same question. */
export const pool = (deep: N, share: N | number): N =>
  smoothstep(
    0,
    0.09,
    deep.sub(
      float(share as number)
        .oneMinus()
        .mul(0.2),
    ),
  );
/** The painted world as still water shows it: a ray goes from the eye to the water and on to the far picture. `slope` = how the surface is tilted there. */
export function skyIn(back: THREE.Texture, slope: N): N {
  const p: N = positionWorld,
    ray: N = p
      .sub(cameraPosition)
      .normalize()
      .reflect(vec3(slope.x.negate(), 1, slope.y.negate()).normalize()),
    far: N = p.z.add(60).div(ray.z.negate().max(0.05)),
    // the size and the place of the picture: see `horizon` of stage.ts
    at: N = vec2(p.x.add(ray.x.mul(far)).div(110).add(0.5), p.y.add(ray.y.mul(far)).add(14).div(44)).clamp(0.004, 0.996);
  return (texture(back, at) as N).level(1.5).rgb.pow(vec3(2.2, 2.2, 2.2));
}
/** Rings that raindrops leave on it, as a slope to the side: a drop falls into every cell of a grid, each at its own moment. */
export const drops = (p: N, t: N, cell = 0.42): N =>
  Fn(() => {
    // too small to be seen on a plain picture
    const sum: N = vec2(0, 0).toVar();
    If(fine.greaterThan(0.5), () => void sum.assign(rings(p, t, cell)));
    return sum;
  })();
function rings(p: N, t: N, cell: number): N {
  let sum: N = vec2(0, 0);
  for (const [s, off] of [
    [1, 0],
    [1.37, 5.3],
  ]) {
    const at: N = p.xz.div(cell * s).add(off),
      id: N = at.floor(),
      lot: N = sin(id.dot(vec2(127.1, 311.7)))
        .mul(43758.5453)
        .fract(),
      lot2: N = lot.mul(17.3).fract(),
      age: N = t.mul(1.15).add(lot).fract(),
      from: N = at.fract().sub(vec2(lot2.mul(0.4).add(0.3), lot.mul(0.4).add(0.3))),
      d: N = length(from).max(0.001),
      ring: N = sin(d.sub(age.mul(0.46)).mul(62))
        .mul(smoothstep(0.075, 0, d.sub(age.mul(0.46)).abs()))
        .mul(age.oneMinus());
    sum = sum.add(from.div(d).mul(ring));
  }
  return sum;
}
