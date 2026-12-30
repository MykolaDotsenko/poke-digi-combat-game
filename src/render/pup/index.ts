import * as THREE from 'three/webgpu';
import { Cub } from '../cub';
import { MM } from '../units';
import { def, fighter, moveOf } from '../../sim/fighter';
import type { CharId, Fighter } from '../../sim/types';
import type { Hold } from '../motion';
import { KEYS, clock, put, rest, through, type Full, type Pose } from './pose';
import { Leisure, habitsOf, type Whim } from '../habit';
import { CAST } from '../../sim/types';
import { PLAIN } from '../../sim/constants';
import type { Manners } from './common';
import { mannersOf } from './moves';
import { Chatter } from './chat';
import { Spring } from './spring';
import type { Face } from '../face';
import type { Words } from '../words';

const RAD = Math.PI / 180,
  /** how far the body turns to the camera, so that both eyes are seen */ OPEN = 0.42,
  WHITE = new THREE.Color('#ffffff'),
  WHOLE = new Set<string>(['pitch', 'yaw', 'roll']);
/** What the picture tells a cub every frame. */
export interface Beat {
  f: Fighter;
  ticks: number;
  time: number;
  stopped: boolean;
  foe?: Fighter;
  hold?: Hold;
  blow: { zone: number; hard: boolean; side: number };
}

/** A cub in the ring. The young at its edge are the same sculpt, but only look and hop. */
export class Pup extends Cub {
  private k!: Manners;
  private turn = new THREE.Group();
  private inner = new THREE.Group();
  private now = rest();
  private want = rest();
  private from = rest();
  private key = '';
  private since = 99;
  private gait = 0;
  private wasX = 0;
  private springs = { ear: new Spring(), tail: new Spring(), wag: new Spring(), sq: new Spring() };
  private wasPitch = 0;
  /** 0..1: how far it has swollen into its elder */ grown = 0;
  live: 'paw' | 'tail' | 'nose' | '' = '';

