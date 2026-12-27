import { AIM, FREE, METER, SUPER } from '../sim/constants';
import { advance } from '../sim/advance';
import { control, start } from '../sim/control';
import { def, moveOf, stageOf } from '../sim/fighter';
import { set } from '../sim/state';
import { D, DASH, GUARD, L, LIGHT, R, SPECIAL, SURGE, U } from '../sim/types';
import { GIFTS, HAIL, HAILED, fresh } from './heroes';
import { STEP, barred, ground, under } from './land';
import type { Quest } from './types';

/** The hero: his blows are the ones he has in the ring, but here he runs, jumps where he looks and falls as deep as it goes. */

const STOP = 17,
  GLIDE = 8,
  LEAP = 208,
  /** what a mushroom gives */ SPRING = 276,
  /** what a leap that nobody holds on to loses every tick */ CLIP = 15,
  /** ticks for which the edge still counts as ground, and a press as a wish */ GRACE = 7,
  WISH = 8;

const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
/** The second one in the world is nobody: a place in front of him, or the nearest of those who are after him. */
function aim(q: Quest) {
  const [f, ahead] = q.w.f;
  let far = 4200;
  for (const e of q.foes) {
    const d = (e.x - f.x) * q.look;
    if (e.state !== 'dead' && !(e.kind === 'doused' && e.state === 'blaze') && d > -300 && d < far && Math.abs(e.y - q.floor - f.y) < 3000)
      far = Math.max(300, d);
  }
  ahead.x = f.x + q.look * far;
  ahead.y = 0;
}
/** What the buttons mean out here. */
function wish(q: Quest, input: number) {
  const f = q.w.f[0],
    now = input & ~q.held;
  let v = input & ~U;
  if (input & GUARD) v &= ~LIGHT; // there is nobody to throw
  if (now & SURGE) {
    v &= ~(L | R); // running does not change what the button means
    // the great one of the ring needs a ring; here a full measure makes him grow and half of it calls the pack
    if (f.surge > 0) v = f.meter >= SUPER ? v | D : v & ~SURGE;
    else if (f.meter < SUPER) v &= ~SURGE;
  } else if (f.surge > 0 && f.meter < METER) v &= ~SURGE;
  if (q.leap > 0 && FREE.has(f.state) && !(input & D && q.on >= 0)) v |= U;
  return v;
}
export function steer(q: Quest, input: number) {
  const { w } = q,
    f = w.f[0],
    g = GIFTS[q.hero],
    now = input & ~q.held,
    dir = input & R ? 1 : input & L ? -1 : 0;
  q.leap = now & U ? WISH : Math.max(0, q.leap - 1);
  const loose = FREE.has(f.state) || f.state === 'air';
  if (dir && loose) q.look = dir;
  if (dir && f.state === 'dash' && now & (L | R)) q.look = dir;
  aim(q);
  const v = wish(q, input);
  if (f.state === 'attack') {
    // A blow that met nobody still leads on to the next one.
    const m = moveOf(f)!;
    if (!f.touched && !m.heavy && stageOf(m, f.t) === 2) f.touched = true;
  }
  if (f.state === 'dash' && f.y > 0) f.prev = v;
  else if (now & SPECIAL && FREE.has(f.state) && f.y === 0 && !(v & AIM)) {
    f.prev = v;
    f.buf = SPECIAL;
    if (g.call === 'trick') start(w, 0, 'trick', '');
    else set(f, 'taunt');
  } else if (now & SPECIAL && FREE.has(f.state) && f.y === 0 && v & GUARD && !(v & D)) {
    f.prev = v;
    start(w, 0, 'shot', '');
  } else control(w, 0, v);
  if (input & D && q.leap > 0 && q.on >= 0 && f.y === 0 && FREE.has(f.state)) {
    q.sink = 14;
    q.leap = 0;
  }

  // ---- the ground ----
  if (f.state === 'idle' || f.state === 'walk' || f.state === 'back') {
    q.pace = toward(q.pace, dir * g.run, dir && dir * q.pace >= 0 ? g.quick : STOP);
    f.vx = q.pace;
    const s = Math.abs(q.pace) > 18 ? 'walk' : 'idle';
    if (f.state !== s) set(f, s);
  } else if (f.state === 'taunt') {
    // a breath, a cry, and he may go on
    f.vx = q.pace = 0;
    if (f.t >= HAILED || (f.t > HAIL + 4 && (dir || input & U))) set(f, 'idle');
  } else if (f.state === 'prejump') {
    f.t = Math.max(f.t, 1);
    q.pace = toward(q.pace, dir * g.run, GLIDE);
    f.vx = q.pace;
    q.leap = 0;
  } else if (f.state === 'air') {
    f.facing = q.look;
    q.pace = toward(q.pace, dir * g.run, GLIDE);
    f.vx = q.pace;
    if (q.leap > 0 && q.aloft < GRACE && f.vy <= 0) {
      f.vy = LEAP;
      f.airActions = 1;
      q.aloft = GRACE;
      q.leap = 0;
      w.events.push({ type: 'jump', by: 0 });
    } else if (now & U && q.leaps > 0 && q.aloft >= GRACE) {
      // the second step is made on nothing but thunder
      q.leaps--;
      f.vy = g.lift;
      q.leap = 0;
      q.events.push({ type: 'stair', x: f.x, y: q.floor + f.y });
    } else if (f.vy > 70 && f.vy < LEAP && !(input & U)) f.vy -= CLIP;
    if (!(input & U)) q.sail = false;
    else if (g.glide && now & U && q.aloft >= GRACE) {
      q.sail = true;
      q.leap = 0;
    }
    if (q.sail && f.vy < -g.glide) {
      f.vy = -g.glide;
      if (q.aloft % 8 === 0) q.events.push({ type: 'glide', x: f.x, y: q.floor + f.y });
    }
    if (now & DASH && q.darts > 0) {
      q.darts--;
      f.airActions = 0;
      f.bufT = 0;
      f.facing = q.look = dir || q.look;
      set(f, 'dash');
      f.vx = f.facing * g.dart;
      w.events.push({ type: 'dash', by: 0 });
    }
  } else if (f.state === 'attack' && f.y > 0 && f.move !== 'dive' && f.move !== 'rise') {
    q.pace = toward(q.pace, dir * g.run, GLIDE);
    if (!moveOf(f)!.drive) f.vx = q.pace;
  } else q.pace = Math.abs(f.vx) > g.run ? Math.sign(f.vx) * g.run : f.vx;
  q.held = input;
}

