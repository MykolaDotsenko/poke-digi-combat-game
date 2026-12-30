import * as THREE from 'three/webgpu';
import { BEASTS } from '../../cast';
import { SHADOW, bared, gulping, type Wyrm } from '../../sim/wyrm';
import type { CharId, Fighter, Shot } from '../../sim/types';
import type { Actor } from '../brute';
import { Face } from '../face';
import { MM } from '../units';
import type { Limb } from '../shades';
import { load } from '../unpack';
import { Chain } from './chain';
import { Neck, type Carry } from './neck';

const ease = (a: number, b: number, k: number) => a + (b - a) * k,
  step = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
type Aim = Pick<Carry, 'pitch' | 'yaw' | 'roll' | 'jaw'>;
const AT: Aim = { pitch: -8, yaw: 24, roll: 0, jaw: 8 };

/** The one from the first sea in the ring: three necks out of the water behind it. The one whose turn it is stands where the rules say; the others look on, and fall where a shadow lies. */
export class Hydra implements Actor {
  readonly group = new THREE.Group();
  readonly hand = new THREE.Vector3();
  readonly mouth = new THREE.Vector3();
  readonly core = new THREE.Vector3();
  readonly foot = new THREE.Vector3();
  readonly blow = { zone: 0, hard: false, side: 1, turn: 0, landed: 0 };
  readonly face = new Face(0.7);
  readonly echo = false;
  readonly tiny = null;
  /** his mind, and what is about to fall */ boss?: Wyrm;
  shots: readonly Shot[] = [];
  private necks: Neck[] = [];
  private chains = [0, 1, 2].map(() => new Chain());
  /** how much each neck is the one in the ring, 0..1 */ private lead = [1, 0, 0];
  private taut = [0, 0, 0];
  private aims: Aim[] = [0, 1, 2].map(() => ({ ...AT }));
  private kept: number | null = null;
  private way = 1;
  private eyes = 1;
  private blade_ = false;
  private v = new THREE.Vector3();
  private constructor(readonly char: CharId) {
    for (const c of this.chains) this.group.add(c.group);
  }
  static async create(char: CharId) {
    const h = new Hydra(char),
      src = (await load(`models/${BEASTS[char].sculpt.body}.glb.gz`)).scene;
    h.necks = ([0, 1, 2] as const).map((n) => new Neck(src, n));
    for (const n of h.necks) h.group.add(n.group);
    return h;
  }
  /** What the head in the ring does with itself: the body follows by itself. */
  private act(f: Fighter, time: number): Aim {
    const a = { ...AT },
      { t } = f;
    if (f.state === 'hit') return { pitch: 24 * Math.exp(-t / 16) - 12, yaw: 30, roll: 22 * Math.sin(time * 3.4), jaw: 26 };
    if (f.state === 'ko') return { pitch: -4, yaw: 38, roll: 4, jaw: 2 };
    if (f.state !== 'attack') return { ...a, pitch: -12 + 3 * Math.sin(time * 1.3), jaw: 9 + 5 * Math.max(0, Math.sin(time * 2)) };
    switch (f.move) {
      case 'lunge':
      case 'twin':
        return t < 37
          ? { pitch: 12 * step(8, 30, t), yaw: 26, roll: -8 * step(8, 30, t), jaw: 46 * step(10, 32, t) }
          : t < 48
            ? { pitch: -6, yaw: 12, roll: 0, jaw: t < 43 ? 50 : 6 }
            : { pitch: -10, yaw: 34, roll: 6 * Math.sin(t * 0.3), jaw: 14 };
      case 'slam':
      case 'pound':
        return { pitch: -30 - 48 * step(30, 48, t), yaw: 14, roll: 0, jaw: t < 60 ? 44 * step(20, 46, t) : 4 };
      case 'stuck':
        return { pitch: -64, yaw: 16 + 9 * Math.sin(t * 0.34), roll: 10 * Math.sin(t * 0.21), jaw: 7 };
      case 'sweep':
        return { pitch: -3, yaw: t < 46 ? 24 : 8, roll: 12 * step(20, 46, t), jaw: 24 * step(20, 44, t) };
      case 'gasp':
        return t < 96
          ? { pitch: 4 + 8 * step(20, 90, t), yaw: 24, roll: 3 * Math.sin(t * 0.5), jaw: 52 * step(6, 40, t) }
          : { pitch: -8, yaw: 16, roll: 4 * Math.sin(t * 1.3), jaw: t < 176 ? 48 : 10 };
      case 'lick':
        return { pitch: 2, yaw: 20, roll: 0, jaw: t < 34 ? 16 * step(8, 30, t) : 34 };
      case 'gobs':
        return { pitch: t < 34 ? 24 : 10, yaw: 26, roll: 9 * Math.sin(t * 0.6), jaw: t < 26 ? 8 : 46 };
      case 'dusk':
        return { pitch: 46 * step(4, 40, t), yaw: 20, roll: 0, jaw: t < 84 ? 54 * step(12, 50, t) : 2 };
      case 'ray':
        return { pitch: t < 34 ? 8 : 0, yaw: 10, roll: 0, jaw: t < 34 ? 6 : 40 * step(34, 48, t) };
      case 'triple':
        return { pitch: 10, yaw: 26, roll: 6 * Math.sin(t * 0.2), jaw: 36 * step(10, 50, t) };
      case 'tide':
        return { pitch: -14, yaw: 28, roll: 0, jaw: 30 };
      case 'flee':
        return { pitch: t < 34 ? 30 : -40, yaw: 20, roll: 14, jaw: 26 };
      case 'yank':
        return { pitch: -6 + 8 * Math.sin(t * 0.17), yaw: 26, roll: 16 * Math.sin(t * 0.23), jaw: 30 + 12 * Math.sin(t * 0.4) };
      case 'bound':
        return { pitch: t < 24 ? 34 : -26, yaw: 32, roll: 12 * Math.exp(-Math.abs(t - 24) / 12), jaw: t < 34 ? 42 : 6 };
      case 'yield':
        return { pitch: -16, yaw: 38, roll: 4 * Math.sin(time), jaw: 10 };
      case 'unname':
        // he turns his own name over in his mouth, bites, and finds it is enough
        return {
          pitch: 14 * step(10, 50, t) - 12 * step(80, 150, t),
          yaw: 40,
          roll: 0,
          jaw: t > 26 && t < 60 ? 30 : t < 96 ? 9 * Math.abs(Math.sin(t * 0.26)) : 2,
        };
    }
    return a;
  }
  update(f: Fighter, ticks: number, time: number, _: THREE.Color, stopped: boolean, foe?: Fighter) {
    const { boss, necks } = this,
      run = Math.max(0, Math.min(6, ticks)),
      soft = (k: number) => 1 - (1 - k) ** run,
      seat = this.kept !== null,
      head = seat ? Math.max(0, this.kept! - 1) : (boss?.head ?? 0),
      px = seat ? 0 : (foe?.x ?? 0) * MM,
      asleep = this.kept === 0 || f.state === 'ko' || (f.state === 'attack' && f.move === 'unname' && f.t > 110);
    this.way += (f.facing - this.way) * soft(0.16);
    this.eyes += ((asleep ? 0.04 : f.state === 'attack' ? 1.7 : 1) - this.eyes) * soft(0.08);
    // What the others are to do: the first shadow goes to the first of them that is free.
    const falls = seat ? [] : this.shots.filter((s) => s.owner === 1 && s.move === 'pound');
    const others = [0, 1, 2].filter((i) => i !== head),
      spotted = (i: number) => falls[others.indexOf(i)];
    necks.forEach((n, i) => {
      const mine = i === head,
        held = !!boss?.heads[i].held,
        out = seat && this.kept === 0 ? i !== 0 : false,
        { at } = n;
      const near = mine || !!spotted(i) || seat ? 1 : 0;
      if (this.near[i] !== near) {
        this.near[i] = near;
        n.detail(this.how, !near);
      }
      this.lead[i] += ((mine ? 1 : 0) - this.lead[i]) * (seat ? 1 : soft(0.07));
      if (Math.abs((mine ? 1 : 0) - this.lead[i]) < 0.004) this.lead[i] = mine ? 1 : 0;
      const k = this.lead[i],
        side = i === (head + 1) % 3 ? -1 : 1,
        drift = Math.sin(time * 0.7 + i * 2.2),
        spot = spotted(i);
      // over the sea, large and patient; a chained one hangs its head
      let x = px * 0.55 + side * (5.2 + 0.4 * drift),
        y = (held && !boss?.stage ? 2.7 : 4.5) + 0.3 * Math.sin(time * 0.9 + i),
        z = held && !boss?.stage ? -5.4 : -6.2,
        want: Aim = held && !boss?.stage ? { pitch: -28, yaw: 46, roll: 5, jaw: 3 } : { pitch: -16, yaw: 38, roll: 4 * drift, jaw: 12 };
      if (boss?.stage === 2 || asleep) {
        y = 1.7;
        want = { pitch: -14, yaw: 46, roll: 6, jaw: 2 };
      }
      if (spot) {
        // first it hangs over the place, then it is there
        const left = spot.wait,
          up = step(SHADOW + 14, 14, left),
          down = left <= 7 ? step(7, 0, left) : 0;
        x = ease(x, spot.x * MM, up);
        z = ease(z, 0.1, up);
        y = ease(ease(y, 4.6, up), 0.55, down);
        want = { pitch: -20 - 56 * up, yaw: 14, roll: 0, jaw: down > 0.7 ? 6 : 14 + 34 * up };
      }
      if (seat) {
        x = [0, -2.6, 2.7][(i - head + 3) % 3];
        y = 3;
        z = -5;
      }
      const s = spot && spot.wait < 16 ? soft(0.5) : soft(0.12),
        free = this.free[i];
      free.x += (x - free.x) * s;
      free.y += (y - free.y) * s;
      free.z += (z - free.z) * s;
      if (this.fresh) free.set(x, y, z);
      if (mine)
        want =
          this.kept === 0
            ? { pitch: -12 + 2 * Math.sin(time * 0.8), yaw: 36, roll: 2, jaw: 1 }
            : seat && f.state !== 'attack'
              ? { pitch: -6, yaw: 34, roll: 3 * Math.sin(time), jaw: 12 + 6 * Math.max(0, Math.sin(time * 0.8)) }
              : this.act(f, time);
      const a = this.aims[i],
        q = this.fresh ? 1 : soft(mine && f.state === 'attack' ? 0.34 : 0.12);
      for (const key of ['pitch', 'yaw', 'roll', 'jaw'] as const) at[key] = a[key] = ease(a[key], want[key], q);
      const jolt = stopped && mine && n.pw.flash.value > 0.1 ? (Math.floor(time * 60) % 2 ? 0.05 : -0.05) : 0;
      at.x = ease(free.x, seat ? 0.6 : f.x * MM, k) + jolt;
      at.y = ease(free.y, seat ? (this.kept ? 1.7 : 0.95) : f.y * MM + 0.62, k);
      at.z = ease(free.z, seat ? -0.4 : 0, k);
      at.way = ease(px >= at.x ? 1 : -1, seat ? 1 : this.way, k);
      // the root follows the head, but slowly and not all the way
      const rx = Math.max(-9, Math.min(9, at.x * 0.72 + (mine ? -this.way * 1.7 : side * 1.2)));
      at.rx = this.fresh ? rx : at.rx + (rx - at.rx) * soft(0.1);
      at.rz = seat ? -5.4 : -7.6;
      const chained = held || (boss?.stage ?? 0) > 0,
        pull = chained && ((mine && f.state === 'attack' && ['yank', 'bound'].includes(f.move)) || !!spot) ? 1 : 0;
      this.taut[i] += (pull - this.taut[i]) * soft(0.14);
      n.group.visible = !out;
      n.pose(time, mine && f.move === 'yank' && f.state === 'attack' ? 1 : 0, this.eyes);
      const { pw } = n;
      pw.flash.value *= 0.74 ** Math.max(1, run);
      const heat =
        !mine || seat ? 0.12 : gulping(f) ? 1.4 : f.state === 'attack' && f.move === 'ray' ? 1.8 : bared(f) ? 0.2 : asleep ? 0 : 0.4;
      pw.glow.value += (heat - pw.glow.value) * soft(0.1);
      pw.belly!.value += ((mine && !seat && (bared(f) || (boss?.sore ?? 0) > 0) ? 1 : 0) - pw.belly!.value) * soft(0.16);
      const c = this.chains[i];
      c.group.visible = chained && !out && (!mine || f.move !== 'bound' || f.t > 24 || f.state !== 'attack') && !(boss?.stage === 2);
      if (c.group.visible) c.lay(this.v.set(at.rx + side * 1.4, -0.6, at.rz + 1.2), n.ring, n.along, this.taut[i], time);
    });
    this.fresh = false;
    const n = necks[head];
    n.nose(this.hand);
    this.mouth.copy(n.mouth);
    this.core.copy(n.nape);
    this.foot.copy(n.nape);
    this.blade_ =
      f.state === 'attack' && ((/lunge|twin/.test(f.move) && f.t > 37 && f.t < 48) || (f.move === 'slam' && f.t > 54 && f.t < 63));
  }
  /** Only a neck over the ring throws a shadow on it; those at sea stand behind the light. */
  limbs(say: Limb, fine: boolean) {
    this.necks.forEach((n, i) => {
      if (n.group.visible && this.near[i] > 0) n.limbs(say, fine);
    });
  }
  private free = [0, 1, 2].map(() => new THREE.Vector3(0, 3, -7));
  /** nothing on screen yet: go straight to where one belongs */ private fresh = true;
  private how: 0 | 1 | 2 = 0;
  /** whether each neck was near at the last picture; -1 = not looked yet */ private near = [-1, -1, -1];
  /** Somebody has just closed the ring behind this head. */
  forge(i: number) {
    this.chains[i]?.flare();
  }
  /** Where a head is, for whoever draws something at it. */
  snout(i: number) {
    return this.necks[i].mouth;
  }
  blade(root: THREE.Vector3, tip: THREE.Vector3) {
    if (!this.blade_) return false;
    root.copy(this.core);
    tip.copy(this.hand);
    return true;
  }
  reset() {
    this.boss = undefined;
    this.shots = [];
    this.kept = null;
    this.fresh = true;
    this.lead = [1, 0, 0];
    this.taut = [0, 0, 0];
    this.eyes = 1;
    for (const n of this.necks) n.pw.flash.value = n.pw.glow.value = n.pw.belly!.value = 0;
  }
  /** The bestiary: full and asleep, with one head only. */
  quiet(on: boolean) {
    this.kept = on ? 0 : 1;
    this.fresh = true;
  }
  /** The bestiary: 1..3 one head after the other. */
  show(form: number) {
    this.kept = form + 1;
    this.fresh = true;
  }
  young() {}
  async brood() {}
  async full() {}
  reveal(all: boolean) {
    for (const c of this.chains) c.group.visible = all;
    if (all) for (const n of this.necks) n.group.visible = true;
  }
  greet() {
    this.hitFlash(1);
  }
  dissolve() {}
  thin(how: 0 | 1 | 2) {
    this.how = how;
    this.near.fill(-1);
  }
  hitFlash(v: number) {
    const i = this.boss?.head ?? 0;
    if (this.necks[i]) this.necks[i].pw.flash.value = v;
  }
  dispose() {
    for (const n of this.necks) n.dispose();
    for (const c of this.chains) c.dispose();
    this.group.removeFromParent();
  }
}
