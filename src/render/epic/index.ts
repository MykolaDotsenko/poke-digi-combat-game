import * as THREE from 'three/webgpu';
import type { CharId, Fighter, World } from '../../sim/types';
import { CHARS } from '../../sim/chars';
import { EPIC } from '../../sim/constants';
import { moveOf } from '../../sim/fighter';
import type { Desk } from '../desk';
import type { Actor } from '../brute';
import { PALETTE, lightOf } from '../fx/pool';
import { gleams } from '../gleam';
import { MM } from '../units';
import { EPICS } from './book';
import { Kit, Veil, clamp, ease, passion, type Act, type Moment } from './kit';

/** Ticks a strike takes to vanish once its move is over. */
const LEAVE = 16;
/** Share of the pause that belongs to the face alone: nobody else is in that picture. */
export const FACE = 0.42;
const flat = () => new THREE.Vector3();

/** 0..1 through the pause of an epic strike; nothing at any other time. */
export const calmOf = (w: World, i: number) =>
  w.freeze > 0 && w.freezeBy === i && w.f[i].move === 'epic' ? 1 - w.freeze / EPIC : undefined;
/** Is this one in the middle of it, from the first breath to the end of the blow? */
export const raging = (f: Fighter) => f.state === 'attack' && f.move === 'epic';

/** One great strike on the set: built before the fight, shown when it is called, and gone by itself. */
class Held {
  readonly kit: Kit;
  private act: Act;
  private left = 0;
  private n = -99;
  private d: 1 | -1 = 1;
  private at = 0;
  private end = 0;
  private m: Moment = {
    n: -99, calm: 1, gap: 1, end: 0, foe: 2, foeY: 0, mark: 2, mouth: flat(), hand: flat(), time: 0,
  }; // prettier-ignore
  constructor(readonly char: CharId) {
    const p = PALETTE[CHARS[char].element];
    this.kit = new Kit(p);
    this.hue = lightOf(p);
    this.act = EPICS[char]!.make(this.kit);
    this.kit.root.add(this.act.group);
    this.kit.root.visible = false;
  }
  reveal(on: boolean) {
    this.kit.root.visible = on;
    this.kit.fade.value = on ? 1 : 0;
    if (on) this.act.group.traverse((o) => (o.visible = true));
  }
  get on() {
    return this.left > 0;
  }
  /** Follows the rules: which tick of the strike it is, and where everybody stands. */
  frame(w: World, i: 0 | 1, rig: Actor, ticks: number, time: number) {
    const f = w.f[i],
      v = w.f[1 - i],
      { m } = this,
      calm = calmOf(w, i);
    if (raging(f)) {
      const move = moveOf(f)!,
        fresh = this.n < -move.startup - EPIC || !this.on || this.n > move.startup + move.active + 60 || (calm !== undefined && this.n > 0);
      this.n = calm === undefined ? f.t - move.startup : -move.startup - w.freeze;
      this.left = LEAVE;
      if (fresh) this.d = f.facing;
      this.at = f.x * MM;
      [, m.gap] = move.multi ?? [1, 1];
      this.end = m.end = ((move.multi?.[0] ?? 1) - 1) * m.gap;
      const far = Math.abs(v.x - f.x) * MM,
        soft = fresh ? 1 : 0.25;
      m.foe += (far - m.foe) * soft;
      m.foeY += (v.y * MM - m.foeY) * soft;
      m.mark = move.seek && f.t >= move.startup - move.seek[0] ? (f.mark * MM - this.at) * this.d : m.foe;
      m.mouth.set((rig.mouth.x - this.at) * this.d, rig.mouth.y, rig.mouth.z);
      m.hand.set((rig.hand.x - this.at) * this.d, rig.hand.y, rig.hand.z);
    } else if (this.left > 0) {
      this.left -= ticks;
      this.n += ticks;
    }
    const { root, fade } = this.kit;
    root.visible = this.left > 0;
    if (!root.visible) return;
    m.n = this.n;
    m.calm = calm ?? 1;
    m.time = time;
    root.position.x = this.at;
    root.scale.x = this.d;
    fade.value = clamp(this.left / LEAVE);
    this.act.pose(m);
  }
  /** So much power lights the ring: first in the hands of the one who gathers it, then along its way and where it strikes. */
  private shine(n: number, calm: number | undefined, x: number, mx: number, d: number) {
    const { gap, end, hand } = this.m,
      { beam } = EPICS[this.char]!;
    if (calm !== undefined) {
      const k = clamp(calm * 1.2);
      gleams.hold(
        this,
        x + d * Math.max(0.4, hand.x),
        Math.max(1, hand.y),
        { c: this.hue, power: 0.25 + 0.85 * k * k, reach: 2.4 + 2.6 * k },
        0.9,
      );
      return;
    }
    if (n < -4 || n > end + 6) return;
    const beat = n >= 0 && n <= end ? 0.55 * Math.exp(-(n % gap) / 5) : 0,
      power = 0.72 * clamp((n + 4) / 5) + beat;
    gleams.hold(this, mx - d * 0.5, 1.5, { c: this.hue, power, reach: 5.4 }, 1);
    gleams.hold(this.act, x + d * 1.1, 1.8, { c: this.hue, power: power * 0.75, reach: 4.4 }, 1);
    if (beam) gleams.hold(this.kit, x + d * beam, 1.6, { c: this.hue, power, reach: 7 }, 0.8);
    if (n === end) gleams.burst(mx, 1, { c: this.hue, power: 1.6, reach: 9 }, 0.7, 1);
  }
  private hue: THREE.Color;
  /** Once for every tick of the rules, so that a slow screen misses no spark. */
  tick(w: World, i: 0 | 1, k: Desk) {
    const f = w.f[i],
      move = moveOf(f)!,
      calm = calmOf(w, i),
      d = f.facing;
    const now = calm === undefined ? f.t - move.startup : -move.startup - w.freeze,
      mark = (move.seek ? f.mark : w.f[1 - i].x) * MM;
    this.shine(now, calm, f.x * MM, mark, d);
    if (w.hitstop) return;
    this.act.tick({
      ...this.m,
      n: now,
      calm: calm ?? 1,
      gap: move.multi?.[1] ?? 1,
      end: ((move.multi?.[0] ?? 1) - 1) * (move.multi?.[1] ?? 1),
      k,
      fx: k.fx,
      d,
      x: f.x * MM,
      fx0: w.f[1 - i].x * MM,
      mx: mark,
    });
  }
  get last() {
    return { n: this.n, end: this.end };
  }
  dispose() {
    this.kit.root.removeFromParent();
    this.kit.dispose();
  }
}

