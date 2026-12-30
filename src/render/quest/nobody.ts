import * as THREE from 'three/webgpu';
import type { Foe } from '../../quest';
import { BREATH, LEAN, SLEEVE } from '../../quest/cloak';
import { MM } from '../units';
import { nightly } from './heights';
import { Puppet, clamp, ease, near, type Paint } from './puppets';
import { mood, type Mood, type Parts } from './stuff';

/** The one nobody made room for: a cloak that floats, a night inside it, two very long hands. When he has had enough, he is the whole sky. */

type N = any;
type V3 = readonly [number, number, number];
/** What the country knows and he does not. */
export interface Company13 {
  /** the great hearth, metres of the picture */ fire: V3;
  /** seconds since he has knelt, or -1 */ freed: number;
  /** which end the story has had */ end: string;
}
const UP = new THREE.Vector3(1, 0, 0),
  SIZE = 1.28;

/** An arm: a sleeve as long as it has to be and a hand at its end. */
class Arm {
  readonly sleeve: THREE.Mesh;
  readonly hand: THREE.Mesh;
  readonly at = new THREE.Vector3();
  private d = new THREE.Vector3();
  constructor(
    part: (name: string, on: THREE.Object3D) => THREE.Mesh,
    on: THREE.Object3D,
    readonly side: 1 | -1,
    private readonly thick: number,
  ) {
    this.sleeve = part('cloak_sleeve', on);
    this.hand = part('cloak_hand', on);
  }
  /** From the shoulder to the wrist. `turn` = the palm, `soon` = how quickly the hand gets there. */
  reach(from: THREE.Vector3, to: V3, soon: number, dt: number, turn: readonly [number, number, number], size = 1) {
    this.at.set(near(this.at.x, to[0], soon, dt), near(this.at.y, to[1], soon, dt), near(this.at.z, to[2], soon, dt));
    const long = Math.max(0.2, this.d.copy(this.at).sub(from).length());
    this.sleeve.position.copy(from);
    this.sleeve.quaternion.setFromUnitVectors(UP, this.d.divideScalar(long));
    this.sleeve.scale.set(long + this.thick * 0.07, this.thick, this.thick * this.side);
    this.hand.position.copy(this.at);
    this.hand.rotation.set(turn[0], turn[1], turn[2], 'YXZ');
    this.hand.scale.set(size, size, size * this.side);
  }
}

