import { D, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, type Fighter, type World } from './types';
import { depth, knotsOf, stringsOf } from './strings';
import { DANGER, STRIP, inStrip } from './hazard';
import { BURST, METER, STAGE, SUPER } from './constants';
import { def, denned, moveOf, stageOf, waits } from './fighter';
import { B, F, PLOYS, open, payback, sight, type Ploy, type Sight, type Step } from './ploys';
import { temperOf, type Table, type Temper } from './temper';

export type Level = 0 | 1 | 2;
/** How well it plays. What it plays is a matter of temper, see temper.ts. */
const TUNE = [
  { react: 24, guard: 22, combo: 25, aggr: 34, idle: 46, parry: 0, burst: 0, fancy: 6, learned: 22, punish: 3, slip: 66 },
  { react: 15, guard: 52, combo: 62, aggr: 58, idle: 20, parry: 9, burst: 6, fancy: 16, learned: 44, punish: 14, slip: 48 },
  { react: 9, guard: 80, combo: 92, aggr: 78, idle: 7, parry: 24, burst: 16, fancy: 24, learned: 58, punish: 32, slip: 0 },
];
type Tune = (typeof TUNE)[number];

/** Plays with the same buttons as a person. Seeded, so matches can be replayed. */
export class Ai {
  private seed: number;
  private plan: Step[] = [];
  private wait = 0;
  private seen = 0;
  private guardT = 0;
  private low = false;
  private heed = false;
  private mine?: Fighter;
  /** ticks since somebody was last hurt */
  private idle = 0;
  /** whether the blow under way, its own or the opponent's, has been thought about */
  private judged = false;
  private missed = false;
  /** the opponent's last blows: whoever repeats himself is read */
  private habits: string[] = [];
  private swing = '';
  constructor(
    private me: 0 | 1,
    private level: Level,
    seed = 1,
  ) {
    this.seed = (seed % 2147483646) + 1;
  }
  private roll = (n: number) => {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed % n;
  };
  private chance(p: number) {
    return this.roll(100) < p;
  }
  private queue(...seq: [number, number][]) {
    for (const [b, n] of seq) this.plan.push({ b, n });
  }
  /** The next tick of the plan, or -1 when there is none. */
  private follow(s: Sight): number {
    for (let guard = 0; this.plan.length && guard < 40; guard++) {
      const p = this.plan[0];
      if (p.now) this.plan.splice(0, 1, ...p.now(s));
      else if (p.n <= 0 || p.till?.(s)) this.plan.shift();
      else {
        p.n--;
        return (p.b & (F | B)) === 0 ? p.b : (p.b & ~(F | B)) | (p.b & F ? s.fwd : s.back);
      }
    }
    return -1;
  }
  private instead(s: Sight, ...seq: [number, number][]) {
    this.plan = [];
    this.queue(...seq);
    return this.follow(s);
  }
  /** Draws a ploy from the table; what cannot be done from here is drawn again. */
  private choose(s: Sight, table: Table) {
    const left = Object.entries(table) as [Ploy, number][];
    while (left.length) {
      let r = this.roll(Math.max(1, Math.round(left.reduce((n, [, v]) => n + v, 0)))),
        i = 0;
      while (i < left.length - 1 && r >= left[i][1]) r -= left[i++][1];
      const steps = left[i][1] > 0 && PLOYS[left[i][0]](s);
      if (steps) {
        this.plan = steps;
        return;
      }
      left.splice(i, 1);
    }
    this.queue([F, 8]);
  }

