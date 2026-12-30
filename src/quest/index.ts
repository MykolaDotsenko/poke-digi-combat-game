import { FREE } from '../sim/constants';
import { charge, def, maxHp } from '../sim/fighter';
import { set } from '../sim/state';
import { createWorld } from '../sim/world';
import { HP, blows, enter, harm, heroBox, runners, stands, wound } from './fray';
import { foes, hazards } from './foes';
import { move, rebase, steer } from './hero';
import { GIFTS, HAIL, rival } from './heroes';
import { answer, chosen, scorch, shaded } from './lady';
import { search } from './leshy';
import { ABYSS, STEP, ground, under, watched } from './land';
import { hearth, winds } from './sky';
import { carry } from './carry';
import { fire, retreat } from './fire';
import { sea } from './tide';
import { answered, drafts, kindle, lamps } from './souls';
import { dress, due, growing, recall, ripen } from './growth';
import type { Foe, HeroId, Level, Quest } from './types';

export type { Foe, FoeKind, HeroId, Level, Quest, QuestEvent, Stage } from './types';
export { GATHER, GROWN, PROUD, stageOf } from './growth';
export { GIFTS, HEROES, isHero, rings, rival } from './heroes';

/** What is kept when the page is closed. */
export interface Saved {
  /** which of the endings have been seen */ ends?: readonly string[];
  /** the chapter has been walked to its end at least once */ whole?: boolean;
  baba: number;
  grains: readonly number[];
  feathers: readonly number[];
  done: readonly string[];
  purse: number;
  falls: number;
  ticks: number;
}
/** One round of the sun over the field. */
export const NOON = 460,
  WARN = 90,
  SEAR = 120;

const strong = (q: Quest, hp: number) => Math.trunc((hp * (q.level.tough ?? 100)) / 100);
const foe = (q: Quest, kind: Foe['kind'], x: number, y: number, stray = false): Foe => ({
  id: q.next++,
  kind,
  x,
  y,
  vx: 0,
  vy: 0,
  face: -1,
  hp: strong(q, HP[kind]),
  max: strong(q, HP[kind]),
  state: 'sleep',
  t: 0,
  n: 0,
  home: x,
  hurt: 0,
  loot: 0,
  ...(stray && { stray }),
});
/** Whoever belongs to the country stands up again, except those behind the last stone woman. */
function people(q: Quest) {
  const from = q.level.babas[q.baba]?.x ?? 0;
  q.foes = q.level.spawns
    .filter((s) => s.x > from - 4000 || s.kind === q.level.boss)
    .map((s) => foe(q, s.kind, s.x, ground(q.level, s.x) + s.up));
}
/** Somebody has looked after the great fire while he was away. */
function tend(q: Quest) {
  const at = q.level.hearth;
  q.hearth = at ? { x: at.x, y: at.y, lit: true, n: 0, wait: 0 } : null;
}
function place(q: Quest, x: number) {
  const f = q.w.f[0];
  f.x = q.firm = x;
  f.y = f.vx = f.vy = 0;
  q.floor = ground(q.level, x);
  q.pace = 0;
  q.on = -1;
  q.aloft = 0;
  q.look = f.facing = 1;
  set(f, 'idle');
}
export function create(level: Level, saved?: Partial<Saved>, hero: HeroId = 'siroman'): Quest {
  const w = createWorld(hero, hero);
  w.open = true;
  w.phase = 'fight';
  const q: Quest = {
    level,
    hero,
    leaps: 0,
    darts: 0,
    sail: false,
    w,
    floor: 0,
    aloft: 0,
    on: -1,
    sink: 0,
    look: 1,
    pace: 0,
    leap: 0,
    held: 0,
    firm: level.start,
    safe: 0,
    echo: 0,
    foes: [],
    hazards: [],
    planks: level.planks.map(() => ({ t: 0, dx: 0, dy: 0, on: false })),
    grains: new Set(saved?.grains),
    feathers: new Set(saved?.feathers),
    purse: saved?.purse ?? 0,
    done: new Set(saved?.done),
    baba: saved?.baba ?? -1,
    crowd: 0,
    choir: { n: -1, heard: [], t: 0 },
    noonT: 0,
    shaded: true,
    region: -1,
    phase: 'play',
    phaseT: 0,
    riddle: null,
    hiding: null,
    chase: null,
    hearth: null,
    backs: level.gates.map(() => 0),
    falls: saved?.falls ?? 0,
    ticks: saved?.ticks ?? 0,
    seed: 7,
    next: 1,
    locked: false,
    events: [],
  };
  recall(q);
  dress(q, due(q));
  tend(q);
  people(q);
  place(q, q.baba >= 0 ? level.babas[q.baba].x + 900 : level.start);
  return q;
}
export const save = (q: Quest): Saved => ({
  baba: q.baba,
  grains: [...q.grains],
  feathers: [...q.feathers],
  // the last meeting has to be met again from its beginning
  done: [...q.done].filter((d) => !d.startsWith('asked') && (d !== q.level.boss || q.phase === 'done')),
  purse: q.purse,
  falls: q.falls,
  ticks: q.ticks,
});

