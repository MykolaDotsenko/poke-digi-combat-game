import * as THREE from 'three/webgpu';
import {
  attribute,
  exp,
  length,
  mix,
  mx_noise_float,
  mx_worley_noise_vec2,
  smoothstep,
  uniform,
  uniformArray,
  vec2,
  vec3,
} from 'three/tsl';

/* TSL node types are loose, so the shader code here works on `any`. */
type N = any;

/** How many blows run through the floor at once. */
const BLOWS = 4;
/** Cracks that lie open at once; the oldest makes room. */
const CRACKS = 9;
/** Metres a second at which a shock runs through the ground. */
export const SPEED = 7.5;
/** How the ground of an arena breaks: the dark of a crack, what shines out of it, how long that glows and how long the crack stays, in seconds. */
export interface Wound {
  dark: string;
  glow: string;
  shine: number;
  cool: number;
  heal: number;
}

/** The floor remembers the last blows: grass, water, dust and stone all answer to the same few numbers. */
export class Quake {
  /** x, seconds since, strength of every remembered blow */
  private list = Array.from({ length: BLOWS }, () => new THREE.Vector4(0, 99, 0, 0));
  private next = 0;
  readonly blows: N = uniformArray(this.list as never, 'vec4' as never);
  /** How much everything shakes right now, 0..1.6; it dies away within a second. */
  jolt = 0;
  strike(x: number, power: number) {
    this.list[this.next].set(x, 0, power, 0);
    this.next = (this.next + 1) % BLOWS;
    this.jolt = Math.max(this.jolt, power);
  }
  update(dt: number) {
    for (const v of this.list) v.y += dt;
    this.jolt *= Math.exp(-dt * 3.6);
  }
  still() {
    for (const v of this.list) v.y = 99;
    this.jolt = 0;
  }
}
/** Rings that run over the ground at `p` from every remembered blow; `long` = seconds they live, `wide` = thickness in metres. */
export function ripple(blows: N, p: N, long = 1.25, wide = 0.55): N {
  let sum: N = null;
  for (let i = 0; i < BLOWS; i++) {
    const b: N = blows.element(i),
      front: N = length(vec2(p.x.sub(b.x), p.z.add(0.1))).sub(b.y.mul(SPEED)),
      one: N = smoothstep(wide, 0, front.abs())
        .add(smoothstep(wide * 0.64, 0, front.add(wide * 2).abs()).mul(0.45))
        .mul(b.z)
        .mul(smoothstep(long, long * 0.08, b.y));
    sum = sum ? sum.add(one) : one;
  }
  return sum;
}
/** How a gust from the blows pushes whatever stands at `p`: away from the place, as a vector on the ground. */
export function gale(blows: N, p: N, long = 1.7): N {
  let sum: N = null;
  for (let i = 0; i < BLOWS; i++) {
    const b: N = blows.element(i),
      away: N = vec2(p.x.sub(b.x), p.z.add(0.1)),
      d: N = length(away).max(0.05),
      front: N = d.sub(b.y.mul(SPEED * 1.15)),
      one: N = away.div(d).mul(
        smoothstep(1.5, 0, front.abs())
          .sub(smoothstep(1.3, 0, front.add(2.1).abs()).mul(0.55)) // and it swings back
          .mul(b.z)
          .mul(smoothstep(long, 0.1, b.y))
          .mul(smoothstep(13, 3, d)),
      );
    sum = sum ? sum.add(one) : one;
  }
  return sum;
}

/** The same gust from one blow for a single place, reckoned outside the graphics card. */
export function gust(b: THREE.Vector4, x: number, z: number, long = 2.2): [number, number] {
  const ax = x - b.x,
    az = z + 0.1,
    d = Math.max(0.05, Math.hypot(ax, az)),
    front = d - b.y * SPEED * 1.15,
    s = THREE.MathUtils.smoothstep,
    k =
      (1 - s(Math.abs(front), 0, 1.5) - (1 - s(Math.abs(front + 2.1), 0, 1.3)) * 0.55) * b.z * (1 - s(b.y, 0.1, long)) * (1 - s(d, 3, 13));
  return [(ax / d) * k, (az / d) * k];
}

