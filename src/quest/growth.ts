import { ASCEND, CUB, METER, PLAIN, SURGE_TICKS } from '../sim/constants';
import { def, maxHp } from '../sim/fighter';
import { set } from '../sim/state';
import { ground } from './land';
import { SIZE, wound } from './fray';
import type { Foe, FoeKind, Quest, Stage } from './types';

/**
 * Growing up on the way. A hero sets out as a cub, and every other mission has one moment that is too much for the shape he
 * has: then he takes the next one, for good. Out here nobody grows for a while only: what has been reached, stays.
 */

/** How long the light gathers round him before the old shape gives way. */
export const GATHER = 150;
/** How long he stands there afterwards and lets himself be seen, and when he roars. */
export const PROUD = 190;
const ROAR = 158;
/** How long he has to bear the crowd as he is. */
export const CROWD = 230;
/** How far the wave of light goes, and what it does to whoever stands in it. */
const WAVE = 9000,
  FORCE = 400;
/** The name under which a growth is remembered. */
export const GROWN = 'grown';

export const stageOf = (q: Quest) => (q.w.f[0].form + 1) as Stage;
/** Which shape he has in this country by now. */
export const due = (q: Pick<Quest, 'level' | 'done'>) => (q.level.stage + (q.done.has(GROWN) ? 1 : 0)) as Stage;
/** Whoever has walked past that place before anybody grew there, has grown there. */
export function recall(q: Quest) {
  const { growth, babas } = q.level;
  if (growth && 'x' in growth && q.baba >= 0 && babas[q.baba].x > growth.x) q.done.add(GROWN);
}
/** Puts him into a shape. */
export function dress(q: Quest, stage: Stage) {
  const f = q.w.f[0];
  f.mods = { ...PLAIN, ...(stage ? { fixed: (stage - 1) as 0 | 1 | 2 } : CUB) };
  f.form = (stage - 1) as -1 | 0 | 1 | 2;
  f.surge = stage > 1 ? SURGE_TICKS : 0;
  f.hp = maxHp(f);
}

function begin(q: Quest) {
  const f = q.w.f[0];
  q.done.add(GROWN);
  q.phase = 'grow';
  q.phaseT = 0;
  q.crowd = 0;
  q.hazards = [];
  q.w.shots = [];
  q.pace = f.vx = f.vy = 0;
  q.sail = false;
  f.bufT = 0;
  f.queue = [];
  set(f, 'surging');
  q.events.push({ type: 'growth', what: 'call', to: due(q), x: f.x, y: q.floor });
}
/** Has it become too much for him? */
export function ripen(q: Quest, foe: (kind: FoeKind, x: number, y: number) => Foe) {
  const { growth } = q.level,
    f = q.w.f[0];
  if (!growth || q.done.has(GROWN) || q.phase !== 'play' || f.hp <= 0) return;
  const calm = f.y === 0 && !['launched', 'down', 'getup', 'prejump'].includes(f.state);
  if ('x' in growth) {
    if (q.crowd) {
      if ((++q.crowd > CROWD || f.hp * 100 < maxHp(f) * 45) && calm) begin(q);
      return;
    }
    if (f.x < growth.x || !calm) return;
    q.crowd = 1;
    for (const [kind, dx, up] of growth.crowd) {
      const x = f.x + dx,
        e = foe(kind, x, ground(q.level, x) + up);
      e.state = 'roam';
      e.face = dx > 0 ? -1 : 1;
      q.foes.push(e);
    }
    q.events.push({ type: 'growth', what: 'crowd', to: due(q), x: f.x, y: q.floor });
    return;
  }
  const her = q.foes.find((e) => e.kind === q.level.boss && !e.stray);
  if (q.locked && her && her.hp > 0 && her.state !== 'kneel' && her.hp * 100 <= her.max * growth.left && calm) begin(q);
}
/** Nobody can stand close to that light: it slides the whole crowd away from him. */
function give(q: Quest) {
  const { x } = q.w.f[0];
  let n = 0;
  for (const e of q.foes) {
    if (e.kind === q.level.boss || e.state === 'dead') continue;
    const side = e.x >= x ? 1 : -1,
      far = 4200 + (n++ >> 1) * 1300;
    if (Math.abs(e.x - x) >= far) continue;
    e.x += side * Math.min(110, far - Math.abs(e.x - x));
    e.y = Math.max(e.y, ground(q.level, e.x));
  }
}
/** One tick of it. Nobody else moves meanwhile. */
export function growing(q: Quest, press: number) {
  const { w } = q,
    f = w.f[0];
  if (!w.grand) {
    if (q.phaseT < GATHER) {
      f.t = Math.min(30, f.t + 1);
      give(q);
    } else {
      dress(q, due(q));
      f.t = 0;
      w.grand = true;
      w.freeze = ASCEND;
      w.freezeBy = 0;
      w.events.push({ type: 'surge', by: 0 });
    }
    return;
  }
  if (f.state === 'surging') {
    // the light has gone out: there he stands
    set(f, 'win');
    q.phaseT = 0;
    q.events.push({ type: 'growth', what: 'stand', to: due(q), x: f.x, y: q.floor });
    return;
  }
  f.t++;
  // whoever is in a hurry may press on once he has seen who stands there
  if (press && q.phaseT > 50 && q.phaseT < ROAR - 12) q.phaseT = ROAR - 12;
  if (q.phaseT === ROAR - 12) set(f, 'taunt');
  if (q.phaseT === ROAR) w.events.push({ type: 'roar', by: 0 });
  if (q.phaseT >= PROUD) wave(q);
}
/** The light he has been waiting for goes over the whole country. */
function wave(q: Quest) {
  const { w } = q,
    f = w.f[0],
    { light } = def(f).moves,
    heavy = { ...light, heavy: true };
  w.grand = false;
  set(f, 'idle');
  f.meter = METER;
  q.phase = 'play';
  q.phaseT = 0;
  q.held = ~0;
  q.safe = 160;
  for (const e of q.foes)
    if (e.kind !== q.level.boss && e.state !== 'dead' && Math.abs(e.x - f.x) < WAVE)
      wound(q, e, heavy, FORCE, e.x, e.y + (SIZE[e.kind][1] >> 1), e.x >= f.x ? 1 : -1, true);
  w.hitstop = 0;
  q.events.push({ type: 'growth', what: 'done', to: due(q), x: f.x, y: q.floor });
}
