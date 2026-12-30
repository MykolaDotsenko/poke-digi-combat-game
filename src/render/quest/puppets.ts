import * as THREE from 'three/webgpu';
import type { Foe, FoeKind } from '../../quest';
import type { Lips } from '../../utter';
import { MM } from '../units';
import { mood, type Mood, type Parts } from './stuff';

/** Those who live in the meadows, put together from loose parts. A puppet only shows what its foe is doing; it decides nothing. */

const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (u: number) => u * u * (3 - 2 * u);
/** Brings `v` towards `to`, the same way at every frame rate. */
export const near = (v: number, to: number, rate: number, dt: number) => v + (to - v) * (1 - Math.exp(-rate * dt));

export type Paint = (k: Mood) => THREE.Material;
export abstract class Puppet {
  readonly group = new THREE.Group();
  /** leans, hops and turns; `group` only stands where the foe is */
  readonly body = new THREE.Group();
  readonly k: Mood;
  protected readonly mat: THREE.Material;
  /** what its own words make of it */ readonly lips: Lips = { open: 0, round: 0, weight: 0 };
  /** which of its heads speaks; -1 = none */ tongue = -1;
  /** whom it plays now */ id = -1;
  protected turn = 0;
  constructor(
    private readonly parts: Parts,
    paint: Paint,
    hue: string,
  ) {
    this.k = mood(hue);
    this.mat = paint(this.k);
    this.group.add(this.body);
    this.group.visible = false;
  }
  protected part(name: string, at: readonly [number, number, number] = [0, 0, 0], on: THREE.Object3D = this.body, mirror = false) {
    const m = new THREE.Mesh(this.parts.get(name)!, this.mat);
    m.position.set(...at);
    if (mirror) m.scale.z = -1;
    m.castShadow = m.receiveShadow = true;
    on.add(m);
    return m;
  }
  show(e: Foe, time: number, dt: number) {
    const fresh = this.id !== e.id;
    if (fresh) {
      this.id = e.id;
      this.turn = e.face > 0 ? 0 : 1;
      this.reset();
    }
    this.group.visible = true;
    this.group.position.set(e.x * MM, e.y * MM, 0);
    this.turn = near(this.turn, e.face > 0 ? 0 : 1, 9, dt);
    // a little towards whoever is looking at the screen
    this.group.rotation.y = -0.34 + this.turn * (Math.PI + 0.68);
    this.k.flash.value = Math.max(0, this.k.flash.value - dt * 6);
    this.k.gone.value = e.state === 'dead' ? clamp((e.t - 12) / 62) : 0;
    this.play(e, time, dt);
  }
  struck() {
    this.k.flash.value = 0.9;
  }
  hide() {
    this.group.visible = false;
    this.id = -1;
  }
  protected reset() {}
  protected abstract play(e: Foe, time: number, dt: number): void;
}

/** It rolls as far as it goes. */
class Roller extends Puppet {
  private ball = this.part('roller', [0, 0.52, 0]);
  protected play(e: Foe) {
    this.group.rotation.y = 0;
    this.ball.rotation.z = -(e.x * MM) / 0.5;
    this.ball.rotation.y = 0.4 * Math.sin(e.x * MM * 0.7);
    this.k.glow.value = e.state === 'sleep' ? 0.2 : 1;
    if (e.state === 'dead') this.body.scale.setScalar(1 + 0.5 * clamp(e.t / 30));
    else this.body.scale.setScalar(1);
  }
}

