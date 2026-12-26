import * as THREE from 'three/webgpu';
import type { Shot } from '../../sim/types';
import { houndMat } from '../herd';
import { MM } from '../units';
import { Orb, PALETTE, hot } from './pool';
import { Sleep } from './sleep';

const P = PALETTE.pack;
const rnd = (k: number) => (Math.random() - 0.5) * k;
const opacity = (o: THREE.Object3D) => ((o as THREE.Mesh).material as THREE.Material).userData.o as { value: number };
type Dials = Record<'seed' | 'gone' | 'hold', { value: number }>;
/** One of the pack for this tick. `gone` 0..1 = how much of it is not here; `hold` keeps it in one moment of the leap; `pitch` in degrees, nose up. */
export interface Hound {
  x: number;
  y?: number;
  z: number;
  facing: number;
  size?: number;
  gone?: number;
  hold?: number;
  pitch?: number;
}

/** The pack: wolves cut out of the night sky, the ring a howl leaves in the air, and what four claws leave on whoever was slow. */
export class Pack extends Sleep {
  private hounds = new Map<string, { m: THREE.Mesh; left: number }>();
  private coats: THREE.Material[] = [];
  private coat(n: number) {
    return (this.coats[n] ??= houndMat(n * 1.9));
  }
  hound(key: string, h: Hound) {
    // Both corners may be wolves, but there is one shape for all of them.
    const g = this.herds.find((q) => q?.userData.night);
    if (!g) return;
    let s = this.hounds.get(key);
    if (!s) {
      s = { m: new THREE.Mesh(g, this.coat(16 + this.hounds.size)), left: 0 };
      s.m.castShadow = true;
      s.m.frustumCulled = false;
      this.hounds.set(key, s);
      this.group.add(s.m);
    }
    this.pose(s.m, g, h);
    s.left = 2;
  }
  private pose(m: THREE.Mesh, g: THREE.BufferGeometry, { x, y = 0, z, facing, size = 1, gone = 0, hold = -1, pitch = 0 }: Hound) {
    const u = (m.material as THREE.Material).userData as Dials;
    m.geometry = g;
    m.position.set(x, y, z);
    m.rotation.set(0, facing > 0 ? 0 : Math.PI, (pitch * Math.PI) / 180, 'YZX');
    m.scale.setScalar(size);
    m.visible = gone < 0.99;
    m.castShadow = gone < 0.4;
    u.gone.value = gone;
    u.hold.value = hold;
  }
  protected disperse(dt: number) {
    for (const s of this.hounds.values()) if (s.left > 0 && (s.left -= dt * 60) <= 0) s.m.visible = false;
  }
  /** Night dust: what they are made of, and what is left when they have gone. */
  dusk(x: number, y: number, n: number, v: number, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.2 + Math.random() * 0.8);
      this.streak.add(hot(i % 3 ? P.mid : P.core, 1.3), {
        x: x + rnd(0.7),
        y: y + rnd(0.6),
        z: 0.2 + rnd(0.9),
        vx: Math.cos(a) * s * 0.7 + dir * v * 0.5,
        vy: Math.sin(a) * s * 0.6 + 0.4,
        drag: 0.93,
        life: 0.35 + Math.random() * 0.5,
        size: 0.012 + Math.random() * 0.022,
      });
    }
  }
  /** Three cuts side by side, a breath apart. */
  claws(x: number, y: number, dir: number, size: number, tilt = 0.5) {
    for (let i = 0; i < 3; i++) {
      const k = i - 1;
      const o = this.temp(
        this.disc,
        hot(i === 1 ? P.core : P.mid, 1.7),
        x + k * 0.13 * size * dir,
        y - k * 0.12 * size,
        0.85,
        0.2 + i * 0.03,
        (m, u) => {
          const open = Math.min(1, u * 3.2 + 0.25);
          m.scale.set(size * 1.15 * open, size * 0.075 * (1 - u) ** 0.8, 1);
          opacity(m).value = 0.95 * (1 - u) ** 1.2;
        },
        'disc',
      );
      o.rotation.z = -dir * (tilt + k * 0.09);
    }
  }
  /** Two sabres: two thin cuts that run together at the end. */
  sabres(x: number, y: number, dir: number, size: number, tilt = 0.5) {
    const q = PALETTE.resin;
    for (const k of [-0.5, 0.5]) {
      const o = this.temp(
        this.disc,
        hot(k > 0 ? q.core : q.mid, 1.8),
        x + k * 0.2 * size * dir,
        y - k * 0.16 * size,
        0.86,
        0.22,
        (m, u) => {
          const open = Math.min(1, u * 3.6 + 0.2);
          m.scale.set(size * 1.25 * open, size * 0.062 * (1 - u) ** 0.7, 1);
          opacity(m).value = 0.95 * (1 - u) ** 1.1;
        },
        'disc',
      );
      o.rotation.z = -dir * (tilt + k * 0.22);
    }
  }
  /** A voice that can be seen: rings that open upwards out of a mouth, thin, one after another. */
  howl(x: number, y: number, dir: number, n: number, big = 1) {
    for (let i = 0; i < n; i++) {
      const o = this.temp(
        this.ring,
        hot(i % 2 ? P.mid : P.core, 1.25),
        x,
        y,
        -0.2,
        0.62 + i * 0.12,
        (m, u) => {
          const e = Math.max(0, u - i * 0.11) / (1 - i * 0.11);
          m.position.set(x + dir * e * 0.9 * big, y + e * 1.9 * big, -0.2);
          m.scale.set((0.12 + e * 1.35) * big, (0.05 + e * 0.5) * big, 1);
          opacity(m).value = e > 0 ? 0.6 * (1 - e) ** 1.3 : 0;
        },
        'ring',
      );
      o.rotation.z = -dir * 0.45;
    }
  }
  /** He gathers himself: night thickens round his feet, and the stars in it climb. */
  moonlit(x: number, y: number, h: number, strong: boolean) {
    if (Math.random() < (strong ? 0.5 : 0.16))
      this.puff.add(new THREE.Color('#232c58'), {
        x: x + rnd(1.2),
        y: y + 0.15,
        z: -0.5,
        vx: rnd(0.8),
        vy: 0.7 + Math.random() * 0.6,
        drag: 0.97,
        life: 0.6 + Math.random() * 0.5,
        size: 0.2 + Math.random() * 0.2,
      });
    for (let i = 0; i < (strong ? 3 : 1); i++)
      this.streak.add(hot(Math.random() < 0.35 ? P.core : P.mid, 1.4), {
        x: x + rnd(1.3),
        y: y + Math.random() * h * 0.8,
        z: rnd(1.4),
        vx: rnd(0.5),
        vy: 0.9 + Math.random() * 1.8,
        drag: 0.985,
        life: 0.5 + Math.random() * 0.5,
        size: 0.01 + Math.random() * 0.02,
        long: 0.1,
      });
  }
  /** He sees red: a flash of the eyes, and the hackles stand. */
  fury(x: number, y: number, dir: number) {
    for (const k of [0, 1])
      this.temp(
        this.disc,
        hot(k ? '#ffe9b0' : '#ff8a1e', 1.8),
        x + dir * 0.28,
        y,
        0.9,
        0.4,
        (o, u) => {
          o.scale.set((k ? 0.5 : 1.3) * (1 + u), (k ? 0.05 : 0.12) * (1 - u), 1);
          opacity(o).value = 0.95 * (1 - u) ** 1.4;
        },
        'disc',
      );
    this.shock(x, y - 0.5, '#ff9a3c', 1.8, 0.32);
    this.spray(x, y - 0.4, 14, '#ffb45a', 5, 2, 0.4);
  }
  /** While he is like this: two coals that leave a line behind them. */
  coals(x: number, y: number, dir: number, k: number) {
    this.streak.add(hot('#ff9a2e', 1.5), {
      x: x + rnd(0.05),
      y: y + rnd(0.03),
      z: 0.35,
      vx: -dir * (0.4 + Math.random() * 0.8),
      vy: 0.5 + Math.random() * 0.5,
      drag: 0.95,
      life: 0.22 + 0.25 * k,
      size: 0.016 + 0.014 * k,
      long: 0.3,
    });
  }
  /** Moonlight along the floor or down through the air: they need something to run on. */
  path(x: number, y: number, x2: number, y2: number, wide: number, life: number) {
    const dx = x2 - x,
      dy = y2 - y,
      long = Math.hypot(dx, dy);
    const o = this.temp(
      this.disc,
      hot(P.mid, 0.9),
      x + dx / 2,
      y + dy / 2,
      -0.9,
      life,
      (m, u) => {
        m.scale.set(long * 0.62, wide * (1 - u * 0.5), 1);
        opacity(m).value = 0.34 * Math.min(1, u * 6) * (1 - u) ** 0.8;
      },
      'disc',
    );
    o.rotation.z = Math.atan2(dy, dx);
  }
  private runners = 0;
  /** A shot of his is always somebody. */
  protected houndShot(s: Shot): Orb {
    const o = new Orb(),
      n = this.runners++,
      g = this.herds[s.owner] ?? this.herds.find((q) => q?.userData.night),
      way = Math.sign(s.vx) || 1,
      nip = s.move === 'nip',
      sky = !!s.vy,
      lane = s.move === 'hound' ? [0.55, -0.6, 0.15, -1, 0.9][n % 5] : 0.2;
    let t = 0,
      from = 0;
    if (!g) return o;
    const mat = this.coat(n % 16),
      m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    o.group.add(m);
    o.live = () => {
      t++;
      const x = s.x * MM,
        y = s.y * MM;
      if (nip) {
        // out of the dark behind the opponent, through him, and away; the jaws are there when the count is over
        if (t === 1) from = n % 2 ? 1 : -1;
        const u = Math.min(1.4, 1 - (s.wait - 1) / 13),
          k = u - 0.94;
        this.pose(m, g, {
          x: -from * k * -2.3,
          y: Math.max(0, y - 0.95 + 0.55 - 1.5 * k * k) - y,
          z: 0.45,
          facing: from,
          size: 0.92,
          gone: Math.max(0, 1 - u * 2.6, (u - 1.02) * 3),
          hold: u < 0.9 ? 1 : 0.55,
          pitch: -from * k * from * 34,
        });
        if (t % 2 === 0) this.dusk(x - from * k * -2.3, y, 1, 1);
        return;
      }
      this.pose(m, g, {
        x: 0,
        y: sky ? -0.7 : -y,
        z: lane,
        facing: way,
        size: s.move === 'shot' ? 0.9 : sky ? 0.72 : 1,
        gone: Math.max(0, 1 - t / 5, s.spent ? 0.4 : 0, (6 - s.life) / 6),
        hold: sky ? 0.85 : -1,
        pitch: 0,
      });
      if (t % 2 === 0) this.dusk(x - way * 0.8, sky ? y : 0.5, 1, 1.4, -way);
      if (!sky && t % 4 === 0) this.dust(x - way * 0.3, 1, 0.7);
    };
    this.group.add(o.group);
    return o;
  }
}