/** The words are over. */
export function resume(q: Quest) {
  if (q.phase !== 'talk') return;
  q.phase = 'play';
  q.phaseT = 0;
  q.held = ~0; // whatever is still pressed was meant for the words
}
/** He is back from a duel. */
export function settle(q: Quest, won: boolean) {
  const f = q.w.f[0];
  q.phase = 'play';
  q.phaseT = 0;
  q.held = ~0;
  if (won) q.done.add('won');
  else {
    for (const t of q.level.triggers) if (t.duel) q.done.delete(t.id);
    place(q, f.x - 5000);
  }
  f.hp = maxHp(f);
}
/** Up again beside the last stone woman. */
export function rise(q: Quest) {
  const f = q.w.f[0];
  q.falls++;
  dress(q, due(q));
  f.meter = Math.min(f.meter, 500);
  f.pack = 0;
  q.w.shots = [];
  q.hazards = [];
  q.riddle = q.hiding = q.chase = null;
  q.backs.fill(0);
  q.locked = false;
  q.noonT = 0;
  q.echo = q.crowd = 0;
  tend(q);
  for (const d of [q.level.boss, 'asked1', 'asked2']) q.done.delete(d);
  people(q);
  place(q, q.baba >= 0 ? q.level.babas[q.baba].x + 900 : q.level.start);
  q.safe = 90;
  q.phase = 'play';
  q.phaseT = 0;
  q.held = ~0;
  q.events.push({ type: 'back' });
}

