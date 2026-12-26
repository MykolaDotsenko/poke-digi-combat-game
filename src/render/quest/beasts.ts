import * as THREE from 'three/webgpu';
import type { Foe } from '../../quest';
import { MM } from '../units';
import { Leshy } from './leshy';
import { Puppet, clamp, ease, near, type Company, type Paint } from './puppets';
import type { Parts } from './stuff';
import { dressed } from './works';

/** Those who live in the walking forest. Like the puppets of the meadows they only show what the rules decide. */

/** It looks like a seat, until the seat opens. */
class Stump extends Puppet {
  private trunk = this.part('stump_body');
  private lid = this.part('stump_lid', [-0.3, 0.6, 0]);
  private gape = 0;
  protected reset() {
    this.gape = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e;
    let gape = 0.03 + 0.03 * Math.sin(time * 1.4 + e.id),
      lean = 0,
      hop = 0,
      fast = 12;
    if (s === 'aim') {
      gape = 0.95 * ease(clamp(t / 20)) + 0.05 * Math.sin(t * 2.4);
      lean = 0.22 * ease(clamp(t / 22));
      fast = 30;
    } else if (s === 'strike') {
      gape = t < 7 ? 1.05 : 0;
      lean = 0.2 - 0.62 * ease(clamp(t / 8));
      hop = 0.55 * Math.sin(Math.PI * clamp(t / 11));
      fast = 60;
    } else if (s === 'rest') {
      gape = 0.1 * Math.abs(Math.sin(t * 0.35));
      lean = -0.24 + 0.05 * Math.sin(t * 0.5);
    } else if (s === 'reel' || s === 'dead') {
      gape = 0.5 + 0.3 * Math.sin(t * 0.8);
      lean = 0.4 * Math.exp(-t * 0.05) * Math.cos(t * 0.25);
    }
    this.gape = near(this.gape, gape, fast, dt);
    this.lid.rotation.z = this.gape;
    this.body.rotation.z = near(this.body.rotation.z, lean, fast, dt);
    this.body.position.y = hop;
    // roots cling to the ground and stretch when it jumps
    this.trunk.scale.set(1, 1 + hop * 0.14, 1);
    this.k.glow.value = near(this.k.glow.value, s === 'sleep' ? 0.06 : s === 'aim' ? 2.2 : 1, 9, dt);
  }
}

/** A small flame in a cup of leaves, and very pleased with itself. */
class Wisp extends Puppet {
  private flame = this.part('wisp', [0, 0.32, 0]);
  private cup = this.part('wisp_leaf', [0, 0.32, 0]);
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      hot = s === 'aim' ? 1 + 0.6 * ease(clamp(t / 24)) : s === 'strike' ? 1.5 : 1,
      lick = 1 + 0.07 * Math.sin(time * 13 + e.id) + 0.05 * Math.sin(time * 21);
    this.flame.scale.set(hot * (2 - lick), hot * lick, hot * (2 - lick));
    this.cup.rotation.y = time * (s === 'aim' ? 9 : 1.6);
    this.cup.scale.setScalar(s === 'aim' ? 0.86 : 1);
    this.body.rotation.z = near(this.body.rotation.z, s === 'strike' ? -0.9 : 0.12 * Math.sin(time * 1.9), 9, dt);
    this.k.glow.value = near(this.k.glow.value, s === 'aim' ? 2.6 : s === 'sleep' ? 0.5 : 1.3, 10, dt);
    this.k.blow.value.set(-e.vx * 0.004, 0.02, 0);
  }
}