  static async fighter(char: CharId, alt: boolean, echo: boolean) {
    const p = (await Cub.create(char, { alt, echo, make: Pup })) as Pup;
    p.k = mannersOf(char);
    p.inner.add(...p.group.children);
    p.turn.add(p.inner);
    p.group.add(p.turn);
    return p;
  }
  /** Its habits, and whether it has the time for them now. */
  readonly leisure = new Leisure<Whim>(habitsOf(this.char).cub, CAST.indexOf(this.char));
  free = false;
  /** Has the word. */
  readonly chatter = new Chatter();
  rest() {
    this.free = false;
    this.chatter.rest();
    this.leisure.rest();
    put(this.now, this.k.stand);
    Object.values(this.springs).forEach((s) => s.rest());
    this.key = '';
    this.since = 99;
    this.grown = 0;
    this.face.rest();
    this.pw.flash.value = this.pw.glow.value = 0;
    this.pw.gone && (this.pw.gone.value = -1);
  }
  flash(v: number) {
    this.pw.flash.value = v;
  }
  fade(k: number) {
    if (this.pw.gone) this.pw.gone.value = k > 0 ? k * 2.2 : -1;
  }
  /** What the body wants to do now; answers with the name of the action and how softly it takes over from the last one. */
  private act({ f, time, hold, blow, foe }: Beat, out: Full): [string, number] {
    const { k } = this,
      s = f.state,
      m = moveOf(f),
      breath = Math.sin(time * 4.2 + (f.facing > 0 ? 0 : 1.7));
    const stand = (p: Pose, extra: Pose = {}) => {
      put(out, p);
      for (const [n, v] of Object.entries(extra)) out[n as keyof Full] += v as number;
    };
    if (hold && !hold.by) {
      // Carried: the legs paddle, the ears hang.
      const p = Math.sin(time * 22) * 30;
      stand({
        pitch: hold.a,
        fr: 20 + p,
        fl: 20 - p,
        br: -20 - p,
        bl: -20 + p,
        ear: -40,
        jaw: 0.8,
        tail: -30,
        wing: 0.7 + 0.3 * Math.sin(time * 40),
        shut: 0.3,
      });
      return ['held', 5];
    }
    if (hold?.by) {
      through(k.grab, hold.t, out);
      if (out.wing) out.wing *= 0.7 + 0.3 * Math.sin(time * 60);
      return ['grab', 3];
    }
    switch (s) {
      case 'attack': {
        if (!m) break;
        const u = clock(f.t, m.startup, m.active, m.recovery),
          spin = k.spins[m.id];
        through(k.moves[m.id] ?? k.moves.light, u, out);
        if (spin) {
          const a = spin.from ?? 1,
            b = spin.to ?? 2;
          out[spin.by] += 360 * spin.turns * Math.max(0, Math.min(1, (u - a) / (b - a)));
        }
        if (out.wing > 0.4) out.wing *= 0.75 + 0.25 * Math.sin(time * 48);
        return [m.id + f.lastHit * 0, 2];
      }
      case 'walk':
      case 'back': {
        const a = this.gait * Math.PI * 2,
          w = k.swing,
          up = Math.abs(Math.sin(a));
        const two = !this.has('legFR');
        stand(k.stand, {
          fr: Math.sin(a) * w,
          bl: Math.sin(two ? a + Math.PI : a + 0.5) * w,
          fl: -Math.sin(a) * w,
          br: Math.sin(two ? a : a + 0.5 + Math.PI) * w,
          y: up * k.bounce * 1.6,
          roll: Math.sin(a) * (two ? 9 : 3),
          bend: Math.sin(a * 2) * 4,
          nod: s === 'back' ? 8 : -Math.sin(a * 2) * 5,
          pitch: s === 'back' ? 4 : -2,
          wag: Math.sin(a) * 14,
          wing: two ? 0.12 + up * 0.14 : 0,
        });
        return [s, 5];
      }
      case 'crouch':
        // haunches wriggle before the leap
        stand(k.crouch, { roll: Math.sin(time * 11) * 2.4, wag: Math.sin(time * 9) * 16, sq: breath * 0.012 });
        return ['crouch', 4];
      case 'prejump':
        stand({ sq: 0.66, bend: -10, ear: -20, fr: 14, fl: 14, br: 14, bl: 14, wing: 0.8 });
        return ['prejump', 2];
      case 'air': {
        const up = Math.max(-1, Math.min(1, f.vy / def(f).jump)),
          flap = f.vy < 0 && f.prev & 4 ? Math.sin(time * 52) * 0.4 + 0.6 : 0.5 + 0.5 * Math.sin(time * 34);
        stand({
          pitch: up * 34,
          bend: up * 8,
          sq: 1 + Math.abs(up) * 0.07,
          fr: up > 0 ? 66 * up : 44,
          fl: up > 0 ? 54 * up : 36,
          br: up > 0 ? -70 * up : 16,
          bl: up > 0 ? -60 * up : 10,
          ear: -44 * up,
          tail: -34 * up,
          wing: flap,
        });
        return ['air', 4];
      }
      case 'dash': {
        // one bound of a gallop
        const u = Math.min(1, f.t / 15),
          a = Math.sin(u * Math.PI * 2);
        stand({
          y: Math.sin(u * Math.PI) * 0.22,
          pitch: a * 10,
          bend: a * 12,
          fr: 70 * a + 10,
          fl: 60 * a + 10,
          br: -70 * a,
          bl: -60 * a,
          ear: -56,
          tail: 8,
          sq: 0.94,
          wing: 0.7,
        });
        return ['dash', 2];
      }
      case 'backdash': {
        const u = Math.min(1, f.t / 15);
        stand({
          y: Math.sin(u * Math.PI) * 0.34,
          pitch: 16 * Math.sin(u * Math.PI),
          fr: 46,
          fl: 40,
          br: 30,
          bl: 24,
          ear: 20,
          tail: 30,
          wing: 0.8,
        });
        return ['backdash', 2];
      }
      case 'guard':
      case 'blockstun': {
        const shove = s === 'blockstun' ? Math.max(0, 1 - f.t / 8) : 0;
        stand(k.guard, {
          sq: -0.1 * shove - (f.crouching ? 0.12 : 0) + breath * 0.01,
          pitch: 8 * shove,
          nod: -8 * shove,
          roll: Math.sin(time * 44) * 1.2,
        });
        return ['guard', 2];
      }
      case 'hit': {
        if (f.asleep) {
          // the young sleep the way they do everything: at once and all the way
          const a = time * 1.6;
          stand({ nod: -32 + 4 * Math.sin(a), sq: 0.9 + 0.025 * Math.sin(a), roll: 5 * Math.sin(a * 0.5), ear: -40, shut: 1, wing: 0.1 });
          return ['doze', 3];
        }
        const { zone, hard, side } = blow,
          u = Math.exp(-f.t / (hard ? 9 : 5)),
          a = hard ? 1.25 : 0.8;
        stand({
          pitch: (zone < 2 ? 26 : -20) * u * a,
          yaw: side * 26 * u * a,
          roll: side * 12 * u * a,
          nod: (zone < 1 ? 40 : -16) * u * a,
          bend: 10 * u,
          sq: 0.94 - 0.1 * u,
          y: 0.12 * u * a,
          fr: 34 * u,
          fl: 20 * u,
          br: 20 * u,
          bl: 30 * u,
          ear: -56,
          jaw: 0.7 * u + 0.1,
          shut: 1,
          tail: -20 * u,
          wing: 0.8 * u,
        });
        // Bound in ice, or a guard broken: it sways on its feet.
        if (f.stun > 34 && f.t > 10) {
          out.roll += Math.sin(time * 5) * 9;
          out.look += Math.sin(time * 5 + 1) * 16;
        }
        return ['hit' + this.hits, 1];
      }
      case 'launched':
        stand({
          pitch: 40 + f.t * 11,
          roll: blow.side * 10,
          fr: 40,
          fl: 26,
          br: -36,
          bl: -24,
          wide: 24,
          ear: 30,
          jaw: 0.6,
          shut: 1,
          tail: 30,
          wing: 1,
        });
        return ['launched', 3];
      case 'thrown':
        stand({ fr: 30, fl: 30, br: -30, bl: -30, shut: 1 });
        return ['held', 4];
      case 'ko':
      case 'down': {
        // On its back with all paws up, which would be sweet if it had not lost.
        const kick = s === 'down' ? Math.sin(time * 9) * 12 : 0,
          bump = f.y > 0 ? 0 : Math.exp(-f.t / 8);
        if (s === 'ko' && f.y > 0) {
          stand({ pitch: 40 + f.t * 9, fr: 40, fl: 30, br: -36, bl: -30, wide: 24, ear: 30, shut: 1, jaw: 0.5, wing: 1 });
          return ['launched', 3];
        }
        stand({
          pitch: 180,
          roll: 14,
          bend: 8,
          nod: 22,
          fr: 26 + kick,
          fl: 8 - kick,
          br: -14 + kick,
          bl: 10 - kick,
          wide: 10,
          ear: 34,
          shut: 1,
          tail: -10,
          sq: 0.9 - bump * 0.12,
          y: bump * 0.1,
          wing: 0.5,
        });
        return ['down', 4];
      }
      case 'getup': {
        const u = Math.min(1, f.t / 14);
        stand({
          pitch: 180 * (1 - u) ** 2,
          roll: 90 * Math.sin(u * Math.PI),
          sq: 0.86 + 0.14 * u,
          ear: -20 * (1 - u),
          wing: 0.6 * (1 - u),
        });
        // shakes itself dry of it
        out.look += u > 0.7 ? Math.sin(time * 46) * 22 : 0;
        return ['getup', 3];
      }
      case 'surging':
        // Something in it is too big for it.
        stand({
          sq: 0.8 + this.grown * 0.4,
          bend: -10 + this.grown * 34,
          nod: -16 + this.grown * 40,
          ear: -30,
          shut: 1,
          fr: Math.sin(time * 50) * 3,
          wing: this.grown,
          tail: 40 * this.grown,
          y: this.grown * 0.25,
        });
        return ['surging', 3];
      case 'win':
        stand(k.win(time));
        return ['win', 6];
      case 'taunt':
        stand(k.roar(f.t));
        return ['taunt', 5];
    }
    const { leisure } = this;
    if (leisure.now) {
      through(leisure.now.frames, leisure.t, out);
      for (const [n, v] of Object.entries(leisure.now.move?.(leisure.t) ?? {})) out[n as keyof Full] += v;
      if (out.wing > 0.4) out.wing *= 0.75 + 0.25 * Math.sin(time * 48);
      return [leisure.now.name, 9];
    }
    // At ease, which for the young means never quite still.
    const near = foe && foe.y > 700 ? 14 : 0,
      play = Math.sin(time * 1.3);
    stand(k.stand, {
      sq: breath * 0.022,
      y: Math.max(0, Math.sin(time * 4.2)) * 0.02,
      nod: near + play * 3,
      tilt: Math.max(0, Math.sin(time * 0.7) - 0.6) * 40,
      look: Math.sin(time * 0.9) * 4,
      ear: Math.sin(time * 2.1) > 0.94 ? -30 : 0,
      wag: Math.sin(time * 3.1) * 16,
      roll: Math.sin(time * 2.1) * 1.4,
      wing: 0.06 + Math.max(0, Math.sin(time * 1.9) - 0.7) * 1.2,
    });
    return ['idle', 7];
  }
  /** It speaks with the voice of its elder and means what the elder means. */
  heed({ on, aside }: Words, { speech, meets }: Face) {
    Object.assign(this.chatter, { on, aside });
    Object.assign(this.face, { speech, meets });
    return this;
  }
  private hits = 0;
  private hitT = 0;

