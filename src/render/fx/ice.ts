import { Marks } from './marks';
import * as THREE from 'three/webgpu';
import { Orb, PALETTE, Pool, hot, type N } from './pool';
import { mix, mx_noise_float, normalView, positionLocal, smoothstep, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Shot } from '../../sim/types';
import { MM } from '../units';

/** Everything frozen: crystals that grow out of the floor, splinters, cold breath, the mirror of the sky. */
export class Ice extends Marks {
  /** Keeps the shader of the ice feather ready. */
  readonly seed = this.sown();
  protected sown() {
    const m = new THREE.Mesh(this.vane, this.iceMat);
    m.scale.setScalar(0.0005);
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }
  // ---- ice ----
  protected iceMat = this.glassy();
  protected shard = this.chips();
  protected spires: {
    x: number;
    y: number;
    z: number;
    tall: number;
    wide: number;
    lean: number;
    tip: number;
    turn: number;
    t: number;
    hold: number;
    big: boolean;
  }[] = [];
  protected io = new THREE.Object3D();
  protected nextSpire = 0;
  protected spire = this.crystals();
  protected glassy() {
    // Clear in the middle, white along every edge, with old cracks inside.
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.12, metalness: 0, flatShading: true }),
      n: N = normalView,
      rim: N = n.z.abs().oneMinus().clamp(0, 1),
      q: N = positionLocal,
      vein: N = smoothstep(0.09, 0, mx_noise_float(q.mul(vec3(5, 3, 5))).abs());
    const deep: N = mix(vec3(0.1, 0.32, 0.6), vec3(0.42, 0.72, 0.92), smoothstep(-0.2, 1, q.y));
    m.colorNode = mix(deep, vec3(0.85, 0.95, 1), vein.mul(0.45));
    m.emissiveNode = deep
      .mul(0.32)
      .add(vec3(0.55, 0.85, 1).mul(rim.pow(2.2)).mul(0.8))
      .add(vec3(0.7, 0.9, 1).mul(vein).mul(0.22));
    m.envMapIntensity = 1.8;
    return m;
  }
  protected chips() {
    const p = new Pool(new THREE.OctahedronGeometry(1).scale(0.42, 1.35, 0.3), 150, this.iceMat);
    this.group.add(p.mesh);
    return p;
  }
  protected crystals() {
    const g = new THREE.CylinderGeometry(0.13, 0.19, 0.74, 6, 1).translate(0, 0.37, 0),
      tip = new THREE.ConeGeometry(0.13, 0.28, 6, 1).translate(0, 0.88, 0),
      both = mergeGeometries([g.toNonIndexed(), tip.toNonIndexed()])!;
    const mesh = new THREE.InstancedMesh(both, this.iceMat, 48);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    this.group.add(mesh);
    const o = new THREE.Object3D();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < 48; i++) mesh.setMatrixAt(i, o.matrix);
    return mesh;
  }
  /** One crystal; it shoots up, stands and bursts. `lean` tips it sideways, `tip` towards the camera. */
  protected grow(
    x: number,
    y: number,
    z: number,
    tall: number,
    wide: number,
    lean: number,
    tip: number,
    wait: number,
    hold: number,
    big = false,
  ) {
    this.spires[this.nextSpire] = { x, y, z, tall, wide, lean, tip, turn: Math.random() * 6.28, t: -wait, hold, big };
    this.nextSpire = (this.nextSpire + 1) % 48;
  }
  protected growIce(dt: number) {
    if (!this.spires.some(Boolean)) return;
    this.spires.forEach((s, i) => {
      if (!s) return;
      s.t += dt;
      const up = Math.max(0, Math.min(1, s.t / 0.08)),
        over = s.t >= s.hold,
        h = over ? 0 : s.tall * (1 - (1 - up) ** 3) * (1 + 0.1 * Math.sin(Math.min(1, s.t / 0.2) * Math.PI));
      this.io.position.set(s.x, s.y, s.z);
      this.io.rotation.set(s.tip, s.turn, s.lean, 'ZXY');
      this.io.scale.set(h ? s.wide : 0, h, h ? s.wide : 0);
      this.io.updateMatrix();
      this.spire.setMatrixAt(i, this.io.matrix);
      if (over) {
        for (let k = 0; k < (s.big ? 3 : 1); k++)
          this.splinters(s.x - Math.sin(s.lean) * s.tall * k * 0.3, s.y + s.tall * (0.25 + k * 0.28), s.big ? 5 : 3, 0, 3);
        delete this.spires[i];
      }
    });
    this.spire.instanceMatrix.needsUpdate = true;
  }
  splinters(x: number, y: number, n: number, dir: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = dir ? (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 2.6 : Math.random() * 6.28,
        s = v * (0.35 + Math.random() * 0.9);
      this.shard.add(new THREE.Color(i % 3 ? '#cfeeff' : '#ffffff'), {
        x: x + Math.cos(a) * 0.15,
        y: y + Math.sin(a) * 0.2,
        z: 0.3 + Math.random() * 0.5,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s + 2.4,
        vz: (Math.random() - 0.3) * 2,
        g: 14,
        drag: 0.985,
        life: 0.5 + Math.random() * 0.6,
        size: 0.025 + Math.random() * 0.065,
        spin: (Math.random() - 0.5) * 22,
        bounce: true,
      });
    }
  }
  /** Cold breath: pale mist that stays low. */
  breathe(x: number, y: number, n: number, dir: number) {
    for (let i = 0; i < n; i++)
      this.puff.add(new THREE.Color(i % 2 ? '#b9dcf2' : '#e6f4ff'), {
        x: x + (Math.random() - 0.5) * 0.5,
        y: Math.max(0.08, y + (Math.random() - 0.5) * 0.5),
        z: (Math.random() - 0.3) * 0.9,
        vx: dir * (0.6 + Math.random() * 2) + (dir ? 0 : (Math.random() - 0.5) * 4),
        vy: Math.random() * 0.7,
        drag: 0.92,
        life: 0.6 + Math.random() * 0.6,
        size: 0.14 + Math.random() * 0.22,
      });
  }
  /** A ring of crystals opens like a flower. */
  bloom(x: number, tall: number, n: number, hold: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + Math.random() * 0.4,
        r = 0.25 + Math.random() * 0.45;
      this.grow(
        x + Math.cos(a) * r,
        -0.05,
        Math.sin(a) * r * 0.8,
        tall * (0.45 + Math.random() * 0.6),
        tall * (0.45 + Math.random() * 0.3),
        -Math.cos(a) * (0.35 + Math.random() * 0.4),
        Math.sin(a) * (0.3 + Math.random() * 0.4),
        Math.random() * 0.05,
        hold * (0.8 + Math.random() * 0.5),
      );
    }
  }
  /** Frost gathers where the pillar will rise: rings close in, needles tremble. */
  omen(x: number, k: number) {
    const p = PALETTE.frost;
    if (Math.random() < 0.5)
      this.scar(
        x + (Math.random() - 0.5) * 0.3,
        0.1 + (Math.random() - 0.5) * 0.4,
        0.5 + k * 0.5,
        0.035,
        Math.random() < 0.5 ? p.core : p.mid,
        0.35,
        Math.random() * 3.14,
      );
    this.temp(
      this.ring,
      hot(p.mid, 1.2),
      x,
      0.045,
      0,
      0.1,
      (o) => {
        o.scale.setScalar(1.35 - k * 0.55);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.35 + k * 0.5;
      },
      'ring',
    ).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 1 + k * 3; i++) {
      const a = Math.random() * 6.28,
        r = 0.9;
      this.streak.add(hot(p.core, 1.5), {
        x: x + Math.cos(a) * r,
        y: 0.06,
        z: Math.sin(a) * r * 0.7,
        vx: -Math.cos(a) * 2.4,
        vy: 0.4 + k * 2,
        life: 0.34,
        size: 0.02,
        long: 0.2,
      });
    }
  }
  /** The pillar itself: one great crystal in a crown of small ones. */
  column(x: number) {
    const p = PALETTE.frost;
    this.grow(x, -0.1, 0, 2.5, 1.9, 0.05, 0.02, 0, 0.42, true);
    this.grow(x - 0.24, -0.1, 0.18, 1.75, 1.5, 0.24, 0.1, 0.012, 0.4, true);
    this.grow(x + 0.27, -0.1, 0.1, 1.95, 1.4, -0.2, 0.06, 0.02, 0.41, true);
    this.grow(x + 0.05, -0.1, -0.25, 2.1, 1.5, -0.05, -0.16, 0.008, 0.4);
    this.bloom(x, 0.9, 8, 0.42);
    this.shock(x, 0.05, p.mid, 2.4, 0.4, true);
    this.shock(x, 1.2, p.core, 1.6, 0.24);
    this.splinters(x, 0.3, 16, 0, 7);
    this.breathe(x, 0.2, 12, 0);
    this.spray(x, 0.2, 18, p.mid, 6, 6, 0.5);
  }
  /** Ice closes over the feet and climbs: `long` seconds. */
  shackle(x: number, y: number, long: number) {
    const p = PALETTE.frost;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.28,
        r = 0.34 + Math.random() * 0.2;
      this.grow(
        x + Math.cos(a) * r,
        y - 0.05,
        Math.sin(a) * r,
        0.55 + Math.random() * 0.75,
        0.8 + Math.random() * 0.4,
        Math.cos(a) * -0.2,
        Math.sin(a) * 0.2,
        i * 0.012,
        long * (0.92 + Math.random() * 0.1),
      );
    }
    this.shock(x, 0.05, p.mid, 2, 0.4, true);
    this.shock(x, y + 1.1, p.core, 1.6, 0.3);
    this.breathe(x, y + 0.4, 10, 0);
  }
  /** Still water answers a blow: a round pane stands in the air and shatters towards the attacker. */
  pane(x: number, y: number, dir: number) {
    const p = PALETTE.frost;
    this.temp(
      this.disc,
      hot('#dff4ff', 1.6),
      x + dir * 0.35,
      y,
      0.7,
      0.3,
      (o, k) => {
        o.scale.set(0.75 + k * 0.4, 1.5 + k * 0.5, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 1.4;
      },
      'disc',
    );
    this.shock(x + dir * 0.35, y, p.core, 1.7, 0.34);
    this.shock(x + dir * 0.35, y, p.mid, 1.1, 0.24);
    this.splinters(x + dir * 0.4, y, 34, dir, 9);
    this.parry(x + dir * 0.3, y);
  }
  /** The lake takes the floor: a sheet of light runs out and stays white for a while. */
  hush(x: number) {
    const p = PALETTE.frost;
    this.shock(x, 0.05, p.core, 9, 1.1, true);
    this.shock(x, 0.06, p.mid, 6, 0.8, true);
    this.breathe(x, 0.15, 26, 0);
    for (let i = 0; i < 18; i++)
      this.scar(
        x + (Math.random() - 0.5) * 5,
        (Math.random() - 0.5) * 1.6,
        1 + Math.random() * 2.2,
        0.03,
        i % 2 ? p.core : p.mid,
        1.9 + Math.random() * 0.8,
        Math.random() * 3.14,
      );
  }
  /** The sky lies under the divine crane like water, and every step rings in it. */
  sky(x: number, y: number, ring: boolean) {
    const far = Math.max(0, 1 - y * 0.4);
    if (!far) return;
    this.temp(
      this.disc,
      hot('#8fb4ff', 0.9),
      x,
      0.04,
      0,
      0.1,
      (o) => {
        o.scale.set(1.9, 1.15, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.16 * far;
      },
      'disc',
    ).rotation.x = -Math.PI / 2;
    if (ring) this.shock(x, 0.05, Math.random() < 0.5 ? '#ffd2c4' : '#bcd9ff', 1.7, 0.9, true);
  }
  /** One straight white line: the whole of the blow. */
  line(from: number, to: number, y: number) {
    this.temp(
      this.disc,
      hot('#ffffff', 2),
      (from + to) / 2,
      y,
      0.65,
      0.5,
      (o, k) => {
        o.scale.set(Math.abs(to - from) * 0.75, 0.05 * (1 - k * 0.8), 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 1 - k ** 2;
      },
      'disc',
    );
    this.scar((from + to) / 2, 0.1, Math.abs(to - from) * 0.9, 0.08, PALETTE.frost.mid, 1.6);
    this.breathe(to, 0.3, 8, 0);
  }
  /** Cracks jump through something that is no longer flesh. */
  crackle(x: number, y: number) {
    const p = PALETTE.frost,
      v = (a: number, r: number) => new THREE.Vector3(x + Math.cos(a) * r, y + Math.sin(a) * r * 1.3, 0.55);
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28;
      this.bolt(v(a, 0.05), v(a, 0.6 + Math.random() * 0.4), 0.012, i % 2 ? p.core : p.mid, 0.34, 2);
    }
    this.splinters(x, y, 6, 0, 3);
    this.shock(x, y, p.core, 0.8, 0.18);
  }
  /** A feather of ice: a long thin blade that turns about its own axis. */
  protected quillShot(s: Shot): Orb {
    const o = new Orb(),
      p = PALETTE.frost,
      r = s.r * MM,
      blade = new THREE.Mesh(this.vane, this.iceMat);
    blade.scale.set(Math.sign(s.vx) * r * 3.4, r * 1.35, r * 1.35);
    o.group.add(blade);
    blade.onBeforeRender = () => {
      blade.rotation.x += 0.22;
    };
    const mat = this.take('orb');
    mat.color.copy(hot(p.mid, 0.9));
    mat.userData.o.value = 0.45;
    const glow = new THREE.Mesh(this.disc, mat);
    glow.scale.set(Math.sign(s.vx) * r * 3, r * 1.1, 1);
    glow.position.set(-Math.sign(s.vx) * r * 0.8, 0, -0.1);
    o.group.add(glow);
    const lamp = new THREE.PointLight(p.mid, 3, 4, 1.6);
    lamp.position.set(Math.sign(s.vx) * 0.5, 0, 0.7);
    o.group.add(lamp);
    this.group.add(o.group);
    return o;
  }
  protected vane = this.featherShape();
  protected featherShape() {
    const g = new THREE.BufferGeometry(),
      pos: number[] = [],
      N2 = 9,
      w = (u: number) => Math.sin(Math.min(1, u * 1.25) ** 0.8 * Math.PI * 0.5) * (1 - u ** 4) * 0.5; // the point is at +x
    for (const [sy, sz] of [
      [1, 0.12],
      [-1, 0.12],
      [1, -0.12],
      [-1, -0.12],
    ])
      for (let i = 0; i < N2; i++) {
        const a = i / N2,
          b = (i + 1) / N2,
          X = (u: number) => u * 1.6 - 0.8,
          A = [X(a), 0, sz * (1 - a)],
          B = [X(b), 0, sz * (1 - b)],
          C = [X(a) - 0.06, w(a) * sy, 0],
          E2 = [X(b) - 0.06 * (1 - b), w(b) * sy, 0];
        const f = sy * sz > 0;
        pos.push(...A, ...(f ? B : C), ...(f ? C : B), ...B, ...(f ? E2 : C), ...(f ? C : E2));
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
}
