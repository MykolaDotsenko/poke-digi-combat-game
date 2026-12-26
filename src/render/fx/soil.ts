import { Marks } from './marks';
import { hot } from './pool';
import * as THREE from 'three/webgpu';

/** What an arena's ground is made of: colour of its dust, of its crumbs, and what grows or lies on it. */
export interface Ground {
  dust: string;
  crumbs: readonly [string, string];
}

/** The ground itself flies up: dust and stones in the colours of the arena, grass, snow, fire of the lake, squares of data. */
export class Soil extends Marks {
  ground: Ground = { dust: '#8d7a80', crumbs: ['#5f5260', '#3e3442'] };
  dust(x: number, n: number, spread = 1) {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      this.puff.add(new THREE.Color(this.ground.dust), {
        x: x + s * 0.15,
        y: 0.1,
        z: 0.35 + Math.random() * 0.3,
        vx: s * (1 + Math.random() * 2.6) * spread,
        vy: 0.3 + Math.random() * 0.9,
        drag: 0.9,
        life: 0.3 + Math.random() * 0.25,
        size: 0.13 + Math.random() * 0.2,
      });
    }
  }
  debris(x: number, n: number) {
    for (let i = 0; i < n; i++)
      this.rock.add(new THREE.Color(this.ground.crumbs[i % 2]), {
        x: x + (Math.random() - 0.5) * 1.2,
        y: 0.1,
        z: (Math.random() - 0.5) * 1.4,
        vx: (Math.random() - 0.5) * 6,
        vy: 3 + Math.random() * 5,
        vz: (Math.random() - 0.5) * 2,
        g: 15,
        life: 0.9 + Math.random() * 0.5,
        size: 0.03 + Math.random() ** 2 * 0.13,
        spin: 5 + Math.random() * 9,
        bounce: true,
      });
  }
  /** Torn grass and petals: thrown up fast, they sink slowly and turn. */
  blades(x: number, n: number, k: number, z = 0, tints = ['#8fa83a', '#c9a544', '#5f7f2a', '#ffe9b0']) {
    for (let i = 0; i < n; i++)
      this.quill.add(new THREE.Color(tints[Math.floor(Math.random() ** 1.4 * tints.length)]), {
        x: x + (Math.random() - 0.5) * 1.3,
        y: 0.1 + Math.random() * 0.2,
        z: z + (Math.random() - 0.5) * 1.6,
        vx: (Math.random() - 0.35) * 5 * k,
        vy: (2.2 + Math.random() * 4.6) * k,
        vz: (Math.random() - 0.5) * 2,
        g: 3.4,
        drag: 0.945,
        life: 1 + Math.random() * 1.1,
        size: 0.045 + Math.random() * 0.06,
        spin: (Math.random() - 0.5) * 14,
      });
  }
  /** Leaves that let go of a crown: they come down slowly and sail to both sides. */
  shed(x: number, y: number, n: number, wide: number, tints: readonly string[]) {
    for (let i = 0; i < n; i++)
      this.quill.add(new THREE.Color(tints[Math.floor(Math.random() * tints.length)]), {
        x: x + (Math.random() - 0.5) * 2 * wide,
        y: y + (Math.random() - 0.5) * wide * 0.8,
        z: 1.6 - Math.random() * 5.5,
        vx: -0.5 + (Math.random() - 0.5) * 1.8,
        vy: -0.5 - Math.random() * 0.7,
        vz: (Math.random() - 0.5) * 0.7,
        g: 0.35,
        drag: 0.99,
        life: 2.4 + Math.random() * 2.4,
        size: 0.055 + Math.random() * 0.055,
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 5,
      });
  }
  /** Straw out of a torn sack. */
  straw(x: number, y: number, n: number, dir: number) {
    for (let i = 0; i < n; i++)
      this.quill.add(new THREE.Color(['#f0c866', '#d9b25a', '#a8803c'][i % 3]), {
        x: x + (Math.random() - 0.5) * 0.5,
        y: y + (Math.random() - 0.4) * 0.8,
        z: (Math.random() - 0.3) * 0.6,
        vx: dir * (1 + Math.random() * 4) + (Math.random() - 0.5) * 3,
        vy: 1 + Math.random() * 4.5,
        g: 6,
        drag: 0.95,
        life: 0.7 + Math.random() * 0.8,
        size: 0.05 + Math.random() * 0.07,
        spin: (Math.random() - 0.5) * 20,
      });
  }
  /** One flake of a slow snowfall. */
  flake(x: number, y: number) {
    this.streak.add(new THREE.Color('#dfe8ff').multiplyScalar(0.7), {
      x,
      y,
      z: -5 + Math.random() * 7,
      vx: -0.5 - Math.random() * 0.8,
      vy: -0.8 - Math.random() * 0.6,
      life: 6,
      size: 0.022 + Math.random() * 0.03,
    });
  }
  /** Powder that stands in the air for a moment: snow, ash. */
  powder(x: number, y: number, z: number, n: number, k: number, c = '#f4f8ff', fall = false) {
    for (let i = 0; i < n; i++) {
      const s = Math.random() - 0.5;
      this.puff.add(new THREE.Color(c), {
        x: x + s * (fall ? 1.2 : 0.7),
        y: y + Math.random() * 0.25,
        z: z + (Math.random() - 0.5) * 0.7,
        vx: s * (fall ? 0.5 : 4.4) * k,
        vy: fall ? -0.3 - Math.random() * 0.8 : (0.7 + Math.random() * 1.9) * k,
        g: fall ? 1.6 : 1.2,
        drag: fall ? 0.98 : 0.93,
        life: (fall ? 0.9 : 0.55) + Math.random() * 0.5,
        size: fall ? 0.05 + Math.random() * 0.07 : 0.07 + Math.random() * 0.13 * k,
      });
    }
  }
  /** Warm air, smoke or vapour that leaves a small place and thins out. */
  wisp(p: { x: number; y: number; z?: number }, n: number, c: string, vx: number, vy: number, size = 0.1) {
    for (let i = 0; i < n; i++)
      this.puff.add(new THREE.Color(c), {
        x: p.x + (Math.random() - 0.5) * size,
        y: p.y + (Math.random() - 0.5) * size,
        z: (p.z ?? 0) + 0.1 + Math.random() * 0.1,
        vx: vx * (0.6 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.12,
        vy: vy * (0.6 + Math.random() * 0.8),
        drag: 0.96,
        life: 0.6 + Math.random() * 0.7,
        size: size * (0.7 + Math.random() * 0.9),
      });
  }
  /** Small lights or drops thrown off a body. */
  fleck(p: { x: number; y: number; z?: number }, n: number, c: string, v: number, g = 0, size = 0.02) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      this.streak.add(hot(c, 1.4), {
        x: p.x + Math.cos(a) * 0.05,
        y: p.y + Math.sin(a) * 0.05,
        z: (p.z ?? 0) + 0.1 + Math.random() * 0.15,
        vx: Math.cos(a) * v * (0.4 + Math.random() * 0.6),
        vy: Math.sin(a) * v * (0.4 + Math.random() * 0.6) + (g ? v * 0.3 : 0.1),
        g,
        drag: 0.96,
        life: 0.35 + Math.random() * 0.45,
        size: size * (0.7 + Math.random() * 0.8),
        long: g ? 0.12 : 0,
      });
    }
  }
  /** Small stones let go of a wall and drop to the floor. */
  crumble(x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++)
      this.rock.add(new THREE.Color(this.ground.crumbs[i % 2]), {
        x: x + (Math.random() - 0.5) * 1.1,
        y: y - Math.random() * 0.4,
        z: z + 0.35 + Math.random() * 0.4,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -Math.random(),
        vz: Math.random() * 0.8,
        g: 11,
        life: 1.2 + Math.random() * 0.6,
        size: 0.03 + Math.random() * 0.075,
        spin: 7,
        bounce: true,
      });
  }
  /** Drops that fly in an arc and fall back: melt or water. */
  gush(x: number, y: number, z: number, n: number, up: number, c: readonly [string, string], wide = 0.5) {
    for (let i = 0; i < n; i++)
      this.streak.add(hot(c[i % 2], 1.7), {
        x: x + (Math.random() - 0.5) * wide,
        y,
        z: z + (Math.random() - 0.5) * wide,
        vx: (Math.random() - 0.5) * up * 0.42,
        vy: up * (0.55 + Math.random() * 0.5),
        g: 9.5,
        drag: 0.995,
        life: 0.9 + Math.random() * 0.7,
        size: 0.03 + Math.random() * 0.06,
        long: 0.07,
      });
  }
  /** Glowing crumbs that come loose and float up instead of falling. */
  loose(x: number, n: number, k: number, c: readonly [string, string]) {
    for (let i = 0; i < n; i++)
      this.streak.add(hot(c[i % 2], 1.5), {
        x: x + (Math.random() - 0.5) * 2.6,
        y: 0.05,
        z: -1.4 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 2.4 * k,
        vy: (1.4 + Math.random() * 3) * k,
        g: -0.7,
        drag: 0.95,
        life: 0.8 + Math.random() * 0.9,
        size: 0.02 + Math.random() * 0.03,
      });
  }
}
