import type { CharId, Fighter } from '../sim/types';
import { CHARS } from '../sim/chars';
import { moveOf, stageOf } from '../sim/fighter';
import {
  CLIPS,
  N,
  RAD,
  Z,
  bend,
  blend,
  clamp,
  ease,
  fromPose,
  grounded,
  layer,
  roll,
  sample,
  through,
  tilt,
  tmp,
  twist,
  under,
  TWIN,
  type Shape,
} from './body';
import { mannerOf, type Manner, type Cue } from './manner';
import { footed } from './moves';
import { bladeOf, craft } from './craft';
import { footOf, kick } from './kick';
import type { Pose, Poses } from './poses';
import { EPICS } from './epic/book';
import { epic } from './epic/body';
import { PUSH_OFF, SIT_UP } from './poses';

export { JOINTS, PARENT, Shape } from './body';

/** A throw as the picture needs it: the shared path of both bodies and whose part this is. */
export interface Hold {
  t: number;
  d: number;
  y: number;
  a: number;
  own: number;
  by: boolean;
  char: CharId;
}
function grapple(h: Hold, p: Poses, time: number, out: Shape): Cue {
  const { grapple, heldTurned } = mannerOf(h.char);
  out.look = 0;
  if (h.by) {
    grapple({ t: h.t, p, time, out });
    out.look = 0;
    return { key: 'hold:by', soft: 4 };
  }
  through(
    h.t,
    heldTurned
      ? [
          [0, p.heldG],
          [12, p.heldG],
          [24, p.heldT],
          [40, p.heldB],
        ]
      : [
          [0, p.heldG],
          [9, p.heldG],
          [22, p.heldB],
          [45, p.heldB],
        ],
    false,
    out,
  );
  tilt.setFromAxisAngle(Z, h.a * RAD);
  out.q[0].premultiply(tilt);
  out.free = true;
  out.plant[0] = out.plant[1] = 0;
  // Loose limbs lag behind the swing.
  const lag = Math.sin(h.t * 0.42) * 9 * RAD;
  for (const i of [4, 7, 10, 13]) {
    tilt.setFromAxisAngle(Z, i > 9 ? -lag : lag);
    out.q[i].multiply(tilt);
  }
  out.look = 0;
  return { key: 'hold:held', soft: 4 };
}
/** A leap follows the speed of the body, not the clock: stretched on the way up, folded at the top, reaching for the floor. */
function leap(f: Fighter, p: Poses, k: Manner, time: number, out: Shape): Cue {
  const top = CHARS[f.char].jump,
    u = clamp((top - f.vy) / (2 * top)),
    way = Math.sign(f.vx) * f.facing,
    flip = !!k.somersault && way !== 0 && f.airActions > 0;
  const fold = flip ? p.tuck : p.hang;
  if (u < 0.5) blend(fromPose(p.soar), fromPose(fold), ease(clamp((u - (flip ? 0.1 : 0.13)) / (flip ? 0.16 : 0.2))), out);
  else blend(fromPose(fold), fromPose(p.reach), ease(clamp((u - (flip ? 0.66 : 0.64)) / 0.2)), out);
  if (flip) {
    roll(-way * 360 * ease(clamp((u - 0.14) / 0.66)), out);
    out.look = 0;
  } else {
    const s = Math.sin(time * 9) * 5;
    bend(out, 4, 0, s);
    bend(out, 7, 0, -s);
    out.tail = 6 * Math.sin(time * 7);
  }
  out.captured = false;
  out.free = true;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'air', soft: 5 };
}
/** The legs catch the fall and give it back: she drops onto one paw, he sinks with the whole mountain. */
function settle(f: Fighter, t: number, p: Poses, k: Manner, stance: () => void, out: Shape): Cue {
  const { after, over, dip } = k.settle,
    moving = f.state !== 'idle' ? 1.7 : 1,
    home = ease(clamp((t * moving - after) / over));
  stance();
  under.copy(out);
  blend(grounded(p.settle), under, home, out);
  footed(k.feet, out);
  out.root.y -= dip * Math.exp(-t / 3.4) * Math.cos(t * 0.5);
  out.look = 0.4 + 0.6 * home;
  return { key: 'settle', soft: 3 };
}
/** What the last blow did: 0 head, 1 body, 2 legs, 3 slammed flat by a throw; how hard; to which side; the turn of a flying body in degrees; ticks since it met the floor. */
export interface Blow {
  zone: number;
  hard: boolean;
  side: number;
  turn: number;
  landed: number;
  /** strides of a run in the open country, and whether a sail is open there */ run?: number;
  /** 0..1 through the pause in which the name of an epic strike is called */ calm?: number;
  sail?: boolean;
}
const CALM: Blow = { zone: 1, hard: false, side: 1, turn: 0, landed: 99 };
/** Struck on the feet. The body goes where the blow sends it, hangs there for a moment and gathers itself; a long stun leaves it swaying. */
function reel(f: Fighter, b: Blow, p: Poses, manner: Manner, stance: () => void, time: number, out: Shape): Cue {
  const zone = Math.min(2, b.zone),
    n = Math.max(9, f.stun),
    u = clamp(f.t / n),
    lost = n >= 40;
  const mass = b.hard ? 1 : manner.mass,
    k = u < 0.36 ? 1 + 0.22 * Math.sin((u / 0.36) * Math.PI) : 1 - ease((u - 0.36) / 0.64);
  stance();
  under.copy(out);
  if (lost) {
    // Seeing stars: the hips draw a circle and the head rolls after them.
    const a = time * 3.4,
      w = ease(clamp((f.t - 7) / 12)),
      up = n < 90 ? ease(clamp((f.t - n + 14) / 14)) : 0;
    tmp.copy(grounded(p[`crash${zone}`]));
    layer.copy(fromPose(p.daze));
    blend(tmp, grounded(p.daze), w, out);
    bend(out, 1, 7 * Math.sin(a) * w, 8 * Math.cos(a) * w);
    bend(out, 3, 12 * Math.sin(a - 0.8) * w, 16 * Math.cos(a - 0.8) * w);
    bend(out, 4, 8 * Math.sin(a - 1.2) * w);
    bend(out, 7, 8 * Math.sin(a - 1.6) * w);
    out.root.x = 0.07 * Math.sin(a) * w;
    if (up) {
      tmp.copy(out);
      blend(tmp, under, up, out);
    }
    footed(manner.feet, out);
    out.look = up;
    return { key: `hit${f.combo}`, soft: 1.8 };
  }
  tmp.copy(grounded(p[`${b.hard ? 'crash' : 'ouch'}${zone}`]));
  blend(under, tmp, k * mass, out);
  const s = b.side * k * mass;
  if (zone === 0) {
    twist(out, 2, 16 * s);
    twist(out, 3, (b.hard ? 34 : 46) * s);
    bend(out, 3, 0, 14 * s);
  } else if (zone === 1) {
    twist(out, 2, 14 * s);
    bend(out, 3, -10 * k);
  } else bend(out, 0, 0, 7 * k);
  footed(manner.feet, out);
  if (b.hard) {
    out.base[1] -= 0.16 * k;
    out.heel[0] = zone === 0 ? 16 * k : 0;
    out.root.x -= 0.1 * k;
  } // a step back to stay on the feet
  if (zone === 2) out.root.y -= (b.hard ? 0.1 : 0.05) * k;
  out.look = clamp(1 - k);
  out.squint = k > 0.3 ? 1 : 0;
  out.tail = -10 * s;
  return { key: `hit${f.combo}:${b.side}`, soft: b.hard ? 1.8 : 1.4 };
}
/** Asleep on the feet: the head has gone down, the arms hang, and the whole body breathes slowly and sways a little. */
function doze(f: Fighter, p: Poses, manner: Manner, stance: () => void, time: number, out: Shape): Cue {
  const w = ease(clamp(f.t / 16)),
    up = ease(clamp((f.t - f.stun + 9) / 9)),
    a = time * 1.5;
  stance();
  under.copy(out);
  blend(under, grounded(p.daze), 0.5 * w, out);
  bend(out, 1, 5 * w, 3 * Math.sin(a * 0.5) * w);
  bend(out, 2, 9 * w + 2 * Math.sin(a) * w);
  bend(out, 3, 30 * w + 5 * Math.sin(a) * w, 9 * Math.sin(a * 0.5 + 0.6) * w);
  bend(out, 4, 6 * w);
  bend(out, 7, 6 * w);
  out.root.y -= (0.03 - 0.012 * Math.sin(a)) * w;
  if (up) {
    tmp.copy(out);
    blend(tmp, under, up, out);
  }
  footed(manner.feet, out);
  out.look = up;
  out.squint = up < 0.5 ? 1 : 0;
  return { key: 'doze', soft: 3 };
}
/** Off the feet: the body turns over with the speed the blow gave it, arms and legs come after. */
function flung(f: Fighter, b: Blow, p: Poses, time: number, out: Shape): Cue {
  if (b.zone === 3) {
    out.copy(fromPose(p.splat));
    roll(90, out);
  } else {
    blend(fromPose(p[`fling${b.zone}`]), fromPose(p.drop), ease(clamp((60 - f.vy) / 130)), out);
    const a = time * 13;
    bend(out, 4, 9 * Math.sin(a));
    bend(out, 7, 9 * Math.sin(a + 2));
    bend(out, 10, 7 * Math.sin(a + 1));
    bend(out, 13, 7 * Math.sin(a + 3));
    twist(out, 2, 12 * b.side);
    roll(b.turn, out);
  }
  out.captured = false;
  out.free = true;
  out.look = 0;
  out.squint = 1;
  out.plant[0] = out.plant[1] = 0;
  return { key: b.zone === 3 ? 'flat' : `air${f.combo}`, soft: 3 };
}
/** Down: she bounces and comes to rest, he strikes the floor once and stays there. */
function fallen(f: Fighter, b: Blow, t: number, p: Poses, k: Manner, time: number, out: Shape): Cue {
  const { time: len, again: twice, limp, breath, rock, hop } = k.fall,
    up = t < len ? Math.sin((t / len) * Math.PI) : 0,
    again = twice && t >= len && t < len + 7 ? Math.sin(((t - len) / 7) * Math.PI) : 0;
  tmp.copy(fromPose(p.splat));
  blend(tmp, fromPose(p.lie), ease(clamp((t - len * 0.6) / 12)), out);
  if (up) {
    tmp.copy(out);
    blend(tmp, fromPose(p.drop), up * limp, out);
  } // hands and feet strike the floor last
  bend(out, 2, 2.4 * Math.sin(time * breath) * (f.state === 'ko' ? 0.4 : 1));
  twist(out, 3, 14 * b.side);
  roll(90 - rock * up + 4 * again, out);
  out.lift = hop * up + 0.05 * again;
  out.captured = false;
  out.free = true;
  out.look = 0;
  out.squint = 1;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'lie', soft: 1.6 };
}
/** The "move" of somebody who gets up when all is over. */
export const WAKE = 'wake';
const SLOWLY: Manner['rise'] = {
  keys: [
    [0, 'lie'],
    [5, 'riseA'],
    [11, 'riseB'],
    [13, 'riseB'],
  ],
  feet: 13,
  turn: (t) => (t < 5 ? 90 - 46 * ease(t / 5) : 44 * (1 - ease(clamp((t - 5) / 6)))),
  flat: [3, 8],
};
function arise(f: Fighter, p: Poses, k: Manner, out: Shape): Cue {
  const own = k.rise.leap && f.move === WAKE,
    { keys, feet, turn, flat } = own ? SLOWLY : k.rise,
    t = f.t;
  if (t >= feet) {
    out.copy(grounded(p.settle));
    footed(k.feet, out);
    out.root.y -= 0.05 * Math.exp(-(t - feet) / 3);
    out.look = 0.6;
    return { key: 'getup:1', soft: 3 };
  }
  through(
    t,
    keys.map(([at, name]) => [at, name === 'riseA' && own ? SIT_UP : name === 'riseB' && own ? PUSH_OFF : p[name]] as const),
    false,
    out,
  );
  roll(turn(t), out);
  out.flat = 1 - ease(clamp((t - flat[0]) / flat[1]));
  out.loose = true;
  out.captured = false;
  out.free = true;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'getup', soft: 2.6 };
}
/** The movement itself, before the craft of the hand is laid over it. `key` changes when a new movement begins; `soft` = ticks the change takes to settle. */
function movement(f: Fighter, time: number, out: Shape, blow: Blow, scene: number, hold?: Hold): Cue {
  out.loose = out.four = false;
  out.flat = 0;
  out.look = 1;
  out.tail = 0;
  out.based = 0;
  out.heel[0] = out.heel[1] = 0;
  const k = mannerOf(f.char),
    p = k.poses;
  if (hold) return grapple(hold, p, time, out);
  if (scene && f.state !== 'surging') return k.act({ t: scene, p, time, out });
  const m = moveOf(f),
    stance = (): void => k.stance(f, p, time, out);
  const pose = (q: Pose, soft: number, key: string): Cue => {
    out.copy(fromPose(q));
    return { key, soft };
  };
  if (m && f.move === 'epic' && EPICS[f.char]) return epic(f, p, k, stance, blow.calm, time, out);
  if (m) {
    const st = stageOf(m, f.t),
      key = `${f.move}:${f.touched && f.move === 'throw' ? 1 : 0}`,
      back = clamp((f.t - m.startup - m.active) / m.recovery),
      s = k.strikes[f.move!],
      own = k.moves[f.move!] ?? k.other,
      cue = own?.({ f, m, p, stance, time, out });
    if (cue) return cue;
    if (s) {
      const c = CLIPS[s.clip],
        hit = c.key,
        rate = Math.max(1, Math.min(2.6, (hit - s.from) / m.startup)) * (s.rate ?? 1),
        hold = Math.min(m.active, 3) * 0.5;
      sample(
        s.clip,
        st === 0
          ? hit - (m.startup - f.t) * rate
          : st === 1
            ? hit + Math.min(f.t - m.startup, 3) * 0.5
            : hit + hold + (s.to - hit - hold) * (1 - (1 - back) ** 1.6),
        out,
      );
      const start = c.root[Math.max(0, Math.round(hit - m.startup * rate)) * 3];
      out.root.x = (out.root.x - start) * (s.travel ?? 1);
      out.root.z = 0;
      if (f.move === 'low') {
        // Down behind the fist: a low shoulder lets the arm run out flat instead of hanging. The other arm keeps guard.
        const w = Math.min(ease(clamp(f.t / m.startup)), 1 - ease(clamp((back - 0.35) / 0.65))),
          cover = fromPose(p.crouchGuard);
        out.root.y -= k.low.sink * w;
        for (let i = 4; i < 7; i++) out.q[i].slerp(cover.q[i], 0.8 * w);
        tilt.setFromAxisAngle(Z, k.low.chest * RAD * w);
        out.q[1].premultiply(tilt);
        out.q[2].premultiply(tilt); // chest up, so heads do not meet
      }
      if (f.y > 0) {
        out.root.y = Math.min(out.root.y, 0);
        out.plant[0] = out.plant[1] = 0;
        out.free = true;
      }
      out.jaw = (s.jaw ?? -6) * (st === 0 ? clamp(f.t / m.startup) ** 2 : 1 - back);
      return { key, soft: Math.min(4, m.startup * 0.6) };
    }
    if (f.move === 'throw' && f.touched) {
      const u = clamp((f.t - m.startup - m.active) / m.recovery),
        { from } = k.release;
      k.release.pose(u, p, out);
      const home = ease(clamp((u - from) / (1 - from)));
      if (home > 0) {
        stance();
        layer.copy(out);
        blend(under, layer, home, out);
      }
      out.captured = true;
      out.free = false;
      out.look = home;
      return { key, soft: 5 };
    }
    const id = f.move === 'rise' ? 'rise2' : f.move,
      hit = f.move === 'throw' ? p.grab : p[id],
      wind = p[f.move + 'W'] ?? p.windup;
    const rest = f.y > 0 ? p.air : f.move === 'sweep' ? p.crouch : p.standA;
    if (st === 0) blend(fromPose(wind), fromPose(hit), clamp((f.t - m.startup * 0.5) / (m.startup * 0.5)) ** 2.4 * 0.92, out);
    else if (st === 1) {
      const u = f.t - m.startup;
      blend(fromPose(wind), fromPose(hit), 0.92 + 0.16 * Math.sin(clamp((u + 1) / 6) * Math.PI) + 0.08 * clamp(u / 4), out);
    } else blend(fromPose(hit), fromPose(rest), ease(clamp((back - 0.12) / 0.88)), out);
    return { key, soft: Math.min(5, m.startup * 0.7) };
  }
  if (f.state === 'walk' && blow.run !== undefined && k.run) return k.run(blow.run, out);
  switch (f.state) {
    case 'crouch': {
      const { rate, sway, tail } = k.crouch,
        w = 0.5 + 0.5 * Math.sin(time * rate);
      under.copy(grounded(p.coilA));
      blend(under, grounded(p.coilB), w, out);
      footed(k.feet, out);
      out.root.x = sway * (w - 0.5);
      out.root.y -= 0.07 * Math.exp(-f.t / 4) * Math.cos(f.t * 0.5);
      out.look = 0.8;
      out.tail = tail * Math.cos(time * rate);
      return { key: 'crouch', soft: 5 };
    }
    case 'guard':
    case 'blockstun': {
      // A blocked blow shoves the body back; otherwise the guard breathes.
      const held = f.crouching ? p.crouchGuard : p.guard,
        jolt = f.state === 'blockstun' ? 0.34 * Math.exp(-f.t / 5) : 0;
      if (f.crouching) {
        // As low as the crouch itself, only the arms come up.
        const g = fromPose(p.coilG);
        out.copy(grounded(p.coilA));
        for (let i = 4; i < 10; i++) out.q[i].copy(g.q[i]);
        out.root.y -= 0.05 * jolt;
        out.squint = 0.5;
        footed(k.feet, out);
        if (jolt > 0.02) {
          bend(out, 1, 26 * jolt);
          bend(out, 2, 20 * jolt);
        }
        return { key: 'guardtrue', soft: 4 };
      }
      if (jolt > 0.02) blend(fromPose(held), fromPose(f.crouching ? p.crouch : p.hurtLow), jolt, out);
      else blend(fromPose(held), fromPose(f.crouching ? p.crouch : p.standA), 0.07 + 0.06 * Math.sin(time * 3.1), out);
      // The feet stay where the stance left them.
      if (!f.crouching) {
        out.based = 1;
        [out.base[0], out.base[1], out.heel[1]] = k.guard;
      }
      return { key: 'guard' + f.crouching, soft: 4 };
    }
    case 'prejump':
      return pose(p.prejump, 3, 'prejump');
    case 'air':
      if (blow.sail && k.sail) return k.sail(p, time, out);
      return leap(f, p, k, time, out);
    case 'dash':
      return k.dash({ f, p, stance, out, feet: k.feet });
    case 'backdash':
      return k.retreat({ f, p, stance, out, feet: k.feet });
    case 'hit':
      return f.asleep ? doze(f, p, k, stance, time, out) : reel(f, blow, p, k, stance, time, out);
    case 'launched':
    case 'ko':
      return f.state === 'ko' && f.y === 0 ? fallen(f, blow, blow.landed, p, k, time, out) : flung(f, blow, p, time, out);
    case 'down':
      return fallen(f, blow, f.t, p, k, time, out);
    case 'getup':
      return arise(f, p, k, out);
    case 'surging':
      if (scene) {
        // Ascension: gather, float up curled around the Core, break open, hang on the wings, come down.
        if (scene < 28) return pose(p.crouch, 9, 'rite0');
        const k = scene < 62 ? 0 : 1 - (1 - clamp((scene - 62) / 9)) ** 3,
          over = scene > 62 && scene < 84 ? 0.16 * Math.sin(((scene - 62) / 22) * Math.PI) : 0,
          down = ease(clamp((scene - 96) / 14));
        blend(fromPose(p.guard), fromPose(p.surge), k + over, out);
        blend(out, fromPose(p.crouch), scene < 62 ? 0.45 : down * 0.8, out);
        out.free = true;
        out.plant[0] = out.plant[1] = 0;
        if (scene < 62) out.squint = 1;
        else out.jaw = -34 * (1 - down);
        return { key: scene < 62 ? 'rite1' : 'rite2', soft: scene < 62 ? 9 : 2.5 };
      }
      if (f.form === 2) return pose(f.t < 9 ? p.crouch : p.idle, f.t < 9 ? 5 : 8, f.t < 9 ? 'touch' : 'ready');
      return pose(f.t < 8 ? p.crouch : p.surge, 7, f.t < 8 ? 'gather' : 'burst');
    case 'taunt':
      return (blow.run === undefined ? k.taunt : (k.hail ?? k.taunt))({ f, p, stance, time, out });
    case 'win':
      return k.win({ f, p, stance, time, out });
  }
  if (blow.landed < k.settle.until) return settle(f, blow.landed, p, k, stance, out);
  stance();
  return { key: 'stance', soft: 9 };
}

