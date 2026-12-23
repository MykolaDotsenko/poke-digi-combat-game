import { BEASTS } from '../cast';
import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, type Fighter, type World } from './types';
import { depth, knotsOf, stringsOf } from './strings';
import { DANGER, STRIP, inStrip } from './hazard';
import { BURST, METER, STAGE, SUPER } from './constants';
import { def, moveOf, stageOf, waits } from './fighter';

export type Level = 0 | 1 | 2;
const TUNE = [
  { react: 24, guard: 22, combo: 25, aggr: 34, idle: 46, parry: 0, burst: 0, fancy: 6, learned: 22 },
  { react: 15, guard: 52, combo: 62, aggr: 58, idle: 20, parry: 9, burst: 6, fancy: 16, learned: 44 },
  { react: 9, guard: 80, combo: 92, aggr: 78, idle: 7, parry: 24, burst: 16, fancy: 24, learned: 58 },
];

/** Plays with the same buttons as a person. Seeded, so matches can be replayed. */
export class Ai {
  private seed: number;
  private plan: number[] = [];
  private wait = 0;
  private seen = 0;
  private guardT = 0;
  private low = false;
  private heed = false;
  private mine?: Fighter;
  constructor(
    private me: 0 | 1,
    private level: Level,
    seed = 1,
  ) {
    this.seed = (seed % 2147483646) + 1;
  }
  private roll(n: number) {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed % n;
  }
  private chance(p: number) {
    return this.roll(100) < p;
  }
  private queue(...seq: [number, number][]) {
    for (const [b, n] of seq) for (let i = 0; i < n; i++) this.plan.push(b);
  }