/** A scarecrow: one leg, two sleeves with sickles, and a head that turns first. */
class Straw extends Puppet {
  private trunk = this.part('straw_body');
  private head = this.part('straw_head', [0.02, 1.68, 0]);
  private arms = [-1, 1].map((s) => {
    const o = new THREE.Group();
    o.position.set(0, 1.42, s * 0.3);
    this.body.add(o);
    this.part('straw_arm', [0, 0, 0], o, s > 0);
    const hook = this.part('hook', [0, 0, s * 0.98], o, s > 0);
    return { o, hook, s };
  });
  private lean = 0;
  private swing = 0;
  private lit = 0;
  protected reset() {
    this.lean = this.swing = this.lit = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      awake = s !== 'sleep' && s !== 'dead';
    let lean = 0,
      spin = 0,
      drop = 0.02 * Math.sin(time * 1.7 + e.id),
      arms = 0.05 * Math.sin(time * 1.3 + e.id),
      nod = 0;
    if (s === 'sleep') {
      nod = -0.5;
      lean = -0.06;
    } else if (s === 'wake') {
      const u = clamp(t / 34);
      nod = -0.5 + 0.62 * ease(u) + 0.08 * Math.sin(t * 1.9) * (1 - u);
      drop = 0.25 * u;
      lean = 0.05 * Math.sin(t * 1.7) * (1 - u);
    } else if (s === 'roam') {
      const up = clamp(-e.vy / 72, -1, 1);
      lean = -0.17 * (e.vx ? 1 : 0.2) + 0.12 * up;
      drop = -0.28 - 0.5 * up * (e.vx ? 1 : 0);
      nod = 0.1 + 0.12 * up;
    } else if (s === 'aim') {
      const u = ease(clamp(t / 24));
      spin = 1.25 * u;
      lean = 0.13 * u;
      arms = 0.55 * u;
      drop = 0.1 + 0.03 * Math.sin(t * 2.6);
    } else if (s === 'strike') {
      spin = 1.25 - (TAU * 2 + 1.25) * ease(clamp(t / 19));
      drop = 0.12;
      lean = -0.1;
    } else if (s === 'rest') {
      spin = 0;
      lean = 0.16 * Math.sin(t * 0.32) * (1 - t / 48);
      nod = -0.25 + 0.2 * Math.sin(t * 0.5) * (1 - t / 48);
      drop = -0.75;
    } else if (s === 'reel') {
      lean = 0.42 * Math.exp(-t * 0.07) * Math.cos(t * 0.26);
      nod = 0.35 * Math.exp(-t * 0.08) * Math.cos(t * 0.3 + 0.6);
      drop = 0.5 * Math.exp(-t * 0.06);
    } else if (s === 'dead') {
      lean = 1.5 * ease(clamp(t / 16));
      drop = 0.8;
      nod = 0.5;
    }
    this.lean = s === 'reel' || s === 'dead' ? lean : near(this.lean, lean, 16, dt);
    this.swing = near(this.swing, drop, 13, dt);
    this.lit = near(this.lit, awake ? (s === 'aim' ? 2.3 : 1) : 0.03, 9, dt);
    this.k.glow.value = this.lit;
    this.body.rotation.set(0, spin, this.lean);
    const quick = clamp(Math.abs(e.vy) / 160);
    this.trunk.scale.set(1 - 0.05 * quick, 1 + 0.07 * quick, 1 - 0.05 * quick);
    this.head.rotation.set(s === 'sleep' ? 0.25 : 0, spin ? -spin * 0.25 : 0, nod);
    for (const a of this.arms) {
      a.o.rotation.set(a.s * this.swing, a.s * arms, 0);
      a.hook.rotation.set(0, 0, s === 'strike' ? 0 : -0.25 * Math.sin(time * 2 + a.s));
    }
    this.k.blow.value.set(-e.vx * 0.003, -e.vy * 0.0012, 0);
  }
}

/** Tin wings, a wire tail, and an eye for whatever shines. */
class Magpie extends Puppet {
  private tail = this.part('mag_tail', [-0.3, 0.3, 0]);
  private wings = [-1, 1].map((s) => ({ s, o: this.part('mag_wing', [0.06, 0.42, s * 0.09], this.body, s > 0) }));
  private tilt = 0;
  private beat = 0;
  constructor(p: Parts, paint: Paint, hue: string) {
    super(p, paint, hue);
    this.part('mag_body');
    this.group.scale.setScalar(1.12);
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      sit = s === 'sleep',
      down = s === 'strike' && e.vy < 0;
    const pitch = sit ? 0 : s === 'aim' ? 0.55 : clamp((e.vy / Math.max(60, Math.abs(e.vx) + 40)) * 0.8, -0.9, 0.7);
    this.tilt = near(this.tilt, s === 'reel' || s === 'dead' ? this.tilt + 0.4 : pitch, 10, dt);
    this.body.rotation.z = this.tilt;
    this.beat += dt * (s === 'aim' ? 30 : s === 'flee' ? 24 : 17);
    const open = sit ? -1.15 : down ? 0.62 : 0.12 + 0.75 * Math.sin(this.beat);
    for (const w of this.wings) {
      w.o.rotation.set(w.s * -open, w.s * (sit ? 1.1 : down ? 0.5 : 0.12 * Math.cos(this.beat)), 0);
    }
    this.tail.rotation.set(0, 0.1 * Math.sin(time * 3), sit ? -0.1 + 0.2 * Math.max(0, Math.sin(time * 2.1)) : 0.12 * Math.cos(this.beat));
    this.k.glow.value = s === 'aim' ? 2.4 : e.loot ? 1.7 : 1;
    this.group.position.y += sit ? 0 : 0.05 * Math.sin(this.beat);
    if (s === 'reel') this.group.rotation.x = 0.5 * Math.sin(t * 0.7);
    else this.group.rotation.x = 0;
  }
}

