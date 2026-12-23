import { Ground } from './ground';
import * as THREE from 'three/webgpu';
import type { CharId, Fighter } from '../../sim/types';
import { Wings } from '../wings';
import type { Hold } from '../motion';
import { near, type Moment } from './skeleton';
import { BREAK } from '../../sim/constants';
import { MELT } from './wardrobe';

/** One beast on the screen: everything below put together, tick by tick. */
export class Rig extends Ground {
  readonly hand = new THREE.Vector3();
  readonly mouth = new THREE.Vector3();
  readonly core = new THREE.Vector3();
  readonly foot = new THREE.Vector3();

  /** The beast as it stands in the menu. Its nanotech body follows with `full`. */
  static async create(char: CharId, alt: boolean, echo = false) {
    const r = new Rig(char);
    r.alt = alt;
    r.ghost.value = echo ? 1 : 0;
    r.echo = echo;
    r.wings = new Wings(char, echo);
    r.group.add(r.halo.group, r.wings.group);
    r.line.value = r.look.ink;
    r.bodies[0] = r.bodies[1] = r.bodies[2] = await r.dress(0, alt);
    r.wear(0);
    return r;
  }
  /** A rig that has fought before starts its next fight with nothing left of the last one. */
  reset() {
    this.show(0);
    this.cue = '';
    this.soft = 1;
    this.since = 99;
    this.rest.forEach((v) => v.set(0, 0, 0));
    this.swing0.forEach((v) => v.set(0, 0, 0));
    Object.values(this.drags).forEach((d) => d.rest());
    this.strands.forEach((s) => s.rest());
    this.give = this.giveV = 0;
    this.hold.L.t = this.hold.R.t = -1;
    this.carry = { push: 0, lift: 0, jaw: 0, squint: 0 };
    this.jerk = this.jerkV = this.bend = this.bendV = this.gait = this.based = this.stride = this.speed = this.sway = this.jolt = 0;
    this.air = false;
    this.touch = 99;
    this.flight = -1;
    this.flash.value = this.glow.value = 0;
    this.gone.value = -1;
    this.halo.rest();
    this.wings.rest();
  }
  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material).dispose();
      m.skeleton?.dispose();
    });
    this.group.removeFromParent();
    this.halo.free();
    this.wings.free();
  }

  /** `ticks` = simulation steps since the last call; poses move only when the fight does. */
  update(
    f: Fighter,
    ticks: number,
    time: number,
    element: THREE.Color,
    stopped: boolean,
    foe?: Fighter,
    scene = 0,
    hold?: Hold,
    other?: Rig,
  ) {
    const p: Moment = { f, ticks, time, stopped, foe, scene, hold, flying: false, calm: false, breath: 0, dx: 0, force: 0, lying: false };
    this.evolve(f.form, ticks, f.state === 'surging' ? scene : 0);
    this.tumble(p);
    this.blend(p);
    this.spine(p);
    this.trail(p);
    this.eyes(p);
    this.strike(p);
    this.place(p);
    this.weigh(p);
    this.stand(p);
    this.extend(p);
    if (hold?.by && other) this.clasp(hold, other);
    this.dangle(p);
    this.flex(p);
    this.shine(p, element);
  }
  /** Light on the body, the halo, the wings, and the points where effects are attached. */
  protected shine(p: Moment, element: THREE.Color) {
    const { f, ticks, time, scene, hold, mv } = p;
    this.flash.value *= 0.72 ** Math.max(1, ticks);
    this.tint.value.copy(element);
    this.clock.value = time;
    this.glow.value += ((f.surge > 0 ? 0.75 + 0.25 * Math.sin(time * 14) : f.state === 'taunt' ? 0.5 : 0) - this.glow.value) * 0.2;
    const born =
      this.worn !== 2 ? 0 : this.morph < 0 ? 1 : Math.max(0, Math.min(1, this.slow ? (this.morph - BREAK) / 7 : (this.morph - MELT) / 30));
    if (this.slow && this.morph >= BREAK && !this.broke) {
      this.broke = true;
      this.wings.burst(0.3);
    }
    this.halo.update(born, this.bones.get('head')!.b, this.group, f.facing, time, p.lying);
    this.fly(f, born, ticks, time, p.lying, !!mv?.heavy, scene, !!hold);
    const side = near(f);
    this.at('hand' + side, this.hand);
    this.at('jaw', this.mouth);
    this.at('chest', this.core);
    this.at('foot' + side, this.foot);
  }
  protected nape = new THREE.Vector3();
  protected faces = new THREE.Quaternion();
  protected ahead = new THREE.Vector3();
  protected ears = [new THREE.Vector3(), new THREE.Vector3()];
  protected wasMove = '';
  /** What the wings do about it all: rest half folded, open for a blow, beat in the air, fold when struck. */
  protected fly(f: Fighter, born: number, ticks: number, time: number, lying: boolean, heavy: boolean, scene: number, held: boolean) {
    const c = this.bones.get('chest')!,
      { wings: at, crest } = this.look.body,
      s = f.state,
      dive = s === 'attack' && f.move === 'dive';
    c.b.getWorldQuaternion(this.faces).multiply(this.sq.copy(c.parent).multiply(c.rest).invert());
    // The chest twists hard with every blow; the wings follow it only in part.
    this.faces.slerp(this.pq.setFromAxisAngle(this.ahead.set(0, 1, 0), f.facing > 0 ? -0.34 : Math.PI + 0.34), lying || held ? 0.1 : 0.5);
    c.b.getWorldPosition(this.nape).sub(this.group.position);
    this.nape.add(this.ahead.set(at[0], at[1], 0).applyQuaternion(this.faces));
    const h = this.bones.get('head')!;
    h.b.getWorldQuaternion(this.pq).multiply(this.sq.copy(h.parent).multiply(h.rest).invert());
    for (const i of [0, 1])
      h.b
        .getWorldPosition(this.ears[i])
        .sub(this.group.position)
        .add(
          this.ahead
            .set(crest[0], crest[1], (i ? 1 : -1) * crest[2])
            .multiplyScalar(this.body.scale.x * this.look.toon.head)
            .applyQuaternion(this.pq),
        );
    const want = lying
      ? 0.04
      : held
        ? 0.3
        : scene || s === 'win' || s === 'taunt'
          ? 1.12
          : dive
            ? 0.22
            : f.y > 0
              ? 1
              : s === 'hit' || s === 'blockstun'
                ? 0.3
                : s === 'guard' || s === 'crouch'
                  ? 0.42
                  : s === 'attack'
                    ? heavy
                      ? 0.98
                      : 0.74
                    : 0.62 + Math.sin(time * 1.7) * 0.05;
    const key = s === 'attack' ? f.move : s;
    if (key !== this.wasMove && s === 'attack' && heavy) this.wings.burst(0.05);
    this.wasMove = key;
    this.wings.update(
      born,
      want,
      f.y > 0 && !lying && !dive ? 1 : scene && !lying ? 0.5 : 0,
      this.nape,
      this.faces,
      this.ears,
      this.ahead.set(f.facing, 0, 0.25),
      ticks,
      time,
    );
  }
}