  think(w: World): number {
    if (w.phase !== 'fight') {
      this.plan = [];
      return 0;
    }
    if (w.hitstop || w.freeze) return this.plan[0] ?? 0;
    const f = (this.mine = w.f[this.me]),
      e = w.f[1 - this.me],
      t = TUNE[this.level];
    const fwd = e.x > f.x ? R : L,
      back = fwd === R ? L : R,
      dist = Math.abs(e.x - f.x),
      { habits } = f.form < 0 ? BEASTS[f.char].cub : BEASTS[f.char];
    const reach = def(f).moves.light.box[2] + def(e).width / 2;

    const safe = this.beware(w, fwd, dist, reach);
    if (safe >= 0) return safe;

    // Threats: an opponent's swing or an incoming shot, noticed after a human-like delay.
    const em = moveOf(e),
      shot = w.shots.find((s) => s.owner !== this.me && Math.abs(s.x - f.x) < 1900 && Math.sign(f.x - s.x) === Math.sign(s.vx));
    // Break out of a long combo when there is meter to spare.
    if ((f.state === 'hit' || f.state === 'launched') && f.meter >= BURST && f.combo === 4 && f.t === 2 && this.chance(t.burst))
      return SURGE;
    // Answer a parry with the heaviest string at hand.
    if (e.state === 'hit' && f.state === 'idle' && e.combo === 0 && dist < reach + 500 && !this.plan.length)
      this.queue([dist > reach ? fwd : 0, 2], [LIGHT, 2], [0, 1]);
    // A parry has to be raised at the last moment.
    if (
      em &&
      !em.projectile &&
      !em.unblockable &&
      em.startup - e.t === 3 &&
      dist < em.box[2] + 700 &&
      !this.guardT &&
      f.state !== 'attack' &&
      this.chance(t.parry)
    ) {
      this.plan = [];
      this.queue([GUARD, 7]);
      return this.plan.shift()!;
    }
    if (shot && Math.abs(shot.x - f.x) - shot.r - 300 < Math.abs(shot.vx) * 3 && !this.guardT && this.chance(t.parry)) {
      this.plan = [];
      this.queue([GUARD, 7]);
      return this.plan.shift()!;
    }
    // Still water: a beast that can answer lets a blow come that a guard would have to swallow.
    if (
      def(f).moves.trick.mirror &&
      em &&
      !em.projectile &&
      !em.unblockable &&
      em.startup - e.t === 5 &&
      dist < em.box[2] + 700 &&
      f.y === 0 &&
      f.state !== 'attack' &&
      !this.guardT &&
      this.chance(t.fancy >> 1)
    ) {
      this.plan = [];
      this.queue([back | SPECIAL, 2], [0, 6]);
      return this.plan.shift()!;
    }
    // A knock left in the floor: step on it and it rings. Whoever has seen it jumps over.
    const laid = w.shots.find((s) => s.owner !== this.me && s.move === 'trick' && waits(s) && s.wait === 0);
    if (laid && f.y === 0 && f.state !== 'attack' && !this.plan.length) {
      const away = (laid.x - f.x) * (fwd === R ? 1 : -1) - laid.r - 40;
      if (away > 60 && away < 190 && this.chance(t.guard)) {
        this.queue([U | fwd, 6], [0, 10]);
        return this.plan.shift()!;
      }
    }
    const danger = (em && stageOf(em, e.t) < 2 && !em.projectile && dist < em.box[2] + 1000) || shot;
    this.seen = danger ? this.seen + 1 : 0;
    if (danger && this.seen === Math.min(t.react, 7 + this.roll(t.react)) && this.chance(t.guard)) {
      this.plan = [];
      if (shot && !em && this.chance(30)) this.queue([U | fwd, 6], [0, 10]);
      else {
        this.guardT = 16;
        this.low = em?.level === 'low' ? this.chance(t.guard) : em?.level === 'high' ? false : this.chance(40);
      }
    }
    if (this.guardT > 0) {
      this.guardT--;
      return GUARD | (this.low ? D : 0);
    }
    if (this.plan.length) return this.plan.shift()!;
    if (f.state === 'attack') {
      // A string that has been begun is mostly carried through, sometimes even into a guard.
      if (f.touched && (e.state !== 'blockstun' || this.chance(8 + t.fancy)) && this.recall(f)) return this.plan.shift()!;
      if (f.touched && e.state !== 'blockstun' && this.chance(t.combo))
        this.followUp(f.move, fwd, f.form === 2 || (f.form === 1 && f.surge < 200));
      return this.plan.shift() ?? 0;
    }
    if (f.state === 'air' && f.meter >= SUPER && f.meter < 900 && f.vy < 50 && dist > 700 && dist < 2600 && this.chance(this.level * 3)) {
      this.queue([SURGE, 2], [0, 3]);
      return this.plan.shift()!;
    }
    if (f.state === 'air') {
      if (dist < 1500 && f.vy < 40 && this.chance(18)) {
        this.queue([this.chance(60) ? HEAVY : LIGHT, 2], [0, 3]);
      }
      return this.plan.shift() ?? 0;
    }
    if (this.wait > 0) {
      this.wait--;
      return dist > reach * 1.6 ? fwd : 0;
    }
    this.wait = this.roll(t.idle + 1);

    if (f.meter >= METER && f.form < 2 && dist > (f.form > 0 ? 900 : 1700) && this.chance(60)) this.queue([SURGE, 2], [0, 2]);
    else if (
      f.surge > 0 &&
      (!f.mods.fixed || f.meter >= METER) &&
      dist < 2600 &&
      (f.surge < 140 || e.hp < 200 || f.form === 2) &&
      this.chance(35)
    )
      this.queue([SURGE, 2], [0, 2]);
    else if (f.meter >= SUPER && f.meter < 850 && f.form < 1 && !f.surge && dist < habits.super && e.y === 0 && this.chance(t.fancy >> 3))
      this.queue([D | SURGE, 2], [0, 3]);
    else if (e.y > 600 && dist < 1900 && this.chance(t.guard)) this.queue([fwd | HEAVY, 2], [0, 2]);
    else if (dist > 3000) {
      if (this.chance(38)) this.queue([SPECIAL, 2], [0, 6]);
      else this.queue([fwd, 14 + this.roll(20)]);
    } else if (dist > reach) {
      const r = this.roll(100);
      if (habits.keep && this.chance(habits.keep)) {
        // This distance is home: the rising strike, the shot, the long blow, and a step back.
        const q = this.roll(100);
        if (q < 30) this.queue([D | SPECIAL, 2], [0, 4]);
        else if (q < 48) this.queue([SPECIAL, 2], [0, 4]);
        else if (q < 80 && dist < 2700) this.queue([HEAVY, 2], [0, 3]);
        else this.queue([back, 8 + this.roll(10)]);
      } else if (this.chance(t.fancy)) {
        if (habits.far && this.chance(55)) this.queue([back | SPECIAL, 2], [0, 4]);
        else this.queue([DASH | fwd, 2], [fwd, 7], [fwd | HEAVY, 2], [0, 4]);
      } else if (r < 46) this.queue([fwd, 6 + this.roll(8)]);
      else if (r < 58) this.queue([U | fwd, 6], [0, 8]);
      else if (r < 70) this.queue([fwd | SPECIAL, 2], [0, 4]);
      else if (r < 80) this.queue([fwd, 2], [0, 2], [fwd, 2], [0, 3]);
      else if (r < 88) this.queue([SPECIAL, 2], [0, 3]);
      else this.queue([back, 8 + this.roll(12)]);
    } else if (this.chance(t.aggr)) {
      const r = this.roll(100);
      if (e.crouching && (e.state === 'guard' || e.state === 'blockstun' || e.state === 'crouch') && this.chance(t.fancy * 2))
        this.queue([back | HEAVY, 2], [0, 4]);
      else if (habits.near && this.chance(t.fancy >> 1)) this.queue([back | SPECIAL, 2], [0, 4]);
      else if ((e.state === 'guard' || e.state === 'blockstun' || e.state === 'back') && this.chance(48))
        this.queue([GUARD, 2], [GUARD | LIGHT, 2], [0, 4]);
      else if (r < 44) this.queue([LIGHT, 2], [0, 1]);
      else if (r < 62) this.queue([D | LIGHT, 2], [D, 1]);
      else if (r < 76) this.queue([HEAVY, 2], [0, 1]);
      else if (r < 87) this.queue([D | HEAVY, 2], [0, 1]);
      else if (r < 94) this.queue([D | SPECIAL, 2], [0, 1]);
      else this.queue([GUARD, 1], [GUARD | LIGHT, 2], [0, 3]);
    } else this.queue([this.chance(50) ? back : GUARD, 10 + this.roll(14)]);
    return this.plan.shift() ?? 0;
  }