/** A hill that has got up. The shield is the lid of an old switch box, the grass is its own. */
class Mound extends Puppet {
  private trunk = this.part('mound_body');
  private shield = this.part('mound_shield', [0.86, 0.04, 0]);
  private paws = [-1, 1].map((s) => ({ s, o: this.part('mound_paw', [0.42, 0.42, s * 0.58], this.body, s > 0) }));
  private deep = 1;
  private rear = 0;
  protected reset() {
    this.deep = 1;
    this.rear = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      asleep = s === 'sleep';
    this.deep = near(this.deep, asleep ? 1 : 0, s === 'wake' ? 4 : 8, dt);
    let rear = 0.02 * Math.sin(time * 2),
      paw = 0;
    if (s === 'aim') {
      rear = 0.44 * ease(clamp(t / 26)) + 0.012 * Math.sin(t * 2.2);
      paw = 1.5 * ease(clamp(t / 24));
    } else if (s === 'strike') {
      rear = 0.44 - 0.62 * ease(clamp(t / 5));
      paw = 1.5 - 2.1 * ease(clamp(t / 5));
    } else if (s === 'rest') {
      rear = -0.13 + 0.04 * Math.sin(t * 0.16);
      paw = -0.3;
    } else if (s === 'reel') rear = 0.24 * Math.exp(-t * 0.06) * Math.cos(t * 0.2);
    else if (s === 'dead') rear = -0.1;
    this.rear = s === 'strike' || s === 'aim' ? rear : near(this.rear, rear, 12, dt);
    this.body.position.y = -1.18 * this.deep - (s === 'dead' ? 0.9 * clamp((t - 14) / 50) : 0);
    this.body.rotation.z = this.rear;
    if (s === 'wake') this.body.rotation.x = 0.05 * Math.sin(t * 1.4) * (1 - t / 40);
    else this.body.rotation.x = 0;
    const walk = s === 'roam' ? e.x * MM * 2.6 : 0,
      puff = 1 + 0.018 * Math.sin(time * 2.4 + e.id);
    this.trunk.scale.set(1, puff, puff);
    this.shield.position.x = 0.86 + (s === 'reel' ? 0.1 * Math.exp(-t * 0.1) : 0) - (s === 'strike' ? 0.06 : 0);
    this.shield.rotation.z = s === 'rest' ? -0.5 : near(this.shield.rotation.z, 0, 8, dt);
    for (const { s: side, o } of this.paws) {
      const a = Math.sin(walk + (side > 0 ? Math.PI : 0));
      o.rotation.z = paw + 0.45 * a;
      o.position.y = 0.42 + 0.08 * Math.max(0, a);
    }
    this.k.glow.value = asleep ? 0.05 : s === 'aim' ? 2.2 : 1;
  }
}

export type Company = Partial<Record<FoeKind, Puppet[]>>;
/** As many of every kind as can be on the screen at once. */
export const company = (p: Parts, paint: Paint): Company => ({
  roller: Array.from({ length: 5 }, () => new Roller(p, paint, '#ff6a4a')),
  straw: Array.from({ length: 3 }, () => new Straw(p, paint, '#ffb347')),
  magpie: Array.from({ length: 3 }, () => new Magpie(p, paint, '#7ad8ff')),
  mound: Array.from({ length: 2 }, () => new Mound(p, paint, '#7affc8')),
});
