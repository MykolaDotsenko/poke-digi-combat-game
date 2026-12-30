import {
  CLIPS,
  RAD,
  Z,
  ax,
  bend,
  blend,
  clamp,
  ease,
  fromPose,
  grounded,
  layer,
  qa,
  quake,
  roll,
  sample,
  spun,
  through,
  tilt,
  tmp,
  un,
  under,
  type Shape,
} from '../../render/body';
import type { Manner, Cue, Play, Scene, Walk } from '../../render/manner';
import { strider } from '../../render/strider';
import { alight, clip, crown, link, opening, rest, still, tremble, tumble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import { D, type Fighter } from '../../sim/types';
import { poses } from './poses';

/** Kordrak's horn charge: dig in, sprint with the head down, toss the victim off the horns, or skid to a halt. */
function charge({ f, m, p, stance, out }: Play): Cue {
  const go = clamp((f.t - m.startup * 0.45) / (m.startup * 0.5)),
    late = f.t - m.startup - m.active,
    c = CLIPS.run;
  sample('run', (Math.max(0, f.t - m.startup * 0.45) * 1.9 + 4) % (c.n - 1), out);
  // The trunk leans into the run while the legs keep their stride.
  tilt.setFromAxisAngle(Z, -14 * RAD);
  un.copy(out.q[0]).invert().multiply(qa.copy(tilt).invert()).multiply(out.q[0]);
  out.q[0].premultiply(tilt);
  for (const i of [10, 13]) out.q[i].premultiply(un);
  const low = fromPose(p.rush);
  for (let i = 1; i < 10; i++) out.q[i].slerp(low.q[i], 0.88);
  out.root.x = 0;
  out.root.z = 0;
  out.root.y -= 0.05;
  out.jaw = -8;
  out.look = 0;
  if (go < 1) {
    under.copy(out);
    blend(grounded(p.rushW), under, ease(go), out);
  }
  const hit = f.touched ? f.t - f.lastHit : -1;
  if (hit > 0) {
    const u = clamp(hit / 6);
    blend(out, grounded(p.toss), (1 - (1 - u) ** 3) * (1 + 0.12 * Math.sin(clamp((hit - 4) / 7) * Math.PI)), out);
  } else if (late > -2 && !f.touched) blend(out, grounded(p.skid), ease(clamp((late + 2) / 6)), out);
  const home = clamp((late / m.recovery - 0.42) / 0.58);
  if (home > 0) {
    under.copy(out);
    stance();
    layer.copy(out);
    blend(under, layer, ease(home), out);
  }
  out.captured = true;
  out.free = false;
  out.look = home;
  return { key: `${f.move}:0`, soft: 5 };
}
/** Kordrak's tail sweep: one whole turn on the spot. The tail comes last and hardest, like the end of a whip. */
function whirl({ f, m, p, stance, out }: Play): Cue {
  const coil = m.startup * 0.5,
    hit = m.startup + 1,
    turn = (t: number) =>
      t < coil
        ? -42 * ease(clamp(t / coil))
        : t < hit
          ? -42 + 262 * clamp((t - coil) / (hit - coil)) ** 1.6
          : 220 + 140 * (1 - (1 - clamp((t - hit) / 12)) ** 2);
  const yaw = turn(f.t),
    speed = yaw - turn(f.t - 1),
    open = clamp((f.t - coil) / 4),
    home = ease(clamp((f.t - hit - 9) / (m.active + m.recovery - 10)));
  const high = f.move === 'tail';
  under.copy(grounded(high ? p.tailW : p.sweepW));
  blend(under, grounded(high ? p.tail : p.sweep), open, out);
  if (home > 0) {
    under.copy(out);
    if (f.prev & D) out.copy(grounded(p.coilA));
    else stance();
    layer.copy(out);
    blend(under, layer, home, out);
  }
  spun.setFromAxisAngle(ax.set(0, 1, 0), yaw * RAD);
  out.q[0].premultiply(spun);
  out.root.x = out.root.z = 0;
  out.plant[0] = out.plant[1] = yaw > 300 || yaw < 20 ? 1 : 0; // the feet let go of the floor while they pivot
  out.captured = true;
  out.free = false;
  out.look = home;
  out.tail = -Math.min(34, speed) * 0.62;
  out.jaw = -34 * (1 - home);
  return { key: `${f.move}:0`, soft: 4 };
}
/** Kordrak's stomp: the knee comes up slowly, the foot comes down at once. */
function stomp({ f, m, p, stance, out }: Play): Cue {
  const down = clamp((f.t - m.startup + 4) / 4) ** 2,
    after = f.t - m.startup,
    home = ease(clamp((after / (m.active + m.recovery) - 0.45) / 0.55));
  under.copy(grounded(p.riseW));
  blend(under, grounded(p.rise2), down, out);
  if (after >= 0) out.root.y -= 0.09 * Math.exp(-after / 5) * Math.cos(after * 0.6); // the legs take the shock
  if (home > 0) {
    under.copy(out);
    stance();
    layer.copy(out);
    blend(under, layer, home, out);
  }
  out.captured = true;
  out.free = false;
  out.look = home;
  return { key: `${f.move}:0`, soft: 6 };
}
/** Kordrak's fireball: the furnace fills, head thrown back, then the whole body throws the fire out and is kicked back by it. */
function spit({ f, m, p, stance, time, out }: Play): Cue {
  const after = f.t - m.startup,
    fill = ease(clamp(f.t / (m.startup * 0.7))),
    go = clamp((after + 3) / 3) ** 2,
    home = ease(clamp((after / (m.active + m.recovery) - 0.42) / 0.58));
  if (after < -3) {
    stance();
    under.copy(out);
    blend(under, grounded(p.shotW), fill * (1 + 0.05 * Math.sin(time * 60) * fill), out);
  } else {
    under.copy(grounded(p.shotW));
    blend(under, grounded(p.shot), go + (after > 0 ? -0.3 * Math.sin((Math.min(after, 9) / 9) * Math.PI) * Math.exp(-after / 9) : 0), out);
  }
  if (home > 0) {
    under.copy(out);
    stance();
    layer.copy(out);
    blend(under, layer, home, out);
  }
  out.captured = true;
  out.free = false;
  out.look = home;
  return { key: `${f.move}:0`, soft: 6 };
}
/** The breath of the furnace: ribs open, then the whole trunk leans into the stream and is rocked by it. */
function bellows(x: Play): Cue {
  const { f, m, p, stance, out } = x;
  const n = f.t - m.startup,
    go = clamp((n + 3) / 3);
  if (n < -3) {
    stance();
    under.copy(out);
    blend(under, grounded(p.inhale), ease(clamp(f.t / (m.startup - 4))) * 1.06, out);
  } else {
    under.copy(grounded(p.inhale));
    blend(under, grounded(p.finale), go ** 2 * (1 + 0.05 * Math.sin(f.t * 1.9)), out);
    if (n > 0 && n < m.active) {
      tilt.setFromAxisAngle(Z, 0.07 * Math.sin(n * 0.5));
      out.q[3].multiply(tilt);
    }
  }
  rest(x, ease(clamp((n - m.active - 4) / (m.recovery - 4))));
  return { key: 'trick', soft: 5 };
}
/** Kordrak lifts a sun out of his own furnace and pushes it away with both hands. */
function dawn(x: Play): Cue {
  const { f, m, p, time, out } = x;
  const after = f.t - m.startup,
    go = clamp((after + 4) / 5) ** 2;
  under.copy(grounded(p.superW));
  blend(under, grounded(p.super), go + (after > 0 ? -0.12 * Math.sin(clamp(after / 12) * Math.PI) : 0), out);
  if (after < 0) {
    tilt.setFromAxisAngle(Z, 0.025 * Math.sin(time * 48));
    out.q[1].premultiply(tilt);
  } // it is heavy
  rest(x, ease(clamp((after / (m.active + m.recovery) - 0.5) / 0.5)));
  return { key: 'super', soft: 8 };
}
/** Both fists in the crater; he straightens up slowly out of the smoke. */
function crater(x: Play): Cue {
  const { f, m, p, out } = x;
  out.copy(grounded(p.pound));
  out.root.y -= 0.1 * Math.exp(-f.t / 4) * Math.cos(f.t * 0.6);
  rest(x, ease(clamp((f.t / (m.startup + m.active + m.recovery) - 0.5) / 0.5)));
  return { key: 'crater', soft: 1.6 };
}
/** Rolled up and falling, a burning wheel. */
function plunge(x: Play): Cue {
  const { f, m, p, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.pound);
  blend(fromPose(p.air), fromPose(p.diveW), ease(clamp(f.t / 6)), out);
  const turn = f.t < m.startup ? -190 * clamp(f.t / m.startup) ** 2 : -190 - (f.t - m.startup) * 31;
  roll(turn, out);
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'dive', soft: 3 };
}
/** Out of the run: the shoulder with the whole mountain behind it. */
function lunge(x: Play): Cue {
  const { f, m, p, out } = x,
    late = f.t - m.startup - m.active;
  const c = CLIPS.run,
    go = clamp((f.t - m.startup + 5) / 5) ** 2;
  sample('run', (f.t * 2.1 + 10) % (c.n - 1), out);
  out.root.x = out.root.z = 0;
  under.copy(out);
  tmp.copy(grounded(p.lunge));
  blend(under, tmp, go, out);
  if (f.t < m.startup + m.active && !f.touched) for (const i of [10, 11, 12, 13, 14, 15]) out.q[i].slerp(under.q[i], 0.55); // the legs keep running under the shoulder
  if (!f.touched && late > 0) {
    under.copy(out);
    blend(under, grounded(p.skid), ease(clamp(late / 6)), out);
  }
  rest(x, ease(clamp((late / m.recovery - 0.45) / 0.55)));
  return { key: 'lunge', soft: 4 };
}
/** The whole body as a meteor. */
function sky({ f, m, p, time, out }: Play): Cue {
  const go = clamp((f.t - m.startup + 3) / 5);
  blend(fromPose(p.cometW), fromPose(p.comet), go ** 2 * (1 + 0.02 * Math.sin(time * 70)), out);
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'comet', soft: 5 };
}
/** His part in the finale, tick by tick with ./rules.ts. */
function act(x: Scene): Cue {
  const { t, p, out } = x;
  if (t <= 25) {
    const n = CLIPS.run.n - 1;
    return { ...clip(x, 'run', (t * 1.9) % n, 'run', 4, -20) };
  }
  if (t <= 46) {
    const c = clip(x, 'slam', 80 - Math.max(0, 40 - t) * 2.4, 'hammer', 4, -36);
    out.look = 0;
    if (t > 38) {
      under.copy(out);
      blend(under, grounded(p.pound), clamp((t - 38) / 5), out);
      out.captured = true;
    }
    return c;
  }
  if (t <= 69) {
    under.copy(grounded(p.finaleW));
    blend(under, grounded(p.pound), t < 48 ? 1 : t < 54 ? 1 - ease((t - 48) / 6) : clamp((t - 54) / 4) ** 2, out);
    out.captured = true;
    out.look = 0;
    return { key: 'act:pound', soft: 3 };
  }
  if (t <= 84) return still(x, p.backdash, 'hop', 4);
  if (t < 100) {
    blend(fromPose(p.idle), fromPose(p.inhale), 1 + 0.16 * clamp((t - 90) / 9), out);
    out.look = 0;
    return { key: 'act:inhale', soft: 6 };
  }
  // The recoil of the furnace rocks the whole body.
  blend(fromPose(p.idle), fromPose(p.finale), 1 + 0.06 * Math.sin(t * 1.9), out);
  tilt.setFromAxisAngle(Z, 0.05 * Math.sin(t * 0.42));
  out.q[3].multiply(tilt);
  out.look = 0;
  return { key: 'act:breath', soft: 3 };
}
/** Scoops them up, holds them overhead, and drives them into the floor. */
function grapple({ t, p, time, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [9, p.gScoop],
      [21, p.gPress],
      [38, p.gPress],
      [45, p.gSlam],
    ],
    false,
    out,
  );
  if (t > 20 && t < 39) quake(out, 1, 0.022 * Math.sin(time * 52)); // the weight makes him tremble
}
/** How he waits: low, his weight pouring from leg to leg, the open palms following it. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const a = T * 2.05,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    late = 0.5 + 0.5 * Math.sin(a - 0.9),
    c = T % 7.6,
    call = c < 0.95 ? Math.sin((c / 0.95) * Math.PI) ** 0.6 : 0;
  tmp.copy(fromPose(p.standA));
  blend(tmp, fromPose(p.standB), w, out);
  // The arms come after the body: the wave starts in the feet.
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  bend(out, 4, 0, 11 * Math.cos(a - 0.9));
  bend(out, 7, 0, -11 * Math.cos(a - 0.9));
  bend(out, 6, 14 * Math.sin(a - 1.7));
  bend(out, 9, -14 * Math.sin(a - 1.7));
  bend(out, 3, 0, 4 * Math.cos(a));
  if (call) {
    const l = fromPose(p.standA);
    out.q[4].slerp(l.q[4], call);
    out.q[5].slerp(l.q[5], call);
    bend(out, 6, 34 * call * Math.sin(((c - 0.2) / 0.3) * Math.PI * 2));
  } // come closer
  out.root.set(-0.06 + 0.11 * s, -0.25 - 0.035 * Math.abs(s) ** 1.5, 0);
  out.base[0] = 0.5;
  out.base[1] = -0.46;
  out.heel[0] = 26 * Math.max(0, -s - 0.15);
  out.heel[1] = 12 * Math.max(0, s - 0.4);
  out.tail = -9 * Math.sin(a - 1.3);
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
/** Forward: the shoulder ahead and the legs pumping. */
function dash({ f, p, stance, out }: Walk): Cue {
  const t = f.t;
  sample('run', (t * 2.1 + 10) % (CLIPS.run.n - 1), out);
  out.root.x = out.root.z = 0;
  under.copy(out);
  tmp.copy(grounded(p.drive));
  blend(under, tmp, 1, out);
  for (const i of [10, 11, 12, 13, 14, 15]) out.q[i].slerp(under.q[i], 0.7);
  out.root.y = Math.min(under.root.y, -0.16);
  const slow = ease(clamp((t - 9) / 6));
  if (slow > 0) {
    under.copy(out);
    stance();
    layer.copy(out);
    blend(under, layer, slow * 0.7, out);
  }
  out.captured = true;
  out.free = false;
  out.look = 0.5;
  out.tail = 5 * Math.sin(t * 0.8);
  return { key: 'dash', soft: 3.5 };
}
/** Back out of danger over his shoulder. */
function retreat(x: Walk): Cue {
  return tumble(x, 14, [
    [0, 'sit'],
    [4, 'ball'],
    [11, 'ball'],
    [15, 'sit'],
  ]);
}

