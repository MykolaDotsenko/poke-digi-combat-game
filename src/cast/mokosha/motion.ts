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
import type { Cue, Manner, Play, Scene } from '../../render/manner';
import { strider } from '../../render/strider';
import { alight, opening, rest, still, tremble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { god, swing } from '../../kin/god/motion';
import { poses } from './poses';
import { HUNG, KNOT, LOOPS, PULLED, SPIN, WOMAN } from './rules';

/** How she waits: she spins. One hand draws the thread up, the other lets it down, and the weight goes with them from foot to foot, very slowly. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const a = T * 1.7,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    // the arms are a quarter of a breath behind the hips, and so the hands draw circles
    late = 0.5 + 0.5 * Math.sin(a - 1),
    later = 0.5 + 0.5 * Math.sin(a - 1.5),
    c = T % 9.4,
    look = c < 1.3 ? Math.sin((c / 1.3) * Math.PI) ** 0.8 : 0;
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  tmp.copy(A);
  blend(tmp, B, w, out);
  for (const i of [4, 5, 6]) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  for (const i of [7, 8, 9]) out.q[i].copy(A.q[i]).slerp(B.q[i], later);
  bend(out, 3, 2 * Math.sin(a - 1.2) - 9 * look, 3 * Math.cos(a * 0.5) + 10 * look);
  bend(out, 6, 5 * Math.sin(a * 3.1), 6 * Math.cos(a * 3.1));
  bend(out, 9, 6 * Math.sin(a - 0.7), 5 * Math.cos(a - 0.7));
  twist(out, 2, 4 * Math.sin(a - 0.4));
  out.root.set(-0.01 + 0.055 * s, -0.03 - 0.02 * Math.cos(a) ** 2, 0);
  out.base[0] = 0.27;
  out.base[1] = -0.27;
  out.heel[0] = 10 * Math.max(0, -s);
  out.heel[1] = 12 + 12 * Math.max(0, s);
  out.tail = 0;
  out.captured = true;
  out.free = false;
  out.based = 1;
  out.look = 1;
  out.jaw = 0;
  out.squint = 0;
  out.push = out.lift = 0;
  out.foot[0] = out.foot[1] = 0;
  out.plant[0] = out.plant[1] = 1;
}
const turned = (out: Shape, yaw: number) => {
  spun.setFromAxisAngle(ax.set(0, 1, 0), yaw * RAD);
  out.q[0].premultiply(spun);
};
/** The thread goes out with one arm and comes back with the whole back. */
function haul(x: Play): Cue {
  const { f, m, p, stance, time, out } = x,
    after = f.t - m.startup,
    wind = m.startup - 6;
  if (f.t < wind) {
    stance();
    under.copy(out);
    blend(under, grounded(p.heavyW), ease(clamp(f.t / wind)), out);
  } else if (after < 1) {
    under.copy(grounded(p.heavyW));
    blend(under, grounded(p.trickW), clamp((f.t - wind) / 5) ** 1.6, out);
  } else {
    under.copy(grounded(p.trickW));
    blend(under, grounded(p.trick), ease(clamp((after - 1) / 6)) * 1.05, out);
    // he is heavy, and he does not want to
    if (f.touched && after < 14) quake(out, 1, 0.014 * Math.sin(time * 48));
  }
  rest(x, ease(clamp((after / (m.active + m.recovery) - 0.5) / 0.5)));
  return { key: 'trick', soft: 4 };
}
/** Round and round on one toe. The turns begin slowly, end slowly, and all fall between. */
function spin(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    after = f.t - m.startup,
    long = m.active,
    TURNS = 3;
  if (after < -2) {
    stance();
    under.copy(out);
    blend(under, grounded(p.rushW), ease(clamp(f.t / (m.startup - 3))), out);
    return { key: 'rush', soft: 4 };
  }
  const u = clamp((after + 2) / (long + 8)),
    home = ease(clamp((after - long - 7) / (m.recovery - 8)));
  under.copy(grounded(p.rushW));
  blend(under, grounded(p.rush), ease(clamp((after + 2) / 4)), out);
  if (after > long) {
    under.copy(out);
    blend(under, grounded(p.skid), ease(clamp((after - long) / 6)), out);
  }
  rest(x, home);
  if (u < 1) {
    turned(out, -360 * TURNS * (1 - (1 - u) ** 1.5));
    out.plant[0] = out.plant[1] = 0;
  }
  return { key: 'rush:turn', soft: 1.6 };
}
/** Up her own thread; it turns, and so does she. */
function up(x: Play): Cue {
  const { f, m, p, out } = x,
    after = f.t - m.startup,
    c = god.moves.rise(x);
  if (after >= -2 && !(f.y === 0 && after > m.active)) {
    const u = clamp((after + 2) / 22);
    if (u < 1) turned(out, -720 * (1 - (1 - u) ** 1.7));
    if (after > 13) blendIn(out, p.hang, ease(clamp((after - 13) / 10)));
  }
  return c;
}
const blendIn = (out: Shape, to: Poses[string], u: number) => {
  under.copy(out);
  const free = out.free;
  blend(under, fromPose(to), u * 0.5, out);
  out.free = free;
};
/** Down the thread, boots first. */
function drop(x: Play): Cue {
  const { f, m, p, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.settle);
  blend(fromPose(p.diveW), fromPose(p.dive), ease(clamp((f.t - m.startup * 0.6) / 6)), out);
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'dive', soft: 3 };
}
/** Wound up like a spindle, point down. */
function comet({ f, m, p, out }: Play): Cue {
  const go = clamp((f.t - m.startup + 3) / 6),
    n = f.t - m.startup + 3;
  blend(fromPose(p.cometW), fromPose(p.comet), ease(go), out);
  if (n > 0) turned(out, -(n * 9 + n * n * 0.55));
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'comet', soft: 2 };
}
/** Opens her arms, claps; the rest is done by others. And then she is there again, as if she had never left. */
function flock(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    n = f.t - m.startup,
    late = n - m.active;
  if (late < 0) {
    stance();
    under.copy(out);
    blend(under, grounded(p.superW), ease(clamp(f.t / (m.startup * 0.6))), out);
    if (n > -5) {
      under.copy(out);
      blend(under, grounded(p.clap), clamp((n + 5) / 3) ** 2, out);
    }
    out.captured = true;
    return { key: 'super', soft: 3 };
  }
  out.copy(grounded(p.roar));
  out.root.y -= 0.05 * Math.exp(-late / 5);
  rest(x, ease(clamp((late / m.recovery - 0.55) / 0.45)));
  return { key: 'super:home', soft: 2 };
}
/** Her part in the finale, tick by tick with ./rules.ts. Between TURN and WOMAN there is a ewe. */
function act(x: Scene): Cue {
  const { t, p, time, out } = x,
    [a, b] = LOOPS;
  if (t < a - 5) return still(x, p.heavyW, 'swing', 4);
  if (t < a + 4) return still(x, p.heavy, 'loop', 1.8);
  if (t < b - 5) return still(x, p.hookW, 'back', 3);
  if (t < SPIN - 2) return still(x, p.hook, 'loop2', 1.8);
  if (t < SPIN + 7) {
    const c = still(x, p.trick, 'pull', 1.8);
    quake(out, 1, 0.012 * Math.sin(time * 46));
    return c;
  }
  if (t < WOMAN) return still(x, t < SPIN + 11 ? p.superW : p.clap, t < SPIN + 11 ? 'open' : 'clap', 2);
  if (t < KNOT - 2) return still(x, p.roar, 'raise', 5);
  if (t < HUNG + 2) return still(x, p.tie, 'tie', 2.4);
  if (t < PULLED - 5) return still(x, p.gOver, 'hold', 4);
  return still(x, p.verdict, 'verdict', 1.5);
}
function grapple({ t, p, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.grab],
      [15, p.gOut],
      [18, p.gOut],
      [26, p.gIn],
      [33, p.gOver],
      [36, p.gOver],
      [44, p.gDown],
      [50, p.gDown],
    ],
    false,
    out,
  );
}