/** Cracks that heavy falls leave in the floor. They glow at first, cool down, stay for a while and close. */
export class Cracks {
  readonly mesh: THREE.InstancedMesh;
  /** x, z, reach in metres, lot */
  private at = new THREE.InstancedBufferAttribute(new Float32Array(CRACKS * 4), 4);
  /** seconds since it opened */
  private age = new THREE.InstancedBufferAttribute(new Float32Array(CRACKS).fill(999), 1);
  private next = 0;
  private dark = uniform(new THREE.Color());
  private glow = uniform(new THREE.Color());
  private pace = uniform(new THREE.Vector3(1, 1, 10));
  private heal = 10;
  constructor() {
    const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    geo.setAttribute('at', this.at.setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('age', this.age.setUsage(THREE.DynamicDrawUsage));
    const a: N = attribute('at', 'vec4'),
      t: N = attribute('age', 'float'),
      q: N = attribute('position', 'vec3');
    m.positionNode = vec3(a.x.add(q.x.mul(a.z)), 0.022, a.y.add(q.z.mul(a.z).mul(0.8)));
    const p: N = q.xz.toVarying().mul(a.z.toVarying()),
      lot: N = a.w.toVarying(),
      old: N = t.toVarying(),
      size: N = a.z.toVarying(),
      bend: N = vec2(mx_noise_float(vec3(p.x.mul(2.6), p.y.mul(2.6), lot)), mx_noise_float(vec3(p.x.mul(2.6), p.y.mul(2.6), lot.add(9)))),
      cell: N = mx_worley_noise_vec2(p.mul(1.25).add(bend.mul(0.2)).add(lot)),
      gap: N = cell.y.sub(cell.x),
      far: N = length(p).div(size).add(bend.x.mul(0.22)),
      // it tears open from the middle, and closes from its ends
      reach: N = smoothstep(0, 0.16, old)
        .mul(0.95)
        .mul(smoothstep(this.pace.z, this.pace.z.mul(0.55), old).mul(0.75).add(0.25)),
      near: N = smoothstep(reach, reach.mul(0.35), far),
      wide: N = mix(0.012, 0.11, near.mul(near)),
      line: N = smoothstep(wide, wide.mul(0.45), gap).mul(smoothstep(0, 0.2, near)),
      lip: N = smoothstep(wide.mul(2.6), wide, gap).sub(line).max(0).mul(near),
      heat: N = exp(old.div(this.pace.y).negate()).mul(this.pace.x);
    m.colorNode = mix(this.dark, this.glow, heat.clamp(0, 1))
      .mul(heat.mul(near).mul(1.8).add(1))
      .mul(line)
      .add(mix(this.dark, this.glow, 0.35).mul(lip).mul(heat.mul(0.8).add(0.35)))
      .div(line.add(lip).max(0.001));
    m.opacityNode = line
      .mul(0.92)
      .add(lip.mul(0.3))
      .mul(smoothstep(this.pace.z, this.pace.z.mul(0.7), old))
      .clamp(0, 1);
    this.mesh = new THREE.InstancedMesh(geo, m, CRACKS);
    for (let i = 0; i < CRACKS; i++) this.mesh.setMatrixAt(i, new THREE.Matrix4());
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }
  /** The ground is another one now, and nothing has hit it yet. */
  dress(w: Wound) {
    this.dark.value.set(w.dark);
    this.glow.value.set(w.glow);
    this.pace.value.set(w.shine, w.cool, w.heal);
    this.heal = w.heal;
    this.still();
  }
  still() {
    this.age.array.fill(999);
    this.age.needsUpdate = true;
    this.mesh.visible = false;
  }
  open(x: number, power: number) {
    const i = this.next;
    this.next = (i + 1) % CRACKS;
    this.at.setXYZW(i, x + (Math.random() - 0.5) * 0.2, 0.05 + (Math.random() - 0.5) * 0.3, 0.95 + power * 1.25, Math.random() * 40);
    this.age.setX(i, 0);
    this.at.needsUpdate = true;
    this.mesh.visible = true;
  }
  update(dt: number) {
    if (!this.mesh.visible) return;
    let open = false;
    for (let i = 0; i < CRACKS; i++) {
      const t = this.age.getX(i) + dt;
      this.age.setX(i, t);
      open ||= t < this.heal;
    }
    this.age.needsUpdate = true;
    this.mesh.visible = open;
  }
}
