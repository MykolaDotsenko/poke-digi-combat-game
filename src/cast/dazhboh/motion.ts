import { bend, blend, clamp, ease, fromPose, grounded, quake, through, tmp, twist, under, type Shape } from '../../render/body';
import type { Cue, Manner, Play, Scene } from '../../render/manner';
import { strider } from '../../render/strider';
import { opening, rest, still, tremble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { god, swing } from '../../kin/god/motion';
import { poses } from './poses';
import { BASH, DOWN, NOON, TOSS, TURN } from './rules';

/** How he waits: he does not, he dances on the spot. Light from toe to toe, and every few breaths the spear runs once round his hand. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const a = T * 2.7,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    late = 0.5 + 0.5 * Math.sin(a - 0.8),
    hop = Math.abs(Math.cos(a)),
    c = T % 7.4,
    spin = c < 0.9 ? Math.sin((c / 0.9) * Math.PI) ** 0.8 : 0;
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  tmp.copy(A);
  blend(tmp, B, w, out);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  bend(out, 3, 2 * Math.sin(a - 1.1), 4 * Math.cos(a * 0.5));
  // the point draws a small circle around its mark
  bend(out, 6, 6 * Math.sin(a - 1.4) + 24 * spin, 5 * Math.cos(a - 1.4));
  bend(out, 5, 10 * spin);
  // and the shield breathes with him
  bend(out, 7, 4 * Math.sin(a - 0.5));
  twist(out, 2, 3 * Math.sin(a * 0.5));
  out.root.set(-0.02 + 0.07 * s, -0.045 + 0.028 * hop, 0);
  out.base[0] = 0.36;
  out.base[1] = -0.34;
  out.heel[0] = 9 + 15 * Math.max(0, -s);
  out.heel[1] = 20 + 12 * Math.max(0, s);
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
/** The shield comes from behind the hip, stops dead at arm's length, and the light goes on without it. */
const mirror =
  (id: 'shot' | 'trick') =>
  (x: Play): Cue => {
    const { f, m, p, stance, time, out } = x,
      after = f.t - m.startup,
      wind = m.startup - 4;
    if (f.t < wind) {
      stance();
      under.copy(out);
      blend(under, grounded(p[id + 'W']), ease(clamp(f.t / wind)) * 1.03, out);
      quake(out, 2, 0.008 * Math.sin(time * 60) * clamp(f.t / wind));
    } else {
      under.copy(grounded(p[id + 'W']));
      blend(under, grounded(p[id]), clamp((f.t - wind) / 4) ** 2 + (after > 0 ? 0.08 * Math.sin(clamp(after / 9) * Math.PI) : 0), out);
      if (id === 'trick' && after >= 0) bend(out, 9, 9 * Math.sin(after * 0.9), 9 * Math.cos(after * 0.9));
    }
    rest(x, ease(clamp((after / (m.active + m.recovery) - 0.45) / 0.55)));
    return { key: id, soft: 4 };
  };
/** Behind the shield, on quick small steps. */
function charge(x: Play): Cue {
  const c = god.moves.rush(x),
    { f, m, p, out } = x,
    late = f.t - m.startup - m.active;
  if (f.t >= m.startup - 2 && late <= 0) {
    const q = grounded(p.rush);
    for (let i = 1; i < 10; i++) out.q[i].slerp(q.q[i], 0.85);
  }
  return c;
}
/** He is a man until the horse has reared; and a man again when it has stopped. */
function run(x: Play): Cue {
  const { f, m, p, out } = x,
    late = f.t - m.startup - m.active;
  if (late < 0) return god.moves.super(x);
  out.copy(grounded(p.skid));
  out.root.y -= 0.08 * Math.exp(-late / 5);
  rest(x, ease(clamp((late / m.recovery - 0.55) / 0.45)));
  return { key: 'super:home', soft: 2 };
}
/** His part in the finale, tick by tick with ./rules.ts. Between TURN and MAN there is a horse. */
function act(x: Scene): Cue {
  const { t, p, time, out } = x;
  if (t < BASH - 4) return still(x, p.elbowW, 'coil', 4);
  if (t < TOSS - 8) return still(x, p.elbow, 'bash', 1.6);
  if (t < TOSS - 2) return still(x, p.tossW, 'low', 3);
  if (t < TURN) return still(x, p.tossUp, 'toss', 1.8);
  if (t < NOON - 3) return still(x, p.roar, 'call', 4);
  if (t < DOWN - 5) {
    const c = still(x, p.roar, 'noon', 3);
    quake(out, 1, 0.012 * Math.sin(time * 50));
    return c;
  }
  return still(x, p.verdict, 'verdict', 1.6);
}
function grapple({ t, p, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.gUnder],
      [15, p.gUnder],
      [23, p.gOver],
      [30, p.gOver],
      [37, p.gShow],
      [45, p.gShow],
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
  // like somebody who sees friends at the other end of the field
  run: strider({ lean: 9, roll: 6, carry: (out, b) => bend(out, 3, 5, 7 * b) }),
  reach: 2.8,
  hail: ({ f, p, time, out }) => {
    const u = ease(clamp(f.t / 8)) * (1 - ease(clamp((f.t - 24) / 7))),
      ha = f.t > 10 && f.t < 27 ? Math.abs(Math.sin(time * 17)) : 0;
    blend(fromPose(p.idle), fromPose(p.roar), u, out);
    bend(out, 2, 7 * u - 6 * ha * u);
    bend(out, 3, 12 * u - 5 * ha * u);
    out.root.y += 0.03 * ha * u;
    out.jaw = (-14 - 20 * ha) * u;
    out.look = 0;
    return { key: 'hail', soft: 4 };
  },
  feet: [0.36, -0.34, 20],
  limb: {
    ...god.limb,
    light: 'armL',
    lift: 'armL',
    elbow: 'armL',
    shot: 'armL',
    trick: 'armL',
  },
  other: swing,
  moves: {
    ...god.moves,
    shot: mirror('shot'),
    trick: mirror('trick'),
    rush: charge,
    super: run,
    finale: opening({
      coil: (x, go) => {
        const { p, out } = x;
        under.copy(grounded(p.elbowW));
        tmp.copy(grounded(p.rush));
        blend(under, tmp, go ** 2, out);
        out.captured = true;
        tremble(x);
      },
      strike: ({ p, out }) => {
        out.copy(grounded(p.elbow));
        out.captured = true;
        out.look = 0;
      },
      landed: 'roar',
      missed: 'skid',
      roar: true,
    }),
  },
  mass: 1.05,
  settle: { after: 4, over: 14, dip: 0.09, until: 18 },
  crouch: { rate: 2.8, sway: 0.05, tail: 0 },
  guard: [0.38, -0.38, 14],
  release: { pose: (_u, p, out) => void out.copy(grounded(p.gShow)), from: 0.3 },
  // Everything he says is good news for somebody: chin up, the arm goes out to all of them.
  speaks: {
    hold: [
      [4, -30, 30],
      [5, -22],
      [7, 8, 14],
      [8, 8],
    ],
    beat: [
      [7, 12, 16],
      [8, 12],
      [9, -14],
    ],
    head: [-4, 8, 4],
    nod: 7,
  },
  // Throws the spear up, catches it without looking, and bows, in case somebody missed it.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      up = ease(clamp((t - 4) / 9)) * (1 - ease(clamp((t - 34) / 9))),
      bow = ease(clamp((t - 38) / 9)) * (1 - ease(clamp((t - 66) / 10)));
    blend(fromPose(p.idle), fromPose(p.roar), up, out);
    if (bow) {
      under.copy(out);
      blend(under, fromPose(p.bow), bow, out);
    }
    bend(out, 6, 30 * up * Math.sin(time * 11));
    out.look = 1 - 0.7 * Math.max(up, bow);
    out.jaw = -26 * up;
    return { key: 'taunt', soft: 8 };
  },
  win: ({ f, p, time, out }) => {
    const glad = ease(clamp((f.t - 8) / 14));
    blend(fromPose(p.idle), fromPose(p.roar), glad * (0.96 + 0.04 * Math.sin(time * 6)), out);
    bend(out, 6, 10 * glad * Math.sin(time * 6));
    bend(out, 3, 0, 14 * glad * Math.sin(time * 1.3));
    out.jaw = -20 * glad - 6 * glad * Math.sin(time * 6);
    out.look = 0.2;
    return { key: 'win', soft: 12 };
  },
} satisfies Partial<Manner>;
