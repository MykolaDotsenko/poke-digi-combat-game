import { Poser } from './poser';
import { near, type Moment } from './skeleton';
import { Strand } from './strand';
import { def, moveOf } from '../../sim/fighter';
import { mannerOf } from '../manner';
import { beyond, bladeOf, homeOf, snap } from '../craft';
import { drive, footOf, past } from '../kick';
import { MM, span } from '../units';
import { CHARS } from '../../sim/chars';
import type { Fighter } from '../../sim/types';
import { ASCEND, BREAK } from '../../sim/constants';
import * as THREE from 'three/webgpu';
import type { Hold } from '../motion';
import type { Spots, Touch } from '../habit';

/** The way of a paw through one stride: `g` 0..π on the floor, π..2π in the air; 1 = in front, -1 = behind. */
const pace = (g: number) => {
  const u = (((g / Math.PI) % 2) + 2) % 2;
  if (u < 1) return 1 - 2 * u;
  const s = u - 1;
  return 2 * s * s * (3 - 2 * s) - 1 - 2 * s * (2 * s * s - 3 * s + 1);
};
/** Ticks of one step on the way back into the stance. */
const STEP = 8;
const STRETCH = ['foreL', 'handL', 'foreR', 'handR', 'shinL', 'footL', 'shinR', 'footR'];

