import * as THREE from 'three/webgpu';
import { abs, mix, positionGeometry, smoothstep, uniform, vec3 } from 'three/tsl';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Joints } from '../avatar';
import { lighter, shade } from '../light';
import type { Limb } from '../shades';
import { scale } from '../skin/scale';
import type { N, Power } from '../skin/parts';

export const SIZE = 1.34,
  JOINTS = 12;
const LONG = 0.62 * JOINTS * SIZE,
  RAD = Math.PI / 180,
  X = new THREE.Vector3(1, 0, 0);
/** Where a head is and what it does; degrees. */
export interface Carry {
  x: number;
  y: number;
  z: number;
  /** nose up */ pitch: number;
  /** away from the way it looks, towards the camera */ yaw: number;
  roll: number;
  /** which way it looks along the ring, -1..1 while it turns */ way: number;
  /** how far the mouth is open */ jaw: number;
  /** foot of the neck, in the sea behind the ring */ rx: number;
  rz: number;
}
/** What each of the three looks like: hide, back, light, eyes. */
const TINTS = [
  ['#3f8f9c', '#163a55', '#8fe9ff', '#8ff0ff'],
  ['#c2b4d6', '#6a5290', '#d9c8ff', '#fff2c4'],
  ['#3d4a86', '#14163a', '#ffb648', '#ffcf5a'],
] as const;