/** Everything that lies or stands by the way and waits for him. */
function finds(q: Quest) {
  const { level } = q,
    f = q.w.f[0],
    [a, b, c, d] = heroBox(q),
    // one at a time, like beads on a string
    pull = q.echo && q.ticks % 5 === 0 ? GIFTS[q.hero].pull : 0,
    mine = (x: number, y: number) => x > a - 420 && x < c + 420 && y > b - 200 && y < d + 420;
  level.grains.forEach((g, i) => {
    if (q.grains.has(i)) return;
    // whoever has a whistle for them does not have to bend down
    const comes = pull && Math.abs(g.x - f.x) < pull && Math.abs(g.y - q.floor - f.y) < pull;
    if (!comes && !mine(g.x, g.y)) return;
    q.grains.add(i);
    q.purse++;
    f.hp = Math.min(maxHp(f), f.hp + GIFTS[q.hero].bread);
    charge(f, 10);
    q.events.push({ type: 'grain', x: g.x, y: g.y });
  });
  level.feathers.forEach((g, i) => {
    if (q.feathers.has(i) || (g.hidden && !q.echo) || !mine(g.x, g.y)) return;
    q.feathers.add(i);
    f.hp = maxHp(f);
    q.events.push({ type: 'feather', x: g.x, y: g.y });
  });
  level.babas.forEach((g, i) => {
    if (i <= q.baba || Math.abs(g.x - f.x) > 700 || Math.abs(g.y - q.floor) > 1500) return;
    q.baba = i;
    f.hp = maxHp(f);
    q.events.push({ type: 'baba', x: g.x, y: g.y });
  });
  for (const c of level.cables) {
    const t = (q.ticks + c.shift) % (c.on + c.off);
    if (t === 0) q.events.push({ type: 'spark', x: c.x + (c.w >> 1), y: c.y });
    if (t < c.on && f.x > c.x - 200 && f.x < c.x + c.w + 200 && q.floor + f.y < c.y + 500)
      harm(q, { damage: 50, dir: f.x > c.x + (c.w >> 1) ? 1 : -1 });
  }
}
/** The stones repeat his howl one after another, and remember who strikes them. */
function choirs(q: Quest, box: readonly number[] | null) {
  const c = q.choir;
  if (c.n >= 0) {
    const g = q.level.choirs[c.n];
    c.t++;
    const k = (c.t - 30) / 34;
    if (Number.isInteger(k) && k >= 0 && k < g.order.length) {
      const n = g.order[k];
      q.events.push({ type: 'answer', n, x: g.x[n], y: g.y });
    }
    if (k >= g.order.length) c.n = -1;
  }
  if (!box) return;
  const f = q.w.f[0];
  for (const g of q.level.choirs) {
    if (q.done.has(g.sign)) continue;
    const n = g.x.findIndex((x) => box[0] < x + 420 && box[2] > x - 420 && box[1] < g.y + 2200);
    if (n < 0 || f.touched || c.heard.at(-1) === n) continue;
    f.touched = true;
    const right = g.order[c.heard.length] === n;
    q.events.push({ type: right ? 'right' : 'wrong', n, x: g.x[n], y: g.y });
    if (!right) {
      c.heard = [];
      continue;
    }
    c.heard.push(n);
    if (c.heard.length < g.order.length) continue;
    c.heard = [];
    sign(q, g.sign);
  }
}
function sign(q: Quest, id: string) {
  if (q.done.has(id)) return;
  q.done.add(id);
  q.events.push({ type: 'sign', id });
}
/** Past the end of a circle on the wrong storey he is at its beginning again. */
function circles(q: Quest, was: number) {
  const f = q.w.f[0],
    y = q.floor + f.y;
  for (const l of q.level.loops) {
    if (was >= l.x || f.x < l.x || y > l.y === l.up) continue;
    f.x = q.firm = f.x - l.back;
    const [h, on] = under(q, f.x, y + STEP);
    rebase(q, h);
    f.y = Math.max(0, y - h);
    q.on = f.y ? -1 : on;
    q.events.push({ type: 'astray', x: f.x, y, by: l.back });
  }
}
/** Trees across the way step aside once nobody has looked at them for a while. */
function shy(q: Quest) {
  const { x } = q.w.f[0];
  q.level.gates.forEach((g, i) => {
    if (!g.shy || q.done.has(g.sign) || Math.abs(g.x - x) > 7000 || watched(q, g.x)) return;
    if (q.backs[i]++ % 30 === 0) q.events.push({ type: 'tread', x: g.x, y: ground(q.level, g.x) });
    if (q.backs[i] >= g.shy) sign(q, g.sign);
  });
}
/** The sun over the field: it warns, it burns, it lets go. */
function noon(q: Quest) {
  const { x } = q.w.f[0],
    n = q.level.noons.find((o) => x > o.x && x < o.x + o.w);
  q.shaded = !n || shaded(q);
  if (!n || q.locked || n === q.level.noons.at(-1)) {
    if (q.noonT > NOON - SEAR) q.events.push({ type: 'noon', what: 'over' });
    q.noonT = 0;
    return;
  }
  q.noonT++;
  const burn = NOON - SEAR;
  if (q.noonT === burn - WARN) q.events.push({ type: 'noon', what: 'warn' });
  if (q.noonT === burn) q.events.push({ type: 'noon', what: 'burn' });
  if (q.noonT > burn) scorch(q, q.noonT);
  if (q.noonT >= NOON) {
    q.noonT = 0;
    q.events.push({ type: 'noon', what: 'over' });
  }
}
function gusts(q: Quest) {
  const { x } = q.w.f[0];
  for (const g of q.level.gusts) {
    if (x < g.x || x > g.x + g.w || q.ticks % g.every) continue;
    const from = x + g.from * 11000,
      e = foe(q, 'roller', from, Math.max(ground(q.level, from), q.floor) + 2600, true);
    e.state = 'roam';
    e.face = -g.from as 1 | -1;
    q.foes.push(e);
  }
}
function triggers(q: Quest) {
  const f = q.w.f[0];
  q.level.regions.forEach((r, i) => {
    if (i > q.region && f.x >= r.x) {
      q.region = i;
      if (q.level.regions[i + 1] === undefined || f.x < q.level.regions[i + 1].x) q.events.push({ type: 'region', n: i });
    }
  });
  for (const t of q.level.triggers) {
    if (q.done.has(t.id) || f.x < t.x || (t.after && !q.done.has(t.after))) continue;
    if (t.talk && !stands(q)) return; // he hears it when he has landed
    q.done.add(t.id);
    if (t.sign) sign(q, t.sign);
    if (t.aside) q.events.push({ type: 'aside', id: t.aside });
    if (t.boss) q.locked = true;
    if (t.duel) q.phase = 'duel';
    if (t.talk) {
      if (!t.duel) q.phase = 'talk';
      q.phaseT = 0;
      f.vx = q.pace = 0;
      set(f, 'idle');
      if (!t.duel) q.events.push({ type: 'talk', id: t.talk });
    }
    if (t.duel) q.events.push({ type: 'duel', foe: rival(q.level, q.hero)!, id: t.talk ?? t.id });
    return;
  }
}
/** Deeper than there is ground: it costs strength, and he stands where he last stood well. */
function abyss(q: Quest) {
  const f = q.w.f[0];
  const deep = q.level.sea === undefined ? ABYSS : q.level.sea - 900;
  if (q.floor + f.y > deep || f.state === 'ko') return;
  f.hp = Math.max(0, f.hp - GIFTS[q.hero].fall);
  q.events.push({ type: 'lost', x: f.x, y: q.level.sea ?? ABYSS });
  if (!f.hp) {
    set(f, 'ko');
    f.vx = f.vy = 0;
    return;
  }
  place(q, q.firm);
  retreat(q);
  q.safe = 90;
}
/** This tick his call is heard. */
function called(q: Quest) {
  const f = q.w.f[0];
  // a cub has no hunt and no thunder to send yet: it only shouts, as loud as it can
  return GIFTS[q.hero].call === 'hail' || f.form < 0
    ? f.state === 'taunt' && f.t === HAIL
    : f.state === 'attack' && f.move === 'trick' && f.t === def(f).moves.trick.startup;
}
/** Whoever stands too near when it is called feels it. */
function jolt(q: Quest) {
  const g = GIFTS[q.hero],
    f = q.w.f[0];
  if (!g.jolt) return;
  for (const e of q.foes)
    if (e.state !== 'dead' && Math.abs(e.x - f.x) < JOLT && Math.abs(e.y - q.floor - f.y) < JOLT)
      wound(q, e, def(f).moves.light, g.jolt, e.x, e.y + 700, e.x >= f.x ? 1 : -1, true);
}
const JOLT = 2700;
const idle = (q: Quest) => {
  const f = q.w.f[0];
  f.vx = q.pace = 0;
  move(q);
};

