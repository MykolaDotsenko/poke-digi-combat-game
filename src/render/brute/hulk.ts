import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { Cub } from '../cub';
import type { Limb } from '../shades';
import { MM } from '../units';
import { moveOf, stageOf } from '../../sim/fighter';
import { heap } from '../skin/clay';
import { below, open, type Mole, FULL } from '../../sim/giant';
import { BEASTS } from '../../cast';
import type { CharId, Fighter } from '../../sim/types';
import { KEYS, clock, put, rest, through, type Full, type Pose } from '../pup/pose';
import { ASLEEP, MOVES, SAT, STAND, STUCK } from './poses';

const RAD = Math.PI / 180,
  /** the sculpt is three metres long; he should fill his part of the ring */ SIZE = 1.12,
  /** how far he turns to the camera */ OPEN = 0.36,
  /** where his feet stand, ahead of the middle */ HIND = -0.72,
  FORE = 0.76,
  STRIDE = 1.5,
  /** ticks a sitting giant needs to get down there */ SIT = 34,
  /** how much smaller the one inside of him is */ SMALL = 0.33;
/** Sockets for the wires, on the back of the sculpt: bone, place. */
const SOCKETS = [
  ['chest', 0.18, 1.52],
  ['hips', -0.36, 1.48],
  ['hips', -0.84, 1.29],
] as const;
const PAWS = ['pawFL', 'pawFR', 'pawBL', 'pawBR'] as const;

/** Something heavy on a spring: it goes too far, and comes back slowly. */
class Sway {
  at = 0;
  private v = 0;
  to(goal: number, stiff: number, damp: number, ticks: number) {
    for (let i = 0; i < Math.min(4, ticks); i++) {
      this.v += (goal - this.at) * stiff - this.v * damp;
      this.at += this.v;
    }
    return this.at;
  }
  push(v: number) {
    this.v += v;
  }
  rest() {
    this.at = this.v = 0;
  }
}
/** What the picture tells him every frame. */
export interface Pulse {
  f: Fighter;
  ticks: number;
  time: number;
  stopped: boolean;
  foe?: Fighter;
  boss?: Mole;
  blow: { zone: number; hard: boolean; side: number };
}

/** The body of a giant on four legs. It is built like the body of a cub and moves like nothing a cub could be. */
export class Hulk extends Cub {
  private turn = new THREE.Group();
  private inner = new THREE.Group();
  private now = rest();
  private want = rest();
  private from = rest();
  private key = '';
  private since = 99;
  private gait = 0;
  private wasX = 0;
  private wasPitch = 0;
  private hits = 0;
  private hitT = 99;
  private sways = { fat: new Sway(), wire: new Sway(), side: new Sway(), look: new Sway() };
  /** height of every paw joint while he simply stands */ private sole: Record<string, number> = {};
  private hot = uniform(0);
  /** earth that travels over him */ readonly mound = new THREE.Group();
  private limb: readonly [string, string, number] | null = null;
  private v = new THREE.Vector3();
  /** -1 what was inside, 0 clay, 1 wires, 2 the Core */ form = 0;
  /** his size against the giant's */ private k = 1;
  private plugs: THREE.Object3D[] = [];
  readonly sockets = SOCKETS.map(() => new THREE.Vector3());
  /** end of the wire he lashes with */ private lash = new THREE.Vector3();
  whip: THREE.Vector3 | null = null;