/** Heavy: the ground takes part in everything he does. */
export const drake: Manner = {
  // a mountain that has decided to hurry: low, from foot to foot, the hands open
  run: strider({
    lean: 20,
    sink: 0.1,
    roll: 11,
    nod: 5,
    carry: (out, b) => {
      bend(out, 4, 8, 14);
      bend(out, 7, 8, -14);
      out.tail = 10 * b;
    },
  }),
  reach: 2.3,
  // draws breath till the ribs open, and lets it all out
  hail: ({ f, p, time, out }) => {
    const deep = ease(clamp(f.t / 9)),
      go = clamp((f.t - 11) / 3),
      home = ease(clamp((f.t - 24) / 7));
    blend(fromPose(p.idle), fromPose(p.inhale), deep * (1 - go), out);
    under.copy(out);
    blend(under, fromPose(p.roar), go * (1 - home), out);
    if (go && !home) quake(out, 2, 0.026 * Math.sin(time * 58));
    out.jaw = -48 * go * (1 - home);
    out.look = 0;
    return { key: f.t < 12 ? 'breath' : 'roar', soft: 4 };
  },
  poses,
  stance,
  dash,
  retreat,
  act,
  grapple,
  feet: [0.5, -0.46, 0],
  strikes: {
    light: { clip: 'jabK', from: 10, to: 30, travel: 0.6 },
    light2: { clip: 'crossK', from: 3, to: 34, travel: 0.8 },
    heavy: { clip: 'overhand', from: 6, to: 58, jaw: -26, travel: 0.8 },
    lift: { clip: 'uppercut', from: 4, to: 52, jaw: -30, travel: 0.5 },
    low: { clip: 'low', from: 4, to: 44, travel: 0.3 },
    airLight: { clip: 'crossK', from: 2, to: 32, travel: 0 },
    airHeavy: { clip: 'slam', from: 34, to: 104, jaw: -28, travel: 0 },
  },
  /** Rooted: the floor does the work, the arm only passes it on. */
  school: { hips: 19, chest: 17, cover: 0.7, sink: 0.08, home: 9 },
  limb: {
    light: 'armL',
    light2: 'armR',
    heavy: 'armR',
    low: 'armR',
    lift: 'body',
    rush: 'body',
    rise: 'body',
    sweep: 'body',
    airLight: 'armR',
    crown: 'body',
    lunge: 'body',
    elbow: 'body',
    butt: 'body',
    stamp: 'legR',
    tail: 'body',
    blast: 'armR',
  },
  moves: {
    crown: crown(false),
    elbow: link(0.07),
    butt: link(0.07),
    stamp: link(0.07),
    blast: link(0.07),
    trick: bellows,
    lunge,
    super: dawn,
    comet: sky,
    crater,
    dive: plunge,
    sweep: whirl,
    tail: whirl,
    shot: spit,
    rise: stomp,
    rush: charge,
    finale: opening({
      coil: (x, go) => {
        const { p, out } = x;
        under.copy(grounded(p.finaleW));
        tmp.copy(grounded(p.pound));
        blend(under, tmp, go ** 2, out);
        out.captured = true;
        out.jaw = -30;
        tremble(x);
      },
      strike: ({ p, out }) => {
        out.copy(grounded(p.pound));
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
      under.copy(grounded(p.gSlam));
      out.copy(under);
    },
    from: 0.22,
  },
  mass: 0.84,
  settle: { after: 5, over: 17, dip: 0.1, until: 22 },
  low: { sink: 0.3, chest: 17 },
  crouch: { rate: 2.1, sway: 0.05, tail: -6 },
  guard: [0.5, -0.46, 0],
  fall: { time: 8, limp: 0.35, breath: 3, rock: 3, hop: 0.06 },
  rise: {
    keys: [
      [0, 'lie'],
      [5, 'riseA'],
      [11, 'riseB'],
      [13, 'riseB'],
    ],
    feet: 13,
    turn: (t) => (t < 5 ? 90 - 46 * ease(t / 5) : 44 * (1 - ease(clamp((t - 5) / 6)))),
    flat: [3, 8],
  },
  // Speaks with his whole chest and one claw.
  speaks: {
    hold: [
      [7, 14, 6],
      [8, 44],
    ],
    beat: [
      [2, -4],
      [7, 14, 6],
      [8, 26],
      [9, -14],
    ],
    head: [2, 5, 0],
    nod: 7,
    feet: [0.3, -0.26],
  },
  taunt: ({ f, out }) => {
    sample('roar', f.t * 1.75, out);
    out.root.x = 0;
    out.jaw = -40 * ease(clamp((f.t - 14) / 12));
    return { key: 'taunt', soft: 9 };
  },
  win: ({ f, time, out }) => {
    sample('roar', 40 + 14 * Math.sin(Math.min(f.t, 50) * 0.03) + 3 * Math.sin(time * 3), out);
    out.root.x = 0;
    out.jaw = -30 - 8 * Math.sin(time * 5);
    return { key: 'win', soft: 16 };
  },
};