export class Nobody extends Puppet {
  /** as he usually is */ private man = new THREE.Group();
  private hood = new THREE.Group();
  private arms: [Arm, Arm];
  /** as large as the night; stands in the picture, not where he is struck */ readonly giant = new THREE.Group();
  private bust = new THREE.Group();
  private face = new THREE.Group();
  private neck: THREE.Mesh;
  private paws: [Arm, Arm];
  private readonly sky: ReturnType<typeof nightly>;
  private fold = 1;
  private lean = 0;
  private bow = 0;
  private big = 0;
  private from = new THREE.Vector3();
  /** which hand strikes now */ private paw: 0 | 1 = 0;
  private seat = 0;
  constructor(
    p: Parts,
    paint: Paint,
    t: N,
    private readonly table: Company13,
  ) {
    super(p, paint, '#9ab4ff');
    this.sky = nightly(t);
    const inner = (on: THREE.Object3D) => {
      const o = new THREE.Mesh(p.get('cloak_inside')!, this.sky.m);
      on.add(o);
      return o;
    };
    const loose = (name: string, on: THREE.Object3D) => this.part(name, [0, 0, 0], on);
    loose('cloak_robe', this.man);
    inner(this.man);
    this.hood.position.set(0.02, 2.1, 0);
    loose('cloak_hood', this.hood);
    loose('cloak_eyes', this.hood);
    this.man.add(this.hood);
    this.arms = [new Arm(loose, this.man, 1, 1), new Arm(loose, this.man, -1, 1)];
    this.body.add(this.man);
    // ---- the great one looks at whoever looks at the picture ----
    loose('cloak_robe', this.bust);
    inner(this.bust);
    this.bust.rotation.y = -Math.PI / 2;
    loose('cloak_hood', this.face);
    loose('cloak_eyes', this.face);
    this.neck = loose('cloak_sleeve', this.giant);
    this.paws = [new Arm(loose, this.giant, 1, 5.6), new Arm(loose, this.giant, -1, 5.6)];
    this.giant.add(this.bust, this.face);
    this.giant.visible = false;
    this.giant.traverse((o) => (o.castShadow = false));
  }
  protected reset() {
    this.fold = 0;
    this.big = this.seat = this.lean = this.bow = 0;
  }
  hide() {
    super.hide();
    this.giant.visible = false;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { sky, table } = this,
      done = e.state === 'kneel',
      grand = e.head === 2 && !done;
    this.big = near(this.big, grand ? 1 : 0, grand ? 1.7 : 3, dt);
    sky.flash.value = this.k.flash.value;
    sky.warm.value = near(sky.warm.value, done && table.freed >= 0 && table.end === 'seat' ? 1 : 0, 0.8, dt);
    // from the small one to the great one he goes as smoke
    this.k.gone.value = sky.gone.value = 0;
    this.giant.visible = this.big > 0.03;
    this.man.visible = this.big < 0.5;
    if (this.giant.visible) this.loom(e, time, dt);
    if (this.man.visible) this.stand(e, time, dt);
    this.k.glow.value = near(
      this.k.glow.value,
      e.state === 'sleep' ? 0.4 : done ? 0.8 : e.state === 'aim' || e.state === 'stomp' || e.state === 'inhale' ? 3 : 1.6,
      6,
      dt,
    );
  }
  private stand(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      { sky, table } = this,
      done = s === 'kneel';
    let fold = 1,
      lean = 0,
      bow = 0.06 * Math.sin(time * 0.9),
      gone = this.big * 2,
      high = 0.16 + 0.07 * Math.sin(time * 1.3),
      right: V3 = [0.42, 0.95, 0.42],
      left: V3 = [0.42, 0.95, -0.42],
      soon = 7,
      turn = -1.1;
    if (s === 'sleep') {
      gone = 0.25;
      bow = -0.25;
    } else if (s === 'wake' || s === 'swap') {
      fold = s === 'wake' ? 0.25 + 0.75 * ease(clamp(t / 44)) : 1;
      const u = Math.sin(Math.PI * clamp(t / 84));
      right = [0.3 + 0.2 * u, 1.1 + 0.9 * u, 0.5 + 0.8 * u];
      left = [0.3 + 0.2 * u, 1.1 + 0.9 * u, -0.5 - 0.8 * u];
      turn = -1.1 + 1.6 * u;
      if (e.head === 2) gone = clamp(t / 60);
    } else if (s === 'aim') {
      const u = ease(clamp(t / 30));
      lean = 0.28 * u;
      right = [-0.7 * u, 1.5 + 0.35 * u, 0.55];
      left = [0.6, 1.2, -0.3];
      turn = 0.4;
    } else if (s === 'reap') {
      // the sleeve runs along the ground as far as the rules say
      const far = Math.min(SLEEVE, t * 520) * MM * (t > 16 ? 1 - ease(clamp((t - 16) / 10)) : 1);
      lean = -0.34;
      // he leans, the hand does not: it goes straight along the ground
      right = this.upright(Math.max(0.6, far - 0.55), 0.3, 0.1);
      soon = 40;
      turn = 0;
    } else if (s === 'sink') {
      fold = 1 - ease(clamp((t - 4) / 26));
      gone = clamp((t - 10) / 26);
    } else if (s === 'call' || s === 'hail') {
      const u = ease(clamp(s === 'call' ? t / 28 : 1));
      lean = 0.16 * u;
      bow = 0.35 * u;
      right = [0.25, 1 + 1.9 * u, 0.6 + 0.2 * Math.sin(time * 6)];
      left = [0.25, 1 + 1.9 * u, -0.6 - 0.2 * Math.sin(time * 6 + 1)];
      turn = 1.2;
    } else if (s === 'lift') {
      // both hands round the fire, and the hood over it
      const u = ease(clamp(t / (LEAN * 0.7)));
      lean = -0.62 * u;
      bow = -0.3 * u;
      right = this.upright(0.7 + 1.5 * u, 1.3 + 0.4 * u, 0.6 - 0.1 * u);
      left = this.upright(0.7 + 1.5 * u, 1.3 + 0.4 * u, -0.6 + 0.1 * u);
      turn = 0.5 * u;
    } else if (s === 'choke' || s === 'reel') {
      lean = 0.22 + 0.1 * Math.sin(t * 0.24);
      bow = 0.3 + 0.12 * Math.sin(t * 0.5);
      high = 0.04;
      // he shields his eyes: it is too bright for whoever has stood in the dark so long
      right = [0.42, 1.95, 0.16];
      left = [0.4, 1.75, -0.2];
      turn = 1.3;
    } else if (s === 'rest') {
      lean = -0.12;
      bow = -0.34 + 0.05 * Math.sin(t * 0.2);
      high = 0.05;
      right = [0.3, 0.72, 0.4];
      left = [0.3, 0.72, -0.4];
    } else if (done) {
      const seated = table.freed >= 0 && table.end === 'seat',
        sent = table.freed >= 0 && table.end === 'away';
      this.seat = near(this.seat, seated ? 1 : 0, 1.4, dt);
      fold = 0.66 + 0.02 * Math.sin(time * 1.1);
      high = 0;
      bow = -0.3 + 0.28 * this.seat + 0.03 * Math.sin(time);
      lean = -0.1;
      right = [0.55 + 0.25 * this.seat, 1.02, 0.24];
      left = [0.55 + 0.25 * this.seat, 1.02, -0.24];
      turn = -0.35 + 0.35 * this.seat;
      if (sent) gone = clamp(table.freed / 1.8);
    }
    this.fold = near(this.fold, fold, s === 'sink' ? 30 : 9, dt);
    this.lean = near(this.lean, lean, s === 'reap' ? 26 : 9, dt);
    this.bow = near(this.bow, bow, 7, dt);
    const { fold: f } = this;
    this.man.position.set(0, high, 0);
    this.man.rotation.z = this.lean;
    // a little towards whoever looks, or nobody would ever see the two lights and the stars
    this.body.rotation.y = -0.62 * (1 - 0.8 * clamp((this.arms[0].at.x - 0.8) / 2)) * Math.cos(this.group.rotation.y);
    this.man.scale.set(SIZE * (0.45 + 0.55 * f), SIZE * Math.max(0.05, f), SIZE * (0.45 + 0.55 * f));
    this.hood.rotation.z = this.bow - 0.1 * this.lips.open + 0.06 * this.lips.weight;
    const wrist: readonly [number, number, number] = [0, 0, turn];
    this.from.set(0.04, 1.86, 0.2);
    this.arms[0].reach(this.from, right, soon, dt, wrist, 1.15);
    this.from.set(0.04, 1.86, -0.2);
    this.arms[1].reach(this.from, left, soon, dt, wrist, 1.15);
    this.k.blow.value.set(
      s === 'reap' ? -0.5 : -0.12 - clamp(Math.abs(e.vx) / 90) * 0.35 * Math.sign(e.vx * e.face || 1),
      0.03,
      0.12 * Math.sin(time * 1.1),
    );
    this.k.gone.value = Math.max(this.k.gone.value, clamp(gone));
    sky.gone.value = Math.max(sky.gone.value, clamp(gone));
  }
  /** A place metres before him and above the ground, whichever way he leans. */
  private upright(x: number, y: number, z: number): V3 {
    const c = Math.cos(this.lean) / SIZE,
      s = Math.sin(this.lean) / SIZE;
    return [x * c + y * s, y * c - x * s, z];
  }
  /** He stands behind the field, and only his hands and his face come down to it. */
  private loom(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      { fire } = this.table,
      ground = e.y * MM,
      x = e.x * MM,
      cx = near(this.bust.position.x || fire[0], fire[0] + (x - fire[0]) * 0.3, 2, dt),
      low = ground - 2.6 - (1 - this.big) * 9,
      shoulders = low + 8.1,
      open = s === 'choke' || s === 'rest';
    this.giant.position.set(0, 0, 0);
    this.bust.position.set(cx, low + 0.12 * Math.sin(time * 0.8), -8.6);
    this.bust.scale.setScalar(4.3);
    this.bust.rotation.x = 0;
    // ---- the face ----
    let fx = cx,
      fy = shoulders + 0.9,
      fz = -7.7,
      size = 4.1,
      nod = -0.18 + 0.04 * Math.sin(time),
      soon = 3;
    if (open) {
      // now one can reach him
      fx = x;
      fy = ground + 0.35 + (s === 'choke' ? 0.12 * Math.sin(t * 0.4) : 0);
      fz = -0.75;
      size = 3.6;
      nod = s === 'choke' ? -0.26 : -0.32;
      soon = 5.5;
    } else if (s === 'inhale' || s === 'blaze') {
      const u = s === 'inhale' ? clamp(t / BREATH) : 1;
      fx = fire[0];
      fy = ground + 2.2 + 1.2 * u;
      fz = -4.6;
      nod = s === 'inhale' ? -0.3 + 0.2 * u : -0.05;
      soon = s === 'blaze' ? 9 : 2.6;
    }
    this.face.position.set(
      near(this.face.position.x || cx, fx, soon, dt),
      near(this.face.position.y || fy, fy, soon, dt),
      near(this.face.position.z || fz, fz, soon, dt),
    );
    this.face.scale.setScalar(size);
    this.face.rotation.set(0, -Math.PI / 2 + clamp((x - this.face.position.x) * 0.05, -0.2, 0.2), nod - 0.05 * this.lips.open, 'YXZ');
    this.from.set(cx, shoulders - 0.4, -8.4);
    const d = this.face.position.clone().sub(this.from),
      long = Math.max(0.3, d.length());
    this.neck.position.copy(this.from);
    this.neck.quaternion.setFromUnitVectors(UP, d.divideScalar(long));
    this.neck.scale.set(long, 4.6, 4.6);
    // ---- the hands ----
    const strikes = s === 'stomp' || s === 'strike' || s === 'stride' || s === 'sweep';
    if ((s === 'stomp' || s === 'stride') && t < 3) this.paw = x > cx ? 0 : 1;
    this.paws.forEach((a, i) => {
      const side = i ? -1 : 1;
      let to: V3 = [cx + side * 6.4, ground + 1.7 + 0.25 * Math.sin(time * 1.1 + i), -4.4],
        turn: readonly [number, number, number] = [0, -Math.PI / 2 - side * 0.2, -0.35],
        fast = 4;
      if (strikes && i === this.paw) {
        if (s === 'stomp') {
          to = [x, ground + 5.2 + 0.5 * clamp((t - 40) / 18), -1.4];
          turn = [0, -Math.PI / 2, 0.35];
          fast = 9;
        } else if (s === 'strike') {
          to = [x, ground + 0.22, -1.3];
          turn = [0, -Math.PI / 2, -0.04];
          fast = 34;
        } else {
          // on its edge, like the hand of somebody who clears a table
          to = [x, ground + (s === 'stride' ? 1.5 : 0.62), -1.1];
          turn = [e.face * 1.25, -Math.PI / 2, 0];
          fast = s === 'stride' ? 7 : 26;
        }
      } else if (s === 'call' || s === 'hail') {
        to = [cx + side * 5.4, shoulders + 2.6, -5.6];
        turn = [0, -Math.PI / 2 - side * 0.3, 1.1];
      } else if (s === 'choke') {
        to = [x + side * 2.1, ground + 3.3 + 0.2 * Math.sin(t * 0.5 + i), -1.4];
        turn = [0, -Math.PI / 2 + side * 0.6, 0.6];
      } else if (s === 'inhale' || s === 'blaze') to = [cx + side * 4, ground + 1.4, -3.2];
      this.from.set(cx + side * 1.35, shoulders - 1.25, -8.7);
      if (!a.at.lengthSq()) a.at.set(cx + side * 6, low, -6);
      a.reach(this.from, to, fast, dt, turn, 5.2);
    });
    const thin = clamp(1 - this.big) * 0.9;
    this.k.gone.value = Math.max(this.k.gone.value, thin);
    this.sky.gone.value = Math.max(this.sky.gone.value, thin);
    this.k.blow.value.set(0, 0, 0.1 * Math.sin(time * 0.9));
  }
  /** Where his mouth would be, metres of the picture. */
  get mouth() {
    return this.giant.visible ? this.face.position : null;
  }
}
/** The same two materials for a thing of his that lies about: a wave of the dark. */
export const dusky = (t: N): { m: THREE.Material; k: Mood } => ({ m: nightly(t).m, k: mood('#9ab4ff') });
