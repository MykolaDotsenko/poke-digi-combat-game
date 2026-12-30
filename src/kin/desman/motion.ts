import {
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
  roll,
  spun,
  through,
  tmp,
  under,
  type Shape,
} from '../../render/body';
import type { Cue, Manner, Play, Scene } from '../../render/manner';
import { alight, crown, link, opening, rest, still, tremble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { drake } from '../drake/motion';
import { poses } from './poses';
import { REACH, run } from './run';
import { KNOCKS, LOOSE, PART } from './rules';

/** Turns the whole body about its own axis: degrees, seen from above. */
const about = (out: Shape, deg: number) => {
  spun.setFromAxisAngle(ax.set(0, 1, 0), deg * RAD);
  out.q[0].premultiply(spun);
};
/** Most of her blows: a wind-up that takes its time, a contact that does not, and a wobble after it. */
function swing(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    id = f.move,
    after = f.t - m.startup,
    late = m.heavy ? 5 : 3,
    snap = clamp((after + late) / late) ** 2,
    W = p[id + 'W'] ?? p.windup;
  if (after < -late && m.startup > 8) {
    stance();
    under.copy(out);
    blend(under, grounded(W), ease(clamp(f.t / (m.startup - late))), out);
  } else {
    under.copy(grounded(W));
    blend(under, grounded(p[id] ?? p.heavy), snap + (after > 0 ? 0.11 * Math.sin(clamp(after / 9) * Math.PI) : 0), out);
  }
  // A belly has a rhythm of its own.
  if (after >= 0) out.root.y -= (m.heavy ? 0.085 : 0.035) * Math.exp(-after / 6) * Math.cos(after * 0.62);
  if (f.y > 0) {
    out.free = true;
    out.captured = false;
    out.look = 0.4;
    out.plant[0] = out.plant[1] = 0;
    return { key: id, soft: 3 };
  }
  rest(x, ease(clamp((after / (m.active + m.recovery) - 0.44) / 0.56)));
  return { key: id, soft: Math.min(5.5, m.startup * 0.6) };
}
/** The knock on the floor: paw to the ear, then down; the head stays there to listen. */
function rap(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    id = f.move,
    after = f.t - m.startup,
    go = clamp((after + 4) / 4) ** 2;
  if (after < -4) {
    stance();
    under.copy(out);
    blend(under, grounded(p[id + 'W']), ease(clamp(f.t / (m.startup - 5))), out);
  } else {
    under.copy(grounded(p[id + 'W']));
    blend(under, grounded(p[id]), go, out);
  }
  if (after >= 0) out.root.y -= 0.06 * Math.exp(-after / 5) * Math.cos(after * 0.7);
  rest(x, ease(clamp((after / (m.active + m.recovery) - 0.5) / 0.5)));
  return { key: id, soft: 5 };
}
/** Into the floor, under it, and out of it. The body really goes down there; the stone hides it. */
function plunge(x: Play): Cue {
  const { f, m, p, out } = x,
    [deep] = m.invuln!,
    after = f.t - m.startup;
  if (after < -2) {
    const u = clamp(f.t / deep);
    blend(fromPose(p.sinkW), fromPose(p.sink), clamp((u - 0.45) / 0.4), out);
    // a small hop first, as from a bank
    out.lift = u < 0.5 ? 0.42 * Math.sin((u / 0.5) * Math.PI * 0.5) : 0.42 - 3.6 * ((u - 0.5) / 0.5) ** 2;
    out.free = true;
    out.captured = false;
    out.look = 0;
    out.plant[0] = out.plant[1] = 0;
    return { key: 'rush:in', soft: 3 };
  }
  if (after < m.active + 7) {
    out.copy(fromPose(p.surface));
    const u = clamp((after + 2) / 5);
    out.lift = -2.7 * (1 - u) ** 2 + 0.55 * Math.sin(clamp((after + 1) / (m.active + 8)) * Math.PI);
    about(out, -150 * (1 - ease(clamp((after + 2) / 8))));
    out.free = true;
    out.captured = false;
    out.look = 0;
    out.plant[0] = out.plant[1] = 0;
    return { key: 'rush:out', soft: 1.2 };
  }
  const late = after - m.active - 7;
  out.copy(grounded(p.settle));
  out.root.y -= 0.1 * Math.exp(-late / 4) * Math.cos(late * 0.6);
  rest(x, ease(clamp((late / (m.recovery - 7) - 0.3) / 0.7)));
  return { key: 'rush:stand', soft: 3 };
}
/** Turns once, and the tail claps the floor behind the opponent's feet; the splash goes up around her. */
function clap(x: Play): Cue {
  const { f, m, p, out } = x,
    after = f.t - m.startup,
    u = clamp((f.t - 1) / (m.startup - 1));
  under.copy(grounded(p.riseW));
  blend(under, grounded(p.rise2), clamp((after + 3) / 4) ** 2, out);
  const home = ease(clamp((after / (m.active + m.recovery) - 0.42) / 0.58));
  if (after >= 0) out.root.y += 0.06 * Math.exp(-after / 8) - 0.05 * Math.sin(clamp(after / 16) * Math.PI);
  rest(x, home);
  about(out, -360 * u * u * (3 - 2 * u));
  out.tail = u < 1 ? 26 : 0;
  return { key: 'rise', soft: 4 };
}
/** Straight down on the belly. */
function flop(x: Play): Cue {
  const { f, m, p, time, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.drop);
  blend(fromPose(p.diveW), fromPose(p.dive), ease(clamp((f.t - m.startup * 0.4) / 7)), out);
  quake(out, 1, 0.02 * Math.sin(time * 44));
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'dive', soft: 3 };
}
/** Down on the stomach, along the floor as along the ice. */
function slide(x: Play): Cue {
  const { f, m, p, stance, out } = x,
    go = ease(clamp((f.t - 2) / (m.startup - 3))),
    late = f.t - m.startup - m.active;
  if (late < 3) {
    stance();
    under.copy(out);
    out.free = false;
    blend(under, fromPose(p.lungeW), clamp(f.t / 4), out);
    if (go > 0) {
      under.copy(out);
      blend(under, fromPose(p.lunge), go, out);
    }
    out.free = go > 0.4;
    out.captured = false;
    out.loose = go > 0.4;
    out.flat = go * 1.02;
    out.lift = 0.04 * Math.abs(Math.sin(f.t * 0.8));
    out.look = 0;
    out.plant[0] = out.plant[1] = 0;
    return { key: 'lunge', soft: 4 };
  }
  out.copy(grounded(p.drop));
  rest(x, ease(clamp((late / m.recovery - 0.3) / 0.7)));
  return { key: 'lunge:up', soft: 5 };
}
/** Seven knocks on one door. */
function seven(x: Play): Cue {
  const { f, m, p, time, out } = x,
    n = f.t - m.startup,
    [total, gap] = m.multi!,
    late = n - m.active;
  if (n < 0) {
    out.copy(grounded(p.superW));
    quake(out, 1, 0.03 * Math.sin(time * 60));
    out.captured = true;
    out.look = 0.6;
    return { key: 'super:0', soft: 6 };
  }
  const k = f.nth ? f.nth - 1 : Math.floor(n / gap),
    since = f.nth ? f.t - f.lastHit : n % gap;
  if (f.nth >= total || late > 0) {
    under.copy(grounded(p.blastW));
    blend(under, grounded(f.nth >= total ? p.blast : p.settle), clamp((since + 1) / 2), out);
    if (since < 14) out.root.y -= 0.08 * Math.exp(-since / 5);
    rest(x, ease(clamp((late / m.recovery - 0.35) / 0.65)));
    return { key: 'super:end', soft: 1.6 };
  }
  // The last one is a long breath before the door gives way.
  if (k === total - 2 && since > 2) {
    under.copy(grounded(p.rapB));
    blend(under, grounded(p.blastW), ease(clamp((since - 2) / 4)), out);
    out.captured = true;
    return { key: 'super:last', soft: 2 };
  }
  out.copy(grounded(k % 2 ? p.rapB : p.rapA));
  out.root.y -= 0.05 * Math.exp(-since / 2);
  out.captured = true;
  out.look = 0.4;
  return { key: `super:${k}`, soft: 2.4 };
}
/** The bell falls. */
function toll({ f, m, p, out }: Play): Cue {
  const go = clamp((f.t - m.startup + 3) / 6);
  blend(fromPose(p.cometW), fromPose(p.comet), go, out);
  about(out, f.t < m.startup ? -200 * clamp(f.t / m.startup) ** 2 : -200 - (f.t - m.startup) * 34);
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'comet', soft: 3 };
}
function rung(x: Play): Cue {
  const { f, m, p, time, out } = x;
  out.copy(grounded(p.drop));
  out.root.y -= 0.1 * Math.exp(-f.t / 5) * Math.cos(f.t * 0.6);
  // she rings along with it
  quake(out, 1, 0.05 * Math.exp(-f.t / 14) * Math.sin(time * 90));
  rest(x, ease(clamp((f.t / (m.startup + m.active + m.recovery) - 0.5) / 0.5)));
  return { key: 'crater', soft: 1.6 };
}
/** Her part in the finale, tick by tick with ./rules.ts. */
function act(x: Scene): Cue {
  const { t, p, time, out } = x;
  if (t < 12) return still(x, p.listen, 'listen', 5);
  if (t < PART) {
    // Up between the knocks, down on each of them.
    const next = KNOCKS.find((n) => n > t - 6) ?? KNOCKS[2],
      d = t - next;
    if (d >= -2) {
      out.copy(fromPose(p.shot));
      out.look = 0;
      return { key: `act:knock${next}`, soft: 1.4 };
    }
    return still(x, p.finaleW, `raise${next}`, 6);
  }
  if (t < PART + 8) return still(x, p.listen, 'hear', 5);
  if (t < LOOSE + 8) {
    const c = still(x, p.point, 'point', 9);
    out.look = 0;
    quake(out, 2, 0.02 * Math.sin(time * 2.4));
    return c;
  }
  return still(x, p.guard, 'cover', 4);
}
/** A hug, a turn and a half on the heel, up and down. */
function grapple({ t, p, time, out }: Scene) {
  through(
    t,
    [
      [0, p.hugW],
      [7, p.hug],
      [31, p.hug],
      [38, p.hoist],
      [46, p.drop],
    ],
    false,
    out,
  );
  const u = clamp((t - 9) / 27);
  if (t < 40) about(out, 720 * u * u * (3 - 2 * u));
  if (t > 8 && t < 32) {
    out.tail = -30;
    quake(out, 1, 0.03 * Math.sin(time * 9));
  }
}
/** How she waits: rolls from foot to foot and listens, the head a little behind the body; now and then she knocks on the air. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const a = T * 1.85,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    late = 0.5 + 0.5 * Math.sin(a - 0.8),
    c = T % 6.8,
    ask = c < 1.1 ? Math.sin((c / 1.1) * Math.PI) ** 0.5 : 0;
  tmp.copy(fromPose(p.standA));
  blend(tmp, fromPose(p.standB), w, out);
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  // The belly swings first, the head comes last and tilts: what was that?
  bend(out, 1, 0, 5 * Math.cos(a));
  bend(out, 3, 5 * Math.sin(a * 0.5 + 1), 9 * Math.sin(a - 1.6) + 12 * ask);
  bend(out, 6, 10 * Math.sin(a - 1.5));
  bend(out, 9, -10 * Math.sin(a - 1.5));
  if (ask) {
    const l = fromPose(p.standA);
    out.q[4].slerp(l.q[4], ask);
    out.q[5].slerp(l.q[5], ask);
    bend(out, 6, 40 * ask * Math.max(0, Math.sin((c - 0.15) * Math.PI * 6))); // knock, knock, knock
  }
  out.root.set(-0.03 + 0.08 * s, -0.23 - 0.04 * Math.abs(s) ** 1.5, 0);
  out.base[0] = 0.46;
  out.base[1] = -0.44;
  out.heel[0] = 20 * Math.max(0, -s - 0.2);
  out.heel[1] = 10 * Math.max(0, s - 0.4);
  out.tail = -8 * Math.sin(a - 1.2);
  out.captured = true;
  out.free = false;
  out.based = 1;
  out.look = 1;
  out.jaw = 0;
  out.squint = 0.12 + 0.4 * ask;
  out.push = out.lift = 0;
  out.foot[0] = out.foot[1] = 0;
  out.plant[0] = out.plant[1] = 1;
}

/** Slow, round and stubborn. What is not said here she shares with the heavy ones. */
export const desman: Manner = {
  ...drake,
  run,
  reach: REACH,
  banner: true,
  // twice with the knuckles, and an ear to the ground
  hail: ({ f, p, out }) => {
    const t = f.t,
      up = ease(clamp(t / 7)) * (1 - ease(clamp((t - 24) / 7))),
      hit = Math.max(clamp(1 - Math.abs(t - 8) / 3), clamp(1 - Math.abs(t - 14) / 3)),
      hear = ease(clamp((t - 17) / 4)) * (1 - ease(clamp((t - 25) / 6)));
    blend(fromPose(p.idle), fromPose(p.shotW), up, out);
    under.copy(out);
    blend(under, fromPose(p.shot), hit * up, out);
    bend(out, 3, -10 * hear, 26 * hear);
    out.look = 0;
    out.jaw = 0;
    return { key: 'hail', soft: 3 };
  },
  poses,
  stance,
  act,
  grapple,
  feet: [0.46, -0.44, 0],
  strikes: {},
  other: swing,
  /** Short arms, so the whole trunk turns to lend them length. */
  school: { hips: 20, chest: 22, cover: 0.7, sink: 0.05, home: 7 },
  limb: {
    light: 'armR',
    light2: 'armL',
    heavy: 'armR',
    low: 'armR',
    lift: 'body',
    sweep: 'body',
    airLight: 'armR',
    crown: 'body',
    elbow: 'armR',
    butt: 'body',
    stamp: 'legR',
    tail: 'body',
    blast: 'body',
  },
  moves: {
    crown: crown(false),
    elbow: link(0.06),
    butt: link(0.09),
    stamp: link(0.07),
    blast: link(0.08),
    sweep: drake.moves.sweep,
    tail: drake.moves.tail,
    shot: rap,
    trick: rap,
    rush: plunge,
    rise: clap,
    dive: flop,
    lunge: slide,
    super: seven,
    comet: toll,
    crater: rung,
    finale: opening({
      coil: (x, go) => {
        const { p, out } = x;
        under.copy(grounded(p.finaleW));
        tmp.copy(grounded(p.shot));
        blend(under, tmp, go ** 2, out);
        out.captured = true;
        tremble(x);
      },
      strike: ({ p, out }) => {
        out.copy(grounded(p.shot));
        out.captured = true;
        out.look = 0;
      },
      landed: 'point',
      missed: 'settle',
    }),
  },
  release: {
    pose: (_u, p, out) => {
      layer.copy(grounded(p.drop));
      out.copy(layer);
    },
    from: 0.26,
  },
  mass: 0.76,
  settle: { after: 6, over: 18, dip: 0.12, until: 24 },
  crouch: { rate: 1.8, sway: 0.06, tail: -6 },
  guard: [0.46, -0.44, 0],
  fall: { time: 9, again: true, limp: 0.4, breath: 3, rock: 5, hop: 0.09 },
  // Both hands talk, she cannot help it.
  speaks: {
    hold: [
      [4, 6, 4],
      [5, 16],
      [7, 6, 4],
      [8, 18],
    ],
    beat: [
      [4, 6, 8],
      [5, 14],
      [7, 9, 8],
      [8, 18],
      [9, -18],
    ],
    head: [0, 6, -6],
    nod: 8,
  },
  // A shy bow, a paw over the nose, and then three knocks on nothing.
  taunt: ({ f, p, out }) => {
    const t = f.t,
      up = ease(clamp((t - 8) / 10)) * (1 - ease(clamp((t - 48) / 10)));
    blend(fromPose(p.guard), fromPose(p.shotW), up, out);
    bend(out, 7, -34 * up * Math.max(0, Math.sin(((t - 18) / 10) * Math.PI)));
    bend(out, 3, 0, 14 * up);
    out.look = 0.4;
    out.jaw = -10 * up;
    return { key: 'taunt', soft: 9 };
  },
  // Hides her face, looks out, is glad after all.
  win: ({ f, p, time, out }) => {
    const glad = ease(clamp((f.t - 26) / 18));
    blend(fromPose(p.guard), fromPose(p.rise2), glad * (0.86 + 0.14 * Math.sin(time * 7)), out);
    roll(glad * 3 * Math.sin(time * 3.5), out);
    out.squint = 1 - glad * 0.4;
    out.jaw = -24 * glad;
    return { key: 'win', soft: 14 };
  },
};
