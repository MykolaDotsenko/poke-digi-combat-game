import * as THREE from 'three/webgpu';
import type { CharId, Fighter } from '../../sim/types';
import type { Boss } from '../../sim/boss';
import type { Rig } from '../rig';
import { Hulk } from './hulk';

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
>;

/** A giant in the ring. It has one body, never grows a stage in front of us, and nobody can lift it. */
export class Brute implements Actor {
  readonly group = new THREE.Group();
  readonly hand = new THREE.Vector3();
  readonly mouth = new THREE.Vector3();
  readonly core = new THREE.Vector3();
  readonly foot = new THREE.Vector3();
  readonly blow = { zone: 0, hard: false, side: 1, turn: 0, landed: 0 };
  readonly echo = false;
  readonly tiny = null;
  /** his mind, for the light in the belly and the ears */ boss?: Boss;
  private constructor(
    readonly char: CharId,
    private body: Hulk,
  ) {
    this.group.add(body.group);
  }
  static async create(char: CharId, alt = false) {
    return new Brute(char, await Hulk.giant(char, alt, false));
  }
  get face() {
    return this.body.face;
  }
  update(f: Fighter, ticks: number, time: number, element: THREE.Color, stopped: boolean, foe?: Fighter) {
    this.group.scale.setScalar(1);
    this.body.play({ f, ticks, time, stopped, foe, boss: this.boss, blow: this.blow }, element);
    this.body.point(f.facing > 0 ? 'pawFR' : 'pawFL', this.hand);
    this.body.point('jaw', this.mouth);
    this.body.point('belly', this.core);
    this.body.point(f.facing > 0 ? 'pawBR' : 'pawBL', this.foot);
  }
  swallow(k: number) {
    this.body.swallow(k);
  }
  blade(root: THREE.Vector3, tip: THREE.Vector3) {
    return this.body.sweep(root, tip);
  }
  reset() {
    this.boss = undefined;
    this.body.calm();
  }
  show() {}
  young() {}
  async brood() {}
  async full() {}
  reveal(all: boolean) {
    this.body.reveal(all);
  }
  greet() {
    this.body.flash(1.2);
  }
  dissolve() {}
  thin(how: 0 | 1 | 2) {
    this.body.detail(how);
  }
  hitFlash(v: number) {
    this.body.flash(v);
  }
  dispose() {
    this.body.dispose();
    this.group.removeFromParent();
  }
}