  think(w: World): number {
    if (w.doom?.stage === 'offer' && w.doom.by === this.me) {
      // it thinks for a moment, like anybody would; the better it plays, the less mercy
      const { t } = w.doom;
      return t === 80 && this.chance([30, 55, 80][this.level]) ? SURGE : t === 130 ? GUARD : 0;
    }
    if (w.phase !== 'fight') {
      this.plan = [];
      this.habits = [];
      this.idle = 0;
      return 0;
    }
    const s = sight(w, this.me, this.idle, this.roll);
    if (w.hitstop || w.freeze) {
      const p = this.plan[0];
      return !p || p.now || p.n <= 0 ? 0 : (p.b & ~(F | B)) | (p.b & F ? s.fwd : p.b & B ? s.back : 0);
    }
    const f = (this.mine = s.f),
      { e, dist, reach } = s,
      t = TUNE[this.level],
      temper = temperOf(f.char);
    this.idle = f.stun || e.stun ? 0 : this.idle + 1;
    this.watch(e);

    const safe = this.beware(w, s.fwd, dist, reach);
    if (safe >= 0) return safe;
    const answer = this.defend(s, t, temper);
    if (answer >= 0) return answer;
    if (this.guardT > 0) {
      this.guardT--;
      return GUARD | (this.low ? D : 0);
    }
    const next = this.follow(s);
    if (next >= 0) return next;
    if (f.state === 'attack') return this.press(s, t, temper);
    if (f.state === 'air') return this.fly(s);
    if (f.state === 'hit' || f.state === 'launched' || f.state === 'blockstun' || f.state === 'dash') return 0;

    // He has missed: seen or not seen, but only once for every blow.
    const free = open(e);
    if (free && !this.missed) {
      this.missed = true;
      const back = this.chance((t.punish * temper.punish) / 100) && payback(s, free);
      if (back) {
        this.plan = back;
        return Math.max(0, this.follow(s));
      }
    }
    if (this.wait > 0) {
      this.wait--;
      return this.rest(s, temper);
    }
    this.wait = this.roll(Math.round((t.idle * temper.pause) / 100) + 1);

    if (this.great(s, t, temper)) {
      /* one of the great ones */
    } else if (this.chance((t.slip * temper.slip) / 100)) {
      // A beginner knows what he wants, but not always how: he stops, or walks up without a plan.
      if (this.chance(55)) this.wait += 10 + this.roll(16);
      else this.queue([F, 8 + this.roll(10)]);
    } else if (e.y > 600 && dist < 1900 && this.chance(t.guard)) this.queue([F | HEAVY, 2], [0, 2]);
    else if (e.state === 'down' || e.state === 'getup' || (e.state === 'launched' && e.y < 500)) this.choose(s, temper.down(s));
    else if (dist > 3000) this.choose(s, temper.far(s));
    else if (dist > reach) this.choose(s, temper.mid(s));
    else if (this.chance(t.aggr)) this.choose(s, temper.near(s));
    else this.wait += 8 + this.roll(12);
    const now = this.follow(s);
    return now < 0 ? this.rest(s, temper) : now;
  }
  private rest(s: Sight, temper: Temper) {
    const b = temper.rest(s);
    return (b & ~(F | B)) | (b & F ? s.fwd : b & B ? s.back : 0);
  }

  /** Remembers what the opponent does most. */
  private watch(e: Fighter) {
    const m = e.state === 'attack' ? e.move : '';
    if (m !== this.swing || (m && e.t === 0)) {
      this.missed = false;
      if (m && this.habits.push(m) > 8) this.habits.shift();
    }
    this.swing = m;
  }

  /** The evolution, the finale, the super strike: only when the meter allows it. */
  private great({ f, e, dist }: Sight, t: Tune, temper: Temper) {
    const own = f.form >= 0 && f.meter >= METER ? def(f).moves.epic : undefined;
    // A full meter may also go into one great strike: rather when it could end the round.
    if (own && e.y === 0 && dist > 800 && dist < 3000 && this.chance(e.hp < 330 ? 60 : 12 + t.fancy)) this.queue([F | SURGE, 2], [0, 3]);
    else if (f.meter >= METER && f.form < 2 && dist > (f.form > 0 ? 900 : 1700) && this.chance(60)) this.queue([SURGE, 2], [0, 2]);
    else if (
      f.surge > 0 &&
      (!f.mods.fixed || f.meter >= METER) &&
      dist < 2600 &&
      (f.surge < 140 || e.hp < 200 || f.form === 2) &&
      this.chance(35)
    )
      this.queue([SURGE, 2], [0, 2]);
    else if (
      f.meter >= SUPER &&
      f.meter < 850 &&
      f.form < 1 &&
      !f.surge &&
      dist < (f.form < 0 ? Math.min(1900, temper.super) : temper.super) &&
      e.y === 0 &&
      this.chance(t.fancy >> 3)
    )
      this.queue([D | SURGE, 2], [0, 3]);
    return this.plan.length > 0;
  }

