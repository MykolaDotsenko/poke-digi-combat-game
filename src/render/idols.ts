import * as THREE from 'three/webgpu';
import {
  cameraPosition,
  float,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalWorld,
  positionWorld,
  sin,
  smoothstep,
  uv,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { N } from './lands/kit';
import { kept } from '../lands';

/** What one of them wears on the head. */
export type Hat = 'beard' | 'helm' | 'rays' | 'veil' | 'pot';
/** One who stands in the circle: place, height, the colour of the sign he keeps on the breast, and the hat. */
export type Idol = readonly [x: number, z: number, h: number, sign: string, hat: Hat];
interface Yard {
  g: THREE.Group;
  t: N;
  live: ((time: number, x: number, orbit: number) => void)[];
}
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, turn = 0) =>
    new THREE.BoxGeometry(w, h, d, 1, 1, 1).rotateZ(turn).translate(x, y, z),
  tube = (rt: number, rb: number, h: number, y: number, seg = 14) =>
    new THREE.CylinderGeometry(rt, rb, h, seg, 4).translate(0, y + h / 2, 0);
const ball = (rx: number, ry: number, rz: number, x: number, y: number, z: number) =>
    new THREE.SphereGeometry(1, 18, 12).scale(rx, ry, rz).translate(x, y, z),
  glow = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });

