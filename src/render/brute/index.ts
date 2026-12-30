import * as THREE from 'three/webgpu';
import type { CharId, Fighter } from '../../sim/types';
import { below, type Mole } from '../../sim/giant';
import type { Rig } from '../rig';
import type { Limb } from '../shades';
import { Hulk } from './hulk';
import { Tether } from './tether';

/** What the picture asks of anybody in the ring, whether a fighter with all its bodies or a giant with one. */
export type Actor = Pick<
  Rig,
  | 'char'
  | 'group'
  | 'face'
  | 'echo'
  | 'blow'
  | 'hand'
  | 'mouth'
  | 'core'
  | 'foot'
  | 'tiny'
  | 'update'
  | 'blade'
  | 'reset'
  | 'show'
  | 'young'
  | 'brood'
  | 'full'
  | 'reveal'
  | 'greet'
  | 'dissolve'
  | 'thin'
  | 'hitFlash'
  | 'dispose'
  | 'limbs'
>;

/** A giant in the ring. Each of his shapes is a body of its own; one of them is on the set, and nobody can lift him. */
export class Brute implements Actor {
  readonly group = new THREE.Group();
  readonly hand = new THREE.Vector3();
  readonly mouth = new THREE.Vector3();
  readonly core = new THREE.Vector3();
  readonly foot = new THREE.Vector3();
  readonly blow = { zone: 0, hard: false, side: 1, turn: 0, landed: 0 };
  readonly echo = false;
  readonly tiny = null;
  /** his mind, for the light in the belly and the ears */ boss?: Mole;
  private bodies = new Map<number, Hulk>();
  private body!: Hulk;
  private tether = new Tether();
  private head = new THREE.Vector3();
  /** the bestiary asks for one shape, whatever the rules say */ private kept: number | null = null;
  private how: 0 | 1 | 2 = 0;
  private constructor(readonly char: CharId) {
    this.group.add(this.tether.group);
  }
  static async create(char: CharId, form = 0) {
    const b = new Brute(char);
    await b.wear([form]);
    return b;
  }
  /** Fetches the shapes a fight needs and lets go of the others: they are large. */
  async wear(forms: readonly number[]) {
    const got = await Promise.all(forms.map((f) => this.bodies.get(f) ?? Hulk.giant(this.char, f)));
    for (const [f, b] of [...this.bodies])
      if (!forms.includes(f)) {
        b.dispose();
        this.bodies.delete(f);
      }
    got.forEach((b, i) => {
      this.bodies.set(forms[i], b);
      b.detail(this.how);
      if (b.group.parent !== this.group) this.group.add(b.group);
    });
    this.pick(forms[0]);
  }
  private pick(form: number) {
    const b = this.bodies.get(form) ?? this.body;
    if (b === this.body && b.group.visible) return;
    this.body = b;
    for (const o of this.bodies.values()) o.group.visible = o === b;
    b.calm();
  }
  get face() {
    return this.body.face;
  }
  update(f: Fighter, ticks: number, time: number, element: THREE.Color, stopped: boolean, foe?: Fighter) {
    this.group.scale.setScalar(1);
    this.pick(this.kept ?? f.form);
    const { body } = this;
    body.play({ f, ticks, time, stopped, foe, boss: this.boss, blow: this.blow }, element);
    body.point(f.facing > 0 ? 'pawFR' : 'pawFL', this.hand);
    body.point('jaw', this.mouth);
    body.point('belly', this.core);
    body.point(f.facing > 0 ? 'pawBR' : 'pawBL', this.foot);
    body.point('head', this.head);
    this.sunk = below(f);
    this.tether.update({
      f,
      boss: this.boss,
      form: body.form,
      ticks,
      time,
      sockets: body.sockets,
      mouth: this.mouth,
      head: this.head,
      tip: body.whip,
      hidden: below(f),
    });
  }
  swallow(k: number) {
    this.body.swallow(k);
  }
  /** A knock of his: the rings answer. */
  strike(k: number) {
    this.tether.strike(k);
  }
  limbs(say: Limb, fine: boolean) {
    if (!this.sunk) this.body.limbs(say, fine);
  }
  private sunk = false;
  blade(root: THREE.Vector3, tip: THREE.Vector3) {
    return this.body.sweep(root, tip);
  }
  reset() {
    this.boss = undefined;
    this.kept = null;
    this.body.calm();
    this.tether.calm();
  }
  show(form: number) {
    this.kept = form;
    this.pick(form);
  }
  young() {}
  async brood() {}
  async full() {}
  reveal(all: boolean) {
    for (const b of this.bodies.values()) {
      b.group.visible = all || b === this.body;
      b.reveal(all);
    }
    this.tether.reveal(all);
  }
  greet() {
    this.body.flash(1.2);
  }
  dissolve() {}
  thin(how: 0 | 1 | 2) {
    this.how = how;
    for (const b of this.bodies.values()) b.detail(how);
  }
  hitFlash(v: number) {
    this.body.flash(v);
  }
  dispose() {
    for (const b of this.bodies.values()) b.dispose();
    this.tether.dispose();
    this.group.removeFromParent();
  }
}
