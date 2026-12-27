import { rings } from './heroes';
import type { Draft, Plank, PlankState, Quest } from './types';

/** The sea that has forgotten how to breathe. A call reminds it: the tide comes in, and somebody far below answers three times. */

/** Ticks a boat needs to come up; it goes down half as fast. */
export const SWELL = 64;
/** From how far one hears a call over water. */
const HEAR = 17000;
/** Ticks for which one sees that water is about to break out. */
export const FOAM = 40;
/** The echo of the knock: ticks after the call at which each of the three beats is felt. */
const BEATS = [58, 88, 118];

const ease = (u: number) => u * u * (3 - 2 * u);
/** A boat, a buoy, a gate that has floated away: whatever swims rises with the tide. */
export function float(q: Quest, i: number, p: Plank, s: PlankState) {
  const up = q.echo > 0 && Math.abs(q.w.f[0].x - p.x) < HEAR;
  s.t = Math.max(0, Math.min(SWELL * 2, s.t + (up ? 2 : -1)));
  s.on = s.t > SWELL;
  s.dy = Math.trunc(p.dy * ease(s.t / (SWELL * 2)) + 50 * Math.sin(q.ticks * 0.045 + i * 1.7));
}
/** What a spout does now: 0 = nothing, up to 1 = it foams, 2 = it throws. One without a rhythm never stops. */
export function gushing(q: Quest, d: Draft) {
  if (!d.off) return 2;
  const t = (q.ticks + (d.shift ?? 0)) % (d.on! + d.off);
  return t >= d.off ? 2 : t > d.off - FOAM ? (t - d.off + FOAM) / FOAM : 0;
}
/** The sea and the one under it, tick by tick. */
export function sea(q: Quest) {
  const { level, echo } = q,
    f = q.w.f[0];
  if (level.sea === undefined) return;
  const all = rings(q);
  if (echo === all - 1) q.events.push({ type: 'tide', what: 'in', x: f.x, y: level.sea });
  if (echo === 1) q.events.push({ type: 'tide', what: 'out', x: f.x, y: level.sea });
  const n = BEATS.indexOf(all - echo);
  if (echo && n >= 0 && f.x > level.heart!) q.events.push({ type: 'beat', n, x: f.x, y: q.floor });
  for (const d of level.drafts ?? []) {
    if (!d.off || Math.abs(d.x - f.x) > 15000) continue;
    const t = (q.ticks + (d.shift ?? 0)) % (d.on! + d.off);
    if (t === d.off - FOAM || t === d.off)
      q.events.push({ type: t === d.off ? 'geyser' : 'foam', x: d.x + (d.w >> 1), y: Math.max(d.y, level.sea) });
  }
}