export default {
  poses,
  stance,
  act,
  grapple,
  // small quick steps under a long skirt; the back stays as straight as at the loom
  run: strider({
    lean: 7,
    sink: 0.02,
    carry: (out, b) => {
      bend(out, 4, 14, 10 + 4 * b);
      bend(out, 7, 14, -10 + 4 * b);
    },
  }),
  reach: 2.2,
  hail: ({ f, p, time, out }) => {
    const u = ease(clamp(f.t / 10)) * (1 - ease(clamp((f.t - 24) / 7))),
      go = f.t > 10 && f.t < 27 ? 1 : 0;
    blend(fromPose(p.idle), fromPose(p.guard), u, out);
    bend(out, 4, 34 * u, 24 * u);
    bend(out, 7, 10 * u, -20 * u);
    bend(out, 3, 12 * u, 6 * u * Math.sin(time * 5));
    out.jaw = -13 * go * u;
    out.look = 0;
    return { key: 'hail', soft: 6 };
  },
  feet: [0.27, -0.27, 14],
  limb: {
    ...god.limb,
    light: 'armL',
    shot: 'armL',
    trick: 'armR',
    elbow: 'armL',
    stamp: 'legR',
    dive: 'legR',
  },
  other: swing,
  moves: {
    ...god.moves,
    trick: haul,
    rush: spin,
    rise: up,
    dive: drop,
    comet,
    super: flock,
    finale: opening({
      coil: (x, go) => {
        const { p, out } = x;
        under.copy(grounded(p.heavyW));
        tmp.copy(grounded(p.lunge));
        blend(under, tmp, go ** 2, out);
        out.captured = true;
        tremble(x);
      },
      strike: ({ p, out }) => {
        out.copy(grounded(p.lunge));
        out.captured = true;
        out.look = 0;
      },
      landed: 'roar',
      missed: 'skid',
      roar: true,
    }),
  },
  mass: 1.1,
  settle: { after: 4, over: 15, dip: 0.07, until: 20 },
  crouch: { rate: 1.7, sway: 0.05, tail: 0 },
  guard: [0.3, -0.3, 12],
  release: { pose: (_u, p, out) => void out.copy(grounded(p.gDown)), from: 0.3 },
  // She does not stop working for a talk, only the thread goes slower.
  speaks: {
    hold: [
      [4, -8],
      [7, -12],
    ],
    beat: [
      [7, 7],
      [8, 10],
      [9, -18],
    ],
    head: [4, 5, 5],
    nod: 3,
  },
  // Draws the thread out, looks along it, and does not like what she sees at the end. Nods all the same.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      long = ease(clamp((t - 4) / 12)) * (1 - ease(clamp((t - 50) / 10))),
      nod = ease(clamp((t - 56) / 6)) * (1 - ease(clamp((t - 74) / 8)));
    blend(fromPose(p.idle), fromPose(p.guard), long, out);
    bend(out, 4, 30 * long, 18 * long);
    bend(out, 7, -12 * long);
    bend(out, 3, -10 * long, 14 * long * Math.sin(time * 1.6));
    if (nod) bend(out, 3, -14 * nod);
    out.look = 1 - 0.6 * long;
    return { key: 'taunt', soft: 9 };
  },
  // No jumping. The thread is wound up, and she bows to the house.
  win: ({ f, p, time, out }) => {
    const wound = ease(clamp((f.t - 8) / 18)),
      low = ease(clamp((f.t - 74) / 16)) * (1 - ease(clamp((f.t - 118) / 18)));
    blend(fromPose(p.idle), fromPose(p.tie), wound, out);
    const w = wound * (1 - low);
    bend(out, 5, 14 * w * Math.sin(time * 7), 12 * w * Math.cos(time * 7));
    bend(out, 8, 14 * w * Math.sin(time * 7 + 3.1), 12 * w * Math.cos(time * 7 + 3.1));
    if (low) {
      under.copy(out);
      blend(under, fromPose(p.bow), low, out);
    }
    out.look = 0.3 * (1 - low);
    return { key: 'win', soft: 14 };
  },
} satisfies Partial<Manner>;
