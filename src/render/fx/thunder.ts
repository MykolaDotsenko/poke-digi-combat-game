import { gleams } from '../gleam';
import { Hum } from './hum';
import { Orb, PALETTE, hot } from './pool';
import * as THREE from 'three/webgpu';
import type { Shot } from '../../sim/types';
import { CLOUD } from '../../sim/constants';
import { MM } from '../units';

const P = PALETTE.thunder;
const rnd = (k: number) => (Math.random() - 0.5) * k;
/** How high the clouds hang over the ring, metres. */
const SKY = 4.3;

/** Thunder: clouds that gather over one place, a bolt as thick as a tree, feathers of an eagle, and a wheel of six petals. */
export class Thunder extends Hum {
  /** A little of a dark cloud, for one tick; `k` 0..1 = how full it is. */
  private smoke(x: number, y: number, k: number, wide = 1) {
    const lit = Math.random() < 0.1 + k * 0.3;
    this.puff.add(new THREE.Color(lit ? '#8f86c8' : Math.random() < 0.5 ? '#2c2a4c' : '#454070'), {
      x: x + rnd(1.9 * wide),
      y: y + rnd(0.42),
      z: rnd(0.9) - 0.2,
      vx: rnd(0.7),
      vy: rnd(0.16),
      life: 0.5 + Math.random() * 0.3,
      size: (0.17 + Math.random() * 0.16) * (0.6 + k * 0.6),
      spin: rnd(1.4),
    });
    if (Math.random() < k * 0.16)
      this.bolt(
        new THREE.Vector3(x + rnd(1.6 * wide), y + rnd(0.3), 0.3),
        new THREE.Vector3(x + rnd(1.6 * wide), y + rnd(0.3), 0.3),
        0.013,
        P.core,
        0.09,
        1,
      );
  }
  /** Something gathers over a place, without a promise to fall. */
  loom(x: number, k: number) {
    for (let i = 0; i < 5; i++) this.smoke(x, SKY, k, 1.2);
  }
  /** One stroke: a trunk of light from the clouds to the floor, and what it does there. */
  thunder(x: number, k = 1) {
    const top = new THREE.Vector3(x + rnd(0.7), SKY + 1.4, 0.15),
      foot = new THREE.Vector3(x, 0.04, 0.35);
    this.bolt(top, foot, 0.15 * k, P.deep, 0.24, 3);
    this.bolt(top, foot, 0.095 * k, P.mid, 0.22, 3);
    this.bolt(top, foot, 0.05 * k, '#ffffff', 0.18, 1);
    gleams.burst(x, 0.7, { c: P.mid, power: 0.9 + 0.5 * k, reach: 5 + 2 * k }, 0.4);
    const glow = this.temp(
      this.disc,
      hot(P.mid, 1.5),
      x,
      SKY / 2,
      -0.3,
      0.26,
      (o, u) => {
        o.scale.set(0.62 * k * (1 - u * 0.5), SKY * 0.72, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.55 * (1 - u) ** 2;
      },
      'disc',
    );
    glow.renderOrder = 3;
    this.temp(
      this.disc,
      hot(P.mid, 1.8),
      x,
      0.35,
      0.6,
      0.22,
      (o, u) => {
        o.scale.setScalar((0.9 + u * 1.1) * k);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.9 * (1 - u) ** 1.6;
      },
      'flare',
    );
    this.shock(x, 0.05, P.mid, 2.3 * k, 0.36, true);
    this.shock(x, 0.06, P.core, 1.2 * k, 0.22, true);
    this.spray(x, 0.1, Math.round(18 * k), P.mid, 8, 4, 0.42);
    for (let i = 0; i < 4; i++) this.scar(x, 0.05, 0.5 + Math.random() * 0.8, 0.05, i % 2 ? P.mid : P.deep, 1.2, i * 0.8 + rnd(0.4));
    this.dust(x, Math.round(7 * k), 1.2);
    this.debris(x, Math.round(5 * k));
  }
  /** Feathers of the great eagle: brown and heavy, some with a golden edge. */
  feathers(x: number, y: number, n: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.35 + Math.random() * 0.75);
      this.quill.add(new THREE.Color(['#6b4527', '#94683a', '#f0b64a', '#f4ead2'][Math.floor(Math.random() * 4)]), {
        x: x + Math.cos(a) * 0.3,
        y: y + Math.sin(a) * 0.4,
        z: 0.2 + rnd(1),
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s * 0.8 + 0.6,
        g: 1.5,
        drag: 0.945,
        life: 1 + Math.random() * 0.8,
        size: 0.1 + Math.random() * 0.1,
        rot: Math.random() * 6.28,
        spin: rnd(6),
      });
    }
  }
  /** What waits over the opponent, and the sign on the floor that says where it will come down. */
  protected cloudShot(s: Shot): Orb {
    const o = new Orb(),
      all = Math.max(CLOUD, s.wait),
      sign = [1, 0.62].map((size, i) => {
        const mat = this.take('ring');
        mat.color.copy(hot(i ? P.core : P.mid, 1.5));
        const m = new THREE.Mesh(this.ring, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.y = 0.05 - s.y * MM;
        m.renderOrder = 5;
        o.group.add(m);
        return { m, size, o: mat.userData.o as { value: number } };
      });
    o.live = () => {
      const k = 1 - Math.min(1, s.wait / all),
        still = !s.lock || s.wait <= s.lock,
        blink = still ? 0.65 + 0.35 * Math.cos(s.wait * 1.1) : 1;
      if (s.wait) for (let i = 0; i < 2; i++) this.smoke(s.x * MM, SKY, k, 0.75);
      for (const q of sign) {
        q.m.scale.setScalar(s.r * MM * q.size * (2.5 - 1.35 * k) + 0.1);
        q.o.value = s.wait ? (0.16 + 0.62 * k) * blink : 0;
      }
    };
    this.group.add(o.group);
    return o;
  }
  private rim = new THREE.TorusGeometry(1, 0.13, 8, 36);
  private leaf = new THREE.CircleGeometry(0.4, 14).scale(0.44, 1, 1).translate(0, 0.45, 0);
  private brass?: THREE.Material;
  private glass?: THREE.Material;
  /** The wheel of thunder rolls over the floor: a golden rim with his six petals inside. */
  protected wheelShot(s: Shot): Orb {
    const o = new Orb(),
      r = s.r * MM,
      wheel = new THREE.Group(),
      brass = (this.brass ??= new THREE.MeshStandardNodeMaterial({
        color: '#e8a53a',
        metalness: 0.85,
        roughness: 0.34,
        emissive: '#a85a10',
        emissiveIntensity: 0.55,
      })),
      glass = (this.glass ??= new THREE.MeshBasicNodeMaterial({ color: hot('#fff0b0', 1.5), side: THREE.DoubleSide }));
    const tyre = new THREE.Mesh(this.rim, brass);
    tyre.castShadow = true;
    wheel.add(tyre);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(this.leaf, glass);
      m.rotation.z = (i / 6) * Math.PI * 2;
      wheel.add(m);
    }
    wheel.scale.setScalar(r * 0.92);
    wheel.rotation.y = -0.25;
    const mat = this.take('disc');
    mat.color.copy(hot(P.mid, 1.2));
    mat.userData.o.value = 0.75;
    const halo = new THREE.Mesh(this.disc, mat);
    halo.scale.setScalar(r * 2.2);
    halo.position.z = -0.2;
    o.glow = { c: P.mid, power: 0.79, reach: 4.5 };
    o.group.add(halo, wheel);
    let n = 0;
    o.live = () => {
      wheel.rotation.z = -(s.x * MM) / r;
      if (n++ % 3 === 0) {
        this.bolt(
          new THREE.Vector3(s.x * MM - Math.sign(s.vx) * r * 0.4, 0.05, 0.3),
          new THREE.Vector3(s.x * MM - Math.sign(s.vx) * (r + 0.5 + Math.random() * 0.4), 0.06 + Math.random() * 0.3, 0.3),
          0.02,
          n % 2 ? P.mid : P.core,
          0.12,
          1,
        );
        this.spark(s.x * MM - Math.sign(s.vx) * r * 0.5, 0.08, 0.2);
      }
    };
    this.group.add(o.group);
    return o;
  }
  /** She leaves a line of lightning where she was. */
  step(from: number, to: number, y: number) {
    const p = PALETTE.storm,
      v = (x: number, h: number) => new THREE.Vector3(x, y + h, 0.4);
    this.bolt(v(from, -0.3), v(to, 0.15), 0.07, p.deep, 0.3, 3);
    this.bolt(v(from, 0.1), v(to, -0.1), 0.045, p.mid, 0.26, 3);
    this.bolt(v(from, 0), v(to, 0), 0.024, '#ffffff', 0.2, 2);
    this.scar((from + to) / 2, 0.1, Math.abs(to - from) * 0.8, 0.1, p.mid, 0.8);
    this.spray(from, y, 14, p.mid, 6, 0, 0.35);
    this.dust(from, 8, 1.1);
  }
}
