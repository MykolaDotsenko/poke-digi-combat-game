import { Thunder } from './thunder';
import { Orb, PALETTE, hot, type N } from './pool';
import * as THREE from 'three/webgpu';
import { float, mix, mx_noise_float, normalView, positionLocal, smoothstep, vec3 } from 'three/tsl';
import type { Shot } from '../../sim/types';
import { MM } from '../units';

const P = PALETTE.root;
const rnd = (k: number) => (Math.random() - 0.5) * k;
const LEAF = ['#5f8f2c', '#8fb83a', '#c8d85a', '#3f6b2a', '#d9a441'];
const MANY = 44;
interface Shoot {
  x: number;
  z: number;
  tall: number;
  wide: number;
  lean: number;
  tip: number;
  turn: number;
  t: number;
  hold: number;
}

/** What the lord of the forest calls: roots that break the floor, leaves, a green dark, and the marks of a very large paw. */
export class Root extends Thunder {
  private bark = this.wood();
  private shoots: (Shoot | undefined)[] = [];
  private shoot = this.tangle();
  private nextShoot = 0;
  private ro = new THREE.Object3D();
  private wood() {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.88 }),
      q: N = positionLocal,
      grain: N = mx_noise_float(q.mul(vec3(17, 3.2, 17)))
        .mul(0.5)
        .add(0.5),
      moss: N = smoothstep(
        0.52,
        0.72,
        mx_noise_float(q.mul(vec3(5, 4, 5)).add(3))
          .mul(0.5)
          .add(0.5),
      ),
      sap: N = smoothstep(0.07, 0, mx_noise_float(q.mul(vec3(6, 2.4, 6)).add(11)).abs()),
      rim: N = normalView.z.abs().oneMinus().clamp(0, 1);
    m.colorNode = mix(mix(vec3(0.07, 0.036, 0.018), vec3(0.31, 0.18, 0.09), grain), vec3(0.24, 0.4, 0.07), moss.mul(0.85));
    m.emissiveNode = vec3(0.5, 1, 0.16)
      .mul(sap)
      .mul(smoothstep(1, 0.1, q.y))
      .mul(0.75)
      .add(vec3(0.3, 0.5, 0.12).mul(rim.pow(3)).mul(0.5));
    return m;
  }
  /** One crooked root, a metre long: it winds as it grows and ends in a hook. */
  private tangle() {
    const p: number[] = [],
      ix: number[] = [],
      rings = 13,
      round = 7;
    for (let i = 0; i <= rings; i++) {
      const v = i / rings,
        r = 0.15 * (1 - v) ** 0.8 + 0.008,
        cx = 0.1 * Math.sin(v * 5.2) + 0.34 * v ** 3.2,
        cz = 0.08 * Math.sin(v * 4.1 + 1) - 0.067;
      for (let k = 0; k < round; k++) {
        const a = (k / round) * Math.PI * 2 + v * 1.6,
          knot = 1 + 0.2 * Math.sin(a * 3 + v * 15) + 0.1 * Math.sin(v * 31);
        p.push(cx + Math.cos(a) * r * knot, v, cz + Math.sin(a) * r * knot);
      }
      if (i < rings)
        for (let k = 0; k < round; k++) {
          const a = i * round + k,
            b = i * round + ((k + 1) % round);
          ix.push(a, a + round, b, b, a + round, b + round);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(g, this.bark, MANY);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    this.group.add(mesh);
    const o = new THREE.Object3D();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < MANY; i++) mesh.setMatrixAt(i, o.matrix);
    return mesh;
  }
  /** `lean` tips it sideways, `tip` towards the camera, `turn` = which way its hook looks. */
  private sprout(x: number, z: number, tall: number, wide: number, lean: number, tip: number, turn: number, wait: number, hold: number) {
    this.shoots[this.nextShoot] = { x, z, tall, wide, lean, tip, turn, t: -wait, hold };
    this.nextShoot = (this.nextShoot + 1) % MANY;
  }
  protected growRoots(dt: number) {
    if (!this.shoots.some(Boolean)) return;
    this.shoots.forEach((s, i) => {
      if (!s) return;
      s.t += dt;
      const up = Math.max(0, Math.min(1, s.t / 0.14)),
        gone = Math.max(0, Math.min(1, (s.t - s.hold) / 0.3)),
        out = (1 - (1 - up) ** 3) * (1 + 0.08 * Math.sin(Math.min(1, s.t / 0.3) * Math.PI)) * (1 - gone ** 2),
        w = up && gone < 1 ? s.wide * (0.45 + 0.55 * out) : 0;
      this.ro.position.set(s.x, -0.05, s.z);
      // it turns while it comes up, and sways a little while it holds
      this.ro.rotation.set(s.tip, s.turn - (1 - out) * 1.7, s.lean + 0.03 * Math.sin(s.t * 9 + i), 'ZXY');
      this.ro.scale.set(w, s.tall * out, w);
      this.ro.updateMatrix();
      this.shoot.setMatrixAt(i, this.ro.matrix);
      if (gone >= 1) this.shoots[i] = undefined;
    });
    this.shoot.instanceMatrix.needsUpdate = true;
  }
  /** Leaves of an old wood; most are green, some have been waiting since autumn. */
  leaves(x: number, y: number, n: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.3 + Math.random() * 0.8);
      this.quill.add(new THREE.Color(LEAF[Math.floor(Math.random() ** 1.3 * LEAF.length)]), {
        x: x + Math.cos(a) * 0.3,
        y: y + Math.sin(a) * 0.35,
        z: 0.15 + rnd(1.1),
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s * 0.8 + 0.8,
        g: 1.7,
        drag: 0.94,
        life: 0.9 + Math.random() * 0.9,
        size: 0.055 + Math.random() * 0.06,
        rot: Math.random() * 6.28,
        spin: rnd(9),
      });
    }
  }
  /** The dark between the trees: it stays low, and there are fireflies in it. */
  murk(x: number, n: number, wide = 1) {
    for (let i = 0; i < n; i++)
      this.puff.add(new THREE.Color(['#16241c', '#23382a', '#31483a'][i % 3]), {
        x: x + rnd(2.6 * wide),
        y: 0.15 + Math.random() * 0.8,
        z: rnd(1.6) - 0.3,
        vx: rnd(1.4),
        vy: 0.15 + Math.random() * 0.35,
        drag: 0.97,
        life: 0.7 + Math.random() * 0.6,
        size: 0.24 + Math.random() * 0.26,
        spin: rnd(1),
      });
    if (Math.random() < 0.7)
      this.streak.add(hot(Math.random() < 0.5 ? P.mid : P.core, 1.4), {
        x: x + rnd(2.8 * wide),
        y: 0.4 + Math.random() * 2,
        z: rnd(1) + 0.4,
        vx: rnd(0.8),
        vy: 0.3 + rnd(0.5),
        life: 0.8,
        size: 0.028,
      });
  }
  /** The floor stirs where the roots will come: crumbs jump and green light runs in to the place. */
  stir(x: number, k: number) {
    if (Math.random() < 0.4 + k * 0.4)
      this.scar(x + rnd(0.9), 0.1 + rnd(0.6), 0.45 + k * 0.5, 0.05, Math.random() < 0.6 ? P.mid : P.deep, 0.4, Math.random() * 3.14);
    this.temp(
      this.ring,
      hot(P.mid, 1.2),
      x,
      0.045,
      0,
      0.1,
      (o) => {
        o.scale.setScalar(1.2 - k * 0.5);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.4 + k * 0.45;
      },
      'ring',
    ).rotation.x = -Math.PI / 2;
    if (Math.random() < 0.6)
      this.rock.add(new THREE.Color(this.ground.crumbs[0]), {
        x: x + rnd(0.9),
        y: 0.06,
        z: rnd(0.8),
        vx: rnd(0.8),
        vy: 1 + k * 2.2,
        g: 14,
        life: 0.4,
        size: 0.03 + Math.random() * 0.05,
        spin: rnd(14),
        bounce: true,
      });
  }
  /** Roots close around somebody's knees and hold for so many seconds. */
  thicket(x: number, hold = 0.55, tall = 1) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28 + rnd(0.3),
        r = 0.5 + Math.random() * 0.12;
      this.sprout(
        x + Math.cos(a) * r,
        Math.sin(a) * r * 0.85,
        (0.95 + Math.random() * 0.5) * tall,
        0.8 + Math.random() * 0.4,
        Math.cos(a) * 0.32,
        -Math.sin(a) * 0.32,
        a + Math.PI, // the hook looks inwards
        Math.random() * 0.05,
        hold * (0.9 + Math.random() * 0.2),
      );
    }
    this.shock(x, 0.05, P.mid, 1.9, 0.34, true);
    this.spray(x, 0.15, 12, P.mid, 5, 4, 0.4);
    this.leaves(x, 0.5, 9, 3);
    this.debris(x, 9);
    this.dust(x, 9, 1.1);
  }
  /** A whole tree in a second: a trunk of roots wound around somebody, up to `h` metres, for `hold` seconds. */
  tree(x: number, h: number, hold: number) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28;
      this.sprout(
        x + Math.cos(a) * 0.62,
        Math.sin(a) * 0.55,
        h * (1.15 + Math.random() * 0.35),
        2 + Math.random() * 0.7,
        Math.cos(a) * 0.12,
        -Math.sin(a) * 0.12,
        a + Math.PI + 0.5,
        i * 0.02,
        hold,
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.28 + 0.4;
      this.sprout(
        x + Math.cos(a) * 0.95,
        Math.sin(a) * 0.8,
        0.9 + Math.random() * 0.7,
        1.3,
        -Math.cos(a) * 0.5,
        Math.sin(a) * 0.4,
        a,
        0.04 + i * 0.012,
        hold,
      );
    }
    this.shock(x, 0.05, P.mid, 3.2, 0.5, true);
    this.leaves(x, h * 0.8, 34, 4.5);
    this.debris(x, 20);
    this.dust(x, 20, 1.8);
    this.spray(x, 0.3, 24, P.mid, 6, 7, 0.6);
  }
  /** Four claws through the air, one after another by a hair. `up` < 0 comes down. */
  claws(x: number, y: number, dir: number, big = 1, turn = -0.7) {
    for (let i = 0; i < 4; i++) {
      const c = i % 2 ? P.core : P.mid,
        at = (i - 1.5) * 0.26 * big,
        m = this.temp(
          this.slash,
          hot(c, 1.6),
          x + at * 0.5 * dir,
          y - at,
          0.85,
          0.26 + i * 0.015,
          (o, k) => {
            const e = 1 - (1 - k) ** 3;
            o.scale.set(dir * big * (0.85 + e * 0.35), big * (0.85 + e * 0.35), 1);
            o.rotation.z = dir * (turn + 0.6 - e * 0.9);
            ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 1.4;
          },
          'slash',
        );
      m.renderOrder = 6;
    }
    this.spray(x, y, 12, P.core, 8, 2, 0.3);
  }
  /** Something of theirs goes over to him: sparks leave one body and arrive at the other. */
  drain(x0: number, y0: number, x1: number, y1: number, n: number) {
    for (let i = 0; i < n; i++) {
      const life = 0.32 + Math.random() * 0.26,
        x = x0 + rnd(0.7),
        y = y0 + rnd(0.9);
      this.streak.add(hot(i % 3 ? P.mid : P.core, 1.6), {
        x,
        y,
        z: 0.75,
        vx: (x1 - x) / life,
        vy: (y1 - y) / life + 1.6 * life,
        g: 3.2,
        life,
        size: 0.05 + Math.random() * 0.03,
        long: 0.09,
      });
    }
    this.shock(x1, y1, P.mid, 0.9, 0.3);
  }
  private clump = new THREE.IcosahedronGeometry(1, 1);
  private sod?: THREE.Material;
  /** Not a shot: something burrows along just under the floor, pushing up earth and the tips of roots. */
  protected burrowShot(s: Shot): Orb {
    const o = new Orb(),
      side = Math.sign(s.vx),
      low = -s.y * MM,
      sod = (this.sod ??= (() => {
        const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }),
          n: N = mx_noise_float(positionLocal.mul(4)).mul(0.5).add(0.5);
        m.colorNode = mix(vec3(0.1, 0.055, 0.03), vec3(0.2, 0.32, 0.07), smoothstep(0.1, 0.7, positionLocal.y.add(n.mul(0.5))));
        m.emissiveNode = vec3(0.4, 0.9, 0.12)
          .mul(smoothstep(0.62, 0.8, n))
          .mul(float(0.35));
        return m;
      })());
    const lumps = Array.from({ length: 9 }, (_, i) => {
        const m = new THREE.Mesh(this.clump, sod),
          u = (i % 5) / 4;
        m.position.set(-side * (u * 1.15 - 0.2), low, ((i * 0.618) % 1) * 0.9 - 0.45);
        m.scale.set(0.26 - u * 0.06, 0.34 * (1 - u * 0.62), 0.24);
        m.rotation.set(i * 0.7, i * 1.9, i);
        m.castShadow = true;
        return m;
      }),
      hooks = Array.from({ length: 4 }, (_, i) => {
        const m = new THREE.Mesh(this.shoot.geometry, this.bark);
        m.position.set(side * (0.1 - i * 0.17), low - 0.1, (i % 2 ? 1 : -1) * 0.2);
        m.scale.set(0.8, 0.75 - i * 0.12, 0.8);
        m.rotation.set(0, side > 0 ? 0 : Math.PI, side * -0.7);
        m.castShadow = true;
        return m;
      }),
      lamp = new THREE.PointLight(P.mid, 9, 5, 1.8);
    lamp.position.z = 0.7;
    o.group.add(...lumps, ...hooks, lamp);
    let n = 0;
    o.live = () => {
      n++;
      lumps.forEach((c, i) => {
        c.position.y = low + 0.05 + 0.07 * Math.sin(n * 0.6 + i * 2.1);
        c.rotation.z -= side * 0.09;
      });
      hooks.forEach((c, i) => {
        c.rotation.z = side * (-0.7 + 0.35 * Math.sin(n * 0.34 + i * 1.3));
      });
      if (n % 4 === 0) {
        this.leaves(s.x * MM - side * 0.4, 0.25, 1, 2);
        this.debris(s.x * MM - side * 0.3, 1);
        this.scar(s.x * MM - side * 0.8, 0.05, 0.5, 0.09, P.deep, 0.9);
      }
    };
    this.group.add(o.group);
    return o;
  }
}
