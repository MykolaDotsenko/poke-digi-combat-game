import {
  RAD,
  Z,
  ax,
  bend,
  blend,
  clamp,
  ease,
  fromPose,
  grounded,
  spun,
  through,
  tilt,
  tmp,
  under,
  twist,
  type Shape,
} from '../../render/body';
import type { Manner, Cue, Play, Scene, Walk } from '../../render/manner';
import { caught, opening, rest, still } from '../../render/moves';
import { P, type Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { lynx } from '../lynx/motion';
import { poses } from './poses';
import { STILL } from './rules';

/** One breath on one leg: the crane's stance. He puts the foot down as soon as anything has to be done. */
function stance(f: Fighter, p: Poses, time: number, out: Shape) {
  const up = f.state === 'idle' ? ease(clamp((f.t - 8) / 26)) : 0,
    a = time * 1.5,
    s = Math.sin(a),
    c = time % 9.4,
    nod = c < 1.3 ? Math.sin((c / 1.3) * Math.PI) ** 2 : 0;
  tmp.copy(grounded(p.standA));
  blend(tmp, grounded(p.standB), up, out);
  // Wings balance the body: when one tip sinks the other rises.
  bend(out, 4, 4 * s, 5 * Math.cos(a));
  bend(out, 7, -5 * s, 5 * Math.cos(a - 0.5));
  bend(out, 6, 7 * Math.sin(a - 0.8));
  bend(out, 9, -7 * Math.sin(a - 0.8));
  bend(out, 1, 0, 1.6 * s);
  bend(out, 13, 4 * Math.sin(a * 0.7));
  bend(out, 14, 5 * Math.sin(a * 0.7 - 0.6));
  if (nod) {
    bend(out, 3, -9 * nod);
    bend(out, 4, 10 * nod);
  }
  out.root.x = 0.02 * s;
  out.root.z = 0;
  out.root.y += -0.03 - 0.012 * Math.cos(a * 2);
  out.captured = true;
  out.free = false;
  out.based = 1;
  out.look = 1;
  out.jaw = out.squint = out.push = out.lift = 0;
  out.foot[0] = out.foot[1] = 0;
  out.base[0] = 0.34 - 0.3 * up;
  out.base[1] = -0.36;
  out.heel[0] = out.heel[1] = 0;
  out.plant[0] = 1;
  out.plant[1] = up > 0.02 ? 0 : 1;
}
/** The crane's blows: a short coil, one straight line, a moment held at the end of it, and the slow way back to one leg. */
const KICKS = ['heavy', 'low', 'lift', 'step', 'scrape', 'lunge'];
function quiet(x: Play): Cue {
  const { f, m, p, stance, time, out } = x;
  const id = m.id,
    after = f.t - m.startup,
    all = m.active + m.recovery,
    home = ease(clamp((after / all - 0.5) / 0.5)),
    kick = KICKS.includes(id),
    hit = id === 'rise' ? p.rise2 : p[id],
    wind = p[id + 'W'] ?? p.windup;
  if (id === 'trick') {
    // Not a feather moves. Whoever breaks the silence pays for it.
    out.copy(grounded(p.still));
    out.captured = true;
    out.plant[0] = 1;
    out.plant[1] = 0;
    out.based = 1;
    out.base[0] = 0.02;
    out.look = 1;
    rest(x, ease(clamp((after - m.active - 6) / (m.recovery - 6))));
    return { key: id, soft: 4 };
  }
  if (id === 'whirl') {
    const u = clamp((f.t - 2) / (m.startup - 1)),
      turn = f.t < m.startup ? -360 * u * u * (1.6 - 0.6 * u) : -360 - 300 * (1 - Math.exp(-after / 5));
    under.copy(grounded(p.whirlW));
    blend(under, grounded(p.whirl), clamp((u - 0.3) / 0.4), out);
    rest(x, home);
    spun.setFromAxisAngle(ax.set(0, 1, 0), (after > 0 ? -720 + (turn + 720) * (1 - home) : turn) * RAD);
    out.q[0].premultiply(spun);
    out.root.x = out.root.z = 0;
    out.plant[0] = 1;
    out.plant[1] = home > 0.5 ? 1 : 0;
    return { key: id, soft: 3 };
  }
  if (id === 'super') {
    const n = after,
      total = m.multi![0],
      gap = m.multi![1],
      late = n - m.active;
    if (n < 0) {
      out.copy(grounded(p.superW));
      out.captured = true;
      out.look = 0.6;
      return { key: 'super:0', soft: 6 };
    }
    const k = f.nth ? f.nth - 1 : Math.floor(n / gap),
      done = f.nth >= total;
    if (done || late > 0) {
      out.copy(grounded(done ? p.superE : p.stop));
      rest(x, ease(clamp((late / m.recovery - 0.45) / 0.55)));
      if (done && late < 0) {
        out.look = 0;
        out.plant[1] = 0;
      }
      return { key: 'super:end', soft: 2 };
    }
    // Out, and half way back, and out again: always the same line.
    const since = f.nth ? f.t - f.lastHit : n % gap,
      odd = (k + (since > gap * 0.5 ? 1 : 0)) % 2;
    out.copy(grounded(odd ? p.stabB : p.stabA));
    out.captured = true;
    out.look = 0.4;
    return { key: `super:${k}:${odd}`, soft: 2.2 };
  }
  const slide = id === 'rush' || id === 'lunge',
    snap = clamp((after + (m.heavy ? 4 : 3)) / (m.heavy ? 4 : 3)) ** 2,
    held = after > 0 && !slide ? 0.07 * Math.sin(clamp(after / 7) * Math.PI) : 0;
  if (after < -4 && m.startup > 9) {
    stance();
    under.copy(out);
    blend(under, grounded(wind), ease(clamp(f.t / (m.startup - 4))), out);
  } else {
    under.copy(grounded(wind));
    blend(under, grounded(hit), snap + held, out);
  }
  if (id === 'rise' && after < 0 && f.t > 8) {
    tilt.setFromAxisAngle(Z, 0.018 * Math.sin(time * 58));
    out.q[1].premultiply(tilt);
  }
  if (after >= 0 && !kick) out.root.y -= 0.04 * Math.exp(-after / 4) * Math.cos(after * 0.5);
  // The leg folds before it comes down.
  if (kick && after > m.active) {
    under.copy(out);
    blend(under, grounded(p.stepW), 0.6 * ease(clamp((after - m.active) / 8)), out);
  }
  rest(x, home);
  if (kick || id === 'rush') {
    out.plant[1] = after < m.active + 6 ? 0 : 1;
    if (id === 'lift') out.root.y += 0.04 * snap * (1 - home);
  }
  if (id === 'crown' || id === 'rise') out.plant[1] = after < -1 && f.t > 4 ? 0 : 1;
  if (slide) out.look = after < m.active ? 0 : home;
  if (!home && m.heavy && after >= 0) out.jaw = Math.min(out.jaw, -10);
  return { key: id, soft: Math.min(5, m.startup * 0.55) };
}
/** His part in the finale, tick by tick with ./rules.ts. */
function act(x: Scene): Cue {
  const { t, p, out } = x;
  if (t < 6) return still(x, p.rise2, 'touch', 4);
  if (t <= STILL[0]) return still(x, p.skate, 'skate', 7);
  if (t < STILL[1]) {
    out.copy(fromPose(p.still));
    out.look = 1;
    out.squint = 0.8;
    return { key: 'act:still', soft: 6 };
  }
  if (t < 84) return still(x, p.draw, 'pass', 1.4);
  if (t < 118) {
    const c = still(x, p.still, 'after', 12);
    out.look = 0;
    out.squint = 1;
    return c;
  }
  return still(x, p.finaleW, 'open', 7);
}
/** Up on his own wings with both of them. */
function grapple({ t, p, out }: Scene) {
  // Every beat of the wings is one step higher; at the top he turns them both over.
  const beat = t > 8 && t < 30 ? 0.5 + 0.5 * Math.cos(((t - 10) / 8) * Math.PI * 2) : 0;
  through(
    t,
    [
      [0, p.grab],
      [8, p.gYank],
      [13, p.gBeatA],
      [29, p.gBeatA],
      [36, p.gTurn],
      [43, p.gTurn],
    ],
    false,
    out,
  );
  if (beat) {
    under.copy(out);
    blend(under, fromPose(p.gBeatB), beat, out);
  }
  out.free = true;
}
/** Back out of danger: one beat of both wings carries him. */
function retreat(x: Walk): Cue {
  const {
    f: { t },
    p,
    out,
  } = x;
  if (t >= 15) return caught(x);
  through(
    t,
    [
      [0, p.sit],
      [3, p.over],
      [9, p.over],
      [15, p.whip],
    ],
    false,
    out,
  );
  out.look = 0.6;
  out.free = true;
  out.captured = false;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'backdash', soft: 2.6 };
}

