import { bend, blend, clamp, ease, fromPose, grounded, quake, through, tmp, twist, under, type Shape } from '../../render/body';
import type { Cue, Manner, Play, Scene } from '../../render/manner';
import { strider } from '../../render/strider';
import { rest, still } from '../../render/moves';
import type { Poses } from '../../render/poses';
import type { Fighter } from '../../sim/types';
import { god, swing } from '../../kin/god/motion';
import { poses } from './poses';
import { BLOWS, MAN, SEAL, TURN } from './rules';

/** How he waits: like bellows. The chest fills slowly and empties slower, and the hammer on the shoulder is weighed again and again. */
function stance(f: Fighter, p: Poses, T: number, out: Shape) {
  const a = T * 1.55,
    s = Math.sin(a),
    w = 0.5 + 0.5 * s,
    late = 0.5 + 0.5 * Math.sin(a - 0.9),
    air = Math.sin(T * 2.05),
    c = T % 6.6,
    // the hammer jumps on the shoulder, and the shoulder takes it
    toss = c < 0.7 ? Math.sin((c / 0.7) * Math.PI) : 0;
  const A = fromPose(p.standA),
    B = fromPose(p.standB);
  tmp.copy(A);
  blend(tmp, B, w, out);
  for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
  bend(out, 2, 4 * air);
  bend(out, 1, 2 * air);
  bend(out, 3, -3 * air, 2.5 * Math.cos(a));
  bend(out, 4, 9 * toss);
  bend(out, 5, -16 * toss);
  bend(out, 8, 7 * Math.sin(a - 1.4));
  twist(out, 2, 2 * Math.sin(a * 0.5));
  // a hot hammer is held away from the ear
  if (f.heat) bend(out, 5, -9 * f.heat);
  out.root.set(-0.02 + 0.07 * s, -0.09 + 0.012 * air - 0.03 * toss, 0);
  out.base[0] = 0.42;
  out.base[1] = -0.4;
  out.heel[0] = 8 * Math.max(0, -s - 0.4);
  out.heel[1] = 8 + 6 * Math.max(0, s);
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
/** Up, a breath, down; the hammer jumps back off the anvil once, by itself, as they all do. */
function anvil(x: Play): Cue {
  const c = swing(x),
    after = x.f.t - x.m.startup;
  if (after > 1 && after < 13) {
    const hop = Math.abs(Math.sin((after - 1) * 0.42)) * Math.exp(-after / 7);
    bend(x.out, 4, 24 * hop);
    bend(x.out, 6, 30 * hop);
  }
  return c;
}
/** A man until the hammer has met the floor; a man again when the falcon has had enough of the ring. */
function gone(x: Play): Cue {
  const { f, m, p, stance, time, out } = x,
    late = f.t - m.startup - m.active,
    down = m.startup - 5;
  if (late >= 0) {
    out.copy(grounded(p.settle));
    out.root.y -= 0.08 * Math.exp(-late / 5);
    rest(x, ease(clamp((late / m.recovery - 0.35) / 0.65)));
    return { key: 'super:home', soft: 2 };
  }
  if (f.t < down) {
    stance();
    under.copy(out);
    blend(under, grounded(p.superW), ease(clamp(f.t / (down - 1))), out);
    out.captured = true;
    quake(out, 1, 0.012 * Math.sin(time * 60));
    return { key: 'super', soft: 3 };
  }
  under.copy(grounded(p.superW));
  blend(under, grounded(p.pound), clamp((f.t - down) / 3) ** 1.8, out);
  out.captured = true;
  return { key: 'super:hit', soft: 1.4 };
}
/** His part in the finale, tick by tick with ./rules.ts. Between TURN and MAN there is a falcon. */
function act(x: Scene): Cue {
  const { t, p, time, out } = x,
    [a, b] = BLOWS;
  if (t < a - 3) return still(x, p.heavyW, 'raise', 5);
  if (t < a + 5) return still(x, p.heavy, 'strike', 1.6);
  if (t < b - 3) return still(x, p.liftW, 'low', 3);
  if (t < b + 6) return still(x, p.toss, 'toss', 1.6);
  if (t < TURN) return still(x, p.superW, 'gather', 4);
  if (t < MAN) return still(x, p.cometW, 'fly', 2);
  blend(fromPose(p.cometW), fromPose(p.comet), clamp((t - SEAL + 6) / 6) ** 2, out);
  if (t < SEAL - 5) quake(out, 1, 0.02 * Math.sin(time * 62));
  out.free = true;
  out.captured = false;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'act:fall', soft: 2 };
}
function grapple({ t, p, time, out }: Scene) {
  through(
    t,
    [
      [0, p.grab],
      [8, p.gScoop],
      [15, p.gPress],
      [23, p.gLay],
      [29, p.gLay],
      [38, p.gRaise],
      [41, p.gRaise],
      [45, p.trick],
    ],
    false,
    out,
  );
  if (t > 33 && t < 42) quake(out, 1, 0.014 * Math.sin(time * 56));
}

