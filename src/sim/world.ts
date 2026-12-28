import { HEAVY, LIGHT, SPECIAL, SURGE, type CharId, type Entry, type Mods, type World } from './types';
import { calm, glide, hazard, type Ground } from './hazard';
import { mind } from './boss';
import { boss, strength } from './giant';
import { nameless, temper, wyrm } from './wyrm';
import { drift } from './hunger';
import { ENTRY, FREE, PLAIN, PRESS, ROUND_TICKS, STAGE, WINS } from './constants';
import { fighter, maxHp, slick } from './fighter';
import { set } from './state';
import { control, remember } from './control';
import { outbreak, scene, separate } from './scene';
import { advance } from './advance';
import { attacks, shots } from './strike';
import { accuse, judge, judgement, judging } from './doom';

const NOTHING: Entry = { first: 0, t: [0, 0] },
  /** Whoever still hammers the buttons after a knockout has not asked to skip anything, ticks. */ DEAF = 24;

export interface Setup {
  mods?: [Partial<Mods>, Partial<Mods>];
  wins?: number;
  hp?: number;
  /** arena with a danger of its own, and the number that decides when it strikes */ ground?: Ground;
  seed?: number;
  /** the foe is the one from under the bottom: how hard he is */ boss?: 0 | 1 | 2;
  /** the winner of the match may choose what becomes of the other one, see doom.ts */ doom?: boolean;
  /** who comes out first, and how many ticks each of the two takes */ entry?: Entry;
}
export function createWorld(a: CharId, b: CharId, o: Setup = {}): World {
  const m = (i: 0 | 1): Mods => ({ ...PLAIN, ...o.mods?.[i] }),
    p = fighter(a, 0, m(0)),
    q = fighter(b, 1, m(1));
  if (o.hp) p.hp = Math.min(p.hp, o.hp);
  const giant =
    o.boss === undefined
      ? undefined
      : b === 'nenaid'
        ? wyrm(o.boss, o.seed ?? 1, q.hp, q.mods.fixed ? 1 : 0)
        : boss(o.boss, o.seed ?? 1, p.x, q.mods.fixed);
  if (giant?.kind === 'wyrm') {
    temper(giant, q);
    Object.assign(q, { x: 6400, y: 4300, form: 0 });
  } else if (giant) strength(giant, q);
  return {
    tick: 0,
    phase: 'intro',
    phaseT: 0,
    round: 1,
    clock: ROUND_TICKS,
    hitstop: 0,
    freeze: 0,
    freezeBy: 0,
    sceneOn: false,
    sceneMove: 'finale',
    scene: 0,
    sceneBy: 0,
    sceneDir: 1,
    sceneFrom: 0,
    scenePower: 100,
    winner: -1,
    wins: o.wins ?? WINS,
    f: [p, q],
    shots: [],
    events: [],
    ...(o.entry && { entry: o.entry }),
    ...(giant ? { boss: giant } : o.doom && { doom: judgement() }),
    ...(o.ground && { hazard: hazard(o.ground, o.seed) }),
  };
}

function endRound(w: World, winner: number) {
  w.phase = 'ko';
  w.phaseT = 0;
  w.winner = winner;
  if (w.hazard) calm(w.hazard);
  if (winner >= 0) w.f[winner].rounds++;
  else for (const f of w.f) f.rounds = Math.min(w.wins - 1, f.rounds + 1);
  accuse(w);
}

