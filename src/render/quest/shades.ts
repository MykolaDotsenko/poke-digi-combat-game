import * as THREE from 'three/webgpu';
import { loose } from '../light';
import type { Foe } from '../../quest';
import { FLOOD, GATHER } from '../../quest/shadow';
import { umbral, type Dials, type Wolves } from './gloom';
import { Puppet, clamp, ease, near, type Company, type Paint } from './puppets';
import type { Parts } from './stuff';

/** Those who are left under the roots: a mare's head, a moth of ash, a root with fingers, and shadows that have wolves' shapes. */

type N = any;
/** How brightly the howl rings now; the country tells it to everybody who is made of shadow. */
export interface Light {
  lit: number;
  /** seconds since the great one has found peace, or -1 */ freed: number;
}

/** Only the head. The mane goes on galloping behind it. */
class Mare extends Puppet {
  private head = this.part('mare_head', [0, 0.52, 0]);
  private jaw = this.part('mare_jaw', [0, 0.52, 0]);
  private mane = this.part('mare_mane', [0, 0.52, 0]);
  private tilt = 0;
  private gape = 0;
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      run = s === 'strike',
      air = clamp((e.vy ?? 0) / 60, -1, 1);
    let tilt = 0.08 * Math.sin(time * 1.4 + e.id),
      gape = 0.06 + 0.05 * Math.sin(time * 1.7 + e.id),
      roll = 0,
      up = 0.06 * Math.sin(time * 1.8 + e.id),
      fast = 9;
    if (s === 'sleep') {
      tilt = -0.32;
      gape = 0.02;
      up = -0.06;
    } else if (s === 'wake') {
      // it neighs, and stamps with hoofs it has not got
      tilt = 0.55 * ease(clamp(t / 22)) + 0.05 * Math.sin(t * 1.2);
      gape = 0.5 * ease(clamp(t / 18));
      up = 0.22 * Math.abs(Math.sin(t * 0.32));
      fast = 22;
    } else if (run) {
      tilt = -0.12 + air * 0.3;
      gape = 0.22 + 0.1 * Math.sin(t * 0.5);
      up = 0.02;
      fast = 24;
    } else if (s === 'rest') {
      roll = 1.15 * ease(clamp(t / 12)) * (1 - ease(clamp((t - 56) / 14)));
      gape = 0.16 + 0.1 * Math.abs(Math.sin(t * 0.18));
      up = -0.1;
    } else if (s === 'reel' || s === 'dead') {
      tilt = 0.5 * Math.cos(t * 0.24) * Math.exp(-t * 0.02);
      gape = 0.4;
    }
    this.tilt = near(this.tilt, tilt, fast, dt);
    this.gape = near(this.gape, gape, fast, dt);
    this.body.rotation.z = this.tilt;
    this.body.rotation.x = near(this.body.rotation.x, roll, 12, dt);
    this.body.position.y = near(this.body.position.y, up, 14, dt);
    this.body.scale.setScalar(1.12);
    this.jaw.rotation.z = -this.gape;
    this.mane.rotation.z = -0.06 * air;
    this.k.blow.value.set(run ? -0.5 : -0.06, (run ? 0.12 : 0.02) - air * 0.3, 0.1 * Math.sin(time * 3));
    this.k.glow.value = near(this.k.glow.value, s === 'sleep' ? 0.12 : s === 'rest' ? 0.35 : run ? 2 : 1.1, 8, dt);
    this.head.scale.y = 1 + 0.03 * air;
  }
}

/** Four wings of ash and two eyes. */
class Moth extends Puppet {
  private trunk = this.part('moth_body');
  private wings = [1, -1].map((s) => {
    const o = this.part('moth_wing', [0, 0.03, 0]);
    o.scale.z = s;
    return { o, s };
  });
  private lean = 0;
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      dive = s === 'strike',
      beat = s === 'aim' ? 26 : dive ? 6 : s === 'reel' ? 34 : 13,
      a = dive ? 1.05 + 0.1 * Math.sin(time * 40) : 0.28 + 0.75 * Math.sin(time * beat + e.id * 1.7);
    for (const { o, s: side } of this.wings) o.rotation.x = -a * side;
    const lean = dive ? -0.95 : s === 'aim' ? 0.5 * ease(clamp(t / 20)) : s === 'reel' ? t * 0.35 : 0.16 + 0.1 * Math.sin(time * 1.3);
    this.lean = near(this.lean, lean, 14, dt);
    this.body.rotation.z = this.lean;
    this.body.position.y = 0.32 + (dive ? 0 : 0.06 * Math.sin(time * beat + e.id * 1.7 + 2));
    this.body.scale.setScalar(1.15);
    this.trunk.scale.y = 1 + 0.03 * Math.sin(time * 5);
    this.k.glow.value = near(this.k.glow.value, s === 'aim' ? 3 : dive ? 2.6 : s === 'sleep' ? 0.2 : 0.8, 9, dt);
  }
}