  /** Blows and shots on their way, noticed after a human-like delay. -1 = nothing to answer. */
  private defend(s: Sight, t: Tune, temper: Temper): number {
    const { w, f, e, dist, reach, fwd } = s,
      em = moveOf(e),
      shot = w.shots.find((x) => x.owner !== this.me && Math.abs(x.x - f.x) < 1900 && Math.sign(f.x - x.x) === Math.sign(x.vx));
    // Break out of a long combo when there is meter to spare.
    if ((f.state === 'hit' || f.state === 'launched') && f.meter >= BURST && f.combo === 4 && f.t === 2 && this.chance(t.burst))
      return SURGE;
    // Answer a parry with the heaviest string at hand.
    if (e.state === 'hit' && f.state === 'idle' && e.combo === 0 && dist < reach + 500 && !this.plan.length)
      this.queue([dist > reach ? F : 0, 2], [LIGHT, 2], [0, 1]);
    const near = em && !em.projectile && !em.unblockable && dist < em.box[2] + 700 && !this.guardT && f.state !== 'attack';
    // A parry has to be raised at the last moment.
    if (near && em.startup - e.t === 3 && this.chance(t.parry)) return this.instead(s, [GUARD, 7]);
    if (shot && Math.abs(shot.x - f.x) - shot.r - 300 < Math.abs(shot.vx) * 3 && !this.guardT && this.chance(t.parry))
      return this.instead(s, [GUARD, 7]);
    // Still water: a beast that can answer lets a blow come that a guard would have to swallow.
    if (near && def(f).moves.trick.mirror && em.startup - e.t === 5 && f.y === 0 && this.chance(t.fancy >> 1))
      return this.instead(s, [B | SPECIAL, 2], [0, 6]);
    // Or it lies down, and lets the blow knock at a closed door.
    if (near && def(f).moves.trick.den && em.startup - e.t === 7 && f.y === 0 && !s.shut && this.chance(t.fancy >> 1))
      return this.instead(s, [B | SPECIAL, 2], [0, 4]);
    // Nobody who knows better strikes a sleeping bear: he is picked up, or left alone.
    if (denned(e) && f.y === 0 && f.state !== 'attack' && !this.plan.length && this.seen === 0) {
      this.seen = 1;
      if (this.chance(t.guard)) {
        this.plan = (dist < 2400 && this.chance(t.guard) && PLOYS.grab({ ...s, dist: Math.min(dist, reach) })) || PLOYS.shield(s) || [];
        return Math.max(0, this.follow(s));
      }
    }
    // A knock left in the floor: step on it and it rings. Whoever has seen it jumps over.
    const laid = w.shots.find((x) => x.owner !== this.me && x.move === 'trick' && waits(x) && x.wait === 0);
    if (laid && f.y === 0 && f.state !== 'attack' && !(this.plan[0]?.b & U)) {
      const away = (laid.x - f.x) * (fwd === R ? 1 : -1) - laid.r - 40;
      if (away > 60 && away < 190 + Math.abs(f.vx) && this.chance(t.guard)) return this.instead(s, [U | fwd, 6], [0, 10]);
    }
    const danger = (em && stageOf(em, e.t) < 2 && !em.projectile && dist < em.box[2] + 1000) || shot;
    this.seen = danger ? this.seen + 1 : 0;
    if (!danger || this.seen !== Math.min(t.react, 7 + this.roll(t.react))) return -1;
    // The same blow for the third time surprises nobody but a beginner.
    const read = this.level && em ? Math.min(22, Math.max(0, this.habits.filter((h) => h === e.move).length - 2) * 7) : 0;
    if (!this.chance((t.guard * temper.guard) / 100 + read)) return -1;
    this.plan = [];
    if (f.y === 0 && f.state !== 'attack') {
      const { hop = 0, leap = 0, sink = 0, brave = 0 } = temper.evade,
        r = this.roll(100);
      if (shot && !em) {
        if (r < sink && dist < 3900) return this.instead(s, [F | SPECIAL, 2], [0, 4]);
        if (r < 24 + leap) return this.instead(s, [U | fwd, 6], [0, 10]);
      } else if (r < hop && !s.cornered) {
        const out = this.instead(s, [B, 1], [0, 1], [B, 9]);
        this.plan.push({ b: 0, n: 0, now: (n) => payback(n, open(n.e)) ?? [] });
        return out;
      }
      if (r < hop + leap && dist < 1700) return this.instead(s, [U | fwd, 6], [0, 10]);
      else if (r < brave) return this.instead(s, [F | SPECIAL, 2], [0, 4]);
    }
    this.guardT = 16;
    this.low = em?.level === 'low' ? this.chance(t.guard) : em?.level === 'high' ? false : this.chance(40);
    return -1;
  }

