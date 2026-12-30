import { bend, blend, clamp, ease, fromPose, grounded, quake, through, tmp, twist, under, type Shape } from '../../render/body';
import type { Cue, Manner, Play, Scene } from '../../render/manner';
import { alight, crown, link, opening, rest, still, tremble } from '../../render/moves';
import { strider } from '../../render/strider';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { swing } from '../god/motion';
import { drake } from '../drake/motion';
import { poses } from './poses';
import { HOLD, MEET, TOSS, WAIT } from './rules';

const flies = (out: Shape) => {
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
};
/** One bound of the gallop is a whole turn of `a`: gathered, stretched, gathered. */
function gallop(p: Poses, a: number, out: Shape) {
  const u = 0.5 + 0.5 * Math.sin(a);
  blend(fromPose(p.gallopA), fromPose(p.gallopB), ease(u), out);
  out.lift += 0.13 * Math.max(0, Math.cos(a));
  bend(out, 0, 9 * Math.cos(a));
  flies(out);
}
/** How he waits: the whole weight goes over from one foot to the other, slowly; the paws hang, and the nose says yes to something. */
function stance(f: Fighter, p: Poses, T: number, out: Shape) {
  const hot = 1 + 0.5 * clamp(1.4 - f.hp / 420),
    a = T * 1.45 * hot,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    late = 0.5 + 0.5 * Math.sin(a - 1),
    c = T % 8.3,
    nose = c < 1.4 ? Math.sin((c / 1.4) * Math.PI) ** 0.7 : 0;
  tmp.copy(fromPose(p.standA));
  blend(tmp, fromPose(p.standB), w, out);
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  // breath, felt all the way up
  bend(out, 1, 1.8 * Math.sin(T * 1.9));
  bend(out, 2, 2.6 * Math.sin(T * 1.9 - 0.5));
  bend(out, 3, 9 * nose + 2 * Math.sin(T * 1.9 - 1), 3 * Math.sin(a - 0.6));
  if (nose) bend(out, 3, 2 * nose * Math.sin(T * 17));
  bend(out, 6, 8 * Math.sin(a - 1.6));
  bend(out, 9, -8 * Math.sin(a - 1.6));
  out.root.set(-0.05 + 0.12 * s, -0.1 - 0.035 * Math.abs(s) ** 1.6, 0);
  out.base[0] = 0.5;
  out.base[1] = -0.44;
  out.heel[0] = 16 * Math.max(0, -s - 0.2);
  out.heel[1] = 14 * Math.max(0, s - 0.3);
  out.captured = true;
  out.free = false;
  out.based = 1;
  out.look = 1 - 0.6 * nose;
  out.jaw = -5 * clamp(hot - 1.2);
  out.squint = 0;
  out.push = out.lift = 0;
  out.foot[0] = out.foot[1] = 0;
  out.plant[0] = out.plant[1] = 1;
}
/** He sits down, tucks his nose under his paw, and that was that. If nobody comes, he yawns. */
function den(x: Play): Cue {
  const { f, m, p, time, out } = x,
    down = ease(clamp(f.t / m.startup)),
    late = f.t - m.startup - m.active;
  if (late < 0) {
    x.stance();
    under.copy(out);
    blend(under, grounded(p.den), down, out);
    out.root.y += down * (0.3 - 0.02 * Math.sin(time * 3.1));
    bend(out, 2, 2.4 * down * Math.sin(time * 3.1));
    out.captured = true;
    out.free = false;
    out.look = 0;
    out.squint = down;
    return { key: 'trick', soft: 4 };
  }
  blend(grounded(p.den), grounded(p.yawn), ease(clamp(late / 10)), out);
  rest(x, ease(clamp((late / m.recovery - 0.7) / 0.3)));
  return { key: 'trick:yawn', soft: 4 };
}
/** Up with everything he has. */
function wake(x: Play): Cue {
  const { f, m, p, time, out } = x,
    go = clamp((f.t - m.startup + 5) / 5) ** 1.8,
    after = f.t - m.startup;
  blend(grounded(p.wakeW), grounded(p.wake), go + (after > 0 ? 0.1 * Math.sin(clamp(after / 9) * Math.PI) : 0), out);
  if (after > 0) quake(out, 3, 0.03 * Math.exp(-after / 9) * Math.sin(time * 56));
  rest(x, ease(clamp((after - m.active - 6) / (m.recovery - 6))));
  return { key: 'wake', soft: 3 };
}
/** Up on his hind legs. He was up before; now one sees it. */
function tower(x: Play): Cue {
  const { f, m, p, time, out } = x,
    after = f.t - m.startup,
    go = clamp((after + 4) / 4) ** 1.7;
  under.copy(grounded(p.riseW));
  blend(under, grounded(p.rise2), go, out);
  if (after < -4) {
    x.stance();
    tmp.copy(out);
    under.copy(tmp);
    blend(under, grounded(p.riseW), ease(clamp(f.t / (m.startup - 5))), out);
  } else if (after > 0) quake(out, 2, 0.02 * Math.exp(-after / 10) * Math.sin(time * 50));
  if (after > m.active + 2) {
    // and down again on all of it
    under.copy(out);
    blend(under, grounded(p.settle), ease(clamp((after - m.active - 2) / 7)), out);
  }
  rest(x, ease(clamp((after / (m.active + m.recovery) - 0.55) / 0.45)));
  return { key: 'rise', soft: 4 };
}
/** Everything spread, and the floor knows it before he is there. */
function flop(x: Play): Cue {
  const { f, m, p, time, out } = x;
  if (f.t >= m.startup + m.active && f.y === 0) return alight(x, p.flop);
  blend(fromPose(p.diveW), fromPose(p.dive), ease(clamp((f.t - m.startup * 0.5) / 5)), out);
  quake(out, 1, 0.02 * Math.sin(time * 34));
  flies(out);
  return { key: f.move!, soft: 3 };
}
const landed = (x: Play): Cue => {
  const { f, m, p, out } = x;
  out.copy(grounded(p.flop));
  out.root.y -= 0.1 * Math.exp(-f.t / 4) * Math.cos(f.t * 0.6);
  rest(x, ease(clamp((f.t / (m.startup + m.active + m.recovery) - 0.5) / 0.5)));
  return { key: 'crater', soft: 1.8 };
};
/** On all fours in three bounds, and the last one is somebody. */
function charge(x: Play): Cue {
  const { f, m, p, out } = x,
    late = f.t - m.startup - m.active;
  if (late <= 0 && !f.touched) {
    gallop(p, f.t * 0.62 - 1.2, out);
    if (f.t < 3) {
      under.copy(out);
      x.stance();
      tmp.copy(out);
      blend(tmp, under, f.t / 3, out);
      flies(out);
    }
    return { key: 'lunge', soft: 2.4 };
  }
  out.copy(grounded(f.touched ? p.lunge : p.settle));
  rest(x, ease(clamp((late / m.recovery - 0.45) / 0.55)));
  return { key: 'lunge:end', soft: 3 };
}
/** Up to the sky and down to the roots, as often as it takes. */
function pound(x: Play): Cue {
  const { f, m, p, time, out } = x,
    after = f.t - m.startup;
  if (after < 0) {
    x.stance();
    under.copy(out);
    blend(under, grounded(p.superW), ease(clamp(f.t / (m.startup - 5))), out);
    if (after > -5) {
      under.copy(grounded(p.superW));
      blend(under, grounded(p.pound), clamp((after + 5) / 5) ** 2, out);
    }
    out.captured = true;
    tremble(x);
    return { key: 'super', soft: 4 };
  }
  const every = m.multi?.[1] ?? 9,
    u = (after % every) / every,
    last = after >= m.active;
  if (!last) {
    under.copy(grounded(p.pound));
    blend(under, grounded(p.superW), 0.62 * Math.sin(clamp(u * 1.05) * Math.PI) ** 1.3, out);
    twist(out, 2, 10 * (Math.floor(after / every) % 2 ? 1 : -1) * Math.sin(u * Math.PI));
  } else out.copy(grounded(p.pound));
  out.root.y -= 0.05 * Math.exp(-(after % every) / 2);
  quake(out, 2, 0.014 * Math.sin(time * 44));
  rest(x, ease(clamp(((after - m.active) / m.recovery - 0.4) / 0.6)));
  return { key: 'super:go', soft: 2 };
}
/** His part in the finale, tick by tick with ./rules.ts. */
function act(x: Scene): Cue {
  const { t, p, time, out } = x;
  if (t < HOLD) return still(x, p.hugA, 'open', 2.4);
  if (t < TOSS - 7) {
    const c = still(x, p.hugC, 'hug', 3);
    quake(out, 1, 0.016 * Math.sin(time * 40));
    return c;
  }
  if (t < TOSS) return still(x, p.tossW, 'coil', 2.4);
  if (t < TOSS + 14) return still(x, p.tossed, 'toss', 1.6);
  if (t < WAIT) {
    const c = still(x, p.lookUp, 'watch', 7);
    bend(out, 3, 3 * Math.sin(t * 0.3), 4 * Math.sin(t * 0.19));
    return c;
  }
  if (t < MEET - 4) return still(x, p.meetW, 'wait', 8);
  if (t < MEET + 5) return still(x, p.crown, 'down', 1.6);
  return still(x, p.pound, 'deep', 4);
}
/** Into his arms, and three times a little tighter. */
function grapple({ t, p, time, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.hugA],
      [12, p.hugC],
      [17, p.hugB],
      [21, p.hugC],
      [26, p.hugB],
      [30, p.hugC],
      [38, p.hugB],
      [46, p.topple],
    ],
    false,
    out,
  );
  if (t > 9 && t < 38) quake(out, 1, 0.014 * Math.sin(time * 46));
}
const runs = strider({
  lean: 16,
  sink: 0.08,
  roll: 13,
  nod: 7,
  carry: (out) => {
    bend(out, 4, 6, 16);
    bend(out, 7, 6, -16);
  },
});

