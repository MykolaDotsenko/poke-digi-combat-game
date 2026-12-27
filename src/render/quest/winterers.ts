import * as THREE from 'three/webgpu';
import type { Foe } from '../../quest';
import { HEAP } from '../../quest/boughs';
import { MM } from '../units';
import { Puppet, clamp, ease, near, type Company, type Paint } from './puppets';
import { tongue } from './river';
import type { Parts } from './stuff';

/** Who winters in the crown of the Oak: a snake that is a wheel, a man of last year's leaves, a raven of ash, a fire that is cold. */

type N = any;
/** It holds its tail and rolls. */
class Hoop extends Puppet {
  private wheel = new THREE.Group();
  private roll = 0;
  private flat = 1;
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#ffd45a');
    this.part('hoop', [0, 0, 0], this.wheel);
    this.body.add(this.wheel);
  }
  protected reset() {
    this.flat = 1;
    this.roll = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      R = 0.66;
    let flat = 0,
      sway = 0.05 * Math.sin(time * 2 + e.id),
      hop = 0;
    if (s === 'sleep') flat = 1;
    else if (s === 'wake') {
      flat = 1 - ease(clamp(t / 20));
      // it winds itself up on the spot
      this.roll -= dt * 9 * clamp((t - 12) / 20);
      hop = 0.12 * Math.abs(Math.sin(t * 0.4));
    } else if (s === 'strike') this.roll -= (Math.abs(e.vx) * MM * 60 * dt) / R;
    else if (s === 'rest') {
      this.roll += (Math.abs(e.vx) * MM * 60 * dt) / R;
      sway = 0.55 * Math.sin(t * 0.16) * clamp(1.4 - t / 70);
      flat = 0.18;
    } else {
      sway = 0.7 * Math.sin(t * 0.3) * Math.exp(-t * 0.03);
      flat = s === 'dead' ? clamp(t / 20) : 0;
    }
    this.flat = near(this.flat, flat, 10, dt);
    this.wheel.rotation.z = this.roll;
    // asleep it lies like a wreath that somebody has lost
    this.body.rotation.x = -1.42 * this.flat + sway;
    this.body.position.y = 0.12 + (R - 0.12) * (1 - this.flat) + hop + 0.03;
    this.body.scale.setScalar(1.12);
    this.k.glow.value = 1;
  }
}

