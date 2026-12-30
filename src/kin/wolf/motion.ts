import {
  RAD,
  ax,
  bend,
  blend,
  clamp,
  ease,
  fromPose,
  grounded,
  quake,
  spun,
  through,
  tmp,
  twist,
  under,
  type Shape,
} from '../../render/body';
import type { Cue, Manner, Play, Scene, Walk } from '../../render/manner';
import { alight, caught, crown, link, opening, rest, still, tremble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { swing } from '../god/motion';
import { lynx, pivot, sky } from '../lynx/motion';
import { poses } from './poses';
import { BITES, CATCH, HOWL, VAULT } from './rules';
import { REACH, run } from './run';

const flies = (out: Shape) => {
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
};
/** How he waits: low, never quite still. The shoulders roll as they do when he follows a trail, and the nose goes up now and then for news. */
function stance(f: Fighter, p: Poses, T: number, out: Shape) {
  // blood makes him quicker
  const hot = 1 + 0.9 * clamp(1.4 - f.hp / 420),
    a = T * 2.5 * hot,
    w = 0.5 + 0.5 * Math.sin(a),
    late = 0.5 + 0.5 * Math.sin(a - 0.9),
    c = T % 7.1,
    nose = c < 1.5 ? Math.sin((c / 1.5) * Math.PI) ** 0.8 : 0;
  tmp.copy(fromPose(p.standA));
  blend(tmp, fromPose(p.standB), w, out);
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  twist(out, 2, 7 * Math.sin(a - 0.5));
  bend(out, 1, 2.5 * Math.sin(a * 2));
  bend(out, 3, 12 * nose + 2 * Math.sin(a - 1.4), 3 * Math.sin(a * 0.5));
  if (nose) bend(out, 3, 2.2 * nose * Math.sin(T * 21));
  // the claws open and close by themselves
  bend(out, 6, 11 * Math.sin(a * 1.5));
  bend(out, 9, 11 * Math.sin(a * 1.5 + 1.7));
  bend(out, 4, 5 * Math.cos(a), 3 * Math.sin(a));
  bend(out, 7, 5 * Math.cos(a + 0.8), 3 * Math.sin(a + 0.8));
  out.root.set(-0.07 + 0.15 * w, -0.2 - 0.03 * Math.cos(a * 2), 0);
  out.base[0] = 0.56;
  out.base[1] = -0.5;
  out.heel[0] = 10 * Math.max(0, -Math.sin(a));
  out.heel[1] = 18 + 16 * w;
  out.captured = true;
  out.free = false;
  out.based = 1;
  out.look = 1 - 0.7 * nose;
  out.jaw = -7 * clamp(hot - 1.2);
  out.squint = 0;
  out.push = out.lift = 0;
  out.foot[0] = out.foot[1] = 0;
  out.plant[0] = out.plant[1] = 1;
}
/** Back: one flat hop, eyes on him. */
function retreat(x: Walk): Cue {
  const { f, p, out } = x,
    t = f.t;
  if (t >= 13) return caught(x);
  if (t < 3) {
    out.copy(grounded(p.settle));
    out.captured = true;
    return { key: 'backdash:0', soft: 2 };
  }
  out.copy(fromPose(p.skip));
  out.lift += 0.12 * Math.sin(clamp((t - 3) / 10) * Math.PI);
  flies(out);
  out.look = 0.8;
  return { key: 'backdash', soft: 2.6 };
}
/** Off the hind legs, teeth first; and down on four. */
function pounce(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    after = f.t - m.startup,
    late = after - m.active;
  if (after < -2) {
    stance();
    under.copy(out);
    blend(under, grounded(p.rushW), ease(clamp(f.t / (m.startup - 3))), out);
    out.captured = true;
    tremble(x);
    return { key: 'rush', soft: 3 };
  }
  if (late < 1) {
    out.copy(fromPose(p.rush));
    out.lift += 0.16 * Math.sin(clamp((after + 2) / (m.active + 3)) * Math.PI);
    flies(out);
    // the jaws close on it
    if (f.touched) out.jaw = -18;
    return { key: 'rush:fly', soft: 2 };
  }
  out.copy(grounded(p.land));
  rest(x, ease(clamp((late / m.recovery - 0.4) / 0.6)));
  return { key: 'rush:land', soft: 3 };
}
/** Straight up, turning, as one goes for something that thought itself safe on a branch. */
function up(x: Play): Cue {
  const { f, m, p, out } = x,
    after = f.t - m.startup;
  if (after < -1) {
    x.stance();
    under.copy(out);
    blend(under, grounded(p.riseW), ease(clamp(f.t / (m.startup - 2))), out);
    return { key: 'rise', soft: 2.6 };
  }
  if (f.y === 0 && after > m.active) return alight(x, p.land);
  blend(fromPose(p.rise2), fromPose(p.hang), ease(clamp((after - 13) / 10)), out);
  const u = clamp((after + 1) / 17);
  if (u < 1) {
    spun.setFromAxisAngle(ax.set(0, 1, 0), -360 * (1 - (1 - u) ** 1.7) * RAD);
    out.q[0].premultiply(spun);
  }
  flies(out);
  return { key: 'rise:up', soft: 1.8 };
}
/** Onto somebody, all four paws and what is between them. */
function drop(x: Play): Cue {
  const { f, m, p, time, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.land);
  blend(fromPose(p.diveW), fromPose(p.dive), ease(clamp((f.t - m.startup * 0.55) / 5)), out);
  quake(out, 1, 0.012 * Math.sin(time * 52));
  flies(out);
  return { key: 'dive', soft: 3 };
}
/** Breath in, down to the knees; then the whole body is one pipe from the tail to the teeth. */
function howls(out: Shape, p: Poses, t: number, long: number, time: number) {
  const inn = ease(clamp(t / (long * 0.42))),
    go = ease(clamp((t - long * 0.42) / (long * 0.38)));
  under.copy(out);
  blend(under, grounded(p.trickW), inn, out);
  if (go > 0) {
    under.copy(out);
    blend(under, grounded(p.trick), go * 1.03, out);
    bend(out, 3, 2.4 * go * Math.sin(time * 9), 0);
    quake(out, 2, 0.01 * go * Math.sin(time * 44));
  }
  out.look = 0;
  out.captured = true;
  out.free = false;
}
function howl(x: Play): Cue {
  const { f, m, p, time, out } = x;
  x.stance();
  howls(out, p, f.t, m.startup, time);
  rest(x, ease(clamp((f.t - m.startup - m.active) / m.recovery)));
  return { key: 'trick', soft: 4 };
}
/** He howls as long as they run, sinks onto four paws, and is the last to come. */
function hunt(x: Play): Cue {
  const { f, m, p, time, out } = x,
    after = f.t - m.startup,
    late = after - m.active;
  if (after < -13) {
    x.stance();
    howls(out, p, f.t, 17, time);
    return { key: 'super', soft: 4 };
  }
  if (after < 0) {
    under.copy(grounded(p.trick));
    blend(under, grounded(p.finaleW), ease(clamp((after + 13) / 8)), out);
    out.captured = true;
    out.look = 0;
    tremble(x);
    return { key: 'super:coil', soft: 3 };
  }
  if (late < 0) {
    out.copy(fromPose(p.cut));
    flies(out);
    return { key: 'super:cut', soft: 1.4 };
  }
  out.copy(grounded(p.stop));
  rest(x, ease(clamp((late / m.recovery - 0.5) / 0.5)));
  return { key: 'super:end', soft: 2.6 };
}
/** His part in the finale, tick by tick with ./rules.ts. */
function act(x: Scene): Cue {
  const { t, p, time, out } = x;
  if (t < 9) {
    out.copy(fromPose(p.skip));
    flies(out);
    return { key: 'act:back', soft: 2 };
  }
  if (t < BITES[0] - 10) {
    out.copy(grounded(p.settle));
    howls(out, p, t - 9 + 5, HOWL - 2, time);
    return { key: 'act:howl', soft: 4 };
  }
  if (t < VAULT - 6) {
    const c = still(x, p.stalk, 'stalk', 5);
    // his head goes with every one of them
    for (const b of BITES) twist(out, 3, 10 * Math.exp(-(((t - b) / 4) ** 2)));
    return c;
  }
  if (t < VAULT) return still(x, p.finaleW, 'coil', 3);
  if (t < VAULT + 13) return still(x, p.bound, 'up', 3);
  if (t < CATCH - 3) return still(x, p.diveW, 'over', 4);
  return still(x, p.fall, 'fall', 2.4);
}
/** The jaws hold, the neck does the rest. */
function grapple({ t, p, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.bite],
      [14, p.shakeA],
      [20, p.shakeB],
      [26, p.shakeA],
      [34, p.shakeB],
      [41, p.fling],
      [46, p.fling],
    ],
    false,
    out,
  );
}
/** The lunge begins on four legs and ends in somebody's shin. */
function snap(x: Play): Cue {
  const { f, m, p, out } = x,
    late = f.t - m.startup - m.active,
    go = clamp((f.t - m.startup + 4) / 4) ** 1.6;
  under.copy(grounded(p.lungeW));
  blend(under, grounded(p.lunge), go, out);
  out.captured = true;
  out.look = 0;
  if (f.touched && late < 0) out.jaw = -14;
  if (late > 0) {
    out.copy(grounded(p.land));
    rest(x, ease(clamp((late / m.recovery - 0.35) / 0.65)));
  }
  return { key: late > 0 ? 'lunge:1' : 'lunge', soft: 3 };
}

