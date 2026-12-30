import { cover } from '../skin/matter';
import type { Sole } from '../soles';
import type { Limb } from '../shades';
import { Ground } from './ground';
import * as THREE from 'three/webgpu';
import type { CharId, Fighter } from '../../sim/types';
import { Wings } from '../wings';
import type { Hold } from '../motion';
import { near, type Moment } from './skeleton';
import { BREAK } from '../../sim/constants';
import { MELT, MOLT } from './wardrobe';
import { Pup } from '../pup';
import { MM } from '../units';
import type { Habit, Leisure, Whim } from '../habit';

/** Ticks a cub swells with light before its elder steps out, and shrinks back afterwards. */
const SWELL = 16,
  SHRINK = 12;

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
    r.covered();
    return r;
  }
  private pup?: Pup;
  private litter?: Promise<Pup>;
  /** A cub stands in the ring in place of its elder. */
  small = false;
  private swell = 0;
  override get tiny() {
    return this.small ? this.core : null;
  }
  /** Fetches the body of the first stage. */
  async brood() {
    this.litter ??= Pup.fighter(this.char, this.alt, this.echo);
    this.litter.catch(() => (this.litter = undefined));
    const p = await this.litter;
    if (this.pup) return;
    this.pup = p;
    p.group.visible = false;
    cover(p.group, this.coat);
    this.group.add(p.group);
    p.detail(this.fine);
  }
  /** Nothing to do: it stands as it likes and follows its habits. */
  lounge(on: boolean, side: 0 | 1 = 0) {
    this.leisure.sit(side);
    this.pup?.leisure.sit(side);
    this.calm = this.free = on;
    if (this.pup) this.pup.free = on;
  }
  /** Whoever stands here now, with its habits. */
  get idler(): Leisure<Habit> | Leisure<Whim> {
    return this.small ? this.pup!.leisure : this.leisure;
  }
  /** A new round: it has been standing here for a while, whatever the last one has done to it. */
  settle() {
    this.cue = '';
    this.since = 99;
    this.rest.forEach((v) => v.set(0, 0, 0));
    this.swing0.forEach((v) => v.set(0, 0, 0));
    this.carry = { push: 0, lift: 0, jaw: 0, squint: 0 };
    this.jerk = this.jerkV = this.bend = this.bendV = this.speed = this.sway = this.jolt = 0;
    this.air = false;
    this.touch = 99;
    this.flight = -1;
    this.eased = 1;
    this.leisure.rest();
    this.strands.forEach((s) => s.rest());
    Object.values(this.drags).forEach((d) => d.rest());
    this.pup?.rest();
  }
  /** The world is measured from another height now. */
  shift(dy: number) {
    this.strands.forEach((s) => s.shift(dy));
  }
  /** Starts a fight as a cub, or as itself. */
  young(on: boolean) {
    this.pup?.rest();
    this.swell = 0;
    this.swap(on && !!this.pup);
  }
  private swap(small: boolean) {
    this.small = small;
    this.body.visible = this.halo.group.visible = this.wings.group.visible = !small;
    this.guise?.hide();
    if (this.pup) this.pup.group.visible = small;
  }
  private fine: 0 | 1 | 2 = 0;
  override thin(how: 0 | 1 | 2) {
    super.thin(how);
    this.fine = how;
    this.pup?.detail(how);
  }
  override reveal(all: boolean) {
    super.reveal(all);
    if (!this.pup) return;
    if (all) this.body.visible = this.pup.group.visible = true;
    else this.swap(this.small);
  }
  override greet() {
    super.greet();
    this.pup?.flash(1.6);
  }
  override dissolve(k: number) {
    super.dissolve(k);
    if (!this.small) return;
    this.halo.group.visible = this.wings.group.visible = false;
    this.pup!.fade(k);
  }
  override hitFlash(v: number, power = 0) {
    super.hitFlash(v, power);
    if (this.small) this.pup!.flash(v);
  }
  override blade(root: THREE.Vector3, tip: THREE.Vector3) {
    return this.small ? this.pup!.sweep(root, tip) : !this.guise?.on && super.blade(root, tip);
  }
  /** The cub's share of a frame; false once the elder has taken over. */
  private little(f: Fighter, ticks: number, time: number, element: THREE.Color, stopped: boolean, foe?: Fighter, hold?: Hold, rite = 0) {
    const p = this.pup!;
    if (f.form >= 0 && this.small) {
      this.swell = rite ? (rite / MOLT) * SWELL : this.swell + ticks;
      if (this.swell >= SWELL) {
        this.swap(false);
        this.reset();
        this.show(f.form as 0 | 1 | 2);
        this.morph = MELT - 1;
        this.flash.value = rite ? this.bloom(rite) : 1.8; // pure light until it breaks open
        return false;
      }
    } else if (f.form < 0 && !this.small) {
      this.swap(true);
      p.rest();
      this.swell = SHRINK;
      p.flash(1.8);
    } else if (f.form < 0 && this.swell) this.swell = Math.max(0, this.swell - ticks);
    if (!this.small) return false;
    p.grown = f.form >= 0 ? this.swell / SWELL : this.swell / SHRINK;
    this.group.position.set(0, 0, this.aside);
    this.group.scale.setScalar(1);
    p.heed(this.parley, this.face).play({ f, ticks, time, stopped, foe, hold, blow: this.blow }, element);
    if (!p.point('legF' + near(f), this.hand) && !p.point('fing' + near(f), this.hand)) p.point('wing' + near(f), this.hand);
    p.point('jaw', this.mouth);
    this.mouth.x += f.facing * 0.2;
    p.middle(this.core);
    if (!p.point('legB' + near(f), this.foot)) p.point('leg' + near(f), this.foot);
    this.foot.y = Math.max(0.06, f.y * MM);
    return true;
  }
  /** A rig that has fought before starts its next fight with nothing left of the last one. */
  reset() {
    this.freed();
    this.show(0);
    if (this.guise?.on) this.swap(this.small);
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
    this.face.rest();
    this.calm = this.free = false;
    this.eased = 0;
    this.parley.rest();
    this.leisure.rest();
    this.flash.value = this.glow.value = 0;
    this.gone.value = -1;
    this.halo.rest();
    this.wings.rest();
  }
  /** Tells where this one touches the ground: two soles, and the body that hangs over them. */
  tread(say: (s: Sole) => void) {
    const { x, z } = this.group.position;
    if (this.small) return say({ x: this.pup!.group.position.x, z, high: this.foot.y - 0.06, wide: 0.5, dark: 0.75 });
    if (this.guise?.on) return say({ x, z, high: 0, wide: 1.3, dark: 0.45 });
    for (const s of ['footL', 'footR']) {
      const at = this.bones.get(s)!.b.getWorldPosition(this.tmp);
      // the bone is the ankle; toes reach forward from it
      say({ x: at.x + 0.1 * Math.cos(this.yaw), z: at.z, high: at.y - this.restFoot, wide: 0.36, dark: 0.85 });
    }
    const hips = this.bones.get('hips')!.b.getWorldPosition(this.tmp);
    say({ x: hips.x, z: hips.z, high: (hips.y - this.restFoot) * 0.3, wide: 0.95, dark: 0.75 });
  }
  /** Where the face is and how large, for the light of a flash; nothing for one who is an animal at this moment. */
  visage(out: THREE.Vector4) {
    const at = this.spots[0];
    if (this.guise?.on || !this.group.visible) return out.set(0, -9, 0, 0.01);
    if (this.small) {
      const { x, z } = this.pup!.group.position;
      return out.set(x, 0.72, z, 0.5);
    }
    this.bones.get('head')!.b.getWorldPosition(at);
    return out.set(at.x, at.y + 0.12, at.z, 0.52 * this.group.scale.x);
  }
  /** The body as a few thick lines between its bones, for the shadows of a flash. `fine` = arms and tail are told, too. */
  limbs(say: Limb, fine: boolean) {
    // three places are enough: every line is told before the next one is measured
    const at = (n: string, i: number) => this.bones.get(n)!.b.getWorldPosition(this.spots[i]),
      [A, B] = this.spots,
      own = this.group.scale.x * (this.look.stout ?? 1),
      { x, z } = this.group.position;
    if (this.small) {
      const { x } = this.pup!.group.position;
      return say(A.set(x, 0.3, z), 0.3, B.set(x, 0.78, z), 0.26);
    }
    // turned into an animal: longer than high
    if (this.guise?.on) {
      const y = this.guise.group.position.y;
      return say(A.set(x - 0.6, y + 0.8, z), 0.42, B.set(x + 0.6, y + 1, z), 0.4);
    }
    const chest = at('chest', 0),
      head = at('head', 1);
    say(at('hips', 2), 0.2 * own, chest, 0.24 * own);
    say(chest, 0.15 * own, head.setY(head.y + 0.1), 0.17 * own);
    for (const s of ['L', 'R']) {
      say(at('leg' + s, 0), 0.14 * own, at('shin' + s, 1), 0.1 * own);
      say(B, 0.1 * own, at('foot' + s, 2), 0.075 * own);
      if (!fine) continue;
      say(at('arm' + s, 0), 0.09 * own, at('fore' + s, 1), 0.075 * own);
      say(B, 0.075 * own, at('hand' + s, 2), 0.085 * own);
    }
    if (fine && this.bones.has('tail3')) {
      say(at('tail1', 0), 0.13 * own, at('tail2', 1), 0.1 * own);
      say(B, 0.1 * own, at('tail3', 2), 0.06 * own);
    }
  }
  private spots = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  /** Nothing but the body itself: light and wings do not turn to stone. */
  bare() {
    this.halo.group.visible = this.wings.group.visible = false;
  }
  /** Whole again after a sentence. */
  freed() {
    this.coat.off();
    this.group.visible = true;
    this.group.rotation.set(0, 0, 0);
    this.group.scale.setScalar(1);
    this.halo.group.visible = this.wings.group.visible = true;
  }
  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material).dispose();
      m.skeleton?.dispose();
    });
    this.group.removeFromParent();
    this.guise?.dispose();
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
    if (this.pup && this.little(f, ticks, time, element, stopped, foe, hold, f.state === 'surging' ? scene : 0)) return;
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
    this.scene = scene;
    this.arm(f);
    this.become(f, scene, time);
  }
  /** A tool is modelled in both hands, because the body turns round with the fighter; only the nearer one is there. Whoever is stroked, is stroked by an empty hand. */
  private arm(f: Fighter) {
    const { tool } = this.look.body;
    if (!tool) return;
    const { touch, w } = this.caress.armN,
      held = touch?.to === 'mate' ? Math.max(0.001, 1 - w * 1.6) : 1;
    for (const s of ['L', 'R']) this.bones.get(tool.bones + s)?.b.scale.setScalar(s === near(f) ? held : 0.001);
    const mine = this.bones.get(tool.bones + near(f)),
      b = mine?.b,
      far = tool.fly?.(f, this.scene) ?? 0;
    if (tool.fly && b) b.position.copy(mine!.pos);
    if (b && far > 0) this.cast(b, far, near(f), f.facing);
    else if (b && tool.ends) this.prop(b, tool.ends, f.facing);
    this.yarn = 0;
    if (tool.off)
      for (const s of ['L', 'R']) {
        const o = this.bones.get(tool.off + s)?.b;
        if (!o) continue;
        const shown = s !== near(f) && !tool.gone?.(f, this.scene);
        o.scale.setScalar(shown ? 1 : 0.001);
        if (shown && !tool.round) this.level(o, f.facing);
        if (shown && tool.yarn && b && !far && held === 1) {
          o.getWorldPosition(this.ends[1]);
          b.updateWorldMatrix(true, false);
          b.localToWorld(this.ends[0].set(0, 0.3, 0));
          this.yarn = 1;
        }
      }
  }
  /** A thread that is to be drawn this tick: 1 = it hangs between the hands, 2 = a tool flies at its end. */
  yarn: 0 | 1 | 2 = 0;
  readonly ends = [new THREE.Vector3(), new THREE.Vector3()] as const;
  /** Where the head of the tool is right now, `far` metres from the fist; false if there is none in the hand. */
  toolAt(f: Fighter, far: number, out: THREE.Vector3) {
    const b = this.bones.get((this.look.body.tool?.bones ?? '') + near(f))?.b;
    if (!b || b.scale.x < 0.5) return false;
    b.updateWorldMatrix(true, false);
    b.localToWorld(out.set(0, far, 0));
    return true;
  }
  /** The tool leaves the hand along the arm that has thrown it. */
  private cast(b: THREE.Object3D, far: number, s: 'L' | 'R', facing: number) {
    const { from, onto, ends } = this;
    b.parent!.updateWorldMatrix(true, false);
    b.getWorldPosition(ends[0]);
    this.bones.get('fore' + s)!.b.getWorldPosition(from);
    onto.copy(ends[0]).sub(from).normalize();
    // never at the camera, and never into the floor
    onto.z *= 0.35;
    onto.x += facing * 0.25;
    onto.normalize();
    const point = this.look.body.tool!.ends![1],
      least = Math.max(-1, (0.04 - ends[0].y) / (far + point));
    if (onto.y < least) {
      const flat = Math.hypot(onto.x, onto.z) || 1,
        k = Math.sqrt(1 - least * least) / flat;
      onto.set(onto.x * k, least, onto.z * k);
    }
    ends[1].copy(ends[0]).addScaledVector(onto, far);
    b.position.copy(b.parent!.worldToLocal(from.copy(ends[1])));
    from.set(0, 1, 0).applyQuaternion(b.getWorldQuaternion(this.sq));
    this.sq.setFromUnitVectors(from, onto);
    b.parent!.getWorldQuaternion(this.pq);
    b.quaternion.premultiply(this.pq).premultiply(this.sq).premultiply(this.pq.invert());
    b.updateMatrixWorld(true);
    this.yarn = 2;
  }
  /** Turns the face of a shield towards the opponent, most of the way. */
  private level(o: THREE.Object3D, facing: number) {
    const { from, onto } = this;
    o.parent!.updateWorldMatrix(true, false);
    from.set(0, 1, 0).applyQuaternion(o.getWorldQuaternion(this.sq));
    onto.set(facing, 0.12, 0.3).normalize().lerp(from, 0.4).normalize();
    this.sq.setFromUnitVectors(from, onto);
    o.parent!.getWorldQuaternion(this.pq);
    o.quaternion.premultiply(this.pq).premultiply(this.sq).premultiply(this.pq.invert());
    o.updateMatrixWorld(true);
  }
  private scene = 0;
  private from = new THREE.Vector3();
  private onto = new THREE.Vector3();
  private grasp = new THREE.Vector3();
  /** The floor turns a long tool in the hand that holds it. */
  private prop(b: THREE.Object3D, ends: readonly [number, number], facing: number) {
    const { from, onto, grasp } = this;
    b.parent!.updateWorldMatrix(true, false);
    b.getWorldPosition(grasp);
    from.set(0, 1, 0).applyQuaternion(b.getWorldQuaternion(this.sq));
    const down = from.y > 0 ? -1 : 1,
      long = ends[down < 0 ? 0 : 1] * this.body.scale.x,
      least = Math.max(-1, Math.min(0.25, (0.03 - grasp.y) / long));
    if (from.y * down >= least) return;
    onto.set(from.x, 0, from.z);
    if (onto.lengthSq() < 1e-4) onto.set(facing, 0, 0);
    onto.setLength(Math.sqrt(1 - least * least)).setY(least * down);
    this.sq.setFromUnitVectors(from, onto);
    b.parent!.getWorldQuaternion(this.pq);
    b.quaternion.premultiply(this.pq).premultiply(this.sq).premultiply(this.pq.invert());
    b.updateMatrixWorld(true);
  }
  get herd() {
    return this.guise?.herd;
  }
  /** The other body of a god takes the place of his own for a moment. */
  private become(f: Fighter, scene: number, time: number) {
    const { guise } = this;
    if (!guise) return;
    const was = guise.on,
      on = guise.play(f, scene, time, this.worn, !!this.detail);
    if (on !== was) {
      this.flash.value = 1.5;
      this.body.visible = this.halo.group.visible = this.wings.group.visible = !on;
    }
    if (on) {
      this.yarn = 0;
      // these two show themselves again with every frame
      this.halo.group.visible = this.wings.group.visible = false;
      this.group.position.set(f.x * MM, 0, this.aside);
      this.group.scale.setScalar(1);
      this.group.updateMatrixWorld(true);
      guise.at('chest', this.core);
      guise.at('head', this.mouth);
      guise.grip(near(f), this.foot);
      this.hand.copy(this.foot);
    }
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
        : scene || s === 'win' || (s === 'taunt' && this.parley.k < 0.5)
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
