import * as THREE from 'three/webgpu';
import {
  attribute,
  float,
  mix,
  mx_noise_float,
  normalLocal,
  normalViewGeometry,
  positionGeometry,
  positionLocal,
  sin,
  smoothstep,
  step,
  texture,
  uv,
  vec3,
} from 'three/tsl';
import { fringe, quill, soften, type N, type Power } from './parts';

/**
 * Real hair on a sculpted body: the same skin drawn again a little further out, layer after layer, and in every layer
 * only the cross-sections of the hairs are left. `m` is the finished hide; the hair takes its colour, light and changes from it.
 * It grows where the painting shows hair: not on the glowing marks, the cloth, the claws and the nose.
 */
export function pelt(m: THREE.MeshStandardNodeMaterial, map: THREE.Texture, pw: Power): THREE.Material {
  const p: N = positionGeometry,
    K: N = attribute('layer', 'float');
  // A blurred look at the painting tells each point how long its hair is.
  const c: N = texture(map, uv()).level(float(2.5)).rgb,
    glows: N = smoothstep(0.05, 0.2, c.g.sub(c.r.max(c.b.mul(0.82)))),
    cloth: N = smoothstep(0.08, 0.2, c.r.sub(c.b.mul(1.5))).mul(smoothstep(0.12, 0.04, c.g)),
    pale: N = smoothstep(0.25, 0.5, c.g),
    bare: N = smoothstep(0.012, 0.045, c.r.max(c.g).max(c.b));
  const face: N = smoothstep(2.1, 2.3, p.y),
    shin: N = smoothstep(0.75, 0.3, p.y),
    muzzle: N = smoothstep(0.28, 0.42, p.x).mul(smoothstep(1.86, 1.96, p.y)),
    paw: N = smoothstep(0.3, 0.8, attribute('paw', 'float'));
  // Short on the head and none on the muzzle, so that the face can be read; longest on the shins and the chest.
  const long: N = float(0.017)
    .add(pale.mul(0.007))
    .add(shin.mul(0.014))
    .mul(face.mul(pale.mul(0.4).add(0.55)).oneMinus())
    .mul(muzzle.oneMinus())
    .mul(paw.mul(-0.72).add(1))
    .mul(bare)
    .mul(glows.max(cloth).oneMinus());
  const tuft: N = mx_noise_float(p.mul(11)).mul(0.45).add(0.95),
    out: N = long.mul(tuft).mul(K);
  // Hair leaves the skin straight and then bends down under its own weight; air moves the tips.
  const sway: N = sin(pw.time.mul(1.7).add(p.y.mul(5)).add(p.x.mul(3))).mul(0.12);
  m.positionNode = positionLocal.add((normalLocal as N).mul(out)).add(vec3(sway, -0.6, 0).mul(out).mul(K));
  const hair: N = mx_noise_float(p.mul(vec3(62, 24, 62)))
      .mul(0.5)
      .add(0.5),
    lock: N = mx_noise_float(p.mul(vec3(38, 17, 38)))
      .mul(0.5)
      .add(0.5);
  const there: N = long.greaterThan(0.003);
  // seen from the front a drawn coat is one clean surface; single hairs show along its edge
  soften(m, hair.mul(0.6).add(lock.mul(0.4)).sub(K.mul(0.27).add(0.36)).sub(fringe().oneMinus()));
  m.maskNode = m.maskNode ? (m.maskNode as N).and(there) : there;
  // Little light reaches the roots, the tips catch all of it.
  const depth: N = K.mul(mix(float(0.26), float(0.14), pale)).add(mix(float(0.8), float(0.92), pale));
  (m as any).colorNode = (m as any).colorNode.mul(depth);
  m.emissiveNode = (m.emissiveNode as N).mul(depth);
  m.roughness = 0.8;
  return m;
}

/** The down of a chick, between and over its small feathers: fine and soft, none on the great feathers, the horn and the beak. */
export function down(m: THREE.MeshStandardNodeMaterial, pw: Power): THREE.Material {
  const p: N = positionGeometry,
    K: N = attribute('layer', 'float'),
    U: N = quill();
  const small: N = step(3.5, U.x).mul(step(U.x, 6)),
    skin: N = step(1.5, U.x).mul(step(U.x, 2.5)).mul(step(U.y, 0.5));
  const face: N = smoothstep(0.1, 0.2, p.x)
      .mul(smoothstep(0.56, 0.62, p.y))
      .mul(1.5),
    long: N = small.mul(0.034).add(skin.mul(0.052)).mul(face.mul(-0.6).add(1));
  const out: N = long.mul(K),
    sway: N = sin(pw.time.mul(1.4).add(p.y.mul(6)).add(p.z.mul(4))).mul(0.18);
  m.positionNode = positionLocal.add((normalLocal as N).mul(out)).add(vec3(sway, -0.55, 0).mul(out).mul(K));
  const hair: N = mx_noise_float(p.mul(vec3(105, 46, 105)))
    .mul(0.5)
    .add(0.5);
  const there: N = long.greaterThan(0.002);
  const strands: N = hair.sub(K.mul(0.3).add(0.4));
  soften(m, m.userData.inside ? strands.min(m.userData.inside as N) : strands);
  m.maskNode = m.maskNode ? (m.maskNode as N).and(there) : there;
  const depth: N = K.mul(0.1).add(0.98);
  m.normalNode = normalViewGeometry; // hair this fine has no relief of its own
  (m as any).colorNode = (m as any).colorNode.mul(depth);
  m.roughness = 0.9;
  return m;
}

/** Layers above the skin, the ones a weak device keeps first. */
const LAYERS = [0.14, 0.5, 1, 0.3, 0.75, 0.62, 0.88];
/** One body, drawn once for every layer. */
export function layered(g: THREE.BufferGeometry, count: number): THREE.BufferGeometry {
  const f = new THREE.InstancedBufferGeometry();
  for (const k of Object.keys(g.attributes)) f.setAttribute(k, g.attributes[k]);
  f.setIndex(g.index);
  f.setAttribute('layer', new THREE.InstancedBufferAttribute(new Float32Array(LAYERS), 1));
  f.instanceCount = Math.min(count, LAYERS.length);
  return f;
}
