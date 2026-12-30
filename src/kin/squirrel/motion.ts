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
  roll,
  spun,
  through,
  tmp,
  twist,
  under,
  type Shape,
} from '../../render/body';
import type { Cue, Manner, Play, Scene, Walk } from '../../render/manner';
import { alight, clip, crown, link, opening, rest, still, tremble, tumble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { swing } from '../god/motion';
import { lynx, pivot, sky } from '../lynx/motion';
import { REACH, run } from './run';
import { poses } from './poses';
import { CALL, CATCH, CLIMB, KICK, PASSES, side } from './rules';

const flies = (out: Shape) => {
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
};
/** Turns the body about its own length, whichever way that points. */
const bore = (out: Shape, deg: number) => out.q[0].multiply(spun.setFromAxisAngle(ax.set(0, 1, 0), deg * RAD));
/** A number that jumps from one value to the next and rests there, as the heads of all small animals do. */
const peck = (T: number, every: number, far: number, seed: number) => {
  const n = Math.floor(T / every),
    v = (k: number) => far * Math.sin(k * 12.9898 + seed),
    u = clamp((T - n * every) / 0.09);
  return v(n - 1) + (v(n) - v(n - 1)) * ease(u);
};
/** How she waits: never two moments alike. Two quick springs, a stop; the head from side to side at one stroke; the paws keep washing each other. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const c = T % 1.9,
    spring = c < 0.84 ? Math.abs(Math.sin((c * Math.PI) / 0.42)) ** 0.7 : 0,
    w = 0.42 + 0.3 * Math.sin(T * 2.7) + 0.14 * Math.sin(T * 5.1 + 1),
    rub = Math.sin(T * 13) * (c > 0.9 ? 1 : 0.25);
  tmp.copy(fromPose(p.standA));
  blend(tmp, fromPose(p.standB), w, out);
  twist(out, 3, peck(T, 0.63, 13, 0));
  bend(out, 3, peck(T, 0.63, 6, 2), peck(T, 0.63, 7, 4));
  twist(out, 2, peck(T - 0.05, 0.63, 4, 0));
  bend(out, 5, 7 * rub);
  bend(out, 8, -7 * rub);
  bend(out, 6, 10 * rub);
  bend(out, 9, -10 * rub);
  out.root.set(-0.05 + 0.1 * w, -0.2 + 0.075 * spring, 0);
  out.base[0] = 0.46;
  out.base[1] = -0.42;
  out.heel[0] = 5 + 15 * spring;
  out.heel[1] = 20 + 15 * spring;
  out.captured = true;
  out.free = false;
  out.based = 1;
  out.look = 0.85;
  out.jaw = 0;
  out.squint = 0;
  out.push = out.lift = 0;
  out.foot[0] = out.foot[1] = 0;
  out.plant[0] = out.plant[1] = 1;
}
/** Back: a whole somersault, and she sits there as if she had never been anywhere else. */
const retreat = (x: Walk): Cue =>
  tumble(x, 14, [
    [0, 'sit'],
    [2, 'sit'],
    [6, 'roll'],
    [9, 'roll'],
    [12, 'whip'],
    [15, 'sit'],
  ]);
/** The arrow: she lets go of the floor and bores through the air, sabres first. */
function arrow(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    after = f.t - m.startup,
    late = after - m.active;
  if (after < -2) {
    stance();
    under.copy(out);
    blend(under, grounded(p.rushW), ease(clamp(f.t / (m.startup - 3))), out);
    out.captured = true;
    tremble(x);
    return { key: 'rush', soft: 2.6 };
  }
  if (late < 1) {
    out.copy(fromPose(p.rush));
    bore(out, 720 * clamp((after + 2) / (m.active + 3)));
    out.lift += 0.14 * Math.sin(clamp((after + 2) / (m.active + 3)) * Math.PI);
    flies(out);
    return { key: 'rush:fly', soft: 1.6 };
  }
  out.copy(grounded(p.land));
  rest(x, ease(clamp((late / m.recovery - 0.35) / 0.65)));
  return { key: 'rush:land', soft: 3 };
}
/** Up a trunk that is not there: round it twice, and out on top. */
function up(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    after = f.t - m.startup;
  if (after < -1) {
    stance();
    under.copy(out);
    blend(under, grounded(p.riseW), ease(clamp(f.t / (m.startup - 2))), out);
    return { key: 'rise', soft: 2.4 };
  }
  if (f.y === 0 && after > m.active) return alight(x, p.land);
  blend(fromPose(p.rise2), fromPose(p.hang), ease(clamp((after - 15) / 9)), out);
  const u = clamp((after + 1) / 19);
  if (u < 1) bore(out, -720 * (1 - (1 - u) ** 1.6));
  flies(out);
  return { key: 'rise:up', soft: 1.6 };
}
/** Tail open like a sail; then she shuts it. */
function drop(x: Play): Cue {
  const { f, m, p, time, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.land);
  blend(fromPose(p.diveW), fromPose(p.dive), ease(clamp((f.t - m.startup * 0.6) / 4)), out);
  quake(out, 1, 0.01 * Math.sin(time * 60));
  flies(out);
  return { key: 'dive', soft: 2.6 };
}
/** Once round on her toes. The body is through first, the tail comes after it, and it is the tail that counts. */
function lash(x: Play): Cue {
  const { f, m, p, out } = x,
    wind = m.startup * 0.45,
    after = f.t - m.startup,
    turn = (t: number) =>
      t < wind
        ? 44 * ease(clamp(t / wind))
        : t < m.startup + 2
          ? 44 - 262 * clamp((t - wind) / (m.startup + 2 - wind)) ** 1.35
          : -218 - 142 * (1 - (1 - clamp((t - m.startup - 2) / 10)) ** 2),
    yaw = turn(f.t),
    home = ease(clamp((after - m.active - 3) / (m.recovery - 4)));
  under.copy(grounded(p.trickW));
  blend(under, grounded(p.trick), clamp((f.t - wind) / (m.startup - wind)), out);
  rest(x, home);
  out.q[0].premultiply(spun.setFromAxisAngle(ax.set(0, 1, 0), yaw * RAD));
  out.root.x = out.root.z = 0;
  out.plant[0] = out.plant[1] = home > 0.5 ? 1 : 0;
  out.look = home;
  out.tail = Math.min(40, Math.abs(yaw - turn(f.t - 1))) * 0.75;
  out.jaw = -16 * (1 - home);
  return { key: 'trick', soft: 2.4 };
}
/** Along trunks nobody else can see. At either end she is already facing the other way. */
function race(x: Play): Cue {
  const { f, m, p, out } = x,
    after = f.t - m.startup,
    late = after - m.active;
  if (after < 0) {
    x.stance();
    under.copy(out);
    blend(under, grounded(p.finaleW), ease(clamp(f.t / (m.startup - 2))), out);
    out.captured = true;
    out.look = 0;
    tremble(x);
    return { key: 'super', soft: 3 };
  }
  if (late < 0) {
    const four = run(after * 0.11, out);
    if (f.touched && f.t - f.lastHit < 5) {
      out.copy(fromPose(p.cut));
      flies(out);
      return { key: `super:cut${f.nth % 2}`, soft: 1.4 };
    }
    return { ...four, soft: 1.4 };
  }
  out.copy(grounded(p.stop));
  rest(x, ease(clamp((late / m.recovery - 0.5) / 0.5)));
  return { key: 'super:end', soft: 2.6 };
}
/** Her part in the finale, tick by tick with ./rules.ts. */
function act(x: Scene): Cue {
  const { t, p, time, out } = x;
  if (t < 9) {
    out.copy(fromPose(p.skip));
    flies(out);
    return { key: 'act:back', soft: 2 };
  }
  if (t < 28) {
    // both sides first; then into the ear of the wood
    const c = still(x, p.whisper, 'whisper', 4);
    if (t < CALL) twist(out, 3, 40 * Math.sin((t - 9) * 1.2));
    else bend(out, 3, 2 * Math.sin(time * 26));
    return c;
  }
  if (t < 34) return still(x, p.finaleW, 'coil', 2.4);
  if (t < 69) {
    const near = Math.min(...PASSES.map((b) => Math.abs(t - b)));
    if (near < 3) {
      out.copy(fromPose(p.cut));
      flies(out);
      return { key: `act:cut${PASSES.findIndex((b) => Math.abs(t - b) < 3)}`, soft: 1.6 };
    }
    // Slower at the turn, where she goes behind the trunk.
    out.copy(fromPose(Math.floor(t / 3) % 2 ? p.climbA : p.climbB));
    bend(out, 0, -34 * (1 - Math.abs(side(t))));
    flies(out);
    return { key: `act:climb${Math.floor(t / 3) % 2}`, soft: 2 };
  }
  if (t < KICK - 1) return still(x, p.settle, 'coil2', 1.8);
  if (t < CLIMB) return clip(x, 'backflip', 8 + (t - KICK) * 1.6, 'kick', 2.4, -26);
  if (t < CATCH - 3) {
    const k = Math.floor((t - CLIMB) / 3) % 2;
    out.copy(fromPose(k ? p.climbA : p.climbB));
    flies(out);
    return { key: `act:up${k}`, soft: 1.8 };
  }
  return still(x, p.fall, 'fall', 2.4);
}
/** Up his front in three steps, a look round from the top, and over the back with him. */
function grapple({ t, p, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [5, p.climbA],
      [10, p.climbB],
      [16, p.perch],
      [25, p.perch],
      [31, p.over],
      [38, p.fling],
      [48, p.fling],
    ],
    false,
    out,
  );
  if (t > 15 && t < 26) twist(out, 3, 46 * Math.sin((t - 15) * 0.9));
}

