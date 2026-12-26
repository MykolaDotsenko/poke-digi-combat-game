import * as THREE from 'three/webgpu';
import type { Foe } from '../../quest';
import { MM } from '../units';
import { Puppet, clamp, ease, near, type Company, type Paint } from './puppets';
import type { Parts } from './stuff';
import { Worm } from './worm';

/** Those who live beside the river of fire. They only show what the rules decide. */

/** A coal on two feet. The nearer it is to bursting, the rounder it gets. */
class Cinder extends Puppet {
  private trunk = this.part('cinder_body', [0, 0.42, 0]);
  private feet = [-1, 1].map((s) => ({ s, o: this.part('cinder_foot', [0.02, 0.2, s * 0.13]) }));
  private swell = 1;
  protected reset() {
    this.swell = 1;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      walk = s === 'roam' ? e.x * MM * 7 : 0,
      hop = s === 'roam' ? Math.abs(Math.sin(walk)) * 0.1 : 0;
    let tilt = 0,
      swell = 1 + 0.03 * Math.sin(time * 3 + e.id),
      glow = 1;
    if (s === 'sleep') glow = 0.35 + 0.15 * Math.sin(time * 1.3 + e.id);
    if (s === 'aim') {
      const u = clamp(t / 44);
      swell = 1 + 0.36 * u * u + 0.07 * Math.sin(t * (0.5 + u * 1.1));
      glow = 1.4 + 3 * u + 1.2 * Math.sin(t * (0.5 + u * 1.1));
    } else if (s === 'reel') {
      this.trunk.rotation.z -= dt * 15 * (e.vx * e.face > 0 ? 1 : -1);
      glow = 3;
    } else if (s === 'roam') tilt = -0.1;
    if (s !== 'reel') this.trunk.rotation.z = near(this.trunk.rotation.z, tilt + 0.1 * Math.sin(walk), 14, dt);
    this.swell = near(this.swell, swell, 30, dt);
    const flat = s === 'sleep' ? 0.92 : 1;
    this.trunk.scale.set(this.swell, this.swell * flat, this.swell);
    this.trunk.position.y = 0.42 + hop;
    for (const { s: side, o } of this.feet) {
      const a = walk + (side > 0 ? Math.PI : 0);
      o.position.set(0.02 + 0.13 * Math.cos(a) * (walk ? 1 : 0), 0.2 + 0.09 * Math.max(0, Math.sin(a)), side * 0.13);
      o.rotation.z = s === 'reel' ? Math.sin(t) : 0;
    }
    this.k.glow.value = near(this.k.glow.value, glow, 20, dt);
    // it does not fall apart, it is gone at once: the rest is done by the sparks
    if (s === 'dead') this.group.visible = false;
  }
}