/** Five fingers and a palm. Under the ground it is only a crack that comes nearer. */
class Hand extends Puppet {
  private arm = new THREE.Group();
  private fingers = [-1.6, -0.75, 0.1, 0.95, 2.05].map((a, i) => {
    const o = new THREE.Group(),
      thumb = i === 4;
    // four of them stand in a row across the palm, the thumb faces them
    o.position.set(thumb ? 0.16 : -0.02, thumb ? 0.5 : 0.78, thumb ? 0.3 : (i - 1.5) * 0.17);
    this.arm.add(o);
    this.part('hand_finger', [0, 0, 0], o);
    const tip = this.part('hand_tip', [0, 0.44, 0], o);
    o.scale.setScalar(thumb ? 0.82 : [0.86, 1.02, 1.0, 0.84][i]);
    return { o, tip, a, i };
  });
  private up = 0;
  private fist = 0;
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#8affea');
    this.part('hand_palm', [0, 0, 0], this.arm);
    this.body.add(this.arm);
  }
  protected reset() {
    this.up = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e;
    let up = 0,
      fist = 0.35,
      shake = 0,
      fast = 10;
    if (s === 'aim') {
      // the tips of the fingers feel for him first
      up = 0.24 + 0.08 * Math.sin(t * 0.5);
      fist = 0.1;
      shake = 0.03;
    } else if (s === 'strike') {
      up = 1.08;
      fist = t < 6 ? -0.25 : 1.15;
      fast = 30;
    } else if (s === 'rest') {
      up = 0.96;
      fist = 1.0 + 0.12 * Math.sin(t * 0.22);
    } else if (s === 'reel' || s === 'dead') {
      up = 0.9;
      fist = -0.2 + 0.3 * Math.sin(t * 0.5);
      shake = 0.06;
    } else if (s === 'sink') up = 0;
    this.up = near(this.up, up, fast, dt);
    this.fist = near(this.fist, fist, fast, dt);
    this.group.visible = this.up > 0.02;
    this.arm.position.set(shake * Math.sin(time * 34), -1.95 * (1 - this.up), 0);
    this.arm.rotation.z = -0.1 * this.fist + shake * Math.sin(time * 27);
    this.body.scale.setScalar(1.1);
    for (const { o, tip, i } of this.fingers) {
      const way = i === 4 ? 1 : -1,
        own = 0.09 * Math.sin(time * 2.1 + i * 1.3);
      o.rotation.set(i === 4 ? 0.5 : (i - 1.5) * 0.16 * (1 - clamp(this.fist)), 0, way * (0.12 + 0.75 * this.fist + own));
      tip.rotation.z = way * (0.15 + 0.95 * Math.max(-0.1, this.fist) + own);
    }
    this.k.glow.value = near(this.k.glow.value, s === 'aim' || s === 'strike' ? 2.4 : 0.8, 9, dt);
  }
}

/** A shape cut out of the dark. What it is made of depends on the light. */
abstract class Night extends Puppet {
  protected readonly ink: Dials;
  protected readonly skin: THREE.Mesh;
  constructor(
    p: Parts,
    paint: Paint,
    protected readonly herd: Wolves,
    protected readonly light: Light,
    t: N,
    seed: number,
  ) {
    super(p, paint, '#7a5aff');
    const m = umbral(t, seed);
    this.ink = m.userData;
    this.skin = loose(new THREE.Mesh(herd.run, m));
    this.skin.castShadow = true;
    this.skin.frustumCulled = false;
    this.body.add(this.skin);
  }
  /** Which row of moments, which of them, how many leaps to a metre. */
  protected take(row: keyof Wolves, hold: number, pace = 1.9) {
    this.skin.geometry = this.herd[row];
    this.ink.hold.value = hold;
    this.ink.pace.value = pace;
  }
  protected readonly flash = (dt: number) => {
    this.ink.flash.value = this.k.flash.value;
    this.k.flash.value = Math.max(0, this.k.flash.value - dt * 2);
  };
}