  /** The own blow is under way: a string, a follow-up, or thoughts about a guard that has swallowed it. */
  private press(s: Sight, t: Tune, temper: Temper): number {
    const { f, e } = s;
    // Asleep: once enough has been saved, and whoever brought it is still at the door, he gets up.
    if (denned(f)) return f.lair > 110 && s.dist < 2100 && this.chance(12 + t.fancy) ? HEAVY : 0;
    if (denned(e) && this.chance(t.guard)) return 0;
    if (!f.touched) this.judged = false;
    else if (e.state === 'blockstun') {
      // A string that has been begun is mostly carried through, sometimes even into a guard.
      if (this.chance(8 + t.fancy) && this.recall(f)) return this.follow(s);
      if (!this.judged && !moveOf(f)?.cost) {
        this.judged = true;
        if (this.chance(30 + t.aggr / 2))
          this.plan.push({ b: 0, n: 40, till: (n) => n.f.state !== 'attack' }, { b: 0, n: 0, now: (n) => this.turnTo(n, temper) });
      }
    } else if (this.recall(f)) return this.follow(s);
    else if (this.chance(t.combo)) this.followUp(f.move, f.form === 2 || (f.form === 1 && f.surge < 200));
    return Math.max(0, this.follow(s));
  }
  /** Steps for the moment after a stopped blow. */
  private turnTo(s: Sight, temper: Temper): Step[] {
    this.plan = [];
    this.choose(s, temper.stopped(s));
    const steps = this.plan;
    this.plan = [{ b: 0, n: 0 }];
    return steps;
  }
  private fly(s: Sight): number {
    const { f, dist } = s;
    if (f.meter >= SUPER && f.meter < 900 && f.vy < 50 && dist > 700 && dist < 2600 && this.chance(this.level * 3))
      this.queue([SURGE, 2], [0, 3]);
    else if (dist < 1500 && f.vy < 40 && this.chance(18)) this.queue([this.chance(60) ? HEAVY : LIGHT, 2], [0, 3]);
    return Math.max(0, this.follow(s));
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
    if (this.plan.length && this.plan[0].b === (U | home) && this.plan[0].n-- > 0) return U | home;
    this.plan = [];
    if (!warn || h.t < 14) return GUARD;
    if (fwd === home && dist < 1900) {
      this.queue([U | home, 5]);
      return U | home;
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

  private followUp(move: string, surge: boolean) {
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
    else if (move === 'light2') this.queue([0, 1], [this.chance(55) ? F | HEAVY : HEAVY, 2]);
    else if (move === 'low') this.queue([D, 1], [D | HEAVY, 2]);
    else if (move === 'heavy') this.queue([0, 1], [this.chance(60) ? F | SPECIAL : D | SPECIAL, 2]);
    else if (move === 'lift') this.queue([U | F, 5], [0, 5], [LIGHT, 2], [0, 4], [HEAVY, 2], [0, 4], [SPECIAL, 2]);
    else if (move === 'airLight') this.queue([0, 1], [HEAVY, 2]);
    else if (move === 'airHeavy') this.queue([0, 1], [SPECIAL, 2]);
    else if (move === 'sweep') this.queue([0, 1], [SPECIAL, 2]);
  }
}
