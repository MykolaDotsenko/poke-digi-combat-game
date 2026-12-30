import { Wardrobe } from './wardrobe';
import { JOINTS, PARENT, Shape, direct, mirror, type Blow } from '../motion';
import * as THREE from 'three/webgpu';
import { bend, blend, ease, grounded, through, twist, under } from '../body';
import { Leisure, habitsOf, type Habit } from '../habit';
import { footed } from '../moves';
import { mannerOf } from '../manner';
import { EASE } from '../poses';
import { hinge } from '../face/mood';
import { Drag, spinOf, turnOf } from './strand';
import { Parley } from '../parley';
import { FORE, type Moment } from './skeleton';
import { MM } from '../units';
import { moveOf } from '../../sim/fighter';
import { CAST, type Fighter } from '../../sim/types';

/** A change of movement runs through the body as a wave: hips first, then the trunk, then the limbs from the root to the tip. */
const WAVE = JOINTS.map(
  (n) =>
    ({ hips: 0.8, spine: 0.9, chest: 1, head: 1.35, arm: 1.05, fore: 1.3, hand: 1.65, leg: 0.9, shin: 1, foot: 1.1 })[
      n.replace(/[LR]$/, '')
    ] ?? 1,
);

/** The pose of the moment: which movement plays, how it melts into the next, and everything loose that trails behind. */
export class Poser extends Wardrobe {
  protected aim = new Shape();
  protected shown = new Shape();
  protected cue = '';
  protected soft = 1;
  protected since = 99;
  /** What is left of the previous movement: it melts away while the new one already plays. */
  protected rest = JOINTS.map(() => new THREE.Vector3());
  /** How fast every joint is turning, and how much of that the new movement took over. */
  private pace = JOINTS.map(() => new THREE.Vector3());
  protected swing0 = JOINTS.map(() => new THREE.Vector3());
  private last = JOINTS.map(() => new THREE.Quaternion());
  protected drags = { head: new Drag(0.9, 0.3), handL: new Drag(1.7, 0.55), handR: new Drag(1.7, 0.55) };
  private limbQ = new THREE.Quaternion();
  protected carry = { push: 0, lift: 0, jaw: 0, squint: 0 };
  protected jerk = 0;
  protected jerkV = 0;
  protected bend = 0;
  protected bendV = 0;
  protected air = false;
  protected touch = 99;
  protected flight = -1;
  protected goal90 = 90;
  protected speed = 0;
  protected sway = 0;
  protected lastX = 0;
  /** Whether nobody is going to fight, and how much the body believes it by now. */
  calm = false;
  protected eased = 0;
  /** Has the word before a fight. */
  readonly parley = new Parley();
  private atEase(p: Moment) {
    const { f, ticks, time } = p,
      { aim } = this;
    const { leisure } = this;
    const walks = leisure.led && (f.state === 'walk' || f.state === 'back');
    leisure.tick(ticks, this.calm && this.free && (f.state === 'idle' || leisure.led));
    this.face.whim = leisure.mood;
    if (walks && leisure.now) return this.stroll(f, time);
    if (f.state !== 'idle') {
      this.eased = this.calm ? 1 : 0; // the change of movement softens this by itself
      return;
    }
    this.eased += ((this.calm ? 1 : 0) - this.eased) * (1 - 0.9 ** ticks);
    if (this.eased < 0.01) return;
    const loose = grounded(mannerOf(f.char).poses.ease ?? EASE),
      k = this.eased,
      s = Math.sin(time * 1.3);
    // weight goes slowly from one leg to the other, the arms follow late, the head looks around
    bend(loose, 1, 0.8 * s, 1.6 * s);
    bend(loose, 3, 2 * Math.sin(time * 0.9), 0);
    twist(loose, 3, 9 * Math.sin(time * 0.53) ** 3);
    bend(loose, 4, 3 * Math.sin(time * 1.3 - 0.9));
    bend(loose, 7, 3 * Math.sin(time * 1.3 - 1.4));
    footed([0.24, -0.2, 0], loose);
    this.loose.copy(loose);
    const h = leisure.now,
      own = leisure.k;
    if (h && own) {
      const { fuss } = this;
      through(leisure.t, h.keys, true, fuss);
      const [far, near] = fuss.plant;
      footed([h.feet?.[0] ?? 0.24, h.feet?.[1] ?? -0.2, 0], fuss);
      fuss.plant[0] = far;
      fuss.plant[1] = near;
      h.move?.(leisure.t, fuss);
      under.copy(this.loose);
      blend(under, fuss, own, this.loose);
    }
    under.copy(aim);
    blend(under, this.loose, ease(k), aim);
    aim.look = 1 - own * (1 - (h?.gaze?.(leisure.t) ?? 0));
    if (k > 0.5 || under.captured) aim.captured = true;
  }
  /** Where the legs are in their round, and how far the body has gone over to walking. */
  protected gait = 0;
  protected stride = 0;
  /** Goes somewhere without a fight in mind: the legs step as always, everything above them is at ease. */
  private stroll(f: Fighter, time: number) {
    const { aim } = this,
      loose = grounded(mannerOf(f.char).poses.ease ?? EASE),
      a = Math.sin(this.gait);
    this.eased = 1;
    bend(loose, 4, 15 * a);
    bend(loose, 7, -15 * a);
    bend(loose, 3, 1.5 * Math.sin(time * 3), 0);
    twist(loose, 2, 5 * a);
    for (let i = 1; i < 10; i++) aim.q[i].slerp(loose.q[i], 0.92);
    aim.q[0].slerp(loose.q[0], 0.6);
    aim.root.y += (loose.root.y - aim.root.y) * 0.55;
    aim.jaw = aim.squint = 0;
  }
  /** Its habits, and whether it has the time for them now. */
  readonly leisure = new Leisure<Habit>(habitsOf(this.char).grown, CAST.indexOf(this.char));
  free = false;
  private fuss = new Shape();
  private loose = new Shape();
  /** A habit is a movement of its own, so that one that is broken off melts away like any other. */
  private whimsy(p: Moment) {
    this.atEase(p);
    return this.leisure.now?.name ?? '';
  }
  /** How long it has stood on the floor, and how far it has turned over in the air. */
  protected tumble(p: Moment) {
    const { f, ticks, scene, hold } = p;
    const make = this.look.body;
    this.touch =
      f.y > 0
        ? 0
        : f.state === 'attack' || f.state === 'down' || f.state === 'getup' || f.state === 'dash' || f.state === 'backdash' || hold || scene
          ? 99
          : this.touch + ticks;
    p.flying = f.state === 'launched' || (f.state === 'ko' && f.y > 0);
    const b = this.blow;
    if (p.flying) {
      // The turn is spread over the time left in the air, so the back always meets the floor.
      const g = 9,
        left = (f.vy + Math.sqrt(Math.max(0, f.vy * f.vy + 2 * g * f.y))) / g,
        mark = f.combo * 8 + (f.state === 'ko' ? 1 : 0);
      if (mark !== this.flight) {
        if (this.flight < 0) b.turn = 0;
        this.flight = mark;
        this.goal90 = 90 + (b.turn > 96 ? 360 : 0) + (left > make.tumble && b.turn < 96 ? 360 : 0);
      }
      b.turn += (this.goal90 - b.turn) * Math.min(1, ticks / Math.max(1, left + 1));
    } else {
      this.flight = -1;
      b.turn = f.state === 'down' || f.state === 'ko' ? 90 : 0;
    }
  }
  /** Asks for the pose of this moment and lets the previous movement melt into it. */
  protected blend(p: Moment) {
    const { f, ticks, time, scene, hold } = p,
      { aim, shown } = this,
      b = this.blow;
    b.landed = this.touch;
    b.run = this.strides;
    b.sail = this.sail;
    this.parley.tick(ticks, f, this.face.speech.lips.open);
    const cue = direct(f, time, aim, b, scene, hold);
    this.parley.shape(f, time, aim);
    const key = cue.key + f.facing + this.whimsy(p);
    if (f.facing < 0) mirror(aim);
    if (aim.captured) {
      const { fit } = this.bodies[this.worn];
      for (let i = 0; i < JOINTS.length; i++) {
        const p = PARENT[i];
        aim.q[i].multiply(fit[i]);
        if (p >= 0) aim.q[i].premultiply(this.sq.copy(fit[p]).invert());
      }
    }
    p.calm = f.state === 'idle' || f.state === 'crouch' || f.state === 'guard' || f.state === 'win';
    const push = aim.captured ? aim.root.x * this.leg * 0.9 : aim.push;
    if (key !== this.cue) {
      if (this.cue) {
        this.rest.forEach((q, i) => {
          spinOf(this.q.copy(aim.q[i]).invert().premultiply(shown.q[i]), q);
          // A body in motion stays in motion: the old speed carries on and dies away. A blow taken stops most of it.
          this.swing0[i]
            .copy(this.pace[i])
            .multiplyScalar(f.state === 'hit' || f.state === 'launched' ? 0.2 : 0.75)
            .clampLength(0, 0.3);
        });
        this.carry = { push: shown.push - push, lift: shown.lift - aim.lift, jaw: shown.jaw - aim.jaw, squint: shown.squint - aim.squint };
        this.since = 0;
        this.soft = cue.soft;
      }
      this.cue = key;
    }
    this.since += ticks;
    // The old movement fades like a damped spring, so nothing ever pops from pose to pose.
    const t3 = (3 * this.since) / this.soft,
      left = this.since > this.soft * 4 ? 0 : (1 + t3) * Math.exp(-t3);
    for (let i = 0; i < JOINTS.length; i++) {
      const w = 3 / (this.soft * WAVE[i]),
        t = this.since,
        fade = t * w > 14 ? 0 : Math.exp(-t * w);
      if (fade) {
        this.tmp
          .copy(this.rest[i])
          .multiplyScalar(1 + w * t)
          .addScaledVector(this.swing0[i], t);
        shown.q[i].copy(turnOf(this.tmp.multiplyScalar(fade), this.q)).multiply(aim.q[i]);
      } else shown.q[i].copy(aim.q[i]);
      if (ticks) {
        spinOf(this.q.copy(this.last[i]).invert().premultiply(shown.q[i]), this.pace[i]).divideScalar(ticks);
        this.last[i].copy(shown.q[i]);
      }
    }
    shown.push = push + this.carry.push * left;
    shown.lift = aim.lift + this.carry.lift * left;
    shown.jaw = aim.jaw + this.carry.jaw * left;
    shown.squint = aim.squint + this.carry.squint * left;
  }
  /** Turns the joints: the pose itself, breath, the shake of a blow, eyes kept on the opponent. */
  protected spine(p: Moment) {
    const { f, ticks } = p,
      { aim, shown } = this,
      make = this.look.body;
    // Blows shake the spine, landings press the body down.
    const down = f.y > 0;
    if (this.air && !down && f.state !== 'ko' && f.state !== 'down') this.bendV += make.land;
    this.air = down;
    for (let i = 0; i < Math.min(ticks, 5); i++) {
      this.jerkV += -this.jerk * 0.16 - this.jerkV * 0.24;
      this.jerk += this.jerkV;
      this.bendV += -this.bend * 0.09 - this.bendV * 0.3;
      this.bend += this.bendV;
    }
    const breath = (p.breath = p.calm ? Math.sin(p.time * make.breath) : 0),
      lean = Math.max(-1, Math.min(1, this.speed * 9)),
      G = this.world.identity();
    // Nobody walks with the legs alone: the hips swing with the step, the shoulders answer, the arms come a little later.
    const w = this.stride,
      step = Math.cos(this.gait) * w,
      sway = Math.sin(this.gait) * w,
      late = Math.cos(this.gait - 0.7) * w;
    const spread = aim.captured && !aim.free ? make.elbows : 0;
    JOINTS.forEach((n, i) => {
      const D = this.q.copy(shown.q[i]);
      if (n === 'hips') D.premultiply(this.turn(0.045 * sway, 0.1 * step, -lean * 0.1));
      else if (n === 'spine') D.multiply(this.turn(0, 0, this.jerk * 0.5 - breath * 0.02));
      else if (n === 'chest') D.multiply(this.turn(-0.05 * sway, -0.15 * step, this.jerk * 0.7 + breath * 0.035));
      else if (n.startsWith('arm'))
        D.premultiply(
          this.turn((n === 'armR' ? -1 : 1) * spread, 0, -this.jerk * 0.8 + breath * 0.03 + 0.09 * (n === 'armR' ? late : -late)),
        );
      // Muzzles are longer than faces: open the elbows a little so the guard does not hide them.
      if (aim.captured && n.startsWith('fore')) D.slerp(this.sq.identity(), make.reach);
      if (n === 'hips' || n === 'spine' || n === 'chest') G.multiply(D);
      if (n === 'head') {
        // Eyes stay on the opponent while the body twists under them.
        const upright = Math.max(0, Math.min(1, (this.tmp.set(0, 1, 0).applyQuaternion(G).y - 0.45) * 3)),
          gaze = aim.captured && !aim.free && f.state !== 'win' ? 0.72 * upright * aim.look * (f.state === 'taunt' ? this.parley.k : 1) : 0;
        if (gaze) D.slerp(this.sq.copy(G).invert(), gaze);
        D.multiply(this.turn(0, 0, this.jerk * 1.3 - breath * 0.02));
        if (make.plumed) {
          // A long neck shares the turn of the head among its joints and keeps its S: drawn back in rest, shot out straight behind the beak.
          const s = this.crook + breath * 0.05,
            part = this.nq.identity().slerp(D, 0.38),
            set = (n: string, q: THREE.Quaternion, z: number) => {
              const b = this.bones.get(n)!;
              b.b.quaternion
                .copy(b.inv)
                .multiply(this.q2.setFromAxisAngle(FORE, z * f.facing).premultiply(q))
                .multiply(b.parent)
                .multiply(b.rest);
            };
          set('neck1', part, s * 0.62);
          set('neck2', part, -s * 0.95);
          D.premultiply(this.nq.multiply(part).invert());
          D.premultiply(this.q2.setFromAxisAngle(FORE, s * 0.33 * f.facing));
        }
      }
      // The head comes after the chest, the hands after the forearms.
      if (n === 'chest') this.limbQ.copy(G);
      if (n === 'head') D.premultiply(this.drags.head.follow(this.limbQ, ticks, this.sq));
      if (n === 'handL' || n === 'handR') {
        const s = n.slice(4) as 'L' | 'R',
          fore = this.limbQ
            .copy(G)
            .multiply(shown.q[JOINTS.indexOf(`arm${s}`)])
            .multiply(shown.q[JOINTS.indexOf(`fore${s}`)]);
        D.premultiply(this.drags[n].follow(fore, ticks, this.sq));
      }
      const b = this.bones.get(n)!;
      b.b.quaternion.copy(b.inv).multiply(D).multiply(b.parent).multiply(b.rest);
    });
  }
  /** Everything that hangs loose: tail or plumage, crest, crystals, cloth. */
  protected trail(p: Moment) {
    const { f, ticks, time } = p,
      { aim } = this,
      make = this.look.body;
    // What only hangs starts every frame from its place, otherwise its bends would pile up.
    for (const { bones } of make.loose)
      for (const n of bones) {
        const b = this.bones.get(n);
        b?.b.quaternion.copy(b.rest);
      }
    // Loose parts trail behind the motion.
    const dx = (p.dx = (f.x - this.lastX) * MM * f.facing);
    this.lastX = f.x;
    if (ticks) this.speed += (dx / ticks - this.speed) * Math.min(1, ticks * 0.2);
    this.sway += (Math.max(-1, Math.min(1, dx * 9)) + f.vy * 0.003 - this.sway) * Math.min(1, ticks * 0.16);
    const w = (o: number, a: number) => Math.sin(time * 3.6 + o) * a,
      s = this.sway,
      power = f.surge > 0 ? 1 : 0,
      lash = make.sweep === 'tail';
    // On its back the tail curls towards the feet instead of through the floor.
    this.curl +=
      ((f.state === 'launched' ||
      f.state === 'down' ||
      f.state === 'ko' ||
      f.state === 'thrown' ||
      (lash && f.y > 0 && moveOf(f)?.id === 'dive')
        ? 1
        : 0) -
        this.curl) *
      Math.min(1, ticks * 0.3);
    const c = aim.loose ? 1 : this.curl;
    this.ball +=
      ((lash && (aim.loose || (f.y > 0 && moveOf(f)?.id === 'dive')) ? 1 : 0) - this.ball) * Math.min(1, ticks * (aim.loose ? 0.5 : 0.3));
    const wrap = this.ball * 46; // rolled up, the tail closes the wheel
    // A heavy tail slides over the floor, never through it.
    const tip = this.bones.get('tail3')?.b.getWorldPosition(this.tmp).y ?? 1;
    if (ticks) this.tailUp = Math.max(0, Math.min(40, this.tailUp + Math.max(-1.2, (0.3 - tip) * 26) * (c > 0.2 ? -1 : 1)));
    const u = this.tailUp,
      bend = (this.whip += (aim.tail * f.facing - this.whip) * Math.min(1, ticks * 0.55)),
      whirl = ['sweep', 'tail'].includes(moveOf(f)?.id ?? '') && lash ? Math.min(1, Math.abs(bend) / 14) : 0;
    for (const n of ['tail2', 'tail3']) {
      const b = this.bones.get(n);
      b?.b.position.copy(b.pos).multiplyScalar(1 + 0.3 * whirl);
    } // at full speed the tail draws out
    // On four legs, or hanging on it, a great tail streams behind instead of standing over the head.
    this.stream +=
      ((mannerOf(f.char).banner && (this.sail || (aim.four && this.strides !== undefined)) ? 1 : 0) - this.stream) *
      Math.min(1, ticks * 0.35);
    const t = this.stream;
    if (make.plumed) this.wing(f, ticks, time, s, c, u);
    else {
      this.rotate('tail1', w(0, 6) - s * 10 + c * 62 + t * 112 - u, 0, w(1, 12) + bend * 0.7);
      this.rotate('tail2', w(-0.8, 8) - s * 12 + c * 24 + t * 20 + wrap - u * 0.5, 0, w(0.2, 14) + bend);
      this.rotate('tail3', w(-1.6, 10) - s * 14 + wrap - u * 0.3, 0, w(-0.6, 14) + bend);
    }
    this.rotate('crest', w(2, 3) + s * 12 - power * 16, 0, w(1.4, 3));
    // A long nose is never still: it asks the air, in short questions.
    const ask = Math.max(0, Math.sin(time * 1.3)) * Math.sin(time * 17);
    this.rotate('nose1', w(0.8, 5) - s * 8 + ask * 3, 0, w(1.9, 6));
    this.rotate('nose2', w(-0.2, 9) - s * 14 + ask * 7, 0, w(0.7, 10) + ask * 3);
    // Awakening: crystals burst out with a little overshoot, then hum.
    this.wakeV += ((power - this.wake) * 0.16 - this.wakeV * 0.3) * Math.min(2, ticks);
    this.wake = Math.max(0, this.wake + this.wakeV * Math.min(2, ticks));
    const grow = Math.max(0.001, Math.min(this.wake, 1.2) * (1 + Math.sin(time * 9) * 0.015));
    this.rotate('wake1', w(0.5, 2) + s * 6, 0, 0);
    this.rotate('wake2', 0, 0, 0);
    for (const n of ['wake1', 'wake2', 'wakeL', 'wakeR']) this.bones.get(n)?.b.scale.setScalar(grow);
    const { cape } = make;
    this.rotate('cloth1', cape ? -8 - s * 44 + w(0.4, 9) : -s * 26 + w(0.4, 4), 0, cape ? w(0, 12) : 0);
    this.rotate('cloth2', cape ? -4 - s * 22 + w(-0.7, 14) : -s * 18 + w(-0.7, 6), 0, cape ? w(-1, 18) : 0);
  }
  /** What it feels, and the eyes torn open by it. The jaw already hangs as the pose wants; feeling lets it drop further. */
  protected eyes(p: Moment) {
    const { f, ticks, time, stopped, foe, hold, scene } = p,
      { face, shown } = this;
    face.update({
      f,
      ticks,
      time,
      stopped,
      foe,
      shut: shown.squint,
      held: hold ? !hold.by : false,
      holds: !!hold?.by || (!!scene && f.state === 'attack'),
    });
    this.rotate('jaw', hinge(shown.jaw - face.gape * Math.max(0, 1 + shown.jaw / 24) + p.breath * 1.2, this.look.body.jaw), 0, 0);
    this.bones.get('eyes')?.b.scale.setScalar(1 + face.wide * 0.13);
  }
  protected whip = 0;
  protected tailUp = 0;
  protected curl = 0;
  protected ball = 0;
  protected wake = 0;
  protected wakeV = 0;
  protected crook = 0.5;
  protected fan = 0;
  protected fanV = 0;
  protected wasQ = [new THREE.Quaternion(), new THREE.Quaternion()];
  protected lag = [0, 0];
  /** What belongs to the crane alone: how the neck is drawn, and how the long feathers of arms and tail open and trail. */
  protected wing(f: Fighter, ticks: number, time: number, sway: number, lying: number, up: number) {
    const m = moveOf(f),
      st = m ? (f.t < m.startup ? 0 : f.t < m.startup + m.active ? 1 : 2) : -1,
      k = m && !st ? f.t / m.startup : 0,
      beak = !!m && ['rush', 'pierce'].includes(m.id),
      hurt = f.state === 'hit' || f.state === 'launched' || f.state === 'down' || f.state === 'ko';
    const want = hurt
      ? 0.1
      : beak
        ? st === 0
          ? 0.5 + k * 0.75
          : st === 1
            ? -0.12
            : 0.35
        : m
          ? st === 1
            ? 0.28
            : 0.5
          : f.state === 'crouch'
            ? 0.85
            : f.state === 'guard' || f.state === 'blockstun'
              ? 0.95
              : f.y > 0
                ? 0.15
                : f.state === 'win' || f.state === 'surging'
                  ? 0.1
                  : 0.55;
    this.crook += (want - this.crook) * (1 - (beak && st === 1 ? 0.25 : 0.74) ** ticks);
    const wide = hurt
      ? 0.5
      : m && (m.heavy || m.cost)
        ? st === 0
          ? 0.35 + k * 0.5
          : st === 1
            ? 1
            : 0.45
        : m
          ? st === 1
            ? 0.6
            : 0.3
          : f.y > 0
            ? 0.95
            : f.state === 'surging' || f.state === 'win' || f.state === 'taunt'
              ? 1
              : f.state === 'dash' || f.state === 'backdash'
                ? 0.5
                : f.state === 'guard' || f.state === 'blockstun'
                  ? 0.12
                  : 0.22 + 0.05 * Math.sin(time * 2.4);
    for (let i = 0; i < Math.min(ticks, 5); i++) {
      this.fanV += (wide - this.fan) * 0.14 - this.fanV * 0.42;
      this.fan += this.fanV;
    }
    ['L', 'R'].forEach((s, i) => {
      // Feathers drag behind the turn of the forearm and swing through when it stops.
      const q = this.shown.q[JOINTS.indexOf(('fore' + s) as 'foreL')],
        a = this.shown.q[JOINTS.indexOf(('arm' + s) as 'armL')],
        now = this.nq.copy(a).multiply(q),
        was = this.wasQ[i],
        z = 2 * (now.z * was.w - now.w * was.z) * f.facing;
      was.copy(now);
      if (ticks) this.lag[i] += (Math.max(-0.8, Math.min(0.8, (z / ticks) * 5)) - this.lag[i]) * Math.min(1, 0.3 * ticks);
      const d = f.facing,
        l = this.lag[i] * -34,
        o = this.fan;
      this.local('vane' + s, (l + (o - 0.2) * 14 - sway * 8) * d, Math.sin(time * 2 + i) * 2);
      this.local('fan' + s, (l * 1.5 + (o - 0.2) * 44 - sway * 12 + Math.sin(time * 2.6 + i * 2) * 3) * d, 0);
    });
    const w = (o: number, a: number) => Math.sin(time * 2.2 + o) * a,
      open = this.fan * 7;
    this.rotate('tail1', w(0, 3) - sway * 12 - open + lying * 34 - up * 0.6, 0, w(1, 4));
    this.rotate('tail2', w(-0.8, 3) - sway * 10 - open, 0, w(0.2, 5));
    this.rotate('tail3', w(-1.6, 4) - sway * 10 - open, 0, w(-0.6, 5));
  }
  /** Strides of a run through open country; undefined = in the ring. */
  strides?: number;
  /** 1 = the tail streams behind */ private stream = 0;
  /** hangs in the air on a tail or on wings */ sail = false;
  /** Where the last blow landed: 0 head, 1 body, 2 legs; 3 = slammed flat by a throw. */
  readonly blow: Blow = { zone: 1, hard: false, side: 1, turn: 0, landed: 99 };
  hitFlash(v: number, power = 0) {
    this.flash.value = v;
    this.jerkV += power;
  }
}