const UMBRA = 1.12;
/** One of the pack, or so it would like one to think. */
class Umbra extends Night {
  private flat = 0;
  private pitch = 0;
  private hold = 2;
  protected reset() {
    this.flat = 0;
  }
  protected play(e: Foe, _time: number, dt: number) {
    const { state: s, t } = e,
      { ink, light } = this,
      firm = light.lit,
      runs = s === 'sweep' || (s === 'roam' && Math.abs(e.vx) > 5);
    let flat = 1,
      pitch = 0,
      gone = 0.02;
    if (s === 'sleep') {
      // a stain on the ground with two eyes
      flat = 0.2;
      gone = 0.3;
    } else if (s === 'wake') {
      flat = 0.2 + 0.8 * ease(clamp(t / 30));
      gone = 0.3 * (1 - clamp(t / 30));
    } else if (s === 'strike') pitch = clamp(e.vy / 190, -0.5, 0.5);
    else if (s === 'aim') pitch = -0.08;
    else if (s === 'reel') pitch = 0.3 * Math.exp(-t * 0.06);
    else if (s === 'dead') gone = clamp(t / 34);
    const hold = runs ? -1 : s === 'aim' ? 0.05 : s === 'strike' ? 1 : s === 'reel' ? 0.3 : 2;
    // out of a run it falls into a moment at once; from moment to moment it passes smoothly
    this.hold = hold < 0 || this.hold < 0 ? hold : near(this.hold, hold, s === 'strike' ? 18 : 9, dt);
    this.take('run', this.hold);
    this.flat = near(this.flat, flat, 14, dt);
    this.pitch = near(this.pitch, pitch, 12, dt);
    this.body.scale.set(UMBRA * (1.25 - 0.25 * this.flat), UMBRA * this.flat, UMBRA * (1.4 - 0.4 * this.flat));
    this.body.rotation.z = this.pitch;
    ink.firm.value = near(ink.firm.value, firm, 9, dt);
    ink.gone.value = gone;
    this.flash(dt);
  }
}