/** One tick of his body, and where it brings him in the open country. */
export function move(q: Quest) {
  const { w } = q,
    f = w.f[0],
    x0 = f.x,
    y0 = q.floor + f.y,
    grounded = f.y === 0,
    jumping = f.state === 'prejump';
  if (grounded) fresh(q);
  if (f.state === 'dash' && f.y > 0) f.vy = def(f).gravity; // for as long as it lasts he does not fall
  if (q.sink) q.sink--;
  // nobody presses for him: a jump of the ring is shorter than one out here
  advance(w, 0);
  if (jumping && f.state === 'air') {
    f.vy = LEAP;
    f.y = 1;
    f.vx = q.pace;
    q.aloft = GRACE;
  }
  if (f.y > 0 && (f.state === 'idle' || f.state === 'getup')) set(f, 'air');
  // ---- walls ----
  const way = f.x > x0 ? 1 : f.x < x0 ? -1 : 0,
    [from, to] = q.locked ? q.level.field : [q.level.land[0][0] + 700, q.level.land.at(-1)![0] - 700];
  f.x = Math.max(from, Math.min(to, f.x));
  if (way) {
    const nose = f.x + way * 260,
      h = ground(q.level, nose, way as 1 | -1),
      feet = q.floor + f.y;
    if (h > feet + STEP || barred(q, nose, x0, feet)) {
      f.x = x0;
      if (f.state !== 'attack' || !moveOf(f)?.rise) f.vx = 0;
      q.pace = 0;
    }
  }
  // ---- what is under him now ----
  const y = q.floor + f.y;
  if (grounded && f.y === 0) {
    let [h, on] = under(q, f.x, y0 + STEP, !q.sink);
    // a lift carries him down as well
    if (q.on >= 0 && on !== q.on) [h, on] = under(q, f.x, y0 + STEP, !q.sink);
    if (h >= y0 - STEP - 60) {
      rebase(q, h);
      f.y = 0;
      q.on = on;
      q.aloft = 0;
      if (on < 0 && Math.abs(ground(q.level, f.x + 900) - h) < 500 && Math.abs(ground(q.level, f.x - 900) - h) < 500) q.firm = f.x;
      return;
    }
    // over the edge
    rebase(q, h);
    f.y = y0 - h;
    f.vy = 0;
    q.on = -1;
    q.aloft = 1;
    if (FREE.has(f.state) || f.state === 'dash') {
      f.airActions = 1;
      if (f.state !== 'dash') set(f, 'air');
    }
    return;
  }
  if (f.y > 0) q.aloft++;
  else q.aloft = 0;
  // Falling, he lands on whatever was below his feet a tick ago; rising, planks let him through.
  const [h, on] = under(q, f.x, f.vy <= 0 || f.y === 0 ? Math.max(y0, y) : y, !q.sink);
  const landed = f.y === 0;
  rebase(q, h);
  q.on = on;
  if (landed && on >= 0 && q.level.planks[on].shape === 'cap' && f.state !== 'ko') {
    // a mushroom gives back more than it gets; whoever holds the jump flies higher
    set(f, 'air');
    f.y = 1;
    f.vy = SPRING;
    f.airActions = 1;
    fresh(q);
    q.aloft = GRACE;
    q.on = -1;
    q.events.push({ type: 'bounce', x: f.x, y: h });
    return;
  }
  if (landed && h < y - 40) {
    // the floor he fell towards has gone while he fell
    f.y = y - h;
    if (f.state === 'idle') set(f, 'air');
  } else f.y = landed ? 0 : Math.max(1, y - h);
}
/** The height everything near him is measured from. Whatever flies keeps its place in the world. */
export function rebase(q: Quest, floor: number) {
  const d = floor - q.floor;
  if (!d) return;
  q.floor = floor;
  for (const s of q.w.shots) s.y -= d;
}
