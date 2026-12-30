import {
  CLIPS,
  RAD,
  ax,
  bend,
  blend,
  clamp,
  ease,
  fromPose,
  grounded,
  layer,
  quake,
  sample,
  spun,
  through,
  tmp,
  twist,
  under,
  type Shape,
} from '../../render/body';
import type { Cue, Manner, Play, Scene } from '../../render/manner';
import { strider } from '../../render/strider';
import { alight, crown, link, opening, rest, still, tremble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { drake } from '../drake/motion';
import { poses } from './poses';
import { AXES, FALL, TURN } from './rules';

const hangs = (out: Shape) => {
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
};
/** Most of his blows: far back, a breath there, and through. The body goes on a little after the stone has stopped. */
export function swing(x: Play): Cue {
  const { f, m, p, stance, time, out } = x,
    id = f.move,
    after = f.t - m.startup,
    late = m.heavy ? 5 : 3,
    snap = clamp((after + late) / late) ** 2.2,
    W = p[id + 'W'] ?? p.windup;
  if (after < -late && m.startup > 8) {
    stance();
    under.copy(out);
    blend(under, grounded(W), ease(clamp(f.t / (m.startup - late))) * 1.04, out);
    if (m.heavy && after > -late - 4) quake(out, 1, 0.012 * Math.sin(time * 60));
  } else {
    under.copy(grounded(W));
    blend(under, grounded(p[id] ?? p.heavy), snap + (after > 0 ? 0.13 * Math.sin(clamp(after / 8) * Math.PI) : 0), out);
  }
  if (after >= 0 && m.heavy) out.root.y -= 0.05 * Math.exp(-after / 5) * Math.cos(after * 0.5);
  if (f.y > 0) {
    hangs(out);
    out.look = 0.4;
    return { key: id, soft: 3 };
  }
  rest(x, ease(clamp((after / (m.active + m.recovery) - 0.42) / 0.58)));
  return { key: id, soft: Math.min(5.5, m.startup * 0.6) };
}
/** One whole turn on the heel with the axe at the end of the arm. */
function whirl(x: Play): Cue {
  const { f, m, p, out } = x,
    coil = m.startup * 0.45,
    hit = m.startup + 1,
    at = (t: number) =>
      t < coil
        ? 34 * ease(clamp(t / coil))
        : t < hit
          ? 34 - 254 * clamp((t - coil) / (hit - coil)) ** 1.6
          : -220 - 140 * (1 - (1 - clamp((t - hit) / 12)) ** 2),
    yaw = at(f.t);
  under.copy(grounded(p.whirlW));
  blend(under, grounded(p.whirl), clamp((f.t - coil) / 5), out);
  const home = ease(clamp((f.t - hit - 9) / (m.active + m.recovery - 10)));
  rest(x, home);
  spun.setFromAxisAngle(ax.set(0, 1, 0), yaw * RAD);
  out.q[0].premultiply(spun);
  if (yaw < -20 && yaw > -330) out.plant[0] = out.plant[1] = 0;
  out.jaw = -30 * (1 - home);
  return { key: 'whirl', soft: 4 };
}
/** Off the floor behind the axe. */
function up(x: Play): Cue {
  const { f, m, p, out } = x,
    after = f.t - m.startup;
  if (after < -2) {
    x.stance();
    under.copy(out);
    blend(under, grounded(p.riseW), ease(clamp(f.t / (m.startup - 3))), out);
    return { key: 'rise', soft: 3 };
  }
  if (f.y === 0 && after > m.active) return alight(x, p.settle);
  const fall = clamp((after - 13) / 10);
  blend(fromPose(p.rise2), fromPose(p.hang), ease(fall), out);
  hangs(out);
  return { key: 'rise:up', soft: 1.8 };
}
/** Both hands on the haft, and the whole weight under it. */
function fall(x: Play): Cue {
  const { f, m, p, time, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.pound);
  blend(fromPose(p.diveW), fromPose(p.dive), ease(clamp((f.t - m.startup * 0.6) / 6)), out);
  quake(out, 1, 0.016 * Math.sin(time * 50));
  hangs(out);
  return { key: 'dive', soft: 3 };
}
/** The arm goes up at once and stays there until the last cloud has gone. */
function call(x: Play): Cue {
  const { f, m, p, stance, time, out } = x,
    go = ease(clamp((f.t - 3) / (m.startup - 6)));
  stance();
  under.copy(out);
  blend(under, grounded(p.trick), go * 1.03, out);
  if (go > 0.9) quake(out, 1, 0.014 * Math.sin(time * 46));
  rest(x, ease(clamp(((f.t - m.startup) / (m.active + m.recovery) - 0.4) / 0.6)));
  return { key: 'trick', soft: 5 };
}
/** Out of the run and under the axe. */
function lunge(x: Play): Cue {
  const { f, m, p, out } = x,
    late = f.t - m.startup - m.active,
    go = clamp((f.t - m.startup + 5) / 5) ** 2;
  sample('run', (f.t * 2.1 + 10) % (CLIPS.run.n - 1), out);
  out.root.x = out.root.z = 0;
  under.copy(out);
  const back = fromPose(p.heavyW);
  for (let i = 1; i < 10; i++) under.q[i].slerp(back.q[i], ease(clamp(f.t / 6)));
  tmp.copy(grounded(p.lunge));
  blend(under, tmp, go, out);
  if (late > 0 && !f.touched) {
    under.copy(out);
    blend(under, grounded(p.skid), ease(clamp(late / 7)) * 0.7, out);
  }
  rest(x, ease(clamp((late / m.recovery - 0.42) / 0.58)));
  return { key: 'lunge', soft: 4 };
}
/** Gathers himself; what goes up is somebody else, see render/avatar.ts. */
function away({ f, m, p, stance, out }: Play): Cue {
  if (f.t < m.startup) {
    stance();
    under.copy(out);
    blend(under, grounded(p.superW), ease(clamp(f.t / (m.startup - 2))), out);
    out.captured = true;
    return { key: 'super', soft: 4 };
  }
  out.copy(fromPose(p.dive));
  hangs(out);
  return { key: 'super:fly', soft: 2 };
}
/** He is a man again, on one knee, and the stone is in the ground. */
function landed(x: Play): Cue {
  const { f, m, p, out } = x;
  out.copy(grounded(p.pound));
  out.root.y -= 0.1 * Math.exp(-f.t / 4) * Math.cos(f.t * 0.6);
  rest(x, ease(clamp((f.t / (m.startup + m.active + m.recovery) - 0.5) / 0.5)));
  return { key: f.move, soft: 1.4 };
}
function comet({ f, m, p, time, out }: Play): Cue {
  const go = clamp((f.t - m.startup + 3) / 6);
  blend(fromPose(p.cometW), fromPose(p.comet), go ** 2, out);
  if (go < 1) quake(out, 1, 0.02 * Math.sin(time * 66));
  hangs(out);
  return { key: 'comet', soft: 4 };
}
/** His part in the finale, tick by tick with ./rules.ts. */
function act(x: Scene): Cue {
  const { t, p, out } = x,
    [a, b] = AXES;
  if (t < a - 3) return still(x, p.heavyW, 'raise', 5);
  if (t < a + 6) return still(x, p.cutA, 'cutA', 1.6);
  if (t < b - 2) return still(x, p.sweepW, 'low', 4);
  if (t < b + 7) return still(x, p.cutB, 'cutB', 1.6);
  if (t < TURN) return still(x, p.superW, 'gather', 4);
  // Meanwhile the eagle is on the screen instead of him.
  blend(fromPose(p.cometW), fromPose(p.comet), clamp((t - FALL - 2) / 6) ** 2, out);
  hangs(out);
  return { key: t < FALL ? 'act:fly' : 'act:fall', soft: 2 };
}
function grapple({ t, p, time, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.gScoop],
      [17, p.gPress],
      [24, p.gPress],
      [30, p.hurl],
      [38, p.trick],
      [45, p.trick],
    ],
    false,
    out,
  );
  if (t > 14 && t < 25) quake(out, 1, 0.024 * Math.sin(time * 52));
}
/** How he waits: heel to toe like somebody who has stood in one place for centuries and enjoys not doing it. The axe rolls in his hand. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const a = T * 1.95,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    late = 0.5 + 0.5 * Math.sin(a - 0.85),
    c = T % 8.2,
    spin = c < 1 ? Math.sin((c / 1) * Math.PI) ** 0.7 : 0;
  tmp.copy(fromPose(p.standA));
  blend(tmp, fromPose(p.standB), w, out);
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  bend(out, 3, 1.5 * Math.sin(a - 1.2), 3 * Math.cos(a));
  // near arm: the haft turns over the knuckles; far hand keeps the distance
  bend(out, 6, 9 * Math.sin(a - 1.6) - 26 * spin);
  bend(out, 5, 14 * spin);
  bend(out, 9, 10 * Math.sin(a - 1.3), 6 * Math.cos(a - 0.6));
  twist(out, 2, 2.5 * Math.sin(a * 0.5));
  out.root.set(-0.03 + 0.08 * s, -0.05 - 0.025 * Math.abs(s) ** 1.5, 0);
  out.base[0] = 0.36;
  out.base[1] = -0.36;
  out.heel[0] = 16 * Math.max(0, -s - 0.2);
  out.heel[1] = 14 + 10 * Math.max(0, s);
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

/** A man with an axe and all the time in the world. What is not said here he shares with the heavy ones. */
export const god: Manner = {
  ...drake,
  // on two feet, like a man who has remembered in the middle of the road that he can
  run: strider({ lean: 15 }),
  hail: undefined,
  reach: 2.5,
  poses,
  stance,
  act,
  grapple,
  feet: [0.38, -0.38, 14],
  strikes: {
    light: { clip: 'jabK', from: 10, to: 30, travel: 0.6 },
    light2: { clip: 'crossK', from: 3, to: 34, travel: 0.7 },
  },
  other: (x) => (x.f.move === 'light' || x.f.move === 'light2' ? undefined : swing(x)),
  /** Taught in a line of warriors: the fist turns over at the end, the other hand holds the guard. */
  school: { hips: 17, chest: 17, cover: 0.75, sink: 0.06, home: 8, screw: 80 },
  limb: {
    light: 'armL',
    light2: 'armR',
    heavy: 'armR',
    low: 'armR',
    lift: 'body',
    sweep: 'armR',
    airLight: 'armR',
    airHeavy: 'armR',
    crown: 'armR',
    lunge: 'armR',
    elbow: 'armR',
    hook: 'armR',
    stamp: 'legR',
    whirl: 'body',
  },
  moves: {
    crown: crown(false),
    elbow: link(0.06),
    stamp: link(0.07),
    whirl,
    rush: drake.moves.rush,
    rise: up,
    dive: fall,
    trick: call,
    lunge,
    super: away,
    aerie: landed,
    comet,
    crater: landed,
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
  release: {
    pose: (_u, p, out) => {
      layer.copy(grounded(p.trick));
      out.copy(layer);
    },
    from: 0.24,
  },
  mass: 0.88,
  settle: { after: 5, over: 17, dip: 0.1, until: 22 },
  crouch: { rate: 2, sway: 0.05, tail: 0 },
  guard: [0.42, -0.42, 10],
  // The axe hangs at his side; an open palm lays the words down before the other one.
  speaks: {
    hold: [
      [4, 16, 6],
      [5, 46],
    ],
    beat: [
      [4, 12, 4],
      [5, 24],
      [6, -16],
    ],
    head: [2, 4, 0],
    nod: 6,
  },
  // The axe at the sky; a breath; the thunder comes; he clears his throat and strokes the moustache.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      up = ease(clamp((t - 6) / 10)) * (1 - ease(clamp((t - 44) / 9))),
      shy = ease(clamp((t - 48) / 9)) * (1 - ease(clamp((t - 74) / 9)));
    blend(fromPose(p.idle), fromPose(p.roar), up, out);
    if (shy) {
      bend(out, 7, 46 * shy, -14 * shy);
      bend(out, 8, 66 * shy);
      bend(out, 9, 10 * shy * Math.sin(time * 9));
      bend(out, 3, -10 * shy, 8 * shy);
    }
    out.look = 1 - up * 0.8;
    out.jaw = -40 * up;
    return { key: 'taunt', soft: 9 };
  },
  win: ({ f, p, time, out }) => {
    const glad = ease(clamp((f.t - 10) / 16));
    blend(fromPose(p.idle), fromPose(p.roar), glad * (0.97 + 0.03 * Math.sin(time * 5)), out);
    out.jaw = -30 * glad - 6 * Math.sin(time * 5);
    out.look = 0.3;
    return { key: 'win', soft: 14 };
  },
};