/** One neck and its head: a chain of joints laid along a curve from the water to wherever the head has to be. */
export class Neck {
  readonly group = new THREE.Group();
  readonly at: Carry = { x: 0, y: -4, z: -9, pitch: 0, yaw: 20, roll: 0, way: 1, jaw: 6, rx: 0, rz: -9 };
  readonly mouth = new THREE.Vector3();
  readonly nape = new THREE.Vector3();
  readonly brow = new THREE.Vector3();
  /** where the collar sits */ readonly ring = new THREE.Vector3();
  /** which way the neck runs where the collar sits */ readonly along = new THREE.Vector3(1, 0, 0);
  readonly pw: Power;
  readonly tint: THREE.Color;
  private joints: Joints;
  private chain: { b: THREE.Object3D; rest: THREE.Quaternion }[] = [];
  private curve = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  private skin!: THREE.SkinnedMesh;
  private geos: THREE.BufferGeometry[] = [];
  /** the hide, and a simpler one for weak devices */ private coats: THREE.Material[] = [];
  private mats: THREE.Material[] = [];
  private gleam: N = uniform(1);
  private last = new THREE.Quaternion();
  constructor(
    src: THREE.Object3D,
    readonly n: 0 | 1 | 2,
  ) {
    const [own, back, light, eye] = TINTS[n].map((c) => new THREE.Color(c)),
      model = clone(src) as THREE.Group,
      meshes: THREE.SkinnedMesh[] = [];
    this.tint = light;
    this.pw = {
      flash: uniform(0),
      tint: uniform(light),
      glow: uniform(0),
      time: uniform(0),
      line: uniform(1),
      belly: uniform(0),
    } as unknown as Power;
    this.joints = new Joints(model);
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
    });
    for (const m of meshes) {
      const { name } = m.material as THREE.Material;
      m.frustumCulled = false;
      if (name === 'dark') m.material = new THREE.MeshBasicNodeMaterial({ color: 0x06030a });
      else if (name === 'iris') {
        const e = new THREE.MeshBasicNodeMaterial();
        // a slit, a ring of fire round it, and a dark edge
        const q: N = positionGeometry,
          dx: N = abs(q.x.sub(8.055)),
          dy: N = abs(q.y.sub(0.215)),
          far: N = dx.mul(dx).add(dy.mul(dy)).sqrt(),
          slit: N = smoothstep(0.012, 0.026, dx.add(dy.mul(0.24)));
        e.colorNode = mix(vec3(0.01, 0.01, 0.02), vec3(eye.r, eye.g, eye.b).mul(smoothstep(0.12, 0.05, far).mul(0.75).add(0.25)), slit).mul(
          this.gleam,
        ) as N;
        m.material = e;
      } else {
        this.coats = [scale(this.pw, own, back), scale(this.pw, own, back, true)];
        this.mats.push(this.coats[1]);
        m.material = this.coats[0];
        m.castShadow = m.receiveShadow = true;
        this.skin = m;
        this.geos = [m.geometry, lighter(m.geometry, 1), lighter(m.geometry, 2)];
      }
      this.mats.push(m.material as THREE.Material);
    }
    shade([this.skin], {});
    for (let i = 0; i <= JOINTS; i++) {
      const t = this.joints.bones.get(i < JOINTS ? `n${i}` : 'head')!;
      this.chain.push({ b: t.b, rest: t.up.clone().multiply(t.q) });
    }
    this.group.add(model);
    this.group.scale.setScalar(SIZE);
  }
  /** `far` = one of those over the sea: it is small on screen, and on a weak device its shadow is not missed. */
  detail(how: 0 | 1 | 2, far: boolean) {
    this.skin.geometry = this.geos[far ? how : how > 1 ? 1 : 0];
    this.skin.castShadow = !far || how < 2;
    this.skin.material = this.coats[how > 1 ? 1 : 0];
  }
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private c = new THREE.Vector3();
  private look = new THREE.Vector3();
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Quaternion();
  /** The curve leaves the water upwards and comes into the head from behind; the slack is thrown up, as a swan does it. */
  private lay() {
    const { at, curve, look } = this,
      turn = (90 - 90 * at.way) * RAD - at.yaw * RAD * (at.way < 0 ? -1 : 1);
    look.set(Math.cos(turn) * Math.cos(at.pitch * RAD), Math.sin(at.pitch * RAD), -Math.sin(turn) * Math.cos(at.pitch * RAD)).normalize();
    curve.v0.set(at.rx, -1.6, at.rz);
    curve.v3.set(at.x, at.y, at.z).addScaledVector(look, -0.55 * SIZE);
    const gap = curve.v0.distanceTo(curve.v3);
    let low = 0.6,
      high = 13;
    for (let i = 0; i < 9; i++) {
      const h = (low + high) / 2;
      curve.v1.copy(curve.v0).add(this.a.set((at.x - at.rx) * 0.1, h, (at.z - at.rz) * 0.05));
      curve.v2
        .copy(curve.v3)
        .addScaledVector(look, -Math.min(3.4, 0.9 + gap * 0.24))
        .add(this.a.set(0, h * 0.42, -h * 0.12));
      let long = 0;
      curve.getPoint(0, this.a);
      for (let k = 1; k <= 10; k++) {
        curve.getPoint(k / 10, this.b);
        long += this.a.distanceTo(this.b);
        this.a.copy(this.b);
      }
      if (long > LONG * 1.12) high = h;
      else low = h;
    }
    curve.arcLengthDivisions = 40;
    curve.updateArcLengths();
  }
  /** The front half of the neck and the head, as thick lines. */
  limbs(say: Limb, fine: boolean) {
    const { a, b } = this,
      by = fine ? 1 : 2;
    for (let i = JOINTS - 6; i < JOINTS; i += by) {
      this.chain[i].b.getWorldPosition(a);
      this.chain[Math.min(JOINTS, i + by)].b.getWorldPosition(b);
      say(a, 0.36, b, 0.34);
    }
    say(b, 0.36, this.mouth, 0.2);
  }
  /** `wild` shakes the coils while he pulls at something. */
  pose(time: number, wild = 0, gleam = 1) {
    const { at, chain, curve, look, m, q, p } = this,
      way = time * (0.9 + this.n * 0.11) + this.n * 2.1;
    this.lay();
    this.group.updateMatrixWorld(true);
    const up = this.c.set(0, 0, 1),
      parent = new THREE.Matrix4();
    chain.forEach(({ b, rest }, i) => {
      const u = i / JOINTS,
        soft = Math.sin(Math.PI * u) * (0.12 + wild * 0.3);
      curve.getPointAt(Math.min(1, u), this.a);
      this.a.z += soft * Math.sin(way * 1.3 - i * 0.7);
      this.a.x += soft * Math.sin(way * 0.9 - i * 0.6) + wild * 0.06 * Math.sin(time * 31 + i);
      if (i < JOINTS) curve.getTangentAt(Math.min(1, u + 0.5 / JOINTS), this.b);
      else this.b.copy(look);
      // the back of the neck turns from the sea to the sky
      up.set(0, 0.25 + 0.75 * u, -1 + u).normalize();
      if (i === JOINTS) up.set(0, 1, 0);
      const side = new THREE.Vector3().crossVectors(this.b, up).normalize(),
        top = new THREE.Vector3().crossVectors(side, this.b);
      m.makeBasis(this.b, top, side);
      q.setFromRotationMatrix(m);
      if (i === JOINTS) {
        q.multiply(p.setFromAxisAngle(X, (at.roll + 3 * Math.sin(way * 0.9)) * RAD));
        this.last.copy(q);
      }
      q.multiply(rest);
      m.compose(this.a, q, this.b.set(SIZE, SIZE, SIZE));
      parent.copy(b.parent!.matrixWorld).invert().multiply(m);
      parent.decompose(b.position, b.quaternion, b.scale);
      b.scale.set(1, 1, 1);
      b.updateMatrixWorld(true);
    });
    this.joints.bend({
      bones: {
        jaw: [-at.jaw - 2.4 * Math.max(0, Math.sin(way * 1.4)), 0, 0],
        barb1: [10 * Math.sin(way * 1.7), 9 * Math.sin(way * 1.3), 0],
        barb2: [16 * Math.sin(way * 1.7 - 0.8), 12 * Math.sin(way * 1.3 - 0.8), 0],
      },
    });
    this.joints.bones
      .get('jaw')!
      .b.getWorldPosition(this.mouth)
      .addScaledVector(look, 0.75 * SIZE);
    this.joints.bones.get('n9')!.b.getWorldPosition(this.nape);
    this.joints.bones.get('n10')!.b.getWorldPosition(this.ring);
    this.joints.bones.get('n11')!.b.getWorldPosition(this.along).sub(this.ring).normalize();
    this.ring.addScaledVector(this.along, 0.3);
    this.brow.copy(this.mouth).addScaledVector(look, -0.8 * SIZE);
    this.brow.y += 0.5;
    this.pw.time.value = time;
    this.gleam.value = gleam;
  }
  /** Where the nose is. */
  nose(out: THREE.Vector3) {
    return out.copy(this.mouth).addScaledVector(this.look, 0.6);
  }
  dispose() {
    for (const m of this.mats) m.dispose();
    for (const g of this.geos.slice(1)) g.dispose();
  }
}
