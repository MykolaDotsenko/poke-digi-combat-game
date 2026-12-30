import { bend, blend, clamp, ease, fromPose, grounded, quake, through, tmp, twist, under, type Shape } from '../../render/body';
import type { Cue, Manner, Play, Scene } from '../../render/manner';
import { strider } from '../../render/strider';
import { opening, rest, still, tremble } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { god } from '../../kin/god/motion';
import { poses } from './poses';
import { DOWN, PLANT, TURN } from './rules';

/** How he waits: like somebody who came to watch. The weight goes from leg to staff and back, and the free hand is always at the beard. */
function stance(_f: Fighter, p: Poses, T: number, out: Shape) {
  const a = T * 1.42,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    late = 0.5 + 0.5 * Math.sin(a - 0.9),
    c = T % 9.6,
    tap = c > 6 && c < 6.9 ? Math.abs(Math.sin(((c - 6) / 0.9) * Math.PI * 2)) : 0,
    comb = Math.sin(T * 2.3);
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  tmp.copy(A);
  blend(tmp, B, w, out);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  // the staff stays on its place while the man moves around it
  bend(out, 4, 4 * s - 5 * tap);
  bend(out, 6, -7 * s + 3 * tap);
  bend(out, 3, 2 * Math.sin(a - 1.2), 4 * Math.cos(a * 0.5));
  // combing the beard with two fingers
  bend(out, 7, 5 * comb);
  bend(out, 8, -11 * comb);
  twist(out, 2, 2 * Math.sin(a * 0.5));
  out.root.set(-0.02 + 0.06 * s, -0.06 - 0.02 * Math.abs(s), 0);
  out.base[0] = 0.32;
  out.base[1] = -0.32;
  out.heel[0] = 10 * Math.max(0, -s - 0.3);
  out.heel[1] = 10 + 6 * Math.max(0, s);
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
/** The staff goes into the floor, or the palm comes up: slowly, and then the floor does the hurrying. */
const plant =
  (id: 'shot' | 'trick') =>
  (x: Play): Cue => {
    const { f, m, p, stance, time, out } = x,
      after = f.t - m.startup,
      wind = m.startup - (id === 'shot' ? 5 : 10);
    if (f.t < wind) {
      stance();
      under.copy(out);
      blend(under, grounded(p[id + 'W']), ease(clamp(f.t / wind)), out);
    } else {
      under.copy(grounded(p[id + 'W']));
      const u = clamp((f.t - wind) / (m.startup - wind));
      blend(under, grounded(p[id]), id === 'shot' ? u ** 2.4 : ease(u), out);
      if (after >= 0) out.root.y -= 0.05 * Math.exp(-after / 4) * Math.cos(after * 0.6);
      if (id === 'trick') quake(out, 1, 0.01 * Math.sin(time * 40));
    }
    rest(x, ease(clamp((after / (m.active + m.recovery) - 0.4) / 0.6)));
    return { key: id, soft: 5 };
  };
/** His part in the finale, tick by tick with ./rules.ts. After TURN there is a bear on the screen. */
function act(x: Scene): Cue {
  const { t, p } = x;
  if (t < PLANT - 3) return still(x, p.shotW, 'raise', 5);
  if (t < PLANT + 14) return still(x, p.shot, 'plant', 1.6);
  if (t < TURN) return still(x, p.trick, 'call', 7);
  return still(x, t < DOWN ? p.superW : p.rests, 'gone', 4);
}
function grapple({ t, p, time, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.gCatch],
      [16, p.gHaul],
      [24, p.gHaul],
      [32, p.gOver],
      [39, p.rests],
      [45, p.rests],
    ],
    false,
    out,
  );
  if (t > 14 && t < 26) quake(out, 1, 0.014 * Math.sin(time * 48));
}

export default {
  poses,
  stance,
  act,
  grapple,
  // the woods are full of his: he leans on the staff and calls them home by the hand
  run: strider({ lean: 24, sink: 0.07, roll: 8, nod: 7 }),
  reach: 2.4,
  hail: ({ f, p, time, out }) => {
    const u = ease(clamp(f.t / 9)) * (1 - ease(clamp((f.t - 24) / 7))),
      go = f.t > 11 && f.t < 26 ? 1 : 0;
    blend(fromPose(p.idle), fromPose(p.roar), u, out);
    bend(out, 7, 52 * u);
    bend(out, 8, 58 * u);
    bend(out, 2, 6 * u + 1.6 * go * Math.sin(time * 40));
    out.jaw = -34 * go * u;
    out.look = 0;
    return { key: 'hail', soft: 4 };
  },
  feet: [0.34, -0.34, 10],
  moves: {
    ...god.moves,
    shot: plant('shot'),
    trick: plant('trick'),
    finale: opening({
      coil: (x, go) => {
        const { p, out } = x;
        under.copy(grounded(p.shotW));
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
      landed: 'rests',
      missed: 'skid',
      roar: false,
    }),
  },
  mass: 0.8,
  settle: { after: 6, over: 18, dip: 0.12, until: 24 },
  crouch: { rate: 1.6, sway: 0.04, tail: 0 },
  guard: [0.38, -0.38, 8],
  release: { pose: (_u, p, out) => void out.copy(grounded(p.rests)), from: 0.3 },
  // One hand on the staff, the other one counts what he is not going to explain.
  speaks: {
    hold: [
      [4, 12, 8],
      [5, 50],
      [7, -8, 12],
    ],
    beat: [
      [4, 8],
      [5, 26],
      [6, -22],
    ],
    head: [3, 6, 6],
    nod: 4,
  },
  // Leans on the staff, raises one finger, asks; nobody knows; he is delighted.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      lean = ease(clamp((t - 4) / 12)) * (1 - ease(clamp((t - 66) / 10))),
      ask = ease(clamp((t - 18) / 8)) * (1 - ease(clamp((t - 46) / 8))),
      ha = ease(clamp((t - 48) / 5)) * (1 - ease(clamp((t - 64) / 8)));
    blend(fromPose(p.idle), fromPose(p.rests), lean, out);
    bend(out, 7, 34 * ask);
    bend(out, 8, 36 * ask);
    bend(out, 9, 8 * ask * Math.sin(time * 8));
    bend(out, 3, 6 * ask + 10 * ha, 10 * ask);
    bend(out, 2, 5 * ha * Math.abs(Math.sin(time * 14)));
    out.look = 1 - 0.4 * lean;
    out.jaw = -10 * ask * Math.abs(Math.sin(time * 9)) - 26 * ha;
    return { key: 'taunt', soft: 9 };
  },
  win: ({ f, p, time, out }) => {
    const glad = ease(clamp((f.t - 10) / 18));
    blend(fromPose(p.idle), fromPose(p.rests), glad, out);
    bend(out, 2, 2.4 * glad * Math.sin(time * 9));
    bend(out, 3, 5 * glad * Math.sin(time * 2.2), 8 * glad * Math.sin(time * 1.1));
    out.jaw = -12 * glad * (0.6 + 0.4 * Math.sin(time * 9));
    out.look = 0.5;
    return { key: 'win', soft: 14 };
  },
} satisfies Partial<Manner>;