  play(b: Beat, element: THREE.Color) {
    const { f, ticks, time, stopped, hold, foe } = b,
      { k, now, want } = this,
      dir = f.facing;
    if (f.state === 'hit' && f.t < this.hitT) this.hits++;
    this.hitT = f.state === 'hit' ? f.t : 99;
    const dx = (f.x - this.wasX) * MM * dir;
    this.wasX = f.x;
    if (Math.abs(dx) < 1) this.gait += dx / k.stride;
    this.leisure.tick(ticks, this.free && (f.state === 'idle' || this.leisure.led));
    this.face.whim = this.leisure.mood;
    const [key, soft] = this.act(b, want);
    this.chatter.follow(ticks, 24, this.face.speech.lips.open);
    this.chatter.shape(k.chat, k.stand, time, want);
    if (key !== this.key) {
      this.key = key;
      this.since = 0;
      // whole turns that are over count for nothing
      for (const n of KEYS) this.from[n] = WHOLE.has(n) ? now[n] - 360 * Math.round((now[n] - want[n]) / 360) : now[n];
    } else this.since += ticks;
    const w = Math.min(1, (this.since + 1) / soft);
    for (const n of KEYS) now[n] = this.from[n] + (want[n] - this.from[n]) * w;

    // ---- where the body is ----
    const size = k.size * (1 + this.grown * 0.62),
      mid = k.middle * size,
      m = moveOf(f);
    let ahead = now.x * 0.5;
    if (b.foe && (m || hold?.by)) {
      // A share of the way: at 1 the nose touches the opponent, or the end of the blow's reach if nobody is there.
      const gap = Math.abs(b.foe.x - f.x) * MM - def(b.foe).width * MM * 0.16,
        reach = m && m.box[2] ? m.box[2] * MM + 0.1 : 1.3;
      ahead = now.x * Math.max(0, Math.min(gap, reach) - k.nose * size * 0.92);
    }
    const lift =
      hold && !hold.by
        ? mid + (hold.y * MM - mid) * Math.min(1, hold.t / 8)
        : hold?.by
          ? Math.max(mid * now.sq, hold.own * MM * 1.0)
          : f.y * MM + mid * now.sq + now.y;
    const jolt =
      stopped && (f.state === 'hit' || f.state === 'launched' || f.state === 'blockstun')
        ? Math.floor(time * 60) % 2
          ? 0.035
          : -0.035
        : 0;
    this.group.position.set(f.x * MM + ahead * dir + jolt, 0, 0);
    this.group.rotation.set(0, 0, 0);
    // A round body on the floor must not sink into it, whichever side is down.
    const down = Math.abs(Math.sin((now.pitch * RAD) / 2)),
      low = Math.max(f.y * MM, 0) + mid * (0.62 + 0.38 * (1 - down)) * now.sq;
    this.turn.position.y = Math.max(low, lift - (hold ? 0 : mid * now.sq * down * 0.3));
    this.turn.rotation.set(0, (dir > 0 ? -OPEN : Math.PI + OPEN) + now.yaw * RAD * dir, 0);
    const give = this.springs.sq.to(now.sq, 0.34, 0.42, ticks),
      flat = 1 / Math.sqrt(Math.max(0.5, give));
    this.turn.scale.set(size * flat, size * give, size * flat);
    this.inner.position.set(0, 0, 0);
    this.inner.rotation.set(now.roll * RAD, 0, now.pitch * RAD, 'ZYX');
    this.shift.position.set(0, -k.middle, 0);

    // ---- joints ----
    const whip = Math.max(-40, Math.min(40, (now.pitch - this.wasPitch) * (ticks ? 1 / ticks : 0))),
      fall = Math.max(-26, Math.min(26, f.vy * 0.16));
    this.wasPitch = now.pitch;
    const spinning = Math.abs(whip) > 14,
      ear = this.springs.ear.to(now.ear - fall - (spinning ? 0 : whip), 0.2, 0.3, ticks),
      tail = this.springs.tail.to(now.tail - fall * 1.2, 0.13, 0.26, ticks),
      wag = this.springs.wag.to(now.wag, 0.16, 0.3, ticks);
    const chest = this.has('chest');
    this.aim('chest', now.bend, 0, 0);
    this.aim('head', now.nod + (chest ? -now.bend * 0.6 : now.bend * 0.5), now.look, now.tilt);
    this.face.update({ f, ticks, time, stopped, foe, shut: now.shut, held: hold ? !hold.by : false, holds: !!hold?.by });
    this.stare();
    this.aim('jaw', -26 * Math.min(1.2, now.jaw + this.face.gape / 40), 0, 0);
    for (const [s, y] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      this.aim('ear' + s, -ear * 0.7, 0, y * Math.max(-24, Math.min(24, ear * 0.3)));
      const front = y > 0 ? now.fl : now.fr,
        back = y > 0 ? now.bl : now.br;
      this.aim('legF' + s, front, 0, -y * now.wide);
      this.aim('legB' + s, back, 0, -y * now.wide);
      this.aim('leg' + s, back, 0, -y * now.wide * 0.6);
      this.aim('wing' + s, now.wing * 24, 0, -y * now.wing * 98);
    }
    this.aim('crest', -ear * 0.3, 0, 0);
    const ask = Math.max(0, Math.sin(time * 1.9)) * Math.sin(time * 21);
    this.aim('nose1', -fall * 0.5 - whip * 0.2 + ask * 5, Math.sin(time * 1.4) * 8, 0);
    this.aim('nose2', -fall * 0.8 - whip * 0.3 + ask * 10, Math.sin(time * 1.4 - 0.7) * 12, 0);
    this.aim('tail1', -tail * 0.7, wag * 0.7, 0);
    this.aim('tail2', -tail * 0.5, wag * 0.9, 0);
    this.aim('tail3', -tail * 0.4, wag * 1.1, 0);

    // ---- light ----
    const { pw } = this;
    pw.time.value = time;
    pw.tint.value.copy(element);
    pw.flash.value *= 0.72 ** Math.max(1, ticks);
    pw.glow.value += ((f.state === 'taunt' ? 0.5 : m?.cost ? 0.9 : 0) - pw.glow.value) * 0.2;
    if (this.grown) pw.flash.value = Math.max(pw.flash.value, this.grown * 1.5);
    this.live = m && f.t >= m.startup - 1 && f.t < m.startup + m.active ? (k.blade[m.id] ?? '') : '';
    this.group.updateMatrixWorld(true);
  }
  /** On a page of its own, as large as it was built: nobody to fight, only its habits. */
  alone(ticks: number, time: number) {
    const { me } = this;
    this.free = true;
    me.t += ticks;
    this.play({ f: me, ticks, time, stopped: false, blow: { zone: 1, hard: false, side: 1 } }, WHITE);
    this.group.scale.setScalar(1 / this.k.size);
  }
  private me = { ...fighter(this.char, 0, PLAIN), form: -1, x: 0 } as Fighter;
  /** Where its light and dust begin. */
  spots() {
    const s = this.places;
    this.point('jaw', s.mouth);
    if (!this.point('legFR', s.hand)) this.point('wingR', s.hand);
    this.middle(s.core);
    return s;
  }
  private places = { mouth: new THREE.Vector3(), hand: new THREE.Vector3(), core: new THREE.Vector3() };
  middle(out: THREE.Vector3) {
    this.turn.getWorldPosition(out);
  }
  /** Joint and end of the part that strikes. */
  sweep(root: THREE.Vector3, tip: THREE.Vector3) {
    if (!this.live) return false;
    if (this.live === 'tail') {
      if (!this.point('tail1', root)) return false;
      this.point('tail3', tip) || this.point('tail2', tip);
      tip.addScaledVector(this.v.copy(tip).sub(root).normalize(), 0.32);
    } else if (this.live === 'nose') {
      this.point('head', root);
      this.point('jaw', tip);
      tip.addScaledVector(this.v.copy(tip).sub(root).normalize(), 0.3);
    } else {
      const arm = this.now.fl > this.now.fr ? 'L' : 'R',
        leg = this.has('legFL') ? 'legF' + arm : this.now.bl > this.now.br ? 'legL' : 'legR';
      this.point(leg, root);
      this.bone(leg)!.localToWorld(tip.set(0, 0.3, 0));
    }
    return true;
  }
  private v = new THREE.Vector3();
}