/** Long strings, low shoulders, four paws whenever nobody insists on two. */
export const wolf: Manner = {
  ...lynx,
  poses,
  stance,
  retreat,
  act,
  grapple,
  feet: [0.54, -0.5, 20],
  strikes: {
    light: { clip: 'jab', from: 8, to: 26, travel: 0.6 },
    light2: { clip: 'cross', from: 3, to: 30, travel: 0.8 },
    low: { clip: 'low', from: 6, to: 44, travel: 0.3 },
    airLight: { clip: 'cross', from: 2, to: 28, travel: 0 },
  },
  other: (x) => (['light', 'light2', 'low', 'airLight'].includes(x.f.move!) ? undefined : swing(x)),
  /** Low, from the hips, and the shoulder goes with it. */
  school: { hips: 18, chest: 18, sink: 0.07, home: 7 },
  limb: {
    ...lynx.limb,
    heavy: 'armR',
    rake: 'armR',
    sweep: 'armR',
    lift: 'armR',
    shot: 'armR',
    rush: 'body',
    airHeavy: 'armR',
    dive: 'body',
    crown: 'armR',
    lunge: 'body',
    hook: 'armR',
    fang: 'armR',
    trick: 'body',
  },
  moves: {
    crown: crown(false),
    knee: link(0.05),
    hook: pivot,
    trick: howl,
    lunge: snap,
    rush: pounce,
    rise: up,
    dive: drop,
    super: hunt,
    comet: sky,
    finale: opening({
      coil: (x, go) => {
        blend(fromPose(x.p.finaleW), fromPose(x.p.cut), go ** 2, x.out);
        tremble(x);
      },
      strike: ({ p, out }) => {
        out.copy(fromPose(p.cut));
      },
      landed: 'finale',
      missed: 'stop',
      roar: true,
    }),
  },
  release: { pose: (_u, p, out) => void out.copy(grounded(p.fling)), from: 0.3 },
  run,
  reach: REACH,
  somersault: false,
  heldTurned: false,
  mass: 1.02,
  settle: { after: 3, over: 14, dip: 0.09, until: 18 },
  low: { sink: 0.2, chest: 14 },
  crouch: { rate: 2.6, sway: 0.05, tail: 0 },
  guard: [0.54, -0.5, 18],
  // Few words, and none of them needs a hand.
  speaks: {
    after: 26,
    hold: [
      [2, 3],
      [4, 4, 4],
      [7, 4, 4],
    ],
    beat: [
      [6, 12],
      [9, 12],
    ],
    head: [6, 4, 0],
    nod: 3,
    feet: [0.3, -0.26],
  },
  // Head down, hackles up, and a growl that is felt in the floor before it is heard.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      low = ease(clamp((t - 3) / 12)) * (1 - ease(clamp((t - 44) / 12))),
      sing = ease(clamp((t - 48) / 12));
    blend(fromPose(p.idle), fromPose(p.stalk), low * 0.8, out);
    if (sing) {
      under.copy(out);
      blend(under, fromPose(p.trick), sing, out);
    }
    quake(out, 2, 0.014 * low * Math.sin(time * 48));
    out.jaw = -18 * low - 30 * sing;
    out.look = 1 - sing;
    return { key: 'taunt', soft: 8 };
  },
  // One howl for those who are not here. Then he listens.
  win: ({ f, p, time, out }) => {
    const sing = ease(clamp((f.t - 14) / 16)) * (1 - ease(clamp((f.t - 96) / 20))),
      hear = ease(clamp((f.t - 112) / 18));
    blend(fromPose(p.idle), fromPose(p.trick), sing, out);
    bend(out, 3, 2.5 * sing * Math.sin(time * 8));
    bend(out, 3, -4 * hear, 13 * hear);
    twist(out, 3, 16 * hear * Math.sin(time * 0.9));
    out.jaw = -30 * sing;
    out.look = 0.3 * (1 - sing) * (1 - hear);
    return { key: 'win', soft: 12 };
  },
};