/** It hangs head down by a thread of old wire and counts who passes. */
class Weaver extends Puppet {
  private trunk = this.part('weaver_body');
  private legs = [0, 1, 2, 3].flatMap((i) =>
    [-1, 1].map((s) => ({ i, s, o: this.part('weaver_leg', [0.22 - 0.16 * i, 0, s * -0.12], this.body) })),
  );
  private thread: THREE.Mesh;
  private pitch = -1.3;
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#9affdc');
    this.thread = new THREE.Mesh(dressed(new THREE.CylinderGeometry(0.012, 0.012, 9, 5).translate(0, 4.5, 0), 2, '#c8d4e0'), paint(this.k));
    this.group.add(this.thread);
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      down = s === 'rest' || (s === 'reel' && this.pitch > -0.6),
      falls = s === 'strike';
    this.pitch = near(this.pitch, down ? 0 : falls ? -1.5 : -1.25, falls ? 20 : 8, dt);
    this.body.position.y = 0.36 + (down ? 0.05 * Math.sin(time * 5) : 0.06 * Math.sin(time * 1.3 + e.id));
    this.body.rotation.set(s === 'sleep' ? 0.1 * Math.sin(time * 0.9 + e.id) : s === 'aim' ? 0.05 * Math.sin(t * 2.5) : 0, 0, this.pitch);
    this.trunk.scale.setScalar(1 + 0.02 * Math.sin(time * 2.6));
    for (const { i, s: side, o } of this.legs) {
      // spread wide before the fall, folded in it, planted after it
      const open = s === 'aim' ? 0.75 : falls ? -0.5 : down ? -0.12 : 0.15,
        step = down ? 0.12 * Math.sin(time * 6 + i * 1.7 + side) : 0.08 * Math.sin(time * 1.7 + i + side),
        fan = (1.5 - i) * 0.42;
      o.rotation.set(side * (open + step), side > 0 ? fan : Math.PI - fan, 0, 'YXZ');
      if (side < 0) o.rotation.x = open + step;
    }
    this.thread.visible = s !== 'dead';
    this.thread.position.y = 0.5;
    this.k.glow.value = near(this.k.glow.value, s === 'aim' ? 2.8 : 1, 10, dt);
  }
}

/** Slow to begin, and slower to stop. */
class Boar extends Puppet {
  private trunk = this.part('boar_body');
  private head = this.part('boar_head', [0.55, 0.92, 0]);
  private legs = [
    [0.42, 0.22, 0],
    [0.42, -0.22, Math.PI],
    [-0.55, 0.22, Math.PI * 0.9],
    [-0.55, -0.22, Math.PI * 1.9],
  ].map(([x, z, at]) => ({ o: this.part('boar_leg', [x, 0.7, z]), at, x }));
  private nod = 0;
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      run = s === 'strike',
      gait = run ? e.x * MM * 3.1 : s === 'roam' && e.vx ? e.x * MM * 4 : 0;
    let nod = 0.05 * Math.sin(time * 1.6 + e.id),
      lean = 0,
      drop = 0,
      paw = 0;
    if (s === 'aim') {
      nod = -0.42;
      lean = -0.07 - 0.03 * Math.sin(t * 0.5);
      paw = Math.max(0, Math.sin(t * 0.42)) * 0.9;
    } else if (run) {
      nod = -0.36 + 0.05 * Math.sin(gait);
      lean = -0.06 + 0.07 * Math.sin(gait);
      drop = 0.05 * Math.abs(Math.sin(gait));
    } else if (s === 'rest') nod = 0.12 + 0.08 * Math.sin(t * 0.4);
    else if (s === 'reel') {
      nod = 0.25 * Math.sin(t * 0.5) * Math.exp(-t * 0.02);
      lean = 0.12 * Math.exp(-t * 0.05);
      drop = -0.12;
    } else if (s === 'dead') {
      lean = 0.05;
      drop = -0.4 * ease(clamp(t / 20));
    }
    this.nod = near(this.nod, nod, 14, dt);
    this.head.rotation.set(s === 'reel' ? 0.35 * Math.sin(t * 0.45) * Math.exp(-t * 0.015) : 0, 0, this.nod);
    this.body.rotation.z = near(this.body.rotation.z, lean, 14, dt);
    this.body.position.y = near(this.body.position.y, drop, 18, dt);
    this.trunk.scale.set(1, 1 + 0.014 * Math.sin(time * (run ? 14 : 2.4)), 1 + 0.014 * Math.sin(time * 2.4));
    for (const { o, at, x } of this.legs) o.rotation.z = gait ? 0.62 * Math.sin(gait + at) : x > 0 && at === 0 ? paw : 0;
    this.k.glow.value = near(this.k.glow.value, s === 'aim' ? 2.6 : run ? 1.8 : 0.9, 9, dt);
  }
}

const some = <T>(n: number, make: () => T) => Array.from({ length: n }, make);
export const herd = (p: Parts, paint: Paint): Company => ({
  stump: some(3, () => new Stump(p, paint, '#ffb43c')),
  wisp: some(3, () => new Wisp(p, paint, '#7affe8')),
  weaver: some(3, () => new Weaver(p, paint)),
  boar: some(3, () => new Boar(p, paint, '#ff8a3c')),
  leshy: [new Leshy(p, paint)],
});
