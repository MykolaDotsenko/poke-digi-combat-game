import {
  quake,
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
  roll,
  sample,
  spun,
  through,
  tilt,
  tmp,
  under,
  type Shape,
} from '../../render/body';
import type { Manner, Cue, Play, Scene, Walk } from '../../render/manner';
import { alight, clip, crown, footed, link, opening, rest, still, tremble, tumble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import { D, type Fighter } from '../../sim/types';
import { stageOf } from '../../sim/fighter';
import { poses } from './poses';
import { REACH, run } from './run';

/** Zivra's sweep: she drops onto her hands and one paw, and the long leg comes round at floor height. */
function scythe({ f, m, p, stance, out }: Play): Cue {
  const coil = m.startup * 0.34,
    hit = m.startup + 1,
    turn = (t: number) =>
      t < coil
        ? 34 * ease(clamp(t / coil))
        : t < hit
          ? 34 - 224 * clamp((t - coil) / (hit - coil)) ** 1.5
          : -190 - 170 * (1 - (1 - clamp((t - hit) / 12)) ** 2);
  const yaw = turn(f.t),
    speed = Math.abs(yaw - turn(f.t - 1)),
    home = ease(clamp((f.t - hit - 7) / (m.active + m.recovery - 8)));
  under.copy(grounded(p.sweepW));
  blend(under, grounded(p.sweep), clamp((f.t - 1) / (coil + 1)), out);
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
  out.plant[0] = out.plant[1] = home > 0.5 ? 1 : 0;
  out.captured = true;
  out.free = false;
  out.look = home;
  out.tail = Math.min(34, speed) * 0.4;
  out.jaw = -26 * (1 - home);
  return { key: `${f.move}:0`, soft: 3 };
}
/** Zivra's spinning heel: she turns her back, and the leg opens over the last quarter of the circle. */
export function pivot(x: Play): Cue {
  const { f, m, p, out } = x;
  const after = f.t - m.startup,
    u = clamp((f.t - 1) / (m.startup - 1)),
    turn = f.t < m.startup ? -360 * (u * u * (1.7 - 0.7 * u)) : -360 - 38 * (1 - Math.exp(-after / 4)),
    home = ease(clamp((after / (m.active + m.recovery) - 0.38) / 0.62));
  under.copy(grounded(p.hookW));
  blend(under, grounded(p.hook), clamp((u - 0.62) / 0.34) ** 1.5 - 0.7 * ease(clamp((after - m.active - 1) / 7)), out);
  rest(x, home);
  spun.setFromAxisAngle(ax.set(0, 1, 0), (after > 0 ? -360 + (turn + 360) * (1 - home) : turn) * RAD);
  out.q[0].premultiply(spun);
  out.root.x = out.root.z = 0;
  out.plant[1] = after < m.active + 8 ? 0 : 1;
  out.plant[0] = after < 0 ? 0 : 1;
  out.tail = u < 1 ? 16 * u : 0;
  if (!home) out.jaw = -34 * u;
  return { key: 'hook', soft: 3 };
}
/** The lightning step: coil, one flat streak through the opponent, a low stop with her back to them. */
function flit(x: Play): Cue {
  const { f, m, p, time, out } = x;
  const st = stageOf(m, f.t),
    late = f.t - m.startup - m.active;
  if (st === 0) {
    out.copy(grounded(p.finaleW));
    tilt.setFromAxisAngle(Z, 0.03 * Math.sin(time * 74));
    out.q[1].premultiply(tilt);
    out.captured = true;
    out.look = 0;
    return { key: 'trick:0', soft: 4 };
  }
  if (st === 1) {
    out.copy(fromPose(p.cut));
    out.look = 0;
    return { key: 'trick:1', soft: 1.4 };
  }
  out.copy(grounded(p.stop));
  rest(x, ease(clamp((late / m.recovery - 0.45) / 0.55)));
  return { key: 'trick:2', soft: 2.6 };
}
/** Zivra's storm of claws. Every blow that lands starts the next one; the last goes up with the whole body. */
function storm(x: Play): Cue {
  const { f, m, p, time, out } = x;
  const n = f.t - m.startup,
    all = m.multi![0],
    gap = m.multi![1],
    late = n - m.active;
  if (n < 0) {
    out.copy(grounded(p.finaleW));
    tilt.setFromAxisAngle(Z, 0.03 * Math.sin(time * 74));
    out.q[1].premultiply(tilt);
    out.captured = true;
    out.look = 0;
    return { key: 'super:0', soft: 6 };
  }
  const k = f.nth ? f.nth - 1 : Math.floor(n / gap),
    done = f.nth >= all;
  if (done || late > 0) {
    out.copy(grounded(done ? p.superE : p.stop));
    if (done) out.root.y += 0.05 * Math.sin(clamp((f.t - f.lastHit) / 10) * Math.PI);
    rest(x, ease(clamp((late / m.recovery - 0.4) / 0.6)));
    if (done) out.look = 0;
    return { key: 'super:end', soft: 2 };
  }
  // Half a beat after a hit she is already winding into the next.
  const since = f.nth ? f.t - f.lastHit : n % gap,
    next = k + (since > gap * 0.45 ? 1 : 0),
    seq = [p.clawA, p.clawB, p.clawC],
    q = f.nth === all - 1 && since > gap * 0.45 ? p.riseW : seq[next % 3];
  out.copy(grounded(q));
  out.captured = true;
  out.look = 0.3;
  return { key: `super:${next}`, soft: 2 };
}
/** Out of the sky: one turn over, then down heel first. */
export function plunge(x: Play): Cue {
  const { f, m, p, time, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.land);
  blend(fromPose(p.diveW), fromPose(p.dive), clamp((f.t - m.startup * 0.62) / (m.startup * 0.38)) ** 2, out);
  const turn = f.t > m.startup ? 1.6 * Math.sin(time * 70) : -360 * ease(clamp(f.t / m.startup));
  roll(turn, out);
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'dive', soft: 3 };
}
/** Out of the run: a long slide on one hip. */
function lunge(x: Play): Cue {
  const { f, m, p, out } = x,
    late = f.t - m.startup - m.active;
  if (late < 2) {
    out.copy(fromPose(p.lunge));
    out.look = 0;
    return { key: 'lunge:0', soft: m.startup * 0.55 };
  }
  out.copy(grounded(p.land));
  rest(x, ease(clamp((late / m.recovery - 0.4) / 0.6)));
  return { key: 'lunge:1', soft: 3.5 };
}
/** Lightning thrown from the sky, claw after claw. */
export function sky({ f, m, p, time, out }: Play): Cue {
  const i = m.volley!.findIndex(([t]) => f.t < t + 2),
    last = m.volley![m.volley!.length - 1][0];
  if (f.t > last + 4) {
    out.copy(fromPose(p.air));
    return { key: 'comet:end', soft: 7 };
  }
  if (f.t < m.volley![0][0] - 4) {
    blend(fromPose(p.air), fromPose(p.sky), 1 + 0.05 * Math.sin(time * 60), out);
    out.look = 0;
    return { key: 'comet:0', soft: 5 };
  }
  const k = i < 0 ? m.volley!.length - 1 : i;
  out.copy(fromPose(k % 2 ? p.cometB : p.cometA));
  out.look = 0.3;
  return { key: `comet:${k + 1}`, soft: 2 };
}
/** Her part in the finale, tick by tick with ./rules.ts. */
export function act(x: Scene): Cue {
  const { t, p, time, out } = x;
  if (t <= 45) {
    const c = [7, 18, 27, 35, 42],
      i = c.findIndex((h) => t <= h + 3),
      k = i < 0 ? 4 : i;
    return t >= c[k] - 4 ? still(x, p.cut, `cut${k}`, 1.6) : still(x, p.stop, `stop${k}`, 2.2);
  }
  if (t <= 66) {
    const c = clip(x, 'backflip', Math.max(0, 18 - (58 - t) * 1.3) + Math.max(0, t - 58) * 1.2, 'kick', 4, -26);
    if (t > 60) {
      out.plant[0] = out.plant[1] = 0;
    }
    return c;
  }
  if (t < 72) return still(x, p.finaleW, 'coil', 3);
  if (t < 86) return still(x, p.rise, 'up', 4);
  if (t < 103) {
    blend(fromPose(p.air), fromPose(p.sky), 1 + 0.05 * Math.sin(time * 60), out);
    out.look = 0;
    return { key: 'act:sky', soft: 5 };
  }
  return still(x, p.fall, 'fall', 3);
}
/** Claws in, back to the floor, and both feet through the middle. */
function grapple({ t, p, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.gYank],
      [17, p.gRoll],
      [25, p.gRoll],
      [31, p.gKick],
      [40, p.gKick],
    ],
    false,
    out,
  );
}
/** Lets go: springs from her back to her feet. */
function release(u: number, p: Poses, out: Shape) {
  sample('getup', 26 + 98 * ease(clamp(u * 1.5)), out);
  out.root.x = out.root.z = 0;
  out.jaw = -20 * (1 - u);
  under.copy(out);
}
/** How she waits: side-on, springing on her toes, the lead claw drawing small circles and now and then testing the distance. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const hop = Math.abs(Math.sin((T * Math.PI) / 0.44)) ** 0.8,
    w = 0.5 + 0.34 * Math.sin(T * 1.9) + 0.16 * Math.sin(T * 3.3 + 1),
    c = T % 5.3,
    jab = c < 0.3 ? Math.sin((c / 0.3) * Math.PI) ** 2 : 0;
  tmp.copy(fromPose(p.standA));
  blend(tmp, fromPose(p.standB), w, out);
  const a = T * 4.1;
  bend(out, 4, 6 * Math.sin(a), 5 * Math.cos(a));
  bend(out, 5, 9 * Math.sin(a + 1));
  bend(out, 6, 8 * Math.sin(a + 2));
  bend(out, 7, 3 * Math.sin(a + 2.4));
  bend(out, 8, 4 * Math.sin(a + 3));
  if (jab) {
    const l = fromPose(p.light);
    for (const i of [2, 4, 5]) out.q[i].slerp(l.q[i], jab * 0.72);
  }
  out.root.set(-0.06 + 0.12 * w + 0.06 * jab, -0.15 + 0.05 * hop, 0);
  out.base[0] = 0.5;
  out.base[1] = -0.48;
  out.heel[0] = 3 + 9 * hop;
  out.heel[1] = 22 + 12 * hop + 6 * w;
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
/** Forward: a long low pounce with nothing on the ground. */
export function dash({ f, p, out, feet }: Walk): Cue {
  const t = f.t;
  if (t < 3) {
    out.copy(grounded(p.gather));
    out.captured = true;
    return { key: 'dash:0', soft: 2.6 };
  }
  if (t < 10) {
    out.copy(fromPose(p.bound));
    out.lift += 0.07 * Math.sin(clamp((t - 3) / 7) * Math.PI);
    out.look = 0;
    return { key: 'dash:1', soft: 3 };
  }
  out.copy(grounded(p.brake));
  footed(feet, out);
  out.look = 0.6;
  return { key: 'dash:2', soft: 3 };
}
/** Back out of danger over her hands. */
export function retreat(x: Walk): Cue {
  return tumble(x, 15, [
    [0, 'sit'],
    [2, 'sit'],
    [7, 'over'],
    [9, 'over'],
    [13, 'whip'],
    [16, 'sit'],
  ]);
}