  /** The arena gives a sign before it strikes; how soon and how surely it is noticed depends on the level. -1 = nothing to do. */
  private beware(w: World, fwd: number, dist: number, reach: number): number {
    const h = w.hazard;
    if (!h || h.ground === 'mere') return -1;
    if (h.stage === 'rest') {
      this.heed = false;
      return -1;
    }
    const f = w.f[this.me],
      d = DANGER[h.ground],
      t = TUNE[this.level],
      home = f.x > 0 ? L : R,
      warn = h.stage === 'warn';
    if (warn && d.warn - h.t === t.react + 8) this.heed = this.chance(Math.min(96, t.guard + 22));
    if (!this.heed || f.y > 0 || f.state === 'attack' || f.state === 'dash') return -1;
    if (!inStrip(h, f.x, STAGE)) {
      // Close to the line and nobody within reach: let it pass first.
      const out = (fwd === R) === f.x > 0;
      if (!out || (warn && h.t > 45) || Math.abs(f.x) < STAGE - STRIP - 700 || dist < reach) return -1;
      this.plan = [];
      return dist < 1900 ? GUARD : 0;
    }
    if (h.ground === 'rift') {
      if (!warn || h.t > 9) return -1;
      this.plan = [];
      return U | (this.chance(50) ? home : 0);
    }
    this.plan = this.plan.length && this.plan[0] === (U | home) ? this.plan : [];
    if (this.plan.length) return this.plan.shift()!;
    if (!warn || h.t < 14) return GUARD;
    if (fwd === home && dist < 1900) {
      this.queue([U | home, 6]);
      return this.plan.shift()!;
    }
    return h.t % 4 < 2 ? home : h.t > 40 ? 0 : home; // two quick taps make a dash
  }

  /** Picks one of the strings that go on from here; which one is decided anew at every knot, so they stay hard to read. */
  private recall(f: Fighter): boolean {
    const n = depth(f.path),
      left = n ? stringsOf(f).filter((s) => s.keys.length > n && s.keys.slice(0, n).join(' ') === f.path) : [];
    if (!left.length || knotsOf(f)[f.path].move !== f.move || !this.chance(n > 1 ? TUNE[this.level].combo : TUNE[this.level].learned))
      return false;
    const key = left[this.roll(left.length)].keys[n];
    this.queue([0, 1], [key === 'H' ? HEAVY : LIGHT, 2], [0, 1]);
    return true;
  }

  private followUp(move: string, fwd: number, surge: boolean) {
    if (surge && ['rush', 'rise', 'lift'].includes(move) && this.chance(50)) return this.queue([SURGE, 2], [0, 1]);
    const f = this.mine;
    if (
      f &&
      f.meter >= SUPER &&
      f.meter < 900 &&
      f.form < 1 &&
      !f.surge &&
      ['heavy', 'rush', 'crown', 'lunge', 'trick', 'lift'].includes(move) &&
      this.chance(TUNE[this.level].fancy >> 3)
    )
      return this.queue([D | SURGE, 2], [0, 2]);
    if (move === 'light') this.queue([0, 1], [this.chance(70) ? LIGHT : HEAVY, 2]);
    else if (move === 'light2') this.queue([0, 1], [this.chance(55) ? fwd | HEAVY : HEAVY, 2]);
    else if (move === 'low') this.queue([D, 1], [D | HEAVY, 2]);
    else if (move === 'heavy') this.queue([0, 1], [this.chance(60) ? fwd | SPECIAL : D | SPECIAL, 2]);
    else if (move === 'lift') this.queue([U | fwd, 5], [0, 5], [LIGHT, 2], [0, 4], [HEAVY, 2], [0, 4], [SPECIAL, 2]);
    else if (move === 'airLight') this.queue([0, 1], [HEAVY, 2]);
    else if (move === 'airHeavy') this.queue([0, 1], [SPECIAL, 2]);
    else if (move === 'sweep') this.queue([0, 1], [SPECIAL, 2]);
  }
}