/** Leaves that remember having been somebody. */
class Sere extends Puppet {
  private man = new THREE.Group();
  private trunk = this.part('sere_body', [0, 0, 0], this.man);
  private head = this.part('sere_head', [0, 1.36, 0], this.man);
  private arms = [1, -1].map((s) => {
    const o = this.part('sere_arm', [0, 1.24, -s * 0.2], this.man);
    o.scale.z = s;
    return { o, s };
  });
  private heap: THREE.Mesh;
  private up = 0;
  private spin = 0;
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#ffb04a');
    this.body.add(this.man);
    this.heap = this.part('sere_heap');
  }
  protected reset() {
    this.up = this.spin = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e;
    let up = 1,
      lean = 0.05 * Math.sin(time * 1.6 + e.id),
      arms = 0.35 + 0.12 * Math.sin(time * 1.9 + e.id),
      nod = 0.08 * Math.sin(time * 1.2),
      fast = 7;
    if (s === 'sleep') up = 0;
    else if (s === 'wake') {
      up = ease(clamp(t / 34));
      arms = 1.4 * Math.sin(Math.PI * clamp(t / 40));
      fast = 20;
    } else if (s === 'sink') {
      // only the eyes look out of the heap; just before it rises it stirs
      up = 0;
      fast = 14;
    } else if (s === 'aim') {
      const u = ease(clamp(t / 26));
      lean = 0.24 * u;
      arms = 0.35 + 1.1 * u;
      this.spin = near(this.spin, -0.9 * u, 12, dt);
    } else if (s === 'strike') {
      this.spin += dt * 17;
      arms = 1.45;
      lean = -0.16;
    } else if (s === 'rest') {
      lean = 0.2 * Math.sin(t * 0.2) * clamp(1.2 - t / 60);
      nod = -0.3;
      arms = 0.1;
    } else if (s === 'reel' || s === 'dead') {
      lean = 0.4 * Math.exp(-t * 0.05) * Math.cos(t * 0.25);
      arms = 1;
      if (s === 'dead') up = 1 - 0.8 * ease(clamp(t / 26));
    }
    if (s !== 'strike' && s !== 'aim') this.spin = near(this.spin, Math.round(this.spin / 6.283) * 6.283, 8, dt);
    this.up = near(this.up, up, fast, dt);
    const stir = s === 'sink' ? clamp((t - HEAP + 34) / 34) : 0;
    this.man.visible = this.up > 0.04;
    this.man.scale.set(1.5 - 0.35 * this.up, Math.max(0.05, 1.15 * this.up), 1.5 - 0.35 * this.up);
    this.man.rotation.set(0, this.spin - 0.45 * Math.cos(this.group.rotation.y), lean);
    this.trunk.rotation.y = 0.1 * Math.sin(time * 1.1);
    this.head.rotation.z = nod;
    for (const { o, s: side } of this.arms) o.rotation.set(side * (0.95 - arms), side * 0.2 * Math.sin(time * 2.3 + side), 0);
    this.heap.visible = this.up < 0.8;
    this.heap.scale.set(1.15, Math.max(0.05, 1.15 * (1 - this.up) * (1 + 0.16 * stir * Math.sin(t * 1.3))), 1.15);
    this.heap.rotation.y = stir * 0.12 * Math.sin(t * 1.7);
    this.k.blow.value.set(s === 'strike' ? -0.3 : 0.05 * Math.sin(time * 2), s === 'strike' ? 0.22 : 0, 0);
    this.k.glow.value = near(this.k.glow.value, s === 'sleep' ? 0.05 : s === 'aim' ? 2 : 1, 8, dt);
  }
}

/** It has been here since the fire went out. */
class Raven extends Puppet {
  private trunk = this.part('raven_body');
  private wings = [1, -1].map((s) => {
    const o = this.part('raven_wing', [0.05, 0.08, -s * 0.12]);
    o.scale.z = s;
    return { o, s };
  });
  private tail = this.part('raven_tail', [-0.4, 0.02, 0]);
  private lean = 0;
  private beat = 0;
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      glide = s === 'aim' && t < 34,
      tired = s === 'rest',
      rate = s === 'aim' ? 11 : tired ? 15 : s === 'reel' ? 24 : 7.5;
    this.beat += dt * rate;
    const flap = glide ? 0.3 + 0.05 * Math.sin(time * 8) : Math.sin(this.beat) * (tired ? 0.95 : 0.72) + 0.12;
    for (const { o, s: side } of this.wings) {
      o.rotation.x = side * flap;
      o.rotation.y = side * (0.12 - 0.16 * Math.cos(this.beat));
    }
    const lean =
      s === 'sleep'
        ? 0.1
        : glide
          ? 0.42
          : s === 'aim'
            ? 0.24
            : tired
              ? 0.36
              : s === 'reel' || s === 'dead'
                ? t * 0.2
                : clamp(-Math.abs(e.vx) / 900, -0.3, 0);
    this.lean = near(this.lean, lean, 9, dt);
    this.body.rotation.z = this.lean;
    this.body.position.y = 0.45 - 0.09 * Math.sin(this.beat + 0.7) * (glide ? 0 : 1);
    this.body.scale.setScalar(1.3);
    this.body.rotation.y = -0.4 * Math.cos(this.group.rotation.y);
    this.trunk.rotation.x = 0.06 * Math.sin(time * 2);
    this.tail.rotation.z = -0.1 - 0.5 * this.lean + 0.08 * Math.sin(this.beat);
    this.k.glow.value = near(this.k.glow.value, s === 'aim' ? 3 : 1.1, 8, dt);
  }
}

