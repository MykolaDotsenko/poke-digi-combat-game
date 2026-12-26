import * as THREE from 'three/webgpu';
import {
  attribute,
  float,
  mix,
  modelPosition,
  mx_worley_noise_float,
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

/** Copies the body as it stands in each of the two poses (and in a third, for those who wait), with a fifth of its triangles and only the points those need. */
export function bake(m: THREE.SkinnedMesh, poses: readonly Flight[], bend: (p: Flight) => void): Herd {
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
    g.setAttribute(['position', 'leap', 'post'][k], new THREE.BufferAttribute(at, 3));
    g.setAttribute(['normal', 'leapNormal', 'postNormal'][k], new THREE.BufferAttribute(way, 3));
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

/** Which moment of the leap a wolf is in: `hold` below zero = it runs, 0..1 = gathered..stretched, 2 = it stands. `pace` = leaps for every metre. */
export function leaping(seed: number) {
  const off = uniform(seed),
    hold = uniform(-1),
    pace = uniform(1.9),
    way: N = (modelPosition as N).x.mul(pace).add(off),
    k: N = mix(way.sin().mul(0.5).add(0.5), hold.clamp(0, 1), hold.greaterThanEqual(0).select(float(1), float(0))),
    still: N = hold.sub(1).clamp(0, 1),
    body: N = mix(mix(positionLocal, attribute('leap', 'vec3'), k), attribute('post', 'vec3'), still),
    turned: N = mix(mix(normalLocal, attribute('leapNormal', 'vec3'), k), attribute('postNormal', 'vec3'), still).normalize();
  return { off, hold, pace, body, turned };
}

/**
 * A wolf made of the night over the steppe: stars in the coat, the moon along the back, eyes like two camp fires.
 * `userData`: seed; `gone` 0..1 = how much of it the wind has taken; `hold` = which moment of the leap to stay in (below zero: it runs, 2: it stands on its four feet).
 */
export function houndMat(seed = 0) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }),
    gone = uniform(0),
    { off, hold, body, turned } = leaping(seed),
    kind: N = attribute('uv', 'vec2'),
    // the exporter turns this one upside down
    eye: N = smoothstep(5.5, 5.9, kind.y.oneMinus()),
    n: N = normalView,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    grey: N = (attribute('color', 'vec3') as N).dot(vec3(0.3, 0.55, 0.15)),
    q: N = positionLocal,
    stars: N = smoothstep(0.2, 0.07, mx_worley_noise_float(q.mul(17))),
    // the coat is drawn in three flat tones, like the wolf himself
    night: N = mix(vec3(0.006, 0.01, 0.05), vec3(0.022, 0.036, 0.125), smoothstep(0.02, 0.3, grey)),
    pale: N = mix(night, vec3(0.2, 0.28, 0.6), smoothstep(0.42, 0.7, grey).mul(0.75)),
    moon: N = smoothstep(0.5, 0.92, rim).mul(smoothstep(-0.35, 0.6, n.y)),
    torn: N = mx_noise_float(q.mul(vec3(5, 9, 9)).add(off))
      .mul(0.5)
      .add(0.5)
      // it comes out of the dark nose first, and the tail is the last to leave it
      .add(q.x.mul(0.34));
  m.positionNode = body;
  m.normalNode = (transformNormalToView as unknown as (n: N) => N)(turned);
  m.colorNode = mix(
    pale
      .add(vec3(0.55, 0.72, 1).mul(moon).mul(1.05))
      .add(vec3(0.24, 0.36, 0.95).mul(rim.pow(3)).mul(0.42))
      .add(vec3(0.95, 0.97, 1).mul(stars).mul(0.9))
      // the edge that is just being taken glows
      .add(vec3(0.5, 0.7, 1.3).mul(smoothstep(0.1, 0.02, torn.sub(gone.mul(1.9).sub(0.45))))),
    vec3(2.6, 1.35, 0.3),
    eye,
  );
  m.maskNode = torn.greaterThan(gone.mul(1.9).sub(0.45));
  m.userData = { seed: off, gone, hold };
  return m;
}