  static async giant(char: CharId, form = 0) {
    const { body, nano, divine = nano, cub } = BEASTS[char].sculpt,
      h = (await Cub.create(char, { make: Hulk, as: { sculpt: [cub, body, nano, divine][form + 1], form } })) as Hulk;
    h.form = form;
    if (form < 0) h.k = SMALL;
    h.group.updateMatrixWorld(true);
    if (form >= 0)
      for (const [bone, x, y] of SOCKETS) {
        const o = new THREE.Object3D(),
          b = h.bone(bone)!;
        o.position.copy(b.worldToLocal(h.v.set(x, y, 0)));
        b.add(o);
        h.plugs.push(o);
      }
    h.inner.add(...h.group.children);
    h.turn.add(h.inner);
    h.group.add(h.turn, h.mound);
    h.group.updateMatrixWorld(true);
    for (const n of PAWS) h.sole[n] = h.point(n, h.v) ? h.v.y * SIZE : 0;
    h.earth();
    return h;
  }
  /** A ridge of broken floor: one lump and what rolls off it. */
  private earth() {
    const mat = heap(this.hot);
    for (let i = 0; i < 9; i++) {
      const g = new THREE.IcosahedronGeometry(1, i ? 1 : 3),
        p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const [x, y, z] = [p.getX(j), p.getY(j), p.getZ(j)],
          k = 1 + 0.16 * Math.sin(x * 7 + i) * Math.cos(z * 6 + i * 2) + 0.08 * Math.sin(y * 11 + x * 5);
        p.setXYZ(j, x * k, y * k, z * k);
      }
      const o = new THREE.Mesh(g, mat),
        a = i * 2.4;
      if (i) {
        o.position.set(Math.cos(a) * 1.05, 0.05, Math.sin(a) * 0.62);
        o.scale.set(0.2 + (i % 3) * 0.07, 0.17 + (i % 2) * 0.08, 0.2);
        o.rotation.set(a, a * 2, 0);
      } else o.scale.set(1.15, 0.34, 0.72);
      o.castShadow = o.receiveShadow = true;
      this.mound.add(o);
    }
    this.mound.visible = false;
  }
  calm() {
    put(this.now, STAND);
    Object.values(this.sways).forEach((s) => s.rest());
    this.key = '';
    this.since = this.hitT = 99;
    this.face.rest();
    this.pw.flash.value = this.pw.glow.value = 0;
    this.pw.belly!.value = 0;
    this.mound.visible = false;
    this.turn.visible = true;
    this.whip = null;
  }
  flash(v: number) {
    this.pw.flash.value = v;
  }
  reveal(on: boolean) {
    this.turn.visible = true;
    this.mound.visible = on;
  }
  /** The last mouthful lights him from the inside. */
  swallow(k: number) {
    this.pw.glow.value = Math.max(this.pw.glow.value, k);
    this.sways.fat.push(0.05 * k);
  }

  private act({ f, time, boss, blow }: Pulse, out: Full): [string, number] {
    const m = moveOf(f),
      breath = Math.sin(time * 1.7);
    const stand = (p: Pose, extra: Pose = {}) => {
      put(out, p);
      for (const [n, v] of Object.entries(extra)) out[n as keyof Full] += v as number;
    };
    switch (f.state) {
      case 'attack': {
        if (!m) break;
        if (m.id === 'gorge') {
          // He sits down, and every hiccup throws him up a little.
          const u = Math.min(1, f.t / SIT),
            h = f.t > 28 ? (f.t - 30 + 48) % 48 : 40,
            jolt = f.t < m.startup ? Math.exp(-h / 5) : 0;
          through(
            [
              [0, { jaw: 1, nod: 16, sq: 1.05, shut: 0.7 }],
              [0.4, { pitch: 30, bend: 10, yaw: 12, jaw: 0.6, shut: 0.9, fr: 50, fl: 40 }],
              [1, SAT],
            ],
            u,
            out,
          );
          out.y += jolt * 0.11;
          out.nod += jolt * 34 + breath * 3;
          out.jaw += jolt * 0.9;
          out.shut += jolt * 0.3 + breath * 0.06;
          out.look += Math.sin(time * 1.3) * 14 * u;
          out.roll += Math.sin(time * 1.9) * 3.5 * u;
          return ['gorge', 6];
        }
        if (m.id === 'stuck') {
          // Pulls, rests, pulls harder; with the last pull he is out.
          const pull = Math.max(0, Math.sin(f.t * 0.17)) ** 2,
            free = Math.max(0, (f.t - m.startup) / m.recovery);
          stand(STUCK, {
            x: -0.13 * pull - 0.5 * free,
            sq: -0.05 * pull,
            pitch: -5 * pull + 16 * Math.sin(free * Math.PI),
            yaw: Math.sin(f.t * 0.34) * 7 * pull,
            roll: Math.sin(f.t * 0.7) * 3 * pull,
            fr: 16 * pull,
            fl: 12 * pull,
            br: 18 * pull,
            bl: 22 * pull,
            jaw: 0.4 * free,
          });
          return ['stuck', 2];
        }
        const u = clock(f.t, m.startup, Math.max(1, m.active), m.recovery);
        through(MOVES[m.id] ?? (m.id === 'quake' ? MOVES.knock : MOVES.bite), u, out);
        if (m.id === 'gnaw' && f.t > 26 && f.t < m.startup) {
          // he pulls at it like a calf
          out.nod += Math.sin(f.t * 0.39) * 7;
          out.jaw += Math.sin(f.t * 0.39) * 0.35;
          out.bend += Math.sin(f.t * 0.39 + 1) * 3;
        }
        if (m.id === 'shed' && u < 0.56) out.x += Math.sin(f.t * 1.9) * 0.05 * u;
        if (m.id === 'rush' && stageOf(m, f.t) === 1) {
          const a = this.gait * Math.PI * 2;
          out.y += Math.max(0, Math.sin(a)) * 0.13;
          out.pitch += Math.cos(a) * 6;
          out.bend += Math.sin(a) * 7;
          out.fr += Math.sin(a) * 52;
          out.fl += Math.sin(a - 0.7) * 52;
          out.br -= Math.sin(a - 0.3) * 48;
          out.bl -= Math.sin(a - 1) * 48;
        }
        return [m.id, 3];
      }
      case 'walk': {
        if (this.form < 0) {
          // short legs, quick steps, and the nose always ahead
          const a = this.gait * Math.PI * 2;
          stand(STAND, {
            fr: Math.sin(a) * 30,
            bl: Math.sin(a) * 26,
            fl: -Math.sin(a) * 30,
            br: -Math.sin(a) * 26,
            roll: Math.sin(a) * 6,
            nod: 4 + Math.sin(a * 2) * 6,
            sq: 1 + Math.cos(a * 2) * 0.03,
            wag: Math.sin(a) * 20,
            ear: 24,
          });
          return ['walk', 5];
        }
        // One leg after the other, shoulders rolling: nobody hurries that much weight.
        const a = this.gait * Math.PI * 2;
        stand(STAND, {
          fr: Math.sin(a) * 25,
          bl: Math.sin(a + 0.8) * 22,
          fl: -Math.sin(a) * 25,
          br: -Math.sin(a + 0.8) * 22,
          roll: Math.sin(a) * 4.5,
          yaw: Math.cos(a) * 3,
          bend: Math.sin(a * 2) * 2.5,
          nod: -8 + Math.sin(a * 2 + 0.6) * 5,
          look: Math.sin(a) * -7,
          sq: -0.02 - 0.02 * Math.cos(a * 2),
          ear: 20,
        });
        return ['walk', 9];
      }
      case 'hit': {
        const u = Math.exp(-f.t / 11),
          daze = Math.min(1, f.stun / 30) * (1 - u);
        stand(STAND, {
          x: -0.2 * u,
          pitch: 12 * u,
          yaw: blow.side * 12 * u,
          roll: blow.side * 8 * u + Math.sin(time * 4.2) * 5 * daze,
          nod: 26 * u - 14 * daze,
          look: Math.sin(time * 4.2 + 1) * 20 * daze,
          sq: -0.08 * u,
          jaw: 0.8 * u + 0.25,
          fr: 22 * u,
          fl: 10 * u,
          br: 14 * u,
          bl: 20 * u,
          ear: -40,
        });
        return ['hit' + this.hits, 2];
      }
      case 'ko':
      case 'down':
        stand(ASLEEP, { sq: breath * 0.02, jaw: 0.1 * breath });
        return ['ko', 40];
      case 'win':
        // He knocks, and listens whether anybody is left.
        through(MOVES.knock, (time * 0.5) % 3, out);
        return ['win', 12];
    }
    // Blind and patient: he breathes, tastes the air, and turns his head to the last sound.
    if (this.form < 0) {
      // It taps three times with a paw, then holds its head to the floor and waits for an answer.
      const n = boss ? boss.nap % 96 : (time * 60) % 96,
        tap = n < 32 ? Math.max(0, Math.sin((n / 32) * Math.PI * 6)) : 0,
        hark = n > 32 && n < 90 ? Math.min(1, (n - 32) / 12, (90 - n) / 8) : 0;
      stand(STAND, {
        fr: tap * 46,
        wing: tap * 24,
        nod: 4 - 12 * hark + Math.sin(time * 13) * 2,
        tilt: 20 * hark,
        look: Math.sin(time * 1.1) * 12 * (1 - hark),
        sq: 1 + breath * 0.025 - 1,
        ear: 50 * hark,
        wag: Math.sin(time * 8) * 16,
      });
      return ['idle', 6];
    }
    const lately = boss ? Math.exp(-boss.since / 50) : 0,
      sniff = Math.max(0, Math.sin(time * 0.9)) * Math.sin(time * 13);
    stand(STAND, {
      sq: breath * 0.016,
      shut: 0.08 + breath * 0.07,
      nod: -5 + 9 * lately + sniff * 2.4,
      look: Math.sin(time * 0.7) * 13 * (1 - lately),
      tilt: 13 * lately * (boss && boss.since % 2 < 9 ? 1 : 0.6),
      roll: Math.sin(time * 0.85) * 1.2,
      bend: breath * 1.2,
      ear: 34 * lately,
      wag: Math.sin(time * 1.1) * 8,
    });
    return ['idle', 12];
  }

  play(b: Pulse, element: THREE.Color) {
    const { f, ticks, time, stopped, foe, boss } = b,
      { now, want, sways } = this,
      dir = f.facing,
      m = moveOf(f),
      dx = (f.x - this.wasX) * MM * dir;
    if (f.state === 'hit' && f.t < this.hitT) this.hits++;
    this.hitT = f.state === 'hit' ? f.t : 99;
    this.wasX = f.x;
    if (Math.abs(dx) < 1) this.gait += dx / ((m ? STRIDE * 2.1 : STRIDE) * this.k);
    const [key, soft] = this.act(b, want);
    if (key !== this.key) {
      this.key = key;
      this.since = 0;
      Object.assign(this.from, now);
      // from one move into the next he goes at once when the floor hides the change
      if (key === 'surface') Object.assign(this.from, want);
    } else this.since += ticks;
    const w = Math.min(1, (this.since + 1) / soft),
      mix = w * w * (3 - 2 * w);
    for (const n of KEYS) now[n] = this.from[n] + (want[n] - this.from[n]) * mix;

    // ---- where he is ----
    const jolt = stopped && (f.state === 'hit' || (open(f) && this.pw.flash.value > 0.1)) ? (Math.floor(time * 60) % 2 ? 0.03 : -0.03) : 0;
    this.group.position.set(f.x * MM + jolt, 0, 0);
    this.turn.position.set(now.x * dir * this.k, 0, 0);
    this.turn.rotation.set(0, (dir > 0 ? -OPEN : Math.PI + OPEN) - now.yaw * RAD * dir, 0);
    if (f.state === 'attack' && f.move === 'turn') {
      // he faces the other way from the middle of the turn on; the body gets there step by step
      const u = Math.min(1, f.t / (m!.startup + m!.recovery)),
        k = u * u * (3 - 2 * u),
        half = f.t >= m!.startup ? 1 - k : -k;
      this.turn.rotation.y += half * (Math.PI - 2 * OPEN) * dir;
    }
    const flat = 1 / Math.sqrt(Math.max(0.6, now.sq));
    this.turn.scale.set(SIZE * flat, SIZE * now.sq, SIZE * flat);
    // Rearing up he stands on the hind feet, with the nose down on the front ones.
    const p = now.pitch * RAD,
      px = (p > 0 ? HIND : FORE) * this.k;
    this.inner.rotation.set(now.roll * RAD, 0, p, 'ZYX');
    this.inner.position.set(px - Math.cos(p) * px, -Math.sin(p) * px, 0);

    // ---- joints ----
    const whip = ticks ? Math.max(-9, Math.min(9, (now.pitch - this.wasPitch) / ticks)) : 0;
    this.wasPitch = now.pitch;
    const wire = sways.wire.to(-whip * 3 - dx * 90, 0.09, 0.13, ticks),
      side = sways.side.to(now.roll * 0.8 + Math.sin(time * 1.2) * 3, 0.07, 0.12, ticks),
      look = sways.look.to(now.look, 0.1, 0.5, ticks),
      fat = sways.fat.to(0, 0.16, 0.15, ticks);
    this.aim('chest', now.bend, 0, 0);
    this.aim('head', now.nod - now.bend * 0.6 - Math.max(0, now.pitch) * 0.42 - Math.min(0, now.pitch) * 0.5, look, now.tilt);
    this.face.update({ f, ticks, time, stopped, foe, shut: now.shut, held: false, holds: false });
    this.aim('jaw', -30 * Math.max(0, now.jaw + this.face.gape / 60), 0, 0);
    this.aim('nose1', Math.sin(time * 9) * 3 + Math.sin(time * 1.3) * 7, Math.sin(time * 1.9) * 9, 0);
    this.aim('crest', wire, 0, side);
    this.aim('tail1', -wire * 0.5, now.wag, 0);
    for (const [s, y] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      // Whatever the body does, a paw that carries weight stays flat on the floor.
      const up = Math.max(0, now.pitch),
        front = (y > 0 ? now.fl : now.fr) - (up > 4 ? 0 : now.bend * 0.7) - Math.min(0, now.pitch),
        back = (y > 0 ? now.bl : now.br) - up * 0.92;
      this.aim('ear' + s, now.ear * 0.5, y * now.ear * 0.4, 0);
      this.aim('legF' + s, front, 0, -y * now.wide);
      this.aim('pawF' + s, -(front + now.pitch + now.bend) * 0.9 + (up > 4 || Math.abs(now.wing) > 1 ? now.wing : 0), 0, y * now.wide);
      this.aim('legB' + s, back, 0, -y * now.wide * 0.6);
      this.aim('pawB' + s, -(back + now.pitch) * 0.95, 0, y * now.wide * 0.6);
    }
    const full = boss ? Math.min(1, boss.belly / FULL) : 0,
      round = 1 + now.shut * 0.13 + full * 0.16 + fat;
    this.bone('belly')?.scale.set(round, 1 + (round - 1) * 0.6, round);

    // ---- weight ----
    // The lowest paw finds the floor; a body on its way under it asks for no floor at all.
    this.group.updateMatrixWorld(true);
    let low = Infinity;
    for (const n of PAWS) if (this.point(n, this.v)) low = Math.min(low, this.v.y - this.sole[n]);
    const deep = Math.min(0, now.y) * this.k;
    this.turn.position.y = deep < -0.02 ? deep : now.y * this.k - (Number.isFinite(low) ? low : 0);
    this.mole(f, ticks, time);

    // ---- light ----
    const { pw } = this;
    pw.time.value = time;
    pw.tint.value.copy(element);
    pw.flash.value *= 0.72 ** Math.max(1, ticks);
    pw.glow.value +=
      ((m?.id === 'bite' && f.t < m.startup
        ? 0.9
        : open(f)
          ? 0.5
          : m?.id === 'gnaw' || m?.id === 'current'
            ? 1.1
            : m?.id === 'shed'
              ? 0.4 + f.t / 34
              : this.form < 0
                ? 0.35
                : 0) -
        pw.glow.value) *
      0.12;
    pw.belly!.value +=
      ((this.form < 0
        ? f.state === 'ko' || m?.id === 'yawn'
          ? 0.75
          : 0.12
        : f.state === 'attack' && (f.move === 'gorge' || f.move === 'shed')
          ? 1
          : full) -
        pw.belly!.value) *
      0.14;
    this.swing(f, m?.id === 'lash');
    this.limb = m && f.t >= m.startup - 1 && f.t < m.startup + m.active ? (BLADES[m.id] ?? null) : null;
    this.group.updateMatrixWorld(true);
  }
  /** One wire comes round over his shoulder: behind him while he winds up, level with a head when it lands. */
  private swing(f: Fighter, on: boolean) {
    this.whip = null;
    this.plugs.forEach((o, i) => o.getWorldPosition(this.sockets[i]));
    if (!on || f.t < 8 || f.t > 58) return;
    const m = moveOf(f)!,
      u = clock(f.t, m.startup, m.active, m.recovery),
      back = Math.min(1, (f.t - 8) / 16),
      out = u < 0.7 ? 0 : Math.min(1, (u - 0.7) / 0.28) ** 1.6,
      // it carries on past the mark, and is drawn home
      past = Math.max(0, Math.min(1, u - 1)),
      end = Math.max(0, u - 2),
      a = (150 - out * 150 - past * 16 - end * 26) * RAD,
      long = (1.3 + 1.5 * back + 1.3 * out) * (1 - end * 0.8);
    this.whip = this.lash
      .copy(this.sockets[0])
      .add(this.v.set(Math.cos(a) * long * f.facing, Math.sin(a) * long * 0.7 + 0.5, 0.5 * Math.sin(out * Math.PI) + 0.25));
  }
  /** His bulk as thick lines, for the shadows of a flash. */
  limbs(say: Limb, fine: boolean) {
    const {
      ends: [a, b],
    } = this;
    if (!this.point('chest', a) || !this.point('hips', b)) return;
    say(a, 0.62 * this.k, b, 0.66 * this.k);
    if (this.point('head', b)) say(a, 0.5 * this.k, b, 0.36 * this.k);
    if (this.point('nose1', a)) say(b, 0.34 * this.k, a, 0.14 * this.k);
    if (!fine) return;
    for (const n of PAWS) {
      this.point(n[3] === 'F' ? 'chest' : 'hips', a);
      if (this.point(n, b)) say(a, 0.26 * this.k, b, 0.17 * this.k);
    }
  }
  private ends = [new THREE.Vector3(), new THREE.Vector3()] as const;
  /** The ridge that shows where he is while nobody sees him. */
  private mole(f: Fighter, ticks: number, time: number) {
    const under = below(f),
      rising = under && f.move === 'surface',
      s = this.mound;
    this.turn.visible = !(under && this.now.y < -2.3);
    if (under) {
      s.visible = true;
      this.hot.value += ((rising ? 1.6 : 0.25) - this.hot.value) * 0.16;
      const grow = f.move === 'sink' ? Math.min(1, (f.t - 24) / 14) : 1 + 0.35 * Math.min(1, f.t / 36);
      s.scale.set(grow, Math.max(0.02, grow * (1 + 0.12 * Math.sin(time * 34))), grow);
      s.position.set(rising ? Math.sin(time * 61) * 0.03 : 0, 0, 0);
      s.children.forEach((c, i) => {
        if (i && ticks) c.rotation.z += 0.07 * ticks * (i % 2 ? 1 : -1);
      });
    } else if (s.visible) {
      // thrown apart, what is left sinks back
      s.scale.y *= 0.86 ** Math.max(1, ticks);
      this.hot.value *= 0.9;
      if (s.scale.y < 0.03) s.visible = false;
    }
  }
  /** Joint and end of what strikes. */
  sweep(root: THREE.Vector3, tip: THREE.Vector3) {
    if (this.whip && this.limb) {
      root.copy(this.whip).lerp(this.sockets[0], 0.45);
      tip.copy(this.whip);
      return true;
    }
    if (!this.limb || !this.turn.visible) return false;
    const [a, b, more] = this.limb;
    this.point(a, root);
    this.point(b, tip);
    tip.addScaledVector(this.v.copy(tip).sub(root).normalize(), more);
    return true;
  }
}
/** From which joint to which, and how much further the teeth or claws reach. */
const BLADES: Record<string, readonly [string, string, number]> = {
  bite: ['head', 'nose1', 0.3],
  swipe: ['legFR', 'pawFR', 0.45],
  kick: ['legBR', 'pawBR', 0.35],
  rush: ['head', 'nose1', 0.3],
  lash: ['chest', 'head', 1],
};