/** What the body should do right now. `key` changes when a new movement begins; `soft` = ticks the change takes to settle. */
export function direct(f: Fighter, time: number, out: Shape, blow: Blow = CALM, scene = 0, hold?: Hold): Cue {
  const cue = movement(f, time, out, blow, scene, hold);
  if (f.state !== 'attack' || scene || hold) return cue;
  const m = moveOf(f),
    k = mannerOf(f.char),
    blade = m && bladeOf(k, m.id),
    foot = m && footOf(k, m.id),
    stance = () => k.stance(f, k.poses, time, out);
  if (m && blade) craft(f, m, k, k.limb[m.id], blade, stance, out);
  if (m && foot) kick(f, m, k, k.limb[m.id], foot, stance, out);
  return cue;
}

/** Mirrors a body that faces right into one that faces left; the chest stays turned to the camera. */
export function mirror(s: Shape) {
  for (let i = 0; i < N; i++)
    if (TWIN[i] >= i) {
      const a = s.q[i],
        b = s.q[TWIN[i]];
      tmp.q[0].copy(a);
      a.set(-b.x, -b.y, b.z, b.w);
      if (b !== a) b.set(-tmp.q[0].x, -tmp.q[0].y, tmp.q[0].z, tmp.q[0].w);
    }
  s.foot.reverse();
  s.plant.reverse();
  s.base.reverse();
  s.heel.reverse();
  s.root.z *= -1;
}
