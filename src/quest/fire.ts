import { harm, heroBox } from './fray';
import type { Quest, Vent } from './types';

/** Fire that listens. The river spits, iron grows hot, flames run over the bridge; when the wolf howls, all of it falls quiet for a while. */

/** Ticks for which one sees that the river is about to spit. */
export const SEETHE = 46;
/** Ticks a howl holds back the fire on the bridge. */
const HUSH = 70;
/** How near to him the fire begins, and the farthest it falls behind. */
const BEHIND = 9000,
  LAG = 12000;
/** What a vent does now: 0 = nothing, up to 1 = it seethes, 2 = it spits. */
export function vent(q: Quest, v: Vent) {
  if (q.echo) return 0;
  const t = (q.ticks + v.shift) % (v.on + v.off);
  return t >= v.off ? 2 : t > v.off - SEETHE ? (t - v.off + SEETHE) / SEETHE : 0;
}
function vents(q: Quest) {
  if (q.echo) return;
  const f = q.w.f[0];
  for (const v of q.level.vents ?? []) {
    if (Math.abs(v.x - f.x) > 16000) continue;
    const t = (q.ticks + v.shift) % (v.on + v.off),
      x = v.x + (v.w >> 1);
    if (t === v.off - SEETHE) q.events.push({ type: 'seethe', x, y: v.y });
    if (t === v.off) q.events.push({ type: 'spout', x, y: v.y });
    if (t < v.off + 3) continue;
    const [a, b, c] = heroBox(q);
    if (a < v.x + v.w && c > v.x && b < v.y) harm(q, { damage: 66, dir: f.x >= x ? 1 : -1, heavy: true });
  }
}
/** Iron he has stood on for too long. */
function irons(q: Quest) {
  const s = q.planks[q.on];
  if (!s?.on || q.level.planks[q.on].shape !== 'ember' || q.ticks % 16) return;
  harm(q, { damage: 16, dir: 1, burn: true });
  q.events.push({ type: 'sear', x: q.w.f[0].x, y: q.floor });
}
/** He has been set back: so is the fire. */
export function retreat(q: Quest) {
  if (q.chase) q.chase.x = q.w.f[0].x - BEHIND;
}
function chase(q: Quest) {
  const f = q.w.f[0],
    all = q.level.chases ?? [],
    say = (what: 'start' | 'bite' | 'over') => q.events.push({ type: 'chase', what, x: q.chase?.x ?? f.x, y: q.floor });
  if (!q.chase) {
    const n = all.findIndex((c, i) => f.x > c.x && f.x < c.to && !q.done.has(`run${i}`));
    if (n < 0) return;
    q.chase = { n, x: f.x - BEHIND };
    return void say('start');
  }
  const c = q.chase,
    { to, speed } = all[c.n];
  if (f.x > to) {
    q.done.add(`run${c.n}`);
    say('over');
    q.chase = null;
    return;
  }
  if (!q.echo || q.echo < 420 - HUSH) c.x = Math.max(c.x + speed, f.x - LAG);
  // it bites, throws him ahead and takes a breath
  if (f.x < c.x + 500 && q.floor + f.y > -5000 && harm(q, { damage: 104, dir: 1, heavy: true }) !== 'miss') {
    say('bite');
    c.x -= 5200;
  } else if (f.x < c.x) c.x = f.x;
}
export function fire(q: Quest) {
  if (q.echo) for (const h of q.hazards) if (h.kind === 'flame') h.t = Math.max(h.t, h.life - 16);
  vents(q);
  irons(q);
  chase(q);
}