/** Nobody sits by it, and it is cold. */
class Doused extends Puppet {
  private trunk = this.part('doused_body');
  private arms = [1, -1].map((s) => {
    const o = this.part('doused_arm', [0.04, 0.6, -s * 0.24]);
    o.scale.z = s;
    return { o, s };
  });
  private fire: { mesh: THREE.Mesh; k: { value: number } }[];
  private heat = 0;
  constructor(p: Parts, paint: Paint, t: N, seed: number) {
    super(p, paint, '#ff9a3c');
    this.fire = [
      tongue(t, 1.7, 2.1, seed, { gold: true }),
      tongue(t, 1.2, 1.5, seed + 3, { gold: true }),
      tongue(t, 1.1, 1.1, seed + 6, { gold: true }),
    ];
    this.fire.forEach(({ mesh }, i) => {
      mesh.position.set([0, 0.24, -0.34][i], [0.2, 0.75, 0.05][i], [-0.4, -0.34, -0.46][i]);
      this.group.add(mesh);
    });
  }
  protected reset() {
    this.heat = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      lit = s === 'blaze',
      walks = s === 'roam' && Math.abs(e.vx) > 3;
    let hug = 0.1,
      lean = 0,
      down = 0,
      hop = walks ? 0.1 * Math.abs(Math.sin(time * 7 + e.id)) : 0;
    if (s === 'sleep') {
      down = 0.16;
      hug = 0;
    } else if (s === 'wake') lean = 0.18 * Math.sin(t * 0.3);
    else if (s === 'roam') {
      // arms out to whoever is warm
      hug = 1;
      lean = -0.14;
    } else if (s === 'strike') {
      hug = 0.45;
      lean = -0.2 + 0.03 * Math.sin(time * 30);
    } else if (s === 'reel' || s === 'dead') lean = 0.4 * Math.exp(-t * 0.06) * Math.cos(t * 0.3);
    else if (lit) {
      hug = 0.75 + 0.25 * Math.sin(time * 3);
      hop = 0.05 * Math.abs(Math.sin(time * 3.4));
    }
    this.heat = near(this.heat, lit ? 1 : 0, 3, dt);
    this.body.rotation.z = near(this.body.rotation.z, lean, 12, dt);
    this.body.position.y = hop;
    this.body.scale.set(1.25, 1.25 * (1 - down + 0.02 * Math.sin(time * 2.2)), 1.25);
    // half turned to whoever is looking: its eyes say more than the rest of it
    this.body.rotation.y = -0.72 * Math.cos(this.group.rotation.y);
    this.trunk.rotation.y = 0.1 * Math.sin(time * 1.4);
    // shivering stops when it burns
    this.trunk.position.z = lit || s === 'sleep' ? 0 : 0.012 * Math.sin(time * 41);
    for (const { o, s: side } of this.arms) o.rotation.set(0, side * (0.7 - 0.7 * hug), near(o.rotation.z, 0.2 + 0.9 * hug, 10, dt));
    // the fire always faces whoever is looking
    this.fire.forEach(({ mesh, k }, i) => {
      mesh.rotation.y = -this.group.rotation.y;
      mesh.position.z = [-0.4, -0.34, -0.46][i] * Math.cos(this.group.rotation.y);
      k.value = this.heat * (0.86 + 0.08 * Math.sin(time * 6 + i * 2));
      mesh.visible = k.value > 0.03;
    });
    this.k.glow.value = near(this.k.glow.value, lit ? 2.6 : s === 'sleep' ? 0.05 : 0.35 + 0.25 * Math.sin(time * 5), 6, dt);
  }
}

export const winterers = (p: Parts, paint: Paint, t: N): Company => ({
  hoop: [0, 1].map(() => new Hoop(p, paint)),
  sere: [0, 1, 2].map(() => new Sere(p, paint)),
  raven: [0, 1].map(() => new Raven(p, paint, '#ff8a3a')),
  doused: [0, 1].map((i) => new Doused(p, paint, t, 5 + i * 9)),
});