/** The lightest of them all: nothing she does lasts longer than a glance. */
export const squirrel: Manner = {
  ...lynx,
  poses,
  stance,
  retreat,
  act,
  grapple,
  feet: [0.46, -0.42, 20],
  strikes: {
    light: { clip: 'jab', from: 8, to: 26, travel: 0.6 },
    light2: { clip: 'cross', from: 3, to: 30, travel: 0.8 },
    low: { clip: 'low', from: 6, to: 44, travel: 0.3 },
    lift: { clip: 'backflip', from: 0, to: 46, jaw: -18, travel: 0.12 },
    airLight: { clip: 'cross', from: 2, to: 28, travel: 0 },
  },
  other: (x) => (['light', 'light2', 'low', 'lift', 'airLight'].includes(x.f.move!) ? undefined : swing(x)),
  /** Many small blows, and the paws are never away from the chin for long. */
  school: { hips: 13, chest: 20, cover: 0.9, sink: 0.03, home: 5, fold: 4, lean: 1.15 },
  limb: {
    ...lynx.limb,
    heavy: 'armR',
    rake: 'armR',
    lift: 'body',
    shot: 'armR',
    rush: 'body',
    airHeavy: 'legR',
    dive: 'body',
    crown: 'armR',
    lunge: 'legR',
    hook: 'legR',
    fang: 'body',
    trick: 'body',
  },
  moves: {
    ...lynx.moves,
    crown: crown(false),
    knee: link(0.045),
    fang: link(0.05),
    hook: pivot,
    trick: lash,
    rush: arrow,
    rise: up,
    dive: drop,
    super: race,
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
    }),
  },
  release: { pose: (_u, p, out) => void out.copy(grounded(p.fling)), from: 0.3 },
  run,
  reach: REACH,
  // Two claws between the teeth, the whole breath behind them.
  banner: true,
  hail: ({ f, p, time, out }) => {
    const u = ease(clamp(f.t / 9)) * (1 - ease(clamp((f.t - 24) / 7))),
      blow = f.t > 11 && f.t < 25 ? 1 : 0;
    blend(fromPose(p.idle), fromPose(p.whisper), u, out);
    twist(out, 3, -14 * u);
    bend(out, 3, (f.t < 12 ? 9 : -13) * u + blow * Math.sin(time * 60));
    out.root.y += 0.05 * blow;
    out.jaw = -7 * u;
    out.tail = 26 * blow;
    out.look = 0;
    return { key: 'hail', soft: 3 };
  },
  sail: (p, time, out) => {
    out.copy(fromPose(p.dive));
    bend(out, 0, 34 + 4 * Math.sin(time * 3.1));
    twist(out, 0, 5 * Math.sin(time * 2.3));
    flies(out);
    out.jaw = -4;
    out.tail = 6 * Math.sin(time * 5);
    return { key: 'sail', soft: 4 };
  },
  somersault: true,
  heldTurned: false,
  mass: 1.12,
  settle: { after: 2, over: 11, dip: 0.08, until: 14 },
  low: { sink: 0.18, chest: 12 },
  crouch: { rate: 4.4, sway: 0.05, tail: 0 },
  guard: [0.46, -0.42, 20],
  // Quick little hands before the chest, as if every word were a nut.
  speaks: {
    hold: [
      [4, 10],
      [5, 56],
      [7, 12],
      [8, 60],
    ],
    beat: [
      [4, 8, 4],
      [5, 20],
      [7, 10, 4],
      [8, 26],
      [9, -24],
    ],
    head: [0, 6, 8],
    nod: 9,
  },
  // Looks left, looks right, and tells you something you did not want to hear.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      hush = ease(clamp((t - 20) / 10)) * (1 - ease(clamp((t - 58) / 10)));
    blend(fromPose(p.idle), fromPose(p.whisper), hush, out);
    twist(out, 3, (t < 11 ? 42 : t < 22 ? -42 : 0) * (1 - hush));
    bend(out, 3, 2.4 * hush * Math.sin(time * 24));
    out.jaw = -9 * hush * Math.abs(Math.sin(time * 15));
    out.look = hush;
    return { key: 'taunt', soft: 3.4 };
  },
  // Three somersaults on the spot; then she remembers that she is a serious person.
  win: ({ f, p, time, out }) => {
    const c = f.t % 190;
    if (c < 72 && f.t < 190) {
      const u = (c % 24) / 24;
      out.copy(fromPose(u > 0.15 && u < 0.8 ? p.tuck : p.settle));
      if (u > 0.12 && u < 0.86) {
        roll(-360 * ease((u - 0.12) / 0.74), out);
        out.lift += 0.95 * Math.sin(((u - 0.12) / 0.74) * Math.PI);
        out.free = true;
        out.loose = true;
        out.captured = false;
      }
      out.look = 0;
      return { key: 'win:over', soft: 1.8 };
    }
    out.copy(fromPose(p.finale));
    twist(out, 3, peck(time, 0.7, 24, 1));
    bend(out, 5, 5 * Math.sin(time * 11));
    out.look = 0.2;
    return { key: 'win', soft: 7 };
  },
};
