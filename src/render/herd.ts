import * as THREE from 'three/webgpu';
import {
  attribute,
  mix,
  modelPosition,
  mx_noise_float,
  normalLocal,
  normalView,
  positionLocal,
  smoothstep,
  transformNormalToView,
  uniform,
  vec3,
} from 'three/tsl';
import type { Flight } from './avatar';
import { lighter } from './light';
import type { N } from './fx/pool';

/** A whole flock for the price of a few stones: one animal is frozen in two moments of its leap, and the graphics card passes from one to the other. */
export type Herd = THREE.BufferGeometry;

/** Steps of the leap for every metre of the way, so that no foot slides. */
const LEAP = 2.55;

/** Copies the body as it stands in each of the two poses, with a fifth of its triangles and only the points those need. */
export function bake(m: THREE.SkinnedMesh, poses: readonly [Flight, Flight], bend: (p: Flight) => void): Herd {
  const src = m.geometry,
    index = lighter(src, 2).index!,
    old = new Map<number, number>(),
    list = new Uint32Array(index.count);
  for (let i = 0; i < index.count; i++) {
    const v = index.getX(i);
    if (!old.has(v)) old.set(v, old.size);
    list[i] = old.get(v)!;
  }
  const g = new THREE.BufferGeometry(),
    v = new THREE.Vector3(),
    // a point next to the first one, a little along its normal: the bones carry both, and so the normal is carried too
    q = new THREE.Vector3(),
    root = m.parent!;
  let top = root;
  while (top.parent) top = top.parent as typeof root;
  poses.forEach((p, k) => {
    bend(p);
    top.updateMatrixWorld(true);
    m.skeleton.update();
    const at = new Float32Array(old.size * 3),
      way = new Float32Array(old.size * 3),
      { position, normal } = src.attributes;
    for (const [from, to] of old) {
      v.fromBufferAttribute(position, from);
      q.fromBufferAttribute(normal, from).multiplyScalar(0.01).add(v);
      m.applyBoneTransform(from, v);
      m.applyBoneTransform(from, q);
      q.sub(v).normalize();
      v.toArray(at, to * 3);
      q.toArray(way, to * 3);
    }
    g.setAttribute(k ? 'leap' : 'position', new THREE.BufferAttribute(at, 3));
    g.setAttribute(k ? 'leapNormal' : 'normal', new THREE.BufferAttribute(way, 3));
  });
  for (const key of ['color', 'uv']) {
    const a = src.attributes[key];
    if (!a) continue;
    const n = a.itemSize,
      out = new Float32Array(old.size * n);
    for (const [from, to] of old) for (let i = 0; i < n; i++) out[to * n + i] = a.getComponent(from, i);
    g.setAttribute(key, new THREE.BufferAttribute(out, n));
  }
  g.setIndex(new THREE.BufferAttribute(list, 1));
  g.computeBoundingSphere();
  return g;
}

/** Gold thread, wound into curls. It runs as fast as the place where it is moves. */
export function herdMat(seed = 0) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.62, metalness: 0.15 }),
    off = uniform(seed),
    way: N = (modelPosition as N).x.mul(LEAP).add(off),
    k: N = way.sin().mul(0.5).add(0.5),
    body: N = mix(positionLocal, attribute('leap', 'vec3'), k),
    way2: N = mix(normalLocal, attribute('leapNormal', 'vec3'), k).normalize(),
    paint: N = attribute('color', 'vec3'),
    rim: N = (normalView as N).z.abs().oneMinus().clamp(0, 1),
    glitter: N = smoothstep(0.35, 0.75, mx_noise_float(positionLocal.mul(38)));
  m.positionNode = body.add(vec3(0, way.add(0.9).sin().max(0).mul(0.16), 0));
  m.normalNode = (transformNormalToView as unknown as (n: N) => N)(way2);
  m.colorNode = paint;
  m.emissiveNode = vec3(1, 0.62, 0.16)
    .mul(rim.pow(2.4).mul(0.9).add(0.07))
    .add(vec3(1, 0.8, 0.4).mul(glitter).mul(0.16)) as N;
  m.userData.seed = off;
  return m;
}