export default {
  poses,
  stance,
  act,
  grapple,
  // whatever stands in the way had better not
  run: strider({ lean: 17, sink: 0.08, roll: 13, nod: 9 }),
  reach: 2.3,
  // one blow on the ground, and everything that is made well answers
  hail: ({ f, p, out }) => {
    const up = ease(clamp(f.t / 9)),
      down = clamp((f.t - 9) / 4) ** 2,
      home = ease(clamp((f.t - 23) / 8));
    blend(fromPose(p.idle), fromPose(p.trickW), up * (1 - down), out);
    under.copy(out);
    blend(under, fromPose(p.trick), down * (1 - home), out);
    out.look = 0;
    return { key: f.t < 10 ? 'lift' : 'ring', soft: 4 };
  },
  feet: [0.42, -0.42, 8],
  limb: { ...god.limb, shot: 'armL', trick: 'armR' },
  moves: { ...god.moves, shot: swing, trick: anvil, super: gone },
  mass: 0.76,
  settle: { after: 5, over: 20, dip: 0.12, until: 25 },
  crouch: { rate: 1.7, sway: 0.04, tail: 0 },
  guard: [0.44, -0.44, 6],
  release: { pose: (_u, p, out) => void out.copy(grounded(p.verdict)), from: 0.4 },
  // The hammer rests, the tongs beat time.
  speaks: {
    hold: [
      [4, 4, 4],
      [5, 6],
      [7, -6, 4],
      [8, -8],
    ],
    beat: [
      [4, 7],
      [5, 20],
    ],
    head: [4, 5, 3],
    nod: 7,
    feet: [0.28, -0.24],
  },
  // Three taps on nothing at all, he listens, and it was good work.
  taunt: ({ f, p, time, out }) => {
    const t = f.t,
      tap = ease(clamp((t - 4) / 8)) * (1 - ease(clamp((t - 40) / 8))),
      see = ease(clamp((t - 42) / 9)) * (1 - ease(clamp((t - 72) / 10)));
    blend(fromPose(p.idle), fromPose(p.verdict), Math.max(tap, see), out);
    bend(out, 4, 26 * tap * Math.max(0, Math.sin((t - 8) * 0.56)));
    bend(out, 3, -8 * see + 2 * see * Math.sin(time * 6), 12 * see);
    out.look = 1 - 0.5 * see;
    return { key: 'taunt', soft: 9 };
  },
  win: ({ f, p, time, out }) => {
    const up = ease(clamp((f.t - 8) / 14)) * (1 - ease(clamp((f.t - 78) / 20))),
      lay = ease(clamp((f.t - 78) / 20));
    blend(fromPose(p.idle), fromPose(p.roar), up, out);
    if (lay) {
      under.copy(out);
      blend(under, fromPose(p.standA), lay, out);
    }
    bend(out, 2, 3 * Math.sin(time * 2.1));
    out.jaw = -28 * up;
    out.look = 0.3;
    return { key: 'win', soft: 14 };
  },
} satisfies Partial<Manner>;