/** Light, fast and always on her toes. */
export const lynx: Manner = {
  poses,
  run,
  reach: REACH,
  stance,
  dash,
  retreat,
  act,
  grapple,
  feet: [0.5, -0.48, 18],
  strikes: {
    light: { clip: 'jab', from: 8, to: 26, travel: 0.6 },
    light2: { clip: 'cross', from: 3, to: 30, travel: 0.8 },
    heavy: { clip: 'roundhouse', from: 10, to: 62, jaw: -20, travel: 0.35 },
    lift: { clip: 'backflip', from: 0, to: 46, jaw: -18, travel: 0.12 },
    shot: { clip: 'lunge', from: 8, to: 62, jaw: -24, travel: 0.3 },
    rush: { clip: 'spinkick', from: 6, to: 42, jaw: -20, travel: 0.1 },
    low: { clip: 'low', from: 6, to: 44, travel: 0.3 },
    airLight: { clip: 'cross', from: 2, to: 28, travel: 0 },
    rise: { clip: 'uppercut', from: 8, to: 52, jaw: -28, travel: 0 },
    airHeavy: { clip: 'jumpkick', from: 26, to: 62, jaw: -18, travel: 0 },
  },
  /** Quick and straight: gone before it is seen. */
  school: { hips: 17, chest: 19, sink: 0.05, home: 6 },
  limb: {
    light: 'armL',
    light2: 'armR',
    heavy: 'legR',
    low: 'armR',
    sweep: 'legR',
    lift: 'body',
    shot: 'armR',
    rush: 'legR',
    airLight: 'armR',
    airHeavy: 'legL',
    dive: 'legR',
    crown: 'legR',
    lunge: 'legR',
    knee: 'body',
    flick: 'legR',
    hook: 'legR',
    fang: 'armR',
  },
  moves: {
    crown: crown(true),
    knee: link(0.045),
    flick: link(0.045),
    fang: link(0.045),
    hook: pivot,
    trick: flit,
    lunge,
    super: storm,
    comet: sky,
    sweep: scythe,
    dive: plunge,
    finale: opening({
      coil: (x, go) => {
        blend(fromPose(x.p.finaleW), fromPose(x.p.cut), go ** 2, x.out);
        tremble(x);
      },
      strike: ({ p, out }) => {
        out.copy(fromPose(p.cut));
      },
      landed: 'land',
      missed: 'stop',
    }),
  },
  release: { pose: release, from: 0.6 },
  somersault: true,
  heldTurned: true,
  mass: 1,
  settle: { after: 3, over: 14, dip: 0.07, until: 17 },
  low: { sink: 0.18, chest: 12 },
  crouch: { rate: 3.4, sway: 0.06, tail: 0 },
  guard: [0.5, -0.48, 18],
  fall: { time: 11, again: true, limp: 0.6, breath: 5, rock: 9, hop: 0.24 },
  rise: {
    keys: [
      [0, 'lie'],
      [5, 'riseA'],
      [9, 'riseB'],
      [13, 'riseB'],
    ],
    feet: 12,
    turn: (t) => (t < 5 ? 90 + 34 * ease(t / 5) : 124 - 130 * ease(clamp((t - 5) / 7))),
    flat: [5, 6],
    leap: true,
  },
  // A breath drawn in low over the grass, and everything that is in her goes out at once.
  hail: ({ f, p, time, out }) => {
    const low = ease(clamp(f.t / 9)),
      out2 = clamp((f.t - 11) / 3),
      home = ease(clamp((f.t - 24) / 7));
    blend(fromPose(p.idle), fromPose(p.crouch), low * (1 - out2), out);
    under.copy(out);
    blend(under, fromPose(p.surge), out2 * (1 - home), out);
    if (out2 && !home) quake(out, 2, 0.02 * Math.sin(time * 70));
    out.jaw = -36 * out2 * (1 - home);
    out.squint = 0.8 * out2 * (1 - home);
    return { key: f.t < 12 ? 'gather' : 'burst', soft: 4 };
  },
  // A paw turned over: this is how simple it is.
  speaks: {
    hold: [
      [7, 12, 8],
      [8, 50],
    ],
    beat: [
      [7, 10, 8],
      [8, 26],
      [9, -24],
    ],
    head: [0, 7, 7],
    nod: 5,
  },
  taunt: ({ f, p, out }) => {
    out.copy(fromPose(f.t < 12 ? p.crouch : p.surge));
    return { key: f.t < 12 ? 'gather' : 'burst', soft: 9 };
  },
  win: ({ p, time, out }) => {
    blend(fromPose(p.win), fromPose(p.surge), 0.1 + 0.1 * Math.sin(time * 2.7), out);
    return { key: 'win', soft: 14 };
  },
};