/** Advances the match by 1/60 s. Mutates and returns the world. */
export function step(w: World, a: number, b: number): World {
  w.events = [];
  w.tick++;
  w.phaseT++;
  const input = [nameless(w) ? a & ~(SPECIAL | SURGE) : a, b] as const;

  if (w.phase === 'intro') {
    // Round one opens with both entrances; any attack button skips them.
    // Between two rounds both are looked at once more, if somebody has asked for it.
    const opening = w.round === 1,
      { first, t } = opening ? (w.entry ?? ENTRY) : (w.breather ?? NOTHING),
      show = opening ? t[0] + t[1] + 6 : t[0] + t[1];
    for (const i of [0, 1] as const) {
      const f = w.f[i];
      f.t++;
      if (w.phaseT < show && input[i] & ~f.prev & PRESS && (opening || w.phaseT > DEAF)) w.phaseT = show;
      f.prev = input[i];
    }
    for (const i of [0, 1] as const) {
      const f = w.f[i],
        at = (opening ? 10 : 1) + (i === first ? 0 : t[0]);
      if (show && w.phaseT === at && !opening) w.events.push({ type: 'rest', by: i });
      else if (show && w.phaseT === at) {
        set(f, 'taunt');
        w.events.push({ type: 'roar', by: i });
      }
      if (f.state === 'taunt' && (f.t > 58 || w.phaseT >= show)) set(f, 'idle');
    }
    if (w.phaseT === show + 1 || (!show && w.phaseT === 1)) w.events.push({ type: 'round' });
    if (w.phaseT >= show + 80) {
      w.phase = 'fight';
      w.phaseT = 0;
      w.events.push({ type: 'fight' });
    }
    return w;
  }
  if (w.phase === 'end') {
    for (const f of w.f) f.t++;
    return w;
  }

  if (w.freeze > 0) {
    w.freeze--;
    return w;
  }
  if (w.hitstop > 0) {
    w.hitstop--;
    // Presses made during the impact freeze are remembered, not lost.
    for (const i of [0, 1] as const) {
      const f = w.f[i];
      remember(f, input[i], [SURGE, SPECIAL, HEAVY, LIGHT]);
      f.prev = input[i];
    }
    return w;
  }

  if (judging(w)) {
    judge(w, input[w.doom!.by]);
    return w;
  }
  if (w.sceneOn) {
    for (const i of [0, 1] as const) w.f[i].prev = input[i];
    scene(w);
    if (!w.sceneOn && w.f[1 - w.sceneBy].hp <= 0) {
      w.events.push({ type: 'ko' });
      w.hitstop = 26;
      endRound(w, w.sceneBy);
    }
    return w;
  }
  const live = w.phase === 'fight';
  for (const i of [0, 1] as const) {
    const f = w.f[i],
      ice = slick(w, f),
      was = f.vx;
    if (i && w.boss) mind(w, live);
    else control(w, i, live ? input[i] : 0);
    // Clear ice: feet pick up speed and lose it slowly.
    if (ice && FREE.has(f.state))
      f.vx =
        Math.abs(f.x) >= STAGE && Math.sign(was) === Math.sign(f.x)
          ? 0
          : glide(was, f.vx, f.state === 'guard' || f.state === 'crouch' ? 3 : 2);
  }
  for (const i of [0, 1] as const)
    if (i && w.boss?.kind === 'wyrm') drift(w.f[1]);
    else advance(w, i);
  separate(w);
  if (live) {
    attacks(w);
    shots(w);
    if (!w.sceneOn) outbreak(w);
    if (!w.boss) w.clock--;
    const [p, q] = w.f;
    if (p.hp <= 0 || q.hp <= 0) {
      w.events.push({ type: 'ko' });
      w.hitstop = 26;
      endRound(w, p.hp <= 0 && q.hp <= 0 ? -1 : p.hp <= 0 ? 1 : 0);
    } else if (w.clock <= 0) {
      w.events.push({ type: 'timeup' });
      const pp = p.hp * maxHp(q),
        qq = q.hp * maxHp(p);
      endRound(w, pp === qq ? -1 : pp > qq ? 0 : 1);
    }
  } else {
    w.shots = [];
    const win = w.winner >= 0 ? w.f[w.winner] : undefined;
    if (win && w.phaseT > 70 && win.y === 0 && win.state !== 'win') {
      win.vx = 0;
      set(win, 'win');
    }
    if (w.phaseT >= 210) {
      if (w.f.some((f) => f.rounds >= w.wins)) {
        w.phase = 'end';
        w.phaseT = 0;
        w.events.push({ type: 'matchEnd' });
      } else {
        const [x, y] = w.f;
        w.f = [fighter(x.char, 0, x.mods, x.rounds, x.meter), fighter(y.char, 1, y.mods, y.rounds, y.meter)];
        w.phase = 'intro';
        w.phaseT = 0;
        const n = w.entry?.pause;
        if (n) w.breather = { first: w.winner === 0 ? 1 : 0, t: [n, n] };
        w.round++;
        w.clock = ROUND_TICKS;
        w.winner = -1;
      }
    }
  }
  return w;
}