/** Where the body stands and what it touches: weight behind a blow, paws on the floor, limbs that reach their target. */
export class Ground extends Poser {
  protected plant = { L: 1, R: 1 };
  protected based = 0;
  protected base = [0, 0];
  protected heel = [0, 0];
  /** Where each paw holds the floor, metres along the ring; `t` counts the ticks of a step, -1 = it stands. */
  protected hold = { L: { at: 0, from: 0, high: 0, t: -1 }, R: { at: 0, from: 0, high: 0, t: -1 } };
  private pacing = 0;
  private homing = false;
  /** Stretch of the whole body along its flight, squeeze when it lands: 0 = as it was built. */
  protected give = 0;
  protected giveV = 0;
  protected yaw = 0;
  protected jolt = 0;
  /** The blow: how far along it is and which limb carries it. */
  protected strike(p: Moment) {
    const { f, ticks, scene, hold } = p,
      make = this.look.body;
    const mv = (p.mv = scene || hold ? undefined : moveOf(f)),
      which = (p.which = mv && mannerOf(this.char).limb[mv.id]),
      hitT = mv ? mv.startup : 0;
    let force = 0;
    if (mv && which)
      force =
        f.t < hitT
          ? Math.max(0, (f.t - hitT * 0.35) / (hitT * 0.65)) ** 1.7
          : 1 - Math.max(0, Math.min(1, (f.t - hitT - mv.active - mv.recovery * 0.3) / (mv.recovery * 0.5)));
    force = force * force * (3 - 2 * force);
    if (make.sweep === 'leg' && mv?.id === 'sweep')
      force = f.t < hitT ? Math.max(0, Math.min(1, (f.t - hitT + 2.5) / 2.5)) : 1 - Math.max(0, Math.min(1, (f.t - hitT - 3) / 4)); // the leg passes through, it does not stay
    // A hand leaves the mark as fast as it came; the weight of the body follows it home later.
    const manner = mannerOf(this.char),
      blade = mv && !(f.y > 0) ? bladeOf(manner, mv.id) : undefined;
    const foot = mv && !blade ? footOf(manner, mv.id) : undefined;
    p.arm = mv && blade ? snap(blade, mv, f.t, homeOf(manner, mv)) : mv && foot ? drive(foot, mv, f.t, manner.school?.fold) : undefined;
    p.on = mv && blade ? beyond(blade, mv, f.t) : mv && foot ? past(foot, mv, f.t) : undefined;
    if (mv?.id === 'dive' && f.y <= 0) force = 0;
    if (which && which !== 'body') this.limb = f.facing > 0 ? which : ((which.slice(0, 3) + (which.endsWith('L') ? 'R' : 'L')) as 'armL');
    const open = 0.42 - (which === 'armR' ? 0.16 : 0.3) * force; // shoulders swing into line with the blow
    this.yaw +=
      ((f.facing > 0 ? -open : Math.PI + open) - this.yaw) * (ticks > 0 ? Math.min(1, (scene ? 0.62 : force ? 0.5 : 0.3) * ticks) : 0);
    p.force = force;
  }
  /** Puts the body where the rules say it is. */
  protected place(p: Moment) {
    const { f, time, stopped } = p,
      { shown } = this;
    this.group.position.set(f.x * MM, 0, this.aside);
    this.group.scale.setScalar(1);
    this.body.rotation.y = this.yaw;
    this.body.position.set(0, 0, 0);
    this.body.scale.setScalar(1 + Math.min(1.1, this.wake) * 0.08);
    // Victims shiver during the freeze that follows an impact.
    this.jolt =
      stopped && (f.state === 'hit' || f.state === 'launched' || f.state === 'blockstun')
        ? Math.floor(time * 60) % 2
          ? 0.035
          : -0.035
        : 0;
    this.group.position.x += this.jolt;
    this.group.position.x += shown.push * f.facing;
    for (const n of STRETCH) {
      const b = this.bones.get(n)!;
      b.b.position.copy(b.pos);
    }
    this.group.updateMatrixWorld(true);
  }
  /** Weight goes into the blow: the hips travel until the limb can land at full length, or lean back when the target is too close. */
  protected weigh(p: Moment) {
    const { f, foe, hold, mv, which, force } = p,
      lash = this.look.body.sweep === 'tail';
    let lunge = 0;
    if (force > 0 && mv && which) {
      const dir = f.facing,
        box = mv.id === 'shot' ? 1.5 : mv.box[2] * MM,
        gap = foe ? (foe.x - f.x) * dir * MM - def(foe).width * MM * 0.42 : 9,
        end = gap > 0 && gap < box + 0.35 ? gap : box,
        leg = which.startsWith('leg');
      if (mv.id === 'rush' && which === 'body') {
        // The horns, not the hips, arrive at the opponent; after the hit the body stays where it struck.
        if (!f.touched || f.t <= f.lastHit)
          this.ram = Math.max(-1.1, Math.min(0.45, end - (this.bones.get('head')!.b.getWorldPosition(this.tmp).x - f.x * MM) * dir - 0.3));
        lunge = this.ram;
      } else if ((mv.id === 'sweep' || mv.id === 'tail') && lash) {
        const at = (n: string) => this.bones.get(n)!.pos.length();
        lunge = Math.max(-0.5, Math.min(0.75, end + 0.1 - (at('tail2') + at('tail3') * 2) * 1.3 - 0.2));
      } else if (which === 'body')
        lunge =
          mv.id === 'lift'
            ? Math.max(0, Math.min(0.35, end - 0.75))
            : Math.max(-0.85, Math.min(0.3, end - (mv.id === 'rise' ? 1.35 : 1.3)));
      else {
        const S = this.bones.get(this.limb)!.b.getWorldPosition(this.target),
          tip = this.bones.get((leg ? 'foot' : 'hand') + this.limb.slice(3))!.b.getWorldPosition(this.tmp),
          L = this.span(this.limb) * 1.0,
          y = tip.y - this.off * (f.y > 0 ? 0 : 1) + f.y * MM,
          dy = Math.min(L * 0.8, Math.abs(tip.y - S.y));
        const tail = this.look.body.tool?.reach[mv.id] ?? (leg ? 0.1 : 0.15);
        lunge = end - tail - (S.x - f.x * MM) * dir - Math.sqrt(L * L - dy * dy);
        const free = lunge;
        lunge = Math.max(leg ? (mv.id === 'sweep' ? -0.6 : -0.32) : mv.id === 'low' ? -0.85 : -0.42, Math.min(leg ? 0.42 : 0.6, lunge));
        // Too close for a straight arm: the hand goes deeper into the mark before the elbow has to give.
        const deep = leg && !p.on ? 0 : Math.max(0, Math.min(leg ? 0.2 : 0.26, lunge - free));
        this.target.set(
          f.x * MM + (end - tail + deep) * dir,
          Math.max(mv.box[1] * MM + f.y * MM + 0.12, Math.min(mv.box[3] * MM + f.y * MM - 0.1, y)),
          tip.z * 0.4 + 0.14,
        );
        if (p.on) {
          const [near, down, across] = p.on;
          this.target.x -= near * L * dir;
          this.target.y = Math.max(0.25, this.target.y - down * L);
          this.target.z -= across * L * (this.limb.endsWith('R') ? 1 : -1);
        }
      }
      lunge *= force;
      if (f.y > 0) lunge *= 0.4;
      this.group.position.x += lunge * dir;
      this.group.updateMatrixWorld(true);
    }
    if (hold) this.group.position.x += (f.x * MM - this.bones.get('hips')!.b.getWorldPosition(this.tmp).x) * Math.min(1, hold.t / 6); // both bodies hang on one path
    this.lunge = lunge;
  }
  /** Paws take the floor, and the hips find the height that lets them. */
  protected stand(p: Moment) {
    const { f, ticks, time, scene, hold, calm, dx } = p,
      { aim, shown } = this,
      make = this.look.body;
    const yL = this.y('footL'),
      yR = this.y('footR'),
      low = aim.four ? Math.min(yL, yR, this.y('handL'), this.y('handR')) : Math.min(yL, yR),
      high = Math.max(yL, yR);
    p.lying = f.state === 'down' || f.state === 'ko' || f.state === 'launched';
    const walking = f.state === 'walk' || f.state === 'back';
    this.stride += ((walking ? 1 : 0) - this.stride) * (1 - 0.8 ** ticks);
    // Short sliding steps: the feet never cross, the lead foot goes first.
    this.gait += dx * make.stride;
    this.based += (aim.based - this.based) * (1 - 0.76 ** ticks);
    if (aim.based) for (const i of [0, 1]) this.base[i] = aim.base[i];
    for (const i of [0, 1]) this.heel[i] += (aim.heel[i] - this.heel[i]) * (1 - 0.55 ** ticks);
    for (const s of ['L', 'R'] as const) {
      const w = f.y > 0 || p.lying || aim.free ? 0 : walking ? 1 : aim.plant[s === 'L' ? 0 : 1];
      this.plant[s] +=
        (w - this.plant[s]) * (1 - (w > this.plant[s] ? (f.state !== 'attack' && this.hold[s].high > 0.15 ? 0.66 : 0.16) : 0.5) ** ticks); // paws take the floor at once, unless they come from high above, and leave it softly
    }
    // Standing paws keep their place; one that is far from home takes a step instead of sliding there.
    this.homing = aim.based > 0 && !walking && f.state !== 'attack' && f.y <= 0 && !hold && !scene && this.stride < 0.3;
    this.pacing = ticks;
    const both = Math.min(aim.plant[0], aim.plant[1]),
      bob = calm && !aim.captured ? Math.sin(time * make.breath + 0.6) * 0.014 : 0;
    const dip = this.stride * (0.02 + 0.018 * Math.cos(this.gait * 2)) + this.bend + Math.max(0, this.lunge) * 0.3;
    const stand = both < 0.5 ? (aim.plant[0] > aim.plant[1] ? yL : yR) : low + (high - low) * 0.42;
    const drop = hold
      ? (hold.by ? this.y('hips') - hold.own * MM : Math.min(this.y('hips') - hold.y * MM, low - this.restFoot)) + f.y * MM
      : aim.captured
        ? this.hip - (this.restFoot + this.leg * (0.86 + aim.root.y)) + dip
        : aim.free
          ? p.lying
            ? (this.y('hips') - make.lying - 0.5 * Math.min(1, (f.y * MM) / 0.7)) *
              (p.flying && this.blow.zone < 3 ? Math.min(1, this.blow.turn / 75) : 1)
            : aim.loose
              ? Math.min(aim.flat * (this.y('hips') - make.lying), low - this.restFoot + shown.lift)
              : f.y > 0
                ? 0
                : low - this.restFoot
          : stand - this.restFoot + dip + bob;
    this.off += (drop - this.off) * (ticks > 0 ? Math.min(1, (hold ? 0.3 + hold.t * 0.07 : this.since < 8 ? 0.4 : 0.75) * ticks) : 0);
    this.body.position.y = f.y * MM - this.off + shown.lift + this.hover(f, scene, time);
    this.group.updateMatrixWorld(true);
    this.back =
      this.body.worldToLocal(this.bones.get('footL')!.b.getWorldPosition(this.h)).x <
      this.body.worldToLocal(this.bones.get('footR')!.b.getWorldPosition(this.k)).x
        ? 'L'
        : 'R';
    for (const s of ['L', 'R'] as const)
      if (this.plant[s] > 0.02) this.stepOn(s, this.homing && !this.leisure.now ? 1 : this.plant[s], s === near(f) ? 0 : Math.PI * 0.84);
    this.group.updateMatrixWorld(true);
    // Whatever the paws do now, the next step begins where they really are.
    for (const s of ['L', 'R'] as const)
      if (!this.homing || this.plant[s] <= 0.02) {
        const a = this.bones.get(`foot${s}`)!.b.getWorldPosition(this.a);
        this.body.worldToLocal(this.h.copy(a));
        this.hold[s].at = this.group.position.x + this.h.x * Math.cos(this.yaw) * this.body.scale.x;
        this.hold[s].high = Math.max(0, a.y - this.restFoot - 0.02);
      }
  }
  /** Flesh is not wood: it draws out in flight and gives when it meets the floor. The volume stays the same. */
  protected flex(p: Moment) {
    const { f, ticks } = p,
      top = CHARS[f.char].jump,
      air = f.y > 0 && !p.lying && !p.scene && !p.hold,
      want = air ? 0.075 * Math.min(1, Math.abs(f.vy) / top) : 0;
    if (this.flew && !air && f.y <= 0 && !p.scene) this.giveV -= 0.03;
    this.flew = air;
    for (let i = 0; i < Math.min(ticks, 4); i++) {
      this.giveV += (want - this.give) * 0.2 - this.giveV * 0.34;
      this.give = Math.max(-0.09, Math.min(0.09, this.give + this.giveV));
    }
    const k = 1 + this.give,
      mid = f.y > 0 ? f.y * MM + 1 : 0;
    this.group.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
    this.group.position.y = mid * (1 - k);
    this.group.updateMatrixWorld(true);
  }
  private flew = false;
  /** Tail, scarf and crest hang on a body that has already taken its place. */
  protected dangle(p: Moment) {
    const strikes = this.lashing || Math.abs(this.whip) > 5 || this.ball > 0.3;
    this.grip += ((strikes ? 0 : p.hold ? 0.4 : 1) - this.grip) * (strikes ? 1 : Math.min(1, 0.14 * p.ticks));
    for (const s of this.strands) s.move(this.bones, p.ticks, s === this.strands[0] ? this.grip : 1);
  }
  private grip = 1;
  protected strands = this.look.body.loose.map((l) => new Strand(l));
  /** The striking limb goes all the way to its target. */
  protected extend(p: Moment) {
    const { mv, which, force } = p;
    this.live = !!which && which !== 'body' && (p.arm ?? force) > 0.25;
    this.beyond = (which && mv && this.look.body.tool?.reach[mv.id]) || 0;
    this.lashing = (mv?.id === 'sweep' || mv?.id === 'tail') && this.look.body.sweep === 'tail' && Math.abs(this.whip) > 9;
    if (force > 0 && which && which !== 'body') this.reachFor(this.limb, this.target, Math.min(1, p.arm ?? force));
    // A folded leg on its way home, or a heel that turns, never goes through the floor.
    if (mv && which?.startsWith('leg') && p.f.y <= 0)
      for (const s of ['L', 'R'] as const) {
        const at = this.bones.get(`foot${s}`)!.b.getWorldPosition(this.tmp),
          least = this.restFoot + 0.1 * (1 - this.plant[s]); // toes hang from a foot that carries nothing
        if (at.y < least - 0.01) this.reachFor(`leg${s}`, at.setY(least), 1);
      }
    this.fondle(p);
  }
  /** A paw that washes, warms or knocks finds its place on the body or on the floor, wherever the head has gone meanwhile. */
  private fondle({ f, ticks }: Moment) {
    const { now, t, k } = this.leisure,
      right = near(f) === 'R',
      { x: size } = this.body.scale;
    for (const limb of ['armN', 'armF'] as const) {
      const c = this.caress[limb],
        g = now?.touch?.find((o) => o.limb === limb && t >= o.when[0] && t <= o.when[3]);
      if (g) {
        c.touch = g;
        c.t = t;
        c.w = span(t, g.when) * k;
      } else c.w = c.w < 0.02 ? 0 : c.w * 0.8 ** ticks;
      if (!c.w || !c.touch) continue;
      const [x, y, z] = c.touch.at(c.t),
        at = this.target.set(x, y, right ? z : -z);
      if (c.touch.to === 'mate') {
        if (!this.mate) continue;
        const m = this.mate[c.touch.on ?? 'core'];
        at.set(m.x + x * f.facing, m.y + y, m.z + z);
      } else if (c.touch.to === 'floor') at.set(this.group.position.x + x * f.facing, y, z);
      else {
        const b = this.bones.get(c.touch.to === 'eyes' ? 'head' : 'chest')!;
        if (c.touch.to === 'eyes') at.add(this.bodies[this.worn].brow).multiplyScalar(this.look.toon.head);
        b.b.getWorldQuaternion(this.q2).multiply(this.nq.copy(b.parent).multiply(b.rest).invert());
        at.multiplyScalar(size).applyQuaternion(this.q2).add(b.b.getWorldPosition(this.side));
      }
      this.reachFor(`arm${(limb === 'armN') === right ? 'R' : 'L'}`, at, c.w);
    }
  }
  /** Whoever plays with it now. */
  mate?: Spots;
  aside = 0;
  protected caress: Record<'armN' | 'armF', { touch?: Touch; t: number; w: number }> = { armN: { t: 0, w: 0 }, armF: { t: 0, w: 0 } };
  /** Height above the floor during the ascension. */
  protected hover(f: Fighter, scene: number, time: number) {
    if (f.state !== 'surging' || !scene) return 0;
    const e = (a: number, b: number) => {
        const u = Math.max(0, Math.min(1, (scene - a) / (b - a)));
        return u * u * (3 - 2 * u);
      },
      up = e(26, 60),
      down = Math.max(0, Math.min(1, (scene - 98) / (ASCEND - 99))) ** 2;
    return (up * this.look.body.float + e(BREAK, BREAK + 8) * 0.12 + Math.sin(time * 4) * 0.03 * up) * (1 - down);
  }
  /** Two-bone solve in the fight plane: the sole meets the floor and the knee takes up the slack. */
  protected stepOn(s: 'L' | 'R', weight: number, phase: number) {
    const local = (n: string, o: THREE.Vector3) => this.body.worldToLocal(this.bones.get(n + s)!.b.getWorldPosition(o));
    const H = local('leg', this.h),
      K = local('shin', this.k),
      A = local('foot', this.a);
    const l1 = Math.hypot(K.x - H.x, K.y - H.y),
      l2 = Math.hypot(A.x - K.x, A.y - K.y),
      w = this.stride,
      g = this.gait + phase;
    // On the floor the paw goes back exactly as fast as the body goes on, so it stands still; then it swings forward.
    const span = Math.PI / 2 / this.look.body.stride / Math.max(0.5, Math.abs(Math.cos(this.yaw))) / this.body.scale.x,
      side = s === 'L' ? 0 : 1,
      stood = (this.base[side] * this.leg - this.shown.push) / 0.92,
      heel = (this.heel[side] * (1 - w * 0.5) * Math.PI) / 180;
    let tx = A.x + (stood - A.x) * this.based + pace(g) * span * w;
    const step = this.aim.captured ? Math.max(0, this.aim.foot[s === 'L' ? 0 : 1] - 0.03) * this.leg * (1 - w) : 0,
      ty =
        (this.restFoot + step + Math.max(0, -Math.sin(g)) * 0.13 * w + Math.sin(heel) * this.leg * 0.2 - this.body.position.y) /
        this.body.scale.y;
    const cos = Math.cos(this.yaw) * this.body.scale.x,
      foot = this.hold[s],
      other = this.hold[s === 'L' ? 'R' : 'L'],
      goal = this.group.position.x + tx * cos;
    let up = 0;
    if (!this.homing || Math.abs(goal - foot.at) > 1.6) foot.t = -1;
    else {
      const off = Math.abs(goal - foot.at);
      if (foot.t < 0 && (off > 0.09 || foot.high > 0.06) && (other.t < 0 || other.t > 3 || off > 0.4 || foot.high > 0.06)) {
        foot.from = foot.at;
        foot.t = 0;
      }
      if (foot.t >= 0) {
        foot.t += this.pacing;
        const u = Math.min(1, foot.t / STEP);
        foot.at = foot.from + (goal - foot.from) * u * u * (3 - 2 * u);
        // a paw that was still in the air comes down on its way
        up = Math.max(Math.sin(u * Math.PI) * Math.min(0.13, Math.abs(goal - foot.from) * 0.32), foot.high * (1 - u) ** 2 * (1 + 2 * u));
        if (u >= 1) {
          foot.t = -1;
          foot.high = 0;
        }
      }
      tx = (foot.at - this.group.position.x) / cos;
    }
    const max = (l1 + l2) * 0.995,
      dy = ty + up - H.y,
      reach = Math.sqrt(Math.max(0.01, max * max - dy * dy));
    if (this.lunge && this.aim.plant[s === 'L' ? 0 : 1] > 0.5) tx += s === this.back ? -this.lunge : this.lunge * 0.25; // the back foot holds the floor
    tx = Math.max(H.x - reach, Math.min(H.x + reach, tx));
    const dist = Math.max(Math.abs(l1 - l2) + 0.02, Math.min(max, Math.hypot(tx - H.x, dy)));
    const thigh = Math.atan2(dy, tx - H.x) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
    const kx = H.x + Math.cos(thigh) * l1,
      ky = H.y + Math.sin(thigh) * l1,
      turn = (v: number) => Math.atan2(Math.sin(v), Math.cos(v)) * weight;
    const a = turn(thigh - Math.atan2(K.y - H.y, K.x - H.x)),
      b = turn(Math.atan2(ty + up - ky, tx - kx) - Math.atan2(A.y - K.y, A.x - K.x));
    this.spin('leg' + s, a);
    this.spin('shin' + s, b - a);
    // The heel lifts as the leg swings through.
    this.spin('foot' + s, -b - Math.max(0, -Math.sin(g + 0.5)) * 0.4 * w - heel * weight);
  }
  protected lunge = 0;
  protected ram = 0;
  protected back: 'L' | 'R' = 'L';
  protected limb: 'armL' | 'armR' | 'legL' | 'legR' = 'armR';
  protected target = new THREE.Vector3();
  protected live = false;
  protected clasp(h: Hold, foe: Ground) {
    const on = ([a, b, c, d]: readonly [number, number, number, number]) => {
      const k = Math.min((h.t - a) / (b - a), (d - h.t) / (d - c)),
        u = Math.max(0, Math.min(1, k));
      return u * u * (3 - 2 * u);
    };
    const [near, far] = this.body.rotation.y < 1.2 ? ['R', 'L'] : ['L', 'R'],
      side = (n: string) => (/[NF]$/.test(n) ? n.slice(0, -1) + (n.endsWith('N') ? near : far) : n);
    for (const { limb, to, when, gap = foe.look.body.hide } of this.look.body.clasp) {
      const w = on(when),
        l = side(limb);
      if (w <= 0) continue;
      // a cub is held around the middle: it has no shoulders to speak of
      const T = foe.tiny ? this.target.copy(foe.tiny) : foe.bones.get(side(to))!.b.getWorldPosition(this.target),
        S = this.bones.get(l)!.b.getWorldPosition(this.h);
      T.addScaledVector(S.sub(T).normalize(), gap);
      this.reachFor(l, T, w);
    }
  }
  /** The middle of the body while a cub stands in this place. */
  get tiny(): THREE.Vector3 | null {
    return null;
  }
  /** How much further than the hand its tool strikes now, metres. */
  beyond = 0;
  /** Path of the striking limb for the light it leaves in the air: joint and tip. */
  blade(root: THREE.Vector3, tip: THREE.Vector3) {
    if (this.lashing) {
      this.at('tail2', root);
      this.at('tail3', tip);
      this.p0.copy(tip).sub(root);
      tip.addScaledVector(this.p0, 0.9);
      root.copy(tip).addScaledVector(this.p0.normalize(), -0.2);
      return true;
    }
    if (!this.live) return false;
    const s = this.limb.slice(3),
      arm = this.limb.startsWith('arm');
    this.at((arm ? 'fore' : 'shin') + s, root);
    this.at((arm ? 'hand' : 'foot') + s, tip);
    this.p0.copy(tip).sub(root).normalize();
    tip.addScaledVector(this.p0, arm ? this.look.body.claws : 0.16);
    return true;
  }
  protected lashing = false;
  protected off = 0;
}
