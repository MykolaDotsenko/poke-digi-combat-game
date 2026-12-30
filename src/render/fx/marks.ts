import { gleams } from '../gleam';
import { Paints } from './paints';
import { DOWN, PALETTE, SOIL, hot } from './pool';
import * as THREE from 'three/webgpu';
import type { Element } from '../../sim/types';

/** Small signs any beast or arena may leave: rings, sparks, bolts, dust, scars on the floor. */
export class Marks extends Paints {
  shock(x: number, y: number, c: string, r: number, life: number, flat = false) {
    const m = this.temp(
      this.ring,
      hot(c, 1.3),
      x,
      y,
      flat ? 0 : 0.7,
      life,
      (o, k) => {
        const e = 1 - (1 - k) ** 3;
        o.scale.setScalar(0.2 + r * e);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.75 * (1 - k) ** 1.5;
      },
      'ring',
    );
    if (flat) m.rotation.x = -Math.PI / 2;
  }
  block(x: number, y: number) {
    this.shock(x, y, '#bfe9ff', 0.75, 0.2);
    this.temp(
      this.disc,
      hot('#bfe4ff', 1.5),
      x,
      y,
      0.75,
      0.14,
      (o, k) => {
        o.scale.setScalar(0.75 + k * 0.4);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 1 - k;
      },
      'flare',
    );
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.28;
      this.streak.add(hot('#d6f3ff', 1.1), {
        x,
        y,
        z: 0.8,
        vx: Math.cos(a) * 6,
        vy: Math.sin(a) * 6,
        drag: 0.9,
        life: 0.2,
        size: 0.035,
        long: 0.3,
      });
    }
  }
  /** Parry: a hard white burst and a ring that stands in the air. */
  parry(x: number, y: number) {
    this.temp(
      this.disc,
      hot('#ffffff', 2),
      x,
      y,
      0.8,
      0.34,
      (o, k) => {
        o.scale.setScalar(1.5 + k * 1.6);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 1.5;
      },
      'flare',
    );
    this.shock(x, y, '#e8fbff', 1.7, 0.4);
    this.shock(x, y, '#ffd98a', 1, 0.3);
    this.shock(x, 0.05, '#bfe9ff', 2.2, 0.4, true);
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.28,
        v = 5 + Math.random() * 9;
      this.streak.add(hot(i % 3 ? '#eafcff' : '#ffd98a', 1.7), {
        x,
        y,
        z: 0.85,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: 5,
        drag: 0.92,
        life: 0.3 + Math.random() * 0.3,
        size: 0.025 + Math.random() * 0.03,
        long: 0.6,
      });
    }
  }
  /** Guard shattered or combo broken: splinters of light fly out. */
  shatter(x: number, y: number, c: string) {
    gleams.burst(x, y, { c, power: 1.1, reach: 4.6 }, 0.42);
    this.shock(x, y, c, 2.6, 0.4);
    this.shock(x, 0.05, c, 3, 0.5, true);
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.28,
        v = 4 + Math.random() * 8;
      this.streak.add(hot(c, 1.5), {
        x: x + Math.cos(a) * 0.4,
        y: y + Math.sin(a) * 0.6,
        z: 0.7,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 2,
        g: 11,
        drag: 0.95,
        life: 0.4 + Math.random() * 0.4,
        size: 0.03 + Math.random() * 0.06,
        long: 0.3,
      });
    }
  }
  arc(x: number, y: number, dir: number, size: number, tilt: number, el: Element) {
    this.temp(
      this.slash,
      hot(PALETTE[el].mid, 1.05),
      x,
      y,
      0.5,
      0.15,
      (o, k) => {
        o.scale.set(size * dir * (0.82 + k * 0.3), size * (1 - k * 0.75), 1);
        o.rotation.z = tilt * dir + k * 0.5 * dir;
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 1 - k;
      },
      'slash',
    );
  }
  /** Lightning by halving: every split bends the path a little less, and some splits grow a twig. */
  bolt(a: THREE.Vector3, b: THREE.Vector3, w: number, c: string, life = 0.12, twigs = 2) {
    let path = [
      [a.x, a.y],
      [b.x, b.y],
    ];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    gleams.stroke(a, b, w, c, life);
    const pts: number[] = [],
      idx: number[] = [];
    for (let s = 0, k = 0.17; s < 5; s++, k *= 0.5)
      path = path.flatMap((p, i) => {
        const q = path[i + 1];
        if (!q) return [p];
        const o = (Math.random() - 0.5) * 2 * k * len,
          dx = q[0] - p[0],
          dy = q[1] - p[1],
          l = Math.hypot(dx, dy) || 1;
        return [p, [(p[0] + q[0]) / 2 - (dy / l) * o, (p[1] + q[1]) / 2 + (dx / l) * o]];
      });
    path.forEach(([x, y], i) => {
      const p = path[Math.max(0, i - 1)],
        q = path[Math.min(path.length - 1, i + 1)],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        nx = -(q[1] - p[1]) / l,
        ny = (q[0] - p[0]) / l,
        ww = w * (1 - (i / path.length) * 0.75);
      pts.push(x - nx * ww, y - ny * ww, a.z, x + nx * ww, y + ny * ww, a.z);
      if (i < path.length - 1) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setIndex(idx);
    const m = this.temp(g, hot(c, 2), 0, 0, 0.1, life, (o, k) => {
      o.visible = Math.floor(k * 6) % 3 !== 1;
    });
    m.userData.own = true;
    for (let i = 0; i < twigs; i++) {
      const [x, y] = path[4 + Math.floor(Math.random() * 20)],
        t = new THREE.Vector3(x, y, a.z);
      this.bolt(
        t,
        new THREE.Vector3(
          x + (b.x - a.x) * 0.22 + (Math.random() - 0.5) * len * 0.34,
          y + (b.y - a.y) * 0.22 + (Math.random() - 0.5) * len * 0.34,
          a.z,
        ),
        w * 0.5,
        c,
        life,
        0,
      );
    }
  }
  /** Sparks of a fallen echo, drawn to the one who beat it. */
  motes(x: number, to: number, el: Element) {
    const p = PALETTE[el];
    for (let i = 0; i < 5; i++) {
      const a = x + (Math.random() - 0.5) * 2.4,
        y = 0.1 + Math.random() * 1.1;
      this.streak.add(hot(i % 2 ? p.mid : p.core, 1.6), {
        x: a,
        y,
        z: (Math.random() - 0.5) * 0.9,
        vx: (to - a) * 0.85,
        vy: 1.6 + Math.random() * 1.6,
        g: 1.7,
        drag: 0.995,
        life: 0.9 + Math.random() * 0.5,
        size: 0.018 + Math.random() * 0.03,
        long: 0.1,
      });
    }
  }
  /** A small light that hangs in the air for one tick; `great` = with a wide glow around it. */
  orb(x: number, y: number, z: number, r: number, c: string, great = false) {
    const one = (kind: 'disc' | 'flare', k: string, b: number, size: number, o: number, dz: number) =>
      this.temp(
        this.disc,
        hot(k, b),
        x,
        y,
        z + dz,
        0.03,
        (m) => {
          m.scale.setScalar(Math.max(0.001, size));
          ((m as THREE.Mesh).material as THREE.Material).userData.o.value = o;
        },
        kind,
      );
    one('flare', c, 1.5, r * (great ? 3.4 : 2.4), 0.75, 0);
    one('disc', c, 1.5, r, 0.9, 0.02);
    one('disc', '#fffaf0', 1.6, r * 0.5, 1, 0.04);
  }
  /** A steady brazier flame, and embers on the wind. */
  brazier(x: number, y: number, z: number) {
    for (let i = 0; i < 2; i++)
      this.flame.add(hot(i ? '#ff5a1c' : '#ffb04a', 1), {
        x: x + (Math.random() - 0.5) * 0.3,
        y: y + 0.1,
        z: z + 0.12,
        vx: (Math.random() - 0.4) * 0.3,
        vy: 1.2 + Math.random() * 1.1,
        drag: 0.98,
        life: 0.4 + Math.random() * 0.3,
        size: 0.13 + Math.random() * 0.13,
        rot: (Math.random() - 0.5) * 0.25,
      });
  }
  ember(x: number) {
    this.streak.add(hot(Math.random() < 0.75 ? '#ff7a2a' : '#3fe8d0', 1.6), {
      x: x + (Math.random() - 0.5) * 15,
      y: Math.random() * 1.5,
      z: -4 + Math.random() * 5.5,
      vx: 0.5 + Math.random() * 1.2,
      vy: 0.5 + Math.random() * 1.1,
      drag: 0.999,
      life: 2 + Math.random() * 2,
      size: 0.016 + Math.random() * 0.02,
    });
  }
  /** A small discharge crawling over a lightning rod. */
  spark(x: number, y: number, z: number) {
    const p = PALETTE.storm,
      r = () => (Math.random() - 0.5) * 0.9;
    this.bolt(new THREE.Vector3(x, y + 0.3, z + 0.1), new THREE.Vector3(x + r(), y - 0.3 + r(), z + 0.3), 0.012, p.mid, 0.09, 2);
  }
  firefly(x: number) {
    if (Math.random() < 0.4)
      this.streak.add(hot(Math.random() < 0.7 ? '#ffd27a' : '#3fe8d0', 1.4), {
        x: x + (Math.random() - 0.5) * 15,
        y: 0.1 + Math.random() * 2,
        z: -5 + Math.random() * 5,
        vx: 0.5 + Math.random() * 0.9,
        vy: (Math.random() - 0.4) * 0.5,
        drag: 0.999,
        life: 2 + Math.random() * 2,
        size: 0.012 + Math.random() * 0.014,
      });
  }
  /** Somebody on the way up: slow, winding a little. */
  soul(x: number, tint: string, wide = 15) {
    this.streak.add(hot(tint, 1.35), {
      x: x + (Math.random() - 0.5) * wide,
      y: 0.05 + Math.random() * 1.6,
      z: -5.5 + Math.random() * 6.5,
      vx: (Math.random() - 0.5) * 0.35,
      vy: 0.45 + Math.random() * 0.9,
      drag: 0.999,
      life: 2.4 + Math.random() * 2.2,
      size: 0.014 + Math.random() * 0.02,
    });
  }
  /** A spark that is being drunk: from `far` metres away it flies into a mouth. */
  drawn(x: number, y: number, far: number) {
    const a = Math.random() * 6.28,
      r = far * (0.45 + Math.random() * 0.55),
      dx = Math.cos(a) * r,
      dy = Math.abs(Math.sin(a)) * r * 0.6,
      life = 0.5 + Math.random() * 0.3;
    this.streak.add(hot(Math.random() < 0.6 ? '#9af4ff' : '#ffd98a', 1.6), {
      x: x + dx,
      y: Math.max(0.1, y + dy - 0.4),
      z: (Math.random() - 0.3) * 1.6,
      vx: -dx / life,
      vy: -(dy - 0.4) / life,
      drag: 1,
      life,
      size: 0.03 + Math.random() * 0.03,
    });
  }
  /** Ice dust that catches the light, or sparks sinking upwards into the Core. */
  mote(x: number, rift: boolean) {
    if (Math.random() < 0.5)
      this.streak.add(
        hot(rift ? (Math.random() < 0.6 ? '#4dffe0' : '#b890ff') : Math.random() < 0.6 ? '#dff6ff' : '#ffd9c0', rift ? 1.6 : 1.3),
        {
          x: x + (Math.random() - 0.5) * 15,
          y: Math.random() * (rift ? 1.2 : 3),
          z: -5 + Math.random() * 6,
          vx: (Math.random() - 0.3) * 0.6,
          vy: rift ? 0.4 + Math.random() * 1.1 : (Math.random() - 0.6) * 0.3,
          drag: 0.999,
          life: 1.6 + Math.random() * 2,
          size: 0.011 + Math.random() * 0.014,
        },
      );
  }
  /** A flat streak of light burnt into the floor, fading slowly. */
  scar(x: number, z: number, long: number, wide: number, c: string, life: number, turn = 0) {
    const m = this.temp(
      this.disc,
      hot(c, 1.5),
      x,
      0.035,
      z,
      life,
      (o, k) => {
        o.scale.set(long * Math.min(1, 0.3 + k * 9), wide, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 1.4;
      },
      'disc',
    );
    m.rotation.set(-Math.PI / 2, 0, turn);
  }
  spray(x: number, y: number, n: number, c: string, v: number, up: number, life = 0.5) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.35 + Math.random() * 0.65);
      this.streak.add(hot(i % 3 ? c : '#ffffff', 1.5), {
        x: x + Math.cos(a) * 0.25,
        y: y + Math.abs(Math.sin(a)) * 0.2,
        z: 0.4 + Math.random() * 0.5,
        vx: Math.cos(a) * s,
        vy: Math.abs(Math.sin(a)) * s + up,
        g: 12,
        drag: 0.95,
        life: life * (0.6 + Math.random() * 0.7),
        size: 0.03 + Math.random() * 0.05,
        long: 0.45,
      });
    }
  }
  /** A spark that runs along the floor and stays low, so that it can be jumped over. */
  crawl(x: number, long: number, w: number, k: number) {
    const z = -1.1 + Math.random() * 2.1,
      s = Math.random() < 0.5 ? -1 : 1;
    x += long / 2;
    this.bolt(
      new THREE.Vector3(x - (s * long) / 2, 0.05 + Math.random() * 0.12, z),
      new THREE.Vector3(x + (s * long) / 2, 0.05 + Math.random() * 0.26 * k, z),
      w,
      Math.random() < 0.35 + k * 0.4 ? '#5dffea' : '#a878ff',
      0.13,
      1,
    );
  }
  /** Claws lose their hold on clear ice. */
  skid(x: number, v: number) {
    const d = Math.sign(v);
    for (let i = 0; i < 2; i++)
      this.streak.add(hot(i ? '#ffffff' : '#bfeaff', 1.1), {
        x: x + (Math.random() - 0.5) * 0.6,
        y: 0.05,
        z: 0.1 + Math.random() * 0.5,
        vx: d * (1.5 + Math.random() * 3),
        vy: 0.5 + Math.random() * 1.7,
        g: 9,
        life: 0.25 + Math.random() * 0.25,
        size: 0.018 + Math.random() * 0.022,
        long: 0.3,
      });
    if (Math.random() < 0.3)
      this.puff.add(new THREE.Color('#dbe9f5'), { x, y: 0.1, z: 0.4, vx: d * 0.8, vy: 0.4, drag: 0.92, life: 0.4, size: 0.12 });
  }
  /** `grow` seconds of swelling, then it opens wide and fades within `fade`. */
  beam(x: number, grow: number, fade: number, c: string) {
    const all = grow + fade,
      k0 = grow / all;
    this.temp(
      this.disc,
      hot(c, 1.25),
      x,
      4.4,
      -0.35,
      all,
      (o, k) => {
        const u = Math.min(1, k / k0),
          v = Math.max(0, (k - k0) / (1 - k0)),
          w = 0.12 + u ** 2 * 0.75 + (v ? (1 - (1 - v) ** 3) * 1.7 : 0);
        o.scale.set(w, 4.6, 1);
        gleams.hold('beam', x, 1.6, { c, power: Math.min(1, u * 1.4) * (1 - v), reach: 4 + 2 * v });
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = Math.min(1, u * 2.2) * (v ? (1 - v) ** 1.6 : 1);
      },
      'beam',
    );
  }
  /** Threads of light run from all around into the Core. */
  gather(at: THREE.Vector3, el: Element, k: number) {
    const p = PALETTE[el];
    gleams.hold('gather', at.x, at.y, { c: p.mid, power: 0.2 + 0.8 * k * k, reach: 2 + 2.4 * k });
    for (let i = 0; i < 2 + k * 3; i++) {
      const a = Math.random() * 6.28,
        r = 1.7 + Math.random() * 1.6,
        life = 0.34 + Math.random() * 0.16,
        dx = Math.cos(a) * r,
        dy = Math.sin(a) * r * 0.9;
      this.streak.add(hot(i % 3 ? p.mid : '#ffe2a0', 1.5), {
        x: at.x + dx,
        y: Math.max(0.08, at.y + dy),
        z: at.z + 0.2 + (Math.random() - 0.5) * 0.8,
        vx: -dx / life,
        vy: (at.y - Math.max(0.08, at.y + dy)) / life,
        life,
        size: 0.018 + Math.random() * 0.022,
        long: 0.16,
      });
    }
  }
  /** The new body breaks out: the old plating flies off in splinters. */
  unfold(x: number, y: number, el: Element) {
    const p = PALETTE[el];
    gleams.burst(x, y, { c: '#ffe2a0', power: 1.6, reach: 8 }, 0.8);
    this.shock(x, y, '#ffe2a0', 4.6, 0.5);
    this.shock(x, y, p.mid, 3, 0.34);
    this.shock(x, 0.05, p.mid, 5.6, 0.7, true);
    this.temp(
      this.disc,
      hot('#ffe2a0', 1.8),
      x,
      y,
      -0.5,
      0.5,
      (o, k) => {
        o.scale.setScalar(2.6 + k * 2.4);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.9 * (1 - k) ** 1.6;
      },
      'flare',
    );
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.28,
        v = 3.5 + Math.random() * 7;
      this.rock.add(new THREE.Color(i % 3 ? '#2c2f44' : SOIL[el]), {
        x: x + Math.cos(a) * 0.35,
        y: y + Math.sin(a) * 0.7,
        z: (Math.random() - 0.3) * 0.8,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 2.5,
        vz: Math.random() * 2,
        g: 12,
        drag: 0.985,
        life: 0.8 + Math.random() * 0.5,
        size: 0.035 + Math.random() * 0.075,
        spin: (Math.random() - 0.5) * 18,
        bounce: true,
      });
    }
    this.spray(x, y, 44, p.mid, 11, 2, 0.6);
    for (let i = 0; i < 16; i++) this.plume(x, y, el, 2.4);
  }
  /** Feathers of light, or embers of the forge, sink around it. */
  plume(x: number, y: number, el: Element, v = 0.7) {
    const light = el !== 'ember',
      a = Math.random() * 6.28,
      [often, seldom] = DOWN[el];
    this.quill.add(hot(Math.random() < 0.6 ? often : seldom, 1.1), {
      x: x + Math.cos(a) * (0.4 + Math.random() * 1.5),
      y: y + 0.3 + Math.random() * 1.2,
      z: (Math.random() - 0.5) * 1.4,
      vx: Math.cos(a) * v * (0.5 + Math.random()),
      vy: Math.sin(a) * v * 0.8 + 0.3,
      vz: 0,
      g: light ? 0.9 : 1.5,
      drag: 0.965,
      life: 1.1 + Math.random() * 0.9,
      size: light ? 0.1 + Math.random() * 0.07 : 0.06 + Math.random() * 0.06,
      rot: Math.random() * 6.28,
      spin: (Math.random() - 0.5) * 3,
    });
  }
  /** Fire out of the ground. */
  pillar(x: number, n: number, power: number) {
    const p = PALETTE.ember;
    if (n > 5) gleams.burst(x, 0.6, { c: p.mid, power: 0.6 + power * 0.6, reach: 3 + power * 3 }, 0.45);
    for (let i = 0; i < n; i++) {
      const s = (Math.random() - 0.5) * 1.5 * power,
        k = i / n;
      this.flame.add(hot(k < 0.3 ? '#ffd27a' : k < 0.65 ? '#ff7a1c' : p.deep, 0.85), {
        x: x + s,
        y: 0.1 + Math.random() * 0.7,
        z: (Math.random() - 0.5) * 0.8,
        vx: s * 1.1,
        vy: (5 + Math.random() * 11) * power,
        drag: 0.965,
        life: 0.4 + Math.random() * 0.5,
        size: (0.2 + Math.random() * 0.4) * (0.6 + power * 0.5),
        rot: (Math.random() - 0.5) * 0.5,
      });
    }
  }
}