/** A chain that follows its first link: nothing in it stays stiff. */
export class Tail {
  readonly at: THREE.Vector3[];
  constructor(
    n: number,
    private gap: (i: number) => number,
  ) {
    this.at = Array.from({ length: n }, () => new THREE.Vector3());
  }
  lay(x: number, y: number, dx: number) {
    this.at.forEach((p, i) => p.set(x + dx * i, y, 0));
  }
  private d = new THREE.Vector3();
  follow(x: number, y: number, z: number, drift: (p: THREE.Vector3, i: number) => void) {
    this.at[0].set(x, y, z);
    for (let i = 1; i < this.at.length; i++) {
      const p = this.at[i];
      drift(p, i);
      this.d.subVectors(p, this.at[i - 1]);
      p.copy(this.at[i - 1]).addScaledVector(this.d.normalize(), this.gap(i));
    }
  }
}
/** A spark that has read about dragons. */
class Kite extends Puppet {
  private head = new THREE.Group();
  private links = Array.from({ length: 8 }, () => this.part('kite_link'));
  private fan = this.part('kite_tail');
  private wings = [-1, 1].map((s) => ({ s, o: this.part('kite_wing', [-0.16, 0.12, s * 0.1], this.head, s > 0) }));
  private rope = new Tail(10, (i) => (i === 1 ? 0.22 : 0.24 - i * 0.008));
  private tilt = 0;
  private side = 0;
  private beat = 0;
  private fresh = true;
  constructor(p: Parts, paint: Paint, hue: string) {
    super(p, paint, hue);
    this.body.add(this.head);
    this.part('kite_head', [0, 0, 0], this.head);
  }
  protected reset() {
    this.fresh = true;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s } = e,
      x = e.x * MM,
      y = e.y * MM + 0.35;
    // the tail lies in the world, not in the hands of the head
    this.group.position.set(0, 0, 0);
    this.group.rotation.y = 0;
    this.side = near(this.side, e.face > 0 ? 0 : 1, 8, dt);
    if (this.fresh) {
      this.rope.lay(x, y, -e.face * 0.24);
      this.fresh = false;
      this.side = e.face > 0 ? 0 : 1;
    }
    const pitch =
      s === 'aim' ? 0.75 : s === 'strike' ? Math.atan2(e.vy, Math.abs(e.vx) + 1) : s === 'rest' ? -1.1 : 0.14 * Math.sin(time * 2);
    this.tilt = s === 'reel' || s === 'dead' ? this.tilt + dt * 9 : near(this.tilt, pitch, 11, dt);
    this.head.position.set(x, y, 0);
    this.head.rotation.set(0, -0.32 + this.side * (Math.PI + 0.64), this.tilt, 'YXZ');
    this.head.scale.setScalar(1.25);
    this.beat += dt * (s === 'aim' ? 26 : s === 'strike' ? 5 : 13);
    const open = s === 'strike' ? 0.9 : 0.2 + 0.7 * Math.sin(this.beat);
    for (const w of this.wings) w.o.rotation.set(w.s * -open, w.s * (s === 'strike' ? 0.7 : 0.15), 0);
    this.rope.follow(x - Math.cos(this.head.rotation.y) * 0.1, y, 0, (p, i) => {
      p.y += dt * (0.9 * Math.sin(time * 6 - i * 0.8) - 0.25);
      p.x -= dt * e.face * 0.7;
      p.z = 0.06 * Math.sin(time * 4 - i * 0.7);
    });
    const { at } = this.rope;
    this.links.forEach((o, i) => this.along(o, at[i + 1], at[i], 1.2 - i * 0.09));
    this.along(this.fan, at[9], at[8], 1.05);
    this.k.glow.value = s === 'aim' ? 3 : s === 'strike' ? 2.4 : 1.4;
  }
  private along(o: THREE.Object3D, at: THREE.Vector3, to: THREE.Vector3, size: number) {
    o.position.copy(at);
    const left = to.x < at.x;
    // turned over instead of upside down
    o.rotation.set(0, left ? Math.PI : 0, Math.atan2(to.y - at.y, Math.abs(to.x - at.x) + 1e-4), 'YXZ');
    o.scale.setScalar(size);
  }
}

/** Armour that goes on taking the toll. The door on its arm answers for its feelings. */
class Warden extends Puppet {
  private head = this.part('warden_head', [0.02, 1.72, 0]);
  private shield = new THREE.Group();
  private legs = [-1, 1].map((s) => ({ s, o: this.part('warden_leg', [0, 0.72, s * 0.17]) }));
  private arms = [-1, 1].map((s) => ({ s, o: this.part('warden_arm', [0, 1.55, s * 0.46], this.body, s > 0) }));
  private pole = this.part('warden_pole', [0.3, 1.02, 0.52]);
  private up = 0;
  private guard = 0;
  private lean = 0;
  constructor(p: Parts, paint: Paint, hue: string) {
    super(p, paint, hue);
    this.part('warden_body');
    this.part('warden_shield', [0, 0, 0], this.shield);
    this.body.add(this.shield);
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      walk = s === 'roam' && e.vx ? e.x * MM * 3 : s === 'roam' ? e.x * MM * 3 : 0,
      step = Math.sin(walk);
    let up = 0.05 + 0.03 * Math.sin(time * 1.6),
      guard = 0,
      lean = -0.03,
      nod = 0,
      glow = 1.1;
    if (s === 'sleep') {
      nod = -0.42;
      glow = 0.12;
      lean = -0.05;
    } else if (s === 'aim') {
      up = 0.85 * ease(clamp(t / 26)) + 0.015 * Math.sin(t * 2.3);
      lean = 0.12 * ease(clamp(t / 26));
      guard = 0.35;
      glow = 2.8;
    } else if (s === 'strike') {
      up = 0.85 - 2.45 * ease(clamp(t / 5));
      lean = 0.12 - 0.42 * ease(clamp(t / 5));
      guard = 0.6;
      glow = 2.4;
    } else if (s === 'rest') {
      const u = clamp((t - 56) / 20);
      up = -1.6 * (1 - ease(u)) + 0.05;
      lean = -0.3 * (1 - ease(u)) + 0.02 * Math.sin(t * 0.3);
      guard = 1 - ease(u);
      nod = -0.2 * (1 - u);
      glow = 0.7;
    } else if (s === 'reel' || s === 'dead') {
      lean = 0.3 * Math.exp(-t * 0.05) * Math.cos(t * 0.22);
      guard = 1;
      nod = 0.4 * Math.exp(-t * 0.05) * Math.sin(t * 0.6);
    }
    const fast = s === 'strike' ? 60 : 13;
    this.up = near(this.up, up, fast, dt);
    this.guard = near(this.guard, guard, 12, dt);
    this.lean = near(this.lean, lean, fast, dt);
    this.body.rotation.set(0.05 * step, 0, this.lean);
    this.body.position.y = 0.04 * Math.abs(step) - (s === 'dead' ? 0.3 * clamp(t / 30) : 0);
    this.head.rotation.set(0, 0.12 * Math.sin(time * 0.8 + e.id), near(this.head.rotation.z, nod, 9, dt));
    // the door is carried before it; when it has struck in vain, it hangs at its side
    this.shield.position.set(0.56 - 0.2 * this.guard, 0.83 + 0.04 * step - 0.06 * this.guard, -0.12 - 0.5 * this.guard);
    this.shield.rotation.set(0, 0.9 * this.guard, -0.05 - 0.25 * this.guard);
    for (const { s: side, o } of this.legs) o.rotation.z = 0.5 * step * side;
    const hand = this.up;
    this.pole.rotation.z = hand;
    this.pole.position.set(
      0.3 - 0.35 * Math.max(0, hand) + 0.5 * Math.max(0, -hand / 1.6),
      1.02 + 0.45 * Math.max(0, hand) - 0.05 * Math.max(0, -hand),
      0.52,
    );
    this.arms[1].o.rotation.z = 0.25 + 0.9 * Math.max(0, hand) + 0.75 * Math.max(0, -hand / 1.6);
    this.arms[0].o.rotation.z = 0.45 - 0.35 * this.guard;
    this.k.glow.value = near(this.k.glow.value, glow, 9, dt);
    this.k.blow.value.set(-e.vx * 0.003 * e.face - 0.03, 0, 0.02 * Math.sin(time * 2));
  }
}