/** Metres of its size at each of the three tempers. */
const GROWN = [2.05, 2.4, 2.8] as const;
/** The shadow the thief has left. It has the outline of whoever is missed most. */
export class Shade extends Night {
  private size = GROWN[0] as number;
  private row: keyof Wolves = 'run';
  private hold = 2;
  private flat = 0;
  private pitch = 0;
  private fed = 0;
  /** where its mouth is, metres of the picture */ readonly mouth = new THREE.Vector3();
  protected reset() {
    this.flat = 0;
    this.row = 'run';
    this.hold = 2;
    this.size = GROWN[0];
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      { ink } = this,
      moves = s === 'sweep' || (s === 'drift' && Math.abs(e.vx) > 6),
      choke = s === 'choke',
      done = s === 'kneel';
    // the pose: a row of moments and a place in it
    let row: keyof Wolves = 'run',
      hold = 2,
      flat = 1,
      pitch = 0,
      gone = 0,
      fed = 0,
      shake = 0,
      grown: number = GROWN[e.head ?? 0];
    if (moves) hold = -1;
    else if (s === 'sleep') {
      flat = 0.06;
      gone = 0.35;
    } else if (s === 'wake' || s === 'swap') {
      flat = s === 'swap' ? 1 : 0.06 + 0.94 * ease(clamp(t / 52));
      gone = s === 'swap' ? 0.28 * Math.sin(Math.PI * clamp(t / 40)) : 0.35 * (1 - clamp(t / 50));
      row = 'call';
      hold = t > 48 && t < 92 ? 0 : 2;
      shake = t > 50 && t < 90 ? 0.012 : 0;
    } else if (s === 'aim' || s === 'lift') {
      hold = 0;
      pitch = -0.05;
      shake = s === 'aim' && t > 24 ? 0.014 : 0;
    } else if (s === 'strike') {
      hold = 1;
      pitch = clamp(e.vy / 330, -0.62, 0.5);
    } else if (s === 'inhale' || s === 'blaze' || choke) {
      row = 'call';
      hold = 1;
      fed = s === 'inhale' ? clamp(t / GATHER) : s === 'blaze' ? 1 - clamp(t / FLOOD) : 0.9 * (1 - clamp((t - 60) / 120));
      pitch = s === 'inhale' ? 0.1 * Math.sin(t * 0.08) : s === 'blaze' ? -0.06 : 0.07 * Math.sin(t * 0.3);
      shake = choke ? 0.02 : 0.012 * fed;
    } else if (s === 'call' || s === 'hail') {
      row = 'call';
      hold = 0;
      shake = 0.008;
    } else if (done) {
      row = 'end';
      hold = 1;
      // beside a fire it needs nobody's size any more
      const rest = ease(clamp(this.light.freed / 2.6));
      flat = 1 - 0.3 * rest;
      gone = 0.1 * rest;
      grown -= (grown - 0.5) * rest;
    }
    // it speaks with the jaws of whoever it has borrowed them from
    if (row === 'call' ? hold === 2 : row === 'run' && s === 'drift' && !moves && this.lips.open > 0.05) {
      row = 'call';
      hold = 2 - 0.6 * this.lips.open;
    } else if (done) hold = 1 - 0.45 * this.lips.open;
    if (row !== this.row) {
      // the rows meet where the wolf only stands: first back to that moment, then over
      const stand = this.row === 'end' ? 0 : 2;
      if (this.hold >= 0 && Math.abs(this.hold - stand) > 0.06) {
        this.hold = near(this.hold, stand, 26, dt);
        if (Math.abs(this.hold - stand) <= 0.06) this.hold = stand;
      } else {
        this.row = row;
        this.hold = row === 'end' ? 0 : 2;
      }
    } else if (hold < 0 || this.hold < 0) this.hold = hold;
    else this.hold = near(this.hold, hold, s === 'strike' || this.lips.open ? 20 : 8, dt);
    this.size = near(this.size, grown, done ? 5 : 1.6, dt);
    this.flat = near(this.flat, flat, 12, dt);
    this.pitch = near(this.pitch, pitch, 11, dt);
    this.fed = near(this.fed, fed, 8, dt);
    const { size } = this;
    this.take(this.row, this.hold, 1.9 / size);
    this.body.scale.set(size * (1.3 - 0.3 * this.flat), size * this.flat, size);
    this.body.rotation.z = this.pitch;
    this.body.position.set(shake * size * Math.sin(t * 2.3), Math.max(0, this.pitch) * 0.2 + shake * Math.sin(t * 1.7), 0);
    ink.firm.value = near(ink.firm.value, choke ? 1 : done ? 0.35 : this.light.lit * 0.75, 7, dt);
    ink.gone.value = gone + 0.015 * Math.sin(time * 1.3);
    ink.fed.value = this.fed + 0.3 * this.lips.open;
    this.flash(dt);
    this.body.localToWorld(this.mouth.set(0.86, s === 'inhale' || s === 'blaze' ? 0.72 : 0.95, 0));
  }
  hide() {
    super.hide();
    this.flat = 0;
  }
}

/** Where a wolf of the real pack stands, metres from the middle of the field, how far behind the way, and its size. The last one is the old leader. */
export const PACK = [
  [-11.5, -5.6, 1],
  [-8.2, -7.4, 1.05],
  [-4.6, -6.2, 0.96],
  [4.9, -6.6, 1.02],
  [8.4, -7.6, 0.98],
  [11.8, -5.4, 1.06],
  [0.4, -4.4, 1.36],
] as const;

export const residents = (p: Parts, paint: Paint, herd: Wolves, light: Light, t: N): Company => ({
  umbra: Array.from({ length: 7 }, (_, i) => new Umbra(p, paint, herd, light, t, 3 + i * 1.7)),
  mare: [0, 1].map(() => new Mare(p, paint, '#9af4ff')),
  moth: [0, 1, 2].map(() => new Moth(p, paint, '#ffb84a')),
  hand: [0, 1].map(() => new Hand(p, paint)),
  shadow: [new Shade(p, paint, herd, light, t, 1)],
});