/** On the wing: the body lies on the air, the neck looks where it goes, the legs are left behind. */
const fly = P(
  {
    hips: [-66, 0, 6],
    spine: [4],
    chest: [6],
    head: [58, 0, -6],
    jaw: [0],
    armN: [8, 88],
    foreN: [8],
    handN: [6],
    armF: [8, 88],
    foreF: [8],
    handF: [6],
    legN: [-14, 4],
    shinN: [-8],
    footN: [-62],
    legF: [-4, 4],
    shinF: [-18],
    footF: [-58],
  },
  { free: true, lift: 0.95 },
);
/** Both wings go up and down together; the elbows and the tips come after. */
function wings(out: Shape, up: number, tip: number) {
  bend(out, 4, 0, up);
  bend(out, 7, 0, -up);
  bend(out, 5, 0, tip * 0.7);
  bend(out, 8, 0, -tip * 0.7);
  bend(out, 6, 0, tip * 0.6);
  bend(out, 9, 0, -tip * 0.6);
}
const aloft = (out: Shape) => {
  out.captured = false;
  out.free = true;
  out.look = 0;
  out.jaw = 0;
  out.plant[0] = out.plant[1] = 0;
};
/** Upright, long and quiet. What is not said here he shares with the light ones. */
export const crane: Manner = {
  ...lynx,
  // where others run he is already in the air: two beats of the wings to a stride, the long legs behind him
  run: (turns, out) => {
    const a = turns * 4 * Math.PI,
      beat = Math.sin(a),
      after = Math.sin(a - 0.9);
    out.copy(fromPose(fly));
    wings(out, 34 * beat, 26 * after);
    bend(out, 0, 5 * after);
    bend(out, 3, -4 * after);
    out.root.y += 0.07 * -after;
    aloft(out);
    return { key: 'run', soft: 5 };
  },
  reach: 4.6,
  // one breath of nothing, and then the whole neck is a horn
  hail: ({ f, p, time, out }) => {
    const still = ease(clamp(f.t / 8)),
      go = ease(clamp((f.t - 10) / 4)),
      home = ease(clamp((f.t - 24) / 7));
    blend(fromPose(p.idle), fromPose(p.standB), still, out);
    under.copy(out);
    blend(under, fromPose(p.surge), go * (1 - home), out);
    bend(out, 3, -16 * still * (1 - go) + 14 * go * (1 - home));
    bend(out, 2, 1.4 * go * (1 - home) * Math.sin(time * 46));
    out.jaw = -26 * go * (1 - home);
    out.look = 0;
    return { key: 'hail', soft: 5 };
  },
  sail: (_p, time, out) => {
    out.copy(fromPose(fly));
    wings(out, 6 + 3 * Math.sin(time * 2.2), 5 * Math.sin(time * 2.2 - 0.8));
    twist(out, 0, 4 * Math.sin(time * 1.7));
    aloft(out);
    return { key: 'sail', soft: 6 };
  },
  poses,
  stance,
  retreat,
  act,
  grapple,
  feet: [0.34, -0.36, 0],
  strikes: {}, // he moves by hand-made poses alone: `quiet` above
  /** A wing has no fist to turn over and guards nothing: it cuts. */
  school: { hips: 12, chest: 16, cover: 0, sink: 0.03, home: 8, screw: 0, fold: 6, lean: 0.6 },
  limb: {
    light: 'armL',
    light2: 'armR',
    heavy: 'legR',
    low: 'legR',
    sweep: 'legR',
    lift: 'body',
    shot: 'armR',
    rush: 'body',
    airLight: 'armR',
    airHeavy: 'legR',
    dive: 'legR',
    crown: 'body',
    lunge: 'legR',
    reply: 'armR',
    wing: 'armR',
    step: 'legR',
    scrape: 'legR',
    whirl: 'body',
    pierce: 'body',
    super: 'armR',
  },
  other: (x) => (x.f.y === 0 && x.m.id !== 'throw' ? quiet(x) : undefined),
  moves: {
    comet: lynx.moves.comet,
    sweep: lynx.moves.sweep,
    dive: lynx.moves.dive,
    finale: opening({
      soft: 9,
      landed: 'land',
      missed: 'stop',
      coil: ({ p, out }, go) => {
        under.copy(grounded(p.finaleW));
        blend(under, grounded(p.rise2), go ** 2, out);
        out.captured = true;
        out.plant[1] = go > 0.6 ? 1 : 0;
      },
      strike: ({ p, out }) => {
        out.copy(grounded(p.rise2));
        out.captured = true;
        out.look = 0;
      },
    }),
  },
  somersault: false,
  // The neck does the talking, one wing opens a little.
  speaks: {
    hold: [[7, 4, 4]],
    beat: [
      [7, 8, 12],
      [8, 10],
    ],
    head: [2, 4, 0],
    nod: 6,
  },
  win: ({ f, p, out }) => {
    blend(fromPose(p.idle), fromPose(p.win), ease(clamp(f.t / 40)), out);
    out.squint = f.t > 60 ? 1 : 0;
    bend(out, 3, -12 * ease(clamp((f.t - 50) / 40)));
    return { key: 'win', soft: 16 };
  }, // and he is asleep
};