/** She puffs herself up, spits, and thinks no more about it. */
class Toad extends Puppet {
  private trunk = this.part('toad_body');
  private jaw = this.part('toad_jaw', [0.22, 0.36, 0]);
  private arms = [-1, 1].map((s) => this.part('toad_arm', [0.28, 0.38, s * 0.36], this.body, s > 0));
  private legs = [-1, 1].map((s) => this.part('toad_leg', [-0.3, 0.32, s * 0.36], this.body, s > 0));
  private gape = 0;
  private puff = 0;
  constructor(p: Parts, paint: Paint, hue: string) {
    super(p, paint, hue);
    this.group.scale.setScalar(1.2);
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      jump = s === 'flee' ? clamp(Math.abs(e.vy) / 80) : 0;
    let gape = 0,
      puff = 0.03 * Math.sin(time * 2.2 + e.id),
      lean = 0;
    if (s === 'aim') {
      puff = 0.2 * ease(clamp(t / 30)) + 0.015 * Math.sin(t * 1.7);
      lean = 0.2 * ease(clamp(t / 30));
      gape = 0.18 * clamp((t - 18) / 14);
    } else if (s === 'strike') {
      puff = -0.08;
      lean = 0.05;
      gape = 0.75 * (1 - clamp((t - 6) / 12));
    } else if (s === 'flee') lean = clamp(e.vy / 130, -0.6, 0.6);
    else if (s === 'reel' || s === 'dead') {
      gape = 0.5;
      lean = 0.4 * Math.exp(-t * 0.05);
    }
    this.gape = near(this.gape, gape, s === 'strike' ? 40 : 14, dt);
    this.puff = near(this.puff, puff, 18, dt);
    this.jaw.rotation.z = -this.gape;
    this.jaw.scale.setScalar(1 + Math.max(0, this.puff) * 0.8);
    this.trunk.scale.set(1 + this.puff * 0.3, 1 + this.puff, 1 + this.puff);
    this.body.rotation.z = near(this.body.rotation.z, lean, 14, dt);
    for (const o of this.arms) o.rotation.z = -1.1 * jump;
    for (const o of this.legs) o.rotation.z = 1.3 * jump;
    this.k.glow.value = near(this.k.glow.value, s === 'aim' ? 2.6 : s === 'sleep' ? 0.4 : 1, 9, dt);
  }
}

const some = <T>(n: number, make: () => T) => Array.from({ length: n }, make);
export const brood = (p: Parts, paint: Paint): Company => ({
  cinder: some(4, () => new Cinder(p, paint, '#ff7a2c')),
  kite: some(2, () => new Kite(p, paint, '#ffb03c')),
  warden: some(2, () => new Warden(p, paint, '#ff8a3a')),
  toad: some(2, () => new Toad(p, paint, '#ff8a2c')),
  serpent: [new Worm(p, paint)],
});