/** Heavy and soft at once: he never hurries, and he is always already there. */
export const bear: Manner = {
  ...drake,
  poses,
  stance,
  act,
  grapple,
  dash: ({ f, p, stance: home, out }) => {
    // a hurry on four legs, for as long as it lasts
    gallop(p, f.t * 0.5 - 1, out);
    const slow = ease(clamp((f.t - 9) / 6));
    if (slow > 0) {
      under.copy(out);
      home();
      tmp.copy(out);
      blend(under, tmp, slow, out);
      out.free = slow < 0.5;
      out.captured = slow >= 0.5;
    }
    return { key: 'dash', soft: 3 };
  },
  feet: [0.52, -0.48, 6],
  strikes: {
    light: { clip: 'jabK', from: 10, to: 30, travel: 0.6 },
    light2: { clip: 'crossK', from: 3, to: 34, travel: 0.8 },
    airLight: { clip: 'crossK', from: 2, to: 32, travel: 0 },
  },
  other: (x) => (['light', 'light2', 'airLight'].includes(x.f.move!) ? undefined : swing(x)),
  /** The whole weight behind an open paw. */
  school: { hips: 22, chest: 15, cover: 0.6, sink: 0.08, home: 10, screw: 40 },
  limb: {
    light: 'armL',
    light2: 'armR',
    low: 'armR',
    heavy: 'armR',
    sweep: 'armR',
    lift: 'body',
    rush: 'body',
    rise: 'body',
    airLight: 'armR',
    airHeavy: 'armR',
    crown: 'body',
    lunge: 'body',
    cuff: 'armR',
    bump: 'body',
    stamp: 'legR',
    clap: 'body',
    wake: 'body',
    trick: 'body',
  },
  moves: {
    crown: crown(false),
    cuff: link(0.05),
    bump: link(0.06),
    stamp: link(0.07),
    clap: link(0.08),
    trick: den,
    wake,
    lunge: charge,
    super: pound,
    comet: flop,
    crater: landed,
    dive: flop,
    rise: tower,
    rush: drake.moves.rush,
    finale: opening({
      coil: (x, go) => {
        blend(grounded(x.p.finaleW), grounded(x.p.hugA), go ** 2, x.out);
        x.out.captured = true;
        tremble(x);
      },
      strike: ({ f, p, out }) => {
        gallop(p, f.t * 0.6, out);
      },
      landed: 'finale',
      missed: 'settle',
      roar: true,
    }),
  },
  release: { pose: (_u, p, out) => void out.copy(grounded(p.topple)), from: 0.3 },
  run: runs,
  reach: 2.2,
  // up on his hind legs, nose to the sky, and a hum so low that the hive on his belt joins in
  hail: ({ f, p, time, out }) => {
    const deep = ease(clamp(f.t / 9)),
      go = clamp((f.t - 11) / 3),
      home = ease(clamp((f.t - 24) / 7));
    blend(fromPose(p.idle), fromPose(p.riseW), deep * (1 - go), out);
    under.copy(out);
    blend(under, fromPose(p.rise2), go * (1 - home), out);
    if (go && !home) quake(out, 2, 0.014 * Math.sin(time * 44));
    out.jaw = -13 * go * (1 - home);
    out.squint = go * (1 - home);
    out.look = 0;
    return { key: f.t < 12 ? 'breath' : 'hum', soft: 4 };
  },
  mass: 0.8,
  settle: { after: 5, over: 18, dip: 0.12, until: 23 },
  low: { sink: 0.24, chest: 16 },
  crouch: { rate: 1.8, sway: 0.05, tail: 0 },
  guard: [0.52, -0.48, 4],
  // One heavy paw comes along with the words, late.
  speaks: {
    after: 26,
    hold: [
      [7, 10, 4],
      [8, 34],
    ],
    beat: [
      [7, 8, 4],
      [8, 20],
      [9, 10],
    ],
    head: [4, 6, 5],
    nod: 5,
    feet: [0.28, -0.24],
  },
  // He scratches his side against nothing in particular, and then he stands up.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      up = ease(clamp((t - 30) / 12)) * (1 - ease(clamp((t - 74) / 14))),
      itch = ease(clamp((t - 3) / 8)) * (1 - ease(clamp((t - 24) / 8)));
    blend(fromPose(p.idle), fromPose(p.standB), itch, out);
    bend(out, 1, 0, 7 * itch * Math.sin(t * 0.55));
    bend(out, 2, 0, 8 * itch * Math.sin(t * 0.55 - 0.6));
    if (up) {
      under.copy(out);
      blend(under, fromPose(p.rise2), up, out);
      quake(out, 2, 0.02 * up * Math.sin(time * 50));
    }
    out.jaw = -46 * up;
    out.look = 1 - up;
    return { key: 'taunt', soft: 8 };
  },
  // Sits down where he stands and looks at the sky, as after a day's work.
  win: ({ f, p, time, out }) => {
    const down = ease(clamp((f.t - 40) / 26));
    blend(fromPose(p.idle), fromPose(p.finale), ease(clamp(f.t / 12)) * (1 - down), out);
    if (down) {
      under.copy(out);
      blend(under, fromPose(p.lookUp), down, out);
    }
    bend(out, 2, 2 * Math.sin(time * 1.9));
    bend(out, 3, 2 * Math.sin(time * 1.1), 4 * down * Math.sin(time * 0.7));
    out.jaw = -40 * (1 - down) * ease(clamp(f.t / 12)) - 6 * down;
    return { key: 'win', soft: 12 };
  },
};
