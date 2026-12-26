import * as THREE from 'three/webgpu';
import type { Shot } from '../../sim/types';
import { MM } from '../units';
import { Forge } from './forge';
import { Orb, PALETTE, hot, quill, quillMat } from './pool';

const P = PALETTE.hush;
const rnd = (k: number) => (Math.random() - 0.5) * k;

/** Sleep: white feathers that fall without a sound, sand that glitters on the way down, and breath that goes up in rings. */
export class Sleep extends Forge {
  private owlQuill?: THREE.BufferGeometry;
  private owlVane?: THREE.Material;
  /** Down of a white owl: it has nowhere to hurry. */
  down(x: number, y: number, n: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.3 + Math.random() * 0.7);
      this.quill.add(new THREE.Color(['#ffffff', '#e4e2ff', '#c3bcff', '#8f8ac0'][Math.floor(Math.random() ** 1.6 * 4)]), {
        x: x + Math.cos(a) * 0.3,
        y: y + Math.sin(a) * 0.4,
        z: 0.2 + rnd(1),
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s * 0.8 + 0.5,
        g: 0.9,
        drag: 0.93,
        life: 1.3 + Math.random() * 1,
        size: 0.08 + Math.random() * 0.09,
        rot: Math.random() * 6.28,
        spin: rnd(4),
      });
    }
  }
  /** What is strewn into the eyes. */
  sand(x: number, y: number, n: number, wide = 0.5) {
    for (let i = 0; i < n; i++)
      this.streak.add(hot(Math.random() < 0.6 ? P.mid : P.core, 1.35), {
        x: x + rnd(wide),
        y: y + rnd(wide * 0.6),
        z: 0.3 + rnd(0.6),
        vx: rnd(0.5),
        vy: -0.2 - Math.random() * 0.5,
        drag: 0.985,
        life: 0.7 + Math.random() * 0.8,
        size: 0.012 + Math.random() * 0.016,
      });
  }
  /** She gathers her strength: the air around her thickens into dusk, and feathers stand in it. */
  lulled(x: number, y: number, h: number, strong: boolean) {
    for (let i = 0; i < (strong ? 2 : 1); i++) {
      const a = Math.random() * 6.28,
        r = 0.5 + Math.random() * 0.6;
      if (Math.random() < 0.35)
        this.puff.add(new THREE.Color(Math.random() < 0.5 ? '#4a4690' : '#7d76c8'), {
          x: x + Math.cos(a) * r,
          y: y + h * (0.1 + Math.random() * 0.7),
          z: Math.sin(a) * 0.6 - 0.3,
          vx: -Math.sin(a) * 0.5,
          vy: 0.2 + Math.random() * 0.3,
          drag: 0.97,
          life: 0.7 + Math.random() * 0.4,
          size: 0.14 + Math.random() * 0.14,
        });
      this.streak.add(hot(i % 2 ? P.mid : P.core, 1.4), {
        x: x + Math.cos(a) * r,
        y: y + Math.random() * h,
        z: Math.sin(a) * 0.6,
        vx: -Math.sin(a) * 1.2,
        vy: 0.3 + Math.random() * 0.6,
        drag: 0.985,
        life: 0.7 + Math.random() * 0.5,
        size: 0.012 + Math.random() * 0.02,
      });
    }
    if (Math.random() < (strong ? 0.3 : 0.08)) this.down(x + rnd(1.2), y + Math.random() * h, 1, 1);
  }
  /** Over a head that grows heavy; `k` 0..1 = how near sleep is. */
  drowsy(x: number, y: number, k: number) {
    if (Math.random() < 0.1 + k * 0.5) this.sand(x, y + 0.25, 1, 0.5);
    if (k > 0.55 && Math.random() < 0.12)
      this.puff.add(new THREE.Color('#6f69b8'), {
        x: x + rnd(0.5),
        y: y + 0.1,
        z: 0.4,
        vx: rnd(0.3),
        vy: 0.25,
        drag: 0.97,
        life: 0.8,
        size: 0.1 + k * 0.1,
      });
  }
  /** Asleep: three rings of breath, each higher and wider than the one before; `n` = ticks since the eyes closed. */
  slept(x: number, y: number, n: number, dir: number) {
    const i = Math.floor((n % 54) / 12);
    if (n % 12 === 0 && i < 3) this.shock(x + dir * (0.22 + i * 0.2), y + 0.12 + i * 0.26, i === 2 ? P.core : P.mid, 0.1 + i * 0.07, 0.7);
    if (n % 9 === 0) this.sand(x, y + 0.3, 1, 0.7);
  }
  /** The eyes fly open. */
  woken(x: number, y: number, rude: boolean) {
    this.shock(x, y, P.core, rude ? 1.5 : 0.9, 0.25);
    this.sand(x, y, rude ? 16 : 8, 1.2);
    if (rude) this.down(x, y, 6, 3);
  }
  /** One feather, let go, and it turns as it comes. */
  protected featherShot(s: Shot): Orb {
    const o = new Orb(),
      r = s.r * MM,
      side = Math.sign(s.vx),
      vane = new THREE.Mesh((this.owlQuill ??= quill()), (this.owlVane ??= quillMat())),
      halo = new THREE.Mesh(this.disc, this.take('disc')),
      heart = new THREE.Mesh(this.disc, this.take('orb')),
      spin = new THREE.Group();
    (halo.material as THREE.MeshBasicNodeMaterial).color.copy(hot(P.deep, 1.2));
    (halo.material as THREE.Material).userData.o.value = 0.5;
    halo.scale.set(r * 4.6, r * 3, 1);
    halo.position.set(-side * r * 0.9, 0, -0.3);
    (heart.material as THREE.MeshBasicNodeMaterial).color.copy(hot(P.mid, 1.5));
    (heart.material as THREE.Material).userData.o.value = 0.8;
    heart.scale.set(side * r * 2.2, r * 1.3, 1);
    heart.position.z = -0.1;
    // the quill points where it flies
    vane.rotation.z = (-side * Math.PI) / 2;
    vane.scale.setScalar(r * 1.25);
    vane.renderOrder = 5;
    spin.add(vane);
    o.group.add(halo, heart, spin);
    const lamp = new THREE.PointLight(P.mid, 9, 5, 1.8);
    lamp.position.z = 0.6;
    o.group.add(lamp);
    let n = 0;
    o.live = () => {
      n++;
      spin.rotation.x = n * 0.21;
      spin.position.y = Math.sin(n * 0.17) * 0.07;
      spin.rotation.z = Math.sin(n * 0.17 + 1.2) * 0.2;
      if (n % 2 === 0) this.sand(s.x * MM - side * r, s.y * MM, 1, 0.3);
      if (n % 9 === 0) this.down(s.x * MM - side * r, s.y * MM, 1, 0.6);
    };
    this.group.add(o.group);
    return o;
  }
}
