import * as THREE from 'three/webgpu';
import type { Shot } from '../../sim/types';
import { MM } from '../units';
import { Orb, PALETTE, hot } from './pool';
import { Thread } from './thread';

const P = PALETTE.forge,
  /** a piece of iron as it cools */ GLOW = ['#fff6d8', '#ffd27a', '#ff8a3c', '#e8481c'];
const rnd = (k: number) => (Math.random() - 0.5) * k;
const opacity = (o: THREE.Object3D) => ((o as THREE.Mesh).material as THREE.Material).userData.o as { value: number };

/** What flies off an anvil, and what is made on it. */
export class Forge extends Thread {
  /** Sparks from under a hammer: a low, wide fan, and every one of them falls again. */
  sparks(x: number, y: number, n: number, v: number, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = dir ? (dir > 0 ? 0 : Math.PI) + rnd(1.9) : Math.random() * Math.PI,
        s = v * (0.35 + Math.random() * 0.9);
      this.streak.add(hot(GLOW[i % 4], 1.7), {
        x: x + rnd(0.2),
        y: y + rnd(0.15),
        z: 0.4 + rnd(0.7),
        vx: Math.cos(a) * s,
        vy: Math.abs(Math.sin(a)) * s * 0.8 + 1.2,
        g: 11,
        drag: 0.97,
        life: 0.35 + Math.random() * 0.5,
        size: 0.018 + Math.random() * 0.026,
        long: 0.22,
      });
    }
  }
  /** Scale and small coals that go up with the warm air and are in no hurry. */
  embers(x: number, y: number, n: number, wide = 0.8) {
    for (let i = 0; i < n; i++)
      this.streak.add(hot(GLOW[1 + (i % 3)], 1.4), {
        x: x + rnd(wide * 2),
        y: y + rnd(0.5),
        z: rnd(1.2),
        vx: rnd(0.8),
        vy: 0.8 + Math.random() * 1.6,
        drag: 0.985,
        life: 0.7 + Math.random() * 0.8,
        size: 0.014 + Math.random() * 0.02,
      });
  }
  /** Hammer on anvil: a flat flash, a ring on the floor, and the fan. */
  clang(x: number, y: number, big = 1) {
    this.temp(
      this.disc,
      hot(P.core, 1.7),
      x,
      y,
      0.8,
      0.16,
      (o, u) => {
        o.scale.set((1.1 + u) * big, (0.5 - 0.3 * u) * big, 1);
        opacity(o).value = 0.95 * (1 - u) ** 1.5;
      },
      'disc',
    );
    this.shock(x, 0.05, P.mid, 1.8 * big, 0.32, true);
    this.sparks(x, y, Math.round(22 * big), 6 + 2 * big);
  }
  /** One line of light, drawn from its middle to both ends; it thins and goes out. */
  ray(x: number, y: number, a: number, long: number, life: number, thick = 0.12, z = -0.35) {
    for (const [c, k, w] of [
      [P.mid, 1.5, 1],
      [P.core, 1.7, 0.4],
    ] as const) {
      const m = this.temp(
        this.disc,
        hot(c, k),
        x,
        y,
        z + (1 - w) * 0.02,
        life,
        (o, u) => {
          const grow = 1 - (1 - Math.min(1, u * 5)) ** 3;
          o.scale.set(long * grow, thick * w * (1.5 - 0.7 * u), 1);
          opacity(o).value = 0.95 * Math.min(1, (1 - u) * 2.4);
        },
        'disc',
      );
      m.rotation.z = a;
    }
  }
  /** A straight line of light from one place to another, along the ring. */
  beamlet(x0: number, x1: number, y: number, c: string, life: number, thick: number) {
    this.temp(
      this.disc,
      hot(c, 1.8),
      (x0 + x1) / 2,
      y,
      0.1,
      life,
      (o, u) => {
        o.scale.set(Math.abs(x1 - x0) / 2, thick * (1 - 0.6 * u), 1);
        opacity(o).value = 1 - u * u;
      },
      'disc',
    );
  }
  /** His sign, a spark with eight rays, long and short in turn. */
  spark8(x: number, y: number, r: number, life = 0.4, z = 0.6, turn = 0) {
    for (let i = 0; i < 4; i++) this.ray(x, y, turn + (i * Math.PI) / 4, r * (i % 2 ? 1.3 : 2), life, 0.09 * r + 0.02, z);
  }
  /** The heat that a hammer still holds, `n` = 1..3 layers: it glows, it drips, and at the third one the air around it burns. */
  heated(at: { x: number; y: number; z: number }, n: number) {
    this.temp(
      this.disc,
      hot(n > 2 ? '#ffb45a' : P.mid, 0.8 + n * 0.1),
      at.x,
      at.y,
      at.z - 0.16,
      0.07,
      (o, u) => {
        o.scale.setScalar(0.34 + n * 0.09);
        opacity(o).value = (0.06 + 0.045 * n) * (1 - u * 0.4);
      },
      'disc',
    );
    if (Math.random() < 0.16 * n)
      this.streak.add(hot(GLOW[4 - n], 1.5), {
        x: at.x + rnd(0.2),
        y: at.y,
        z: at.z + 0.1,
        vx: rnd(1.2),
        vy: 0.4 + Math.random(),
        g: 7,
        life: 0.4 + Math.random() * 0.3,
        size: 0.018 + Math.random() * 0.014,
      });
    if (n > 2 && Math.random() < 0.55)
      this.flame.add(hot(Math.random() < 0.6 ? '#ff8a3c' : '#ffd27a', 1.1), {
        x: at.x + rnd(0.24),
        y: at.y + 0.05,
        z: at.z - 0.05,
        vx: rnd(0.5),
        vy: 1.4 + Math.random() * 1.2,
        drag: 0.96,
        life: 0.22 + Math.random() * 0.16,
        size: 0.07 + Math.random() * 0.08,
        rot: rnd(0.5),
      });
  }
  /** All of it at once, into whoever has been struck. */
  vented(x: number, y: number, n: number, dir: number) {
    this.spark8(x, y, 0.6 + 0.42 * n, 0.24 + 0.07 * n);
    this.sparks(x, y, 10 + 14 * n, 6 + 2 * n, dir);
    this.shock(x, y, P.core, 1 + 0.6 * n, 0.26);
    if (n > 2) {
      this.shock(x, 0.05, P.mid, 3.4, 0.45, true);
      this.pillar(x, 12, 0.7);
    }
  }
  /** Fire that has the shape of a bird goes past here. */
  plumes(x: number, y: number, d: number, n = 2) {
    for (let i = 0; i < n; i++)
      this.flame.add(hot(GLOW[(Math.random() * 4) | 0], 1.05), {
        x: x - d * Math.random() * 0.7,
        y: y + rnd(0.7),
        z: rnd(1.6),
        vx: -d * (1 + Math.random() * 2),
        vy: 0.6 + Math.random() * 1.2,
        drag: 0.95,
        life: 0.28 + Math.random() * 0.3,
        size: 0.14 + Math.random() * 0.24,
        rot: d * -0.9 + rnd(0.5),
      });
    if (Math.random() < 0.6) this.sparks(x, y, 1, 3);
  }
  private shoe?: THREE.BufferGeometry;
  private iron?: THREE.Material;
  /** A shoe straight out of the fire, turning end over end. */
  protected shoeShot(s: Shot): Orb {
    if (s.move === 'blaze') return this.coalSpot(s);
    const o = new Orb(),
      r = s.r * MM,
      side = Math.sign(s.vx);
    this.shoe ??= new THREE.TorusGeometry(0.72, 0.2, 9, 30, Math.PI * 1.5).rotateZ(Math.PI * 0.75);
    this.iron ??= new THREE.MeshBasicNodeMaterial({ color: hot('#ffc46a', 1.5) });
    const shoe = new THREE.Mesh(this.shoe, this.iron);
    shoe.scale.setScalar(r * 1.25);
    o.group.add(shoe);
    for (const [c, k, w, z, x] of [
      [P.mid, 1.2, 3.6, -0.1, -side * r * 0.7],
      [P.mid, 1.5, 2.2, 0.1, 0],
    ]) {
      const q = this.take('disc');
      q.color.copy(hot(c as string, k as number));
      q.userData.o.value = 0.6;
      const m = new THREE.Mesh(this.disc, q);
      m.scale.set(r * (w as number), r * (w as number) * 0.75, 1);
      m.position.set(x as number, 0, z as number);
      m.renderOrder = 5;
      o.group.add(m);
    }
    const lamp = new THREE.PointLight(P.mid, 14, 6, 1.8);
    lamp.position.z = 0.6;
    o.group.add(lamp);
    let n = 0;
    o.live = () => {
      n++;
      shoe.rotation.set(0.35, 0.5 * Math.sin(n * 0.2), -side * n * 0.34);
      if (n % 2) this.sparks(o.group.position.x - side * r, o.group.position.y, 1, 2);
    };
    this.group.add(o.group);
    return o;
  }
  /** What has dropped from the wings lies on the floor and thinks about going out. */
  private coalSpot(s: Shot): Orb {
    const o = new Orb(),
      x = s.x * MM,
      mat = this.take('disc');
    mat.color.copy(hot(P.mid, 1.1));
    const glow = new THREE.Mesh(this.disc, mat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.04 - s.y * MM;
    glow.scale.set(0.5, 0.5, 1);
    glow.renderOrder = 4;
    o.group.add(glow);
    o.live = () => {
      const k = Math.max(0, Math.min(1, (13 - s.wait) / 10, s.life / 30));
      (mat.userData.o as { value: number }).value = 0.5 * k;
      if (Math.random() < 0.26 * k)
        this.flame.add(hot(GLOW[1 + ((Math.random() * 3) | 0)], 1.05), {
          x: x + rnd(s.r * MM * 1.6),
          y: 0.08,
          z: rnd(0.8),
          vy: 0.7 + Math.random() * 0.9,
          life: 0.3 + Math.random() * 0.2,
          size: 0.1 + Math.random() * 0.16,
          rot: rnd(0.4),
        });
      if (Math.random() < 0.05) this.sparks(x, 0.1, 1, 2.4);
    };
    this.group.add(o.group);
    return o;
  }
}
