import { Ice } from './ice';
import { Orb, PALETTE, Pool, clock, glowMat, hot, type N } from './pool';
import * as THREE from 'three/webgpu';
import { float, length, mix, mx_noise_float, sin, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import type { Shot } from '../../sim/types';
import { ECHO } from '../../sim/constants';
import { MM } from '../units';

const P = PALETTE.hum;
/** A bubble: a bright skin, one glint, nearly nothing inside. */
const bubbleMat = () => {
  const m = glowMat(),
    u: N = uv().sub(0.5).mul(2),
    d: N = length(u);
  m.opacityNode = smoothstep(0.62, 0.92, d)
    .mul(smoothstep(1, 0.94, d))
    .mul(0.9)
    .add(smoothstep(0.24, 0.04, length(u.sub(float(0.38)))).mul(1.2))
    .add(smoothstep(1, 0, d).mul(0.07));
  return m;
};

/** Everything that hums: rings that follow each other, bubbles, a floor that behaves like water, a lake that hangs upside down. */
export class Hum extends Ice {
  protected bubble = this.beads();
  private beads() {
    const p = new Pool(new THREE.PlaneGeometry(2, 2), 170, bubbleMat());
    this.group.add(p.mesh);
    return p;
  }
  /** Rings one after another from the same place, each a little weaker: a tone, not a flash. */
  toll(x: number, y: number, r: number, n = 3, flat = false, gap = 0.08) {
    // The wider it runs, the fainter it is: the fighters must stay readable behind it.
    const strong = 0.85 * Math.min(1, 1.1 / r) ** (flat ? 0.4 : 1.1);
    for (let i = 0; i < n; i++) {
      const life = 0.42 + i * gap,
        late = (i * gap) / life,
        m = this.temp(
          this.ring,
          hot(i % 2 ? P.core : P.mid, 1.25),
          x,
          flat ? Math.max(0.05, y) : y,
          flat ? 0 : 0.66,
          life,
          (o, k) => {
            const u = Math.max(0, (k - late) / (1 - late));
            o.scale.setScalar(0.12 + r * (1 - (1 - u) ** 2.4));
            ((o as THREE.Mesh).material as THREE.Material).userData.o.value = k < late ? 0 : strong * (1 - u) ** 1.4 * (1 - i * 0.2);
          },
          'ring',
        );
      if (flat) m.rotation.x = -Math.PI / 2;
    }
  }
  bubbles(x: number, y: number, n: number, wide = 0.6, up = 1.4) {
    for (let i = 0; i < n; i++)
      this.bubble.add(hot(i % 3 ? P.mid : i % 2 ? '#bfe6ff' : P.core, 1.15), {
        x: x + (Math.random() - 0.5) * wide * 2,
        y: Math.max(0.05, y + (Math.random() - 0.5) * wide),
        z: (Math.random() - 0.35) * 1.1,
        vx: (Math.random() - 0.5) * 1.4,
        vy: up * (0.4 + Math.random()),
        g: -0.6,
        drag: 0.97,
        life: 0.6 + Math.random() * 0.8,
        size: 0.03 + Math.random() ** 2 * 0.1,
      });
  }
  /** Drops that jump out of the floor and fall back into it. */
  drops(x: number, n: number, v: number, wide = 0.4) {
    for (let i = 0; i < n; i++) {
      const a = (Math.random() - 0.5) * 1.5;
      this.streak.add(hot(i % 3 ? P.mid : i % 2 ? '#d5efff' : P.core, 1.3), {
        x: x + (Math.random() - 0.5) * wide * 2,
        y: 0.08,
        z: (Math.random() - 0.3) * 0.9,
        vx: Math.sin(a) * v * 0.7,
        vy: Math.cos(a) * v * (0.45 + Math.random() * 0.75),
        g: 15,
        drag: 0.99,
        life: 0.5 + Math.random() * 0.4,
        size: 0.02 + Math.random() * 0.035,
        long: 0.16,
      });
    }
  }
  /** She goes in or comes out: the stone opens like water and closes again. */
  splash(x: number, k = 1) {
    this.toll(x, 0.05, 1.5 + k * 1.3, 3, true);
    this.drops(x, Math.round(14 + k * 26), 4.5 + k * 3.5, 0.3 + k * 0.2);
    this.bubbles(x, 0.3, Math.round(4 + k * 8), 0.5, 1.8);
    this.temp(
      this.disc,
      hot(P.mid, 1.1),
      x,
      0.04,
      0.1,
      0.45,
      (o, u) => {
        o.scale.set(0.5 + k * 0.6 + u * 0.8, 0.3 + k * 0.25 + u * 0.3, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.8 * (1 - u) ** 1.5;
      },
      'disc',
    ).rotation.x = -Math.PI / 2;
  }
  /** Under the floor: a glow that swims, and a wake behind it. */
  swim(x: number, dir: number) {
    this.temp(
      this.disc,
      hot(P.mid, 1.3),
      x,
      0.045,
      0.15,
      0.12,
      (o, u) => {
        o.scale.set(0.75, 0.36, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.75 * (1 - u);
      },
      'disc',
    ).rotation.x = -Math.PI / 2;
    if (Math.random() < 0.5) this.toll(x, 0.05, 0.7, 1, true);
    if (Math.random() < 0.7) this.bubbles(x - dir * 0.3, 0.08, 1, 0.25, 0.9);
    this.drops(x + dir * 0.2, 1, 2.4, 0.2);
  }
  /** One knock on the floor. */
  knock(x: number, k = 1) {
    this.toll(x, 0.05, 1.3 + k * 1.5, 3, true, 0.09);
    this.dust(x, Math.round(5 + k * 7), 0.8 + k * 0.5);
    this.debris(x, Math.round(2 + k * 5));
    for (let i = 0; i < 4; i++) this.scar(x, 0.08, 0.5 + k * 0.5, 0.045, i % 2 ? P.mid : P.core, 0.7, i * 0.8 + Math.random() * 0.3);
  }
  /** A struck bell as large as the arena. */
  bell(x: number, y: number, k = 1) {
    this.toll(x, y, 2.2 * k + 1, 4, false, 0.07);
    this.toll(x, 0.05, 3.4 * k + 1, 4, true, 0.09);
    this.bubbles(x, y, Math.round(8 * k), 1.2, 1.2);
  }
  /** What waits in the floor or in the air: a sleeping knock, a blow on its way back, a knock that runs. */
  protected toneShot(s: Shot): Orb {
    const o = new Orb(),
      r = s.r * MM,
      ringAt = (size: number, c: string, k: number) => {
        const mat = this.take('ring');
        mat.color.copy(hot(c, k));
        const m = new THREE.Mesh(this.ring, mat);
        m.scale.setScalar(size);
        m.renderOrder = 5;
        o.group.add(m);
        return { m, o: mat.userData.o as { value: number } };
      };
    this.group.add(o.group);
    if (s.move === 'echo') {
      // The ring closes on the opponent: when it is shut, the second blow lands.
      const a = ringAt(1, P.mid, 1.7),
        b = ringAt(1, P.core, 1.3);
      a.m.position.z = b.m.position.z = 0.7;
      o.live = () => {
        const u = 1 - Math.min(1, s.wait / ECHO);
        a.m.scale.setScalar(1.75 - u * 1.4);
        b.m.scale.setScalar(2.3 - u * 1.9);
        a.o.value = 0.25 + u * 0.75;
        b.o.value = 0.1 + u * 0.5;
      };
      return o;
    }
    if (!s.vx) {
      const list = [0, 1, 2].map((i) => {
        const q = ringAt(0.3 + i * 0.3, i === 1 ? P.core : P.mid, 1.5);
        q.m.rotation.x = -Math.PI / 2;
        q.m.position.y = 0.05 - s.y * MM;
        return q;
      });
      o.live = () => {
        const awake = 1 - Math.min(1, s.wait / 18),
          t = clock.value as number;
        list.forEach((q, i) => {
          q.o.value =
            (0.45 + 0.4 * Math.sin(t * 5 - i * 1.3)) * (0.35 + awake * 0.65) * (s.life < 60 && Math.floor(s.life / 6) % 2 ? 0.3 : 1);
          q.m.scale.setScalar((0.3 + i * 0.32) * (0.4 + 0.6 * awake) + 0.03 * Math.sin(t * 5 - i));
        });
      };
      return o;
    }
    // Upright rings, one behind another, rolling low over the floor.
    const d = Math.sign(s.vx),
      list = [0, 1, 2, 3].map((i) => {
        const q = ringAt(1, i % 2 ? P.core : P.mid, 1.8 - i * 0.25);
        q.m.position.x = -d * i * 0.2;
        q.m.rotation.y = d * 0.95;
        return q;
      });
    o.live = () => {
      const t = clock.value as number;
      list.forEach((q, i) => {
        const beat = 0.5 + 0.5 * Math.sin(t * 26 - i * 1.5);
        q.m.scale.set(r * (0.9 + beat * 0.35), r * (1.15 + beat * 0.45 - i * 0.12), 1);
        q.o.value = (0.95 - i * 0.18) * (0.65 + beat * 0.35);
      });
      if (Math.abs(s.x) % 5 < 3) this.toll((s.x - d * 80) * MM, 0.05, 0.8, 1, true);
    };
    const lamp = new THREE.PointLight(P.mid, 5, 4.5, 1.7);
    lamp.position.set(0, 0.1, 0.6);
    o.group.add(lamp);
    return o;
  }

  // ---- the lake that hangs upside down ----
  private lakeOn: N = uniform(0);
  private lake = this.water();
  private lakeT = -1;
  private lakeAll = 1;
  private water() {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
      u: N = uv().sub(0.5).mul(2),
      d: N = length(u),
      wave: N = mx_noise_float(vec3(u.x.mul(7), u.y.mul(7), clock.mul(0.7))),
      rings: N = sin(d.mul(38).sub(clock.mul(9)).add(wave.mul(1.6)))
        .mul(0.5)
        .add(0.5),
      net: N = smoothstep(0.16, 0, mx_noise_float(vec3(u.x.mul(13), u.y.mul(13), clock.mul(1.1))).abs()),
      open: N = this.lakeOn,
      edge: N = smoothstep(open, open.mul(0.8), d.add(wave.mul(0.05))),
      lip: N = smoothstep(open.mul(0.78), open.mul(0.95), d).mul(edge);
    m.colorNode = mix(vec3(0.05, 0.09, 0.2), vec3(0.36, 0.24, 0.44), rings.pow(3).mul(0.7))
      .add(vec3(0.9, 0.62, 0.86).mul(net).mul(0.34))
      .add(vec3(1.5, 0.95, 1.25).mul(lip).mul(0.8));
    m.opacityNode = edge.mul(0.93).mul(open.greaterThan(0.01).select(float(1), float(0)));
    const o = new THREE.Mesh(new THREE.PlaneGeometry(11, 5.2), m);
    o.rotation.x = Math.PI / 2 - 0.16;
    o.renderOrder = 3;
    o.scale.setScalar(0.0005);
    o.frustumCulled = false;
    this.group.add(o);
    return o;
  }
  /** Opens above the ring for so many seconds. */
  above(x: number, y: number, sec: number) {
    this.lakeT = 0;
    this.lakeAll = sec;
    this.lake.position.set(x, y, -0.6);
    this.lake.scale.setScalar(1);
  }
  protected ripen(dt: number) {
    this.bubble.update(dt);
    if (this.lakeT < 0) return;
    this.lakeT += dt;
    const k = Math.min(1, this.lakeT / 0.55),
      out = Math.max(0, Math.min(1, (this.lakeAll - this.lakeT) / 0.4));
    this.lakeOn.value = (1 - (1 - k) ** 3) * out;
    if (this.lakeT > this.lakeAll) {
      this.lakeT = -1;
      this.lake.scale.setScalar(0.0005);
    }
  }
}