/** Both strikes of a fight and the painted air behind them. */
export class Epics {
  readonly group = new THREE.Group();
  private held: (Held | null)[] = [null, null];
  private veil = new Veil();
  constructor() {
    this.group.add(this.veil.mesh);
  }
  /** Builds what these two may call; whoever stays is not built again. */
  cast(chars: readonly CharId[]) {
    chars.forEach((c, i) => {
      if (this.held[i]?.char === c) return;
      this.held[i]?.dispose();
      const h = EPICS[c] ? new Held(c) : null;
      this.held[i] = h;
      if (h) this.group.add(h.kit.root);
    });
  }
  /** Everything shown at once, so that its shaders are ready before they are needed. */
  reveal(on: boolean) {
    this.veil.mesh.visible = on;
    for (const h of this.held) h?.reveal(on);
  }
  tick(w: World, k: Desk) {
    for (const i of [0, 1] as const) if (raging(w.f[i])) this.held[i]?.tick(w, i, k);
  }
  /** `x` = where the camera looks, `bright` = lights may flash. */
  frame(w: World, rigs: readonly Actor[], ticks: number, dt: number, time: number, x: number, bright: boolean) {
    const { veil } = this;
    let on = 0,
      rays = 0,
      flash = 0;
    for (const r of rigs) r.face.act = r.face.meets = null;
    for (const i of [0, 1] as const) {
      const h = this.held[i],
        f = w.f[i];
      if (!h || (!h.on && !raging(f))) continue;
      h.frame(w, i, rigs[i], ticks, time);
      if (!raging(f)) continue;
      const calm = calmOf(w, i),
        { n, end } = h.last,
        q = PALETTE[CHARS[f.char].element];
      rigs[i].face.act = passion(EPICS[f.char]!.face, calm, n, end);
      if (n <= end + 8) rigs[1 - i].face.meets = calm !== undefined && calm < 0.6 ? 'awe' : (EPICS[w.f[1 - i].char]?.face.meets ?? null);
      veil.deep.value.set(q.deep);
      veil.mid.value.set(q.mid);
      if (calm !== undefined) {
        on = ease(clamp(calm * 4));
        rays = clamp(calm * 2.4) * (0.45 + 0.55 * calm);
      } else {
        on = n > end + 6 ? 0 : 0.86;
        rays = n < 0 ? 1 : 0.55;
      }
      if (bright && n >= end && n < end + 3 && f.touched) flash = 1;
      const at = calm === undefined ? w.f[1 - i].x : f.x;
      veil.at.value.set(0.5 + (at * MM - x) / 44, 0.35);
    }
    veil.on.value += (on - veil.on.value) * (1 - Math.exp(-dt * (on ? 16 : 6)));
    veil.rays.value += (rays - veil.rays.value) * (1 - Math.exp(-dt * 14));
    veil.flash.value = flash;
    veil.mesh.position.set(x, 4.2, -9.4);
    veil.mesh.visible = veil.on.value > 0.01 || flash > 0;
  }
  /** What the arena keeps for itself of its own darkness. */
  get shade() {
    return this.veil.on.value;
  }
}
