import * as THREE from 'three/webgpu';
import { float, mix, positionLocal, sin, smoothstep, vec3 } from 'three/tsl';
import type { Shot } from '../../sim/types';
import { MM } from '../units';
import { Fangs } from './fangs';
import { Orb, PALETTE, hot, type N } from './pool';

const P = PALETTE.honey;
const rnd = (k: number) => (Math.random() - 0.5) * k;
const MANY = 150;

interface Bee {
  /** where it is going, how long it still has, and its own way of getting there */
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  wide: number;
  left: number;
  turn: number;
  pace: number;
  size: number;
}

/** What comes out of a hive: bees, honey, cells of wax; and what comes out of the ground when all that has done its work. */
export class Honey extends Fangs {
  private bees: (Bee | undefined)[] = [];
  private body?: THREE.InstancedMesh;
  private air?: THREE.InstancedMesh;
  private nextBee = 0;
  private aim = new THREE.Object3D();
  private hexes?: THREE.BufferGeometry;
  private hive() {
    const g = new THREE.SphereGeometry(1, 10, 8);
    g.scale(1.45, 0.86, 0.86);
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7 }),
      q: N = positionLocal,
      band: N = smoothstep(-0.2, 0.2, sin(q.x.mul(5.2).add(0.6))),
      coat: N = mix(vec3(0.06, 0.03, 0.02), vec3(1, 0.62, 0.08), band);
    m.colorNode = coat;
    m.emissiveNode = coat.mul(0.42);
    this.body = new THREE.InstancedMesh(g, m, MANY);
    // two wings are one blurred leaf on each side
    const w = new THREE.CircleGeometry(1, 10);
    w.scale(0.55, 1.25, 1);
    w.translate(0, 1.1, 0);
    const v = w.clone();
    w.rotateX(0.9);
    v.rotateX(-0.9);
    const both = new THREE.BufferGeometry(),
      a = w.toNonIndexed(),
      b = v.toNonIndexed(),
      join = new Float32Array(a.attributes.position.array.length * 2);
    join.set(a.attributes.position.array);
    join.set(b.attributes.position.array, a.attributes.position.array.length);
    both.setAttribute('position', new THREE.BufferAttribute(join, 3));
    const wm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    wm.colorNode = vec3(1, 0.97, 0.86);
    wm.opacityNode = float(0.5);
    this.air = new THREE.InstancedMesh(both, wm, MANY);
    this.aim.scale.setScalar(0);
    this.aim.updateMatrix();
    for (const o of [this.body, this.air]) {
      o.frustumCulled = false;
      for (let i = 0; i < MANY; i++) o.setMatrixAt(i, this.aim.matrix);
      this.group.add(o);
    }
  }
  /** `n` bees that keep round this place, `wide` metres about it, for `left` seconds. */
  swarm(x: number, y: number, n: number, wide: number, left = 0.6, z = 0.25) {
    if (!this.body) this.hive();
    for (let i = 0; i < n; i++) {
      this.bees[this.nextBee] = {
        x: x + rnd(wide),
        y: y + rnd(wide),
        z: z + rnd(wide),
        tx: x,
        ty: y,
        tz: z,
        wide,
        left: left * (0.7 + Math.random() * 0.6),
        turn: Math.random() * 6.28,
        pace: 5 + Math.random() * 6,
        size: 0.03 + Math.random() * 0.012,
      };
      this.nextBee = (this.nextBee + 1) % MANY;
    }
  }
  /** Those that are out already are asked over here. */
  beckon(x: number, y: number, wide: number, left = 0.4) {
    for (const b of this.bees)
      if (b) {
        b.tx = x;
        b.ty = y;
        b.wide = wide;
        b.left = Math.max(b.left, left);
      }
  }
  protected buzz(dt: number) {
    if (!this.body || !this.bees.some(Boolean)) return;
    this.bees.forEach((b, i) => {
      if (!b) return;
      b.left -= dt;
      b.turn += b.pace * dt;
      const a = b.turn,
        r = b.wide * (0.5 + 0.4 * Math.sin(a * 0.7 + i)),
        gx = b.tx + Math.cos(a) * r,
        gy = b.ty + Math.sin(a * 1.37 + i) * r * 0.72,
        gz = b.tz + Math.sin(a) * r * 0.8,
        k = 1 - 0.0008 ** dt,
        was = b.x;
      b.x += (gx - b.x) * k;
      b.y += (gy - b.y) * k;
      b.z += (gz - b.z) * k;
      const s = b.size * Math.min(1, b.left / 0.16);
      this.aim.position.set(b.x, b.y, b.z);
      this.aim.rotation.set(0, b.x >= was ? 0 : Math.PI, 0.25 * Math.sin(a * 2));
      this.aim.scale.setScalar(Math.max(0, s));
      this.aim.updateMatrix();
      this.body!.setMatrixAt(i, this.aim.matrix);
      this.aim.scale.y *= 0.55 + 0.45 * Math.abs(Math.sin(b.left * 90 + i));
      this.aim.updateMatrix();
      this.air!.setMatrixAt(i, this.aim.matrix);
      if (b.left <= 0) this.bees[i] = undefined;
    });
    this.body.instanceMatrix.needsUpdate = this.air!.instanceMatrix.needsUpdate = true;
  }
  /** Thick, slow, golden: it falls in threads and stays where it fell. */
  spill(x: number, y: number, n: number, v = 1, dir = 0) {
    for (let i = 0; i < n; i++)
      this.streak.add(hot(i % 3 ? P.mid : P.core, 1.1), {
        x: x + rnd(0.3),
        y: y + rnd(0.3),
        z: 0.35 + rnd(0.5),
        vx: rnd(2.6 * v) + dir * v * 1.4,
        vy: 0.6 * v + Math.random() * 2 * v,
        g: 10,
        life: 0.35 + Math.random() * 0.4,
        size: 0.026 + Math.random() * 0.034,
        long: 0.42,
      });
  }
  /** Splinters of comb. */
  wax(x: number, y: number, n: number, dir: number, v = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.3 + Math.random() * 0.8);
      this.rock.add(hot(['#f2c25a', '#ffdf94', '#c88a2c'][i % 3], 1.1), {
        x: x + Math.cos(a) * 0.2,
        y: y + Math.sin(a) * 0.3,
        z: 0.4 + rnd(0.6),
        vx: Math.cos(a) * s * 0.8 + dir * v * 0.45,
        vy: Math.sin(a) * s * 0.7 + 2.4,
        vz: rnd(3),
        g: 14,
        drag: 0.98,
        life: 0.5 + Math.random() * 0.7,
        size: 0.03 + Math.random() * 0.055,
        spin: rnd(24),
        bounce: true,
      });
    }
  }
  /** A cell of light, or several round it: it opens and goes out. */
  cell(x: number, y: number, r: number, life = 0.4, six = false, c = P.mid) {
    if (!this.hexes) {
      this.hexes = new THREE.RingGeometry(0.9, 1, 6, 1, Math.PI / 6);
      this.hexes.setAttribute('soft', new THREE.BufferAttribute(new Float32Array(this.hexes.attributes.position.count).fill(1), 1));
    }
    for (let i = 0; i < (six ? 7 : 1); i++) {
      const a = ((i - 1) / 6) * Math.PI * 2 + Math.PI / 6,
        d = i ? r * 1.68 : 0;
      this.temp(this.hexes, hot(c, 1.7), x + Math.cos(a) * d, y + Math.sin(a) * d, 0.55, life * (1 + (i ? 0.3 : 0)), (o, k) => {
        o.scale.setScalar(r * (0.35 + 0.65 * (1 - (1 - k) ** 3)));
        ((o as THREE.Mesh).material as THREE.Material).opacity = 0.95 * (1 - k) ** 1.3;
      });
    }
  }
  /** Willow, coltsfoot, cherry: everything that has been waiting for a word. */
  bloom(x: number, y: number, n: number, v: number, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.3 + Math.random() * 0.8);
      this.quill.add(new THREE.Color(['#fff3f6', '#ffd4e2', '#ffe58a', '#c9ec9a'][i % 4]), {
        x: x + rnd(0.6),
        y: y + rnd(0.5),
        z: 0.2 + rnd(1.2),
        vx: Math.cos(a) * s * 0.7 + dir * v * 0.4,
        vy: Math.abs(Math.sin(a)) * s * 0.7 + 1.1,
        g: 1.7,
        drag: 0.95,
        life: 1 + Math.random() * 1.3,
        size: 0.05 + Math.random() * 0.05,
        spin: rnd(7),
      });
    }
  }
  /** Somebody is asleep in there: warm breath, and it is getting warmer. `k` 0..1 = how much has been saved. */
  slumber(x: number, k: number, dir: number, t: number) {
    if (t % 34 === 0)
      this.puff.add(new THREE.Color('#fff2d8'), {
        x: x + dir * 0.62,
        y: 0.5,
        z: 0.4,
        vx: dir * 0.35,
        vy: 0.45,
        drag: 0.97,
        life: 1,
        size: 0.16,
      });
    if (k > 0.02 && t % 3 === 0) {
      const a = Math.random() * 6.28;
      this.streak.add(hot(k > 0.8 ? P.core : P.mid, 1.4), {
        x: x + Math.cos(a) * 0.9,
        y: 0.1 + Math.abs(Math.sin(a)) * 0.9,
        z: 0.4,
        vx: -Math.cos(a) * 1.4,
        vy: 0.6,
        life: 0.4,
        size: 0.014 + 0.026 * k,
        long: 0.4,
      });
    }
  }
  /** The swarm as a missile: a dark, humming knot that is in no hurry. */
  protected swarmShot(s: Shot): Orb {
    const o = new Orb(),
      lamp = new THREE.PointLight(P.mid, 6, 4.4, 1.8);
    lamp.position.z = 0.6;
    o.group.add(lamp);
    this.group.add(o.group);
    let n = 0;
    o.live = () => {
      const x = s.x * MM,
        y = s.y * MM;
      if (n === 0) this.swarm(x, y, 34, s.r * MM * 1.9, 1.2);
      if (n++ % 5 === 0) this.swarm(x, y, 2, s.r * MM * 1.9, 0.7);
      for (const b of this.bees)
        if (b && Math.abs(b.tx - x) < 0.6 && Math.abs(b.ty - y) < 0.5) {
          b.tx = x;
          b.ty = y;
          b.left = Math.max(b.left, 0.2);
        }
    };
    return o;
  }
}