/** One sixtieth of a second out there. */
export function step(q: Quest, input: number): Quest {
  const { w } = q,
    f = w.f[0];
  q.events = [];
  w.events = [];
  w.tick++;
  q.phaseT++;
  if (q.phase === 'duel' || q.phase === 'done') {
    if (q.phase === 'done') idle(q);
    return q;
  }
  if (w.freeze > 0) {
    w.freeze--;
    return q;
  }
  if (w.hitstop > 0) {
    w.hitstop--;
    // what is pressed while the blow lands is not lost
    const press = input & ~q.held;
    if (press) steerLater(q, press);
    q.held = input;
    return q;
  }
  if (q.phase === 'grow') {
    growing(q, input & ~q.held);
    q.held = input;
    return q;
  }
  if (q.phase === 'talk') {
    carry(q);
    idle(q);
    return q;
  }
  q.ticks++;
  if (q.safe) q.safe--;
  if (q.echo) q.echo--;
  const { moss } = GIFTS[q.hero];
  if (moss && f.state === 'idle' && f.t > 40 && f.t % moss === 0 && f.hp < maxHp(f)) {
    f.hp++;
    if (f.hp % 4 === 0) q.events.push({ type: 'moss', x: f.x, y: q.floor });
  }
  carry(q);
  if (f.state === 'ko') {
    idle(q);
    if (q.phase !== 'dead') {
      q.phase = 'dead';
      q.phaseT = 0;
      q.events.push({ type: 'fallen' });
    }
    foes(q);
    if (q.phaseT >= 110) rise(q);
    return q;
  }
  const was = f.x;
  steer(q, input);
  drafts(q);
  winds(q);
  move(q);
  circles(q, was);
  shy(q);
  const box = blows(q);
  runners(q);
  if (called(q)) {
    q.events.push({ type: 'hail', x: q.w.f[0].x, y: q.floor + q.w.f[0].y + 1500 });
    kindle(q);
    jolt(q);
    answered(q);
    if (q.echo) q.events.push({ type: 'howl', x: f.x, y: q.floor + 1900 });
    const n = q.level.choirs.findIndex((g) => !q.done.has(g.sign) && Math.abs(g.x[1] - f.x) < 12000);
    q.choir = { n, heard: [], t: 0 };
  }
  sea(q);
  choirs(q, box);
  lamps(q, box, (id) => sign(q, id));
  hearth(q, box);
  foes(q);
  const n = chosen(q, box),
    her = q.foes.find((e) => e.kind === q.level.boss && !e.stray);
  search(q, box);
  if (n >= 0 && her && q.riddle) answer(q, her, n === q.riddle.right);
  hazards(q);
  if (her?.state === 'kneel' && her.t === 70) {
    q.phase = 'done';
    q.phaseT = 0;
    q.w.shots = [];
    if (FREE.has(f.state)) set(f, 'idle');
    q.events.push({ type: 'done' });
    return q;
  }
  noon(q);
  fire(q);
  gusts(q);
  finds(q);
  abyss(q);
  ripen(q, (kind, x, y) => foe(q, kind, x, y, true));
  if (q.phase === 'play' && f.hp > 0 && !q.crowd) triggers(q);
  return q;
}
/** A press inside the stillness of a blow counts as one made right after it. */
function steerLater(q: Quest, press: number) {
  const f = q.w.f[0];
  for (const b of [256, 64, 32, 16])
    if (press & b) {
      f.buf = b;
      f.bufT = 9;
      f.bufDir = press & 0xf;
      return;
    }
}
export { enter, rebase };
