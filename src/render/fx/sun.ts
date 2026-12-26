import { Root } from './root';
import { Orb, PALETTE, hot } from './pool';
import * as THREE from 'three/webgpu';
import type { Shot } from '../../sim/types';
import { MM } from '../units';

const P = PALETTE.sun;
/** seven threads, each a little smaller than the one before */
const BOW = ['#ff5a4a', '#ff9a3a', '#ffe04a', '#6fdc6a', '#4ac8ff', '#5a7aff', '#b07aff'];
const rnd = (k: number) => (Math.random() - 0.5) * k;
const opacity = (o: THREE.Object3D) => ((o as THREE.Mesh).material as THREE.Material).userData.o as { value: number };

/** Sunlight as something one can throw: glints, a mirror, a burning track of hoofs, noon that falls like a pillar. */
export class Sun extends Root {
  /** Glints that jump about like the ones a child sends across a wall with a mirror. */
  glints(x: number, y: number, n: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.35 + Math.random() * 0.8);
      this.streak.add(hot(['#ffffff', P.mid, P.core, P.deep][i % 4], 1.5), {
        x: x + Math.cos(a) * 0.25,
        y: y + Math.sin(a) * 0.3,
        z: 0.5 + rnd(0.7),
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s + 0.5,
        g: 1.2,
        drag: 0.93,
        life: 0.4 + Math.random() * 0.5,
        size: 0.03 + Math.random() * 0.045,
      });
    }
  }
  /** Warm air over a field at noon: light goes up in it, slowly, and only a little of it burns. */
  protected warmth(x: number, y: number, h: number, strong: boolean) {
    for (let i = 0; i < (strong ? 3 : 1); i++)
      this.streak.add(hot(i % 2 ? P.core : P.mid, 1.3), {
        x: x + (Math.random() - 0.5) * 1.5,
        y: y + Math.random() * h * 0.8,
        z: (Math.random() - 0.5) * 1.2,
        vx: (Math.random() - 0.5) * 0.4,
        vy: 0.9 + Math.random() * 1.3,
        life: 0.6 + Math.random() * 0.4,
        size: 0.02 + Math.random() * 0.028,
      });
    if (Math.random() < (strong ? 0.1 : 0.02)) this.dawn(x, y + h * 0.6, 1.1, 0.5, -0.6);
  }
  /** Rays that open from one point, long and short in turn, turning a little while they fade. */
  dawn(x: number, y: number, r: number, life = 0.4, z = 0.55) {
    for (const [c, k, turn] of [
      [P.deep, 1, 0.5],
      [P.mid, 0.78, -0.4],
    ] as const) {
      const m = this.temp(
        this.disc,
        hot(c, 1.6),
        x,
        y,
        z,
        life,
        (o, u) => {
          o.scale.setScalar(r * k * (0.45 + 0.75 * (1 - (1 - u) ** 3)));
          o.rotation.z += turn * 0.02;
          opacity(o).value = 0.9 * (1 - u) ** 1.5;
        },
        'flare',
      );
      m.rotation.z = rnd(1);
    }
    this.temp(
      this.disc,
      hot(P.core, 1.4),
      x,
      y,
      z + 0.05,
      life * 0.7,
      (o, u) => {
        o.scale.setScalar(r * 0.55 * (1 + u * 0.4));
        opacity(o).value = 0.8 * (1 - u) ** 2;
      },
      'disc',
    );
  }
  /** A rainbow: it stands on the ground behind everybody, grows out of it, stays a while and melts. */
  bow(x: number, r: number, life: number) {
    BOW.forEach((c, i) =>
      this.temp(
        this.ring,
        hot(c, 1.15),
        x,
        -0.2,
        -2.6 - i * 0.01,
        life,
        (o, u) => {
          const up = 1 - (1 - Math.min(1, u * 5)) ** 3;
          o.scale.setScalar((r - i * r * 0.045) * (0.7 + 0.3 * up));
          opacity(o).value = 0.5 * up * Math.min(1, (1 - u) * 3);
        },
        'ring',
      ),
    );
  }
  /** A missile leaves the shield the way it came: one flat ring, seen from the side, and a fan of light. */
  glance(x: number, y: number, d: number) {
    this.dawn(x, y, 1, 0.3, 0.8);
    const ring = this.temp(
      this.ring,
      hot(P.mid, 1.8),
      x,
      y,
      0.8,
      0.32,
      (o, u) => {
        const r = 0.55 + u * 0.7;
        o.scale.set(r * 0.32, r, 1);
        opacity(o).value = (1 - u) ** 1.4;
      },
      'ring',
    );
    ring.renderOrder = 6;
    for (let i = 0; i < 16; i++) {
      const a = rnd(1.7),
        v = 7 + Math.random() * 9;
      this.streak.add(hot(i % 2 ? P.core : P.mid, 1.6), {
        x,
        y: y + Math.sin(a) * 0.3,
        z: 0.8,
        vx: d * Math.cos(a) * v,
        vy: Math.sin(a) * v,
        drag: 0.9,
        life: 0.2 + Math.random() * 0.15,
        size: 0.035,
        long: 0.5,
      });
    }
  }
  /** Fire that a hoof leaves behind, before it has made up its mind to burn. */
  hoof(x: number, d: number, big = 1) {
    this.scar(x, 0.1 + rnd(0.5), 0.9 * big, 0.2, P.deep, 1.5, rnd(0.3));
    this.dust(x, Math.round(4 * big), 1);
    this.spray(x, 0.12, Math.round(6 * big), P.mid, 5, 4, 0.4);
    for (let i = 0; i < 4 * big; i++) this.tongue(x + rnd(0.7), 1.3, d * -1.4);
  }
  private tongue(x: number, k: number, vx = 0) {
    this.flame.add(hot(Math.random() < 0.55 ? P.mid : P.deep, 1.15), {
      x,
      y: 0.12,
      z: 0.55 - Math.random() * 1.1,
      vx: vx + rnd(0.5),
      vy: (1.2 + Math.random() * 1.6) * k,
      drag: 0.96,
      life: 0.3 + Math.random() * 0.28,
      size: (0.13 + Math.random() * 0.17) * k,
      rot: rnd(0.4),
    });
  }
  /** Light in the wake of the horse: long threads that keep the line of the back. */
  wake(x: number, y: number, d: number) {
    for (let i = 0; i < 5; i++)
      this.streak.add(hot(i % 3 ? P.mid : P.core, 1.4), {
        x: x - d * (0.5 + Math.random() * 0.8),
        y: y + rnd(1.3),
        z: rnd(0.8),
        vx: -d * (2 + Math.random() * 3),
        vy: rnd(0.8),
        drag: 0.96,
        life: 0.3 + Math.random() * 0.2,
        size: 0.03 + Math.random() * 0.04,
        long: 0.7,
      });
    this.flame.add(hot(P.mid, 1.1), {
      x: x - d * 0.4,
      y: y + 0.4 + rnd(0.6),
      z: -0.4,
      vx: -d * (1 + Math.random() * 2),
      vy: 0.8,
      drag: 0.95,
      life: 0.35,
      size: 0.2 + Math.random() * 0.2,
      rot: d * 1.1 + rnd(0.4),
    });
  }
  /** Noon: the light stands on the floor like a pillar, and everything around it has its shadow blown away. */
  noon(x: number, k = 1, life = 0.6) {
    this.beam(x, life * 0.22, life * 0.78, '#ffe9a0');
    this.beam(x, life * 0.12, life * 0.6, '#ffffff');
    this.dawn(x, 0.5, 2.1 * k, life * 0.8);
    this.shock(x, 0.05, P.mid, 4.4 * k, 0.5, true);
    this.shock(x, 0.06, P.core, 2.4 * k, 0.34, true);
    this.spray(x, 0.2, Math.round(30 * k), P.mid, 10, 6, 0.6);
    this.glints(x, 1, Math.round(26 * k), 6);
    this.dust(x, Math.round(14 * k), 1.8);
    this.debris(x, Math.round(10 * k));
    for (let i = 0; i < 6; i++) this.scar(x, 0.05, 0.8 + Math.random() * 1.1, 0.08, i % 2 ? P.mid : P.deep, 1.6, (i / 6) * 3.14 + rnd(0.2));
  }
  /** A second sun hangs over the ring, for one tick; `k` 0..1 = how full it is. */
  second(x: number, y: number, k: number) {
    const r = 0.35 + 0.65 * k,
      one = (c: string, b: number, size: number, z: number, o: number, kind: 'disc' | 'flare', turn = 0) => {
        const m = this.temp(
          this.disc,
          hot(c, b),
          x,
          y,
          z,
          0.05,
          (m) => {
            m.scale.setScalar(size);
            opacity(m).value = o;
          },
          kind,
        );
        m.rotation.z = turn;
      };
    one(P.deep, 1.2, r * 2.3, -0.8, 0.55, 'disc');
    one(P.mid, 1.6, r * 1.7, -0.75, 0.85, 'flare', this.time.value * 0.5);
    one(P.core, 1.6, r * 0.85, -0.7, 1, 'disc');
    if (Math.random() < 0.5 + k * 0.5) this.glints(x, y, 1, 2.4);
  }
  /** Patches of fire on the track. */
  private blazeSpot(s: Shot): Orb {
    const o = new Orb(),
      x = s.x * MM,
      mat = this.take('disc');
    mat.color.copy(hot(P.deep, 1.1));
    const glow = new THREE.Mesh(this.disc, mat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.04 - s.y * MM;
    glow.scale.set(0.62, 0.8, 1);
    glow.renderOrder = 4;
    o.group.add(glow);
    o.live = () => {
      // it rises for a moment, and sinks before it goes out
      const k = Math.min(1, (13 - s.wait) / 10, s.life / 26);
      (mat.userData.o as { value: number }).value = 0.55 * Math.max(0, k);
      if (Math.random() < 0.3 + 0.3 * k) this.tongue(x + rnd(s.r * MM * 1.9), 0.55 + 0.85 * k);
      if (Math.random() < 0.05) this.glints(x, 0.4, 1, 1.6);
    };
    this.group.add(o.group);
    return o;
  }
  private facet?: THREE.Material;
  private lens = new THREE.OctahedronGeometry(1, 0);
  /** A sunbeam that has been caught and let go: a sliver of glass with all of its light behind it. */
  protected glintShot(s: Shot): Orb {
    if (s.move === 'blaze') return this.blazeSpot(s);
    const o = new Orb(),
      r = s.r * MM,
      side = Math.sign(s.vx),
      mat = (this.facet ??= new THREE.MeshBasicNodeMaterial({ color: hot('#fff6d0', 1.6) })),
      core = new THREE.Mesh(this.lens, mat),
      layer = (kind: 'disc' | 'flare', c: string, k: number, w: number, h: number, z: number, x = 0) => {
        const q = this.take(kind);
        q.color.copy(hot(c, k));
        q.userData.o.value = 0.9;
        const m = new THREE.Mesh(this.disc, q);
        m.scale.set(w, h, 1);
        m.position.set(x, 0, z);
        m.renderOrder = 5;
        o.group.add(m);
        return m;
      };
    core.scale.set(r * 2.2, r * 0.5, r * 0.5);
    o.group.add(core);
    layer('disc', P.deep, 1.2, r * 6, r * 1.5, 0.05, -side * r * 2.6);
    layer('disc', P.mid, 1.6, r * 3.6, r * 0.9, 0.1, -side * r * 1.2);
    const star = layer('flare', P.mid, 1.7, r * 2.3, r * 2.3, 0.2);
    const lamp = new THREE.PointLight(P.mid, 14, 6, 1.8);
    lamp.position.z = 0.6;
    o.group.add(lamp);
    let n = 0;
    o.live = () => {
      n++;
      core.rotation.x = n * 0.4;
      star.rotation.z = n * 0.21;
      star.scale.setScalar(r * (2.1 + 0.4 * Math.sin(n * 0.9)));
    };
    this.group.add(o.group);
    return o;
  }
}