/** Old wood gone grey: the grain runs up, the cuts of the knife are dark, hoarfrost lies on every ledge, and the moon draws a cold line down one side. */
function timber() {
  const wood = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }),
    p: N = positionWorld,
    grain: N = mx_fractal_noise_float(vec3(p.x.mul(13), p.y.mul(1.1), p.z.mul(13)), 3)
      .mul(0.5)
      .add(0.5),
    split: N = smoothstep(0.06, 0, mx_noise_float(vec3(p.x.mul(5), p.y.mul(0.35), p.z.mul(5))).abs()),
    // rings cut round the body, as on a post that was turned before it was carved
    band: N = smoothstep(0.42, 0.47, sin(p.y.mul(9.5)).abs()).mul(smoothstep(0.9, 1.4, p.y)),
    frost: N = smoothstep(0.35, 0.8, normalWorld.y.add(mx_noise_float(p.mul(7)).mul(0.25))),
    eye: N = cameraPosition.sub(p).normalize(),
    rim: N = eye.dot(normalWorld).clamp(0, 1).oneMinus(),
    foot: N = smoothstep(0.7, 0, p.y),
    // what looks down is in its own shade: every brow and every chin gets a dark line under it
    under: N = smoothstep(-0.15, -0.75, normalWorld.y);
  wood.colorNode = mix(
    mix(vec3(0.1, 0.088, 0.085), vec3(0.37, 0.345, 0.34), grain)
      .mul(split.mul(-0.6).add(1))
      .mul(band.mul(-0.35).add(1))
      .mul(under.mul(-0.55).add(1)),
    vec3(0.72, 0.8, 0.96),
    frost.mul(0.8).max(foot.mul(0.5)),
  );
  wood.roughnessNode = mix(float(0.92), float(0.5), frost);
  wood.emissiveNode = vec3(0.2, 0.3, 0.55).mul(rim.pow(3)).mul(0.55);
  wood.envMapIntensity = 0.7;
  return wood;
}
/** A face as a knife leaves it: a heavy brow, a long nose, two eyes that are shut, and a mouth that says nothing. */
function face(r: number, y: number, man: boolean) {
  const z = r * 0.94,
    // an eye that is shut is one deep cut, bowed down, with the lashes under it
    lid = (side: number) =>
      new THREE.TorusGeometry(r * 0.27, 0.034, 5, 10, Math.PI)
        .rotateZ(Math.PI)
        .scale(1, 0.62, 1.6)
        .translate(side * r * 0.47, y + 0.13, z);
  return [
    box(r * 1.5, 0.1, 0.17, 0, y + 0.24, z - 0.01),
    new THREE.CylinderGeometry(0.06, 0.11, 0.46, 4, 1).rotateY(Math.PI / 4).translate(0, y + 0.03, z + 0.05),
    lid(-1),
    lid(1),
    box(r * 0.62, 0.045, 0.09, 0, y - 0.27, z - 0.01),
    ...(man ? [box(r * 0.62, 0.07, 0.11, -r * 0.36, y - 0.2, z, 0.34), box(r * 0.62, 0.07, 0.11, r * 0.36, y - 0.2, z, -0.34)] : []),
  ];
}
/** Five of them in a half circle: each leans its own way, all look at the middle. Gives back the signs on their breasts. */
export function idols(k: Yard, all: readonly Idol[]) {
  const wood = timber(),
    signs: THREE.Mesh[] = [];
  all.forEach(([x, z, h, sign, hat], i) => {
    const r = 0.4 + h * 0.04,
      neck = h * 0.66,
      top = h * 0.97,
      mid = (neck + top) / 2,
      man = hat !== 'veil',
      bits: THREE.BufferGeometry[] = [
        // a post of eight sides, thicker at the foot, with a waist under the shoulders
        tube(r * 0.86, r * 1.12, neck * 0.82, 0, 8),
        tube(r * 1.06, r * 0.86, neck * 0.18, neck * 0.82, 8),
        tube(r * 1.0, r * 1.04, top - neck, neck, 8),
        tube(r * 1.14, r * 1.14, 0.08, neck - 0.04, 8),
        ...face(r, mid, man),
        // arms carved flat against the body, hands laid one over the other
        box(0.13, neck * 0.34, 0.1, -r * 0.82, neck * 0.74, r * 0.5, -0.5),
        box(0.13, neck * 0.34, 0.1, r * 0.82, neck * 0.74, r * 0.5, 0.5),
        box(r * 1.5, 0.12, 0.12, 0, neck * 0.63, r * 0.9, 0.1),
        box(r * 1.5, 0.12, 0.12, 0, neck * 0.55, r * 0.93, -0.1),
        // a belt, and under it three rows of cuts that were a pattern once
        tube(r * 1.02, r * 1.05, 0.09, neck * 0.42, 8),
        ...[0.3, 0.22, 0.14].flatMap((at, n) =>
          [-2, -1, 0, 1, 2].map((q) => box(0.1, 0.1, 0.05, q * r * 0.34, neck * at, r * (0.99 + n * 0.02), Math.PI / 4)),
        ),
      ];
    if (hat === 'helm')
      bits.push(
        new THREE.ConeGeometry(r * 1.08, 0.72, 8).translate(0, top + 0.36, 0),
        tube(r * 1.2, r * 1.2, 0.1, top - 0.03, 8),
        ball(0.07, 0.09, 0.07, 0, top + 0.76, 0),
      );
    if (hat === 'beard')
      bits.push(
        // a beard to the belt, split in two, and the horns of the one who keeps the herds
        box(r * 0.6, 0.78, 0.1, -r * 0.3, mid - 0.66, r * 0.9, 0.1),
        box(r * 0.6, 0.78, 0.1, r * 0.3, mid - 0.66, r * 0.9, -0.1),
        new THREE.ConeGeometry(0.11, 0.62, 7).rotateZ(0.8).translate(-r * 1.0, top + 0.14, 0),
        new THREE.ConeGeometry(0.11, 0.62, 7).rotateZ(-0.8).translate(r * 1.0, top + 0.14, 0),
        new THREE.SphereGeometry(r * 1.04, 14, 8, 0, 6.3, 0, 1.6).translate(0, top - 0.02, 0),
      );
    if (hat === 'rays') {
      bits.push(new THREE.SphereGeometry(r * 1.04, 14, 8, 0, 6.3, 0, 1.6).translate(0, top - 0.02, 0));
      for (let n = 0; n < 9; n++) {
        const a = ((n - 4) / 4) * 1.35,
          long = n % 2 ? 0.34 : 0.5;
        bits.push(
          box(0.08, long, 0.06, Math.sin(a) * (r + 0.16 + long / 2), mid + 0.1 + Math.cos(a) * (r + 0.16 + long / 2), -r * 0.2, -a),
        );
      }
    }
    if (hat === 'veil')
      bits.push(
        new THREE.SphereGeometry(r * 1.22, 14, 9, 0, 6.3, 0, 1.75).scale(1, 0.9, 1.05).translate(0, top - 0.12, -0.03),
        // the ends of the kerchief fall on both shoulders
        box(r * 0.5, neck * 0.42, 0.1, -r * 0.96, neck * 0.86, r * 0.1, -0.12),
        box(r * 0.5, neck * 0.42, 0.1, r * 0.96, neck * 0.86, r * 0.1, 0.12),
        // a spindle in the hands
        new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6).rotateZ(1.2).translate(0, neck * 0.6, r * 1.04),
      );
    if (hat === 'pot')
      bits.push(
        // the smith's cap, and the hammer he has not let go of
        tube(r * 0.9, r * 1.22, 0.4, top - 0.05, 8),
        tube(r * 1.3, r * 1.3, 0.07, top - 0.07, 8),
        box(0.09, 0.8, 0.09, r * 0.5, neck * 0.42, r * 1.02, 0.25),
        box(0.34, 0.2, 0.2, r * 0.5 - 0.11, neck * 0.42 + 0.44, r * 1.02, 0.25),
      );
    const m = new THREE.Mesh(mergeGeometries(bits.map((b) => b.toNonIndexed())), wood);
    m.position.set(x, -0.25, z);
    m.rotation.set(0.035 * Math.sin(i * 2.3), Math.atan2(-x, 3.5 - z), 0.045 * Math.cos(i * 1.7));
    m.castShadow = m.receiveShadow = true;
    k.g.add(m);
    const sm = glow(),
      d: N = length(uv().sub(0.5)),
      beat: N = sin(k.t.mul(0.8).add(i * 1.3))
        .mul(0.5)
        .add(0.5);
    sm.colorNode = vec3(...new THREE.Color(sign).toArray()).mul(beat.mul(0.9).add(0.35));
    sm.opacityNode = smoothstep(0.5, 0.0, d)
      .pow(2)
      .mul(0.5)
      .add(smoothstep(0.09, 0.06, d).mul(0.7))
      .add(smoothstep(0.012, 0, d.sub(0.16).abs()).mul(0.45));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), sm);
    s.position.set(0, neck * 0.86, r + 0.06);
    m.add(s);
    signs.push(s);
  });
  return { wood, signs };
}
/** The one who sleeps on the flat stone once the story has been told: a small owl of aspen, both eyes shut. */
export function owl(k: Yard, wood: THREE.Material, [x, z]: readonly [number, number]) {
  const o = new THREE.Mesh(
      mergeGeometries(
        [
          ball(0.3, 0.36, 0.27, 0, 0.36, 0),
          ball(0.27, 0.22, 0.24, 0, 0.75, 0.02),
          new THREE.ConeGeometry(0.07, 0.22, 6).rotateZ(0.4).translate(-0.17, 0.96, 0),
          new THREE.ConeGeometry(0.07, 0.22, 6).rotateZ(-0.4).translate(0.17, 0.96, 0),
          ball(0.115, 0.105, 0.03, -0.115, 0.77, 0.23),
          ball(0.115, 0.105, 0.03, 0.115, 0.77, 0.23),
          box(0.14, 0.024, 0.04, -0.115, 0.755, 0.262, -0.2),
          box(0.14, 0.024, 0.04, 0.115, 0.755, 0.262, 0.2),
          new THREE.ConeGeometry(0.036, 0.1, 5).rotateX(Math.PI * 0.62).translate(0, 0.7, 0.275),
          ball(0.09, 0.27, 0.2, -0.27, 0.37, -0.01),
          ball(0.09, 0.27, 0.2, 0.27, 0.37, -0.01),
          box(0.1, 0.05, 0.14, -0.1, 0.02, 0.2),
          box(0.1, 0.05, 0.14, 0.1, 0.02, 0.2),
        ].map((b) => b.toNonIndexed()),
      ),
      wood,
    ),
    sm = glow(),
    d: N = length(uv().sub(0.5));
  sm.colorNode = vec3(0.76, 0.72, 1).mul(sin(k.t.mul(0.55)).mul(0.3).add(0.6));
  sm.opacityNode = smoothstep(0.5, 0, d)
    .pow(2)
    .mul(0.45)
    .add(smoothstep(0.08, 0.05, d).mul(0.6));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), sm);
  sign.position.set(0, 0.42, 0.29);
  o.add(sign);
  o.position.set(x, 0.27, z);
  o.rotation.y = Math.atan2(-x, 3.5 - z);
  o.castShadow = o.receiveShadow = true;
  k.g.add(o);
  // it breathes, as wood does not
  k.live.push((time) => {
    o.visible = kept.owl;
    o.scale.set(1, 1 + 0.012 * Math.sin(time * 0.9), 1);
  });
}
